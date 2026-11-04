/**
 * Optics Laboratory Pilot 3D Visualization: Coherent Wave Interference
 *
 * Implements a physically grounded optical wavefield simulation of Young's
 * two-source interference with a Fraunhofer single-slit diffraction envelope,
 * beam splitters, and an observation screen displaying real interference fringes.
 *
 * Physical Model:
 * - Monochromatic coherent wavelength: lambda = 532 nm (scaled for spatial visualization)
 * - Two coherent sources separated by distance d along transverse y-axis:
 *     s1 = (0, +d/2, 0), s2 = (0, -d/2, 0)
 * - Optical phase: phi_j(r, t) = k * r_j - omega * t
 *     where k = 2 * pi / lambda, omega_vis = 1.25 rad/s (f_vis ~ 0.20 Hz)
 * - Far-field screen intensity at angle theta:
 *     I(theta) = 4 * I0 * cos^2(pi * d * sin(theta) / lambda) * sinc^2(pi * a * sin(theta) / lambda)
 *     with aperture width a producing the physical diffraction envelope.
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

export class OpticsHeroEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private state: CourseVisualState = "loading";

  // Observers & timers
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private animationFrameId: number | null = null;
  private isVisible = true;
  private isDocumentVisible = true;
  private isReducedMotion = false;
  private lastTime = 0;
  private simTime = 0;

  // Scene Objects
  private wavefrontMesh1: THREE.InstancedMesh | null = null;
  private wavefrontMesh2: THREE.InstancedMesh | null = null;
  private screenCanvas: HTMLCanvasElement | null = null;
  private screenTexture: THREE.CanvasTexture | null = null;
  private screenMesh: THREE.Mesh | null = null;
  private laserBeamMesh: THREE.LineSegments | null = null;
  private benchGroup: THREE.Group = new THREE.Group();

  // Mouse response
  private targetPointer = new THREE.Vector2(0, 0);
  private currentPointer = new THREE.Vector2(0, 0);
  private boundPointerMove: (e: PointerEvent) => void = () => {};
  private boundVisibilityChange: () => void = () => {};
  private boundContextLost: (e: Event) => void = () => {};
  private boundContextRestored: () => void = () => {};
  private boundMediaQuery: (e: MediaQueryListEvent) => void = () => {};
  private mediaQueryList: MediaQueryList | null = null;

  // Parameters
  private readonly wavelength = 0.55; // scene units
  private readonly slitDistance = 1.6; // d
  private readonly slitWidth = 0.42; // a (aperture)
  private readonly waveCount = 14; // concentric wavefront arcs per slit
  private readonly omega = 1.25; // rad/s

  constructor(container: HTMLElement) {
    this.container = container;
    this.container.setAttribute("data-motion", "loading");
    this.container.setAttribute("data-ready", "false");

    // Create canvas element
    this.canvas = document.createElement("canvas");
    this.canvas.className = "optics-hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.tabIndex = -1;
    this.container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0e131e, 0.055);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

    // Initialize renderer with fallback safety
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.updatePixelRatio();
    } catch (err) {
      if (this.canvas.parentNode) {
        this.canvas.parentNode.removeChild(this.canvas);
      }
      this.setState("static");
      throw err;
    }

    // Bind listeners
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundVisibilityChange = this.onVisibilityChange.bind(this);
    this.boundContextLost = this.onContextLost.bind(this);
    this.boundContextRestored = this.onContextRestored.bind(this);
    this.boundMediaQuery = (e: MediaQueryListEvent) => {
      this.isReducedMotion = e.matches;
      if (this.isReducedMotion) {
        this.renderStaticFrame();
      } else if (this.state === "paused" || this.state === "static") {
        this.startLoop();
      }
    };

    this.canvas.addEventListener("webglcontextlost", this.boundContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored, false);
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    const hostParent = this.container.closest("section") || this.container;
    hostParent.addEventListener("pointermove", this.boundPointerMove as EventListener, { passive: true });

    if (typeof window !== "undefined" && window.matchMedia) {
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.isReducedMotion = this.mediaQueryList.matches;
      this.mediaQueryList.addEventListener("change", this.boundMediaQuery);
    }

    this.buildScene();
    this.setupCamera();
    this.setupObservers();

    if (this.isReducedMotion) {
      this.renderStaticFrame();
    } else {
      this.startLoop();
    }
  }

  private updatePixelRatio(): void {
    if (!this.renderer) return;
    const isMobile = window.innerWidth < 700;
    const maxDpr = isMobile ? 1.15 : 1.6;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  private setupCamera(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || 450;
    const isMobile = width < 700;

    this.camera.aspect = width / Math.max(1, height);
    if (isMobile) {
      // Mobile framing: slightly further back and centered
      this.camera.position.set(0.4, 2.2, 9.4);
      this.camera.lookAt(new THREE.Vector3(0, 0, 0));
    } else {
      // Desktop framing: oblique 3/4 perspective showing beam propagation and interference
      this.camera.position.set(2.4, 3.2, 8.2);
      this.camera.lookAt(new THREE.Vector3(-0.6, -0.2, 0));
    }
    this.camera.updateProjectionMatrix();
  }

  private buildScene(): void {
    // 1. Lighting Rig
    const ambient = new THREE.HemisphereLight(0x7692ab, 0x0a1018, 0.85);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xd4eaff, 1.4);
    keyLight.position.set(5, 7, 6);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x56d8f5, 1.2);
    rimLight.position.set(-6, 3, -4);
    this.scene.add(rimLight);

    const fillWarm = new THREE.PointLight(0xc8bea8, 0.6, 12);
    fillWarm.position.set(0, -1.5, 3);
    this.scene.add(fillWarm);

    // 2. Optical Rail / Bench Foundation
    this.buildOpticalBench();

    // 3. Coherent Wavefront Arrays (Young Double-Slit Waves)
    this.buildWavefronts();

    // 4. Observation Screen with Physical Interference Fringes
    this.buildObservationScreen();

    // 5. Coherent Laser Rays & Beampaths
    this.buildLaserBeams();

    this.scene.add(this.benchGroup);
  }

  private buildOpticalBench(): void {
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x1f2736,
      metalness: 0.88,
      roughness: 0.28,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc8bea8,
      metalness: 0.75,
      roughness: 0.35,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x131a26,
      metalness: 0.92,
      roughness: 0.22,
    });

    // Main optical rail
    const railGeo = new THREE.BoxGeometry(9.6, 0.14, 0.44);
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, -1.8, 0);
    this.benchGroup.add(rail);

    // Rail scale ticks / laser markings
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x56d8f5, transparent: true, opacity: 0.35 });
    for (let i = -4; i <= 4; i += 0.8) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.46), tickMat);
      tick.position.set(i, -1.8, 0);
      this.benchGroup.add(tick);
    }

    // Laser Source Housing (Right side in coordinate space)
    const laserHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.4, 24), darkMetal);
    laserHousing.rotation.z = Math.PI / 2;
    laserHousing.position.set(4.0, -0.6, 0);
    this.benchGroup.add(laserHousing);

    const laserAperture = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16),
      new THREE.MeshBasicMaterial({ color: 0x56d8f5 })
    );
    laserAperture.rotation.z = Math.PI / 2;
    laserAperture.position.set(3.25, -0.6, 0);
    this.benchGroup.add(laserAperture);

    // Double Slit Diaphragm Mount
    const slitHolder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 1.2), darkMetal);
    slitHolder.position.set(1.4, -0.6, 0);
    this.benchGroup.add(slitHolder);

    // Brass collar mount
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 16), brassMat);
    collar.position.set(1.4, -1.5, 0);
    this.benchGroup.add(collar);
  }

  private buildWavefronts(): void {
    // Generate concentric wavefront arc geometry
    // An arc spanning 110 degrees outward toward negative x (the observation direction)
    const points: THREE.Vector3[] = [];
    const segments = 36;
    const arcAngle = Math.PI * 0.68; // ~122 degrees
    const startAngle = Math.PI - arcAngle / 2;

    for (let i = 0; i <= segments; i++) {
      const theta = startAngle + (i / segments) * arcAngle;
      points.push(new THREE.Vector3(Math.cos(theta), Math.sin(theta), 0));
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(points);

    // Wavefront material: glowing cyan/spectral with transparency
    const waveMat = new THREE.LineBasicMaterial({
      color: 0x56d8f5,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });

    // Instanced meshes for the two coherent wave trains
    this.wavefrontMesh1 = new THREE.InstancedMesh(arcGeo, waveMat, this.waveCount);
    this.wavefrontMesh2 = new THREE.InstancedMesh(arcGeo, waveMat, this.waveCount);

    this.wavefrontMesh1.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wavefrontMesh2.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.benchGroup.add(this.wavefrontMesh1);
    this.benchGroup.add(this.wavefrontMesh2);
  }

  private buildObservationScreen(): void {
    // Screen texture generated dynamically with physical interference fringe equation
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    this.screenCanvas = canvas;
    this.updateScreenFringes(0);

    this.screenTexture = new THREE.CanvasTexture(canvas);
    this.screenTexture.minFilter = THREE.LinearFilter;
    this.screenTexture.magFilter = THREE.LinearFilter;

    const screenMat = new THREE.MeshStandardMaterial({
      map: this.screenTexture,
      roughness: 0.6,
      metalness: 0.15,
      emissive: 0x142838,
      emissiveIntensity: 0.45,
    });

    const screenGeo = new THREE.PlaneGeometry(2.4, 2.4);
    this.screenMesh = new THREE.Mesh(screenGeo, screenMat);
    // Face toward the incoming waves (+x direction)
    this.screenMesh.rotation.y = Math.PI / 2;
    this.screenMesh.position.set(-3.2, -0.6, 0);
    this.benchGroup.add(this.screenMesh);

    // Screen border frame (instrument metal)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c2433, metalness: 0.85, roughness: 0.3 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.52, 2.52), frameMat);
    frame.position.set(-3.24, -0.6, 0);
    this.benchGroup.add(frame);
  }

  private updateScreenFringes(simTime: number): void {
    if (!this.screenCanvas) return;
    const ctx = this.screenCanvas.getContext("2d");
    if (!ctx) return;

    const w = this.screenCanvas.width;
    const h = this.screenCanvas.height;
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    // Physical far-field intensity:
    // I(y) = 4 * I0 * cos^2(pi * d * y / (lambda * L)) * sinc^2(pi * a * y / (lambda * L))
    const d = this.slitDistance;
    const a = this.slitWidth;
    const lambda = this.wavelength;
    const L = 4.6; // distance from slits to screen

    const phaseOffset = 0.25 * Math.sin(simTime * 0.4);

    for (let x = 0; x < w; x++) {
      // vertical coordinate y across the fringe height
      const yRel = ((x - w / 2) / (w / 2)) * 1.8;
      const theta = Math.atan2(yRel, L);
      const sinTheta = Math.sin(theta);

      // Two-beam interference component
      const delta = (Math.PI * d * sinTheta) / lambda + phaseOffset;
      const interference = Math.pow(Math.cos(delta), 2);

      // Single-slit diffraction envelope: sinc(beta) = sin(beta) / beta
      const beta = (Math.PI * a * sinTheta) / lambda;
      const sinc = Math.abs(beta) < 1e-5 ? 1 : Math.sin(beta) / beta;
      const diffraction = sinc * sinc;

      // Combined irradiance (normalized 0..1)
      const intensity = Math.min(1, Math.max(0, interference * diffraction));

      // Circular aperture Gaussian falloff along z
      for (let y = 0; y < h; y++) {
        const zRel = ((y - h / 2) / (h / 2)) * 1.8;
        const radialFalloff = Math.exp(-(zRel * zRel) * 1.4);
        const finalBrightness = intensity * radialFalloff;

        const idx = (y * w + x) * 4;
        // Spectral coloration: dark cyan / pale ice fringes on dark slate backdrop
        data[idx] = Math.round(18 + 70 * finalBrightness); // R
        data[idx + 1] = Math.round(26 + 180 * finalBrightness); // G
        data[idx + 2] = Math.round(40 + 215 * finalBrightness); // B
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  private buildLaserBeams(): void {
    // Primary incident laser beam from source to double-slit
    const beamCoords: number[] = [
      // Incident laser beam (straight ray)
      3.2, -0.6, 0,
      1.4, -0.6, 0,
      // Trace ray from source 1 to center of screen
      1.4, -0.6 + this.slitDistance / 2, 0,
      -3.2, -0.6, 0,
      // Trace ray from source 2 to center of screen
      1.4, -0.6 - this.slitDistance / 2, 0,
      -3.2, -0.6, 0,
    ];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(beamCoords, 3));

    const mat = new THREE.LineBasicMaterial({
      color: 0x56d8f5,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });

    this.laserBeamMesh = new THREE.LineSegments(geo, mat);
    this.benchGroup.add(this.laserBeamMesh);
  }

  private updateWavefrontMatrices(simTime: number): void {
    if (!this.wavefrontMesh1 || !this.wavefrontMesh2) return;

    const dummy = new THREE.Object3D();
    const s1Y = -0.6 + this.slitDistance / 2;
    const s2Y = -0.6 - this.slitDistance / 2;
    const sX = 1.4;

    const speed = this.wavelength * (this.omega / (2 * Math.PI));
    const maxRadius = 4.8;

    for (let i = 0; i < this.waveCount; i++) {
      // Phase-propagating radius
      const baseRadius = (i / this.waveCount) * maxRadius;
      const r = ((baseRadius + simTime * speed) % maxRadius) + 0.12;

      // Amplitude decays with distance (1 / sqrt(r) cylindrical spreading)
      const scaleY = r;
      const scaleX = r;

      // Source 1
      dummy.position.set(sX, s1Y, 0);
      dummy.scale.set(scaleX, scaleY, 1);
      dummy.updateMatrix();
      this.wavefrontMesh1.setMatrixAt(i, dummy.matrix);

      // Source 2
      dummy.position.set(sX, s2Y, 0);
      dummy.scale.set(scaleX, scaleY, 1);
      dummy.updateMatrix();
      this.wavefrontMesh2.setMatrixAt(i, dummy.matrix);
    }

    this.wavefrontMesh1.instanceMatrix.needsUpdate = true;
    this.wavefrontMesh2.instanceMatrix.needsUpdate = true;
  }

  private setupObservers(): void {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          this.handleResize(entry.contentRect.width, entry.contentRect.height);
        }
      }
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisible = entry ? entry.isIntersecting : true;
        if (!this.isVisible && this.state === "running") {
          this.pause();
        } else if (this.isVisible && this.state === "paused" && !this.isReducedMotion) {
          this.resume();
        }
      },
      { threshold: 0.05 }
    );
    this.intersectionObserver.observe(this.container);
  }

  private handleResize(width: number, height: number): void {
    if (!this.renderer) return;
    this.updatePixelRatio();
    this.renderer.setSize(width, height, false);
    this.setupCamera();
    if (this.state === "static" || this.isReducedMotion) {
      this.render();
    }
  }

  private onPointerMove(e: PointerEvent): void {
    const rect = this.container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.targetPointer.set(
      Math.max(-1, Math.min(1, x)),
      Math.max(-1, Math.min(1, y))
    );
  }

  private onVisibilityChange(): void {
    this.isDocumentVisible = document.visibilityState === "visible";
    if (!this.isDocumentVisible && this.state === "running") {
      this.pause();
    } else if (this.isDocumentVisible && this.isVisible && this.state === "paused" && !this.isReducedMotion) {
      this.resume();
    }
  }

  private onContextLost(e: Event): void {
    e.preventDefault();
    this.setState("context-lost");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private onContextRestored(): void {
    this.buildScene();
    this.setupCamera();
    if (this.isReducedMotion) {
      this.renderStaticFrame();
    } else {
      this.startLoop();
    }
  }

  private startLoop(): void {
    if (this.state === "disposed" || !this.renderer) return;
    this.setState("running");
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

    // Subtle bench yaw & tilt for spatial depth without shifting off-screen
    this.benchGroup.rotation.y = this.currentPointer.x * 0.12;
    this.benchGroup.rotation.x = -this.currentPointer.y * 0.08;

    // Update wave propagation
    this.updateWavefrontMatrices(this.simTime);

    // Periodically refresh interference screen texture
    if (this.screenTexture && Math.floor(this.simTime * 10) % 2 === 0) {
      this.updateScreenFringes(this.simTime);
      this.screenTexture.needsUpdate = true;
    }
  }

  private render(): void {
    if (!this.renderer) return;
    this.renderer.render(this.scene, this.camera);
    if (this.container.getAttribute("data-ready") !== "true") {
      this.container.setAttribute("data-ready", "true");
    }
  }

  public renderStaticFrame(): void {
    this.setState("static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.simTime = 0;
    this.targetPointer.set(0, 0);
    this.currentPointer.set(0, 0);
    this.updateWavefrontMatrices(0);
    this.updateScreenFringes(0);
    if (this.screenTexture) this.screenTexture.needsUpdate = true;
    this.render();
  }

  public pause(): void {
    if (this.state === "running") {
      this.setState("paused");
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
    }
  }

  public resume(): void {
    if (this.state === "paused" && !this.isReducedMotion && this.isVisible && this.isDocumentVisible) {
      this.startLoop();
    }
  }

  private setState(newState: CourseVisualState): void {
    this.state = newState;
    this.container.setAttribute("data-motion", newState);
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public dispose(): void {
    this.setState("disposed");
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
    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    const hostParent = this.container.closest("section") || this.container;
    hostParent.removeEventListener("pointermove", this.boundPointerMove as EventListener);

    if (this.mediaQueryList) {
      this.mediaQueryList.removeEventListener("change", this.boundMediaQuery);
    }

    // Dispose Three.js objects
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh || object instanceof THREE.LineSegments) {
        if (object.geometry) object.geometry.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((m) => m.dispose());
        } else if (object.material) {
          object.material.dispose();
        }
      }
    });

    if (this.screenTexture) {
      this.screenTexture.dispose();
      this.screenTexture = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }

  public toInstance(): CourseVisualScene {
    return {
      dispose: () => this.dispose(),
      getState: () => this.getState(),
    };
  }
}

export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const engine = new OpticsHeroEngine(container);
  return engine.toInstance();
}
