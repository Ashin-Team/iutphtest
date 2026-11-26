/**
 * Modern Physics Laboratory (lab-modern-physics) 3D Scientific Visualization
 * Thomson Specific Charge (e/m) Experiment & Helmholtz Coils Apparatus (V4)
 *
 * Course: lab-modern-physics | آزمایشگاه فیزیک جدید
 * Featured Experiment: Thomson e/m Determination (آزمایش تامسون — تعیین نسبت بار به جرم الکترون)
 *
 * Primary Scientific Source:
 * - "دستورکار آزمایشگاه فیزیک جدید", دانشگاه صنعتی اصفهان (شهریور ۱۳۹۸), Experiment 2 (pp. 9–12).
 * - NIST CODATA 2022 Reference Value: |e/m_e| = 1.75882000838e11 C/kg (signed q/m_e = -1.75882000838e11 C/kg).
 *
 * Scientific & Coordinate Architecture:
 * - Right-handed THREE coordinate system: X horizontal, Y vertical (tabletop Y = 0), Z depth.
 * - Fixed straight-on frontal camera along +Z looking toward -Z (yaw = pitch = roll = 0),
 *   with zero pointer/mouse/touch sensitivity and zero automatic camera rotation.
 * - Coaxial Helmholtz coil pair: R = 0.150 m (R_model = 1.50), N = 130 turns, separation a = R = 1.50.
 *   Coils lie in XY planes at Z = +0.75 and Z = -0.75, generating axial magnetic field B = k * I along Z.
 * - Stationary electron gun inside evacuated glass envelope launches electrons along +X from muzzle.
 *   Lorentz force on negative electron in +Z magnetic field curves trajectory upward (+Y) in XY plane:
 *     center = muzzle + (0, r_model, 0), x = muzzle.x + r * sin(θ), y = muzzle.y + r * (1 - cos(θ)).
 *   Note: The center-field circular orbit approximation is pedagogical for this course hero;
 *   illustrative housing dimensions (copper winding thickness, controller enclosure) are kept distinct from SI physics.
 * - Mechanical Load Path:
 *   tabletop (Y=0) -> brass/rubber leveling feet -> dark graphite plinth & machined deck ->
 *   contoured coil cradles & longitudinal saddle rails -> graphite coil bobbins & outer flanges;
 *   deck -> recessed tube socket -> continuous blown-glass bulb & neck -> centered ceramic stem ->
 *   gun mounting yoke -> hollow electron gun assembly;
 *   deck -> subordinate right controller housing -> knurled terminals -> insulated cables -> coil terminal boots.
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Pure Analytical Physics Functions
// ============================================================================

export interface ThomsonConstants {
  electronSpecificChargeMagnitude: number; // 1.75882000838e11 C/kg (CODATA 2022)
  mu0: number; // 4π * 1e-7 H/m
  speedOfLight: number; // 299792458 m/s
  coilTurnsN: number; // 130 turns per coil
  coilRadiusM: number; // 0.150 m
  coilSeparationM: number; // 0.150 m
  helmholtzFieldFactorK: number; // μ0 * (4/5)^(3/2) * (N / R) ≈ 7.79286114e-4 T/A
  helmholtzFieldFactorKSquared: number;
  defaultAcceleratingVoltageV: number; // 250.0 V
  focusingCylinderVoltageW: number; // 10.0 V
  minDemonstrationCurrentA: number; // 1.0 A
  maxDemonstrationCurrentA: number; // 2.0 A
  referenceMeasurementCurrentA: number; // 1.7 A
  cycleDurationSeconds: number; // 12.0 s smooth active loop
  modelScale: number; // 10 model units per meter
  isIllustrativeDemo: boolean;
  referenceSource: string;
}

const MU0 = 4.0 * Math.PI * 1e-7;
const TURNS = 130;
const RADIUS_M = 0.150;
const HELMHOLTZ_FACTOR = MU0 * Math.pow(0.8, 1.5) * (TURNS / RADIUS_M);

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
  minDemonstrationCurrentA: 1.0,
  maxDemonstrationCurrentA: 2.0,
  referenceMeasurementCurrentA: 1.7,
  cycleDurationSeconds: 12.0,
  modelScale: 10.0,
  isIllustrativeDemo: true,
  referenceSource: "دستورکار آزمایشگاه فیزیک جدید، دانشگاه صنعتی اصفهان (شهریور ۱۳۹۸)",
};

export function computeHelmholtzCenterField(
  currentA: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number {
  if (!Number.isFinite(currentA)) return 0;
  return constants.helmholtzFieldFactorK * currentA;
}

export function calculateElectronSpeed(
  acceleratingV: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return 0;
  return Math.sqrt(2 * constants.electronSpecificChargeMagnitude * acceleratingV);
}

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

export function calculateIdealCurrentForRadius(
  acceleratingV: number,
  radiusM: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): number | null {
  if (!Number.isFinite(acceleratingV) || acceleratingV <= 0) return null;
  if (!Number.isFinite(radiusM) || radiusM <= 0) return null;

  const speed = calculateElectronSpeed(acceleratingV, constants);
  const denominator =
    constants.electronSpecificChargeMagnitude * constants.helmholtzFieldFactorK * radiusM;
  if (denominator <= 0) return null;

  return speed / denominator;
}

// ============================================================================
// 2. Smooth Periodic Active Cycle Sampler & Parametric Anchor Model
// ============================================================================

export type ThomsonPhaseName =
  | "measurement-hold"
  | "ramp-to-large"
  | "large-orbit-hold"
  | "ramp-to-compact"
  | "compact-orbit-hold"
  | "return-to-benchmark";

export interface ThomsonCycleSample {
  timeSeconds: number;
  phase: ThomsonPhaseName;
  currentA: number;
  fieldTesla: number;
  fieldMilliTesla: number;
  acceleratingVoltageV: number;
  electronSpeedMs: number;
  radiusM: number | null;
  radiusCm: number | null;
  diameterCm: number | null;
  orbitRadiusModel: number;
  orbitCenterModelY: number;
  isBeamActive: boolean;
  beamArcSweep: number;
  beamOpacity: number;
  indicatorActive: boolean;
  indicatorOpacity: number;
  indicatorSeparationModel: number;
  knobRotationRad: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Single source of truth for apparatus dimensions & attachment anchors
// Shared centerline for coils, bulb, neck, socket, stem, and gun housing is apparatusCenterX.
// The compact horizontal gun barrel is balanced over apparatusCenterX (spanning [-0.075, +0.055]),
// so the gun, vertical stem, and circular orbit all read aligned on the shared visual centerline
// while the electron beam still launches tangentially along +X from the physical muzzle exit.
const APPARATUS_CENTER_X = -0.62;
const GUN_BARREL_LENGTH = 0.13;
const GUN_MUZZLE_OFFSET_X = 0.055; // Slight forward exit past centerline so barrel mass balances evenly

export const THOMSON_MODEL_ANCHORS = {
  apparatusCenterX: APPARATUS_CENTER_X,
  assemblyX: APPARATUS_CENTER_X,
  feetHeight: 0.055,
  chassisBottomY: 0.055,
  chassisHeight: 0.185,
  deckHeight: 0.08,
  deckTopY: 0.32, // 0.055 + 0.185 + 0.08
  baseWidth: 4.76,
  baseDepth: 1.96,
  bulbCenterY: 1.95,
  bulbRadius: 0.95,
  neckRadius: 0.195,
  neckInsertY: 0.40,
  socketTopY: 0.49,
  gunBarrelLength: GUN_BARREL_LENGTH,
  gunMuzzleOffsetX: GUN_MUZZLE_OFFSET_X,
  gunMuzzleX: APPARATUS_CENTER_X + GUN_MUZZLE_OFFSET_X,
  gunMuzzleY: 1.25, // bulbCenterY - 0.70
  gunMuzzleZ: 0.0,
  gunBarrelOuterRadius: 0.058,
  gunBarrelInnerRadius: 0.034,
  gunBarrelRadius: 0.058,
  gunStemTopY: 1.192, // gunMuzzleY - gunBarrelOuterRadius
  coilRadiusModel: 1.50,
  coilInnerRadiusModel: 1.425,
  coilOuterRadiusModel: 1.575,
  coilSeparationModel: 1.50,
  coilAZ: 0.75,
  coilBZ: -0.75,
  controllerCenterX: 1.66,
  controllerWidth: 1.10,
  controllerHeight: 0.86,
  controllerDepth: 1.06,
  controllerCenterZ: 0.06,
  measurementPlaneZ: 0.0, // Schematic optical diameter cue in Z=0 orbit plane
} as const;

/**
 * Pure deterministic sampler for the calm 12-second active Thomson cycle.
 * Begins at t = 0.0 s in the 1.70 A measurement benchmark with C1 wrap continuity
 * to t = 12.0 s, eliminating dark standby and first-frame jumps.
 */
export function sampleThomsonCycle(
  tSeconds: number,
  constants: ThomsonConstants = THOMSON_CONSTANTS,
): ThomsonCycleSample {
  const totalDuration = constants.cycleDurationSeconds;
  const t = ((tSeconds % totalDuration) + totalDuration) % totalDuration;
  const V = constants.defaultAcceleratingVoltageV;
  const speed = calculateElectronSpeed(V, constants);

  let phase: ThomsonPhaseName = "measurement-hold";
  let currentA = 1.70;
  let indicatorOpacity = 1.0;

  if (t < 1.40) {
    phase = "measurement-hold";
    currentA = 1.70;
    indicatorOpacity = t < 0.90 ? 1.0 : 1.0 - smoothstep(0.90, 1.40, t);
  } else if (t < 3.90) {
    phase = "ramp-to-large";
    currentA = 1.70 - 0.70 * smoothstep(1.40, 3.90, t);
    indicatorOpacity = 0.0;
  } else if (t < 5.30) {
    phase = "large-orbit-hold";
    currentA = 1.00;
    indicatorOpacity = 0.0;
  } else if (t < 7.80) {
    phase = "ramp-to-compact";
    currentA = 1.00 + 1.00 * smoothstep(5.30, 7.80, t);
    indicatorOpacity = 0.0;
  } else if (t < 9.20) {
    phase = "compact-orbit-hold";
    currentA = 2.00;
    indicatorOpacity = 0.0;
  } else if (t < 11.20) {
    phase = "return-to-benchmark";
    currentA = 2.00 - 0.30 * smoothstep(9.20, 11.20, t);
    indicatorOpacity = 0.0;
  } else {
    phase = "measurement-hold";
    currentA = 1.70;
    indicatorOpacity = t < 11.60 ? smoothstep(11.20, 11.60, t) : 1.0;
  }

  const B = computeHelmholtzCenterField(currentA, constants);
  const radiusM = calculateElectronOrbitRadius(V, currentA, constants);
  const radiusCm = radiusM !== null ? radiusM * 100.0 : null;
  const diameterCm = radiusCm !== null ? radiusCm * 2.0 : null;

  // Derived strictly from physical analytical radius (no hard-coded visual fallback)
  const orbitRadiusModel = (radiusM ?? 0.04025) * constants.modelScale;
  const orbitCenterModelY = THOMSON_MODEL_ANCHORS.gunMuzzleY + orbitRadiusModel;

  const currentFrac = Math.max(0, Math.min(1, (currentA - 0.8) / 1.4));
  const knobRotationRad = 0.95 - currentFrac * 1.9;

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
    isBeamActive: true,
    beamArcSweep: 1.0,
    beamOpacity: 0.90,
    indicatorActive: indicatorOpacity > 0.01,
    indicatorOpacity,
    indicatorSeparationModel: orbitRadiusModel * 2.0,
    knobRotationRad,
  };
}

// ============================================================================
// 3. Coordinate System & Geometry Invariants Helper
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
  maxOrbitDistanceFromBulbCenter: number;
  baseFeetLowestY: number;
}

export function computeThomsonGeometry(
  sample: ThomsonCycleSample,
  baseWorldOffset = new THREE.Vector3(0, 0, 0),
): ThomsonGeometryDiagnostics {
  const a = THOMSON_MODEL_ANCHORS;
  const muzzle = new THREE.Vector3(a.gunMuzzleX, a.gunMuzzleY, a.gunMuzzleZ).add(baseWorldOffset);
  const center = new THREE.Vector3(a.gunMuzzleX, sample.orbitCenterModelY, a.gunMuzzleZ).add(
    baseWorldOffset,
  );

  const r = sample.orbitRadiusModel;
  const top = center.clone().add(new THREE.Vector3(0, r, 0));
  const left = center.clone().add(new THREE.Vector3(-r, 0, 0));
  const right = center.clone().add(new THREE.Vector3(r, 0, 0));

  const bulbCenter = new THREE.Vector3(a.assemblyX, a.bulbCenterY, 0).add(baseWorldOffset);
  const coilACenter = new THREE.Vector3(a.assemblyX, a.bulbCenterY, a.coilAZ).add(baseWorldOffset);
  const coilBCenter = new THREE.Vector3(a.assemblyX, a.bulbCenterY, a.coilBZ).add(baseWorldOffset);
  const coilBottomY = a.bulbCenterY - a.coilOuterRadiusModel + baseWorldOffset.y;

  // Worst-case distance across all continuous angles θ ∈ [0, 2π)
  const deltaX = center.x - bulbCenter.x;
  const deltaY = center.y - bulbCenter.y;
  const maxOrbitDistanceFromBulbCenter = r + Math.hypot(deltaX, deltaY);
  const isOrbitInsideBulb = maxOrbitDistanceFromBulbCenter < a.bulbRadius;

  return {
    gunMuzzleWorld: muzzle,
    orbitCenterWorld: center,
    orbitRadiusWorld: r,
    orbitTopWorld: top,
    orbitLeftWorld: left,
    orbitRightWorld: right,
    coilACenterWorld: coilACenter,
    coilBCenterWorld: coilBCenter,
    coilSeparationWorld: Math.abs(a.coilAZ - a.coilBZ),
    coilBottomLowestWorldY: coilBottomY,
    bulbCenterWorld: bulbCenter,
    bulbRadiusWorld: a.bulbRadius,
    isOrbitInsideBulb,
    maxOrbitDistanceFromBulbCenter,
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

interface AnchorRefs {
  frontCoilTermPos: THREE.Vector3;
  rearCoilTermPos: THREE.Vector3;
  ctrlPosTermPos: THREE.Vector3;
  ctrlNegTermPos: THREE.Vector3;
}

export class ThomsonElectronBeamScene implements CourseVisualScene {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Run Eligibility & State
  private state: CourseVisualState = "loading";
  private isRunning = false;
  private isDisposed = false;
  private isContextLost = false;
  private isDocumentVisible = true;
  private isIntersecting = true;
  private isReducedMotion = false;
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

  // Named Scene Graph Groups
  private rootGroup: THREE.Group;
  private lightingGroup: THREE.Group;
  private baseGroup: THREE.Group;
  private coilsGroup: THREE.Group;
  private bulbGroup: THREE.Group;
  private gunGroup: THREE.Group;
  private trackGroup: THREE.Group;
  private controllerGroup: THREE.Group;
  private cablesGroup: THREE.Group;
  private measurementGroup: THREE.Group;

  // Dynamic Readout & Controls
  private knobGroup: THREE.Group | null = null;
  private readoutCanvas: HTMLCanvasElement | null = null;
  private readoutTexture: THREE.CanvasTexture | null = null;
  private readoutMaterial: THREE.MeshBasicMaterial | null = null;
  private lastRenderedReadoutKey = "";
  private readoutUpdateCount = 0;

  // Pre-allocated Beam Buffers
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

  // Schematic Optical Diameter Cue (Z = 0 orbit plane)
  private cueLine: THREE.LineSegments | null = null;
  private cueLineMat: THREE.LineBasicMaterial | null = null;
  private cueLabelSprite: THREE.Mesh | null = null;
  private cueLabelCanvas: HTMLCanvasElement | null = null;
  private cueLabelTexture: THREE.CanvasTexture | null = null;
  private cueLabelMat: THREE.MeshBasicMaterial | null = null;
  private lastCueLabelText = "";

  // Stable Apparatus Bounds & Cable Terminal Anchors
  private apparatusBounds = new THREE.Box3();
  private anchorRefs: AnchorRefs = {
    frontCoilTermPos: new THREE.Vector3(),
    rearCoilTermPos: new THREE.Vector3(),
    ctrlPosTermPos: new THREE.Vector3(),
    ctrlNegTermPos: new THREE.Vector3(),
  };
  private cableCurves: THREE.CatmullRomCurve3[] = [];

  private disposables: Array<{ dispose: () => void }> = [];
  private lastAppliedSample: ThomsonCycleSample;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = "thomsonRoot";
    this.lightingGroup = new THREE.Group();
    this.lightingGroup.name = "thomsonLighting";
    this.baseGroup = new THREE.Group();
    this.baseGroup.name = "thomsonBase";
    this.coilsGroup = new THREE.Group();
    this.coilsGroup.name = "thomsonHelmholtzCoils";
    this.bulbGroup = new THREE.Group();
    this.bulbGroup.name = "thomsonGlassBulb";
    this.gunGroup = new THREE.Group();
    this.gunGroup.name = "thomsonElectronGun";
    this.trackGroup = new THREE.Group();
    this.trackGroup.name = "thomsonElectronBeam";
    this.controllerGroup = new THREE.Group();
    this.controllerGroup.name = "thomsonController";
    this.cablesGroup = new THREE.Group();
    this.cablesGroup.name = "thomsonCables";
    this.measurementGroup = new THREE.Group();
    this.measurementGroup.name = "thomsonMeasurementCue";

    this.scene.add(this.lightingGroup);
    this.rootGroup.add(
      this.baseGroup,
      this.coilsGroup,
      this.bulbGroup,
      this.gunGroup,
      this.trackGroup,
      this.controllerGroup,
      this.cablesGroup,
      this.measurementGroup,
    );
    this.scene.add(this.rootGroup);

    // Initialize at t = 0.0 so initial paint and first RAF frame match identically
    this.accumulatedTimeSeconds = 0.0;
    this.lastAppliedSample = sampleThomsonCycle(0.0);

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

    const canvas = document.createElement("canvas");
    canvas.className = "modern-physics-thomson-hero-canvas";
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
    } catch {
      this.cleanupFailedMount();
      return;
    }

    try {
      this.setupLighting();
      this.buildBaseAndFeet();
      this.buildHelmholtzCoilsAndCradles();
      this.buildGlassBulbAndSocket();
      this.buildElectronGunAssembly();
      this.buildElectronTrajectory();
      this.buildControllerModule();
      this.buildConnectedCables();
      this.buildSchematicMeasurementCue();

      this.computeStableApparatusBounds();
      this.applyPhysicalState(sampleThomsonCycle(0.0));

      this.setupEventListeners();
      this.handleResize();

      this.isDocumentVisible = typeof document === "undefined" || !document.hidden;
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.evaluateRunState();
      this.container.setAttribute("data-ready", "true");
      (
        this.container as HTMLElement & { __modernPhysicsThomsonSim?: ThomsonElectronBeamScene }
      ).__modernPhysicsThomsonSim = this;
    } catch (err) {
      this.cleanupFailedMount(err instanceof Error ? err.message : String(err));
    }
  }

  private cleanupFailedMount(errorMsg?: string): void {
    this.stopAnimationLoop();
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
    const fallback = this.container.querySelector(".course-static-fallback") as HTMLElement | null;
    if (fallback) fallback.removeAttribute("hidden");
  }

  // ==========================================================================
  // Lighting (Restrained Academic Palette — Neutral Key + Warm Copper + Soft Rim)
  // ==========================================================================

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x1b283c, 1.75);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xa4c0dc, 0x0c121c, 0.95);
    this.lightingGroup.add(hemi);

    // Neutral studio key light defining graphite bevels and steel details
    const keyLight = new THREE.DirectionalLight(0xf0f6fc, 2.35);
    keyLight.position.set(3.2, 4.6, 4.8);
    this.lightingGroup.add(keyLight);

    // Warm copper & turned brass specular fill from lower-front-left
    const warmCopperFill = new THREE.DirectionalLight(0xeb9b64, 1.55);
    warmCopperFill.position.set(-2.8, 0.8, 3.6);
    this.lightingGroup.add(warmCopperFill);

    // Low warm-neutral foot kicker so brass leveling feet catch light cleanly
    const footFill = new THREE.DirectionalLight(0xd8c8a0, 0.75);
    footFill.position.set(0.8, 0.25, 4.0);
    this.lightingGroup.add(footFill);

    // Controlled cyan silhouette rim from rear-above (positioned high/back to avoid deck cyan wash)
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 0.95);
    rimLight.position.set(-0.6, 4.2, -4.4);
    this.lightingGroup.add(rimLight);
  }

  // ==========================================================================
  // Base Platform & Turned Brass Leveling Feet (Y = 0 -> deckTopY)
  // ==========================================================================

  private buildBaseAndFeet(): void {
    const a = THOMSON_MODEL_ANCHORS;

    const graphiteMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x141c28,
        roughness: 0.60,
        metalness: 0.28,
      }),
    );
    const deckMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1d2736,
        roughness: 0.56,
        metalness: 0.30,
      }),
    );
    const trimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x33445a,
        roughness: 0.38,
        metalness: 0.62,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd8b44c,
        roughness: 0.24,
        metalness: 0.90,
      }),
    );
    const rubberMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x0b1018,
        roughness: 0.85,
        metalness: 0.08,
      }),
    );

    // Soft radial floor contact shadow at Y = 0.001
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 64, 18, 128, 64, 118);
      grad.addColorStop(0.0, "rgba(2, 5, 12, 0.58)");
      grad.addColorStop(0.55, "rgba(2, 5, 12, 0.24)");
      grad.addColorStop(1.0, "rgba(2, 5, 12, 0.0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 128);
    }
    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(a.baseWidth + 0.9, a.baseDepth + 0.8));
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

    // 4 Turned Brass Leveling Feet with Rubber Pads (Y = 0.00 .. 0.055)
    const padGeo = this.trackDisposable(new THREE.CylinderGeometry(0.105, 0.118, 0.020, 24));
    const brassFootGeo = this.trackDisposable(new THREE.CylinderGeometry(0.090, 0.102, 0.040, 24));
    const footX = a.baseWidth * 0.5 - 0.18;
    const footZ = a.baseDepth * 0.5 - 0.16;
    const footCoords: Array<[number, number]> = [
      [-footX, footZ],
      [footX, footZ],
      [-footX, -footZ],
      [footX, -footZ],
    ];
    footCoords.forEach(([fx, fz], idx) => {
      const pad = new THREE.Mesh(padGeo, rubberMat);
      pad.name = `footPad_${idx}`;
      pad.position.set(fx, 0.010, fz);
      const collar = new THREE.Mesh(brassFootGeo, brassMat);
      collar.name = `footBrass_${idx}`;
      collar.position.set(fx, 0.040, fz);
      this.baseGroup.add(pad, collar);
    });

    // Lower Graphite Chassis Slab (Y = 0.055 .. 0.240)
    const chassisGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth, a.chassisHeight, a.baseDepth),
    );
    const chassisMesh = new THREE.Mesh(chassisGeo, graphiteMat);
    chassisMesh.name = "lowerChassis";
    chassisMesh.position.set(0, a.chassisBottomY + a.chassisHeight * 0.5, 0);
    this.baseGroup.add(chassisMesh);

    // Subtle Machined Trim Band between chassis and upper deck
    const trimGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth - 0.10, 0.016, a.baseDepth - 0.08),
    );
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.name = "deckEdgeTrim";
    trimMesh.position.set(0, a.chassisBottomY + a.chassisHeight + 0.008, 0);
    this.baseGroup.add(trimMesh);

    // Upper Anodized Slate Deck (Y = 0.240 .. 0.320)
    const deckGeo = this.trackDisposable(
      new THREE.BoxGeometry(a.baseWidth - 0.14, a.deckHeight, a.baseDepth - 0.12),
    );
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.name = "upperDeck";
    deckMesh.position.set(0, a.chassisBottomY + a.chassisHeight + a.deckHeight * 0.5, 0);
    this.baseGroup.add(deckMesh);
  }

  // ==========================================================================
  // Helmholtz Coils (Coherent Lathe Bobbin + Copper Pack) & Contoured Cradles
  // ==========================================================================

  private buildHelmholtzCoilsAndCradles(): void {
    const a = THOMSON_MODEL_ANCHORS;
    const R_in = a.coilInnerRadiusModel; // 1.425
    const R_cIn = 1.456;
    const R_cOut = 1.538;
    const R_out = a.coilOuterRadiusModel; // 1.575

    const bobbinMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x263446,
        roughness: 0.40,
        metalness: 0.62,
      }),
    );
    const copperMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdf7b42,
        roughness: 0.24,
        metalness: 0.89,
      }),
    );
    const cradleMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1d2736,
        roughness: 0.46,
        metalness: 0.50,
      }),
    );
    const spacerMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x768ba3,
        roughness: 0.24,
        metalness: 0.86,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd8b44c,
        roughness: 0.26,
        metalness: 0.88,
      }),
    );
    const termBodyMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x141c28,
        roughness: 0.55,
        metalness: 0.25,
      }),
    );

    // Single non-overlapping Lathe bobbin profile rotated so axis lies along Z
    const bobbinPts = [
      new THREE.Vector2(R_in, -0.058),
      new THREE.Vector2(R_out, -0.058),
      new THREE.Vector2(R_out, 0.044),
      new THREE.Vector2(R_cOut, 0.044),
      new THREE.Vector2(R_cOut, -0.040),
      new THREE.Vector2(R_cIn, -0.040),
      new THREE.Vector2(R_cIn, 0.056),
      new THREE.Vector2(R_in, 0.056),
      new THREE.Vector2(R_in, -0.058),
    ];
    const bobbinGeo = this.trackDisposable(new THREE.LatheGeometry(bobbinPts, 80));
    bobbinGeo.rotateX(Math.PI / 2);

    // Recessed copper winding pack with 5 subtle circumferential wire-turn grooves
    const copperPts: THREE.Vector2[] = [
      new THREE.Vector2(R_cIn, -0.040),
      new THREE.Vector2(R_cOut, -0.040),
      new THREE.Vector2(R_cOut, 0.048),
    ];
    const bands = 5;
    for (let b = bands; b >= 0; b--) {
      const r = R_cIn + (b / bands) * (R_cOut - R_cIn);
      if (b < bands) {
        const rMid = r + (0.5 / bands) * (R_cOut - R_cIn);
        copperPts.push(new THREE.Vector2(rMid + 0.002, 0.054));
        copperPts.push(new THREE.Vector2(r + 0.002, 0.046));
      }
      if (b === 0) {
        copperPts.push(new THREE.Vector2(R_cIn, 0.048));
      }
    }
    copperPts.push(new THREE.Vector2(R_cIn, -0.040));
    const copperGeo = this.trackDisposable(new THREE.LatheGeometry(copperPts, 80));
    copperGeo.rotateX(Math.PI / 2);

    // Contoured curved saddle: bottom bevel sits flush at deckTopY (y=0 -> bevelSize=0.006), top concave arc matches R_out = 1.575
    const cradleHalfW = 0.34;
    const cradleDepth = 0.16;
    const cradleBevel = 0.006;
    const dyCenter = a.bulbCenterY - a.deckTopY; // 1.63
    const saddleShape = new THREE.Shape();
    saddleShape.moveTo(-cradleHalfW, cradleBevel);
    saddleShape.lineTo(cradleHalfW, cradleBevel);
    const rightWallY = dyCenter - Math.sqrt(Math.max(0, R_out * R_out - cradleHalfW * cradleHalfW));
    saddleShape.lineTo(cradleHalfW, rightWallY);
    const arcSegments = 20;
    for (let s = 0; s <= arcSegments; s++) {
      const x = cradleHalfW - (s / arcSegments) * (2 * cradleHalfW);
      const y = dyCenter - Math.sqrt(Math.max(0, R_out * R_out - x * x));
      saddleShape.lineTo(x, y);
    }
    saddleShape.lineTo(-cradleHalfW, cradleBevel);

    const cradleGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(saddleShape, {
        depth: cradleDepth,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: cradleBevel,
        bevelThickness: cradleBevel,
      }),
    );
    cradleGeo.translate(0, 0, -cradleDepth * 0.5);

    const flangeBossGeo = this.trackDisposable(new THREE.BoxGeometry(0.085, 0.09, 0.11));
    const termBlockGeo = this.trackDisposable(new THREE.BoxGeometry(0.11, 0.085, 0.11));
    const bootGeo = this.trackDisposable(new THREE.CylinderGeometry(0.024, 0.028, 0.045, 16));
    const nutGeo = this.trackDisposable(new THREE.CylinderGeometry(0.030, 0.030, 0.03, 12));

    const zPositions = [a.coilAZ, a.coilBZ];
    zPositions.forEach((zPos, i) => {
      const coilUnit = new THREE.Group();
      coilUnit.name = i === 0 ? "coilFront" : "coilRear";
      coilUnit.position.set(a.assemblyX, a.bulbCenterY, zPos);

      const bobbin = new THREE.Mesh(bobbinGeo, bobbinMat);
      bobbin.name = `coilBobbin_${i}`;
      const copper = new THREE.Mesh(copperGeo, copperMat);
      copper.name = `coilCopper_${i}`;
      coilUnit.add(bobbin, copper);

      // Shoulder flange mounting ears at 52° & 128° (strictly outside copper pack, no 12/3/6/9 reticle)
      for (const deg of [52, 128]) {
        const rad = THREE.MathUtils.degToRad(deg);
        const rBoss = R_out + 0.025;
        const ear = new THREE.Mesh(flangeBossGeo, bobbinMat);
        ear.name = `coilFlangeEar_${i}_${deg}`;
        ear.position.set(rBoss * Math.cos(rad), rBoss * Math.sin(rad), 0);
        ear.rotation.z = rad - Math.PI * 0.5;
        coilUnit.add(ear);
      }

      const cradle = new THREE.Mesh(cradleGeo, cradleMat);
      cradle.name = `coilCradle_${i}`;
      cradle.position.set(0, a.deckTopY - a.bulbCenterY, 0);
      coilUnit.add(cradle);

      const termOffsetX = 0.42;
      const termOffsetY = a.deckTopY - a.bulbCenterY + 0.045;
      const termBlock = new THREE.Mesh(termBlockGeo, termBodyMat);
      termBlock.name = `coilTermBlock_${i}`;
      termBlock.position.set(termOffsetX, termOffsetY, 0);
      coilUnit.add(termBlock);

      const termBoot = new THREE.Mesh(bootGeo, brassMat);
      termBoot.name = `coilTermBoot_${i}`;
      termBoot.rotation.z = -Math.PI / 2;
      termBoot.position.set(termOffsetX + 0.06, termOffsetY, 0);
      coilUnit.add(termBoot);

      this.coilsGroup.add(coilUnit);
    });

    // Longitudinal cradle tie rails along deck connecting front & rear saddles
    const railLen = a.coilSeparationModel + 0.14;
    const railGeo = this.trackDisposable(new THREE.BoxGeometry(0.06, 0.045, railLen));
    for (const sideX of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(railGeo, cradleMat);
      rail.name = `cradleRail_${sideX > 0 ? "R" : "L"}`;
      rail.position.set(a.assemblyX + sideX, a.deckTopY + 0.0225, 0);
      this.coilsGroup.add(rail);
    }

    // Two upper-shoulder spacer rods between flange ears (outside copper pack)
    const spacerGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.020, 0.020, a.coilSeparationModel, 16),
    );
    spacerGeo.rotateX(Math.PI / 2);
    nutGeo.rotateX(Math.PI / 2);

    for (const deg of [52, 128]) {
      const rad = THREE.MathUtils.degToRad(deg);
      const rBoss = R_out + 0.025;
      const sx = a.assemblyX + rBoss * Math.cos(rad);
      const sy = a.bulbCenterY + rBoss * Math.sin(rad);

      const rod = new THREE.Mesh(spacerGeo, spacerMat);
      rod.name = `shoulderSpacer_${deg}`;
      rod.position.set(sx, sy, 0);
      this.coilsGroup.add(rod);

      for (const zEnd of zPositions) {
        const nut = new THREE.Mesh(nutGeo, brassMat);
        nut.name = `spacerNut_${deg}_${zEnd > 0 ? "F" : "R"}`;
        nut.position.set(sx, sy, zEnd + (zEnd > 0 ? 0.055 : -0.055));
        this.coilsGroup.add(nut);
      }
    }

    this.coilsGroup.updateMatrixWorld(true);
    const fBoot = this.coilsGroup.getObjectByName("coilTermBoot_0");
    const rBoot = this.coilsGroup.getObjectByName("coilTermBoot_1");
    if (fBoot) fBoot.getWorldPosition(this.anchorRefs.frontCoilTermPos);
    if (rBoot) rBoot.getWorldPosition(this.anchorRefs.rearCoilTermPos);
  }

  // ==========================================================================
  // Continuous Blown-Glass Envelope & Recessed Socket Collar
  // ==========================================================================

  private buildGlassBulbAndSocket(): void {
    const a = THOMSON_MODEL_ANCHORS;
    const R = a.bulbRadius; // 0.95
    const rNeck = a.neckRadius; // 0.195
    const neckLocalEnd = a.neckInsertY - a.bulbCenterY;

    const pts: THREE.Vector2[] = [];
    const startAngle = Math.PI * 0.5;
    const joinAngle = THREE.MathUtils.degToRad(-70);
    const sphereSteps = 36;
    for (let i = 0; i <= sphereSteps; i++) {
      const theta = startAngle + (i / sphereSteps) * (joinAngle - startAngle);
      pts.push(new THREE.Vector2(Math.max(0, R * Math.cos(theta)), R * Math.sin(theta)));
    }

    // Smooth tangent-continuous Bezier neck fillet from bulb into cylindrical neck
    const p0 = new THREE.Vector2(R * Math.cos(joinAngle), R * Math.sin(joinAngle));
    const p1 = new THREE.Vector2(p0.x - 0.075, p0.y - 0.08);
    const p2 = new THREE.Vector2(rNeck, p0.y - 0.12);
    const p3 = new THREE.Vector2(rNeck, p0.y - 0.22);
    const filletSteps = 12;
    for (let i = 1; i <= filletSteps; i++) {
      const t = i / filletSteps;
      const omt = 1 - t;
      const x =
        omt * omt * omt * p0.x +
        3 * omt * omt * t * p1.x +
        3 * omt * t * t * p2.x +
        t * t * t * p3.x;
      const y =
        omt * omt * omt * p0.y +
        3 * omt * omt * t * p1.y +
        3 * omt * t * t * p2.y +
        t * t * t * p3.y;
      pts.push(new THREE.Vector2(x, y));
    }
    pts.push(new THREE.Vector2(rNeck, neckLocalEnd));

    const envelopeGeo = this.trackDisposable(new THREE.LatheGeometry(pts, 64));

    const glassShellMat = this.trackDisposable(
      new THREE.MeshPhysicalMaterial({
        color: 0xc2e6ff,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08,
        reflectivity: 0.72,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    const bulbMesh = new THREE.Mesh(envelopeGeo, glassShellMat);
    bulbMesh.name = "glassEnvelope";
    bulbMesh.position.set(a.assemblyX, a.bulbCenterY, 0);
    bulbMesh.renderOrder = 3;
    this.bulbGroup.add(bulbMesh);

    const fresnelMat = this.trackDisposable(
      new THREE.ShaderMaterial({
        uniforms: {
          rimColor: { value: new THREE.Color(0x9ee0ff) },
          rimAlpha: { value: 0.26 },
          power: { value: 3.6 },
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
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vViewPos);
            float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), power);
            vec3 lightDir = normalize(vec3(0.45, 0.72, 0.52));
            vec3 halfVec = normalize(lightDir + v);
            float spec = pow(max(0.0, dot(n, halfVec)), 64.0) * 0.26;
            gl_FragColor = vec4(rimColor, fres * rimAlpha + spec);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    );
    const rimMesh = new THREE.Mesh(envelopeGeo, fresnelMat);
    rimMesh.name = "glassEnvelopeFresnel";
    rimMesh.position.set(a.assemblyX, a.bulbCenterY, 0);
    rimMesh.renderOrder = 4;
    this.bulbGroup.add(rimMesh);

    // Recessed Tube Socket Cup seated cleanly on deckTopY
    const socketMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1a2332,
        roughness: 0.42,
        metalness: 0.58,
      }),
    );
    const grommetMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x101620,
        roughness: 0.78,
        metalness: 0.12,
      }),
    );

    const sockH = a.socketTopY - a.deckTopY;
    const rSockIn = rNeck + 0.008;
    const rSockOut = 0.265;
    const sockPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(rSockOut + 0.02, 0.0),
      new THREE.Vector2(rSockOut + 0.02, 0.03),
      new THREE.Vector2(rSockOut, 0.04),
      new THREE.Vector2(rSockOut, sockH),
      new THREE.Vector2(rSockIn, sockH),
      new THREE.Vector2(rSockIn, 0.055),
      new THREE.Vector2(0.0, 0.055),
    ];
    const sockGeo = this.trackDisposable(new THREE.LatheGeometry(sockPts, 36));
    const sockMesh = new THREE.Mesh(sockGeo, socketMat);
    sockMesh.name = "tubeSocket";
    sockMesh.position.set(a.assemblyX, a.deckTopY, 0);
    this.bulbGroup.add(sockMesh);

    const grommetGeo = this.trackDisposable(new THREE.TorusGeometry(rNeck + 0.006, 0.013, 12, 32));
    grommetGeo.rotateX(Math.PI / 2);
    const grommetMesh = new THREE.Mesh(grommetGeo, grommetMat);
    grommetMesh.name = "socketGrommet";
    grommetMesh.position.set(a.assemblyX, a.socketTopY, 0);
    this.bulbGroup.add(grommetMesh);
  }

  // ==========================================================================
  // Centered Ceramic Stem, Sealed Feedthrough, Support Yoke & Hollow Electron Gun
  // ==========================================================================

  private buildElectronGunAssembly(): void {
    const a = THOMSON_MODEL_ANCHORS;

    const gunMetalMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8a9cb0,
        roughness: 0.26,
        metalness: 0.84,
      }),
    );
    const darkMetalMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2c3a4c,
        roughness: 0.36,
        metalness: 0.72,
      }),
    );
    const ceramicMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x7e8a99, // Muted ceramic gray
        roughness: 0.58,
        metalness: 0.10,
      }),
    );
    const leadWireMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xc08a4c,
        roughness: 0.32,
        metalness: 0.85,
      }),
    );
    const filamentMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0xff8d3b }));

    const cx = a.apparatusCenterX;
    const gx = a.gunMuzzleX;
    const gy = a.gunMuzzleY;
    const rOut = a.gunBarrelOuterRadius;
    const rIn = a.gunBarrelInnerRadius;
    const barrelLength = a.gunBarrelLength;
    const barrelCenterX = gx - barrelLength * 0.5;

    // 1. Sealed Base Feedthrough inside Socket (centered at bulb/neck axis cx)
    const feedthroughY = a.deckTopY + 0.06;
    const feedthroughGeo = this.trackDisposable(new THREE.CylinderGeometry(0.085, 0.095, 0.07, 20));
    const feedthroughMesh = new THREE.Mesh(feedthroughGeo, ceramicMat);
    feedthroughMesh.name = "sealedFeedthrough";
    feedthroughMesh.position.set(cx, feedthroughY, 0);
    this.gunGroup.add(feedthroughMesh);

    // 2. Centered Vertical Ceramic Stem along shared visual centerline cx
    const yokeBaseY = gy - rOut - 0.032;
    const stemLen = yokeBaseY - feedthroughY;
    const stemGeo = this.trackDisposable(new THREE.CylinderGeometry(0.032, 0.042, stemLen, 18));
    const stemMesh = new THREE.Mesh(stemGeo, ceramicMat);
    stemMesh.name = "ceramicStem";
    stemMesh.position.set(cx, feedthroughY + stemLen * 0.5, 0);
    this.gunGroup.add(stemMesh);

    const collarGeo = this.trackDisposable(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 18));
    const collarMesh = new THREE.Mesh(collarGeo, ceramicMat);
    collarMesh.name = "stemCollar";
    collarMesh.position.set(cx, a.socketTopY + 0.12, 0);
    this.gunGroup.add(collarMesh);

    // 3. Centered Gun Support Yoke sitting directly atop stem at cx, cradling barrel underside
    const yokeGeo = this.trackDisposable(new THREE.BoxGeometry(0.10, 0.055, 0.082));
    const yokeMesh = new THREE.Mesh(yokeGeo, darkMetalMat);
    yokeMesh.name = "gunMountYoke";
    yokeMesh.position.set(cx, gy - rOut - 0.015, 0);
    this.gunGroup.add(yokeMesh);

    // Enclosed internal leads inside neck along centered stem to gun rear
    for (const zSign of [-1, 1]) {
      const leadPts = [
        new THREE.Vector3(cx + zSign * 0.016, feedthroughY + 0.02, zSign * 0.022),
        new THREE.Vector3(cx, a.socketTopY + 0.14, zSign * 0.038),
        new THREE.Vector3(cx - 0.02, gy - rOut - 0.03, zSign * 0.030),
        new THREE.Vector3(gx - barrelLength + 0.02, gy - 0.008, zSign * 0.014),
      ];
      const leadGeo = this.trackDisposable(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leadPts), 20, 0.005, 6, false),
      );
      const leadMesh = new THREE.Mesh(leadGeo, leadWireMat);
      leadMesh.name = `internalLead_${zSign > 0 ? "P" : "N"}`;
      this.gunGroup.add(leadMesh);
    }

    // 4. Compact Balanced Hollow Electron Gun Barrel (centered around cx, muzzle at gx = cx + 0.055)
    const housingPts = [
      new THREE.Vector2(0.0, -barrelLength),
      new THREE.Vector2(rOut, -barrelLength),
      new THREE.Vector2(rOut, 0.0),
      new THREE.Vector2(rIn, 0.0),
      new THREE.Vector2(rIn, -barrelLength + 0.024),
      new THREE.Vector2(0.0, -barrelLength + 0.024),
    ];
    const barrelGeo = this.trackDisposable(new THREE.LatheGeometry(housingPts, 28));
    barrelGeo.rotateZ(-Math.PI / 2);
    const barrelMesh = new THREE.Mesh(barrelGeo, gunMetalMat);
    barrelMesh.name = "gunBarrel";
    barrelMesh.position.set(gx, gy, 0);
    this.gunGroup.add(barrelMesh);

    // 5. Rear Cathode Cap & Filament Dot inside open bore
    const cathodeGeo = this.trackDisposable(new THREE.CylinderGeometry(0.020, 0.020, 0.024, 14));
    cathodeGeo.rotateZ(Math.PI / 2);
    const cathodeMesh = new THREE.Mesh(cathodeGeo, darkMetalMat);
    cathodeMesh.name = "gunCathode";
    cathodeMesh.position.set(gx - barrelLength + 0.032, gy, 0);
    this.gunGroup.add(cathodeMesh);

    const filamentGeo = this.trackDisposable(new THREE.SphereGeometry(0.011, 10, 10));
    const filamentMesh = new THREE.Mesh(filamentGeo, filamentMat);
    filamentMesh.name = "gunFilament";
    filamentMesh.position.set(gx - barrelLength + 0.045, gy, 0);
    this.gunGroup.add(filamentMesh);

    // 6. Open-Aperture Focusing Ring (hollow bore near barrel center)
    const focusRingGeo = this.trackDisposable(new THREE.TorusGeometry(0.028, 0.0055, 10, 24));
    focusRingGeo.rotateY(Math.PI / 2);
    const focusRingMesh = new THREE.Mesh(focusRingGeo, darkMetalMat);
    focusRingMesh.name = "gunFocusRing";
    focusRingMesh.position.set(barrelCenterX, gy, 0);
    this.gunGroup.add(focusRingMesh);

    // 7. Anode Exit Aperture Ring at exact muzzle (gx, gy, 0)
    const muzzleRingGeo = this.trackDisposable(new THREE.TorusGeometry(0.039, 0.009, 12, 24));
    muzzleRingGeo.rotateY(Math.PI / 2);
    const muzzleRing = new THREE.Mesh(muzzleRingGeo, gunMetalMat);
    muzzleRing.name = "gunMuzzleAperture";
    muzzleRing.position.set(gx, gy, 0);
    this.gunGroup.add(muzzleRing);
  }

  // ==========================================================================
  // Luminous Electron Trajectory (Pre-allocated in-place BufferGeometry)
  // ==========================================================================

  private buildElectronTrajectory(): void {
    this.beamCoreMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x7ae8ff,
        transparent: true,
        opacity: 0.90,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.beamHaloMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x1b7ad8,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const N = 84;
    const M = 8;
    const vertexCount = (N + 1) * (M + 1);
    const indexCount = N * M * 6;

    this.beamCorePositions = new Float32Array(vertexCount * 3);
    this.beamCoreNormals = new Float32Array(vertexCount * 3);
    this.beamHaloPositions = new Float32Array(vertexCount * 3);
    this.beamHaloNormals = new Float32Array(vertexCount * 3);

    const uvs = new Float32Array(vertexCount * 2);
    const indices = new Uint16Array(indexCount);

    let uvPtr = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      for (let j = 0; j <= M; j++) {
        uvs[uvPtr++] = u;
        uvs[uvPtr++] = j / M;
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

    this.beamCoreGeometry = this.trackDisposable(new THREE.BufferGeometry());
    this.beamCoreGeometry.setAttribute("position", new THREE.BufferAttribute(this.beamCorePositions, 3));
    this.beamCoreGeometry.setAttribute("normal", new THREE.BufferAttribute(this.beamCoreNormals, 3));
    this.beamCoreGeometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.beamCoreGeometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.beamHaloGeometry = this.trackDisposable(new THREE.BufferGeometry());
    this.beamHaloGeometry.setAttribute("position", new THREE.BufferAttribute(this.beamHaloPositions, 3));
    this.beamHaloGeometry.setAttribute("normal", new THREE.BufferAttribute(this.beamHaloNormals, 3));
    this.beamHaloGeometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    this.beamHaloGeometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.beamHaloMesh = new THREE.Mesh(this.beamHaloGeometry, this.beamHaloMaterial);
    this.beamHaloMesh.name = "beamHalo";
    this.beamHaloMesh.renderOrder = 1;
    this.beamCoreMesh = new THREE.Mesh(this.beamCoreGeometry, this.beamCoreMaterial);
    this.beamCoreMesh.name = "beamCore";
    this.beamCoreMesh.renderOrder = 2;

    this.trackGroup.add(this.beamHaloMesh, this.beamCoreMesh);
    this.updateBeamGeometry(0.4025, 1.0);
  }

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

    if (
      Math.abs(radiusModel - this.lastBeamRadius) < 1e-5 &&
      Math.abs(arcSweepFraction - this.lastBeamArcSweep) < 1e-5
    ) {
      return;
    }
    this.lastBeamRadius = radiusModel;
    this.lastBeamArcSweep = arcSweepFraction;

    const N = 84;
    const M = 8;
    const mx = THOMSON_MODEL_ANCHORS.gunMuzzleX;
    const my = THOMSON_MODEL_ANCHORS.gunMuzzleY;
    const centerY = my + radiusModel;
    const maxTheta = 2.0 * Math.PI * Math.max(0.01, Math.min(1.0, arcSweepFraction));

    const coreTubeR = 0.011;
    const haloTubeR = 0.027;

    let ptr = 0;
    for (let i = 0; i <= N; i++) {
      const theta = (i / N) * maxTheta;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      for (let j = 0; j <= M; j++) {
        const phi = (j / M) * 2.0 * Math.PI;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        const rCore = radiusModel + coreTubeR * cosP;
        this.beamCorePositions[ptr] = mx + rCore * sinT;
        this.beamCorePositions[ptr + 1] = centerY - rCore * cosT;
        this.beamCorePositions[ptr + 2] = coreTubeR * sinP;

        this.beamCoreNormals[ptr] = cosP * sinT;
        this.beamCoreNormals[ptr + 1] = -cosP * cosT;
        this.beamCoreNormals[ptr + 2] = sinP;

        const rHalo = radiusModel + haloTubeR * cosP;
        this.beamHaloPositions[ptr] = mx + rHalo * sinT;
        this.beamHaloPositions[ptr + 1] = centerY - rHalo * cosT;
        this.beamHaloPositions[ptr + 2] = haloTubeR * sinP;

        this.beamHaloNormals[ptr] = cosP * sinT;
        this.beamHaloNormals[ptr + 1] = -cosP * cosT;
        this.beamHaloNormals[ptr + 2] = sinP;

        ptr += 3;
      }
    }

    (this.beamCoreGeometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (this.beamCoreGeometry.getAttribute("normal") as THREE.BufferAttribute).needsUpdate = true;
    (this.beamHaloGeometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (this.beamHaloGeometry.getAttribute("normal") as THREE.BufferAttribute).needsUpdate = true;

    this.beamCoreGeometry.computeBoundingSphere();
    this.beamHaloGeometry.computeBoundingSphere();
  }

  // ==========================================================================
  // Subordinate Right Controller Module (Seated squarely on deckTopY)
  // ==========================================================================

  private buildControllerModule(): void {
    const a = THOMSON_MODEL_ANCHORS;

    const housingMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x192230,
        roughness: 0.46,
        metalness: 0.46,
      }),
    );
    const bezelMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2d3c52,
        roughness: 0.34,
        metalness: 0.68,
      }),
    );
    const faceMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x101722,
        roughness: 0.54,
        metalness: 0.26,
      }),
    );
    const steelMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x8ea2b8,
        roughness: 0.22,
        metalness: 0.88,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd8b44c,
        roughness: 0.26,
        metalness: 0.88,
      }),
    );
    const redPostMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xb8323e,
        roughness: 0.38,
        metalness: 0.25,
      }),
    );
    const blackPostMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x18202c,
        roughness: 0.45,
        metalness: 0.25,
      }),
    );

    this.readoutCanvas = document.createElement("canvas");
    this.readoutCanvas.width = 512;
    this.readoutCanvas.height = 256;
    this.readoutTexture = this.trackDisposable(new THREE.CanvasTexture(this.readoutCanvas));
    this.readoutTexture.colorSpace = THREE.SRGBColorSpace;
    this.readoutTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.readoutTexture.magFilter = THREE.LinearFilter;
    this.readoutTexture.generateMipmaps = true;
    this.readoutMaterial = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: this.readoutTexture,
        toneMapped: false,
      }),
    );

    const ctrlW = a.controllerWidth;
    const ctrlH = a.controllerHeight;
    const ctrlD = a.controllerDepth;
    const cx = a.controllerCenterX;
    const cy = a.deckTopY + ctrlH * 0.5;
    const cz = a.controllerCenterZ;
    const faceZ = cz + ctrlD * 0.5;

    const bodyGeo = this.trackDisposable(new THREE.BoxGeometry(ctrlW, ctrlH, ctrlD));
    const bodyMesh = new THREE.Mesh(bodyGeo, housingMat);
    bodyMesh.name = "controllerHousing";
    bodyMesh.position.set(cx, cy, cz);
    this.controllerGroup.add(bodyMesh);

    const bezelGeo = this.trackDisposable(new THREE.BoxGeometry(ctrlW - 0.08, ctrlH - 0.08, 0.03));
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.name = "controllerBezel";
    bezelMesh.position.set(cx, cy, faceZ + 0.008);
    this.controllerGroup.add(bezelMesh);

    const faceGeo = this.trackDisposable(new THREE.BoxGeometry(ctrlW - 0.14, ctrlH - 0.14, 0.02));
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.name = "controllerFace";
    faceMesh.position.set(cx, cy, faceZ + 0.018);
    this.controllerGroup.add(faceMesh);

    // High-contrast sRGB OLED readout screen
    const screenGeo = this.trackDisposable(new THREE.PlaneGeometry(0.84, 0.36));
    const screenMesh = new THREE.Mesh(screenGeo, this.readoutMaterial);
    screenMesh.name = "controllerReadout";
    screenMesh.position.set(cx, cy + 0.15, faceZ + 0.032);
    this.controllerGroup.add(screenMesh);

    // Rotary Current Adjustment Knob (Lower-right)
    this.knobGroup = new THREE.Group();
    this.knobGroup.name = "controllerKnob";
    this.knobGroup.position.set(cx + 0.25, cy - 0.18, faceZ + 0.03);
    const knobGeo = this.trackDisposable(new THREE.CylinderGeometry(0.085, 0.095, 0.055, 24));
    knobGeo.rotateX(Math.PI / 2);
    const knobBody = new THREE.Mesh(knobGeo, bezelMat);
    const capGeo = this.trackDisposable(new THREE.CylinderGeometry(0.065, 0.065, 0.062, 24));
    capGeo.rotateX(Math.PI / 2);
    const knobCap = new THREE.Mesh(capGeo, steelMat);
    const markGeo = this.trackDisposable(new THREE.BoxGeometry(0.014, 0.048, 0.015));
    const markMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x56d8f5 }));
    const knobMark = new THREE.Mesh(markGeo, markMat);
    knobMark.position.set(0, 0.036, 0.030);
    this.knobGroup.add(knobBody, knobCap, knobMark);
    this.controllerGroup.add(this.knobGroup);

    // Subtle status indicator LED
    const ledGeo = this.trackDisposable(new THREE.SphereGeometry(0.016, 12, 12));
    const ledMat = this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x56d8f5 }));
    const ledMesh = new THREE.Mesh(ledGeo, ledMat);
    ledMesh.name = "controllerLed";
    ledMesh.position.set(cx + 0.04, cy - 0.18, faceZ + 0.032);
    this.controllerGroup.add(ledMesh);

    // Positive & Negative Binding Posts (Lower-left of controller face)
    const postCollarGeo = this.trackDisposable(new THREE.CylinderGeometry(0.036, 0.038, 0.055, 18));
    postCollarGeo.rotateX(Math.PI / 2);
    const postPinGeo = this.trackDisposable(new THREE.CylinderGeometry(0.014, 0.014, 0.075, 14));
    postPinGeo.rotateX(Math.PI / 2);

    const posCollar = new THREE.Mesh(postCollarGeo, redPostMat);
    posCollar.name = "ctrlPosPost";
    posCollar.position.set(cx - 0.30, cy - 0.18, faceZ + 0.045);
    const posPin = new THREE.Mesh(postPinGeo, brassMat);
    posPin.name = "ctrlPosPin";
    posPin.position.set(cx - 0.30, cy - 0.18, faceZ + 0.055);

    const negCollar = new THREE.Mesh(postCollarGeo, blackPostMat);
    negCollar.name = "ctrlNegPost";
    negCollar.position.set(cx - 0.14, cy - 0.18, faceZ + 0.045);
    const negPin = new THREE.Mesh(postPinGeo, brassMat);
    negPin.name = "ctrlNegPin";
    negPin.position.set(cx - 0.14, cy - 0.18, faceZ + 0.055);

    this.controllerGroup.add(posCollar, posPin, negCollar, negPin);
    this.controllerGroup.updateMatrixWorld(true);
    posPin.getWorldPosition(this.anchorRefs.ctrlPosTermPos);
    negPin.getWorldPosition(this.anchorRefs.ctrlNegTermPos);

    this.updateCurrentReadout(sampleThomsonCycle(0.0));
  }

  private updateCurrentReadout(sample: ThomsonCycleSample): void {
    if (!this.readoutCanvas || !this.readoutTexture) return;

    const key = `${sample.currentA.toFixed(2)}|${sample.fieldMilliTesla.toFixed(2)}`;
    if (key === this.lastRenderedReadoutKey) return;
    this.lastRenderedReadoutKey = key;
    this.readoutUpdateCount++;

    const ctx = this.readoutCanvas.getContext("2d");
    if (!ctx) return;

    const w = this.readoutCanvas.width;
    const h = this.readoutCanvas.height;

    ctx.fillStyle = "#08101c";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#243b58";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = "#56d8f5";
    ctx.font = "bold 104px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${sample.currentA.toFixed(2)} A`, w * 0.5, h * 0.36);

    ctx.fillStyle = "#b4cee8";
    ctx.font = "bold 44px monospace";
    ctx.fillText(
      `${sample.acceleratingVoltageV.toFixed(0)}V · ${sample.fieldMilliTesla.toFixed(2)}mT`,
      w * 0.5,
      h * 0.74,
    );

    this.readoutTexture.needsUpdate = true;
  }

  // ==========================================================================
  // Connected Power Cables (Series Helmholtz loop derived from anchor transforms)
  // ==========================================================================

  private buildConnectedCables(): void {
    const a = THOMSON_MODEL_ANCHORS;
    const redJacketMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xae343e,
        roughness: 0.52,
        metalness: 0.16,
      }),
    );
    const charcoalJacketMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2c3a4f,
        roughness: 0.46,
        metalness: 0.26,
      }),
    );

    const posStart = this.anchorRefs.ctrlPosTermPos.clone();
    const negStart = this.anchorRefs.ctrlNegTermPos.clone();
    const coilF = this.anchorRefs.frontCoilTermPos.clone();
    const coilR = this.anchorRefs.rearCoilTermPos.clone();
    const deckY = a.deckTopY + 0.018;

    // 1. Supply Red Cable: Controller + post -> drapes smoothly onto deck -> front coil terminal boot
    const c1 = new THREE.CatmullRomCurve3([
      posStart.clone().add(new THREE.Vector3(0, 0, -0.015)),
      posStart.clone().add(new THREE.Vector3(0, 0, 0.075)),
      new THREE.Vector3(posStart.x - 0.15, deckY + 0.025, posStart.z + 0.11),
      new THREE.Vector3(0.75, deckY, 0.78),
      new THREE.Vector3(coilF.x + 0.12, coilF.y, coilF.z),
      coilF.clone().add(new THREE.Vector3(-0.015, 0, 0)),
    ]);

    // 2. Series Interconnect: Front coil boot -> Rear coil boot cleanly along deck channel
    const c2 = new THREE.CatmullRomCurve3([
      coilF.clone().add(new THREE.Vector3(0.01, 0, -0.02)),
      new THREE.Vector3(coilF.x + 0.14, deckY, 0.45),
      new THREE.Vector3(coilF.x + 0.14, deckY, -0.45),
      coilR.clone().add(new THREE.Vector3(0.01, 0, 0.02)),
    ]);

    // 3. Return Charcoal Cable: Rear coil boot -> routes clear of controller left wall -> Controller - post
    const c3 = new THREE.CatmullRomCurve3([
      coilR.clone().add(new THREE.Vector3(-0.015, 0, 0)),
      new THREE.Vector3(coilR.x + 0.18, deckY, coilR.z),
      new THREE.Vector3(0.96, deckY, -0.62),
      new THREE.Vector3(0.98, deckY, 0.36),
      new THREE.Vector3(1.10, deckY + 0.01, 0.72),
      new THREE.Vector3(negStart.x - 0.14, deckY + 0.03, negStart.z + 0.15),
      negStart.clone().add(new THREE.Vector3(0, 0, 0.085)),
      negStart.clone().add(new THREE.Vector3(0, 0, -0.015)),
    ]);

    this.cableCurves = [c1, c2, c3];

    const mesh1 = new THREE.Mesh(
      this.trackDisposable(new THREE.TubeGeometry(c1, 40, 0.015, 10, false)),
      redJacketMat,
    );
    mesh1.name = "cableSupplyRed";

    const mesh2 = new THREE.Mesh(
      this.trackDisposable(new THREE.TubeGeometry(c2, 32, 0.014, 10, false)),
      charcoalJacketMat,
    );
    mesh2.name = "cableSeriesBridge";

    const mesh3 = new THREE.Mesh(
      this.trackDisposable(new THREE.TubeGeometry(c3, 48, 0.015, 10, false)),
      charcoalJacketMat,
    );
    mesh3.name = "cableReturnDark";

    this.cablesGroup.add(mesh1, mesh2, mesh3);
  }

  // ==========================================================================
  // Restrained Schematic Optical Diameter Cue (Z = 0 orbit plane)
  // ==========================================================================

  private buildSchematicMeasurementCue(): void {
    const positions = new Float32Array(6 * 2 * 3);
    const lineGeo = this.trackDisposable(new THREE.BufferGeometry());
    lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    this.cueLineMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x9cecff,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    this.cueLine = new THREE.LineSegments(lineGeo, this.cueLineMat);
    this.cueLine.name = "schematicDiameterCue";
    this.cueLine.renderOrder = 5;
    this.measurementGroup.add(this.cueLine);

    this.cueLabelCanvas = document.createElement("canvas");
    this.cueLabelCanvas.width = 256;
    this.cueLabelCanvas.height = 56;
    this.cueLabelTexture = this.trackDisposable(new THREE.CanvasTexture(this.cueLabelCanvas));
    this.cueLabelTexture.colorSpace = THREE.SRGBColorSpace;
    this.cueLabelTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.cueLabelTexture.generateMipmaps = true;
    this.cueLabelMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: this.cueLabelTexture,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    const labelGeo = this.trackDisposable(new THREE.PlaneGeometry(0.62, 0.135));
    this.cueLabelSprite = new THREE.Mesh(labelGeo, this.cueLabelMat);
    this.cueLabelSprite.name = "schematicDiameterLabel";
    this.cueLabelSprite.renderOrder = 6;
    this.measurementGroup.add(this.cueLabelSprite);
  }

  private updateSchematicCue(sample: ThomsonCycleSample): void {
    this.measurementGroup.visible = sample.indicatorActive;
    if (
      !sample.indicatorActive ||
      !this.cueLine ||
      !this.cueLineMat ||
      !this.cueLabelMat ||
      !this.cueLabelSprite
    ) {
      return;
    }

    const r = sample.orbitRadiusModel;
    const cx = THOMSON_MODEL_ANCHORS.gunMuzzleX;
    const cy = sample.orbitCenterModelY;
    const z = THOMSON_MODEL_ANCHORS.gunMuzzleZ;
    const tickH = 0.065;

    const attr = this.cueLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    // Center diameter span
    attr.setXYZ(0, cx - r, cy, z);
    attr.setXYZ(1, cx + r, cy, z);
    // Left tick
    attr.setXYZ(2, cx - r, cy - tickH, z);
    attr.setXYZ(3, cx - r, cy + tickH, z);
    // Right tick
    attr.setXYZ(4, cx + r, cy - tickH, z);
    attr.setXYZ(5, cx + r, cy + tickH, z);
    // Quiet upper dimension line
    const barY = cy + 0.11;
    attr.setXYZ(6, cx - r, barY, z);
    attr.setXYZ(7, cx + r, barY, z);
    attr.setXYZ(8, cx - r, cy + tickH, z);
    attr.setXYZ(9, cx - r, barY + 0.02, z);
    attr.setXYZ(10, cx + r, cy + tickH, z);
    attr.setXYZ(11, cx + r, barY + 0.02, z);
    attr.needsUpdate = true;

    this.cueLineMat.opacity = 0.45 * sample.indicatorOpacity;
    this.cueLabelMat.opacity = 0.88 * sample.indicatorOpacity;
    this.cueLabelSprite.position.set(cx, barY + 0.095, z + 0.02);

    const dLabel = sample.diameterCm !== null ? `d = ${sample.diameterCm.toFixed(2)} cm` : "";
    if (dLabel && dLabel !== this.lastCueLabelText && this.cueLabelCanvas && this.cueLabelTexture) {
      this.lastCueLabelText = dLabel;
      const ctx = this.cueLabelCanvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 256, 56);
        ctx.fillStyle = "rgba(8, 13, 24, 0.68)";
        ctx.beginPath();
        ctx.roundRect(14, 4, 228, 48, 8);
        ctx.fill();
        ctx.fillStyle = "#d4f2ff";
        ctx.font = "bold 28px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(dLabel, 128, 29);
        this.cueLabelTexture.needsUpdate = true;
      }
    }
  }

  // ==========================================================================
  // Physical State Application
  // ==========================================================================

  public applyPhysicalState(sample: ThomsonCycleSample): void {
    this.lastAppliedSample = sample;
    this.updateBeamGeometry(sample.orbitRadiusModel, sample.beamArcSweep);

    if (this.beamCoreMaterial && this.beamHaloMaterial) {
      this.trackGroup.visible = sample.isBeamActive;
      this.beamCoreMaterial.opacity = sample.beamOpacity;
      this.beamHaloMaterial.opacity = sample.beamOpacity * 0.26;
    }

    this.updateSchematicCue(sample);

    if (this.knobGroup) {
      this.knobGroup.rotation.z = sample.knobRotationRad;
    }
    this.updateCurrentReadout(sample);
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
    if (this.isRunning || this.isDisposed || this.isContextLost || this.isReducedMotion) return;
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
      this.accumulatedTimeSeconds += delta;
      const sample = sampleThomsonCycle(this.accumulatedTimeSeconds);
      this.applyPhysicalState(sample);
    }

    this.render();
    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  public render(): void {
    if (!this.renderer || !this.scene || !this.camera || this.isContextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  // ==========================================================================
  // Exact Bounds-Derived Straight-On Frontal Camera Framing
  // ==========================================================================

  private computeStableApparatusBounds(): void {
    this.rootGroup.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const groupsToInclude = [
      this.baseGroup,
      this.coilsGroup,
      this.bulbGroup,
      this.gunGroup,
      this.controllerGroup,
      this.cablesGroup,
    ];
    for (const grp of groupsToInclude) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          box.expandByObject(obj);
        }
      });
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
    this.currentLayoutMode = resolveThomsonLayoutMode(windowWidth);

    if (this.apparatusBounds.isEmpty()) {
      this.computeStableApparatusBounds();
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.apparatusBounds.getCenter(center);
    this.apparatusBounds.getSize(size);

    const halfX = size.x * 0.5;
    const halfY = size.y * 0.5;
    const frontZ = this.apparatusBounds.max.z;

    this.camera.fov = 36;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));

    const fill = this.currentLayoutMode === "mobile" ? 0.90 : 0.87;
    const distY = halfY / (fill * tanHalfFov) + frontZ;
    const distX = halfX / (fill * tanHalfFov * aspect) + frontZ;
    const distance = Math.max(distY, distX);

    const target = new THREE.Vector3(center.x, center.y, 0);
    this.camera.position.set(center.x, center.y, distance);
    this.camera.lookAt(target);
    this.camera.rotation.set(0, 0, 0);
    this.camera.updateProjectionMatrix();

    this.render();
  }

  private setupEventListeners(): void {
    if (typeof window !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);

      this.intersectionObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          this.isIntersecting = entry.isIntersecting;
        }
        this.evaluateRunState();
      });
      this.intersectionObserver.observe(this.container);

      document.addEventListener("visibilitychange", this.boundVisibilityChange);

      this.mediaQueryList = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (this.mediaQueryList.addEventListener) {
        this.mediaQueryList.addEventListener("change", this.boundReducedMotionChange);
      }
    }

    // Zero mouse/touch sensitivity: no pointer listeners attached
    if (this.canvas) {
      this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);
    }
  }

  private onVisibilityChange(): void {
    this.isDocumentVisible = !document.hidden;
    this.evaluateRunState();
  }

  private onReducedMotionChange(e: MediaQueryListEvent): void {
    this.isReducedMotion = e.matches;
    if (this.isReducedMotion) {
      this.applyPhysicalState(sampleThomsonCycle(0.0));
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
    this.applyPhysicalState(
      sampleThomsonCycle(this.isReducedMotion ? 0.0 : this.accumulatedTimeSeconds),
    );
    this.evaluateRunState();
  }

  // ==========================================================================
  // Public Diagnostics & QA Hooks
  // ==========================================================================

  public setTimeOverride(seconds: number | null): void {
    this.manualTimestampOverride = seconds;
    if (seconds !== null) {
      this.accumulatedTimeSeconds = seconds;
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

    const a = THOMSON_MODEL_ANCHORS;
    const geom = computeThomsonGeometry(this.lastAppliedSample);
    const landmarks: Record<string, { ndcX: number; ndcY: number; inFront: boolean; ndcZ?: number }> = {
      bulbCenter: projectToNdc(geom.bulbCenterWorld),
      gunMuzzle: projectToNdc(geom.gunMuzzleWorld),
      orbitCenter: projectToNdc(geom.orbitCenterWorld),
      orbitTop: projectToNdc(geom.orbitTopWorld),
      orbitLeft: projectToNdc(geom.orbitLeftWorld),
      orbitRight: projectToNdc(geom.orbitRightWorld),
      coilATop: projectToNdc(
        geom.coilACenterWorld.clone().add(new THREE.Vector3(0, a.coilOuterRadiusModel, 0)),
      ),
      coilBTop: projectToNdc(
        geom.coilBCenterWorld.clone().add(new THREE.Vector3(0, a.coilOuterRadiusModel, 0)),
      ),
      coilABottom: projectToNdc(
        geom.coilACenterWorld.clone().add(new THREE.Vector3(0, -a.coilOuterRadiusModel, 0)),
      ),
      coilBBottom: projectToNdc(
        geom.coilBCenterWorld.clone().add(new THREE.Vector3(0, -a.coilOuterRadiusModel, 0)),
      ),
      baseBottom: projectToNdc(new THREE.Vector3(0, 0, 0)),
      frontFeetBottom: projectToNdc(
        new THREE.Vector3(a.baseWidth * 0.5 - 0.18, 0, a.baseDepth * 0.5 - 0.16),
      ),
    };

    const b = this.apparatusBounds;
    const cornerPts: Array<{ ndcX: number; ndcY: number; inFront: boolean }> = [];
    for (const x of [b.min.x, b.max.x]) {
      for (const y of [b.min.y, b.max.y]) {
        for (const z of [b.min.z, b.max.z]) {
          cornerPts.push(projectToNdc(new THREE.Vector3(x, y, z)));
        }
      }
    }

    const minNdcX = Math.min(...cornerPts.map((pt) => pt.ndcX));
    const maxNdcX = Math.max(...cornerPts.map((pt) => pt.ndcX));
    const minNdcY = Math.min(...cornerPts.map((pt) => pt.ndcY));
    const maxNdcY = Math.max(...cornerPts.map((pt) => pt.ndcY));

    const isFullyContained =
      minNdcX >= -1.0 &&
      maxNdcX <= 1.0 &&
      minNdcY >= -1.0 &&
      maxNdcY <= 1.0 &&
      cornerPts.every((pt) => pt.inFront);

    const center = new THREE.Vector3();
    b.getCenter(center);

    return {
      layoutMode: this.currentLayoutMode,
      stageAspect: this.camera.aspect,
      cameraDistance: this.camera.position.distanceTo(new THREE.Vector3(center.x, center.y, 0)),
      cameraFov: this.camera.fov,
      isFullyContained,
      cameraRotation: {
        x: this.camera.rotation.x,
        y: this.camera.rotation.y,
        z: this.camera.rotation.z,
      },
      landmarks,
      bounds: { minNdcX, maxNdcX, minNdcY, maxNdcY },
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

  public getDiagnosticsStats(): {
    readoutUpdateCount: number;
    rendererGeometries: number;
    anchorRefs: {
      frontCoilTermPos: { x: number; y: number; z: number };
      rearCoilTermPos: { x: number; y: number; z: number };
      ctrlPosTermPos: { x: number; y: number; z: number };
      ctrlNegTermPos: { x: number; y: number; z: number };
    };
    cableEndpoints: Array<{
      start: { x: number; y: number; z: number };
      end: { x: number; y: number; z: number };
      minY: number;
    }>;
  } {
    const toObj = (v: THREE.Vector3) => ({ x: v.x, y: v.y, z: v.z });
    const cableEndpoints = this.cableCurves.map((curve) => {
      const pts = curve.getPoints(32);
      const minY = Math.min(...pts.map((p) => p.y));
      return {
        start: toObj(pts[0]),
        end: toObj(pts[pts.length - 1]),
        minY,
      };
    });

    return {
      readoutUpdateCount: this.readoutUpdateCount,
      rendererGeometries: this.renderer?.info.memory.geometries ?? 0,
      anchorRefs: {
        frontCoilTermPos: toObj(this.anchorRefs.frontCoilTermPos),
        rearCoilTermPos: toObj(this.anchorRefs.rearCoilTermPos),
        ctrlPosTermPos: toObj(this.anchorRefs.ctrlPosTermPos),
        ctrlNegTermPos: toObj(this.anchorRefs.ctrlNegTermPos),
      },
      cableEndpoints,
    };
  }

  // ==========================================================================
  // Disposal & Resource Cleanup
  // ==========================================================================

  private disposeResourcesOnly(): void {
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
    if (this.mediaQueryList && this.mediaQueryList.removeEventListener) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
      this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);
    }

    this.disposeResourcesOnly();

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
    this.canvas = null;

    delete (
      this.container as HTMLElement & { __modernPhysicsThomsonSim?: ThomsonElectronBeamScene }
    ).__modernPhysicsThomsonSim;
  }
}

export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const scene = new ThomsonElectronBeamScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
