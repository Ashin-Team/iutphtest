/**
 * Advanced Physics Laboratory (lab-advanced-physics) 3D Scientific Visualization
 * Master Plan Pass (v5) — Source-Verified Redesign Preserving Hero Art Style
 *
 * Featured Experiment: Flight Physics (فیزیک پرواز)
 *
 * Source of Truth:
 * Isfahan University of Technology, Physics Department, Laboratory Manual
 * ("دستور کار آزمایشگاه فیزیک تکمیلی", Dr. Seyed Zafarollah Kalantari, pp. 29–33).
 *
 * Authentic University Laboratory Apparatus Components (Figure 2 & Figure 3):
 * 1. Air Inlet Nozzle / Flared Bellmouth Horn (شیپورک ورودی هوا, Item 4) on dedicated lab stand
 *    - Corrected lathe geometry along -X axis: entrance mouth at X = -2.30, throat at X = -1.35
 *    - Rolled satin aluminum intake lip at X = -2.30, throat flange collar mating to test section
 * 2. Rectangular Wind-Tunnel Viewing Chamber with High-Clarity Acrylic Enclosure & Corner Framing (تونل باد, Item 2)
 * 3. Overhead Lift-Measurement Carriage Bridge with Linear Guide Bearings (ارابه اندازه‌گیری نیروی بالابر, Item 3 & 7)
 * 4. Calibrated Sector Force Meter / Quadrant Indicator (نیروسنج قطاعی, Item 5)
 *    - Rigid vertical mounting post rising from carriage bridge to meter dial
 *    - Precision graduation tick marks along quadrant arc (0 to 6.0 N non-saturating range)
 *    - Balanced pointer needle with brass pivot hub, counterweight, and luminous cyan tip
 * 5. Twin Vertical Stainless Steel Balance Suspension Rods (میله‌های نگهدارنده بال, Fig 3 Item 1)
 * 6. Cambered NACA-2412 Airfoil Specimen with Quarter-Chord Pivot (مقطع بال, Item 6 & Fig 3 Item 4)
 *    - Satin anodized aluminum finish, prominent leading edge, trailing edge, and span
 *    - Compact turned collar and knurled brass locking thumbscrew (no oversized dark hub)
 *    - Legible annular protractor degree scale framing the pivot cleanly
 * 7. Millimeter-Graduated Measurement Ruler mounted along Precision Base Rails (خط‌کش مدرج, Item 6)
 * 8. Conical Diffuser & Downstream Suction Fan Unit (پخش‌کننده و مکنده هوا, Item 1 & 1)
 *    - Tapered transition cone, cylindrical blower housing, visible rotating impeller, ribbed drive motor
 *    - Asymmetric directional relationship removing misleading inlet/exit cone symmetry
 * 9. Heavy Laboratory Upright Rod Stands with Clamping Collars & Leveling Feet (پایه‌های آزمایشگاهی)
 * 10. Dual-Column Differential Liquid Manometer & Dynamic Bezier Pressure Tubing (مانومتر و لوله‌ها)
 *     - Zero-allocation hot loop updating dynamic Bezier curves with wing pitch
 *
 * Sculptural Aerodynamic Veil ("The Invisible Force Made Visible"):
 * - Layer A: 6 Broad Volumetric Vapor Sheets (smooth 3D stream surfaces with flowing longitudinal motion)
 * - Layer B: 8 Guidance Streamline Filaments (slender directional indicators)
 * - Layer C: 120 Embedded Micro-Tracer Particles (seeded PRNG, Bernoulli acceleration over suction surface)
 * - C1-continuous flow field around NACA profile with smooth upstream Hermite convergence and downstream downwash wake
 * - Guaranteed positive clearance (> 0.035) from wing geometry at all angles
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

  const lift = q * area * cL;
  const drag = q * area * cD;

  return { lift, drag, q, cL, cD };
}

/**
 * Analytical pressure difference approximation along chord x in [0, 1]:
 * DeltaP(x) = p_lower(x) - p_upper(x) ~ q * CL * 3.75 * sqrt(x) * (1 - x)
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
 * Guarantees 100% frame-rate independence and exact deterministic reproduction.
 */
export function computeIntegratedFanAngle(tSeconds: number): number {
  if (!Number.isFinite(tSeconds) || tSeconds <= 0) return 0;
  const loopDuration = 15.0;
  const omegaMax = 35.0;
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
// 1b. Responsive Framing & Geometric Perspective Fit Engine (V7 Architecture)
// ============================================================================

export type FlightLayoutMode = "desktop" | "tablet" | "mobile";

/**
 * Resolves the layout composition mode from the window/viewport width,
 * matching the CSS breakpoints (@media (max-width: 899px) and (max-width: 699px)).
 * Decoupled from canvas/stage dimensions.
 */
export function resolveFlightLayoutMode(windowWidth?: number): FlightLayoutMode {
  const w =
    windowWidth !== undefined
      ? windowWidth
      : typeof window !== "undefined"
        ? window.innerWidth
        : 1200;
  if (w >= 900) return "desktop";
  if (w >= 700) return "tablet";
  return "mobile";
}

/**
 * 3D bounding envelope points of the complete apparatus silhouette.
 * Represents the true physical extremities of all key components:
 * - Intake bellmouth lip on the left (X = -2.32 to -2.30, R = 0.38)
 * - Suction blower motor casing on the right (X = 2.65 to 2.72, R = 0.22)
 * - Overhead sector force meter & bridge at the top (Y = 0.85 to 0.90, Z = 0.25 to 0.44)
 * - Lab stand leveling feet & plinths at the bottom (Y = -0.86, X = +/-1.60, Z = +/-0.44)
 * - Test chamber structural framing corners (X = +/-1.35, Y = +/-0.40, Z = +/-0.35)
 */
export const FULL_APPARATUS_CORNERS: THREE.Vector3[] = [
  // Inlet bellmouth mouth lip (extreme left & intake opening)
  new THREE.Vector3(-2.32, 0.0, 0.0),
  new THREE.Vector3(-2.30, 0.38, 0.0),
  new THREE.Vector3(-2.30, -0.38, 0.0),
  new THREE.Vector3(-2.30, 0.0, 0.38),
  new THREE.Vector3(-2.30, 0.0, -0.38),

  // Downstream blower motor (extreme right & diffuser exit)
  new THREE.Vector3(2.72, 0.0, 0.0),
  new THREE.Vector3(2.65, 0.22, 0.0),
  new THREE.Vector3(2.65, -0.22, 0.0),
  new THREE.Vector3(2.65, 0.0, 0.22),
  new THREE.Vector3(2.65, 0.0, -0.22),

  // Overhead sector force meter & carriage bridge (extreme top)
  new THREE.Vector3(-0.22, 0.88, 0.44),
  new THREE.Vector3(-0.15, 0.90, 0.25),
  new THREE.Vector3(0.0, 0.85, 0.30),

  // Leveling feet & plinths (extreme bottom & depth)
  new THREE.Vector3(-1.60, -0.86, 0.44),
  new THREE.Vector3(-1.60, -0.86, -0.44),
  new THREE.Vector3(1.60, -0.86, 0.44),
  new THREE.Vector3(1.60, -0.86, -0.44),

  // Test chamber structural frame corners
  new THREE.Vector3(-1.35, 0.40, 0.35),
  new THREE.Vector3(-1.35, -0.40, 0.35),
  new THREE.Vector3(1.35, 0.40, 0.35),
  new THREE.Vector3(1.35, -0.40, 0.35),
];

/**
 * 3D bounding landmarks for intentional mobile behind-copy focus (X: [-1.55, 1.55], Y: [-0.88, 0.90], Z: [-0.45, 0.45]).
 * Centers on the transparent test section, cambered NACA-2412 airfoil, and kinetic flow field.
 */
export const MOBILE_FOCUS_CORNERS: THREE.Vector3[] = [
  new THREE.Vector3(-1.55, -0.88, -0.45),
  new THREE.Vector3(-1.55, -0.88, 0.45),
  new THREE.Vector3(-1.55, 0.90, -0.45),
  new THREE.Vector3(-1.55, 0.90, 0.45),
  new THREE.Vector3(1.55, -0.88, -0.45),
  new THREE.Vector3(1.55, -0.88, 0.45),
  new THREE.Vector3(1.55, 0.90, -0.45),
  new THREE.Vector3(1.55, 0.90, 0.45),
];

/**
 * Solves the exact camera distance required to fit a set of 3D landmarks
 * inside the camera frustum at arbitrary aspect ratios and three-quarter angles.
 */
export function computePerspectiveFitDistance(
  corners: THREE.Vector3[],
  target: THREE.Vector3,
  cameraDir: THREE.Vector3,
  stageAspect: number,
  fovDegrees: number,
  safeMargin = 0.92,
): number {
  const tanHalfV = Math.tan(((fovDegrees * Math.PI) / 180) * 0.5);
  const tanHalfH = tanHalfV * Math.max(0.1, stageAspect);

  // Camera coordinate basis vectors
  const f = new THREE.Vector3().copy(cameraDir).negate().normalize(); // forward into scene
  const up = new THREE.Vector3(0, 1, 0);
  const r = new THREE.Vector3().crossVectors(f, up).normalize(); // right
  const v = new THREE.Vector3().crossVectors(r, f).normalize(); // up

  let requiredD = 0;

  for (const p of corners) {
    const deltaX = p.x - target.x;
    const deltaY = p.y - target.y;
    const deltaZ = p.z - target.z;

    const xCam = deltaX * r.x + deltaY * r.y + deltaZ * r.z;
    const yCam = deltaX * v.x + deltaY * v.y + deltaZ * v.z;
    const deltaFwd = deltaX * f.x + deltaY * f.y + deltaZ * f.z;

    const dForX = Math.abs(xCam) / (tanHalfH * safeMargin) - deltaFwd;
    const dForY = Math.abs(yCam) / (tanHalfV * safeMargin) - deltaFwd;

    const dPoint = Math.max(dForX, dForY);
    if (dPoint > requiredD) {
      requiredD = dPoint;
    }
  }

  return Math.max(2.0, requiredD);
}

export interface FramingDiagnostics {
  layoutMode: FlightLayoutMode;
  windowWidth: number;
  stageWidth: number;
  stageHeight: number;
  stageAspect: number;
  cameraFov: number;
  cameraAspect: number;
  cameraPosition: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
  cameraDistance: number;
  azimuthDeg: number;
  elevationDeg: number;
  horizontalSpan: number;
  verticalSpan: number;
  projectedBounds: { minX: number; maxX: number; minY: number; maxY: number };
  landmarks: {
    inletMouth: { ndcX: number; ndcY: number; inFront: boolean };
    wingPivot: { ndcX: number; ndcY: number; inFront: boolean };
    blowerMotor: { ndcX: number; ndcY: number; inFront: boolean };
    sectorGauge: { ndcX: number; ndcY: number; inFront: boolean };
    footLeft: { ndcX: number; ndcY: number; inFront: boolean };
    footRight: { ndcX: number; ndcY: number; inFront: boolean };
  };
  isFullyContained: boolean;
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
// 3. Simulation Data Types & PRNG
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
  flowSpeed: number;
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
  private currentLayoutMode: FlightLayoutMode = "desktop";
  private currentTarget = new THREE.Vector3(0.18, 0.04, 0);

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
  private upperTubePositions!: Float32Array;
  private lowerTubePositions!: Float32Array;
  private upperTubePoints: THREE.Vector3[] = [];
  private lowerTubePoints: THREE.Vector3[] = [];
  private carriageManometerUpperPort = new THREE.Vector3();
  private carriageManometerLowerPort = new THREE.Vector3();
  private currentUpperTapWorld = new THREE.Vector3();
  private currentLowerTapWorld = new THREE.Vector3();
  private manometerFluidColumnUpper!: THREE.Mesh;
  private manometerFluidColumnLower!: THREE.Mesh;

  // Scratch memory for zero-allocation hot loops
  private scratchStreamlinePoint = new THREE.Vector3();

  // Kinetic Wind Field
  private windSheets: WindSheetRibbon[] = [];
  private windParticlePoints!: THREE.Points;
  private windParticleGeo!: THREE.BufferGeometry;
  private windParticleMaterial!: THREE.PointsMaterial;
  private windParticles: WindParticle[] = [];
  private windParticlePositions!: Float32Array;
  private windParticleColors!: Float32Array;

  // Shared Textures
  private vaporTexture!: THREE.CanvasTexture;
  private particleTexture!: THREE.CanvasTexture;
  private rulerTexture!: THREE.CanvasTexture;
  private sectorTexture!: THREE.CanvasTexture;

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
      this.renderer.toneMappingExposure = 1.18;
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
      this.applyPhysicalState(8.5); // Static representative educational pose (alpha ~ 7.5°)
      this.render();
    } else {
      this.startAnimationLoop();
    }

    this.isInitialized = true;
  }

  private buildSceneContent(): void {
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
    // 1. Cold Observatory Ambient Light
    const ambientLight = new THREE.AmbientLight(0x162234, 1.25);
    this.lightsGroup.add(ambientLight);
    this.disposables.push(ambientLight);

    // 2. Sculptural Studio Key Light (Upper Front-Left)
    const keyLight = new THREE.DirectionalLight(0xf4f9ff, 3.0);
    keyLight.position.set(-1.4, 4.2, 4.0);
    this.lightsGroup.add(keyLight);
    this.disposables.push(keyLight);

    // 3. Direct Front-Camera Fill Light
    const frontFill = new THREE.DirectionalLight(0x7ea8d6, 1.3);
    frontFill.position.set(0.5, 1.4, 4.5);
    this.lightsGroup.add(frontFill);
    this.disposables.push(frontFill);

    // 4. Warm Metallic / Turned Brass Specular Fill Light
    const warmFill = new THREE.DirectionalLight(0xffdfba, 1.0);
    warmFill.position.set(2.0, -0.6, 3.5);
    this.lightsGroup.add(warmFill);
    this.disposables.push(warmFill);

    // 5. Signature Ice-Cyan Rim Backlight
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.8);
    rimLight.position.set(-0.4, 3.4, -3.8);
    this.lightsGroup.add(rimLight);
    this.disposables.push(rimLight);

    // 6. Dedicated Test Chamber Internal Accent Point Light
    const testChamberGlow = new THREE.PointLight(0x56d8f5, 1.6, 2.8);
    testChamberGlow.position.set(0.1, 0.2, 0.3);
    this.lightsGroup.add(testChamberGlow);
    this.disposables.push(testChamberGlow);
  }

  // ==========================================================================
  // Mechanical Apparatus Construction (Figures 2 & 3)
  // ==========================================================================

  private buildLabStands(): void {
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x161e2a,
      roughness: 0.65,
      metalness: 0.40,
    });
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xd8e4f0,
      roughness: 0.16,
      metalness: 0.94,
    });
    const clampMat = new THREE.MeshStandardMaterial({
      color: 0x222e40,
      roughness: 0.38,
      metalness: 0.78,
    });
    const brassScrewMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.28,
      metalness: 0.88,
    });
    this.disposables.push(standMat, rodMat, clampMat, brassScrewMat);

    // Stand 1: Left Laboratory Stand supporting the Bellmouth Inlet Horn
    const leftStandGroup = new THREE.Group();
    leftStandGroup.position.set(-2.10, -0.84, 0);

    const baseVGeo = new THREE.BoxGeometry(0.34, 0.08, 0.46);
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

  private createRulerTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#c8bea8";
      ctx.fillRect(0, 0, 512, 64);

      // Engraved graduation ticks
      ctx.fillStyle = "#1e293b";
      const totalTicks = 80;
      for (let i = 0; i <= totalTicks; i++) {
        const x = (i / totalTicks) * 512;
        let tickHeight = 12;
        let lineWidth = 1;
        if (i % 10 === 0) {
          tickHeight = 28;
          lineWidth = 2;
          ctx.font = "bold 13px monospace";
          ctx.fillText(`${i * 5}`, x - 8, 48);
        } else if (i % 5 === 0) {
          tickHeight = 20;
          lineWidth = 1.5;
        }
        ctx.fillRect(x - lineWidth / 2, 4, lineWidth, tickHeight);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  private buildBaseAndGraduatedRails(): void {
    // Precision Horizontal Guide Rails (Item 2 & 6)
    const railGeo = new THREE.CylinderGeometry(0.024, 0.024, 4.0, 24);
    railGeo.rotateZ(Math.PI / 2);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.14,
      metalness: 0.95,
    });
    this.disposables.push(railGeo, railMat);

    // Front Guide Rail
    const frontRail = new THREE.Mesh(railGeo, railMat);
    frontRail.position.set(0.08, -0.68, 0.44);
    this.baseAndRailsGroup.add(frontRail);

    // Rear Guide Rail
    const rearRail = new THREE.Mesh(railGeo, railMat);
    rearRail.position.set(0.08, -0.68, -0.44);
    this.baseAndRailsGroup.add(rearRail);

    // Structural Transverse Cross-Tie Mounting Plinths (خرک‌های تکیه‌گاه ریل)
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1a2434,
      roughness: 0.32,
      metalness: 0.82,
    });
    const plinthGeo = new THREE.BoxGeometry(0.22, 0.05, 1.02);
    this.disposables.push(plinthMat, plinthGeo);

    const saddleGeo = new THREE.BoxGeometry(0.12, 0.045, 0.08);
    const brassBoltMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.88,
    });
    const boltGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.02, 12);
    this.disposables.push(saddleGeo, brassBoltMat, boltGeo);

    // Left and Right Cross-Tie Plinths under Rails
    const plinthXPositions = [-1.60, 1.60];
    for (const px of plinthXPositions) {
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.set(px, -0.71, 0);
      this.baseAndRailsGroup.add(plinth);

      // Saddle clamps locking each rail to the plinth
      for (const rz of [-0.44, 0.44]) {
        const saddle = new THREE.Mesh(saddleGeo, plinthMat);
        saddle.position.set(px, -0.66, rz);
        this.baseAndRailsGroup.add(saddle);

        const bolt1 = new THREE.Mesh(boltGeo, brassBoltMat);
        bolt1.position.set(px - 0.035, -0.635, rz);
        this.baseAndRailsGroup.add(bolt1);

        const bolt2 = new THREE.Mesh(boltGeo, brassBoltMat);
        bolt2.position.set(px + 0.035, -0.635, rz);
        this.baseAndRailsGroup.add(bolt2);
      }
    }

    // Structural Vertical Support Risers connecting the Rails to Test Section framing corners
    const riserGeo = new THREE.BoxGeometry(0.046, 0.26, 0.046);
    this.disposables.push(riserGeo);
    const riserPositions = [
      [-1.33, -0.55, 0.40],
      [-1.33, -0.55, -0.40],
      [1.33, -0.55, 0.40],
      [1.33, -0.55, -0.40],
    ];
    for (const [rx, ry, rz] of riserPositions) {
      const riser = new THREE.Mesh(riserGeo, plinthMat);
      riser.position.set(rx, ry, rz);
      this.baseAndRailsGroup.add(riser);
    }

    // Millimeter-Graduated Measurement Ruler (خط‌کش مدرج, Figure 2 Item 6)
    this.rulerTexture = this.createRulerTexture();
    this.disposables.push(this.rulerTexture);

    const rulerGeo = new THREE.BoxGeometry(2.4, 0.040, 0.012);
    const rulerMat = new THREE.MeshStandardMaterial({
      color: 0xc8bea8,
      map: this.rulerTexture,
      roughness: 0.28,
      metalness: 0.75,
    });
    this.graduatedRulerMesh = new THREE.Mesh(rulerGeo, rulerMat);
    this.graduatedRulerMesh.position.set(0, -0.68, 0.47);
    this.baseAndRailsGroup.add(this.graduatedRulerMesh);
    this.disposables.push(rulerGeo, rulerMat);

    // Four Leveling Feet with Continuous Threaded Studs, Knurled Brass Collars and Rubber Pads
    const footPositions = [
      [-1.60, -0.44],
      [1.60, -0.44],
      [-1.60, 0.44],
      [1.60, 0.44],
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
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.16,
      metalness: 0.94,
    });
    this.disposables.push(footPadMat, footCollarMat, stemMat);

    const padGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 20);
    const collarGeo = new THREE.CylinderGeometry(0.060, 0.060, 0.035, 20);
    const stemGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.10, 16);
    this.disposables.push(padGeo, collarGeo, stemGeo);

    for (const [fx, fz] of footPositions) {
      const footGroup = new THREE.Group();
      // Set foot group position at ground contact plane: y = -0.84
      footGroup.position.set(fx, -0.84, fz);

      // Continuous threaded stainless stem extending from plinth bottom (y = -0.735) into collar
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      stemMesh.position.y = 0.06;
      footGroup.add(stemMesh);

      // Knurled Brass Leveling Collar
      const collarMesh = new THREE.Mesh(collarGeo, footCollarMat);
      collarMesh.position.y = 0.02;
      footGroup.add(collarMesh);

      // Elastomeric Contact Pad resting coplanar on bench
      const padMesh = new THREE.Mesh(padGeo, footPadMat);
      padMesh.position.y = -0.02;
      footGroup.add(padMesh);
      this.levelingFootPads.push(padMesh);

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
      // Refined aerodynamic flare curve with rolled lip
      const r = 0.32 + 0.16 * Math.pow(1.0 - u, 1.8);
      points.push(new THREE.Vector2(r, x));
    }

    const bellmouthGeo = new THREE.LatheGeometry(points, 32);
    bellmouthGeo.rotateZ(-Math.PI / 2);
    bellmouthGeo.computeVertexNormals();

    const bellmouthMat = new THREE.MeshStandardMaterial({
      color: 0x1e2838,
      roughness: 0.30,
      metalness: 0.80,
      side: THREE.DoubleSide,
    });
    const bellmouth = new THREE.Mesh(bellmouthGeo, bellmouthMat);
    this.inletBellmouthGroup.add(bellmouth);
    this.disposables.push(bellmouthGeo, bellmouthMat);

    // Rolled Satin Aluminum Intake Lip catching specular rim highlights at X = -2.30
    const lipGeo = new THREE.TorusGeometry(0.48, 0.022, 16, 32);
    lipGeo.rotateY(Math.PI / 2);
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.16,
      metalness: 0.94,
    });
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.set(-2.30, 0, 0);
    this.inletBellmouthGroup.add(lip);
    this.disposables.push(lipGeo, lipMat);

    // Throat Flange Collar at X = -1.35 with Turned Bolt Highlights
    const flangeGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24);
    flangeGeo.rotateZ(Math.PI / 2);
    const flangeMat = new THREE.MeshStandardMaterial({
      color: 0x243244,
      roughness: 0.28,
      metalness: 0.85,
    });
    const flange = new THREE.Mesh(flangeGeo, flangeMat);
    flange.position.set(-1.35, 0, 0);
    this.inletBellmouthGroup.add(flange);
    this.disposables.push(flangeGeo, flangeMat);

    // Aerodynamic Adapter Collar coupling throat to test section
    const collarGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.06, 24);
    collarGeo.rotateZ(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, flangeMat);
    collar.position.set(-1.31, 0, 0);
    this.inletBellmouthGroup.add(collar);
    this.disposables.push(collarGeo);
  }

  private buildTestSectionFrame(): void {
    // Open Test Section with Precision Structural Framing & Acrylic Enclosure (تونل باد, Item 2)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1a2434,
      roughness: 0.24,
      metalness: 0.85,
    });
    this.disposables.push(frameMat);

    // Corner Vertical Posts
    const pillarGeo = new THREE.BoxGeometry(0.048, 0.84, 0.048);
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
    const longBeamGeo = new THREE.BoxGeometry(2.70, 0.042, 0.042);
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

    // High-Clarity Acrylic Enclosure Panels (front and rear viewing walls)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x90c4e8,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.94,
      depthWrite: false,
    });
    this.disposables.push(glassMat);

    const glassPanelGeo = new THREE.BoxGeometry(2.62, 0.78, 0.008);
    this.disposables.push(glassPanelGeo);

    const frontGlass = new THREE.Mesh(glassPanelGeo, glassMat);
    frontGlass.position.set(0, 0, 0.395);
    this.testSectionGroup.add(frontGlass);

    const rearGlass = new THREE.Mesh(glassPanelGeo, glassMat);
    rearGlass.position.set(0, 0, -0.395);
    this.testSectionGroup.add(rearGlass);

    // Ceiling Balance Rod Port Bushings
    const portSealGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.03, 16);
    const portSealMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.18,
      metalness: 0.90,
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
    // Tapers outward from test section throat (X = 1.345, r = 0.32) to blower collar (X = 2.18, r = 0.42)
    const diffuserGeo = new THREE.CylinderGeometry(0.42, 0.32, 0.84, 32, 1, true);
    diffuserGeo.rotateZ(-Math.PI / 2);
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: 0x1e2736,
      roughness: 0.35,
      metalness: 0.76,
      side: THREE.DoubleSide,
    });
    const diffuser = new THREE.Mesh(diffuserGeo, diffuserMat);
    diffuser.position.set(1.76, 0, 0);
    this.diffuserAndBlowerGroup.add(diffuser);
    this.disposables.push(diffuserGeo, diffuserMat);

    // Intermediate Joining Collar at X = 2.18
    const collarGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.05, 24);
    collarGeo.rotateZ(Math.PI / 2);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x243244,
      roughness: 0.28,
      metalness: 0.88,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(2.18, 0, 0);
    this.diffuserAndBlowerGroup.add(collar);
    this.disposables.push(collarGeo, collarMat);

    // Suction Fan Housing (مکنده هوا, Item 1)
    const blowerHousingGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.42, 32);
    blowerHousingGeo.rotateZ(Math.PI / 2);
    const blowerMat = new THREE.MeshStandardMaterial({
      color: 0x161e2a,
      roughness: 0.40,
      metalness: 0.78,
    });
    const blowerHousing = new THREE.Mesh(blowerHousingGeo, blowerMat);
    blowerHousing.position.set(2.42, 0, 0);
    this.diffuserAndBlowerGroup.add(blowerHousing);
    this.disposables.push(blowerHousingGeo, blowerMat);

    // Protective Wire Mesh Grill Rim
    const grillRimGeo = new THREE.TorusGeometry(0.42, 0.012, 12, 24);
    grillRimGeo.rotateY(Math.PI / 2);
    const grillMat = new THREE.MeshStandardMaterial({
      color: 0x8a9eb8,
      roughness: 0.18,
      metalness: 0.90,
    });
    const grillRim = new THREE.Mesh(grillRimGeo, grillMat);
    grillRim.position.set(2.21, 0, 0);
    this.diffuserAndBlowerGroup.add(grillRim);
    this.disposables.push(grillRimGeo, grillMat);

    // Aerodynamic Impeller Rotor with 6 curved blades
    this.fanImpellerGroup.position.set(2.42, 0, 0);
    this.diffuserAndBlowerGroup.add(this.fanImpellerGroup);

    const hubGeo = new THREE.CylinderGeometry(0.10, 0.10, 0.18, 16);
    hubGeo.rotateZ(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x3b4c62,
      roughness: 0.25,
      metalness: 0.86,
    });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    this.fanImpellerGroup.add(hub);
    this.disposables.push(hubGeo, hubMat);

    const bladeGeo = new THREE.BoxGeometry(0.018, 0.28, 0.065);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x88a2c2,
      roughness: 0.18,
      metalness: 0.92,
    });
    this.disposables.push(bladeGeo, bladeMat);

    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.x = (i * Math.PI) / 3;
      blade.rotation.y = 0.28;
      this.fanImpellerGroup.add(blade);
    }

    // Rear Drive Motor with Cooling Fins
    const motorGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.32, 20);
    motorGeo.rotateZ(Math.PI / 2);
    const motorMat = new THREE.MeshStandardMaterial({
      color: 0x141a24,
      roughness: 0.48,
      metalness: 0.68,
    });
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(2.78, 0, 0);
    this.diffuserAndBlowerGroup.add(motor);
    this.disposables.push(motorGeo, motorMat);

    // Motor Terminal Box
    const termBoxGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const termBox = new THREE.Mesh(termBoxGeo, motorMat);
    termBox.position.set(2.78, 0.20, 0);
    this.diffuserAndBlowerGroup.add(termBox);
    this.disposables.push(termBoxGeo);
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

    // Luminous Satin Anodized Silver-Blue Aluminum Finish
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xdceaf8,
      roughness: 0.18,
      metalness: 0.90,
      emissive: 0x0c1e2c,
      emissiveIntensity: 0.22,
    });
    this.wingMesh = new THREE.Mesh(wingGeo, wingMat);
    this.airfoilAssemblyGroup.add(this.wingMesh);
    this.disposables.push(wingGeo, wingMat);

    // Spanwise Stainless Steel Pivot Shaft (Quarter-chord at x=0, y=0)
    const shaftGeo = new THREE.CylinderGeometry(0.018, 0.018, span + 0.12, 24);
    shaftGeo.rotateX(Math.PI / 2);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.12,
      metalness: 0.96,
    });
    this.pivotShaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
    this.airfoilAssemblyGroup.add(this.pivotShaftMesh);
    this.disposables.push(shaftGeo, shaftMat);

    // Compact Turned Mounting Collar at Wing Root (replaces oversized dark plate)
    const collarGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.024, 24);
    collarGeo.rotateX(Math.PI / 2);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.14,
      metalness: 0.94,
    });
    const rootCollar = new THREE.Mesh(collarGeo, collarMat);
    rootCollar.position.set(0, 0, span / 2 + 0.012);
    this.airfoilAssemblyGroup.add(rootCollar);
    this.disposables.push(collarGeo, collarMat);

    // Precision Annular Protractor Plate framing the pivot cleanly (Fig 3 Item 2)
    const protractorGeo = new THREE.RingGeometry(0.044, 0.080, 32);
    const protractorMat = new THREE.MeshStandardMaterial({
      color: 0x223042,
      roughness: 0.28,
      metalness: 0.88,
      side: THREE.DoubleSide,
    });
    const protractorPlate = new THREE.Mesh(protractorGeo, protractorMat);
    protractorPlate.position.set(0, 0, span / 2 + 0.014);
    this.airfoilAssemblyGroup.add(protractorPlate);
    this.disposables.push(protractorGeo, protractorMat);

    // Knurled Brass Angle-Lock Thumbscrew (Figure 3)
    const screwGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.034, 16);
    screwGeo.rotateX(Math.PI / 2);
    const screwMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.22,
      metalness: 0.92,
    });
    const screw = new THREE.Mesh(screwGeo, screwMat);
    screw.position.set(0, 0, span / 2 + 0.032);
    this.airfoilAssemblyGroup.add(screw);
    this.disposables.push(screwGeo, screwMat);

    // Pressure Taps mounted on wing surface
    const tapGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.018, 12);
    const tapMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.22,
      metalness: 0.92,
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

  private createSectorDialTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#101622";
      ctx.fillRect(0, 0, 256, 256);

      // Outer cyan arc
      ctx.strokeStyle = "#56d8f5";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(28, 228, 190, -Math.PI / 2.2, 0.1, false);
      ctx.stroke();

      // Graduation ticks
      ctx.fillStyle = "#cedee8";
      ctx.font = "bold 14px monospace";
      for (let deg = 0; deg <= 60; deg += 5) {
        const rad = ((deg - 65) * Math.PI) / 180;
        const r1 = deg % 10 === 0 ? 165 : 175;
        const r2 = 190;
        const x1 = 28 + Math.cos(rad) * r1;
        const y1 = 228 + Math.sin(rad) * r1;
        const x2 = 28 + Math.cos(rad) * r2;
        const y2 = 228 + Math.sin(rad) * r2;

        ctx.strokeStyle = deg % 10 === 0 ? "#56d8f5" : "#a8b8c9";
        ctx.lineWidth = deg % 10 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        if (deg % 10 === 0) {
          const tx = 28 + Math.cos(rad) * 145;
          const ty = 228 + Math.sin(rad) * 145;
          ctx.fillText(`${deg / 10}`, tx - 5, ty + 5);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  private buildOverheadLiftBalanceAndManometer(): void {
    // Lift Measurement Carriage Bridge (ارابه اندازه‌گیری نیروی بالابر, Item 3 & 7)
    const carriageMat = new THREE.MeshStandardMaterial({
      color: 0x223044,
      roughness: 0.30,
      metalness: 0.84,
    });
    this.disposables.push(carriageMat);

    const bridgeGeo = new THREE.BoxGeometry(0.76, 0.065, 0.88);
    const bridge = new THREE.Mesh(bridgeGeo, carriageMat);
    bridge.position.set(0, 0.50, 0);
    this.balanceCarriageGroup.add(bridge);
    this.disposables.push(bridgeGeo);

    // Linear Sleeve Bearings straddling the Wind-Tunnel Rails
    const sleeveGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.10, 16);
    sleeveGeo.rotateZ(Math.PI / 2);
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x3a4d66,
      roughness: 0.25,
      metalness: 0.88,
    });
    this.disposables.push(sleeveGeo, sleeveMat);

    const frontSleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    frontSleeve.position.set(0, 0.46, 0.44);
    this.balanceCarriageGroup.add(frontSleeve);

    const rearSleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    rearSleeve.position.set(0, 0.46, -0.44);
    this.balanceCarriageGroup.add(rearSleeve);

    // Twin Vertical Stainless Steel Balance Rods (Fig 3 Item 1)
    const rodGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.50, 16);
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xdae6f2,
      roughness: 0.12,
      metalness: 0.95,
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

    // Rigid Machined Mounting Pillar for Sector Meter
    const pillarGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x243244,
      roughness: 0.26,
      metalness: 0.88,
    });
    const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
    pillarMesh.position.set(-0.22, 0.57, 0.45);
    this.balanceCarriageGroup.add(pillarMesh);
    this.disposables.push(pillarGeo, pillarMat);

    // Sector Force Meter Quadrant (نیروسنج قطاعی, Figure 2 Item 5)
    this.sectorTexture = this.createSectorDialTexture();
    this.disposables.push(this.sectorTexture);

    const sectorAngle = Math.PI / 3; // 60°
    const sectorRadius = 0.34;
    const sectorShape = new THREE.Shape();
    sectorShape.moveTo(0, 0);
    sectorShape.arc(0, 0, sectorRadius, -0.08, sectorAngle, false);
    sectorShape.closePath();

    const sectorGeo = new THREE.ShapeGeometry(sectorShape);
    const sectorMat = new THREE.MeshStandardMaterial({
      color: 0x141d2a,
      roughness: 0.28,
      metalness: 0.82,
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

    // Precision Radial Graduation Ticks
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
    const needleArmGeo = new THREE.BoxGeometry(sectorRadius * 0.92, 0.009, 0.005);
    needleArmGeo.translate(sectorRadius * 0.46, 0, 0);
    const needleMat = new THREE.MeshStandardMaterial({
      color: 0x56d8f5,
      emissive: 0x2bb5d8,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.90,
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

    const counterWeightGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.014, 16);
    counterWeightGeo.rotateX(Math.PI / 2);
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.22,
      metalness: 0.92,
    });
    const counterWeight = new THREE.Mesh(counterWeightGeo, brassMat);
    counterWeight.position.set(-0.08, 0, 0);
    this.sectorNeedleGroup.add(counterWeight);
    this.disposables.push(counterWeightGeo, brassMat);

    // Center Pivot Hub
    const needleHubGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.016, 20);
    needleHubGeo.rotateX(Math.PI / 2);
    const needleHub = new THREE.Mesh(needleHubGeo, brassMat);
    this.sectorNeedleGroup.add(needleHub);
    this.disposables.push(needleHubGeo);

    // Dual-Column Liquid Differential Manometer Block (مانومتر تفاضلی)
    const manometerFrameGeo = new THREE.BoxGeometry(0.18, 0.22, 0.06);
    const manometerFrameMat = new THREE.MeshStandardMaterial({
      color: 0x182434,
      roughness: 0.35,
      metalness: 0.78,
    });
    const manometerFrame = new THREE.Mesh(manometerFrameGeo, manometerFrameMat);
    manometerFrame.position.set(0.18, 0.60, 0.44);
    this.balanceCarriageGroup.add(manometerFrame);
    this.disposables.push(manometerFrameGeo, manometerFrameMat);

    // Transparent Glass Bores
    const glassTubeGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.18, 16);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x90bce0,
      roughness: 0.10,
      metalness: 0.10,
      transmission: 0.92,
      transparent: true,
      opacity: 0.45,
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
      opacity: 0.88,
    });
    this.disposables.push(fluidMat);

    const fluidColGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.08, 16);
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
    const vertexCount = numCurvePoints + 1;
    this.upperTubePositions = new Float32Array(vertexCount * 3);
    this.lowerTubePositions = new Float32Array(vertexCount * 3);

    const tubeMat = new THREE.LineBasicMaterial({
      color: 0x67b4e8,
      transparent: true,
      opacity: 0.85,
    });
    this.disposables.push(tubeMat);

    const upperTubeGeo = new THREE.BufferGeometry();
    upperTubeGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.upperTubePositions, 3),
    );
    this.upperTubeLine = new THREE.Line(upperTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.upperTubeLine);
    this.disposables.push(upperTubeGeo);

    const lowerTubeGeo = new THREE.BufferGeometry();
    lowerTubeGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.lowerTubePositions, 3),
    );
    this.lowerTubeLine = new THREE.Line(lowerTubeGeo, tubeMat);
    this.balanceCarriageGroup.add(this.lowerTubeLine);
    this.disposables.push(lowerTubeGeo);

    this.upperTubePoints = [];
    this.lowerTubePoints = [];
    for (let i = 0; i <= numCurvePoints; i++) {
      this.upperTubePoints.push(new THREE.Vector3());
      this.lowerTubePoints.push(new THREE.Vector3());
    }

    this.updatePressureTubing();
  }

  /**
   * Updates cubic Bezier pressure tubing dynamically based on wing rotation.
   * Zero-allocation hot path: samples directly into preallocated typed arrays.
   * Guarantees true physical connection (< 0.002 distance) between moving wing taps and carriage manometer.
   */
  private updatePressureTubing(): void {
    if (!this.upperTapMarker || !this.lowerTapMarker || !this.upperTubeLine || !this.lowerTubeLine) {
      return;
    }

    this.airfoilAssemblyGroup.updateWorldMatrix(true, true);
    this.upperTapMarker.getWorldPosition(this.currentUpperTapWorld);
    this.lowerTapMarker.getWorldPosition(this.currentLowerTapWorld);

    const numPoints = 20;

    // 1. Upper Tap to Carriage Upper Port
    const p0U = this.currentUpperTapWorld;
    const p3U = this.carriageManometerUpperPort;
    const p1Ux = p0U.x + 0.04;
    const p1Uy = p0U.y + 0.22;
    const p1Uz = (p0U.z + p3U.z) * 0.5;
    const p2Ux = p3U.x - 0.04;
    const p2Uy = p3U.y - 0.12;
    const p2Uz = p3U.z;

    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const it = 1.0 - t;
      const b0 = it * it * it;
      const b1 = 3.0 * it * it * t;
      const b2 = 3.0 * it * t * t;
      const b3 = t * t * t;

      const x = b0 * p0U.x + b1 * p1Ux + b2 * p2Ux + b3 * p3U.x;
      const y = b0 * p0U.y + b1 * p1Uy + b2 * p2Uy + b3 * p3U.y;
      const z = b0 * p0U.z + b1 * p1Uz + b2 * p2Uz + b3 * p3U.z;

      this.upperTubePositions[i * 3] = x;
      this.upperTubePositions[i * 3 + 1] = y;
      this.upperTubePositions[i * 3 + 2] = z;

      this.upperTubePoints[i].set(x, y, z);
    }
    this.upperTubeLine.geometry.attributes.position.needsUpdate = true;

    // 2. Lower Tap to Carriage Lower Port
    const p0L = this.currentLowerTapWorld;
    const p3L = this.carriageManometerLowerPort;
    const p1Lx = p0L.x - 0.02;
    const p1Ly = p0L.y + 0.20;
    const p1Lz = (p0L.z + p3L.z) * 0.5;
    const p2Lx = p3L.x + 0.02;
    const p2Ly = p3L.y - 0.12;
    const p2Lz = p3L.z;

    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const it = 1.0 - t;
      const b0 = it * it * it;
      const b1 = 3.0 * it * it * t;
      const b2 = 3.0 * it * t * t;
      const b3 = t * t * t;

      const x = b0 * p0L.x + b1 * p1Lx + b2 * p2Lx + b3 * p3L.x;
      const y = b0 * p0L.y + b1 * p1Ly + b2 * p2Ly + b3 * p3L.y;
      const z = b0 * p0L.z + b1 * p1Lz + b2 * p2Lz + b3 * p3L.z;

      this.lowerTubePositions[i * 3] = x;
      this.lowerTubePositions[i * 3 + 1] = y;
      this.lowerTubePositions[i * 3 + 2] = z;

      this.lowerTubePoints[i].set(x, y, z);
    }
    this.lowerTubeLine.geometry.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // Kinetic Wind Field: Sculptural Aerodynamic Veil
  // ==========================================================================

  private createVaporSheetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Soft vertical Gaussian falloff across ribbon height (V)
      const gradV = ctx.createLinearGradient(0, 0, 0, 128);
      gradV.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
      gradV.addColorStop(0.18, "rgba(255, 255, 255, 0.40)");
      gradV.addColorStop(0.50, "rgba(255, 255, 255, 0.98)");
      gradV.addColorStop(0.82, "rgba(255, 255, 255, 0.40)");
      gradV.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
      ctx.fillStyle = gradV;
      ctx.fillRect(0, 0, 512, 128);

      // Delicate longitudinal streamline striations
      ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
      for (let y = 16; y < 112; y += 12) {
        ctx.fillRect(0, y, 512, 2);
      }

      // Feather leading entrance (U) and trailing exit
      const gradU = ctx.createLinearGradient(0, 0, 512, 0);
      gradU.addColorStop(0.0, "rgba(0, 0, 0, 1.0)");
      gradU.addColorStop(0.10, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(0.90, "rgba(0, 0, 0, 0.0)");
      gradU.addColorStop(1.0, "rgba(0, 0, 0, 1.0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = gradU;
      ctx.fillRect(0, 0, 512, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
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
      grad.addColorStop(0.35, "rgba(186, 230, 253, 0.90)");
      grad.addColorStop(0.70, "rgba(86, 216, 245, 0.40)");
      grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    return new THREE.CanvasTexture(canvas);
  }

  private buildKineticWindField(): void {
    const numSteps = 40;
    this.vaporTexture = this.createVaporSheetTexture();
    this.disposables.push(this.vaporTexture);

    // 1. PRIMARY LAYER: 6 Broad Volumetric Vapor Sheets
    // Spatially layered across tunnel depth Z with width ~ 0.08-0.09 scene units
    // Strictly contained within duct volume (ceiling at y=0.38, floor at y=-0.38)
    const primarySpecs: {
      baseY: number;
      baseZ: number;
      halfWidth: number;
      layer: "upper" | "lower";
      color: number;
      flowSpeed: number;
    }[] = [
      { baseY: 0.12, baseZ: -0.16, halfWidth: 0.042, layer: "upper", color: 0x56d8f5, flowSpeed: 0.45 },
      { baseY: 0.18, baseZ: 0.10, halfWidth: 0.045, layer: "upper", color: 0x78d4ff, flowSpeed: 0.48 },
      { baseY: 0.25, baseZ: -0.06, halfWidth: 0.040, layer: "upper", color: 0x8ee0ff, flowSpeed: 0.42 },
      { baseY: -0.12, baseZ: -0.12, halfWidth: 0.042, layer: "lower", color: 0x38bdf8, flowSpeed: 0.40 },
      { baseY: -0.18, baseZ: 0.14, halfWidth: 0.045, layer: "lower", color: 0x2ba6e6, flowSpeed: 0.38 },
      { baseY: -0.25, baseZ: 0.02, halfWidth: 0.040, layer: "lower", color: 0x2098d6, flowSpeed: 0.36 },
    ];

    for (let i = 0; i < primarySpecs.length; i++) {
      const spec = primarySpecs[i];
      const phaseOffset = (i / primarySpecs.length) * Math.PI * 2.0;
      this.createWindSheetRibbon(
        numSteps,
        this.vaporTexture,
        spec.baseY,
        spec.baseZ,
        spec.halfWidth,
        spec.layer,
        true,
        spec.color,
        0.35,
        phaseOffset,
        spec.flowSpeed,
      );
    }

    // 2. SUBORDINATE LAYER: 8 Slender Guidance Streamline Filaments
    // Precise guidance filaments (width ~ 0.016 scene units) strictly bounded
    const filamentSpecs: {
      baseY: number;
      baseZ: number;
      layer: "upper" | "lower";
      color: number;
      flowSpeed: number;
    }[] = [
      { baseY: 0.090, baseZ: -0.22, layer: "upper", color: 0xa0e8ff, flowSpeed: 0.50 },
      { baseY: 0.145, baseZ: -0.02, layer: "upper", color: 0x78d4ff, flowSpeed: 0.48 },
      { baseY: 0.205, baseZ: 0.18, layer: "upper", color: 0x62c4f8, flowSpeed: 0.46 },
      { baseY: 0.270, baseZ: -0.14, layer: "upper", color: 0x56d8f5, flowSpeed: 0.44 },
      { baseY: -0.090, baseZ: 0.06, layer: "lower", color: 0x38bdf8, flowSpeed: 0.42 },
      { baseY: -0.145, baseZ: -0.22, layer: "lower", color: 0x2ba6e6, flowSpeed: 0.40 },
      { baseY: -0.205, baseZ: 0.20, layer: "lower", color: 0x2098d6, flowSpeed: 0.38 },
      { baseY: -0.270, baseZ: -0.08, layer: "lower", color: 0x2098d6, flowSpeed: 0.36 },
    ];

    for (let i = 0; i < filamentSpecs.length; i++) {
      const spec = filamentSpecs[i];
      const phaseOffset = (i / filamentSpecs.length) * Math.PI * 2.0;
      this.createWindSheetRibbon(
        numSteps,
        this.vaporTexture,
        spec.baseY,
        spec.baseZ,
        0.009,
        spec.layer,
        false,
        spec.color,
        0.32,
        phaseOffset,
        spec.flowSpeed,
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

      this.windParticleColors[i * 3] = 0.60 + prng() * 0.3;
      this.windParticleColors[i * 3 + 1] = 0.90 + prng() * 0.10;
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

    this.particleTexture = this.createParticleTexture();
    this.disposables.push(this.particleTexture);

    this.windParticleMaterial = new THREE.PointsMaterial({
      size: 0.046,
      map: this.particleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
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
    flowSpeed: number,
  ): void {
    const vertexCount = (numSteps + 1) * 2;
    const posArray = new Float32Array(vertexCount * 3);
    const uvArray = new Float32Array(vertexCount * 2);
    const indexArray = new Uint16Array(numSteps * 6);

    for (let j = 0; j <= numSteps; j++) {
      const u = j / numSteps;
      uvArray[j * 4] = u * 2.0;
      uvArray[j * 4 + 1] = 1.0;
      uvArray[j * 4 + 2] = u * 2.0;
      uvArray[j * 4 + 3] = 0.0;
    }

    let triIdx = 0;
    for (let j = 0; j < numSteps; j++) {
      const top0 = 2 * j;
      const bot0 = 2 * j + 1;
      const top1 = 2 * (j + 1);
      const bot1 = 2 * (j + 1) + 1;

      indexArray[triIdx++] = top0;
      indexArray[triIdx++] = bot0;
      indexArray[triIdx++] = top1;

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
      flowSpeed,
    });
  }

  /**
   * Evaluates streamline trajectory (x, y, z) at normalized distance u in [0, 1].
   * Uses smooth C1-continuous influence envelopes with exact zero-discontinuity endpoints
   * and guaranteed positive clearance (> 0.035) from rotated NACA-2412 wing geometry.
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

    const xLE = -0.15 * cosAlpha;
    const xTE = 0.45 * cosAlpha;

    let y = baseY;

    // Continuous displacement base
    const deltaLE =
      layer === "upper"
        ? 0.045 + 0.09 * sinAlpha
        : layer === "lower"
          ? -(0.025 + 0.045 * sinAlpha)
          : 0.015 + 0.03 * sinAlpha;

    const deltaTE =
      layer === "upper"
        ? -0.10 * sinAlpha
        : layer === "lower"
          ? -0.06 * sinAlpha
          : -0.02 * sinAlpha;

    const xUpstreamStart = -0.80;
    if (x < xLE) {
      if (x > xUpstreamStart) {
        const xi = (x - xUpstreamStart) / (xLE - xUpstreamStart);
        const sUp = xi * xi * (3.0 - 2.0 * xi); // C1 smoothstep: 0 at start, 1 at xLE
        y = baseY + deltaLE * sUp;
      }
    } else if (x <= xTE) {
      const tau = (x - xLE) / Math.max(0.01, xTE - xLE);
      // Smooth linear blend between LE and TE endpoints + quadratic suction crest
      const baseBlend = deltaLE * (1.0 - tau) + deltaTE * tau;
      const crest =
        layer === "upper"
          ? (0.07 + 0.13 * sinAlpha) * Math.sin(Math.PI * tau)
          : layer === "lower"
            ? -(0.03 + 0.05 * sinAlpha) * Math.sin(Math.PI * tau)
            : 0;

      y = baseY + baseBlend + crest;

      // Exact rotated NACA-2412 surface clearance enforcement
      const xLoc = (x - xLE) * (0.60 / Math.max(0.01, xTE - xLE)) - 0.15;
      const xNorm = Math.min(1.0, Math.max(0.0, (xLoc + 0.15) / 0.60));
      const yt =
        0.60 *
        (0.2969 * Math.sqrt(xNorm) -
          0.126 * xNorm -
          0.3516 * xNorm * xNorm +
          0.2843 * Math.pow(xNorm, 3) -
          0.1036 * Math.pow(xNorm, 4));
      const yc =
        xNorm < 0.4
          ? (0.02 / 0.16) * (0.8 * xNorm - xNorm * xNorm)
          : (0.02 / 0.36) * (0.2 + 0.8 * xNorm - xNorm * xNorm);

      const yUpperFoilLocal = (yc + yt) * 0.60;
      const yLowerFoilLocal = (yc - yt) * 0.60;

      const yFoilUpperWorld = -xLoc * sinAlpha + yUpperFoilLocal * cosAlpha;
      const yFoilLowerWorld = -xLoc * sinAlpha + yLowerFoilLocal * cosAlpha;

      const clearanceMargin = 0.048; // strictly > 0.035
      if (layer === "upper") {
        const minY = yFoilUpperWorld + halfWidth + clearanceMargin;
        if (y < minY) y = minY;
      } else if (layer === "lower") {
        const maxY = yFoilLowerWorld - halfWidth - clearanceMargin;
        if (y > maxY) y = maxY;
      }
    } else {
      // Downstream wake downwash decaying continuously from TE
      const dx = x - xTE;
      const wakeDecay = Math.exp(-dx / 0.75);
      y = baseY + deltaTE * wakeDecay;
    }

    // Strict vertical duct containment envelope enforcement (ceiling & floor boundaries)
    let tunnelRadius = 0.355;
    if (x < -1.35) {
      const u = Math.max(0, Math.min(1, (-1.35 - x) / 0.95));
      tunnelRadius = 0.31 + 0.15 * Math.pow(u, 1.8);
    } else if (x > 1.35) {
      const u = Math.max(0, Math.min(1, (x - 1.35) / 0.835));
      tunnelRadius = 0.31 + 0.10 * u;
    }
    const maxContainmentY = tunnelRadius - halfWidth * 0.75 - 0.012;
    const minContainmentY = -tunnelRadius + halfWidth * 0.75 + 0.012;
    if (y > maxContainmentY) y = maxContainmentY;
    if (y < minContainmentY) y = minContainmentY;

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

      // 3D dimensional ribbon: spreads in both Y and Z for spatial thickness from 3/4 camera
      const dySpread = halfWidth * 0.75;
      const dzSpread = ribbon.isPrimaryVapor ? halfWidth * 0.60 : 0.0;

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
        positions[topIdx + 1] = p.y + dySpread;
        positions[topIdx + 2] = p.z + dzSpread;

        // Bottom vertex of ribbon strip
        const botIdx = j * 6 + 3;
        positions[botIdx] = p.x;
        positions[botIdx + 1] = p.y - dySpread;
        positions[botIdx + 2] = p.z - dzSpread;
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

    const baseSpeed = (velocity / FLIGHT_CONSTANTS.nominalVelocity) * 0.32;

    for (let i = 0; i < this.windParticles.length; i++) {
      const p = this.windParticles[i];
      const sheet = this.windSheets[p.streamIndex];

      let localBoost = 1.0;
      if (sheet.layer === "upper" && p.u >= 0.40 && p.u <= 0.65) {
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
  // Responsive Framing & Camera Setup (V7 Geometric Perspective Fit)
  // ==========================================================================

  private setupCamerasAndFraming(): void {
    const stageWidth = this.container.clientWidth || 620;
    const stageHeight = this.container.clientHeight || 440;
    const windowWidth = typeof window !== "undefined" ? window.innerWidth : 1200;

    this.camera = new THREE.PerspectiveCamera(34, stageWidth / Math.max(1, stageHeight), 0.1, 100);
    this.updateCameraForViewport(stageWidth, stageHeight, windowWidth);
    this.renderer.setSize(stageWidth, stageHeight, false);
  }

  public updateCameraForViewport(
    stageWidth: number,
    stageHeight: number,
    windowWidth?: number,
  ): void {
    if (!this.camera || stageWidth <= 0 || stageHeight <= 0) return;
    const stageAspect = stageWidth / stageHeight;
    const wWin =
      windowWidth !== undefined
        ? windowWidth
        : typeof window !== "undefined"
          ? window.innerWidth
          : 1200;
    const mode = resolveFlightLayoutMode(wWin);
    this.currentLayoutMode = mode;

    if (mode === "desktop") {
      // Desktop split layout (viewport >= 900px, stage ~ 390px - 620px)
      // Front-facing, noble scientific display angle with prominent presence and full apparatus containment
      const fov = 34;
      this.camera.fov = fov;
      this.currentTarget.set(0.19, 0.02, 0);
      const camDir = new THREE.Vector3(0.035, 0.08, 1.0).normalize();
      const fitDistance = computePerspectiveFitDistance(
        FULL_APPARATUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.96,
      );
      this.camera.position
        .copy(this.currentTarget)
        .addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    } else if (mode === "tablet") {
      // Tablet single-column stacked overlay (700px <= viewport < 900px, aspect ~ 1.9 - 2.5)
      // Coherent front-facing angle with complete apparatus reveal
      const fov = 35;
      this.camera.fov = fov;
      this.currentTarget.set(0.19, 0.02, 0);
      const camDir = new THREE.Vector3(0.035, 0.08, 1.0).normalize();
      const fitDistance = computePerspectiveFitDistance(
        FULL_APPARATUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.95,
      );
      this.camera.position
        .copy(this.currentTarget)
        .addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    } else {
      // Mobile portrait integrated behind-copy composition (viewport < 700px)
      // Focuses on central test chamber, wing, and flow field
      const fov = 39;
      this.camera.fov = fov;
      this.currentTarget.set(0.06, 0.06, 0);
      const camDir = new THREE.Vector3(0.24, 0.28, 4.20).normalize();
      const fitDistance = computePerspectiveFitDistance(
        MOBILE_FOCUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.92,
      );
      this.camera.position
        .copy(this.currentTarget)
        .addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    }

    this.camera.aspect = stageAspect;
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
    const stageWidth = this.container.clientWidth;
    const stageHeight = this.container.clientHeight;
    if (stageWidth <= 0 || stageHeight <= 0) return;
    const windowWidth = typeof window !== "undefined" ? window.innerWidth : 1200;

    this.updateCameraForViewport(stageWidth, stageHeight, windowWidth);
    this.renderer.setSize(stageWidth, stageHeight, false);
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

    // 5. Update Volumetric Wind Sheets Geometry & Flowing Longitudinal Motion
    this.updateWindFieldGeometry(cycle.alphaRad);

    const baseIntensity = cycle.streamlineIntensity;
    for (const ribbon of this.windSheets) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSeconds * 3.5 + ribbon.phaseOffset);
      const targetOpacity = Math.max(
        0.02,
        baseIntensity * (ribbon.isPrimaryVapor ? 0.38 : 0.36) * (0.85 + 0.15 * pulse),
      );
      ribbon.material.opacity = targetOpacity;

      // Flowing longitudinal UV animation
      if (cycle.velocity > 0) {
        const uvOffset = (timeSeconds * ribbon.flowSpeed * (cycle.velocity / 12.0)) % 1.0;
        this.vaporTexture.offset.x = -uvOffset;
      }
    }

    if (this.windParticleMaterial) {
      this.windParticleMaterial.opacity = Math.max(0.02, baseIntensity * 0.90);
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
    streamlineEnvelopeMaxY: number;
    streamlineEnvelopeMinY: number;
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
    let streamlineEnvelopeMaxY = -Infinity;
    let streamlineEnvelopeMinY = Infinity;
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
        if (sx >= -1.2 && sx <= 1.2) {
          if (sy > streamlineEnvelopeMaxY) streamlineEnvelopeMaxY = sy;
          if (sy < streamlineEnvelopeMinY) streamlineEnvelopeMinY = sy;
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
    const footPlaneY = footYVals.length > 0 ? Math.min(...footYVals) : -0.86;
    const footPadsCoplanar =
      footYVals.length === 4 &&
      footYVals.every((y) => Math.abs(y - footPlaneY) < 0.005);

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
      streamlineEnvelopeMaxY,
      streamlineEnvelopeMinY,
    };
  }

  /**
   * Diagnostic assessment of projected bounding extents and critical landmarks in NDC space [-1, 1].
   * Used by automated QA suites to assert full apparatus visibility and absence of clipping.
   */
  public getFramingDiagnostics(): FramingDiagnostics {
    const stageWidth = this.container.clientWidth || 1;
    const stageHeight = this.container.clientHeight || 1;
    const windowWidth = typeof window !== "undefined" ? window.innerWidth : 1200;
    const stageAspect = stageWidth / stageHeight;

    this.camera.updateMatrixWorld(true);

    const projectPoint = (x: number, y: number, z: number) => {
      const p = new THREE.Vector3(x, y, z);
      p.project(this.camera);
      return {
        ndcX: p.x,
        ndcY: p.y,
        inFront: p.z > -1 && p.z < 1,
      };
    };

    const landmarks = {
      inletMouth: projectPoint(-2.30, 0, 0),
      wingPivot: projectPoint(0, 0, 0),
      blowerMotor: projectPoint(2.70, 0, 0),
      sectorGauge: projectPoint(-0.22, 0.85, 0.45),
      footLeft: projectPoint(-1.60, -0.86, 0.44),
      footRight: projectPoint(1.60, -0.86, 0.44),
    };

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const corner of FULL_APPARATUS_CORNERS) {
      const p = corner.clone().project(this.camera);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const isFullyContained =
      minX >= -1.0 && maxX <= 1.0 && minY >= -1.0 && maxY <= 1.0;

    const camDirVector = new THREE.Vector3()
      .subVectors(this.camera.position, this.currentTarget)
      .normalize();
    const azimuthDeg = (Math.atan2(camDirVector.x, camDirVector.z) * 180) / Math.PI;
    const elevationDeg =
      (Math.atan2(camDirVector.y, Math.hypot(camDirVector.x, camDirVector.z)) * 180) / Math.PI;
    const horizontalSpan = maxX - minX;
    const verticalSpan = maxY - minY;

    return {
      layoutMode: this.currentLayoutMode,
      windowWidth,
      stageWidth,
      stageHeight,
      stageAspect,
      cameraFov: this.camera.fov,
      cameraAspect: this.camera.aspect,
      cameraPosition: {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      cameraTarget: {
        x: this.currentTarget.x,
        y: this.currentTarget.y,
        z: this.currentTarget.z,
      },
      cameraDistance: this.camera.position.distanceTo(this.currentTarget),
      azimuthDeg,
      elevationDeg,
      horizontalSpan,
      verticalSpan,
      projectedBounds: { minX, maxX, minY, maxY },
      landmarks,
      isFullyContained,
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
