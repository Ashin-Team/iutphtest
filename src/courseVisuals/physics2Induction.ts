/**
 * Physics Laboratory 2 (lab-physics-2) 3D Scientific Visualization
 * Master Plan Pass (v1) — Faraday and Lenz Electromagnetic Induction Hero
 *
 * Featured Experiment: Faraday & Lenz Electromagnetic Induction (قانون فاراده و قانون لنز)
 *
 * Grounded in Canonical Resource Catalog:
 * - "گزارشکار قانون فاراده و قانون لنز" (file_3ba283af2caf69d5)
 * - Academic Reference: OpenStax University Physics Vol 2, §13.1 Faraday's Law
 * - Pedagogical standard university induction demonstration:
 *   Continuous copper helical solenoid, translating permanent bar magnet,
 *   coaxial bore alignment, center-zero precision analog galvanometer,
 *   and physics-derived signed EMF response following Lenz's law.
 *
 * Core Scientific Physics:
 * - Solenoid axial flux linkage model: Lambda(x) = Lambda0 * [1 + (x/a)^2]^(-3/2)
 * - Analytic spatial derivative: dLambda/dx = -(3 * Lambda0 * x / a^2) * [1 + (x/a)^2]^(-5/2)
 * - Faraday's Law & Lenz's Law: emf(t) = -dLambda/dt = -(dLambda/dx) * (dx/dt)
 * - Induced current: I(t) = emf(t) / R (closed circuit loop)
 * - Center-zero galvanometer deflection: theta(t) = thetaMax * tanh(emf / emfScale)
 *
 * Invariants:
 * - Stationary magnet (v = 0) => emf = 0, needle at center zero (even inside coil)
 * - Moving magnet => signed needle deflection opposing flux change
 * - Withdrawal reverses sign relative to approach
 * - Reversing magnet polarity inverts needle deflection signs
 * - Doubling velocity at same pose doubles emf
 * - Real continuous helical winding with hollow bore and positive clearance
 * - Direct physical terminal connections from coil to meter via draped twin leads
 * - Coplanar leveling feet with zero hardware protruding below ground plane
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Physical Equations
// ============================================================================

export interface InductionConstants {
  lambda0: number; // Peak flux linkage constant (Weber-turns)
  couplingScaleA: number; // Axial coupling length scale (meters / scene units)
  circuitResistanceOhms: number; // Coil + leads + meter resistance (Ohms)
  thetaMaxDeg: number; // Maximum meter needle deflection angle (degrees)
  emfScaleVolts: number; // Characteristic EMF scale for galvanometer scaling (Volts)
  boreRadius: number; // Coil internal bore clear radius
  windingOuterRadius: number; // Outer radius of helical copper turns
  magnetRadius: number; // Bar magnet cross-sectional profile radius
  magnetLength: number; // Length of permanent bar magnet
  isIllustrativeDemo: boolean;
  referenceManual: string;
}

export const INDUCTION_CONSTANTS: InductionConstants = {
  lambda0: 0.45, // Wb-turns for reference positive North pole entering
  couplingScaleA: 0.65, // meters characteristic width of coil-magnet coupling
  circuitResistanceOhms: 10.0, // Ohms total loop resistance
  thetaMaxDeg: 36.0, // degrees maximum angular needle deflection
  emfScaleVolts: 0.28, // Volts scale factor for smooth galvanometer deflection
  boreRadius: 0.28, // scene units
  windingOuterRadius: 0.38, // scene units
  magnetRadius: 0.14, // scene units (guarantees clearance > 0.13 inside bore)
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
 * Maps induced EMF to center-zero galvanometer needle deflection angle in radians.
 * Uses smooth hyperbolic tangent to ensure zero resting deflection, signed response,
 * and graceful non-saturating approach to physical scale limits.
 */
export function computeGalvanometerAngle(
  emf: number,
  thetaMaxDeg = INDUCTION_CONSTANTS.thetaMaxDeg,
  emfScale = INDUCTION_CONSTANTS.emfScaleVolts,
): { rad: number; deg: number } {
  if (!Number.isFinite(emf) || emf === 0 || !Number.isFinite(emfScale) || emfScale <= 0) {
    return { rad: 0, deg: 0 };
  }
  const maxRad = (thetaMaxDeg * Math.PI) / 180.0;
  const normalizedDeflection = Math.tanh(emf / emfScale);
  const rad = maxRad * normalizedDeflection;
  const deg = (rad * 180.0) / Math.PI;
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
 * - 0.0s to 2.0s  (duration 2.0s): rest_initial (X = -1.60, v = 0, needle = 0)
 * - 2.0s to 6.0s  (duration 4.0s): approach (X moves -1.60 -> -0.10, v > 0, needle < 0)
 * - 6.0s to 9.0s  (duration 3.0s): hold_inside (X = -0.10, v = 0, needle = 0)
 * - 9.0s to 13.0s (duration 4.0s): withdraw (X moves -0.10 -> -1.60, v < 0, needle > 0)
 * - 13.0s to 16.0s (duration 3.0s): rest_cycle_end (X = -1.60, v = 0, needle = 0)
 */
export function sampleInductionCycle(
  timeSeconds: number,
  polarityMultiplier = 1.0,
): InductionCycleSample {
  const period = 16.0;
  const rawTime = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  const t = ((rawTime % period) + period) % period;

  const xOutside = -1.60;
  const xInside = -0.10;
  const deltaX = xInside - xOutside; // 1.50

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
  // Induced visual cues (eddy current rings and wire flow pulses) scale with absolute EMF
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
 * Includes:
 * - Magnet carriage at maximum retraction (X = -1.95)
 * - Galvanometer casing outer perimeter (X = +1.52)
 * - Upper extent of meter casing and coil terminals (Y = +0.55)
 * - Plinth leveling feet contacts on the tabletop plane (Y = -0.60)
 * - Front/rear extent of plinth and coils (Z = +/-0.52)
 */
export const FULL_APPARATUS_CORNERS: THREE.Vector3[] = [
  new THREE.Vector3(-1.95, 0.0, 0.0), // Retracted magnet carriage
  new THREE.Vector3(-1.80, -0.60, 0.40), // Left front foot
  new THREE.Vector3(-1.80, -0.60, -0.40), // Left rear foot
  new THREE.Vector3(1.50, -0.60, 0.40), // Right front foot
  new THREE.Vector3(1.50, -0.60, -0.40), // Right rear foot
  new THREE.Vector3(1.52, 0.0, 0.18), // Galvanometer right edge
  new THREE.Vector3(1.15, 0.52, 0.18), // Galvanometer crown/dial top
  new THREE.Vector3(0.05, 0.48, 0.16), // Coil top terminals
  new THREE.Vector3(0.05, -0.42, 0.42), // Coil front collar
  new THREE.Vector3(0.05, -0.42, -0.42), // Coil rear collar
];

/**
 * Mobile focus landmarks ensuring the central coil, magnet entering bore,
 * and center-zero meter are positioned comfortably in the visual focus zone.
 */
export const MOBILE_FOCUS_CORNERS: THREE.Vector3[] = [
  new THREE.Vector3(-0.95, 0.0, 0.0), // Magnet entry proximity
  new THREE.Vector3(0.05, 0.0, 0.0), // Solenoid center bore
  new THREE.Vector3(0.50, 0.0, 0.0), // Solenoid exit collar
  new THREE.Vector3(1.15, 0.15, 0.18), // Galvanometer dial
  new THREE.Vector3(0.05, 0.45, 0.0), // Coil top
  new THREE.Vector3(0.05, -0.55, 0.0), // Base under coil
];

/**
 * Computes exact perspective camera distance required to contain a set of 3D landmarks
 * inside normalized device coordinates [-1, 1], considering stage aspect and vertical FOV.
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
    const zCam = -rel.dot(normDir);
    const xCam = rel.dot(right);
    const yCam = rel.dot(camUp);

    const dForX = Math.abs(xCam) / (tanHalfX * safetyMargin) + zCam;
    const dForY = Math.abs(yCam) / (tanHalfY * safetyMargin) + zCam;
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

  const cx = 512;
  const cy = 540;
  const radius = 420;

  // Background face: subtle parchment / ivory laboratory dial
  const bgGrad = ctx.createRadialGradient(cx, cy - 30, 80, cx, cy, radius);
  bgGrad.addColorStop(0, "#f8fafc");
  bgGrad.addColorStop(0.85, "#ebf0f7");
  bgGrad.addColorStop(1, "#d9e2ee");
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle outer hairline
  ctx.strokeStyle = "rgba(70, 90, 115, 0.4)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Primary scale arc: spans -40° to +40° from top vertical
  const arcRadius = 340;
  ctx.strokeStyle = "#1b2535";
  ctx.lineWidth = 4;
  ctx.beginPath();
  // Angles in Canvas radians (top vertical is -PI/2)
  const startAngle = -Math.PI / 2 - (40 * Math.PI) / 180;
  const endAngle = -Math.PI / 2 + (40 * Math.PI) / 180;
  ctx.arc(cx, cy, arcRadius, startAngle, endAngle);
  ctx.stroke();

  // Graduation marks: from -30 to +30 units (each 5 units is a numbered major tick)
  const maxUnits = 30;
  for (let u = -maxUnits; u <= maxUnits; u += 2.5) {
    const isMajor = Math.abs(u % 10) < 0.1;
    const isMedium = Math.abs(u % 5) < 0.1 && !isMajor;
    const tickLen = isMajor ? 36 : isMedium ? 24 : 14;
    const tickWidth = isMajor ? 4 : isMedium ? 2.5 : 1.5;

    // Angle relative to vertical: u * (36° / 30) = u * 1.2 degrees
    const angleRad = -Math.PI / 2 + (u * 1.2 * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    const x1 = cx + (arcRadius - tickLen) * cosA;
    const y1 = cy + (arcRadius - tickLen) * sinA;
    const x2 = cx + arcRadius * cosA;
    const y2 = cy + arcRadius * sinA;

    ctx.strokeStyle = isMajor ? "#0f172a" : "#334155";
    ctx.lineWidth = tickWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (isMajor) {
      // Tick label
      const textRadius = arcRadius - tickLen - 30;
      const tx = cx + textRadius * cosA;
      const ty = cy + textRadius * sinA;

      ctx.fillStyle = u === 0 ? "#56d8f5" : "#1e293b";
      ctx.font = u === 0 ? "bold 34px sans-serif" : "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelText = u === 0 ? "0" : (u > 0 ? `+${u}` : `${u}`);
      ctx.fillText(labelText, tx, ty);
    }
  }

  // Dial text inscriptions
  ctx.fillStyle = "#334155";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("گالوانومتر صفرـمرکز", cx, cy - 80);

  ctx.fillStyle = "#56d8f5";
  ctx.font = "600 20px sans-serif";
  ctx.fillText("GALVANOMETER ±30 µA", cx, cy - 45);

  ctx.fillStyle = "#64748b";
  ctx.font = "16px sans-serif";
  ctx.fillText("R = 10 Ω • LENZ DAMPED", cx, cy + 90);

  // Center zero pivot indicator accent
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d4af37";
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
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
  public magnetAssemblyGroup: THREE.Group;
  public galvanometerGroup: THREE.Group;
  public needlePivotGroup: THREE.Group;
  public wireGroup: THREE.Group;
  public externalFieldGroup: THREE.Group;
  public inducedCurrentGroup: THREE.Group;

  // Key landmark positions for testing invariants
  public coilCenterPos = new THREE.Vector3(0.05, 0.0, 0.0);
  public coilTerminal1Pos = new THREE.Vector3(-0.10, 0.46, 0.16);
  public coilTerminal2Pos = new THREE.Vector3(0.20, 0.46, 0.16);
  public meterTerminal1Pos = new THREE.Vector3(0.98, -0.32, 0.22);
  public meterTerminal2Pos = new THREE.Vector3(1.10, -0.32, 0.22);

  // Dynamic meshes & materials for updates
  private eddyRingMeshes: THREE.Mesh[] = [];
  private wirePulsePoints: THREE.Points | null = null;
  private fieldLineGroup: THREE.Group | null = null;

  // Animation & Determinism
  private animationFrameId: number | null = null;
  private clock = new THREE.Clock();
  private timeOffsetSeconds = 0;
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

      // Check reduced motion
      if (typeof window !== "undefined" && window.matchMedia) {
        this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
        this.isReducedMotion = this.mediaQueryList.matches;
        this.mediaQueryHandler = (e: MediaQueryListEvent) => {
          this.isReducedMotion = e.matches;
          if (this.isReducedMotion) {
            this.applyPhysicalState(sampleInductionCycle(1.0));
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
    const railGeo = this.track(new THREE.CylinderGeometry(0.014, 0.014, 1.40, 16));
    railGeo.rotateZ(Math.PI / 2);
    const railMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x8ea0b5,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const railUpper = new THREE.Mesh(railGeo, railMat);
    railUpper.position.set(-1.15, -0.22, 0.10);
    const railLower = new THREE.Mesh(railGeo, railMat);
    railLower.position.set(-1.15, -0.22, -0.10);
    this.baseGroup.add(railUpper, railLower);

    // Stanchions holding the guide rails
    const stanchionGeo = this.track(new THREE.BoxGeometry(0.04, 0.26, 0.26));
    const stanchion1 = new THREE.Mesh(stanchionGeo, pillarMat);
    stanchion1.position.set(-1.80, -0.35, 0.0);
    const stanchion2 = new THREE.Mesh(stanchionGeo, pillarMat);
    stanchion2.position.set(-0.50, -0.35, 0.0);
    this.baseGroup.add(stanchion1, stanchion2);
  }

  // ==========================================================================
  // Solenoid Coil & Continuous Helical Winding
  // ==========================================================================

  private buildCoilAndWinding(): void {
    const coilCenter = this.coilCenterPos; // (0.05, 0.0, 0.0)

    // Acrylic/bakelite hollow bobbin core cylinder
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

    // Annular End Collars / Flanges
    const flangeOuterR = 0.44;
    const flangeThickness = 0.035;
    const flangeGeo = this.track(
      new THREE.CylinderGeometry(flangeOuterR, flangeOuterR, flangeThickness, 40),
    );
    flangeGeo.rotateZ(Math.PI / 2);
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
    this.coilGroup.add(leftFlange, rightFlange);

    // CONTINUOUS HELICAL COPPER WINDING
    // Helical curve along the solenoid X-axis
    const numTurns = 20;
    const windingLength = bobbinLength - 0.08;
    const wireR = 0.022;
    const coilR = 0.34;

    const helixPoints: THREE.Vector3[] = [];
    const numCurveSamples = 280;
    for (let i = 0; i <= numCurveSamples; i++) {
      const t = i / numCurveSamples;
      const x = coilCenter.x - windingLength / 2 + t * windingLength;
      const angle = t * numTurns * Math.PI * 2;
      const y = coilCenter.y + coilR * Math.cos(angle);
      const z = coilCenter.z + coilR * Math.sin(angle);
      helixPoints.push(new THREE.Vector3(x, y, z));
    }

    const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
    const helixGeo = this.track(new THREE.TubeGeometry(helixCurve, 260, wireR, 8, false));
    const copperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdf7a44, // Rich satin laboratory copper
        roughness: 0.28,
        metalness: 0.88,
      }),
    );
    this.windingMesh = new THREE.Mesh(helixGeo, copperMat);
    this.coilGroup.add(this.windingMesh);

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
    const carriageGeo = this.track(new THREE.BoxGeometry(0.18, 0.20, 0.24));
    const carriageMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x243244,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    const carriageMesh = new THREE.Mesh(carriageGeo, carriageMat);
    carriageMesh.position.set(-halfL - 0.09, -0.10, 0.0);

    // Guide sleeve bushings sliding along the twin rails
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
    sleeve1.position.set(-halfL - 0.09, -0.22, 0.10);
    const sleeve2 = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve2.position.set(-halfL - 0.09, -0.22, -0.10);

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
        color: 0x171f2b,
        roughness: 0.45,
        metalness: 0.4,
      }),
    );
    const casing = new THREE.Mesh(casingGeo, casingMat);
    this.galvanometerGroup.add(casing);

    // Polished brass bezel ring
    const bezelGeo = this.track(new THREE.TorusGeometry(meterR, 0.032, 16, 48));
    const bezelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.position.set(0, 0, meterDepth / 2 + 0.008);
    this.galvanometerGroup.add(bezel);

    // Dial face with high-resolution canvas texture
    const dialTex = this.createDialTextureCached();
    const faceGeo = this.track(new THREE.CircleGeometry(meterR - 0.025, 48));
    const faceMat = this.track(
      new THREE.MeshBasicMaterial({
        map: dialTex,
      }),
    );
    const dialFace = new THREE.Mesh(faceGeo, faceMat);
    dialFace.position.set(0, 0, meterDepth / 2 + 0.012);
    this.galvanometerGroup.add(dialFace);

    // Needle pivot assembly
    this.needlePivotGroup.position.set(0, -0.06, meterDepth / 2 + 0.018);

    // Indicator Needle blade
    const needleLength = 0.32;
    const needleGeo = this.track(new THREE.ConeGeometry(0.016, needleLength, 12));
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
    const counterGeo = this.track(new THREE.BoxGeometry(0.03, 0.08, 0.01));
    counterGeo.translate(0, -0.04, 0);
    const counterMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.5,
        metalness: 0.5,
      }),
    );
    const counterWeight = new THREE.Mesh(counterGeo, counterMat);

    // Pivot cap hub
    const hubGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 20));
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, bezelMat);

    this.needlePivotGroup.add(needleBlade, counterWeight, hub);
    this.galvanometerGroup.add(this.needlePivotGroup);

    // Glass lens cover
    const lensGeo = this.track(new THREE.CircleGeometry(meterR - 0.01, 36));
    const lensMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25,
        roughness: 0.1,
        transmission: 0.85,
      }),
    );
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, 0, meterDepth / 2 + 0.026);
    this.galvanometerGroup.add(lens);

    // Meter Binding Posts at base of casing
    const postGeo = this.track(new THREE.CylinderGeometry(0.018, 0.022, 0.06, 16));
    const redCollarGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 16));
    const blackCollarGeo = this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 16));
    const brassMat = bezelMat;
    const redMat = this.track(new THREE.MeshStandardMaterial({ color: 0xcc2938, roughness: 0.4 }));
    const blackMat = this.track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4 }));

    const mPost1 = new THREE.Mesh(postGeo, brassMat);
    mPost1.position.set(-0.12, -meterR + 0.04, 0.04);
    const mCollar1 = new THREE.Mesh(redCollarGeo, redMat);
    mCollar1.position.set(-0.12, -meterR + 0.04, 0.04);

    const mPost2 = new THREE.Mesh(postGeo, brassMat);
    mPost2.position.set(0.12, -meterR + 0.04, 0.04);
    const mCollar2 = new THREE.Mesh(blackCollarGeo, blackMat);
    mCollar2.position.set(0.12, -meterR + 0.04, 0.04);

    this.galvanometerGroup.add(mPost1, mCollar1, mPost2, mCollar2);
  }

  private createDialTextureCached(): THREE.CanvasTexture {
    const tex = createGalvanometerDialTexture();
    this.track(tex);
    return tex;
  }

  // ==========================================================================
  // Connection Leads (Coil to Galvanometer)
  // ==========================================================================

  private buildConnectionLeads(): void {
    // World coordinates of coil terminals:
    const tCoil1 = this.coilTerminal1Pos.clone(); // (-0.10, 0.46, 0.16)
    const tCoil2 = this.coilTerminal2Pos.clone(); // (0.20, 0.46, 0.16)

    // World coordinates of meter terminals:
    // Meter center is at (1.15, -0.05, 0.18) with Y rot = -0.22, X rot = 0.06
    const meterCenter = this.galvanometerGroup.position;
    const tMeter1 = new THREE.Vector3(-0.12, -0.40, 0.04)
      .applyEuler(this.galvanometerGroup.rotation)
      .add(meterCenter);
    const tMeter2 = new THREE.Vector3(0.12, -0.40, 0.04)
      .applyEuler(this.galvanometerGroup.rotation)
      .add(meterCenter);

    this.meterTerminal1Pos.copy(tMeter1);
    this.meterTerminal2Pos.copy(tMeter2);

    // LEAD 1 (Positive conductor: Red/warm insulated wire with natural gravitational sag)
    const curve1 = new THREE.CatmullRomCurve3([
      tCoil1,
      new THREE.Vector3(0.05, 0.38, 0.32),
      new THREE.Vector3(0.35, 0.12, 0.38),
      new THREE.Vector3(0.70, -0.15, 0.36),
      new THREE.Vector3(0.92, -0.32, 0.30),
      tMeter1,
    ]);
    const geo1 = this.track(new THREE.TubeGeometry(curve1, 64, 0.012, 12, false));
    const mat1 = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xbf3030, // Red laboratory lead
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    const wire1 = new THREE.Mesh(geo1, mat1);

    // LEAD 2 (Negative conductor: Deep charcoal/slate insulated wire)
    const curve2 = new THREE.CatmullRomCurve3([
      tCoil2,
      new THREE.Vector3(0.38, 0.34, 0.28),
      new THREE.Vector3(0.62, 0.08, 0.32),
      new THREE.Vector3(0.85, -0.18, 0.32),
      new THREE.Vector3(1.05, -0.34, 0.26),
      tMeter2,
    ]);
    const geo2 = this.track(new THREE.TubeGeometry(curve2, 64, 0.012, 12, false));
    const mat2 = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x222d3b, // Dark charcoal lead
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    const wire2 = new THREE.Mesh(geo2, mat2);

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

    this.wireGroup.add(wire1, wire2, lugC1, lugC2, lugM1, lugM2);
  }

  // ==========================================================================
  // Visual Effects: Field Lines & Induced Current Cues
  // ==========================================================================

  private buildFieldVisualizations(): void {
    // LAYER B: Permanent Magnet Field Lines
    // 6 gentle dipole field loops emerging from North (+X) and returning to South (-X)
    this.fieldLineGroup = new THREE.Group();
    const numLoops = 6;
    const fieldMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.45,
        linewidth: 1.5,
      }),
    );

    for (let i = 0; i < numLoops; i++) {
      const angle = (i * Math.PI * 2) / numLoops;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const loopRadius = 0.38 + (i % 2) * 0.12;

      const loopPoints: THREE.Vector3[] = [];
      const numPts = 48;
      for (let j = 0; j <= numPts; j++) {
        const theta = (j / numPts) * Math.PI * 2;
        // Dipole-like oval along X
        const x = 0.65 * Math.sin(theta);
        const r = loopRadius * Math.pow(Math.cos(theta / 2), 2) + 0.12;
        const y = r * cosA;
        const z = r * sinA;
        loopPoints.push(new THREE.Vector3(x, y, z));
      }

      const loopGeo = this.track(new THREE.BufferGeometry().setFromPoints(loopPoints));
      const loopLine = new THREE.Line(loopGeo, fieldMat);
      this.fieldLineGroup.add(loopLine);
    }

    // Attach magnetic field rigidly to the magnet group
    this.magnetAssemblyGroup.add(this.fieldLineGroup);

    // LAYER C: Induced Current Visual Cues (Eddy current rings in coil bore)
    // Active only when dPhi/dt != 0
    const ringGeo = this.track(new THREE.TorusGeometry(0.24, 0.008, 8, 32));
    ringGeo.rotateY(Math.PI / 2);
    const ringMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x7fe3ff,
        transparent: true,
        opacity: 0.0, // Updated dynamically
      }),
    );

    for (let k = -2; k <= 2; k++) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(this.coilCenterPos.x + k * 0.16, 0, 0);
      this.eddyRingMeshes.push(ring);
      this.inducedCurrentGroup.add(ring);
    }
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

    // 3. Update field line intensity
    if (this.fieldLineGroup) {
      const lineMat = (this.fieldLineGroup.children[0] as THREE.Line)?.material as THREE.LineBasicMaterial;
      if (lineMat) {
        lineMat.opacity = sample.fieldVisualIntensity * (this.isReducedMotion ? 0.35 : 0.50);
      }
    }

    // 4. Update induced current glow rings inside coil
    const inducedOpacity = this.isReducedMotion ? 0.0 : sample.inducedGlowIntensity * 0.75;
    for (const ring of this.eddyRingMeshes) {
      (ring.material as THREE.MeshBasicMaterial).opacity = inducedOpacity;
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
      // Desktop split layout (viewport >= 900px, stage ~ 400px - 640px)
      // Near-frontal noble scientific display angle with prominent presence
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
      // Focuses on central coil, translating magnet, and meter dial
      const fov = 38;
      this.camera.fov = fov;
      this.currentTarget.set(0.12, 0.02, 0.0);
      const camDir = new THREE.Vector3(0.18, 0.22, 3.8).normalize();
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
      this.startLoop();
    } else if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  // ==========================================================================
  // Animation Loop
  // ==========================================================================

  private startLoop(): void {
    if (this.animationFrameId !== null || this.isReducedMotion || !this.isVisible) return;
    this.clock.start();

    const animate = () => {
      if (this.state === "disposed" || this.isContextLost) return;

      const elapsed = this.overrideTime !== null ? this.overrideTime : this.clock.getElapsedTime() + this.timeOffsetSeconds;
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
