/**
 * Physics Laboratory 3 (lab-physics-3) 3D Scientific Visualization
 *
 * The Precision Dilatometer: High-Resolution Linear Thermal Expansion Apparatus
 *
 * Scientific Model:
 *   deltaL = alpha * L0 * (T - T0)
 *   L(T)   = L0 + deltaL
 *
 * Demonstration Parameters (illustrative educational model):
 *   L0     = 0.600 m (600 mm reference specimen length)
 *   T0     = 25.0 °C (ambient laboratory temperature)
 *   Tfinal = 95.0 °C (saturated steam-heated specimen temperature)
 *   deltaT = 70.0 K
 *   alpha  = 16.7e-6 K^-1 (representative copper linear thermal expansion coefficient)
 *   deltaL = 16.7e-6 * 0.600 * 70 = 0.0007014 m = 0.7014 mm
 *
 * Dial Indicator Metrology:
 *   Primary Dial: 1 full revolution (360° = 2*pi rad) = 1.00 mm (100 divisions, 0.01 mm each)
 *   Sub-dial (revolution counter): 0 to 5 mm (1 revolution = 5 mm)
 *   For deltaL = 0.7014 mm:
 *     Primary needle angle = (0.7014 / 1.00) * 360° = 252.504° (~252.5 degrees)
 *     Sub-dial needle angle = (0.7014 / 5.00) * 360° = 50.50°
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
  rodRestLengthScene: 3.6,      // 3.6 scene units corresponding to 0.600m specimen
  sceneUnitsPerMeter: 6.0,      // 3.6 / 0.600 = 6.0 scene units per meter
  finalDeltaLScene: 0.0042084,  // 0.0007014 * 6.0 = 0.0042084 scene units (exact 1:1 physical displacement)
  dialMmPerRevolution: 1.0,     // 1.00 mm per 360° turn on primary dial
  dialGraduations: 100,         // 100 divisions (0.01 mm each)
  subDialMaxMm: 5.0,            // 5 mm full scale on revolution sub-dial
  // Pedagogical continuous thermal cycle profile (27.0 seconds total)
  baselineDuration: 3.0,        // seconds at cold ambient 25°C
  heatingDuration: 9.0,         // seconds of smooth monotonic heating 25°C -> 95°C
  holdDuration: 5.0,            // seconds of steady equilibrium at 95°C
  coolingDuration: 8.0,         // seconds of smooth monotonic cooling 95°C -> 25°C
  restDuration: 2.0,            // seconds of baseline rest before next cycle
  totalCycleDuration: 27.0,     // 3.0 + 9.0 + 5.0 + 8.0 + 2.0 = 27.0 s
  timeConstantTau: 3.2,         // analytical reference time constant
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
 * C^2 continuous smootherstep polynomial: S(u) = 6u^5 - 15u^4 + 10u^3.
 * Has exactly zero first and second derivatives at endpoints u=0 and u=1.
 */
export function smootherstep(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  return clamped * clamped * clamped * (clamped * (clamped * 6 - 15) + 10);
}

export interface ThermalCycleSample {
  phase: "baseline" | "heating" | "equilibrium" | "cooling" | "rest";
  temperatureC: number;
  deltaTKelvin: number;
  deltaLMeters: number;
  deltaLMm: number;
  deltaLScene: number;
  dialAngleRad: number;
  dialAngleDeg: number;
  subDialAngleRad: number;
  steamIntensity: number;
  thermometerHeight: number;
  heatGlowFraction: number;
}

/**
 * Pure, continuous pedagogical thermal cycle sampler.
 * Guarantees C^1 continuity across all phase boundaries and cycle restarts with zero jumps.
 */
export function sampleThermalCycle(tSeconds: number): ThermalCycleSample {
  const {
    baselineDuration,
    heatingDuration,
    holdDuration,
    coolingDuration,
    totalCycleDuration,
    initialTempC,
    targetTempC,
    deltaTKelvin,
    alpha,
    initialLengthMeters,
    dialMmPerRevolution,
    subDialMaxMm,
    sceneUnitsPerMeter,
  } = EXPANSION_CONSTANTS;

  const phaseTime = ((tSeconds % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;

  let phase: ThermalCycleSample["phase"] = "baseline";
  let tempC = initialTempC;
  let steamIntensity = 0.0;

  if (phaseTime < baselineDuration) {
    phase = "baseline";
    tempC = initialTempC;
    steamIntensity = 0.0;
  } else if (phaseTime < baselineDuration + heatingDuration) {
    phase = "heating";
    const u = (phaseTime - baselineDuration) / heatingDuration;
    const s = smootherstep(u);
    tempC = initialTempC + deltaTKelvin * s;
    steamIntensity = Math.min(1.0, u * 2.0);
  } else if (phaseTime < baselineDuration + heatingDuration + holdDuration) {
    phase = "equilibrium";
    tempC = targetTempC;
    steamIntensity = 1.0;
  } else if (phaseTime < baselineDuration + heatingDuration + holdDuration + coolingDuration) {
    phase = "cooling";
    const w = (phaseTime - (baselineDuration + heatingDuration + holdDuration)) / coolingDuration;
    const s = smootherstep(w);
    tempC = targetTempC - deltaTKelvin * s;
    steamIntensity = Math.max(0.0, 1.0 - w * 2.0);
  } else {
    phase = "rest";
    tempC = initialTempC;
    steamIntensity = 0.0;
  }

  const deltaT = tempC - initialTempC;
  const deltaLMeters = calculateLinearExpansionMeters(alpha, initialLengthMeters, deltaT);
  const deltaLMm = metersToMm(deltaLMeters);
  const deltaLScene = deltaLMeters * sceneUnitsPerMeter;

  const dialAngleRad = calculateDialAngleRadians(deltaLMm, dialMmPerRevolution);
  const dialAngleDeg = (dialAngleRad * 180.0) / Math.PI;
  const subDialAngleRad = (deltaLMm / subDialMaxMm) * 2.0 * Math.PI;

  const tempFrac = Math.max(0, Math.min(1, (tempC - 20) / 80));
  const heatGlowFraction = Math.max(0, Math.min(1, deltaT / deltaTKelvin));

  return {
    phase,
    temperatureC: tempC,
    deltaTKelvin: deltaT,
    deltaLMeters,
    deltaLMm,
    deltaLScene,
    dialAngleRad,
    dialAngleDeg,
    subDialAngleRad,
    steamIntensity,
    thermometerHeight: tempFrac,
    heatGlowFraction,
  };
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
 * Calculates primary dial indicator rotation in radians.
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
  private lightsGroup: THREE.Group;

  // Key Mechanical Components
  private copperRodMesh!: THREE.Mesh;
  private copperMaterial!: THREE.MeshStandardMaterial;
  private plungerMesh!: THREE.Mesh;
  public dialGroup!: THREE.Group;
  public dialBoundsBox = new THREE.Box3();
  private dialNeedleGroup!: THREE.Group;
  private subDialNeedleGroup!: THREE.Group;
  private dialFaceMesh!: THREE.Mesh;
  private thermometerFluidMesh!: THREE.Mesh;
  private chamberInternalGlowLight!: THREE.PointLight;

  // Volumetric Atmospheric Steam System
  private steamVaporGroup!: THREE.Group;
  private steamParticles: {
    mesh: THREE.Mesh;
    basePos: THREE.Vector3;
    velocity: THREE.Vector3;
    age: number;
    lifespan: number;
    initialScale: number;
    maxScale: number;
    maxOpacity: number;
  }[] = [];

  // Physical Dimensions in dimensionless scene space
  // Fixed clamp anchored at x = -2.25, resting free end at x = +1.35 (L_rest = 3.6 units)
  // Specimen reference length L0 = 0.600m => scale = 3.6 / 0.600 = 6.0 scene units per meter
  private readonly fixedX = -2.25;
  private readonly restingFreeX = 1.35;
  private readonly rodRestLength = EXPANSION_CONSTANTS.rodRestLengthScene; // 3.6

  // GPU Resource Tracking for safe leak-free disposal
  private disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

  // Lifecycle & State
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private isReducedMotion = false;
  private lastTime = 0;
  private cycleTime = 0;
  private isVisible = true;
  private isOffscreen = false;

  // Interactive mouse / touch parallax
  private targetPointer = new THREE.Vector2(0, 0);
  private currentPointer = new THREE.Vector2(0, 0);
  private heroElement: HTMLElement | null = null;

  // Current physics state (for inspection and tests)
  public currentTemperatureC = EXPANSION_CONSTANTS.initialTempC;
  public currentDeltaLMm = 0;
  public currentDeltaLScene = 0;
  public currentDialAngleDeg = 0;
  public currentThermometerHeight = 0;
  public readonly steamHoseEndpoints = {
    source: new THREE.Vector3(-2.36, 0.20, -0.14),
    inlet: new THREE.Vector3(-1.76, 0.24, 0.00),
  };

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

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.lightsGroup = new THREE.Group();
    this.scene.add(this.lightsGroup);
    this.apparatusGroup = new THREE.Group();
    this.scene.add(this.apparatusGroup);

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);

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
      this.renderer.toneMappingExposure = 1.35;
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
    const maxDpr = isMobile ? 1.25 : 1.7;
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
    this.buildThermometerAssembly();
    this.buildDialIndicator();
    this.buildPlumbingCircuit();
    this.buildVolumetricSteamSystem();
    this.buildContactShadow();
  }

  private setupLighting(): void {
    // 1. Broad Cool Studio Key Light defining machined steel edges, bezel & dial face
    const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.6);
    keyLight.position.set(3.5, 4.2, 4.8);
    this.lightsGroup.add(keyLight);

    // 2. Warm Copper Specular Fill Light bringing out the rich reddish-gold metallic glow
    const warmFill = new THREE.DirectionalLight(0xffcaa2, 1.8);
    warmFill.position.set(-1.8, 0.5, 3.8);
    this.lightsGroup.add(warmFill);

    // 3. Crisp Cyan Rim / Backlight separating the dark rail, clamp and dial pillar from background
    const rimLight = new THREE.DirectionalLight(0x70d8f6, 2.0);
    rimLight.position.set(-3.5, 3.8, -3.2);
    this.lightsGroup.add(rimLight);

    // 4. Dedicated Dial Edge Back-Rim Light to illuminate the indicator stand & rear housing
    const dialBackRim = new THREE.DirectionalLight(0x8cb6e0, 1.4);
    dialBackRim.position.set(3.8, 2.5, -2.5);
    this.lightsGroup.add(dialBackRim);

    // 5. Subtle Ambient Base keeping dark metallic undercuts legible
    const ambientLight = new THREE.AmbientLight(0x223048, 1.0);
    this.lightsGroup.add(ambientLight);

    // 6. Internal Chamber Glow (dynamically heats up with temperature)
    this.chamberInternalGlowLight = new THREE.PointLight(0xff8838, 0.0, 4.0);
    this.chamberInternalGlowLight.position.set(-0.4, 0.08, 0.08);
    this.apparatusGroup.add(this.chamberInternalGlowLight);
  }

  private buildBaseRail(): void {
    // Solid lathe-bed style cast-iron rail with precision milled dovetail runner channel
    const railGeo = this.track(new THREE.BoxGeometry(5.6, 0.26, 0.72));
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x243244,
        metalness: 0.88,
        roughness: 0.30,
      }),
    );
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0.0, -0.74, 0);
    this.apparatusGroup.add(rail);

    // Precision ground hardened steel dovetail guide runners
    const runnerGeo = this.track(new THREE.BoxGeometry(5.4, 0.05, 0.1));
    const runnerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x5a6d88,
        metalness: 0.94,
        roughness: 0.16,
      }),
    );
    const frontRunner = new THREE.Mesh(runnerGeo, runnerMat);
    frontRunner.position.set(0.0, -0.60, 0.22);
    const rearRunner = new THREE.Mesh(runnerGeo, runnerMat);
    rearRunner.position.set(0.0, -0.60, -0.22);
    this.apparatusGroup.add(frontRunner, rearRunner);

    // Central recessed T-slot groove
    const grooveGeo = this.track(new THREE.BoxGeometry(5.2, 0.02, 0.16));
    const grooveMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x0c121a,
        metalness: 0.6,
        roughness: 0.7,
      }),
    );
    const groove = new THREE.Mesh(grooveGeo, grooveMat);
    groove.position.set(0.0, -0.60, 0.0);
    this.apparatusGroup.add(groove);

    // 4 Heavy knurled brass leveling feet
    const footBaseGeo = this.track(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 20));
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.25,
      }),
    );
    const rubberMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x0a0f16,
        metalness: 0.2,
        roughness: 0.8,
      }),
    );

    const footPositions = [
      [-2.5, -0.88, 0.26],
      [-2.5, -0.88, -0.26],
      [2.5, -0.88, 0.26],
      [2.5, -0.88, -0.26],
    ];
    for (const [x, y, z] of footPositions) {
      const foot = new THREE.Mesh(footBaseGeo, brassMat);
      foot.position.set(x, y, z);

      const padGeo = this.track(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 20));
      const pad = new THREE.Mesh(padGeo, rubberMat);
      pad.position.set(0, -0.08, 0);
      foot.add(pad);

      this.apparatusGroup.add(foot);
    }

    // Laser-etched technical builder's plaque on the front rail face
    const plaqueGeo = this.track(new THREE.BoxGeometry(1.6, 0.12, 0.02));
    const plaqueCanvas = document.createElement("canvas");
    plaqueCanvas.width = 512;
    plaqueCanvas.height = 64;
    const pctx = plaqueCanvas.getContext("2d")!;
    pctx.fillStyle = "#121824";
    pctx.fillRect(0, 0, 512, 64);
    pctx.strokeStyle = "#56d8f5";
    pctx.lineWidth = 3;
    pctx.strokeRect(4, 4, 504, 56);
    pctx.fillStyle = "#e2edf8";
    pctx.font = "bold 22px monospace";
    pctx.textAlign = "center";
    pctx.fillText("THERMAL EXPANSION BENCH · EDUCATIONAL DEMO", 256, 38);

    const plaqueTex = this.track(new THREE.CanvasTexture(plaqueCanvas));
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    const plaqueMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.85,
        roughness: 0.3,
      }),
    );
    const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaque.position.set(-0.2, -0.74, 0.37);
    this.apparatusGroup.add(plaque);
  }

  private buildFixedClamp(): void {
    const steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x34445c,
        metalness: 0.88,
        roughness: 0.28,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd8b244,
        metalness: 0.92,
        roughness: 0.24,
      }),
    );

    // Heavy split-block machined clamp pillar anchored firmly to the rail
    const clampBaseGeo = this.track(new THREE.BoxGeometry(0.52, 0.78, 0.48));
    const clampBase = new THREE.Mesh(clampBaseGeo, steelMat);
    clampBase.position.set(this.fixedX, -0.32, 0);
    this.apparatusGroup.add(clampBase);

    // Heavy split-clamp jaw collar holding the left end of the copper rod
    const jawCollarGeo = this.track(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 28));
    const jawCollar = new THREE.Mesh(jawCollarGeo, steelMat);
    jawCollar.rotation.z = Math.PI / 2;
    jawCollar.position.set(this.fixedX, 0.0, 0);
    this.apparatusGroup.add(jawCollar);

    // Mechanical axial stop plate guaranteeing left end stays rigidly stationary
    const stopPlateGeo = this.track(new THREE.BoxGeometry(0.06, 0.28, 0.28));
    const stopPlate = new THREE.Mesh(stopPlateGeo, steelMat);
    stopPlate.position.set(this.fixedX - 0.21, 0.0, 0);
    this.apparatusGroup.add(stopPlate);

    // Knurled brass hand-wheel on top of the clamp
    const screwStemGeo = this.track(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 16));
    const screwStem = new THREE.Mesh(screwStemGeo, brassMat);
    screwStem.position.set(this.fixedX, 0.18, 0);

    const wheelRimGeo = this.track(new THREE.TorusGeometry(0.12, 0.032, 16, 28));
    const wheelRim = new THREE.Mesh(wheelRimGeo, brassMat);
    wheelRim.rotation.x = Math.PI / 2;
    wheelRim.position.set(this.fixedX, 0.31, 0);

    const wheelHubGeo = this.track(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20));
    const wheelHub = new THREE.Mesh(wheelHubGeo, brassMat);
    wheelHub.position.set(this.fixedX, 0.31, 0);

    this.apparatusGroup.add(screwStem, wheelRim, wheelHub);
  }

  private buildSteamJacket(): void {
    const sleeveMetalMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2e3d52,
        metalness: 0.88,
        roughness: 0.28,
      }),
    );
    const polishedFlangeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37, // brass end manifolds
        metalness: 0.92,
        roughness: 0.22,
      }),
    );
    const glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x90d4ff,
        metalness: 0.12,
        roughness: 0.05,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );

    // Span: x in [-1.85, 0.95] -> length = 2.8, center = -0.45
    const sleeveLength = 2.8;
    const sleeveCenterX = -0.45;

    // Engineered lower/back metal trough (supporting 234° casing)
    const troughGeo = this.track(
      new THREE.CylinderGeometry(0.18, 0.18, sleeveLength, 32, 1, false, Math.PI * 0.65, Math.PI * 1.30),
    );
    const trough = new THREE.Mesh(troughGeo, sleeveMetalMat);
    trough.rotation.z = Math.PI / 2;
    trough.position.set(sleeveCenterX, 0, 0);
    this.apparatusGroup.add(trough);

    // Borosilicate observation cutaway window (126° facing viewer and camera directly)
    const windowGeo = this.track(
      new THREE.CylinderGeometry(0.182, 0.182, sleeveLength - 0.16, 32, 1, false, -Math.PI * 0.05, Math.PI * 0.70),
    );
    const glassWindow = new THREE.Mesh(windowGeo, glassMat);
    glassWindow.rotation.z = Math.PI / 2;
    glassWindow.position.set(sleeveCenterX, 0, 0);
    this.apparatusGroup.add(glassWindow);

    // Brass longitudinal edge framing strips along cutaway opening
    const frameStripGeo = this.track(new THREE.CylinderGeometry(0.012, 0.012, sleeveLength - 0.16, 12));
    frameStripGeo.rotateZ(Math.PI / 2);
    const upperFrameStrip = new THREE.Mesh(frameStripGeo, polishedFlangeMat);
    upperFrameStrip.position.set(sleeveCenterX, 0.180, -0.028);
    const lowerFrameStrip = new THREE.Mesh(frameStripGeo, polishedFlangeMat);
    lowerFrameStrip.position.set(sleeveCenterX, -0.083, 0.162);
    this.apparatusGroup.add(upperFrameStrip, lowerFrameStrip);

    // Machined brass end manifold collars with bolt details
    const manifoldGeo = this.track(new THREE.CylinderGeometry(0.21, 0.21, 0.18, 32));
    const leftManifold = new THREE.Mesh(manifoldGeo, polishedFlangeMat);
    leftManifold.rotation.z = Math.PI / 2;
    leftManifold.position.set(-1.85, 0, 0);

    const rightManifold = new THREE.Mesh(manifoldGeo, polishedFlangeMat);
    rightManifold.rotation.z = Math.PI / 2;
    rightManifold.position.set(0.95, 0, 0);

    this.apparatusGroup.add(leftManifold, rightManifold);

    // Sturdy machined saddle supports mounting the jacket securely to the base rail
    const saddleGeo = this.track(new THREE.BoxGeometry(0.20, 0.64, 0.38));
    const leftSaddle = new THREE.Mesh(saddleGeo, sleeveMetalMat);
    leftSaddle.position.set(-1.20, -0.37, 0);

    const rightSaddle = new THREE.Mesh(saddleGeo, sleeveMetalMat);
    rightSaddle.position.set(0.40, -0.37, 0);

    this.apparatusGroup.add(leftSaddle, rightSaddle);
  }

  private buildCopperRod(): void {
    // Pure copper specimen: anchored at fixedX (-2.25), extending to restingFreeX (+1.35)
    // Resting length L0 = 3.6 units in scene coordinate space
    const rodRadius = 0.068; // prominent, solid cylindrical rod
    const rodGeo = this.track(new THREE.CylinderGeometry(rodRadius, rodRadius, this.rodRestLength, 36));
    // Rotate so cylinder axis lies along X, oriented from root 0 to +L
    rodGeo.rotateZ(-Math.PI / 2);
    rodGeo.translate(this.rodRestLength / 2, 0, 0);

    // Radiant, authentic metallic copper material
    this.copperMaterial = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdf7644,     // vivid natural copper
        metalness: 0.96,
        roughness: 0.18,
      }),
    );

    this.copperRodMesh = new THREE.Mesh(rodGeo, this.copperMaterial);
    // Anchored at fixed clamping block
    this.copperRodMesh.position.set(this.fixedX, 0, 0);
    this.apparatusGroup.add(this.copperRodMesh);

    // Polished hemispherical contact cap on the expanding right tip
    const tipGeo = this.track(new THREE.SphereGeometry(rodRadius * 0.98, 20, 20));
    const tipMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xefa472,
        metalness: 0.98,
        roughness: 0.12,
      }),
    );
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(this.rodRestLength, 0, 0);
    this.copperRodMesh.add(tip);
  }

  private buildThermometerAssembly(): void {
    // Laboratory immersion thermometer inserted into central steam jacket port
    const portX = -0.35;
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.22,
      }),
    );
    const glassMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.35,
        transmission: 0.85,
        roughness: 0.08,
      }),
    );

    // Threaded brass compression fitting port
    const portGeo = this.track(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 18));
    const port = new THREE.Mesh(portGeo, brassMat);
    port.position.set(portX, 0.24, 0);
    this.apparatusGroup.add(port);

    // Glass thermometer stem
    const stemHeight = 0.85;
    const stemGeo = this.track(new THREE.CylinderGeometry(0.024, 0.024, stemHeight, 18));
    stemGeo.translate(0, stemHeight / 2, 0);
    const stem = new THREE.Mesh(stemGeo, glassMat);
    stem.position.set(portX, 0.28, 0);
    this.apparatusGroup.add(stem);

    // Backing scale plate with graduation lines (20°C to 100°C)
    const scaleHeight = stemHeight * 0.88;
    const scaleGeo = this.track(new THREE.BoxGeometry(0.08, scaleHeight, 0.012));
    const scaleCanvas = document.createElement("canvas");
    scaleCanvas.width = 128;
    scaleCanvas.height = 512;
    const sctx = scaleCanvas.getContext("2d")!;
    sctx.fillStyle = "#edf2f7"; // clean porcelain white
    sctx.fillRect(0, 0, 128, 512);
    sctx.strokeStyle = "#1b2838";
    sctx.lineWidth = 4;
    sctx.strokeRect(3, 3, 122, 506);
    sctx.fillStyle = "#0c1420";
    for (let i = 0; i <= 8; i++) {
      const y = 470 - i * 52;
      const isMajor = i % 2 === 0;
      sctx.fillRect(12, y, isMajor ? 48 : 30, isMajor ? 5 : 3);
      if (isMajor) {
        sctx.font = "bold 32px sans-serif";
        sctx.textAlign = "left";
        sctx.fillText(`${20 + i * 10}`, 66, y + 10);
      }
    }
    const scaleTex = this.track(new THREE.CanvasTexture(scaleCanvas));
    const scaleMat = this.track(
      new THREE.MeshStandardMaterial({
        map: scaleTex,
        roughness: 0.35,
        metalness: 0.1,
      }),
    );
    const scalePlate = new THREE.Mesh(scaleGeo, scaleMat);
    scalePlate.position.set(portX, 0.28 + stemHeight * 0.46, -0.018);
    this.apparatusGroup.add(scalePlate);

    // Dynamic red mercury / alcohol column inside capillary
    const fluidRadius = 0.016;
    const fluidGeo = this.track(new THREE.CylinderGeometry(fluidRadius, fluidRadius, 1.0, 16));
    fluidGeo.translate(0, 0.5, 0);
    const fluidMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xff2840,     // vibrant red indicator fluid
        emissive: 0xd9162e,
        emissiveIntensity: 0.75,
        roughness: 0.15,
      }),
    );
    this.thermometerFluidMesh = new THREE.Mesh(fluidGeo, fluidMat);
    this.thermometerFluidMesh.position.set(portX, 0.30, 0.006);
    // Initial height: 25°C
    this.thermometerFluidMesh.scale.y = 0.12;
    this.apparatusGroup.add(this.thermometerFluidMesh);
  }

  private buildDialIndicator(): void {
    const steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x34445c,
        metalness: 0.88,
        roughness: 0.26,
      }),
    );
    const polishedSteelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xcedee8,
        metalness: 0.96,
        roughness: 0.14,
      }),
    );
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.22,
      }),
    );

    // 1. Heavy cast-iron upright indicator stand - REAR MOUNTED
    // Positioned strictly behind dial casing (z <= -0.10) to guarantee zero face/needle occlusion
    const baseClampGeo = this.track(new THREE.BoxGeometry(0.44, 0.14, 0.38));
    const baseClamp = new THREE.Mesh(baseClampGeo, steelMat);
    baseClamp.position.set(2.05, -0.62, -0.26);
    this.apparatusGroup.add(baseClamp);

    const pillarGeo = this.track(new THREE.BoxGeometry(0.36, 1.25, 0.30));
    const pillar = new THREE.Mesh(pillarGeo, steelMat);
    pillar.position.set(2.05, -0.05, -0.26);
    this.apparatusGroup.add(pillar);

    // Height & angle adjustment clamping collar on rear pillar
    const clampCollarGeo = this.track(new THREE.BoxGeometry(0.42, 0.22, 0.36));
    const clampCollar = new THREE.Mesh(clampCollarGeo, steelMat);
    clampCollar.position.set(2.05, 0.58, -0.26);
    this.apparatusGroup.add(clampCollar);

    // Brass thumbscrew located on the side (+X) of the rear collar (completely clear of dial face)
    const lockScrewGeo = this.track(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 16));
    const lockScrew = new THREE.Mesh(lockScrewGeo, brassMat);
    lockScrew.rotation.z = Math.PI / 2;
    lockScrew.position.set(2.28, 0.58, -0.26);
    this.apparatusGroup.add(lockScrew);

    // Rigid horizontal mounting bracket extending forward to connect with rear dial casing
    const bracketGeo = this.track(new THREE.BoxGeometry(0.22, 0.16, 0.24));
    const bracket = new THREE.Mesh(bracketGeo, steelMat);
    bracket.position.set(1.98, 0.58, -0.10);
    this.apparatusGroup.add(bracket);

    // Vertical indicator mounting stem coupling dial housing base to spindle sleeve
    const stemGeo = this.track(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 16));
    const stem = new THREE.Mesh(stemGeo, polishedSteelMat);
    stem.position.set(1.92, 0.14, 0.02);
    this.apparatusGroup.add(stem);

    // 2. Precision Spindle Sleeve holding the measuring plunger
    const spindleSleeveGeo = this.track(new THREE.CylinderGeometry(0.075, 0.075, 0.65, 24));
    const spindleSleeve = new THREE.Mesh(spindleSleeveGeo, steelMat);
    spindleSleeve.rotation.z = Math.PI / 2;
    spindleSleeve.position.set(1.72, 0, 0);
    this.apparatusGroup.add(spindleSleeve);

    // Accordion rubber dust boot collar
    const bootGeo = this.track(new THREE.CylinderGeometry(0.048, 0.052, 0.16, 16));
    const bootMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x111620,
        metalness: 0.1,
        roughness: 0.75,
      }),
    );
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(1.48, 0, 0);
    this.apparatusGroup.add(boot);

    // 3. Ground Hardened Plunger (Spindle): connects with copper rod free end at restingFreeX
    const plungerLength = 0.62;
    const plungerRadius = 0.026;
    const plungerGeo = this.track(new THREE.CylinderGeometry(plungerRadius, plungerRadius, plungerLength, 20));
    plungerGeo.rotateZ(-Math.PI / 2);
    plungerGeo.translate(plungerLength / 2, 0, 0);

    this.plungerMesh = new THREE.Mesh(plungerGeo, polishedSteelMat);
    this.plungerMesh.position.set(this.restingFreeX, 0, 0);
    this.apparatusGroup.add(this.plungerMesh);

    // Hardened carbide contact spherical tip
    const anvilGeo = this.track(new THREE.SphereGeometry(0.034, 18, 18));
    const anvil = new THREE.Mesh(anvilGeo, polishedSteelMat);
    this.plungerMesh.add(anvil);

    // 4. Heroic Metrology Dial Housing: enlarged radius = 0.84 units for monumental clarity
    const dialRadius = 0.84;
    const dialDepth = 0.20;
    this.dialGroup = new THREE.Group();
    // Offset above spindle and angled toward camera for optimal visibility
    this.dialGroup.position.set(1.94, 0.66, 0.10);
    this.dialGroup.rotation.y = -0.22; // ~13° face angle toward viewer
    this.dialGroup.rotation.x = 0.07;  // gentle upward tilt

    // Set conservative bounding box for the complete dial assembly (including casing and crown cap)
    this.dialBoundsBox.set(
      new THREE.Vector3(1.94 - dialRadius, 0.66 - dialRadius, 0.10 - 0.18),
      new THREE.Vector3(1.94 + dialRadius, 0.66 + dialRadius + 0.18, 0.10 + 0.18),
    );

    // Heavy cylindrical casing with milled knurling
    const casingGeo = this.track(new THREE.CylinderGeometry(dialRadius, dialRadius, dialDepth, 48));
    const casing = new THREE.Mesh(casingGeo, steelMat);
    casing.rotation.x = Math.PI / 2;
    this.dialGroup.add(casing);

    // Rear mounting lug on back of casing (receives rear bracket arm)
    const rearLugGeo = this.track(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16));
    const rearLug = new THREE.Mesh(rearLugGeo, steelMat);
    rearLug.rotation.x = Math.PI / 2;
    rearLug.position.set(0, -0.06, -dialDepth / 2 - 0.05);
    this.dialGroup.add(rearLug);

    // Top zero-reset bezel locking crown
    const crownStemGeo = this.track(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 16));
    const crownStem = new THREE.Mesh(crownStemGeo, brassMat);
    crownStem.position.set(0, dialRadius + 0.08, 0);

    const crownCapGeo = this.track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 24));
    const crownCap = new THREE.Mesh(crownCapGeo, brassMat);
    crownCap.position.set(0, dialRadius + 0.14, 0);
    this.dialGroup.add(crownStem, crownCap);

    // Dual-tier stainless steel and cyan bezel ring
    const bezelGeo = this.track(new THREE.TorusGeometry(dialRadius, 0.042, 16, 48));
    const bezel = new THREE.Mesh(bezelGeo, polishedSteelMat);
    bezel.position.set(0, 0, dialDepth / 2 + 0.012);
    this.dialGroup.add(bezel);

    const innerBezelRingGeo = this.track(new THREE.TorusGeometry(dialRadius - 0.03, 0.014, 12, 48));
    const cyanRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x18708c,
        metalness: 0.8,
        roughness: 0.3,
      }),
    );
    const innerBezelRing = new THREE.Mesh(innerBezelRingGeo, cyanRingMat);
    innerBezelRing.position.set(0, 0, dialDepth / 2 + 0.018);
    this.dialGroup.add(innerBezelRing);

    // 5. Dial Face (1024x1024 Canvas Texture with primary dial & revolution sub-dial)
    const dialTexture = this.createHighResDialTexture();
    const faceGeo = this.track(new THREE.CircleGeometry(dialRadius - 0.032, 48));
    const faceMat = this.track(
      new THREE.MeshStandardMaterial({
        map: dialTexture,
        roughness: 0.32,
        metalness: 0.12,
      }),
    );
    this.dialFaceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.dialFaceMesh.position.set(0, 0, dialDepth / 2 + 0.020);
    this.dialGroup.add(this.dialFaceMesh);

    // 6. Sub-Dial Needle (Revolution counter: 0 to 5 mm)
    this.subDialNeedleGroup = new THREE.Group();
    // Sub-dial center in local normalized units corresponds to y = +0.28
    this.subDialNeedleGroup.position.set(0, 0.28, dialDepth / 2 + 0.024);

    const subNeedleBladeGeo = this.track(new THREE.ConeGeometry(0.016, 0.14, 12));
    subNeedleBladeGeo.translate(0, 0.07, 0);
    const subNeedleMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xb3a9ff, // secondary soft violet accent
        emissive: 0x42388c,
        metalness: 0.8,
        roughness: 0.3,
      }),
    );
    const subNeedle = new THREE.Mesh(subNeedleBladeGeo, subNeedleMat);
    this.subDialNeedleGroup.add(subNeedle);

    const subHubGeo = this.track(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 16));
    const subHub = new THREE.Mesh(subHubGeo, brassMat);
    subHub.rotation.x = Math.PI / 2;
    this.subDialNeedleGroup.add(subHub);
    this.dialGroup.add(this.subDialNeedleGroup);

    // 7. Primary Precision Indicator Needle
    this.dialNeedleGroup = new THREE.Group();
    this.dialNeedleGroup.position.set(0, 0, dialDepth / 2 + 0.028);

    // Slender tapered knife-edge pointer blade
    const needleLength = dialRadius * 0.82;
    const needleBladeGeo = this.track(new THREE.ConeGeometry(0.026, needleLength, 16));
    needleBladeGeo.translate(0, needleLength / 2, 0);
    const needleMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,     // signature ice cyan
        emissive: 0x2bb5d8,
        metalness: 0.92,
        roughness: 0.16,
      }),
    );
    const needleBlade = new THREE.Mesh(needleBladeGeo, needleMat);
    this.dialNeedleGroup.add(needleBlade);

    // Machined center brass pivot cap & blued-steel teardrop counterweight
    const hubGeo = this.track(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 24));
    const hub = new THREE.Mesh(hubGeo, brassMat);
    hub.rotation.x = Math.PI / 2;

    const counterWeightGeo = this.track(new THREE.BoxGeometry(0.038, 0.16, 0.018));
    counterWeightGeo.translate(0, -0.08, 0);
    const counterWeight = new THREE.Mesh(counterWeightGeo, steelMat);

    this.dialNeedleGroup.add(hub, counterWeight);
    this.dialGroup.add(this.dialNeedleGroup);

    // 8. Protective Anti-Reflective Mineral Glass Lens
    const lensGeo = this.track(new THREE.CircleGeometry(dialRadius - 0.02, 36));
    const lensMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        transmission: 0.9,
        roughness: 0.04,
        depthWrite: false,
        ior: 1.5,
      }),
    );
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0, dialDepth / 2 + 0.036);
    this.dialGroup.add(lens);

    this.apparatusGroup.add(this.dialGroup);
  }

  /**
   * Projects the complete dial bounding volume (including casing, bezel, and upper reset crown)
   * into camera Normalized Device Coordinates (NDC) in [-1, 1].
   */
  public getProjectedDialBounds(targetCamera?: THREE.Camera): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } {
    const cam = targetCamera || this.camera;
    cam.updateMatrixWorld();

    const corners = [
      new THREE.Vector3(this.dialBoundsBox.min.x, this.dialBoundsBox.min.y, this.dialBoundsBox.min.z),
      new THREE.Vector3(this.dialBoundsBox.min.x, this.dialBoundsBox.min.y, this.dialBoundsBox.max.z),
      new THREE.Vector3(this.dialBoundsBox.min.x, this.dialBoundsBox.max.y, this.dialBoundsBox.min.z),
      new THREE.Vector3(this.dialBoundsBox.min.x, this.dialBoundsBox.max.y, this.dialBoundsBox.max.z),
      new THREE.Vector3(this.dialBoundsBox.max.x, this.dialBoundsBox.min.y, this.dialBoundsBox.min.z),
      new THREE.Vector3(this.dialBoundsBox.max.x, this.dialBoundsBox.min.y, this.dialBoundsBox.max.z),
      new THREE.Vector3(this.dialBoundsBox.max.x, this.dialBoundsBox.max.y, this.dialBoundsBox.min.z),
      new THREE.Vector3(this.dialBoundsBox.max.x, this.dialBoundsBox.max.y, this.dialBoundsBox.max.z),
    ];

    let minX = 1;
    let maxX = -1;
    let minY = 1;
    let maxY = -1;

    for (const c of corners) {
      const proj = c.clone().project(cam);
      minX = Math.min(minX, proj.x);
      maxX = Math.max(maxX, proj.x);
      minY = Math.min(minY, proj.y);
      maxY = Math.max(maxY, proj.y);
    }

    return { minX, maxX, minY, maxY };
  }

  /**
   * Projects the complete apparatus bounding volume (base rail, leveling feet,
   * rigid anchor clamp, steam jacket, thermometer, and dial indicator) into camera NDC [-1, 1].
   */
  public getProjectedApparatusBounds(targetCamera?: THREE.Camera): {
    minX: number;
    maxX: number;
    midX: number;
    minY: number;
    maxY: number;
  } {
    const cam = targetCamera || this.camera;
    cam.updateMatrixWorld();

    const points = [
      new THREE.Vector3(-2.8, -0.74, 0.36),
      new THREE.Vector3(-2.8, -0.74, -0.36),
      new THREE.Vector3(2.8, -0.74, 0.36),
      new THREE.Vector3(2.8, -0.74, -0.36),
      new THREE.Vector3(-2.5, -0.95, 0.26),
      new THREE.Vector3(2.5, -0.95, 0.26),
      new THREE.Vector3(-2.5, -0.95, -0.26),
      new THREE.Vector3(2.5, -0.95, -0.26),
      new THREE.Vector3(-2.4, 0.45, 0.2),
      new THREE.Vector3(-2.0, 0.35, 0.3),
      new THREE.Vector3(-0.45, 1.05, 0.2),
      new THREE.Vector3(2.68, 0.65, 0.2),
      new THREE.Vector3(2.0, 1.66, 0.0),
      new THREE.Vector3(1.32, 0.65, 0.0),
    ];

    let minX = 1;
    let maxX = -1;
    let minY = 1;
    let maxY = -1;

    for (const p of points) {
      const proj = p.clone().project(cam);
      minX = Math.min(minX, proj.x);
      maxX = Math.max(maxX, proj.x);
      minY = Math.min(minY, proj.y);
      maxY = Math.max(maxY, proj.y);
    }

    return { minX, maxX, midX: (minX + maxX) / 2, minY, maxY };
  }

  /**
   * Tests visibility of key dial face positions (center, lower center, cardinal points, graduations)
   * to ensure no stand, bracket, or support geometry occludes the instrument face.
   */
  public checkDialFaceOcclusion(targetCamera?: THREE.Camera): {
    occludedCount: number;
    pointsChecked: number;
    occludedDetails: { pt: THREE.Vector3; objectType: string; pos: THREE.Vector3 }[];
  } {
    const cam = targetCamera || this.camera;
    cam.updateMatrixWorld();
    this.apparatusGroup.updateMatrixWorld(true);

    if (!this.dialFaceMesh) return { occludedCount: 0, pointsChecked: 0, occludedDetails: [] };

    const samplePoints = [
      new THREE.Vector3(0, 0, 0),         // center
      new THREE.Vector3(0, -0.25, 0),     // lower center / revolution subdial
      new THREE.Vector3(0, -0.50, 0),     // bottom graduations
      new THREE.Vector3(0, -0.70, 0),     // bottom edge (0/100 mark)
      new THREE.Vector3(-0.35, -0.35, 0), // bottom-left quadrant
      new THREE.Vector3(0.35, -0.35, 0),  // bottom-right quadrant
      new THREE.Vector3(0, 0.50, 0),      // top graduations
      new THREE.Vector3(-0.55, 0, 0),     // left graduations
      new THREE.Vector3(0.55, 0, 0),      // right graduations
    ];

    const isDescendant = (obj: THREE.Object3D, ancestor: THREE.Object3D): boolean => {
      let curr = obj.parent;
      while (curr) {
        if (curr === ancestor) return true;
        curr = curr.parent;
      }
      return false;
    };

    const raycaster = new THREE.Raycaster();
    let occludedCount = 0;
    const occludedDetails: { pt: THREE.Vector3; objectType: string; pos: THREE.Vector3 }[] = [];

    for (const pt of samplePoints) {
      const worldPt = pt.clone().applyMatrix4(this.dialFaceMesh.matrixWorld);
      const dir = worldPt.clone().sub(cam.position).normalize();
      raycaster.set(cam.position, dir);

      const intersects = raycaster.intersectObjects(this.apparatusGroup.children, true);
      if (intersects.length > 0) {
        const first = intersects[0];
        const distToFace = raycaster.ray.origin.distanceTo(worldPt);
        // An occlusion occurs if an external object (NOT part of the dial assembly itself)
        // stands in front of the dial face
        if (
          first.object !== this.dialFaceMesh &&
          !isDescendant(first.object, this.dialGroup) &&
          first.distance < distToFace - 0.01
        ) {
          occludedCount++;
          occludedDetails.push({
            pt,
            objectType: (first.object as THREE.Mesh).geometry?.type || first.object.type,
            pos: first.object.position.clone(),
          });
        }
      }
    }

    return { occludedCount, pointsChecked: samplePoints.length, occludedDetails };
  }

  private createHighResDialTexture(): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;

    const center = size / 2;
    const radius = size * 0.44;

    // Dial background: deep technical slate
    ctx.fillStyle = "#101622";
    ctx.beginPath();
    ctx.arc(center, center, radius + 20, 0, Math.PI * 2);
    ctx.fill();

    // Concentric precision guidance rings
    ctx.strokeStyle = "#253448";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#1b2838";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center, center, radius - 35, 0, Math.PI * 2);
    ctx.stroke();

    // 100 Dial Graduations (0.01 mm per division, full revolution = 1.00 mm)
    // 0 is at 12 o'clock (-PI/2)
    for (let i = 0; i < 100; i++) {
      const angle = -Math.PI / 2 + (i / 100) * Math.PI * 2;
      const isMajor = i % 10 === 0;
      const isMedium = i % 5 === 0 && !isMajor;

      const tickLength = isMajor ? 36 : isMedium ? 22 : 14;
      const innerR = radius - tickLength;
      const outerR = radius;

      const x1 = center + Math.cos(angle) * innerR;
      const y1 = center + Math.sin(angle) * innerR;
      const x2 = center + Math.cos(angle) * outerR;
      const y2 = center + Math.sin(angle) * outerR;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor ? "#ffffff" : isMedium ? "#56d8f5" : "#6c829e";
      ctx.lineWidth = isMajor ? 6 : isMedium ? 4 : 2;
      ctx.stroke();

      // Major numbers (0, 10, 20, ..., 90)
      if (isMajor) {
        const textR = radius - 66;
        const tx = center + Math.cos(angle) * textR;
        const ty = center + Math.sin(angle) * textR;

        ctx.font = "bold 38px sans-serif";
        ctx.fillStyle = i === 0 ? "#56d8f5" : "#f0f4fa";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), tx, ty);
      }
    }

    // Revolution Sub-Dial (0 to 5 mm) in upper quadrant
    const subCenterY = center - 160;
    const subRadius = 80;
    ctx.fillStyle = "#151e2c";
    ctx.beginPath();
    ctx.arc(center, subCenterY, subRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#465870";
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const x1 = center + Math.cos(angle) * (subRadius - 14);
      const y1 = subCenterY + Math.sin(angle) * (subRadius - 14);
      const x2 = center + Math.cos(angle) * subRadius;
      const y2 = subCenterY + Math.sin(angle) * subRadius;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#b3a9ff";
      ctx.lineWidth = 3;
      ctx.stroke();

      const tx = center + Math.cos(angle) * (subRadius - 28);
      const ty = subCenterY + Math.sin(angle) * (subRadius - 28);
      ctx.font = "bold 20px sans-serif";
      ctx.fillStyle = "#e2eafd";
      ctx.fillText(String(i), tx, ty);
    }
    ctx.font = "600 15px sans-serif";
    ctx.fillStyle = "#b3a9ff";
    ctx.fillText("mm", center, subCenterY + 22);

    // Main Dial Technical Legends
    ctx.font = "bold 30px sans-serif";
    ctx.fillStyle = "#56d8f5";
    ctx.textAlign = "center";
    ctx.fillText("0.01 mm", center, center + 40);

    ctx.font = "600 24px sans-serif";
    ctx.fillStyle = "#a8bed8";
    ctx.fillText("LINEAR EXPANSION", center, center + 82);

    ctx.font = "500 20px sans-serif";
    ctx.fillStyle = "#7089a6";
    ctx.fillText("COPPER SPECIMEN · α = 16.7×10⁻⁶ / K", center, center + 120);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private buildPlumbingCircuit(): void {
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.22,
      }),
    );
    const hoseMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x18202c,
        metalness: 0.40,
        roughness: 0.52,
      }),
    );

    // 1. Steam Generator Supply Manifold / Source Fitting on the left anchor block
    // Solid base boss mounted on top deck of the anchor/generator block (x = -2.36, z = -0.14)
    const genBossGeo = this.track(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 16));
    const genBoss = new THREE.Mesh(genBossGeo, brassMat);
    genBoss.position.set(-2.36, 0.095, -0.14);

    // Hexagonal valve body & compression coupling nut
    const genHexGeo = this.track(new THREE.CylinderGeometry(0.050, 0.050, 0.06, 6));
    const genHex = new THREE.Mesh(genHexGeo, brassMat);
    genHex.position.set(-2.36, 0.145, -0.14);

    // Side shutoff valve wheel on the generator fitting
    const genValveWheelGeo = this.track(new THREE.TorusGeometry(0.038, 0.010, 10, 16));
    const genValveWheel = new THREE.Mesh(genValveWheelGeo, brassMat);
    genValveWheel.rotation.y = Math.PI / 2;
    genValveWheel.position.set(-2.44, 0.145, -0.14);

    // Vertical outlet nipple & crimp ferrule
    const genNippleGeo = this.track(new THREE.CylinderGeometry(0.044, 0.044, 0.06, 16));
    const genNipple = new THREE.Mesh(genNippleGeo, brassMat);
    genNipple.position.set(-2.36, 0.195, -0.14);

    const genFerruleGeo = this.track(new THREE.CylinderGeometry(0.040, 0.040, 0.03, 16));
    const genFerrule = new THREE.Mesh(genFerruleGeo, brassMat);
    genFerrule.position.set(-2.36, 0.225, -0.14);

    this.apparatusGroup.add(genBoss, genHex, genValveWheel, genNipple, genFerrule);

    // 2. Steam Jacket Inlet Fitting on left manifold collar (x = -1.76, z = 0.0)
    const inletBossGeo = this.track(new THREE.CylinderGeometry(0.054, 0.054, 0.06, 16));
    const inletBoss = new THREE.Mesh(inletBossGeo, brassMat);
    inletBoss.position.set(-1.76, 0.20, 0.0);

    const inletHexGeo = this.track(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 6));
    const inletHex = new THREE.Mesh(inletHexGeo, brassMat);
    inletHex.position.set(-1.76, 0.24, 0.0);

    const inletFerruleGeo = this.track(new THREE.CylinderGeometry(0.040, 0.040, 0.03, 16));
    const inletFerrule = new THREE.Mesh(inletFerruleGeo, brassMat);
    inletFerrule.position.set(-1.76, 0.27, 0.0);

    this.apparatusGroup.add(inletBoss, inletHex, inletFerrule);

    // 3. High-Pressure Braided Steam Hose
    // Physically continuous arch connecting generator outlet to jacket inlet
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.36, 0.20, -0.14),
      new THREE.Vector3(-2.34, 0.35, -0.14),
      new THREE.Vector3(-2.16, 0.43, -0.11),
      new THREE.Vector3(-1.96, 0.41, -0.06),
      new THREE.Vector3(-1.82, 0.33, -0.02),
      new THREE.Vector3(-1.76, 0.24, 0.00),
    ]);
    const hoseGeo = this.track(new THREE.TubeGeometry(hoseCurve, 32, 0.033, 16, false));
    const steamHose = new THREE.Mesh(hoseGeo, hoseMat);
    this.apparatusGroup.add(steamHose);

    // 4. Condensate Exhaust & Drain Outlet on underside of right manifold (x = 0.82)
    const drainNippleGeo = this.track(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 16));
    const drainNipple = new THREE.Mesh(drainNippleGeo, brassMat);
    drainNipple.position.set(0.82, -0.24, 0);

    const drainPipeGeo = this.track(new THREE.CylinderGeometry(0.034, 0.034, 0.36, 16));
    const drainPipe = new THREE.Mesh(drainPipeGeo, hoseMat);
    drainPipe.position.set(0.82, -0.46, 0);
    this.apparatusGroup.add(drainNipple, drainPipe);

    // 5. Steam relief exhaust vent on upper jacket (where billowy steam plumes escape)
    const ventNippleGeo = this.track(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 16));
    const ventNipple = new THREE.Mesh(ventNippleGeo, brassMat);
    ventNipple.position.set(0.72, 0.22, 0);
    this.apparatusGroup.add(ventNipple);
  }

  private buildVolumetricSteamSystem(): void {
    this.steamVaporGroup = new THREE.Group();

    // Create soft billboard puff texture
    const pcanvas = document.createElement("canvas");
    pcanvas.width = 128;
    pcanvas.height = 128;
    const pctx = pcanvas.getContext("2d")!;
    const grad = pctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    grad.addColorStop(0, "rgba(220, 240, 255, 0.95)");
    grad.addColorStop(0.35, "rgba(160, 210, 245, 0.55)");
    grad.addColorStop(0.7, "rgba(120, 180, 230, 0.18)");
    grad.addColorStop(1, "rgba(100, 160, 220, 0.0)");
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, 128, 128);

    const puffTexture = this.track(new THREE.CanvasTexture(pcanvas));
    const puffGeo = this.track(new THREE.PlaneGeometry(0.5, 0.5));

    // Continuous rising vapor plume system (24 billowy particles)
    const particleCount = 24;
    for (let i = 0; i < particleCount; i++) {
      const puffMat = this.track(
        new THREE.MeshBasicMaterial({
          map: puffTexture,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const mesh = new THREE.Mesh(puffGeo, puffMat);

      // Emerge exclusively from relief vent on upper jacket (x = 0.72)
      const basePos = new THREE.Vector3(
        0.72 + (Math.random() - 0.5) * 0.05,
        0.28,
        (Math.random() - 0.5) * 0.05,
      );

      mesh.position.copy(basePos);
      this.steamVaporGroup.add(mesh);

      this.steamParticles.push({
        mesh,
        basePos,
        velocity: new THREE.Vector3(
          (Math.random() - 0.45) * 0.08,
          0.18 + Math.random() * 0.16,
          (Math.random() - 0.5) * 0.06,
        ),
        age: (i / particleCount) * 2.8, // stagger phase across cycle
        lifespan: 2.4 + Math.random() * 0.8,
        initialScale: 0.18 + Math.random() * 0.08,
        maxScale: 0.65 + Math.random() * 0.25,
        maxOpacity: 0.24 + Math.random() * 0.12,
      });
    }

    this.apparatusGroup.add(this.steamVaporGroup);
  }

  private buildContactShadow(): void {
    // Soft realistic ground shadow grounding the rail into the dark canvas
    const shadowGeo = this.track(new THREE.PlaneGeometry(6.2, 1.8));
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(256, 128, 20, 256, 128, 240);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    grad.addColorStop(0.45, "rgba(0, 0, 0, 0.32)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    const texture = this.track(new THREE.CanvasTexture(canvas));
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    );
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.0, -0.95, 0);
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
      // Mobile framing (Samsung A54, 320px - 430px):
      // Full apparatus bounding box spans x in [-2.80, 2.80], y in [-0.95, 1.66].
      // Dynamically scales distance with aspect ratio so both fixed clamp on the left
      // and dial indicator on the right remain comfortably in-frame with safe margins
      // (minX >= -0.80, maxX <= 0.78) and centered within stage (|midX| <= 0.02).
      const targetAspect = 1.16; // reference aspect (e.g. 360 / 310)
      const dist = Math.max(1.0, targetAspect / aspect) * 8.8;
      this.camera.position.set(0.08, 1.25, dist);
      this.camera.lookAt(new THREE.Vector3(0.04, 0.32, 0));
    } else if (width < 900) {
      // Tablet column (700-899px)
      const dist = Math.max(1.0, 1.8 / aspect) * 6.2;
      this.camera.position.set(0.08, 1.40, dist);
      this.camera.lookAt(new THREE.Vector3(0.04, 0.32, 0));
    } else if (width < 1200) {
      // Compact desktop (900-1199px)
      const dist = Math.max(1.0, 2.2 / aspect) * 5.2;
      this.camera.position.set(0.08, 1.45, dist);
      this.camera.lookAt(new THREE.Vector3(0.04, 0.32, 0));
    } else {
      // Full desktop (>= 1200px): Monumental, authoritative presence with clear crown clearance
      // Scaled for confident, bold instrument presence (~20% increase in scale)
      this.camera.position.set(0.08, 1.50, 5.4);
      this.camera.lookAt(new THREE.Vector3(0.04, 0.32, 0));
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
          this.evaluateRunningState();
        }
      };
      this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
    }

    // Attach gentle pointer parallax to parent hero section
    this.heroElement = this.container.closest<HTMLElement>(".course-hero") || this.container.parentElement;
    if (this.heroElement) {
      this.boundPointerMove = (e: MouseEvent) => {
        if (window.innerWidth < 700) return;
        const rect = this.heroElement!.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        this.targetPointer.set(nx * 0.06, ny * 0.05);
      };
      this.boundPointerLeave = () => {
        this.targetPointer.set(0, 0);
      };
      this.heroElement.addEventListener("pointermove", this.boundPointerMove, { passive: true });
      this.heroElement.addEventListener("pointerleave", this.boundPointerLeave, { passive: true });
    }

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
    const state = sampleThermalCycle(this.cycleTime);

    this.applyPhysicalCycleState(state);

    // Update Volumetric Atmospheric Steam Plumes
    this.updateSteam(state.steamIntensity, deltaSec);

    // Damped desktop pointer parallax
    this.currentPointer.lerp(this.targetPointer, 0.05);
    this.apparatusGroup.rotation.y = this.currentPointer.x;
    this.apparatusGroup.rotation.x = -this.currentPointer.y;
  }

  private updateSteam(steamIntensity: number, deltaSec: number): void {
    for (const p of this.steamParticles) {
      p.age += deltaSec;
      if (p.age >= p.lifespan) {
        if (steamIntensity > 0.05) {
          // Recycle particle at source
          p.age = p.age % p.lifespan;
        } else {
          // Do not recycle when steam is shut off; let it fade
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0;
          continue;
        }
      }

      const progress = p.age / p.lifespan;

      // Rise with sinusoidal drift
      p.mesh.position.x = p.basePos.x + p.velocity.x * p.age + Math.sin(p.age * 3.0) * 0.04;
      p.mesh.position.y = p.basePos.y + p.velocity.y * p.age;
      p.mesh.position.z = p.basePos.z + p.velocity.z * p.age + Math.cos(p.age * 2.5) * 0.03;

      // Scale expansion
      const scale = p.initialScale + (p.maxScale - p.initialScale) * Math.pow(progress, 0.7);
      p.mesh.scale.set(scale, scale, 1);

      // Smooth bell-curve opacity modulated by steam intensity
      const alphaEnvelope = Math.sin(progress * Math.PI);
      const intensity = Math.max(0.0, Math.min(1.0, steamIntensity));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity =
        alphaEnvelope * p.maxOpacity * intensity;
    }
  }

  /**
   * Applies a given sampled thermal state to all apparatus meshes.
   * Completely continuous: needle rotation, plunger displacement, fluid height, and metal color.
   */
  public applyPhysicalCycleState(state: ThermalCycleSample): void {
    this.currentTemperatureC = state.temperatureC;
    this.currentDeltaLMm = state.deltaLMm;
    this.currentDeltaLScene = state.deltaLScene;
    this.currentDialAngleDeg = state.dialAngleDeg;

    // 1. Rotate Primary Dial Needle: clockwise with elongation
    if (this.dialNeedleGroup) {
      this.dialNeedleGroup.rotation.z = -state.dialAngleRad;
    }

    // 2. Rotate Sub-Dial Revolution Needle (0 to 5 mm)
    if (this.subDialNeedleGroup) {
      this.subDialNeedleGroup.rotation.z = -state.subDialAngleRad;
    }

    // 3. Displace Copper Rod Free End & Plunger Contact
    // Rigorously derived from SI expansion: deltaL_scene = deltaL_meters * sceneUnitsPerMeter
    const currentFreeX = this.restingFreeX + state.deltaLScene;

    if (this.copperRodMesh) {
      // Mesh expands axially from rigid fixed clamp at x = -2.25
      const currentLength = this.rodRestLength + state.deltaLScene;
      this.copperRodMesh.scale.x = currentLength / this.rodRestLength;
    }

    if (this.plungerMesh) {
      // Measuring spindle plunger tip stays in continuous, exact mechanical contact with expanding copper rod
      this.plungerMesh.position.x = currentFreeX;
    }

    // 4. Update Thermometer Mercury / Alcohol Height
    this.currentThermometerHeight = state.thermometerHeight;
    if (this.thermometerFluidMesh) {
      this.thermometerFluidMesh.scale.y = 0.12 + state.thermometerHeight * 0.72;
    }

    // 5. Thermal Warmth Tone & Subtle Chamber Glow
    if (this.copperMaterial) {
      // Authentic copper color with subtle thermal warm luster (never white-hot or incandescent)
      this.copperMaterial.color.setRGB(
        0.87 + state.heatGlowFraction * 0.04,
        0.46 + state.heatGlowFraction * 0.05,
        0.26 + state.heatGlowFraction * 0.06,
      );
    }

    if (this.chamberInternalGlowLight) {
      this.chamberInternalGlowLight.intensity = state.heatGlowFraction * 0.35;
    }
  }

  /**
   * Backward-compatible helper: applies a given temperature state deterministically.
   */
  public applyPhysicalState(tempC: number): void {
    const deltaT = tempC - EXPANSION_CONSTANTS.initialTempC;
    const deltaLMeters = calculateLinearExpansionMeters(
      EXPANSION_CONSTANTS.alpha,
      EXPANSION_CONSTANTS.initialLengthMeters,
      deltaT,
    );
    const deltaLMm = metersToMm(deltaLMeters);
    const deltaLScene = deltaLMeters * EXPANSION_CONSTANTS.sceneUnitsPerMeter;
    const dialAngleRad = calculateDialAngleRadians(
      deltaLMm,
      EXPANSION_CONSTANTS.dialMmPerRevolution,
    );
    const subDialAngleRad = (deltaLMm / EXPANSION_CONSTANTS.subDialMaxMm) * 2.0 * Math.PI;
    const tempFrac = Math.max(0, Math.min(1, (tempC - 20) / 80));
    const heatFrac = Math.max(0, Math.min(1, deltaT / EXPANSION_CONSTANTS.deltaTKelvin));

    this.applyPhysicalCycleState({
      phase: tempC >= 94.9 ? "equilibrium" : tempC <= 25.1 ? "baseline" : "heating",
      temperatureC: tempC,
      deltaTKelvin: deltaT,
      deltaLMeters,
      deltaLMm,
      deltaLScene,
      dialAngleRad,
      dialAngleDeg: (dialAngleRad * 180.0) / Math.PI,
      subDialAngleRad,
      steamIntensity: tempC >= 90 ? 1.0 : 0.0,
      thermometerHeight: tempFrac,
      heatGlowFraction: heatFrac,
    });
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Settled equilibrium state: T = 95°C, deltaL = 0.7014 mm, needle at 252.504°
    this.applyPhysicalState(EXPANSION_CONSTANTS.targetTempC);

    // Billowy steam plumes active at steady equilibrium snapshot
    this.updateSteam(1.0, 0.05);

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
    this.steamParticles = [];

    while (this.lightsGroup.children.length > 0) {
      const child = this.lightsGroup.children[0];
      if ("dispose" in child && typeof (child as any).dispose === "function") {
        (child as any).dispose();
      }
      this.lightsGroup.remove(child);
    }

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

    delete (this.container as unknown as { __thermalExpansionSim?: ThermalExpansionSimulation }).__thermalExpansionSim;
  }
}

/**
 * Factory entrypoint for dynamic import
 */
export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const sim = new ThermalExpansionSimulation(container);
  (container as unknown as { __thermalExpansionSim?: ThermalExpansionSimulation }).__thermalExpansionSim = sim;
  return sim;
}

export default initCourseVisual;
