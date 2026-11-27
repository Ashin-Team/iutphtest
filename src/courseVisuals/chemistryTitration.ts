/**
 * Acid-Base Titration Hero Visualization (lab-chemistry)
 *
 * Scientific & Art-Direction Architecture:
 * - Representative educational visualization of a near-endpoint strong-acid / strong-base
 *   titration (HCl / NaOH concept with phenolphthalein indicator).
 * - This is an illustrative, schematic final-stage loop (16.0 s, 5 discrete drops);
 *   droplet dimensions, meniscus travel, and time scales are intentionally amplified
 *   for visual legibility and do not represent calibrated analytical volumes or pH.
 * - Derived from a single immutable coordinate blueprint (`TITRATION_MODEL_ANCHORS`) and
 *   piecewise-smooth flask profile functions (`sampleFlaskOuterRadius`, `sampleFlaskInnerRadius`)
 *   shared across geometry construction, liquid containment, droplet trajectory, and tests.
 * - Fixed frontal camera with slight intentional elevation (no OrbitControls, no pointer parallax).
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

export { THREE };

export type ChemistryLayoutMode = "desktop" | "tablet" | "mobile";

export const TITRATION_LOOP_DURATION_SECONDS = 16.0;
export const TITRATION_REDUCED_MOTION_TIME_SECONDS = 13.5;

export const TITRATION_MODEL_ANCHORS = Object.freeze({
  // Base & leveling feet (Y=0 is tabletop ground plane)
  baseCenterX: -0.12,
  baseCenterZ: 0.0,
  baseWidth: 3.10,
  baseDepth: 1.65,
  footBottomY: 0.0,
  footTopY: 0.045,
  baseBottomY: 0.045,
  deckTopY: 0.18,
  baseThickness: 0.135,

  // Vertical support stand & socket
  standX: -0.90,
  standZ: -0.18,
  standSocketOuterRadius: 0.115,
  standSocketLowerY: 0.18,
  standSocketUpperY: 0.33,
  standRodRadius: 0.045,
  standRodLowerY: 0.24, // 0.090 insertion inside socket region [0.18, 0.33]
  standRodUpperY: 3.98,

  // Shared vertical titration centerline (burette bore, nozzle, droplet, flask opening)
  axisX: 0.40,
  axisZ: 0.0,

  // Clamp assembly connecting stand (standX, standZ) to burette (axisX, axisZ)
  clampGripCenterY: 3.15,
  clampCollarInnerRadius: 0.046,
  clampCollarOuterRadius: 0.078,
  clampCollarHeight: 0.14,
  clampArmRadius: 0.030,
  clampGripHeight: 0.068,
  clampGripThickness: 0.024,

  // Burette glass, graduations, stopcock & tapered tip
  buretteOuterRadius: 0.092,
  buretteInnerRadius: 0.070,
  buretteLipOuterRadius: 0.105,
  buretteBarrelLowerY: 2.32,
  buretteBarrelUpperLipY: 4.10,
  stopcockBodyCenterY: 2.15,
  stopcockBodyHalfHeight: 0.062,
  tipOutletWorldY: 1.94,
  tipOuterRadiusAtOutlet: 0.030,
  tipInnerRadiusAtOutlet: 0.013,

  // Burette illustrative liquid column
  initialBuretteLiquidTopY: 3.70,
  lowestBuretteLiquidTopY: 3.56,
  buretteLiquidBottomY: 2.21,
  buretteLiquidClearance: 0.004,
  buretteMeniscusDip: 0.012,

  // Erlenmeyer flask (local Y=0 sits flush on deckTopY=0.18)
  flaskHeight: 1.40,
  flaskMouthWorldY: 1.58, // deckTopY + flaskHeight
  flaskMaxOuterRadius: 0.66,
  flaskMouthOuterRadius: 0.182,
  flaskMouthInnerRadius: 0.140,
  flaskNeckOuterRadius: 0.165,
  flaskInnerFloorY: 0.035,
  flaskLiquidClearance: 0.008,
  initialFlaskFillY: 0.35,
  finalFlaskFillY: 0.39,

  // Motion & droplet envelope
  maxSwirlOffset: 0.040,
  maxSwirlYawRad: THREE.MathUtils.degToRad(9.5),
  swirlCyclesPerMix: 1.5,
  dropRadiusDesktop: 0.025,
  dropRadiusMobile: 0.030,
  dropImpactClearance: 0.002,
});

export interface TitrationDosePhase {
  readonly index: number;
  readonly growStart: number;
  readonly release: number;
  readonly impact: number;
  readonly mixEnd: number;
  readonly settleEnd: number;
  readonly isEndpoint: boolean;
}

export const TITRATION_SCHEDULE: readonly TitrationDosePhase[] = Object.freeze([
  { index: 0, growStart: 0.60, release: 0.90, impact: 1.65, mixEnd: 2.70, settleEnd: 2.90, isEndpoint: false },
  { index: 1, growStart: 2.90, release: 3.20, impact: 3.95, mixEnd: 5.00, settleEnd: 5.20, isEndpoint: false },
  { index: 2, growStart: 5.20, release: 5.50, impact: 6.25, mixEnd: 7.30, settleEnd: 7.55, isEndpoint: false },
  { index: 3, growStart: 7.55, release: 7.85, impact: 8.60, mixEnd: 9.90, settleEnd: 10.25, isEndpoint: false },
  { index: 4, growStart: 10.25, release: 10.55, impact: 11.30, mixEnd: 12.60, settleEnd: 12.60, isEndpoint: true },
]);

export const INITIAL_ACID_RESERVE_UNITS = 4.5;
export const RESET_START_TIME = 15.0;
export const RESET_MIDPOINT_TIME = 15.5;

export interface TitrationCycleSample {
  readonly timeSeconds: number;
  readonly normalizedTime: number;
  readonly phaseName:
    | "ready"
    | "grow"
    | "fall"
    | "mix"
    | "settle"
    | "endpoint-hold"
    | "reset";
  readonly activeDoseIndex: number;
  readonly releasedCount: number;
  readonly deliveredCount: number;
  readonly inFlightDose: number;
  readonly neutralizationReserve: number;
  readonly isEndpointReached: boolean;
  readonly valveOpenFactor: number; // 0 = shut, 1 = open
  readonly valveRotationRad: number;
  readonly buretteLiquidTopY: number;
  readonly flaskFillY: number;
  readonly dropState: "hidden" | "growing" | "falling";
  readonly dropGrowthProgress: number; // 0..1 while growing
  readonly dropFlightProgress: number; // 0..1 while falling
  readonly dropWorldY: number;
  readonly dropScaleX: number;
  readonly dropScaleY: number;
  readonly swirlProgress: number; // 0..1 during mixing
  readonly flaskOffsetX: number;
  readonly flaskOffsetZ: number;
  readonly flaskYawRad: number;
  readonly impactRippleProgress: number; // 0..1 shortly after impact, -1 when inactive
  readonly impactRippleStrength: number;
  readonly plumeStrength: number; // 0..1 transient localized pink
  readonly plumeSpread: number; // normalized radius/advection spread inside liquid
  readonly plumeSwirlAngle: number;
  readonly bulkPinkIntensity: number; // 0 = clear acidic, 1 = persistent faint pink endpoint
  readonly sceneOpacity: number; // 1.0 normally, dips smoothly during editorial reset
}

export interface TitrationDropletTrajectory {
  readonly visible: boolean;
  readonly worldX: number;
  readonly worldY: number;
  readonly worldZ: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

export interface TitrationLandmarkNDC {
  readonly ndcX: number;
  readonly ndcY: number;
  readonly inFront: boolean;
  readonly ndcZ: number;
}

export interface TitrationFramingDiagnostics {
  readonly layoutMode: ChemistryLayoutMode;
  readonly stageWidth: number;
  readonly stageHeight: number;
  readonly stageAspect: number;
  readonly cameraDistance: number;
  readonly cameraFov: number;
  readonly cameraPosition: { x: number; y: number; z: number };
  readonly cameraTarget: { x: number; y: number; z: number };
  readonly cameraRotation: { x: number; y: number; z: number };
  readonly isFullyContained: boolean;
  readonly verticalOccupancy: number;
  readonly bounds: {
    minNdcX: number;
    maxNdcX: number;
    minNdcY: number;
    maxNdcY: number;
  };
  readonly landmarks: Record<string, TitrationLandmarkNDC>;
  readonly solidEnvelope: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  readonly maxMotionDeviationX: number;
  readonly maxMotionDeviationZ: number;
  readonly currentPhase: TitrationCycleSample["phaseName"];
  readonly deliveredCount: number;
}

// ============================================================================
// Pure Flask Profile & Mathematical Helpers
// ============================================================================

interface ProfileStation {
  readonly y: number;
  readonly r: number;
}

const FLASK_OUTER_STATIONS: readonly ProfileStation[] = [
  { y: 0.0, r: 0.52 },
  { y: 0.025, r: 0.62 },
  { y: 0.07, r: 0.66 },
  { y: 0.14, r: 0.65 },
  { y: 0.30, r: 0.58 },
  { y: 0.52, r: 0.47 },
  { y: 0.73, r: 0.36 },
  { y: 0.92, r: 0.24 },
  { y: 1.04, r: 0.175 },
  { y: 1.15, r: 0.165 },
  { y: 1.33, r: 0.165 },
  { y: 1.38, r: 0.182 },
  { y: 1.40, r: 0.182 },
];

const FLASK_INNER_STATIONS: readonly ProfileStation[] = [
  { y: 0.035, r: 0.495 },
  { y: 0.07, r: 0.634 },
  { y: 0.14, r: 0.624 },
  { y: 0.30, r: 0.555 },
  { y: 0.52, r: 0.445 },
  { y: 0.73, r: 0.336 },
  { y: 0.92, r: 0.216 },
  { y: 1.04, r: 0.151 },
  { y: 1.15, r: 0.140 },
  { y: 1.36, r: 0.140 },
  { y: 1.40, r: 0.154 },
];

function interpolateProfileRadius(
  stations: readonly ProfileStation[],
  y: number,
): number {
  if (!Number.isFinite(y)) return stations[0].r;
  if (y <= stations[0].y) return stations[0].r;
  const last = stations[stations.length - 1];
  if (y >= last.y) return last.r;

  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    if (y >= a.y && y <= b.y) {
      const span = b.y - a.y;
      if (span <= 1e-8) return b.r;
      const t = (y - a.y) / span;
      return a.r + (b.r - a.r) * t;
    }
  }
  return last.r;
}

export function sampleFlaskOuterRadius(localY: number): number {
  return interpolateProfileRadius(FLASK_OUTER_STATIONS, localY);
}

export function sampleFlaskInnerRadius(localY: number): number {
  if (!Number.isFinite(localY) || localY < TITRATION_MODEL_ANCHORS.flaskInnerFloorY) {
    return 0.0;
  }
  return interpolateProfileRadius(FLASK_INNER_STATIONS, localY);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function resolveChemistryLayoutMode(viewportWidth: number): ChemistryLayoutMode {
  if (viewportWidth >= 900) return "desktop";
  if (viewportWidth >= 700) return "tablet";
  return "mobile";
}

export function normalizeCycleTime(timeSeconds: number): number {
  if (!Number.isFinite(timeSeconds)) return 0;
  const d = TITRATION_LOOP_DURATION_SECONDS;
  if (timeSeconds >= 0 && timeSeconds < d) return timeSeconds;
  const m = ((timeSeconds % d) + d) % d;
  return m >= d ? 0 : m;
}

/**
 * Pure deterministic sampler for the 16-second near-endpoint titration cycle.
 * Identical inputs always yield identical outputs with zero frame history.
 */
export function sampleTitrationCycle(timeSeconds: number): TitrationCycleSample {
  const a = TITRATION_MODEL_ANCHORS;
  const totalDoses = TITRATION_SCHEDULE.length;
  const t = normalizeCycleTime(timeSeconds);

  // Editorial reset window: 15.00 .. 16.00
  // Opacity dips smoothly to 0.12 at midpoint 15.50; state resets cleanly at >= 15.50.
  let sceneOpacity = 1.0;
  if (t >= RESET_START_TIME) {
    const resetProgress = clamp01((t - RESET_START_TIME) / (TITRATION_LOOP_DURATION_SECONDS - RESET_START_TIME));
    const dip = Math.sin(Math.PI * resetProgress);
    sceneOpacity = 1.0 - 0.88 * dip * dip;
  }

  const isPostResetPrepared = t >= RESET_MIDPOINT_TIME;
  const effectiveT = isPostResetPrepared ? 0.0 : t;

  let releasedCount = 0;
  let deliveredCount = 0;
  let activeDose: TitrationDosePhase | null = null;
  let phaseName: TitrationCycleSample["phaseName"] =
    t >= RESET_START_TIME ? "reset" : "ready";

  for (const dose of TITRATION_SCHEDULE) {
    if (effectiveT >= dose.release) releasedCount++;
    if (effectiveT >= dose.impact) deliveredCount++;
    if (
      effectiveT >= dose.growStart &&
      (effectiveT < dose.settleEnd || (dose.isEndpoint && effectiveT < RESET_START_TIME))
    ) {
      activeDose = dose;
    }
  }

  const inFlightDose = Math.max(0, releasedCount - deliveredCount);
  const neutralizationReserve = INITIAL_ACID_RESERVE_UNITS - deliveredCount;
  const isEndpointReached = neutralizationReserve < 0;

  // Meniscus descends monotonically with released count + subtle smooth interpolation right at release
  const stepBurette =
    (a.initialBuretteLiquidTopY - a.lowestBuretteLiquidTopY) / totalDoses;
  let continuousReleased = 0;
  for (const dose of TITRATION_SCHEDULE) {
    if (effectiveT >= dose.release) {
      continuousReleased += smoothstep(dose.release, dose.release + 0.14, effectiveT);
    }
  }
  const buretteLiquidTopY =
    a.initialBuretteLiquidTopY - stepBurette * continuousReleased;

  // Flask liquid rises smoothly on each landed impact (not before impact)
  const stepFlask = (a.finalFlaskFillY - a.initialFlaskFillY) / totalDoses;
  let continuousDelivered = 0;
  for (const dose of TITRATION_SCHEDULE) {
    if (effectiveT >= dose.impact) {
      continuousDelivered += smoothstep(dose.impact, dose.impact + 0.16, effectiveT);
    }
  }
  const flaskFillY = a.initialFlaskFillY + stepFlask * continuousDelivered;
  const impactWorldY = a.deckTopY + flaskFillY;

  // Valve, droplet, swirl, and indicator state
  let valveOpenFactor = 0.0;
  let dropState: TitrationCycleSample["dropState"] = "hidden";
  let dropGrowthProgress = 0.0;
  let dropFlightProgress = 0.0;
  let dropWorldY = a.tipOutletWorldY;
  let dropScaleX = 1.0;
  let dropScaleY = 1.0;
  let swirlProgress = 0.0;
  let flaskOffsetX = 0.0;
  let flaskOffsetZ = 0.0;
  let flaskYawRad = 0.0;
  let impactRippleProgress = -1.0;
  let impactRippleStrength = 0.0;
  let plumeStrength = 0.0;
  let plumeSpread = 0.06;
  let plumeSwirlAngle = 0.0;
  let bulkPinkIntensity = 0.0;

  const baseRadius = a.dropRadiusDesktop;
  const releaseCenterY = a.tipOutletWorldY - baseRadius * 1.15;

  if (t >= RESET_START_TIME) {
    phaseName = "reset";
    if (!isPostResetPrepared) {
      bulkPinkIntensity = 1.0;
    }
  } else if (activeDose) {
    if (effectiveT < activeDose.release) {
      phaseName = "grow";
      const p = clamp01(
        (effectiveT - activeDose.growStart) /
          (activeDose.release - activeDose.growStart),
      );
      dropState = "growing";
      dropGrowthProgress = p;
      // Valve opens cleanly during early growth
      valveOpenFactor = smoothstep(0.0, 0.45, p);
      const radiusFactor = 0.38 + 0.62 * smoothstep(0.0, 1.0, p);
      dropScaleX = radiusFactor;
      dropScaleY = radiusFactor * (0.92 + 0.36 * p);
      // Keep attached droplet touching tip outlet at top of teardrop
      dropWorldY = a.tipOutletWorldY - baseRadius * dropScaleY * 0.92;
    } else if (effectiveT < activeDose.impact) {
      phaseName = "fall";
      const u = clamp01(
        (effectiveT - activeDose.release) /
          (activeDose.impact - activeDose.release),
      );
      dropState = "falling";
      dropFlightProgress = u;
      // Valve closes promptly after release
      valveOpenFactor = 1.0 - smoothstep(0.0, 0.25, u);
      dropScaleX = 0.95;
      dropScaleY = 1.18;
      // Monotonic downward quadratic acceleration
      dropWorldY =
        releaseCenterY - (releaseCenterY - impactWorldY) * (u * u);
    } else if (effectiveT < activeDose.mixEnd) {
      phaseName = "mix";
      const mixDuration = activeDose.mixEnd - activeDose.impact;
      swirlProgress = clamp01((effectiveT - activeDose.impact) / mixDuration);

      // Gentle circular orbital swirl with smooth zero-velocity start & end
      const envelope = Math.sin(Math.PI * swirlProgress) ** 2;
      const theta = 2 * Math.PI * a.swirlCyclesPerMix * swirlProgress;
      flaskOffsetX = a.maxSwirlOffset * envelope * Math.cos(theta);
      flaskOffsetZ = a.maxSwirlOffset * envelope * Math.sin(theta);
      flaskYawRad = a.maxSwirlYawRad * envelope * Math.sin(theta);

      // Impact surface ripple during first 0.45 s after contact
      const sinceImpact = effectiveT - activeDose.impact;
      if (sinceImpact >= 0 && sinceImpact <= 0.48) {
        impactRippleProgress = clamp01(sinceImpact / 0.48);
        impactRippleStrength = (1.0 - impactRippleProgress) ** 1.5;
      }

      // Transient pink plume inside solution
      plumeSwirlAngle = 2.8 * swirlProgress + activeDose.index * 0.7;
      plumeSpread = 0.06 + 0.68 * smoothstep(0.0, 0.85, swirlProgress);

      if (activeDose.isEndpoint) {
        // Dose 5: local plume builds on impact, disperses into persistent uniform pale pink
        const rise = smoothstep(0.0, 0.14, swirlProgress);
        const fadeLocal = 1.0 - smoothstep(0.28, 0.92, swirlProgress);
        plumeStrength = rise * fadeLocal;
        bulkPinkIntensity = smoothstep(0.18, 0.86, swirlProgress);
      } else {
        // Doses 1-4: transient local pink appears at impact, lingers slightly longer on dose 4, fades back clear
        const isNearEndpoint = activeDose.index === 3;
        const peakIntensity = isNearEndpoint ? 0.98 : 0.86;
        const fadeStart = isNearEndpoint ? 0.24 : 0.14;
        const fadeEnd = isNearEndpoint ? 0.95 : 0.86;
        const rise = smoothstep(0.0, 0.10, swirlProgress);
        const fade = 1.0 - smoothstep(fadeStart, fadeEnd, swirlProgress);
        plumeStrength = peakIntensity * rise * fade;
        // Subtle fleeting bulk blush mid-swirl on dose 4 that completely clears before settle
        bulkPinkIntensity = isNearEndpoint
          ? 0.16 * Math.sin(Math.PI * swirlProgress) ** 2
          : 0.0;
      }
    } else {
      if (activeDose.isEndpoint) {
        phaseName = "endpoint-hold";
        bulkPinkIntensity = 1.0;
      } else {
        phaseName = "settle";
        bulkPinkIntensity = 0.0;
      }
    }
  } else if (effectiveT >= TITRATION_SCHEDULE[4].mixEnd) {
    phaseName = "endpoint-hold";
    bulkPinkIntensity = 1.0;
  }

  // Max ~34° rotation in XY plane around Z-spindle: horizontal (0) = shut, tilted = open
  const valveRotationRad = valveOpenFactor * THREE.MathUtils.degToRad(34);

  const safeTimeSeconds = Number.isFinite(timeSeconds) ? timeSeconds : 0;

  return {
    timeSeconds: safeTimeSeconds,
    normalizedTime: t,
    phaseName,
    activeDoseIndex: activeDose ? activeDose.index : -1,
    releasedCount,
    deliveredCount,
    inFlightDose,
    neutralizationReserve,
    isEndpointReached,
    valveOpenFactor,
    valveRotationRad,
    buretteLiquidTopY,
    flaskFillY,
    dropState,
    dropGrowthProgress,
    dropFlightProgress,
    dropWorldY,
    dropScaleX,
    dropScaleY,
    swirlProgress,
    flaskOffsetX,
    flaskOffsetZ,
    flaskYawRad,
    impactRippleProgress,
    impactRippleStrength,
    plumeStrength,
    plumeSpread,
    plumeSwirlAngle,
    bulkPinkIntensity,
    sceneOpacity,
  };
}

export function computeDropletTrajectory(
  sample: TitrationCycleSample,
): TitrationDropletTrajectory {
  const a = TITRATION_MODEL_ANCHORS;
  return {
    visible: sample.dropState !== "hidden",
    worldX: a.axisX,
    worldY: sample.dropWorldY,
    worldZ: a.axisZ,
    scaleX: sample.dropScaleX,
    scaleY: sample.dropScaleY,
  };
}

// ============================================================================
// Three.js Scene Class
// ============================================================================

export class ChemistryTitrationScene implements CourseVisualScene {
  private readonly container: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private rootGroup = new THREE.Group();
  private lightingGroup = new THREE.Group();
  private baseGroup = new THREE.Group();
  private standGroup = new THREE.Group();
  private buretteGroup = new THREE.Group();
  private flaskGroup = new THREE.Group();
  private dropletGroup = new THREE.Group();

  private stopcockHandlePivot: THREE.Group | null = null;
  private buretteLiquidMesh: THREE.Mesh | null = null;
  private buretteLiquidBaseY: Float32Array | null = null;
  private buretteLiquidTopMask: Float32Array | null = null;
  private buretteMeniscusRim: THREE.Mesh | null = null;

  private flaskLiquidMesh: THREE.Mesh | null = null;
  private flaskLiquidSurfaceMesh: THREE.Mesh | null = null;
  private flaskLiquidRadialSegs = 48;
  private flaskLiquidVertRings = 14;
  private flaskSurfaceRadialSegs = 48;
  private flaskSurfaceRingSegs = 12;

  private liquidShaderUniforms: {
    uBulkPink: { value: number };
    uPlumeStrength: { value: number };
    uPlumeSpread: { value: number };
    uPlumeSwirlAngle: { value: number };
    uFillY: { value: number };
    uRippleProgress: { value: number };
    uRippleStrength: { value: number };
    uSceneOpacity: { value: number };
  } | null = null;

  private dropletMesh: THREE.Mesh | null = null;
  private dropletMat: THREE.MeshPhysicalMaterial | null = null;

  private sceneMaterialBaseOpacity: Map<THREE.Material, { opacity: number; transparent: boolean }> =
    new Map();
  private fadeableMaterials: THREE.Material[] = [];

  private disposables: Array<{ dispose: () => void }> = [];

  private state: CourseVisualState = "loading";
  private isDisposed = false;
  private isContextLost = false;
  private isDocumentVisible = true;
  private isIntersecting = true;
  private isReducedMotion = false;
  private isRunning = false;

  private animationFrameId: number | null = null;
  private lastTimeSeconds = 0;
  private accumulatedTimeSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private currentLayoutMode: ChemistryLayoutMode = "desktop";

  private apparatusBounds = new THREE.Box3();
  private cameraTarget = new THREE.Vector3();
  private lastAppliedSample: TitrationCycleSample = sampleTitrationCycle(0);

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;

  private readonly boundVisibilityChange = () => this.onVisibilityChange();
  private readonly boundReducedMotionChange = (e: MediaQueryListEvent) =>
    this.onReducedMotionChange(e);
  private readonly boundContextLost = (e: Event) => this.onContextLost(e);
  private readonly boundContextRestored = () => this.onContextRestored();

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.25, 40);

    this.rootGroup.name = "chemistryTitrationRoot";
    this.lightingGroup.name = "chemistryLighting";
    this.baseGroup.name = "chemistryBaseGroup";
    this.standGroup.name = "chemistryStandGroup";
    this.buretteGroup.name = "chemistryBuretteGroup";
    this.flaskGroup.name = "flaskGroup";
    this.dropletGroup.name = "chemistryDropletGroup";

    this.rootGroup.add(
      this.baseGroup,
      this.standGroup,
      this.buretteGroup,
      this.flaskGroup,
      this.dropletGroup,
    );
    this.scene.add(this.lightingGroup, this.rootGroup);
  }

  private trackDisposable<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private registerFadeMaterial<T extends THREE.Material>(mat: T): T {
    this.sceneMaterialBaseOpacity.set(mat, {
      opacity: mat.opacity,
      transparent: mat.transparent,
    });
    this.fadeableMaterials.push(mat);
    return mat;
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public async mount(): Promise<void> {
    if (this.isDisposed) return;

    const canvas = document.createElement("canvas");
    canvas.className = "chemistry-titration-hero-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("tabindex", "-1");
    this.canvas = canvas;
    this.container.appendChild(canvas);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
    } catch (err) {
      this.cleanupFailedMount(err instanceof Error ? err.message : String(err));
      return;
    }

    try {
      this.setupLighting();
      this.buildBaseAndFeet();
      this.buildStandAndClamp();
      this.buildBuretteAndStopcock();
      this.buildFlaskAndLiquid();
      this.buildDroplet();

      this.computeStableApparatusBounds();

      this.isDocumentVisible = typeof document === "undefined" || !document.hidden;
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const initialTime = this.isReducedMotion
        ? TITRATION_REDUCED_MOTION_TIME_SECONDS
        : 0.0;
      this.accumulatedTimeSeconds = initialTime;
      this.applyTitrationState(sampleTitrationCycle(initialTime));

      this.setupEventListeners();
      this.handleResize();

      this.evaluateRunState();
      this.container.setAttribute("data-ready", "true");
      (
        this.container as HTMLElement & {
          __chemistryTitrationSim?: ChemistryTitrationScene;
        }
      ).__chemistryTitrationSim = this;
    } catch (err) {
      this.cleanupFailedMount(err instanceof Error ? err.message : String(err));
    }
  }

  private cleanupFailedMount(errorMsg?: string): void {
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
    delete (
      this.container as HTMLElement & {
        __chemistryTitrationSim?: ChemistryTitrationScene;
      }
    ).__chemistryTitrationSim;
    const fallback = this.container.querySelector<HTMLElement>(
      ".course-static-fallback",
    );
    if (fallback) fallback.removeAttribute("hidden");
  }

  // ==========================================================================
  // Lighting (Restrained Cool Key + Soft Neutral Fill + Subtle Rim)
  // ==========================================================================

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x1b2638, 1.55);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xaec6de, 0x0b111b, 0.95);
    this.lightingGroup.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf3f7fc, 2.55);
    keyLight.position.set(3.4, 5.2, 4.6);
    this.lightingGroup.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x88a4c4, 1.15);
    fillLight.position.set(-3.2, 2.2, 3.6);
    this.lightingGroup.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x98cceb, 1.05);
    rimLight.position.set(-1.2, 4.4, -4.2);
    this.lightingGroup.add(rimLight);

    // Subtle warm kicker from front-low to define brass fastener & leveling feet
    const brassKicker = new THREE.DirectionalLight(0xead3a2, 0.98);
    brassKicker.position.set(0.4, 0.25, 4.2);
    this.lightingGroup.add(brassKicker);
  }

  // ==========================================================================
  // Base & Grounded Feet (Y = 0.0 -> deckTopY = 0.18)
  // ==========================================================================

  private buildBaseAndFeet(): void {
    const a = TITRATION_MODEL_ANCHORS;

    const graphiteMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x151d29,
          roughness: 0.58,
          metalness: 0.30,
        }),
      ),
    );
    const deckMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x1c2635,
          roughness: 0.52,
          metalness: 0.32,
        }),
      ),
    );
    const trimMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x35465d,
          roughness: 0.38,
          metalness: 0.65,
        }),
      ),
    );
    const brassMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0xdab656,
          roughness: 0.24,
          metalness: 0.88,
        }),
      ),
    );
    const rubberMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x0b1018,
          roughness: 0.85,
          metalness: 0.06,
        }),
      ),
    );

    // Soft radial floor contact shadow at Y = 0.001 (excluded from solid camera bounds)
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 64, 18, 128, 64, 118);
      grad.addColorStop(0.0, "rgba(2, 5, 12, 0.56)");
      grad.addColorStop(0.55, "rgba(2, 5, 12, 0.22)");
      grad.addColorStop(1.0, "rgba(2, 5, 12, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
    }
    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    const shadowGeo = this.trackDisposable(
      new THREE.PlaneGeometry(a.baseWidth + 0.85, a.baseDepth + 0.75),
    );
    const shadowMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.name = "contactShadow";
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(a.baseCenterX, 0.001, a.baseCenterZ);
    this.baseGroup.add(shadowMesh);

    // 4 Grounded Feet (Y = 0.000 -> 0.045)
    const padGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.104, 0.118, 0.012, 24),
    );
    const brassFootGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.092, 0.104, 0.033, 24),
    );
    const footOffX = a.baseWidth * 0.5 - 0.22;
    const footOffZ = a.baseDepth * 0.5 - 0.18;
    const footOffsets: Array<[number, number]> = [
      [-footOffX, footOffZ],
      [footOffX, footOffZ],
      [-footOffX, -footOffZ],
      [footOffX, -footOffZ],
    ];
    footOffsets.forEach(([ox, oz], idx) => {
      const fx = a.baseCenterX + ox;
      const fz = a.baseCenterZ + oz;
      const pad = new THREE.Mesh(padGeo, rubberMat);
      pad.name = `footPad_${idx}`;
      pad.position.set(fx, 0.006, fz);

      const collar = new THREE.Mesh(brassFootGeo, brassMat);
      collar.name = `footBrass_${idx}`;
      collar.position.set(fx, 0.012 + 0.033 * 0.5, fz); // top at 0.045 exact
      this.baseGroup.add(pad, collar);
    });

    // Lower Graphite Plinth (Y = 0.045 .. 0.145)
    const plinthH = 0.10;
    const plinthGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth, plinthH, a.baseDepth),
    );
    const plinthMesh = new THREE.Mesh(plinthGeo, graphiteMat);
    plinthMesh.name = "chemistryBase";
    plinthMesh.position.set(
      a.baseCenterX,
      a.baseBottomY + plinthH * 0.5,
      a.baseCenterZ,
    );
    this.baseGroup.add(plinthMesh);

    // Slim Metallic Perimeter Trim Lip (Y = 0.140 .. 0.158)
    const trimGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth + 0.024, 0.018, a.baseDepth + 0.024),
    );
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.name = "chemistryBaseTrim";
    trimMesh.position.set(a.baseCenterX, 0.149, a.baseCenterZ);
    this.baseGroup.add(trimMesh);

    // Upper Matte Charcoal-Navy Deck (Y = 0.145 .. 0.180)
    const deckH = 0.035;
    const deckGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth - 0.04, deckH, a.baseDepth - 0.04),
    );
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.name = "chemistryDeck";
    deckMesh.position.set(
      a.baseCenterX,
      a.deckTopY - deckH * 0.5,
      a.baseCenterZ,
    );
    this.baseGroup.add(deckMesh);
  }

  // ==========================================================================
  // Vertical Support Stand, Socket & Clamp Assembly
  // ==========================================================================

  private buildStandAndClamp(): void {
    const a = TITRATION_MODEL_ANCHORS;

    const socketMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x202b3c,
          roughness: 0.44,
          metalness: 0.58,
        }),
      ),
    );
    const steelMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x8ea0b4,
          roughness: 0.34,
          metalness: 0.82,
        }),
      ),
    );
    const clampMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x283548,
          roughness: 0.40,
          metalness: 0.68,
        }),
      ),
    );
    const rubberPadMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x0f151f,
          roughness: 0.85,
          metalness: 0.08,
        }),
      ),
    );
    const brassKnobMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0xcfa94c,
          roughness: 0.30,
          metalness: 0.86,
        }),
      ),
    );

    // 1. Stand Socket (flanged lathe seated flush on deckTopY=0.180 up to 0.330, hollow rod bore)
    const sockH = a.standSocketUpperY - a.standSocketLowerY;
    const rRod = a.standRodRadius;
    const rSock = a.standSocketOuterRadius;
    const sockPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(rSock + 0.035, 0.0),
      new THREE.Vector2(rSock + 0.035, 0.025),
      new THREE.Vector2(rSock, 0.04),
      new THREE.Vector2(rSock * 0.82, sockH * 0.65),
      new THREE.Vector2(rSock * 0.72, sockH),
      new THREE.Vector2(rRod + 0.002, sockH),
      new THREE.Vector2(rRod + 0.002, 0.055),
      new THREE.Vector2(0.0, 0.055),
    ];
    const socketGeo = this.trackDisposable(new THREE.LatheGeometry(sockPts, 32));
    const socketMesh = new THREE.Mesh(socketGeo, socketMat);
    socketMesh.name = "standSocket";
    socketMesh.position.set(a.standX, a.standSocketLowerY, a.standZ);
    this.standGroup.add(socketMesh);

    // 2. Vertical Steel Stand Rod (seated inside socket from 0.240 up to 3.980)
    const rodLen = a.standRodUpperY - a.standRodLowerY;
    const rodPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(rRod, 0.0),
      new THREE.Vector2(rRod, rodLen - 0.014),
      new THREE.Vector2(rRod * 0.68, rodLen),
      new THREE.Vector2(0.0, rodLen),
    ];
    const rodGeo = this.trackDisposable(new THREE.LatheGeometry(rodPts, 28));
    const rodMesh = new THREE.Mesh(rodGeo, steelMat);
    rodMesh.name = "standRod";
    rodMesh.position.set(a.standX, a.standRodLowerY, a.standZ);
    this.standGroup.add(rodMesh);

    // 3. Clamp Collar gripping stand rod at clampGripCenterY (hollow sleeve surrounding rod)
    const collarH = a.clampCollarHeight;
    const rCollarIn = a.clampCollarInnerRadius;
    const rCollarOut = a.clampCollarOuterRadius;
    const collarPts = [
      new THREE.Vector2(rCollarIn, -collarH * 0.5),
      new THREE.Vector2(rCollarOut, -collarH * 0.5),
      new THREE.Vector2(rCollarOut, collarH * 0.5),
      new THREE.Vector2(rCollarIn, collarH * 0.5),
      new THREE.Vector2(rCollarIn, -collarH * 0.5),
    ];
    const collarGeo = this.trackDisposable(new THREE.LatheGeometry(collarPts, 28));
    const collarMesh = new THREE.Mesh(collarGeo, clampMat);
    collarMesh.name = "clampCollar";
    collarMesh.position.set(a.standX, a.clampGripCenterY, a.standZ);
    this.standGroup.add(collarMesh);

    // Fastener thumbscrew mounted directly into left (-X) side of clampCollar
    const fastenerGroup = new THREE.Group();
    fastenerGroup.name = "clampFastener";
    fastenerGroup.position.set(a.standX, a.clampGripCenterY, a.standZ);

    const screwStemGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.015, 0.015, 0.068, 16),
    );
    screwStemGeo.rotateZ(Math.PI / 2);
    const screwStem = new THREE.Mesh(screwStemGeo, steelMat);
    screwStem.position.set(-(rCollarOut + 0.012), 0, 0);

    const screwHeadGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.036, 0.036, 0.026, 20),
    );
    screwHeadGeo.rotateZ(Math.PI / 2);
    const screwHead = new THREE.Mesh(screwHeadGeo, brassKnobMat);
    screwHead.position.set(-(rCollarOut + 0.048), 0, 0);

    fastenerGroup.add(screwStem, screwHead);
    this.standGroup.add(fastenerGroup);

    // 4. Clamp Arm connecting collar outer wall to burette rear saddle
    const collarCenter = new THREE.Vector3(
      a.standX,
      a.clampGripCenterY,
      a.standZ,
    );
    const buretteGripCenter = new THREE.Vector3(
      a.axisX,
      a.clampGripCenterY,
      a.axisZ,
    );
    const axisDir = new THREE.Vector3()
      .subVectors(buretteGripCenter, collarCenter)
      .normalize();

    const saddleInnerR = a.buretteOuterRadius;
    const saddleOuterR = a.buretteOuterRadius + a.clampGripThickness;
    const armStart = collarCenter
      .clone()
      .addScaledVector(axisDir, rCollarOut - 0.006);
    const armEnd = buretteGripCenter
      .clone()
      .addScaledVector(axisDir, -(saddleOuterR - 0.008));
    const armSpan = armStart.distanceTo(armEnd);
    if (!(armSpan > 0.05)) {
      throw new Error(`Invalid clamp arm span: ${armSpan}`);
    }

    const armGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.clampArmRadius, a.clampArmRadius, armSpan, 20),
    );
    const armMesh = new THREE.Mesh(armGeo, steelMat);
    armMesh.name = "clampArm";
    armMesh.position.copy(armStart).lerp(armEnd, 0.5);
    armMesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      axisDir,
    );
    this.standGroup.add(armMesh);

    // 5. Burette Grip Saddle & Twin Curved Jaws wrapping outer wall without entering bore
    const gripGroup = new THREE.Group();
    gripGroup.name = "buretteGripAssembly";
    gripGroup.position.copy(buretteGripCenter);

    // Orient local -Z or -X along -axisDir so jaws stay open on the front (+Z) side
    const backAngle = Math.atan2(-axisDir.x, -axisDir.z); // angle in XZ from +Z toward +X
    const gripH = a.clampGripHeight;

    // Rear boss connecting armEnd to jaw arcs
    const saddleGeo = this.trackDisposable(
      new THREE.BoxGeometry(0.072, gripH, 0.048),
    );
    const saddleMesh = new THREE.Mesh(saddleGeo, clampMat);
    saddleMesh.name = "clampGripSaddle";
    saddleMesh.position.set(
      -axisDir.x * (saddleInnerR + 0.022),
      0,
      -axisDir.z * (saddleInnerR + 0.022),
    );
    saddleMesh.rotation.y = Math.atan2(axisDir.x, axisDir.z);
    gripGroup.add(saddleMesh);

    // Build two curved annular jaw sectors (left/upper-back and right/lower-front side)
    const buildJawSector = (
      name: string,
      phiStart: number,
      phiLength: number,
    ) => {
      const shape = new THREE.Shape();
      const segs = 18;
      // Note: ExtrudeGeometry extrudes along +Z, then rotateX(PI/2) maps shape X->X, shape Y->Z
      for (let i = 0; i <= segs; i++) {
        const ang = phiStart + (i / segs) * phiLength;
        const x = Math.sin(ang) * saddleOuterR;
        const y = Math.cos(ang) * saddleOuterR;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      for (let i = segs; i >= 0; i--) {
        const ang = phiStart + (i / segs) * phiLength;
        const x = Math.sin(ang) * saddleInnerR;
        const y = Math.cos(ang) * saddleInnerR;
        shape.lineTo(x, y);
      }
      shape.closePath();

      const extrudeGeo = this.trackDisposable(
        new THREE.ExtrudeGeometry(shape, {
          depth: gripH,
          bevelEnabled: false,
          curveSegments: 18,
        }),
      );
      extrudeGeo.rotateX(-Math.PI / 2);
      extrudeGeo.translate(0, -gripH * 0.5, 0);

      const jawMesh = new THREE.Mesh(extrudeGeo, clampMat);
      jawMesh.name = name;
      gripGroup.add(jawMesh);

      // Subtle inner rubber pad contacting burette wall cleanly
      const padThick = 0.005;
      const padGeo = this.trackDisposable(
        new THREE.CylinderGeometry(
          saddleInnerR + padThick,
          saddleInnerR + padThick,
          gripH * 0.86,
          16,
          1,
          true,
          phiStart,
          phiLength,
        ),
      );
      const padMesh = new THREE.Mesh(padGeo, rubberPadMat);
      padMesh.name = `${name}Pad`;
      gripGroup.add(padMesh);
    };

    // Wrap smoothly from the rear saddle around both sides, leaving the front graduation arc open
    buildJawSector("buretteGripLeft", backAngle - 1.92, 1.96);
    buildJawSector("buretteGripRight", backAngle - 0.04, 1.96);

    this.standGroup.add(gripGroup);
  }

  // ==========================================================================
  // Burette Glass, Open Lip, Graduations, Stopcock, Tip & Meniscus Liquid
  // ==========================================================================

  private buildBuretteAndStopcock(): void {
    const a = TITRATION_MODEL_ANCHORS;
    const x = a.axisX;
    const z = a.axisZ;

    const glassShellMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0xc2e2f8,
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          reflectivity: 0.72,
          transparent: true,
          opacity: 0.085,
          depthWrite: false,
          side: THREE.FrontSide,
        }),
      ),
    );

    const glassBackMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0x8db4d4,
          roughness: 0.14,
          metalness: 0.02,
          transparent: true,
          opacity: 0.045,
          depthWrite: false,
          side: THREE.BackSide,
        }),
      ),
    );

    const glassFresnelMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.ShaderMaterial({
          uniforms: {
            rimColor: { value: new THREE.Color(0xa6daf7) },
            rimAlpha: { value: 0.30 },
            power: { value: 3.1 },
            uOpacityScale: { value: 1.0 },
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vViewPos = -mv.xyz;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 rimColor;
            uniform float rimAlpha;
            uniform float power;
            uniform float uOpacityScale;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              vec3 n = normalize(vNormal);
              vec3 v = normalize(vViewPos);
              float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), power);
              vec3 lightDir = normalize(vec3(0.45, 0.72, 0.52));
              vec3 halfVec = normalize(lightDir + v);
              float spec = pow(max(0.0, dot(n, halfVec)), 72.0) * 0.28;
              gl_FragColor = vec4(rimColor, (fres * rimAlpha + spec) * uOpacityScale);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
        }),
      ),
    );

    // 1. Continuous Hollow Burette Barrel + Rolled Open Lip + Tapered Stopcock Inlet
    const rOut = a.buretteOuterRadius;
    const rIn = a.buretteInnerRadius;
    const rLip = a.buretteLipOuterRadius;
    const lipY = a.buretteBarrelUpperLipY;

    const barrelPts: THREE.Vector2[] = [
      // Outer bottom inside stopcock inlet (Y = 2.19)
      new THREE.Vector2(0.056, 2.19),
      new THREE.Vector2(0.062, 2.22),
      new THREE.Vector2(rOut, a.buretteBarrelLowerY),
      new THREE.Vector2(rOut, lipY - 0.045),
      new THREE.Vector2(rLip, lipY - 0.016),
      new THREE.Vector2(rLip, lipY - 0.004),
      new THREE.Vector2((rLip + rIn) * 0.52, lipY),
      new THREE.Vector2(rIn + 0.006, lipY - 0.005),
      new THREE.Vector2(rIn, lipY - 0.025),
      new THREE.Vector2(rIn, a.buretteBarrelLowerY),
      new THREE.Vector2(0.032, 2.22),
      new THREE.Vector2(0.028, 2.19),
      // Close glass wall thickness at inlet bottom (inner bore remains open!)
      new THREE.Vector2(0.056, 2.19),
    ];
    const barrelGeo = this.trackDisposable(new THREE.LatheGeometry(barrelPts, 48));

    const barrelBackMesh = new THREE.Mesh(barrelGeo, glassBackMat);
    barrelBackMesh.name = "buretteGlassBack";
    barrelBackMesh.position.set(x, 0, z);
    barrelBackMesh.renderOrder = 1;

    const barrelMesh = new THREE.Mesh(barrelGeo, glassShellMat);
    barrelMesh.name = "buretteGlass";
    barrelMesh.position.set(x, 0, z);
    barrelMesh.renderOrder = 5;

    const barrelRimMesh = new THREE.Mesh(barrelGeo, glassFresnelMat);
    barrelRimMesh.name = "buretteGlassFresnel";
    barrelRimMesh.position.set(x, 0, z);
    barrelRimMesh.renderOrder = 6;

    this.buretteGroup.add(barrelBackMesh, barrelMesh, barrelRimMesh);

    // 2. Subtle Unnumbered Front Graduation Ticks (Single Draw Call)
    const gradCanvas = document.createElement("canvas");
    gradCanvas.width = 256;
    gradCanvas.height = 512;
    const gCtx = gradCanvas.getContext("2d");
    if (gCtx) {
      gCtx.clearRect(0, 0, 256, 512);
      gCtx.strokeStyle = "rgba(224, 236, 248, 0.62)";
      const totalTicks = 28;
      for (let i = 0; i <= totalTicks; i++) {
        const py = 24 + (i / totalTicks) * 464;
        const isMajor = i % 5 === 0;
        const halfLen = isMajor ? 52 : 26;
        gCtx.lineWidth = isMajor ? 2.6 : 1.6;
        gCtx.beginPath();
        gCtx.moveTo(128 - halfLen, py);
        gCtx.lineTo(128 + halfLen, py);
        gCtx.stroke();
      }
    }
    const gradTex = this.trackDisposable(new THREE.CanvasTexture(gradCanvas));
    gradTex.colorSpace = THREE.SRGBColorSpace;
    const gradH = 1.44;
    const gradGeo = this.trackDisposable(
      new THREE.CylinderGeometry(
        rOut + 0.0012,
        rOut + 0.0012,
        gradH,
        24,
        1,
        true,
        -0.55,
        1.10,
      ),
    );
    const gradMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshBasicMaterial({
          map: gradTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      ),
    );
    const gradMesh = new THREE.Mesh(gradGeo, gradMat);
    gradMesh.name = "buretteGraduations";
    gradMesh.position.set(x, 3.22, z);
    gradMesh.renderOrder = 7;
    this.buretteGroup.add(gradMesh);

    // 3. Burette Clear Liquid Column with Concave Meniscus (Fixed-Topology In-Place Buffer)
    const liqR = rIn - a.buretteLiquidClearance;
    const radialSegs = 32;
    const vertRings = 16; // 0: center bottom, 1..4: bottom taper, 5..11: barrel, 12..15: concave meniscus
    const vCount = (vertRings + 1) * (radialSegs + 1);
    const positions = new Float32Array(vCount * 3);
    const baseY = new Float32Array(vertRings + 1);
    const topMask = new Float32Array(vertRings + 1);

    // Define normalized vertical topology (topMask=1 moves strictly with meniscusY)
    const ringProfile: Array<{ r: number; y: number; mask: number }> = [
      { r: 0.0, y: a.buretteLiquidBottomY, mask: 0 },
      { r: 0.025, y: a.buretteLiquidBottomY, mask: 0 },
      { r: liqR, y: a.buretteBarrelLowerY, mask: 0 },
      { r: liqR, y: 2.60, mask: 0 },
      { r: liqR, y: 2.95, mask: 0 },
      { r: liqR, y: 3.30, mask: 0 },
      { r: liqR, y: a.initialBuretteLiquidTopY, mask: 1.0 },
      { r: liqR * 0.86, y: a.initialBuretteLiquidTopY - a.buretteMeniscusDip * 0.25, mask: 1.0 },
      { r: liqR * 0.65, y: a.initialBuretteLiquidTopY - a.buretteMeniscusDip * 0.60, mask: 1.0 },
      { r: liqR * 0.40, y: a.initialBuretteLiquidTopY - a.buretteMeniscusDip * 0.88, mask: 1.0 },
      { r: liqR * 0.16, y: a.initialBuretteLiquidTopY - a.buretteMeniscusDip * 0.98, mask: 1.0 },
      { r: 0.0, y: a.initialBuretteLiquidTopY - a.buretteMeniscusDip, mask: 1.0 },
    ];
    // Pad or use exact ringProfile length
    const actualRings = ringProfile.length - 1;
    const bPos = new Float32Array((actualRings + 1) * (radialSegs + 1) * 3);
    const bBaseY = new Float32Array(actualRings + 1);
    const bTopMask = new Float32Array(actualRings + 1);
    const bIndices: number[] = [];

    for (let i = 0; i <= actualRings; i++) {
      const rp = ringProfile[i];
      bBaseY[i] = rp.y;
      bTopMask[i] = rp.mask;
      for (let j = 0; j <= radialSegs; j++) {
        const theta = (j / radialSegs) * Math.PI * 2;
        const idx = (i * (radialSegs + 1) + j) * 3;
        bPos[idx] = Math.cos(theta) * rp.r;
        bPos[idx + 1] = rp.y;
        bPos[idx + 2] = Math.sin(theta) * rp.r;
      }
    }
    for (let i = 0; i < actualRings; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a0 = i * (radialSegs + 1) + j;
        const a1 = a0 + 1;
        const b0 = (i + 1) * (radialSegs + 1) + j;
        const b1 = b0 + 1;
        bIndices.push(a0, a1, b0);
        bIndices.push(a1, b1, b0);
      }
    }
    void positions;
    void baseY;
    void topMask;
    void vertRings;

    const buretteLiqGeo = this.trackDisposable(new THREE.BufferGeometry());
    buretteLiqGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    buretteLiqGeo.setIndex(bIndices);
    buretteLiqGeo.computeVertexNormals();

    const buretteLiqMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0xbdd2e4,
          roughness: 0.14,
          metalness: 0.02,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
    );
    const buretteLiqMesh = new THREE.Mesh(buretteLiqGeo, buretteLiqMat);
    buretteLiqMesh.name = "buretteLiquidBody";
    buretteLiqMesh.position.set(x, 0, z);
    buretteLiqMesh.renderOrder = 2;
    this.buretteLiquidMesh = buretteLiqMesh;
    this.buretteLiquidBaseY = bBaseY;
    this.buretteLiquidTopMask = bTopMask;
    this.buretteGroup.add(buretteLiqMesh);

    // Subtle specular rim torus tracking the meniscus edge
    const meniscusGeo = this.trackDisposable(
      new THREE.TorusGeometry(liqR - 0.002, 0.0045, 10, 32),
    );
    meniscusGeo.rotateX(Math.PI / 2);
    const meniscusMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshBasicMaterial({
          color: 0xd6ecfc,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      ),
    );
    const meniscusMesh = new THREE.Mesh(meniscusGeo, meniscusMat);
    meniscusMesh.name = "buretteMeniscus";
    meniscusMesh.position.set(x, a.initialBuretteLiquidTopY, z);
    meniscusMesh.renderOrder = 3;
    this.buretteMeniscusRim = meniscusMesh;
    this.buretteGroup.add(meniscusMesh);

    // 4. Stopcock Body, Spindle & Rotating Handle
    const ptfeMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0xd8dee6,
          roughness: 0.42,
          metalness: 0.06,
        }),
      ),
    );
    const valveBodyMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0x263448,
          roughness: 0.36,
          metalness: 0.62,
        }),
      ),
    );
    const brassNutMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0xcfa94c,
          roughness: 0.28,
          metalness: 0.86,
        }),
      ),
    );

    const stopY = a.stopcockBodyCenterY;

    // Vertical collar coupling burette inlet and tip
    const sleeveGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.062, 0.056, a.stopcockBodyHalfHeight * 2, 24),
    );
    const sleeveMesh = new THREE.Mesh(sleeveGeo, valveBodyMat);
    sleeveMesh.name = "stopcockBody";
    sleeveMesh.position.set(x, stopY, z);
    this.buretteGroup.add(sleeveMesh);

    // Horizontal plug barrel along Z
    const plugGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.044, 0.044, 0.16, 20),
    );
    plugGeo.rotateX(Math.PI / 2);
    const plugMesh = new THREE.Mesh(plugGeo, ptfeMat);
    plugMesh.name = "stopcockPlug";
    plugMesh.position.set(x, stopY, z);
    this.buretteGroup.add(plugMesh);

    // Rear retention nut (-Z)
    const nutGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.032, 0.032, 0.024, 16),
    );
    nutGeo.rotateX(Math.PI / 2);
    const nutMesh = new THREE.Mesh(nutGeo, brassNutMat);
    nutMesh.name = "stopcockNut";
    nutMesh.position.set(x, stopY, z - 0.088);
    this.buretteGroup.add(nutMesh);

    // Rotating spindle & handle pivot on front (+Z)
    const handlePivot = new THREE.Group();
    handlePivot.name = "stopcockHandlePivot";
    handlePivot.position.set(x, stopY, z + 0.082);

    const spindleGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.022, 0.022, 0.032, 16),
    );
    spindleGeo.rotateX(Math.PI / 2);
    const spindleMesh = new THREE.Mesh(spindleGeo, ptfeMat);
    spindleMesh.name = "stopcockSpindle";
    spindleMesh.position.set(0, 0, 0.008);

    const handleGeo = this.trackDisposable(new THREE.BoxGeometry(0.165, 0.028, 0.022));
    const handleMesh = new THREE.Mesh(handleGeo, ptfeMat);
    handleMesh.name = "stopcockHandle";
    handleMesh.position.set(0, 0, 0.026);

    handlePivot.add(spindleMesh, handleMesh);
    this.stopcockHandlePivot = handlePivot;
    this.buretteGroup.add(handlePivot);

    // 5. Tapered Hollow Burette Tip (Y = 2.110 inside stopcock -> tipOutletWorldY = 1.940)
    const tipTopY = 2.110;
    const tipBotY = a.tipOutletWorldY;
    const rTipOut = a.tipOuterRadiusAtOutlet;
    const rTipIn = a.tipInnerRadiusAtOutlet;
    const tipPts: THREE.Vector2[] = [
      new THREE.Vector2(0.044, tipTopY),
      new THREE.Vector2(0.044, 2.080),
      new THREE.Vector2(0.038, 2.015),
      new THREE.Vector2(rTipOut, tipBotY + 0.006),
      new THREE.Vector2((rTipOut + rTipIn) * 0.52, tipBotY),
      new THREE.Vector2(rTipIn, tipBotY + 0.004),
      new THREE.Vector2(0.020, 2.015),
      new THREE.Vector2(0.024, tipTopY),
      new THREE.Vector2(0.044, tipTopY),
    ];
    const tipGeo = this.trackDisposable(new THREE.LatheGeometry(tipPts, 32));

    const tipMesh = new THREE.Mesh(tipGeo, glassShellMat);
    tipMesh.name = "buretteTip";
    tipMesh.position.set(x, 0, z);
    tipMesh.renderOrder = 5;

    const tipRimMesh = new THREE.Mesh(tipGeo, glassFresnelMat);
    tipRimMesh.name = "buretteTipFresnel";
    tipRimMesh.position.set(x, 0, z);
    tipRimMesh.renderOrder = 6;

    this.buretteGroup.add(tipMesh, tipRimMesh);
  }

  // ==========================================================================
  // Continuous Hollow Erlenmeyer Flask, Etch & Volumetric Solution + Plume
  // ==========================================================================

  private buildFlaskAndLiquid(): void {
    const a = TITRATION_MODEL_ANCHORS;
    this.flaskGroup.position.set(a.axisX, a.deckTopY, a.axisZ);

    // Build continuous closed-wall hollow glass profile (flat bottom -> body -> neck -> rolled open lip -> inner bore -> inner floor)
    const pts: THREE.Vector2[] = [];
    // Bottom contact disc
    pts.push(new THREE.Vector2(0.0, 0.0));
    pts.push(new THREE.Vector2(0.52, 0.0));

    // Smoothly sample outer wall from heel to lip
    const outerSamples = 36;
    for (let i = 1; i <= outerSamples; i++) {
      const y = (i / outerSamples) * a.flaskHeight;
      pts.push(new THREE.Vector2(sampleFlaskOuterRadius(y), y));
    }

    // Rounded open lip transition (never caps the mouth!)
    const lipMidR = (a.flaskMouthOuterRadius + a.flaskMouthInnerRadius) * 0.5;
    pts.push(new THREE.Vector2(lipMidR, a.flaskHeight + 0.006));
    pts.push(new THREE.Vector2(a.flaskMouthInnerRadius + 0.006, a.flaskHeight));

    // Smoothly sample inner bore downward to inner floor
    const innerSamples = 32;
    for (let i = 0; i <= innerSamples; i++) {
      const frac = i / innerSamples;
      const y =
        a.flaskHeight -
        frac * (a.flaskHeight - a.flaskInnerFloorY);
      const rIn =
        i === innerSamples
          ? 0.495
          : Math.max(0.05, sampleFlaskInnerRadius(y));
      pts.push(new THREE.Vector2(rIn, y));
    }
    pts.push(new THREE.Vector2(0.0, a.flaskInnerFloorY));

    const flaskGeo = this.trackDisposable(new THREE.LatheGeometry(pts, 56));

    const flaskBackMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0x8bb2d4,
          roughness: 0.14,
          metalness: 0.02,
          transparent: true,
          opacity: 0.05,
          depthWrite: false,
          side: THREE.BackSide,
        }),
      ),
    );
    const flaskGlassMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0xc2e2f8,
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 0.95,
          clearcoatRoughness: 0.08,
          reflectivity: 0.72,
          transparent: true,
          opacity: 0.075,
          depthWrite: false,
          side: THREE.FrontSide,
        }),
      ),
    );
    const flaskFresnelMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.ShaderMaterial({
          uniforms: {
            rimColor: { value: new THREE.Color(0xa6daf7) },
            rimAlpha: { value: 0.30 },
            power: { value: 3.2 },
            uOpacityScale: { value: 1.0 },
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vViewPos = -mv.xyz;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 rimColor;
            uniform float rimAlpha;
            uniform float power;
            uniform float uOpacityScale;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
              vec3 n = normalize(vNormal);
              vec3 v = normalize(vViewPos);
              float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), power);
              vec3 lightDir = normalize(vec3(0.45, 0.72, 0.52));
              vec3 halfVec = normalize(lightDir + v);
              float spec = pow(max(0.0, dot(n, halfVec)), 72.0) * 0.25;
              gl_FragColor = vec4(rimColor, (fres * rimAlpha + spec) * uOpacityScale);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
        }),
      ),
    );

    const flaskBack = new THREE.Mesh(flaskGeo, flaskBackMat);
    flaskBack.name = "flaskGlassBack";
    flaskBack.renderOrder = 1;

    const flaskFront = new THREE.Mesh(flaskGeo, flaskGlassMat);
    flaskFront.name = "flaskGlass";
    flaskFront.renderOrder = 5;

    const flaskRim = new THREE.Mesh(flaskGeo, flaskFresnelMat);
    flaskRim.name = "flaskGlassFresnel";
    flaskRim.renderOrder = 6;

    this.flaskGroup.add(flaskBack, flaskFront, flaskRim);

    // Subtle frosted etch mark on front-right slope to help reveal gentle flask yaw during swirl
    const etchCanvas = document.createElement("canvas");
    etchCanvas.width = 64;
    etchCanvas.height = 128;
    const eCtx = etchCanvas.getContext("2d");
    if (eCtx) {
      eCtx.clearRect(0, 0, 64, 128);
      eCtx.strokeStyle = "rgba(215, 228, 242, 0.34)";
      eCtx.lineWidth = 2.5;
      for (const py of [34, 64, 94]) {
        const w = py === 64 ? 22 : 14;
        eCtx.beginPath();
        eCtx.moveTo(32 - w, py);
        eCtx.lineTo(32 + w, py);
        eCtx.stroke();
      }
    }
    const etchTex = this.trackDisposable(new THREE.CanvasTexture(etchCanvas));
    const etchGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.415, 0.525, 0.20, 12, 1, true, 0.22, 0.28),
    );
    const etchMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshBasicMaterial({
          map: etchTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      ),
    );
    const etchMesh = new THREE.Mesh(etchGeo, etchMat);
    etchMesh.name = "flaskEtch";
    etchMesh.position.set(0, 0.52, 0);
    etchMesh.renderOrder = 7;
    this.flaskGroup.add(etchMesh);

    // Build preallocated interior liquid volume & free surface with integrated indicator shader
    this.liquidShaderUniforms = {
      uBulkPink: { value: 0.0 },
      uPlumeStrength: { value: 0.0 },
      uPlumeSpread: { value: 0.06 },
      uPlumeSwirlAngle: { value: 0.0 },
      uFillY: { value: a.initialFlaskFillY },
      uRippleProgress: { value: -1.0 },
      uRippleStrength: { value: 0.0 },
      uSceneOpacity: { value: 1.0 },
    };

    const liquidMat = this.trackDisposable(
      new THREE.ShaderMaterial({
        uniforms: this.liquidShaderUniforms,
        vertexShader: `
          varying vec3 vLocalPos;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vLocalPos = position;
            vNormalView = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uBulkPink;
          uniform float uPlumeStrength;
          uniform float uPlumeSpread;
          uniform float uPlumeSwirlAngle;
          uniform float uFillY;
          uniform float uRippleProgress;
          uniform float uRippleStrength;
          uniform float uSceneOpacity;

          varying vec3 vLocalPos;
          varying vec3 vNormalView;
          varying vec3 vViewPos;

          void main() {
            vec3 n = normalize(vNormalView);
            vec3 v = normalize(vViewPos);

            // Base clear acidic solution vs persistent pale phenolphthalein pink
            vec3 clearCol = vec3(0.71, 0.78, 0.84);
            vec3 endpointCol = vec3(0.90, 0.56, 0.73);
            vec3 baseColor = mix(clearCol, endpointCol, clamp(uBulkPink, 0.0, 1.0));
            float baseAlpha = mix(0.24, 0.48, clamp(uBulkPink, 0.0, 1.0));

            // Localized transient pink plume inside upper/mid solution
            float safeSpread = max(uPlumeSpread, 0.04);
            float radial = length(vLocalPos.xz);
            float depthBelowSurface = max(0.0, uFillY - vLocalPos.y);

            // Soft spiral advection offset inside liquid
            float ang = atan(vLocalPos.z, vLocalPos.x) - uPlumeSwirlAngle + depthBelowSurface * 4.5;
            float spiralMod = 0.72 + 0.28 * cos(ang * 2.0);
            vec2 swirlOffset = vec2(cos(uPlumeSwirlAngle), sin(uPlumeSwirlAngle)) * (0.14 * safeSpread);

            float dHoriz = length(vLocalPos.xz - swirlOffset);
            float dVert = depthBelowSurface * 1.45;
            float dist = sqrt(dHoriz * dHoriz + dVert * dVert);
            float plumeField = exp(-(dist * dist) / (2.0 * safeSpread * safeSpread)) * spiralMod;
            float plume = clamp(uPlumeStrength * plumeField, 0.0, 1.0);

            vec3 plumeCol = vec3(0.92, 0.42, 0.67);
            vec3 col = mix(baseColor, plumeCol, plume * 0.85);
            float alpha = clamp(baseAlpha + plume * 0.38, 0.0, 0.82);

            // Subtle impact surface ring
            if (uRippleProgress >= 0.0 && uRippleProgress <= 1.0 && depthBelowSurface < 0.03) {
              float targetR = 0.03 + 0.36 * uRippleProgress;
              float ring = exp(-pow((radial - targetR) / 0.022, 2.0)) * uRippleStrength;
              col = mix(col, vec3(0.96, 0.78, 0.88), ring * 0.45);
              alpha = clamp(alpha + ring * 0.16, 0.0, 0.85);
            }

            // Soft directional + Fresnel shading for aqueous 3D volume
            vec3 lightDir = normalize(vec3(0.45, 0.78, 0.52));
            float diff = 0.68 + 0.32 * max(dot(n, lightDir), 0.0);
            float fres = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 2.6);
            vec3 halfVec = normalize(lightDir + v);
            float spec = pow(max(dot(n, halfVec), 0.0), 42.0) * 0.20;

            vec3 litCol = col * diff + vec3(0.92, 0.96, 1.0) * (fres * 0.18 + spec);
            gl_FragColor = vec4(litCol, alpha * uSceneOpacity);
          }
        `,
        transparent: true,
        depthWrite: true,
        side: THREE.DoubleSide,
      }),
    );

    // Preallocate liquid body geometry (side wall + bottom floor)
    const rSegs = this.flaskLiquidRadialSegs;
    const vRings = this.flaskLiquidVertRings;
    const bodyVertCount = (vRings + 1) * (rSegs + 1);
    const bodyPos = new Float32Array(bodyVertCount * 3);
    const bodyIndices: number[] = [];
    for (let i = 0; i < vRings; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a0 = i * (rSegs + 1) + j;
        const a1 = a0 + 1;
        const b0 = (i + 1) * (rSegs + 1) + j;
        const b1 = b0 + 1;
        bodyIndices.push(a0, b0, a1);
        bodyIndices.push(a1, b0, b1);
      }
    }
    const bodyGeo = this.trackDisposable(new THREE.BufferGeometry());
    bodyGeo.setAttribute("position", new THREE.BufferAttribute(bodyPos, 3));
    bodyGeo.setIndex(bodyIndices);

    const bodyMesh = new THREE.Mesh(bodyGeo, liquidMat);
    bodyMesh.name = "flaskLiquidBody";
    bodyMesh.renderOrder = 2;
    this.flaskLiquidMesh = bodyMesh;

    // Preallocate liquid top free-surface mesh (radial rings from center to inner wall)
    const sRSegs = this.flaskSurfaceRadialSegs;
    const sRings = this.flaskSurfaceRingSegs;
    const surfVertCount = (sRings + 1) * (sRSegs + 1);
    const surfPos = new Float32Array(surfVertCount * 3);
    const surfIndices: number[] = [];
    for (let i = 0; i < sRings; i++) {
      for (let j = 0; j < sRSegs; j++) {
        const a0 = i * (sRSegs + 1) + j;
        const a1 = a0 + 1;
        const b0 = (i + 1) * (sRSegs + 1) + j;
        const b1 = b0 + 1;
        surfIndices.push(a0, a1, b0);
        surfIndices.push(a1, b1, b0);
      }
    }
    const surfGeo = this.trackDisposable(new THREE.BufferGeometry());
    surfGeo.setAttribute("position", new THREE.BufferAttribute(surfPos, 3));
    surfGeo.setIndex(surfIndices);

    const surfMesh = new THREE.Mesh(surfGeo, liquidMat);
    surfMesh.name = "flaskLiquidSurface";
    surfMesh.renderOrder = 3;
    this.flaskLiquidSurfaceMesh = surfMesh;

    this.flaskGroup.add(bodyMesh, surfMesh);
    this.updateFlaskLiquidGeometry(a.initialFlaskFillY, 0.0, 0.0);
  }

  private updateFlaskLiquidGeometry(
    fillY: number,
    swirlEnvelope: number,
    swirlTheta: number,
  ): void {
    const a = TITRATION_MODEL_ANCHORS;
    const bottomY = a.flaskInnerFloorY + 0.004;
    const wallBottomR = Math.max(0.05, sampleFlaskInnerRadius(bottomY) - a.flaskLiquidClearance);

    // Subtle bounded wave ripple on free surface (<= 0.012 model units)
    const waveAmp = 0.010 * swirlEnvelope;

    if (this.flaskLiquidMesh) {
      const posAttr = this.flaskLiquidMesh.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const rSegs = this.flaskLiquidRadialSegs;
      const vRings = this.flaskLiquidVertRings;

      for (let i = 0; i <= vRings; i++) {
        let y: number;
        let r: number;
        if (i === 0) {
          y = bottomY;
          r = 0.0;
        } else if (i === 1) {
          y = bottomY;
          r = wallBottomR;
        } else {
          const frac = (i - 1) / (vRings - 1);
          y = bottomY + frac * (fillY - bottomY);
          r = Math.max(0.02, sampleFlaskInnerRadius(y) - a.flaskLiquidClearance);
        }

        for (let j = 0; j <= rSegs; j++) {
          const theta = (j / rSegs) * Math.PI * 2;
          const idx = (i * (rSegs + 1) + j) * 3;
          // At top ring, match gentle swirl wave height while staying strictly inside rInner
          const yWave =
            i === vRings
              ? Math.sin(theta - swirlTheta) * waveAmp - 0.002 * swirlEnvelope
              : 0.0;
          const safeY = Math.min(y + yWave, fillY + 0.012);
          const safeR =
            i >= 2
              ? Math.min(r, Math.max(0.02, sampleFlaskInnerRadius(safeY) - a.flaskLiquidClearance))
              : r;
          arr[idx] = Math.cos(theta) * safeR;
          arr[idx + 1] = safeY;
          arr[idx + 2] = Math.sin(theta) * safeR;
        }
      }
      posAttr.needsUpdate = true;
      this.flaskLiquidMesh.geometry.computeVertexNormals();
      this.flaskLiquidMesh.geometry.computeBoundingSphere();
    }

    if (this.flaskLiquidSurfaceMesh) {
      const posAttr = this.flaskLiquidSurfaceMesh.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const sRSegs = this.flaskSurfaceRadialSegs;
      const sRings = this.flaskSurfaceRingSegs;
      const maxSurfaceR = Math.max(
        0.02,
        sampleFlaskInnerRadius(fillY) - a.flaskLiquidClearance,
      );

      for (let i = 0; i <= sRings; i++) {
        const radialFrac = i / sRings;
        const r = maxSurfaceR * radialFrac;
        for (let j = 0; j <= sRSegs; j++) {
          const theta = (j / sRSegs) * Math.PI * 2;
          const idx = (i * (sRSegs + 1) + j) * 3;
          const capillaryMeniscus = 0.003 * Math.pow(radialFrac, 4);
          const vortexDip = -0.008 * swirlEnvelope * (1.0 - radialFrac * radialFrac);
          const slosh = Math.sin(theta - swirlTheta) * waveAmp * radialFrac;
          const ySurf = fillY + capillaryMeniscus + vortexDip + slosh;
          const safeR = Math.min(
            r,
            Math.max(0.0, sampleFlaskInnerRadius(ySurf) - a.flaskLiquidClearance),
          );
          arr[idx] = Math.cos(theta) * safeR;
          arr[idx + 1] = ySurf;
          arr[idx + 2] = Math.sin(theta) * safeR;
        }
      }
      posAttr.needsUpdate = true;
      this.flaskLiquidSurfaceMesh.geometry.computeVertexNormals();
      this.flaskLiquidSurfaceMesh.geometry.computeBoundingSphere();
    }
  }

  // ==========================================================================
  // Reusable Colorless Teardrop Droplet
  // ==========================================================================

  private buildDroplet(): void {
    // Rounded teardrop lathe (unit scale = 1 -> base radius ~0.025, height ~0.062)
    const pts: THREE.Vector2[] = [];
    const steps = 16;
    const rBase = TITRATION_MODEL_ANCHORS.dropRadiusDesktop;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps; // 0 = bottom, 1 = top apex
      const y = (u - 0.45) * rBase * 2.4;
      const sphereProfile = Math.sin(Math.PI * u);
      const taper = 1.0 - 0.55 * u * u;
      const r = Math.max(0.0, rBase * sphereProfile * taper * 1.18);
      pts.push(new THREE.Vector2(r, y));
    }
    const dropGeo = this.trackDisposable(new THREE.LatheGeometry(pts, 20));
    const dropMat = this.registerFadeMaterial(
      this.trackDisposable(
        new THREE.MeshPhysicalMaterial({
          color: 0xd9ecfa,
          roughness: 0.06,
          metalness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 0.80,
          depthWrite: false,
        }),
      ),
    );
    const dropMesh = new THREE.Mesh(dropGeo, dropMat);
    dropMesh.name = "titrationDroplet";
    dropMesh.renderOrder = 4;
    dropMesh.visible = false;
    this.dropletMat = dropMat;
    this.dropletMesh = dropMesh;
    this.dropletGroup.add(dropMesh);
  }

  // ==========================================================================
  // Deterministic Physical State Application (Zero Frame Allocations)
  // ==========================================================================

  public applyTitrationState(sample: TitrationCycleSample): void {
    this.lastAppliedSample = sample;
    const a = TITRATION_MODEL_ANCHORS;

    // 1. Stopcock handle rotation
    if (this.stopcockHandlePivot) {
      this.stopcockHandlePivot.rotation.z = sample.valveRotationRad;
    }

    // 2. Burette meniscus & liquid height update in place
    if (
      this.buretteLiquidMesh &&
      this.buretteLiquidBaseY &&
      this.buretteLiquidTopMask
    ) {
      const posAttr = this.buretteLiquidMesh.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const deltaY = sample.buretteLiquidTopY - a.initialBuretteLiquidTopY;
      const radialSegs = 32;
      const ringCount = this.buretteLiquidBaseY.length;
      for (let i = 0; i < ringCount; i++) {
        const y = this.buretteLiquidBaseY[i] + deltaY * this.buretteLiquidTopMask[i];
        for (let j = 0; j <= radialSegs; j++) {
          const idx = (i * (radialSegs + 1) + j) * 3;
          arr[idx + 1] = y;
        }
      }
      posAttr.needsUpdate = true;
    }
    if (this.buretteMeniscusRim) {
      this.buretteMeniscusRim.position.y = sample.buretteLiquidTopY;
    }

    // 3. Flask orbital swirl transform (centered during dosing)
    this.flaskGroup.position.set(
      a.axisX + sample.flaskOffsetX,
      a.deckTopY,
      a.axisZ + sample.flaskOffsetZ,
    );
    this.flaskGroup.rotation.set(0, sample.flaskYawRad, 0);

    // 4. Flask interior liquid geometry + indicator uniforms
    const swirlEnv =
      sample.phaseName === "mix"
        ? Math.sin(Math.PI * sample.swirlProgress) ** 2
        : 0.0;
    const swirlTheta =
      2 * Math.PI * a.swirlCyclesPerMix * sample.swirlProgress;
    this.updateFlaskLiquidGeometry(sample.flaskFillY, swirlEnv, swirlTheta);

    if (this.liquidShaderUniforms) {
      this.liquidShaderUniforms.uBulkPink.value = sample.bulkPinkIntensity;
      this.liquidShaderUniforms.uPlumeStrength.value = sample.plumeStrength;
      this.liquidShaderUniforms.uPlumeSpread.value = sample.plumeSpread;
      this.liquidShaderUniforms.uPlumeSwirlAngle.value = sample.plumeSwirlAngle;
      this.liquidShaderUniforms.uFillY.value = sample.flaskFillY;
      this.liquidShaderUniforms.uRippleProgress.value = sample.impactRippleProgress;
      this.liquidShaderUniforms.uRippleStrength.value = sample.impactRippleStrength;
      this.liquidShaderUniforms.uSceneOpacity.value = sample.sceneOpacity;
    }

    // 5. Droplet world position & proportions
    if (this.dropletMesh) {
      const traj = computeDropletTrajectory(sample);
      const mobileScaleBoost =
        this.currentLayoutMode === "mobile"
          ? a.dropRadiusMobile / a.dropRadiusDesktop
          : 1.0;
      this.dropletMesh.visible = traj.visible;
      this.dropletMesh.position.set(traj.worldX, traj.worldY, traj.worldZ);
      this.dropletMesh.scale.set(
        traj.scaleX * mobileScaleBoost,
        traj.scaleY * mobileScaleBoost,
        traj.scaleX * mobileScaleBoost,
      );
    }

    // 6. Editorial reset scene opacity envelope (affects apparatus only, never DOM)
    for (const mat of this.fadeableMaterials) {
      if (mat instanceof THREE.ShaderMaterial && "uOpacityScale" in mat.uniforms) {
        (mat.uniforms.uOpacityScale as { value: number }).value =
          sample.sceneOpacity;
      } else {
        const base = this.sceneMaterialBaseOpacity.get(mat);
        if (base) {
          mat.opacity = base.opacity * sample.sceneOpacity;
          mat.transparent = base.transparent || sample.sceneOpacity < 0.999;
        }
      }
    }
    if (this.dropletMat) {
      this.dropletMat.opacity = 0.80 * sample.sceneOpacity;
    }
  }

  // ==========================================================================
  // Stable Bounds & Fixed Frontal Camera Framing
  // ==========================================================================

  private computeStableApparatusBounds(): void {
    const a = TITRATION_MODEL_ANCHORS;
    // Temporarily place flask at rest before sampling real mesh bounds
    this.flaskGroup.position.set(a.axisX, a.deckTopY, a.axisZ);
    this.flaskGroup.rotation.set(0, 0, 0);
    this.rootGroup.updateMatrixWorld(true);

    const box = new THREE.Box3();
    const groups = [this.baseGroup, this.standGroup, this.buretteGroup, this.flaskGroup];
    for (const grp of groups) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          box.expandByObject(obj);
        }
      });
    }

    // Expand bounds conservatively for worst-case flask orbital swirl envelope
    const flaskBox = new THREE.Box3().setFromObject(this.flaskGroup);
    if (!flaskBox.isEmpty()) {
      flaskBox.min.x -= a.maxSwirlOffset;
      flaskBox.max.x += a.maxSwirlOffset;
      flaskBox.min.z -= a.maxSwirlOffset;
      flaskBox.max.z += a.maxSwirlOffset;
      box.union(flaskBox);
    }

    this.apparatusBounds.copy(box);
  }

  private handleResize(): void {
    if (!this.renderer || !this.camera || !this.canvas || this.isDisposed) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dprCap = width < 700 ? 1.25 : 1.6;
    const dpr = Math.min(window.devicePixelRatio || 1.0, dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    this.camera.aspect = aspect;

    const windowWidth = typeof window !== "undefined" ? window.innerWidth : width;
    this.currentLayoutMode = resolveChemistryLayoutMode(windowWidth);

    if (this.apparatusBounds.isEmpty()) {
      this.computeStableApparatusBounds();
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.apparatusBounds.getCenter(center);
    this.apparatusBounds.getSize(size);

    // Fixed frontal camera with slight intentional 3.5-degree downward elevation
    // to reveal flask liquid free surface and deck depth cleanly
    const elevationRad = THREE.MathUtils.degToRad(3.5);
    const fov = 35;
    this.camera.fov = fov;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
    const fillY = this.currentLayoutMode === "mobile" ? 0.84 : 0.85;
    const fillX = this.currentLayoutMode === "mobile" ? 0.86 : 0.88;

    this.cameraTarget.set(center.x, center.y, center.z);

    // Compute exact perspective distance in rotated camera basis across all 8 bounding corners
    const corners: THREE.Vector3[] = [];
    for (const x of [this.apparatusBounds.min.x, this.apparatusBounds.max.x]) {
      for (const y of [this.apparatusBounds.min.y, this.apparatusBounds.max.y]) {
        for (const z of [this.apparatusBounds.min.z, this.apparatusBounds.max.z]) {
          corners.push(new THREE.Vector3(x, y, z).sub(this.cameraTarget));
        }
      }
    }

    // Camera forward looks along (0, -sin(e), -cos(e)); right=(1,0,0); up=(0,cos(e),-sin(e))
    const sinE = Math.sin(elevationRad);
    const cosE = Math.cos(elevationRad);

    let requiredDist = 2.0;
    for (const c of corners) {
      const camX = c.x;
      const camY = c.y * cosE - c.z * sinE;
      // Depth from camera: d + (c.y * sinE + c.z * cosE)
      //Wait: forward vector f = (0, -sinE, -cosE). Point rel to cam = c - d*(-f) = c + d*f_back?
      // Cam pos = target + d * (0, sinE, cosE), so forward is (0, -sinE, -cosE).
      // Depth along -camForward is: d - (c.y * sinE + c.z * cosE)
      const zRel = c.y * sinE + c.z * cosE;
      const dX = Math.abs(camX) / (fillX * tanHalfFov * aspect) + zRel;
      const dY = Math.abs(camY) / (fillY * tanHalfFov) + zRel;
      requiredDist = Math.max(requiredDist, dX, dY);
    }

    this.camera.position.set(
      this.cameraTarget.x,
      this.cameraTarget.y + requiredDist * sinE,
      this.cameraTarget.z + requiredDist * cosE,
    );
    this.camera.lookAt(this.cameraTarget);
    this.camera.near = Math.max(0.2, requiredDist - size.length());
    this.camera.far = requiredDist + size.length() + 4.0;
    this.camera.updateProjectionMatrix();

    // Re-apply droplet scale if mobile/desktop boost changed
    this.applyTitrationState(this.lastAppliedSample);
    this.render();
  }

  // ==========================================================================
  // Unified Run Eligibility & Lifecycle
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
      this.applyTitrationState(
        sampleTitrationCycle(TITRATION_REDUCED_MOTION_TIME_SECONDS),
      );
      this.render();
      return;
    }
    const eligible = this.isDocumentVisible && this.isIntersecting;
    if (eligible) {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      this.startAnimationLoop();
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
      this.isReducedMotion
    ) {
      return;
    }
    this.isRunning = true;
    this.lastTimeSeconds = performance.now() * 0.001;
    this.render();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private stopAnimationLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private loop = (): void => {
    if (!this.isRunning || this.isDisposed || this.isContextLost) return;

    const now = performance.now() * 0.001;
    const delta = Math.min(0.05, Math.max(0.0, now - this.lastTimeSeconds));
    this.lastTimeSeconds = now;

    if (this.manualTimestampOverride === null) {
      this.accumulatedTimeSeconds =
        (this.accumulatedTimeSeconds + delta) % TITRATION_LOOP_DURATION_SECONDS;
      this.applyTitrationState(sampleTitrationCycle(this.accumulatedTimeSeconds));
    }

    this.render();
    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  public render(): void {
    if (!this.renderer || !this.scene || !this.camera || this.isContextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  private setupEventListeners(): void {
    if (typeof window !== "undefined") {
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.handleResize());
        this.resizeObserver.observe(this.container);
      }
      if (typeof IntersectionObserver !== "undefined") {
        this.intersectionObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            this.isIntersecting = entry.isIntersecting;
          }
          this.evaluateRunState();
        });
        this.intersectionObserver.observe(this.container);
      }
      document.addEventListener("visibilitychange", this.boundVisibilityChange);
      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (this.mediaQueryList.addEventListener) {
        this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
      }
    }

    if (this.canvas) {
      this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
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
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    }
    if (this.mediaQueryList && this.mediaQueryList.removeEventListener) {
      this.mediaQueryList.removeEventListener(
        "change",
        this.boundReducedMotionChange,
      );
      this.mediaQueryList = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.removeEventListener(
        "webglcontextrestored",
        this.boundContextRestored,
      );
    }
  }

  private onVisibilityChange(): void {
    this.isDocumentVisible = !document.hidden;
    this.evaluateRunState();
  }

  private onReducedMotionChange(e: MediaQueryListEvent): void {
    this.isReducedMotion = e.matches;
    if (this.isReducedMotion) {
      this.applyTitrationState(
        sampleTitrationCycle(TITRATION_REDUCED_MOTION_TIME_SECONDS),
      );
    } else {
      this.applyTitrationState(
        sampleTitrationCycle(
          this.manualTimestampOverride ?? this.accumulatedTimeSeconds,
        ),
      );
    }
    this.evaluateRunState();
  }

  private onContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.evaluateRunState();
  }

  private onContextRestored(): void {
    this.isContextLost = false;
    this.handleResize();
    const targetTime = this.isReducedMotion
      ? TITRATION_REDUCED_MOTION_TIME_SECONDS
      : (this.manualTimestampOverride ?? this.accumulatedTimeSeconds);
    this.applyTitrationState(sampleTitrationCycle(targetTime));
    this.evaluateRunState();
  }

  // ==========================================================================
  // Public QA & Diagnostics Interface
  // ==========================================================================

  public setTimeOverride(seconds: number | null): void {
    this.manualTimestampOverride = seconds;
    if (seconds !== null) {
      const normalized = normalizeCycleTime(seconds);
      this.accumulatedTimeSeconds = normalized;
      this.applyTitrationState(sampleTitrationCycle(seconds));
      this.render();
    }
  }

  public getFramingDiagnostics(): TitrationFramingDiagnostics {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const project = (worldPos: THREE.Vector3): TitrationLandmarkNDC => {
      const v = worldPos.clone().project(this.camera);
      return {
        ndcX: v.x,
        ndcY: v.y,
        ndcZ: v.z,
        inFront: v.z >= -1.0 - 1e-4 && v.z <= 1.0 + 1e-4,
      };
    };

    const a = TITRATION_MODEL_ANCHORS;
    const solidBox = new THREE.Box3();
    for (const grp of [this.baseGroup, this.standGroup, this.buretteGroup, this.flaskGroup]) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          solidBox.expandByObject(obj);
        }
      });
    }

    const corners: TitrationLandmarkNDC[] = [];
    for (const x of [solidBox.min.x, solidBox.max.x]) {
      for (const y of [solidBox.min.y, solidBox.max.y]) {
        for (const z of [solidBox.min.z, solidBox.max.z]) {
          corners.push(project(new THREE.Vector3(x, y, z)));
        }
      }
    }

    const minNdcX = Math.min(...corners.map((c) => c.ndcX));
    const maxNdcX = Math.max(...corners.map((c) => c.ndcX));
    const minNdcY = Math.min(...corners.map((c) => c.ndcY));
    const maxNdcY = Math.max(...corners.map((c) => c.ndcY));

    const isFullyContained =
      minNdcX >= -1.0 &&
      maxNdcX <= 1.0 &&
      minNdcY >= -1.0 &&
      maxNdcY <= 1.0 &&
      corners.every((c) => c.inFront);

    const landmarks: Record<string, TitrationLandmarkNDC> = {
      buretteTopLip: project(
        new THREE.Vector3(a.axisX, a.buretteBarrelUpperLipY, a.axisZ),
      ),
      standRodTop: project(
        new THREE.Vector3(a.standX, a.standRodUpperY, a.standZ),
      ),
      clampGrip: project(
        new THREE.Vector3(a.axisX, a.clampGripCenterY, a.axisZ),
      ),
      tipOutlet: project(
        new THREE.Vector3(a.axisX, a.tipOutletWorldY, a.axisZ),
      ),
      flaskMouth: project(
        new THREE.Vector3(
          this.flaskGroup.position.x,
          a.flaskMouthWorldY,
          this.flaskGroup.position.z,
        ),
      ),
      flaskBottom: project(
        new THREE.Vector3(
          this.flaskGroup.position.x,
          a.deckTopY,
          this.flaskGroup.position.z,
        ),
      ),
      baseLeftFoot: project(
        new THREE.Vector3(
          a.baseCenterX - (a.baseWidth * 0.5 - 0.22),
          0.0,
          a.baseCenterZ + (a.baseDepth * 0.5 - 0.18),
        ),
      ),
      baseRightFoot: project(
        new THREE.Vector3(
          a.baseCenterX + (a.baseWidth * 0.5 - 0.22),
          0.0,
          a.baseCenterZ + (a.baseDepth * 0.5 - 0.18),
        ),
      ),
    };

    return {
      layoutMode: this.currentLayoutMode,
      stageWidth: this.container.clientWidth,
      stageHeight: this.container.clientHeight,
      stageAspect: this.camera.aspect,
      cameraDistance: this.camera.position.distanceTo(this.cameraTarget),
      cameraFov: this.camera.fov,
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
      isFullyContained,
      verticalOccupancy: (maxNdcY - minNdcY) * 0.5,
      bounds: { minNdcX, maxNdcX, minNdcY, maxNdcY },
      landmarks,
      solidEnvelope: {
        minX: solidBox.min.x,
        maxX: solidBox.max.x,
        minY: solidBox.min.y,
        maxY: solidBox.max.y,
        minZ: solidBox.min.z,
        maxZ: solidBox.max.z,
      },
      maxMotionDeviationX: a.maxSwirlOffset,
      maxMotionDeviationZ: a.maxSwirlOffset,
      currentPhase: this.lastAppliedSample.phaseName,
      deliveredCount: this.lastAppliedSample.deliveredCount,
    };
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public getDiagnosticsStats(): {
    geometries: number;
    textures: number;
    programs: number;
    liquidUniforms: {
      bulkPink: number;
      plumeStrength: number;
      plumeSpread: number;
      fillY: number;
      sceneOpacity: number;
    } | null;
  } {
    return {
      geometries: this.renderer?.info.memory.geometries ?? 0,
      textures: this.renderer?.info.memory.textures ?? 0,
      programs: this.renderer?.info.programs?.length ?? 0,
      liquidUniforms: this.liquidShaderUniforms
        ? {
            bulkPink: this.liquidShaderUniforms.uBulkPink.value,
            plumeStrength: this.liquidShaderUniforms.uPlumeStrength.value,
            plumeSpread: this.liquidShaderUniforms.uPlumeSpread.value,
            fillY: this.liquidShaderUniforms.uFillY.value,
            sceneOpacity: this.liquidShaderUniforms.uSceneOpacity.value,
          }
        : null,
    };
  }

  // ==========================================================================
  // Disposal & Cleanup
  // ==========================================================================

  private disposeResourcesOnly(): void {
    const unique = new Set(this.disposables);
    for (const d of unique) {
      try {
        d.dispose();
      } catch {
        // Safe idempotent disposal
      }
    }
    this.disposables = [];
    this.fadeableMaterials = [];
    this.sceneMaterialBaseOpacity.clear();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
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

    delete (
      this.container as HTMLElement & {
        __chemistryTitrationSim?: ChemistryTitrationScene;
      }
    ).__chemistryTitrationSim;
  }
}

export async function initCourseVisual(
  container: HTMLElement,
): Promise<CourseVisualScene> {
  const scene = new ChemistryTitrationScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
