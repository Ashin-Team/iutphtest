/**
 * Nuclear Physics Laboratory Hero Visualization (lab-nuclear-physics)
 * Experiment 8: Gamma-Ray Spectroscopy with NaI(Tl) Scintillation Detector and MCA
 *
 * Scientific & Art-Direction Contract:
 * - Representative educational visualization inspired by Experiment 8 (Multi Channel
 *   Analyzer / Gamma Spectroscopy) of the IUT Nuclear Physics Laboratory manual.
 * - Uses a synthetic, deterministic 512-event Cs-137 dataset (192 pre-acquired
 *   baseline events + 10 compressed acquisition batches of 32 events each, with one
 *   visible representative event per batch) over [0, 800] keV across 128 channels.
 * - Time scales (16.0 s cycle), schematic cutaway, false-color gamma marker,
 *   optical scintillation bloom, PMT dynode cascade, cable signal pulse, and the
 *   integrated analyzer/display unit are illustrative educational abstractions.
 *   They do NOT represent measured laboratory calibration, real detector efficiency,
 *   dose, source activity, or physical hardware fabrication dimensions.
 * - Fixed frontal perspective camera with slight downward elevation (4 degrees);
 *   zero OrbitControls, zero pointer/mouse/touch camera or model interaction.
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

export { THREE };

export type NuclearMcaLayoutMode = "desktop" | "tablet" | "mobile";

export type McaEventKind = "photopeak" | "compton";

export type McaTimelinePhase =
  | "idle-ready"
  | "gamma-flight"
  | "scintillation"
  | "pmt-cascade"
  | "cable-signal"
  | "mca-readout"
  | "batch-rest"
  | "endpoint-hold"
  | "reset-fade"
  | "reset-ready";

export const NUCLEAR_MCA_CONSTANTS = Object.freeze({
  eGammaKeV: 662,
  electronRestEnergyKeV: 511,
  eMaxDisplayKeV: 800,
  binCount: 128,
  binWidthKeV: 800 / 128, // 6.25 keV per channel
  photopeakSigmaKeV: 19.5, // Illustrative finite-width peak parameter
  photopeakMinKeV: 595,
  photopeakMaxKeV: 730,
  continuumMinKeV: 30,
  photopeakWeight: 0.62, // Aesthetic synthetic split (62% photopeak, 38% Compton)
  baselineCount: 192,
  batchCount: 10,
  batchSize: 32,
  totalFinalCount: 192 + 10 * 32, // 512 events
  defaultSeed: 137662,
  cycleDurationSeconds: 18.0,
  reducedMotionTimeSeconds: 15.6,
  firstBatchStartSeconds: 0.3,
  batchIntervalSeconds: 1.44,
  gammaFlightDuration: 0.24,
  scintillationDuration: 0.28,
  pmtCascadeDuration: 0.42,
  cableSignalDuration: 0.3,
  mcaArrivalLocalTime: 0.24 + 0.28 + 0.42 + 0.3, // 1.24s (derived from phase sum)
  readoutSettleLocalTime: 1.38,
  holdStartSeconds: 14.7, // firstBatchStartSeconds + 10 * batchIntervalSeconds
  holdEndSeconds: 16.7,
  resetFadeStartSeconds: 16.7,
  resetTimeSeconds: 17.25,
});

export const NUCLEAR_MCA_MODEL_ANCHORS = Object.freeze({
  // Floor & Graphite Plinth (Y = 0 is floor plane)
  baseXMin: -2.8,
  baseXMax: 2.8,
  baseZMin: -0.92,
  baseZMax: 0.92,
  baseWidth: 5.6,
  baseDepth: 1.84,
  footHeight: 0.08,
  baseBottomY: 0.08,
  baseSlabTopY: 0.2,
  deckTopY: 0.26,

  // Shared horizontal detector axis
  axisY: 1.26,
  axisZ: 0.0,

  // Passive symbolic Cs-137 source token & grounded stand
  sourceCenterX: -2.22,
  sourceHolderRadius: 0.18,
  sourceLength: 0.24,
  sourceCueStartX: -2.1,

  // Horizontal cylindrical NaI(Tl) + PMT detector (all coaxial on axisY, axisZ)
  detectorFrontX: -1.62,
  crystalStartX: -1.56,
  crystalEndX: -0.96,
  opticalCouplerEndX: -0.89,
  pmtStartX: -0.89,
  pmtEndX: 0.1,
  rearCapEndX: 0.32,
  detectorOuterRadius: 0.4,
  detectorInnerRadius: 0.36,
  crystalRadius: 0.31,
  pmtEnvelopeRadius: 0.295,

  // Twin contoured saddle cradles under outer sleeve
  cradleAX: -1.18,
  cradleBX: -0.16,
  cradleWidth: 0.26,

  // Integrated MCA Analyzer & Display Unit
  analyzerLeftX: 0.68,
  analyzerRightX: 2.64,
  analyzerBottomY: 0.26,
  analyzerTopY: 1.98,
  analyzerBackZ: -0.55,
  analyzerFrontZ: 0.57,
  screenFaceZ: 0.588,
  screenXMin: 0.8,
  screenXMax: 2.52,
  screenYMin: 0.88,
  screenYMax: 1.88,
  controlStripYMin: 0.41,
  controlStripYMax: 0.76,

  // Bulkhead ports & cable parameters
  cableRadius: 0.024,
  portProtrusion: 0.065,
  signalDetectorPortLocal: Object.freeze({ x: 0.385, y: 1.34, z: 0.14 }),
  hvDetectorPortLocal: Object.freeze({ x: 0.385, y: 1.15, z: -0.14 }),
  signalAnalyzerPortLocal: Object.freeze({ x: 0.62, y: 0.68, z: 0.28 }),
  hvAnalyzerPortLocal: Object.freeze({ x: 0.62, y: 0.5, z: -0.12 }),

  // Camera framing defaults
  cameraFovDeg: 35,
  cameraElevationDeg: 4.0,
});

export interface SyntheticMcaEvent {
  readonly id: number;
  readonly kind: McaEventKind;
  readonly energyKeV: number;
  readonly channel: number;
  readonly emissionTime: number;
  readonly crystalTime: number;
  readonly photoCathodeTime: number;
  readonly anodeTime: number;
  readonly mcaArrivalTime: number;
  readonly batchId: number;
  readonly isRepresentative: boolean;
}

export interface McaHistogramSnapshot {
  readonly snapshotIndex: number;
  readonly totalCount: number;
  readonly counts: readonly number[];
}

export interface SyntheticEventLedger {
  readonly seed: number;
  readonly events: readonly SyntheticMcaEvent[];
  readonly representatives: readonly SyntheticMcaEvent[];
  readonly snapshots: readonly McaHistogramSnapshot[];
  readonly yAxisMax: number;
  readonly yTickStep: number;
  readonly yTickCount: number;
}

export interface McaCycleSample {
  readonly timeSeconds: number;
  readonly normalizedTime: number;
  readonly phase: McaTimelinePhase;
  readonly phaseProgress: number;
  readonly statusLabel: "ACQ" | "HOLD" | "NEW RUN";
  readonly activeBatchIndex: number | null;
  readonly snapshotIndex: number;
  readonly totalCount: number;
  readonly counts: readonly number[];
  readonly yAxisMax: number;
  readonly yTickStep: number;
  readonly yTickCount: number;
  readonly representativeEvent: SyntheticMcaEvent | null;
  readonly gammaCueVisible: boolean;
  readonly gammaCueProgress: number;
  readonly gammaCueTargetX: number;
  readonly scintillationIntensity: number;
  readonly opticalProgress: number;
  readonly pmtCascadeProgress: number;
  readonly cableSignalVisible: boolean;
  readonly cableSignalProgress: number;
  readonly highlightedChannel: number | null;
  readonly lastEventEnergyKeV: number | null;
  readonly pulseHeightNormalized: number;
  readonly isResetFade: boolean;
  readonly displayOpacity: number;
}

export interface NuclearMcaFramingDiagnostics {
  readonly layoutMode: NuclearMcaLayoutMode;
  readonly width: number;
  readonly height: number;
  readonly aspect: number;
  readonly boundsMin: readonly [number, number, number];
  readonly boundsMax: readonly [number, number, number];
  readonly cameraPosition: readonly [number, number, number];
  readonly cameraTarget: readonly [number, number, number];
  readonly cameraRotation: readonly [number, number, number];
  readonly horizontalOccupancy: number;
  readonly verticalOccupancy: number;
  readonly isFullyContained: boolean;
  readonly projectedCorners: ReadonlyArray<{
    readonly ndcX: number;
    readonly ndcY: number;
    readonly ndcZ: number;
    readonly inFront: boolean;
    readonly insideViewport: boolean;
  }>;
  readonly landmarks: Record<
    string,
    {
      readonly world: readonly [number, number, number];
      readonly ndcX: number;
      readonly ndcY: number;
      readonly ndcZ: number;
      readonly inFront: boolean;
      readonly insideViewport: boolean;
    }
  >;
}

export interface NuclearMcaDiagnosticsStats {
  readonly geometries: number;
  readonly textures: number;
  readonly graphRepaints: number;
  readonly frameCount: number;
  readonly cycleDurationSeconds: number;
  readonly yAxisMax: number;
  readonly finalEventCount: number;
  readonly cableEndpoints: {
    readonly signalStartDist: number;
    readonly signalEndDist: number;
    readonly hvStartDist: number;
    readonly hvEndDist: number;
  };
}

export function resolveMcaLayoutMode(viewportWidth: number): NuclearMcaLayoutMode {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 700) return "mobile";
  if (viewportWidth < 900) return "tablet";
  return "desktop";
}

export function calculateComptonEdgeKeV(energyKeV: number): number {
  if (!Number.isFinite(energyKeV) || energyKeV <= 0) {
    throw new RangeError("Incident gamma energy must be a finite positive number in keV.");
  }
  const alpha = (2 * energyKeV) / NUCLEAR_MCA_CONSTANTS.electronRestEnergyKeV;
  return energyKeV * (1 - 1 / (1 + alpha));
}

export function energyToChannel(energyKeV: number): number {
  const { eMaxDisplayKeV, binCount, binWidthKeV } = NUCLEAR_MCA_CONSTANTS;
  if (!Number.isFinite(energyKeV) || energyKeV < 0 || energyKeV > eMaxDisplayKeV) {
    throw new RangeError(
      `Energy must be finite and within [0, ${eMaxDisplayKeV}] keV; received ${energyKeV}.`,
    );
  }
  if (energyKeV === eMaxDisplayKeV) {
    return binCount - 1;
  }
  return Math.min(binCount - 1, Math.floor(energyKeV / binWidthKeV));
}

export function channelCenterKeV(channel: number): number {
  const { binCount, binWidthKeV } = NUCLEAR_MCA_CONSTANTS;
  if (!Number.isInteger(channel) || channel < 0 || channel >= binCount) {
    throw new RangeError(`Channel must be an integer in [0, ${binCount - 1}].`);
  }
  return (channel + 0.5) * binWidthKeV;
}

function createSeededRng(seed: number): () => number {
  if (!Number.isFinite(seed)) {
    throw new RangeError("PRNG seed must be finite.");
  }
  let state = (Math.trunc(seed) >>> 0) ^ 0x9e3779b9;
  state = Math.imul(state ^ (state >>> 16), 0x85ebca6b) >>> 0;
  state = Math.imul(state ^ (state >>> 13), 0xc2b2ae35) >>> 0;
  state = (state ^ (state >>> 16)) >>> 0;
  if (state === 0) state = 0x6d2b79f5;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function samplePhotopeakEnergyKeV(rng: () => number): number {
  const { eGammaKeV, photopeakSigmaKeV, photopeakMinKeV, photopeakMaxKeV } =
    NUCLEAR_MCA_CONSTANTS;

  for (let attempt = 0; attempt < 16; attempt++) {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    const candidate = eGammaKeV + z0 * photopeakSigmaKeV;
    if (candidate >= photopeakMinKeV && candidate <= photopeakMaxKeV) {
      return candidate;
    }
  }
  const uFallback = rng();
  return eGammaKeV + (uFallback - 0.5) * 3.0 * photopeakSigmaKeV;
}

function sampleComptonContinuumEnergyKeV(rng: () => number, comptonEdgeKeV: number): number {
  const { continuumMinKeV } = NUCLEAR_MCA_CONSTANTS;
  const span = comptonEdgeKeV - continuumMinKeV;
  for (let attempt = 0; attempt < 12; attempt++) {
    const u = rng();
    const v = rng();
    const shaped = continuumMinKeV + span * (0.86 * u + 0.14 * Math.sqrt(u));
    const acceptance = 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, u * 0.92));
    if (v <= acceptance && shaped >= continuumMinKeV && shaped <= comptonEdgeKeV) {
      return shaped;
    }
  }
  return continuumMinKeV + span * 0.94 * rng();
}

export function createSyntheticEventLedger(
  seed: number = NUCLEAR_MCA_CONSTANTS.defaultSeed,
): SyntheticEventLedger {
  const c = NUCLEAR_MCA_CONSTANTS;
  const rng = createSeededRng(seed);
  const comptonEdgeKeV = calculateComptonEdgeKeV(c.eGammaKeV);

  const events: SyntheticMcaEvent[] = [];
  const representatives: SyntheticMcaEvent[] = [];
  const counts = new Array<number>(c.binCount).fill(0);
  const snapshots: McaHistogramSnapshot[] = [];

  for (let i = 0; i < c.baselineCount; i++) {
    const kind: McaEventKind = rng() < c.photopeakWeight ? "photopeak" : "compton";
    const energyKeV =
      kind === "photopeak"
        ? samplePhotopeakEnergyKeV(rng)
        : sampleComptonContinuumEnergyKeV(rng, comptonEdgeKeV);
    const channel = energyToChannel(energyKeV);
    const baseOffset = -1.2 - (c.baselineCount - i) * 0.001;
    const ev: SyntheticMcaEvent = Object.freeze({
      id: i,
      kind,
      energyKeV,
      channel,
      emissionTime: baseOffset + 0.0,
      crystalTime: baseOffset + c.gammaFlightDuration,
      photoCathodeTime: baseOffset + c.gammaFlightDuration + c.scintillationDuration,
      anodeTime:
        baseOffset +
        c.gammaFlightDuration +
        c.scintillationDuration +
        c.pmtCascadeDuration,
      mcaArrivalTime: baseOffset + c.mcaArrivalLocalTime,
      batchId: -1,
      isRepresentative: false,
    });
    events.push(ev);
    counts[channel] += 1;
  }

  snapshots.push(
    Object.freeze({
      snapshotIndex: 0,
      totalCount: c.baselineCount,
      counts: Object.freeze([...counts]),
    }),
  );

  let nextId = c.baselineCount;
  for (let b = 0; b < c.batchCount; b++) {
    const batchStart = c.firstBatchStartSeconds + b * c.batchIntervalSeconds;
    const emissionTime = batchStart;
    const crystalTime = batchStart + c.gammaFlightDuration;
    const photoCathodeTime = crystalTime + c.scintillationDuration;
    const anodeTime = photoCathodeTime + c.pmtCascadeDuration;
    const mcaArrivalTime = batchStart + c.mcaArrivalLocalTime;

    for (let j = 0; j < c.batchSize; j++) {
      const isRepresentative = j === 0;
      let kind: McaEventKind;
      if (isRepresentative && (b === 0 || b === 2)) {
        kind = "photopeak";
      } else if (isRepresentative && (b === 1 || b === 3)) {
        kind = "compton";
      } else {
        kind = rng() < c.photopeakWeight ? "photopeak" : "compton";
      }

      const energyKeV =
        kind === "photopeak"
          ? samplePhotopeakEnergyKeV(rng)
          : sampleComptonContinuumEnergyKeV(rng, comptonEdgeKeV);
      const channel = energyToChannel(energyKeV);

      const ev: SyntheticMcaEvent = Object.freeze({
        id: nextId++,
        kind,
        energyKeV,
        channel,
        emissionTime,
        crystalTime,
        photoCathodeTime,
        anodeTime,
        mcaArrivalTime,
        batchId: b,
        isRepresentative,
      });
      events.push(ev);
      if (isRepresentative) {
        representatives.push(ev);
      }
      counts[channel] += 1;
    }

    snapshots.push(
      Object.freeze({
        snapshotIndex: b + 1,
        totalCount: c.baselineCount + (b + 1) * c.batchSize,
        counts: Object.freeze([...counts]),
      }),
    );
  }

  const finalCounts = snapshots[snapshots.length - 1].counts;
  let maxBinCount = 1;
  for (let i = 0; i < finalCounts.length; i++) {
    if (finalCounts[i] > maxBinCount) maxBinCount = finalCounts[i];
  }
  const yTickStep = maxBinCount <= 55 ? 10 : 20;
  const yTickCount = Math.max(3, Math.ceil((maxBinCount * 1.12) / yTickStep));
  const yAxisMax = yTickStep * yTickCount;

  return Object.freeze({
    seed,
    events: Object.freeze(events),
    representatives: Object.freeze(representatives),
    snapshots: Object.freeze(snapshots),
    yAxisMax,
    yTickStep,
    yTickCount,
  });
}

export const DEFAULT_NUCLEAR_MCA_LEDGER: SyntheticEventLedger =
  createSyntheticEventLedger(NUCLEAR_MCA_CONSTANTS.defaultSeed);

export function computeMcaResetDisplayOpacity(
  phase: McaTimelinePhase,
  phaseProgress: number,
): number {
  const u = Math.max(0, Math.min(1, Number.isFinite(phaseProgress) ? phaseProgress : 0));
  const smooth = u * u * (3 - 2 * u);
  if (phase === "reset-fade") {
    return 1.0 - 0.92 * smooth;
  }
  if (phase === "reset-ready") {
    return 0.08 + 0.92 * smooth;
  }
  return 1.0;
}

export function sampleMcaCycle(
  timeSeconds: number,
  ledger: SyntheticEventLedger = DEFAULT_NUCLEAR_MCA_LEDGER,
): McaCycleSample {
  const c = NUCLEAR_MCA_CONSTANTS;
  const T = c.cycleDurationSeconds;
  const safeTime = Number.isFinite(timeSeconds) ? timeSeconds : 0.0;
  const t = ((safeTime % T) + T) % T;

  const isPostReset = t >= c.resetTimeSeconds;
  const isResetFade = t >= c.resetFadeStartSeconds && t < c.resetTimeSeconds;

  let snapshotIndex = 0;
  if (!isPostReset) {
    for (let b = 0; b < c.batchCount; b++) {
      const arrival = c.firstBatchStartSeconds + b * c.batchIntervalSeconds + c.mcaArrivalLocalTime;
      if (t >= arrival) {
        snapshotIndex = b + 1;
      }
    }
  }

  const snapshot = ledger.snapshots[snapshotIndex];
  const lastArrivedRep =
    snapshotIndex > 0 ? ledger.representatives[snapshotIndex - 1] : null;

  const acquisitionEnd = c.firstBatchStartSeconds + c.batchCount * c.batchIntervalSeconds;
  let activeBatchIndex: number | null = null;
  let phase: McaTimelinePhase = "idle-ready";
  let phaseProgress = 0;
  let statusLabel: "ACQ" | "HOLD" | "NEW RUN" = "ACQ";
  let representativeEvent: SyntheticMcaEvent | null = lastArrivedRep;

  let gammaCueVisible = false;
  let gammaCueProgress = 0;
  let gammaCueTargetX = -1.32;
  let scintillationIntensity = 0;
  let opticalProgress = 0;
  let pmtCascadeProgress = 0;
  let cableSignalVisible = false;
  let cableSignalProgress = 0;
  let highlightedChannel: number | null = null;

  if (t < c.firstBatchStartSeconds) {
    phase = "idle-ready";
    phaseProgress = t / c.firstBatchStartSeconds;
    statusLabel = "ACQ";
    representativeEvent = null;
  } else if (t < acquisitionEnd) {
    const rawBatch = Math.floor((t - c.firstBatchStartSeconds) / c.batchIntervalSeconds);
    const b = Math.max(0, Math.min(c.batchCount - 1, rawBatch));
    activeBatchIndex = b;
    const rep = ledger.representatives[b];
    representativeEvent = rep;
    const localT = t - (c.firstBatchStartSeconds + b * c.batchIntervalSeconds);

    const tGammaEnd = c.gammaFlightDuration;
    const tScintEnd = tGammaEnd + c.scintillationDuration;
    const tPmtEnd = tScintEnd + c.pmtCascadeDuration;
    const tArrival = c.mcaArrivalLocalTime;
    const tSettle = c.readoutSettleLocalTime;

    gammaCueTargetX = rep.kind === "photopeak" ? -1.32 : -1.16;
    const energyRatio = Math.max(0.18, Math.min(1.08, rep.energyKeV / c.eGammaKeV));

    if (localT < tGammaEnd) {
      phase = "gamma-flight";
      phaseProgress = localT / c.gammaFlightDuration;
      gammaCueVisible = true;
      gammaCueProgress = phaseProgress;
    } else if (localT < tScintEnd) {
      phase = "scintillation";
      phaseProgress = (localT - tGammaEnd) / c.scintillationDuration;
      const envelope = Math.sin(Math.PI * Math.min(1, phaseProgress));
      scintillationIntensity = envelope * energyRatio;
      opticalProgress = phaseProgress;
    } else if (localT < tPmtEnd) {
      phase = "pmt-cascade";
      phaseProgress = (localT - tScintEnd) / c.pmtCascadeDuration;
      pmtCascadeProgress = phaseProgress;
      scintillationIntensity = Math.max(0, 1 - phaseProgress * 2.2) * 0.25 * energyRatio;
    } else if (localT < tArrival) {
      phase = "cable-signal";
      phaseProgress = (localT - tPmtEnd) / (tArrival - tPmtEnd);
      cableSignalVisible = true;
      cableSignalProgress = phaseProgress;
    } else if (localT < tSettle) {
      phase = "mca-readout";
      phaseProgress = (localT - tArrival) / (tSettle - tArrival);
      highlightedChannel = rep.channel;
    } else {
      phase = "batch-rest";
      phaseProgress = (localT - tSettle) / (c.batchIntervalSeconds - tSettle);
    }
  } else if (t < c.resetFadeStartSeconds) {
    phase = "endpoint-hold";
    phaseProgress = (t - acquisitionEnd) / (c.resetFadeStartSeconds - acquisitionEnd);
    statusLabel = "HOLD";
    representativeEvent = lastArrivedRep;
  } else if (t < c.resetTimeSeconds) {
    phase = "reset-fade";
    phaseProgress = (t - c.resetFadeStartSeconds) / (c.resetTimeSeconds - c.resetFadeStartSeconds);
    statusLabel = "NEW RUN";
    representativeEvent = lastArrivedRep;
  } else {
    phase = "reset-ready";
    phaseProgress = (t - c.resetTimeSeconds) / (T - c.resetTimeSeconds);
    statusLabel = "NEW RUN";
    representativeEvent = null;
  }

  const lastArrivedEnergyKeV = lastArrivedRep ? lastArrivedRep.energyKeV : null;
  const pulseHeightNormalized =
    lastArrivedEnergyKeV !== null
      ? Math.max(0, Math.min(1, lastArrivedEnergyKeV / c.eMaxDisplayKeV))
      : 0;
  const displayOpacity = computeMcaResetDisplayOpacity(phase, phaseProgress);

  return {
    timeSeconds: t,
    normalizedTime: t / T,
    phase,
    phaseProgress,
    statusLabel,
    activeBatchIndex,
    snapshotIndex,
    totalCount: snapshot.totalCount,
    counts: snapshot.counts,
    yAxisMax: ledger.yAxisMax,
    yTickStep: ledger.yTickStep,
    yTickCount: ledger.yTickCount,
    representativeEvent,
    gammaCueVisible,
    gammaCueProgress,
    gammaCueTargetX,
    scintillationIntensity,
    opticalProgress,
    pmtCascadeProgress,
    cableSignalVisible,
    cableSignalProgress,
    highlightedChannel,
    lastEventEnergyKeV: lastArrivedEnergyKeV,
    pulseHeightNormalized,
    isResetFade,
    displayOpacity,
  };
}

// ============================================================================
// Three.js Scene Implementation
// ============================================================================

interface DisposableResource {
  dispose(): void;
}

const OPTICAL_DOT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.0],
  [0.08, 0.05],
  [-0.07, 0.06],
  [0.09, -0.04],
  [-0.08, -0.05],
  [0.02, 0.1],
];

const DYNODE_X_POSITIONS: readonly number[] = [-0.68, -0.54, -0.4, -0.26, -0.12];

export class NuclearMcaScene implements CourseVisualScene {
  private readonly container: HTMLElement;
  private readonly ledger: SyntheticEventLedger;
  private state: CourseVisualState = "loading";
  private isDisposed = false;
  private isRunning = false;
  private isDocumentVisible = true;
  private isIntersecting = true;
  private isReducedMotion = false;
  private isContextLost = false;

  private renderer: THREE.WebGLRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(
    NUCLEAR_MCA_MODEL_ANCHORS.cameraFovDeg,
    1.5,
    0.2,
    40,
  );

  private rootGroup = new THREE.Group();
  private lightingGroup = new THREE.Group();
  private baseGroup = new THREE.Group();
  private sourceGroup = new THREE.Group();
  private cradleGroup = new THREE.Group();
  private detectorGroup = new THREE.Group();
  private analyzerGroup = new THREE.Group();
  private cableGroup = new THREE.Group();
  private cueGroup = new THREE.Group();

  private disposables: DisposableResource[] = [];
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  // Anchors & curves
  private sourceCueAnchor = new THREE.Object3D();
  private detectorSignalAnchor = new THREE.Object3D();
  private detectorHvAnchor = new THREE.Object3D();
  private analyzerSignalAnchor = new THREE.Object3D();
  private analyzerHvAnchor = new THREE.Object3D();
  private signalCurve: THREE.CubicBezierCurve3 | null = null;
  private hvCurve: THREE.CubicBezierCurve3 | null = null;

  // Animated cue meshes & materials
  private gammaMarkerGroup = new THREE.Group();
  private gammaCoreMat: THREE.MeshBasicMaterial | null = null;
  private gammaHaloMat: THREE.MeshBasicMaterial | null = null;

  private crystalFlashCore: THREE.Mesh | null = null;
  private crystalFlashCoreMat: THREE.MeshBasicMaterial | null = null;
  private crystalFlashOuter: THREE.Mesh | null = null;
  private crystalFlashOuterMat: THREE.MeshBasicMaterial | null = null;
  private crystalFlashHalo: THREE.Sprite | null = null;
  private crystalFlashHaloMat: THREE.SpriteMaterial | null = null;
  private crystalBodyMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial | null = null;
  private photocathodeMat: THREE.MeshStandardMaterial | null = null;

  private opticalDots: THREE.Mesh[] = [];
  private opticalDotMat: THREE.MeshBasicMaterial | null = null;

  private dynodeMeshes: THREE.Mesh[] = [];
  private pmtStageAnchors: THREE.Vector3[] = [];
  private dynodeImpactGlow: THREE.Mesh | null = null;
  private dynodeImpactMat: THREE.MeshBasicMaterial | null = null;
  private pmtElectrons: THREE.Mesh[] = [];
  private pmtElectronMat: THREE.MeshBasicMaterial | null = null;

  private signalPulseGroup = new THREE.Group();
  private signalPulseCoreMat: THREE.MeshBasicMaterial | null = null;
  private signalPulseHaloMat: THREE.MeshBasicMaterial | null = null;
  private acqLedMat: THREE.MeshBasicMaterial | null = null;

  // MCA Screen CanvasTexture
  private screenCanvas: HTMLCanvasElement | null = null;
  private screenCtx: CanvasRenderingContext2D | null = null;
  private screenTexture: THREE.CanvasTexture | null = null;
  private lastScreenKey = "";
  private graphRepaints = 0;

  // Bounds & camera framing
  private apparatusBounds = new THREE.Box3();
  private cameraTarget = new THREE.Vector3();
  private currentLayoutMode: NuclearMcaLayoutMode = "desktop";

  // Preallocated scratch vectors for hot-path updates
  private readonly scratchPoint = new THREE.Vector3();
  private readonly scratchTangent = new THREE.Vector3();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly upAxis = new THREE.Vector3(0, 1, 0);

  // Timing & lifecycle observers
  private animationFrameId: number | null = null;
  private lastTimeSeconds = 0;
  private accumulatedTimeSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private frameCount = 0;
  private lastAppliedSample: McaCycleSample;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;
  private boundVisibilityHandler: (() => void) | null = null;
  private boundReducedMotionHandler: ((e: MediaQueryListEvent) => void) | null = null;
  private boundContextLostHandler: ((e: Event) => void) | null = null;
  private boundContextRestoredHandler: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.ledger = DEFAULT_NUCLEAR_MCA_LEDGER;
    this.lastAppliedSample = sampleMcaCycle(0, this.ledger);

    this.rootGroup.name = "nuclearMcaRoot";
    this.lightingGroup.name = "nuclearMcaLights";
    this.baseGroup.name = "nuclearMcaBaseGroup";
    this.sourceGroup.name = "nuclearMcaSourceGroup";
    this.cradleGroup.name = "nuclearMcaCradleGroup";
    this.detectorGroup.name = "nuclearMcaDetectorGroup";
    this.analyzerGroup.name = "nuclearMcaAnalyzerGroup";
    this.cableGroup.name = "nuclearMcaCableGroup";
    this.cueGroup.name = "nuclearMcaCueGroup";

    this.scene.add(this.lightingGroup);
    this.scene.add(this.rootGroup);
    this.rootGroup.add(
      this.baseGroup,
      this.sourceGroup,
      this.cradleGroup,
      this.detectorGroup,
      this.analyzerGroup,
      this.cableGroup,
      this.cueGroup,
    );
  }

  private trackDisposable<T extends DisposableResource>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public getSample(): McaCycleSample {
    return this.lastAppliedSample;
  }

  public getLedger(): SyntheticEventLedger {
    return this.ledger;
  }

  public getCableCurves(): {
    signal: THREE.CubicBezierCurve3 | null;
    hv: THREE.CubicBezierCurve3 | null;
  } {
    return {
      signal: this.signalCurve,
      hv: this.hvCurve,
    };
  }

  public getDiagnosticsStats(): NuclearMcaDiagnosticsStats {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;
    this.rootGroup.updateMatrixWorld(true);

    const sigStart = new THREE.Vector3();
    const sigEnd = new THREE.Vector3();
    const hvStart = new THREE.Vector3();
    const hvEnd = new THREE.Vector3();
    this.detectorSignalAnchor.getWorldPosition(sigStart);
    this.analyzerSignalAnchor.getWorldPosition(sigEnd);
    this.detectorHvAnchor.getWorldPosition(hvStart);
    this.analyzerHvAnchor.getWorldPosition(hvEnd);

    const sigP0 = this.signalCurve ? this.signalCurve.getPoint(0) : sigStart;
    const sigP1 = this.signalCurve ? this.signalCurve.getPoint(1) : sigEnd;
    const hvP0 = this.hvCurve ? this.hvCurve.getPoint(0) : hvStart;
    const hvP1 = this.hvCurve ? this.hvCurve.getPoint(1) : hvEnd;

    return {
      geometries: this.renderer ? this.renderer.info.memory.geometries : 0,
      textures: this.renderer ? this.renderer.info.memory.textures : 0,
      graphRepaints: this.graphRepaints,
      frameCount: this.frameCount,
      cycleDurationSeconds: NUCLEAR_MCA_CONSTANTS.cycleDurationSeconds,
      yAxisMax: this.ledger.yAxisMax,
      finalEventCount: NUCLEAR_MCA_CONSTANTS.totalFinalCount,
      cableEndpoints: {
        signalStartDist: sigP0.distanceTo(sigStart),
        signalEndDist: sigP1.distanceTo(sigEnd),
        hvStartDist: hvP0.distanceTo(hvStart),
        hvEndDist: hvP1.distanceTo(hvEnd),
      },
    };
  }

  public setTimeOverride(timeSeconds: number | null): void {
    this.manualTimestampOverride =
      timeSeconds !== null && Number.isFinite(timeSeconds) ? timeSeconds : null;

    if (this.manualTimestampOverride !== null) {
      const sample = sampleMcaCycle(this.manualTimestampOverride, this.ledger);
      this.applyMcaState(sample);
      this.render();
    } else {
      this.lastTimeSeconds = performance.now() * 0.001;
      const sample = sampleMcaCycle(this.accumulatedTimeSeconds, this.ledger);
      this.applyMcaState(sample);
      this.render();
    }
  }

  public getFramingDiagnostics(): NuclearMcaFramingDiagnostics {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const aspect = height > 0 ? width / height : 1;

    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const min = this.apparatusBounds.min;
    const max = this.apparatusBounds.max;

    const projectedCorners: Array<{
      ndcX: number;
      ndcY: number;
      ndcZ: number;
      inFront: boolean;
      insideViewport: boolean;
    }> = [];

    let minNdcX = Infinity;
    let maxNdcX = -Infinity;
    let minNdcY = Infinity;
    let maxNdcY = -Infinity;

    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          const p = new THREE.Vector3(x, y, z).project(this.camera);
          const inFront = p.z > -1 && p.z < 1;
          const insideViewport = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && inFront;
          projectedCorners.push({
            ndcX: p.x,
            ndcY: p.y,
            ndcZ: p.z,
            inFront,
            insideViewport,
          });
          minNdcX = Math.min(minNdcX, p.x);
          maxNdcX = Math.max(maxNdcX, p.x);
          minNdcY = Math.min(minNdcY, p.y);
          maxNdcY = Math.max(maxNdcY, p.y);
        }
      }
    }

    const boxOfName = (name: string): THREE.Box3 | null => {
      const obj = this.scene.getObjectByName(name);
      return obj ? new THREE.Box3().setFromObject(obj) : null;
    };
    const foot0Box = boxOfName("footPad_0");
    const foot1Box = boxOfName("footPad_1");
    const sleeveBox = boxOfName("detectorCutawaySleeve");
    const analyzerBox = boxOfName("analyzerHousing");
    const sourceWorld = new THREE.Vector3();
    this.sourceCueAnchor.getWorldPosition(sourceWorld);
    const sigMid = this.signalCurve
      ? this.signalCurve.getPointAt(0.5)
      : new THREE.Vector3(0.5, 1.0, 0.2);

    const a = NUCLEAR_MCA_MODEL_ANCHORS;
    const landmarkCoords: Record<string, readonly [number, number, number]> = {
      baseLeftFoot: foot0Box
        ? [foot0Box.min.x, foot0Box.min.y, foot0Box.max.z]
        : [min.x, 0, max.z],
      baseRightFoot: foot1Box
        ? [foot1Box.max.x, foot1Box.min.y, foot1Box.max.z]
        : [max.x, 0, max.z],
      sourceToken: [sourceWorld.x, sourceWorld.y, sourceWorld.z],
      detectorTop: sleeveBox
        ? [(sleeveBox.min.x + sleeveBox.max.x) * 0.5, sleeveBox.max.y, (sleeveBox.min.z + sleeveBox.max.z) * 0.5]
        : [-0.7, a.axisY + a.detectorOuterRadius, a.axisZ],
      analyzerTopRight: analyzerBox
        ? [analyzerBox.max.x, analyzerBox.max.y, analyzerBox.max.z]
        : [a.analyzerRightX, a.analyzerTopY, a.analyzerFrontZ],
      analyzerBottomRight: analyzerBox
        ? [analyzerBox.max.x, analyzerBox.min.y, analyzerBox.max.z]
        : [a.analyzerRightX, a.analyzerBottomY, a.analyzerFrontZ],
      signalCableMid: [sigMid.x, sigMid.y, sigMid.z],
    };

    const landmarks: NuclearMcaFramingDiagnostics["landmarks"] = {};
    for (const [key, coords] of Object.entries(landmarkCoords)) {
      const p = new THREE.Vector3(coords[0], coords[1], coords[2]).project(this.camera);
      const inFront = p.z > -1 && p.z < 1;
      landmarks[key] = {
        world: coords,
        ndcX: p.x,
        ndcY: p.y,
        ndcZ: p.z,
        inFront,
        insideViewport: Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && inFront,
      };
    }

    const isFullyContained = projectedCorners.every((c) => c.insideViewport);

    return {
      layoutMode: this.currentLayoutMode,
      width,
      height,
      aspect,
      boundsMin: [min.x, min.y, min.z],
      boundsMax: [max.x, max.y, max.z],
      cameraPosition: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      cameraTarget: [this.cameraTarget.x, this.cameraTarget.y, this.cameraTarget.z],
      cameraRotation: [this.camera.rotation.x, this.camera.rotation.y, this.camera.rotation.z],
      horizontalOccupancy: Math.max(0, (maxNdcX - minNdcX) * 0.5),
      verticalOccupancy: Math.max(0, (maxNdcY - minNdcY) * 0.5),
      isFullyContained,
      projectedCorners,
      landmarks,
    };
  }

  public async mount(): Promise<void> {
    if (this.isDisposed) return;

    const canvas = document.createElement("canvas");
    canvas.className = "nuclear-mca-hero-canvas";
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
      this.renderer.toneMappingExposure = 1.12;
    } catch (err) {
      this.cleanupFailedMount(err instanceof Error ? err.message : String(err));
      return;
    }

    try {
      this.setupProceduralEnvironment();
      this.setupLighting();
      this.buildBaseAndFeet();
      this.buildSourceTokenAndStand();
      this.buildDetectorAndCutaway();
      this.buildDetectorCradles();
      this.buildAnalyzerAndDisplay();
      this.buildConnectedCables();
      this.buildAnimatedCues();

      this.rootGroup.updateMatrixWorld(true);
      this.computeStableApparatusBounds();

      this.isDocumentVisible = typeof document === "undefined" || !document.hidden;
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const initialTime = this.isReducedMotion
        ? NUCLEAR_MCA_CONSTANTS.reducedMotionTimeSeconds
        : 0.0;
      this.accumulatedTimeSeconds = initialTime;
      this.applyMcaState(sampleMcaCycle(initialTime, this.ledger));

      this.setupEventListeners();
      this.handleResize();

      this.evaluateRunState();
      this.container.setAttribute("data-ready", "true");
      (
        this.container as HTMLElement & {
          __nuclearMcaSim?: NuclearMcaScene;
        }
      ).__nuclearMcaSim = this;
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
    const host = this.container as HTMLElement & {
      __nuclearMcaSim?: NuclearMcaScene;
    };
    if (host.__nuclearMcaSim === this) {
      delete host.__nuclearMcaSim;
    }
    const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
    if (fallback) fallback.removeAttribute("hidden");
  }

  // ==========================================================================
  // Procedural Local Environment & Balanced Lighting
  // ==========================================================================

  private setupProceduralEnvironment(): void {
    if (!this.renderer) return;
    // Build compact procedural studio environment using Three.js PMREMGenerator
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c1320);

    const panelGeo = new THREE.PlaneGeometry(10, 6);
    const panelTopMat = new THREE.MeshBasicMaterial({ color: 0x3b536e, side: THREE.DoubleSide });
    const panelTop = new THREE.Mesh(panelGeo, panelTopMat);
    panelTop.position.set(0, 6, 2);
    panelTop.rotation.x = Math.PI * 0.4;
    envScene.add(panelTop);

    const panelSideMat = new THREE.MeshBasicMaterial({ color: 0x2a3f57, side: THREE.DoubleSide });
    const panelSide = new THREE.Mesh(panelGeo, panelSideMat);
    panelSide.position.set(-6, 2, 3);
    panelSide.rotation.y = Math.PI * 0.35;
    envScene.add(panelSide);

    const warmBounceMat = new THREE.MeshBasicMaterial({ color: 0x42382b, side: THREE.DoubleSide });
    const warmBounce = new THREE.Mesh(panelGeo, warmBounceMat);
    warmBounce.position.set(4, -3, 4);
    warmBounce.rotation.x = -Math.PI * 0.35;
    envScene.add(warmBounce);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.04);
    this.envRenderTarget = rt;
    this.scene.environment = rt.texture;

    panelGeo.dispose();
    panelTopMat.dispose();
    panelSideMat.dispose();
    warmBounceMat.dispose();
    pmrem.dispose();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x1b2738, 1.35);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xb2cae2, 0x0b121c, 0.92);
    this.lightingGroup.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf3f7fc, 2.45);
    keyLight.position.set(3.2, 5.2, 4.8);
    this.lightingGroup.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8aa8c8, 1.18);
    fillLight.position.set(-3.8, 2.5, 3.8);
    this.lightingGroup.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x8ecae6, 0.95);
    rimLight.position.set(-0.6, 4.2, -4.4);
    this.lightingGroup.add(rimLight);

    const warmKicker = new THREE.DirectionalLight(0xe5cfa0, 0.85);
    warmKicker.position.set(0.2, 0.35, 4.4);
    this.lightingGroup.add(warmKicker);
  }

  // ==========================================================================
  // Base Plinth & Leveling Feet (Y = 0 -> deckTopY = 0.26)
  // ==========================================================================

  private buildBaseAndFeet(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const graphiteMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x202b39,
        roughness: 0.56,
        metalness: 0.3,
      }),
    );
    const deckMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x263445,
        roughness: 0.48,
        metalness: 0.34,
      }),
    );
    const edgeTrimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x435367,
        roughness: 0.42,
        metalness: 0.52,
      }),
    );
    const rubberPadMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x121822,
        roughness: 0.85,
        metalness: 0.08,
      }),
    );
    const brassFootMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xa99471,
        roughness: 0.34,
        metalness: 0.72,
      }),
    );

    // Lower graphite plinth slab (0.08 .. 0.20)
    const slabH = a.baseSlabTopY - a.baseBottomY;
    const slabGeo = this.trackDisposable(new THREE.BoxGeometry(a.baseWidth, slabH, a.baseDepth));
    const slabMesh = new THREE.Mesh(slabGeo, graphiteMat);
    slabMesh.name = "nuclearBaseSlab";
    slabMesh.position.set(0, a.baseBottomY + slabH * 0.5, 0);
    this.baseGroup.add(slabMesh);

    // Upper machined deck plate (0.20 .. 0.26)
    const deckH = a.deckTopY - a.baseSlabTopY;
    const deckW = a.baseWidth - 0.1;
    const deckD = a.baseDepth - 0.1;
    const deckGeo = this.trackDisposable(new THREE.BoxGeometry(deckW, deckH, deckD));
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.name = "nuclearDeckPlate";
    deckMesh.position.set(0, a.baseSlabTopY + deckH * 0.5, 0);
    this.baseGroup.add(deckMesh);

    // Restrained front chamfer trim strip along upper deck edge
    const trimGeo = this.trackDisposable(new THREE.BoxGeometry(deckW + 0.01, 0.012, 0.014));
    const trimFront = new THREE.Mesh(trimGeo, edgeTrimMat);
    trimFront.name = "nuclearDeckTrim";
    trimFront.position.set(0, a.deckTopY - 0.006, deckD * 0.5);
    this.baseGroup.add(trimFront);

    // Four grounded feet inside plinth outline (Y = 0 -> 0.08)
    const padH = 0.026;
    const collarH = a.footHeight - padH;
    const padGeo = this.trackDisposable(new THREE.CylinderGeometry(0.11, 0.115, padH, 28));
    const collarGeo = this.trackDisposable(new THREE.CylinderGeometry(0.088, 0.098, collarH, 28));

    const footCoords: ReadonlyArray<readonly [number, number]> = [
      [-2.42, 0.66],
      [2.42, 0.66],
      [-2.42, -0.66],
      [2.42, -0.66],
    ];

    footCoords.forEach(([fx, fz], idx) => {
      const pad = new THREE.Mesh(padGeo, rubberPadMat);
      pad.name = `footPad_${idx}`;
      pad.position.set(fx, padH * 0.5, fz);
      this.baseGroup.add(pad);

      const collar = new THREE.Mesh(collarGeo, brassFootMat);
      collar.name = `footBrass_${idx}`;
      collar.position.set(fx, padH + collarH * 0.5, fz);
      this.baseGroup.add(collar);
    });

    // Subtle soft contact shadow plane beneath feet (excluded from apparatusBounds)
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 64, 16, 128, 64, 124);
      grad.addColorStop(0, "rgba(4, 7, 14, 0.34)");
      grad.addColorStop(0.65, "rgba(4, 7, 14, 0.14)");
      grad.addColorStop(1, "rgba(4, 7, 14, 0.0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 128);
    }
    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(5.9, 2.05));
    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.name = "contactShadow";
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, 0.001, 0);
    this.baseGroup.add(shadowMesh);
  }

  // ==========================================================================
  // Passive Symbolic Cs-137 Source Token & Grounded Stand
  // ==========================================================================

  private buildSourceTokenAndStand(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const standMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x3b4b5e,
        roughness: 0.4,
        metalness: 0.56,
      }),
    );
    const tokenCasingMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2b384a,
        roughness: 0.42,
        metalness: 0.54,
      }),
    );
    const tokenRimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8ea2b8,
        roughness: 0.32,
        metalness: 0.68,
      }),
    );

    // Grounded flange on deck (y = 0.26 .. 0.31)
    const footH = 0.05;
    const footGeo = this.trackDisposable(new THREE.CylinderGeometry(0.18, 0.21, footH, 32));
    const footMesh = new THREE.Mesh(footGeo, standMat);
    footMesh.name = "sourceStandFoot";
    footMesh.position.set(a.sourceCenterX, a.deckTopY + footH * 0.5, a.axisZ);
    this.sourceGroup.add(footMesh);

    // Vertical stem (y = 0.31 .. 1.10, overlaps cleanly into cradle cup bottom 1.035)
    const stemBottomY = a.deckTopY + footH;
    const stemTopY = a.axisY - a.sourceHolderRadius + 0.02; // 1.10
    const stemH = stemTopY - stemBottomY;
    const stemGeo = this.trackDisposable(new THREE.CylinderGeometry(0.052, 0.06, stemH, 24));
    const stemMesh = new THREE.Mesh(stemGeo, standMat);
    stemMesh.name = "sourceStandStem";
    stemMesh.position.set(a.sourceCenterX, stemBottomY + stemH * 0.5, a.axisZ);
    this.sourceGroup.add(stemMesh);

    // Contoured saddle cup holding source token (extruded along X)
    const rCup = a.sourceHolderRadius + 0.002;
    const arcHalf = 0.65; // ~37 deg each side of -Y
    const cupShape = new THREE.Shape();
    const cupBottomY = a.axisY - a.sourceHolderRadius - 0.045;
    const xRight = rCup * Math.sin(arcHalf);
    const yCupHorn = a.axisY - rCup * Math.cos(arcHalf);
    cupShape.moveTo(-0.08, cupBottomY);
    cupShape.lineTo(0.08, cupBottomY);
    cupShape.lineTo(xRight + 0.02, yCupHorn);
    cupShape.absarc(0, a.axisY, rCup, -Math.PI / 2 + arcHalf, -Math.PI / 2 - arcHalf, true);
    cupShape.closePath();

    const cupWidth = 0.18;
    const cupGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(cupShape, { depth: cupWidth, bevelEnabled: false, curveSegments: 24 }),
    );
    cupGeo.translate(0, 0, -cupWidth * 0.5);
    cupGeo.rotateY(Math.PI / 2);
    const cupMesh = new THREE.Mesh(cupGeo, standMat);
    cupMesh.name = "sourceTokenCradle";
    cupMesh.position.set(a.sourceCenterX, 0, a.axisZ);
    this.sourceGroup.add(cupMesh);

    // Symbolic passive Cs-137 puck centered at (sourceCenterX, axisY, axisZ)
    const tokenGeo = this.trackDisposable(
      new THREE.CylinderGeometry(
        a.sourceHolderRadius,
        a.sourceHolderRadius,
        a.sourceLength,
        40,
      ),
    );
    tokenGeo.rotateZ(-Math.PI / 2);
    const tokenMesh = new THREE.Mesh(tokenGeo, tokenCasingMat);
    tokenMesh.name = "sourceToken";
    tokenMesh.position.set(a.sourceCenterX, a.axisY, a.axisZ);
    this.sourceGroup.add(tokenMesh);

    // Beveled metallic rim on detector-facing face
    const frontFaceX = a.sourceCenterX + a.sourceLength * 0.5; // -2.10
    const rimGeo = this.trackDisposable(new THREE.RingGeometry(0.115, a.sourceHolderRadius, 36));
    rimGeo.rotateY(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, tokenRimMat);
    rimMesh.name = "sourceTokenFrontRim";
    rimMesh.position.set(frontFaceX + 0.001, a.axisY, a.axisZ);
    this.sourceGroup.add(rimMesh);

    // Subtle symbolic label disc facing +Z side of token
    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 192;
    labelCanvas.height = 96;
    const lCtx = labelCanvas.getContext("2d");
    if (lCtx) {
      lCtx.fillStyle = "#222f40";
      lCtx.fillRect(0, 0, 192, 96);
      lCtx.strokeStyle = "#4d627a";
      lCtx.lineWidth = 3;
      lCtx.strokeRect(4, 4, 184, 88);
      lCtx.fillStyle = "#c8d5e3";
      lCtx.font = "bold 36px Consolas, Monaco, monospace";
      lCtx.textAlign = "center";
      lCtx.textBaseline = "middle";
      lCtx.fillText("Cs-137", 96, 48);
    }
    const labelTex = this.trackDisposable(new THREE.CanvasTexture(labelCanvas));
    labelTex.colorSpace = THREE.SRGBColorSpace;
    // Curved cylindrical decal conforming flush to token outer radius (G04)
    const rBadge = a.sourceHolderRadius + 0.0018;
    const badgeGeo = this.trackDisposable(new THREE.PlaneGeometry(0.18, 0.09, 1, 12));
    const badgePos = badgeGeo.attributes.position;
    for (let i = 0; i < badgePos.count; i++) {
      const py = badgePos.getY(i);
      const theta = py / rBadge;
      badgePos.setY(i, rBadge * Math.sin(theta));
      badgePos.setZ(i, rBadge * Math.cos(theta));
    }
    badgeGeo.computeVertexNormals();
    const badgeMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false }),
    );
    const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
    badgeMesh.name = "sourceTokenLabel";
    badgeMesh.position.set(a.sourceCenterX, a.axisY, a.axisZ);
    this.sourceGroup.add(badgeMesh);

    // Exact surface cue anchor on detector-facing face (-2.10, axisY, 0)
    this.sourceCueAnchor.name = "sourceCueAnchor";
    this.sourceCueAnchor.position.set(frontFaceX, a.axisY, a.axisZ);
    this.sourceGroup.add(this.sourceCueAnchor);
  }

  // ==========================================================================
  // Horizontal NaI(Tl) + PMT Detector with Schematic Front Cutaway
  // ==========================================================================

  private buildDetectorAndCutaway(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const shellOuterMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x344456,
        roughness: 0.36,
        metalness: 0.52,
      }),
    );
    const shellRimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1d2836,
        roughness: 0.48,
        metalness: 0.44,
      }),
    );
    const rearCapMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x243345,
        roughness: 0.42,
        metalness: 0.48,
      }),
    );
    const windowMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x7c90a6,
        roughness: 0.34,
        metalness: 0.65,
      }),
    );
    const brassPortMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb49f79,
        roughness: 0.32,
        metalness: 0.72,
      }),
    );

    // 1. Front Entrance Collar (-1.62 .. -1.55) + Entrance Window (-1.615 .. -1.565)
    const frontCollarStart = a.detectorFrontX;
    const frontCollarEnd = a.crystalStartX + 0.01; // -1.55
    const frontCollarLen = frontCollarEnd - frontCollarStart;
    const frontCollarShape = new THREE.Shape();
    frontCollarShape.absarc(0, 0, a.detectorOuterRadius + 0.005, 0, Math.PI * 2, false);
    const frontHole = new THREE.Path();
    frontHole.absarc(0, 0, a.crystalRadius + 0.005, 0, Math.PI * 2, true);
    frontCollarShape.holes.push(frontHole);
    const frontCollarGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(frontCollarShape, {
        depth: frontCollarLen,
        bevelEnabled: false,
        curveSegments: 48,
      }),
    );
    frontCollarGeo.translate(0, 0, -frontCollarLen * 0.5);
    frontCollarGeo.rotateY(Math.PI / 2);
    const frontCollarMesh = new THREE.Mesh(frontCollarGeo, shellOuterMat);
    frontCollarMesh.name = "detectorFrontCollar";
    frontCollarMesh.position.set((frontCollarStart + frontCollarEnd) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(frontCollarMesh);

    const winStart = a.detectorFrontX + 0.005;
    const winEnd = a.crystalStartX;
    const winLen = winEnd - winStart;
    const winGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.crystalRadius + 0.004, a.crystalRadius + 0.004, winLen, 40),
    );
    winGeo.rotateZ(-Math.PI / 2);
    const winMesh = new THREE.Mesh(winGeo, windowMat);
    winMesh.name = "detectorEntranceWindow";
    winMesh.position.set((winStart + winEnd) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(winMesh);

    // 2. Cutaway Outer Sleeve (-1.55 .. +0.04) with 104 deg front viewing window
    const cutawayStart = frontCollarEnd; // -1.55
    const cutawayEnd = a.pmtEndX - 0.06; // +0.04
    const cutawayLen = cutawayEnd - cutawayStart;
    const halfOpenRad = THREE.MathUtils.degToRad(52);
    const a0 = Math.PI + halfOpenRad;
    const a1 = Math.PI * 3 - halfOpenRad;

    const sleeveShape = new THREE.Shape();
    sleeveShape.moveTo(
      a.detectorOuterRadius * Math.cos(a0),
      a.detectorOuterRadius * Math.sin(a0),
    );
    sleeveShape.absarc(0, 0, a.detectorOuterRadius, a0, a1, false);
    sleeveShape.lineTo(
      a.detectorInnerRadius * Math.cos(a1),
      a.detectorInnerRadius * Math.sin(a1),
    );
    sleeveShape.absarc(0, 0, a.detectorInnerRadius, a1, a0, true);
    sleeveShape.closePath();

    const sleeveGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(sleeveShape, {
        depth: cutawayLen,
        bevelEnabled: false,
        curveSegments: 56,
      }),
    );
    sleeveGeo.translate(0, 0, -cutawayLen * 0.5);
    sleeveGeo.rotateY(Math.PI / 2);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, shellOuterMat);
    sleeveMesh.name = "detectorCutawaySleeve";
    sleeveMesh.position.set((cutawayStart + cutawayEnd) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(sleeveMesh);

    // Crisp cutaway rim accent strips along top & bottom edges of the cutaway window
    const rimStripGeo = this.trackDisposable(new THREE.BoxGeometry(cutawayLen, 0.018, 0.042));
    const rimTopAngle = halfOpenRad;
    const rimR = (a.detectorInnerRadius + a.detectorOuterRadius) * 0.5;
    const rimY = rimR * Math.sin(rimTopAngle);
    const rimZ = rimR * Math.cos(rimTopAngle);

    const rimTop = new THREE.Mesh(rimStripGeo, shellRimMat);
    rimTop.name = "detectorCutawayRimTop";
    rimTop.position.set((cutawayStart + cutawayEnd) * 0.5, a.axisY + rimY, a.axisZ + rimZ);
    rimTop.rotation.x = rimTopAngle;
    this.detectorGroup.add(rimTop);

    const rimBottom = new THREE.Mesh(rimStripGeo, shellRimMat);
    rimBottom.name = "detectorCutawayRimBottom";
    rimBottom.position.set((cutawayStart + cutawayEnd) * 0.5, a.axisY - rimY, a.axisZ + rimZ);
    rimBottom.rotation.x = -rimTopAngle;
    this.detectorGroup.add(rimBottom);

    // 3. Rear Collar (+0.04 .. +0.10) & Stepped Rear End Cap (+0.10 .. +0.32)
    const rearCollarLen = a.pmtEndX - cutawayEnd;
    const rearCollarGeo = this.trackDisposable(
      new THREE.CylinderGeometry(
        a.detectorOuterRadius + 0.005,
        a.detectorOuterRadius + 0.005,
        rearCollarLen,
        48,
      ),
    );
    rearCollarGeo.rotateZ(-Math.PI / 2);
    const rearCollarMesh = new THREE.Mesh(rearCollarGeo, shellOuterMat);
    rearCollarMesh.name = "detectorRearCollar";
    rearCollarMesh.position.set((cutawayEnd + a.pmtEndX) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(rearCollarMesh);

    const capStep1Start = a.pmtEndX;
    const capStep1End = a.rearCapEndX - 0.06;
    const capStep1Len = capStep1End - capStep1Start;
    const capStep1Geo = this.trackDisposable(
      new THREE.CylinderGeometry(0.375, 0.375, capStep1Len, 44),
    );
    capStep1Geo.rotateZ(-Math.PI / 2);
    const capStep1Mesh = new THREE.Mesh(capStep1Geo, rearCapMat);
    capStep1Mesh.name = "detectorRearCapBody";
    capStep1Mesh.position.set((capStep1Start + capStep1End) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(capStep1Mesh);

    const capStep2Len = a.rearCapEndX - capStep1End;
    const capStep2Geo = this.trackDisposable(
      new THREE.CylinderGeometry(0.305, 0.34, capStep2Len, 40),
    );
    capStep2Geo.rotateZ(-Math.PI / 2);
    const capStep2Mesh = new THREE.Mesh(capStep2Geo, rearCapMat);
    capStep2Mesh.name = "detectorRearCapTail";
    capStep2Mesh.position.set((capStep1End + a.rearCapEndX) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(capStep2Mesh);

    // 4. Bulkhead Output/Supply Connectors on Rear Cap (x = 0.32 .. 0.385)
    const portLen = a.portProtrusion;
    const portGeo = this.trackDisposable(new THREE.CylinderGeometry(0.034, 0.038, portLen, 20));
    portGeo.rotateZ(-Math.PI / 2);
    const collarRingGeo = this.trackDisposable(new THREE.CylinderGeometry(0.044, 0.044, 0.02, 20));
    collarRingGeo.rotateZ(-Math.PI / 2);

    const sigPortPos = a.signalDetectorPortLocal;
    const sigPort = new THREE.Mesh(portGeo, brassPortMat);
    sigPort.name = "detectorSignalPort";
    sigPort.position.set(sigPortPos.x - portLen * 0.5, sigPortPos.y, sigPortPos.z);
    this.detectorGroup.add(sigPort);

    const sigRing = new THREE.Mesh(collarRingGeo, shellOuterMat);
    sigRing.position.set(a.rearCapEndX + 0.01, sigPortPos.y, sigPortPos.z);
    this.detectorGroup.add(sigRing);

    this.detectorSignalAnchor.name = "detectorSignalAnchor";
    this.detectorSignalAnchor.position.set(sigPortPos.x, sigPortPos.y, sigPortPos.z);
    this.detectorGroup.add(this.detectorSignalAnchor);

    const hvPortPos = a.hvDetectorPortLocal;
    const hvPort = new THREE.Mesh(portGeo, brassPortMat);
    hvPort.name = "detectorHvPort";
    hvPort.position.set(hvPortPos.x - portLen * 0.5, hvPortPos.y, hvPortPos.z);
    this.detectorGroup.add(hvPort);

    const hvRing = new THREE.Mesh(collarRingGeo, shellOuterMat);
    hvRing.position.set(a.rearCapEndX + 0.01, hvPortPos.y, hvPortPos.z);
    this.detectorGroup.add(hvRing);

    this.detectorHvAnchor.name = "detectorHvAnchor";
    this.detectorHvAnchor.position.set(hvPortPos.x, hvPortPos.y, hvPortPos.z);
    this.detectorGroup.add(this.detectorHvAnchor);

    // 5. NaI(Tl) Scintillation Crystal (-1.56 .. -0.96, radius 0.31)
    const crystalLen = a.crystalEndX - a.crystalStartX;
    const crystalGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.crystalRadius, a.crystalRadius, crystalLen, 44),
    );
    crystalGeo.rotateZ(-Math.PI / 2);
    this.crystalBodyMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x9ec5d8,
        emissive: 0x163144,
        emissiveIntensity: 0.4,
        roughness: 0.2,
        metalness: 0.06,
        transparent: true,
        opacity: 0.64,
        depthWrite: false,
      }),
    );
    const crystalMesh = new THREE.Mesh(crystalGeo, this.crystalBodyMat);
    crystalMesh.name = "naiCrystal";
    crystalMesh.position.set((a.crystalStartX + a.crystalEndX) * 0.5, a.axisY, a.axisZ);
    crystalMesh.renderOrder = 2;
    this.detectorGroup.add(crystalMesh);

    // Subtle retaining ring between crystal end (-0.96) and optical coupler
    const crystalSleeveBandGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.328, 0.328, 0.025, 40, 1, true),
    );
    crystalSleeveBandGeo.rotateZ(-Math.PI / 2);
    const crystalBand = new THREE.Mesh(crystalSleeveBandGeo, shellRimMat);
    crystalBand.name = "crystalRetainingBand";
    crystalBand.position.set(a.crystalEndX, a.axisY, a.axisZ);
    this.detectorGroup.add(crystalBand);

    // 6. Optical Coupling Interface (-0.96 .. -0.89, radius 0.308)
    const couplerLen = a.opticalCouplerEndX - a.crystalEndX;
    const couplerGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.308, 0.308, couplerLen, 40),
    );
    couplerGeo.rotateZ(-Math.PI / 2);
    const couplerMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x7cb0ca,
        roughness: 0.16,
        metalness: 0.08,
        transparent: true,
        opacity: 0.5,
      }),
    );
    const couplerMesh = new THREE.Mesh(couplerGeo, couplerMat);
    couplerMesh.name = "opticalCoupler";
    couplerMesh.position.set((a.crystalEndX + a.opticalCouplerEndX) * 0.5, a.axisY, a.axisZ);
    couplerMesh.renderOrder = 1;
    this.detectorGroup.add(couplerMesh);

    // 7. Photocathode Disc (-0.89 .. -0.86, facing -X toward optical coupler)
    const pcStart = a.pmtStartX;
    const pcEnd = a.pmtStartX + 0.03;
    const pcLen = pcEnd - pcStart;
    const pcGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.pmtEnvelopeRadius, a.pmtEnvelopeRadius, pcLen, 40),
    );
    pcGeo.rotateZ(-Math.PI / 2);
    this.photocathodeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb69564,
        emissive: 0x261d10,
        emissiveIntensity: 1.0,
        roughness: 0.3,
        metalness: 0.62,
      }),
    );
    const pcMesh = new THREE.Mesh(pcGeo, this.photocathodeMat);
    pcMesh.name = "pmtPhotocathode";
    pcMesh.position.set((pcStart + pcEnd) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(pcMesh);

    // 8. PMT Internal Ceramic Support Rails + 5 Staggered Dynodes + Collector Anode
    // Socket rails cleanly into photocathode (-0.875) and rear collar (+0.065) (G02)
    const railStart = pcStart + 0.015;
    const railEnd = a.pmtEndX - 0.035;
    const railLen = railEnd - railStart;
    const railGeo = this.trackDisposable(new THREE.CylinderGeometry(0.014, 0.014, railLen, 12));
    railGeo.rotateZ(-Math.PI / 2);
    const railMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x7a8a9c,
        roughness: 0.55,
        metalness: 0.18,
      }),
    );

    const railYOffsets = [0.15, -0.15];
    const railZ = a.axisZ - 0.12;
    railYOffsets.forEach((dy, idx) => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.name = `pmtSupportRail_${idx}`;
      rail.position.set((railStart + railEnd) * 0.5, a.axisY + dy, railZ);
      this.detectorGroup.add(rail);
    });

    const dynodeGeo = this.trackDisposable(new THREE.BoxGeometry(0.085, 0.018, 0.14));
    const upVec = new THREE.Vector3(0, 1, 0);
    this.dynodeMeshes = [];
    this.pmtStageAnchors = [new THREE.Vector3(pcEnd + 0.004, a.axisY, a.axisZ)];

    DYNODE_X_POSITIONS.forEach((dx, idx) => {
      const sign = idx % 2 === 0 ? 1 : -1;
      const dy = sign * 0.085;
      const dynMat = this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: 0xa2b6ca,
          emissive: 0x382814,
          emissiveIntensity: 0.0,
          roughness: 0.3,
          metalness: 0.68,
        }),
      );
      const dyn = new THREE.Mesh(dynodeGeo, dynMat);
      dyn.name = `pmtDynode_${idx}`;
      dyn.position.set(dx, a.axisY + dy, a.axisZ);
      dyn.rotation.z = sign * -0.45;
      this.detectorGroup.add(dyn);
      this.dynodeMeshes.push(dyn);

      // Electron landing anchor on the interaction face of each dynode
      this.pmtStageAnchors.push(
        new THREE.Vector3(dx, a.axisY + dy - sign * 0.022, a.axisZ + 0.014),
      );

      // Connected mounting arm from ceramic rail centerline to back of tilted dynode plate (G01)
      const railAnchor = new THREE.Vector3(dx, a.axisY + sign * 0.15, railZ);
      const plateAnchor = new THREE.Vector3(dx, a.axisY + dy, a.axisZ - 0.052);
      const delta = plateAnchor.clone().sub(railAnchor);
      const pinLen = delta.length() + 0.012; // 0.006 overlap at rail & plate
      const pinGeo = this.trackDisposable(new THREE.CylinderGeometry(0.009, 0.009, pinLen, 10));
      const pin = new THREE.Mesh(pinGeo, railMat);
      pin.name = `pmtDynodePin_${idx}`;
      pin.position.copy(railAnchor).addScaledVector(delta, 0.5);
      pin.quaternion.setFromUnitVectors(upVec, delta.clone().normalize());
      this.detectorGroup.add(pin);
    });

    // Collector / Anode Plate (+0.01) & Rear Insulating Feedthrough Support (G02)
    const anodeX = 0.01;
    const anodeThickness = 0.032;
    const anodeGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.11, 0.11, anodeThickness, 24),
    );
    anodeGeo.rotateZ(-Math.PI / 2);
    const anodeMesh = new THREE.Mesh(anodeGeo, brassPortMat);
    anodeMesh.name = "pmtCollectorAnode";
    anodeMesh.position.set(anodeX, a.axisY, a.axisZ);
    this.detectorGroup.add(anodeMesh);
    this.pmtStageAnchors.push(
      new THREE.Vector3(anodeX - anodeThickness * 0.5 - 0.002, a.axisY, a.axisZ),
    );

    const stemFeedStart = anodeX + 0.004;
    const stemFeedEnd = a.pmtEndX - 0.03; // +0.07 inside rear collar (+0.04..+0.10)
    const stemFeedLen = stemFeedEnd - stemFeedStart;
    const stemFeedGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.024, 0.024, stemFeedLen, 16),
    );
    stemFeedGeo.rotateZ(-Math.PI / 2);
    const stemFeedMesh = new THREE.Mesh(stemFeedGeo, railMat);
    stemFeedMesh.name = "pmtCollectorSupportStem";
    stemFeedMesh.position.set((stemFeedStart + stemFeedEnd) * 0.5, a.axisY, a.axisZ);
    this.detectorGroup.add(stemFeedMesh);

    const insCollarGeo = this.trackDisposable(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 20));
    insCollarGeo.rotateZ(-Math.PI / 2);
    const insCollarMesh = new THREE.Mesh(insCollarGeo, shellRimMat);
    insCollarMesh.name = "pmtCollectorInsulatorCollar";
    insCollarMesh.position.set(cutawayEnd, a.axisY, a.axisZ); // flush at rear collar face (+0.04)
    this.detectorGroup.add(insCollarMesh);
  }

  // ==========================================================================
  // Contoured Detector Cradles A & B (Deck -> Outer Sleeve)
  // ==========================================================================

  private buildDetectorCradles(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const cradleMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2b3849,
        roughness: 0.48,
        metalness: 0.42,
      }),
    );

    const buildSaddle = (centerX: number, name: string): THREE.Mesh => {
      const rSaddle = a.detectorOuterRadius + 0.001; // 0.401 tight flush seat
      const halfArc = 0.62; // ~35.5 deg each side of -Y (clears +/-52 deg cutaway)
      const hornZ = rSaddle * Math.sin(halfArc);
      const hornY = a.axisY - rSaddle * Math.cos(halfArc);

      const s = new THREE.Shape();
      // Base footprint strictly on deck [deckTopY = 0.26] within Z [-0.46, +0.46]
      s.moveTo(-0.46, a.deckTopY);
      s.lineTo(0.46, a.deckTopY);
      s.lineTo(0.46, a.deckTopY + 0.07);
      s.lineTo(0.32, a.deckTopY + 0.11);
      s.lineTo(hornZ + 0.035, hornY);
      s.absarc(0, a.axisY, rSaddle, -Math.PI / 2 + halfArc, -Math.PI / 2 - halfArc, true);
      s.lineTo(-(hornZ + 0.035), hornY);
      s.lineTo(-0.32, a.deckTopY + 0.11);
      s.lineTo(-0.46, a.deckTopY + 0.07);
      s.closePath();

      const geo = this.trackDisposable(
        new THREE.ExtrudeGeometry(s, {
          depth: a.cradleWidth,
          bevelEnabled: false,
          curveSegments: 28,
        }),
      );
      geo.translate(0, 0, -a.cradleWidth * 0.5);
      geo.rotateY(Math.PI / 2);

      const mesh = new THREE.Mesh(geo, cradleMat);
      mesh.name = name;
      mesh.position.set(centerX, 0, a.axisZ);
      return mesh;
    };

    this.cradleGroup.add(buildSaddle(a.cradleAX, "detectorCradleA"));
    this.cradleGroup.add(buildSaddle(a.cradleBX, "detectorCradleB"));
  }

  // ==========================================================================
  // Integrated MCA Housing, Controls, and CanvasTexture Spectrum Display
  // ==========================================================================

  private buildAnalyzerAndDisplay(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const housingMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x222f40,
        roughness: 0.42,
        metalness: 0.42,
      }),
    );
    const bezelMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x253447,
        roughness: 0.36,
        metalness: 0.48,
      }),
    );
    const stripMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x131c28,
        roughness: 0.55,
        metalness: 0.25,
      }),
    );
    const knobMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x73889e,
        roughness: 0.3,
        metalness: 0.68,
      }),
    );
    const portMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb49f79,
        roughness: 0.32,
        metalness: 0.72,
      }),
    );

    const w = a.analyzerRightX - a.analyzerLeftX;
    const h = a.analyzerTopY - a.analyzerBottomY;
    const d = a.analyzerFrontZ - a.analyzerBackZ;
    const cx = (a.analyzerLeftX + a.analyzerRightX) * 0.5;
    const cy = (a.analyzerBottomY + a.analyzerTopY) * 0.5;
    const cz = (a.analyzerBackZ + a.analyzerFrontZ) * 0.5;

    const bodyGeo = this.trackDisposable(new THREE.BoxGeometry(w, h, d));
    const bodyMesh = new THREE.Mesh(bodyGeo, housingMat);
    bodyMesh.name = "analyzerHousing";
    bodyMesh.position.set(cx, cy, cz);
    this.analyzerGroup.add(bodyMesh);

    // Top chamfer trim cap (flush inside footprint)
    const topCapGeo = this.trackDisposable(new THREE.BoxGeometry(w - 0.08, 0.03, d - 0.08));
    const topCapMesh = new THREE.Mesh(topCapGeo, bezelMat);
    topCapMesh.name = "analyzerTopCap";
    topCapMesh.position.set(cx, a.analyzerTopY + 0.015, cz);
    this.analyzerGroup.add(topCapMesh);

    // Front screen bezel: 4 perimeter frame bars around the screen (zero geometry behind screenMesh)
    const scrW = a.screenXMax - a.screenXMin;
    const scrH = a.screenYMax - a.screenYMin;
    const scrCx = (a.screenXMin + a.screenXMax) * 0.5;
    const scrCy = (a.screenYMin + a.screenYMax) * 0.5;

    const bezelT = 0.042;
    const bezelDepth = 0.024;
    const bezelZ = a.analyzerFrontZ + bezelDepth * 0.5;

    const hBarGeo = this.trackDisposable(new THREE.BoxGeometry(scrW + bezelT * 2, bezelT, bezelDepth));
    const vBarGeo = this.trackDisposable(new THREE.BoxGeometry(bezelT, scrH, bezelDepth));

    const bezelTop = new THREE.Mesh(hBarGeo, bezelMat);
    bezelTop.name = "analyzerBezel";
    bezelTop.position.set(scrCx, a.screenYMax + bezelT * 0.5, bezelZ);

    const bezelBottom = new THREE.Mesh(hBarGeo, bezelMat);
    bezelBottom.name = "analyzerBezelBottom";
    bezelBottom.position.set(scrCx, a.screenYMin - bezelT * 0.5, bezelZ);

    const bezelLeft = new THREE.Mesh(vBarGeo, bezelMat);
    bezelLeft.name = "analyzerBezelLeft";
    bezelLeft.position.set(a.screenXMin - bezelT * 0.5, scrCy, bezelZ);

    const bezelRight = new THREE.Mesh(vBarGeo, bezelMat);
    bezelRight.name = "analyzerBezelRight";
    bezelRight.position.set(a.screenXMax + bezelT * 0.5, scrCy, bezelZ);

    this.analyzerGroup.add(bezelTop, bezelBottom, bezelLeft, bezelRight);

    // CanvasTexture screen (768x448 -> aspect 1.7143 matches 1.72/1.00 = 1.72)
    this.screenCanvas = document.createElement("canvas");
    this.screenCanvas.width = 768;
    this.screenCanvas.height = 448;
    this.screenCtx = this.screenCanvas.getContext("2d");

    this.screenTexture = this.trackDisposable(new THREE.CanvasTexture(this.screenCanvas));
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;
    this.screenTexture.generateMipmaps = true;
    this.screenTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.screenTexture.magFilter = THREE.LinearFilter;

    const screenGeo = this.trackDisposable(new THREE.PlaneGeometry(scrW, scrH));
    const screenMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: this.screenTexture,
        toneMapped: false,
        side: THREE.FrontSide,
      }),
    );
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.name = "analyzerScreen";
    screenMesh.position.set(scrCx, scrCy, a.screenFaceZ);
    this.analyzerGroup.add(screenMesh);

    // Control strip panel inside front face (y in [0.41, 0.76]) with crisp trim frame
    const stripH = a.controlStripYMax - a.controlStripYMin;
    const stripCy = (a.controlStripYMin + a.controlStripYMax) * 0.5;
    const stripFrameGeo = this.trackDisposable(
      new THREE.BoxGeometry(scrW + 0.02, stripH + 0.02, 0.012),
    );
    const stripFrame = new THREE.Mesh(stripFrameGeo, bezelMat);
    stripFrame.name = "analyzerControlStripFrame";
    stripFrame.position.set(scrCx, stripCy, a.analyzerFrontZ + 0.001);
    this.analyzerGroup.add(stripFrame);

    const stripGeo = this.trackDisposable(new THREE.BoxGeometry(scrW, stripH, 0.018));
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.name = "analyzerControlStrip";
    stripMesh.position.set(scrCx, stripCy, a.analyzerFrontZ + 0.003);
    this.analyzerGroup.add(stripMesh);

    // 1 small rotary knob + 2 tiny status indicators
    const knobGeo = this.trackDisposable(new THREE.CylinderGeometry(0.068, 0.074, 0.048, 24));
    knobGeo.rotateX(Math.PI / 2);
    const knobMesh = new THREE.Mesh(knobGeo, knobMat);
    knobMesh.name = "analyzerKnob";
    knobMesh.position.set(a.screenXMax - 0.16, stripCy, a.analyzerFrontZ + 0.028);
    this.analyzerGroup.add(knobMesh);

    const ledGeo = this.trackDisposable(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16));
    ledGeo.rotateX(Math.PI / 2);
    const pwrLedMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x4ca6ba, toneMapped: false }),
    );
    const pwrLed = new THREE.Mesh(ledGeo, pwrLedMat);
    pwrLed.name = "analyzerPowerLed";
    pwrLed.position.set(a.screenXMin + 0.12, stripCy, a.analyzerFrontZ + 0.014);
    this.analyzerGroup.add(pwrLed);

    this.acqLedMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x2a455a, toneMapped: false }),
    );
    const acqLed = new THREE.Mesh(ledGeo, this.acqLedMat);
    acqLed.name = "analyzerAcqLed";
    acqLed.position.set(a.screenXMin + 0.24, stripCy, a.analyzerFrontZ + 0.014);
    this.analyzerGroup.add(acqLed);

    // Bulkhead Connectors on Analyzer Left Face (x = 0.62 .. 0.68)
    const portLen = a.analyzerLeftX - a.signalAnalyzerPortLocal.x; // 0.06
    const portGeo = this.trackDisposable(new THREE.CylinderGeometry(0.034, 0.038, portLen, 20));
    portGeo.rotateZ(Math.PI / 2);

    const sigIn = a.signalAnalyzerPortLocal;
    const sigInPort = new THREE.Mesh(portGeo, portMat);
    sigInPort.name = "analyzerSignalPort";
    sigInPort.position.set(sigIn.x + portLen * 0.5, sigIn.y, sigIn.z);
    this.analyzerGroup.add(sigInPort);

    this.analyzerSignalAnchor.name = "analyzerSignalAnchor";
    this.analyzerSignalAnchor.position.set(sigIn.x, sigIn.y, sigIn.z);
    this.analyzerGroup.add(this.analyzerSignalAnchor);

    const hvOut = a.hvAnalyzerPortLocal;
    const hvOutPort = new THREE.Mesh(portGeo, portMat);
    hvOutPort.name = "analyzerHvPort";
    hvOutPort.position.set(hvOut.x + portLen * 0.5, hvOut.y, hvOut.z);
    this.analyzerGroup.add(hvOutPort);

    this.analyzerHvAnchor.name = "analyzerHvAnchor";
    this.analyzerHvAnchor.position.set(hvOut.x, hvOut.y, hvOut.z);
    this.analyzerGroup.add(this.analyzerHvAnchor);
  }

  // ==========================================================================
  // Connected Cables (Signal & HV) Derived from Transformed Anchors
  // ==========================================================================

  private buildConnectedCables(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;
    this.rootGroup.updateMatrixWorld(true);

    const sigStart = new THREE.Vector3();
    const sigEnd = new THREE.Vector3();
    const hvStart = new THREE.Vector3();
    const hvEnd = new THREE.Vector3();

    this.detectorSignalAnchor.getWorldPosition(sigStart);
    this.analyzerSignalAnchor.getWorldPosition(sigEnd);
    this.detectorHvAnchor.getWorldPosition(hvStart);
    this.analyzerHvAnchor.getWorldPosition(hvEnd);

    const dxSig = sigEnd.x - sigStart.x;
    this.signalCurve = new THREE.CubicBezierCurve3(
      sigStart.clone(),
      new THREE.Vector3(sigStart.x + dxSig * 0.45, sigStart.y, sigStart.z),
      new THREE.Vector3(sigEnd.x - dxSig * 0.45, sigEnd.y, sigEnd.z),
      sigEnd.clone(),
    );

    const dxHv = hvEnd.x - hvStart.x;
    this.hvCurve = new THREE.CubicBezierCurve3(
      hvStart.clone(),
      new THREE.Vector3(hvStart.x + dxHv * 0.45, hvStart.y, hvStart.z),
      new THREE.Vector3(hvEnd.x - dxHv * 0.45, hvEnd.y, hvEnd.z),
      hvEnd.clone(),
    );

    const signalCableMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2b3c50,
        roughness: 0.48,
        metalness: 0.28,
      }),
    );
    const hvCableMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x6d5351,
        roughness: 0.52,
        metalness: 0.22,
      }),
    );
    const bootMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x3a4a5e,
        roughness: 0.44,
        metalness: 0.44,
      }),
    );

    const sigGeo = this.trackDisposable(
      new THREE.TubeGeometry(this.signalCurve, 44, a.cableRadius, 12, false),
    );
    const sigMesh = new THREE.Mesh(sigGeo, signalCableMat);
    sigMesh.name = "cableSignal";
    this.cableGroup.add(sigMesh);

    const hvGeo = this.trackDisposable(
      new THREE.TubeGeometry(this.hvCurve, 44, a.cableRadius, 12, false),
    );
    const hvMesh = new THREE.Mesh(hvGeo, hvCableMat);
    hvMesh.name = "cableHv";
    this.cableGroup.add(hvMesh);

    // Compact coaxial strain-relief boots aligned with port axes (0.006 overlap onto port collar)
    const bootGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.cableRadius + 0.008, a.cableRadius + 0.008, 0.048, 16),
    );
    bootGeo.rotateZ(-Math.PI / 2);

    const boots: ReadonlyArray<[string, THREE.Vector3, number]> = [
      ["cableSignalStartBoot", sigStart, 0.018],
      ["cableSignalEndBoot", sigEnd, -0.018],
      ["cableHvStartBoot", hvStart, 0.018],
      ["cableHvEndBoot", hvEnd, -0.018],
    ];
    for (const [name, anchor, offsetX] of boots) {
      const bMesh = new THREE.Mesh(bootGeo, bootMat);
      bMesh.name = name;
      bMesh.position.set(anchor.x + offsetX, anchor.y, anchor.z);
      this.cableGroup.add(bMesh);
    }
  }

  // ==========================================================================
  // Animated Causal Cues (Gamma, Scintillation, Optical, PMT, Cable Signal)
  // ==========================================================================

  private buildAnimatedCues(): void {
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    // 1. False-color Gamma photon packet (muted violet #b3a9ff)
    this.gammaMarkerGroup.name = "gammaCueGroup";
    this.gammaCoreMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xc8bfff,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      }),
    );
    this.gammaHaloMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xb3a9ff,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const gCoreGeo = this.trackDisposable(new THREE.CapsuleGeometry(0.02, 0.11, 6, 12));
    gCoreGeo.rotateZ(Math.PI / 2);
    const gCore = new THREE.Mesh(gCoreGeo, this.gammaCoreMat);
    gCore.name = "gammaCueCore";

    const gHaloGeo = this.trackDisposable(new THREE.CapsuleGeometry(0.046, 0.15, 6, 12));
    gHaloGeo.rotateZ(Math.PI / 2);
    const gHalo = new THREE.Mesh(gHaloGeo, this.gammaHaloMat);
    gHalo.name = "gammaCueHalo";

    this.gammaMarkerGroup.add(gCore, gHalo);
    this.gammaMarkerGroup.position.set(a.sourceCueStartX, a.axisY, a.axisZ);
    this.gammaMarkerGroup.visible = false;
    this.cueGroup.add(this.gammaMarkerGroup);

    // 2. Restrained volumetric scintillation cue inside NaI(Tl) crystal (#b0eeff) (P03)
    const flashCoreGeo = this.trackDisposable(new THREE.SphereGeometry(0.075, 20, 16));
    this.crystalFlashCoreMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xd8f7ff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.crystalFlashCore = new THREE.Mesh(flashCoreGeo, this.crystalFlashCoreMat);
    this.crystalFlashCore.name = "crystalFlashCore";
    this.crystalFlashCore.position.set(-1.32, a.axisY, a.axisZ);
    this.crystalFlashCore.visible = false;
    this.crystalFlashCore.renderOrder = 3;
    this.cueGroup.add(this.crystalFlashCore);

    const flashOuterGeo = this.trackDisposable(new THREE.SphereGeometry(0.135, 20, 16));
    this.crystalFlashOuterMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x7fdcf5,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.crystalFlashOuter = new THREE.Mesh(flashOuterGeo, this.crystalFlashOuterMat);
    this.crystalFlashOuter.name = "crystalFlashOuter";
    this.crystalFlashOuter.position.set(-1.32, a.axisY, a.axisZ);
    this.crystalFlashOuter.visible = false;
    this.crystalFlashOuter.renderOrder = 3;
    this.cueGroup.add(this.crystalFlashOuter);

    // Soft sprite halo strictly sized to stay well inside crystal radius (0.31)
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const hCtx = haloCanvas.getContext("2d");
    if (hCtx) {
      const grad = hCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
      grad.addColorStop(0, "rgba(176, 238, 255, 0.72)");
      grad.addColorStop(0.45, "rgba(86, 216, 245, 0.25)");
      grad.addColorStop(1, "rgba(86, 216, 245, 0.0)");
      hCtx.fillStyle = grad;
      hCtx.fillRect(0, 0, 128, 128);
    }
    const haloTex = this.trackDisposable(new THREE.CanvasTexture(haloCanvas));
    haloTex.colorSpace = THREE.SRGBColorSpace;
    this.crystalFlashHaloMat = this.trackDisposable(
      new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.crystalFlashHalo = new THREE.Sprite(this.crystalFlashHaloMat);
    this.crystalFlashHalo.name = "crystalFlashHalo";
    this.crystalFlashHalo.position.set(-1.32, a.axisY, a.axisZ);
    this.crystalFlashHalo.scale.set(0.28, 0.28, 1);
    this.crystalFlashHalo.visible = false;
    this.crystalFlashHalo.renderOrder = 4;
    this.cueGroup.add(this.crystalFlashHalo);

    // 3. Pooled Optical Photon Dots (crystal -> photocathode front face at -0.89)
    const optGeo = this.trackDisposable(new THREE.SphereGeometry(0.015, 10, 8));
    this.opticalDotMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xb0eeff,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
      }),
    );
    for (let i = 0; i < OPTICAL_DOT_OFFSETS.length; i++) {
      const dot = new THREE.Mesh(optGeo, this.opticalDotMat);
      dot.name = `opticalDot_${i}`;
      dot.position.set(a.crystalEndX, a.axisY, a.axisZ);
      dot.visible = false;
      this.opticalDots.push(dot);
      this.cueGroup.add(dot);
    }

    // 4. Pooled PMT Electron Multiplication Packets + Local Dynode Impact Glow (P01)
    const elecGeo = this.trackDisposable(new THREE.SphereGeometry(0.015, 10, 8));
    this.pmtElectronMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xd9b37c,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
      }),
    );
    for (let i = 0; i < 6; i++) {
      const elec = new THREE.Mesh(elecGeo, this.pmtElectronMat);
      elec.name = `pmtElectron_${i}`;
      elec.position.set(a.pmtStartX + 0.034, a.axisY, a.axisZ);
      elec.visible = false;
      this.pmtElectrons.push(elec);
      this.cueGroup.add(elec);
    }

    const impactGeo = this.trackDisposable(new THREE.SphereGeometry(0.018, 12, 10));
    this.dynodeImpactMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xffe0a6,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.dynodeImpactGlow = new THREE.Mesh(impactGeo, this.dynodeImpactMat);
    this.dynodeImpactGlow.name = "pmtDynodeImpactGlow";
    this.dynodeImpactGlow.position.set(DYNODE_X_POSITIONS[0], a.axisY, a.axisZ);
    this.dynodeImpactGlow.visible = false;
    this.cueGroup.add(this.dynodeImpactGlow);

    // 5. Sleek Cable Signal Pulse Cue (#56d8f5) sampling exact signalCurve (P05)
    this.signalPulseGroup.name = "signalPulseCue";
    this.signalPulseCoreMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xa6f0ff,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      }),
    );
    this.signalPulseHaloMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const pCoreGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.cableRadius + 0.003, a.cableRadius + 0.003, 0.075, 14),
    );
    const pHaloGeo = this.trackDisposable(
      new THREE.CylinderGeometry(a.cableRadius + 0.011, a.cableRadius + 0.011, 0.105, 14),
    );
    const pCore = new THREE.Mesh(pCoreGeo, this.signalPulseCoreMat);
    const pHalo = new THREE.Mesh(pHaloGeo, this.signalPulseHaloMat);
    this.signalPulseGroup.add(pCore, pHalo);
    this.signalPulseGroup.position.set(
      a.signalDetectorPortLocal.x,
      a.signalDetectorPortLocal.y,
      a.signalDetectorPortLocal.z,
    );
    this.signalPulseGroup.visible = false;
    this.cueGroup.add(this.signalPulseGroup);
  }

  // ==========================================================================
  // Screen CanvasTexture Renderer (Derived Directly from Sample Histogram)
  // ==========================================================================

  private renderScreenTexture(sample: McaCycleSample): void {
    if (!this.screenCtx || !this.screenCanvas || !this.screenTexture) return;

    const fadeBucket =
      sample.phase === "reset-fade" || sample.phase === "reset-ready"
        ? Math.round(sample.displayOpacity * 24)
        : 24;
    const key = `${sample.snapshotIndex}|${sample.highlightedChannel ?? -1}|${sample.statusLabel}|${fadeBucket}|${sample.lastEventEnergyKeV !== null ? Math.round(sample.lastEventEnergyKeV) : -1}`;
    if (key === this.lastScreenKey) return;
    this.lastScreenKey = key;
    this.graphRepaints += 1;

    const ctx = this.screenCtx;
    const w = this.screenCanvas.width; // 768
    const h = this.screenCanvas.height; // 448

    // Dark instrument display surface (#101b28)
    ctx.fillStyle = "#101b28";
    ctx.fillRect(0, 0, w, h);

    // Subtle inner screen frame
    ctx.strokeStyle = "#24374d";
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Header bar: isotope + SIM + explicit x32 batch indicator + live N count
    ctx.fillStyle = "#f2f5fa";
    ctx.font = "bold 28px Consolas, Monaco, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Cs-137  •  SIM", 24, 33);

    // Compact batch-grouping badge (M03: clarifies 1 visible cue = +32 batch)
    ctx.fillStyle = "#172739";
    ctx.fillRect(268, 18, 96, 28);
    ctx.strokeStyle = "#36506b";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(268, 18, 96, 28);
    ctx.fillStyle = "#9fd4ea";
    ctx.font = "bold 18px Consolas, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.fillText("×32/ev", 316, 33);

    // Live count readout (top right, fades coherently with bars during NEW RUN)
    ctx.save();
    ctx.globalAlpha = sample.displayOpacity;
    ctx.fillStyle = "#56d8f5";
    ctx.font = "bold 30px Consolas, Monaco, monospace";
    ctx.textAlign = "right";
    ctx.fillText(`N = ${sample.totalCount}`, w - 24, 33);
    ctx.restore();

    // Plot area (>= 74% of screen width & generous vertical span)
    const plotLeft = 68;
    const plotRight = w - 22;
    const plotTop = 62;
    const plotBottom = h - 86;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Plot background
    ctx.fillStyle = "#0a131f";
    ctx.fillRect(plotLeft, plotTop, plotW, plotH);

    // Quiet horizontal grid lines & exact integer y-axis labels (M05)
    const yMax = sample.yAxisMax;
    const yTickCount = sample.yTickCount;
    const yTickStep = sample.yTickStep;
    ctx.font = "bold 19px Consolas, Monaco, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= yTickCount; i++) {
      const val = i * yTickStep;
      const frac = val / yMax;
      const y = plotBottom - frac * plotH;
      ctx.strokeStyle = i === 0 ? "#4c6786" : "#1a2b3e";
      ctx.lineWidth = i === 0 ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();

      ctx.fillStyle = "#a6bdd3";
      ctx.fillText(String(val), plotLeft - 9, y);
    }

    // Quiet vertical grid lines & sparse readable x-axis ticks (0, 400, 800 keV)
    const eMax = NUCLEAR_MCA_CONSTANTS.eMaxDisplayKeV;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const eTick of [0, 200, 400, 600, 800]) {
      const x = plotLeft + (eTick / eMax) * plotW;
      ctx.strokeStyle = eTick === 0 ? "#4c6786" : "#1a2b3e";
      ctx.lineWidth = eTick === 0 ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(x, plotTop);
      ctx.lineTo(x, plotBottom);
      ctx.stroke();

      if (eTick === 0 || eTick === 400 || eTick === 800) {
        ctx.fillStyle = "#a6bdd3";
        ctx.font = "bold 18px Consolas, Monaco, monospace";
        ctx.fillText(String(eTick), x, plotBottom + 5);
      }
    }

    // Restrained vertical reference marker at 662 keV connected to energy axis
    const x662 = plotLeft + (NUCLEAR_MCA_CONSTANTS.eGammaKeV / eMax) * plotW;
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(179, 169, 255, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x662, plotTop + 26);
    ctx.lineTo(x662, plotBottom);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#c8c0ff";
    ctx.font = "bold 20px Consolas, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("662", x662, plotTop + 24);

    // Subtle Compton region label over lower continuum
    const xComptonLabel = plotLeft + (235 / eMax) * plotW;
    ctx.fillStyle = "#8faac4";
    ctx.font = "bold 18px Consolas, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Compton", xComptonLabel, plotTop + 12);

    // Render 128 histogram bars from exact ledger prefix counts (M01 + M02)
    ctx.save();
    ctx.globalAlpha = sample.displayOpacity;
    const binCount = sample.counts.length;
    const binPixelW = plotW / binCount;
    for (let ch = 0; ch < binCount; ch++) {
      const cnt = sample.counts[ch];
      if (cnt <= 0) continue;

      const barH = Math.min(plotH - 2, (cnt / yMax) * plotH);
      const bx = plotLeft + ch * binPixelW;
      const by = plotBottom - barH;
      const barW = Math.max(2.4, binPixelW - 0.6);
      const isHighlighted = sample.highlightedChannel === ch;

      ctx.fillStyle = isHighlighted
        ? "#f2f8ff"
        : ch >= 94
          ? "#56d8f5"
          : "#42b4d0";
      ctx.fillRect(bx + 0.3, by, barW, barH);

      if (isHighlighted) {
        // Modest cap constrained strictly to actual bar height (never full-plot spike)
        ctx.fillStyle = "#b3a9ff";
        ctx.fillRect(bx + 0.2, Math.max(plotTop + 1, by - 3), barW + 0.2, 3);

        // Small axis tick directly below baseline for channel position cue
        ctx.fillRect(bx + binPixelW * 0.5 - 1.5, plotBottom + 1, 3, 6);
      }
    }
    ctx.restore();

    // Axis titles
    ctx.fillStyle = "#b8cadc";
    ctx.font = "bold 16px Consolas, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("Energy (keV)", plotLeft + plotW * 0.5, h - 38);

    ctx.save();
    ctx.translate(18, plotTop + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Counts", 0, 0);
    ctx.restore();

    // Bottom compact status + deposited-energy readout bar
    const statusY = h - 20;
    const badgeColor =
      sample.statusLabel === "HOLD"
        ? "#b3a9ff"
        : sample.statusLabel === "NEW RUN"
          ? "#d3ad77"
          : "#56d8f5";
    ctx.fillStyle = "rgba(32, 48, 68, 0.92)";
    ctx.fillRect(24, statusY - 13, 108, 26);
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(24, statusY - 13, 108, 26);

    ctx.fillStyle = badgeColor;
    ctx.font = "bold 17px Consolas, Monaco, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sample.statusLabel, 78, statusY);

    // Proportional deposited-energy bar & numeric readout (fades with run during reset)
    ctx.save();
    ctx.globalAlpha = sample.displayOpacity;
    const barX = 148;
    const barMaxW = 200;
    ctx.fillStyle = "#172536";
    ctx.fillRect(barX, statusY - 7, barMaxW, 14);
    if (sample.pulseHeightNormalized > 0) {
      ctx.fillStyle =
        sample.lastEventEnergyKeV && sample.lastEventEnergyKeV > 520
          ? "#56d8f5"
          : "#7db8d6";
      ctx.fillRect(barX, statusY - 7, barMaxW * sample.pulseHeightNormalized, 14);
    }
    ctx.strokeStyle = "#364f6b";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(barX, statusY - 7, barMaxW, 14);

    ctx.fillStyle = "#dce8f4";
    ctx.font = "bold 19px Consolas, Monaco, monospace";
    ctx.textAlign = "left";
    const pulseText =
      sample.lastEventEnergyKeV !== null
        ? `Edep: ${Math.round(sample.lastEventEnergyKeV)} keV`
        : "Edep: --- keV";
    ctx.fillText(pulseText, barX + barMaxW + 16, statusY);
    ctx.restore();

    ctx.fillStyle = "#94acc4";
    ctx.font = "bold 16px Consolas, Monaco, monospace";
    ctx.textAlign = "right";
    ctx.fillText("Illustrative", w - 24, statusY);

    this.screenTexture.needsUpdate = true;
  }

  // ==========================================================================
  // Apply Deterministic Sample to All Animated Scene Elements
  // ==========================================================================

  private applyMcaState(sample: McaCycleSample): void {
    this.lastAppliedSample = sample;
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    // 1. Gamma photon cue (source front -2.10 -> crystal interaction x)
    if (sample.gammaCueVisible && this.gammaCoreMat && this.gammaHaloMat) {
      const p = sample.gammaCueProgress;
      const x = THREE.MathUtils.lerp(a.sourceCueStartX, sample.gammaCueTargetX, p);
      // Fade cleanly before interaction inside crystal
      const fade = p < 0.12 ? p / 0.12 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1.0;
      this.gammaMarkerGroup.visible = fade > 0.01;
      this.gammaMarkerGroup.position.set(x, a.axisY, a.axisZ);
      this.gammaCoreMat.opacity = 0.95 * fade;
      this.gammaHaloMat.opacity = 0.35 * fade;
    } else {
      this.gammaMarkerGroup.visible = false;
    }

    // 2. Restrained Crystal Scintillation Bloom & Optical Photons (crystal -> photocathode -0.89)
    if (
      sample.scintillationIntensity > 0.01 &&
      this.crystalFlashCore &&
      this.crystalFlashCoreMat &&
      this.crystalFlashOuter &&
      this.crystalFlashOuterMat &&
      this.crystalFlashHalo &&
      this.crystalFlashHaloMat
    ) {
      const inten = sample.scintillationIntensity;
      this.crystalFlashCore.visible = true;
      this.crystalFlashCore.position.set(sample.gammaCueTargetX, a.axisY, a.axisZ);
      const coreScale = 0.65 + 0.4 * inten;
      this.crystalFlashCore.scale.set(coreScale, coreScale, coreScale);
      this.crystalFlashCoreMat.opacity = Math.min(0.75, 0.58 * inten);

      this.crystalFlashOuter.visible = true;
      this.crystalFlashOuter.position.set(sample.gammaCueTargetX, a.axisY, a.axisZ);
      const outerScale = 0.65 + 0.35 * inten;
      this.crystalFlashOuter.scale.set(outerScale, outerScale, outerScale);
      this.crystalFlashOuterMat.opacity = Math.min(0.28, 0.26 * inten);

      this.crystalFlashHalo.visible = true;
      this.crystalFlashHalo.position.set(sample.gammaCueTargetX, a.axisY, a.axisZ);
      const haloScale = 0.18 + 0.12 * inten;
      this.crystalFlashHalo.scale.set(haloScale, haloScale, 1);
      this.crystalFlashHaloMat.opacity = Math.min(0.42, 0.4 * inten);

      if (this.crystalBodyMat) {
        this.crystalBodyMat.emissiveIntensity = 0.4 + 0.72 * inten;
      }
    } else {
      if (this.crystalFlashCore) this.crystalFlashCore.visible = false;
      if (this.crystalFlashOuter) this.crystalFlashOuter.visible = false;
      if (this.crystalFlashHalo) this.crystalFlashHalo.visible = false;
      if (this.crystalBodyMat) this.crystalBodyMat.emissiveIntensity = 0.4;
    }

    let photocathodeGlow = 0;
    if (sample.phase === "scintillation" && this.opticalDotMat) {
      const p = sample.opticalProgress;
      const alpha = Math.min(1, p * 4.5) * Math.min(1, (1 - p) * 3.5);
      this.opticalDotMat.opacity = 0.92 * alpha;
      for (let i = 0; i < this.opticalDots.length; i++) {
        const dot = this.opticalDots[i];
        const [oy, oz] = OPTICAL_DOT_OFFSETS[i];
        const localP = Math.min(1, Math.max(0, p * 1.12 - i * 0.025));
        const x = THREE.MathUtils.lerp(sample.gammaCueTargetX, a.pmtStartX, localP);
        dot.visible = alpha > 0.02;
        dot.position.set(x, a.axisY + oy * localP, a.axisZ + oz * localP);
      }
      if (p > 0.65) {
        photocathodeGlow = Math.max(photocathodeGlow, (p - 0.65) / 0.35);
      }
    } else {
      for (let i = 0; i < this.opticalDots.length; i++) {
        this.opticalDots[i].visible = false;
      }
    }

    // 3. Stage-wise PMT Electron Multiplication across real dynode anchors (1->2->3->4->5->6) (P01)
    for (let d = 0; d < this.dynodeMeshes.length; d++) {
      const dMat = this.dynodeMeshes[d].material;
      if (dMat instanceof THREE.MeshStandardMaterial) {
        dMat.emissiveIntensity = 0.0;
      }
    }
    if (this.dynodeImpactGlow) this.dynodeImpactGlow.visible = false;

    if (
      sample.phase === "pmt-cascade" &&
      this.pmtElectronMat &&
      this.pmtStageAnchors.length === 7
    ) {
      const p = Math.max(0, Math.min(0.9999, sample.pmtCascadeProgress));
      const stageF = p * 6;
      const stageIdx = Math.min(5, Math.floor(stageF));
      const localU = stageF - stageIdx;
      const activeCount = stageIdx + 1; // 1 -> 2 -> 3 -> 4 -> 5 -> 6

      const fromPt = this.pmtStageAnchors[stageIdx];
      const toPt = this.pmtStageAnchors[stageIdx + 1];

      const envFade = Math.min(1, p * 6) * Math.min(1, (1 - p) * 6);
      this.pmtElectronMat.opacity = 0.94 * Math.max(0.35, envFade);

      if (stageIdx === 0 && localU < 0.4) {
        photocathodeGlow = Math.max(photocathodeGlow, 1 - localU / 0.4);
      }

      if (stageIdx >= 1 && localU < 0.48) {
        const hitDynIdx = stageIdx - 1;
        const pulse = 1 - localU / 0.48;
        const hitMat = this.dynodeMeshes[hitDynIdx]?.material;
        if (hitMat instanceof THREE.MeshStandardMaterial) {
          hitMat.emissiveIntensity = 1.35 * pulse;
        }
        if (this.dynodeImpactGlow && this.dynodeImpactMat) {
          this.dynodeImpactGlow.visible = true;
          this.dynodeImpactGlow.position.copy(fromPt);
          const gs = 0.75 + 0.45 * pulse;
          this.dynodeImpactGlow.scale.set(gs, gs, gs);
          this.dynodeImpactMat.opacity = 0.68 * pulse;
        }
      }

      const arcSin = Math.sin(Math.PI * localU);
      for (let i = 0; i < this.pmtElectrons.length; i++) {
        const elec = this.pmtElectrons[i];
        if (i < activeCount) {
          const spreadIdx = i - (activeCount - 1) * 0.5;
          const zSpread = spreadIdx * 0.022 * arcSin;
          const yArc = 0.014 * arcSin * (i % 2 === 0 ? 1 : -1);
          elec.visible = true;
          elec.position.set(
            THREE.MathUtils.lerp(fromPt.x, toPt.x, localU),
            THREE.MathUtils.lerp(fromPt.y, toPt.y, localU) + yArc,
            THREE.MathUtils.lerp(fromPt.z, toPt.z, localU) + zSpread,
          );
        } else {
          elec.visible = false;
        }
      }
    } else {
      for (let i = 0; i < this.pmtElectrons.length; i++) {
        this.pmtElectrons[i].visible = false;
      }
    }

    if (this.photocathodeMat) {
      this.photocathodeMat.emissiveIntensity = 1.0 + 1.45 * photocathodeGlow;
    }

    // 4. Signal Cable Pulse along EXACT signalCurve
    if (
      sample.cableSignalVisible &&
      this.signalCurve &&
      this.signalPulseCoreMat &&
      this.signalPulseHaloMat
    ) {
      const u = Math.max(0, Math.min(1, sample.cableSignalProgress));
      this.signalCurve.getPointAt(u, this.scratchPoint);
      this.signalCurve.getTangentAt(u, this.scratchTangent).normalize();
      this.scratchQuat.setFromUnitVectors(this.upAxis, this.scratchTangent);

      this.signalPulseGroup.visible = true;
      this.signalPulseGroup.position.copy(this.scratchPoint);
      this.signalPulseGroup.quaternion.copy(this.scratchQuat);

      const fade = u < 0.1 ? u / 0.1 : u > 0.9 ? (1 - u) / 0.1 : 1.0;
      const eRatio = sample.representativeEvent
        ? Math.max(0.45, Math.min(1.1, sample.representativeEvent.energyKeV / 662))
        : 0.8;
      const s = 0.85 + 0.3 * eRatio;
      this.signalPulseGroup.scale.set(s, 1, s);
      this.signalPulseCoreMat.opacity = 0.95 * fade;
      this.signalPulseHaloMat.opacity = 0.45 * fade;
    } else {
      this.signalPulseGroup.visible = false;
    }

    // 5. Analyzer ACQ LED subtle flash on arrival
    if (this.acqLedMat) {
      if (sample.highlightedChannel !== null) {
        this.acqLedMat.color.setHex(0x56d8f5);
      } else if (sample.statusLabel === "HOLD") {
        this.acqLedMat.color.setHex(0x7c74c8);
      } else {
        this.acqLedMat.color.setHex(0x284357);
      }
    }

    // 6. Screen CanvasTexture update
    this.renderScreenTexture(sample);
  }

  // ==========================================================================
  // Stable Bounds & Fixed Frontal Camera Fitting
  // ==========================================================================

  private computeStableApparatusBounds(): void {
    this.rootGroup.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const groups = [
      this.baseGroup,
      this.sourceGroup,
      this.cradleGroup,
      this.detectorGroup,
      this.analyzerGroup,
      this.cableGroup,
    ];
    for (const grp of groups) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          box.expandByObject(obj);
        }
      });
    }
    this.apparatusBounds.copy(box);
  }

  private handleResize(): void {
    if (!this.renderer || !this.canvas || this.isDisposed) return;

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
    this.currentLayoutMode = resolveMcaLayoutMode(windowWidth);

    if (this.apparatusBounds.isEmpty()) {
      this.computeStableApparatusBounds();
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.apparatusBounds.getCenter(center);
    this.apparatusBounds.getSize(size);

    const a = NUCLEAR_MCA_MODEL_ANCHORS;
    const elevationRad = THREE.MathUtils.degToRad(a.cameraElevationDeg);
    const fov = a.cameraFovDeg;
    this.camera.fov = fov;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fov * 0.5));

    const fillX = this.currentLayoutMode === "mobile" ? 0.88 : 0.9;
    const fillY = this.currentLayoutMode === "mobile" ? 0.84 : 0.88;

    this.cameraTarget.set(center.x, center.y, center.z);

    const corners: THREE.Vector3[] = [];
    for (const x of [this.apparatusBounds.min.x, this.apparatusBounds.max.x]) {
      for (const y of [this.apparatusBounds.min.y, this.apparatusBounds.max.y]) {
        for (const z of [this.apparatusBounds.min.z, this.apparatusBounds.max.z]) {
          corners.push(new THREE.Vector3(x, y, z).sub(this.cameraTarget));
        }
      }
    }

    const sinE = Math.sin(elevationRad);
    const cosE = Math.cos(elevationRad);

    let requiredDist = 2.0;
    for (const c of corners) {
      const camX = c.x;
      const camY = c.y * cosE - c.z * sinE;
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
      this.applyMcaState(
        sampleMcaCycle(NUCLEAR_MCA_CONSTANTS.reducedMotionTimeSeconds, this.ledger),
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
    if (this.isRunning || this.isDisposed || this.isContextLost || this.isReducedMotion) {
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
        (this.accumulatedTimeSeconds + delta) % NUCLEAR_MCA_CONSTANTS.cycleDurationSeconds;
      this.applyMcaState(sampleMcaCycle(this.accumulatedTimeSeconds, this.ledger));
      this.render();
    }

    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  public render(): void {
    if (!this.renderer || !this.camera || this.isContextLost) return;
    this.frameCount += 1;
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

  private disposeResourcesOnly(): void {
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.scene.environment = null;

    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];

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
      __nuclearMcaSim?: NuclearMcaScene;
    };
    if (host.__nuclearMcaSim === this) {
      delete host.__nuclearMcaSim;
    }
  }
}

export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const sim = new NuclearMcaScene(container);
  await sim.mount();
  return sim;
}

export default initCourseVisual;
