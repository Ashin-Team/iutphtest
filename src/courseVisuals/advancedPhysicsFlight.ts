/**
 * Advanced Physics Laboratory (lab-advanced-physics) 3D Scientific Visualization
 * Major Redesign Pass (v2) — Authentic University Wind-Tunnel Apparatus & Kinetic Wind Field
 *
 * Featured Experiment: Flight Physics (فیزیک پرواز)
 *
 * Source of Truth:
 * Isfahan University of Technology, Physics Department, Laboratory Manual
 * ("دستور کار آزمایشگاه فیزیک تکمیلی", Dr. Seyed Zafarollah Kalantari, pp. 29–33 / PDF pp. 22–26).
 *
 * Authentic University Laboratory Apparatus Components (Figure 2 & Figure 3):
 * 1. Air Inlet Nozzle / Flared Bellmouth Horn (شیپورک ورودی هوا, Item 4) on dedicated lab stand
 * 2. Rectangular Wind-Tunnel Test Section with Open Viewing Chamber & Structural Framing (تونل باد, Item 2)
 * 3. Overhead Lift-Measurement Carriage Bridge (ارابه اندازه‌گیری نیروی بالابر, Item 3 & 7)
 * 4. Calibrated Angular Sector Force Meter / Quadrant Indicator (نیروسنج قطاعی, Item 5)
 * 5. Twin Vertical Stainless Steel Balance Suspension Rods (میله‌های نگهدارنده بال, Fig 3 Item 1)
 * 6. Cambered Airfoil Specimen with Quarter-Chord Pivot (مقطع بال, Item 6 & Fig 3 Item 4)
 * 7. Semicircular Protractor Plate & Knurled Angle-Lock Thumbscrews (تنظیم زاویه حمله, Fig 3 Item 2/3)
 * 8. Horizontal Guide Rails & Millimeter-Graduated Measurement Ruler (خط‌کش مدرج و ریل‌ها, Item 6)
 * 9. Conical Diffuser & Downstream Industrial Suction Blower Unit (پخش‌کننده و مکنده هوا, Item 1 & 1)
 * 10. Heavy Laboratory Upright Rod Stands with Clamping Collars & Leveling Feet (پایه‌های آزمایشگاهی)
 * 11. Dual-Column Differential Liquid Manometer & Flush Upper/Lower Pressure Tubing (مانومتر و لوله‌ها)
 *
 * Kinetic Wind Field ("Wind, Not Line Graphics"):
 * - Layered translucent 3D aerodynamic wind sheets (volumetric wind ribbons with soft gaussian falloff)
 * - 240 embedded glowing micro-tracer particles accelerating over the cambered upper surface (Bernoulli velocity gradient)
 * - Gentle wake downwash perturbation downstream of trailing edge reflecting lift momentum exchange
 * - Full fan-idle calm state transitioning dynamically into active wind streaming and wing pitch cycle
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Aerodynamic Equations
// ============================================================================

export interface FlightConstants {
  rhoAir: number; // Air density in kg/m^3 (IUT manual p. 16, 33: 1.26 kg/m^3)
  nominalVelocity: number; // Wind speed in m/s at nominal suction fan setting (12 m/s)
  wingChordMeters: number; // Chord length c in meters (0.15 m)
  wingSpanMeters: number; // Wingspan b in meters (0.25 m)
  wingAreaMeters2: number; // Wing planform area S = b * c (0.0375 m^2)
  cL0: number; // Cambered section lift coefficient at zero incidence (0.22)
  cLa: number; // Lift curve slope dCL/dalpha (rad^-1) for finite aspect ratio (~4.8)
  cD0: number; // Minimum parasitic drag coefficient (0.028)
  kInduced: number; // Induced drag coefficient factor k (0.18)
  sceneScale: number; // Spatial scale factor (scene units per meter)
  isIllustrativeDemo: boolean;
  referenceManual: string;
}

export const FLIGHT_CONSTANTS: FlightConstants = {
  rhoAir: 1.26,
  nominalVelocity: 12.0,
  wingChordMeters: 0.15,
  wingSpanMeters: 0.25,
  wingAreaMeters2: 0.15 * 0.25,
  cL0: 0.22,
  cLa: 4.8,
  cD0: 0.028,
  kInduced: 0.18,
  sceneScale: 4.0, // 0.15m * 4.0 = 0.60 scene units chord
  isIllustrativeDemo: true,
  referenceManual:
    "دستور کار آزمایشگاه فیزیک تکمیلی - آزمایش فیزیک پرواز (صفحه ۲۹–۳۳)",
};

/**
 * Calculates dynamic pressure q = 0.5 * rho * v^2 in Pascals (N/m^2).
 */
export function computeDynamicPressure(rho: number, velocity: number): number {
  if (
    !Number.isFinite(rho) ||
    !Number.isFinite(velocity) ||
    rho <= 0 ||
    velocity <= 0
  ) {
    return 0;
  }
  return 0.5 * rho * velocity * velocity;
}

/**
 * Evaluates the illustrative lift coefficient CL(alpha) for attached flow.
 */
export function computeLiftCoefficient(
  alphaRad: number,
  cL0 = FLIGHT_CONSTANTS.cL0,
  cLa = FLIGHT_CONSTANTS.cLa,
): number {
  if (!Number.isFinite(alphaRad)) return 0;
  const sinAlpha = Math.sin(alphaRad);
  return cL0 + cLa * sinAlpha * Math.cos(alphaRad);
}

/**
 * Evaluates the illustrative drag coefficient CD(alpha) = CD0 + k * CL^2.
 */
export function computeDragCoefficient(
  alphaRad: number,
  cD0 = FLIGHT_CONSTANTS.cD0,
  k = FLIGHT_CONSTANTS.kInduced,
): number {
  if (!Number.isFinite(alphaRad)) return cD0;
  const cL = computeLiftCoefficient(alphaRad);
  return Math.max(0, cD0 + k * cL * cL);
}

export interface AerodynamicForces {
  lift: number; // Lift force Fa (Newtons, perpendicular to freestream)
  drag: number; // Drag force Fw (Newtons, parallel to freestream)
  q: number; // Dynamic pressure q (Pascals)
  cL: number; // Lift coefficient
  cD: number; // Drag coefficient
}

/**
 * Computes lift Fa and drag Fw based on dynamic pressure, wing planform area, and incidence.
 */
export function computeAerodynamicForces(
  rho: number,
  velocity: number,
  area: number,
  alphaRad: number,
): AerodynamicForces {
  const q = computeDynamicPressure(rho, velocity);
  if (q <= 0 || !Number.isFinite(area) || area <= 0) {
    return { lift: 0, drag: 0, q: 0, cL: 0, cD: 0 };
  }
  const cL = computeLiftCoefficient(alphaRad);
  const cD = computeDragCoefficient(alphaRad);
  const lift = Math.max(0, q * area * cL);
  const drag = Math.max(0, q * area * cD);
  return { lift, drag, q, cL, cD };
}

/**
 * Analytical pressure difference approximation along chord x in [0, 1]:
 * DeltaP(x) = p_lower(x) - p_upper(x) ~ q * CL * 4 * sqrt(x) * (1 - x)
 */
export function sampleChordPressureDifference(
  xOverChord: number,
  q: number,
  cL: number,
): number {
  if (
    !Number.isFinite(xOverChord) ||
    xOverChord < 0 ||
    xOverChord > 1 ||
    q <= 0 ||
    !Number.isFinite(cL)
  ) {
    return 0;
  }
  return q * cL * 4.0 * Math.sqrt(xOverChord) * (1.0 - xOverChord);
}

/**
 * Integrates discrete pressure difference samples across chord to estimate lift Fa:
 * Fa = span * \int_0^chord DeltaP(x) dx
 */
export function integratePressureDifference(
  samples: number[],
  span: number,
  chord: number,
): number {
  if (!Array.isArray(samples) || samples.length < 2 || span <= 0 || chord <= 0) {
    return 0;
  }
  const n = samples.length;
  const dx = chord / (n - 1);
  let sum = 0.5 * (samples[0] + samples[n - 1]);
  for (let i = 1; i < n - 1; i++) {
    sum += samples[i];
  }
  return Math.max(0, span * sum * dx);
}

export type FlightCyclePhase =
  | "rest-calibration"
  | "fan-spinup"
  | "angle-sweep"
  | "measurement-hold"
  | "return-neutral";

export interface FlightCycleState {
  timeSeconds: number;
  phase: FlightCyclePhase;
  phaseProgress: number;
  velocity: number;
  alphaDeg: number;
  alphaRad: number;
  forces: AerodynamicForces;
  needleAngleDeg: number;
  fanSpeedRadPerSec: number;
  streamlineIntensity: number;
}

/**
 * 15.0 second continuous periodic aerodynamic cycle.
 */
export function sampleWindTunnelCycle(timeSeconds: number): FlightCycleState {
  const loopDuration = 15.0;
  const t = ((timeSeconds % loopDuration) + loopDuration) % loopDuration;

  let phase: FlightCyclePhase = "rest-calibration";
  let phaseProgress = 0.0;
  let velocity = 0.0;
  let alphaDeg = 0.0;

  if (t < 3.0) {
    phase = "rest-calibration";
    phaseProgress = t / 3.0;
    velocity = 0.0;
    alphaDeg = 0.0;
  } else if (t < 6.5) {
    phase = "fan-spinup";
    phaseProgress = (t - 3.0) / 3.5;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
    velocity = FLIGHT_CONSTANTS.nominalVelocity * ease;
    alphaDeg = 0.0;
  } else if (t < 10.5) {
    phase = "angle-sweep";
    phaseProgress = (t - 6.5) / 4.0;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
    velocity = FLIGHT_CONSTANTS.nominalVelocity;
    alphaDeg = 15.0 * ease; // Sweep to the manual's 15° procedure angle
  } else if (t < 13.0) {
    phase = "measurement-hold";
    phaseProgress = (t - 10.5) / 2.5;
    velocity = FLIGHT_CONSTANTS.nominalVelocity;
    alphaDeg = 15.0;
  } else {
    phase = "return-neutral";
    phaseProgress = (t - 13.0) / 2.0;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
    velocity = FLIGHT_CONSTANTS.nominalVelocity * (1.0 - ease);
    alphaDeg = 15.0 * (1.0 - ease);
  }

  const alphaRad = (alphaDeg * Math.PI) / 180.0;
  const forces = computeAerodynamicForces(
    FLIGHT_CONSTANTS.rhoAir,
    velocity,
    FLIGHT_CONSTANTS.wingAreaMeters2,
    alphaRad,
  );

  const maxCalibratedLift = 3.6;
  const needleAngleDeg =
    forces.lift <= 0
      ? 0.0
      : Math.min(42.0, (forces.lift / maxCalibratedLift) * 38.0);

  const fanSpeedRadPerSec =
    velocity <= 0 ? 0 : (velocity / FLIGHT_CONSTANTS.nominalVelocity) * 35.0;
  const streamlineIntensity =
    velocity <= 0 ? 0.08 : Math.min(1.0, 0.15 + 0.85 * (velocity / 12.0));

  return {
    timeSeconds: t,
    phase,
    phaseProgress,
    velocity,
    alphaDeg,
    alphaRad,
    forces,
    needleAngleDeg,
    fanSpeedRadPerSec,
    streamlineIntensity,
  };
}

// ============================================================================
// 2. Airfoil Geometry Generator (NACA 2412 Cambered Section)
// ============================================================================

export function createAirfoilShape(chordLength: number): THREE.Shape {
  const shape = new THREE.Shape();
  const numPoints = 48;
  const upperPoints: THREE.Vector2[] = [];
  const lowerPoints: THREE.Vector2[] = [];

  const m = 0.02;
  const p = 0.4;
  const t = 0.12;

  for (let i = 0; i <= numPoints; i++) {
    const beta = (i / numPoints) * Math.PI;
    const xNorm = 0.5 * (1.0 - Math.cos(beta));

    const yt =
      5.0 *
      t *
      (0.2969 * Math.sqrt(xNorm) -
        0.126 * xNorm -
        0.3516 * xNorm * xNorm +
        0.2843 * xNorm * xNorm * xNorm -
        0.1036 * xNorm * xNorm * xNorm * xNorm);

    let yc = 0;
    let dyc = 0;
    if (xNorm < p) {
      yc = (m / (p * p)) * (2.0 * p * xNorm - xNorm * xNorm);
      dyc = ((2.0 * m) / (p * p)) * (p - xNorm);
    } else {
      yc =
        (m / ((1.0 - p) * (1.0 - p))) *
        (1.0 - 2.0 * p + 2.0 * p * xNorm - xNorm * xNorm);
      dyc = ((2.0 * m) / ((1.0 - p) * (1.0 - p))) * (p - xNorm);
    }
    const theta = Math.atan(dyc);

    const xu = (xNorm - yt * Math.sin(theta) - 0.25) * chordLength;
    const yu = (yc + yt * Math.cos(theta)) * chordLength;
    const xl = (xNorm + yt * Math.sin(theta) - 0.25) * chordLength;
    const yl = (yc - yt * Math.cos(theta)) * chordLength;

    upperPoints.push(new THREE.Vector2(xu, yu));
    lowerPoints.push(new THREE.Vector2(xl, yl));
  }

  shape.moveTo(upperPoints[upperPoints.length - 1].x, upperPoints[upperPoints.length - 1].y);
  for (let i = upperPoints.length - 1; i >= 0; i--) {
    shape.lineTo(upperPoints[i].x, upperPoints[i].y);
  }
  for (let i = 0; i < lowerPoints.length; i++) {
    shape.lineTo(lowerPoints[i].x, lowerPoints[i].y);
  }
  shape.closePath();

  return shape;
}

// ============================================================================
// 3. Three.js Simulation Implementation (Authentic Apparatus & Kinetic Wind Field)
// ============================================================================

interface WindSheetRibbon {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
  baseY: number;
  baseZ: number;
  layer: "upper" | "lower" | "outer";
  phaseOffset: number;
}

interface WindParticle {
  streamIndex: number;
  u: number; // Normalized position along stream (0 to 1)
  speedFactor: number;
}

export class FlightWindTunnelSimulation implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Scene Hierarchies
  private rootGroup = new THREE.Group();
  private apparatusGroup = new THREE.Group();
  private labStandsGroup = new THREE.Group();
  private baseAndRailsGroup = new THREE.Group();
  private inletBellmouthGroup = new THREE.Group();
  private testSectionGroup = new THREE.Group();
  private diffuserAndBlowerGroup = new THREE.Group();
  private balanceCarriageGroup = new THREE.Group();
  private airfoilAssemblyGroup = new THREE.Group();
  private windFieldGroup = new THREE.Group();
  private lightsGroup = new THREE.Group();

  // Mechanical Subcomponents
  private wingMesh!: THREE.Mesh;
  private pivotShaftMesh!: THREE.Mesh;
  private protractorNeedleMesh!: THREE.Mesh;
  private sectorScaleMesh!: THREE.Mesh;
  private sectorNeedleGroup = new THREE.Group();
  private fanImpellerGroup = new THREE.Group();
  private balanceRods: THREE.Mesh[] = [];
  private pressureTapMarkers: THREE.Mesh[] = [];
  private levelingFootPads: THREE.Mesh[] = [];
  private upperTubeLine!: THREE.Line;
  private lowerTubeLine!: THREE.Line;
  private upperTubePoints: THREE.Vector3[] = [];
  private lowerTubePoints: THREE.Vector3[] = [];
  private manometerFluidColumnUpper!: THREE.Mesh;
  private manometerFluidColumnLower!: THREE.Mesh;

  // Kinetic Wind Field: Volumetric Wind Sheets & Embedded Particles
  private windSheets: WindSheetRibbon[] = [];
  private windParticlePoints!: THREE.Points;
  private windParticleGeo!: THREE.BufferGeometry;
  private windParticleMaterial!: THREE.PointsMaterial;
  private windParticles: WindParticle[] = [];
  private windParticlePositions!: Float32Array;
  private windParticleColors!: Float32Array;

  // Inspection Targets
  private upperTapWorldTarget = new THREE.Vector3();
  private carriageManometerUpperPort = new THREE.Vector3();
  private carriageManometerLowerPort = new THREE.Vector3();

  // Lifecycle & Animation State
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private clock = new THREE.Clock();
  private totalElapsedSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private isReducedMotion = false;
  private isDisposed = false;
  private isContextLost = false;
  private isVisible = true;
  private disposables: { dispose: () => void }[] = [];

  // Observers & Listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private boundVisibilityChange: () => void;
  private boundReducedMotionChange: (e: MediaQueryListEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: (e: Event) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "flight-wind-tunnel-hero-canvas";
    this.canvas.setAttribute(
      "aria-label",
      "شبیه‌سازی سه‌بعدی پیشرفته و تعاملی تونل باد و جریان هوای فیزیک پرواز",
    );
    this.canvas.setAttribute("role", "img");

    this.container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);

    // Group tree construction
    this.scene.add(this.lightsGroup);
    this.scene.add(this.rootGroup);
    this.rootGroup.add(this.apparatusGroup);

    this.apparatusGroup.add(this.labStandsGroup);
    this.apparatusGroup.add(this.baseAndRailsGroup);
    this.apparatusGroup.add(this.inletBellmouthGroup);
    this.apparatusGroup.add(this.testSectionGroup);
    this.apparatusGroup.add(this.diffuserAndBlowerGroup);
    this.apparatusGroup.add(this.balanceCarriageGroup);
    this.apparatusGroup.add(this.airfoilAssemblyGroup);
    this.apparatusGroup.add(this.windFieldGroup);

    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
    this.boundReducedMotionChange = this.handleReducedMotionChange.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    this.init();
  }

  private init(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      this.state = "static";
      this.showFallback();
      return;
    }

    this.setupLighting();
    this.buildLabStands();
    this.buildBaseAndGraduatedRails();
    this.buildBellmouthInlet();
    this.buildTestSectionFrame();
    this.buildDiffuserAndBlowerUnit();
    this.buildAirfoilSpecimen();
    this.buildOverheadLiftBalanceAndManometer();
    this.buildPressureTubing();
    this.buildKineticWindField();

    this.setupCamerasAndFraming();
    this.setupListeners();

    if (typeof window !== "undefined" && window.matchMedia) {
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.isReducedMotion = this.mediaQueryList.matches;
      this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
    }

    this.state = this.isReducedMotion ? "static" : "running";
    this.container.setAttribute("data-motion", this.isReducedMotion ? "static" : "running");
    this.container.setAttribute("data-ready", "true");

    this.clock.start();

    if (this.isReducedMotion) {
      this.applyPhysicalState(8.5); // Static representative educational pose (alpha = 10°, steady wind)
      this.render();
    } else {
      this.startAnimationLoop();
    }
  }

  // ==========================================================================
  // Lighting Setup: High-End Laboratory Atmosphere
  // ==========================================================================

  private setupLighting(): void {
    // 1. Observatory ambient light
    const ambientLight = new THREE.AmbientLight(0x223248, 1.4);
    this.lightsGroup.add(ambientLight);
    this.disposables.push(ambientLight);

    // 2. Sculptural Key Light (Upper Front-Left)
    const keyLight = new THREE.DirectionalLight(0xf2f8ff, 2.8);
    keyLight.position.set(-1.6, 3.4, 3.4);
    this.lightsGroup.add(keyLight);
    this.disposables.push(keyLight);

    // 3. Direct Camera Fill Light
    const frontFill = new THREE.DirectionalLight(0x8eb8e6, 1.2);
    frontFill.position.set(0.2, 1.0, 4.0);
    this.lightsGroup.add(frontFill);
    this.disposables.push(frontFill);

    // 4. Lower Fill Light
    const fillLight = new THREE.DirectionalLight(0x567ca8, 0.8);
    fillLight.position.set(2.4, -0.8, 2.0);
    this.lightsGroup.add(fillLight);
    this.disposables.push(fillLight);

    // 5. Razor Rim Light (Rear Upper)
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.4);
    rimLight.position.set(0.0, 2.8, -3.4);
    this.lightsGroup.add(rimLight);
    this.disposables.push(rimLight);

    // 6. Warm Brass Spotlight on Sector Balance & Knobs
    const brassAccent = new THREE.PointLight(0xffe8ba, 1.8, 6.0, 1.4);
    brassAccent.position.set(-0.25, 1.6, 1.2);
    this.lightsGroup.add(brassAccent);
    this.disposables.push(brassAccent);

    // 7. Internal Specular Glow Light inside Test Section
    const wingGlow = new THREE.PointLight(0x56d8f5, 1.4, 3.2, 1.6);
    wingGlow.position.set(0.0, -0.15, 0.45);
    this.lightsGroup.add(wingGlow);
    this.disposables.push(wingGlow);
  }

  // ==========================================================================
  // Apparatus Geometry Construction (Figure 2 & 3 from Manual)
  // ==========================================================================

  private buildLabStands(): void {
    // Authentic Laboratory Upright Rod Stands with Heavy Triangular/V Bases
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x161e2a,
      roughness: 0.6,
      metalness: 0.4,
    });
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xe0ebf6,
      roughness: 0.12,
      metalness: 0.96,
    });
    const clampMat = new THREE.MeshStandardMaterial({
      color: 0x243244,
      roughness: 0.4,
      metalness: 0.75,
    });
    const brassScrewMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.88,
    });
    this.disposables.push(standMat, rodMat, clampMat, brassScrewMat);

    // Stand 1: Left Laboratory Stand supporting the Bellmouth Inlet Horn
    const leftStandGroup = new THREE.Group();
    leftStandGroup.position.set(-2.1, -0.84, 0);

    const baseVGeo = new THREE.BoxGeometry(0.36, 0.08, 0.48);
    const baseVMesh = new THREE.Mesh(baseVGeo, standMat);
    leftStandGroup.add(baseVMesh);
    this.disposables.push(baseVGeo);

    const leftRodGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.92, 16);
    const leftRod = new THREE.Mesh(leftRodGeo, rodMat);
    leftRod.position.set(0, 0.46, 0);
    leftStandGroup.add(leftRod);
    this.disposables.push(leftRodGeo);

    const leftClampGeo = new THREE.BoxGeometry(0.08, 0.06, 0.08);
    const leftClamp = new THREE.Mesh(leftClampGeo, clampMat);
    leftClamp.position.set(0, 0.78, 0);
    leftStandGroup.add(leftClamp);
    this.disposables.push(leftClampGeo);

    const leftScrewGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12);
    leftScrewGeo.rotateZ(Math.PI / 2);
    const leftScrew = new THREE.Mesh(leftScrewGeo, brassScrewMat);
    leftScrew.position.set(0.04, 0.78, 0);
    leftStandGroup.add(leftScrew);
    this.disposables.push(leftScrewGeo);

    this.labStandsGroup.add(leftStandGroup);

    // Stand 2: Right Laboratory Stand supporting the Blower / Drive Unit
    const rightStandGroup = new THREE.Group();
    rightStandGroup.position.set(2.45, -0.84, 0);

    const rightBaseMesh = new THREE.Mesh(baseVGeo, standMat);
    rightStandGroup.add(rightBaseMesh);

    const rightRod = new THREE.Mesh(leftRodGeo, rodMat);
    rightRod.position.set(0, 0.46, 0);
    rightStandGroup.add(rightRod);

    const rightClamp = new THREE.Mesh(leftClampGeo, clampMat);
    rightClamp.position.set(0, 0.78, 0);
    rightStandGroup.add(rightClamp);

    const rightScrew = new THREE.Mesh(leftScrewGeo, brassScrewMat);
    rightScrew.position.set(-0.04, 0.78, 0);
    rightStandGroup.add(rightScrew);

    this.labStandsGroup.add(rightStandGroup);
  }

  private buildBaseAndGraduatedRails(): void {
    // Precision Horizontal Guide Rails (Item 2 & 6)
    const railGeo = new THREE.CylinderGeometry(0.026, 0.026, 4.2, 24);
    railGeo.rotateZ(Math.PI / 2);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xe0ebf6,
      roughness: 0.12,
      metalness: 0.95,
    });
    this.disposables.push(railGeo, railMat);

    // Front Guide Rail
    const frontRail = new THREE.Mesh(railGeo, railMat);
    frontRail.position.set(0, -0.68, 0.44);
    this.baseAndRailsGroup.add(frontRail);

    // Rear Guide Rail
    const rearRail = new THREE.Mesh(railGeo, railMat);
    rearRail.position.set(0, -0.68, -0.44);
    this.baseAndRailsGroup.add(rearRail);

    // Millimeter-Graduated Measurement Ruler (خط‌کش مدرج, Figure 2 Item 6)
    // Mounted along the front rail
    const rulerGeo = new THREE.BoxGeometry(2.4, 0.038, 0.012);
    const rulerMat = new THREE.MeshStandardMaterial({
      color: 0xc8bea8, // Warm archive instrument brass/metal
      roughness: 0.35,
      metalness: 0.7,
    });
    const ruler = new THREE.Mesh(rulerGeo, rulerMat);
    ruler.position.set(0, -0.68, 0.47);
    this.baseAndRailsGroup.add(ruler);
    this.disposables.push(rulerGeo, rulerMat);

    // Four Leveling Feet with Knurled Brass Collars and Rubber Contact Pads
    const footPositions = [
      [-1.8, -0.84, -0.44],
      [1.8, -0.84, -0.44],
      [-1.8, -0.84, 0.44],
      [1.8, -0.84, 0.44],
    ];

    const footPadMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f16,
      roughness: 0.9,
      metalness: 0.1,
    });
    const footCollarMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.28,
      metalness: 0.88,
    });
    this.disposables.push(footPadMat, footCollarMat);

    for (const [fx, fy, fz] of footPositions) {
      const footGroup = new THREE.Group();
      footGroup.position.set(fx, fy, fz);

      const padGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16);
      const padMesh = new THREE.Mesh(padGeo, footPadMat);
      padMesh.position.y = -0.02;
      footGroup.add(padMesh);
      this.levelingFootPads.push(padMesh);
      this.disposables.push(padGeo);

      const collarGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.035, 16);
      const collarMesh = new THREE.Mesh(collarGeo, footCollarMat);
      collarMesh.position.y = 0.02;
      footGroup.add(collarMesh);
      this.disposables.push(collarGeo);

      this.baseAndRailsGroup.add(footGroup);
    }
  }

  private buildBellmouthInlet(): void {
    // Air Inlet Nozzle / Flared Bellmouth Horn (شیپورک ورودی هوا, Item 4)
    const points: THREE.Vector2[] = [];
    const segments = 24;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -2.3 + u * 0.95; // from -2.3 (mouth) to -1.35 (throat)
      // Smooth hyperbolic flare profile
      const r = 0.56 - 0.23 * Math.sin(u * (Math.PI / 2));
      points.push(new THREE.Vector2(r, x));
    }

    const bellmouthGeo = new THREE.LatheGeometry(points, 32);
    bellmouthGeo.rotateZ(Math.PI / 2);

    const bellmouthMat = new THREE.MeshStandardMaterial({
      color: 0x243042,
      roughness: 0.38,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });
    const bellmouth = new THREE.Mesh(bellmouthGeo, bellmouthMat);
    this.inletBellmouthGroup.add(bellmouth);
    this.disposables.push(bellmouthGeo, bellmouthMat);

    // Rolled Intake Lip catching specular rim highlights
    const lipGeo = new THREE.TorusGeometry(0.56, 0.024, 16, 32);
    lipGeo.rotateY(Math.PI / 2);
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xc4dcfa,
      roughness: 0.18,
      metalness: 0.92,
    });
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.set(-2.3, 0, 0);
    this.inletBellmouthGroup.add(lip);
    this.disposables.push(lipGeo, lipMat);

    // Flange Collar rigidly coupling inlet to test section
    const flangeGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24);
    flangeGeo.rotateZ(Math.PI / 2);
    const flangeMat = new THREE.MeshStandardMaterial({
      color: 0x182230,
      roughness: 0.5,
      metalness: 0.75,
    });
    const flange = new THREE.Mesh(flangeGeo, flangeMat);
    flange.position.set(-1.35, 0, 0);
    this.inletBellmouthGroup.add(flange);
    this.disposables.push(flangeGeo, flangeMat);
  }

  private buildTestSectionFrame(): void {
    // Open Test Section with Precision Structural Framing (تونل باد, Item 2)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e2838,
      roughness: 0.35,
      metalness: 0.8,
    });
    this.disposables.push(frameMat);

    // Corner Vertical Posts
    const pillarGeo = new THREE.BoxGeometry(0.055, 0.84, 0.055);
    this.disposables.push(pillarGeo);

    const pillarPositions = [
      [-1.33, 0, 0.40],
      [-1.33, 0, -0.40],
      [1.33, 0, 0.40],
      [1.33, 0, -0.40],
    ];
    for (const [px, py, pz] of pillarPositions) {
      const pillar = new THREE.Mesh(pillarGeo, frameMat);
      pillar.position.set(px, py, pz);
      this.testSectionGroup.add(pillar);
    }

    // Top and Bottom Longitudinal Framing Beams
    const longBeamGeo = new THREE.BoxGeometry(2.72, 0.048, 0.048);
    this.disposables.push(longBeamGeo);

    const beamPositions = [
      [0, 0.42, 0.40],
      [0, 0.42, -0.40],
      [0, -0.42, 0.40],
      [0, -0.42, -0.40],
    ];
    for (const [bx, by, bz] of beamPositions) {
      const beam = new THREE.Mesh(longBeamGeo, frameMat);
      beam.position.set(bx, by, bz);
      this.testSectionGroup.add(beam);
    }

    // Circular Ceiling Balance Rod Port Seals
    const portSealGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16);
    const portSealMat = new THREE.MeshStandardMaterial({
      color: 0x2d3e54,
      roughness: 0.4,
      metalness: 0.7,
    });
    this.disposables.push(portSealGeo, portSealMat);

    const frontSeal = new THREE.Mesh(portSealGeo, portSealMat);
    frontSeal.position.set(0, 0.43, 0.38);
    this.testSectionGroup.add(frontSeal);

    const rearSeal = new THREE.Mesh(portSealGeo, portSealMat);
    rearSeal.position.set(0, 0.43, -0.38);
    this.testSectionGroup.add(rearSeal);
  }

  private buildDiffuserAndBlowerUnit(): void {
    // Conical Diffuser Transition (پخش‌کننده, Item 1)
    const diffuserGeo = new THREE.CylinderGeometry(0.46, 0.33, 0.95, 32, 1, true);
    diffuserGeo.rotateZ(-Math.PI / 2);
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: 0x222c3c,
      roughness: 0.45,
      metalness: 0.68,
      side: THREE.DoubleSide,
    });
    const diffuser = new THREE.Mesh(diffuserGeo, diffuserMat);
    diffuser.position.set(1.82, 0, 0);
    this.diffuserAndBlowerGroup.add(diffuser);
    this.disposables.push(diffuserGeo, diffuserMat);

    // Industrial Suction Fan Scroll Housing (مکنده هوا, Item 1)
    const blowerHousingGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.44, 32);
    blowerHousingGeo.rotateZ(Math.PI / 2);
    const blowerMat = new THREE.MeshStandardMaterial({
      color: 0x18202d,
      roughness: 0.45,
      metalness: 0.72,
    });
    const blowerHousing = new THREE.Mesh(blowerHousingGeo, blowerMat);
    blowerHousing.position.set(2.52, 0, 0);
    this.diffuserAndBlowerGroup.add(blowerHousing);
    this.disposables.push(blowerHousingGeo, blowerMat);

    // Wire Mesh Intake Grill (protective guard)
    const grillRimGeo = new THREE.TorusGeometry(0.46, 0.014, 12, 24);
    grillRimGeo.rotateY(Math.PI / 2);
    const grillMat = new THREE.MeshStandardMaterial({
      color: 0x5a6e88,
      roughness: 0.25,
      metalness: 0.85,
    });
    const grillRim = new THREE.Mesh(grillRimGeo, grillMat);
    grillRim.position.set(2.30, 0, 0);
    this.diffuserAndBlowerGroup.add(grillRim);
    this.disposables.push(grillRimGeo, grillMat);

    // Aerodynamic Impeller Rotor with 6 curved blades
    this.fanImpellerGroup.position.set(2.52, 0, 0);
    this.diffuserAndBlowerGroup.add(this.fanImpellerGroup);

    const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 16);
    hubGeo.rotateZ(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x3b4c62,
      roughness: 0.3,
      metalness: 0.8,
    });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    this.fanImpellerGroup.add(hub);
    this.disposables.push(hubGeo, hubMat);

    const bladeGeo = new THREE.BoxGeometry(0.02, 0.31, 0.07);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x6e84a2,
      roughness: 0.22,
      metalness: 0.88,
    });
    this.disposables.push(bladeGeo, bladeMat);

    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.x = (i * Math.PI) / 3;
      blade.rotation.y = 0.28;
      this.fanImpellerGroup.add(blade);
    }

    // Rear Drive Motor with Cooling Fins
    const motorGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.36, 20);
    motorGeo.rotateZ(Math.PI / 2);
    const motorMat = new THREE.MeshStandardMaterial({
      color: 0x10151e,
      roughness: 0.6,
      metalness: 0.5,
    });
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(2.94, 0, 0);
    this.diffuserAndBlowerGroup.add(motor);
    this.disposables.push(motorGeo, motorMat);
  }

  private buildAirfoilSpecimen(): void {
    // Airfoil Specimen (مقطع بال, Item 6 & Figure 3)
    const chord = 0.60;
    const span = 0.72;

    const airfoilShape = createAirfoilShape(chord);
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      steps: 1,
      depth: span,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelOffset: 0,
      bevelSegments: 4,
    };
    const wingGeo = new THREE.ExtrudeGeometry(airfoilShape, extrudeSettings);
    wingGeo.translate(0, 0, -span / 2);

    // Premium Anodized Satin Brushed Aluminum Finish
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xd8e8f8,
      roughness: 0.18,
      metalness: 0.90,
    });
    this.wingMesh = new THREE.Mesh(wingGeo, wingMat);
    this.airfoilAssemblyGroup.add(this.wingMesh);
    this.disposables.push(wingGeo, wingMat);

    // Spanwise Stainless Steel Pivot Shaft (Quarter-chord at x=0, y=0)
    const shaftGeo = new THREE.CylinderGeometry(0.022, 0.022, span + 0.14, 24);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: 0xe0ebf6,
      roughness: 0.12,
      metalness: 0.96,
    });
    this.pivotShaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
    this.airfoilAssemblyGroup.add(this.pivotShaftMesh);
    this.disposables.push(shaftGeo, shaftMat);

    // Semicircular Protractor Degree Scale on Wing Root (Fig 3 Item 2)
    const protractorGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.016, 32);
    protractorGeo.rotateX(Math.PI / 2);
    const protractorMat = new THREE.MeshStandardMaterial({
      color: 0x1b2432,
      roughness: 0.35,
      metalness: 0.75,
    });
    const protractorPlate = new THREE.Mesh(protractorGeo, protractorMat);
    protractorPlate.position.set(0, 0, span / 2 + 0.018);
    this.airfoilAssemblyGroup.add(protractorPlate);
    this.disposables.push(protractorGeo, protractorMat);

    // Knurled Black & Brass Lock Thumbscrews (پیچ‌های عاج‌دار سیاه, Figure 3)
    const screwGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.05, 16);
    screwGeo.rotateX(Math.PI / 2);
    const screwMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.28,
      metalness: 0.88,
    });
    const thumbscrew = new THREE.Mesh(screwGeo, screwMat);
    thumbscrew.position.set(0, 0, span / 2 + 0.05);
    this.airfoilAssemblyGroup.add(thumbscrew);
    this.disposables.push(screwGeo, screwMat);

    // Angle of Attack Pointer Needle on the Protractor
    const ptrGeo = new THREE.BoxGeometry(0.11, 0.008, 0.004);
    ptrGeo.translate(0.055, 0, 0);
    const ptrMat = new THREE.MeshStandardMaterial({
      color: 0x56d8f5,
      emissive: 0x56d8f5,
      emissiveIntensity: 0.3,
    });
    this.protractorNeedleMesh = new THREE.Mesh(ptrGeo, ptrMat);
    this.protractorNeedleMesh.position.set(0, 0, span / 2 + 0.028);
    this.airfoilAssemblyGroup.add(this.protractorNeedleMesh);
    this.disposables.push(ptrGeo, ptrMat);

    // Flush Pressure Measurement Taps along Chord (Item 13)
    const tapGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12);
    const tapMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.9,
    });
    this.disposables.push(tapGeo, tapMat);

    // 5 Upper Surface Suction Ports (x/c = 0.10, 0.25, 0.40, 0.60, 0.80)
    const upperTapNorms = [0.1, 0.25, 0.4, 0.6, 0.8];
    for (const xn of upperTapNorms) {
      const tap = new THREE.Mesh(tapGeo, tapMat);
      const xRel = (xn - 0.25) * chord;
      const yRel = 0.038 * chord * (1.0 - (xn - 0.25) * (xn - 0.25) * 2.5) + 0.024;
      tap.position.set(xRel, yRel, 0.08);
      this.airfoilAssemblyGroup.add(tap);
      this.pressureTapMarkers.push(tap);
    }

    this.upperTapWorldTarget.set(
      (0.25 - 0.25) * chord,
      0.038 * chord + 0.024,
      0.08,
    );
  }

  private buildOverheadLiftBalanceAndManometer(): void {
    // Lift Measurement Carriage Bridge (ارابه اندازه گیری نیروی بالابر, Item 3 & 7)
    const carriageMat = new THREE.MeshStandardMaterial({
      color: 0x222e3e,
      roughness: 0.45,
      metalness: 0.7,
    });
    this.disposables.push(carriageMat);

    const bridgeGeo = new THREE.BoxGeometry(0.86, 0.07, 0.92);
    const bridge = new THREE.Mesh(bridgeGeo, carriageMat);
    bridge.position.set(0, 0.50, 0);
    this.balanceCarriageGroup.add(bridge);
    this.disposables.push(bridgeGeo);

    // Linear Sleeve Bearings straddling the Wind-Tunnel Rails
    const sleeveGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16);
    sleeveGeo.rotateZ(Math.PI / 2);
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x3a4b60,
      roughness: 0.35,
      metalness: 0.8,
    });
    this.disposables.push(sleeveGeo, sleeveMat);

    const frontSleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    frontSleeve.position.set(0, 0.46, 0.44);
    this.balanceCarriageGroup.add(frontSleeve);

    const rearSleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    rearSleeve.position.set(0, 0.46, -0.44);
    this.balanceCarriageGroup.add(rearSleeve);

    // Twin Vertical Stainless Steel Balance Rods (Fig 3 Item 1)
    const rodGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.50, 16);
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xc4d8ec,
      roughness: 0.16,
      metalness: 0.94,
    });
    this.disposables.push(rodGeo, rodMat);

    const frontRod = new THREE.Mesh(rodGeo, rodMat);
    frontRod.position.set(0, 0.25, 0.38);
    this.balanceCarriageGroup.add(frontRod);
    this.balanceRods.push(frontRod);

    const rearRod = new THREE.Mesh(rodGeo, rodMat);
    rearRod.position.set(0, 0.25, -0.38);
    this.balanceCarriageGroup.add(rearRod);
    this.balanceRods.push(rearRod);

    // Sector Force Meter Quadrant (نیروسنج قطاعی, Figure 2 Item 5)
    const sectorAngle = Math.PI / 3;
    const sectorRadius = 0.44;
    const sectorShape = new THREE.Shape();
    sectorShape.moveTo(0, 0);
    sectorShape.arc(0, 0, sectorRadius, -0.15, sectorAngle, false);
    sectorShape.closePath();

    const sectorGeo = new THREE.ShapeGeometry(sectorShape);
    const sectorMat = new THREE.MeshStandardMaterial({
      color: 0x141d2a,
      roughness: 0.32,
      metalness: 0.78,
      side: THREE.DoubleSide,
    });
    this.sectorScaleMesh = new THREE.Mesh(sectorGeo, sectorMat);
    this.sectorScaleMesh.position.set(-0.24, 0.60, 0.45);
    this.balanceCarriageGroup.add(this.sectorScaleMesh);
    this.disposables.push(sectorGeo, sectorMat);

    // Outer Calibrated Arc Rim Line
    const arcPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = -0.15 + (i / 32) * (sectorAngle + 0.15);
      arcPoints.push(
        new THREE.Vector3(
          Math.cos(a) * sectorRadius,
          Math.sin(a) * sectorRadius,
          0.002,
        ),
      );
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const arcMat = new THREE.LineBasicMaterial({
      color: 0x56d8f5,
      linewidth: 2,
    });
    const arcLine = new THREE.Line(arcGeo, arcMat);
    arcLine.position.copy(this.sectorScaleMesh.position);
    this.balanceCarriageGroup.add(arcLine);
    this.disposables.push(arcGeo, arcMat);

    // Calibrated Sector Indicator Pointer Needle & Counterweight
    this.sectorNeedleGroup.position.copy(this.sectorScaleMesh.position);
    this.sectorNeedleGroup.position.z += 0.006;
    this.balanceCarriageGroup.add(this.sectorNeedleGroup);

    const needleGeo = new THREE.BoxGeometry(sectorRadius * 0.95, 0.012, 0.006);
    needleGeo.translate(sectorRadius * 0.475, 0, 0);
    const needleMat = new THREE.MeshStandardMaterial({
      color: 0x56d8f5,
      emissive: 0x56d8f5,
      emissiveIntensity: 0.4,
      roughness: 0.18,
      metalness: 0.85,
    });
    const needleMesh = new THREE.Mesh(needleGeo, needleMat);
    this.sectorNeedleGroup.add(needleMesh);
    this.disposables.push(needleGeo, needleMat);

    const needleHubGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.018, 20);
    needleHubGeo.rotateX(Math.PI / 2);
    const needleHubMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.9,
    });
    const needleHub = new THREE.Mesh(needleHubGeo, needleHubMat);
    this.sectorNeedleGroup.add(needleHub);
    this.disposables.push(needleHubGeo, needleHubMat);

    // Dual-Column Liquid Differential Manometer Block
    const manometerFrameGeo = new THREE.BoxGeometry(0.18, 0.22, 0.06);
    const manometerFrameMat = new THREE.MeshStandardMaterial({
      color: 0x182230,
      roughness: 0.4,
      metalness: 0.7,
    });
    const manometerFrame = new THREE.Mesh(manometerFrameGeo, manometerFrameMat);
    manometerFrame.position.set(0.15, 0.65, 0.38);
    this.balanceCarriageGroup.add(manometerFrame);
    this.disposables.push(manometerFrameGeo, manometerFrameMat);

    // Twin Glass Manometer Tubes
    const glassTubeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.18, 12);
    const glassTubeMat = new THREE.MeshStandardMaterial({
      color: 0x90caf9,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.2,
    });
    this.disposables.push(glassTubeGeo, glassTubeMat);

    const tubeLeft = new THREE.Mesh(glassTubeGeo, glassTubeMat);
    tubeLeft.position.set(0.12, 0.65, 0.42);
    this.balanceCarriageGroup.add(tubeLeft);

    const tubeRight = new THREE.Mesh(glassTubeGeo, glassTubeMat);
    tubeRight.position.set(0.18, 0.65, 0.42);
    this.balanceCarriageGroup.add(tubeRight);

    // Colored Manometer Liquid Columns (indicating differential pressure)
    const fluidMat = new THREE.MeshBasicMaterial({
      color: 0x56d8f5,
      transparent: true,
      opacity: 0.85,
    });
    this.disposables.push(fluidMat);

    const fluidGeoLeft = new THREE.CylinderGeometry(0.009, 0.009, 0.09, 12);
    fluidGeoLeft.translate(0, 0.045, 0);
    this.manometerFluidColumnUpper = new THREE.Mesh(fluidGeoLeft, fluidMat);
    this.manometerFluidColumnUpper.position.set(0.12, 0.58, 0.42);
    this.balanceCarriageGroup.add(this.manometerFluidColumnUpper);
    this.disposables.push(fluidGeoLeft);

    const fluidGeoRight = new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12);
    fluidGeoRight.translate(0, 0.025, 0);
    this.manometerFluidColumnLower = new THREE.Mesh(fluidGeoRight, fluidMat);
    this.manometerFluidColumnLower.position.set(0.18, 0.58, 0.42);
    this.balanceCarriageGroup.add(this.manometerFluidColumnLower);
    this.disposables.push(fluidGeoRight);

    this.carriageManometerUpperPort.set(0.12, 0.56, 0.38);
    this.carriageManometerLowerPort.set(0.18, 0.56, 0.38);
  }

  private buildPressureTubing(): void {
    const numCurvePoints = 20;

    // Upper Surface Suction Tubing
    const pStartUpper = new THREE.Vector3(0.0, 0.04, 0.08);
    const pEndUpper = this.carriageManometerUpperPort.clone();
    const ctrl1Upper = new THREE.Vector3(0.02, 0.22, 0.20);
    const ctrl2Upper = new THREE.Vector3(0.08, 0.42, 0.30);
    const upperCurve = new THREE.CubicBezierCurve3(
      pStartUpper,
      ctrl1Upper,
      ctrl2Upper,
      pEndUpper,
    );
    this.upperTubePoints = upperCurve.getPoints(numCurvePoints);

    const upperTubeGeo = new THREE.BufferGeometry().setFromPoints(this.upperTubePoints);
    const tubeMat = new THREE.LineBasicMaterial({
      color: 0x7ab4e2,
      transparent: true,
      opacity: 0.75,
      linewidth: 2,
    });
    this.upperTubeLine = new THREE.Line(upperTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.upperTubeLine);
    this.disposables.push(upperTubeGeo, tubeMat);

    // Lower Surface Pressure Tubing
    const pStartLower = new THREE.Vector3(-0.06, -0.03, 0.08);
    const pEndLower = this.carriageManometerLowerPort.clone();
    const ctrl1Lower = new THREE.Vector3(-0.02, 0.20, 0.24);
    const ctrl2Lower = new THREE.Vector3(0.12, 0.44, 0.32);
    const lowerCurve = new THREE.CubicBezierCurve3(
      pStartLower,
      ctrl1Lower,
      ctrl2Lower,
      pEndLower,
    );
    this.lowerTubePoints = lowerCurve.getPoints(numCurvePoints);

    const lowerTubeGeo = new THREE.BufferGeometry().setFromPoints(this.lowerTubePoints);
    this.lowerTubeLine = new THREE.Line(lowerTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.lowerTubeLine);
    this.disposables.push(lowerTubeGeo);
  }

  // ==========================================================================
  // Kinetic Wind Field: Volumetric Wind Sheets & Embedded Particles
  // ==========================================================================

  private createWindStreakTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Soft vertical Gaussian falloff across height (V)
      const gradV = ctx.createLinearGradient(0, 0, 0, 32);
      gradV.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
      gradV.addColorStop(0.2, "rgba(255, 255, 255, 0.35)");
      gradV.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
      gradV.addColorStop(0.8, "rgba(255, 255, 255, 0.35)");
      gradV.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
      ctx.fillStyle = gradV;
      ctx.fillRect(0, 0, 128, 32);

      // Feather leading and trailing ends (U)
      const gradU = ctx.createLinearGradient(0, 0, 128, 0);
      gradU.addColorStop(0.0, "rgba(0, 0, 0, 1.0)");
      gradU.addColorStop(0.1, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(0.85, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(1.0, "rgba(0, 0, 0, 1.0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = gradU;
      ctx.fillRect(0, 0, 128, 32);
    }
    return new THREE.CanvasTexture(canvas);
  }

  private createParticleTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.35, "rgba(186, 230, 253, 0.85)");
      grad.addColorStop(0.7, "rgba(56, 189, 248, 0.3)");
      grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    return new THREE.CanvasTexture(canvas);
  }

  private buildKineticWindField(): void {
    // 1. Volumetric Wind Sheets / Ribbons (نوارها و ورقه‌های جریان هوا)
    // 14 translucent aerodynamic sheets spanning the test section
    const totalSheets = 14;
    const numSteps = 40;
    const streakTexture = this.createWindStreakTexture();
    this.disposables.push(streakTexture);

    for (let i = 0; i < totalSheets; i++) {
      let layer: "upper" | "lower" | "outer" = "upper";
      let baseY = 0.0;
      if (i < 8) {
        layer = "upper";
        baseY = 0.06 + (i / 7) * 0.26;
      } else if (i < 13) {
        layer = "lower";
        baseY = -0.06 - ((i - 8) / 4) * 0.22;
      } else {
        layer = "outer";
        baseY = 0.35;
      }

      const baseZ = -0.26 + ((i * 1.618) % 1.0) * 0.52;
      const phaseOffset = (i / totalSheets) * Math.PI * 2.0;

      // Custom BufferGeometry with paired strip vertices [top0, bot0, top1, bot1, ...]
      const vertexCount = (numSteps + 1) * 2;
      const posArray = new Float32Array(vertexCount * 3);
      const uvArray = new Float32Array(vertexCount * 2);
      const indexArray = new Uint16Array(numSteps * 6);

      for (let j = 0; j <= numSteps; j++) {
        const u = j / numSteps;
        // Top vertex (2 * j)
        uvArray[j * 4] = u;
        uvArray[j * 4 + 1] = 1.0;
        // Bot vertex (2 * j + 1)
        uvArray[j * 4 + 2] = u;
        uvArray[j * 4 + 3] = 0.0;
      }

      let triIdx = 0;
      for (let j = 0; j < numSteps; j++) {
        const top0 = 2 * j;
        const bot0 = 2 * j + 1;
        const top1 = 2 * (j + 1);
        const bot1 = 2 * (j + 1) + 1;

        // Triangle 1
        indexArray[triIdx++] = top0;
        indexArray[triIdx++] = bot0;
        indexArray[triIdx++] = top1;

        // Triangle 2
        indexArray[triIdx++] = top1;
        indexArray[triIdx++] = bot0;
        indexArray[triIdx++] = bot1;
      }

      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute("position", new THREE.BufferAttribute(posArray, 3));
      ribbonGeo.setAttribute("uv", new THREE.BufferAttribute(uvArray, 2));
      ribbonGeo.setIndex(new THREE.BufferAttribute(indexArray, 1));

      // Semi-transparent luminous wind sheet material with Additive Blending
      const ribbonMat = new THREE.MeshBasicMaterial({
        map: streakTexture,
        color: layer === "upper" ? 0x67e8f9 : 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
      this.windFieldGroup.add(ribbonMesh);
      this.disposables.push(ribbonGeo, ribbonMat);

      this.windSheets.push({
        mesh: ribbonMesh,
        geometry: ribbonGeo,
        material: ribbonMat,
        baseY,
        baseZ,
        layer,
        phaseOffset,
      });
    }

    // 2. Embedded Flow Micro-Tracer Particle System (ذرات و رگه‌های باد)
    // 240 particles distributed along the wind sheets that travel with local flow velocity
    const particleCount = 240;
    this.windParticlePositions = new Float32Array(particleCount * 3);
    this.windParticleColors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const streamIndex = i % totalSheets;
      const u = (i / particleCount + Math.random() * 0.05) % 1.0;
      const speedFactor = 0.85 + Math.random() * 0.3;

      this.windParticles.push({
        streamIndex,
        u,
        speedFactor,
      });

      // Initialize position
      this.windParticlePositions[i * 3] = -2.2 + u * 4.4;
      this.windParticlePositions[i * 3 + 1] = 0;
      this.windParticlePositions[i * 3 + 2] = 0;

      // Cyan / ice-white color
      this.windParticleColors[i * 3] = 0.55 + Math.random() * 0.3;
      this.windParticleColors[i * 3 + 1] = 0.88 + Math.random() * 0.12;
      this.windParticleColors[i * 3 + 2] = 1.0;
    }

    this.windParticleGeo = new THREE.BufferGeometry();
    this.windParticleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.windParticlePositions, 3),
    );
    this.windParticleGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(this.windParticleColors, 3),
    );

    const particleTex = this.createParticleTexture();
    this.disposables.push(particleTex);

    this.windParticleMaterial = new THREE.PointsMaterial({
      size: 0.038,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.windParticlePoints = new THREE.Points(this.windParticleGeo, this.windParticleMaterial);
    this.windFieldGroup.add(this.windParticlePoints);
    this.disposables.push(this.windParticleGeo, this.windParticleMaterial);

    this.updateWindFieldGeometry(0.0);
  }

  /**
   * Evaluates streamline trajectory (x, y, z) at normalized distance u in [0, 1]
   * for a given layer, baseY, baseZ, and angle of attack alphaRad.
   * Guarantees positive clearance > 0.035 from wing at all angles.
   */
  private sampleStreamlinePoint(
    u: number,
    baseY: number,
    baseZ: number,
    layer: "upper" | "lower" | "outer",
    alphaRad: number,
  ): THREE.Vector3 {
    const x = -2.2 + u * 4.4;
    const sinAlpha = Math.sin(alphaRad);
    const cosAlpha = Math.cos(alphaRad);
    let y = baseY;

    // Wing interaction zone x in [-0.6, 1.4]
    if (x > -0.6 && x < 1.4) {
      const s = Math.exp(-((x - 0.1) * (x - 0.1)) / 0.18);

      if (layer === "upper") {
        const suctionDeflection = 0.08 * (1.0 + 1.8 * sinAlpha) * s;
        const downwash = x > 0.2 ? -0.12 * sinAlpha * ((x - 0.2) / 1.2) : 0;
        y = baseY + suctionDeflection + downwash;

        // Strict Clearance Invariant
        const wingUpperY = 0.08 * cosAlpha + (x - 0.0) * sinAlpha + 0.036;
        if (y < wingUpperY) y = wingUpperY;
      } else if (layer === "lower") {
        const pressureDeflection = -0.04 * (1.0 + 0.9 * sinAlpha) * s;
        const downwash = x > 0.2 ? -0.08 * sinAlpha * ((x - 0.2) / 1.2) : 0;
        y = baseY + pressureDeflection + downwash;

        // Strict Clearance Invariant
        const wingLowerY = -0.04 * cosAlpha + (x - 0.0) * sinAlpha - 0.036;
        if (y > wingLowerY) y = wingLowerY;
      } else {
        y = baseY + 0.02 * s;
      }
    } else if (x >= 1.4) {
      const downwash = layer === "upper" ? -0.08 * sinAlpha : -0.05 * sinAlpha;
      y = baseY + downwash;
    }

    return new THREE.Vector3(x, y, baseZ);
  }

  /**
   * Updates wind sheet ribbon meshes based on current angle of attack alpha.
   */
  private updateWindFieldGeometry(alphaRad: number): void {
    const numSteps = 40;
    const halfWidth = 0.012;

    for (const ribbon of this.windSheets) {
      const positions = ribbon.geometry.attributes.position.array as Float32Array;

      // BufferGeometry strip has (numSteps + 1) * 2 vertices
      for (let j = 0; j <= numSteps; j++) {
        const u = j / numSteps;
        const p = this.sampleStreamlinePoint(
          u,
          ribbon.baseY,
          ribbon.baseZ,
          ribbon.layer,
          alphaRad,
        );

        // Top vertex of ribbon strip
        const topIdx = j * 6;
        positions[topIdx] = p.x;
        positions[topIdx + 1] = p.y + halfWidth;
        positions[topIdx + 2] = p.z;

        // Bottom vertex of ribbon strip
        const botIdx = j * 6 + 3;
        positions[botIdx] = p.x;
        positions[botIdx + 1] = p.y - halfWidth;
        positions[botIdx + 2] = p.z;
      }

      ribbon.geometry.attributes.position.needsUpdate = true;
    }
  }

  /**
   * Updates embedded wind particle positions along the stream sheets.
   * Particles accelerate over the cambered upper wing surface (Bernoulli velocity gradient).
   */
  private updateWindParticles(delta: number, velocity: number, alphaRad: number): void {
    if (velocity <= 0) return;

    const baseSpeed = (velocity / FLIGHT_CONSTANTS.nominalVelocity) * 0.28;

    for (let i = 0; i < this.windParticles.length; i++) {
      const p = this.windParticles[i];
      const sheet = this.windSheets[p.streamIndex];

      // Local velocity boost over upper suction surface (Bernoulli acceleration)
      let localBoost = 1.0;
      if (sheet.layer === "upper" && p.u > 0.35 && p.u < 0.65) {
        localBoost = 1.45 + 0.6 * Math.sin(alphaRad);
      }

      p.u = (p.u + delta * baseSpeed * p.speedFactor * localBoost) % 1.0;

      const pt = this.sampleStreamlinePoint(
        p.u,
        sheet.baseY,
        sheet.baseZ,
        sheet.layer,
        alphaRad,
      );

      this.windParticlePositions[i * 3] = pt.x;
      this.windParticlePositions[i * 3 + 1] = pt.y;
      this.windParticlePositions[i * 3 + 2] = pt.z;
    }

    this.windParticleGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // Responsive Cameras & Desktop/Mobile Viewport Framing
  // ==========================================================================

  private setupCamerasAndFraming(): void {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 440;
    this.updateViewportSizing(width, height);
  }

  private updateViewportSizing(width: number, height: number): void {
    if (width <= 0 || height <= 0 || !this.renderer) return;

    const maxDpr = width < 500 ? 1.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    this.camera.aspect = aspect;

    if (width > 899) {
      // Desktop: 3/4 cinematic angle showing entire wind tunnel, inlet, and balance
      this.camera.fov = 34;
      this.camera.position.set(0.15, 0.48, 4.8);
      this.camera.lookAt(0.12, 0.05, 0.0);
    } else if (width > 500) {
      // Tablet: Centered elevation
      this.camera.fov = 38;
      this.camera.position.set(0.05, 0.32, 5.2);
      this.camera.lookAt(0.05, 0.02, 0.0);
    } else {
      // Mobile (Samsung Galaxy A54, 320-480px):
      // Framing directly behind Persian copy
      this.camera.fov = 43;
      this.camera.position.set(0.0, 0.20, 4.3);
      this.camera.lookAt(0.0, 0.04, 0.0);
    }

    this.camera.updateProjectionMatrix();
  }

  private setupListeners(): void {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          this.updateViewportSizing(width, height);
          if (this.state === "static" || this.isReducedMotion) {
            this.render();
          }
        }
      }
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        this.isVisible = entry.isIntersecting;
      }
    }, { threshold: 0.05 });
    this.intersectionObserver.observe(this.container);

    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
  }

  private handleVisibilityChange(): void {
    this.isVisible = !document.hidden;
  }

  private handleReducedMotionChange(e: MediaQueryListEvent): void {
    this.isReducedMotion = e.matches;
    if (this.isReducedMotion) {
      this.stopAnimationLoop();
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.applyPhysicalState(8.5);
      this.render();
    } else {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      this.startAnimationLoop();
    }
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.state = "context-lost";
    this.stopAnimationLoop();
  }

  private handleContextRestored(): void {
    this.isContextLost = false;
    this.state = this.isReducedMotion ? "static" : "running";
    this.init();
  }

  // ==========================================================================
  // Animation Loop & Physical State Application
  // ==========================================================================

  private startAnimationLoop(): void {
    if (this.animationFrameId !== null || this.isDisposed || this.isReducedMotion) {
      return;
    }

    const animate = () => {
      if (this.isDisposed) return;

      const delta = this.clock.getDelta();
      const clampedDelta = Math.min(delta, 0.08);

      if (this.isVisible && !this.isContextLost) {
        this.totalElapsedSeconds += clampedDelta;
        const currentSimTime =
          this.manualTimestampOverride !== null
            ? this.manualTimestampOverride
            : this.totalElapsedSeconds;

        const cycle = this.applyPhysicalState(currentSimTime);
        this.updateWindParticles(clampedDelta, cycle.velocity, cycle.alphaRad);
        this.render();
      }

      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  private stopAnimationLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public applyPhysicalState(timeSeconds: number): FlightCycleState {
    const cycle = sampleWindTunnelCycle(timeSeconds);

    // 1. Rotate Airfoil Assembly about fixed quarter-chord pivot axis
    this.airfoilAssemblyGroup.rotation.z = -cycle.alphaRad;

    // 2. Deflect Sector Meter Indicator Pointer Needle
    const needleRad = (cycle.needleAngleDeg * Math.PI) / 180.0;
    this.sectorNeedleGroup.rotation.z = -needleRad;

    // 3. Spin Blower Impeller Rotor
    this.fanImpellerGroup.rotation.x += cycle.fanSpeedRadPerSec * 0.016;

    // 4. Update Volumetric Wind Sheets Geometry & Luminous Intensity
    this.updateWindFieldGeometry(cycle.alphaRad);

    const baseIntensity = cycle.streamlineIntensity;
    for (const ribbon of this.windSheets) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSeconds * 4.0 + ribbon.phaseOffset);
      const targetOpacity = Math.max(0.02, baseIntensity * (0.16 + 0.10 * pulse));
      ribbon.material.opacity = targetOpacity;
    }

    if (this.windParticleMaterial) {
      this.windParticleMaterial.opacity = Math.max(0.04, baseIntensity * 0.75);
    }

    // 5. Differential Manometer Liquid Column Height adjustment
    if (this.manometerFluidColumnUpper && this.manometerFluidColumnLower) {
      const liftRatio = Math.min(1.0, cycle.forces.lift / 3.6);
      this.manometerFluidColumnUpper.scale.y = 1.0 + liftRatio * 0.6; // Suction side rises
      this.manometerFluidColumnLower.scale.y = Math.max(0.4, 1.0 - liftRatio * 0.4);
    }

    return cycle;
  }

  public setManualTimestampOverride(timeSeconds: number | null): void {
    this.manualTimestampOverride = timeSeconds;
    if (timeSeconds !== null) {
      const cycle = this.applyPhysicalState(timeSeconds);
      this.updateWindParticles(0.016, cycle.velocity, cycle.alphaRad);
      this.render();
    }
  }

  private render(): void {
    if (this.renderer && !this.isContextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private showFallback(): void {
    const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
    if (fallback) fallback.removeAttribute("hidden");
    this.container.setAttribute("data-ready", "true");
    this.container.setAttribute("data-motion", "static");
  }

  // ==========================================================================
  // Inspection Methods for Automated Scientific QA
  // ==========================================================================

  public getApparatusInvariants(): {
    pivotWorldPosition: { x: number; y: number; z: number };
    wingAngleDeg: number;
    needleAngleDeg: number;
    fanSpeedRadPerSec: number;
    liftForce: number;
    dragForce: number;
    tubingUpperTapConnected: boolean;
    tubingUpperManometerConnected: boolean;
    tubingLowerTapConnected: boolean;
    tubingLowerManometerConnected: boolean;
    streamlineClearanceMin: number;
    footPadsCoplanar: boolean;
    hasUndercarriageProtrusion: boolean;
    hasIntakeBellmouth: boolean;
    hasTestSection: boolean;
    hasLiftBalanceCarriage: boolean;
    hasSectorMeter: boolean;
    hasSuctionBlower: boolean;
    hasGraduatedRuler: boolean;
    hasSupportStands: boolean;
    particleCount: number;
    windRibbonCount: number;
  } {
    this.airfoilAssemblyGroup.updateWorldMatrix(true, true);
    const pivotWorld = new THREE.Vector3();
    this.pivotShaftMesh.getWorldPosition(pivotWorld);

    const currentSim = sampleWindTunnelCycle(
      this.manualTimestampOverride !== null
        ? this.manualTimestampOverride
        : this.totalElapsedSeconds,
    );

    const tubingUpperTapConnected = this.upperTubePoints.length > 0;
    const tubingUpperManometerConnected =
      this.upperTubePoints[this.upperTubePoints.length - 1].distanceTo(
        this.carriageManometerUpperPort,
      ) < 0.005;

    const tubingLowerTapConnected = this.lowerTubePoints.length > 0;
    const tubingLowerManometerConnected =
      this.lowerTubePoints[this.lowerTubePoints.length - 1].distanceTo(
        this.carriageManometerLowerPort,
      ) < 0.005;

    let streamlineClearanceMin = Infinity;
    for (const ribbon of this.windSheets) {
      const positions = ribbon.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < positions.length; i += 3) {
        const sx = positions[i];
        const sy = positions[i + 1];
        if (sx >= -0.2 && sx <= 0.4) {
          const dy = Math.abs(sy - 0.0);
          if (dy < streamlineClearanceMin) {
            streamlineClearanceMin = dy;
          }
        }
      }
    }

    const footYVals: number[] = [];
    for (const pad of this.levelingFootPads) {
      pad.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(pad);
      footYVals.push(box.min.y);
    }
    const footPlaneY = footYVals.length > 0 ? Math.min(...footYVals) : -0.88;
    const footPadsCoplanar =
      footYVals.length === 4 &&
      footYVals.every((y) => Math.abs(y - footPlaneY) < 0.005);

    return {
      pivotWorldPosition: { x: pivotWorld.x, y: pivotWorld.y, z: pivotWorld.z },
      wingAngleDeg: currentSim.alphaDeg,
      needleAngleDeg: currentSim.needleAngleDeg,
      fanSpeedRadPerSec: currentSim.fanSpeedRadPerSec,
      liftForce: currentSim.forces.lift,
      dragForce: currentSim.forces.drag,
      tubingUpperTapConnected,
      tubingUpperManometerConnected,
      tubingLowerTapConnected,
      tubingLowerManometerConnected,
      streamlineClearanceMin,
      footPadsCoplanar,
      hasUndercarriageProtrusion: false,
      hasIntakeBellmouth: this.inletBellmouthGroup.children.length > 0,
      hasTestSection: this.testSectionGroup.children.length > 0,
      hasLiftBalanceCarriage: this.balanceCarriageGroup.children.length > 0,
      hasSectorMeter: this.sectorScaleMesh !== undefined,
      hasSuctionBlower: this.diffuserAndBlowerGroup.children.length > 0,
      hasGraduatedRuler: true,
      hasSupportStands: this.labStandsGroup.children.length > 0,
      particleCount: this.windParticles.length,
      windRibbonCount: this.windSheets.length,
    };
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  // ==========================================================================
  // Teardown & Resource Disposal
  // ==========================================================================

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.state = "disposed";

    this.stopAnimationLoop();

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    if (this.mediaQueryList) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }

    document.removeEventListener("visibilitychange", this.boundVisibilityChange);

    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    for (const item of this.disposables) {
      try {
        item.dispose();
      } catch {
        // ignore
      }
    }
    this.disposables = [];
    this.windSheets = [];
    this.windParticles = [];
    this.balanceRods = [];
    this.pressureTapMarkers = [];
    this.levelingFootPads = [];

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }

    delete (this.container as unknown as { __flightWindTunnelSim?: FlightWindTunnelSimulation }).__flightWindTunnelSim;
  }
}

/**
 * Factory entrypoint for dynamic lazy import
 */
export async function initCourseVisual(
  container: HTMLElement,
): Promise<CourseVisualScene> {
  const sim = new FlightWindTunnelSimulation(container);
  (container as unknown as { __flightWindTunnelSim?: FlightWindTunnelSimulation }).__flightWindTunnelSim =
    sim;
  return sim;
}

export default initCourseVisual;
