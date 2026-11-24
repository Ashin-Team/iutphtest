/**
 * Modern Physics Laboratory (lab-modern-physics) 3D Scientific Visualization
 * Thomson Specific Charge (e/m) Experiment & Helmholtz Coils Apparatus
 *
 * Course: lab-modern-physics | آزمایشگاه فیزیک جدید
 * Featured Experiment: Thomson e/m Determination (آزمایش تامسون — تعیین نسبت بار به جرم الکترون)
 *
 * Primary Scientific Source:
 * - "دستورکار آزمایشگاه فیزیک جدید", دانشگاه صنعتی اصفهان (شهریور ۱۳۹۸), Experiment 2 (pp. 9–12).
 * - NIST CODATA 2022 Reference Value: |e/m_e| = 1.75882000838e11 C/kg (signed q/m_e = -1.75882000838e11 C/kg).
 *
 * Scientific Principles & Exact Invariants:
 * 1. Helmholtz Coils Field:
 *    Two coaxial circular coils of radius R = 0.150 m, N = 130 turns each, separated by distance a = R = 0.150 m.
 *    Central axial magnetic field:
 *      B_center = μ0 * (4/5)^(3/2) * (N * I / R) = k * I
 *      k = μ0 * (4/5)^(3/2) * (N / R) ≈ 7.79286114e-4 T/A (k^2 ≈ 6.07286848e-7 (T/A)^2).
 *
 * 2. Lorentz Force & Electron Acceleration:
 *    Kinetic energy after accelerating through anode-cathode potential difference V (default V = 250 V):
 *      (1/2) * m_e * v^2 = e * V  =>  v = sqrt(2 * (e/m_e) * V) ≈ 9.378e6 m/s (~3.13% c).
 *    In magnetic field B perpendicular to velocity v, centripetal Lorentz force balance:
 *      e * v * B = m_e * v^2 / r  =>  r = (m_e * v) / (e * B) = sqrt(2 * V / (e/m_e)) / (k * I).
 *    Specific charge magnitude from single measurement:
 *      e/m_e = 2 * V / (B^2 * r^2) = 2 * V / (k^2 * I^2 * r^2).
 *    Linear regression / slope formulation:
 *      I = [sqrt(2 * V / (e/m_e)) / k] * (1 / r) = s * (1 / r)
 *      e/m_e = 2 * V / (k^2 * s^2).
 *
 * 3. Exact Coordinate System & Kinematic Invariants:
 *    - Right-handed THREE coordinate system: X horizontal (tabletop width), Y vertical, Z depth (front/back).
 *    - Tabletop plane at Y = 0. Base rests on leveling pads at Y = 0 to 0.04.
 *    - Coils share central axis along Z (both coil planes lie in XY parallel planes).
 *      Coil A center: (0, Y_center, +a/2); Coil B center: (0, Y_center, -a/2), where a = R = 1.50 (model units).
 *    - Magnetic field B_center is oriented along Z: B = (0, 0, B_z).
 *    - Stationary electron gun muzzle is rigidly fixed at (0, Y_muzzle, 0) inside the bulb.
 *    - Initial electron velocity at muzzle is purely tangential along +X: v0 = (v, 0, 0).
 *    - Signed Lorentz force on negative electron (q = -e):
 *      F = q * (v × B) = -e * (v x_hat × B_z z_hat) = -e * (-v * B_z y_hat) = +e * v * B_z y_hat (UPWARD!).
 *      Curvature normal n = +y_hat = (0, 1, 0).
 *    - Circle center is C = gunExit + r * n = (0, Y_muzzle + r, 0).
 *    - Muzzle remains completely stationary for all currents I and voltages V.
 *    - Orbit radius r varies strictly inversely with coil current I: r(I) = r0 / I.
 *    - Trajectory stays strictly enclosed within the spherical glass bulb envelope at all demonstrative currents.
 *    - Fixed straight-on front view (+Z looking to -Z, yaw=pitch=roll=0) with zero mouse sensitivity.
 *    - Entire apparatus (including base, fascia, ammeter, terminals, and leveling feet) fully visible in NDC bounds.
 *    - Coils sit entirely ABOVE the tabletop and plinth (Y_bottom = 0.45 > 0); no underground mesh segments.
 *    - Saddles sit 100% on plinth deck surface at Y = 0.34 and support coil rims at Y = 0.45 with zero gaps.
 *    - Outboard solid side slabs eliminated. Authentic spacer tie rods maintain rigid coil separation.
 *    - Copper windings are visibly exposed in coil channels, held with perimeter clamp brackets and brass bolts.
 *    - Glass envelope renders transparent with delicate Fresnel rim rather than a dark opaque disc.
 *    - Ceramic gun stem connects firmly to underside of gun barrel with zero gap; internal wiring fully enclosed.
 *    - Electron beam uses in-place pre-allocated BufferGeometry with zero heap allocations per animation frame.
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Pure Analytical Physics Functions
// ============================================================================

export interface ThomsonConstants {
  // Fundamental Physical Constants
  electronSpecificChargeMagnitude: number; // 1.75882000838e11 C/kg (CODATA 2022)
  mu0: number; // 4π * 1e-7 H/m ≈ 1.2566370614359173e-6 H/m
  speedOfLight: number; // 299792458 m/s

  // Helmholtz Coil Apparatus Specs (from IUT manual p. 9)
  coilTurnsN: number; // 130 turns per coil
  coilRadiusM: number; // 0.150 m (150 mm)
  coilSeparationM: number; // 0.150 m (150 mm)
  helmholtzFieldFactorK: number; // k = μ0 * (4/5)^(3/2) * (N / R) ≈ 7.79286114e-4 T/A
  helmholtzFieldFactorKSquared: number; // k^2 ≈ 6.07286848e-7 (T/A)^2

  // Demonstration Electrical Operating Parameters
  defaultAcceleratingVoltageV: number; // 250.0 V
  focusingCylinderVoltageW: number; // 10.0 V
  minDemonstrationCurrentA: number; // 0.9 A
  maxDemonstrationCurrentA: number; // 2.0 A
  referenceMeasurementCurrentA: number; // 1.7 A (yields ~8.05 cm diameter, matching manual p. 12)

  // Simulation & Staging Parameters
  cycleDurationSeconds: number; // 14.5 seconds per complete cycle
  modelScale: number; // 1 model unit = 0.1 m (10 cm)
  isIllustrativeDemo: boolean;
  referenceSource: string;
}

const MU0 = 4.0 * Math.PI * 1e-7;
const TURNS = 130;
const RADIUS_M = 0.150;
const HELMHOLTZ_FACTOR = MU0 * Math.pow(0.8, 1.5) * (TURNS / RADIUS_M); // ≈ 7.7928611416e-4 T/A

export const THOMSON_CONSTANTS: ThomsonConstants = {
  electronSpecificChargeMagnitude: 1.75882000838e11,
  mu0: MU0,
  speedOfLight: 299792458,
  coilTurnsN: TURNS,
  coilRadiusM: RADIUS_M,
  coilSeparationM: RADIUS_M,
  helmholtzFieldFactorK: HELMHOLTZ_FACTOR,
  helmholtzFieldFactorKSquared: HELMHOLTZ_FACTOR * HELMHOLTZ_FACTOR,
  defaultAcceleratingVoltageV: 250.0,
  focusingCylinderVoltageW: 10.0,
  minDemonstrationCurrentA: 0.9,
  maxDemonstrationCurrentA: 2.0,
  referenceMeasurementCurrentA: 1.7,
  cycleDurationSeconds: 14.5,
  modelScale: 10.0, // 1 model unit = 0.1 m
  isIllustrativeDemo: true,
  referenceSource: "دستورکار آزمایشگاه فیزیک جدید، دانشگاه صنعتی اصفهان (شهریور ۱۳۹۸)",
};

/**
 * Computes central magnetic field B (Tesla) for Helmholtz coil pair.
 * B = μ0 * (4/5)^(3/2) * (N * I / R) = k * I
 */
export function computeHelmholtzCenterField(
  currentA: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number {
  if (!Number.isFinite(currentA)) return 0;
  return constants.helmholtzFieldFactorK * currentA;
}

/**
 * Calculates non-relativistic electron speed v (m/s) from accelerating voltage V.
 * e * V = (1/2) * m_e * v^2  =>  v = sqrt(2 * (e/m_e) * V)
 */
export function calculateElectronSpeed(
  acceleratingV: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return 0;
  return Math.sqrt(2 * constants.electronSpecificChargeMagnitude * acceleratingV);
}

/**
 * Calculates electron circular orbit radius r (meters) in perpendicular magnetic field.
 * r = (m_e * v) / (e * B) = sqrt(2 * V / (e/m_e)) / (k * |I|)
 * Returns null if current is zero or non-physical.
 */
export function calculateElectronOrbitRadius(
  acceleratingV: number,
  currentA: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number | null {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return null;
  if (!Number.isFinite(currentA) || Math.abs(currentA) < 1e-6) return null;

  const speed = calculateElectronSpeed(acceleratingV, constants);
  const B = Math.abs(computeHelmholtzCenterField(currentA, constants));
  if (B <= 0) return null;

  return speed / (constants.electronSpecificChargeMagnitude * B);
}

/**
 * Calculates inferred specific charge magnitude e/m_e (C/kg) from single measurement (V, I, r).
 * e/m_e = 2 * V / (B^2 * r^2) = 2 * V / (k^2 * I^2 * r^2)
 */
export function calculateSpecificChargeFromRadius(
  acceleratingV: number,
  currentA: number,
  radiusM: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number | null {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return null;
  if (!Number.isFinite(currentA) || Math.abs(currentA) < 1e-6) return null;
  if (!Number.isFinite(radiusM) || radiusM <= 0) return null;

  const k = constants.helmholtzFieldFactorK;
  const denominator = k * k * currentA * currentA * radiusM * radiusM;
  if (denominator <= 0) return null;

  return (2 * acceleratingV) / denominator;
}

/**
 * Calculates inferred specific charge magnitude e/m_e (C/kg) from linear regression slope:
 * I = s * (1/r), where s = sqrt(2 * V / (e/m_e)) / k
 * => e/m_e = 2 * V / (k^2 * s^2)
 */
export function calculateSpecificChargeFromSlope(
  acceleratingV: number,
  slopeSI: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number | null {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return null;
  if (!Number.isFinite(slopeSI) || slopeSI <= 0) return null;

  const k = constants.helmholtzFieldFactorK;
  const denominator = k * k * slopeSI * slopeSI;
  if (denominator <= 0) return null;

  return (2 * acceleratingV) / denominator;
}

/**
 * Solves required coil current I (Amperes) to achieve an exact target orbit radius r (meters).
 * I = sqrt(2 * V / (e/m_e)) / (k * r)
 */
export function calculateIdealCurrentForRadius(
  acceleratingV: number,
  radiusM: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number | null {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return null;
  if (!Number.isFinite(radiusM) || radiusM <= 0) return null;

  const speed = calculateElectronSpeed(acceleratingV, constants);
  const numerator = speed;
  const denominator = constants.electronSpecificChargeMagnitude * constants.helmholtzFieldFactorK * radiusM;
  if (denominator <= 0) return null;

  return numerator / denominator;
}

// ============================================================================
// 2. Deterministic 12-Phase Cycle Sampler & Consistent Reference Frame
// ============================================================================

export type ThomsonPhaseName =
  | "standby" // Phase A: warm cathode standby / low field ready
  | "beam-ignition" // Phase B: beam forms cleanly and closes to 1.0 A circle
  | "initial-orbit" // Phase C: I=1.0 A stable demonstrative orbit
  | "field-ramp-1" // Phase D: I rises to ~1.25 A
  | "field-ramp-2" // Phase E: I rises to ~1.50 A
  | "bracket-align" // Phase F: I reaches 1.70 A, indicators slide into position
  | "measurement-hold" // Phase G: I=1.70 A hold, diameter ~8.05 cm readout
  | "high-field-ramp" // Phase H: I rises to 2.0 A
  | "compact-orbit-hold" // Phase I: I=2.0 A hold, minimum radius
  | "return-ramp-1" // Phase J: I falls back to ~1.5 A
  | "return-ramp-2" // Phase K: I trends back to ~1.0 A
  | "loop-settle"; // Phase L: smooth loop return to active cycle start

export interface ThomsonCycleSample {
  timeSeconds: number;
  phase: ThomsonPhaseName;
  currentA: number; // Coil current in Amperes
  fieldTesla: number; // Helmholtz center magnetic field in Tesla
  fieldMilliTesla: number; // Field in mT
  acceleratingVoltageV: number; // Anode-cathode potential in Volts
  electronSpeedMs: number; // Electron speed in m/s
  radiusM: number | null; // Trajectory radius in meters (null if I <= 0)
  radiusCm: number | null; // Trajectory radius in cm
  diameterCm: number | null; // Trajectory diameter in cm
  orbitRadiusModel: number; // Trajectory radius in Three.js model units
  orbitCenterModelY: number; // Orbit center Y coordinate in model units
  isBeamActive: boolean; // Whether electron beam is visible
  beamArcSweep: number; // Arc progression fraction [0, 1] for initial ignition
  beamOpacity: number; // Beam luminescence opacity
  indicatorActive: boolean; // Whether diameter measuring pegs are visible
  indicatorSeparationModel: number; // Distance between indicator pegs
  needleRotationRad: number; // Ammeter needle rotation angle in radians
}

/**
 * Smooth Hermite interpolation between edges
 */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Consistent Model Geometry Anchors:
// Tabletop at Y = 0.
// Leveling feet rest at Y = 0 to 0.04.
// Lower base chassis rests at Y = 0.04 to 0.22.
// Plinth deck rests at Y = 0.22 to 0.34 (top deck surface at Y = 0.34).
// Coil mounting saddles on plinth deck (depth 0.20, Z = ±0.75) support coil rims at Y = 0.45.
// Coils: radius R = 1.50, centered at Y = 1.95 (bottom at 1.95 - 1.50 = 0.45 > 0, top at 3.45).
// Bulb: centered at Y = 1.95, radius 0.95 (bottom at 1.00, neck extends down to 0.40).
// Gun muzzle: stationary at (0, 1.25, 0) inside bulb envelope.
// Ceramic stem: vertical cylinder from Y = 0.40 to Y = 1.185 (underside of gun barrel, zero gap).
export const THOMSON_MODEL_ANCHORS = {
  bulbCenterY: 1.95, // Model units (Y)
  bulbRadius: 0.95, // Model units (radius of glass sphere)
  gunMuzzleX: 0.0, // Fixed gun exit X
  gunMuzzleY: 1.25, // Fixed gun exit Y (1.95 - 0.70)
  gunMuzzleZ: 0.0, // Fixed gun exit Z
  gunBarrelRadius: 0.065, // Radius of gun cylinder
  gunStemTopY: 1.185, // 1.25 - 0.065 (exact touch to barrel underside)
  coilRadiusModel: 1.50, // Model units (R = 15 cm)
  coilSeparationModel: 1.50, // Model units (a = 15 cm)
  coilAZ: 0.75, // +a/2
  coilBZ: -0.75, // -a/2
  rulerZ: -1.05, // Model Z for measurement guide (outside spherical glass envelope: |-1.05| > 0.95)
};

/**
 * Pure deterministic sampler for the 12-phase Thomson cycle.
 * Same input tSeconds always yields identical physical and geometric state.
 */
export function sampleThomsonCycle(
  tSeconds: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): ThomsonCycleSample {
  const totalDuration = constants.cycleDurationSeconds;
  const t = ((tSeconds % totalDuration) + totalDuration) % totalDuration;
  const V = constants.defaultAcceleratingVoltageV;
  const speed = calculateElectronSpeed(V, constants);

  let phase: ThomsonPhaseName = "standby";
  let currentA = 0.0;
  let isBeamActive = false;
  let beamArcSweep = 1.0;
  let beamOpacity = 0.0;
  let indicatorActive = false;

  // 12-Phase Micro-Storyboard:
  // Phase A: 0.0 - 0.8s (standby cathode heating, zero coil current)
  if (t < 0.8) {
    phase = "standby";
    currentA = 0.0;
    isBeamActive = false;
    beamArcSweep = 0.0;
    beamOpacity = 0.0;
    indicatorActive = false;
  }
  // Phase B: 0.8 - 1.8s (ignition & current ramp 0 -> 1.0 A)
  else if (t < 1.8) {
    phase = "beam-ignition";
    const p = (t - 0.8) / 1.0;
    const eased = smoothstep(0, 1, p);
    currentA = 0.0 + 1.0 * eased;
    isBeamActive = currentA >= 0.85;
    beamArcSweep = Math.min(1.0, 0.25 + 0.75 * eased);
    beamOpacity = 0.90 * eased;
    indicatorActive = false;
  }
  // Phase C: 1.8 - 3.0s (initial orbit at 1.0 A)
  else if (t < 3.0) {
    phase = "initial-orbit";
    currentA = 1.0;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.90;
    indicatorActive = false;
  }
  // Phase D: 3.0 - 4.5s (ramp 1.0 -> 1.25 A)
  else if (t < 4.5) {
    phase = "field-ramp-1";
    const p = (t - 3.0) / 1.5;
    const eased = smoothstep(0, 1, p);
    currentA = 1.0 + 0.25 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.92;
    indicatorActive = false;
  }
  // Phase E: 4.5 - 6.0s (ramp 1.25 -> 1.50 A)
  else if (t < 6.0) {
    phase = "field-ramp-2";
    const p = (t - 4.5) / 1.5;
    const eased = smoothstep(0, 1, p);
    currentA = 1.25 + 0.25 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.94;
    indicatorActive = false;
  }
  // Phase F: 6.0 - 7.0s (ramp 1.50 -> 1.70 A, indicators slide into position)
  else if (t < 7.0) {
    phase = "bracket-align";
    const p = (t - 6.0) / 1.0;
    const eased = smoothstep(0, 1, p);
    currentA = 1.50 + 0.20 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.95;
    indicatorActive = true;
  }
  // Phase G: 7.0 - 8.2s (measurement hold at 1.70 A, diameter ~8.05 cm)
  else if (t < 8.2) {
    phase = "measurement-hold";
    currentA = 1.70;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.98;
    indicatorActive = true;
  }
  // Phase H: 8.2 - 9.4s (high-field ramp 1.70 -> 2.00 A)
  else if (t < 9.4) {
    phase = "high-field-ramp";
    const p = (t - 8.2) / 1.2;
    const eased = smoothstep(0, 1, p);
    currentA = 1.70 + 0.30 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.98;
    indicatorActive = false;
  }
  // Phase I: 9.4 - 10.6s (compact orbit hold at 2.00 A)
  else if (t < 10.6) {
    phase = "compact-orbit-hold";
    currentA = 2.00;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.98;
    indicatorActive = false;
  }
  // Phase J: 10.6 - 12.0s (ramp down 2.00 -> 1.50 A)
  else if (t < 12.0) {
    phase = "return-ramp-1";
    const p = (t - 10.6) / 1.4;
    const eased = smoothstep(0, 1, p);
    currentA = 2.00 - 0.50 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.94;
    indicatorActive = false;
  }
  // Phase K: 12.0 - 13.4s (ramp down 1.50 -> 1.00 A)
  else if (t < 13.4) {
    phase = "return-ramp-2";
    const p = (t - 12.0) / 1.4;
    const eased = smoothstep(0, 1, p);
    currentA = 1.50 - 0.50 * eased;
    isBeamActive = true;
    beamArcSweep = 1.0;
    beamOpacity = 0.90;
    indicatorActive = false;
  }
  // Phase L: 13.4 - 14.5s (loop settle: smoothly decay to cycle baseline)
  else {
    phase = "loop-settle";
    const p = (t - 13.4) / 1.1;
    const eased = smoothstep(0, 1, p);
    currentA = 1.00 * (1.0 - eased);
    isBeamActive = currentA >= 0.85;
    beamArcSweep = Math.max(0.0, 1.0 - 0.75 * eased);
    beamOpacity = Math.max(0.0, 0.90 * (1.0 - eased));
    indicatorActive = false;
  }

  // Exact Physical SI Quantities (B = k*I, r = v/( (e/m)*B ))
  const B = computeHelmholtzCenterField(currentA, constants);
  const physicalRadiusM = currentA > 1e-4 ? calculateElectronOrbitRadius(V, currentA, constants) : null;
  const radiusM = physicalRadiusM;
  const radiusCm = radiusM !== null ? radiusM * 100.0 : null;
  const diameterCm = radiusCm !== null ? radiusCm * 2.0 : null;

  // Visual orbit representation: when beam is active (I >= 0.85 A), model radius follows physical r
  // For unlit or low current (< 0.85 A), model radius defaults to the 1.0 A benchmark radius (0.06842 m)
  // preventing non-physical visual radius blowup when current transitions through low values.
  const activeRadiusM =
    currentA >= 0.85 && physicalRadiusM !== null && physicalRadiusM <= 0.0765
      ? physicalRadiusM
      : 0.06842;
  const orbitRadiusModel = activeRadiusM * constants.modelScale;
  const orbitCenterModelY = THOMSON_MODEL_ANCHORS.gunMuzzleY + orbitRadiusModel;

  // Analog Ammeter Needle Deflection: 0 to 2.5 A scaled to -45° to +45° (-0.785 to +0.785 rad)
  const needleFraction = Math.max(0, Math.min(1, currentA / 2.5));
  const needleRotationRad = -0.785 + needleFraction * 1.57;

  return {
    timeSeconds: t,
    phase,
    currentA,
    fieldTesla: B,
    fieldMilliTesla: B * 1000.0,
    acceleratingVoltageV: V,
    electronSpeedMs: speed,
    radiusM,
    radiusCm,
    diameterCm,
    orbitRadiusModel,
    orbitCenterModelY,
    isBeamActive,
    beamArcSweep,
    beamOpacity,
    indicatorActive,
    indicatorSeparationModel: orbitRadiusModel * 2.0,
    needleRotationRad,
  };
}

// ============================================================================
// 3. Coordinate System & Geometry Invariants Verification Helper
// ============================================================================

export interface ThomsonGeometryDiagnostics {
  gunMuzzleWorld: THREE.Vector3;
  orbitCenterWorld: THREE.Vector3;
  orbitRadiusWorld: number;
  orbitTopWorld: THREE.Vector3;
  orbitLeftWorld: THREE.Vector3;
  orbitRightWorld: THREE.Vector3;
  coilACenterWorld: THREE.Vector3;
  coilBCenterWorld: THREE.Vector3;
  coilSeparationWorld: number;
  coilBottomLowestWorldY: number;
  bulbCenterWorld: THREE.Vector3;
  bulbRadiusWorld: number;
  isOrbitInsideBulb: boolean;
  baseFeetLowestY: number;
}

/**
 * Computes exact 3D world positions of apparatus landmarks for physical invariant tests.
 */
export function computeThomsonGeometry(
  sample: ThomsonCycleSample,
  baseWorldOffset = new THREE.Vector3(0, 0, 0),
): ThomsonGeometryDiagnostics {
  const anchors = THOMSON_MODEL_ANCHORS;
  const muzzle = new THREE.Vector3(
    anchors.gunMuzzleX,
    anchors.gunMuzzleY,
    anchors.gunMuzzleZ,
  ).add(baseWorldOffset);

  const center = new THREE.Vector3(
    anchors.gunMuzzleX,
    sample.orbitCenterModelY,
    anchors.gunMuzzleZ,
  ).add(baseWorldOffset);

  const r = sample.orbitRadiusModel;
  const top = center.clone().add(new THREE.Vector3(0, r, 0));
  const left = center.clone().add(new THREE.Vector3(-r, 0, 0));
  const right = center.clone().add(new THREE.Vector3(r, 0, 0));

  const bulbCenter = new THREE.Vector3(0, anchors.bulbCenterY, 0).add(baseWorldOffset);
  const coilACenter = new THREE.Vector3(0, anchors.bulbCenterY, anchors.coilAZ).add(baseWorldOffset);
  const coilBCenter = new THREE.Vector3(0, anchors.bulbCenterY, anchors.coilBZ).add(baseWorldOffset);
  const coilBottomY = anchors.bulbCenterY - anchors.coilRadiusModel + baseWorldOffset.y;

  // Check if all orbit landmarks lie strictly inside bulb sphere:
  const maxDistanceFromBulbCenter = Math.max(
    muzzle.distanceTo(bulbCenter),
    top.distanceTo(bulbCenter),
    left.distanceTo(bulbCenter),
    right.distanceTo(bulbCenter),
  );
  const isOrbitInsideBulb = maxDistanceFromBulbCenter < anchors.bulbRadius;

  return {
    gunMuzzleWorld: muzzle,
    orbitCenterWorld: center,
    orbitRadiusWorld: r,
    orbitTopWorld: top,
    orbitLeftWorld: left,
    orbitRightWorld: right,
    coilACenterWorld: coilACenter,
    coilBCenterWorld: coilBCenter,
    coilSeparationWorld: Math.abs(anchors.coilAZ - anchors.coilBZ),
    coilBottomLowestWorldY: coilBottomY,
    bulbCenterWorld: bulbCenter,
    bulbRadiusWorld: anchors.bulbRadius,
    isOrbitInsideBulb,
    baseFeetLowestY: baseWorldOffset.y,
  };
}

// ============================================================================
// 4. Thomson Apparatus 3D Scene Implementation
// ============================================================================

export type ThomsonLayoutMode = "desktop" | "tablet" | "mobile";

export function resolveThomsonLayoutMode(windowWidth: number): ThomsonLayoutMode {
  if (windowWidth >= 900) return "desktop";
  if (windowWidth >= 700) return "tablet";
  return "mobile";
}

export interface ThomsonFramingDiagnostics {
  layoutMode: ThomsonLayoutMode;
  stageAspect: number;
  cameraDistance: number;
  cameraFov: number;
  isFullyContained: boolean;
  cameraRotation: { x: number; y: number; z: number };
  landmarks: Record<string, { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number }>;
  bounds: {
    minNdcX: number;
    maxNdcX: number;
    minNdcY: number;
    maxNdcY: number;
  };
  currentAppliedA: number;
  orbitRadiusCm: number | null;
}

export class ThomsonElectronBeamScene implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // State Management
  private state: CourseVisualState = "loading";
  private isRunning = false;
  private isDisposed = false;
  private isContextLost = false;
  private animationFrameId: number | null = null;
  private lastTimeSeconds = 0;
  private accumulatedTimeSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private currentLayoutMode: ThomsonLayoutMode = "desktop";

  // Observers & Listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private boundVisibilityChange: () => void;
  private boundReducedMotionChange: (e: MediaQueryListEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  // Scene Graph Groups
  private rootGroup: THREE.Group;
  private baseGroup: THREE.Group;
  private coilsGroup: THREE.Group;
  private bulbGroup: THREE.Group;
  private gunGroup: THREE.Group;
  private trackGroup: THREE.Group;
  private measurementGroup: THREE.Group;

  // Dynamic Scene Elements
  private needleMesh: THREE.Mesh | null = null;
  private currentReadoutCanvas: HTMLCanvasElement | null = null;
  private currentReadoutTexture: THREE.CanvasTexture | null = null;
  private currentReadoutMaterial: THREE.MeshBasicMaterial | null = null;
  private lastRenderedReadoutText = "";

  // 3D Luminous Gas Beam Tube Meshes & Pre-allocated Buffers
  private beamCoreMesh: THREE.Mesh | null = null;
  private beamHaloMesh: THREE.Mesh | null = null;
  private beamCoreMaterial: THREE.MeshBasicMaterial | null = null;
  private beamHaloMaterial: THREE.MeshBasicMaterial | null = null;
  private beamCoreGeometry: THREE.BufferGeometry | null = null;
  private beamHaloGeometry: THREE.BufferGeometry | null = null;
  private beamCorePositions: Float32Array | null = null;
  private beamCoreNormals: Float32Array | null = null;
  private beamHaloPositions: Float32Array | null = null;
  private beamHaloNormals: Float32Array | null = null;
  private lastBeamRadius = -1;
  private lastBeamArcSweep = -1;

  // Measurement Guide Caliper Indicators
  private rulerSliderBar: THREE.Mesh | null = null;
  private leftIndicatorPeg: THREE.Mesh | null = null;
  private rightIndicatorPeg: THREE.Mesh | null = null;
  private dimensionLine: THREE.Line | null = null;

  // Disposables Tracker
  private disposables: Array<{ dispose: () => void }> = [];
  private lastAppliedSample: ThomsonCycleSample;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);

    this.rootGroup = new THREE.Group();
    this.baseGroup = new THREE.Group();
    this.coilsGroup = new THREE.Group();
    this.bulbGroup = new THREE.Group();
    this.gunGroup = new THREE.Group();
    this.trackGroup = new THREE.Group();
    this.measurementGroup = new THREE.Group();

    this.rootGroup.add(this.baseGroup);
    this.rootGroup.add(this.coilsGroup);
    this.rootGroup.add(this.bulbGroup);
    this.rootGroup.add(this.gunGroup);
    this.rootGroup.add(this.trackGroup);
    this.rootGroup.add(this.measurementGroup);
    this.scene.add(this.rootGroup);

    // Initial benchmark sample
    this.lastAppliedSample = sampleThomsonCycle(7.5);

    this.boundVisibilityChange = this.onVisibilityChange.bind(this);
    this.boundReducedMotionChange = this.onReducedMotionChange.bind(this);
    this.boundContextLost = this.onContextLost.bind(this);
    this.boundContextRestored = this.onContextRestored.bind(this);
  }

  private trackDisposable<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public async mount(): Promise<void> {
    if (this.isDisposed) return;

    // 1. Create WebGL canvas
    this.canvas = document.createElement("canvas");
    this.canvas.className = "modern-physics-thomson-hero-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.setAttribute("tabindex", "-1");
    this.container.appendChild(this.canvas);

    // 2. Initialize Three.js WebGLRenderer
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
    } catch {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      const fallback = this.container.querySelector(".course-static-fallback") as HTMLElement | null;
      if (fallback) fallback.hidden = false;
      return;
    }

    // 3. Assemble Physical Apparatus
    this.setupLighting();
    this.buildBaseAssembly();
    this.buildHelmholtzCoils();
    this.buildGlassBulbAndNeck();
    this.buildElectronGunAssembly();
    this.buildElectronTrajectory();
    this.buildMeasurementGuide();

    // 4. Initial Active Render (immediately illuminated in 1.70 A benchmark state)
    this.applyPhysicalState(sampleThomsonCycle(7.5));

    // 5. Setup Observers and Listeners
    this.setupEventListeners();
    this.handleResize();

    // 6. Evaluate Motion Preferences
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.render();
    } else {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      this.startAnimationLoop();
    }

    this.container.setAttribute("data-ready", "true");
    (this.container as HTMLElement & { __modernPhysicsThomsonSim?: ThomsonElectronBeamScene }).__modernPhysicsThomsonSim = this;
  }

  private setupLighting(): void {
    // Symmetrical key, fill, and rim lights for frontal apparatus view
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3.5, 4.5, 5.0);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbad2ee, 0.9);
    fillLight.position.set(-3.5, 4.0, 5.0);
    this.scene.add(fillLight);

    const backRimLight = new THREE.DirectionalLight(0x56d8f5, 1.2);
    backRimLight.position.set(0.0, 3.5, -4.5);
    this.scene.add(backRimLight);

    const hemisphereLight = new THREE.HemisphereLight(0x283850, 0x0c121e, 1.0);
    this.scene.add(hemisphereLight);
  }

  private buildBaseAssembly(): void {
    // Structural ruby powder-coated chassis & deck
    const rubyMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x581420, // Deep laboratory ruby
        roughness: 0.40,
        metalness: 0.30,
      }),
    );

    const plinthMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x18202c, // Dark anodized equipment deck
        roughness: 0.45,
        metalness: 0.50,
      }),
    );

    const padMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x111620, // High-friction rubber leveling feet
        roughness: 0.85,
        metalness: 0.10,
      }),
    );

    const charcoalFasciaMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x151c27,
        roughness: 0.60,
        metalness: 0.25,
      }),
    );

    const chromeMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd8e4f0,
        roughness: 0.18,
        metalness: 0.88,
      }),
    );

    const redJackMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd92d3e,
        roughness: 0.35,
        metalness: 0.20,
      }),
    );

    const blackJackMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x141a24,
        roughness: 0.40,
        metalness: 0.20,
      }),
    );

    // 1. Floor Contact Shadow (Y = 0.001)
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
      grad.addColorStop(0, "rgba(0, 0, 0, 0.50)");
      grad.addColorStop(0.5, "rgba(0, 0, 0, 0.22)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0.0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(3.6, 2.6));
    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, 0.001, 0.0);
    this.baseGroup.add(shadowMesh);

    // 2. Rubber Leveling Feet (Touching Y = 0 to 0.04, center at Y = 0.02)
    // 4 feet positioned within lower chassis footprint
    const padGeo = this.trackDisposable(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 16));
    const padPositions = [
      [-1.05, 0.02, 0.75],
      [1.05, 0.02, 0.75],
      [-1.05, 0.02, -0.75],
      [1.05, 0.02, -0.75],
    ];
    for (const [px, py, pz] of padPositions) {
      const pad = new THREE.Mesh(padGeo, padMaterial);
      pad.position.set(px, py, pz);
      this.baseGroup.add(pad);
    }

    // 3. Lower Chassis (Y = 0.04 to 0.22, height = 0.18, center = 0.13, depth = 1.86)
    // Spans X in [-1.20, 1.20], Z in [-0.93, 0.93]
    const lowerBaseGeo = this.trackDisposable(new THREE.BoxGeometry(2.40, 0.18, 1.86));
    const lowerBase = new THREE.Mesh(lowerBaseGeo, rubyMaterial);
    lowerBase.position.set(0, 0.13, 0);
    this.baseGroup.add(lowerBase);

    // 4. Upper Equipment Plinth Deck (Y = 0.22 to 0.34, height = 0.12, center = 0.28, depth = 1.80)
    // Top surface at Y = 0.34 solidly supports saddles at Z = ±0.75 (span [-0.90, 0.90])
    const plinthGeo = this.trackDisposable(new THREE.BoxGeometry(2.10, 0.12, 1.80));
    const plinth = new THREE.Mesh(plinthGeo, plinthMaterial);
    plinth.position.set(0, 0.28, 0);
    this.baseGroup.add(plinth);

    // 5. Front Control Panel Fascia (facing +Z at front edge of chassis)
    const fasciaZ = 0.94;
    const fasciaGeo = this.trackDisposable(new THREE.BoxGeometry(1.80, 0.12, 0.035));
    const fascia = new THREE.Mesh(fasciaGeo, charcoalFasciaMaterial);
    fascia.position.set(0, 0.13, fasciaZ);
    this.baseGroup.add(fascia);

    // Terminal Posts
    const jackGeo = this.trackDisposable(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 16));
    const redJack = new THREE.Mesh(jackGeo, redJackMaterial);
    redJack.rotation.x = Math.PI / 2;
    redJack.position.set(-0.60, 0.13, fasciaZ + 0.03);
    this.baseGroup.add(redJack);

    const blackJack = new THREE.Mesh(jackGeo, blackJackMaterial);
    blackJack.rotation.x = Math.PI / 2;
    blackJack.position.set(-0.44, 0.13, fasciaZ + 0.03);
    this.baseGroup.add(blackJack);

    // Terminal Bore Pins
    const boreGeo = this.trackDisposable(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 12));
    const redBore = new THREE.Mesh(boreGeo, chromeMaterial);
    redBore.rotation.x = Math.PI / 2;
    redBore.position.set(-0.60, 0.13, fasciaZ + 0.035);
    this.baseGroup.add(redBore);

    const blackBore = new THREE.Mesh(boreGeo, chromeMaterial);
    blackBore.rotation.x = Math.PI / 2;
    blackBore.position.set(-0.44, 0.13, fasciaZ + 0.035);
    this.baseGroup.add(blackBore);

    // Power Toggle Switch & Green Status LED
    const switchBaseGeo = this.trackDisposable(new THREE.BoxGeometry(0.06, 0.06, 0.02));
    const switchBase = new THREE.Mesh(switchBaseGeo, chromeMaterial);
    switchBase.position.set(-0.74, 0.13, fasciaZ + 0.02);
    this.baseGroup.add(switchBase);

    const switchLeverGeo = this.trackDisposable(new THREE.CylinderGeometry(0.008, 0.012, 0.04, 8));
    const switchLever = new THREE.Mesh(switchLeverGeo, chromeMaterial);
    switchLever.rotation.x = Math.PI / 3;
    switchLever.position.set(-0.74, 0.14, fasciaZ + 0.04);
    this.baseGroup.add(switchLever);

    const ledGeo = this.trackDisposable(new THREE.SphereGeometry(0.018, 12, 12));
    const ledMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x22cc55 }));
    const ledMesh = new THREE.Mesh(ledGeo, ledMat);
    ledMesh.position.set(-0.74, 0.08, fasciaZ + 0.02);
    this.baseGroup.add(ledMesh);

    // Moving-Coil Ammeter Dial Bezel
    const bezelGeo = this.trackDisposable(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 24));
    const dialBezel = new THREE.Mesh(bezelGeo, chromeMaterial);
    dialBezel.rotation.x = Math.PI / 2;
    dialBezel.position.set(0.48, 0.13, fasciaZ + 0.02);
    this.baseGroup.add(dialBezel);

    const dialFaceGeo = this.trackDisposable(new THREE.CircleGeometry(0.125, 24));
    const dialFaceMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x090d14 }));
    const dialFace = new THREE.Mesh(dialFaceGeo, dialFaceMat);
    dialFace.position.set(0.48, 0.13, fasciaZ + 0.032);
    this.baseGroup.add(dialFace);

    // Ammeter Needle
    const needleGeo = this.trackDisposable(new THREE.CylinderGeometry(0.004, 0.008, 0.10, 8));
    needleGeo.translate(0, 0.05, 0); // pivot at base
    const needleMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x56d8f5 }));
    this.needleMesh = new THREE.Mesh(needleGeo, needleMat);
    this.needleMesh.position.set(0.48, 0.13, fasciaZ + 0.036);
    this.baseGroup.add(this.needleMesh);

    // Digital Current Readout Screen (CanvasTexture)
    this.currentReadoutCanvas = document.createElement("canvas");
    this.currentReadoutCanvas.width = 128;
    this.currentReadoutCanvas.height = 64;
    this.currentReadoutTexture = this.trackDisposable(new THREE.CanvasTexture(this.currentReadoutCanvas));
    this.currentReadoutMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: this.currentReadoutTexture,
        transparent: true,
      }),
    );
    const readoutGeo = this.trackDisposable(new THREE.PlaneGeometry(0.24, 0.10));
    const readoutMesh = new THREE.Mesh(readoutGeo, this.currentReadoutMaterial);
    readoutMesh.position.set(0.04, 0.13, fasciaZ + 0.02);
    this.baseGroup.add(readoutMesh);
    this.updateCurrentReadout(1.70);

    // Engraved Specification Nameplate
    const nameplateCanvas = document.createElement("canvas");
    nameplateCanvas.width = 256;
    nameplateCanvas.height = 32;
    const npCtx = nameplateCanvas.getContext("2d");
    if (npCtx) {
      npCtx.fillStyle = "#101622";
      npCtx.fillRect(0, 0, 256, 32);
      npCtx.fillStyle = "#9cb2cc";
      npCtx.font = "bold 13px sans-serif";
      npCtx.textAlign = "center";
      npCtx.fillText("I.U.T. MODERN PHYSICS — THOMSON e/m", 128, 20);
    }
    const npTex = this.trackDisposable(new THREE.CanvasTexture(nameplateCanvas));
    const npMat = this.trackDisposable(new THREE.MeshBasicMaterial({ map: npTex }));
    const nameplateGeo = this.trackDisposable(new THREE.PlaneGeometry(0.85, 0.038));
    const nameplateMesh = new THREE.Mesh(nameplateGeo, npMat);
    nameplateMesh.position.set(0, 0.045, fasciaZ - 0.005);
    this.baseGroup.add(nameplateMesh);
  }

  private updateCurrentReadout(currentA: number): void {
    if (!this.currentReadoutCanvas || !this.currentReadoutTexture) return;

    const formattedText = `${currentA.toFixed(2)} A`;
    if (formattedText === this.lastRenderedReadoutText) return; // Cache check: avoid redundant texture uploads
    this.lastRenderedReadoutText = formattedText;

    const ctx = this.currentReadoutCanvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#090d14";
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = "rgba(86, 216, 245, 0.35)";
    ctx.strokeRect(2, 2, 124, 60);

    ctx.fillStyle = "#56d8f5";
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText(formattedText, 64, 40);

    ctx.fillStyle = "#8aa0b8";
    ctx.font = "11px sans-serif";
    ctx.fillText("COIL CURRENT", 64, 56);

    this.currentReadoutTexture.needsUpdate = true;
  }

  private buildHelmholtzCoils(): void {
    // Anodized aluminum structural frame
    const coilRimMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8898a8,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );

    // Rich, warm metallic copper winding band
    const copperMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd97438,
        roughness: 0.35,
        metalness: 0.88,
      }),
    );

    // Structural steel brackets & mounting saddles
    const structMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2c3848,
        roughness: 0.45,
        metalness: 0.45,
      }),
    );

    const brassBoltMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd4a044,
        roughness: 0.25,
        metalness: 0.80,
      }),
    );

    const cableMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x121620,
        roughness: 0.70,
        metalness: 0.10,
      }),
    );

    const R = THOMSON_MODEL_ANCHORS.coilRadiusModel; // 1.50
    const centerY = THOMSON_MODEL_ANCHORS.bulbCenterY; // 1.95
    const zOffsets = [THOMSON_MODEL_ANCHORS.coilAZ, THOMSON_MODEL_ANCHORS.coilBZ]; // +0.75, -0.75

    // Build two coaxial circular Helmholtz coils
    for (let i = 0; i < 2; i++) {
      const zPos = zOffsets[i];
      const hoopGroup = new THREE.Group();
      hoopGroup.position.set(0, centerY, zPos);

      // 1. Structural Outer Rim / Channel (Radius R + 0.03)
      const outerRimGeo = this.trackDisposable(new THREE.TorusGeometry(R + 0.03, 0.035, 16, 64));
      const outerRim = new THREE.Mesh(outerRimGeo, coilRimMaterial);
      hoopGroup.add(outerRim);

      // 2. Structural Inner Hub / Channel (Radius R - 0.03)
      const innerRimGeo = this.trackDisposable(new THREE.TorusGeometry(R - 0.03, 0.025, 16, 64));
      const innerRim = new THREE.Mesh(innerRimGeo, coilRimMaterial);
      hoopGroup.add(innerRim);

      // 3. Exposed Copper Winding Pack (Directly visible in coil channel, radius R)
      const copperGeo = this.trackDisposable(new THREE.TorusGeometry(R, 0.042, 16, 64));
      const copperMesh = new THREE.Mesh(copperGeo, copperMaterial);
      hoopGroup.add(copperMesh);

      // 4. Perimeter Clamp Brackets (6 brackets with brass fastening bolts)
      const clampGeo = this.trackDisposable(new THREE.BoxGeometry(0.08, 0.14, 0.09));
      const boltGeo = this.trackDisposable(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8));
      for (let b = 0; b < 6; b++) {
        const angle = (b * Math.PI) / 3 + Math.PI / 6;
        const bx = R * Math.cos(angle);
        const by = R * Math.sin(angle);

        const clampMesh = new THREE.Mesh(clampGeo, structMaterial);
        clampMesh.position.set(bx, by, 0);
        clampMesh.rotation.z = angle;
        hoopGroup.add(clampMesh);

        const boltMesh = new THREE.Mesh(boltGeo, brassBoltMaterial);
        boltMesh.position.set(bx, by, 0);
        boltMesh.rotation.x = Math.PI / 2;
        hoopGroup.add(boltMesh);
      }

      // 5. Heavy Mounting Saddle connecting coil bottom (Y = 0.45) down to Plinth Deck (Y = 0.34)
      // Saddle extends from Y = -R = -1.50 (world Y = 0.45) down to Y = -R - 0.11 (world Y = 0.34)
      // Saddles sit 100% on plinth deck surface at Y = 0.34
      const saddleGeo = this.trackDisposable(new THREE.BoxGeometry(0.32, 0.11, 0.20));
      const saddleMesh = new THREE.Mesh(saddleGeo, structMaterial);
      saddleMesh.position.set(0, -R - 0.055, 0);
      hoopGroup.add(saddleMesh);

      // 6. Coil Lead Terminal Block
      const termGeo = this.trackDisposable(new THREE.BoxGeometry(0.06, 0.08, 0.06));
      const termMesh = new THREE.Mesh(termGeo, structMaterial);
      termMesh.position.set(0.14, -R + 0.08, 0);
      hoopGroup.add(termMesh);

      this.coilsGroup.add(hoopGroup);
    }

    // 7. Authentic Structural Tie Rod Spacers connecting Coil A and Coil B (separation a = 1.50)
    // 4 rigid cross-bracing tie rods holding the Helmholtz geometry solidly at top, bottom, and sides
    const tieRodGeo = this.trackDisposable(new THREE.CylinderGeometry(0.024, 0.024, 1.50, 16));

    // Top tie rod (Y = 1.95 + 1.50 = 3.45)
    const topTie = new THREE.Mesh(tieRodGeo, structMaterial);
    topTie.rotation.x = Math.PI / 2;
    topTie.position.set(0, centerY + R, 0);
    this.coilsGroup.add(topTie);

    // Bottom tie rod (Y = 1.95 - 1.50 = 0.45)
    const bottomTie = new THREE.Mesh(tieRodGeo, structMaterial);
    bottomTie.rotation.x = Math.PI / 2;
    bottomTie.position.set(0, centerY - R, 0);
    this.coilsGroup.add(bottomTie);

    // Left tie rod (X = -1.50, Y = 1.95)
    const leftTie = new THREE.Mesh(tieRodGeo, structMaterial);
    leftTie.rotation.x = Math.PI / 2;
    leftTie.position.set(-R, centerY, 0);
    this.coilsGroup.add(leftTie);

    // Right tie rod (X = +1.50, Y = 1.95)
    const rightTie = new THREE.Mesh(tieRodGeo, structMaterial);
    rightTie.rotation.x = Math.PI / 2;
    rightTie.position.set(R, centerY, 0);
    this.coilsGroup.add(rightTie);

    // 8. Flexible Insulated Power Cables connecting front terminals to coils
    const cableCurveA = [
      new THREE.Vector3(-0.60, 0.20, 0.94),
      new THREE.Vector3(-0.45, 0.26, 0.85),
      new THREE.Vector3(-0.15, 0.32, 0.80),
      new THREE.Vector3(0.14, centerY - R + 0.08, zOffsets[0]),
    ];
    const cableGeoA = this.trackDisposable(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cableCurveA), 24, 0.016, 8, false),
    );
    this.coilsGroup.add(new THREE.Mesh(cableGeoA, cableMaterial));

    const cableCurveB = [
      new THREE.Vector3(-0.44, 0.20, 0.94),
      new THREE.Vector3(-0.30, 0.26, 0.50),
      new THREE.Vector3(-0.05, 0.32, -0.20),
      new THREE.Vector3(0.14, centerY - R + 0.08, zOffsets[1]),
    ];
    const cableGeoB = this.trackDisposable(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cableCurveB), 24, 0.016, 8, false),
    );
    this.coilsGroup.add(new THREE.Mesh(cableGeoB, cableMaterial));
  }

  private buildGlassBulbAndNeck(): void {
    const bulbR = THOMSON_MODEL_ANCHORS.bulbRadius; // 0.95
    const centerY = THOMSON_MODEL_ANCHORS.bulbCenterY; // 1.95

    // Pristine, transparent laboratory glass material (no murky dark disk!)
    const glassMaterial = this.trackDisposable(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6f4fe,
        roughness: 0.03,
        metalness: 0.05,
        transmission: 0.96,
        opacity: 0.12,
        transparent: true,
        reflectivity: 0.60,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
      }),
    );

    // Delicate Fresnel Rim Shell on Sphere Edge to give distinct spherical volume
    const rimShaderMat = this.trackDisposable(
      new THREE.ShaderMaterial({
        uniforms: {
          rimColor: { value: new THREE.Color(0x80d8ff) },
          power: { value: 2.8 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPosition = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 rimColor;
          uniform float power;
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            vec3 normal = normalize(vNormal);
            vec3 viewDir = normalize(vViewPosition);
            float rim = 1.0 - max(0.0, dot(normal, viewDir));
            rim = pow(rim, power);
            gl_FragColor = vec4(rimColor, rim * 0.30);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );

    const socketMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1e2736,
        roughness: 0.40,
        metalness: 0.65,
      }),
    );

    const ferruleMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb5c6d8,
        roughness: 0.22,
        metalness: 0.85,
      }),
    );

    // 1. Transparent Spherical Glass Envelope
    const sphereGeo = this.trackDisposable(new THREE.SphereGeometry(bulbR, 48, 36));
    const glassSphere = new THREE.Mesh(sphereGeo, glassMaterial);
    glassSphere.position.set(0, centerY, 0);
    this.bulbGroup.add(glassSphere);

    // 2. Fresnel Rim Edge Glow
    const rimMesh = new THREE.Mesh(sphereGeo, rimShaderMat);
    rimMesh.position.set(0, centerY, 0);
    this.bulbGroup.add(rimMesh);

    // 3. Cylindrical Glass Neck extending down into Socket (bottom at 1.95 - 0.95 = 1.00 down to 0.40)
    const neckLength = 0.62;
    const neckGeo = this.trackDisposable(new THREE.CylinderGeometry(0.18, 0.18, neckLength, 24, 1, true));
    const neckMesh = new THREE.Mesh(neckGeo, glassMaterial);
    neckMesh.position.set(0, 1.00 - neckLength / 2 + 0.05, 0);
    this.bulbGroup.add(neckMesh);

    // 4. Metal Ferrule Collar at glass junction
    const ferruleGeo = this.trackDisposable(new THREE.TorusGeometry(0.185, 0.016, 12, 24));
    const ferruleMesh = new THREE.Mesh(ferruleGeo, ferruleMaterial);
    ferruleMesh.rotation.x = Math.PI / 2;
    ferruleMesh.position.set(0, 1.00, 0);
    this.bulbGroup.add(ferruleMesh);

    // 5. Heavy Tube Socket Collar firmly mounted on Plinth Deck (Deck Y = 0.34, Collar height = 0.14)
    const socketGeo = this.trackDisposable(new THREE.CylinderGeometry(0.24, 0.26, 0.14, 24));
    const socketMesh = new THREE.Mesh(socketGeo, socketMaterial);
    socketMesh.position.set(0, 0.34 + 0.07, 0);
    this.bulbGroup.add(socketMesh);
  }

  private buildElectronGunAssembly(): void {
    const gunMetalMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x90a2b6,
        roughness: 0.25,
        metalness: 0.85,
      }),
    );

    const ceramicMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xe8edf2, // Ceramic insulator bushing
        roughness: 0.55,
        metalness: 0.10,
      }),
    );

    const filamentGlowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0xff8833 }), // Warm cathode filament glow
    );

    const muzzleY = THOMSON_MODEL_ANCHORS.gunMuzzleY; // 1.25
    const barrelRadius = THOMSON_MODEL_ANCHORS.gunBarrelRadius; // 0.065
    const stemTopY = THOMSON_MODEL_ANCHORS.gunStemTopY; // 1.185 (exact touch to barrel underside)

    // 1. Vertical Ceramic Support Stem (extends from socket Y = 0.40 up to barrel underside at Y = 1.185, ZERO GAP)
    const stemHeight = stemTopY - 0.40; // 0.785
    const stemGeo = this.trackDisposable(new THREE.CylinderGeometry(0.048, 0.058, stemHeight, 16));
    const stemMesh = new THREE.Mesh(stemGeo, ceramicMat);
    stemMesh.position.set(0, 0.40 + stemHeight / 2, 0);
    this.gunGroup.add(stemMesh);

    // 2. Horizontal Hollow Electron Gun Barrel (fires along +X, muzzle at X = 0)
    const barrelLength = 0.30;
    const barrelGeo = this.trackDisposable(
      new THREE.CylinderGeometry(barrelRadius, barrelRadius, barrelLength, 24, 1, true),
    );
    const barrelMesh = new THREE.Mesh(barrelGeo, gunMetalMat);
    barrelMesh.rotation.z = Math.PI / 2;
    barrelMesh.position.set(-barrelLength / 2, muzzleY, 0);
    this.gunGroup.add(barrelMesh);

    // 3. Heated Cathode Cylinder with warm filament glow inside barrel
    const cathodeGeo = this.trackDisposable(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12));
    const cathodeMesh = new THREE.Mesh(cathodeGeo, gunMetalMat);
    cathodeMesh.rotation.z = Math.PI / 2;
    cathodeMesh.position.set(-0.25, muzzleY, 0);
    this.gunGroup.add(cathodeMesh);

    const filamentGeo = this.trackDisposable(new THREE.SphereGeometry(0.015, 8, 8));
    const filamentMesh = new THREE.Mesh(filamentGeo, filamentGlowMat);
    filamentMesh.position.set(-0.24, muzzleY, 0);
    this.gunGroup.add(filamentMesh);

    // 4. Wehnelt Focusing Cylinder Sleeve
    const focusGeo = this.trackDisposable(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 20));
    const focusMesh = new THREE.Mesh(focusGeo, gunMetalMat);
    focusMesh.rotation.z = Math.PI / 2;
    focusMesh.position.set(-0.16, muzzleY, 0);
    this.gunGroup.add(focusMesh);

    // 5. Ceramic Insulating Ring
    const ceramicRingGeo = this.trackDisposable(new THREE.TorusGeometry(0.068, 0.012, 8, 24));
    const ceramicRing = new THREE.Mesh(ceramicRingGeo, ceramicMat);
    ceramicRing.rotation.y = Math.PI / 2;
    ceramicRing.position.set(-0.21, muzzleY, 0);
    this.gunGroup.add(ceramicRing);

    // 6. Horizontal Deflection Plates (Upper and Lower)
    const plateGeo = this.trackDisposable(new THREE.BoxGeometry(0.10, 0.010, 0.07));
    const topPlate = new THREE.Mesh(plateGeo, gunMetalMat);
    topPlate.position.set(-0.07, muzzleY + 0.045, 0);
    this.gunGroup.add(topPlate);

    const bottomPlate = new THREE.Mesh(plateGeo, gunMetalMat);
    bottomPlate.position.set(-0.07, muzzleY - 0.045, 0);
    this.gunGroup.add(bottomPlate);

    // 7. Precision Anode Muzzle Aperture Ring at (0, muzzleY, 0)
    // Clear open central aperture where beam emerges
    const muzzleRingGeo = this.trackDisposable(new THREE.TorusGeometry(0.045, 0.012, 12, 24));
    const muzzleRing = new THREE.Mesh(muzzleRingGeo, gunMetalMat);
    muzzleRing.rotation.y = Math.PI / 2;
    muzzleRing.position.set(0.0, muzzleY, 0.0);
    this.gunGroup.add(muzzleRing);
  }

  private buildElectronTrajectory(): void {
    // 3D Luminous Gas Tube Beam (Core + Fluorescent Halo)
    this.beamCoreMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x85f4ff, // High-luminance icy cyan core
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    this.beamHaloMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x1888dd, // Deep spectral blue-cyan gas fluorescence
        transparent: true,
        opacity: 0.40,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    // Pre-allocate tubular BufferGeometry with fixed topology (Zero allocations in RAF loop!)
    const N = 72; // longitudinal arc segments
    const M = 8; // radial slices around tube
    const vertexCount = (N + 1) * (M + 1);
    const indexCount = N * M * 6;

    this.beamCorePositions = new Float32Array(vertexCount * 3);
    this.beamCoreNormals = new Float32Array(vertexCount * 3);
    this.beamHaloPositions = new Float32Array(vertexCount * 3);
    this.beamHaloNormals = new Float32Array(vertexCount * 3);

    const uvs = new Float32Array(vertexCount * 2);
    const indices = new Uint16Array(indexCount);

    // Initialize constant UV coordinates and triangle indices
    let uvPtr = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      for (let j = 0; j <= M; j++) {
        const v = j / M;
        uvs[uvPtr++] = u;
        uvs[uvPtr++] = v;
      }
    }

    let idxPtr = 0;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const a = i * (M + 1) + j;
        const b = (i + 1) * (M + 1) + j;
        const c = (i + 1) * (M + 1) + (j + 1);
        const d = i * (M + 1) + (j + 1);

        indices[idxPtr++] = a;
        indices[idxPtr++] = b;
        indices[idxPtr++] = d;

        indices[idxPtr++] = b;
        indices[idxPtr++] = c;
        indices[idxPtr++] = d;
      }
    }

    // Core Geometry
    this.beamCoreGeometry = this.trackDisposable(new THREE.BufferGeometry());
    this.beamCoreGeometry.setAttribute("position", new THREE.BufferAttribute(this.beamCorePositions, 3));
    this.beamCoreGeometry.setAttribute("normal", new THREE.BufferAttribute(this.beamCoreNormals, 3));
    this.beamCoreGeometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.beamCoreGeometry.setIndex(new THREE.BufferAttribute(indices, 1));

    // Halo Geometry
    this.beamHaloGeometry = this.trackDisposable(new THREE.BufferGeometry());
    this.beamHaloGeometry.setAttribute("position", new THREE.BufferAttribute(this.beamHaloPositions, 3));
    this.beamHaloGeometry.setAttribute("normal", new THREE.BufferAttribute(this.beamHaloNormals, 3));
    this.beamHaloGeometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.beamHaloGeometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.beamCoreMesh = new THREE.Mesh(this.beamCoreGeometry, this.beamCoreMaterial);
    this.beamHaloMesh = new THREE.Mesh(this.beamHaloGeometry, this.beamHaloMaterial);

    this.trackGroup.add(this.beamHaloMesh);
    this.trackGroup.add(this.beamCoreMesh);

    // Initialize with benchmark state
    this.updateBeamGeometry(0.4025, 1.0);
  }

  /**
   * Updates tube vertex buffers analytically in place without any object allocations.
   */
  private updateBeamGeometry(radiusModel: number, arcSweepFraction: number): void {
    if (
      !this.beamCorePositions ||
      !this.beamCoreNormals ||
      !this.beamHaloPositions ||
      !this.beamHaloNormals ||
      !this.beamCoreGeometry ||
      !this.beamHaloGeometry
    ) {
      return;
    }

    // Cache check: if radius and arc sweep have not changed, do nothing
    if (
      Math.abs(radiusModel - this.lastBeamRadius) < 1e-5 &&
      Math.abs(arcSweepFraction - this.lastBeamArcSweep) < 1e-5
    ) {
      return;
    }
    this.lastBeamRadius = radiusModel;
    this.lastBeamArcSweep = arcSweepFraction;

    const N = 72;
    const M = 8;
    const muzzleY = THOMSON_MODEL_ANCHORS.gunMuzzleY; // 1.25
    const centerY = muzzleY + radiusModel;
    const maxTheta = 2.0 * Math.PI * Math.max(0.01, Math.min(1.0, arcSweepFraction));

    const coreTubeR = 0.016;
    const haloTubeR = 0.040;

    let ptr = 0;
    for (let i = 0; i <= N; i++) {
      const theta = (i / N) * maxTheta;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      for (let j = 0; j <= M; j++) {
        const phi = (j / M) * 2.0 * Math.PI;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        // Core Tube Position
        const rCore = radiusModel + coreTubeR * cosP;
        this.beamCorePositions[ptr] = rCore * sinT;
        this.beamCorePositions[ptr + 1] = centerY - rCore * cosT;
        this.beamCorePositions[ptr + 2] = coreTubeR * sinP;

        // Core Normal
        this.beamCoreNormals[ptr] = cosP * sinT;
        this.beamCoreNormals[ptr + 1] = -cosP * cosT;
        this.beamCoreNormals[ptr + 2] = sinP;

        // Halo Tube Position
        const rHalo = radiusModel + haloTubeR * cosP;
        this.beamHaloPositions[ptr] = rHalo * sinT;
        this.beamHaloPositions[ptr + 1] = centerY - rHalo * cosT;
        this.beamHaloPositions[ptr + 2] = haloTubeR * sinP;

        // Halo Normal
        this.beamHaloNormals[ptr] = cosP * sinT;
        this.beamHaloNormals[ptr + 1] = -cosP * cosT;
        this.beamHaloNormals[ptr + 2] = sinP;

        ptr += 3;
      }
    }

    const corePosAttr = this.beamCoreGeometry.getAttribute("position") as THREE.BufferAttribute;
    const coreNormAttr = this.beamCoreGeometry.getAttribute("normal") as THREE.BufferAttribute;
    const haloPosAttr = this.beamHaloGeometry.getAttribute("position") as THREE.BufferAttribute;
    const haloNormAttr = this.beamHaloGeometry.getAttribute("normal") as THREE.BufferAttribute;

    corePosAttr.needsUpdate = true;
    coreNormAttr.needsUpdate = true;
    haloPosAttr.needsUpdate = true;
    haloNormAttr.needsUpdate = true;

    this.beamCoreGeometry.computeBoundingSphere();
    this.beamHaloGeometry.computeBoundingSphere();
  }

  private buildMeasurementGuide(): void {
    const rulerMetalMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x5a6a7c,
        roughness: 0.35,
        metalness: 0.70,
      }),
    );

    const pegMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x144058,
        roughness: 0.20,
        metalness: 0.85,
      }),
    );

    const dimLineMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x80eeff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      }),
    );

    // Measurement scale slider rail mounted outside the glass bulb (Z = -1.05, clearance > 0.95 bulb radius)
    const sliderZ = THOMSON_MODEL_ANCHORS.rulerZ; // -1.05

    // 1. Transverse Calibrated Slider Bar
    const sliderGeo = this.trackDisposable(new THREE.BoxGeometry(1.60, 0.024, 0.035));
    this.rulerSliderBar = new THREE.Mesh(sliderGeo, rulerMetalMat);
    this.rulerSliderBar.position.set(0, THOMSON_MODEL_ANCHORS.bulbCenterY, sliderZ);
    this.measurementGroup.add(this.rulerSliderBar);

    // 2. Left and Right Indicator Caliper Pegs (framing the orbit diameter)
    const pegGeo = this.trackDisposable(new THREE.CylinderGeometry(0.015, 0.015, 0.20, 12));
    this.leftIndicatorPeg = new THREE.Mesh(pegGeo, pegMat);
    this.leftIndicatorPeg.position.set(-0.4025, THOMSON_MODEL_ANCHORS.bulbCenterY, sliderZ);
    this.measurementGroup.add(this.leftIndicatorPeg);

    this.rightIndicatorPeg = new THREE.Mesh(pegGeo, pegMat);
    this.rightIndicatorPeg.position.set(0.4025, THOMSON_MODEL_ANCHORS.bulbCenterY, sliderZ);
    this.measurementGroup.add(this.rightIndicatorPeg);

    // 3. Dimension Line
    const dimLineGeo = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.4025, THOMSON_MODEL_ANCHORS.bulbCenterY + 0.12, sliderZ),
        new THREE.Vector3(0.4025, THOMSON_MODEL_ANCHORS.bulbCenterY + 0.12, sliderZ),
      ]),
    );
    this.dimensionLine = new THREE.Line(dimLineGeo, dimLineMat);
    this.dimensionLine.position.set(0, 0, 0); // No double Y offset
    this.measurementGroup.add(this.dimensionLine);

    // Initially active in measurement hold benchmark
    this.measurementGroup.visible = true;
  }

  // ==========================================================================
  // Physical State Application & Dynamic Updates
  // ==========================================================================

  public applyPhysicalState(sample: ThomsonCycleSample): void {
    this.lastAppliedSample = sample;

    // 1. Update Trajectory Geometry (In-place buffer update)
    this.updateBeamGeometry(sample.orbitRadiusModel, sample.beamArcSweep);

    // 2. Beam Luminescence & Opacity
    if (this.beamCoreMaterial && this.beamHaloMaterial) {
      if (sample.isBeamActive) {
        this.trackGroup.visible = true;
        this.beamCoreMaterial.opacity = sample.beamOpacity;
        this.beamHaloMaterial.opacity = sample.beamOpacity * 0.40;
      } else {
        this.trackGroup.visible = false;
      }
    }

    // 3. Measurement Guide & Caliper Indicators
    if (this.measurementGroup) {
      this.measurementGroup.visible = sample.indicatorActive;
      if (sample.indicatorActive) {
        const r = sample.orbitRadiusModel;
        const cy = sample.orbitCenterModelY;
        const sliderZ = THOMSON_MODEL_ANCHORS.rulerZ;

        if (this.rulerSliderBar) {
          this.rulerSliderBar.position.set(0, cy, sliderZ);
        }
        if (this.leftIndicatorPeg) {
          this.leftIndicatorPeg.position.set(-r, cy, sliderZ);
        }
        if (this.rightIndicatorPeg) {
          this.rightIndicatorPeg.position.set(r, cy, sliderZ);
        }
        if (this.dimensionLine) {
          this.dimensionLine.position.set(0, 0, 0);
          const posAttr = this.dimensionLine.geometry.getAttribute("position") as THREE.BufferAttribute;
          posAttr.setXYZ(0, -r, cy + 0.12, sliderZ);
          posAttr.setXYZ(1, r, cy + 0.12, sliderZ);
          posAttr.needsUpdate = true;
        }
      }
    }

    // 4. Update Ammeter Needle & Digital Readout
    if (this.needleMesh) {
      this.needleMesh.rotation.z = sample.needleRotationRad;
    }
    this.updateCurrentReadout(sample.currentA);
  }

  // ==========================================================================
  // Animation Loop, Framing & Lifecycle
  // ==========================================================================

  private startAnimationLoop(): void {
    if (this.isRunning || this.isDisposed || this.isContextLost) return;
    this.isRunning = true;
    this.lastTimeSeconds = performance.now() * 0.001;
    this.loop();
  }

  private stopAnimationLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private pauseAnimationLoop(): void {
    this.stopAnimationLoop();
    if (this.state === "running") {
      this.state = "paused";
      this.container.setAttribute("data-motion", "paused");
    }
  }

  private loop = (): void => {
    if (!this.isRunning || this.isDisposed || this.isContextLost) return;

    const now = performance.now() * 0.001;
    const delta = Math.min(0.1, Math.max(0.001, now - this.lastTimeSeconds));
    this.lastTimeSeconds = now;

    if (this.manualTimestampOverride === null) {
      this.accumulatedTimeSeconds += delta;
      const sample = sampleThomsonCycle(this.accumulatedTimeSeconds);
      this.applyPhysicalState(sample);
    }

    // Zero mouse parallax: rootGroup rotation is strictly locked to 0
    this.render();

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  public render(): void {
    if (!this.renderer || !this.scene || !this.camera || this.isContextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    if (!this.renderer || !this.camera || !this.canvas || this.isDisposed) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (width <= 0 || height <= 0) return;

    const dprCap = width < 768 ? 1.15 : 1.6;
    const dpr = Math.min(window.devicePixelRatio || 1.0, dprCap);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    this.camera.aspect = aspect;

    const windowWidth = typeof window !== "undefined" ? window.innerWidth : width;
    const layoutMode = resolveThomsonLayoutMode(windowWidth);
    this.currentLayoutMode = layoutMode;

    // Fixed straight-on front view:
    // Vertical span of apparatus: Tabletop at Y = 0 to coil outer rim at Y = 3.52 (height = 3.52)
    // Vertical center is targetY = 1.76
    // Horizontal span: X in [-1.57, 1.57] (width = 3.14)
    // Depth span: Z in [-0.95, 0.95] (frontmost point is at Z = 0.95)
    const targetY = 1.76;
    const target = new THREE.Vector3(0, targetY, 0);

    this.camera.fov = 40;
    const halfFovRad = THREE.MathUtils.degToRad(this.camera.fov / 2); // 20° => tan ≈ 0.36397
    const tanHalfFov = Math.tan(halfFovRad);

    // Compute distance to guarantee entire apparatus (including front rubber feet at Y = 0, Z = 0.95)
    // fits comfortably inside safe NDC bounds [-0.82, 0.82]:
    // Vertically: 1.76 / ((distance - 0.95) * tanHalfFov) <= 0.80 => (distance - 0.95) >= 6.04 => distance >= 7.00
    // Horizontally: 1.57 / ((distance - 0.75) * tanHalfFov * aspect) <= 0.80
    const minDistanceVertical = 1.76 / (0.80 * tanHalfFov) + 0.95; // ≈ 7.00
    const minDistanceHorizontal = 1.57 / (0.80 * tanHalfFov * Math.max(0.5, aspect)) + 0.75;
    const distance = Math.max(minDistanceVertical, minDistanceHorizontal);

    // Straight-on frontal camera: position along +Z axis looking towards -Z
    this.camera.position.set(0, targetY, distance);
    this.camera.lookAt(target);
    this.camera.rotation.set(0, 0, 0); // Strictly Yaw = Pitch = Roll = 0
    this.camera.updateProjectionMatrix();

    this.render();
  }

  private setupEventListeners(): void {
    if (typeof window !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);

      this.intersectionObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            this.pauseAnimationLoop();
          } else if (!this.isDisposed && !this.isContextLost) {
            const prefersReduced = this.mediaQueryList?.matches ?? false;
            if (!prefersReduced) {
              this.state = "running";
              this.container.setAttribute("data-motion", "running");
              this.startAnimationLoop();
            }
          }
        }
      });
      this.intersectionObserver.observe(this.container);

      document.addEventListener("visibilitychange", this.boundVisibilityChange);

      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (this.mediaQueryList.addEventListener) {
        this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
      }
    }

    // Zero mouse sensitivity: NO pointer listeners attached

    if (this.canvas) {
      this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
    }
  }

  private onVisibilityChange(): void {
    if (document.hidden) {
      this.pauseAnimationLoop();
    } else if (!this.isDisposed && !this.isContextLost) {
      const prefersReduced = this.mediaQueryList?.matches ?? false;
      if (!prefersReduced) {
        this.state = "running";
        this.container.setAttribute("data-motion", "running");
        this.startAnimationLoop();
      }
    }
  }

  private onReducedMotionChange(e: MediaQueryListEvent): void {
    if (e.matches) {
      this.pauseAnimationLoop();
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      const sample = sampleThomsonCycle(7.5);
      this.applyPhysicalState(sample);
      this.render();
    } else if (!this.isDisposed && !this.isContextLost) {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      this.startAnimationLoop();
    }
  }

  private onContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.state = "context-lost";
    this.container.setAttribute("data-motion", "context-lost");
    this.stopAnimationLoop();
  }

  private onContextRestored(): void {
    this.isContextLost = false;
    this.state = "running";
    this.container.setAttribute("data-motion", "running");
    this.handleResize();
    const prefersReduced = this.mediaQueryList?.matches ?? false;
    if (!prefersReduced) {
      this.startAnimationLoop();
    } else {
      this.applyPhysicalState(sampleThomsonCycle(7.5));
      this.render();
    }
  }

  // ==========================================================================
  // Public Diagnostics & Test Automation Hooks
  // ==========================================================================

  public setTimeOverride(seconds: number | null): void {
    this.manualTimestampOverride = seconds;
    if (seconds !== null) {
      const sample = sampleThomsonCycle(seconds);
      this.applyPhysicalState(sample);
      this.render();
    }
  }

  public getFramingDiagnostics(): ThomsonFramingDiagnostics {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const projectToNdc = (worldPos: THREE.Vector3) => {
      const v = worldPos.clone().project(this.camera);
      const inFront = v.z >= -1.0 - 1e-4 && v.z <= 1.0 + 1e-4;
      return { ndcX: v.x, ndcY: v.y, inFront, ndcZ: v.z };
    };

    const geom = computeThomsonGeometry(this.lastAppliedSample);

    const bulbCenter = projectToNdc(geom.bulbCenterWorld);
    const gunMuzzle = projectToNdc(geom.gunMuzzleWorld);
    const orbitCenter = projectToNdc(geom.orbitCenterWorld);
    const orbitTop = projectToNdc(geom.orbitTopWorld);
    const orbitLeft = projectToNdc(geom.orbitLeftWorld);
    const orbitRight = projectToNdc(geom.orbitRightWorld);

    const coilATop = projectToNdc(
      geom.coilACenterWorld.clone().add(new THREE.Vector3(0, THOMSON_MODEL_ANCHORS.coilRadiusModel, 0)),
    );
    const coilBTop = projectToNdc(
      geom.coilBCenterWorld.clone().add(new THREE.Vector3(0, THOMSON_MODEL_ANCHORS.coilRadiusModel, 0)),
    );
    const coilABottom = projectToNdc(
      geom.coilACenterWorld.clone().add(new THREE.Vector3(0, -THOMSON_MODEL_ANCHORS.coilRadiusModel, 0)),
    );
    const coilBBottom = projectToNdc(
      geom.coilBCenterWorld.clone().add(new THREE.Vector3(0, -THOMSON_MODEL_ANCHORS.coilRadiusModel, 0)),
    );
    const baseBottom = projectToNdc(new THREE.Vector3(0, 0, 0));
    const frontFeetBottom = projectToNdc(new THREE.Vector3(0, 0, 0.75));

    const points = [
      bulbCenter,
      gunMuzzle,
      orbitCenter,
      orbitTop,
      orbitLeft,
      orbitRight,
      coilATop,
      coilBTop,
      coilABottom,
      coilBBottom,
      baseBottom,
      frontFeetBottom,
    ];
    const minNdcX = Math.min(...points.map((p) => p.ndcX));
    const maxNdcX = Math.max(...points.map((p) => p.ndcX));
    const minNdcY = Math.min(...points.map((p) => p.ndcY));
    const maxNdcY = Math.max(...points.map((p) => p.ndcY));

    const isFullyContained =
      minNdcX >= -1.00 &&
      maxNdcX <= 1.00 &&
      minNdcY >= -1.00 &&
      maxNdcY <= 1.00 &&
      points.every((p) => p.inFront);

    const target = new THREE.Vector3(0, 1.76, 0);

    return {
      layoutMode: this.currentLayoutMode,
      stageAspect: this.camera.aspect,
      cameraDistance: this.camera.position.distanceTo(target),
      cameraFov: this.camera.fov,
      isFullyContained,
      cameraRotation: {
        x: this.camera.rotation.x,
        y: this.camera.rotation.y,
        z: this.camera.rotation.z,
      },
      landmarks: {
        bulbCenter,
        gunMuzzle,
        orbitCenter,
        orbitTop,
        orbitLeft,
        orbitRight,
        coilATop,
        coilBTop,
        coilABottom,
        coilBBottom,
        baseBottom,
        frontFeetBottom,
      },
      bounds: {
        minNdcX,
        maxNdcX,
        minNdcY,
        maxNdcY,
      },
      currentAppliedA: this.lastAppliedSample.currentA,
      orbitRadiusCm: this.lastAppliedSample.radiusCm,
    };
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  // ==========================================================================
  // Disposal & Resource Cleanup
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

    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    }

    if (this.mediaQueryList && this.mediaQueryList.removeEventListener) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }

    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);
    }

    // Dispose all tracked geometries, materials, and textures
    for (const d of this.disposables) {
      try {
        d.dispose();
      } catch {
        // Safe disposal
      }
    }
    this.disposables = [];

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
      this.canvas = null;
    }

    delete (this.container as HTMLElement & { __modernPhysicsThomsonSim?: ThomsonElectronBeamScene }).__modernPhysicsThomsonSim;
  }
}

/**
 * Lazy factory function compliant with CoursePresentation visualLoader contract.
 */
export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const scene = new ThomsonElectronBeamScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
