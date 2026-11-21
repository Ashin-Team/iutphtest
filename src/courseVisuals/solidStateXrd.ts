/**
 * Solid State Physics Laboratory (lab-solid-state) 3D Scientific Visualization
 * Bragg–Brentano Powder X-Ray Diffractometer (XRD) Hero Instrument
 *
 * Course: lab-solid-state | آزمایشگاه حالت جامد
 * Featured Experiment: Bragg–Brentano X-Ray Diffraction (پراش پرتو ایکس)
 *
 * Grounded in Canonical Resource Catalog & Physics Foundations:
 * - "دستورکار آزمایشگاه حالت جامد (اسکن جزوه)" & XRD laboratory reports
 * - NIST SRM 640f Silicon Powder Diffraction Standard (Cu Kα1 radiation: λ = 1.5405929 Å)
 * - Academic Reference: Cullity & Stock, "Elements of X-Ray Diffraction";
 *   Kittel, "Introduction to Solid State Physics", Ch. 2 (Crystal Diffraction).
 *
 * Geometry & Kinematics:
 * - Fixed Source + Rotating Sample + Moving Detector (θ–2θ goniometer arrangement).
 * - Fixed incident direction: φ_in = -35° (source top-left, pointing toward sample P).
 * - Goniometer pivot: P = (0, 0.05, 0).
 * - Incident propagation heading: inDir = (cos φ_in, sin φ_in, 0).
 * - Specimen holder tilts in place about P: samplePlaneAngle = φ_in + θ.
 * - Outgoing diffracted heading: outDir = (cos(φ_in + 2θ), sin(φ_in + 2θ), 0).
 * - Detector head sweeps circular arc at radius R_detector around P.
 * - Detector entrance aperture & receiving slit stay aimed directly at P for all 2θ.
 * - Glancing angle from incident beam to sample plane: θ.
 * - Glancing angle from sample plane to diffracted beam: θ.
 * - Total scattering angle: 2θ.
 *
 * Scientific Invariants:
 * - n λ = 2 d_hkl sin θ (Bragg's Law, order n = 1).
 * - Diamond-cubic silicon selection rules:
 *   * All odd hkl allowed: (111), (311), (331).
 *   * All even hkl with (h+k+l) divisible by 4 allowed: (220), (400), (422).
 *   * Mixed parity or even with sum = 4n+2 forbidden: (200), (222), (100), (110).
 * - Reference peak positions for Silicon (a = 5.43114 Å, Cu Kα1 λ = 1.5405929 Å):
 *   (111) 2θ = 28.441°, (220) 2θ = 47.301°, (311) 2θ = 56.120°,
 *   (400) 2θ = 69.127°, (331) 2θ = 76.373°.
 * - Illustrative reference intensities: 100, 55, 30, 6, 11 (Gaussian broadening σ = 0.42°).
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Pure Physics Functions
// ============================================================================

export interface XrdConstants {
  wavelengthAngstrom: number; // Cu Kα1 radiation: 1.5405929 Å
  siliconLatticeAngstrom: number; // Silicon diamond-cubic lattice parameter: 5.43114 Å
  phiInDeg: number; // Fixed incident ray heading: -35.0 degrees
  phiInRad: number; // -35 * π / 180 rad
  scanMinTwoThetaDeg: number; // 20.0 degrees
  scanMaxTwoThetaDeg: number; // 82.0 degrees
  cycleDurationSeconds: number; // 16.0 seconds per complete cycle
  sourceRadius: number; // Radius R_source from pivot P to source exit
  detectorRadius: number; // Radius R_detector from pivot P to detector aperture
  baselineIntensity: number; // Baseline background scattering level
  peakSigmaDeg: number; // Illustrative peak Gaussian standard deviation (deg)
  isIllustrativeDemo: boolean;
  referenceStandard: string;
}

export const XRD_CONSTANTS: XrdConstants = {
  wavelengthAngstrom: 1.5405929,
  siliconLatticeAngstrom: 5.43114,
  phiInDeg: -35.0,
  phiInRad: (-35.0 * Math.PI) / 180.0,
  scanMinTwoThetaDeg: 20.0,
  scanMaxTwoThetaDeg: 82.0,
  cycleDurationSeconds: 16.0,
  sourceRadius: 1.55,
  detectorRadius: 1.55,
  baselineIntensity: 0.03,
  peakSigmaDeg: 0.42,
  isIllustrativeDemo: true,
  referenceStandard: "NIST SRM 640f Silicon Powder Standard (Cu Kα1)",
};

export interface XrdCabinetBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zMin: number;
  zMax: number;
  width: number;
  height: number;
  depth: number;
  centerX: number;
  centerY: number;
  centerZ: number;
}

export const XRD_CABINET_BOUNDS: XrdCabinetBounds = {
  xMin: -1.86,
  xMax: 1.86,
  yMin: -0.83,
  yMax: 1.81,
  zMin: -0.72,
  zMax: 0.72,
  width: 3.72,
  height: 2.64,
  depth: 1.44,
  centerX: 0.0,
  centerY: 0.49,
  centerZ: 0.0,
};

export interface XrdPeakReference {
  hkl: [number, number, number];
  label: string;
  twoThetaDeg: number;
  relativeIntensity: number;
  dAngstrom: number;
}

export const SILICON_REFERENCE_PEAKS: readonly XrdPeakReference[] = [
  { hkl: [1, 1, 1], label: "111", twoThetaDeg: 28.441, relativeIntensity: 100, dAngstrom: 3.13567 },
  { hkl: [2, 2, 0], label: "220", twoThetaDeg: 47.301, relativeIntensity: 55, dAngstrom: 1.92020 },
  { hkl: [3, 1, 1], label: "311", twoThetaDeg: 56.12, relativeIntensity: 30, dAngstrom: 1.63755 },
  { hkl: [4, 0, 0], label: "400", twoThetaDeg: 69.127, relativeIntensity: 6, dAngstrom: 1.35779 },
  { hkl: [3, 3, 1], label: "331", twoThetaDeg: 76.373, relativeIntensity: 11, dAngstrom: 1.24600 },
];

/**
 * Calculates interplanar d-spacing in Angstroms for a cubic crystal lattice.
 * Returns null for non-physical or degenerate inputs.
 */
export function cubicPlaneSpacingAngstrom(
  a: number,
  h: number,
  k: number,
  l: number,
): number | null {
  if (!Number.isFinite(a) || a <= 0) return null;
  if (!Number.isFinite(h) || !Number.isFinite(k) || !Number.isFinite(l)) return null;

  const hInt = Math.round(h);
  const kInt = Math.round(k);
  const lInt = Math.round(l);
  const sumSq = hInt * hInt + kInt * kInt + lInt * lInt;
  if (sumSq <= 0) return null;

  return a / Math.sqrt(sumSq);
}

/**
 * Computes Bragg scattering angle 2θ in degrees from plane spacing d and wavelength λ.
 * n λ = 2 d sin θ => θ = arcsin(n λ / (2 d)), 2θ = 2 * θ.
 * Returns null if reflection is kinematically forbidden by wavelength (|sin θ| > 1).
 */
export function braggTwoThetaDeg(
  dAngstrom: number,
  wavelengthAngstrom = XRD_CONSTANTS.wavelengthAngstrom,
  order = 1,
): number | null {
  if (!Number.isFinite(dAngstrom) || dAngstrom <= 0) return null;
  if (!Number.isFinite(wavelengthAngstrom) || wavelengthAngstrom <= 0) return null;
  if (!Number.isFinite(order) || order < 1) return null;

  const sinTheta = (order * wavelengthAngstrom) / (2.0 * dAngstrom);
  if (sinTheta > 1.0 || sinTheta < -1.0) return null;

  const thetaRad = Math.asin(sinTheta);
  return (2.0 * thetaRad * 180.0) / Math.PI;
}

/**
 * Validates diamond-cubic structure factor selection rules (e.g. for Silicon).
 * - All odd indices (h, k, l): allowed (e.g. 111, 311, 331).
 * - All even indices with (h + k + l) % 4 === 0: allowed (e.g. 220, 400, 422).
 * - Mixed parity or all even with sum = 4n+2: forbidden (e.g. 200, 222, 100, 110).
 */
export function siliconAllowedReflection(h: number, k: number, l: number): boolean {
  if (!Number.isFinite(h) || !Number.isFinite(k) || !Number.isFinite(l)) return false;
  const hAbs = Math.abs(Math.round(h));
  const kAbs = Math.abs(Math.round(k));
  const lAbs = Math.abs(Math.round(l));

  if (hAbs === 0 && kAbs === 0 && lAbs === 0) return false;

  const p0 = hAbs % 2;
  const p1 = kAbs % 2;
  const p2 = lAbs % 2;

  // All odd
  if (p0 === 1 && p1 === 1 && p2 === 1) {
    return true;
  }

  // All even
  if (p0 === 0 && p1 === 0 && p2 === 0) {
    return (hAbs + kAbs + lAbs) % 4 === 0;
  }

  // Mixed parity is forbidden in FCC / diamond cubic
  return false;
}

/**
 * Evaluates the deterministic normalized powder diffraction intensity I(2θ).
 * Sum of calibrated Gaussian peaks on a small constant baseline.
 * Output is clamped to [0, 1.1].
 */
export function samplePowderIntensity(
  twoThetaDeg: number,
  sigmaDeg = XRD_CONSTANTS.peakSigmaDeg,
  baseline = XRD_CONSTANTS.baselineIntensity,
): number {
  if (!Number.isFinite(twoThetaDeg)) return baseline;

  let peakSum = 0;
  const invTwoSigmaSq = 1.0 / (2.0 * sigmaDeg * sigmaDeg);

  for (const peak of SILICON_REFERENCE_PEAKS) {
    const diff = twoThetaDeg - peak.twoThetaDeg;
    // Guard against distant evaluation underflow
    if (Math.abs(diff) < 5.0 * sigmaDeg) {
      const g = Math.exp(-diff * diff * invTwoSigmaSq);
      peakSum += (peak.relativeIntensity / 100.0) * g;
    }
  }

  const raw = baseline + peakSum;
  return Math.max(0, Math.min(1.1, raw));
}

export type XrdScanPhase = "initial" | "scan" | "hold" | "return";

export interface XrdCycleSample {
  timeSeconds: number;
  phase: XrdScanPhase;
  twoThetaDeg: number;
  twoThetaRad: number;
  thetaDeg: number;
  thetaRad: number;
  intensity: number;
  isAcquiring: boolean;
  scanProgress: number; // 0..1 during acquisition scan
  chartMaxRecordedAngleDeg: number; // max 2θ plotted on diffractogram
}

/**
 * Pure state machine evaluating the XRD goniometer scan at arbitrary time.
 * Total period: 16.0s
 * - 0.0s..1.5s: Hold at initial angle 20° (calibration/ready)
 * - 1.5s..12.5s: Smooth forward acquisition sweep 20° -> 82°
 * - 12.5s..14.0s: Hold at completion angle 82° with complete trace
 * - 14.0s..16.0s: Smooth return sweep back to 20°
 */
export function sampleXrdCycle(
  timeSeconds: number,
  totalPeriod = XRD_CONSTANTS.cycleDurationSeconds,
): XrdCycleSample {
  const safeTime = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  const t = ((safeTime % totalPeriod) + totalPeriod) % totalPeriod;

  const minAngle = XRD_CONSTANTS.scanMinTwoThetaDeg;
  const maxAngle = XRD_CONSTANTS.scanMaxTwoThetaDeg;
  const sweepSpan = maxAngle - minAngle;

  let phase: XrdScanPhase = "initial";
  let twoThetaDeg = minAngle;
  let isAcquiring = false;
  let scanProgress = 0;
  let chartMaxRecordedAngleDeg = minAngle;

  if (t < 1.5) {
    // Phase 1: Initial hold / ready
    phase = "initial";
    twoThetaDeg = minAngle;
    isAcquiring = false;
    scanProgress = 0;
    chartMaxRecordedAngleDeg = minAngle;
  } else if (t < 12.5) {
    // Phase 2: Forward acquisition scan (linear continuous angle progression)
    phase = "scan";
    const u = (t - 1.5) / 11.0; // 0..1
    scanProgress = Math.max(0, Math.min(1, u));
    twoThetaDeg = minAngle + sweepSpan * scanProgress;
    isAcquiring = true;
    chartMaxRecordedAngleDeg = twoThetaDeg;
  } else if (t < 14.0) {
    // Phase 3: Hold with complete trace at end of scan
    phase = "hold";
    twoThetaDeg = maxAngle;
    isAcquiring = false;
    scanProgress = 1.0;
    chartMaxRecordedAngleDeg = maxAngle;
  } else {
    // Phase 4: Smooth mechanical return to starting pose (cubic smootherstep)
    phase = "return";
    const v = (t - 14.0) / 2.0; // 0..1
    const clampedV = Math.max(0, Math.min(1, v));
    const smoothV = clampedV * clampedV * (3.0 - 2.0 * clampedV);
    twoThetaDeg = maxAngle - sweepSpan * smoothV;
    isAcquiring = false;
    scanProgress = 1.0 - clampedV;
    chartMaxRecordedAngleDeg = maxAngle;
  }

  const thetaDeg = twoThetaDeg * 0.5;
  const twoThetaRad = (twoThetaDeg * Math.PI) / 180.0;
  const thetaRad = (thetaDeg * Math.PI) / 180.0;
  const intensity = samplePowderIntensity(twoThetaDeg);

  return {
    timeSeconds: t,
    phase,
    twoThetaDeg,
    twoThetaRad,
    thetaDeg,
    thetaRad,
    intensity,
    isAcquiring,
    scanProgress,
    chartMaxRecordedAngleDeg,
  };
}

export interface XrdGeometry {
  samplePivot: THREE.Vector3;
  sourceExitWorld: THREE.Vector3;
  sourceDir: THREE.Vector3; // points along inDir toward P
  detectorEntranceWorld: THREE.Vector3;
  detectorNormalWorld: THREE.Vector3; // points from detector toward P
  sampleNormalWorld: THREE.Vector3;
  samplePlaneAngleRad: number;
  phiOutRad: number;
  glancingIncidentAngleDeg: number;
  glancingDiffractedAngleDeg: number;
  scatteringAngleDeg: number;
}

/**
 * Computes canonical world positions and directional vectors for all apparatus elements.
 */
export function computeXrdGeometry(
  twoThetaDeg: number,
  pivot = new THREE.Vector3(0, 0.05, 0),
  rSource = XRD_CONSTANTS.sourceRadius,
  rDetector = XRD_CONSTANTS.detectorRadius,
  phiInRad = XRD_CONSTANTS.phiInRad,
): XrdGeometry {
  const twoThetaRad = (twoThetaDeg * Math.PI) / 180.0;
  const thetaRad = twoThetaRad * 0.5;

  // Incident direction: from source TOWARD sample P
  const inDir = new THREE.Vector3(Math.cos(phiInRad), Math.sin(phiInRad), 0);

  // Source exit position: P - R_source * inDir (placed upper-left)
  const sourceExitWorld = pivot.clone().sub(inDir.clone().multiplyScalar(rSource));

  // Diffracted ray heading: from sample P TOWARD detector
  const phiOutRad = phiInRad + twoThetaRad;
  const outDir = new THREE.Vector3(Math.cos(phiOutRad), Math.sin(phiOutRad), 0);

  // Detector entrance position: P + R_detector * outDir
  const detectorEntranceWorld = pivot.clone().add(outDir.clone().multiplyScalar(rDetector));

  // Detector entrance normal points back from detector toward P (-outDir)
  const detectorNormalWorld = outDir.clone().negate();

  // Sample plane heading in XY plane: phiIn + theta
  const samplePlaneAngleRad = phiInRad + thetaRad;
  // Sample surface normal (perpendicular to sample plane, tilted upward)
  const sampleNormalWorld = new THREE.Vector3(
    -Math.sin(samplePlaneAngleRad),
    Math.cos(samplePlaneAngleRad),
    0,
  );

  return {
    samplePivot: pivot.clone(),
    sourceExitWorld,
    sourceDir: inDir.clone(),
    detectorEntranceWorld,
    detectorNormalWorld,
    sampleNormalWorld,
    samplePlaneAngleRad,
    phiOutRad,
    glancingIncidentAngleDeg: thetaRad * (180.0 / Math.PI),
    glancingDiffractedAngleDeg: thetaRad * (180.0 / Math.PI),
    scatteringAngleDeg: twoThetaDeg,
  };
}

export type XrdLayoutMode = "desktop" | "tablet" | "mobile";

export function resolveXrdLayoutMode(windowWidth: number): XrdLayoutMode {
  if (windowWidth >= 900) return "desktop";
  if (windowWidth >= 700) return "tablet";
  return "mobile";
}

// ============================================================================
// 2. 3D Scene Implementation (Bragg–Brentano Goniometer)
// ============================================================================

export interface XrdFramingDiagnostics {
  layoutMode: XrdLayoutMode;
  stageAspect: number;
  cameraDistance: number;
  cameraFov: number;
  cameraAzimuthDeg: number;
  isFullyContained: boolean;
  horizontalSpan: number;
  landmarks: {
    sampleCenter: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
    sourceHousing: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
    detectorStart: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
    detectorEnd: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
    goniometerScale: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
    diffractogramPanel: { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number };
  };
  bounds?: {
    minNdcX: number;
    maxNdcX: number;
    minNdcY: number;
    maxNdcY: number;
  };
}

export interface XrdApparatusInvariants {
  samplePivotDrift: number;
  detectorRadiusError: number;
  sourceStationaryError: number;
  incidentRaySlitMiss: number;
  diffractedRaySlitMiss: number;
  thetaTwoThetaRatio: number;
  glancingSymmetryErrorDeg: number;
  currentIntensity: number;
  activePhase: XrdScanPhase;
  currentTwoThetaDeg: number;
  currentThetaDeg: number;
  // Enhanced physical metrics derived directly from 3D scene transforms
  actualSampleNormalWorld?: { x: number; y: number; z: number };
  expectedSampleNormalWorld?: { x: number; y: number; z: number };
  sampleNormalErrorRad?: number;
  actualGlancingIncidentDeg?: number;
  actualGlancingDiffractedDeg?: number;
  detectorToSourceAngleDeg?: number;
  textureUpdateCount?: number;
  actualSourceRadius?: number;
  actualDetectorRadius?: number;
  radiusMismatch?: number;
  cableUpdateCount?: number;
  // Support and enclosure structural metrics
  goniometerSupportErrors?: {
    lowerClampDistance: number;
    midStanchionRailDistance: number;
    midStanchionBaseDistance: number;
    apexStanchionRailDistance: number;
    apexStanchionBaseDistance: number;
  };
  sourceSupportErrors?: {
    baseDistance: number;
    saddleClampDistance: number;
  };
  enclosureClearance?: {
    minXClearance: number;
    maxXClearance: number;
    minYClearance: number;
    maxYClearance: number;
    minZClearance: number;
    maxZClearance: number;
  };
}

export const XRD_CHART_LAYOUT = {
  canvasWidth: 512,
  canvasHeight: 256,
  chartLeft: 52,
  chartRight: 485,
  chartTop: 74,
  chartBottom: 205,
} as const;

// 3D Arc Curve for circular goniometer tracks
class ArcCurve3 extends THREE.Curve<THREE.Vector3> {
  constructor(
    public cx: number,
    public cy: number,
    public cz: number,
    public radius: number,
    public startAngle: number,
    public endAngle: number,
  ) {
    super();
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = this.startAngle + t * (this.endAngle - this.startAngle);
    return optionalTarget.set(
      this.cx + Math.cos(angle) * this.radius,
      this.cy + Math.sin(angle) * this.radius,
      this.cz,
    );
  }
}

/**
 * Procedurally creates a cylindrical strut mesh aligned exactly from p0 to p1.
 */
function createStrutMesh(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  radialSegments = 16,
): THREE.Mesh {
  const dir = p1.clone().sub(p0);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(p0).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

export class SolidStateXrdScene implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Scene Group Hierarchy
  private rootGroup: THREE.Group;
  private lightingGroup: THREE.Group;
  private chassisGroup: THREE.Group;
  private enclosureGroup: THREE.Group;
  private goniometerScaleGroup: THREE.Group;
  private sourceGroup: THREE.Group;
  private samplePivotGroup: THREE.Group;
  private samplePuckMesh!: THREE.Mesh;
  private detectorArmGroup: THREE.Group;
  private detectorHeadGroup: THREE.Group;
  private incidentBeamMesh!: THREE.Mesh;
  private incidentHaloMesh!: THREE.Mesh;
  private diffractedBeamMesh!: THREE.Mesh;
  private diffractedHaloMesh!: THREE.Mesh;
  private beamGlowGroup: THREE.Group;
  private diffractogramGroup: THREE.Group;

  // Materials & Dynamic Textures
  private diffractogramCanvas!: HTMLCanvasElement;
  private diffractogramCtx!: CanvasRenderingContext2D | null;
  private diffractogramTexture!: THREE.CanvasTexture;
  private diffractogramMesh!: THREE.Mesh;
  private incidentBeamMaterial!: THREE.MeshBasicMaterial;
  private incidentHaloMaterial!: THREE.MeshBasicMaterial;
  private diffractedBeamMaterial!: THREE.MeshBasicMaterial;
  private diffractedHaloMaterial!: THREE.MeshBasicMaterial;
  private detectorIndicatorMaterial!: THREE.MeshStandardMaterial;
  private interactionSpotMaterial!: THREE.MeshBasicMaterial;
  private interactionSpotMesh!: THREE.Mesh;

  // Dynamic Signal Cable Harness
  private signalCableMesh!: THREE.Mesh;
  private signalCableGeo!: THREE.BufferGeometry;
  private cableDetGlandLocator!: THREE.Object3D;
  private cableBaseGlandLocator!: THREE.Object3D;

  // Resource Disposal Tracking
  private disposables: Array<{ dispose: () => void }> = [];

  // State & Lifecycles
  private state: CourseVisualState = "loading";
  private animationFrameId: number | null = null;
  private clock: THREE.Clock;
  private totalElapsedSeconds = 0;
  private manualTimestampOverride: number | null = null;
  private currentLayoutMode: XrdLayoutMode = "desktop";
  private isVisible = true;
  private isReducedMotion = false;
  private isDisposed = false;
  private isContextLost = false;

  // Observers & Listeners
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private boundResize = () => this.handleResize();
  private boundVisibilityChange = () => this.handleVisibilityChange();
  private boundReducedMotionChange = (e: MediaQueryListEvent) => this.handleReducedMotionChange(e);
  private boundContextLost = (e: Event) => this.handleContextLost(e);
  private boundContextRestored = () => this.handleContextRestored();
  private boundPointerMove = (e: MouseEvent) => this.handlePointerMove(e);
  private boundPointerLeave = () => this.handlePointerLeave();

  // Pointer Parallax
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerCurrentX = 0;
  private pointerCurrentY = 0;
  private cameraBasePosition = new THREE.Vector3();
  private cameraLookTarget = new THREE.Vector3(0, 0.05, 0);

  // Physical Locators for Invariant Verification
  public sourceSlitLocator!: THREE.Object3D;
  public detectorSlitLocator!: THREE.Object3D;
  public sampleFaceLocator!: THREE.Object3D;
  private initialSourceSlitWorld = new THREE.Vector3();
  private pivotWorld = new THREE.Vector3(0, 0.05, 0);

  // Real Physical Structural Support & Mounting Meshes for Invariant Verification
  public lowerBracketMesh!: THREE.Mesh;
  public lowerCollarMesh!: THREE.Mesh;
  public midSocketMesh!: THREE.Mesh;
  public midCollarMesh!: THREE.Mesh;
  public midStanchionMesh!: THREE.Mesh;
  public midStanchionLen = 0;
  public apexSocketMesh!: THREE.Mesh;
  public apexCollarMesh!: THREE.Mesh;
  public apexStanchionMesh!: THREE.Mesh;
  public apexStanchionLen = 0;
  public crossBraceMesh!: THREE.Mesh;

  public srcBaseFlangeMesh!: THREE.Mesh;
  public srcStanchionMesh!: THREE.Mesh;
  public srcGussetMesh!: THREE.Mesh;
  public srcSaddleMesh!: THREE.Mesh;
  public srcClampBridgeMesh!: THREE.Mesh;

  // Invariant verification reference points & throttling
  private initialSourceExitPos = new THREE.Vector3();
  private lastAppliedSample = sampleXrdCycle(0);
  private lastDrawnAngleDeg = -1;
  private lastDrawnPhase: XrdScanPhase = "initial";
  private lastDrawnMaxRecordedAngleDeg = -1;
  public textureRepaintCount = 0;
  private lastCableAngleDeg = -999;
  private lastCablePhase: XrdScanPhase = "initial";
  public cableUpdateCount = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.clock = new THREE.Clock();

    this.canvas = document.createElement("canvas");
    this.canvas.className = "solid-state-xrd-hero-canvas";
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1.0, 0.1, 100);

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = "solidStateXrdRoot";
    this.scene.add(this.rootGroup);

    this.lightingGroup = new THREE.Group();
    this.chassisGroup = new THREE.Group();
    this.enclosureGroup = new THREE.Group();
    this.enclosureGroup.name = "solidStateXrdEnclosure";
    this.goniometerScaleGroup = new THREE.Group();
    this.sourceGroup = new THREE.Group();
    this.samplePivotGroup = new THREE.Group();
    this.detectorArmGroup = new THREE.Group();
    this.detectorHeadGroup = new THREE.Group();
    this.beamGlowGroup = new THREE.Group();
    this.diffractogramGroup = new THREE.Group();

    this.rootGroup.add(this.lightingGroup);
    this.rootGroup.add(this.chassisGroup);
    this.rootGroup.add(this.enclosureGroup);
    this.rootGroup.add(this.goniometerScaleGroup);
    this.rootGroup.add(this.sourceGroup);
    this.rootGroup.add(this.samplePivotGroup);
    this.rootGroup.add(this.detectorArmGroup);
    this.rootGroup.add(this.beamGlowGroup);
    this.rootGroup.add(this.diffractogramGroup);

    // Pivot is located at P = (0, 0.05, 0)
    this.samplePivotGroup.position.set(0, 0.05, 0);
    this.detectorArmGroup.position.set(0, 0.05, 0);

    // Detector head is child of detector arm
    this.detectorArmGroup.add(this.detectorHeadGroup);
  }

  public async mount(): Promise<void> {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });

      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2.0));

      this.container.appendChild(this.canvas);

      // Hide static SVG fallback once WebGL renderer mounts
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) {
        fallback.hidden = true;
      }

      this.buildLighting();
      this.buildApparatus();
      this.setupDiffractogramTexture();
      this.setupCameraFraming();
      this.setupObserversAndListeners();

      // Check reduced motion
      if (typeof window !== "undefined" && window.matchMedia) {
        this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
        this.isReducedMotion = this.mediaQueryList.matches;
        if (this.mediaQueryList.addEventListener) {
          this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
        }
      }

      // Store initial source position for invariance tests
      this.sourceGroup.updateWorldMatrix(true, true);
      const geom = computeXrdGeometry(20.0);
      this.initialSourceExitPos.copy(geom.sourceExitWorld);

      // Attach test diagnostics hook
      (this.container as HTMLElement & { __solidStateXrdSim?: SolidStateXrdScene }).__solidStateXrdSim = this;

      if (this.isReducedMotion) {
        this.state = "static";
        this.container.setAttribute("data-motion", "static");
        this.container.setAttribute("data-ready", "true");
        // Reduced motion: settle at (111) peak 28.441°
        this.applyPhysicalState(sampleXrdCycle(3.0));
        this.render();
      } else {
        this.state = "running";
        this.container.setAttribute("data-motion", "running");
        this.container.setAttribute("data-ready", "true");
        this.applyPhysicalState(sampleXrdCycle(0));
        this.render();
        this.startAnimationLoop();
      }
    } catch (err) {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      this.container.setAttribute("data-visual-error", err instanceof Error ? err.message : String(err));
      // Re-show fallback if WebGL fails
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) {
        fallback.hidden = false;
      }
      throw err;
    }
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  // ==========================================================================
  // Lighting Architecture
  // ==========================================================================

  private buildLighting(): void {
    // 1. Ambient lighting for base metal visibility (cool luminous graphite)
    const ambientLight = new THREE.AmbientLight(0x22364e, 2.4);
    this.lightingGroup.add(ambientLight);

    // 2. Key light: directional cold light from upper-left (accentuating CNC facets)
    const keyLight = new THREE.DirectionalLight(0xf0f7ff, 3.2);
    keyLight.position.set(-3.5, 4.5, 3.5);
    this.lightingGroup.add(keyLight);

    // 3. Fill light: warm/neutral light from lower-right
    const fillLight = new THREE.DirectionalLight(0x90a8c4, 2.0);
    fillLight.position.set(3.5, 2.0, 2.5);
    this.lightingGroup.add(fillLight);

    // 4. Subtle Ice Cyan Rim light from behind-above to silhouette the goniometer ring
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.2);
    rimLight.position.set(0.0, 3.5, -2.5);
    this.lightingGroup.add(rimLight);
  }

  // ==========================================================================
  // Physical Apparatus Construction (Section 07 & 18)
  // ==========================================================================

  private buildApparatus(): void {
    // Shared Materials (Premium Restrained Metrology Language)
    const chassisMaterial = new THREE.MeshStandardMaterial({
      color: 0x223044,
      roughness: 0.45,
      metalness: 0.35,
    });
    this.disposables.push(chassisMaterial);

    const steelSatinMaterial = new THREE.MeshStandardMaterial({
      color: 0x8298b2,
      roughness: 0.30,
      metalness: 0.45,
    });
    this.disposables.push(steelSatinMaterial);

    const darkAlloyMaterial = new THREE.MeshStandardMaterial({
      color: 0x16202e,
      roughness: 0.55,
      metalness: 0.35,
    });
    this.disposables.push(darkAlloyMaterial);

    const brassAccentMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8caa8,
      roughness: 0.30,
      metalness: 0.65,
    });
    this.disposables.push(brassAccentMaterial);

    const amberIndicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0xdf7a28,
      emissive: 0x8a4510,
      emissiveIntensity: 0.8,
      roughness: 0.4,
    });
    this.disposables.push(amberIndicatorMaterial);

    this.detectorIndicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0x1c2838,
      emissive: 0x56d8f5,
      emissiveIntensity: 0.1,
      roughness: 0.3,
    });
    this.disposables.push(this.detectorIndicatorMaterial);

    // ------------------------------------------------------------------------
    // A. Main CNC Base Platform & Leveling Feet
    // ------------------------------------------------------------------------
    const basePlateGeo = new THREE.BoxGeometry(3.6, 0.14, 1.4);
    this.disposables.push(basePlateGeo);
    const basePlate = new THREE.Mesh(basePlateGeo, chassisMaterial);
    basePlate.position.set(0, -0.92, 0);
    this.chassisGroup.add(basePlate);

    // Chamfered top runner on base
    const runnerGeo = new THREE.BoxGeometry(3.4, 0.04, 1.2);
    this.disposables.push(runnerGeo);
    const runner = new THREE.Mesh(runnerGeo, steelSatinMaterial);
    runner.position.set(0, -0.83, 0);
    this.chassisGroup.add(runner);

    // Leveling feet (4 corners)
    const footGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.08, 16);
    this.disposables.push(footGeo);
    const footPositions = [
      [-1.6, -1.03, 0.55],
      [1.6, -1.03, 0.55],
      [-1.6, -1.03, -0.55],
      [1.6, -1.03, -0.55],
    ];
    for (const [fx, fy, fz] of footPositions) {
      const foot = new THREE.Mesh(footGeo, brassAccentMaterial);
      foot.position.set(fx, fy, fz);
      this.chassisGroup.add(foot);
    }

    // Contact shadow beneath base
    const shadowGeo = new THREE.PlaneGeometry(3.8, 1.6);
    this.disposables.push(shadowGeo);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x040810,
      transparent: true,
      opacity: 0.65,
    });
    this.disposables.push(shadowMat);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.06, 0);
    this.chassisGroup.add(shadowMesh);

    // ------------------------------------------------------------------------
    // B. Goniometer Ring & Calibrated Circular Scale (Radius R = 1.55)
    // ------------------------------------------------------------------------
    // C-shaped heavy goniometer track spanning from -45° to +78°
    const trackArcRadius = XRD_CONSTANTS.detectorRadius;
    const trackTubeRadius = 0.045;
    const arcStartRad = (-45.0 * Math.PI) / 180.0;
    const arcLengthRad = ((78.0 - -45.0) * Math.PI) / 180.0;

    const ringCurve = new ArcCurve3(
      0,
      0.05,
      0,
      trackArcRadius,
      arcStartRad,
      arcStartRad + arcLengthRad,
    );
    const ringTubeGeo = new THREE.TubeGeometry(ringCurve, 48, trackTubeRadius, 12, false);
    this.disposables.push(ringTubeGeo);
    const ringTrackMesh = new THREE.Mesh(ringTubeGeo, steelSatinMaterial);
    ringTrackMesh.position.z = -0.06;
    this.goniometerScaleGroup.add(ringTrackMesh);

    // Secondary concentric inner rail
    const innerRingCurve = new ArcCurve3(
      0,
      0.05,
      0,
      trackArcRadius - 0.10,
      arcStartRad,
      arcStartRad + arcLengthRad,
    );
    const innerTubeGeo = new THREE.TubeGeometry(innerRingCurve, 40, 0.02, 8, false);
    this.disposables.push(innerTubeGeo);
    const innerTrackMesh = new THREE.Mesh(innerTubeGeo, darkAlloyMaterial);
    innerTrackMesh.position.z = -0.06;
    this.goniometerScaleGroup.add(innerTrackMesh);

    // ------------------------------------------------------------------------
    // Triangulated Industrial Support Frame for Goniometer Track
    // ------------------------------------------------------------------------
    // 1. Lower Rail Foundation Clamp (track alpha = -35° anchored to runner top y = -0.81)
    const lowerArcRad = (-35.0 * Math.PI) / 180.0;
    const pTrackLower = new THREE.Vector3(
      trackArcRadius * Math.cos(lowerArcRad),
      0.05 + trackArcRadius * Math.sin(lowerArcRad),
      -0.06,
    ); // (1.270, -0.839, -0.06)

    const lowerBracketGeo = new THREE.BoxGeometry(0.18, 0.12, 0.18);
    this.disposables.push(lowerBracketGeo);
    const lowerBracket = new THREE.Mesh(lowerBracketGeo, chassisMaterial);
    lowerBracket.position.set(1.27, -0.81, -0.06);
    this.goniometerScaleGroup.add(lowerBracket);
    this.lowerBracketMesh = lowerBracket;

    const lowerCollarGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.14, 16);
    this.disposables.push(lowerCollarGeo);
    const lowerCollar = new THREE.Mesh(lowerCollarGeo, steelSatinMaterial);
    lowerCollar.position.copy(pTrackLower);
    lowerCollar.rotation.z = lowerArcRad;
    this.goniometerScaleGroup.add(lowerCollar);
    this.lowerCollarMesh = lowerCollar;

    // 2. Rear Diagonal A-Frame Stanchion (runner socket at (0.55, -0.81, -0.12) to arc at alpha = 42°)
    const midArcRad = (42.0 * Math.PI) / 180.0;
    const pTrackMid = new THREE.Vector3(
      trackArcRadius * Math.cos(midArcRad),
      0.05 + trackArcRadius * Math.sin(midArcRad),
      -0.06,
    ); // (1.152, 1.087, -0.06)
    const pBaseMid = new THREE.Vector3(0.55, -0.81, -0.12);

    const midSocketGeo = new THREE.BoxGeometry(0.18, 0.06, 0.18);
    this.disposables.push(midSocketGeo);
    const midSocket = new THREE.Mesh(midSocketGeo, chassisMaterial);
    midSocket.position.copy(pBaseMid);
    this.goniometerScaleGroup.add(midSocket);
    this.midSocketMesh = midSocket;

    const midCollarGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 16);
    this.disposables.push(midCollarGeo);
    const midCollar = new THREE.Mesh(midCollarGeo, steelSatinMaterial);
    midCollar.position.copy(pTrackMid);
    midCollar.rotation.z = midArcRad;
    this.goniometerScaleGroup.add(midCollar);
    this.midCollarMesh = midCollar;

    const midStanchion = createStrutMesh(
      pBaseMid,
      pTrackMid,
      0.048,
      chassisMaterial,
      this.disposables,
    );
    this.goniometerScaleGroup.add(midStanchion);
    this.midStanchionMesh = midStanchion;
    this.midStanchionLen = pTrackMid.clone().sub(pBaseMid).length();

    // 3. Apex Support Stanchion (runner socket at (0.28, -0.81, -0.12) to arc apex at alpha = 75°)
    // Sits in static reserve zone (alpha >= 48°), far beyond max detector sweep (phi_out <= 47°)
    const apexArcRad = (75.0 * Math.PI) / 180.0;
    const pTrackApex = new THREE.Vector3(
      trackArcRadius * Math.cos(apexArcRad),
      0.05 + trackArcRadius * Math.sin(apexArcRad),
      -0.06,
    ); // (0.401, 1.547, -0.06)
    const pBaseApex = new THREE.Vector3(0.28, -0.81, -0.12);

    const apexSocketGeo = new THREE.BoxGeometry(0.16, 0.06, 0.16);
    this.disposables.push(apexSocketGeo);
    const apexSocket = new THREE.Mesh(apexSocketGeo, chassisMaterial);
    apexSocket.position.copy(pBaseApex);
    this.goniometerScaleGroup.add(apexSocket);
    this.apexSocketMesh = apexSocket;

    const apexCollarGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 16);
    this.disposables.push(apexCollarGeo);
    const apexCollar = new THREE.Mesh(apexCollarGeo, steelSatinMaterial);
    apexCollar.position.copy(pTrackApex);
    apexCollar.rotation.z = apexArcRad;
    this.goniometerScaleGroup.add(apexCollar);
    this.apexCollarMesh = apexCollar;

    const apexStanchion = createStrutMesh(
      pBaseApex,
      pTrackApex,
      0.042,
      chassisMaterial,
      this.disposables,
    );
    this.goniometerScaleGroup.add(apexStanchion);
    this.apexStanchionMesh = apexStanchion;
    this.apexStanchionLen = pTrackApex.clone().sub(pBaseApex).length();

    // 4. Horizontal Cross-Brace Tie Rod connecting mid and apex stanchions at y = 0.35
    const tMid = (0.35 - pBaseMid.y) / (pTrackMid.y - pBaseMid.y);
    const pCrossMid = pBaseMid.clone().lerp(pTrackMid, tMid);
    const tApex = (0.35 - pBaseApex.y) / (pTrackApex.y - pBaseApex.y);
    const pCrossApex = pBaseApex.clone().lerp(pTrackApex, tApex);

    const crossBrace = createStrutMesh(
      pCrossApex,
      pCrossMid,
      0.024,
      darkAlloyMaterial,
      this.disposables,
    );
    this.goniometerScaleGroup.add(crossBrace);
    this.crossBraceMesh = crossBrace;

    // Calibrated graduation tick marks along the ring (every 5° and 10°)
    const majorTickGeo = new THREE.BoxGeometry(0.07, 0.015, 0.02);
    const minorTickGeo = new THREE.BoxGeometry(0.04, 0.008, 0.015);
    this.disposables.push(majorTickGeo, minorTickGeo);

    for (let deg = -40; deg <= 75; deg += 5) {
      const isMajor = deg % 10 === 0;
      const tick = new THREE.Mesh(isMajor ? majorTickGeo : minorTickGeo, brassAccentMaterial);
      const rad = (deg * Math.PI) / 180.0;
      const rTick = trackArcRadius + (isMajor ? 0.05 : 0.035);
      tick.position.set(
        Math.cos(rad) * rTick,
        0.05 + Math.sin(rad) * rTick,
        -0.03,
      );
      tick.rotation.z = rad;
      this.goniometerScaleGroup.add(tick);
    }

    // ------------------------------------------------------------------------
    // C. X-Ray Tube Assembly & Primary Collimator (Fixed, Upper-Left)
    // ------------------------------------------------------------------------
    // Incident propagation heading is φ_in = -35° from source to P.
    // Source sits at P - R_source * inDir = (-1.27, 0.94, 0).
    const geom20 = computeXrdGeometry(20.0);
    const srcCenter = geom20.sourceExitWorld.clone().addScaledVector(geom20.sourceDir, -0.32);

    // Tube cylindrical body
    const tubeBodyGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.68, 20);
    this.disposables.push(tubeBodyGeo);
    const tubeBody = new THREE.Mesh(tubeBodyGeo, chassisMaterial);
    tubeBody.position.copy(srcCenter);
    // Align cylinder axis along incident ray direction
    tubeBody.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), geom20.sourceDir);
    this.sourceGroup.add(tubeBody);

    // Cooling fins on tube body
    const finGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20);
    this.disposables.push(finGeo);
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(finGeo, steelSatinMaterial);
      fin.position.copy(srcCenter).addScaledVector(geom20.sourceDir, i * 0.09);
      fin.quaternion.copy(tubeBody.quaternion);
      this.sourceGroup.add(fin);
    }

    // Rear endcap with high-voltage cable gland
    const endcapGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.08, 16);
    this.disposables.push(endcapGeo);
    const endcap = new THREE.Mesh(endcapGeo, brassAccentMaterial);
    endcap.position.copy(srcCenter).addScaledVector(geom20.sourceDir, -0.36);
    endcap.quaternion.copy(tubeBody.quaternion);
    this.sourceGroup.add(endcap);

    // Amber status indicator light on top of tube housing
    const indicatorGeo = new THREE.SphereGeometry(0.04, 12, 12);
    this.disposables.push(indicatorGeo);
    const amberLight = new THREE.Mesh(indicatorGeo, amberIndicatorMaterial);
    amberLight.position.copy(srcCenter).add(new THREE.Vector3(0, 0.22, 0.08));
    this.sourceGroup.add(amberLight);

    // Collimator snout extending toward P with front optical slit
    const snoutGeo = new THREE.CylinderGeometry(0.085, 0.12, 0.32, 16);
    this.disposables.push(snoutGeo);
    const snout = new THREE.Mesh(snoutGeo, steelSatinMaterial);
    snout.position.copy(srcCenter).addScaledVector(geom20.sourceDir, 0.40);
    snout.quaternion.copy(tubeBody.quaternion);
    this.sourceGroup.add(snout);

    // Primary Soller slit aperture face (dark opening)
    const slitFaceGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16);
    this.disposables.push(slitFaceGeo);
    const slitFace = new THREE.Mesh(slitFaceGeo, darkAlloyMaterial);
    slitFace.position.copy(geom20.sourceExitWorld);
    slitFace.quaternion.copy(tubeBody.quaternion);
    this.sourceGroup.add(slitFace);

    // Physical source slit locator for invariant measurements
    this.sourceSlitLocator = new THREE.Object3D();
    this.sourceSlitLocator.name = "sourceSlitLocator";
    this.sourceSlitLocator.position.copy(geom20.sourceExitWorld);
    this.sourceGroup.add(this.sourceSlitLocator);
    this.initialSourceSlitWorld.copy(geom20.sourceExitWorld);
    this.initialSourceExitPos.copy(geom20.sourceExitWorld);

    // ------------------------------------------------------------------------
    // Rigid Grounded Structural Stanchion for X-Ray Tube Assembly
    // ------------------------------------------------------------------------
    // Anchors runner socket at (-1.45, -0.81, -0.12) up to tube saddle clamp at (-1.45, 1.02, -0.12)
    const pSourceBase = new THREE.Vector3(-1.45, -0.81, -0.12);

    // Base mounting socket flange
    const srcBaseFlangeGeo = new THREE.BoxGeometry(0.24, 0.06, 0.22);
    this.disposables.push(srcBaseFlangeGeo);
    const srcBaseFlange = new THREE.Mesh(srcBaseFlangeGeo, chassisMaterial);
    srcBaseFlange.position.set(-1.45, -0.78, -0.12);
    this.sourceGroup.add(srcBaseFlange);
    this.srcBaseFlangeMesh = srcBaseFlange;

    // Vertical structural upright column (Height = 1.83, centered at y = 0.105)
    const srcStanchionGeo = new THREE.BoxGeometry(0.12, 1.83, 0.12);
    this.disposables.push(srcStanchionGeo);
    const srcStanchion = new THREE.Mesh(srcStanchionGeo, chassisMaterial);
    srcStanchion.position.set(-1.45, 0.105, -0.12);
    this.sourceGroup.add(srcStanchion);
    this.srcStanchionMesh = srcStanchion;

    // Diagonal reinforcing gusset bracket from runner socket (-1.15, -0.81, -0.12) to column
    const pGussetBase = new THREE.Vector3(-1.15, -0.81, -0.12);
    const pGussetCol = new THREE.Vector3(-1.45, -0.20, -0.12);
    const srcGusset = createStrutMesh(
      pGussetBase,
      pGussetCol,
      0.032,
      darkAlloyMaterial,
      this.disposables,
    );
    this.sourceGroup.add(srcGusset);
    this.srcGussetMesh = srcGusset;

    // Machined tube saddle clamp securely encircling rear tube housing
    const saddleGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.14, 20);
    this.disposables.push(saddleGeo);
    const saddle = new THREE.Mesh(saddleGeo, darkAlloyMaterial);
    saddle.position.set(-1.45, 1.02, 0);
    saddle.quaternion.copy(tubeBody.quaternion);
    this.sourceGroup.add(saddle);
    this.srcSaddleMesh = saddle;

    // Connector strut between column top and saddle clamp
    const clampBridgeGeo = new THREE.BoxGeometry(0.10, 0.10, 0.14);
    this.disposables.push(clampBridgeGeo);
    const clampBridge = new THREE.Mesh(clampBridgeGeo, chassisMaterial);
    clampBridge.position.set(-1.45, 1.02, -0.07);
    this.sourceGroup.add(clampBridge);
    this.srcClampBridgeMesh = clampBridge;

    // ------------------------------------------------------------------------
    // D. Specimen Goniometer & Powder Holder (Rotating about P = (0, 0.05, 0))
    // ------------------------------------------------------------------------
    // Heavy central pivot bearing column from base up to P
    const centerColGeo = new THREE.CylinderGeometry(0.16, 0.20, 0.88, 20);
    this.disposables.push(centerColGeo);
    const centerCol = new THREE.Mesh(centerColGeo, chassisMaterial);
    centerCol.position.set(0, -0.42, 0);
    this.chassisGroup.add(centerCol);

    // Fixed chassis cable gland collar (stationary anchor for detector cable harness)
    const baseGlandGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12);
    this.disposables.push(baseGlandGeo);
    const baseGlandMesh = new THREE.Mesh(baseGlandGeo, steelSatinMaterial);
    baseGlandMesh.position.set(0.22, -0.42, -0.10);
    this.chassisGroup.add(baseGlandMesh);

    this.cableBaseGlandLocator = new THREE.Object3D();
    this.cableBaseGlandLocator.name = "cableBaseGlandLocator";
    this.cableBaseGlandLocator.position.set(0.22, -0.42, -0.10);
    this.chassisGroup.add(this.cableBaseGlandLocator);

    // Rotary stage hub collar at P (rotates with samplePivotGroup around Z)
    const hubGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.07, 24);
    this.disposables.push(hubGeo);
    const hub = new THREE.Mesh(hubGeo, darkAlloyMaterial);
    hub.position.set(0, -0.055, 0);
    this.samplePivotGroup.add(hub);

    // Machined specimen slide carrier stage (local XZ plane, normal local +Y)
    const slideGeo = new THREE.BoxGeometry(0.34, 0.022, 0.24);
    this.disposables.push(slideGeo);
    const slideMat = new THREE.MeshStandardMaterial({
      color: 0x2d3a4d,
      roughness: 0.40,
      metalness: 0.50,
    });
    this.disposables.push(slideMat);
    const slideMesh = new THREE.Mesh(slideGeo, slideMat);
    slideMesh.position.set(0, -0.016, 0);
    this.samplePivotGroup.add(slideMesh);

    // Specimen mounting rim cup
    const puckRimGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.022, 32);
    this.disposables.push(puckRimGeo);
    const puckRim = new THREE.Mesh(puckRimGeo, steelSatinMaterial);
    puckRim.position.set(0, -0.011, 0);
    this.samplePivotGroup.add(puckRim);

    // Specimen powder disk (tactile pressed silicon powder bed)
    // The top flat face is situated precisely at local y = 0.000 (the ray intercept P).
    // Cylinder axis is local +Y, so surface normal is (0, 1, 0).
    const powderGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.020, 32);
    this.disposables.push(powderGeo);
    const powderMat = new THREE.MeshStandardMaterial({
      color: 0x8a9eb4,
      roughness: 0.80,
      metalness: 0.14,
    });
    this.disposables.push(powderMat);
    this.samplePuckMesh = new THREE.Mesh(powderGeo, powderMat);
    this.samplePuckMesh.position.set(0, -0.010, 0);
    this.samplePivotGroup.add(this.samplePuckMesh);

    // Golden orientation datum notch on specimen holder rim
    const notchGeo = new THREE.BoxGeometry(0.04, 0.006, 0.012);
    this.disposables.push(notchGeo);
    const notch = new THREE.Mesh(notchGeo, brassAccentMaterial);
    notch.position.set(0.16, 0, 0);
    this.samplePivotGroup.add(notch);

    // Local diffraction interaction spot on powder surface (glows at Bragg peaks)
    const spotGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.002, 16);
    this.disposables.push(spotGeo);
    this.interactionSpotMaterial = new THREE.MeshBasicMaterial({
      color: 0x56d8f5,
      transparent: true,
      opacity: 0.05,
    });
    this.disposables.push(this.interactionSpotMaterial);
    this.interactionSpotMesh = new THREE.Mesh(spotGeo, this.interactionSpotMaterial);
    this.interactionSpotMesh.position.set(0, 0.001, 0);
    this.samplePivotGroup.add(this.interactionSpotMesh);

    // Physical sample surface locator (local origin P = (0,0,0), normal = (0,1,0))
    this.sampleFaceLocator = new THREE.Object3D();
    this.sampleFaceLocator.name = "sampleFaceLocator";
    this.sampleFaceLocator.position.set(0, 0, 0);
    this.samplePivotGroup.add(this.sampleFaceLocator);

    // ------------------------------------------------------------------------
    // E. Detector Arm & Instrument Head Assembly (Sweeping 2θ around P)
    // ------------------------------------------------------------------------
    // Physical arm is mounted behind the diffraction plane in -Z (z = -0.14)
    // leaving the optical diffracted ray along +X at Z = 0 completely unoccluded.
    const armLength = XRD_CONSTANTS.detectorRadius; // 1.55
    const armBeamGeo = new THREE.BoxGeometry(armLength - 0.12, 0.055, 0.07);
    this.disposables.push(armBeamGeo);
    const armBeam = new THREE.Mesh(armBeamGeo, steelSatinMaterial);
    armBeam.position.set(armLength * 0.5 + 0.04, -0.025, -0.14);
    this.detectorArmGroup.add(armBeam);

    // Rigid structural inner bracket connecting pivot bearing to offset arm
    const innerBracketGeo = new THREE.BoxGeometry(0.08, 0.045, 0.16);
    this.disposables.push(innerBracketGeo);
    const innerBracket = new THREE.Mesh(innerBracketGeo, darkAlloyMaterial);
    innerBracket.position.set(0.18, -0.035, -0.07);
    this.detectorArmGroup.add(innerBracket);

    // Rigid structural outer bracket connecting offset arm to detector head
    const outerBracketGeo = new THREE.BoxGeometry(0.12, 0.05, 0.16);
    this.disposables.push(outerBracketGeo);
    const outerBracket = new THREE.Mesh(outerBracketGeo, steelSatinMaterial);
    outerBracket.position.set(1.53, -0.02, -0.07);
    this.detectorArmGroup.add(outerBracket);

    // Counterweight block on opposite side (-X local axis, offset in -Z)
    const counterweightGeo = new THREE.BoxGeometry(0.36, 0.10, 0.10);
    this.disposables.push(counterweightGeo);
    const counterweight = new THREE.Mesh(counterweightGeo, darkAlloyMaterial);
    counterweight.position.set(-0.30, -0.02, -0.14);
    this.detectorArmGroup.add(counterweight);

    // Counterweight mounting strut connecting to pivot
    const cwStrutGeo = new THREE.BoxGeometry(0.08, 0.05, 0.16);
    this.disposables.push(cwStrutGeo);
    const cwStrut = new THREE.Mesh(cwStrutGeo, darkAlloyMaterial);
    cwStrut.position.set(-0.16, -0.02, -0.07);
    this.detectorArmGroup.add(cwStrut);

    // Detector head instrument housing (mounted at x = R + 0.04 = 1.59, so receiving slit at x = -0.04 sits at R = 1.55)
    this.detectorHeadGroup.position.set(armLength + 0.04, 0, 0);

    const detBoxGeo = new THREE.BoxGeometry(0.14, 0.15, 0.13);
    this.disposables.push(detBoxGeo);
    const detBox = new THREE.Mesh(detBoxGeo, chassisMaterial);
    detBox.position.set(0.07, 0, 0);
    this.detectorHeadGroup.add(detBox);

    // Beveled collar around detector front
    const detCollarGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.07, 18);
    this.disposables.push(detCollarGeo);
    const detCollar = new THREE.Mesh(detCollarGeo, steelSatinMaterial);
    detCollar.rotation.z = Math.PI / 2;
    detCollar.position.set(0.00, 0, 0);
    this.detectorHeadGroup.add(detCollar);

    // Receiving Soller slit entrance aperture (aperture face points inward toward P at local x = -0.04)
    const recSlitGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16);
    this.disposables.push(recSlitGeo);
    const recSlit = new THREE.Mesh(recSlitGeo, darkAlloyMaterial);
    recSlit.rotation.z = Math.PI / 2;
    recSlit.position.set(-0.04, 0, 0);
    this.detectorHeadGroup.add(recSlit);

    // Physical detector slit locator (at receiving aperture face, distance R_detector = 1.55 from P)
    this.detectorSlitLocator = new THREE.Object3D();
    this.detectorSlitLocator.name = "detectorSlitLocator";
    this.detectorSlitLocator.position.set(-0.04, 0, 0);
    this.detectorHeadGroup.add(this.detectorSlitLocator);

    // Local peak count indicator ring on detector head
    const detRingGeo = new THREE.TorusGeometry(0.075, 0.012, 12, 24);
    this.disposables.push(detRingGeo);
    const detIndicatorRing = new THREE.Mesh(detRingGeo, this.detectorIndicatorMaterial);
    detIndicatorRing.rotation.y = Math.PI / 2;
    detIndicatorRing.position.set(0.04, 0, 0);
    this.detectorHeadGroup.add(detIndicatorRing);

    // Detector cable gland port on moving head
    const detGlandGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12);
    this.disposables.push(detGlandGeo);
    const detGlandMesh = new THREE.Mesh(detGlandGeo, steelSatinMaterial);
    detGlandMesh.position.set(0.09, -0.07, -0.04);
    this.detectorHeadGroup.add(detGlandMesh);

    this.cableDetGlandLocator = new THREE.Object3D();
    this.cableDetGlandLocator.name = "cableDetGlandLocator";
    this.cableDetGlandLocator.position.set(0.09, -0.07, -0.04);
    this.detectorHeadGroup.add(this.cableDetGlandLocator);

    // Initialize the physical dynamic signal cable harness
    this.initDynamicCable(darkAlloyMaterial);

    // ------------------------------------------------------------------------
    // F. Schematic X-Ray Beam Guides (Incident & Diffracted)
    // ------------------------------------------------------------------------
    // 1. Fixed Incident Beam: from source slit exit to sample surface at P
    const incDist = geom20.sourceExitWorld.distanceTo(geom20.samplePivot);
    const incBeamGeo = new THREE.CylinderGeometry(0.009, 0.009, incDist, 16);
    this.disposables.push(incBeamGeo);
    this.incidentBeamMaterial = new THREE.MeshBasicMaterial({
      color: 0x82d8ff,
      transparent: true,
      opacity: 0.36,
    });
    this.disposables.push(this.incidentBeamMaterial);

    this.incidentBeamMesh = new THREE.Mesh(incBeamGeo, this.incidentBeamMaterial);
    this.incidentBeamMesh.position
      .copy(geom20.sourceExitWorld)
      .add(geom20.samplePivot)
      .multiplyScalar(0.5);
    this.incidentBeamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), geom20.sourceDir);
    this.beamGlowGroup.add(this.incidentBeamMesh);

    // Soft outer halo for incident beam
    const incHaloGeo = new THREE.CylinderGeometry(0.022, 0.022, incDist, 16);
    this.disposables.push(incHaloGeo);
    this.incidentHaloMaterial = new THREE.MeshBasicMaterial({
      color: 0x56d8f5,
      transparent: true,
      opacity: 0.08,
    });
    this.disposables.push(this.incidentHaloMaterial);
    this.incidentHaloMesh = new THREE.Mesh(incHaloGeo, this.incidentHaloMaterial);
    this.incidentHaloMesh.position.copy(this.incidentBeamMesh.position);
    this.incidentHaloMesh.quaternion.copy(this.incidentBeamMesh.quaternion);
    this.beamGlowGroup.add(this.incidentHaloMesh);

    // 2. Dynamic Diffracted Beam: from sample surface at P to receiving slit aperture
    // Exactly spans distance from P (x=0) to detector entrance (x = R_detector = 1.55)
    const diffDist = XRD_CONSTANTS.detectorRadius;
    const diffBeamGeo = new THREE.CylinderGeometry(0.010, 0.010, diffDist, 16);
    this.disposables.push(diffBeamGeo);
    this.diffractedBeamMaterial = new THREE.MeshBasicMaterial({
      color: 0xb3a9ff,
      transparent: true,
      opacity: 0.10,
    });
    this.disposables.push(this.diffractedBeamMaterial);

    this.diffractedBeamMesh = new THREE.Mesh(diffBeamGeo, this.diffractedBeamMaterial);
    this.diffractedBeamMesh.position.set(diffDist * 0.5, 0, 0);
    this.diffractedBeamMesh.rotation.z = -Math.PI / 2;
    this.detectorArmGroup.add(this.diffractedBeamMesh);

    // Soft outer halo for diffracted beam
    const diffHaloGeo = new THREE.CylinderGeometry(0.024, 0.024, diffDist, 16);
    this.disposables.push(diffHaloGeo);
    this.diffractedHaloMaterial = new THREE.MeshBasicMaterial({
      color: 0xb3a9ff,
      transparent: true,
      opacity: 0.03,
    });
    this.disposables.push(this.diffractedHaloMaterial);
    this.diffractedHaloMesh = new THREE.Mesh(diffHaloGeo, this.diffractedHaloMaterial);
    this.diffractedHaloMesh.position.set(diffDist * 0.5, 0, 0);
    this.diffractedHaloMesh.rotation.z = -Math.PI / 2;
    this.detectorArmGroup.add(this.diffractedHaloMesh);

    // Build external radiation-shielded educational cabinet enclosure
    this.buildEnclosure(
      chassisMaterial,
      steelSatinMaterial,
      darkAlloyMaterial,
      brassAccentMaterial,
      amberIndicatorMaterial,
    );
  }

  // ==========================================================================
  // Dynamic Signal Cable Harness (Section 11)
  // ==========================================================================

  private initDynamicCable(darkAlloyMaterial: THREE.Material): void {
    const numSegments = 20;
    const numRadial = 6;
    const vertexCount = (numSegments + 1) * (numRadial + 1);
    const posArray = new Float32Array(vertexCount * 3);
    const normArray = new Float32Array(vertexCount * 3);
    const indexArray = new Uint16Array(numSegments * numRadial * 6);

    let idx = 0;
    for (let i = 0; i < numSegments; i++) {
      for (let j = 0; j < numRadial; j++) {
        const a = i * (numRadial + 1) + j;
        const b = (i + 1) * (numRadial + 1) + j;
        const c = (i + 1) * (numRadial + 1) + (j + 1);
        const d = i * (numRadial + 1) + (j + 1);

        indexArray[idx++] = a;
        indexArray[idx++] = b;
        indexArray[idx++] = d;

        indexArray[idx++] = b;
        indexArray[idx++] = c;
        indexArray[idx++] = d;
      }
    }

    this.signalCableGeo = new THREE.BufferGeometry();
    this.signalCableGeo.setAttribute("position", new THREE.BufferAttribute(posArray, 3));
    this.signalCableGeo.setAttribute("normal", new THREE.BufferAttribute(normArray, 3));
    this.signalCableGeo.setIndex(new THREE.BufferAttribute(indexArray, 1));
    this.disposables.push(this.signalCableGeo);

    this.signalCableMesh = new THREE.Mesh(this.signalCableGeo, darkAlloyMaterial);
    this.signalCableMesh.name = "detectorSignalCable";
    this.rootGroup.add(this.signalCableMesh);
  }

  private buildEnclosure(
    chassisMaterial: THREE.Material,
    steelSatinMaterial: THREE.Material,
    darkAlloyMaterial: THREE.Material,
    brassAccentMaterial: THREE.Material,
    amberIndicatorMaterial: THREE.Material,
  ): void {
    // Cabinet enclosure bounds derived from shared XRD_CABINET_BOUNDS constant
    const b = XRD_CABINET_BOUNDS;
    const xMin = b.xMin;
    const xMax = b.xMax;
    const yMin = b.yMin;
    const yMax = b.yMax;
    const zMin = b.zMin;
    const zMax = b.zMax;
    const w = b.width;
    const h = b.height;
    const d = b.depth;

    const frameMat = chassisMaterial;
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x111722,
      roughness: 0.65,
      metalness: 0.40,
      side: THREE.DoubleSide,
    });
    this.disposables.push(panelMat);

    // 1. Extruded Structural Frame (12 border rails)
    const railThick = 0.04;
    const horizXGeo = new THREE.BoxGeometry(w, railThick, railThick);
    const horizZGeo = new THREE.BoxGeometry(railThick, railThick, d);
    const vertYGeo = new THREE.BoxGeometry(railThick, h, railThick);
    this.disposables.push(horizXGeo, horizZGeo, vertYGeo);

    // 4 vertical posts
    const postCoords: [number, number][] = [
      [xMin, zMin],
      [xMax, zMin],
      [xMin, zMax],
      [xMax, zMax],
    ];
    for (const [px, pz] of postCoords) {
      const post = new THREE.Mesh(vertYGeo, frameMat);
      post.position.set(px, (yMin + yMax) * 0.5, pz);
      this.enclosureGroup.add(post);
    }

    // 4 horizontal X rails (bottom front/back, top front/back)
    const xRailCoords: [number, number][] = [
      [yMin, zMin],
      [yMin, zMax],
      [yMax, zMin],
      [yMax, zMax],
    ];
    for (const [ry, rz] of xRailCoords) {
      const rail = new THREE.Mesh(horizXGeo, frameMat);
      rail.position.set(0, ry, rz);
      this.enclosureGroup.add(rail);
    }

    // 4 horizontal Z rails (bottom left/right, top left/right)
    const zRailCoords: [number, number][] = [
      [xMin, yMin],
      [xMax, yMin],
      [xMin, yMax],
      [xMax, yMax],
    ];
    for (const [rx, ry] of zRailCoords) {
      const rail = new THREE.Mesh(horizZGeo, frameMat);
      rail.position.set(rx, ry, 0);
      this.enclosureGroup.add(rail);
    }

    // 2. Solid Opaque Panels (Rear, Left, Right, Roof)
    // Rear panel
    const rearPanelGeo = new THREE.PlaneGeometry(w - 0.02, h - 0.02);
    this.disposables.push(rearPanelGeo);
    const rearPanel = new THREE.Mesh(rearPanelGeo, panelMat);
    rearPanel.position.set(0, (yMin + yMax) * 0.5, zMin + 0.005);
    this.enclosureGroup.add(rearPanel);

    // Left side panel
    const sidePanelGeo = new THREE.PlaneGeometry(d - 0.02, h - 0.02);
    this.disposables.push(sidePanelGeo);
    const leftPanel = new THREE.Mesh(sidePanelGeo, panelMat);
    leftPanel.position.set(xMin + 0.005, (yMin + yMax) * 0.5, 0);
    leftPanel.rotation.y = Math.PI / 2;
    this.enclosureGroup.add(leftPanel);

    // Right side panel
    const rightPanel = new THREE.Mesh(sidePanelGeo, panelMat);
    rightPanel.position.set(xMax - 0.005, (yMin + yMax) * 0.5, 0);
    rightPanel.rotation.y = -Math.PI / 2;
    this.enclosureGroup.add(rightPanel);

    // Roof panel
    const roofPanelGeo = new THREE.PlaneGeometry(w - 0.02, d - 0.02);
    this.disposables.push(roofPanelGeo);
    const roofPanel = new THREE.Mesh(roofPanelGeo, panelMat);
    roofPanel.position.set(0, yMax - 0.005, 0);
    roofPanel.rotation.x = Math.PI / 2;
    this.enclosureGroup.add(roofPanel);

    // 3. Front Lower Equipment Fascia (y = -0.83 to -0.16)
    const fasciaH = 0.67;
    const fasciaY = yMin + fasciaH * 0.5; // -0.495
    const fasciaGeo = new THREE.PlaneGeometry(w - 0.02, fasciaH);
    this.disposables.push(fasciaGeo);
    const fasciaMat = new THREE.MeshStandardMaterial({
      color: 0x141c28,
      roughness: 0.55,
      metalness: 0.45,
      side: THREE.DoubleSide,
    });
    this.disposables.push(fasciaMat);
    const fascia = new THREE.Mesh(fasciaGeo, fasciaMat);
    fascia.position.set(0, fasciaY, zMax - 0.005);
    this.enclosureGroup.add(fascia);

    // Fascia dividing horizontal trim rail
    const trimGeo = new THREE.BoxGeometry(w, 0.03, 0.03);
    this.disposables.push(trimGeo);
    const trim = new THREE.Mesh(trimGeo, steelSatinMaterial);
    trim.position.set(0, -0.16, zMax);
    this.enclosureGroup.add(trim);

    // 4. Large Front Observation Window with Lead-Glass styling (y = -0.16 to 1.77, z = +0.70)
    const windowH = yMax - 0.04 - (-0.16); // 1.93
    const windowY = -0.16 + windowH * 0.5; // 0.805
    const windowW = w - 0.16; // 3.56

    // Lead glass material: light smoked tinted lead glass with depthWrite=false
    const leadGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x182c40,
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.90,
      thickness: 0.04,
      transparent: true,
      opacity: 0.18,
      depthWrite: false, // Prevents sorting occlusion artifacts
      side: THREE.DoubleSide,
    });
    this.disposables.push(leadGlassMat);

    const windowGeo = new THREE.PlaneGeometry(windowW, windowH);
    this.disposables.push(windowGeo);
    const windowMesh = new THREE.Mesh(windowGeo, leadGlassMat);
    windowMesh.position.set(0, windowY, zMax - 0.015);
    this.enclosureGroup.add(windowMesh);

    // Beveled frame around observation window opening
    const windowFrameMat = darkAlloyMaterial;
    const fTopGeo = new THREE.BoxGeometry(windowW + 0.04, 0.03, 0.02);
    const fSideGeo = new THREE.BoxGeometry(0.03, windowH + 0.04, 0.02);
    this.disposables.push(fTopGeo, fSideGeo);

    const fTop = new THREE.Mesh(fTopGeo, windowFrameMat);
    fTop.position.set(0, windowY + windowH * 0.5, zMax);
    this.enclosureGroup.add(fTop);

    const fLeft = new THREE.Mesh(fSideGeo, windowFrameMat);
    fLeft.position.set(-windowW * 0.5 - 0.015, windowY, zMax);
    this.enclosureGroup.add(fLeft);

    const fRight = new THREE.Mesh(fSideGeo, windowFrameMat);
    fRight.position.set(windowW * 0.5 + 0.015, windowY, zMax);
    this.enclosureGroup.add(fRight);

    // 5. Radiation Safety Notice Placard on upper left window frame
    const placardGeo = new THREE.BoxGeometry(0.38, 0.08, 0.015);
    this.disposables.push(placardGeo);
    const placardMat = new THREE.MeshStandardMaterial({
      color: 0x1c2838,
      roughness: 0.3,
      metalness: 0.7,
    });
    this.disposables.push(placardMat);
    const placard = new THREE.Mesh(placardGeo, placardMat);
    placard.position.set(-1.42, 1.62, zMax + 0.005);
    this.enclosureGroup.add(placard);

    // 6. Amber Safety Warning Beacon on cabinet roof front corner
    const beaconBaseGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.04, 16);
    const beaconLensGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.06, 16);
    this.disposables.push(beaconBaseGeo, beaconLensGeo);

    const beaconBase = new THREE.Mesh(beaconBaseGeo, chassisMaterial);
    beaconBase.position.set(-1.68, yMax + 0.02, zMax - 0.12);
    this.enclosureGroup.add(beaconBase);

    const beaconLens = new THREE.Mesh(beaconLensGeo, amberIndicatorMaterial);
    beaconLens.position.set(-1.68, yMax + 0.07, zMax - 0.12);
    this.enclosureGroup.add(beaconLens);
  }

  private updateDynamicCable(): void {
    if (!this.signalCableGeo || !this.cableDetGlandLocator || !this.cableBaseGlandLocator) return;
    this.cableUpdateCount++;

    this.scene.updateMatrixWorld(true);

    const p0 = new THREE.Vector3();
    this.cableDetGlandLocator.getWorldPosition(p0);
    const p3 = new THREE.Vector3();
    this.cableBaseGlandLocator.getWorldPosition(p3);

    // Tangent at moving detector gland (points downward and slightly back)
    const detQuat = new THREE.Quaternion();
    this.detectorHeadGroup.getWorldQuaternion(detQuat);
    const t0 = new THREE.Vector3(0, -0.42, -0.06).applyQuaternion(detQuat);

    // Tangent at stationary base gland (points upward and outward)
    const t3 = new THREE.Vector3(0.08, 0.38, 0.02);

    const p1 = p0.clone().add(t0);
    const p2 = p3.clone().add(t3);

    const numSegments = 20;
    const numRadial = 6;
    const radius = 0.016;
    const posAttr = this.signalCableGeo.attributes.position as THREE.BufferAttribute;
    const normAttr = this.signalCableGeo.attributes.normal as THREE.BufferAttribute;
    const posArray = posAttr.array as Float32Array;
    const normArray = normAttr.array as Float32Array;

    let vIdx = 0;
    const upRef = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i <= numSegments; i++) {
      const u = i / numSegments;
      const uInv = 1.0 - u;

      // Cubic Bezier evaluation
      const cX =
        uInv * uInv * uInv * p0.x +
        3 * uInv * uInv * u * p1.x +
        3 * uInv * u * u * p2.x +
        u * u * u * p3.x;
      const cY =
        uInv * uInv * uInv * p0.y +
        3 * uInv * uInv * u * p1.y +
        3 * uInv * u * u * p2.y +
        u * u * u * p3.y;
      const cZ =
        uInv * uInv * uInv * p0.z +
        3 * uInv * uInv * u * p1.z +
        3 * uInv * u * u * p2.z +
        u * u * u * p3.z;

      // Derivative (tangent)
      const dX =
        -3 * uInv * uInv * p0.x +
        (3 * uInv * uInv - 6 * uInv * u) * p1.x +
        (6 * uInv * u - 3 * u * u) * p2.x +
        3 * u * u * p3.x;
      const dY =
        -3 * uInv * uInv * p0.y +
        (3 * uInv * uInv - 6 * uInv * u) * p1.y +
        (6 * uInv * u - 3 * u * u) * p2.y +
        3 * u * u * p3.y;
      const dZ =
        -3 * uInv * uInv * p0.z +
        (3 * uInv * uInv - 6 * uInv * u) * p1.z +
        (6 * uInv * u - 3 * u * u) * p2.z +
        3 * u * u * p3.z;

      const tangent = new THREE.Vector3(dX, dY, dZ).normalize();
      let normal = new THREE.Vector3().crossVectors(tangent, upRef);
      if (normal.lengthSq() < 1e-4) {
        normal.crossVectors(tangent, new THREE.Vector3(0, 1, 0));
      }
      normal.normalize();
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();

      for (let j = 0; j <= numRadial; j++) {
        const phi = (j / numRadial) * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        const nx = normal.x * cosP + binormal.x * sinP;
        const ny = normal.y * cosP + binormal.y * sinP;
        const nz = normal.z * cosP + binormal.z * sinP;

        const vx = cX + nx * radius;
        const vy = cY + ny * radius;
        const vz = cZ + nz * radius;

        posArray[vIdx * 3] = vx;
        posArray[vIdx * 3 + 1] = vy;
        posArray[vIdx * 3 + 2] = vz;

        normArray[vIdx * 3] = nx;
        normArray[vIdx * 3 + 1] = ny;
        normArray[vIdx * 3 + 2] = nz;

        vIdx++;
      }
    }

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
  }

  // ==========================================================================
  // In-Chassis Diffractogram & Digital Meter Display (Section 14)
  // ==========================================================================

  private setupDiffractogramTexture(): void {
    this.diffractogramCanvas = document.createElement("canvas");
    this.diffractogramCanvas.width = 512;
    this.diffractogramCanvas.height = 256;
    this.diffractogramCtx = this.diffractogramCanvas.getContext("2d");

    this.diffractogramTexture = new THREE.CanvasTexture(this.diffractogramCanvas);
    this.diffractogramTexture.colorSpace = THREE.SRGBColorSpace;
    this.diffractogramTexture.minFilter = THREE.LinearFilter;
    this.diffractogramTexture.magFilter = THREE.LinearFilter;
    this.disposables.push(this.diffractogramTexture);

    // Console enclosure integrated on lower front fascia of chassis/enclosure (front-right)
    const consoleGeo = new THREE.BoxGeometry(1.54, 0.86, 0.10);
    this.disposables.push(consoleGeo);
    const consoleMat = new THREE.MeshStandardMaterial({
      color: 0x182436,
      roughness: 0.40,
      metalness: 0.50,
    });
    this.disposables.push(consoleMat);
    const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
    consoleMesh.position.set(0.74, -0.51, 0.77);
    consoleMesh.rotation.x = -0.18;
    this.diffractogramGroup.add(consoleMesh);

    // Bezel border frame around screen
    const bezelGeo = new THREE.BoxGeometry(1.48, 0.80, 0.02);
    this.disposables.push(bezelGeo);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x22354c,
      roughness: 0.35,
      metalness: 0.60,
    });
    this.disposables.push(bezelMat);
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.set(0.74, -0.51, 0.82);
    bezelMesh.rotation.x = -0.18;
    this.diffractogramGroup.add(bezelMesh);

    // Display panel screen mesh integrated into the console front
    const screenGeo = new THREE.PlaneGeometry(1.42, 0.74);
    this.disposables.push(screenGeo);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.diffractogramTexture,
      toneMapped: false, // Ensures digital screen matches exact canvas sRGB pixels
      side: THREE.FrontSide,
    });
    this.disposables.push(screenMat);

    this.diffractogramMesh = new THREE.Mesh(screenGeo, screenMat);
    this.diffractogramMesh.position.set(0.74, -0.51, 0.835);
    this.diffractogramMesh.rotation.x = -0.18;
    this.diffractogramGroup.add(this.diffractogramMesh);

    this.renderDiffractogramTexture(20.0, 20.0, 0.03, "initial");
  }

  private renderDiffractogramTexture(
    currentTwoThetaDeg: number,
    maxRecordedTwoThetaDeg: number,
    currentIntensity: number,
    phase: XrdScanPhase,
  ): void {
    const ctx = this.diffractogramCtx;
    if (!ctx) return;

    const w = 512;
    const h = 256;

    // Dark high-contrast background (Tokens: deep #080d18 / surface #171e2c)
    ctx.fillStyle = "#0a1322";
    ctx.fillRect(0, 0, w, h);

    // Subtle inner grid border
    ctx.strokeStyle = "#1e2e44";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // ------------------------------------------------------------------------
    // Header Bar: High-legibility technical instrumentation layout
    // ------------------------------------------------------------------------
    // Bold Primary 2theta readout (32px monospace Consolas)
    ctx.font = "bold 32px Consolas, Monaco, monospace, sans-serif";
    ctx.fillStyle = "#56d8f5"; // Ice Cyan
    const angleText = `2θ = ${currentTwoThetaDeg.toFixed(1)}°`;
    ctx.fillText(angleText, 18, 44);

    // Secondary theta readout (18px monospace Consolas)
    ctx.font = "18px Consolas, Monaco, monospace, sans-serif";
    ctx.fillStyle = "#8ea8c4";
    ctx.fillText(`θ = ${(currentTwoThetaDeg * 0.5).toFixed(1)}°`, 220, 44);

    // Status Badge / Reflection ID (Right column)
    let nearPeak = false;
    for (const peak of SILICON_REFERENCE_PEAKS) {
      if (Math.abs(currentTwoThetaDeg - peak.twoThetaDeg) <= 1.5 * XRD_CONSTANTS.peakSigmaDeg) {
        ctx.fillStyle = "rgba(179, 169, 255, 0.22)";
        ctx.fillRect(340, 16, 152, 32);
        ctx.strokeStyle = "#b3a9ff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(340, 16, 152, 32);

        ctx.fillStyle = "#f0edff";
        ctx.font = "bold 16px Consolas, Monaco, monospace, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Si (${peak.label})`, 416, 38);
        ctx.textAlign = "start";
        nearPeak = true;
        break;
      }
    }

    if (!nearPeak) {
      ctx.fillStyle = "rgba(40, 60, 85, 0.35)";
      ctx.fillRect(340, 16, 152, 32);
      ctx.strokeStyle = "#2f4560";
      ctx.lineWidth = 1;
      ctx.strokeRect(340, 16, 152, 32);

      ctx.font = "bold 14px Consolas, Monaco, monospace, sans-serif";
      ctx.fillStyle =
        phase === "scan"
          ? "#56d8f5"
          : phase === "hold"
            ? "#b3a9ff"
            : "#7894ad";
      ctx.textAlign = "center";
      const badgeText =
        phase === "scan"
          ? "SCAN 20°→82°"
          : phase === "hold"
            ? "HOLD (5 PEAKS)"
            : phase === "return"
              ? "RETURN SLEW"
              : "READY (Cu Kα)";
      ctx.fillText(badgeText, 416, 38);
      ctx.textAlign = "start";
    }

    // Instrument Subtitle
    ctx.font = "12px Consolas, Monaco, monospace, sans-serif";
    ctx.fillStyle = "#637d96";
    ctx.fillText("BRAGG–BRENTANO θ–2θ DIFFRACTOMETER • Cu Kα (λ = 1.5406 Å)", 18, 64);

    // ------------------------------------------------------------------------
    // Chart Area
    // ------------------------------------------------------------------------
    const chartLeft = XRD_CHART_LAYOUT.chartLeft;
    const chartRight = XRD_CHART_LAYOUT.chartRight;
    const chartTop = XRD_CHART_LAYOUT.chartTop;
    const chartBottom = XRD_CHART_LAYOUT.chartBottom;
    const chartW = chartRight - chartLeft;
    const chartH = chartBottom - chartTop;

    // Grid horizontal lines
    ctx.strokeStyle = "#162334";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = chartBottom - (chartH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }

    // Chart frame
    ctx.strokeStyle = "#22354c";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(chartLeft, chartTop, chartW, chartH);

    // Ticks and labels on horizontal 2θ axis (simplified clean ticks: 20°, 40°, 60°, 80°)
    const minDeg = XRD_CONSTANTS.scanMinTwoThetaDeg;
    const maxDeg = XRD_CONSTANTS.scanMaxTwoThetaDeg;
    const spanDeg = maxDeg - minDeg;

    ctx.font = "bold 15px Consolas, Monaco, monospace, sans-serif";
    ctx.fillStyle = "#9dbad6";
    for (let deg = 20; deg <= 80; deg += 20) {
      const x = chartLeft + ((deg - minDeg) / spanDeg) * chartW;
      ctx.beginPath();
      ctx.moveTo(x, chartBottom);
      ctx.lineTo(x, chartBottom + 5);
      ctx.stroke();
      ctx.fillText(`${deg}°`, x - 14, chartBottom + 20);
    }

    // Minor ticks at 30°, 50°, 70°
    for (let deg = 30; deg <= 70; deg += 20) {
      const x = chartLeft + ((deg - minDeg) / spanDeg) * chartW;
      ctx.beginPath();
      ctx.moveTo(x, chartBottom);
      ctx.lineTo(x, chartBottom + 3);
      ctx.stroke();
    }

    // Horizontal axis label
    ctx.font = "bold 13px Consolas, Monaco, monospace, sans-serif";
    ctx.fillStyle = "#b0c4d8";
    ctx.fillText("SCATTERING ANGLE 2θ (deg)", chartLeft + chartW * 0.28, chartBottom + 35);

    // Vertical axis indicator: I (CPS)
    ctx.font = "bold 13px Consolas, Monaco, monospace, sans-serif";
    ctx.fillText("I (CPS)", 8, chartTop + 14);

    // Subtly label known Silicon reflection peak markers
    for (const peak of SILICON_REFERENCE_PEAKS) {
      const px = chartLeft + ((peak.twoThetaDeg - minDeg) / spanDeg) * chartW;
      ctx.strokeStyle = "rgba(86, 216, 245, 0.30)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, chartTop + 12);
      ctx.lineTo(px, chartBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "bold 12px Consolas, Monaco, monospace, sans-serif";
      ctx.fillStyle = "#8aa0b6";
      ctx.fillText(peak.label, px - 10, chartTop + 10);
    }

    // Draw the accumulated diffraction intensity trace
    // During scan, plot only up to currentTwoThetaDeg (no future peak peek!)
    const maxAcquiredDeg = phase === "scan" ? currentTwoThetaDeg : maxRecordedTwoThetaDeg;
    const plotMaxDeg = Math.min(maxDeg, Math.max(minDeg, maxAcquiredDeg));
    const numPoints = Math.max(10, Math.ceil((plotMaxDeg - minDeg) / 0.08));

    ctx.strokeStyle = "#56d8f5";
    ctx.lineWidth = 2.6;
    ctx.beginPath();

    for (let i = 0; i <= numPoints; i++) {
      const deg = minDeg + (i / numPoints) * (plotMaxDeg - minDeg);
      const intensity = samplePowderIntensity(deg);
      const x = chartLeft + ((deg - minDeg) / spanDeg) * chartW;
      const y = chartBottom - (intensity / 1.1) * chartH;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Current scanner cursor needle
    const cursorX = chartLeft + ((currentTwoThetaDeg - minDeg) / spanDeg) * chartW;
    const cursorY = chartBottom - (currentIntensity / 1.1) * chartH;

    ctx.strokeStyle = "#b3a9ff";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(cursorX, chartTop);
    ctx.lineTo(cursorX, chartBottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing point indicator on current value
    ctx.fillStyle = "#56d8f5";
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 3.8, 0, Math.PI * 2);
    ctx.fill();

    this.diffractogramTexture.needsUpdate = true;
  }

  // ==========================================================================
  // Responsive Camera Setup (Section 22)
  // ==========================================================================

  private setupCameraFraming(): void {
    const stageWidth = this.container.clientWidth || 640;
    const stageHeight = this.container.clientHeight || 440;
    const windowWidth = typeof window !== "undefined" ? window.innerWidth : 1200;

    this.updateCameraForViewport(stageWidth, stageHeight, windowWidth);
    if (this.renderer) {
      this.renderer.setSize(stageWidth, stageHeight, false);
    }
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

    const mode = resolveXrdLayoutMode(wWin);
    this.currentLayoutMode = mode;

    if (mode === "desktop") {
      // Desktop split layout (viewport >= 900px, visual occupying ~50% left stage)
      // Level architectural front-on metrology angle: zero X-azimuth eliminates horizontal rail skew,
      // low elevation (y = 0.045) preserves sample disc face visibility while cutting keystone taper to < 2.5%
      const fov = 35;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.0, 0.40, 0.0);
      const camDir = new THREE.Vector3(0.0, 0.045, 1.0).normalize();
      // Adjust distance when stage aspect is narrow (< 1.35) to maintain full apparatus containment
      const aspectScale = stageAspect < 1.35 ? Math.min(1.45, 1.35 / stageAspect) : 1.0;
      const fitDistance = 6.4 * aspectScale;
      this.cameraBasePosition.copy(this.cameraLookTarget).addScaledVector(camDir, fitDistance);
    } else if (mode === "tablet") {
      // Tablet single-column layout (700px <= viewport < 900px)
      // Seamless match with desktop at 899px/900px breakpoint
      const fov = 35;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.0, 0.38, 0.0);
      const camDir = new THREE.Vector3(0.0, 0.045, 1.0).normalize();
      const aspectScale = stageAspect < 1.35 ? Math.min(1.45, 1.35 / stageAspect) : 1.0;
      const fitDistance = 6.4 * aspectScale;
      this.cameraBasePosition.copy(this.cameraLookTarget).addScaledVector(camDir, fitDistance);
    } else {
      // Mobile portrait layout (viewport < 700px): integrated behind Persian copy
      // Tight focus centered on specimen puck, detector arc, and beam interaction
      const fov = 38;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.0, 0.16, 0.0);
      const camDir = new THREE.Vector3(0.0, 0.06, 1.0).normalize();
      const fitDistance = 5.4;
      this.cameraBasePosition.copy(this.cameraLookTarget).addScaledVector(camDir, fitDistance);
    }

    this.camera.aspect = stageAspect;
    this.camera.position.copy(this.cameraBasePosition);
    this.camera.lookAt(this.cameraLookTarget);
    this.camera.updateProjectionMatrix();
  }

  // ==========================================================================
  // Observers, Listeners & Parallax Interaction (Section 21 & 26)
  // ==========================================================================

  private setupObserversAndListeners(): void {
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

    // Passive pointer parallax on desktop parent container
    const heroParent = this.container.closest(".course-hero") as HTMLElement | null;
    const targetEl = heroParent || this.container;
    targetEl.addEventListener("mousemove", this.boundPointerMove, { passive: true });
    targetEl.addEventListener("pointerleave", this.boundPointerLeave);
    targetEl.addEventListener("mouseleave", this.boundPointerLeave);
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
      this.applyPhysicalState(sampleXrdCycle(3.0));
      this.render();
    } else {
      this.startAnimationLoop();
    }
  }

  private handlePointerMove(e: MouseEvent): void {
    if (this.isReducedMotion || this.currentLayoutMode === "mobile") return;
    const rect = this.container.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    // Subtle perturbation: max ±0.08 scene units camera shift (~1.0° yaw/pitch)
    this.pointerTargetX = Math.max(-1, Math.min(1, nx)) * 0.08;
    this.pointerTargetY = Math.max(-1, Math.min(1, ny)) * 0.06;
  }

  private handlePointerLeave(): void {
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.state = "context-lost";
    this.container.setAttribute("data-motion", "context-lost");
    this.stopAnimationLoop();
  }

  private handleContextRestored(): void {
    this.isContextLost = false;
    this.state = this.isReducedMotion ? "static" : "running";
    this.container.setAttribute("data-motion", this.state);

    if (!this.isReducedMotion && this.isVisible && !this.isDisposed) {
      this.startAnimationLoop();
    } else {
      this.applyPhysicalState(sampleXrdCycle(3.0));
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

        const sample = sampleXrdCycle(currentSimTime);
        this.applyPhysicalState(sample);
        this.updateParallax();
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

  private updateParallax(): void {
    if (this.isReducedMotion) return;
    // Smooth lerp toward target pointer shift
    this.pointerCurrentX += (this.pointerTargetX - this.pointerCurrentX) * 0.05;
    this.pointerCurrentY += (this.pointerTargetY - this.pointerCurrentY) * 0.05;

    this.camera.position.x = this.cameraBasePosition.x + this.pointerCurrentX;
    this.camera.position.y = this.cameraBasePosition.y + this.pointerCurrentY;
    this.camera.lookAt(this.cameraLookTarget);
  }

  /**
   * Applies the exact physics sample to all 3D kinematics, optical indications, and diffractogram.
   */
  public applyPhysicalState(sample: XrdCycleSample): void {
    const twoThetaDeg = typeof sample.twoThetaDeg === "number" ? sample.twoThetaDeg : 20.0;
    const twoThetaRad = typeof sample.twoThetaRad === "number" ? sample.twoThetaRad : (twoThetaDeg * Math.PI) / 180.0;
    const thetaDeg = typeof sample.thetaDeg === "number" ? sample.thetaDeg : twoThetaDeg * 0.5;
    const thetaRad = typeof sample.thetaRad === "number" ? sample.thetaRad : (thetaDeg * Math.PI) / 180.0;
    const intensity = typeof sample.intensity === "number" ? sample.intensity : samplePowderIntensity(twoThetaDeg);
    const phase = sample.phase || "scan";
    const scanProgress = typeof sample.scanProgress === "number" ? sample.scanProgress : 0;
    const isAcquiring = typeof sample.isAcquiring === "boolean" ? sample.isAcquiring : phase === "scan";
    const chartMaxRecordedAngleDeg = typeof sample.chartMaxRecordedAngleDeg === "number" ? sample.chartMaxRecordedAngleDeg : twoThetaDeg;
    const timeSeconds = typeof sample.timeSeconds === "number" ? sample.timeSeconds : 0;

    const normalizedSample: XrdCycleSample = {
      ...sample,
      twoThetaDeg,
      twoThetaRad,
      thetaDeg,
      thetaRad,
      intensity,
      phase,
      scanProgress,
      isAcquiring,
      chartMaxRecordedAngleDeg,
      timeSeconds,
    };
    this.lastAppliedSample = normalizedSample;

    // 1. Sample Goniometer Tilt (θ):
    // The sample puck tilts in place around local Z about P
    // Sample plane angle is φ_in + θ.
    // In our local coordinate frame, local 0 aligns with +X.
    // Specimen holder orientation angle:
    const sampleHeadingRad = XRD_CONSTANTS.phiInRad + normalizedSample.thetaRad;
    this.samplePivotGroup.rotation.z = sampleHeadingRad;

    // 2. Detector Arm Orbit (2θ):
    // Detector sweeps circular arc at scattering angle φ_out = φ_in + 2θ.
    const detectorHeadingRad = XRD_CONSTANTS.phiInRad + normalizedSample.twoThetaRad;
    this.detectorArmGroup.rotation.z = detectorHeadingRad;

    // 3. Dynamic Optical Beam & Indicator Intensity:
    // Tied deterministically to computed diffraction intensity I(2θ)
    const peakGlow = Math.max(0, (normalizedSample.intensity - XRD_CONSTANTS.baselineIntensity) / (1.0 - XRD_CONSTANTS.baselineIntensity));

    // Incident beam guide stays steady and independent of diffraction peak counts (constant X-ray tube emission)
    this.incidentBeamMaterial.opacity = 0.36;
    this.incidentHaloMaterial.opacity = 0.08;

    // Diffracted beam guide opacity increases near Bragg peaks
    this.diffractedBeamMaterial.opacity = 0.10 + 0.75 * peakGlow;
    this.diffractedHaloMaterial.opacity = 0.03 + 0.32 * peakGlow;

    // Detector instrument head status ring glows proportionally to measured counts
    this.detectorIndicatorMaterial.emissiveIntensity = 0.08 + 1.25 * peakGlow;

    // Specimen surface interaction spot illuminates at Bragg peaks
    this.interactionSpotMaterial.opacity = 0.05 + 0.85 * peakGlow;

    // 4. Update Dynamic Signal Cable Conduit (throttled to angle changes >= 0.05° or phase change)
    const cableMotionThreshold = Math.abs(normalizedSample.twoThetaDeg - this.lastCableAngleDeg) >= 0.05;
    const cablePhaseChanged = normalizedSample.phase !== this.lastCablePhase;
    if (cableMotionThreshold || cablePhaseChanged) {
      this.updateDynamicCable();
      this.lastCableAngleDeg = normalizedSample.twoThetaDeg;
      this.lastCablePhase = normalizedSample.phase;
    }

    // 5. Update In-Chassis Diffractogram Canvas Texture (throttled to 0.1° increments or phase changes)
    const angleChanged = Math.abs(normalizedSample.twoThetaDeg - this.lastDrawnAngleDeg) >= 0.1;
    const phaseChanged = normalizedSample.phase !== this.lastDrawnPhase;
    const profileChanged = Math.abs(normalizedSample.chartMaxRecordedAngleDeg - this.lastDrawnMaxRecordedAngleDeg) >= 0.1;

    if (angleChanged || phaseChanged || profileChanged) {
      this.renderDiffractogramTexture(
        normalizedSample.twoThetaDeg,
        normalizedSample.chartMaxRecordedAngleDeg,
        normalizedSample.intensity,
        normalizedSample.phase,
      );
      this.lastDrawnAngleDeg = normalizedSample.twoThetaDeg;
      this.lastDrawnPhase = normalizedSample.phase;
      this.lastDrawnMaxRecordedAngleDeg = normalizedSample.chartMaxRecordedAngleDeg;
      this.textureRepaintCount++;
    }
  }

  public render(): void {
    if (!this.renderer || !this.scene || !this.camera || this.isContextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  // ==========================================================================
  // Public Diagnostics & Test Automation Hooks (Section 27)
  // ==========================================================================

  public setTimeOverride(seconds: number | null): void {
    this.manualTimestampOverride = seconds;
    if (seconds !== null) {
      const sample = sampleXrdCycle(seconds);
      this.applyPhysicalState(sample);
      this.render();
    }
  }

  public getFramingDiagnostics(): XrdFramingDiagnostics {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const projectToNdc = (worldPos: THREE.Vector3) => {
      const v = worldPos.clone().project(this.camera);
      // inFront check: depth in NDC is [-1, 1] for perspective camera
      const inFront = v.z >= -1.0 && v.z <= 1.0;
      return { ndcX: v.x, ndcY: v.y, inFront, ndcZ: v.z };
    };

    const geom = computeXrdGeometry(this.lastAppliedSample.twoThetaDeg, this.pivotWorld);
    const geomStart = computeXrdGeometry(XRD_CONSTANTS.scanMinTwoThetaDeg, this.pivotWorld);
    const geomEnd = computeXrdGeometry(XRD_CONSTANTS.scanMaxTwoThetaDeg, this.pivotWorld);

    const sampleCenter = projectToNdc(this.pivotWorld);
    const sourceHousing = projectToNdc(geom.sourceExitWorld);
    const detectorStart = projectToNdc(geomStart.detectorEntranceWorld);
    const detectorEnd = projectToNdc(geomEnd.detectorEntranceWorld);
    const goniometerScale = projectToNdc(new THREE.Vector3(0, 0.05 + XRD_CONSTANTS.detectorRadius, -0.06));

    const screenWorld = new THREE.Vector3();
    this.diffractogramMesh.getWorldPosition(screenWorld);
    const diffractogramPanel = projectToNdc(screenWorld);

    // Enclosure bounding corners derived from shared XRD_CABINET_BOUNDS constant
    const b = XRD_CABINET_BOUNDS;
    const enclosureCorners = [
      new THREE.Vector3(b.xMin, b.yMin, b.zMin),
      new THREE.Vector3(b.xMax, b.yMin, b.zMin),
      new THREE.Vector3(b.xMin, b.yMax, b.zMin),
      new THREE.Vector3(b.xMax, b.yMax, b.zMin),
      new THREE.Vector3(b.xMin, b.yMin, b.zMax),
      new THREE.Vector3(b.xMax, b.yMin, b.zMax),
      new THREE.Vector3(b.xMin, b.yMax, b.zMax),
      new THREE.Vector3(b.xMax, b.yMax, b.zMax),
    ].map(projectToNdc);

    const sourceTop = projectToNdc(geom.sourceExitWorld.clone().add(new THREE.Vector3(-0.25, 0.35, 0)));
    const consoleTop = projectToNdc(screenWorld.clone().add(new THREE.Vector3(0, 0.37, 0)));
    const consoleBottom = projectToNdc(screenWorld.clone().add(new THREE.Vector3(0, -0.37, 0)));

    const allCorners = [
      sampleCenter,
      sourceHousing,
      sourceTop,
      detectorStart,
      detectorEnd,
      goniometerScale,
      diffractogramPanel,
      consoleTop,
      consoleBottom,
      ...enclosureCorners,
    ];

    let minNdcX = 1;
    let maxNdcX = -1;
    let minNdcY = 1;
    let maxNdcY = -1;

    for (const c of allCorners) {
      if (c.ndcX < minNdcX) minNdcX = c.ndcX;
      if (c.ndcX > maxNdcX) maxNdcX = c.ndcX;
      if (c.ndcY < minNdcY) minNdcY = c.ndcY;
      if (c.ndcY > maxNdcY) maxNdcY = c.ndcY;
    }

    const isFullyContained =
      minNdcX >= -0.98 &&
      maxNdcX <= 0.98 &&
      minNdcY >= -0.96 &&
      maxNdcY <= 0.96 &&
      allCorners.every((c) => c.inFront);

    const horizontalSpan = Math.abs(maxNdcX - minNdcX);

    return {
      layoutMode: this.currentLayoutMode,
      stageAspect: this.camera.aspect,
      cameraDistance: this.camera.position.distanceTo(this.cameraLookTarget),
      cameraFov: this.camera.fov,
      cameraAzimuthDeg: (Math.atan2(this.camera.position.x, this.camera.position.z) * 180.0) / Math.PI,
      isFullyContained,
      horizontalSpan,
      landmarks: {
        sampleCenter,
        sourceHousing,
        detectorStart,
        detectorEnd,
        goniometerScale,
        diffractogramPanel,
      },
      bounds: {
        minNdcX,
        maxNdcX,
        minNdcY,
        maxNdcY,
      },
    };
  }

  public checkSampleVisibility(): { facePosY: number; hitSamplePuck: boolean; inFront: boolean; ndcZ: number } {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const facePosWorld = new THREE.Vector3();
    this.sampleFaceLocator.getWorldPosition(facePosWorld);

    const raycaster = new THREE.Raycaster();
    const camPos = new THREE.Vector3();
    this.camera.getWorldPosition(camPos);
    const dir = facePosWorld.clone().sub(camPos).normalize();
    raycaster.set(camPos, dir);

    const intersects = raycaster
      .intersectObjects(this.scene.children, true)
      .filter((hit) => {
        const mat = (hit.object as THREE.Mesh).material as THREE.Material | undefined;
        return mat && !mat.transparent;
      });

    const hitSamplePuck = intersects.some((hit) => hit.object === this.samplePuckMesh);
    const diag = this.getFramingDiagnostics();

    return {
      facePosY: facePosWorld.y,
      hitSamplePuck,
      inFront: diag.landmarks.sampleCenter.inFront,
      ndcZ: diag.landmarks.sampleCenter.ndcZ ?? 0,
    };
  }

  public getApparatusInvariants(): XrdApparatusInvariants {
    this.scene.updateMatrixWorld(true);

    const geom = computeXrdGeometry(this.lastAppliedSample.twoThetaDeg, this.pivotWorld);

    // 1. Sample center world drift from P = (0, 0.05, 0)
    const samplePosWorld = new THREE.Vector3();
    this.sampleFaceLocator.getWorldPosition(samplePosWorld);
    const samplePivotDrift = samplePosWorld.distanceTo(this.pivotWorld);

    // 2. Source and Detector Radii from P (Bragg-Brentano parafocusing geometry)
    const sourceSlitWorld = new THREE.Vector3();
    this.sourceSlitLocator.getWorldPosition(sourceSlitWorld);
    const actualSourceRadius = sourceSlitWorld.distanceTo(this.pivotWorld);

    const detectorSlitWorld = new THREE.Vector3();
    this.detectorSlitLocator.getWorldPosition(detectorSlitWorld);
    const actualDetectorRadius = detectorSlitWorld.distanceTo(this.pivotWorld);

    const radiusMismatch = Math.abs(actualSourceRadius - actualDetectorRadius);
    const expectedRadius = XRD_CONSTANTS.detectorRadius; // 1.55
    const detectorRadiusError = Math.abs(actualDetectorRadius - expectedRadius);

    // 3. Source stationary error
    const sourceStationaryError = sourceSlitWorld.distanceTo(this.initialSourceSlitWorld);

    // 4. Sample Surface Normal Alignment
    const sampleWorldQuat = new THREE.Quaternion();
    this.sampleFaceLocator.getWorldQuaternion(sampleWorldQuat);
    const actualSampleNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(sampleWorldQuat).normalize();
    const normalDot = actualSampleNormal.dot(geom.sampleNormalWorld);
    const sampleNormalErrorRad = Math.acos(THREE.MathUtils.clamp(normalDot, -1.0, 1.0));

    // 5. Real Glancing Angles & Symmetry
    const incRayVec = samplePosWorld.clone().sub(sourceSlitWorld).normalize();
    const diffRayVec = detectorSlitWorld.clone().sub(samplePosWorld).normalize();

    const thetaInRad = Math.asin(THREE.MathUtils.clamp(Math.abs(incRayVec.dot(actualSampleNormal)), 0, 1));
    const thetaOutRad = Math.asin(THREE.MathUtils.clamp(Math.abs(diffRayVec.dot(actualSampleNormal)), 0, 1));
    const actualGlancingIncidentDeg = (thetaInRad * 180.0) / Math.PI;
    const actualGlancingDiffractedDeg = (thetaOutRad * 180.0) / Math.PI;
    const glancingSymmetryErrorDeg = Math.abs(actualGlancingIncidentDeg - actualGlancingDiffractedDeg);

    // 6. Ray-to-Slit Physical Alignment Errors in Scene Units
    // Incident beam mesh endpoints
    const incMeshWorldCenter = new THREE.Vector3();
    this.incidentBeamMesh.getWorldPosition(incMeshWorldCenter);
    const incMeshQuat = new THREE.Quaternion();
    this.incidentBeamMesh.getWorldQuaternion(incMeshQuat);
    const incMeshAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(incMeshQuat).normalize();
    const incHalfLen = XRD_CONSTANTS.sourceRadius * 0.5;
    const incMeshStart = incMeshWorldCenter.clone().addScaledVector(incMeshAxis, -incHalfLen);
    const incMeshEnd = incMeshWorldCenter.clone().addScaledVector(incMeshAxis, incHalfLen);
    const incStartMiss = incMeshStart.distanceTo(sourceSlitWorld);
    const incEndMiss = incMeshEnd.distanceTo(samplePosWorld);
    const incidentRaySlitMiss = Math.max(incStartMiss, incEndMiss);

    // Diffracted beam mesh endpoints
    const diffMeshWorldCenter = new THREE.Vector3();
    this.diffractedBeamMesh.getWorldPosition(diffMeshWorldCenter);
    const diffMeshQuat = new THREE.Quaternion();
    this.diffractedBeamMesh.getWorldQuaternion(diffMeshQuat);
    const diffMeshAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(diffMeshQuat).normalize();
    const diffDist = XRD_CONSTANTS.detectorRadius;
    const diffHalfLen = diffDist * 0.5;
    const diffMeshStart = diffMeshWorldCenter.clone().addScaledVector(diffMeshAxis, -diffHalfLen);
    const diffMeshEnd = diffMeshWorldCenter.clone().addScaledVector(diffMeshAxis, diffHalfLen);
    const diffStartMiss = diffMeshStart.distanceTo(samplePosWorld);
    const diffEndMiss = diffMeshEnd.distanceTo(detectorSlitWorld);
    const diffractedRaySlitMiss = Math.max(diffStartMiss, diffEndMiss);

    // 7. Scattering Angle: Angle between incident ray propagation and diffracted ray
    const rayDot = incRayVec.dot(diffRayVec);
    const detectorToSourceAngleDeg = (Math.acos(THREE.MathUtils.clamp(rayDot, -1.0, 1.0)) * 180.0) / Math.PI;

    // 8. θ / 2θ ratio check
    const thetaTwoThetaRatio =
      this.lastAppliedSample.twoThetaDeg > 0
        ? this.lastAppliedSample.thetaDeg / this.lastAppliedSample.twoThetaDeg
        : 0.5;

    // 9. Goniometer Support & Source Stanchion Connections (Metric Verification of Real 3D Meshes)
    // A. Lower Rail Clamp: distance between lower mounting bracket and lower rail collar
    const lowerBracketPos = new THREE.Vector3();
    this.lowerBracketMesh.getWorldPosition(lowerBracketPos);
    const lowerCollarPos = new THREE.Vector3();
    this.lowerCollarMesh.getWorldPosition(lowerCollarPos);
    const lowerClampDistance = lowerBracketPos.distanceTo(lowerCollarPos);

    // B. Mid Diagonal Stanchion: distance from strut bottom endpoint to socket, and top endpoint to rail collar
    const midBottomWorld = this.midStanchionMesh.localToWorld(
      new THREE.Vector3(0, -this.midStanchionLen * 0.5, 0),
    );
    const midSocketPos = new THREE.Vector3();
    this.midSocketMesh.getWorldPosition(midSocketPos);
    const midStanchionBaseDistance = midBottomWorld.distanceTo(midSocketPos);

    const midTopWorld = this.midStanchionMesh.localToWorld(
      new THREE.Vector3(0, this.midStanchionLen * 0.5, 0),
    );
    const midCollarPos = new THREE.Vector3();
    this.midCollarMesh.getWorldPosition(midCollarPos);
    const midStanchionRailDistance = midTopWorld.distanceTo(midCollarPos);

    // C. Apex Stanchion: distance from strut bottom endpoint to socket, and top endpoint to rail collar
    const apexBottomWorld = this.apexStanchionMesh.localToWorld(
      new THREE.Vector3(0, -this.apexStanchionLen * 0.5, 0),
    );
    const apexSocketPos = new THREE.Vector3();
    this.apexSocketMesh.getWorldPosition(apexSocketPos);
    const apexStanchionBaseDistance = apexBottomWorld.distanceTo(apexSocketPos);

    const apexTopWorld = this.apexStanchionMesh.localToWorld(
      new THREE.Vector3(0, this.apexStanchionLen * 0.5, 0),
    );
    const apexCollarPos = new THREE.Vector3();
    this.apexCollarMesh.getWorldPosition(apexCollarPos);
    const apexStanchionRailDistance = apexTopWorld.distanceTo(apexCollarPos);

    // D. Source Housing Stanchion:
    // Base distance: bottom face of upright column to base flange mount footprint
    const srcColBottomWorld = this.srcStanchionMesh.localToWorld(
      new THREE.Vector3(0, -1.83 * 0.5, 0),
    );
    const srcFlangeBottomWorld = this.srcBaseFlangeMesh.localToWorld(
      new THREE.Vector3(0, -0.06 * 0.5, 0),
    );
    const srcBaseDistance = srcColBottomWorld.distanceTo(srcFlangeBottomWorld);

    // Saddle clamp distance: clamp bridge front face to saddle clamp center
    const bridgeFrontWorld = this.srcClampBridgeMesh.localToWorld(
      new THREE.Vector3(0, 0, 0.07),
    );
    const saddleCenterWorld = new THREE.Vector3();
    this.srcSaddleMesh.getWorldPosition(saddleCenterWorld);
    const saddleClampDistance = bridgeFrontWorld.distanceTo(saddleCenterWorld);

    // 10. Cabinet Enclosure Clearance from WHOLE Moving Detector Assembly
    // Uses actual axis-aligned bounding box of detectorArmGroup in world space
    const encBounds = XRD_CABINET_BOUNDS;
    const armBox = new THREE.Box3().setFromObject(this.detectorArmGroup);

    const enclosureClearance = {
      minXClearance: armBox.min.x - encBounds.xMin,
      maxXClearance: encBounds.xMax - armBox.max.x,
      minYClearance: armBox.min.y - encBounds.yMin,
      maxYClearance: encBounds.yMax - armBox.max.y,
      minZClearance: armBox.min.z - encBounds.zMin,
      maxZClearance: encBounds.zMax - armBox.max.z,
    };

    return {
      samplePivotDrift,
      detectorRadiusError,
      sourceStationaryError,
      incidentRaySlitMiss,
      diffractedRaySlitMiss,
      thetaTwoThetaRatio,
      glancingSymmetryErrorDeg,
      currentIntensity: this.lastAppliedSample.intensity,
      activePhase: this.lastAppliedSample.phase,
      currentTwoThetaDeg: this.lastAppliedSample.twoThetaDeg,
      currentThetaDeg: this.lastAppliedSample.thetaDeg,
      actualSampleNormalWorld: { x: actualSampleNormal.x, y: actualSampleNormal.y, z: actualSampleNormal.z },
      expectedSampleNormalWorld: { x: geom.sampleNormalWorld.x, y: geom.sampleNormalWorld.y, z: geom.sampleNormalWorld.z },
      sampleNormalErrorRad,
      actualGlancingIncidentDeg,
      actualGlancingDiffractedDeg,
      detectorToSourceAngleDeg,
      textureUpdateCount: this.textureRepaintCount,
      actualSourceRadius,
      actualDetectorRadius,
      radiusMismatch,
      cableUpdateCount: this.cableUpdateCount,
      goniometerSupportErrors: {
        lowerClampDistance,
        midStanchionRailDistance,
        midStanchionBaseDistance,
        apexStanchionRailDistance,
        apexStanchionBaseDistance,
      },
      sourceSupportErrors: {
        baseDistance: srcBaseDistance,
        saddleClampDistance,
      },
      enclosureClearance,
    };
  }

  public getTestingHandles() {
    return {
      sampleFaceLocator: this.sampleFaceLocator,
      detectorSlitLocator: this.detectorSlitLocator,
      sourceSlitLocator: this.sourceSlitLocator,
      samplePuckMesh: this.samplePuckMesh,
      diffractogramTexture: this.diffractogramTexture,
      diffractogramCanvas: this.diffractogramCanvas,
      diffractogramMesh: this.diffractogramMesh,
      incidentBeamMaterial: this.incidentBeamMaterial,
      incidentHaloMaterial: this.incidentHaloMaterial,
      diffractedBeamMaterial: this.diffractedBeamMaterial,
      diffractedHaloMaterial: this.diffractedHaloMaterial,
      detectorIndicatorMaterial: this.detectorIndicatorMaterial,
      detectorHeadGroup: this.detectorHeadGroup,
      detectorArmGroup: this.detectorArmGroup,
      enclosureGroup: this.enclosureGroup,
      lowerBracketMesh: this.lowerBracketMesh,
      lowerCollarMesh: this.lowerCollarMesh,
      midSocketMesh: this.midSocketMesh,
      midCollarMesh: this.midCollarMesh,
      midStanchionMesh: this.midStanchionMesh,
      apexSocketMesh: this.apexSocketMesh,
      apexCollarMesh: this.apexCollarMesh,
      apexStanchionMesh: this.apexStanchionMesh,
      crossBraceMesh: this.crossBraceMesh,
      srcBaseFlangeMesh: this.srcBaseFlangeMesh,
      srcStanchionMesh: this.srcStanchionMesh,
      srcGussetMesh: this.srcGussetMesh,
      srcSaddleMesh: this.srcSaddleMesh,
      srcClampBridgeMesh: this.srcClampBridgeMesh,
      sceneChildrenCount: this.scene.children.length,
      lightingChildrenCount: this.lightingGroup.children.length,
      camera: this.camera,
      scene: this.scene,
      renderer: this.renderer,
    };
  }

  // ==========================================================================
  // Cleanup & Disposal (Section 26)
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

    const heroParent = this.container.closest(".course-hero") as HTMLElement | null;
    const targetEl = heroParent || this.container;
    targetEl.removeEventListener("mousemove", this.boundPointerMove);
    targetEl.removeEventListener("pointerleave", this.boundPointerLeave);
    targetEl.removeEventListener("mouseleave", this.boundPointerLeave);

    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);
    }

    // Dispose all tracked geometries, materials and textures
    for (const d of this.disposables) {
      try {
        d.dispose();
      } catch {
        // Safe disposal ignore
      }
    }
    this.disposables = [];

    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }

    // Clean simulation hook
    delete (this.container as HTMLElement & { __solidStateXrdSim?: SolidStateXrdScene }).__solidStateXrdSim;
  }
}

/**
 * Lazy factory function compliant with CoursePresentation visualLoader contract.
 */
export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const scene = new SolidStateXrdScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
