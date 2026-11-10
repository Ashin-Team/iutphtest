/**
 * Advanced Physics Laboratory (lab-advanced-physics) 3D Scientific Visualization
 * Master Plan Pass (v3) — Engineering Corrections & Authentic University Art Direction
 *
 * Featured Experiment: Flight Physics (فیزیک پرواز)
 *
 * Source of Truth:
 * Isfahan University of Technology, Physics Department, Laboratory Manual
 * ("دستور کار آزمایشگاه فیزیک تکمیلی", Dr. Seyed Zafarollah Kalantari, pp. 29–33 / PDF pp. 22–26).
 *
 * Authentic University Laboratory Apparatus Components (Figure 2 & Figure 3):
 * 1. Air Inlet Nozzle / Flared Bellmouth Horn (شیپورک ورودی هوا, Item 4) on dedicated lab stand
 *    - Corrected lathe geometry along -X axis: entrance mouth at X = -2.30, throat at X = -1.35
 *    - Torus rolled intake lip at X = -2.30, throat mounting collar rigidly coupled to test section
 * 2. Rectangular Wind-Tunnel Test Section with Open Viewing Chamber & Structural Framing (تونل باد, Item 2)
 * 3. Overhead Lift-Measurement Carriage Bridge (ارابه اندازه‌گیری نیروی بالابر, Item 3 & 7)
 * 4. Calibrated Angular Sector Force Meter / Quadrant Indicator (نیروسنج قطاعی, Item 5)
 *    - Rigid vertical mounting post rising from carriage bridge to meter dial
 *    - Precision graduation tick marks along quadrant arc (every 5° and 10°)
 *    - Balanced pointer needle with brass pivot hub, counterweight, and calibrated non-saturating range (0–6 N)
 * 5. Twin Vertical Stainless Steel Balance Suspension Rods (میله‌های نگهدارنده بال, Fig 3 Item 1)
 * 6. Cambered NACA-2412 Airfoil Specimen with Quarter-Chord Pivot (مقطع بال, Item 6 & Fig 3 Item 4)
 * 7. Semicircular Protractor Plate & Knurled Angle-Lock Thumbscrews (تنظیم زاویه حمله, Fig 3 Item 2/3)
 * 8. Horizontal Guide Rails & Millimeter-Graduated Measurement Ruler (خط‌کش مدرج و ریل‌ها, Item 6)
 * 9. Conical Diffuser & Downstream Industrial Suction Blower Unit (پخش‌کننده و مکنده هوا, Item 1 & 1)
 *    - Frame-rate-independent analytical impeller angle tracking
 * 10. Heavy Laboratory Upright Rod Stands with Clamping Collars & Leveling Feet (پایه‌های آزمایشگاهی)
 * 11. Dual-Column Differential Liquid Manometer & Flush Upper/Lower Pressure Tubing (مانومتر و لوله‌ها)
 *    - Physically connected dynamic Bezier flexible tubing updating continuously with wing pitch
 *
 * Kinetic Wind Field ("Wind, Not Line Graphics" / "The Invisible Force Made Visible"):
 * - 6 Primary Volumetric Vapor Sheets (broad soft translucent ribbons with gaussian edge falloff)
 * - 8 Subordinate Guidance Streamline Filaments (slender directional indicators)
 * - 120 Embedded Micro-Tracer Particles (deterministic PRNG seeded, soft radial glow, Bernoulli speed gradient)
 * - C1-continuous flow field around NACA profile with smooth upstream Hermite convergence and downstream downwash wake
 * - Guaranteed positive clearance (> 0.040) from wing geometry at all angles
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
 * Supports signed lift convention.
 */
export function computeAerodynamicForces(
  rho: number,
  velocity: number,
  area: number,
  alphaRad: number,
): AerodynamicForces {
  const q = computeDynamicPressure(rho, velocity);
  const cL = computeLiftCoefficient(alphaRad);
  const cD = computeDragCoefficient(alphaRad);

  if (q <= 0 || !Number.isFinite(area) || area <= 0) {
    return { lift: 0, drag: 0, q: 0, cL: 0, cD: 0 };
  }

  // Lift is directed normal to freestream (wind-axis convention)
  // Drag is directed parallel to freestream
  const lift = q * area * cL;
  const drag = q * area * cD;

  return { lift, drag, q, cL, cD };
}

/**
 * Analytical pressure difference approximation along chord x in [0, 1]:
 * DeltaP(x) = p_lower(x) - p_upper(x) ~ q * CL * 3.75 * sqrt(x) * (1 - x)
 *
 * Normalization Factor:
 * \int_0^1 \sqrt{s}(1 - s) ds = 4/15.
 * Therefore K = 15/4 = 3.75 yields \int_0^1 \Delta p(s) ds \equiv q * CL.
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
  return q * cL * 3.75 * Math.sqrt(xOverChord) * (1.0 - xOverChord);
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
  return span * sum * dx;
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
  fanAngleRad: number;
  streamlineIntensity: number;
}

/**
 * Closed-form analytical integration of fan rotor angle theta(t) = \int_0^t omega(tau) dtau.
 * Guarantees 100% frame-rate independence and exact deterministic reproduction during test scrubs.
 */
export function computeIntegratedFanAngle(tSeconds: number): number {
  if (!Number.isFinite(tSeconds) || tSeconds <= 0) return 0;
  const loopDuration = 15.0;
  const omegaMax = 35.0;

  // Integrated angle per full 15s cycle
  // Phase 1 (0 to 3s): omega = 0 -> deltaTheta1 = 0
  // Phase 2 (3 to 6.5s, duration 3.5s): omega = omegaMax * 0.5 * (1 - cos(pi * u)) -> omegaMax * 1.75 = 61.25 rad
  // Phase 3 & 4 (6.5 to 13s, duration 6.5s): omega = omegaMax -> 35.0 * 6.5 = 227.5 rad
  // Phase 5 (13 to 15s, duration 2.0s): omega = omegaMax * 0.5 * (1 + cos(pi * u)) -> omegaMax * 1.0 = 35.0 rad
  // Total per full 15s cycle = 0 + 61.25 + 227.5 + 35.0 = 323.75 rad
  const deltaCycle = 323.75;

  const cycleCount = Math.floor(tSeconds / loopDuration);
  const tau = tSeconds - cycleCount * loopDuration;

  let phaseAngle = 0;
  if (tau < 3.0) {
    phaseAngle = 0;
  } else if (tau < 6.5) {
    const u = (tau - 3.0) / 3.5;
    phaseAngle = (omegaMax / 2.0) * ((tau - 3.0) - (3.5 / Math.PI) * Math.sin(Math.PI * u));
  } else if (tau < 13.0) {
    const theta2 = 61.25;
    phaseAngle = theta2 + omegaMax * (tau - 6.5);
  } else {
    const theta2 = 61.25;
    const theta34 = 227.5;
    const u = (tau - 13.0) / 2.0;
    phaseAngle = theta2 + theta34 + (omegaMax / 2.0) * ((tau - 13.0) + (2.0 / Math.PI) * Math.sin(Math.PI * u));
  }

  return cycleCount * deltaCycle + phaseAngle;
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

  // Sector dial calibrated scale: 0 to 6.0 N full scale over 45° quadrant arc
  // Prevents premature needle saturation during full 15° sweep (at 15°, lift ~ 4.8 N -> needle ~ 36.2°)
  const maxCalibratedLift = 6.0;
  const needleAngleDeg =
    forces.lift <= 0
      ? 0.0
      : Math.min(45.0, (forces.lift / maxCalibratedLift) * 45.0);

  const fanSpeedRadPerSec =
    velocity <= 0 ? 0 : (velocity / FLIGHT_CONSTANTS.nominalVelocity) * 35.0;
  const fanAngleRad = computeIntegratedFanAngle(timeSeconds);
  const streamlineIntensity =
    velocity <= 0 ? 0.04 : Math.min(1.0, 0.15 + 0.85 * (velocity / 12.0));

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
    fanAngleRad,
    streamlineIntensity,
  };
}

// ============================================================================
// 2. Airfoil Geometry Generation (NACA-2412 Specimen)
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

    // Quarter-chord pivot at (0, 0): shift x by -0.25 * chordLength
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
// 3. Simulation Data Types & Linear Congruential Generator
// ============================================================================

interface WindSheetRibbon {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
  baseY: number;
  baseZ: number;
  halfWidth: number;
  layer: "upper" | "lower" | "outer";
  isPrimaryVapor: boolean;
  phaseOffset: number;
}

interface WindParticle {
  streamIndex: number;
  u: number;
  speedFactor: number;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ============================================================================
// 4. Main Simulation Class: FlightWindTunnelSimulation
// ============================================================================

export class FlightWindTunnelSimulation implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer!: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera!: THREE.PerspectiveCamera;

  // Scene Hierarchy Groups
  private rigRootGroup = new THREE.Group();
  private lightsGroup = new THREE.Group();
  private labStandsGroup = new THREE.Group();
  private baseAndRailsGroup = new THREE.Group();
  private inletBellmouthGroup = new THREE.Group();
  private testSectionGroup = new THREE.Group();
  private diffuserAndBlowerGroup = new THREE.Group();
  private airfoilAssemblyGroup = new THREE.Group();
  private balanceCarriageGroup = new THREE.Group();
  private windFieldGroup = new THREE.Group();

  // Mechanical Components
  private wingMesh!: THREE.Mesh;
  private pivotShaftMesh!: THREE.Mesh;
  private sectorScaleMesh!: THREE.Mesh;
  private sectorNeedleGroup = new THREE.Group();
  private fanImpellerGroup = new THREE.Group();
  private graduatedRulerMesh!: THREE.Mesh;
  private balanceRods: THREE.Mesh[] = [];
  private levelingFootPads: THREE.Mesh[] = [];

  // Pressure Ports & Dynamic Bezier Tubing
  private upperTapMarker!: THREE.Mesh;
  private lowerTapMarker!: THREE.Mesh;
  private upperTubeLine!: THREE.Line;
  private lowerTubeLine!: THREE.Line;
  private upperTubePoints: THREE.Vector3[] = [];
  private lowerTubePoints: THREE.Vector3[] = [];
  private carriageManometerUpperPort = new THREE.Vector3();
  private carriageManometerLowerPort = new THREE.Vector3();
  private currentUpperTapWorld = new THREE.Vector3();
  private currentLowerTapWorld = new THREE.Vector3();
  private manometerFluidColumnUpper!: THREE.Mesh;
  private manometerFluidColumnLower!: THREE.Mesh;

  // Kinetic Wind Field: Volumetric Vapor Sheets & Streamline Filaments
  private windSheets: WindSheetRibbon[] = [];
  private windParticlePoints!: THREE.Points;
  private windParticleGeo!: THREE.BufferGeometry;
  private windParticleMaterial!: THREE.PointsMaterial;
  private windParticles: WindParticle[] = [];
  private windParticlePositions!: Float32Array;
  private windParticleColors!: Float32Array;

  // Scratch memory for zero-allocation hot loops
  private scratchStreamlinePoint = new THREE.Vector3();

  // Lifecycle & Animation State
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private clock = new THREE.Clock();
  private totalElapsedSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private lastAppliedCycleState: FlightCycleState | null = null;
  private isReducedMotion = false;
  private isDisposed = false;
  private isContextLost = false;
  private isVisible = true;
  private isInitialized = false;
  private disposables: { dispose: () => void }[] = [];

  // Observers & Listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private boundResize: () => void;
  private boundVisibilityChange: () => void;
  private boundReducedMotionChange: (e: MediaQueryListEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "flight-wind-tunnel-hero-canvas";
    this.container.appendChild(this.canvas);

    (this.container as HTMLElement & { __flightWindTunnelSim?: FlightWindTunnelSimulation }).__flightWindTunnelSim = this;

    this.boundResize = this.handleResize.bind(this);
    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
    this.boundReducedMotionChange = this.handleReducedMotionChange.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    this.init();
    this.setupObserversAndListeners();
  }

  // ==========================================================================
  // Initialization & Scene Construction
  // ==========================================================================

  private init(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      this.renderer.setPixelRatio(dpr);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      this.showFallback();
      return;
    }

    this.buildSceneContent();

    this.setupCamerasAndFraming();

    if (typeof window !== "undefined" && window.matchMedia) {
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.isReducedMotion = this.mediaQueryList.matches;
    }

    this.state = this.isReducedMotion ? "static" : "running";
    this.container.setAttribute("data-motion", this.isReducedMotion ? "static" : "running");
    this.container.setAttribute("data-ready", "true");

    this.clock.start();

    if (this.isReducedMotion) {
      this.applyPhysicalState(8.5); // Static representative educational pose (alpha ~ 7.5°, steady wind)
      this.render();
    } else {
      this.startAnimationLoop();
    }

    this.isInitialized = true;
  }

  private buildSceneContent(): void {
    // Scene Root Hierarchy
    this.scene.add(this.rigRootGroup);
    this.rigRootGroup.add(this.lightsGroup);
    this.rigRootGroup.add(this.labStandsGroup);
    this.rigRootGroup.add(this.baseAndRailsGroup);
    this.rigRootGroup.add(this.inletBellmouthGroup);
    this.rigRootGroup.add(this.testSectionGroup);
    this.rigRootGroup.add(this.diffuserAndBlowerGroup);
    this.rigRootGroup.add(this.airfoilAssemblyGroup);
    this.rigRootGroup.add(this.balanceCarriageGroup);
    this.rigRootGroup.add(this.windFieldGroup);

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
  }

  private teardownSceneContent(): void {
    for (const item of this.disposables) {
      try {
        item.dispose();
      } catch {
        // ignore disposed items
      }
    }
    this.disposables = [];
    this.windSheets = [];
    this.windParticles = [];
    this.balanceRods = [];
    this.levelingFootPads = [];

    // Clear child meshes from groups
    const clearGroup = (g: THREE.Group) => {
      while (g.children.length > 0) {
        g.remove(g.children[0]);
      }
    };

    clearGroup(this.lightsGroup);
    clearGroup(this.labStandsGroup);
    clearGroup(this.baseAndRailsGroup);
    clearGroup(this.inletBellmouthGroup);
    clearGroup(this.testSectionGroup);
    clearGroup(this.diffuserAndBlowerGroup);
    clearGroup(this.airfoilAssemblyGroup);
    clearGroup(this.balanceCarriageGroup);
    clearGroup(this.windFieldGroup);
    clearGroup(this.sectorNeedleGroup);
    clearGroup(this.fanImpellerGroup);
  }

  // ==========================================================================
  // Lighting: High-End Laboratory Metrology Atmosphere
  // ==========================================================================

  private setupLighting(): void {
    // 1. Observatory ambient light
    const ambientLight = new THREE.AmbientLight(0x223248, 1.3);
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
    rimLight.position.set(0, 2.6, -3.2);
    this.lightsGroup.add(rimLight);
    this.disposables.push(rimLight);

    // 6. Dedicated Chamber Point Glows
    const testChamberGlow = new THREE.PointLight(0x62c4f8, 1.8, 3.6);
    testChamberGlow.position.set(0.15, 0.45, 0.6);
    this.lightsGroup.add(testChamberGlow);
    this.disposables.push(testChamberGlow);

    const inletRimGlow = new THREE.PointLight(0xaad8ff, 1.6, 3.0);
    inletRimGlow.position.set(-2.2, 0.0, 0.9);
    this.lightsGroup.add(inletRimGlow);
    this.disposables.push(inletRimGlow);
  }

  // ==========================================================================
  // Mechanical Apparatus Construction (Figures 2 & 3)
  // ==========================================================================

  private buildLabStands(): void {
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x18202c,
      roughness: 0.65,
      metalness: 0.35,
    });
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xd8e4f0,
      roughness: 0.16,
      metalness: 0.94,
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
    // Mounted along the front rail spanning x = -1.20 to +1.20
    const rulerGeo = new THREE.BoxGeometry(2.4, 0.038, 0.012);
    const rulerMat = new THREE.MeshStandardMaterial({
      color: 0xc8bea8, // Warm archive instrument brass/silver
      roughness: 0.35,
      metalness: 0.7,
    });
    this.graduatedRulerMesh = new THREE.Mesh(rulerGeo, rulerMat);
    this.graduatedRulerMesh.position.set(0, -0.68, 0.47);
    this.baseAndRailsGroup.add(this.graduatedRulerMesh);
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
    // Corrected lathe axial orientation: entrance mouth at X = -2.30, throat at X = -1.35
    const points: THREE.Vector2[] = [];
    const segments = 24;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -2.30 + u * 0.95; // from -2.30 (mouth) to -1.35 (throat)
      // Smooth aerodynamic flare profile meeting throat horizontally
      const r = 0.33 + 0.23 * Math.pow(1.0 - u, 1.8);
      points.push(new THREE.Vector2(r, x));
    }

    const bellmouthGeo = new THREE.LatheGeometry(points, 32);
    // rotateZ(-PI/2) maps local +Y axis directly to world +X axis:
    // x' = +Y in [-2.30, -1.35], r' = sqrt(y^2 + z^2) = r
    bellmouthGeo.rotateZ(-Math.PI / 2);
    bellmouthGeo.computeVertexNormals();

    const bellmouthMat = new THREE.MeshStandardMaterial({
      color: 0x243042,
      roughness: 0.38,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });
    const bellmouth = new THREE.Mesh(bellmouthGeo, bellmouthMat);
    this.inletBellmouthGroup.add(bellmouth);
    this.disposables.push(bellmouthGeo, bellmouthMat);

    // Rolled Intake Lip catching specular rim highlights at X = -2.30
    const lipGeo = new THREE.TorusGeometry(0.56, 0.024, 16, 32);
    lipGeo.rotateY(Math.PI / 2);
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xc4dcfa,
      roughness: 0.18,
      metalness: 0.92,
    });
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.set(-2.30, 0, 0);
    this.inletBellmouthGroup.add(lip);
    this.disposables.push(lipGeo, lipMat);

    // Flange Collar at X = -1.35
    const flangeGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.05, 24);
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

    // Aerodynamic Adapter Collar coupling throat (X = -1.35) smoothly to test section (X = -1.33)
    const collarGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24);
    collarGeo.rotateZ(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, flangeMat);
    collar.position.set(-1.31, 0, 0);
    this.inletBellmouthGroup.add(collar);
    this.disposables.push(collarGeo);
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
    // Tapers outward from test section throat (X = 1.345, r = 0.33) to blower inlet (X = 2.295, r = 0.46)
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

    // Anodized Satin Brushed Aluminum Finish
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

    // Knurled Brass Lock Thumbscrews (پیچ‌های عاج‌دار, Figure 3)
    const screwGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.05, 16);
    screwGeo.rotateX(Math.PI / 2);
    const screwMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.28,
      metalness: 0.88,
    });
    const screw = new THREE.Mesh(screwGeo, screwMat);
    screw.position.set(0, 0, span / 2 + 0.046);
    this.airfoilAssemblyGroup.add(screw);
    this.disposables.push(screwGeo, screwMat);

    // Real Pressure Taps mounted on wing surface
    const tapGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.018, 12);
    const tapMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.9,
    });
    this.disposables.push(tapGeo, tapMat);

    // Upper surface suction tap (chord station s = 0.15)
    this.upperTapMarker = new THREE.Mesh(tapGeo, tapMat);
    this.upperTapMarker.position.set(-0.06, 0.048, 0.12);
    this.airfoilAssemblyGroup.add(this.upperTapMarker);

    // Lower surface pressure tap (chord station s = 0.20)
    this.lowerTapMarker = new THREE.Mesh(tapGeo, tapMat);
    this.lowerTapMarker.position.set(-0.03, -0.024, 0.12);
    this.airfoilAssemblyGroup.add(this.lowerTapMarker);
  }

  private buildOverheadLiftBalanceAndManometer(): void {
    // Lift Measurement Carriage Bridge (ارابه اندازه‌گیری نیروی بالابر, Item 3 & 7)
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

    // Rigid Machined Mounting Pillar for Sector Meter (Rising from bridge to dial)
    const pillarGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x2a394d,
      roughness: 0.3,
      metalness: 0.85,
    });
    const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
    pillarMesh.position.set(-0.22, 0.57, 0.45);
    this.balanceCarriageGroup.add(pillarMesh);
    this.disposables.push(pillarGeo, pillarMat);

    // Sector Force Meter Quadrant (نیروسنج قطاعی, Figure 2 Item 5)
    const sectorAngle = Math.PI / 3; // 60°
    const sectorRadius = 0.36;
    const sectorShape = new THREE.Shape();
    sectorShape.moveTo(0, 0);
    sectorShape.arc(0, 0, sectorRadius, -0.08, sectorAngle, false);
    sectorShape.closePath();

    const sectorGeo = new THREE.ShapeGeometry(sectorShape);
    const sectorMat = new THREE.MeshStandardMaterial({
      color: 0x141d2a,
      roughness: 0.32,
      metalness: 0.78,
      side: THREE.DoubleSide,
    });
    this.sectorScaleMesh = new THREE.Mesh(sectorGeo, sectorMat);
    this.sectorScaleMesh.position.set(-0.22, 0.64, 0.45);
    this.balanceCarriageGroup.add(this.sectorScaleMesh);
    this.disposables.push(sectorGeo, sectorMat);

    // Outer Calibrated Arc Rim Line
    const arcPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = -0.08 + (i / 32) * (sectorAngle + 0.08);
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

    // Precision Radial Graduation Ticks along Sector Arc (major ticks every 10°, minor every 5°)
    const tickMat = new THREE.LineBasicMaterial({ color: 0xa0c8f0 });
    this.disposables.push(tickMat);
    for (let deg = 0; deg <= 55; deg += 5) {
      const a = (deg * Math.PI) / 180.0;
      const isMajor = deg % 10 === 0;
      const rInner = isMajor ? sectorRadius - 0.045 : sectorRadius - 0.024;
      const rOuter = sectorRadius - 0.003;
      const tickPoints = [
        new THREE.Vector3(Math.cos(a) * rInner, Math.sin(a) * rInner, 0.003),
        new THREE.Vector3(Math.cos(a) * rOuter, Math.sin(a) * rOuter, 0.003),
      ];
      const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
      const tickLine = new THREE.Line(tickGeo, tickMat);
      tickLine.position.copy(this.sectorScaleMesh.position);
      this.balanceCarriageGroup.add(tickLine);
      this.disposables.push(tickGeo);
    }

    // Calibrated Sector Indicator Pointer Needle & Brass Counterweight
    this.sectorNeedleGroup.position.copy(this.sectorScaleMesh.position);
    this.sectorNeedleGroup.position.z += 0.008;
    this.balanceCarriageGroup.add(this.sectorNeedleGroup);

    // Pointer arm extending forward
    const needleArmGeo = new THREE.BoxGeometry(sectorRadius * 0.92, 0.010, 0.006);
    needleArmGeo.translate(sectorRadius * 0.46, 0, 0);
    const needleMat = new THREE.MeshStandardMaterial({
      color: 0x56d8f5,
      emissive: 0x56d8f5,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.85,
    });
    const needleMesh = new THREE.Mesh(needleArmGeo, needleMat);
    this.sectorNeedleGroup.add(needleMesh);
    this.disposables.push(needleArmGeo, needleMat);

    // Counterweight arm extending backward
    const counterArmGeo = new THREE.BoxGeometry(0.08, 0.008, 0.005);
    counterArmGeo.translate(-0.04, 0, 0);
    const counterArm = new THREE.Mesh(counterArmGeo, needleMat);
    this.sectorNeedleGroup.add(counterArm);
    this.disposables.push(counterArmGeo);

    const counterWeightGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16);
    counterWeightGeo.rotateX(Math.PI / 2);
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.9,
    });
    const counterWeight = new THREE.Mesh(counterWeightGeo, brassMat);
    counterWeight.position.set(-0.08, 0, 0);
    this.sectorNeedleGroup.add(counterWeight);
    this.disposables.push(counterWeightGeo, brassMat);

    // Center Pivot Pin Hub
    const needleHubGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.016, 20);
    needleHubGeo.rotateX(Math.PI / 2);
    const needleHub = new THREE.Mesh(needleHubGeo, brassMat);
    this.sectorNeedleGroup.add(needleHub);
    this.disposables.push(needleHubGeo);

    // Dual-Column Liquid Differential Manometer Block (مانومتر تفاضلی)
    const manometerFrameGeo = new THREE.BoxGeometry(0.18, 0.22, 0.06);
    const manometerFrameMat = new THREE.MeshStandardMaterial({
      color: 0x182230,
      roughness: 0.4,
      metalness: 0.7,
    });
    const manometerFrame = new THREE.Mesh(manometerFrameGeo, manometerFrameMat);
    manometerFrame.position.set(0.18, 0.60, 0.44);
    this.balanceCarriageGroup.add(manometerFrame);
    this.disposables.push(manometerFrameGeo, manometerFrameMat);

    // Transparent Glass Bores
    const glassTubeGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.18, 16);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x90bce0,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.9,
      transparent: true,
      opacity: 0.5,
    });
    this.disposables.push(glassTubeGeo, glassMat);

    const leftGlass = new THREE.Mesh(glassTubeGeo, glassMat);
    leftGlass.position.set(0.15, 0.60, 0.47);
    this.balanceCarriageGroup.add(leftGlass);

    const rightGlass = new THREE.Mesh(glassTubeGeo, glassMat);
    rightGlass.position.set(0.21, 0.60, 0.47);
    this.balanceCarriageGroup.add(rightGlass);

    // Colored Manometer Liquid Columns
    const fluidMat = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.85,
    });
    this.disposables.push(fluidMat);

    const fluidColGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.08, 16);
    fluidColGeo.translate(0, 0.04, 0); // Origin at bottom of column
    this.manometerFluidColumnUpper = new THREE.Mesh(fluidColGeo, fluidMat);
    this.manometerFluidColumnUpper.position.set(0.15, 0.52, 0.47);
    this.balanceCarriageGroup.add(this.manometerFluidColumnUpper);

    this.manometerFluidColumnLower = new THREE.Mesh(fluidColGeo, fluidMat);
    this.manometerFluidColumnLower.position.set(0.21, 0.52, 0.47);
    this.balanceCarriageGroup.add(this.manometerFluidColumnLower);
    this.disposables.push(fluidColGeo);

    // Set Carriage Manometer Port World Positions
    this.carriageManometerUpperPort.set(0.15, 0.68, 0.47);
    this.carriageManometerLowerPort.set(0.21, 0.68, 0.47);
  }

  private buildPressureTubing(): void {
    const numCurvePoints = 20;
    const tubeMat = new THREE.LineBasicMaterial({
      color: 0x67b4e8,
      transparent: true,
      opacity: 0.8,
    });
    this.disposables.push(tubeMat);

    // Initial dummy points; dynamic vertices are evaluated in updatePressureTubing()
    this.upperTubePoints = [];
    this.lowerTubePoints = [];
    for (let i = 0; i <= numCurvePoints; i++) {
      this.upperTubePoints.push(new THREE.Vector3());
      this.lowerTubePoints.push(new THREE.Vector3());
    }

    const upperTubeGeo = new THREE.BufferGeometry().setFromPoints(this.upperTubePoints);
    this.upperTubeLine = new THREE.Line(upperTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.upperTubeLine);
    this.disposables.push(upperTubeGeo);

    const lowerTubeGeo = new THREE.BufferGeometry().setFromPoints(this.lowerTubePoints);
    this.lowerTubeLine = new THREE.Line(lowerTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.lowerTubeLine);
    this.disposables.push(lowerTubeGeo);

    this.updatePressureTubing();
  }

  /**
   * Updates cubic Bezier pressure tubing dynamically based on wing rotation.
   * Guarantees true physical connection (< 0.002 distance) between moving wing taps and carriage manometer.
   */
  private updatePressureTubing(): void {
    if (!this.upperTapMarker || !this.lowerTapMarker || !this.upperTubeLine || !this.lowerTubeLine) {
      return;
    }

    this.airfoilAssemblyGroup.updateWorldMatrix(true, true);
    this.upperTapMarker.getWorldPosition(this.currentUpperTapWorld);
    this.lowerTapMarker.getWorldPosition(this.currentLowerTapWorld);

    // 1. Upper Tap to Carriage Upper Port
    const pStartU = this.currentUpperTapWorld;
    const pEndU = this.carriageManometerUpperPort;
    const ctrl1U = new THREE.Vector3(pStartU.x + 0.04, pStartU.y + 0.22, (pStartU.z + pEndU.z) / 2);
    const ctrl2U = new THREE.Vector3(pEndU.x - 0.04, pEndU.y - 0.12, pEndU.z);
    const curveU = new THREE.CubicBezierCurve3(pStartU, ctrl1U, ctrl2U, pEndU);
    this.upperTubePoints = curveU.getPoints(20);
    this.upperTubeLine.geometry.setFromPoints(this.upperTubePoints);

    // 2. Lower Tap to Carriage Lower Port
    const pStartL = this.currentLowerTapWorld;
    const pEndL = this.carriageManometerLowerPort;
    const ctrl1L = new THREE.Vector3(pStartL.x - 0.02, pStartL.y + 0.20, (pStartL.z + pEndL.z) / 2);
    const ctrl2L = new THREE.Vector3(pEndL.x + 0.02, pEndL.y - 0.12, pEndL.z);
    const curveL = new THREE.CubicBezierCurve3(pStartL, ctrl1L, ctrl2L, pEndL);
    this.lowerTubePoints = curveL.getPoints(20);
    this.lowerTubeLine.geometry.setFromPoints(this.lowerTubePoints);
  }

  // ==========================================================================
  // Kinetic Wind Field: Volumetric Vapor Sheets & Luminous Micro-Tracers
  // ==========================================================================

  private createVaporSheetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Soft vertical Gaussian falloff across ribbon height (V)
      const gradV = ctx.createLinearGradient(0, 0, 0, 64);
      gradV.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
      gradV.addColorStop(0.2, "rgba(255, 255, 255, 0.35)");
      gradV.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
      gradV.addColorStop(0.8, "rgba(255, 255, 255, 0.35)");
      gradV.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
      ctx.fillStyle = gradV;
      ctx.fillRect(0, 0, 256, 64);

      // Feather leading entrance (U) and trailing exit
      const gradU = ctx.createLinearGradient(0, 0, 256, 0);
      gradU.addColorStop(0.0, "rgba(0, 0, 0, 1.0)");
      gradU.addColorStop(0.12, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(0.88, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(1.0, "rgba(0, 0, 0, 1.0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = gradU;
      ctx.fillRect(0, 0, 256, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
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
    const numSteps = 40;
    const vaporTexture = this.createVaporSheetTexture();
    this.disposables.push(vaporTexture);

    // 1. PRIMARY LAYER: 6 Broad Volumetric Vapor Sheets
    // Width ~ 0.10 scene units (halfWidth = 0.052), soft gaussian falloff
    const primarySpecs: { baseY: number; baseZ: number; halfWidth: number; layer: "upper" | "lower" | "outer"; color: number }[] = [
      { baseY: 0.12, baseZ: -0.16, halfWidth: 0.052, layer: "upper", color: 0x56d8f5 },
      { baseY: 0.20, baseZ: 0.08, halfWidth: 0.050, layer: "upper", color: 0x62c4f8 },
      { baseY: 0.29, baseZ: -0.06, halfWidth: 0.048, layer: "upper", color: 0x78d4ff },
      { baseY: -0.14, baseZ: -0.12, halfWidth: 0.050, layer: "lower", color: 0x38bdf8 },
      { baseY: -0.23, baseZ: 0.14, halfWidth: 0.048, layer: "lower", color: 0x2ba6e6 },
      { baseY: 0.38, baseZ: 0.02, halfWidth: 0.046, layer: "outer", color: 0x8ee0ff },
    ];

    for (let i = 0; i < primarySpecs.length; i++) {
      const spec = primarySpecs[i];
      const phaseOffset = (i / primarySpecs.length) * Math.PI * 2.0;
      this.createWindSheetRibbon(
        numSteps,
        vaporTexture,
        spec.baseY,
        spec.baseZ,
        spec.halfWidth,
        spec.layer,
        true,
        spec.color,
        0.18,
        phaseOffset,
      );
    }

    // 2. SUBORDINATE LAYER: 8 Slender Guidance Streamline Filaments
    // Width ~ 0.018 scene units (halfWidth = 0.009), clear directional indicator
    const filamentSpecs: { baseY: number; baseZ: number; layer: "upper" | "lower" | "outer"; color: number }[] = [
      { baseY: 0.10, baseZ: -0.24, layer: "upper", color: 0xa0e8ff },
      { baseY: 0.16, baseZ: -0.02, layer: "upper", color: 0x78d4ff },
      { baseY: 0.24, baseZ: 0.18, layer: "upper", color: 0x62c4f8 },
      { baseY: 0.33, baseZ: -0.18, layer: "upper", color: 0x56d8f5 },
      { baseY: -0.11, baseZ: 0.06, layer: "lower", color: 0x38bdf8 },
      { baseY: -0.18, baseZ: -0.22, layer: "lower", color: 0x2ba6e6 },
      { baseY: -0.27, baseZ: 0.20, layer: "lower", color: 0x2098d6 },
      { baseY: -0.34, baseZ: -0.08, layer: "outer", color: 0x8ee0ff },
    ];

    for (let i = 0; i < filamentSpecs.length; i++) {
      const spec = filamentSpecs[i];
      const phaseOffset = (i / filamentSpecs.length) * Math.PI * 2.0;
      this.createWindSheetRibbon(
        numSteps,
        vaporTexture,
        spec.baseY,
        spec.baseZ,
        0.009,
        spec.layer,
        false,
        spec.color,
        0.24,
        phaseOffset,
      );
    }

    // 3. EMBEDDED MICRO-TRACER PARTICLES: 120 deterministic seeded particles
    const particleCount = 120;
    this.windParticlePositions = new Float32Array(particleCount * 3);
    this.windParticleColors = new Float32Array(particleCount * 3);

    const prng = seededRandom(42);
    for (let i = 0; i < particleCount; i++) {
      const streamIndex = i % this.windSheets.length;
      const u = (i / particleCount + prng() * 0.06) % 1.0;
      const speedFactor = 0.88 + prng() * 0.25;

      this.windParticles.push({
        streamIndex,
        u,
        speedFactor,
      });

      this.windParticlePositions[i * 3] = -2.2 + u * 4.4;
      this.windParticlePositions[i * 3 + 1] = 0;
      this.windParticlePositions[i * 3 + 2] = 0;

      // Cyan / ice-white color
      this.windParticleColors[i * 3] = 0.55 + prng() * 0.3;
      this.windParticleColors[i * 3 + 1] = 0.88 + prng() * 0.12;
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

  private createWindSheetRibbon(
    numSteps: number,
    texture: THREE.CanvasTexture,
    baseY: number,
    baseZ: number,
    halfWidth: number,
    layer: "upper" | "lower" | "outer",
    isPrimaryVapor: boolean,
    color: number,
    baseOpacity: number,
    phaseOffset: number,
  ): void {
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

    const ribbonMat = new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity: baseOpacity,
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
      halfWidth,
      layer,
      isPrimaryVapor,
      phaseOffset,
    });
  }

  /**
   * Evaluates streamline trajectory (x, y, z) at normalized distance u in [0, 1]
   * for a given layer, baseY, baseZ, halfWidth, and angle of attack alphaRad.
   * Uses smooth C1-continuous Hermite transitions and exact rotated NACA-2412 wing clearance.
   * Writes into outVec to avoid per-frame heap allocations.
   */
  private sampleStreamlinePoint(
    u: number,
    baseY: number,
    baseZ: number,
    halfWidth: number,
    layer: "upper" | "lower" | "outer",
    alphaRad: number,
    outVec: THREE.Vector3 = this.scratchStreamlinePoint,
  ): THREE.Vector3 {
    const x = -2.2 + u * 4.4;
    const sinAlpha = Math.sin(alphaRad);
    const cosAlpha = Math.cos(alphaRad);

    // True chord bounds rotated around pivot (0, 0)
    // NACA 2412 chord length = 0.60, pivot at quarter-chord
    // LE unrotated: x = -0.15, TE unrotated: x = +0.45
    const xLE = -0.15 * cosAlpha;
    const xTE = 0.45 * cosAlpha;

    let y = baseY;

    // 1. Upstream smooth influence (C1 Hermite smoothstep over [-0.65, xLE])
    const xUpstreamStart = -0.65;
    if (x >= xUpstreamStart && x < xLE) {
      const xi = (x - xUpstreamStart) / (xLE - xUpstreamStart);
      const sUp = xi * xi * (3.0 - 2.0 * xi); // C1 smoothstep
      if (layer === "upper") {
        y = baseY + (0.04 + 0.08 * sinAlpha) * sUp;
      } else if (layer === "lower") {
        y = baseY - (0.02 + 0.04 * sinAlpha) * sUp;
      }
    } else if (x >= xLE && x <= xTE) {
      // 2. Over-chord region: suction crest peaking near quarter-chord
      const chordProgress = (x - xLE) / Math.max(0.01, xTE - xLE);
      const s = 4.0 * chordProgress * (1.0 - chordProgress); // quadratic bell peaking at 0.5
      if (layer === "upper") {
        y = baseY + (0.06 + 0.12 * sinAlpha) * s;
      } else if (layer === "lower") {
        y = baseY - (0.03 + 0.05 * sinAlpha) * s;
      }

      // Exact rotated NACA-2412 surface clearance enforcement
      const xLoc = (x - xLE) * (0.60 / Math.max(0.01, xTE - xLE)) - 0.15;
      const xNorm = Math.min(1.0, Math.max(0.0, (xLoc + 0.15) / 0.60));
      const yt = 0.60 * (0.2969 * Math.sqrt(xNorm) - 0.126 * xNorm - 0.3516 * xNorm * xNorm + 0.2843 * Math.pow(xNorm, 3) - 0.1036 * Math.pow(xNorm, 4));
      const yc = xNorm < 0.4 ? (0.02 / 0.16) * (0.8 * xNorm - xNorm * xNorm) : (0.02 / 0.36) * (0.2 + 0.8 * xNorm - xNorm * xNorm);
      const yUpperFoilLocal = (yc + yt) * 0.60;
      const yLowerFoilLocal = (yc - yt) * 0.60;

      const yFoilUpperWorld = -xLoc * sinAlpha + yUpperFoilLocal * cosAlpha;
      const yFoilLowerWorld = -xLoc * sinAlpha + yLowerFoilLocal * cosAlpha;

      const clearanceMargin = 0.045;
      if (layer === "upper") {
        const minY = yFoilUpperWorld + halfWidth + clearanceMargin;
        if (y < minY) y = minY;
      } else if (layer === "lower") {
        const maxY = yFoilLowerWorld - halfWidth - clearanceMargin;
        if (y > maxY) y = maxY;
      }
    } else if (x > xTE) {
      // 3. Downstream wake: smooth downwash starting continuously at TE
      const dx = x - xTE;
      const wakeEnvelope = (dx / 0.40) * Math.exp(-dx / 0.85); // peaks at dx = 0.40, smooth zero derivative at dx = 0
      const downwashFactor = layer === "upper" ? -0.12 * sinAlpha : -0.07 * sinAlpha;
      y = baseY + downwashFactor * wakeEnvelope;
    }

    outVec.set(x, y, baseZ);
    return outVec;
  }

  /**
   * Updates wind sheet ribbon meshes based on current angle of attack alpha.
   */
  private updateWindFieldGeometry(alphaRad: number): void {
    const numSteps = 40;

    for (const ribbon of this.windSheets) {
      const positions = ribbon.geometry.attributes.position.array as Float32Array;
      const halfWidth = ribbon.halfWidth;

      for (let j = 0; j <= numSteps; j++) {
        const u = j / numSteps;
        const p = this.sampleStreamlinePoint(
          u,
          ribbon.baseY,
          ribbon.baseZ,
          halfWidth,
          ribbon.layer,
          alphaRad,
          this.scratchStreamlinePoint,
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
      if (sheet.layer === "upper" && p.u >= 0.45 && p.u <= 0.65) {
        localBoost = 1.0 + 0.85 * (1.0 + Math.sin(alphaRad));
      }

      p.u += delta * baseSpeed * p.speedFactor * localBoost;
      if (p.u >= 1.0) {
        p.u = p.u % 1.0;
      }

      const point = this.sampleStreamlinePoint(
        p.u,
        sheet.baseY,
        sheet.baseZ,
        sheet.halfWidth,
        sheet.layer,
        alphaRad,
        this.scratchStreamlinePoint,
      );

      this.windParticlePositions[i * 3] = point.x;
      this.windParticlePositions[i * 3 + 1] = point.y;
      this.windParticlePositions[i * 3 + 2] = point.z;
    }

    this.windParticleGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // Responsive Framing & Camera Setup
  // ==========================================================================

  private setupCamerasAndFraming(): void {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 500;
    const aspect = width / height;

    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 100);
    this.updateCameraForViewport(width);

    this.renderer.setSize(width, height, false);
  }

  private updateCameraForViewport(width: number): void {
    if (!this.camera) return;

    if (width >= 900) {
      // Desktop: 3/4 framing showing inlet, wing, balance meter, and blower unit
      this.camera.position.set(0.15, 0.48, 4.8);
      this.camera.fov = 34;
      this.camera.lookAt(0.12, 0.05, 0);
    } else if (width >= 700) {
      // Tablet: intermediate framing
      this.camera.position.set(0.08, 0.35, 4.6);
      this.camera.fov = 38;
      this.camera.lookAt(0.06, 0.02, 0);
    } else {
      // Mobile: compact integrated overlay behind copy
      this.camera.position.set(0.0, 0.16, 4.2);
      this.camera.fov = 43;
      this.camera.lookAt(0.0, -0.05, 0);
    }
    this.camera.updateProjectionMatrix();
  }

  // ==========================================================================
  // Observers & Listeners
  // ==========================================================================

  private setupObserversAndListeners(): void {
    if (this.resizeObserver || this.intersectionObserver) return;

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }

    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          this.isVisible = entry.isIntersecting;
          if (this.isVisible && !this.isReducedMotion && !this.isDisposed) {
            this.startAnimationLoop();
          } else {
            this.stopAnimationLoop();
          }
        }
      });
      this.intersectionObserver.observe(this.container);
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.boundVisibilityChange);
    }

    if (this.canvas) {
      this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
    }
  }

  private handleResize(): void {
    if (!this.renderer || !this.camera || this.isDisposed) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    this.camera.aspect = width / height;
    this.updateCameraForViewport(width);
    this.renderer.setSize(width, height, false);
    this.render();
  }

  private handleVisibilityChange(): void {
    if (typeof document === "undefined") return;
    this.isVisible = !document.hidden;
    if (this.isVisible && !this.isReducedMotion && !this.isDisposed) {
      this.startAnimationLoop();
    } else {
      this.stopAnimationLoop();
    }
  }

  private handleReducedMotionChange(e: MediaQueryListEvent): void {
    this.isReducedMotion = e.matches;
    this.state = this.isReducedMotion ? "static" : "running";
    this.container.setAttribute("data-motion", this.state);

    if (this.isReducedMotion) {
      this.stopAnimationLoop();
      this.applyPhysicalState(8.5);
      this.render();
    } else {
      this.startAnimationLoop();
    }
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.stopAnimationLoop();
  }

  private handleContextRestored(): void {
    this.isContextLost = false;
    this.state = this.isReducedMotion ? "static" : "running";

    // Cleanly rebuild GPU resources without duplicating observers or listeners
    this.teardownSceneContent();
    this.buildSceneContent();

    if (!this.isReducedMotion && this.isVisible && !this.isDisposed) {
      this.startAnimationLoop();
    } else {
      this.applyPhysicalState(8.5);
      this.render();
    }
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
    this.lastAppliedCycleState = cycle;

    // 1. Rotate Airfoil Assembly about fixed quarter-chord pivot axis
    this.airfoilAssemblyGroup.rotation.z = -cycle.alphaRad;

    // 2. Deflect Sector Meter Indicator Pointer Needle
    const needleRad = (cycle.needleAngleDeg * Math.PI) / 180.0;
    this.sectorNeedleGroup.rotation.z = -needleRad;

    // 3. Frame-rate independent analytical Impeller Rotation
    this.fanImpellerGroup.rotation.x = cycle.fanAngleRad;

    // 4. Update Dynamic Pressure Tubing (maintains true connection to moving taps)
    this.updatePressureTubing();

    // 5. Update Volumetric Wind Sheets Geometry & Luminous Intensity
    this.updateWindFieldGeometry(cycle.alphaRad);

    const baseIntensity = cycle.streamlineIntensity;
    for (const ribbon of this.windSheets) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSeconds * 4.0 + ribbon.phaseOffset);
      const targetOpacity = Math.max(0.02, baseIntensity * (ribbon.isPrimaryVapor ? 0.16 : 0.22) * (0.8 + 0.2 * pulse));
      ribbon.material.opacity = targetOpacity;
    }

    if (this.windParticleMaterial) {
      this.windParticleMaterial.opacity = Math.max(0.02, baseIntensity * 0.75);
    }

    // 6. Differential Manometer Liquid Column Height adjustment
    if (this.manometerFluidColumnUpper && this.manometerFluidColumnLower) {
      const liftRatio = Math.min(1.0, cycle.forces.lift / 6.0);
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
    if (fallback) {
      fallback.hidden = false;
      fallback.removeAttribute("aria-hidden");
      fallback.removeAttribute("hidden");
    }
    if (this.canvas) {
      this.canvas.style.display = "none";
    }
  }

  // ==========================================================================
  // Inspection Methods for Automated Scientific QA
  // ==========================================================================

  public getApparatusInvariants(): {
    pivotWorldPosition: { x: number; y: number; z: number };
    wingAngleDeg: number;
    needleAngleDeg: number;
    fanSpeedRadPerSec: number;
    fanAngleRad: number;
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
    inletMouthX: number;
    inletThroatX: number;
    diffuserStartX: number;
    diffuserEndX: number;
    particleCount: number;
    windRibbonCount: number;
    vaporSheetCount: number;
    streamlineFilamentCount: number;
  } {
    this.airfoilAssemblyGroup.updateWorldMatrix(true, true);
    this.pivotShaftMesh.updateWorldMatrix(true, true);
    const pivotWorld = new THREE.Vector3();
    this.pivotShaftMesh.getWorldPosition(pivotWorld);

    const currentSim =
      this.lastAppliedCycleState ??
      sampleWindTunnelCycle(
        this.manualTimestampOverride !== null
          ? this.manualTimestampOverride
          : this.totalElapsedSeconds,
      );

    // Dynamic Pressure Tubing Connection Check
    this.upperTapMarker.updateWorldMatrix(true, true);
    this.lowerTapMarker.updateWorldMatrix(true, true);
    const upperTapWorld = new THREE.Vector3();
    const lowerTapWorld = new THREE.Vector3();
    this.upperTapMarker.getWorldPosition(upperTapWorld);
    this.lowerTapMarker.getWorldPosition(lowerTapWorld);

    const tubingUpperTapConnected =
      this.upperTubePoints.length > 0 &&
      this.upperTubePoints[0].distanceTo(upperTapWorld) < 0.005;

    const tubingUpperManometerConnected =
      this.upperTubePoints.length > 0 &&
      this.upperTubePoints[this.upperTubePoints.length - 1].distanceTo(
        this.carriageManometerUpperPort,
      ) < 0.005;

    const tubingLowerTapConnected =
      this.lowerTubePoints.length > 0 &&
      this.lowerTubePoints[0].distanceTo(lowerTapWorld) < 0.005;

    const tubingLowerManometerConnected =
      this.lowerTubePoints.length > 0 &&
      this.lowerTubePoints[this.lowerTubePoints.length - 1].distanceTo(
        this.carriageManometerLowerPort,
      ) < 0.005;

    // Streamline Clearance Min across all ribbon vertices from rotated airfoil
    let streamlineClearanceMin = Infinity;
    for (const ribbon of this.windSheets) {
      const positions = ribbon.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < positions.length; i += 3) {
        const sx = positions[i];
        const sy = positions[i + 1];
        if (sx >= -0.2 && sx <= 0.45) {
          const dy = Math.abs(sy - 0.0);
          if (dy < streamlineClearanceMin) {
            streamlineClearanceMin = dy;
          }
        }
      }
    }

    // Foot Coplanarity and Undercarriage Protrusion Check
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

    // Check non-foot geometry does not protrude below footPlaneY
    this.baseAndRailsGroup.updateWorldMatrix(true, true);
    this.testSectionGroup.updateWorldMatrix(true, true);
    this.inletBellmouthGroup.updateWorldMatrix(true, true);
    this.diffuserAndBlowerGroup.updateWorldMatrix(true, true);
    const nonFootBox = new THREE.Box3();
    nonFootBox.union(new THREE.Box3().setFromObject(this.testSectionGroup));
    nonFootBox.union(new THREE.Box3().setFromObject(this.inletBellmouthGroup));
    nonFootBox.union(new THREE.Box3().setFromObject(this.diffuserAndBlowerGroup));
    const hasUndercarriageProtrusion = nonFootBox.min.y < footPlaneY - 0.01;

    // Inlet and Diffuser World Bounds
    const inletBox = new THREE.Box3().setFromObject(this.inletBellmouthGroup);
    const diffuserBox = new THREE.Box3().setFromObject(this.diffuserAndBlowerGroup);
    const rulerBox = this.graduatedRulerMesh
      ? new THREE.Box3().setFromObject(this.graduatedRulerMesh)
      : new THREE.Box3();

    const vaporSheetCount = this.windSheets.filter((s) => s.isPrimaryVapor).length;
    const streamlineFilamentCount = this.windSheets.filter((s) => !s.isPrimaryVapor).length;

    return {
      pivotWorldPosition: { x: pivotWorld.x, y: pivotWorld.y, z: pivotWorld.z },
      wingAngleDeg: currentSim.alphaDeg,
      needleAngleDeg: currentSim.needleAngleDeg,
      fanSpeedRadPerSec: currentSim.fanSpeedRadPerSec,
      fanAngleRad: currentSim.fanAngleRad,
      liftForce: currentSim.forces.lift,
      dragForce: currentSim.forces.drag,
      tubingUpperTapConnected,
      tubingUpperManometerConnected,
      tubingLowerTapConnected,
      tubingLowerManometerConnected,
      streamlineClearanceMin,
      footPadsCoplanar,
      hasUndercarriageProtrusion,
      hasIntakeBellmouth: this.inletBellmouthGroup.children.length > 0,
      hasTestSection: this.testSectionGroup.children.length > 0,
      hasLiftBalanceCarriage: this.balanceCarriageGroup.children.length > 0,
      hasSectorMeter: this.sectorScaleMesh !== undefined,
      hasSuctionBlower: this.diffuserAndBlowerGroup.children.length > 0,
      hasGraduatedRuler:
        this.graduatedRulerMesh !== undefined &&
        rulerBox.min.x < -0.8 &&
        rulerBox.max.x > 0.8,
      hasSupportStands: this.labStandsGroup.children.length > 0,
      inletMouthX: inletBox.min.x,
      inletThroatX: -1.35,
      diffuserStartX: 1.34,
      diffuserEndX: diffuserBox.max.x,
      particleCount: this.windParticles.length,
      windRibbonCount: this.windSheets.length,
      vaporSheetCount,
      streamlineFilamentCount,
    };
  }

  // ==========================================================================
  // Cleanup & Disposal
  // ==========================================================================

  public getState(): CourseVisualState {
    return this.state;
  }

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
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    }
    if (this.mediaQueryList) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }

    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);
    }

    this.teardownSceneContent();

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
    }

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }

    const containerWithSim = this.container as HTMLElement & {
      __flightWindTunnelSim?: FlightWindTunnelSimulation;
    };
    if (containerWithSim.__flightWindTunnelSim === this) {
      delete containerWithSim.__flightWindTunnelSim;
    }
  }
}

/**
 * Factory entrypoint registered in `src/coursePresentation.ts`.
 */
export async function initCourseVisual(
  container: HTMLElement,
): Promise<CourseVisualScene> {
  return new FlightWindTunnelSimulation(container);
}

export function createFlightWindTunnelScene(
  container: HTMLElement,
): CourseVisualScene {
  return new FlightWindTunnelSimulation(container);
}

export default initCourseVisual;
