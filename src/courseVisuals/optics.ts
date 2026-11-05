/**
 * Optics Laboratory 3D Scientific Visualization
 *
 * Implements Young's double-slit wave interference with
 * Fraunhofer single-slit diffraction envelope on an optical bench.
 *
 * Scientific Model:
 *  - Two coherent secondary sources at separation d, slit width a, wavelength lambda
 *  - Screen distance L from slits (x = 1.2) to screen (x = -3.2): L = 4.4 scene units
 *  - Observation angle: theta = atan(z / L)
 *  - Far-field intensity: I(theta) = 4 * I0 * cos^2(delta) * sinc^2(beta)
 *    where delta = pi * d * sin(theta) / lambda  (interference factor)
 *          beta  = pi * a * sin(theta) / lambda  (diffraction envelope)
 *  - In scene units: lambda = 0.18, d = 1.20, a = 0.24, L = 4.4.
 *    First interference minima at z_min1 = +/- 0.331 scene units.
 *    First interference side peaks at z_max1 = +/- 0.668 scene units.
 *    Second interference minima at z_min2 = +/- 1.016 scene units.
 *    All lie comfortably inside the detector half-width (1.2 units), yielding
 *    3-5 clearly resolvable bright bands with dark minima.
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// Scaled Physical Constants (Exported for Verification and Testing)
// ============================================================================

export const OPTICS_CONSTANTS = {
  wavelength: 0.18,      // lambda in dimensionless scene units (schematic coherent monochromatic laser, false-colour cyan)
  slitDistance: 1.20,    // separation d between the two slit apertures
  slitWidth: 0.24,       // aperture width a of each slit
  screenDistance: 4.4,   // distance L from slits (x = 1.2) to detector screen (x = -3.2)
  detectorHalfWidth: 1.2 // half-span of observation detector along z
};

// ============================================================================
// Analytical Optics Formulas (Pure Functions for Math & Unit Tests)
// ============================================================================

/**
 * Normalized sinc function sinc(x) = sin(x)/x, with stable Taylor series near 0
 */
export function sinc(x: number): number {
  const ax = Math.abs(x);
  if (ax < 1e-4) {
    return 1.0 - (x * x) / 6.0 + (x * x * x * x) / 120.0;
  }
  return Math.sin(x) / x;
}

/**
 * Single-slit Fraunhofer diffraction envelope factor:
 * F_diff(theta) = sinc^2(pi * a * sin(theta) / lambda)
 */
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

/**
 * Double-slit interference factor:
 * F_interf(theta) = cos^2(pi * d * sin(theta) / lambda)
 */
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

/**
 * Combined far-field intensity:
 * I(theta) = 4 * I0 * F_interf(theta) * F_diff(theta)
 * With I0 = 1, peak central intensity at theta=0 is 4.0.
 */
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
  private incidentLines: THREE.Line[] = [];
  private readonly waveCount = 8;
  private readonly maxRadius = 4.35;

  // Screen texture
  private screenTexture: THREE.CanvasTexture | null = null;
  private screenCanvas: HTMLCanvasElement | null = null;

  // Optical bench GPU resources tracking for safe leak-free disposal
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
  private mediaQueryList: MediaQueryList | null = null;
  private boundPointerMove: (e: MouseEvent) => void = () => {};
  private boundPointerLeave: () => void = () => {};
  private boundVisibilityChange: () => void = () => {};
  private boundReducedMotionChange: (e: MediaQueryListEvent) => void = () => {};
  private boundContextLost: (e: Event) => void = () => {};
  private boundContextRestored: () => void = () => {};

  // Mouse interaction
  private targetPointer = new THREE.Vector2(0, 0);
  private currentPointer = new THREE.Vector2(0, 0);

  // Scaled physical constants for visualization (He-Ne laser representation)
  public readonly wavelength = OPTICS_CONSTANTS.wavelength;
  public readonly slitDistance = OPTICS_CONSTANTS.slitDistance;
  public readonly slitWidth = OPTICS_CONSTANTS.slitWidth;
  public readonly screenDistance = OPTICS_CONSTANTS.screenDistance;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.benchGroup = new THREE.Group();
    this.scene.add(this.benchGroup);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);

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
      this.renderer.toneMappingExposure = 1.25;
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
    const maxDpr = isMobile ? 1.2 : 1.7;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  private setupCamera(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || 420;
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;

    const isMobile = width < 700;
    if (isMobile) {
      // Mobile framing: elevated 3/4 perspective keeping optical path, both slits, and screen recognizable
      // Shifted lookAt gently downward so apparatus anchors below/behind heading copy
      const fitFactor = Math.max(1.0, Math.min(1.35, 1.15 / Math.max(0.6, aspect)));
      this.camera.position.set(0.7, 2.3 * fitFactor, 7.6 * fitFactor);
      this.camera.lookAt(new THREE.Vector3(-0.15, -0.22, 0));
    } else if (width < 900) {
      // Tablet column mode (700px - 899px)
      const distFactor = Math.max(1.0, 1.25 / aspect);
      this.camera.position.set(1.4 * distFactor, 2.3 * distFactor, 7.5 * distFactor);
      this.camera.lookAt(new THREE.Vector3(-0.20, -0.28, 0));
    } else if (width < 1200) {
      // Narrow desktop row mode (900px - 1199px)
      const distFactor = Math.max(1.0, 1.15 / aspect);
      this.camera.position.set(1.8 * distFactor, 2.2, 7.2 * distFactor);
      this.camera.lookAt(new THREE.Vector3(-0.25, -0.45, 0));
    } else {
      // Full desktop framing (>= 1200px): oblique 3/4 perspective with prominent optical apparatus
      this.camera.position.set(1.9, 2.2, 7.0);
      this.camera.lookAt(new THREE.Vector3(-0.25, -0.45, 0));
    }
    this.camera.updateProjectionMatrix();
  }

  private track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(obj: T): T {
    this.disposables.push(obj);
    return obj;
  }

  private clearScene(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    while (this.benchGroup.children.length > 0) {
      this.benchGroup.remove(this.benchGroup.children[0]);
    }
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    this.scene.add(this.benchGroup);

    for (const obj of this.disposables) {
      try {
        obj.dispose();
      } catch {
        // ignore
      }
    }
    this.disposables = [];
    this.waveLines1 = [];
    this.waveLines2 = [];
    this.incidentLines = [];
    this.screenTexture = null;
    this.screenCanvas = null;
  }

  private buildScene(): void {
    // 1. Balanced Academic Lighting Rig
    const ambient = new THREE.HemisphereLight(0xa0c4e8, 0x101a26, 1.35);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf2f7fc, 2.4);
    keyLight.position.set(5, 8, 5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.0);
    rimLight.position.set(-7, 4, -5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x40556e, 1.1);
    fillLight.position.set(2, -4, 4);
    this.scene.add(fillLight);

    // 2. Optical Rail & Base
    this.buildOpticalBench();

    // 3. Laser Emitter
    this.buildLaserEmitter();

    // 4. Double Slit Diaphragm with Genuine Geometric Openings
    this.buildDoubleSlitDiaphragm();

    // 5. Coherent Cylindrical Wavefront Arrays
    this.buildWavefronts();

    // 6. Observation Screen with Physical Far-Field Fringes
    this.buildObservationScreen();

    // 7. Collimated Incident Laser Beam
    this.buildLaserBeam();
  }

  private buildOpticalBench(): void {
    // Precision machined steel rail with satin finish
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x5a6a80,
        metalness: 0.72,
        roughness: 0.32,
      }),
    );
    const railGeo = this.track(new THREE.BoxGeometry(8.2, 0.16, 0.44));
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, -1.8, 0);
    this.benchGroup.add(rail);

    // Graduation marks along the optical bench
    const tickMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.55,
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
    const housingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3d4e66,
        metalness: 0.76,
        roughness: 0.3,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c29a,
        metalness: 0.82,
        roughness: 0.28,
      }),
    );

    // Cylindrical laser housing oriented along x
    const housingGeo = this.track(new THREE.CylinderGeometry(0.24, 0.24, 1.4, 24));
    const housing = new THREE.Mesh(housingGeo, housingMat);
    housing.rotation.z = Math.PI / 2;
    housing.position.set(3.2, -0.6, 0);
    this.benchGroup.add(housing);

    // Knurled brass adjustment collar
    const collarGeo = this.track(new THREE.CylinderGeometry(0.27, 0.27, 0.32, 24));
    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(3.6, -0.6, 0);
    this.benchGroup.add(collar);

    // Steel mounting post to optical rail
    const postGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 16));
    const post = new THREE.Mesh(postGeo, housingMat);
    post.position.set(3.2, -1.2, 0);
    this.benchGroup.add(post);

    // Luminous laser aperture ring
    const apertureRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x56d8f5,
        emissiveIntensity: 0.9,
        metalness: 0.4,
        roughness: 0.2,
      }),
    );
    const apertureGeo = this.track(new THREE.TorusGeometry(0.14, 0.04, 12, 24));
    const aperture = new THREE.Mesh(apertureGeo, apertureRingMat);
    aperture.rotation.y = Math.PI / 2;
    aperture.position.set(2.48, -0.6, 0);
    this.benchGroup.add(aperture);
  }

  /**
   * Rebuilt Double-Slit Diaphragm with genuine geometric openings (open gaps).
   * Slits are located at z = -d/2 and z = +d/2 with clear optical throughput.
   */
  private buildDoubleSlitDiaphragm(): void {
    const holderMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x485870,
        metalness: 0.72,
        roughness: 0.34,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c29a,
        metalness: 0.82,
        roughness: 0.28,
      }),
    );

    const xPos = 1.2;
    const yCenter = -0.6;
    const d = this.slitDistance; // 1.20: separation between slit centers
    const a = this.slitWidth;    // 0.24: aperture width strictly derived from OPTICS_CONSTANTS.slitWidth
    const totalPlateWidth = 2.4; // broad mounting plate spanning z in [-1.2, +1.2]
    const plateThickness = 0.08;

    // 1. Top horizontal frame plate (above slits)
    const topBarGeo = this.track(new THREE.BoxGeometry(plateThickness, 0.5, totalPlateWidth));
    const topBar = new THREE.Mesh(topBarGeo, holderMat);
    topBar.position.set(xPos, yCenter + 0.65, 0);
    this.benchGroup.add(topBar);

    // 2. Bottom horizontal frame plate (below slits)
    const btmBarGeo = this.track(new THREE.BoxGeometry(plateThickness, 0.5, totalPlateWidth));
    const btmBar = new THREE.Mesh(btmBarGeo, holderMat);
    btmBar.position.set(xPos, yCenter - 0.65, 0);
    this.benchGroup.add(btmBar);

    // 3. Central opaque divider plate between the two slits
    // Extends in z from (-d/2 + a/2) to (+d/2 - a/2) -> width = d - a = 1.20 - 0.24 = 0.96
    const centerDividerWidth = d - a;
    const centerDividerGeo = this.track(new THREE.BoxGeometry(plateThickness, 0.8, centerDividerWidth));
    const centerDivider = new THREE.Mesh(centerDividerGeo, holderMat);
    centerDivider.position.set(xPos, yCenter, 0);
    this.benchGroup.add(centerDivider);

    // 4. Outer left opaque plate (z < -d/2 - a/2)
    const outerWingWidth = (totalPlateWidth - d - a) / 2; // (2.4 - 1.44) / 2 = 0.48
    const leftWingGeo = this.track(new THREE.BoxGeometry(plateThickness, 0.8, outerWingWidth));
    const leftWing = new THREE.Mesh(leftWingGeo, holderMat);
    leftWing.position.set(xPos, yCenter, -(d / 2 + a / 2 + outerWingWidth / 2));
    this.benchGroup.add(leftWing);

    // 5. Outer right opaque plate (z > +d/2 + a/2)
    const rightWing = new THREE.Mesh(leftWingGeo, holderMat);
    rightWing.position.set(xPos, yCenter, +(d / 2 + a / 2 + outerWingWidth / 2));
    this.benchGroup.add(rightWing);

    // 6. Luminous slit edge brackets indicating laser beam throughput through the genuine openings
    const edgeMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.75,
      }),
    );
    const edgeGeo = this.track(new THREE.BoxGeometry(plateThickness * 1.05, 0.76, 0.015));

    // Slit 1 edges at -d/2 (-0.60), aperture width a = 0.24 -> edges at -0.72 and -0.48
    const edge1A = new THREE.Mesh(edgeGeo, edgeMat);
    edge1A.position.set(xPos, yCenter, -d / 2 - a / 2);
    this.benchGroup.add(edge1A);
    const edge1B = new THREE.Mesh(edgeGeo, edgeMat);
    edge1B.position.set(xPos, yCenter, -d / 2 + a / 2);
    this.benchGroup.add(edge1B);

    // Slit 2 edges at +d/2 (+0.60), aperture width a = 0.24 -> edges at +0.48 and +0.72
    const edge2A = new THREE.Mesh(edgeGeo, edgeMat);
    edge2A.position.set(xPos, yCenter, d / 2 - a / 2);
    this.benchGroup.add(edge2A);
    const edge2B = new THREE.Mesh(edgeGeo, edgeMat);
    edge2B.position.set(xPos, yCenter, d / 2 + a / 2);
    this.benchGroup.add(edge2B);

    // 7. Mounting post down to optical rail
    const postGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 16));
    const post = new THREE.Mesh(postGeo, brassMat);
    post.position.set(xPos, -1.2, 0);
    this.benchGroup.add(post);
  }

  /**
   * Incident Illumination:
   * Models laser emission passing through an optical collimator / beam expander
   * at x = 2.05, expanding into a coherent planar wavefront beam sheet spanning
   * z in [-0.80, +0.80], terminating cleanly at the barrier face (x = 1.24) and
   * genuinely illuminating BOTH apertures at z = +/-0.60 without clipping through
   * the central opaque divider.
   */
  private buildLaserBeam(): void {
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c29a,
        metalness: 0.82,
        roughness: 0.28,
      }),
    );
    const holderMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x485870,
        metalness: 0.72,
        roughness: 0.34,
      }),
    );

    // 1. Beam Expander / Collimator Optic stage at x = 2.05
    const expanderPostGeo = this.track(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 16));
    const expanderPost = new THREE.Mesh(expanderPostGeo, holderMat);
    expanderPost.position.set(2.05, -1.2, 0);
    this.benchGroup.add(expanderPost);

    const expanderRingGeo = this.track(new THREE.TorusGeometry(0.35, 0.045, 12, 24));
    const expanderRing = new THREE.Mesh(expanderRingGeo, brassMat);
    expanderRing.rotation.y = Math.PI / 2;
    expanderRing.position.set(2.05, -0.6, 0);
    this.benchGroup.add(expanderRing);

    // Subtle optical lens element inside expander ring
    const lensMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x8fe8fc,
        metalness: 0.1,
        roughness: 0.1,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    );
    const lensGeo = this.track(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24));
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(2.05, -0.6, 0);
    this.benchGroup.add(lens);

    // 2. Primary pencil beam from laser aperture (x = 2.48) to expander (x = 2.05)
    const primaryBeamMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const primaryBeamGeo = this.track(new THREE.CylinderGeometry(0.04, 0.04, 0.43, 16));
    const primaryBeam = new THREE.Mesh(primaryBeamGeo, primaryBeamMat);
    primaryBeam.rotation.z = Math.PI / 2;
    primaryBeam.position.set(2.265, -0.6, 0);
    this.benchGroup.add(primaryBeam);

    // Inner core for laser ray brilliance
    const coreBeamMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xf0fdff,
        transparent: true,
        opacity: 0.95,
      }),
    );
    const coreBeamGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.43, 16));
    const coreBeam = new THREE.Mesh(coreBeamGeo, coreBeamMat);
    coreBeam.rotation.z = Math.PI / 2;
    coreBeam.position.set(2.265, -0.6, 0);
    this.benchGroup.add(coreBeam);

    // 3. Expanded coherent illumination corridor from expander (x = 2.05) to barrier (x = 1.24)
    // Spans z in [-0.80, +0.80] (width 1.60), covering both slits centered at +/-0.60
    const sheetLength = 2.05 - 1.24; // 0.81
    const sheetWidth = 1.60;
    const sheetHeight = 0.10;
    const sheetBeamMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.10,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const sheetGeo = this.track(new THREE.BoxGeometry(sheetLength, sheetHeight, sheetWidth));
    const sheetMesh = new THREE.Mesh(sheetGeo, sheetBeamMat);
    sheetMesh.position.set(1.24 + sheetLength / 2, -0.6, 0);
    this.benchGroup.add(sheetMesh);

    // Subtle optical ray guides tracing paths from expander to the two slit apertures
    const rayGuideMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x7ae8fc,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
      }),
    );
    const ray1Geo = this.track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(2.05, -0.6, -0.15),
        new THREE.Vector3(1.24, -0.6, -0.60),
      ]),
    );
    const ray1 = new THREE.Line(ray1Geo, rayGuideMat);
    this.benchGroup.add(ray1);

    const ray2Geo = this.track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(2.05, -0.6, 0.15),
        new THREE.Vector3(1.24, -0.6, 0.60),
      ]),
    );
    const ray2 = new THREE.Line(ray2Geo, rayGuideMat);
    this.benchGroup.add(ray2);

    // 4. Elegant planar wavefront guides marking coherent phase across beam width
    const wfPoints = [
      new THREE.Vector3(0, -0.04, -0.76),
      new THREE.Vector3(0, 0.04, -0.76),
      new THREE.Vector3(0, 0, -0.76),
      new THREE.Vector3(0, 0, 0.76),
      new THREE.Vector3(0, -0.04, 0.76),
      new THREE.Vector3(0, 0.04, 0.76),
    ];
    const wfGeo = this.track(new THREE.BufferGeometry().setFromPoints(wfPoints));
    const wfPositions = [1.88, 1.66, 1.44];
    for (const px of wfPositions) {
      const wfMat = this.track(
        new THREE.LineBasicMaterial({
          color: 0x8ceeff,
          transparent: true,
          opacity: 0.40,
          blending: THREE.AdditiveBlending,
        }),
      );
      const wfLine = new THREE.Line(wfGeo, wfMat);
      wfLine.position.set(px, -0.6, 0);
      this.benchGroup.add(wfLine);
      this.incidentLines.push(wfLine);
    }
  }

  /**
   * Diagnostic geometric inspection data for testing and invariant assertion
   */
  public getApertureGeometry(): {
    slitDistance: number;
    slitWidth: number;
    centerDividerWidth: number;
    leftSlitCenterZ: number;
    rightSlitCenterZ: number;
    beamSpanZ: [number, number];
  } {
    return {
      slitDistance: this.slitDistance,
      slitWidth: this.slitWidth,
      centerDividerWidth: this.slitDistance - this.slitWidth,
      leftSlitCenterZ: -this.slitDistance / 2,
      rightSlitCenterZ: this.slitDistance / 2,
      beamSpanZ: [-0.80, 0.80],
    };
  }

  private buildWavefronts(): void {
    // Coherent cylindrical wavefront arcs using THREE.Line
    // Each arc is created in the horizontal x-z plane spanning outward toward -x (detector screen)
    // arcAngle of ~119 degrees focuses the outgoing field cleanly between barrier and detector
    const arcAngle = Math.PI * 0.66;
    const startAngle = Math.PI - arcAngle / 2;
    const segments = 44;
    const points: THREE.Vector3[] = [];

    for (let i = 0; i <= segments; i++) {
      const theta = startAngle + (i / segments) * arcAngle;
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
        roughness: 0.45,
        metalness: 0.25,
        emissive: 0x142838,
        emissiveIntensity: 0.5,
      }),
    );

    const screenGeo = this.track(new THREE.PlaneGeometry(2.4, 2.4));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.rotation.y = Math.PI / 2;
    screenMesh.position.set(-3.2, -0.6, 0);
    this.benchGroup.add(screenMesh);

    // 3. Open Peripheral Frame (Unobstructed Front Face)
    const frameMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x425268,
        metalness: 0.72,
        roughness: 0.32,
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

    // Mounting post down to optical rail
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
    // Detector width extends across halfSpanZ = 1.2
    const halfSpanZ = OPTICS_CONSTANTS.detectorHalfWidth;

    for (let x = 0; x < w; x++) {
      // Transverse coordinate z
      const z = ((x / (w - 1)) * 2 - 1) * halfSpanZ;
      const theta = Math.atan2(z, this.screenDistance);

      // Raw theoretical intensity in [0, 4.0]
      const rawIntensity = calculateCombinedIntensity(
        theta,
        this.slitDistance,
        this.slitWidth,
        this.wavelength,
      );
      const intensity = Math.min(1.0, Math.max(0, rawIntensity / 4.0));

      // Color mapping:
      // Dark navy floor (#0a1424) -> Rich ice cyan (#56d8f5) -> Brilliant peak (#e0f8ff)
      let r = 0;
      let g = 0;
      let b = 0;

      if (intensity < 0.25) {
        const t = intensity / 0.25;
        r = Math.round(10 + t * 20);
        g = Math.round(20 + t * 45);
        b = Math.round(36 + t * 75);
      } else if (intensity < 0.75) {
        const t = (intensity - 0.25) / 0.5;
        r = Math.round(30 + t * 56);
        g = Math.round(65 + t * 151);
        b = Math.round(111 + t * 134);
      } else {
        const t = (intensity - 0.75) / 0.25;
        r = Math.round(86 + t * 138);
        g = Math.round(216 + t * 32);
        b = Math.round(245 + t * 10);
      }

      for (let y = 0; y < h; y++) {
        // Vertical Gaussian envelope matching slit height illumination
        const ny = (y / (h - 1)) * 2 - 1;
        const verticalEnvelope = Math.exp(-ny * ny * 3.5);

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
    // 1. ResizeObserver: recalculate framing dynamically on container size change
    this.resizeObserver = new ResizeObserver(() => {
      if (this.state === "disposed" || !this.renderer) return;
      const width = this.container.clientWidth;
      const height = this.container.clientHeight;
      if (width > 0 && height > 0) {
        this.updatePixelRatio();
        this.setupCamera();
        this.renderer.setSize(width, height);
        if (this.isReducedMotion) {
          this.renderStaticFrame();
        }
      }
    });
    this.resizeObserver.observe(this.container);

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
      if (this.isVisible) {
        this.lastTime = performance.now(); // reset delta to prevent huge jumps
      }
      this.updateRunningState();
    };
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    // 4. Runtime prefers-reduced-motion listener
    if (typeof window !== "undefined" && window.matchMedia) {
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.boundReducedMotionChange = (e: MediaQueryListEvent) => {
        if (this.state === "disposed" || this.state === "context-lost") return;
        this.isReducedMotion = e.matches;
        if (this.isReducedMotion) {
          this.renderStaticFrame();
        } else {
          this.updateRunningState();
        }
      };
      this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
    }

    // 5. Pointer Interaction with smooth damping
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

    // 6. WebGL Context Loss Recovery
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      console.warn("[OpticsSimulation] WebGL context lost.");
      this.state = "context-lost";
      this.container.setAttribute("data-motion", "context-lost");
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
    };
    this.boundContextRestored = () => {
      if (this.state === "disposed") return;
      console.info("[OpticsSimulation] WebGL context restored; safely rebuilding scene.");
      this.clearScene();
      this.state = "paused";
      this.buildScene();
      this.setupCamera();
      if (this.isReducedMotion) {
        this.renderStaticFrame();
      } else {
        this.updateRunningState();
      }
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

    // Synchronize incident planar wavefront phase with coherent wave cycle
    const incidentSpeed = 0.35;
    for (let i = 0; i < this.incidentLines.length; i++) {
      const line = this.incidentLines[i];
      const phase = ((time * incidentSpeed + i / this.incidentLines.length) % 1.0);
      line.position.x = 2.0 - phase * 0.72; // advances toward slit plate (2.00 -> 1.28)
      const envelope = Math.sin(phase * Math.PI);
      (line.material as THREE.LineBasicMaterial).opacity = Math.max(0.12, envelope * 0.45);
    }

    // Cylindrical outgoing wavefront propagation from both slit apertures
    for (let i = 0; i < this.waveCount; i++) {
      // Phase cycle from 0 to 1
      const phase = ((time * waveSpeed + i / this.waveCount) % 1.0);
      const radius = phase * this.maxRadius + 0.12;

      // Smooth entrance from slit (no pop) and smooth extinction before observation screen
      const entrance = Math.min(1.0, phase * 4.0);
      const exit = Math.max(0.0, 1.0 - Math.pow(phase, 4.0));
      const envelope = Math.sin(phase * Math.PI) * entrance * exit;
      const alpha = Math.min(0.55, (envelope * 0.50) / Math.sqrt(radius * 0.7 + 0.3));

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
    if (this.mediaQueryList && this.boundReducedMotionChange) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }

    document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    this.container.removeEventListener("pointermove", this.boundPointerMove);
    this.container.removeEventListener("pointerleave", this.boundPointerLeave);

    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    this.clearScene();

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
