/**
 * Optics Laboratory 3D Scientific Visualization
 *
 * Implements Young's double-slit wave interference with
 * Fraunhofer single-slit diffraction envelope on an optical bench.
 *
 * Scientific Model:
 *  - Two coherent sources at separation d, slit width a, wavelength lambda
 *  - Far-field intensity: I(theta) = 4 * I0 * cos^2(delta) * sinc^2(beta)
 *    where delta = pi * d * sin(theta) / lambda
 *          beta  = pi * a * sin(theta) / lambda
 *  - Wavefront propagation: coherent concentric cylindrical wavefronts
 *    with 1/sqrt(r) attenuation from apertures toward detection screen.
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// Exported Physics Helpers for Calculations and Unit Testing
// ============================================================================

export function sinc(x: number): number {
  if (Math.abs(x) < 1e-7) return 1.0;
  return Math.sin(x) / x;
}

export function calculateDiffractionFactor(
  theta: number,
  slitWidth: number,
  wavelength: number,
): number {
  if (wavelength <= 0 || slitWidth <= 0) return 1.0;
  const beta = (Math.PI * slitWidth * Math.sin(theta)) / wavelength;
  const s = sinc(beta);
  return s * s;
}

export function calculateInterferenceFactor(
  theta: number,
  slitDistance: number,
  wavelength: number,
): number {
  if (wavelength <= 0) return 1.0;
  const delta = (Math.PI * slitDistance * Math.sin(theta)) / wavelength;
  const c = Math.cos(delta);
  return c * c;
}

export function calculateCombinedIntensity(
  theta: number,
  slitDistance: number,
  slitWidth: number,
  wavelength: number,
): number {
  const interf = calculateInterferenceFactor(theta, slitDistance, wavelength);
  const diff = calculateDiffractionFactor(theta, slitWidth, wavelength);
  return 4.0 * interf * diff;
}

// ============================================================================
// Optics 3D Visualization Scene
// ============================================================================

export class OpticsSimulation implements CourseVisualScene {
  private readonly container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private benchGroup: THREE.Group;

  // Wave components
  private waveLines1: THREE.Line[] = [];
  private waveLines2: THREE.Line[] = [];
  private readonly waveCount = 7;
  private readonly maxRadius = 4.4;

  // Screen texture
  private screenTexture: THREE.CanvasTexture | null = null;
  private screenCanvas: HTMLCanvasElement | null = null;

  // Optical bench geometry tracking for cleanup
  private disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

  // Lifecycle & State
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private isReducedMotion = false;
  private lastTime = 0;
  private simTime = 0;
  private isVisible = true;
  private isOffscreen = false;

  // Observers & Listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private boundPointerMove: (e: MouseEvent) => void = () => {};
  private boundPointerLeave: () => void = () => {};
  private boundVisibilityChange: () => void = () => {};
  private boundContextLost: (e: Event) => void = () => {};
  private boundContextRestored: () => void = () => {};

  // Mouse interaction
  private targetPointer = new THREE.Vector2(0, 0);
  private currentPointer = new THREE.Vector2(0, 0);

  // Scaled physical constants for visualization (He-Ne laser representation)
  public readonly wavelength = 0.42; // scaled visual units
  public readonly slitDistance = 0.72; // separation d
  public readonly slitWidth = 0.22; // aperture width a
  public readonly screenDistance = 4.4; // L from slits (x = 1.2) to screen (x = -3.2)

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.benchGroup = new THREE.Group();
    this.scene.add(this.benchGroup);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "optics-hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.tabIndex = -1;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.updatePixelRatio();

      this.container.appendChild(this.canvas);

      // Check media query for prefers-reduced-motion
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.buildScene();
      this.setupCamera();
      this.setupObservers();

      if (this.isReducedMotion) {
        this.renderStaticFrame();
      } else {
        this.startLoop();
      }
    } catch (err) {
      console.warn("[OpticsSimulation] WebGL initialization failed; fallback required:", err);
      this.state = "static";
      if (this.canvas.parentNode) {
        this.canvas.parentNode.removeChild(this.canvas);
      }
      throw err;
    }
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  private updatePixelRatio(): void {
    if (!this.renderer) return;
    const isMobile = window.innerWidth < 700;
    const maxDpr = isMobile ? 1.25 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  private setupCamera(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || 420;
    const isMobile = width < 700;

    this.camera.aspect = width / Math.max(1, height);
    if (isMobile) {
      // Mobile framing: elevated 3/4 perspective centered on the active experiment
      this.camera.position.set(0.6, 2.8, 10.2);
      this.camera.lookAt(new THREE.Vector3(0, -0.4, 0));
    } else {
      // Desktop framing: oblique 3/4 perspective showing full optical bench
      this.camera.position.set(2.2, 2.6, 7.8);
      this.camera.lookAt(new THREE.Vector3(-0.3, -0.4, 0));
    }
    this.camera.updateProjectionMatrix();
  }

  private track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(obj: T): T {
    this.disposables.push(obj);
    return obj;
  }

  private buildScene(): void {
    // 1. Balanced Lighting Rig
    const ambient = new THREE.HemisphereLight(0x8ab4f8, 0x141f2e, 1.2);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 8, 5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x56d8f5, 1.8);
    rimLight.position.set(-7, 4, -5);
    this.scene.add(rimLight);

    const accentFill = new THREE.PointLight(0xc8bea8, 0.8, 14);
    accentFill.position.set(0, -1.2, 3);
    this.scene.add(accentFill);

    // 2. Optical Rail & Base
    this.buildOpticalBench();

    // 3. Laser Emitter
    this.buildLaserEmitter();

    // 4. Double Slit Diaphragm with Physical Openings
    this.buildDoubleSlitDiaphragm();

    // 5. Coherent Wavefront Arrays (Lines with matching primitives)
    this.buildWavefronts();

    // 6. Observation Screen with Unobstructed Front Face
    this.buildObservationScreen();

    // 7. Coherent Incident Laser Beam
    this.buildLaserBeam();
  }

  private buildOpticalBench(): void {
    // Precision machined steel rail
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3a4860,
        metalness: 0.65,
        roughness: 0.42,
      }),
    );
    const railGeo = this.track(new THREE.BoxGeometry(8.2, 0.16, 0.44));
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, -1.8, 0);
    this.benchGroup.add(rail);

    // Scale graduation ticks along the rail
    const tickMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.45,
      }),
    );
    const tickGeo = this.track(new THREE.BoxGeometry(0.04, 0.18, 0.46));
    for (let x = -3.6; x <= 3.6; x += 0.8) {
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.set(x, -1.8, 0);
      this.benchGroup.add(tick);
    }
  }

  private buildLaserEmitter(): void {
    // Emitter at x = 3.2
    const housingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x223044,
        metalness: 0.75,
        roughness: 0.35,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c29a,
        metalness: 0.8,
        roughness: 0.32,
      }),
    );

    // Cylindrical laser housing oriented along x
    const housingGeo = this.track(new THREE.CylinderGeometry(0.24, 0.24, 1.4, 24));
    const housing = new THREE.Mesh(housingGeo, housingMat);
    housing.rotation.z = Math.PI / 2;
    housing.position.set(3.2, -0.6, 0);
    this.benchGroup.add(housing);

    // Knurled brass collar
    const collarGeo = this.track(new THREE.CylinderGeometry(0.27, 0.27, 0.32, 24));
    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(3.6, -0.6, 0);
    this.benchGroup.add(collar);

    // Mounting post down to rail
    const postGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 16));
    const post = new THREE.Mesh(postGeo, housingMat);
    post.position.set(3.2, -1.2, 0);
    this.benchGroup.add(post);

    // Laser exit aperture ring
    const apertureRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x56d8f5,
        emissiveIntensity: 0.8,
        metalness: 0.5,
        roughness: 0.2,
      }),
    );
    const apertureGeo = this.track(new THREE.TorusGeometry(0.14, 0.04, 12, 24));
    const aperture = new THREE.Mesh(apertureGeo, apertureRingMat);
    aperture.rotation.y = Math.PI / 2;
    aperture.position.set(2.48, -0.6, 0);
    this.benchGroup.add(aperture);
  }

  private buildDoubleSlitDiaphragm(): void {
    // Slit holder at x = 1.2
    const holderMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2a364a,
        metalness: 0.7,
        roughness: 0.38,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c29a,
        metalness: 0.8,
        roughness: 0.32,
      }),
    );

    // Outer frame of the diaphragm
    const outerGeo = this.track(new THREE.BoxGeometry(0.14, 1.9, 1.4));
    const outerHolder = new THREE.Mesh(outerGeo, holderMat);
    outerHolder.position.set(1.2, -0.6, 0);
    this.benchGroup.add(outerHolder);

    // Brass mounting bracket below
    const postGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 16));
    const post = new THREE.Mesh(postGeo, brassMat);
    post.position.set(1.2, -1.2, 0);
    this.benchGroup.add(post);

    // Aperture indicators showing the two coherent slits at z = -d/2 and +d/2
    const slitMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const slitGeo = this.track(new THREE.BoxGeometry(0.15, 0.8, 0.05));

    const slit1 = new THREE.Mesh(slitGeo, slitMat);
    slit1.position.set(1.2, -0.6, -this.slitDistance / 2);
    this.benchGroup.add(slit1);

    const slit2 = new THREE.Mesh(slitGeo, slitMat);
    slit2.position.set(1.2, -0.6, this.slitDistance / 2);
    this.benchGroup.add(slit2);
  }

  private buildLaserBeam(): void {
    // Primary collimated laser beam from emitter (x = 2.48) to slit (x = 1.2)
    const beamMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.75,
      }),
    );
    const beamGeo = this.track(new THREE.CylinderGeometry(0.045, 0.045, 1.28, 16));
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(1.84, -0.6, 0);
    this.benchGroup.add(beam);
  }

  private buildWavefronts(): void {
    // Build coherent cylindrical wavefront arcs using THREE.Line
    // Each arc is created in the horizontal x-z plane spanning outward toward -x
    const arcAngle = Math.PI * 0.75; // ~135 degrees
    const startAngle = Math.PI - arcAngle / 2;
    const segments = 40;
    const points: THREE.Vector3[] = [];

    for (let i = 0; i <= segments; i++) {
      const theta = startAngle + (i / segments) * arcAngle;
      // In x-z plane: x = cos(theta), z = sin(theta)
      points.push(new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta)));
    }

    const arcGeo = this.track(new THREE.BufferGeometry().setFromPoints(points));

    const z1 = -this.slitDistance / 2;
    const z2 = this.slitDistance / 2;

    for (let i = 0; i < this.waveCount; i++) {
      const mat1 = this.track(
        new THREE.LineBasicMaterial({
          color: 0x56d8f5,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
        }),
      );
      const line1 = new THREE.Line(arcGeo, mat1);
      line1.position.set(1.2, -0.6, z1);
      this.benchGroup.add(line1);
      this.waveLines1.push(line1);

      const mat2 = this.track(
        new THREE.LineBasicMaterial({
          color: 0x56d8f5,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
        }),
      );
      const line2 = new THREE.Line(arcGeo, mat2);
      line2.position.set(1.2, -0.6, z2);
      this.benchGroup.add(line2);
      this.waveLines2.push(line2);
    }
  }

  private buildObservationScreen(): void {
    // 1. Generate Physical Fringe Texture Once at Initialization
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    this.screenCanvas = canvas;
    this.generateScreenFringes(canvas);

    this.screenTexture = this.track(new THREE.CanvasTexture(canvas));
    this.screenTexture.minFilter = THREE.LinearFilter;
    this.screenTexture.magFilter = THREE.LinearFilter;
    this.screenTexture.needsUpdate = true;

    // 2. Screen Surface Mesh (Facing incoming waves toward +x)
    const screenMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.screenTexture,
        roughness: 0.55,
        metalness: 0.2,
        emissive: 0x142838,
        emissiveIntensity: 0.45,
      }),
    );

    const screenGeo = this.track(new THREE.PlaneGeometry(2.4, 2.4));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.rotation.y = Math.PI / 2;
    screenMesh.position.set(-3.2, -0.6, 0);
    this.benchGroup.add(screenMesh);

    // 3. Open Peripheral Frame (No solid plate covering front face!)
    const frameMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x222c3d,
        metalness: 0.8,
        roughness: 0.3,
      }),
    );

    // Top border bar
    const topBarGeo = this.track(new THREE.BoxGeometry(0.08, 0.1, 2.56));
    const topBar = new THREE.Mesh(topBarGeo, frameMat);
    topBar.position.set(-3.22, 0.65, 0);
    this.benchGroup.add(topBar);

    // Bottom border bar
    const bottomBar = new THREE.Mesh(topBarGeo, frameMat);
    bottomBar.position.set(-3.22, -1.85, 0);
    this.benchGroup.add(bottomBar);

    // Left border bar
    const sideBarGeo = this.track(new THREE.BoxGeometry(0.08, 2.56, 0.1));
    const leftBar = new THREE.Mesh(sideBarGeo, frameMat);
    leftBar.position.set(-3.22, -0.6, -1.25);
    this.benchGroup.add(leftBar);

    // Right border bar
    const rightBar = new THREE.Mesh(sideBarGeo, frameMat);
    rightBar.position.set(-3.22, -0.6, 1.25);
    this.benchGroup.add(rightBar);

    // Mounting post down to rail
    const postGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 16));
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(-3.22, -1.2, 0);
    this.benchGroup.add(post);
  }

  private generateScreenFringes(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    // Physical far-field intensity:
    // Distance from slits to screen L = 4.4
    // Transverse coordinate z spans across width w
    const halfSpanZ = 1.2;

    for (let x = 0; x < w; x++) {
      const z = ((x / (w - 1)) * 2 - 1) * halfSpanZ;
      const theta = Math.atan2(z, this.screenDistance);

      // Intensity normalized to [0, 1] range (max theoretical is 4.0 at theta=0)
      const rawIntensity = calculateCombinedIntensity(
        theta,
        this.slitDistance,
        this.slitWidth,
        this.wavelength,
      );
      const intensity = Math.min(1.0, rawIntensity / 4.0);

      // Color spectral map:
      // Dark navy -> Vibrant cyan (#56d8f5) -> Luminous ice-white peak
      const r = Math.round(intensity > 0.8 ? (intensity - 0.8) * 5 * 220 + 86 : 8 + intensity * 78);
      const g = Math.round(intensity > 0.8 ? (intensity - 0.8) * 5 * 39 + 216 : 18 + intensity * 198);
      const b = Math.round(intensity > 0.8 ? 255 : 32 + intensity * 223);

      for (let y = 0; y < h; y++) {
        // Subtle vertical falloff corresponding to slit height diffraction
        const ny = (y / (h - 1)) * 2 - 1;
        const verticalEnvelope = Math.exp(-ny * ny * 3.2);

        const idx = (y * w + x) * 4;
        data[idx] = Math.round(r * verticalEnvelope);
        data[idx + 1] = Math.round(g * verticalEnvelope);
        data[idx + 2] = Math.round(b * verticalEnvelope);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  private setupObservers(): void {
    // 1. ResizeObserver
    this.resizeObserver = new ResizeObserver(() => {
      if (this.state === "disposed" || !this.renderer) return;
      const width = this.container.clientWidth;
      const height = this.container.clientHeight;
      if (width > 0 && height > 0) {
        this.updatePixelRatio();
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
      }
    });
    this.resizeObserver.observe(this.container);

    // Initial resize call
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0 && this.renderer) {
      this.renderer.setSize(w, h);
    }

    // 2. IntersectionObserver (Pause offscreen)
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isOffscreen = !entry.isIntersecting;
        this.updateRunningState();
      },
      { threshold: 0.05 },
    );
    this.intersectionObserver.observe(this.container);

    // 3. Document Visibility (Pause background tab)
    this.boundVisibilityChange = () => {
      this.isVisible = document.visibilityState === "visible";
      this.updateRunningState();
    };
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    // 4. Pointer Interaction with bounded damping
    this.boundPointerMove = (e: MouseEvent) => {
      const rect = this.container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      this.targetPointer.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    };
    this.boundPointerLeave = () => {
      this.targetPointer.set(0, 0);
    };
    this.container.addEventListener("pointermove", this.boundPointerMove);
    this.container.addEventListener("pointerleave", this.boundPointerLeave);

    // 5. WebGL Context Loss Recovery
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      console.warn("[OpticsSimulation] WebGL context lost.");
      this.state = "context-lost";
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
    };
    this.boundContextRestored = () => {
      console.info("[OpticsSimulation] WebGL context restored; recovering scene.");
      this.buildScene();
      this.setupCamera();
      this.state = "running";
      this.startLoop();
    };
    this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
  }

  private updateRunningState(): void {
    if (this.isReducedMotion || this.state === "disposed" || this.state === "context-lost") return;

    if (this.isVisible && !this.isOffscreen) {
      if (this.state !== "running") {
        this.state = "running";
        this.container.setAttribute("data-motion", "running");
        this.startLoop();
      }
    } else {
      if (this.state === "running") {
        this.state = "paused";
        this.container.setAttribute("data-motion", "paused");
        if (this.animationFrameId !== null) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
      }
    }
  }

  private startLoop(): void {
    if (this.animationFrameId !== null) return;
    this.state = "running";
    this.container.setAttribute("data-motion", "running");
    this.lastTime = performance.now();

    const loop = (time: number) => {
      if (this.state !== "running") return;
      const delta = Math.min((time - this.lastTime) / 1000, 0.05); // cap at 50ms
      this.lastTime = time;

      this.simTime += delta;
      this.update(delta);
      this.render();

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  private update(delta: number): void {
    // Smooth pointer damping
    this.currentPointer.lerp(this.targetPointer, Math.min(1, delta * 3.5));

    // Subtle yaw & pitch rotation for physical depth
    this.benchGroup.rotation.y = this.currentPointer.x * 0.12;
    this.benchGroup.rotation.x = -this.currentPointer.y * 0.08;

    // Update wavefront propagation
    this.updateWavefronts(this.simTime);
  }

  private updateWavefronts(time: number): void {
    const waveSpeed = 0.85; // visual propagation speed

    for (let i = 0; i < this.waveCount; i++) {
      // Phase cycle from 0 to 1
      const phase = ((time * waveSpeed + i / this.waveCount) % 1.0);
      const radius = phase * this.maxRadius + 0.1;

      // Attenuation 1/sqrt(r) with smooth entrance/exit envelopes
      const envelope = Math.sin(phase * Math.PI);
      const alpha = Math.min(0.7, (envelope * 0.55) / Math.sqrt(radius * 0.8 + 0.2));

      const line1 = this.waveLines1[i];
      if (line1) {
        line1.scale.set(radius, 1, radius);
        (line1.material as THREE.LineBasicMaterial).opacity = alpha;
      }

      const line2 = this.waveLines2[i];
      if (line2) {
        line2.scale.set(radius, 1, radius);
        (line2.material as THREE.LineBasicMaterial).opacity = alpha;
      }
    }
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Set settled wave state
    this.updateWavefronts(1.2);
    this.render();
  }

  private render(): void {
    if (!this.renderer) return;
    this.renderer.render(this.scene, this.camera);
    if (this.container.getAttribute("data-ready") !== "true") {
      this.container.setAttribute("data-ready", "true");
    }
    this.container.setAttribute("data-motion", this.state);
  }

  public dispose(): void {
    this.state = "disposed";

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }

    document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    this.container.removeEventListener("pointermove", this.boundPointerMove);
    this.container.removeEventListener("pointerleave", this.boundPointerLeave);

    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    for (const obj of this.disposables) {
      obj.dispose();
    }
    this.disposables = [];

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

/**
 * Factory entrypoint for dynamic import
 */
export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  return new OpticsSimulation(container);
}

export default initCourseVisual;
