/**
 * Physics Laboratory 2 (lab-physics-2) 3D Scientific Visualization
 * Master Plan Pass (v2) — Faraday and Lenz Electromagnetic Induction Hero
 *
 * Featured Experiment: Faraday & Lenz Electromagnetic Induction (قانون فاراده و قانون لنز)
 *
 * Grounded in Canonical Resource Catalog:
 * - "گزارشکار قانون فاراده و قانون لنز" (file_3ba283af2caf69d5)
 * - Academic Reference: OpenStax University Physics Vol 2, §13.1 Faraday's Law
 * - Pedagogical standard university induction demonstration:
 *   Continuous copper helical solenoid with open annular flanges and hollow bore,
 *   translating permanent bar magnet on precision linear guide rails,
 *   center-zero analog galvanometer with calibrated ±30 µA scale,
 *   twin draped leads routed clear of the dial face,
 *   and physics-derived signed EMF response following Lenz's law.
 *
 * Core Scientific Physics:
 * - Solenoid axial flux linkage model: Lambda(x) = Lambda0 * [1 + (x/a)^2]^(-3/2)
 * - Analytic spatial derivative: dLambda/dx = -(3 * Lambda0 * x / a^2) * [1 + (x/a)^2]^(-5/2)
 * - Faraday's Law & Lenz's Law: emf(t) = -dLambda/dt = -(dLambda/dx) * (dx/dt)
 * - Induced current: I(t) = emf(t) / R (closed circuit loop)
 * - Center-zero galvanometer deflection: calibrated to ±30 µA full scale
 *
 * Invariants:
 * - Stationary magnet (v = 0) => emf = 0, needle at center zero (even inside coil)
 * - Moving magnet => signed needle deflection opposing flux change
 * - Withdrawal reverses sign relative to approach
 * - Doubling velocity at same pose doubles emf
 * - Real annular flanges with unobstructed bore passage along X axis
 * - Non-intersecting helical copper turns (pitch > wire diameter + clearance)
 * - Carriage sleeves fully supported on guide rails across entire 16s cycle
 * - Leads routed below/clear of meter dial face
 * - Direct electrical connection from winding ends to binding posts
 * - Coplanar leveling feet with zero hardware protruding below ground plane
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Physical Equations
// ============================================================================

export interface InductionConstants {
  lambda0: number; // Peak flux linkage constant (Weber-turns)
  couplingScaleA: number; // Axial coupling length scale (meters / scene units)
  circuitResistanceOhms: number; // Coil + leads + meter resistance (Ohms)
  thetaMaxDeg: number; // Maximum meter needle deflection angle (degrees)
  dialEndAngleDeg: number; // End scale tick deflection angle on dial (degrees)
  degreesPerMicroAmp: number; // Scale calibration constant (deg / µA)
  emfScaleVolts: number; // Characteristic EMF scale (Volts)
  fullScaleCurrentMicroAmps: number; // Printed meter full scale rating (µA)
  boreRadius: number; // Coil internal bore clear radius
  windingOuterRadius: number; // Outer radius of helical copper turns
  wireRadius: number; // Radius of copper winding wire
  numTurns: number; // Number of turns in continuous helix
  windingLength: number; // Length of winding span along X
  magnetRadius: number; // Bar magnet cross-sectional profile radius
  magnetLength: number; // Length of permanent bar magnet
  isIllustrativeDemo: boolean;
  referenceManual: string;
}

export const INDUCTION_CONSTANTS: InductionConstants = {
  // Peak flux linkage Lambda0 = 4.0e-4 Wb-turns:
  // With R = 10.0 Ohms, yields peak induced current of ~23.7 µA during kinematic translation,
  // matching the printed galvanometer dial scale of ±30 µA with ~80% full-scale deflection (±28.4°)!
  lambda0: 4.0e-4, // 0.40 milliWeber-turns
  couplingScaleA: 0.65, // meters characteristic width of coil-magnet coupling
  circuitResistanceOhms: 10.0, // Ohms total loop resistance
  dialEndAngleDeg: 36.0, // degrees angular needle deflection at ±30 µA full scale (1.2° per µA)
  thetaMaxDeg: 38.0, // degrees maximum angular needle deflection (with asymptotic saturation beyond ±30 µA)
  degreesPerMicroAmp: 1.2, // 36.0° / 30.0 µA = 1.2° per µA
  emfScaleVolts: 3.0e-4, // Volts scale factor (300 µV corresponds to 30.0 µA at R = 10.0 Ω)
  fullScaleCurrentMicroAmps: 30.0, // ±30 µA full scale printed on dial
  boreRadius: 0.28, // scene units
  windingOuterRadius: 0.38, // scene units
  wireRadius: 0.016, // scene units (diameter = 0.032, pitch = 0.78/18 = 0.0433 > 0.032)
  numTurns: 18, // 18 continuous helical turns
  windingLength: 0.78, // scene units
  magnetRadius: 0.14, // scene units (guarantees radial clearance > 0.13 inside bore)
  magnetLength: 0.90, // scene units
  isIllustrativeDemo: true,
  referenceManual: "گزارشکار قانون فاراده و قانون لنز (دانشکده فیزیک)",
};

/**
 * Evaluates smooth axial flux linkage Lambda(x) in Weber-turns.
 * x is the relative axial position (magnet center relative to coil center).
 */
export function computeFluxLinkage(
  x: number,
  lambda0 = INDUCTION_CONSTANTS.lambda0,
  a = INDUCTION_CONSTANTS.couplingScaleA,
): number {
  if (!Number.isFinite(x) || !Number.isFinite(lambda0) || !Number.isFinite(a) || a <= 0) {
    return 0;
  }
  const ratio = x / a;
  return lambda0 * Math.pow(1 + ratio * ratio, -1.5);
}

/**
 * Evaluates spatial derivative dLambda/dx in Weber-turns/meter.
 */
export function computeFluxDerivative(
  x: number,
  lambda0 = INDUCTION_CONSTANTS.lambda0,
  a = INDUCTION_CONSTANTS.couplingScaleA,
): number {
  if (!Number.isFinite(x) || !Number.isFinite(lambda0) || !Number.isFinite(a) || a <= 0) {
    return 0;
  }
  const a2 = a * a;
  const ratio = x / a;
  return -((3.0 * lambda0 * x) / a2) * Math.pow(1 + ratio * ratio, -2.5);
}

/**
 * Computes instantaneous induced EMF according to Faraday's law:
 * emf = -dLambda/dt = -(dLambda/dx) * (dx/dt)
 */
export function computeEmf(
  x: number,
  v: number,
  lambda0 = INDUCTION_CONSTANTS.lambda0,
  a = INDUCTION_CONSTANTS.couplingScaleA,
): number {
  if (!Number.isFinite(v) || v === 0) return 0;
  const dLambdaDx = computeFluxDerivative(x, lambda0, a);
  return -dLambdaDx * v;
}

/**
 * Computes induced current I = emf / R in Amperes.
 */
export function computeCurrent(
  emf: number,
  resistance = INDUCTION_CONSTANTS.circuitResistanceOhms,
): number {
  if (!Number.isFinite(emf) || !Number.isFinite(resistance) || resistance <= 0) {
    return 0;
  }
  return emf / resistance;
}

/**
 * Maps induced EMF / current to center-zero galvanometer needle deflection angle in radians and degrees.
 * Calibrated to ±30 µA full scale printed on dial (±36° deflection, 1.2° per µA):
 * - Linear calibration within rated scale: angleDeg = I_uA * 1.2°
 * - Smooth asymptotic saturation beyond ±30 µA preventing needle collision.
 */
export function computeGalvanometerAngle(
  emf: number,
  resistance = INDUCTION_CONSTANTS.circuitResistanceOhms,
  fullScaleUa = INDUCTION_CONSTANTS.fullScaleCurrentMicroAmps,
  dialEndDeg = INDUCTION_CONSTANTS.dialEndAngleDeg,
): { rad: number; deg: number } {
  if (!Number.isFinite(emf) || emf === 0 || !Number.isFinite(resistance) || resistance <= 0) {
    return { rad: 0, deg: 0 };
  }
  const currentAmperes = emf / resistance;
  const currentMicroAmps = currentAmperes * 1e6;
  const degPerUa = dialEndDeg / fullScaleUa; // 36.0 / 30.0 = 1.2 deg / µA

  let deg = 0;
  const absI = Math.abs(currentMicroAmps);
  const sign = Math.sign(currentMicroAmps);

  if (absI <= fullScaleUa) {
    // Strictly linear within rated scale: exactly matches printed dial tick marks!
    deg = sign * absI * degPerUa;
  } else {
    // Smooth asymptotic saturation beyond full scale (+2° margin up to ±38°)
    const overCurrent = absI - fullScaleUa;
    deg = sign * (dialEndDeg + 2.0 * Math.tanh(overCurrent / 5.0));
  }

  const rad = (deg * Math.PI) / 180.0;
  return { rad, deg };
}

// ============================================================================
// 2. Deterministic Scientific Induction Cycle Sampler
// ============================================================================

export type InductionPhase =
  | "rest_initial"
  | "approach"
  | "hold_inside"
  | "withdraw"
  | "rest_cycle_end";

export interface InductionCycleSample {
  timeSeconds: number;
  phase: InductionPhase;
  magnetX: number; // Magnet axial position in scene units
  magnetV: number; // Magnet velocity in scene units/s
  fluxLinkage: number; // Lambda in Wb-turns
  dFluxLinkageDt: number; // dLambda/dt in Wb/s
  emf: number; // emf in Volts
  current: number; // current in Amperes
  needleAngleDeg: number; // signed galvanometer needle deflection (degrees)
  needleAngleRad: number; // signed galvanometer needle deflection (radians)
  fieldVisualIntensity: number; // static field representation brightness (0 to 1)
  inducedGlowIntensity: number; // dynamic induced response brightness (0 to 1)
}

/**
 * Evaluates the complete deterministic Faraday-Lenz cycle at an arbitrary time timestamp.
 * Total period = 16.0 seconds.
 *
 * Phase Schedule:
 * - 0.0s to 2.0s  (duration 2.0s): rest_initial (X = -1.25, v = 0, needle = 0)
 * - 2.0s to 6.0s  (duration 4.0s): approach (X moves -1.25 -> -0.10, v > 0, needle < 0)
 * - 6.0s to 9.0s  (duration 3.0s): hold_inside (X = -0.10, v = 0, needle = 0)
 * - 9.0s to 13.0s (duration 4.0s): withdraw (X moves -0.10 -> -1.25, v < 0, needle > 0)
 * - 13.0s to 16.0s (duration 3.0s): rest_cycle_end (X = -1.25, v = 0, needle = 0)
 */
export function sampleInductionCycle(
  timeSeconds: number,
  polarityMultiplier = 1.0,
): InductionCycleSample {
  const period = 16.0;
  const rawTime = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  const t = ((rawTime % period) + period) % period;

  // xOutside = -1.25 scene units:
  // Magnet front pole is at -1.25 + 0.45 = -0.80 (0.42m clear separation from left coil collar at -0.38)
  // Carriage sleeves centered at local X = -0.45 are at world X = -1.70 (span [-1.78, -1.62]),
  // fully supported on the guide rails [-1.90, -0.40] with 0.12m margin!
  const xOutside = -1.25;
  const xInside = -0.10;
  const deltaX = xInside - xOutside; // 1.15

  let phase: InductionPhase = "rest_initial";
  let x = xOutside;
  let v = 0;

  if (t < 2.0) {
    phase = "rest_initial";
    x = xOutside;
    v = 0;
  } else if (t < 6.0) {
    phase = "approach";
    const duration = 4.0;
    const u = (t - 2.0) / duration; // 0 to 1
    // Smooth C2 polynomial easing: s(u) = 10u^3 - 15u^4 + 6u^5
    const s = 10 * u * u * u - 15 * u * u * u * u + 6 * u * u * u * u * u;
    // Derivative: s'(u) = 30u^2 - 60u^3 + 30u^4 = 30u^2(1 - u)^2
    const dsDu = 30 * u * u * (1 - u) * (1 - u);
    x = xOutside + deltaX * s;
    v = (deltaX * dsDu) / duration;
  } else if (t < 9.0) {
    phase = "hold_inside";
    x = xInside;
    v = 0;
  } else if (t < 13.0) {
    phase = "withdraw";
    const duration = 4.0;
    const u = (t - 9.0) / duration;
    const s = 10 * u * u * u - 15 * u * u * u * u + 6 * u * u * u * u * u;
    const dsDu = 30 * u * u * (1 - u) * (1 - u);
    x = xInside - deltaX * s;
    v = -(deltaX * dsDu) / duration;
  } else {
    phase = "rest_cycle_end";
    x = xOutside;
    v = 0;
  }

  const effectiveLambda0 = INDUCTION_CONSTANTS.lambda0 * polarityMultiplier;
  const fluxLinkage = computeFluxLinkage(x, effectiveLambda0);
  const dLambdaDx = computeFluxDerivative(x, effectiveLambda0);
  const dFluxLinkageDt = dLambdaDx * v;
  const emf = -dFluxLinkageDt;
  const current = computeCurrent(emf);
  const { rad: needleAngleRad, deg: needleAngleDeg } = computeGalvanometerAngle(emf);

  // Field visual cues:
  // Static magnetic field around bar magnet is always present (0.65 base)
  const fieldVisualIntensity = 0.65;
  // Induced visual response (current highlights along copper winding) scales with absolute EMF
  const inducedGlowIntensity = Math.min(1.0, Math.abs(emf) / INDUCTION_CONSTANTS.emfScaleVolts);

  return {
    timeSeconds: t,
    phase,
    magnetX: x,
    magnetV: v,
    fluxLinkage,
    dFluxLinkageDt,
    emf,
    current,
    needleAngleDeg,
    needleAngleRad,
    fieldVisualIntensity,
    inducedGlowIntensity,
  };
}

// ============================================================================
// 3. Responsive Framing & Camera Mode Resolution
// ============================================================================

export type Physics2LayoutMode = "desktop" | "tablet" | "mobile";

/**
 * Resolves layout mode strictly from window/viewport width to match CSS breakpoints:
 * - >= 900px: desktop split layout
 * - 700px - 899px: tablet overlay mode
 * - < 700px: mobile portrait integrated mode
 */
export function resolvePhysics2LayoutMode(windowWidth?: number): Physics2LayoutMode {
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
 * Physical bounds points of the complete induction apparatus.
 * Includes swept motion bounds:
 * - Guide rails left end and stanchion (X = -1.90)
 * - Retracted magnet carriage rear (X = -1.78)
 * - Magnet front pole at insertion inside coil (X = +0.35)
 * - Plinth leveling feet contacts on tabletop plane (Y = -0.60)
 * - Plinth corners front/rear (Z = +/-0.48)
 * - Solenoid top terminals (Y = +0.50)
 * - Solenoid outer flange perimeter (Y = +/-0.44, Z = +/-0.44)
 * - Galvanometer right bezel edge (X = +1.55)
 * - Galvanometer dial top crown (Y = +0.48, Z = 0.22)
 */
export const FULL_APPARATUS_CORNERS: THREE.Vector3[] = [
  new THREE.Vector3(-1.90, -0.22, 0.0), // Left rail end / stanchion
  new THREE.Vector3(-1.78, -0.22, 0.10), // Retracted carriage sleeve
  new THREE.Vector3(-1.75, -0.60, 0.38), // Left front foot
  new THREE.Vector3(-1.75, -0.60, -0.38), // Left rear foot
  new THREE.Vector3(1.45, -0.60, 0.38), // Right front foot
  new THREE.Vector3(1.45, -0.60, -0.38), // Right rear foot
  new THREE.Vector3(1.55, -0.05, 0.18), // Galvanometer right edge
  new THREE.Vector3(1.15, 0.48, 0.22), // Galvanometer crown
  new THREE.Vector3(0.05, 0.50, 0.16), // Coil top terminals
  new THREE.Vector3(0.05, -0.44, 0.44), // Coil front collar
  new THREE.Vector3(0.05, -0.44, -0.44), // Coil rear collar
  new THREE.Vector3(0.35, 0.0, 0.0), // Magnet front pole at max insertion
];

/**
 * Mobile focus landmarks ensuring the central coil, magnet entering bore,
 * and complete center-zero meter silhouette (including outer rim) are positioned
 * comfortably in the mobile visual focus zone.
 */
export const MOBILE_FOCUS_CORNERS: THREE.Vector3[] = [
  new THREE.Vector3(-0.78, 0.0, 0.0), // Magnet entry context
  new THREE.Vector3(-0.35, 0.0, 0.0), // Solenoid left collar
  new THREE.Vector3(0.05, 0.0, 0.0), // Solenoid center bore
  new THREE.Vector3(0.45, 0.0, 0.0), // Solenoid right collar
  new THREE.Vector3(0.05, 0.48, 0.16), // Solenoid top terminals
  new THREE.Vector3(0.05, -0.48, 0.0), // Base under coil
  new THREE.Vector3(1.15, -0.05, 0.18), // Galvanometer center
  new THREE.Vector3(1.58, -0.05, 0.22), // Galvanometer right rim
  new THREE.Vector3(1.15, 0.39, 0.20), // Galvanometer top rim
  new THREE.Vector3(1.15, -0.49, 0.20), // Galvanometer bottom rim
];

/**
 * Computes exact perspective camera distance required to contain a set of 3D landmarks
 * inside normalized device coordinates [-1, 1], considering stage aspect and vertical FOV.
 *
 * Mathematical Derivation:
 * With camera positioned at `target + D * normDir`, where `normDir` is a unit vector from target
 * toward the camera, a world point `P` has vector from target `rel = P - target`.
 * The depth of point `P` along the camera optical axis (-normDir) is:
 *   depth = (target + D * normDir - P) . normDir = D - rel . normDir.
 * For the projected coordinate to fit within safetyMargin:
 *   |xCam| / depth <= tan(halfFovX) * safetyMargin
 *   D - rel . normDir >= |xCam| / (tan(halfFovX) * safetyMargin)
 *   D >= |xCam| / (tan(halfFovX) * safetyMargin) + rel . normDir.
 * Note the POSITIVE sign: forward points (closer to camera, rel . normDir > 0) require a LARGER
 * camera distance D to preserve margin.
 */
export function computePerspectiveFitDistance(
  points: THREE.Vector3[],
  target: THREE.Vector3,
  cameraDirection: THREE.Vector3,
  aspectRatio: number,
  fovVerticalDeg: number,
  safetyMargin = 0.94,
): number {
  const normDir = cameraDirection.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(normDir, up).normalize();
  const camUp = new THREE.Vector3().crossVectors(right, normDir).normalize();

  const halfFovY = (fovVerticalDeg * 0.5 * Math.PI) / 180.0;
  const tanHalfY = Math.tan(halfFovY);
  const tanHalfX = tanHalfY * aspectRatio;

  let requiredD = 2.0;

  for (const pt of points) {
    const rel = new THREE.Vector3().subVectors(pt, target);
    const forwardDepthOffset = rel.dot(normDir);
    const xCam = rel.dot(right);
    const yCam = rel.dot(camUp);

    const dForX = Math.abs(xCam) / (tanHalfX * safetyMargin) + forwardDepthOffset;
    const dForY = Math.abs(yCam) / (tanHalfY * safetyMargin) + forwardDepthOffset;
    const dPoint = Math.max(dForX, dForY);

    if (dPoint > requiredD) {
      requiredD = dPoint;
    }
  }

  return Math.max(2.2, requiredD);
}

export interface FramingDiagnostics {
  layoutMode: Physics2LayoutMode;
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
    coilCenter: { ndcX: number; ndcY: number; inFront: boolean };
    magnetFront: { ndcX: number; ndcY: number; inFront: boolean };
    magnetRear: { ndcX: number; ndcY: number; inFront: boolean };
    galvanometerCenter: { ndcX: number; ndcY: number; inFront: boolean };
    footLeft: { ndcX: number; ndcY: number; inFront: boolean };
    footRight: { ndcX: number; ndcY: number; inFront: boolean };
  };
  projectedMeterRim: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    centerNDC: { ndcX: number; ndcY: number };
    allInFront: boolean;
  };
  projectedCoilSilhouette: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    allInFront: boolean;
  };
  isFullyContained: boolean;
}

// ============================================================================
// 4. Procedural Dial Texture Generator (Center-Zero Galvanometer)
// ============================================================================

export function createGalvanometerDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Exact concentric center for texture and 3D needle pivot
  const cx = 512;
  const cy = 512;
  const radius = 480;

  // Background face: deep technical slate / obsidian laboratory dial (matches Physics Lab 3 aesthetic)
  const bgGrad = ctx.createRadialGradient(cx, cy, 60, cx, cy, radius);
  bgGrad.addColorStop(0, "#101622");
  bgGrad.addColorStop(0.75, "#0d131d");
  bgGrad.addColorStop(1, "#080c14");
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle outer hairline
  ctx.strokeStyle = "rgba(86, 216, 245, 0.22)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Concentric technical guidance ring
  ctx.strokeStyle = "#223044";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 420, 0, Math.PI * 2);
  ctx.stroke();

  // Primary scale arc: spans -42° to +42° from top vertical
  const arcRadius = 350;
  ctx.strokeStyle = "#33465e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  // Angles in Canvas radians (top vertical is -PI/2)
  const startAngle = -Math.PI / 2 - (42 * Math.PI) / 180;
  const endAngle = -Math.PI / 2 + (42 * Math.PI) / 180;
  ctx.arc(cx, cy, arcRadius, startAngle, endAngle);
  ctx.stroke();

  // Graduation marks: from -30 to +30 units (each 10 units is a numbered major tick, 5 units medium)
  const maxUnits = INDUCTION_CONSTANTS.fullScaleCurrentMicroAmps; // 30
  const degPerUnit = INDUCTION_CONSTANTS.degreesPerMicroAmp; // 1.2
  for (let u = -maxUnits; u <= maxUnits; u += 2.5) {
    const isMajor = Math.abs(u % 10) < 0.1;
    const isMedium = Math.abs(u % 5) < 0.1 && !isMajor;
    const tickLen = isMajor ? 36 : isMedium ? 22 : 14;
    const tickWidth = isMajor ? 4.5 : isMedium ? 3.0 : 1.8;

    // Angle relative to vertical: u * 1.2 degrees
    const angleRad = -Math.PI / 2 + (u * degPerUnit * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    const x1 = cx + (arcRadius - tickLen) * cosA;
    const y1 = cy + (arcRadius - tickLen) * sinA;
    const x2 = cx + arcRadius * cosA;
    const y2 = cy + arcRadius * sinA;

    ctx.strokeStyle = isMajor ? (u === 0 ? "#56d8f5" : "#f0f4fa") : isMedium ? "#8fa4bd" : "#556d88";
    ctx.lineWidth = tickWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (isMajor) {
      // Tick label
      const textRadius = arcRadius - tickLen - 28;
      const tx = cx + textRadius * cosA;
      const ty = cy + textRadius * sinA;

      ctx.fillStyle = u === 0 ? "#56d8f5" : "#e2eafd";
      ctx.font = u === 0 ? "bold 32px sans-serif" : "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelText = u === 0 ? "0" : (u > 0 ? `+${u}` : `${u}`);
      ctx.fillText(labelText, tx, ty);
    }
  }

  // Dial text inscriptions (inverted light-on-dark typography)
  ctx.fillStyle = "#c8d6eb";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("گالوانومتر صفرـمرکز", cx, cy - 125);

  ctx.fillStyle = "#56d8f5";
  ctx.font = "600 20px sans-serif";
  ctx.fillText("GALVANOMETER ±30 µA", cx, cy - 92);

  ctx.fillStyle = "#64748b";
  ctx.font = "16px sans-serif";
  ctx.fillText("R = 10 Ω • LENZ DAMPED", cx, cy + 125);

  // Center zero pivot indicator accent (dark slate and cyan dot)
  ctx.fillStyle = "#182232";
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#33465e";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#56d8f5";
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// ============================================================================
// 5. Physics2InductionScene Class Implementation
// ============================================================================

export class Physics2InductionScene implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private currentLayoutMode: Physics2LayoutMode = "desktop";
  private state: CourseVisualState = "loading";

  // Hierarchy Groups
  public apparatusRoot: THREE.Group;
  public lightingGroup: THREE.Group;
  public baseGroup: THREE.Group;
  public coilGroup: THREE.Group;
  public windingMesh: THREE.Mesh | null = null;
  public windingTakeoff1: THREE.Mesh | null = null;
  public windingTakeoff2: THREE.Mesh | null = null;
  public leftFlangeMesh: THREE.Mesh | null = null;
  public rightFlangeMesh: THREE.Mesh | null = null;
  public magnetAssemblyGroup: THREE.Group;
  public carriageSleeve1: THREE.Mesh | null = null;
  public carriageSleeve2: THREE.Mesh | null = null;
  public galvanometerGroup: THREE.Group;
  public needlePivotGroup: THREE.Group;
  public wireGroup: THREE.Group;
  public wire1Mesh: THREE.Mesh | null = null;
  public wire2Mesh: THREE.Mesh | null = null;
  public externalFieldGroup: THREE.Group;
  public inducedCurrentGroup: THREE.Group;
  public inducedPulseMesh: THREE.Mesh | null = null;
  public copperWindingMat: THREE.MeshStandardMaterial | null = null;
  public tracerMeshes: THREE.Mesh[] = [];
  public helixCurve: THREE.CatmullRomCurve3 | null = null;

  // Key landmark positions for testing invariants
  public coilCenterPos = new THREE.Vector3(0.05, 0.0, 0.0);
  public coilTerminal1Pos = new THREE.Vector3(-0.10, 0.46, 0.16);
  public coilTerminal2Pos = new THREE.Vector3(0.20, 0.46, 0.16);
  public meterTerminal1Pos = new THREE.Vector3(0.98, -0.40, 0.22);
  public meterTerminal2Pos = new THREE.Vector3(1.10, -0.40, 0.22);
  public mPost1Mesh: THREE.Mesh | null = null;
  public mPost2Mesh: THREE.Mesh | null = null;

  // Guide rail bounds along X for invariant testing
  public guideRailBounds = { minX: -1.90, maxX: -0.40 };

  // Dynamic meshes & materials for updates
  private fieldLineGroup: THREE.Group | null = null;

  // Animation & Determinism
  private animationFrameId: number | null = null;
  private accumulatedTime = 0;
  private lastTimestamp = 0;
  private overrideTime: number | null = null;
  private isReducedMotion = false;
  private isVisible = true;
  private isContextLost = false;
  private currentTarget = new THREE.Vector3(-0.10, -0.05, 0.0);

  // Resources tracking for clean disposal
  private disposables: { dispose(): void }[] = [];

  // Observers
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private mediaQueryHandler: ((e: MediaQueryListEvent) => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1.0, 0.1, 50);

    this.apparatusRoot = new THREE.Group();
    this.lightingGroup = new THREE.Group();
    this.baseGroup = new THREE.Group();
    this.coilGroup = new THREE.Group();
    this.magnetAssemblyGroup = new THREE.Group();
    this.galvanometerGroup = new THREE.Group();
    this.needlePivotGroup = new THREE.Group();
    this.wireGroup = new THREE.Group();
    this.externalFieldGroup = new THREE.Group();
    this.inducedCurrentGroup = new THREE.Group();

    this.canvas = document.createElement("canvas");
    this.canvas.className = "physics2-induction-hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.style.position = "absolute";
    this.canvas.style.inset = "0";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.display = "block";
  }

  private track<T extends { dispose(): void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  public async mount(): Promise<void> {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;

      this.container.appendChild(this.canvas);

      // Check reduced motion & handle runtime preference change cleanly
      if (typeof window !== "undefined" && window.matchMedia) {
        this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
        this.isReducedMotion = this.mediaQueryList.matches;
        this.mediaQueryHandler = (e: MediaQueryListEvent) => {
          this.isReducedMotion = e.matches;
          if (this.isReducedMotion) {
            if (this.animationFrameId !== null) {
              cancelAnimationFrame(this.animationFrameId);
              this.animationFrameId = null;
            }
            this.state = "static";
            this.container.setAttribute("data-motion", "static");
            this.applyPhysicalState(sampleInductionCycle(1.0));
            if (this.renderer) {
              this.renderer.render(this.scene, this.camera);
            }
          } else {
            this.state = "running";
            this.container.setAttribute("data-motion", "running");
            this.lastTimestamp = 0;
            if (this.isVisible && !this.isContextLost && this.animationFrameId === null) {
              this.startLoop();
            }
          }
        };
        this.mediaQueryList.addEventListener("change", this.mediaQueryHandler);
      }

      this.buildLighting();
      this.buildBaseAndSupports();
      this.buildCoilAndWinding();
      this.buildMagnetAssembly();
      this.buildGalvanometer();
      this.buildConnectionLeads();
      this.buildFieldVisualizations();

      this.apparatusRoot.add(
        this.baseGroup,
        this.coilGroup,
        this.magnetAssemblyGroup,
        this.galvanometerGroup,
        this.wireGroup,
        this.externalFieldGroup,
        this.inducedCurrentGroup,
      );

      this.scene.add(this.lightingGroup, this.apparatusRoot);

      this.setupObserversAndListeners();
      this.updateCameraAndProjection();

      // Initial state
      const initialSample = sampleInductionCycle(0.0);
      this.applyPhysicalState(initialSample);

      this.container.setAttribute("data-motion", this.isReducedMotion ? "static" : "running");
      this.container.setAttribute("data-ready", "true");
      this.state = this.isReducedMotion ? "static" : "running";

      // Expose simulator instance for tests & diagnostics
      (this.container as unknown as { __physics2InductionSim: Physics2InductionScene }).__physics2InductionSim = this;

      if (!this.isReducedMotion) {
        this.startLoop();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) fallback.removeAttribute("hidden");
      throw err;
    }
  }

  // ==========================================================================
  // Lighting Construction
  // ==========================================================================

  private buildLighting(): void {
    const ambient = new THREE.AmbientLight(0x0e1726, 1.8);
    this.lightingGroup.add(ambient);

    // Neutral cool key light defining copper curvature and machined edges
    const keyLight = new THREE.DirectionalLight(0xd9ebff, 2.4);
    keyLight.position.set(2.4, 3.6, 3.2);
    this.lightingGroup.add(keyLight);

    // Warm specular fill accent highlighting the copper solenoid
    const copperAccent = new THREE.DirectionalLight(0xdf8448, 1.6);
    copperAccent.position.set(-1.8, 1.2, 2.5);
    this.lightingGroup.add(copperAccent);

    // Cool cyan rim light from behind for atmospheric depth
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 1.2);
    rimLight.position.set(-2.0, 2.0, -3.0);
    this.lightingGroup.add(rimLight);

    // Gentle dial face illuminator
    const dialSpot = new THREE.PointLight(0xf0f7ff, 0.8, 4.0);
    dialSpot.position.set(1.15, 0.35, 0.95);
    this.lightingGroup.add(dialSpot);
  }

  // ==========================================================================
  // Base Plinth & Leveling Feet
  // ==========================================================================

  private buildBaseAndSupports(): void {
    // Heavy laboratory plinth: dark slate/granite slab
    const plinthWidth = 3.50;
    const plinthDepth = 0.96;
    const plinthThickness = 0.08;
    const plinthGeo = this.track(new THREE.BoxGeometry(plinthWidth, plinthThickness, plinthDepth));
    const plinthMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x141b27,
        roughness: 0.65,
        metalness: 0.25,
      }),
    );
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    // Plinth top at Y = -0.48, bottom at Y = -0.56
    plinthMesh.position.set(-0.15, -0.52, 0.0);
    this.baseGroup.add(plinthMesh);

    // Chamfered metal perimeter inlay border
    const inlayGeo = this.track(new THREE.BoxGeometry(plinthWidth + 0.02, 0.015, plinthDepth + 0.02));
    const inlayMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2e3c50,
        roughness: 0.4,
        metalness: 0.6,
      }),
    );
    const inlayMesh = new THREE.Mesh(inlayGeo, inlayMat);
    inlayMesh.position.set(-0.15, -0.48, 0.0);
    this.baseGroup.add(inlayMesh);

    // Four precision brass leveling feet resting exactly at ground Y = -0.60
    const footPositions = [
      new THREE.Vector3(-1.75, -0.58, 0.38),
      new THREE.Vector3(-1.75, -0.58, -0.38),
      new THREE.Vector3(1.45, -0.58, 0.38),
      new THREE.Vector3(1.45, -0.58, -0.38),
    ];
    const footGeo = this.track(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 24));
    const footMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37, // Knurled brass
        roughness: 0.32,
        metalness: 0.85,
      }),
    );

    for (const pos of footPositions) {
      const foot = new THREE.Mesh(footGeo, footMat);
      // Foot center at Y = -0.58, height 0.04 -> bottom exactly at -0.60!
      foot.position.copy(pos);
      this.baseGroup.add(foot);
    }

    // Solenoid support pillars rising from base
    const pillarGeo = this.track(new THREE.CylinderGeometry(0.028, 0.035, 0.24, 20));
    const pillarMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4a5d73,
        roughness: 0.3,
        metalness: 0.7,
      }),
    );
    const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
    leftPillar.position.set(-0.25, -0.36, 0.0);
    const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
    rightPillar.position.set(0.35, -0.36, 0.0);
    this.baseGroup.add(leftPillar, rightPillar);

    // Linear guide rails for magnet carriage (on the left side)
    // Extended rails from X = -1.90 to X = -0.40 (length 1.50, center = -1.15)
    // Perfectly supporting the carriage sleeves throughout the entire 16s cycle!
    const railLength = 1.50;
    const railCenter = -1.15;
    const railGeo = this.track(new THREE.CylinderGeometry(0.014, 0.014, railLength, 16));
    railGeo.rotateZ(Math.PI / 2);
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x8ea0b5,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const railUpper = new THREE.Mesh(railGeo, railMat);
    railUpper.position.set(railCenter, -0.22, 0.10);
    const railLower = new THREE.Mesh(railGeo, railMat);
    railLower.position.set(railCenter, -0.22, -0.10);
    this.baseGroup.add(railUpper, railLower);

    // Stanchions holding the guide rails at their structural extremities
    const stanchionGeo = this.track(new THREE.BoxGeometry(0.04, 0.26, 0.26));
    const stanchion1 = new THREE.Mesh(stanchionGeo, pillarMat);
    stanchion1.position.set(-1.88, -0.35, 0.0);
    const stanchion2 = new THREE.Mesh(stanchionGeo, pillarMat);
    stanchion2.position.set(-0.42, -0.35, 0.0);
    this.baseGroup.add(stanchion1, stanchion2);
  }

  // ==========================================================================
  // Solenoid Coil & Continuous Helical Winding
  // ==========================================================================

  private buildCoilAndWinding(): void {
    const coilCenter = this.coilCenterPos; // (0.05, 0.0, 0.0)

    // Acrylic/bakelite hollow bobbin core cylinder (openEnded = true for unobstructed bore passage)
    const bobbinLength = 0.86;
    const rIn = INDUCTION_CONSTANTS.boreRadius; // 0.28
    const rOut = 0.31;
    const bobbinGeo = this.track(new THREE.CylinderGeometry(rOut, rOut, bobbinLength, 40, 1, true));
    bobbinGeo.rotateZ(Math.PI / 2);
    const bobbinMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1a2433,
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.65,
        transmission: 0.45,
      }),
    );
    const bobbinMesh = new THREE.Mesh(bobbinGeo, bobbinMat);
    bobbinMesh.position.copy(coilCenter);
    this.coilGroup.add(bobbinMesh);

    // Annular End Collars / Flanges with REAL hollow center aperture
    // Both flanges are genuine annular rings: outer radius 0.44, inner radius 0.285 (open bore along X)
    const flangeOuterR = 0.44;
    const flangeInnerR = rIn + 0.005; // 0.285m (larger than magnet radius 0.14 with 0.145m radial clearance!)
    const flangeThickness = 0.035;

    const flangeShape = new THREE.Shape();
    flangeShape.absarc(0, 0, flangeOuterR, 0, Math.PI * 2, false);
    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, flangeInnerR, 0, Math.PI * 2, true);
    flangeShape.holes.push(flangeHole);

    const flangeGeo = this.track(
      new THREE.ExtrudeGeometry(flangeShape, {
        depth: flangeThickness,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        curveSegments: 36,
      }),
    );
    // Extrusion is along +Z; rotate around Y so extrusion depth is along X and the annular opening is along X
    flangeGeo.rotateY(Math.PI / 2);
    flangeGeo.translate(-flangeThickness / 2, 0, 0);

    const flangeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2b384a,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    const leftFlange = new THREE.Mesh(flangeGeo, flangeMat);
    leftFlange.position.set(coilCenter.x - bobbinLength / 2, coilCenter.y, coilCenter.z);
    const rightFlange = new THREE.Mesh(flangeGeo, flangeMat);
    rightFlange.position.set(coilCenter.x + bobbinLength / 2, coilCenter.y, coilCenter.z);
    this.leftFlangeMesh = leftFlange;
    this.rightFlangeMesh = rightFlange;
    this.coilGroup.add(leftFlange, rightFlange);

    // CONTINUOUS HELICAL COPPER WINDING
    // 18 continuous turns across 0.78m length:
    // pitch = 0.78 / 18 = 0.04333 scene units/turn
    // wireRadius = 0.016 (wire diameter = 0.032)
    // Positive visible clearance = 0.04333 - 0.032 = 0.01133 scene units (no turn-to-turn interpenetration!)
    const numTurns = INDUCTION_CONSTANTS.numTurns;
    const windingLength = INDUCTION_CONSTANTS.windingLength;
    const wireR = INDUCTION_CONSTANTS.wireRadius;
    const coilR = 0.34;

    const helixPoints: THREE.Vector3[] = [];
    const numCurveSamples = 360;
    for (let i = 0; i <= numCurveSamples; i++) {
      const t = i / numCurveSamples;
      const x = coilCenter.x - windingLength / 2 + t * windingLength;
      const angle = t * numTurns * Math.PI * 2;
      const y = coilCenter.y + coilR * Math.cos(angle);
      const z = coilCenter.z + coilR * Math.sin(angle);
      helixPoints.push(new THREE.Vector3(x, y, z));
    }

    const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
    this.helixCurve = helixCurve;
    const helixGeo = this.track(new THREE.TubeGeometry(helixCurve, 320, wireR, 10, false));
    const copperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdf7a44, // Rich satin laboratory copper
        roughness: 0.28,
        metalness: 0.88,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.0,
      }),
    );
    this.copperWindingMat = copperMat;
    this.windingMesh = new THREE.Mesh(helixGeo, copperMat);
    this.coilGroup.add(this.windingMesh);

    // ELECTRICAL CONNECTION LEADS: From helix ends to binding posts
    const helixStart = helixPoints[0];
    const helixEnd = helixPoints[helixPoints.length - 1];

    const takeoffCurve1 = new THREE.CatmullRomCurve3([
      helixStart,
      new THREE.Vector3(helixStart.x, coilCenter.y + 0.36, helixStart.z * 0.4 + 0.08),
      new THREE.Vector3(this.coilTerminal1Pos.x, this.coilTerminal1Pos.y - 0.04, this.coilTerminal1Pos.z),
      this.coilTerminal1Pos,
    ]);
    const takeoffGeo1 = this.track(new THREE.TubeGeometry(takeoffCurve1, 24, wireR * 0.85, 8, false));
    this.windingTakeoff1 = new THREE.Mesh(takeoffGeo1, copperMat);

    const takeoffCurve2 = new THREE.CatmullRomCurve3([
      helixEnd,
      new THREE.Vector3(helixEnd.x, coilCenter.y + 0.36, helixEnd.z * 0.4 + 0.08),
      new THREE.Vector3(this.coilTerminal2Pos.x, this.coilTerminal2Pos.y - 0.04, this.coilTerminal2Pos.z),
      this.coilTerminal2Pos,
    ]);
    const takeoffGeo2 = this.track(new THREE.TubeGeometry(takeoffCurve2, 24, wireR * 0.85, 8, false));
    this.windingTakeoff2 = new THREE.Mesh(takeoffGeo2, copperMat);
    this.coilGroup.add(this.windingTakeoff1, this.windingTakeoff2);

    // Coil Terminal Block and Knurled Binding Posts
    const blockGeo = this.track(new THREE.BoxGeometry(0.42, 0.06, 0.12));
    const blockMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x161e2b,
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    const termBlock = new THREE.Mesh(blockGeo, blockMat);
    termBlock.position.set(coilCenter.x, coilCenter.y + 0.42, 0.14);
    this.coilGroup.add(termBlock);

    // Terminal Post 1 (Positive / Red collar)
    const postGeo = this.track(new THREE.CylinderGeometry(0.022, 0.024, 0.08, 16));
    const redCollarGeo = this.track(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 16));
    const blackCollarGeo = this.track(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 16));
    const brassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    const redMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xcc2938,
        roughness: 0.4,
        metalness: 0.3,
      }),
    );
    const blackMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.4,
        metalness: 0.3,
      }),
    );

    const post1 = new THREE.Mesh(postGeo, brassMat);
    post1.position.copy(this.coilTerminal1Pos);
    const collar1 = new THREE.Mesh(redCollarGeo, redMat);
    collar1.position.set(this.coilTerminal1Pos.x, this.coilTerminal1Pos.y - 0.02, this.coilTerminal1Pos.z);

    const post2 = new THREE.Mesh(postGeo, brassMat);
    post2.position.copy(this.coilTerminal2Pos);
    const collar2 = new THREE.Mesh(blackCollarGeo, blackMat);
    collar2.position.set(this.coilTerminal2Pos.x, this.coilTerminal2Pos.y - 0.02, this.coilTerminal2Pos.z);

    this.coilGroup.add(post1, collar1, post2, collar2);
  }

  // ==========================================================================
  // Permanent Bar Magnet & Carriage
  // ==========================================================================

  private buildMagnetAssembly(): void {
    const magLength = INDUCTION_CONSTANTS.magnetLength; // 0.90
    const magRadius = INDUCTION_CONSTANTS.magnetRadius; // 0.14
    const halfL = magLength / 2; // 0.45

    // Magnet is oriented coaxially with X axis:
    // Front pole (+X, facing coil): North pole (crimson red)
    // Rear pole (-X): South pole (slate blue)
    const poleGeo = this.track(new THREE.CylinderGeometry(magRadius, magRadius, halfL, 24));
    poleGeo.rotateZ(Math.PI / 2);

    const northMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xba2828, // Deep crimson red
        roughness: 0.32,
        metalness: 0.45,
      }),
    );
    const southMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x284768, // Slate navy blue
        roughness: 0.32,
        metalness: 0.45,
      }),
    );

    const northMesh = new THREE.Mesh(poleGeo, northMat);
    northMesh.position.set(halfL / 2, 0, 0); // Front half (+X)

    const southMesh = new THREE.Mesh(poleGeo, southMat);
    southMesh.position.set(-halfL / 2, 0, 0); // Rear half (-X)

    // Center divider ring in polished steel
    const ringGeo = this.track(new THREE.CylinderGeometry(magRadius + 0.005, magRadius + 0.005, 0.03, 24));
    ringGeo.rotateZ(Math.PI / 2);
    const ringMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc8d4e2,
        roughness: 0.2,
        metalness: 0.9,
      }),
    );
    const divider = new THREE.Mesh(ringGeo, ringMat);
    divider.position.set(0, 0, 0);

    // Carriage assembly connecting magnet rear to the guide rails
    // Located at local X = -0.45 (under rear half of magnet)
    const carriageGeo = this.track(new THREE.BoxGeometry(0.20, 0.20, 0.24));
    const carriageMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x243244,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    const carriageMesh = new THREE.Mesh(carriageGeo, carriageMat);
    carriageMesh.position.set(-0.45, -0.10, 0.0);

    // Guide sleeve bushings sliding along the twin rails
    // Sleeve length 0.16 along X (half-length 0.08, local interval [-0.53, -0.37])
    // With xOutside = -1.25 and xInside = -0.10, sleeve world centers sweep [-1.70, -0.55]
    // Sleeves are strictly contained within guide rails [-1.90, -0.40] at ALL timestamps!
    const sleeveGeo = this.track(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 16));
    sleeveGeo.rotateZ(Math.PI / 2);
    const sleeveMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    const sleeve1 = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve1.position.set(-0.45, -0.22, 0.10);
    const sleeve2 = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve2.position.set(-0.45, -0.22, -0.10);
    this.carriageSleeve1 = sleeve1;
    this.carriageSleeve2 = sleeve2;

    this.magnetAssemblyGroup.add(northMesh, southMesh, divider, carriageMesh, sleeve1, sleeve2);
  }

  // ==========================================================================
  // Center-Zero Galvanometer
  // ==========================================================================

  private buildGalvanometer(): void {
    // Meter position: off to the right at X = 1.15, Y = -0.05, Z = 0.18
    const meterCenter = new THREE.Vector3(1.15, -0.05, 0.18);
    this.galvanometerGroup.position.copy(meterCenter);
    // Angled slightly toward camera for clear dial readability
    this.galvanometerGroup.rotation.y = -0.22;
    this.galvanometerGroup.rotation.x = 0.06;

    const meterR = 0.44;
    const meterDepth = 0.16;

    // Pedestal stem rising from plinth
    const stemGeo = this.track(new THREE.CylinderGeometry(0.04, 0.055, 0.42, 24));
    const stemMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2b394d,
        roughness: 0.4,
        metalness: 0.6,
      }),
    );
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(0, -0.26, 0);
    this.galvanometerGroup.add(stem);

    // Cylindrical casing housing
    const casingGeo = this.track(new THREE.CylinderGeometry(meterR, meterR, meterDepth, 48));
    casingGeo.rotateX(Math.PI / 2);
    const casingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x141c28,
        roughness: 0.45,
        metalness: 0.5,
      }),
    );
    const casing = new THREE.Mesh(casingGeo, casingMat);
    this.galvanometerGroup.add(casing);

    // Dark graphite / blackened steel bezel ring (replaces old bright brass-gold)
    const bezelGeo = this.track(new THREE.TorusGeometry(meterR, 0.032, 16, 48));
    const bezelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2736, // Dark graphite / blackened steel
        roughness: 0.35,
        metalness: 0.85,
      }),
    );
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.position.set(0, 0, meterDepth / 2 + 0.008);
    this.galvanometerGroup.add(bezel);

    // Polished stainless steel outer trim ring (Physics Lab 3 design language)
    const trimRingGeo = this.track(new THREE.TorusGeometry(meterR + 0.012, 0.010, 12, 48));
    const trimRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x8a9bb0, // Polished steel
        roughness: 0.22,
        metalness: 0.92,
      }),
    );
    const trimRing = new THREE.Mesh(trimRingGeo, trimRingMat);
    trimRing.position.set(0, 0, meterDepth / 2 + 0.010);
    this.galvanometerGroup.add(trimRing);

    // Inner subtle cyan accent ring
    const innerBezelRingGeo = this.track(new THREE.TorusGeometry(meterR - 0.022, 0.009, 12, 48));
    const cyanRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x145870,
        metalness: 0.8,
        roughness: 0.3,
      }),
    );
    const innerBezelRing = new THREE.Mesh(innerBezelRingGeo, cyanRingMat);
    innerBezelRing.position.set(0, 0, meterDepth / 2 + 0.014);
    this.galvanometerGroup.add(innerBezelRing);

    // Dial face with high-resolution canvas texture
    const dialTex = this.createDialTextureCached();
    const faceGeo = this.track(new THREE.CircleGeometry(meterR - 0.025, 48));
    const faceMat = this.track(
      new THREE.MeshBasicMaterial({
        map: dialTex,
        toneMapped: false,
      }),
    );
    const dialFace = new THREE.Mesh(faceGeo, faceMat);
    dialFace.position.set(0, 0, meterDepth / 2 + 0.012);
    this.galvanometerGroup.add(dialFace);

    // Needle pivot assembly: strictly centered at (0, 0) concentric with dial face and printed hub
    this.needlePivotGroup.position.set(0, 0, meterDepth / 2 + 0.018);

    // Indicator Needle blade
    const needleLength = 0.29;
    const needleGeo = this.track(new THREE.ConeGeometry(0.014, needleLength, 12));
    needleGeo.translate(0, needleLength / 2, 0);
    const needleMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5, // Luminous cyan needle tip
        roughness: 0.25,
        metalness: 0.6,
      }),
    );
    const needleBlade = new THREE.Mesh(needleGeo, needleMat);

    // Rear counterweight
    const counterGeo = this.track(new THREE.BoxGeometry(0.024, 0.07, 0.01));
    counterGeo.translate(0, -0.035, 0);
    const counterMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.5,
        metalness: 0.5,
      }),
    );
    const counterWeight = new THREE.Mesh(counterGeo, counterMat);

    // Pivot cap hub (dark blackened steel concentric with painted dial hub)
    const hubGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 20));
    hubGeo.rotateX(Math.PI / 2);
    const hubMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x222e3e,
        roughness: 0.35,
        metalness: 0.85,
      }),
    );
    const hub = new THREE.Mesh(hubGeo, hubMat);

    this.needlePivotGroup.add(needleBlade, counterWeight, hub);
    this.galvanometerGroup.add(this.needlePivotGroup);

    // Glass lens cover (subtle crystal clear transmission without milky veil)
    const lensGeo = this.track(new THREE.CircleGeometry(meterR - 0.01, 36));
    const lensMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.08,
        roughness: 0.05,
        transmission: 0.95,
      }),
    );
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0, meterDepth / 2 + 0.026);
    this.galvanometerGroup.add(lens);

    // Meter Binding Posts at bottom of casing
    const postGeo = this.track(new THREE.CylinderGeometry(0.018, 0.022, 0.06, 16));
    const redCollarGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 16));
    const blackCollarGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 16));
    const postMat = trimRingMat;
    const redMat = this.track(new THREE.MeshStandardMaterial({ color: 0xcc2938, roughness: 0.4 }));
    const blackMat = this.track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4 }));

    const mPost1 = new THREE.Mesh(postGeo, postMat);
    mPost1.position.set(-0.12, -meterR + 0.04, 0.04);
    const mCollar1 = new THREE.Mesh(redCollarGeo, redMat);
    mCollar1.position.set(-0.12, -meterR + 0.04, 0.04);

    const mPost2 = new THREE.Mesh(postGeo, postMat);
    mPost2.position.set(0.12, -meterR + 0.04, 0.04);
    const mCollar2 = new THREE.Mesh(blackCollarGeo, blackMat);
    mCollar2.position.set(0.12, -meterR + 0.04, 0.04);

    this.mPost1Mesh = mPost1;
    this.mPost2Mesh = mPost2;
    this.galvanometerGroup.add(mPost1, mCollar1, mPost2, mCollar2);
  }

  private createDialTextureCached(): THREE.CanvasTexture {
    const tex = createGalvanometerDialTexture();
    this.track(tex);
    return tex;
  }

  // ==========================================================================
  // Connection Leads (Coil to Galvanometer) — Routed Clear of Dial Face
  // ==========================================================================

  private buildConnectionLeads(): void {
    // Derive exact terminal coordinates using world matrices
    this.galvanometerGroup.updateMatrixWorld(true);
    if (this.mPost1Mesh && this.mPost2Mesh) {
      this.mPost1Mesh.getWorldPosition(this.meterTerminal1Pos);
      this.mPost2Mesh.getWorldPosition(this.meterTerminal2Pos);
    } else {
      const meterCenter = this.galvanometerGroup.position;
      const tMeter1 = new THREE.Vector3(-0.12, -0.40, 0.04)
        .applyEuler(this.galvanometerGroup.rotation)
        .add(meterCenter);
      const tMeter2 = new THREE.Vector3(0.12, -0.40, 0.04)
        .applyEuler(this.galvanometerGroup.rotation)
        .add(meterCenter);
      this.meterTerminal1Pos.copy(tMeter1);
      this.meterTerminal2Pos.copy(tMeter2);
    }

    const tCoil1 = this.coilTerminal1Pos.clone();
    const tCoil2 = this.coilTerminal2Pos.clone();
    const tMeter1 = this.meterTerminal1Pos.clone();
    const tMeter2 = this.meterTerminal2Pos.clone();

    // LEAD 1 (Positive Red Conductor):
    // Drapes down behind the coil, travels along the plinth base at Y = -0.46, Z <= 0.12,
    // and enters the bottom meter post from underneath (zero dial occlusion!)
    const curve1 = new THREE.CatmullRomCurve3([
      tCoil1,
      new THREE.Vector3(0.00, 0.30, 0.10),
      new THREE.Vector3(0.22, 0.04, 0.06),
      new THREE.Vector3(0.52, -0.28, 0.06),
      new THREE.Vector3(0.78, -0.46, 0.06),
      new THREE.Vector3(0.96, -0.46, 0.12),
      tMeter1,
    ]);
    const geo1 = this.track(new THREE.TubeGeometry(curve1, 64, 0.011, 12, false));
    const mat1 = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xbf3030, // Red laboratory lead
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    this.wire1Mesh = new THREE.Mesh(geo1, mat1);

    // LEAD 2 (Negative Charcoal Conductor):
    // Drapes down behind the coil, travels along the plinth base at Y = -0.47, Z <= 0.12,
    // and enters the bottom meter post from underneath (zero dial occlusion!)
    const curve2 = new THREE.CatmullRomCurve3([
      tCoil2,
      new THREE.Vector3(0.28, 0.28, 0.10),
      new THREE.Vector3(0.48, 0.02, 0.06),
      new THREE.Vector3(0.72, -0.30, 0.06),
      new THREE.Vector3(0.92, -0.47, 0.06),
      new THREE.Vector3(1.10, -0.47, 0.12),
      tMeter2,
    ]);
    const geo2 = this.track(new THREE.TubeGeometry(curve2, 64, 0.011, 12, false));
    const mat2 = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x222d3b, // Dark charcoal lead
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    this.wire2Mesh = new THREE.Mesh(geo2, mat2);

    // Terminal brass spade lugs connecting leads to posts
    const lugGeo = this.track(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16));
    const lugMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.3,
        metalness: 0.85,
      }),
    );
    const lugC1 = new THREE.Mesh(lugGeo, lugMat);
    lugC1.position.copy(tCoil1);
    const lugC2 = new THREE.Mesh(lugGeo, lugMat);
    lugC2.position.copy(tCoil2);
    const lugM1 = new THREE.Mesh(lugGeo, lugMat);
    lugM1.position.copy(tMeter1);
    const lugM2 = new THREE.Mesh(lugGeo, lugMat);
    lugM2.position.copy(tMeter2);

    this.wireGroup.add(this.wire1Mesh, this.wire2Mesh, lugC1, lugC2, lugM1, lugM2);
  }

  // ==========================================================================
  // Visual Effects: Field Lines & Induced Current Cues
  // ==========================================================================

  private buildFieldVisualizations(): void {
    // LAYER B: Permanent Magnet Field Lines
    // 8 authentic dipole field loops emerging from North (+X) and curving back to South (-X)
    this.fieldLineGroup = new THREE.Group();
    const numDipoles = 8;
    const fieldMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.60,
      }),
    );

    for (let i = 0; i < numDipoles; i++) {
      const phi = (i * Math.PI * 2) / numDipoles;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const maxR = 0.36 + (i % 2) * 0.10;

      const dipolePoints: THREE.Vector3[] = [];
      const numPts = 36;
      for (let j = 0; j <= numPts; j++) {
        const t = j / numPts; // 0 to 1
        const angle = t * Math.PI; // 0 to PI
        const x = 0.45 * Math.cos(angle); // +0.45 to -0.45
        const r = maxR * Math.sin(angle); // 0 at poles, max at equator
        dipolePoints.push(new THREE.Vector3(x, r * cosP, r * sinP));
      }

      const loopGeo = this.track(new THREE.BufferGeometry().setFromPoints(dipolePoints));
      const loopLine = new THREE.Line(loopGeo, fieldMat);
      this.fieldLineGroup.add(loopLine);
    }

    // Attach magnetic field rigidly to the magnet group (moves with magnet, stays visible when stationary)
    this.magnetAssemblyGroup.add(this.fieldLineGroup);

    // LAYER C: Induced Current Visual Cues along Conductive Copper Solenoid
    // Discrete localized traveling current tracers along the copper winding (no full-coil ghost tube)
    const numTracers = 4;
    const wireR = INDUCTION_CONSTANTS.wireRadius;
    const tracerGeo = this.track(new THREE.SphereGeometry(wireR * 1.15, 12, 12));
    const tracerMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.0,
      }),
    );

    this.tracerMeshes = [];
    for (let i = 0; i < numTracers; i++) {
      const tracer = new THREE.Mesh(tracerGeo, tracerMat);
      this.tracerMeshes.push(tracer);
      this.inducedCurrentGroup.add(tracer);
    }
    this.inducedPulseMesh = null;
  }

  // ==========================================================================
  // Physical State Application
  // ==========================================================================

  public applyPhysicalState(sample: InductionCycleSample): void {
    // 1. Position magnet along axial bore
    this.magnetAssemblyGroup.position.set(sample.magnetX, 0, 0);

    // 2. Rotate galvanometer needle
    // Rotation is around local Z axis of needlePivotGroup
    // Sign convention: negative emf tilts needle left, positive tilts right
    this.needlePivotGroup.rotation.z = -sample.needleAngleRad;

    // 3. Update permanent field line intensity (always visible, subtle resting glow)
    if (this.fieldLineGroup && this.fieldLineGroup.children.length > 0) {
      const lineMat = (this.fieldLineGroup.children[0] as THREE.Line)?.material as THREE.LineBasicMaterial;
      if (lineMat) {
        lineMat.opacity = sample.fieldVisualIntensity * (this.isReducedMotion ? 0.50 : 0.75);
      }
    }

    // 4. Update induced current visual cues along the copper winding
    // The physical copper winding remains warm satin copper (no cool cyan emissive wash)
    if (this.copperWindingMat) {
      // Subtle warm copper / amber energization during motion (zero at rest/hold)
      const warmIntensity = this.isReducedMotion ? 0.0 : sample.inducedGlowIntensity * 0.03;
      this.copperWindingMat.emissive.setHex(0x6b3015);
      this.copperWindingMat.emissiveIntensity = warmIntensity;
    }

    if (this.tracerMeshes.length > 0 && this.helixCurve) {
      const tracerOpacity = this.isReducedMotion ? 0.0 : sample.inducedGlowIntensity * 0.55;
      // Phase-local smooth clock tied to motion phases:
      // Approach phase (t in [2, 6]): moves along negative current direction
      // Withdraw phase (t in [9, 13]): moves along positive current direction
      // Rest / hold: tracerOpacity = 0 (invisible)
      let phase = 0;
      if (sample.phase === "approach") {
        const localT = Math.max(0, sample.timeSeconds - 2.0);
        phase = ((-localT * 0.50) % 1.0 + 1.0) % 1.0;
      } else if (sample.phase === "withdraw") {
        const localT = Math.max(0, sample.timeSeconds - 9.0);
        phase = ((localT * 0.50) % 1.0 + 1.0) % 1.0;
      }

      const numTracers = this.tracerMeshes.length;
      for (let k = 0; k < numTracers; k++) {
        const mesh = this.tracerMeshes[k];
        const u = (phase + k / numTracers) % 1.0;
        const pt = this.helixCurve.getPointAt(u);
        mesh.position.copy(pt);
        (mesh.material as THREE.MeshBasicMaterial).opacity = tracerOpacity;
      }
    }
  }

  // ==========================================================================
  // Camera Projection & Responsive Framing
  // ==========================================================================

  public updateCameraAndProjection(windowWidth?: number): void {
    if (!this.renderer) return;

    const stageRect = this.container.getBoundingClientRect();
    const stageWidth = Math.max(stageRect.width, 100);
    const stageHeight = Math.max(stageRect.height, 100);
    this.renderer.setSize(stageWidth, stageHeight, false);

    const stageAspect = stageWidth / stageHeight;
    const mode = resolvePhysics2LayoutMode(windowWidth);
    this.currentLayoutMode = mode;

    if (mode === "desktop") {
      // Desktop split layout (viewport >= 900px)
      const fov = 34;
      this.camera.fov = fov;
      this.currentTarget.set(-0.10, -0.05, 0.0);
      const camDir = new THREE.Vector3(0.04, 0.12, 1.0).normalize();
      const fitDistance = computePerspectiveFitDistance(
        FULL_APPARATUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.94,
      );
      this.camera.position.copy(this.currentTarget).addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    } else if (mode === "tablet") {
      // Tablet single-column stacked overlay (700px <= viewport < 900px)
      const fov = 35;
      this.camera.fov = fov;
      this.currentTarget.set(-0.10, -0.05, 0.0);
      const camDir = new THREE.Vector3(0.04, 0.12, 1.0).normalize();
      const fitDistance = computePerspectiveFitDistance(
        FULL_APPARATUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.93,
      );
      this.camera.position.copy(this.currentTarget).addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    } else {
      // Mobile portrait integrated behind-copy composition (viewport < 700px)
      const fov = 38;
      this.camera.fov = fov;
      this.currentTarget.set(0.32, -0.04, 0.0);
      const camDir = new THREE.Vector3(0.12, 0.18, 3.8).normalize();
      const fitDistance = computePerspectiveFitDistance(
        MOBILE_FOCUS_CORNERS,
        this.currentTarget,
        camDir,
        stageAspect,
        fov,
        0.90,
      );
      this.camera.position.copy(this.currentTarget).addScaledVector(camDir, fitDistance);
      this.camera.lookAt(this.currentTarget);
    }

    this.camera.aspect = stageAspect;
    this.camera.updateProjectionMatrix();
  }

  // ==========================================================================
  // Observers & Listeners
  // ==========================================================================

  private setupObserversAndListeners(): void {
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateCameraAndProjection();
        if (this.isReducedMotion && this.renderer) {
          this.renderer.render(this.scene, this.camera);
        }
      });
      this.resizeObserver.observe(this.container);
    }

    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            this.isVisible = entry.isIntersecting;
            if (!this.isVisible && this.animationFrameId !== null) {
              cancelAnimationFrame(this.animationFrameId);
              this.animationFrameId = null;
              this.state = "paused";
              this.container.setAttribute("data-motion", "paused");
            } else if (this.isVisible && !this.isReducedMotion && this.animationFrameId === null) {
              this.state = "running";
              this.container.setAttribute("data-motion", "running");
              this.lastTimestamp = 0; // Reset last timestamp to prevent large delta leap on resume
              this.startLoop();
            }
          }
        },
        { threshold: 0.05 },
      );
      this.intersectionObserver.observe(this.container);
    }

    // WebGL context loss and restore
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this.handleContextRestored, false);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    this.state = "context-lost";
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  };

  private handleContextRestored = (): void => {
    this.isContextLost = false;
    if (this.renderer) {
      this.renderer.resetState();
    }
    this.state = this.isReducedMotion ? "static" : "running";
    this.updateCameraAndProjection();
    if (!this.isReducedMotion) {
      this.lastTimestamp = 0;
      this.startLoop();
    } else if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  // ==========================================================================
  // Animation Loop (Continuous monotonic time accumulator)
  // ==========================================================================

  private startLoop(): void {
    if (this.animationFrameId !== null || this.isReducedMotion || !this.isVisible) return;
    this.lastTimestamp = 0;

    const animate = (timestamp: number) => {
      if (this.state === "disposed" || this.isContextLost) return;
      if (this.isReducedMotion) {
        this.animationFrameId = null;
        return;
      }

      if (this.lastTimestamp === 0) {
        this.lastTimestamp = timestamp;
      }
      const delta = Math.min((timestamp - this.lastTimestamp) / 1000.0, 0.1);
      this.lastTimestamp = timestamp;
      this.accumulatedTime += delta;

      const elapsed = this.overrideTime !== null ? this.overrideTime : this.accumulatedTime;
      const sample = sampleInductionCycle(elapsed);
      this.applyPhysicalState(sample);

      if (this.renderer) {
        this.renderer.render(this.scene, this.camera);
      }

      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  // ==========================================================================
  // Public Diagnostic & Test API
  // ==========================================================================

  public setTimeOverride(timeSeconds: number | null): void {
    this.overrideTime = timeSeconds;
    if (timeSeconds !== null) {
      const sample = sampleInductionCycle(timeSeconds);
      this.applyPhysicalState(sample);
      if (this.renderer) {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  public getFramingDiagnostics(): FramingDiagnostics {
    this.camera.updateMatrixWorld(true);
    this.camera.updateProjectionMatrix();

    const stageRect = this.container.getBoundingClientRect();
    const stageWidth = stageRect.width;
    const stageHeight = stageRect.height;
    const stageAspect = stageWidth / (stageHeight || 1);

    const projectPoint = (p: THREE.Vector3) => {
      const v = p.clone().project(this.camera);
      return { ndcX: v.x, ndcY: v.y, inFront: v.z < 1.0 && v.z > -1.0 };
    };

    // Critical Landmarks
    const coilCenterNDC = projectPoint(this.coilCenterPos);
    // Magnet front pole and rear pole in current world positions
    const magFrontWorld = new THREE.Vector3(
      this.magnetAssemblyGroup.position.x + INDUCTION_CONSTANTS.magnetLength / 2,
      0,
      0,
    );
    const magRearWorld = new THREE.Vector3(
      this.magnetAssemblyGroup.position.x - INDUCTION_CONSTANTS.magnetLength / 2,
      0,
      0,
    );
    const magFrontNDC = projectPoint(magFrontWorld);
    const magRearNDC = projectPoint(magRearWorld);
    const meterCenterNDC = projectPoint(this.galvanometerGroup.position);
    const footLeftNDC = projectPoint(new THREE.Vector3(-1.75, -0.60, 0.0));
    const footRightNDC = projectPoint(new THREE.Vector3(1.45, -0.60, 0.0));

    // Projected bounding box over FULL_APPARATUS_CORNERS
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let allInFront = true;

    for (const pt of FULL_APPARATUS_CORNERS) {
      const proj = pt.clone().project(this.camera);
      if (proj.z >= 1.0 || proj.z <= -1.0) allInFront = false;
      if (proj.x < minX) minX = proj.x;
      if (proj.x > maxX) maxX = proj.x;
      if (proj.y < minY) minY = proj.y;
      if (proj.y > maxY) maxY = proj.y;
    }

    const horizontalSpan = maxX - minX;
    const verticalSpan = maxY - minY;
    const isFullyContained =
      allInFront && minX >= -1.02 && maxX <= 1.02 && minY >= -1.02 && maxY <= 1.02;

    // Projected Galvanometer Rim (8 rim points transformed by matrixWorld)
    this.galvanometerGroup.updateMatrixWorld(true);
    const meterLocalRimPoints = [
      new THREE.Vector3(0.44, 0, 0.02),
      new THREE.Vector3(-0.44, 0, 0.02),
      new THREE.Vector3(0, 0.44, 0.02),
      new THREE.Vector3(0, -0.44, 0.02),
      new THREE.Vector3(0.31, 0.31, 0.02),
      new THREE.Vector3(-0.31, 0.31, 0.02),
      new THREE.Vector3(0.31, -0.31, 0.02),
      new THREE.Vector3(-0.31, -0.31, 0.02),
    ];
    let meterMinX = Infinity;
    let meterMaxX = -Infinity;
    let meterMinY = Infinity;
    let meterMaxY = -Infinity;
    let meterAllInFront = true;

    for (const lp of meterLocalRimPoints) {
      const wp = lp.clone().applyMatrix4(this.galvanometerGroup.matrixWorld);
      const proj = wp.project(this.camera);
      if (proj.z >= 1.0 || proj.z <= -1.0) meterAllInFront = false;
      if (proj.x < meterMinX) meterMinX = proj.x;
      if (proj.x > meterMaxX) meterMaxX = proj.x;
      if (proj.y < meterMinY) meterMinY = proj.y;
      if (proj.y > meterMaxY) meterMaxY = proj.y;
    }

    const projectedMeterRim = {
      minX: meterMinX,
      maxX: meterMaxX,
      minY: meterMinY,
      maxY: meterMaxY,
      centerNDC: meterCenterNDC,
      allInFront: meterAllInFront,
    };

    // Projected Solenoid Coil Silhouette
    const coilLocalPoints = [
      new THREE.Vector3(-0.35, 0, 0),
      new THREE.Vector3(0.45, 0, 0),
      new THREE.Vector3(0.05, 0.44, 0),
      new THREE.Vector3(0.05, -0.44, 0),
      new THREE.Vector3(-0.35, 0.44, 0),
      new THREE.Vector3(-0.35, -0.44, 0),
      new THREE.Vector3(0.45, 0.44, 0),
      new THREE.Vector3(0.45, -0.44, 0),
      new THREE.Vector3(0.05, 0, 0.44),
      new THREE.Vector3(0.05, 0, -0.44),
    ];
    let coilMinX = Infinity;
    let coilMaxX = -Infinity;
    let coilMinY = Infinity;
    let coilMaxY = -Infinity;
    let coilAllInFront = true;

    for (const cp of coilLocalPoints) {
      const proj = cp.clone().project(this.camera);
      if (proj.z >= 1.0 || proj.z <= -1.0) coilAllInFront = false;
      if (proj.x < coilMinX) coilMinX = proj.x;
      if (proj.x > coilMaxX) coilMaxX = proj.x;
      if (proj.y < coilMinY) coilMinY = proj.y;
      if (proj.y > coilMaxY) coilMaxY = proj.y;
    }

    const projectedCoilSilhouette = {
      minX: coilMinX,
      maxX: coilMaxX,
      minY: coilMinY,
      maxY: coilMaxY,
      allInFront: coilAllInFront,
    };

    const camDirVector = new THREE.Vector3()
      .subVectors(this.camera.position, this.currentTarget)
      .normalize();
    const azimuthDeg = (Math.atan2(camDirVector.x, camDirVector.z) * 180.0) / Math.PI;
    const elevationDeg =
      (Math.atan2(camDirVector.y, Math.hypot(camDirVector.x, camDirVector.z)) * 180.0) / Math.PI;

    return {
      layoutMode: this.currentLayoutMode,
      windowWidth: typeof window !== "undefined" ? window.innerWidth : 1200,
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
      landmarks: {
        coilCenter: coilCenterNDC,
        magnetFront: magFrontNDC,
        magnetRear: magRearNDC,
        galvanometerCenter: meterCenterNDC,
        footLeft: footLeftNDC,
        footRight: footRightNDC,
      },
      projectedMeterRim,
      projectedCoilSilhouette,
      isFullyContained,
    };
  }

  // ==========================================================================
  // Disposal & Cleanup
  // ==========================================================================

  public getState(): CourseVisualState {
    return this.state;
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

    if (this.mediaQueryList && this.mediaQueryHandler) {
      this.mediaQueryList.removeEventListener("change", this.mediaQueryHandler);
      this.mediaQueryList = null;
      this.mediaQueryHandler = null;
    }

    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);

    for (const d of this.disposables) {
      try {
        d.dispose();
      } catch {
        // ignore
      }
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

// ============================================================================
// 6. Scene Loader Entry Point
// ============================================================================

export async function initCourseVisual(
  container: HTMLElement,
): Promise<CourseVisualScene> {
  const scene = new Physics2InductionScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
