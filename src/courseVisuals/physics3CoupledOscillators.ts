/**
 * Physics III (Theory) — Coupled Mass–Spring Oscillators 3D Visualization
 *
 * Course: physics-3 | فیزیک پایه ۳ (Theory)
 * Route: /library.html?course=physics-3
 *
 * Scientific Model (Exact Analytical Solution in SI Units):
 * Two equal masses m coupled horizontally on a frictionless guide rail by two
 * identical end springs k (anchored to fixed supports) and a central coupling
 * spring kc. All springs are massless, linear, and at natural length at q1=q2=0.
 *
 *   m q1'' = -(k + kc) q1 + kc q2
 *   m q2'' =  kc q1 - (k + kc) q2
 *
 * Normal coordinates (not mass-normalized):
 *   s = (q1 + q2) / 2   =>  omegaS = sqrt(k / m) = 6 rad/s
 *   a = (q1 - q2) / 2   =>  omegaA = sqrt((k + 2*kc) / m) = 8 rad/s
 *
 * Illustrative parameters:
 *   m = 0.5 kg, k = 18 N/m, kc = 7 N/m, A = 0.072 m
 *   sceneUnitsPerMetre = 5.0 (1 scene unit = 0.20 m)
 *   physicalSecondsPerDisplaySecond = 0.25 (4x slow-motion display)
 *
 * Initial condition: q1(0) = A, q2(0) = 0, v1(0) = v2(0) = 0.
 * Exact commensurate recurrence:
 *   tauLoop = pi physical seconds -> T = 4*pi ≈ 12.566370614359172 display seconds.
 *
 * Illustrative theory visualization (not a claim about Dr. Shirzad's Lectures 4023.pdf
 * contents, and completely isolated from lab-physics-3 thermal expansion dilatometer).
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Frozen Physical Constants & Pure Analytical Model
// ============================================================================

export interface Physics3OscillatorConstants {
  readonly massKg: number;
  readonly endSpringStiffnessNPerM: number;
  readonly couplingSpringStiffnessNPerM: number;
  readonly initialAmplitudeM: number;
  readonly sceneUnitsPerMetre: number;
  readonly physicalSecondsPerDisplaySecond: number;
  readonly omegaSymmetricRadPerS: number;
  readonly omegaAntisymmetricRadPerS: number;
  readonly symmetricFrequencyHz: number;
  readonly antisymmetricFrequencyHz: number;
  readonly symmetricPeriodPhysicalS: number;
  readonly antisymmetricPeriodPhysicalS: number;
  readonly symmetricPeriodDisplayS: number;
  readonly antisymmetricPeriodDisplayS: number;
  readonly physicalLoopDurationS: number;
  readonly displayLoopDurationS: number;
  readonly totalEnergyJ: number;
  readonly symmetricModeEnergyJ: number;
  readonly antisymmetricModeEnergyJ: number;
  readonly reducedMotionDisplayTimeS: number;
  readonly isIllustrativeDemo: boolean;
}

const MASS_KG = 0.5;
const END_K_N_PER_M = 18.0;
const COUPLING_KC_N_PER_M = 7.0;
const INITIAL_AMP_M = 0.072;
const SCENE_UNITS_PER_M = 5.0;
const PHYS_S_PER_DISPLAY_S = 0.25;
const OMEGA_S = Math.sqrt(END_K_N_PER_M / MASS_KG); // 6 rad/s
const OMEGA_A = Math.sqrt((END_K_N_PER_M + 2.0 * COUPLING_KC_N_PER_M) / MASS_KG); // 8 rad/s
const PHYS_LOOP_S = Math.PI;
const DISPLAY_LOOP_S = PHYS_LOOP_S / PHYS_S_PER_DISPLAY_S; // 4 * Math.PI
const E_TOTAL_J = 0.5 * (END_K_N_PER_M + COUPLING_KC_N_PER_M) * INITIAL_AMP_M * INITIAL_AMP_M; // 0.0648 J
const E_SYMMETRIC_J = END_K_N_PER_M * (INITIAL_AMP_M * 0.5) * (INITIAL_AMP_M * 0.5); // 0.023328 J
const E_ANTISYMMETRIC_J =
  (END_K_N_PER_M + 2.0 * COUPLING_KC_N_PER_M) * (INITIAL_AMP_M * 0.5) * (INITIAL_AMP_M * 0.5); // 0.041472 J

export const PHYSICS3_OSCILLATOR_CONSTANTS: Physics3OscillatorConstants = Object.freeze({
  massKg: MASS_KG,
  endSpringStiffnessNPerM: END_K_N_PER_M,
  couplingSpringStiffnessNPerM: COUPLING_KC_N_PER_M,
  initialAmplitudeM: INITIAL_AMP_M,
  sceneUnitsPerMetre: SCENE_UNITS_PER_M,
  physicalSecondsPerDisplaySecond: PHYS_S_PER_DISPLAY_S,
  omegaSymmetricRadPerS: OMEGA_S,
  omegaAntisymmetricRadPerS: OMEGA_A,
  symmetricFrequencyHz: OMEGA_S / (2.0 * Math.PI),
  antisymmetricFrequencyHz: OMEGA_A / (2.0 * Math.PI),
  symmetricPeriodPhysicalS: (2.0 * Math.PI) / OMEGA_S,
  antisymmetricPeriodPhysicalS: (2.0 * Math.PI) / OMEGA_A,
  symmetricPeriodDisplayS: (2.0 * Math.PI) / OMEGA_S / PHYS_S_PER_DISPLAY_S,
  antisymmetricPeriodDisplayS: (2.0 * Math.PI) / OMEGA_A / PHYS_S_PER_DISPLAY_S,
  physicalLoopDurationS: PHYS_LOOP_S,
  displayLoopDurationS: DISPLAY_LOOP_S,
  totalEnergyJ: E_TOTAL_J,
  symmetricModeEnergyJ: E_SYMMETRIC_J,
  antisymmetricModeEnergyJ: E_ANTISYMMETRIC_J,
  reducedMotionDisplayTimeS: 0.0,
  isIllustrativeDemo: true,
});

// ============================================================================
// 2. Frozen Mechanical Coordinate Blueprint (Single Source of Truth)
// ============================================================================

export interface Physics3OscillatorAnchors {
  readonly floorY: number;
  readonly footPadHeight: number;
  readonly footTopY: number;
  readonly slabBottomY: number;
  readonly slabTopY: number;
  readonly deckTopY: number;
  readonly baseWidth: number;
  readonly baseDepth: number;
  readonly deckWidth: number;
  readonly deckDepth: number;
  readonly footAbsX: number;
  readonly footAbsZ: number;
  readonly footOuterRadius: number;
  readonly railXMin: number;
  readonly railXMax: number;
  readonly railBottomY: number;
  readonly railBedTopY: number;
  readonly railTopY: number;
  readonly railCenterZ: number;
  readonly twinRailAbsZ: number;
  readonly guideRailWidthZ: number;
  readonly carriageBottomY: number;
  readonly carriageTopY: number;
  readonly carriageHalfWidthX: number;
  readonly carriageDepthZ: number;
  readonly blockWidthX: number;
  readonly blockHeightY: number;
  readonly blockDepthZ: number;
  readonly bodyBottomY: number;
  readonly bodyTopY: number;
  readonly massBodyCenterY: number;
  readonly mass1EquilibriumX: number;
  readonly mass2EquilibriumX: number;
  readonly springAxisY: number;
  readonly springAxisZ: number;
  readonly endSupportInnerFaceX: number;
  readonly endSupportOuterFaceX: number;
  readonly supportFootInnerX: number;
  readonly supportFootOuterX: number;
  readonly supportFootTopY: number;
  readonly supportFootDepthZ: number;
  readonly supportUprightDepthZ: number;
  readonly supportTopY: number;
  readonly springConnectorOffsetX: number;
  readonly wallLeftSeatX: number;
  readonly wallRightSeatX: number;
  readonly leftSpringRestLengthScene: number;
  readonly couplingSpringRestLengthScene: number;
  readonly rightSpringRestLengthScene: number;
  readonly coilMeanRadius: number;
  readonly wireRadius: number;
  readonly coilOutsideRadius: number;
  readonly springTurns: number;
  readonly springEndLeadLength: number;
  readonly maxDisplacementScene: number;
  readonly cameraElevationDeg: number;
}

const FOOT_TOP_Y = 0.1;
const SLAB_TOP_Y = 0.24;
const DECK_TOP_Y = 0.3;
const RAIL_TOP_Y = 0.48;
const CARRIAGE_TOP_Y = 0.6;
const BLOCK_HEIGHT_Y = 0.88;
const BODY_TOP_Y = CARRIAGE_TOP_Y + BLOCK_HEIGHT_Y; // 1.48
const SPRING_AXIS_Y = CARRIAGE_TOP_Y + BLOCK_HEIGHT_Y * 0.5; // 1.04
const MASS1_EQ_X = -1.08;
const MASS2_EQ_X = 1.08;
const WALL_SEAT_ABS_X = 2.78;
const CONNECTOR_OFFSET_X = 0.42;
const COIL_MEAN_R = 0.14;
const WIRE_R = 0.017;

export const PHYSICS3_OSCILLATOR_ANCHORS: Physics3OscillatorAnchors = Object.freeze({
  floorY: 0.0,
  footPadHeight: 0.032,
  footTopY: FOOT_TOP_Y,
  slabBottomY: FOOT_TOP_Y,
  slabTopY: SLAB_TOP_Y,
  deckTopY: DECK_TOP_Y,
  baseWidth: 6.08,
  baseDepth: 1.4,
  deckWidth: 5.96,
  deckDepth: 1.28,
  footAbsX: 2.66,
  footAbsZ: 0.48,
  footOuterRadius: 0.11,
  railXMin: -2.74,
  railXMax: 2.74,
  railBottomY: DECK_TOP_Y,
  railBedTopY: 0.37,
  railTopY: RAIL_TOP_Y,
  railCenterZ: 0.0,
  twinRailAbsZ: 0.22,
  guideRailWidthZ: 0.1,
  carriageBottomY: RAIL_TOP_Y,
  carriageTopY: CARRIAGE_TOP_Y,
  carriageHalfWidthX: 0.32,
  carriageDepthZ: 0.64,
  blockWidthX: 0.68,
  blockHeightY: BLOCK_HEIGHT_Y,
  blockDepthZ: 0.68,
  bodyBottomY: CARRIAGE_TOP_Y,
  bodyTopY: BODY_TOP_Y,
  massBodyCenterY: SPRING_AXIS_Y,
  mass1EquilibriumX: MASS1_EQ_X,
  mass2EquilibriumX: MASS2_EQ_X,
  springAxisY: SPRING_AXIS_Y,
  springAxisZ: 0.0,
  endSupportInnerFaceX: 2.8, // Upright inner structural face; wall seat boss extends 0.02 to exact ±2.78
  endSupportOuterFaceX: 2.92,
  supportFootInnerX: 2.74,
  supportFootOuterX: 2.98,
  supportFootTopY: 0.38,
  supportFootDepthZ: 1.0,
  supportUprightDepthZ: 0.62,
  supportTopY: 1.56,
  springConnectorOffsetX: CONNECTOR_OFFSET_X,
  wallLeftSeatX: -WALL_SEAT_ABS_X,
  wallRightSeatX: WALL_SEAT_ABS_X,
  leftSpringRestLengthScene: MASS1_EQ_X - CONNECTOR_OFFSET_X - -WALL_SEAT_ABS_X, // 1.28
  couplingSpringRestLengthScene: MASS2_EQ_X - CONNECTOR_OFFSET_X - (MASS1_EQ_X + CONNECTOR_OFFSET_X), // 1.32
  rightSpringRestLengthScene: WALL_SEAT_ABS_X - (MASS2_EQ_X + CONNECTOR_OFFSET_X), // 1.28
  coilMeanRadius: COIL_MEAN_R,
  wireRadius: WIRE_R,
  coilOutsideRadius: COIL_MEAN_R + WIRE_R, // 0.157
  springTurns: 10,
  springEndLeadLength: 0.06,
  maxDisplacementScene: INITIAL_AMP_M * SCENE_UNITS_PER_M, // 0.36
  cameraElevationDeg: 7.5,
});

// ============================================================================
// 3. Pure Analytical Helpers & Sample Types
// ============================================================================

export interface CoupledModeFrequencies {
  readonly omegaSymmetricRadPerS: number;
  readonly omegaAntisymmetricRadPerS: number;
  readonly symmetricFrequencyHz: number;
  readonly antisymmetricFrequencyHz: number;
  readonly symmetricPeriodPhysicalS: number;
  readonly antisymmetricPeriodPhysicalS: number;
}

export interface CoupledOscillatorSample {
  readonly displayTimeSeconds: number;
  readonly physicalTimeSeconds: number;
  readonly q1M: number;
  readonly q2M: number;
  readonly v1MPerS: number;
  readonly v2MPerS: number;
  readonly a1MPerS2: number;
  readonly a2MPerS2: number;
  readonly v1ScenePerDisplayS: number;
  readonly v2ScenePerDisplayS: number;
  readonly a1ScenePerDisplayS2: number;
  readonly a2ScenePerDisplayS2: number;
  readonly sM: number;
  readonly aM: number;
  readonly sDotMPerS: number;
  readonly aDotMPerS: number;
  readonly mass1SceneX: number;
  readonly mass2SceneX: number;
  readonly force1N: number;
  readonly force2N: number;
  readonly kinetic1J: number;
  readonly kinetic2J: number;
  readonly leftSpringEnergyJ: number;
  readonly rightSpringEnergyJ: number;
  readonly couplingEnergyJ: number;
  readonly totalEnergyJ: number;
  readonly symmetricModeEnergyJ: number;
  readonly antisymmetricModeEnergyJ: number;
  readonly localEnergy1J: number;
  readonly localEnergy2J: number;
  readonly localEnergy1Share: number;
  readonly localEnergy2Share: number;
  readonly leftSpringExtensionM: number;
  readonly couplingSpringExtensionM: number;
  readonly rightSpringExtensionM: number;
  readonly leftSpringLengthScene: number;
  readonly couplingSpringLengthScene: number;
  readonly rightSpringLengthScene: number;
}

export interface SpringEndpointPair {
  readonly start: { readonly x: number; readonly y: number; readonly z: number };
  readonly end: { readonly x: number; readonly y: number; readonly z: number };
  readonly lengthScene: number;
}

export interface SpringEndpointsSet {
  readonly left: SpringEndpointPair;
  readonly coupling: SpringEndpointPair;
  readonly right: SpringEndpointPair;
}

export type Physics3LayoutMode = "desktop" | "mobile";

/**
 * Pure frequency helper for symmetric and antisymmetric normal modes.
 * Rejects nonfinite/nonpositive m or k and nonfinite/negative kc with RangeError.
 * Analytically supports kc === 0 (degenerate modes coincide).
 */
export function calculateCoupledModeFrequencies(
  massKg: number,
  endSpringStiffnessNPerM: number,
  couplingSpringStiffnessNPerM: number,
): CoupledModeFrequencies {
  if (!Number.isFinite(massKg) || massKg <= 0) {
    throw new RangeError(`massKg must be a finite positive number, received ${massKg}`);
  }
  if (!Number.isFinite(endSpringStiffnessNPerM) || endSpringStiffnessNPerM <= 0) {
    throw new RangeError(
      `endSpringStiffnessNPerM must be a finite positive number, received ${endSpringStiffnessNPerM}`,
    );
  }
  if (!Number.isFinite(couplingSpringStiffnessNPerM) || couplingSpringStiffnessNPerM < 0) {
    throw new RangeError(
      `couplingSpringStiffnessNPerM must be a finite nonnegative number, received ${couplingSpringStiffnessNPerM}`,
    );
  }

  const omegaSymmetricRadPerS = Math.sqrt(endSpringStiffnessNPerM / massKg);
  const omegaAntisymmetricRadPerS = Math.sqrt(
    (endSpringStiffnessNPerM + 2.0 * couplingSpringStiffnessNPerM) / massKg,
  );
  const twoPi = 2.0 * Math.PI;

  return {
    omegaSymmetricRadPerS,
    omegaAntisymmetricRadPerS,
    symmetricFrequencyHz: omegaSymmetricRadPerS / twoPi,
    antisymmetricFrequencyHz: omegaAntisymmetricRadPerS / twoPi,
    symmetricPeriodPhysicalS: twoPi / omegaSymmetricRadPerS,
    antisymmetricPeriodPhysicalS: twoPi / omegaAntisymmetricRadPerS,
  };
}

/**
 * Wraps display time into [0, T) where T = 4*pi.
 * Nonfinite values normalize deterministically to 0.
 */
export function normalizeDisplayTimeSeconds(displaySeconds: number): number {
  if (!Number.isFinite(displaySeconds)) return 0;
  const T = PHYSICS3_OSCILLATOR_CONSTANTS.displayLoopDurationS;
  const wrapped = ((displaySeconds % T) + T) % T;
  if (wrapped >= T - 1e-15 || wrapped === 0) return 0;
  return wrapped;
}

/**
 * Evaluates the exact analytical zero-initial-velocity coupled oscillator state
 * for arbitrary validated physical parameters and initial displacements (q1_0, q2_0).
 * Never divides by (omegaA - omegaS), so kc = 0 is handled exactly.
 */
export function sampleCoupledOscillatorsWithInitialState(
  displaySeconds: number,
  options?: {
    massKg?: number;
    endSpringStiffnessNPerM?: number;
    couplingSpringStiffnessNPerM?: number;
    initialQ1M?: number;
    initialQ2M?: number;
    wrapToDefaultLoop?: boolean;
  },
): CoupledOscillatorSample {
  const c = PHYSICS3_OSCILLATOR_CONSTANTS;
  const a = PHYSICS3_OSCILLATOR_ANCHORS;

  const massKg = options?.massKg ?? c.massKg;
  const k = options?.endSpringStiffnessNPerM ?? c.endSpringStiffnessNPerM;
  const kc = options?.couplingSpringStiffnessNPerM ?? c.couplingSpringStiffnessNPerM;
  const q10 = options?.initialQ1M ?? c.initialAmplitudeM;
  const q20 = options?.initialQ2M ?? 0.0;
  const wrap = options?.wrapToDefaultLoop ?? true;

  if (!Number.isFinite(q10) || !Number.isFinite(q20)) {
    throw new RangeError("Initial displacements must be finite numbers");
  }

  const freqs = calculateCoupledModeFrequencies(massKg, k, kc);
  const tDisplay = wrap
    ? normalizeDisplayTimeSeconds(displaySeconds)
    : Number.isFinite(displaySeconds)
      ? displaySeconds
      : 0;
  const tau = tDisplay * c.physicalSecondsPerDisplaySecond;

  const s0 = 0.5 * (q10 + q20);
  const a0 = 0.5 * (q10 - q20);
  const wS = freqs.omegaSymmetricRadPerS;
  const wA = freqs.omegaAntisymmetricRadPerS;

  const cosS = Math.cos(wS * tau);
  const sinS = Math.sin(wS * tau);
  const cosA = Math.cos(wA * tau);
  const sinA = Math.sin(wA * tau);

  const sM = s0 * cosS;
  const aM = a0 * cosA;
  const sDotMPerS = -s0 * wS * sinS;
  const aDotMPerS = -a0 * wA * sinA;
  const sDDotMPerS2 = -s0 * wS * wS * cosS;
  const aDDotMPerS2 = -a0 * wA * wA * cosA;

  const q1M = sM + aM;
  const q2M = sM - aM;
  const v1MPerS = sDotMPerS + aDotMPerS;
  const v2MPerS = sDotMPerS - aDotMPerS;
  const a1MPerS2 = sDDotMPerS2 + aDDotMPerS2;
  const a2MPerS2 = sDDotMPerS2 - aDDotMPerS2;

  const vScale = c.sceneUnitsPerMetre * c.physicalSecondsPerDisplaySecond;
  const aScale = c.sceneUnitsPerMetre * c.physicalSecondsPerDisplaySecond * c.physicalSecondsPerDisplaySecond;

  const mass1SceneX = a.mass1EquilibriumX + c.sceneUnitsPerMetre * q1M;
  const mass2SceneX = a.mass2EquilibriumX + c.sceneUnitsPerMetre * q2M;

  const force1N = -k * q1M + kc * (q2M - q1M);
  const force2N = -k * q2M - kc * (q2M - q1M);

  const kinetic1J = 0.5 * massKg * v1MPerS * v1MPerS;
  const kinetic2J = 0.5 * massKg * v2MPerS * v2MPerS;
  const leftSpringEnergyJ = 0.5 * k * q1M * q1M;
  const rightSpringEnergyJ = 0.5 * k * q2M * q2M;
  const couplingEnergyJ = 0.5 * kc * (q2M - q1M) * (q2M - q1M);
  const totalEnergyJ =
    kinetic1J + kinetic2J + leftSpringEnergyJ + rightSpringEnergyJ + couplingEnergyJ;

  const symmetricModeEnergyJ = massKg * sDotMPerS * sDotMPerS + k * sM * sM;
  const antisymmetricModeEnergyJ =
    massKg * aDotMPerS * aDotMPerS + (k + 2.0 * kc) * aM * aM;

  // Documented local energy bookkeeping convention: allocate half of coupling energy to each oscillator
  const localEnergy1J = kinetic1J + leftSpringEnergyJ + 0.5 * couplingEnergyJ;
  const localEnergy2J = kinetic2J + rightSpringEnergyJ + 0.5 * couplingEnergyJ;
  const localEnergy1Share = totalEnergyJ > 0 ? localEnergy1J / totalEnergyJ : 0.5;
  const localEnergy2Share = totalEnergyJ > 0 ? localEnergy2J / totalEnergyJ : 0.5;

  const leftSpringExtensionM = q1M;
  const couplingSpringExtensionM = q2M - q1M;
  const rightSpringExtensionM = -q2M;

  const leftSpringLengthScene =
    mass1SceneX - a.springConnectorOffsetX - a.wallLeftSeatX;
  const couplingSpringLengthScene =
    mass2SceneX - a.springConnectorOffsetX - (mass1SceneX + a.springConnectorOffsetX);
  const rightSpringLengthScene =
    a.wallRightSeatX - (mass2SceneX + a.springConnectorOffsetX);

  return {
    displayTimeSeconds: tDisplay,
    physicalTimeSeconds: tau,
    q1M,
    q2M,
    v1MPerS,
    v2MPerS,
    a1MPerS2,
    a2MPerS2,
    v1ScenePerDisplayS: v1MPerS * vScale,
    v2ScenePerDisplayS: v2MPerS * vScale,
    a1ScenePerDisplayS2: a1MPerS2 * aScale,
    a2ScenePerDisplayS2: a2MPerS2 * aScale,
    sM,
    aM,
    sDotMPerS,
    aDotMPerS,
    mass1SceneX,
    mass2SceneX,
    force1N,
    force2N,
    kinetic1J,
    kinetic2J,
    leftSpringEnergyJ,
    rightSpringEnergyJ,
    couplingEnergyJ,
    totalEnergyJ,
    symmetricModeEnergyJ,
    antisymmetricModeEnergyJ,
    localEnergy1J,
    localEnergy2J,
    localEnergy1Share,
    localEnergy2Share,
    leftSpringExtensionM,
    couplingSpringExtensionM,
    rightSpringExtensionM,
    leftSpringLengthScene,
    couplingSpringLengthScene,
    rightSpringLengthScene,
  };
}

/**
 * Production coupled-oscillator sampler at display time `displaySeconds`.
 * Exact periodic recurrence at T = 4*pi display seconds (tau = pi physical seconds).
 */
export function sampleCoupledOscillators(displaySeconds: number): CoupledOscillatorSample {
  return sampleCoupledOscillatorsWithInitialState(displaySeconds);
}

/**
 * Computes exact scene-space endpoints for all three helical springs
 * directly from the shared coordinate blueprint and oscillator sample.
 */
export function getSpringEndpoints(sample: CoupledOscillatorSample): SpringEndpointsSet {
  const a = PHYSICS3_OSCILLATOR_ANCHORS;
  const y = a.springAxisY;
  const z = a.springAxisZ;

  const leftStartX = a.wallLeftSeatX;
  const leftEndX = sample.mass1SceneX - a.springConnectorOffsetX;

  const couplingStartX = sample.mass1SceneX + a.springConnectorOffsetX;
  const couplingEndX = sample.mass2SceneX - a.springConnectorOffsetX;

  const rightStartX = sample.mass2SceneX + a.springConnectorOffsetX;
  const rightEndX = a.wallRightSeatX;

  return {
    left: {
      start: { x: leftStartX, y, z },
      end: { x: leftEndX, y, z },
      lengthScene: leftEndX - leftStartX,
    },
    coupling: {
      start: { x: couplingStartX, y, z },
      end: { x: couplingEndX, y, z },
      lengthScene: couplingEndX - couplingStartX,
    },
    right: {
      start: { x: rightStartX, y, z },
      end: { x: rightEndX, y, z },
      lengthScene: rightEndX - rightStartX,
    },
  };
}

/**
 * Resolves desktop vs mobile layout mode consistent with the 899/900 CSS breakpoint.
 */
export function resolvePhysics3LayoutMode(viewportWidth: number): Physics3LayoutMode {
  return viewportWidth < 900 ? "mobile" : "desktop";
}

// ============================================================================
// 4. Preallocated In-Place Dynamic Helical Spring BufferGeometry
// ============================================================================

function smoothstep5(u: number): number {
  const c = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return c * c * c * (10.0 + c * (-15.0 + 6.0 * c));
}

export interface SpringMeshMetrics {
  readonly startX: number;
  readonly endX: number;
  readonly lengthScene: number;
  readonly turns: number;
  readonly wireRadius: number;
  readonly coilMeanRadius: number;
  readonly nominalPitchScene: number;
  readonly minNonAdjacentClearanceScene: number;
  readonly measuredWireRadiusMin: number;
  readonly measuredWireRadiusMax: number;
  readonly centerlineStart: { readonly x: number; readonly y: number; readonly z: number };
  readonly centerlineEnd: { readonly x: number; readonly y: number; readonly z: number };
}

class DynamicHelicalSpring {
  public readonly geometry: THREE.BufferGeometry;
  public readonly mesh: THREE.Mesh;

  private readonly leadSegments = 6;
  private readonly coilSegments = 280; // 28 samples per turn for 10 turns
  private readonly totalCenterSamples: number;
  private readonly radialSegments = 12;
  private readonly turns: number;
  private readonly coilMeanRadius: number;
  private readonly wireRadius: number;
  private readonly axisY: number;
  private readonly axisZ: number;
  private readonly theta0: number;
  private readonly rampFraction = 0.045; // Smooth C2 quintic ramp over 0.45 turn at each end

  // Preallocated scratch arrays (zero per-frame allocations)
  private readonly centerX: Float64Array;
  private readonly centerY: Float64Array;
  private readonly centerZ: Float64Array;
  private readonly cosPhi: Float64Array;
  private readonly sinPhi: Float64Array;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private readonly positionAttr: THREE.BufferAttribute;
  private readonly normalAttr: THREE.BufferAttribute;
  private readonly startCapVertexIdx: number;
  private readonly endCapVertexIdx: number;

  private lastStartX = 0;
  private lastEndX = 1;
  private lastLeadLength = 0.06;

  constructor(
    name: string,
    material: THREE.Material,
    axisY: number,
    axisZ: number,
    coilMeanRadius: number,
    wireRadius: number,
    turns: number,
    theta0 = Math.PI * 0.5,
  ) {
    this.axisY = axisY;
    this.axisZ = axisZ;
    this.coilMeanRadius = coilMeanRadius;
    this.wireRadius = wireRadius;
    this.turns = turns;
    this.theta0 = theta0;

    // Centerline sample count: left lead + coil + right lead
    this.totalCenterSamples = this.leadSegments + this.coilSegments + this.leadSegments + 1;
    this.centerX = new Float64Array(this.totalCenterSamples);
    this.centerY = new Float64Array(this.totalCenterSamples);
    this.centerZ = new Float64Array(this.totalCenterSamples);

    const ringVerts = this.radialSegments + 1;
    this.cosPhi = new Float64Array(ringVerts);
    this.sinPhi = new Float64Array(ringVerts);
    for (let j = 0; j < ringVerts; j++) {
      const phi = (j / this.radialSegments) * Math.PI * 2.0;
      this.cosPhi[j] = Math.cos(phi);
      this.sinPhi[j] = Math.sin(phi);
    }

    const tubeVertexCount = this.totalCenterSamples * ringVerts;
    this.startCapVertexIdx = tubeVertexCount;
    this.endCapVertexIdx = tubeVertexCount + 1;
    const totalVertices = tubeVertexCount + 2;

    this.positions = new Float32Array(totalVertices * 3);
    this.normals = new Float32Array(totalVertices * 3);

    // Precompute index buffer once (outward-facing winding)
    const tubeQuadCount = (this.totalCenterSamples - 1) * this.radialSegments;
    const capTriCount = this.radialSegments * 2;
    const indices = new Uint32Array(tubeQuadCount * 6 + capTriCount * 3);
    let idx = 0;

    for (let i = 0; i < this.totalCenterSamples - 1; i++) {
      const rowA = i * ringVerts;
      const rowB = (i + 1) * ringVerts;
      for (let j = 0; j < this.radialSegments; j++) {
        const a0 = rowA + j;
        const a1 = rowA + j + 1;
        const b0 = rowB + j;
        const b1 = rowB + j + 1;
        // Outward-facing triangles
        indices[idx++] = a0;
        indices[idx++] = a1;
        indices[idx++] = b0;
        indices[idx++] = a1;
        indices[idx++] = b1;
        indices[idx++] = b0;
      }
    }

    // Start cap (at x0, outward normal -X)
    for (let j = 0; j < this.radialSegments; j++) {
      indices[idx++] = this.startCapVertexIdx;
      indices[idx++] = j + 1;
      indices[idx++] = j;
    }

    // End cap (at x1, outward normal +X)
    const lastRow = (this.totalCenterSamples - 1) * ringVerts;
    for (let j = 0; j < this.radialSegments; j++) {
      indices[idx++] = this.endCapVertexIdx;
      indices[idx++] = lastRow + j;
      indices[idx++] = lastRow + j + 1;
    }

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.positions, 3);
    this.normalAttr = new THREE.BufferAttribute(this.normals, 3);
    this.positionAttr.setUsage(THREE.DynamicDrawUsage);
    this.normalAttr.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute("position", this.positionAttr);
    this.geometry.setAttribute("normal", this.normalAttr);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    this.geometry.boundingBox = new THREE.Box3();
    this.geometry.boundingSphere = new THREE.Sphere();

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.name = name;
  }

  /**
   * Recomputes centerline, rotation-minimizing parallel-transport frame, and
   * circular tube vertices in-place with zero heap allocations.
   */
  public updateEndpoints(startX: number, endX: number): void {
    const L = endX - startX;
    if (!Number.isFinite(L) || L <= 0) {
      throw new RangeError(`Spring length must be positive and finite; got [${startX}, ${endX}]`);
    }

    const desiredLead = PHYSICS3_OSCILLATOR_ANCHORS.springEndLeadLength;
    const lead = Math.min(desiredLead, L * 0.14);
    const activeL = L - 2.0 * lead;

    this.lastStartX = startX;
    this.lastEndX = endX;
    this.lastLeadLength = lead;

    const M = this.totalCenterSamples - 1;
    const leadSegs = this.leadSegments;
    const coilSegs = this.coilSegments;
    const twoPiTurns = Math.PI * 2.0 * this.turns;
    const ramp = this.rampFraction;

    // 1. Sample continuous C2 centerline
    for (let i = 0; i <= M; i++) {
      if (i <= leadSegs) {
        const u = i / leadSegs;
        this.centerX[i] = startX + u * lead;
        this.centerY[i] = this.axisY;
        this.centerZ[i] = this.axisZ;
      } else if (i <= leadSegs + coilSegs) {
        const s = (i - leadSegs) / coilSegs;
        const rStart = s < ramp ? smoothstep5(s / ramp) : 1.0;
        const rEnd = s > 1.0 - ramp ? smoothstep5((1.0 - s) / ramp) : 1.0;
        const radius = this.coilMeanRadius * (rStart < rEnd ? rStart : rEnd);
        const theta = this.theta0 + twoPiTurns * s;

        this.centerX[i] = startX + lead + s * activeL;
        this.centerY[i] = this.axisY + radius * Math.cos(theta);
        this.centerZ[i] = this.axisZ + radius * Math.sin(theta);
      } else {
        const u = (i - (leadSegs + coilSegs)) / leadSegs;
        this.centerX[i] = endX - lead + u * lead;
        this.centerY[i] = this.axisY;
        this.centerZ[i] = this.axisZ;
      }
    }

    // 2. Parallel-transport Bishop frame along centerline (zero flips, constant circular wire)
    let prevTx = 1.0;
    let prevTy = 0.0;
    let prevTz = 0.0;
    let nx = 0.0;
    let ny = 1.0;
    let nz = 0.0;

    const ringVerts = this.radialSegments + 1;
    const wireR = this.wireRadius;

    for (let i = 0; i <= M; i++) {
      let tx: number;
      let ty: number;
      let tz: number;

      if (i === 0 || i === M) {
        // Exact axial tangent on straight seat leads so end rings sit flush on x = startX / endX
        tx = 1.0;
        ty = 0.0;
        tz = 0.0;
      } else {
        tx = this.centerX[i + 1] - this.centerX[i - 1];
        ty = this.centerY[i + 1] - this.centerY[i - 1];
        tz = this.centerZ[i + 1] - this.centerZ[i - 1];
        const invLen = 1.0 / Math.hypot(tx, ty, tz);
        tx *= invLen;
        ty *= invLen;
        tz *= invLen;
      }

      if (i > 0) {
        // Rotate previous normal from prevT to T via Rodrigues formula
        const vx = prevTy * tz - prevTz * ty;
        const vy = prevTz * tx - prevTx * tz;
        const vz = prevTx * ty - prevTy * tx;
        const sinA = Math.hypot(vx, vy, vz);
        const cosA = Math.max(-1.0, Math.min(1.0, prevTx * tx + prevTy * ty + prevTz * tz));

        if (sinA > 1e-9) {
          const invSin = 1.0 / sinA;
          const kx = vx * invSin;
          const ky = vy * invSin;
          const kz = vz * invSin;

          const kCrossNx = ky * nz - kz * ny;
          const kCrossNy = kz * nx - kx * nz;
          const kCrossNz = kx * ny - ky * nx;
          const kDotN = kx * nx + ky * ny + kz * nz;
          const oneMinusCos = 1.0 - cosA;

          nx = nx * cosA + kCrossNx * sinA + kx * kDotN * oneMinusCos;
          ny = ny * cosA + kCrossNy * sinA + ky * kDotN * oneMinusCos;
          nz = nz * cosA + kCrossNz * sinA + kz * kDotN * oneMinusCos;
        }

        // Re-orthogonalize against T to prevent numerical drift
        const nDotT = nx * tx + ny * ty + nz * tz;
        nx -= nDotT * tx;
        ny -= nDotT * ty;
        nz -= nDotT * tz;
        const invNLen = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invNLen;
        ny *= invNLen;
        nz *= invNLen;
      }

      prevTx = tx;
      prevTy = ty;
      prevTz = tz;

      // Binormal B = T x N
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;

      const cx = this.centerX[i];
      const cy = this.centerY[i];
      const cz = this.centerZ[i];

      const rowBase = i * ringVerts * 3;
      for (let j = 0; j < ringVerts; j++) {
        const cPhi = this.cosPhi[j];
        const sPhi = this.sinPhi[j];
        const rnx = nx * cPhi + bx * sPhi;
        const rny = ny * cPhi + by * sPhi;
        const rnz = nz * cPhi + bz * sPhi;

        const out = rowBase + j * 3;
        this.positions[out] = cx + wireR * rnx;
        this.positions[out + 1] = cy + wireR * rny;
        this.positions[out + 2] = cz + wireR * rnz;
        this.normals[out] = rnx;
        this.normals[out + 1] = rny;
        this.normals[out + 2] = rnz;
      }
    }

    // 3. End-cap center vertices (flush on seat planes)
    const sIdx = this.startCapVertexIdx * 3;
    this.positions[sIdx] = startX;
    this.positions[sIdx + 1] = this.axisY;
    this.positions[sIdx + 2] = this.axisZ;
    this.normals[sIdx] = -1.0;
    this.normals[sIdx + 1] = 0.0;
    this.normals[sIdx + 2] = 0.0;

    const eIdx = this.endCapVertexIdx * 3;
    this.positions[eIdx] = endX;
    this.positions[eIdx + 1] = this.axisY;
    this.positions[eIdx + 2] = this.axisZ;
    this.normals[eIdx] = 1.0;
    this.normals[eIdx + 1] = 0.0;
    this.normals[eIdx + 2] = 0.0;

    this.positionAttr.needsUpdate = true;
    this.normalAttr.needsUpdate = true;

    // 4. Update boundingBox & boundingSphere in-place (zero allocation, accurate frustum culling)
    const maxR = this.coilMeanRadius + this.wireRadius;
    const bb = this.geometry.boundingBox!;
    bb.min.set(startX, this.axisY - maxR, this.axisZ - maxR);
    bb.max.set(endX, this.axisY + maxR, this.axisZ + maxR);
    const bs = this.geometry.boundingSphere!;
    bs.center.set(0.5 * (startX + endX), this.axisY, this.axisZ);
    bs.radius = Math.hypot(0.5 * L, maxR, maxR);
  }

  /**
   * Computes true geometric diagnostics directly from the live centerline and vertex buffers.
   */
  public measureMetrics(): SpringMeshMetrics {
    const M = this.totalCenterSamples - 1;
    const ringVerts = this.radialSegments + 1;

    // Measure actual cross-sectional wire radius across all rings
    let rMin = Infinity;
    let rMax = -Infinity;
    for (let i = 0; i <= M; i++) {
      const cx = this.centerX[i];
      const cy = this.centerY[i];
      const cz = this.centerZ[i];
      const rowBase = i * ringVerts * 3;
      for (let j = 0; j < this.radialSegments; j++) {
        const off = rowBase + j * 3;
        const dx = this.positions[off] - cx;
        const dy = this.positions[off + 1] - cy;
        const dz = this.positions[off + 2] - cz;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < rMin) rMin = dist;
        if (dist > rMax) rMax = dist;
      }
    }

    // Measure minimum clearance between non-adjacent centerline samples (excluding local arc neighbors within 0.35 turn)
    const samplesPerTurn = this.coilSegments / this.turns;
    const excludeNeighborWindow = Math.ceil(samplesPerTurn * 0.35);
    let minCenterDist = Infinity;
    for (let i = 0; i <= M; i++) {
      const x1 = this.centerX[i];
      const y1 = this.centerY[i];
      const z1 = this.centerZ[i];
      for (let k = i + excludeNeighborWindow; k <= M; k++) {
        const d = Math.hypot(
          this.centerX[k] - x1,
          this.centerY[k] - y1,
          this.centerZ[k] - z1,
        );
        if (d < minCenterDist) minCenterDist = d;
      }
    }

    const activeL = this.lastEndX - this.lastStartX - 2.0 * this.lastLeadLength;
    return {
      startX: this.lastStartX,
      endX: this.lastEndX,
      lengthScene: this.lastEndX - this.lastStartX,
      turns: this.turns,
      wireRadius: this.wireRadius,
      coilMeanRadius: this.coilMeanRadius,
      nominalPitchScene: activeL / this.turns,
      minNonAdjacentClearanceScene: minCenterDist - 2.0 * this.wireRadius,
      measuredWireRadiusMin: rMin,
      measuredWireRadiusMax: rMax,
      centerlineStart: {
        x: this.centerX[0],
        y: this.centerY[0],
        z: this.centerZ[0],
      },
      centerlineEnd: {
        x: this.centerX[M],
        y: this.centerY[M],
        z: this.centerZ[M],
      },
    };
  }
}

// ============================================================================
// 5. Diagnostic Interfaces
// ============================================================================

export interface Physics3LandmarkNDC {
  readonly ndcX: number;
  readonly ndcY: number;
  readonly ndcZ: number;
  readonly inFront: boolean;
}

export interface Physics3FramingDiagnostics {
  readonly layoutMode: Physics3LayoutMode;
  readonly cameraType: "orthographic";
  readonly stageWidth: number;
  readonly stageHeight: number;
  readonly stageAspect: number;
  readonly cameraPosition: { readonly x: number; readonly y: number; readonly z: number };
  readonly cameraTarget: { readonly x: number; readonly y: number; readonly z: number };
  readonly cameraRotation: { readonly x: number; readonly y: number; readonly z: number };
  readonly cameraFrustum: {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
    readonly near: number;
    readonly far: number;
  };
  readonly isFullyContained: boolean;
  readonly horizontalOccupancy: number;
  readonly verticalOccupancy: number;
  readonly sweptBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly currentBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly ndcBounds: {
    readonly minNdcX: number;
    readonly maxNdcX: number;
    readonly minNdcY: number;
    readonly maxNdcY: number;
  };
  readonly landmarks: Record<string, Physics3LandmarkNDC>;
}

export interface Physics3MechanicalDiagnostics {
  readonly displayTimeSeconds: number;
  readonly mass1WorldX: number;
  readonly mass2WorldX: number;
  readonly seatsWorld: Record<
    "wallL" | "m1L" | "m1R" | "m2L" | "m2R" | "wallR",
    {
      readonly minX: number;
      readonly maxX: number;
      readonly minY: number;
      readonly maxY: number;
      readonly minZ: number;
      readonly maxZ: number;
      readonly contactPlaneX: number;
      readonly centerY: number;
      readonly centerZ: number;
    }
  >;
  readonly springs: {
    readonly left: SpringMeshMetrics;
    readonly coupling: SpringMeshMetrics;
    readonly right: SpringMeshMetrics;
  };
  readonly endpointGaps: {
    readonly leftStart: number;
    readonly leftEnd: number;
    readonly couplingStart: number;
    readonly couplingEnd: number;
    readonly rightStart: number;
    readonly rightEnd: number;
    readonly maxGap: number;
  };
  readonly carriageRailContacts: {
    readonly mass1OnRailX: boolean;
    readonly mass2OnRailX: boolean;
    readonly mass1PadGapY: number;
    readonly mass2PadGapY: number;
    readonly mass1RailOverlapZ: boolean;
    readonly mass2RailOverlapZ: boolean;
  };
}

export interface Physics3DiagnosticsStats {
  readonly renderCount: number;
  readonly state: CourseVisualState;
  readonly isRunning: boolean;
  readonly isIntersecting: boolean;
  readonly isDocumentVisible: boolean;
  readonly isReducedMotion: boolean;
  readonly isContextLost: boolean;
  readonly manualOverrideActive: boolean;
  readonly rendererGeometries: number;
  readonly rendererTextures: number;
  readonly rendererPrograms: number;
}

export type Physics3DebugCameraView = "front" | "three-quarter" | "side" | "top" | "rear";

// ============================================================================
// 6. Helper Geometry Builders (Chamfered Machined Blocks)
// ============================================================================

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/**
 * Builds a chamfered box whose EXACT final bounding box matches
 * [-width/2, +width/2] x [-height/2, +height/2] x [-depth/2, +depth/2].
 */
function createChamferedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  bevel: number,
  cornerRadius: number,
): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, width * 0.15, height * 0.15, depth * 0.15);
  const innerW = width - 2.0 * b;
  const innerH = height - 2.0 * b;
  const innerD = depth - 2.0 * b;
  const shape = createRoundedRectShape(innerW, innerH, Math.max(0.002, cornerRadius - b));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 7. Three.js Scene Implementation
// ============================================================================

export class Physics3CoupledOscillatorScene implements CourseVisualScene {
  private readonly container: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly rootGroup: THREE.Group;
  private readonly lightingGroup: THREE.Group;
  private readonly plinthGroup: THREE.Group;
  private readonly railGroup: THREE.Group;
  private readonly fixedSupportsGroup: THREE.Group;
  private readonly mass1Group: THREE.Group;
  private readonly mass2Group: THREE.Group;
  private readonly springGroup: THREE.Group;

  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  private springLeft: DynamicHelicalSpring | null = null;
  private springCoupling: DynamicHelicalSpring | null = null;
  private springRight: DynamicHelicalSpring | null = null;
  private mass1AccentMat: THREE.MeshStandardMaterial | null = null;
  private mass2AccentMat: THREE.MeshStandardMaterial | null = null;

  // Named seat meshes for exact world-transform diagnostics
  private seatMeshes: Partial<
    Record<"wallL" | "m1L" | "m1R" | "m2L" | "m2R" | "wallR", THREE.Mesh>
  > = {};
  private carriageMeshes: { m1?: THREE.Mesh; m2?: THREE.Mesh } = {};
  private railFrontMesh: THREE.Mesh | null = null;
  private railRearMesh: THREE.Mesh | null = null;

  private readonly sweptApparatusBounds = new THREE.Box3();
  private readonly cameraTarget = new THREE.Vector3();
  private currentLayoutMode: Physics3LayoutMode = "desktop";
  private debugCameraView: Physics3DebugCameraView = "front";

  // Lifecycle & loop state
  private state: CourseVisualState = "loading";
  private isDisposed = false;
  private isContextLost = false;
  private isReducedMotion = false;
  private isDocumentVisible = true;
  private isIntersecting = false;
  private hasIntersectionUpdate = false;
  private isRunning = false;
  private animationFrameId: number | null = null;
  private lastFrameTimestampS = 0;
  private accumulatedDisplayTimeS = 0;
  private manualTimeOverrideS: number | null = null;
  private lastAppliedSample: CoupledOscillatorSample = sampleCoupledOscillators(0);
  private renderCount = 0;

  // Observers & listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;
  private boundReducedMotionHandler: ((e: MediaQueryListEvent) => void) | null = null;
  private boundVisibilityHandler: (() => void) | null = null;
  private boundContextLostHandler: ((e: Event) => void) | null = null;
  private boundContextRestoredHandler: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-3.5, 3.5, 2.0, -2.0, 0.5, 40.0);

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = "oscillatorRootGroup";
    this.scene.add(this.rootGroup);

    this.lightingGroup = new THREE.Group();
    this.lightingGroup.name = "oscillatorLightingGroup";
    this.scene.add(this.lightingGroup);

    this.plinthGroup = new THREE.Group();
    this.plinthGroup.name = "oscillatorPlinthGroup";
    this.rootGroup.add(this.plinthGroup);

    this.railGroup = new THREE.Group();
    this.railGroup.name = "oscillatorRailGroup";
    this.rootGroup.add(this.railGroup);

    this.fixedSupportsGroup = new THREE.Group();
    this.fixedSupportsGroup.name = "oscillatorFixedSupportsGroup";
    this.rootGroup.add(this.fixedSupportsGroup);

    this.mass1Group = new THREE.Group();
    this.mass1Group.name = "oscillatorMass1Group";
    this.rootGroup.add(this.mass1Group);

    this.mass2Group = new THREE.Group();
    this.mass2Group.name = "oscillatorMass2Group";
    this.rootGroup.add(this.mass2Group);

    this.springGroup = new THREE.Group();
    this.springGroup.name = "oscillatorSpringGroup";
    this.rootGroup.add(this.springGroup);
  }

  private trackDisposable<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.OrthographicCamera {
    return this.camera;
  }

  public getSample(): CoupledOscillatorSample {
    return this.lastAppliedSample;
  }

  // ==========================================================================
  // Mount Sequence with Atomic Fallback on Error
  // ==========================================================================

  public async mount(): Promise<void> {
    if (this.isDisposed) return;

    this.isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true;
    this.isReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      const canvas = document.createElement("canvas");
      canvas.className = "physics3-coupled-oscillators-hero-canvas";
      canvas.setAttribute("aria-hidden", "true");
      canvas.tabIndex = -1;
      canvas.style.pointerEvents = "none";
      this.canvas = canvas;

      this.renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;

      this.setupProceduralEnvironment();
      this.setupLighting();
      this.buildPlinthAndFeet();
      this.buildGuideRails();
      this.buildEndSupports();
      this.buildEqualMasses();
      this.buildDynamicSprings();

      // Apply initial sample and compute exact swept bounds across full allowed travel
      this.accumulatedDisplayTimeS = PHYSICS3_OSCILLATOR_CONSTANTS.reducedMotionDisplayTimeS;
      this.computeSweptApparatusBounds();
      this.applySample(sampleCoupledOscillators(this.accumulatedDisplayTimeS));

      this.container.appendChild(canvas);

      // Hide static fallback now that WebGL is mounted
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) fallback.setAttribute("hidden", "");

      this.setupEventListeners();
      this.handleResize();

      // Verify initial render succeeded before marking ready
      this.render();
      this.container.setAttribute("data-ready", "true");

      // Expose scoped test/diagnostic hook only on successful mount
      (
        this.container as HTMLElement & {
          __physics3CoupledSim?: Physics3CoupledOscillatorScene;
        }
      ).__physics3CoupledSim = this;

      // Conservative initial visibility check if IntersectionObserver hasn't fired yet
      const rect = this.container.getBoundingClientRect();
      const vh = typeof window !== "undefined" ? window.innerHeight : 900;
      if (!this.hasIntersectionUpdate) {
        this.isIntersecting = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < vh;
      }

      this.evaluateRunState();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.activateStaticFallback(msg);
    }
  }

  private activateStaticFallback(errorMsg?: string): void {
    this.stopAnimationLoop();
    this.disconnectListeners();
    this.disposeResourcesOnly();

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
    this.canvas = null;

    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    this.container.setAttribute("data-ready", "true");
    if (errorMsg) {
      this.container.setAttribute("data-visual-error", errorMsg);
    }

    const host = this.container as HTMLElement & {
      __physics3CoupledSim?: Physics3CoupledOscillatorScene;
    };
    if (host.__physics3CoupledSim === this) {
      delete host.__physics3CoupledSim;
    }

    const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
    if (fallback) fallback.removeAttribute("hidden");
  }

  // ==========================================================================
  // Procedural Local PMREM Environment & Coherent Lighting
  // ==========================================================================

  private setupProceduralEnvironment(): void {
    if (!this.renderer) return;

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c1320);

    const panelGeo = new THREE.PlaneGeometry(12, 6);
    const topPanelMat = new THREE.MeshBasicMaterial({ color: 0x455f7c, side: THREE.DoubleSide });
    const topPanel = new THREE.Mesh(panelGeo, topPanelMat);
    topPanel.position.set(0, 6.5, 2.5);
    topPanel.rotation.x = Math.PI * 0.42;
    envScene.add(topPanel);

    const leftPanelMat = new THREE.MeshBasicMaterial({ color: 0x334b65, side: THREE.DoubleSide });
    const leftPanel = new THREE.Mesh(panelGeo, leftPanelMat);
    leftPanel.position.set(-7, 2.2, 3.5);
    leftPanel.rotation.y = Math.PI * 0.35;
    envScene.add(leftPanel);

    const rightPanelMat = new THREE.MeshBasicMaterial({ color: 0x2d435a, side: THREE.DoubleSide });
    const rightPanel = new THREE.Mesh(panelGeo, rightPanelMat);
    rightPanel.position.set(7, 2.2, 3.5);
    rightPanel.rotation.y = -Math.PI * 0.35;
    envScene.add(rightPanel);

    const warmBounceMat = new THREE.MeshBasicMaterial({ color: 0x4b3f30, side: THREE.DoubleSide });
    const warmBounce = new THREE.Mesh(panelGeo, warmBounceMat);
    warmBounce.position.set(0.5, -3.5, 4.5);
    warmBounce.rotation.x = -Math.PI * 0.38;
    envScene.add(warmBounce);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.04);
    this.envRenderTarget = rt;
    this.scene.environment = rt.texture;

    panelGeo.dispose();
    topPanelMat.dispose();
    leftPanelMat.dispose();
    rightPanelMat.dispose();
    warmBounceMat.dispose();
    pmrem.dispose();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x1b2738, 1.18);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xb8d0e8, 0x0c1320, 0.92);
    this.lightingGroup.add(hemi);

    // Neutral cool studio key light
    const keyLight = new THREE.DirectionalLight(0xf3f7fc, 2.45);
    keyLight.position.set(2.8, 5.2, 5.0);
    this.lightingGroup.add(keyLight);

    // Soft slate fill light from opposite side
    const fillLight = new THREE.DirectionalLight(0x88a8c8, 1.25);
    fillLight.position.set(-3.8, 2.6, 3.8);
    this.lightingGroup.add(fillLight);

    // Restrained cool rim light separating metallic contours from dark canvas
    const rimLight = new THREE.DirectionalLight(0x8acbe8, 1.02);
    rimLight.position.set(0.0, 4.2, -4.4);
    this.lightingGroup.add(rimLight);

    // Subtle warm kicker enriching the bronze coupling spring and brass feet
    const warmKicker = new THREE.DirectionalLight(0xe5cfa0, 0.78);
    warmKicker.position.set(0.4, 0.45, 4.4);
    this.lightingGroup.add(warmKicker);
  }

  // ==========================================================================
  // Static Geometry: Plinth, Deck, Feet & Grounded Contact Shadow
  // ==========================================================================

  private buildPlinthAndFeet(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    const plinthMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x263546,
        roughness: 0.5,
        metalness: 0.36,
      }),
    );
    const deckMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x33475a,
        roughness: 0.42,
        metalness: 0.44,
      }),
    );
    const trimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x4b6279,
        roughness: 0.36,
        metalness: 0.58,
      }),
    );
    const rubberMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x161f2b,
        roughness: 0.84,
        metalness: 0.08,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb09973,
        roughness: 0.32,
        metalness: 0.74,
      }),
    );

    // 1. Chamfered graphite plinth slab (y: 0.10 .. 0.24)
    const slabH = a.slabTopY - a.slabBottomY;
    const slabGeo = this.trackDisposable(
      createChamferedBoxGeometry(a.baseWidth, slabH, a.baseDepth, 0.016, 0.045),
    );
    const slabMesh = new THREE.Mesh(slabGeo, plinthMat);
    slabMesh.name = "oscillatorBaseSlab";
    slabMesh.position.set(0, a.slabBottomY + slabH * 0.5, 0);
    this.plinthGroup.add(slabMesh);

    // 2. Machined upper deck plate (y: 0.24 .. 0.30)
    const deckH = a.deckTopY - a.slabTopY;
    const deckGeo = this.trackDisposable(
      createChamferedBoxGeometry(a.deckWidth, deckH, a.deckDepth, 0.01, 0.032),
    );
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.name = "oscillatorDeck";
    deckMesh.position.set(0, a.slabTopY + deckH * 0.5, 0);
    this.plinthGroup.add(deckMesh);

    // Quiet front machined edge accent line on deck
    const trimGeo = this.trackDisposable(new THREE.BoxGeometry(a.deckWidth - 0.08, 0.01, 0.012));
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.name = "oscillatorDeckFrontTrim";
    trimMesh.position.set(0, a.deckTopY - 0.008, a.deckDepth * 0.5);
    this.plinthGroup.add(trimMesh);

    // 3. Four grounded leveling feet seated strictly from y=0.00 to y=0.10 inside plinth footprint
    const padH = a.footPadHeight;
    const collarH = a.footTopY - padH;
    const padGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.footOuterRadius - 0.005, a.footOuterRadius, padH, 28),
    );
    const collarGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.footOuterRadius * 0.82, a.footOuterRadius * 0.9, collarH, 28),
    );

    const footCoords: ReadonlyArray<readonly [number, number]> = [
      [-a.footAbsX, a.footAbsZ],
      [a.footAbsX, a.footAbsZ],
      [-a.footAbsX, -a.footAbsZ],
      [a.footAbsX, -a.footAbsZ],
    ];

    footCoords.forEach(([fx, fz], idx) => {
      const footGroup = new THREE.Group();
      footGroup.name = `oscillatorFoot_${idx}`;

      const pad = new THREE.Mesh(padGeo, rubberMat);
      pad.name = `oscillatorFootPad_${idx}`;
      pad.position.set(fx, padH * 0.5, fz);
      footGroup.add(pad);

      const collar = new THREE.Mesh(collarGeo, brassMat);
      collar.name = `oscillatorFootCollar_${idx}`;
      collar.position.set(fx, padH + collarH * 0.5, fz);
      footGroup.add(collar);

      this.plinthGroup.add(footGroup);
    });

    // 4. Soft grounded procedural contact shadow (excluded from camera bounds)
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 64, 18, 128, 64, 122);
      grad.addColorStop(0, "rgba(4, 7, 14, 0.34)");
      grad.addColorStop(0.62, "rgba(4, 7, 14, 0.14)");
      grad.addColorStop(1, "rgba(4, 7, 14, 0.0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 128);
    }
    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(6.4, 1.9));
    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.name = "contactShadow";
    shadowMesh.rotation.x = -Math.PI * 0.5;
    shadowMesh.position.set(0, 0.001, 0);
    this.plinthGroup.add(shadowMesh);
  }

  // ==========================================================================
  // Static Geometry: Twin Brushed-Steel Guide Rails & Quiet Equilibrium Ticks
  // ==========================================================================

  private buildGuideRails(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;
    const railLen = a.railXMax - a.railXMin;

    const bedMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x223040,
        roughness: 0.48,
        metalness: 0.42,
      }),
    );
    const railMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x768ea5,
        roughness: 0.26,
        metalness: 0.78,
      }),
    );
    const railCrownMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x93aac0,
        roughness: 0.2,
        metalness: 0.84,
      }),
    );

    // Low central bed tying both guide rails to the deck (y: 0.30 .. 0.37)
    const bedH = a.railBedTopY - a.railBottomY;
    const bedGeo = this.trackDisposable(new THREE.BoxGeometry(railLen, bedH, 0.64));
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.name = "oscillatorRailBed";
    bedMesh.position.set(0, a.railBottomY + bedH * 0.5, a.railCenterZ);
    this.railGroup.add(bedMesh);

    // Twin precision guide rails seated on deck (y: 0.30 .. 0.48) at z = ±0.22
    const railH = a.railTopY - a.railBottomY;
    const railGeo = this.trackDisposable(
      createChamferedBoxGeometry(railLen, railH, a.guideRailWidthZ, 0.008, 0.012),
    );
    const railFront = new THREE.Mesh(railGeo, railMat);
    railFront.name = "oscillatorRailFront";
    railFront.position.set(0, a.railBottomY + railH * 0.5, a.twinRailAbsZ);
    this.railFrontMesh = railFront;
    this.railGroup.add(railFront);

    const railRear = new THREE.Mesh(railGeo, railMat);
    railRear.name = "oscillatorRailRear";
    railRear.position.set(0, a.railBottomY + railH * 0.5, -a.twinRailAbsZ);
    this.railRearMesh = railRear;
    this.railGroup.add(railRear);

    // Narrow polished running crown inlay seated flush at rail top (y: 0.474 .. 0.480)
    const crownGeo = this.trackDisposable(new THREE.BoxGeometry(railLen - 0.04, 0.006, 0.048));
    const crownFront = new THREE.Mesh(crownGeo, railCrownMat);
    crownFront.name = "oscillatorRailCrownFront";
    crownFront.position.set(0, a.railTopY - 0.003, a.twinRailAbsZ);
    const crownRear = new THREE.Mesh(crownGeo, railCrownMat);
    crownRear.name = "oscillatorRailCrownRear";
    crownRear.position.set(0, a.railTopY - 0.003, -a.twinRailAbsZ);
    this.railGroup.add(crownFront, crownRear);

    // Quiet fixed equilibrium reference marks flush on front deck face at x = -1.08, +1.08
    const markGeo = this.trackDisposable(new THREE.BoxGeometry(0.022, 0.014, 0.08));
    const mark1Mat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: new THREE.Color(0x56d8f5),
        emissiveIntensity: 0.22,
        roughness: 0.35,
        metalness: 0.3,
      }),
    );
    const mark2Mat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb4a5ee,
        emissive: new THREE.Color(0xb4a5ee),
        emissiveIntensity: 0.22,
        roughness: 0.35,
        metalness: 0.3,
      }),
    );
    const markCenterMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x6f849a,
        roughness: 0.45,
        metalness: 0.4,
      }),
    );

    const eqMark1 = new THREE.Mesh(markGeo, mark1Mat);
    eqMark1.name = "oscillatorEqMark1";
    eqMark1.position.set(a.mass1EquilibriumX, a.deckTopY + 0.007, 0.44);
    this.railGroup.add(eqMark1);

    const eqMark2 = new THREE.Mesh(markGeo, mark2Mat);
    eqMark2.name = "oscillatorEqMark2";
    eqMark2.position.set(a.mass2EquilibriumX, a.deckTopY + 0.007, 0.44);
    this.railGroup.add(eqMark2);

    const centerMarkGeo = this.trackDisposable(new THREE.BoxGeometry(0.014, 0.01, 0.05));
    const centerMark = new THREE.Mesh(centerMarkGeo, markCenterMat);
    centerMark.name = "oscillatorCenterMark";
    centerMark.position.set(0, a.deckTopY + 0.005, 0.44);
    this.railGroup.add(centerMark);
  }

  // ==========================================================================
  // Static Geometry: Restrained Architectural End Supports & Fixed Spring Seats
  // ==========================================================================

  private buildEndSupports(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    const supportMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x52687e,
        roughness: 0.36,
        metalness: 0.58,
      }),
    );
    const footPlateMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x3b4f64,
        roughness: 0.42,
        metalness: 0.5,
      }),
    );
    const seatMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8ea4ba,
        roughness: 0.26,
        metalness: 0.82,
      }),
    );

    const footW = a.supportFootOuterX - a.supportFootInnerX; // 0.24
    const footH = a.supportFootTopY - a.deckTopY; // 0.08
    const footGeo = this.trackDisposable(
      createChamferedBoxGeometry(footW, footH, a.supportFootDepthZ, 0.008, 0.02),
    );

    const uprightW = a.endSupportOuterFaceX - a.endSupportInnerFaceX; // 0.12
    const uprightH = a.supportTopY - a.supportFootTopY; // 1.18
    const uprightGeo = this.trackDisposable(
      createChamferedBoxGeometry(uprightW, uprightH, a.supportUprightDepthZ, 0.014, 0.03),
    );

    // Subtle side gusset rib connecting foot plate cleanly into upright
    const gussetGeo = this.trackDisposable(new THREE.BoxGeometry(0.06, 0.18, 0.14));

    // Machined cylindrical wall spring seat spanning from upright into exact wall seat plane (±2.78)
    // Length = 0.04 (0.02 seated into upright + 0.02 boss protruding to exact ±2.78)
    const seatLen = 0.04;
    const seatGeo = this.trackDisposable(new THREE.CylinderGeometry(0.064, 0.072, seatLen, 28));
    seatGeo.rotateZ(Math.PI * 0.5);

    const colletGeo = this.trackDisposable(new THREE.CylinderGeometry(0.034, 0.04, 0.016, 24));
    colletGeo.rotateZ(Math.PI * 0.5);

    const sides: ReadonlyArray<{ sign: -1 | 1; label: "Left" | "Right"; seatKey: "wallL" | "wallR" }> = [
      { sign: -1, label: "Left", seatKey: "wallL" },
      { sign: 1, label: "Right", seatKey: "wallR" },
    ];

    for (const { sign, label, seatKey } of sides) {
      const supportGroup = new THREE.Group();
      supportGroup.name = `oscillator${label}SupportGroup`;

      const footCenterX = sign * 0.5 * (a.supportFootInnerX + a.supportFootOuterX);
      const footMesh = new THREE.Mesh(footGeo, footPlateMat);
      footMesh.name = `oscillator${label}SupportFoot`;
      footMesh.position.set(footCenterX, a.deckTopY + footH * 0.5, 0);
      supportGroup.add(footMesh);

      const uprightCenterX = sign * 0.5 * (a.endSupportInnerFaceX + a.endSupportOuterFaceX);
      const uprightMesh = new THREE.Mesh(uprightGeo, supportMat);
      uprightMesh.name = `oscillator${label}Support`;
      uprightMesh.position.set(uprightCenterX, a.supportFootTopY + uprightH * 0.5, 0);
      supportGroup.add(uprightMesh);

      // Gusset inside upright/foot shoulder (away from spring axis)
      const gussetFront = new THREE.Mesh(gussetGeo, footPlateMat);
      gussetFront.position.set(sign * (a.endSupportInnerFaceX - 0.02), a.supportFootTopY + 0.09, 0.22);
      const gussetRear = new THREE.Mesh(gussetGeo, footPlateMat);
      gussetRear.position.set(sign * (a.endSupportInnerFaceX - 0.02), a.supportFootTopY + 0.09, -0.22);
      supportGroup.add(gussetFront, gussetRear);

      // Fixed spring seat socket whose spring-facing plane is EXACTLY wallLeftSeatX (-2.78) or wallRightSeatX (+2.78)
      const seatPlaneX = sign === -1 ? a.wallLeftSeatX : a.wallRightSeatX;
      const seatCenterX = seatPlaneX + sign * (seatLen * 0.5);
      const seatMesh = new THREE.Mesh(seatGeo, seatMat);
      seatMesh.name = sign === -1 ? "oscillatorSeatWallL" : "oscillatorSeatWallR";
      seatMesh.position.set(seatCenterX, a.springAxisY, a.springAxisZ);
      // Orient taper so narrower face faces the spring
      if (sign === 1) {
        seatMesh.rotation.y = Math.PI;
      }
      this.seatMeshes[seatKey] = seatMesh;
      supportGroup.add(seatMesh);

      // Inner collet ring seated flush at the spring seat plane (x within [seatPlaneX, upright])
      const colletMesh = new THREE.Mesh(colletGeo, supportMat);
      colletMesh.position.set(seatPlaneX + sign * 0.008, a.springAxisY, a.springAxisZ);
      supportGroup.add(colletMesh);

      this.fixedSupportsGroup.add(supportGroup);
    }
  }

  // ==========================================================================
  // Dynamic Geometry: Two Identical Equal Masses, Carriages & Spring Seats
  // ==========================================================================

  private buildEqualMasses(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    const bodyMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x40566e,
        roughness: 0.38,
        metalness: 0.52,
      }),
    );
    const carriageMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2c3c4f,
        roughness: 0.42,
        metalness: 0.58,
      }),
    );
    const sliderPadMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x627a92,
        roughness: 0.28,
        metalness: 0.72,
      }),
    );
    const socketMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8ea4ba,
        roughness: 0.26,
        metalness: 0.82,
      }),
    );

    this.mass1AccentMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: new THREE.Color(0x56d8f5),
        emissiveIntensity: 0.34,
        roughness: 0.28,
        metalness: 0.25,
      }),
    );
    this.mass2AccentMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb4a5ee,
        emissive: new THREE.Color(0xb4a5ee),
        emissiveIntensity: 0.18,
        roughness: 0.28,
        metalness: 0.25,
      }),
    );

    // Shared identical geometries for both equal masses (guarantees exact equal size & visual weight)
    const carriageH = a.carriageTopY - a.carriageBottomY; // 0.12
    const padH = 0.024;
    const carriageCoreH = carriageH - padH;
    const carriageCoreGeo = this.trackDisposable(
      createChamferedBoxGeometry(a.carriageHalfWidthX * 2.0, carriageCoreH, a.carriageDepthZ, 0.008, 0.018),
    );
    const padGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.carriageHalfWidthX * 2.0 - 0.02, padH, a.guideRailWidthZ + 0.02),
    );

    const bodyGeo = this.trackDisposable(
      createChamferedBoxGeometry(a.blockWidthX, a.blockHeightY, a.blockDepthZ, 0.022, 0.045),
    );

    // Narrow vertical front accent inlay & thin top cap accent line (restrained identity cue)
    const frontInlayGeo = this.trackDisposable(new THREE.BoxGeometry(0.046, 0.44, 0.012));
    const topInlayGeo = this.trackDisposable(new THREE.BoxGeometry(0.046, 0.01, 0.38));

    // Machined spring seat flange + stud occupying interval [bodyFace ±0.34 .. seatPlane ±0.42]
    // Embedded 0.01 into body face (±0.33 .. ±0.42 => length 0.09), outer face EXACTLY ±0.42
    const seatLen = a.springConnectorOffsetX - (a.blockWidthX * 0.5 - 0.01); // 0.09
    const seatGeo = this.trackDisposable(new THREE.CylinderGeometry(0.042, 0.068, seatLen, 28));
    seatGeo.rotateZ(Math.PI * 0.5);

    const buildMassAssembly = (
      group: THREE.Group,
      id: 1 | 2,
      accentMat: THREE.MeshStandardMaterial,
      leftSeatKey: "m1L" | "m2L",
      rightSeatKey: "m1R" | "m2R",
    ) => {
      // Carriage core (y: 0.504 .. 0.60) + twin guide pads seated directly on rail top (y: 0.48 .. 0.504)
      const carriageMesh = new THREE.Mesh(carriageCoreGeo, carriageMat);
      carriageMesh.name = `oscillatorMass${id}Carriage`;
      carriageMesh.position.set(0, a.carriageBottomY + padH + carriageCoreH * 0.5, 0);
      group.add(carriageMesh);

      const padFront = new THREE.Mesh(padGeo, sliderPadMat);
      padFront.name = `oscillatorMass${id}PadFront`;
      padFront.position.set(0, a.carriageBottomY + padH * 0.5, a.twinRailAbsZ);
      const padRear = new THREE.Mesh(padGeo, sliderPadMat);
      padRear.name = `oscillatorMass${id}PadRear`;
      padRear.position.set(0, a.carriageBottomY + padH * 0.5, -a.twinRailAbsZ);
      group.add(padFront, padRear);

      if (id === 1) {
        this.carriageMeshes.m1 = padFront;
      } else {
        this.carriageMeshes.m2 = padFront;
      }

      // Main equal mass body (y: 0.60 .. 1.48, x: -0.34 .. +0.34, z: -0.34 .. +0.34)
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.name = `oscillatorMass${id}Body`;
      bodyMesh.position.set(0, a.massBodyCenterY, 0);
      group.add(bodyMesh);

      // Restrained front + top accent inlay (strictly inside body bounds)
      const frontInlay = new THREE.Mesh(frontInlayGeo, accentMat);
      frontInlay.name = `oscillatorMass${id}Accent`;
      frontInlay.position.set(0, a.massBodyCenterY, a.blockDepthZ * 0.5 - 0.004);
      group.add(frontInlay);

      const topInlay = new THREE.Mesh(topInlayGeo, accentMat);
      topInlay.name = `oscillatorMass${id}TopAccent`;
      topInlay.position.set(0, a.bodyTopY - 0.003, 0);
      group.add(topInlay);

      // Left spring seat socket (local x: -0.42 .. -0.33, outer seat plane at exact -0.42)
      const leftSeat = new THREE.Mesh(seatGeo, socketMat);
      leftSeat.name = `oscillatorSeat${id}L`;
      leftSeat.position.set(-a.springConnectorOffsetX + seatLen * 0.5, a.springAxisY, a.springAxisZ);
      leftSeat.rotation.y = Math.PI; // Taper narrow toward -X spring contact
      this.seatMeshes[leftSeatKey] = leftSeat;
      group.add(leftSeat);

      // Right spring seat socket (local x: +0.33 .. +0.42, outer seat plane at exact +0.42)
      const rightSeat = new THREE.Mesh(seatGeo, socketMat);
      rightSeat.name = `oscillatorSeat${id}R`;
      rightSeat.position.set(a.springConnectorOffsetX - seatLen * 0.5, a.springAxisY, a.springAxisZ);
      this.seatMeshes[rightSeatKey] = rightSeat;
      group.add(rightSeat);
    };

    buildMassAssembly(this.mass1Group, 1, this.mass1AccentMat, "m1L", "m1R");
    buildMassAssembly(this.mass2Group, 2, this.mass2AccentMat, "m2L", "m2R");
  }

  // ==========================================================================
  // Dynamic Geometry: Three Continuously Deforming Helical Springs
  // ==========================================================================

  private buildDynamicSprings(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    const outerSpringMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xa8bad0, // Muted silver steel
        roughness: 0.25,
        metalness: 0.86,
      }),
    );

    const couplingSpringMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xc29c6e, // Muted brushed bronze (mechanical distinction, never electric glow)
        roughness: 0.27,
        metalness: 0.84,
      }),
    );

    this.springLeft = new DynamicHelicalSpring(
      "oscillatorSpringLeft",
      outerSpringMat,
      a.springAxisY,
      a.springAxisZ,
      a.coilMeanRadius,
      a.wireRadius,
      a.springTurns,
    );
    this.trackDisposable(this.springLeft.geometry);
    this.springGroup.add(this.springLeft.mesh);

    this.springCoupling = new DynamicHelicalSpring(
      "oscillatorSpringCoupling",
      couplingSpringMat,
      a.springAxisY,
      a.springAxisZ,
      a.coilMeanRadius,
      a.wireRadius,
      a.springTurns,
    );
    this.trackDisposable(this.springCoupling.geometry);
    this.springGroup.add(this.springCoupling.mesh);

    this.springRight = new DynamicHelicalSpring(
      "oscillatorSpringRight",
      outerSpringMat,
      a.springAxisY,
      a.springAxisZ,
      a.coilMeanRadius,
      a.wireRadius,
      a.springTurns,
    );
    this.trackDisposable(this.springRight.geometry);
    this.springGroup.add(this.springRight.mesh);
  }

  // ==========================================================================
  // Apply Analytic Sample to Masses, Inlays & Springs (Zero Allocations)
  // ==========================================================================

  private applySample(sample: CoupledOscillatorSample): void {
    this.lastAppliedSample = sample;

    // Translate masses strictly along X (never animate Y, Z, or rotation)
    this.mass1Group.position.set(sample.mass1SceneX, 0, 0);
    this.mass2Group.position.set(sample.mass2SceneX, 0, 0);

    // Update all three dynamic helical springs in place from the exact same sample
    const endpoints = getSpringEndpoints(sample);
    this.springLeft?.updateEndpoints(endpoints.left.start.x, endpoints.left.end.x);
    this.springCoupling?.updateEndpoints(endpoints.coupling.start.x, endpoints.coupling.end.x);
    this.springRight?.updateEndpoints(endpoints.right.start.x, endpoints.right.end.x);

    // Subtle, restrained inlay brightness derived from documented local energy share
    if (this.mass1AccentMat) {
      this.mass1AccentMat.emissiveIntensity = 0.16 + 0.34 * sample.localEnergy1Share;
    }
    if (this.mass2AccentMat) {
      this.mass2AccentMat.emissiveIntensity = 0.16 + 0.34 * sample.localEnergy2Share;
    }
  }

  // ==========================================================================
  // Swept Apparatus Bounds & Fixed Orthographic Camera Framing
  // ==========================================================================

  private computeSweptApparatusBounds(): void {
    const a = PHYSICS3_OSCILLATOR_ANCHORS;
    const box = new THREE.Box3();

    // 1. Static meshes (plinth, feet, rails, supports — excluding contactShadow)
    this.rootGroup.updateMatrixWorld(true);
    for (const grp of [this.plinthGroup, this.railGroup, this.fixedSupportsGroup]) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          box.expandByObject(obj);
        }
      });
    }

    // 2. Union real transformed dynamic meshes across conservative extreme displacements (±A)
    const extremePairs: ReadonlyArray<readonly [number, number]> = [
      [-a.maxDisplacementScene, -a.maxDisplacementScene],
      [-a.maxDisplacementScene, a.maxDisplacementScene],
      [a.maxDisplacementScene, -a.maxDisplacementScene],
      [a.maxDisplacementScene, a.maxDisplacementScene],
      [0, 0],
    ];
    for (const [dx1, dx2] of extremePairs) {
      const m1x = a.mass1EquilibriumX + dx1;
      const m2x = a.mass2EquilibriumX + dx2;
      this.mass1Group.position.set(m1x, 0, 0);
      this.mass2Group.position.set(m2x, 0, 0);
      this.springLeft?.updateEndpoints(a.wallLeftSeatX, m1x - a.springConnectorOffsetX);
      this.springCoupling?.updateEndpoints(
        m1x + a.springConnectorOffsetX,
        m2x - a.springConnectorOffsetX,
      );
      this.springRight?.updateEndpoints(m2x + a.springConnectorOffsetX, a.wallRightSeatX);
      this.rootGroup.updateMatrixWorld(true);

      for (const grp of [this.mass1Group, this.mass2Group, this.springGroup]) {
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            box.expandByObject(obj);
          }
        });
      }
    }

    this.sweptApparatusBounds.copy(box);
  }

  private fitCameraToSweptBounds(aspect: number): void {
    if (this.sweptApparatusBounds.isEmpty()) {
      this.computeSweptApparatusBounds();
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.sweptApparatusBounds.getCenter(center);
    this.sweptApparatusBounds.getSize(size);
    this.cameraTarget.copy(center);

    // Select orientation (production is strictly "front"; debug presets are QA-only)
    const a = PHYSICS3_OSCILLATOR_ANCHORS;
    let azimRad = 0;
    let elevRad = THREE.MathUtils.degToRad(a.cameraElevationDeg);
    if (this.debugCameraView === "three-quarter") {
      azimRad = THREE.MathUtils.degToRad(28);
      elevRad = THREE.MathUtils.degToRad(16);
    } else if (this.debugCameraView === "side") {
      azimRad = THREE.MathUtils.degToRad(84);
      elevRad = THREE.MathUtils.degToRad(6);
    } else if (this.debugCameraView === "top") {
      azimRad = 0;
      elevRad = THREE.MathUtils.degToRad(82);
    } else if (this.debugCameraView === "rear") {
      azimRad = Math.PI;
      elevRad = THREE.MathUtils.degToRad(10);
    }

    // Build orthonormal camera basis from azimuth & elevation (zero roll)
    const cosE = Math.cos(elevRad);
    const sinE = Math.sin(elevRad);
    const sinA = Math.sin(azimRad);
    const cosA = Math.cos(azimRad);

    // Vector from target toward camera
    const back = new THREE.Vector3(sinA * cosE, sinE, cosA * cosE).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, back).normalize();
    const camUp = new THREE.Vector3().crossVectors(back, right).normalize();

    // Project all 8 corners of sweptApparatusBounds into camera basis
    let minCamX = Infinity;
    let maxCamX = -Infinity;
    let minCamY = Infinity;
    let maxCamY = -Infinity;
    let minCamZ = Infinity;
    let maxCamZ = -Infinity;

    const corner = new THREE.Vector3();
    for (const x of [this.sweptApparatusBounds.min.x, this.sweptApparatusBounds.max.x]) {
      for (const y of [this.sweptApparatusBounds.min.y, this.sweptApparatusBounds.max.y]) {
        for (const z of [this.sweptApparatusBounds.min.z, this.sweptApparatusBounds.max.z]) {
          corner.set(x, y, z).sub(center);
          const cx = corner.dot(right);
          const cy = corner.dot(camUp);
          const cz = corner.dot(back);
          if (cx < minCamX) minCamX = cx;
          if (cx > maxCamX) maxCamX = cx;
          if (cy < minCamY) minCamY = cy;
          if (cy > maxCamY) maxCamY = cy;
          if (cz < minCamZ) minCamZ = cz;
          if (cz > maxCamZ) maxCamZ = cz;
        }
      }
    }

    // Center camera target on exact projected midpoint
    const midX = 0.5 * (minCamX + maxCamX);
    const midY = 0.5 * (minCamY + maxCamY);
    this.cameraTarget
      .copy(center)
      .addScaledVector(right, midX)
      .addScaledVector(camUp, midY);

    const projW = maxCamX - minCamX;
    const projH = maxCamY - minCamY;
    const projDepth = maxCamZ - minCamZ;

    const fillX = this.currentLayoutMode === "mobile" ? 0.9 : 0.91;
    const fillY = this.currentLayoutMode === "mobile" ? 0.84 : 0.86;

    const halfHeight = Math.max(projH / (2.0 * fillY), projW / (2.0 * aspect * fillX));
    const halfWidth = halfHeight * aspect;

    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;

    const cameraDistance = projDepth + 6.0;
    this.camera.position.copy(this.cameraTarget).addScaledVector(back, cameraDistance);
    this.camera.up.copy(camUp);
    this.camera.lookAt(this.cameraTarget);
    this.camera.near = 0.5;
    this.camera.far = cameraDistance + projDepth + 6.0;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private handleResize(): void {
    if (!this.renderer || !this.canvas || this.isDisposed) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const windowWidth = typeof window !== "undefined" ? window.innerWidth : width;
    this.currentLayoutMode = resolvePhysics3LayoutMode(windowWidth);

    const dprCap = width < 700 ? 1.25 : 1.6;
    const dpr = Math.min(window.devicePixelRatio || 1.0, dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    this.fitCameraToSweptBounds(aspect);
    this.render();
  }

  // ==========================================================================
  // Unified Run Eligibility & Frame Loop
  // ==========================================================================

  private evaluateRunState(): void {
    if (this.isDisposed) return;

    if (this.isContextLost) {
      this.stopAnimationLoop();
      this.state = "context-lost";
      this.container.setAttribute("data-motion", "context-lost");
      return;
    }

    if (this.isReducedMotion) {
      this.stopAnimationLoop();
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      if (this.manualTimeOverrideS === null) {
        this.applySample(
          sampleCoupledOscillators(PHYSICS3_OSCILLATOR_CONSTANTS.reducedMotionDisplayTimeS),
        );
      }
      this.render();
      return;
    }

    const eligible = this.isDocumentVisible && this.isIntersecting;
    if (eligible) {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      if (this.manualTimeOverrideS === null) {
        this.startAnimationLoop();
      } else {
        this.stopAnimationLoop();
      }
    } else {
      this.stopAnimationLoop();
      this.state = "paused";
      this.container.setAttribute("data-motion", "paused");
    }
  }

  private startAnimationLoop(): void {
    if (
      this.isRunning ||
      this.isDisposed ||
      this.isContextLost ||
      this.isReducedMotion ||
      this.manualTimeOverrideS !== null
    ) {
      return;
    }
    this.isRunning = true;
    this.lastFrameTimestampS = performance.now() * 0.001;
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private stopAnimationLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private loop = (timestampMs: number): void => {
    if (!this.isRunning || this.isDisposed || this.isContextLost) return;

    const nowS = timestampMs * 0.001;
    const rawDelta = nowS - this.lastFrameTimestampS;
    const delta = Math.min(0.05, Math.max(0.0, Number.isFinite(rawDelta) ? rawDelta : 0));
    this.lastFrameTimestampS = nowS;

    if (this.manualTimeOverrideS === null) {
      const T = PHYSICS3_OSCILLATOR_CONSTANTS.displayLoopDurationS;
      this.accumulatedDisplayTimeS = (this.accumulatedDisplayTimeS + delta) % T;
      this.applySample(sampleCoupledOscillators(this.accumulatedDisplayTimeS));
      this.render();
    }

    if (this.isRunning && !this.isDisposed && !this.isContextLost) {
      this.animationFrameId = requestAnimationFrame(this.loop);
    }
  };

  public render(): void {
    if (!this.renderer || this.isDisposed || this.isContextLost) return;
    if (this.container.clientWidth <= 0 || this.container.clientHeight <= 0) return;
    this.renderCount += 1;
    this.renderer.render(this.scene, this.camera);
  }

  // ==========================================================================
  // Scoped Observers & Context Loss Handling
  // ==========================================================================

  private setupEventListeners(): void {
    if (typeof window !== "undefined") {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.handleResize());
        this.resizeObserver.observe(this.container);
      }

      if (typeof IntersectionObserver !== "undefined") {
        this.intersectionObserver = new IntersectionObserver((entries) => {
          this.hasIntersectionUpdate = true;
          for (const entry of entries) {
            this.isIntersecting = entry.isIntersecting;
          }
          this.evaluateRunState();
        });
        this.intersectionObserver.observe(this.container);
      }

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.boundReducedMotionHandler = (e: MediaQueryListEvent) => {
        this.isReducedMotion = e.matches;
        this.evaluateRunState();
      };
      this.reducedMotionQuery.addEventListener("change", this.boundReducedMotionHandler);
    }

    if (typeof document !== "undefined") {
      this.boundVisibilityHandler = () => {
        this.isDocumentVisible = !document.hidden;
        this.evaluateRunState();
      };
      document.addEventListener("visibilitychange", this.boundVisibilityHandler);
    }

    if (this.canvas) {
      this.boundContextLostHandler = (e: Event) => {
        e.preventDefault();
        this.isContextLost = true;
        this.evaluateRunState();
      };
      this.boundContextRestoredHandler = () => {
        if (this.isDisposed) return;
        this.isContextLost = false;
        this.evaluateRunState();
        this.render();
      };
      this.canvas.addEventListener("webglcontextlost", this.boundContextLostHandler);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestoredHandler);
    }
  }

  private disconnectListeners(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    if (this.reducedMotionQuery && this.boundReducedMotionHandler) {
      this.reducedMotionQuery.removeEventListener("change", this.boundReducedMotionHandler);
      this.reducedMotionQuery = null;
      this.boundReducedMotionHandler = null;
    }
    if (typeof document !== "undefined" && this.boundVisibilityHandler) {
      document.removeEventListener("visibilitychange", this.boundVisibilityHandler);
      this.boundVisibilityHandler = null;
    }
    if (this.canvas) {
      if (this.boundContextLostHandler) {
        this.canvas.removeEventListener("webglcontextlost", this.boundContextLostHandler);
      }
      if (this.boundContextRestoredHandler) {
        this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestoredHandler);
      }
      this.boundContextLostHandler = null;
      this.boundContextRestoredHandler = null;
    }
  }

  // ==========================================================================
  // Test & Diagnostic API (Scoped to stage.__physics3CoupledSim)
  // ==========================================================================

  public setTimeOverride(displaySeconds: number | null): void {
    this.manualTimeOverrideS = displaySeconds;
    if (displaySeconds !== null) {
      this.stopAnimationLoop();
      const sample = sampleCoupledOscillators(displaySeconds);
      this.accumulatedDisplayTimeS = sample.displayTimeSeconds;
      this.applySample(sample);
      this.render();
    } else {
      this.evaluateRunState();
    }
  }

  /**
   * Non-interactive QA-only camera preset for verifying mechanical contacts
   * from side, top, rear, and three-quarter angles. Restoring "front" returns
   * the exact production frontal orthographic framing.
   */
  public setDebugCameraView(view: Physics3DebugCameraView): void {
    this.debugCameraView = view;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width > 0 && height > 0) {
      this.fitCameraToSweptBounds(width / height);
      this.render();
    }
  }

  public getFramingDiagnostics(): Physics3FramingDiagnostics {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const project = (worldPos: THREE.Vector3): Physics3LandmarkNDC => {
      const v = worldPos.clone().project(this.camera);
      const inFront =
        Number.isFinite(v.x) &&
        Number.isFinite(v.y) &&
        Number.isFinite(v.z) &&
        v.z >= -1.0 - 1e-4 &&
        v.z <= 1.0 + 1e-4;
      return { ndcX: v.x, ndcY: v.y, ndcZ: v.z, inFront };
    };

    const currentBox = new THREE.Box3();
    for (const grp of [
      this.plinthGroup,
      this.railGroup,
      this.fixedSupportsGroup,
      this.mass1Group,
      this.mass2Group,
      this.springGroup,
    ]) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          currentBox.expandByObject(obj);
        }
      });
    }

    const sweptCorners: Physics3LandmarkNDC[] = [];
    const sb = this.sweptApparatusBounds;
    for (const x of [sb.min.x, sb.max.x]) {
      for (const y of [sb.min.y, sb.max.y]) {
        for (const z of [sb.min.z, sb.max.z]) {
          sweptCorners.push(project(new THREE.Vector3(x, y, z)));
        }
      }
    }

    const minNdcX = Math.min(...sweptCorners.map((c) => c.ndcX));
    const maxNdcX = Math.max(...sweptCorners.map((c) => c.ndcX));
    const minNdcY = Math.min(...sweptCorners.map((c) => c.ndcY));
    const maxNdcY = Math.max(...sweptCorners.map((c) => c.ndcY));
    const isFullyContained =
      minNdcX >= -1.0 &&
      maxNdcX <= 1.0 &&
      minNdcY >= -1.0 &&
      maxNdcY <= 1.0 &&
      sweptCorners.every((c) => c.inFront);

    const a = PHYSICS3_OSCILLATOR_ANCHORS;
    const landmarks: Record<string, Physics3LandmarkNDC> = {
      leftSupportTop: project(new THREE.Vector3(-a.endSupportOuterFaceX, a.supportTopY, 0)),
      rightSupportTop: project(new THREE.Vector3(a.endSupportOuterFaceX, a.supportTopY, 0)),
      footFrontLeft: project(new THREE.Vector3(-a.footAbsX, a.floorY, a.footAbsZ)),
      footFrontRight: project(new THREE.Vector3(a.footAbsX, a.floorY, a.footAbsZ)),
      mass1Center: project(
        new THREE.Vector3(this.mass1Group.position.x, a.massBodyCenterY, 0),
      ),
      mass2Center: project(
        new THREE.Vector3(this.mass2Group.position.x, a.massBodyCenterY, 0),
      ),
      wallLeftSeat: project(new THREE.Vector3(a.wallLeftSeatX, a.springAxisY, a.springAxisZ)),
      wallRightSeat: project(new THREE.Vector3(a.wallRightSeatX, a.springAxisY, a.springAxisZ)),
    };

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    return {
      layoutMode: this.currentLayoutMode,
      cameraType: "orthographic",
      stageWidth: width,
      stageHeight: height,
      stageAspect: height > 0 ? width / height : 1,
      cameraPosition: {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      cameraTarget: {
        x: this.cameraTarget.x,
        y: this.cameraTarget.y,
        z: this.cameraTarget.z,
      },
      cameraRotation: {
        x: this.camera.rotation.x,
        y: this.camera.rotation.y,
        z: this.camera.rotation.z,
      },
      cameraFrustum: {
        left: this.camera.left,
        right: this.camera.right,
        top: this.camera.top,
        bottom: this.camera.bottom,
        near: this.camera.near,
        far: this.camera.far,
      },
      isFullyContained,
      horizontalOccupancy: (maxNdcX - minNdcX) * 0.5,
      verticalOccupancy: (maxNdcY - minNdcY) * 0.5,
      sweptBounds: {
        minX: sb.min.x,
        maxX: sb.max.x,
        minY: sb.min.y,
        maxY: sb.max.y,
        minZ: sb.min.z,
        maxZ: sb.max.z,
      },
      currentBounds: {
        minX: currentBox.min.x,
        maxX: currentBox.max.x,
        minY: currentBox.min.y,
        maxY: currentBox.max.y,
        minZ: currentBox.min.z,
        maxZ: currentBox.max.z,
      },
      ndcBounds: { minNdcX, maxNdcX, minNdcY, maxNdcY },
      landmarks,
    };
  }

  public getMechanicalDiagnostics(): Physics3MechanicalDiagnostics {
    this.rootGroup.updateMatrixWorld(true);

    const measureSeat = (
      mesh: THREE.Mesh | undefined,
      face: "minX" | "maxX",
    ) => {
      const box = new THREE.Box3();
      if (mesh) box.setFromObject(mesh);
      return {
        minX: box.min.x,
        maxX: box.max.x,
        minY: box.min.y,
        maxY: box.max.y,
        minZ: box.min.z,
        maxZ: box.max.z,
        contactPlaneX: face === "maxX" ? box.max.x : box.min.x,
        centerY: 0.5 * (box.min.y + box.max.y),
        centerZ: 0.5 * (box.min.z + box.max.z),
      };
    };

    const seatsWorld = {
      wallL: measureSeat(this.seatMeshes.wallL, "maxX"),
      m1L: measureSeat(this.seatMeshes.m1L, "minX"),
      m1R: measureSeat(this.seatMeshes.m1R, "maxX"),
      m2L: measureSeat(this.seatMeshes.m2L, "minX"),
      m2R: measureSeat(this.seatMeshes.m2R, "maxX"),
      wallR: measureSeat(this.seatMeshes.wallR, "minX"),
    };

    const leftMetrics = this.springLeft!.measureMetrics();
    const couplingMetrics = this.springCoupling!.measureMetrics();
    const rightMetrics = this.springRight!.measureMetrics();

    const dist3 = (
      p: { x: number; y: number; z: number },
      s: { contactPlaneX: number; centerY: number; centerZ: number },
    ) => Math.hypot(p.x - s.contactPlaneX, p.y - s.centerY, p.z - s.centerZ);

    const leftStart = dist3(leftMetrics.centerlineStart, seatsWorld.wallL);
    const leftEnd = dist3(leftMetrics.centerlineEnd, seatsWorld.m1L);
    const couplingStart = dist3(couplingMetrics.centerlineStart, seatsWorld.m1R);
    const couplingEnd = dist3(couplingMetrics.centerlineEnd, seatsWorld.m2L);
    const rightStart = dist3(rightMetrics.centerlineStart, seatsWorld.m2R);
    const rightEnd = dist3(rightMetrics.centerlineEnd, seatsWorld.wallR);

    const railFrontBox = this.railFrontMesh
      ? new THREE.Box3().setFromObject(this.railFrontMesh)
      : new THREE.Box3();
    const m1PadBox = this.carriageMeshes.m1
      ? new THREE.Box3().setFromObject(this.carriageMeshes.m1)
      : new THREE.Box3();
    const m2PadBox = this.carriageMeshes.m2
      ? new THREE.Box3().setFromObject(this.carriageMeshes.m2)
      : new THREE.Box3();

    const mass1OnRailX =
      m1PadBox.min.x >= railFrontBox.min.x - 1e-4 && m1PadBox.max.x <= railFrontBox.max.x + 1e-4;
    const mass2OnRailX =
      m2PadBox.min.x >= railFrontBox.min.x - 1e-4 && m2PadBox.max.x <= railFrontBox.max.x + 1e-4;
    const mass1RailOverlapZ =
      m1PadBox.min.z < railFrontBox.max.z && m1PadBox.max.z > railFrontBox.min.z;
    const mass2RailOverlapZ =
      m2PadBox.min.z < railFrontBox.max.z && m2PadBox.max.z > railFrontBox.min.z;

    return {
      displayTimeSeconds: this.lastAppliedSample.displayTimeSeconds,
      mass1WorldX: this.mass1Group.position.x,
      mass2WorldX: this.mass2Group.position.x,
      seatsWorld,
      springs: {
        left: leftMetrics,
        coupling: couplingMetrics,
        right: rightMetrics,
      },
      endpointGaps: {
        leftStart,
        leftEnd,
        couplingStart,
        couplingEnd,
        rightStart,
        rightEnd,
        maxGap: Math.max(leftStart, leftEnd, couplingStart, couplingEnd, rightStart, rightEnd),
      },
      carriageRailContacts: {
        mass1OnRailX,
        mass2OnRailX,
        mass1PadGapY: Math.abs(m1PadBox.min.y - railFrontBox.max.y),
        mass2PadGapY: Math.abs(m2PadBox.min.y - railFrontBox.max.y),
        mass1RailOverlapZ,
        mass2RailOverlapZ,
      },
    };
  }

  public getDiagnosticsStats(): Physics3DiagnosticsStats {
    return {
      renderCount: this.renderCount,
      state: this.state,
      isRunning: this.isRunning,
      isIntersecting: this.isIntersecting,
      isDocumentVisible: this.isDocumentVisible,
      isReducedMotion: this.isReducedMotion,
      isContextLost: this.isContextLost,
      manualOverrideActive: this.manualTimeOverrideS !== null,
      rendererGeometries: this.renderer?.info.memory.geometries ?? 0,
      rendererTextures: this.renderer?.info.memory.textures ?? 0,
      rendererPrograms: this.renderer?.info.programs?.length ?? 0,
    };
  }

  // ==========================================================================
  // Idempotent Disposal & Resource Cleanup
  // ==========================================================================

  private disposeResourcesOnly(): void {
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.scene.environment = null;

    const unique = new Set(this.disposables);
    for (const d of unique) {
      try {
        d.dispose();
      } catch {
        // Safe idempotent disposal
      }
    }
    this.disposables = [];

    this.springLeft = null;
    this.springCoupling = null;
    this.springRight = null;
    this.mass1AccentMat = null;
    this.mass2AccentMat = null;
    this.seatMeshes = {};
    this.carriageMeshes = {};
    this.railFrontMesh = null;
    this.railRearMesh = null;

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.state = "disposed";
    this.stopAnimationLoop();
    this.disconnectListeners();
    this.disposeResourcesOnly();

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
    this.canvas = null;

    const host = this.container as HTMLElement & {
      __physics3CoupledSim?: Physics3CoupledOscillatorScene;
    };
    if (host.__physics3CoupledSim === this) {
      delete host.__physics3CoupledSim;
    }
  }
}

export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const scene = new Physics3CoupledOscillatorScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
