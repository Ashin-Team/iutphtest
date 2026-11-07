/**
 * Physics Laboratory 3 (lab-physics-3) 3D Scientific Visualization
 *
 * The Copper Dilatometer: A Precision Instrument in Linear Thermal Expansion
 *
 * Scientific Model:
 *   deltaL = alpha * L0 * (T - T0)
 *   L(T)   = L0 + deltaL
 *
 * Demonstration Parameters (illustrative educational model):
 *   L0     = 0.600 m (600 mm)
 *   T0     = 25.0 °C (ambient room temperature)
 *   Tfinal = 95.0 °C (steam-heated specimen temperature)
 *   deltaT = 70.0 K
 *   alpha  = 16.7e-6 K^-1 (representative copper linear thermal expansion coefficient)
 *   deltaL = 16.7e-6 * 0.600 * 70 = 0.0007014 m = 0.7014 mm
 *
 * Dial Indicator Mapping:
 *   1 full revolution (360 degrees = 2*pi radians) = 1.00 mm
 *   100 dial graduations = 0.01 mm per division
 *   For deltaL = 0.7014 mm:
 *   angle = (0.7014 / 1.00) * 360° = 252.504° (~252.5 degrees)
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// Scientific Constants & Pure Physics Model
// ============================================================================

export const EXPANSION_CONSTANTS = {
  material: "copper",
  alpha: 16.7e-6,              // 1/K (representative copper expansion coefficient)
  initialLengthMeters: 0.600,   // L0 in meters
  initialTempC: 25.0,           // T0 in °C
  targetTempC: 95.0,            // Tfinal in °C
  deltaTKelvin: 70.0,           // deltaT in K
  finalDeltaLMeters: 0.0007014, // deltaL in meters
  finalDeltaLMm: 0.7014,        // deltaL in mm
  dialMmPerRevolution: 1.0,     // 1.00 mm per 360° turn
  dialGraduations: 100,         // 100 divisions (0.01 mm each)
  timeConstantTau: 3.2,         // seconds (illustrative heating time constant)
  heatingDuration: 7.5,         // seconds of active heating
  holdDuration: 4.0,            // seconds of settled equilibrium hold
  coolingDuration: 2.5,         // seconds of smooth reset
  isDemonstrationModel: true,   // explicitly identified as educational demonstration
};

/**
 * Calculates linear thermal expansion in meters: deltaL = alpha * L0 * deltaT
 */
export function calculateLinearExpansionMeters(
  alpha: number,
  L0Meters: number,
  deltaTKelvin: number,
): number {
  if (
    !Number.isFinite(alpha) ||
    !Number.isFinite(L0Meters) ||
    !Number.isFinite(deltaTKelvin)
  ) {
    return 0;
  }
  if (alpha < 0 || L0Meters < 0) {
    return 0;
  }
  return alpha * L0Meters * deltaTKelvin;
}

export function metersToMm(meters: number): number {
  if (!Number.isFinite(meters)) return 0;
  return meters * 1000.0;
}

export function mmToMeters(mm: number): number {
  if (!Number.isFinite(mm)) return 0;
  return mm / 1000.0;
}

/**
 * Deterministic specimen heating temperature T(t) with exponential approach:
 * T(t) = T0 + (Tfinal - T0) * (1 - exp(-t / tau))
 */
export function calculateTemperatureC(
  initialC: number,
  targetC: number,
  timeSeconds: number,
  tauSeconds: number,
): number {
  if (
    !Number.isFinite(initialC) ||
    !Number.isFinite(targetC) ||
    !Number.isFinite(timeSeconds) ||
    !Number.isFinite(tauSeconds) ||
    tauSeconds <= 0
  ) {
    return initialC;
  }
  if (timeSeconds <= 0) return initialC;
  const progress = 1.0 - Math.exp(-timeSeconds / tauSeconds);
  const clampedProgress = Math.min(1.0, Math.max(0.0, progress));
  return initialC + (targetC - initialC) * clampedProgress;
}

/**
 * Calculates dial indicator rotation in radians.
 * Clockwise rotation corresponds to positive elongation.
 */
export function calculateDialAngleRadians(
  deltaLengthMm: number,
  mmPerRevolution: number = 1.0,
  initialAngleRad: number = 0,
): number {
  if (
    !Number.isFinite(deltaLengthMm) ||
    !Number.isFinite(mmPerRevolution) ||
    mmPerRevolution <= 0
  ) {
    return initialAngleRad;
  }
  const revolutions = deltaLengthMm / mmPerRevolution;
  return initialAngleRad + revolutions * 2.0 * Math.PI;
}

export function calculateDialAngleDegrees(
  deltaLengthMm: number,
  mmPerRevolution: number = 1.0,
): number {
  return (calculateDialAngleRadians(deltaLengthMm, mmPerRevolution) * 180.0) / Math.PI;
}

// ============================================================================
// Thermal Expansion 3D Visualization Scene
// ============================================================================

export class ThermalExpansionSimulation implements CourseVisualScene {
  private readonly container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private apparatusGroup: THREE.Group;

  // Mechanical Components
  private copperRodMesh!: THREE.Mesh;
  private copperMaterial!: THREE.MeshStandardMaterial;
  private plungerMesh!: THREE.Mesh;
  private dialNeedleGroup!: THREE.Group;
  private dialFaceMesh!: THREE.Mesh;
  private steamVaporGroup!: THREE.Group;
  private vaporSprites: { sprite: THREE.Mesh; seed: number; baseY: number }[] = [];

  // Physical Dimensions & Coordinates in dimensionless scene space
  // Fixed clamp anchored at x = -2.2, resting free end at x = +1.4 (L_rest = 3.6 units)
  private readonly fixedX = -2.2;
  private readonly restingFreeX = 1.4;
  private readonly rodRestLength = 3.6;
  // Scaled visual tip amplification for high-clarity phone presentation
  // (Dial indicator remains mathematically exact 1:1 with deltaL)
  private readonly visualDisplacementGain = 0.18; // illustrative tip motion factor

  // GPU Resource Tracking
  private disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

  // Lifecycle & State
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private isReducedMotion = false;
  private lastTime = 0;
  private cycleTime = 0;
  private isVisible = true;
  private isOffscreen = false;

  // Interactive mouse parallax
  private targetPointer = new THREE.Vector2(0, 0);
  private currentPointer = new THREE.Vector2(0, 0);
  private heroElement: HTMLElement | null = null;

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

  // Current physics state (for inspection and tests)
  public currentTemperatureC = EXPANSION_CONSTANTS.initialTempC;
  public currentDeltaLMm = 0;
  public currentDialAngleDeg = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.apparatusGroup = new THREE.Group();
    this.scene.add(this.apparatusGroup);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);

    this.canvas = document.createElement("canvas");
    this.canvas.className = "thermal-expansion-hero-canvas";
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
      console.warn("[ThermalExpansionSimulation] WebGL initialization failed; fallback required:", err);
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
    const maxDpr = isMobile ? 1.2 : 1.6;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  private track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(obj: T): T {
    this.disposables.push(obj);
    return obj;
  }

  // ==========================================================================
  // Scene Construction & PBR Materials
  // ==========================================================================

  private buildScene(): void {
    this.setupLighting();
    this.buildBaseRail();
    this.buildFixedClamp();
    this.buildSteamJacket();
    this.buildCopperRod();
    this.buildDialIndicator();
    this.buildPlumbingAndSensors();
    this.buildSteamVaporCues();
    this.buildContactShadow();
  }

  private setupLighting(): void {
    // Broad cool key light defining machined steel bevels and dial face
    const keyLight = new THREE.DirectionalLight(0xe4f0fb, 2.4);
    keyLight.position.set(3.5, 4.2, 4.8);
    this.scene.add(keyLight);

    // Warm specular fill enhancing natural copper reflectance
    const warmFill = new THREE.DirectionalLight(0xffd1ad, 1.1);
    warmFill.position.set(-2.0, -1.0, 3.2);
    this.scene.add(warmFill);

    // Cool cyan rim backlight separating apparatus from deep background
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 1.4);
    rimLight.position.set(-3.8, 3.5, -3.0);
    this.scene.add(rimLight);

    // Subtle ambient light keeping mechanical recesses readable
    const ambientLight = new THREE.AmbientLight(0x1a2334, 0.7);
    this.scene.add(ambientLight);
  }

  private buildBaseRail(): void {
    // Heavy brushed gunmetal base rail
    const railGeo = this.track(new THREE.BoxGeometry(5.4, 0.22, 0.65));
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x18202d,
        metalness: 0.88,
        roughness: 0.32,
      }),
    );
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0.05, -0.72, 0);
    this.apparatusGroup.add(rail);

    // Dovetail guidance runners along rail top
    const runnerGeo = this.track(new THREE.BoxGeometry(5.2, 0.04, 0.08));
    const runnerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x303c4f,
        metalness: 0.92,
        roughness: 0.25,
      }),
    );
    const frontRunner = new THREE.Mesh(runnerGeo, runnerMat);
    frontRunner.position.set(0.05, -0.60, 0.18);
    const rearRunner = new THREE.Mesh(runnerGeo, runnerMat);
    rearRunner.position.set(0.05, -0.60, -0.18);
    this.apparatusGroup.add(frontRunner, rearRunner);

    // Machined isolation feet at 4 corners
    const footGeo = this.track(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 16));
    const footMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x0f151f,
        metalness: 0.7,
        roughness: 0.6,
      }),
    );
    const footPositions = [
      [-2.4, -0.85, 0.22],
      [-2.4, -0.85, -0.22],
      [2.5, -0.85, 0.22],
      [2.5, -0.85, -0.22],
    ];
    for (const [x, y, z] of footPositions) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(x, y, z);
      this.apparatusGroup.add(foot);
    }
  }

  private buildFixedClamp(): void {
    const steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x222c3d,
        metalness: 0.85,
        roughness: 0.35,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc89e42,
        metalness: 0.88,
        roughness: 0.28,
      }),
    );

    // Heavy mounting pillar anchored to the rail
    const clampBaseGeo = this.track(new THREE.BoxGeometry(0.48, 0.74, 0.44));
    const clampBase = new THREE.Mesh(clampBaseGeo, steelMat);
    clampBase.position.set(this.fixedX, -0.32, 0);
    this.apparatusGroup.add(clampBase);

    // Clamp jaw collar holding the left end of the copper rod
    const jawCollarGeo = this.track(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 24));
    const jawCollar = new THREE.Mesh(jawCollarGeo, steelMat);
    jawCollar.rotation.z = Math.PI / 2;
    jawCollar.position.set(this.fixedX, 0.0, 0);
    this.apparatusGroup.add(jawCollar);

    // Precision knurled brass clamping screw on top
    const screwStemGeo = this.track(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 16));
    const screwStem = new THREE.Mesh(screwStemGeo, brassMat);
    screwStem.position.set(this.fixedX, 0.16, 0);

    const screwHeadGeo = this.track(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 24));
    const screwHead = new THREE.Mesh(screwHeadGeo, brassMat);
    screwHead.position.set(this.fixedX, 0.26, 0);

    this.apparatusGroup.add(screwStem, screwHead);
  }

  private buildSteamJacket(): void {
    const sleeveMetalMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x283446,
        metalness: 0.86,
        roughness: 0.38,
      }),
    );
    const glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x7fa2c4,
        metalness: 0.1,
        roughness: 0.12,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
      }),
    );

    // Cutaway steam jacket revealing the internal specimen
    // Span: x in [-1.8, 1.0] -> length = 2.8, center = -0.4
    const sleeveLength = 2.8;
    const sleeveCenterX = -0.4;

    // Engineered lower sleeve trough (opaque dark steel)
    const troughGeo = this.track(
      new THREE.CylinderGeometry(0.16, 0.16, sleeveLength, 32, 1, false, Math.PI * 0.75, Math.PI * 1.5),
    );
    const trough = new THREE.Mesh(troughGeo, sleeveMetalMat);
    trough.rotation.z = Math.PI / 2;
    trough.position.set(sleeveCenterX, 0, 0);
    this.apparatusGroup.add(trough);

    // Borosilicate observation window (upper-front open cutaway)
    const windowGeo = this.track(
      new THREE.CylinderGeometry(0.162, 0.162, sleeveLength - 0.2, 32, 1, false, -Math.PI * 0.25, Math.PI * 0.65),
    );
    const glassWindow = new THREE.Mesh(windowGeo, glassMat);
    glassWindow.rotation.z = Math.PI / 2;
    glassWindow.position.set(sleeveCenterX, 0, 0);
    this.apparatusGroup.add(glassWindow);

    // Machined manifold collars at left and right sleeve terminations
    const manifoldGeo = this.track(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 28));
    const leftManifold = new THREE.Mesh(manifoldGeo, sleeveMetalMat);
    leftManifold.rotation.z = Math.PI / 2;
    leftManifold.position.set(-1.8, 0, 0);

    const rightManifold = new THREE.Mesh(manifoldGeo, sleeveMetalMat);
    rightManifold.rotation.z = Math.PI / 2;
    rightManifold.position.set(1.0, 0, 0);

    this.apparatusGroup.add(leftManifold, rightManifold);

    // Saddle support brackets from rail to sleeve
    const saddleGeo = this.track(new THREE.BoxGeometry(0.18, 0.62, 0.36));
    const leftSaddle = new THREE.Mesh(saddleGeo, sleeveMetalMat);
    leftSaddle.position.set(-1.15, -0.36, 0);

    const rightSaddle = new THREE.Mesh(saddleGeo, sleeveMetalMat);
    rightSaddle.position.set(0.45, -0.36, 0);

    this.apparatusGroup.add(leftSaddle, rightSaddle);
  }

  private buildCopperRod(): void {
    // Copper specimen: anchored at fixedX (-2.2), extending rightward to restingFreeX (+1.4)
    // Resting length L0 = 3.6 units in scene coordinate space
    const rodRadius = 0.058;
    // Geometry centered at (rodRestLength/2, 0, 0) so scaling from x=0 expands rightward
    const rodGeo = this.track(new THREE.CylinderGeometry(rodRadius, rodRadius, this.rodRestLength, 32));
    // Rotate geometry so cylinder axis lies along X, oriented from 0 to +L
    rodGeo.rotateZ(-Math.PI / 2);
    rodGeo.translate(this.rodRestLength / 2, 0, 0);

    // Premium realistic copper material
    this.copperMaterial = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd97543,     // unmistakable radiant metallic copper
        metalness: 0.95,
        roughness: 0.22,
      }),
    );

    this.copperRodMesh = new THREE.Mesh(rodGeo, this.copperMaterial);
    // Position root at fixed clamping block
    this.copperRodMesh.position.set(this.fixedX, 0, 0);
    this.apparatusGroup.add(this.copperRodMesh);
  }

  private buildPlumbingAndSensors(): void {
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4a742,
        metalness: 0.88,
        roughness: 0.26,
      }),
    );
    const hoseMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x151b26,
        metalness: 0.4,
        roughness: 0.65,
      }),
    );

    // Steam inlet fitting on top of left manifold
    const inletNippleGeo = this.track(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 16));
    const inletNipple = new THREE.Mesh(inletNippleGeo, brassMat);
    inletNipple.position.set(-1.65, 0.22, 0);

    // Flexible steam hose curving rearward
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.65, 0.28, 0),
      new THREE.Vector3(-1.75, 0.55, -0.2),
      new THREE.Vector3(-2.15, 0.62, -0.45),
      new THREE.Vector3(-2.6, 0.42, -0.7),
    ]);
    const hoseGeo = this.track(new THREE.TubeGeometry(hoseCurve, 24, 0.035, 12, false));
    const steamHose = new THREE.Mesh(hoseGeo, hoseMat);
    this.apparatusGroup.add(inletNipple, steamHose);

    // Condensate drain fitting on underside of right manifold
    const drainNipple = new THREE.Mesh(inletNippleGeo, brassMat);
    drainNipple.position.set(0.85, -0.22, 0);

    const drainPipeGeo = this.track(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 16));
    const drainPipe = new THREE.Mesh(drainPipeGeo, hoseMat);
    drainPipe.position.set(0.85, -0.42, 0);
    this.apparatusGroup.add(drainNipple, drainPipe);

    // Thermocouple probe port in central sleeve
    const probeGeo = this.track(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 16));
    const probeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xaec0d4,
        metalness: 0.9,
        roughness: 0.25,
      }),
    );
    const probe = new THREE.Mesh(probeGeo, probeMat);
    probe.position.set(-0.35, 0.22, 0);

    const probeWire = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8)),
      hoseMat,
    );
    probeWire.position.set(-0.35, 0.45, 0);
    this.apparatusGroup.add(probe, probeWire);
  }

  private buildDialIndicator(): void {
    const steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x232c3c,
        metalness: 0.88,
        roughness: 0.3,
      }),
    );
    const chromeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd8e4f0,
        metalness: 0.95,
        roughness: 0.18,
      }),
    );

    // Heavy upright support pillar holding the dial indicator
    const pillarGeo = this.track(new THREE.BoxGeometry(0.42, 1.15, 0.42));
    const pillar = new THREE.Mesh(pillarGeo, steelMat);
    pillar.position.set(2.05, -0.12, 0);
    this.apparatusGroup.add(pillar);

    // Horizontal spindle guide sleeve holding the plunger
    const spindleSleeveGeo = this.track(new THREE.CylinderGeometry(0.065, 0.065, 0.55, 24));
    const spindleSleeve = new THREE.Mesh(spindleSleeveGeo, steelMat);
    spindleSleeve.rotation.z = Math.PI / 2;
    spindleSleeve.position.set(1.75, 0, 0);
    this.apparatusGroup.add(spindleSleeve);

    // Plunger (Spindle): connects mechanically with free end of copper rod at restingFreeX
    // Length = 0.58, centered so its left tip is initially at x = restingFreeX
    const plungerLength = 0.58;
    const plungerRadius = 0.024;
    const plungerGeo = this.track(new THREE.CylinderGeometry(plungerRadius, plungerRadius, plungerLength, 20));
    plungerGeo.rotateZ(-Math.PI / 2);
    // Tip at x = 0 in local coordinates
    plungerGeo.translate(plungerLength / 2, 0, 0);

    this.plungerMesh = new THREE.Mesh(plungerGeo, chromeMat);
    this.plungerMesh.position.set(this.restingFreeX, 0, 0);
    this.apparatusGroup.add(this.plungerMesh);

    // Hardened contact anvil sphere on plunger tip
    const anvilGeo = this.track(new THREE.SphereGeometry(0.032, 16, 16));
    const anvil = new THREE.Mesh(anvilGeo, chromeMat);
    this.plungerMesh.add(anvil);

    // Dial Casing & Face: positioned above the spindle, facing camera obliquely
    const dialRadius = 0.68;
    const dialDepth = 0.18;
    const dialGroup = new THREE.Group();
    // Offset above spindle and angled toward camera for optimal legibility
    dialGroup.position.set(1.95, 0.52, 0.08);
    dialGroup.rotation.y = -0.26; // ~15° face angle toward viewer
    dialGroup.rotation.x = 0.08;  // subtle tilt up

    // Outer cylindrical casing
    const casingGeo = this.track(new THREE.CylinderGeometry(dialRadius, dialRadius, dialDepth, 48));
    const casing = new THREE.Mesh(casingGeo, steelMat);
    casing.rotation.x = Math.PI / 2;
    dialGroup.add(casing);

    // Chrome bezel ring
    const bezelGeo = this.track(new THREE.TorusGeometry(dialRadius, 0.035, 16, 48));
    const bezel = new THREE.Mesh(bezelGeo, chromeMat);
    bezel.position.set(0, 0, dialDepth / 2 + 0.01);
    dialGroup.add(bezel);

    // Dial Face Texture (Crisp offscreen canvas, generated once)
    const dialTexture = this.createDialFaceTexture();
    const faceGeo = this.track(new THREE.CircleGeometry(dialRadius - 0.02, 48));
    const faceMat = this.track(
      new THREE.MeshStandardMaterial({
        map: dialTexture,
        roughness: 0.35,
        metalness: 0.1,
      }),
    );
    this.dialFaceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.dialFaceMesh.position.set(0, 0, dialDepth / 2 + 0.015);
    dialGroup.add(this.dialFaceMesh);

    // Precision Dial Pointer Needle
    this.dialNeedleGroup = new THREE.Group();
    this.dialNeedleGroup.position.set(0, 0, dialDepth / 2 + 0.022);

    // Tapered pointer blade
    const needleBladeGeo = this.track(new THREE.ConeGeometry(0.028, dialRadius * 0.84, 16));
    // Point upwards (at 12 o'clock, 0 graduation)
    needleBladeGeo.translate(0, (dialRadius * 0.84) / 2, 0);
    const needleMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,     // signature precision cyan
        emissive: 0x228fa8,
        metalness: 0.9,
        roughness: 0.2,
      }),
    );
    const needleBlade = new THREE.Mesh(needleBladeGeo, needleMat);
    this.dialNeedleGroup.add(needleBlade);

    // Center hub cap & counterweight teardrop
    const hubGeo = this.track(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 24));
    const hubMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x161e2a,
        metalness: 0.85,
        roughness: 0.3,
      }),
    );
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.x = Math.PI / 2;

    const counterWeightGeo = this.track(new THREE.BoxGeometry(0.03, 0.12, 0.015));
    counterWeightGeo.translate(0, -0.06, 0);
    const counterWeight = new THREE.Mesh(counterWeightGeo, hubMat);

    this.dialNeedleGroup.add(hub, counterWeight);
    dialGroup.add(this.dialNeedleGroup);

    // Protective glass lens
    const lensGeo = this.track(new THREE.CircleGeometry(dialRadius - 0.01, 32));
    const lensMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
        roughness: 0.08,
      }),
    );
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0, dialDepth / 2 + 0.028);
    dialGroup.add(lens);

    this.apparatusGroup.add(dialGroup);
  }

  private createDialFaceTexture(): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;

    const center = size / 2;
    const radius = size * 0.44;

    // Dial background: elegant dark-slate academic face
    ctx.fillStyle = "#151c27";
    ctx.beginPath();
    ctx.arc(center, center, radius + 15, 0, Math.PI * 2);
    ctx.fill();

    // Subtle inner bezel ring
    ctx.strokeStyle = "#38475c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 100 graduations: 0.01 mm per division, full revolution = 1.00 mm
    // 0 is at top (12 o'clock, -PI/2 in canvas angle)
    for (let i = 0; i < 100; i++) {
      const angle = -Math.PI / 2 + (i / 100) * Math.PI * 2;
      const isMajor = i % 10 === 0;
      const isMedium = i % 5 === 0 && !isMajor;

      const tickLength = isMajor ? 32 : isMedium ? 20 : 12;
      const innerR = radius - tickLength;
      const outerR = radius;

      const x1 = center + Math.cos(angle) * innerR;
      const y1 = center + Math.sin(angle) * innerR;
      const x2 = center + Math.cos(angle) * outerR;
      const y2 = center + Math.sin(angle) * outerR;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor ? "#ffffff" : isMedium ? "#c0d4ec" : "#687a92";
      ctx.lineWidth = isMajor ? 6 : isMedium ? 4 : 2;
      ctx.stroke();

      // Major numbers (0, 10, 20, ..., 90)
      if (isMajor) {
        const textR = radius - 62;
        const tx = center + Math.cos(angle) * textR;
        const ty = center + Math.sin(angle) * textR;

        ctx.font = "bold 36px sans-serif";
        ctx.fillStyle = i === 0 ? "#56d8f5" : "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), tx, ty);
      }
    }

    // Dial technical legend
    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#56d8f5";
    ctx.textAlign = "center";
    ctx.fillText("0.01 mm", center, center - 95);

    ctx.font = "600 22px sans-serif";
    ctx.fillStyle = "#a2b8d0";
    ctx.fillText("LINEAR EXPANSION", center, center + 78);

    ctx.font = "500 18px sans-serif";
    ctx.fillStyle = "#7b93ae";
    ctx.fillText("COPPER  α = 16.7×10⁻⁶ / K", center, center + 110);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private buildSteamVaporCues(): void {
    this.steamVaporGroup = new THREE.Group();
    // Restrained, soft vapor particles near steam inlet (x = -1.65, y = 0.28)
    const vaporMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x8ec7eb,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      }),
    );
    const vaporGeo = this.track(new THREE.SphereGeometry(0.045, 8, 8));

    for (let i = 0; i < 6; i++) {
      const sprite = new THREE.Mesh(vaporGeo, vaporMat.clone());
      this.track(sprite.material as THREE.Material);
      const seed = i * 1.35;
      const baseY = 0.28 + (i % 3) * 0.08;
      sprite.position.set(-1.65 + (Math.sin(seed) * 0.04), baseY, (Math.cos(seed) * 0.04));
      this.steamVaporGroup.add(sprite);
      this.vaporSprites.push({ sprite, seed, baseY });
    }
    this.apparatusGroup.add(this.steamVaporGroup);
  }

  private buildContactShadow(): void {
    // Soft ambient contact shadow grounding the rail into the page backdrop
    const shadowGeo = this.track(new THREE.PlaneGeometry(5.8, 1.4));
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(128, 64, 10, 128, 64, 120);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    grad.addColorStop(0.5, "rgba(0, 0, 0, 0.25)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    );
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.05, -0.92, 0);
    this.apparatusGroup.add(shadow);
  }

  // ==========================================================================
  // Camera Framing & Responsive Breakpoints
  // ==========================================================================

  private setupCamera(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || 420;
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;

    const isMobile = width < 700;
    if (isMobile) {
      // Mobile framing (e.g. 360-390px A54):
      // Slightly elevated oblique perspective ensuring rail, clamp, jacket, and gauge face are legible
      const fit = Math.max(1.0, Math.min(1.4, 1.22 / Math.max(0.65, aspect)));
      this.camera.position.set(0.35, 1.72 * fit, 5.6 * fit);
      this.camera.lookAt(new THREE.Vector3(0.2, 0.08, 0));
    } else if (width < 900) {
      // Tablet column (700-899px)
      const dist = Math.max(1.0, 1.25 / aspect);
      this.camera.position.set(0.35 * dist, 1.45 * dist, 5.7 * dist);
      this.camera.lookAt(new THREE.Vector3(0.1, -0.08, 0));
    } else if (width < 1200) {
      // Compact desktop (900-1199px)
      const dist = Math.max(1.0, 1.15 / aspect);
      this.camera.position.set(0.35 * dist, 1.5, 5.5 * dist);
      this.camera.lookAt(new THREE.Vector3(0.05, -0.1, 0));
    } else {
      // Full desktop (>= 1200px): balanced studio oblique view
      this.camera.position.set(0.35, 1.5, 5.3);
      this.camera.lookAt(new THREE.Vector3(0.05, -0.1, 0));
    }
    this.camera.updateProjectionMatrix();
  }

  // ==========================================================================
  // Lifecycle & Observers
  // ==========================================================================

  private setupObservers(): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.disposedOrLost()) return;
      this.updateRendererSize();
      this.setupCamera();
      if (this.isReducedMotion) {
        this.render();
      }
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        this.isOffscreen = !entry.isIntersecting;
        this.evaluateRunningState();
      }
    });
    this.intersectionObserver.observe(this.container);

    this.boundVisibilityChange = () => {
      this.isVisible = document.visibilityState === "visible";
      if (this.isVisible) {
        this.lastTime = performance.now();
      }
      this.evaluateRunningState();
    };
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    if (typeof window !== "undefined" && window.matchMedia) {
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.boundReducedMotionChange = (e: MediaQueryListEvent) => {
        this.isReducedMotion = e.matches;
        if (this.isReducedMotion) {
          this.renderStaticFrame();
        } else {
          this.startLoop();
        }
      };
      this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
    }

    // Attach gentle pointer parallax to parent hero section (receives events)
    this.heroElement = this.container.closest<HTMLElement>(".course-hero") || this.container.parentElement;
    if (this.heroElement) {
      this.boundPointerMove = (e: MouseEvent) => {
        if (window.innerWidth < 700) return; // disable parallax on mobile
        const rect = this.heroElement!.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        this.targetPointer.set(nx * 0.05, ny * 0.04);
      };
      this.boundPointerLeave = () => {
        this.targetPointer.set(0, 0);
      };
      this.heroElement.addEventListener("pointermove", this.boundPointerMove, { passive: true });
      this.heroElement.addEventListener("pointerleave", this.boundPointerLeave, { passive: true });
    }

    // Context loss / restoration
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.state = "context-lost";
      this.container.setAttribute("data-motion", "context-lost");
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
    };
    this.boundContextRestored = () => {
      this.clearScene();
      this.buildScene();
      this.setupCamera();
      if (this.isReducedMotion) {
        this.renderStaticFrame();
      } else {
        this.startLoop();
      }
    };
    this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
  }

  private disposedOrLost(): boolean {
    return this.state === "disposed" || this.state === "context-lost" || !this.renderer;
  }

  private updateRendererSize(): void {
    if (!this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || 420;
    this.updatePixelRatio();
    this.renderer.setSize(width, height, false);
  }

  private evaluateRunningState(): void {
    if (this.isReducedMotion || this.state === "disposed" || this.state === "context-lost") return;
    const shouldRun = this.isVisible && !this.isOffscreen;
    if (shouldRun && this.state !== "running") {
      this.startLoop();
    } else if (!shouldRun && this.state === "running") {
      this.pauseLoop();
    }
  }

  private startLoop(): void {
    if (this.animationFrameId !== null) return;
    this.state = "running";
    this.container.setAttribute("data-motion", "running");
    this.lastTime = performance.now();
    this.updateRendererSize();

    const tick = (now: number) => {
      if (this.state !== "running") return;
      const deltaSec = Math.min(0.1, (now - this.lastTime) / 1000.0);
      this.lastTime = now;
      this.updatePhysics(deltaSec);
      this.render();
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
  }

  private pauseLoop(): void {
    this.state = "paused";
    this.container.setAttribute("data-motion", "paused");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  // ==========================================================================
  // Physics Synchronization & Simulation Clock
  // ==========================================================================

  private updatePhysics(deltaSec: number): void {
    this.cycleTime += deltaSec;
    const totalCycle =
      EXPANSION_CONSTANTS.heatingDuration +
      EXPANSION_CONSTANTS.holdDuration +
      EXPANSION_CONSTANTS.coolingDuration; // 7.5 + 4.0 + 2.5 = 14.0 s

    const phaseTime = this.cycleTime % totalCycle;

    let effectiveHeatingTime = 0;
    if (phaseTime < EXPANSION_CONSTANTS.heatingDuration) {
      // Phase 1: Heating up
      effectiveHeatingTime = phaseTime;
    } else if (
      phaseTime <
      EXPANSION_CONSTANTS.heatingDuration + EXPANSION_CONSTANTS.holdDuration
    ) {
      // Phase 2: Settled equilibrium hold at Tfinal
      effectiveHeatingTime = 999.0;
    } else {
      // Phase 3: Gentle return / rest
      const coolProgress =
        (phaseTime - (EXPANSION_CONSTANTS.heatingDuration + EXPANSION_CONSTANTS.holdDuration)) /
        EXPANSION_CONSTANTS.coolingDuration;
      // Exponential cooling retrace
      const tauCool = 1.0;
      const coolFactor = Math.exp(-coolProgress * 4.0);
      effectiveHeatingTime = EXPANSION_CONSTANTS.timeConstantTau * Math.log(1.0 / Math.max(0.001, 1.0 - coolFactor));
    }

    // Calculate synchronized temperature
    const tempC = calculateTemperatureC(
      EXPANSION_CONSTANTS.initialTempC,
      EXPANSION_CONSTANTS.targetTempC,
      effectiveHeatingTime,
      EXPANSION_CONSTANTS.timeConstantTau,
    );
    this.applyPhysicalState(tempC);

    // Update steam vapor motion
    const vaporActive = phaseTime < EXPANSION_CONSTANTS.heatingDuration + EXPANSION_CONSTANTS.holdDuration;
    for (const v of this.vaporSprites) {
      if (vaporActive) {
        const drift = ((this.cycleTime * 0.4 + v.seed) % 1.0);
        v.sprite.position.y = v.baseY + drift * 0.22;
        (v.sprite.material as THREE.MeshBasicMaterial).opacity = Math.sin(drift * Math.PI) * 0.22;
      } else {
        (v.sprite.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }

    // Damped desktop mouse parallax
    this.currentPointer.lerp(this.targetPointer, 0.05);
    this.apparatusGroup.rotation.y = this.currentPointer.x;
    this.apparatusGroup.rotation.x = -this.currentPointer.y;
  }

  /**
   * Applies a given temperature state deterministically to all apparatus meshes.
   * Needle rotation, displacement, and material color track the exact same temperature.
   */
  public applyPhysicalState(tempC: number): void {
    this.currentTemperatureC = tempC;
    const deltaT = tempC - EXPANSION_CONSTANTS.initialTempC;

    // Pure physics expansion in meters and mm
    const deltaLMeters = calculateLinearExpansionMeters(
      EXPANSION_CONSTANTS.alpha,
      EXPANSION_CONSTANTS.initialLengthMeters,
      deltaT,
    );
    this.currentDeltaLMm = metersToMm(deltaLMeters);

    // Exact needle angle from elementary dial ratio (1.00 mm = 360°)
    const dialAngleRad = calculateDialAngleRadians(
      this.currentDeltaLMm,
      EXPANSION_CONSTANTS.dialMmPerRevolution,
    );
    this.currentDialAngleDeg = (dialAngleRad * 180.0) / Math.PI;

    // 1. Rotate Dial Needle: clockwise as elongation grows
    if (this.dialNeedleGroup) {
      this.dialNeedleGroup.rotation.z = -dialAngleRad;
    }

    // 2. Displace Copper Rod Free End & Plunger Contact
    // Free end moves rightward by visual tip expansion; plunger follows seamlessly
    const visualTipDelta = (this.currentDeltaLMm / EXPANSION_CONSTANTS.finalDeltaLMm) * this.visualDisplacementGain;
    const currentFreeX = this.restingFreeX + visualTipDelta;

    if (this.copperRodMesh) {
      // Mesh length scales from fixed base at x = -2.2
      const currentLength = this.rodRestLength + visualTipDelta;
      this.copperRodMesh.scale.x = currentLength / this.rodRestLength;
    }

    if (this.plungerMesh) {
      // Plunger tip stays in exact mechanical contact with the expanding copper rod
      this.plungerMesh.position.x = currentFreeX;
    }

    // 3. Subtle copper thermal warmth sheen (completely sub-100°C safe tone)
    if (this.copperMaterial) {
      const heatFrac = Math.max(0, Math.min(1, deltaT / EXPANSION_CONSTANTS.deltaTKelvin));
      // Restrained tone shift from cool copper (0xc86a3d) to warm steam copper (0xdb7e52)
      this.copperMaterial.color.setRGB(
        0.78 + heatFrac * 0.08,
        0.41 + heatFrac * 0.08,
        0.24 + heatFrac * 0.08,
      );
    }
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Settled equilibrium state: T = 95°C, deltaL = 0.7014 mm, needle at 252.5°
    this.applyPhysicalState(EXPANSION_CONSTANTS.targetTempC);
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

  private clearScene(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];
    this.vaporSprites = [];

    while (this.apparatusGroup.children.length > 0) {
      this.apparatusGroup.remove(this.apparatusGroup.children[0]);
    }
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

    if (this.heroElement) {
      this.heroElement.removeEventListener("pointermove", this.boundPointerMove);
      this.heroElement.removeEventListener("pointerleave", this.boundPointerLeave);
      this.heroElement = null;
    }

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
  return new ThermalExpansionSimulation(container);
}

export default initCourseVisual;
