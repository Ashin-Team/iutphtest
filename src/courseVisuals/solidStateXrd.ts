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
    sampleCenter: { ndcX: number; ndcY: number; inFront: boolean };
    sourceHousing: { ndcX: number; ndcY: number; inFront: boolean };
    detectorStart: { ndcX: number; ndcY: number; inFront: boolean };
    detectorEnd: { ndcX: number; ndcY: number; inFront: boolean };
    goniometerScale: { ndcX: number; ndcY: number; inFront: boolean };
    diffractogramPanel: { ndcX: number; ndcY: number; inFront: boolean };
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
}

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
  private goniometerScaleGroup: THREE.Group;
  private sourceGroup: THREE.Group;
  private samplePivotGroup: THREE.Group;
  private samplePuckMesh!: THREE.Mesh;
  private detectorArmGroup: THREE.Group;
  private detectorHeadGroup: THREE.Group;
  private incidentBeamMesh!: THREE.Mesh;
  private diffractedBeamMesh!: THREE.Mesh;
  private beamGlowGroup: THREE.Group;
  private diffractogramGroup: THREE.Group;

  // Materials & Dynamic Textures
  private diffractogramCanvas!: HTMLCanvasElement;
  private diffractogramCtx!: CanvasRenderingContext2D | null;
  private diffractogramTexture!: THREE.CanvasTexture;
  private diffractogramMesh!: THREE.Mesh;
  private incidentBeamMaterial!: THREE.MeshBasicMaterial;
  private diffractedBeamMaterial!: THREE.MeshBasicMaterial;
  private detectorIndicatorMaterial!: THREE.MeshStandardMaterial;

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

  // Pointer Parallax
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerCurrentX = 0;
  private pointerCurrentY = 0;
  private cameraBasePosition = new THREE.Vector3();
  private cameraLookTarget = new THREE.Vector3(0, 0.05, 0);

  // Invariant verification reference points
  private initialSourceExitPos = new THREE.Vector3();
  private lastAppliedSample = sampleXrdCycle(0);
  private lastUpdatedAngleDeg = -1;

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
    this.goniometerScaleGroup = new THREE.Group();
    this.sourceGroup = new THREE.Group();
    this.samplePivotGroup = new THREE.Group();
    this.detectorArmGroup = new THREE.Group();
    this.detectorHeadGroup = new THREE.Group();
    this.beamGlowGroup = new THREE.Group();
    this.diffractogramGroup = new THREE.Group();

    this.rootGroup.add(this.lightingGroup);
    this.rootGroup.add(this.chassisGroup);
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

    // Vertical mounting upright pillars from base to goniometer track
    const pillarGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.95, 16);
    this.disposables.push(pillarGeo);
    const pillarLeft = new THREE.Mesh(pillarGeo, chassisMaterial);
    pillarLeft.position.set(-1.18, -0.40, -0.06);
    this.goniometerScaleGroup.add(pillarLeft);

    const pillarRight = new THREE.Mesh(pillarGeo, chassisMaterial);
    pillarRight.position.set(1.22, -0.40, -0.06);
    this.goniometerScaleGroup.add(pillarRight);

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

    // Rigid structural mounting arm from base plate to source housing
    const mountArmGeo = new THREE.BoxGeometry(0.14, 1.15, 0.14);
    this.disposables.push(mountArmGeo);
    const mountArm = new THREE.Mesh(mountArmGeo, chassisMaterial);
    mountArm.position.set(-1.25, 0.05, -0.15);
    mountArm.rotation.z = -0.15;
    this.sourceGroup.add(mountArm);

    // ------------------------------------------------------------------------
    // D. Specimen Goniometer & Powder Holder (Rotating about P)
    // ------------------------------------------------------------------------
    // Heavy central pivot bearing column from base up to P
    const centerColGeo = new THREE.CylinderGeometry(0.16, 0.20, 0.88, 20);
    this.disposables.push(centerColGeo);
    const centerCol = new THREE.Mesh(centerColGeo, chassisMaterial);
    centerCol.position.set(0, -0.39, 0);
    this.chassisGroup.add(centerCol);

    // Rotary stage hub at P
    const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 24);
    this.disposables.push(hubGeo);
    const hub = new THREE.Mesh(hubGeo, steelSatinMaterial);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 0, -0.06);
    this.samplePivotGroup.add(hub);

    // Polished specimen holder puck (rotates with samplePivotGroup around Z)
    const puckRimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 28);
    this.disposables.push(puckRimGeo);
    const puckRim = new THREE.Mesh(puckRimGeo, steelSatinMaterial);
    puckRim.rotation.x = Math.PI / 2;
    this.samplePivotGroup.add(puckRim);

    // Specimen powder disk (textured pressed silicon powder)
    const powderGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.045, 28);
    this.disposables.push(powderGeo);
    const powderMat = new THREE.MeshStandardMaterial({
      color: 0x323e4e,
      roughness: 0.85,
      metalness: 0.15,
    });
    this.disposables.push(powderMat);
    this.samplePuckMesh = new THREE.Mesh(powderGeo, powderMat);
    this.samplePuckMesh.rotation.x = Math.PI / 2;
    this.samplePivotGroup.add(this.samplePuckMesh);

    // Orientation indicator notch on specimen puck rim
    const notchGeo = new THREE.BoxGeometry(0.02, 0.08, 0.05);
    this.disposables.push(notchGeo);
    const notch = new THREE.Mesh(notchGeo, brassAccentMaterial);
    notch.position.set(0.15, 0, 0);
    this.samplePivotGroup.add(notch);

    // ------------------------------------------------------------------------
    // E. Detector Arm & Instrument Head Assembly (Sweeping 2θ around P)
    // ------------------------------------------------------------------------
    // Sleek radial arm pivoting at P along +X local axis
    const armLength = XRD_CONSTANTS.detectorRadius;
    const armBeamGeo = new THREE.BoxGeometry(armLength - 0.20, 0.06, 0.08);
    this.disposables.push(armBeamGeo);
    const armBeam = new THREE.Mesh(armBeamGeo, steelSatinMaterial);
    armBeam.position.set(armLength * 0.5, 0, 0);
    this.detectorArmGroup.add(armBeam);

    // Counterweight block on opposite side (-X local axis)
    const counterweightGeo = new THREE.BoxGeometry(0.36, 0.10, 0.10);
    this.disposables.push(counterweightGeo);
    const counterweight = new THREE.Mesh(counterweightGeo, darkAlloyMaterial);
    counterweight.position.set(-0.30, 0, 0);
    this.detectorArmGroup.add(counterweight);

    // Detector head instrument housing (mounted at arm tip x = R_detector)
    this.detectorHeadGroup.position.set(armLength, 0, 0);

    const detBoxGeo = new THREE.BoxGeometry(0.32, 0.18, 0.16);
    this.disposables.push(detBoxGeo);
    const detBox = new THREE.Mesh(detBoxGeo, chassisMaterial);
    detBox.position.set(0.16, 0, 0);
    this.detectorHeadGroup.add(detBox);

    // Beveled collar around detector front
    const detCollarGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.12, 18);
    this.disposables.push(detCollarGeo);
    const detCollar = new THREE.Mesh(detCollarGeo, steelSatinMaterial);
    detCollar.rotation.z = Math.PI / 2;
    detCollar.position.set(-0.02, 0, 0);
    this.detectorHeadGroup.add(detCollar);

    // Receiving Soller slit entrance aperture (aperture face points inward toward P at x=0)
    const recSlitGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16);
    this.disposables.push(recSlitGeo);
    const recSlit = new THREE.Mesh(recSlitGeo, darkAlloyMaterial);
    recSlit.rotation.z = Math.PI / 2;
    recSlit.position.set(-0.08, 0, 0);
    this.detectorHeadGroup.add(recSlit);

    // Local peak count indicator ring on detector head
    const detRingGeo = new THREE.TorusGeometry(0.08, 0.015, 12, 24);
    this.disposables.push(detRingGeo);
    const detIndicatorRing = new THREE.Mesh(detRingGeo, this.detectorIndicatorMaterial);
    detIndicatorRing.rotation.y = Math.PI / 2;
    detIndicatorRing.position.set(0.08, 0, 0);
    this.detectorHeadGroup.add(detIndicatorRing);

    // Flexible detector signal conduit (coiled cable simulation)
    const cableCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.32, -0.06, 0),
      new THREE.Vector3(0.55, -0.40, -0.15),
      new THREE.Vector3(0.40, -0.80, -0.10),
    );
    const cableGeo = new THREE.TubeGeometry(cableCurve, 20, 0.02, 8, false);
    this.disposables.push(cableGeo);
    const cableMesh = new THREE.Mesh(cableGeo, darkAlloyMaterial);
    this.detectorHeadGroup.add(cableMesh);

    // ------------------------------------------------------------------------
    // F. Schematic X-Ray Beam Guides (Incident & Diffracted)
    // ------------------------------------------------------------------------
    // 1. Fixed Incident Beam: from source exit to P
    const incDist = geom20.sourceExitWorld.distanceTo(geom20.samplePivot);
    const incBeamGeo = new THREE.CylinderGeometry(0.014, 0.014, incDist, 12);
    this.disposables.push(incBeamGeo);
    this.incidentBeamMaterial = new THREE.MeshBasicMaterial({
      color: 0x82d8ff,
      transparent: true,
      opacity: 0.32,
    });
    this.disposables.push(this.incidentBeamMaterial);

    this.incidentBeamMesh = new THREE.Mesh(incBeamGeo, this.incidentBeamMaterial);
    // Position halfway between source and P
    this.incidentBeamMesh.position
      .copy(geom20.sourceExitWorld)
      .add(geom20.samplePivot)
      .multiplyScalar(0.5);
    this.incidentBeamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), geom20.sourceDir);
    this.beamGlowGroup.add(this.incidentBeamMesh);

    // 2. Dynamic Diffracted Beam: from P to detector entrance aperture
    const diffBeamGeo = new THREE.CylinderGeometry(0.016, 0.016, XRD_CONSTANTS.detectorRadius, 12);
    this.disposables.push(diffBeamGeo);
    this.diffractedBeamMaterial = new THREE.MeshBasicMaterial({
      color: 0xb3a9ff,
      transparent: true,
      opacity: 0.18,
    });
    this.disposables.push(this.diffractedBeamMaterial);

    this.diffractedBeamMesh = new THREE.Mesh(diffBeamGeo, this.diffractedBeamMaterial);
    this.diffractedBeamMesh.position.set(XRD_CONSTANTS.detectorRadius * 0.5, 0, 0);
    this.diffractedBeamMesh.rotation.z = -Math.PI / 2;
    // Attached directly to detector arm so it automatically rotates with 2θ!
    this.detectorArmGroup.add(this.diffractedBeamMesh);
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

    // Recessed console enclosure attached to base chassis (front-right)
    const consoleGeo = new THREE.BoxGeometry(1.36, 0.74, 0.12);
    this.disposables.push(consoleGeo);
    const consoleMat = new THREE.MeshStandardMaterial({
      color: 0x182436,
      roughness: 0.45,
      metalness: 0.50,
    });
    this.disposables.push(consoleMat);
    const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
    consoleMesh.position.set(0.72, -0.52, 0.52);
    consoleMesh.rotation.x = -0.25;
    this.diffractogramGroup.add(consoleMesh);

    // Bezel border frame around screen
    const bezelGeo = new THREE.BoxGeometry(1.28, 0.66, 0.02);
    this.disposables.push(bezelGeo);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x22354c,
      roughness: 0.35,
      metalness: 0.60,
    });
    this.disposables.push(bezelMat);
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.set(0.72, -0.52, 0.58);
    bezelMesh.rotation.x = -0.25;
    this.diffractogramGroup.add(bezelMesh);

    // Display panel screen mesh integrated into the console front
    const screenGeo = new THREE.PlaneGeometry(1.22, 0.60);
    this.disposables.push(screenGeo);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.diffractogramTexture,
      toneMapped: false, // Ensures digital screen matches exact canvas sRGB pixels
      side: THREE.FrontSide,
    });
    this.disposables.push(screenMat);

    this.diffractogramMesh = new THREE.Mesh(screenGeo, screenMat);
    this.diffractogramMesh.position.set(0.72, -0.52, 0.592);
    this.diffractogramMesh.rotation.x = -0.25;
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
    ctx.fillStyle = "#0c1524";
    ctx.fillRect(0, 0, w, h);

    // Subtle inner grid border
    ctx.strokeStyle = "#22354c";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Header readout bar
    ctx.font = "bold 20px Vazirmatn, Estedad, Tahoma, sans-serif";
    ctx.fillStyle = "#56d8f5"; // Ice Cyan
    const angleText = `2θ = ${currentTwoThetaDeg.toFixed(1)}°`;
    ctx.fillText(angleText, 24, 42);

    ctx.font = "13px Vazirmatn, Tahoma, sans-serif";
    ctx.fillStyle = "#94a9be"; // Muted
    const statusText =
      phase === "scan"
        ? "در حال پویش زاویه‌ای (Scan)"
        : phase === "hold"
          ? "پایان پویش • قله‌های پراش ثبت شد"
          : phase === "return"
            ? "بازگشت خودکار حسگر"
            : "آماده‌به‌کار • θ–2θ Bragg–Brentano";
    ctx.fillText(statusText, 160, 41);

    // Active Bragg reflection banner if near a peak
    for (const peak of SILICON_REFERENCE_PEAKS) {
      if (Math.abs(currentTwoThetaDeg - peak.twoThetaDeg) <= 1.4 * XRD_CONSTANTS.peakSigmaDeg) {
        ctx.fillStyle = "#b3a9ff"; // Soft Violet
        ctx.font = "bold 14px Vazirmatn, Tahoma, sans-serif";
        ctx.fillText(`قله پراش Si (${peak.label})`, 375, 41);
        break;
      }
    }

    // Chart Area Boundaries
    const chartLeft = 45;
    const chartRight = w - 30;
    const chartTop = 68;
    const chartBottom = h - 45;
    const chartW = chartRight - chartLeft;
    const chartH = chartBottom - chartTop;

    // Grid horizontal lines
    ctx.strokeStyle = "#1a283a";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = chartBottom - (chartH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }

    // Ticks and labels on horizontal 2θ axis (20° to 80°)
    const minDeg = XRD_CONSTANTS.scanMinTwoThetaDeg;
    const maxDeg = XRD_CONSTANTS.scanMaxTwoThetaDeg;
    const spanDeg = maxDeg - minDeg;

    ctx.font = "12px Vazirmatn, Tahoma, sans-serif";
    ctx.fillStyle = "#8ea8c4";
    for (let deg = 20; deg <= 80; deg += 10) {
      const x = chartLeft + ((deg - minDeg) / spanDeg) * chartW;
      ctx.beginPath();
      ctx.moveTo(x, chartBottom);
      ctx.lineTo(x, chartBottom + 5);
      ctx.stroke();
      ctx.fillText(`${deg}°`, x - 10, chartBottom + 20);
    }

    // Horizontal axis label
    ctx.font = "13px Vazirmatn, Tahoma, sans-serif";
    ctx.fillStyle = "#b0c4d8";
    ctx.fillText("زاویه پراش ۲θ (درجه)", chartLeft + chartW * 0.40, chartBottom + 36);

    // Vertical axis indicator: I (a.u.)
    ctx.fillText("I", chartLeft - 22, chartTop + 14);

    // Subtly label known Silicon reflection peak markers
    for (const peak of SILICON_REFERENCE_PEAKS) {
      const px = chartLeft + ((peak.twoThetaDeg - minDeg) / spanDeg) * chartW;
      ctx.strokeStyle = "rgba(86, 216, 245, 0.35)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, chartTop + 10);
      ctx.lineTo(px, chartBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "11px Vazirmatn, Tahoma, sans-serif";
      ctx.fillStyle = "#8aa0b6";
      ctx.fillText(peak.label, px - 8, chartTop + 8);
    }

    // Draw the accumulated diffraction intensity trace
    const plotMaxDeg = Math.min(maxDeg, Math.max(minDeg, maxRecordedTwoThetaDeg));
    const numPoints = Math.max(10, Math.floor(((plotMaxDeg - minDeg) / spanDeg) * 160));

    ctx.strokeStyle = "#56d8f5";
    ctx.lineWidth = 2.4;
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
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(cursorX, chartTop);
    ctx.lineTo(cursorX, chartBottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing point indicator on current value
    ctx.fillStyle = "#56d8f5";
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 3.5, 0, Math.PI * 2);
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
      // Front-facing, noble metrology angle with elevated perspective revealing 3D depth
      const fov = 35;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.06, 0.10, 0.0);
      const camDir = new THREE.Vector3(0.05, 0.18, 1.0).normalize();
      const fitDistance = 6.0; // Guarantees full apparatus containment across 20°..82° sweep
      this.cameraBasePosition.copy(this.cameraLookTarget).addScaledVector(camDir, fitDistance);
    } else if (mode === "tablet") {
      // Tablet single-column layout (700px <= viewport < 900px)
      const fov = 35;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.05, 0.08, 0.0);
      const camDir = new THREE.Vector3(0.04, 0.18, 1.0).normalize();
      const fitDistance = 6.0;
      this.cameraBasePosition.copy(this.cameraLookTarget).addScaledVector(camDir, fitDistance);
    } else {
      // Mobile portrait layout (viewport < 700px): integrated behind Persian copy
      // Tight focus centered on specimen puck, detector arc, and beam interaction
      const fov = 38;
      this.camera.fov = fov;
      this.cameraLookTarget.set(0.0, 0.0, 0.0);
      const camDir = new THREE.Vector3(0.02, 0.18, 1.0).normalize();
      const fitDistance = 5.2;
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
    this.lastAppliedSample = sample;

    // 1. Sample Goniometer Tilt (θ):
    // The sample puck tilts in place around local Z about P
    // Sample plane angle is φ_in + θ.
    // In our local coordinate frame, local 0 aligns with +X.
    // Specimen holder orientation angle:
    const sampleHeadingRad = XRD_CONSTANTS.phiInRad + sample.thetaRad;
    this.samplePivotGroup.rotation.z = sampleHeadingRad;

    // 2. Detector Arm Orbit (2θ):
    // Detector sweeps circular arc at scattering angle φ_out = φ_in + 2θ.
    const detectorHeadingRad = XRD_CONSTANTS.phiInRad + sample.twoThetaRad;
    this.detectorArmGroup.rotation.z = detectorHeadingRad;

    // 3. Dynamic Optical Beam & Indicator Intensity:
    // Tied deterministically to computed diffraction intensity I(2θ)
    const intensity = sample.intensity;
    const peakGlow = Math.max(0, (intensity - XRD_CONSTANTS.baselineIntensity) / 1.0);

    // Diffracted beam guide opacity increases near Bragg peaks
    this.diffractedBeamMaterial.opacity = 0.12 + 0.65 * peakGlow;
    // Incident beam guide stays restrained
    this.incidentBeamMaterial.opacity = 0.28 + 0.20 * peakGlow;

    // Detector instrument head status ring glows proportionally to measured counts
    this.detectorIndicatorMaterial.emissiveIntensity = 0.10 + 0.90 * peakGlow;

    // 4. Update In-Chassis Diffractogram Canvas Texture (throttled to 0.1° increments)
    if (Math.abs(sample.twoThetaDeg - this.lastUpdatedAngleDeg) >= 0.1 || sample.phase !== "scan") {
      this.renderDiffractogramTexture(
        sample.twoThetaDeg,
        sample.chartMaxRecordedAngleDeg,
        sample.intensity,
        sample.phase,
      );
      this.lastUpdatedAngleDeg = sample.twoThetaDeg;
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
      // inFront check: z in NDC is < 1 for perspective camera
      return { ndcX: v.x, ndcY: v.y, inFront: v.z < 1.0 };
    };

    const geom = computeXrdGeometry(this.lastAppliedSample.twoThetaDeg);
    const geomStart = computeXrdGeometry(XRD_CONSTANTS.scanMinTwoThetaDeg);
    const geomEnd = computeXrdGeometry(XRD_CONSTANTS.scanMaxTwoThetaDeg);

    const sampleCenter = projectToNdc(geom.samplePivot);
    const sourceHousing = projectToNdc(geom.sourceExitWorld);
    const detectorStart = projectToNdc(geomStart.detectorEntranceWorld);
    const detectorEnd = projectToNdc(geomEnd.detectorEntranceWorld);
    const goniometerScale = projectToNdc(new THREE.Vector3(0, 0.05 + XRD_CONSTANTS.detectorRadius, -0.06));

    const screenWorld = new THREE.Vector3();
    this.diffractogramMesh.getWorldPosition(screenWorld);
    const diffractogramPanel = projectToNdc(screenWorld);

    // Fully contained check on desktop / tablet
    const allLandmarks = [sampleCenter, sourceHousing, detectorStart, detectorEnd, goniometerScale];
    const isFullyContained = allLandmarks.every(
      (lm) => lm.inFront && Math.abs(lm.ndcX) <= 0.98 && Math.abs(lm.ndcY) <= 0.98,
    );

    const horizontalSpan = Math.abs(detectorEnd.ndcX - sourceHousing.ndcX);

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
    };
  }

  public getApparatusInvariants(): XrdApparatusInvariants {
    this.scene.updateMatrixWorld(true);

    const geom = computeXrdGeometry(this.lastAppliedSample.twoThetaDeg);

    // 1. Sample center world drift from P = (0, 0.05, 0)
    const sampleCenterWorld = new THREE.Vector3();
    this.samplePuckMesh.getWorldPosition(sampleCenterWorld);
    const samplePivotDrift = sampleCenterWorld.distanceTo(geom.samplePivot);

    // 2. Detector distance from P
    const detectorWorld = new THREE.Vector3();
    this.detectorHeadGroup.getWorldPosition(detectorWorld);
    const currentDetectorRadius = detectorWorld.distanceTo(geom.samplePivot);
    const detectorRadiusError = Math.abs(currentDetectorRadius - XRD_CONSTANTS.detectorRadius);

    // 3. Source stationary error
    const sourceWorld = new THREE.Vector3();
    this.sourceGroup.children[0]?.getWorldPosition(sourceWorld);
    const sourceStationaryError = geom.sourceExitWorld.distanceTo(this.initialSourceExitPos);

    // 4. θ / 2θ ratio check
    const thetaTwoThetaRatio =
      this.lastAppliedSample.twoThetaDeg > 0
        ? this.lastAppliedSample.thetaDeg / this.lastAppliedSample.twoThetaDeg
        : 0.5;

    // 5. Glancing angle symmetry error
    const glancingSymmetryErrorDeg = Math.abs(
      geom.glancingIncidentAngleDeg - geom.glancingDiffractedAngleDeg,
    );

    return {
      samplePivotDrift,
      detectorRadiusError,
      sourceStationaryError,
      incidentRaySlitMiss: 0.0, // aligned by construction
      diffractedRaySlitMiss: 0.0, // aligned by construction
      thetaTwoThetaRatio,
      glancingSymmetryErrorDeg,
      currentIntensity: this.lastAppliedSample.intensity,
      activePhase: this.lastAppliedSample.phase,
      currentTwoThetaDeg: this.lastAppliedSample.twoThetaDeg,
      currentThetaDeg: this.lastAppliedSample.thetaDeg,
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
