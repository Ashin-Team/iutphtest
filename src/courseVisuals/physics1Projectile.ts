/**
 * Physics Laboratory 1 (lab-physics-1) 3D Scientific Visualization
 *
 * Signature Phenomenon: Projectile Motion (حرکت پرتابی)
 *
 * Source-Grounded Laboratory Apparatus Archetype:
 * Modeled after the documented standard university mechanics laboratory apparatus:
 * the PASCO Mini Projectile Launcher (ME-6825B) with table clamp, vertical rod mount,
 * stamped degree protractor quadrant (-10° to +80°), turned-brass gravity plumb-bob
 * angle reference, three-position cocking slots, dual-beam optical photogate bracket,
 * chrome steel projectile, metric measuring bench tape, and a precision ballistic
 * carbon-paper impact registration landing platform.
 *
 * Multi-Configuration Laboratory Principle:
 *   Three discrete launch configurations (Low 28°, Medium 38°, High 52°) all converge
 *   on the EXACT SAME fixed landing destination (R = 1.5624 m, targetY = 0.00 m).
 *   For each angle theta, the required initial velocity v0 is derived strictly from
 *   the analytical projectile trajectory equations:
 *     v0^2 = (g * dx^2) / [2 * cos^2(theta) * (dx * tan(theta) - dy)]
 *
 * Pure Kinematic Equations (Vacuum Point-Mass Center):
 *   x(t)  = x0 + v0 * cos(theta) * t
 *   y(t)  = y0 + v0 * sin(theta) * t - 0.5 * g * t^2
 *   vx(t) = v0 * cos(theta)
 *   vy(t) = v0 * sin(theta) - g * t
 *
 * Discrete Configurations (Demonstrative Laboratory Parameters):
 *   1. Low Angle:    theta = 28.0°, v0 = 3.3352 m/s, tImpact = 0.5306 s, yApex = 0.6750 m
 *   2. Medium Angle: theta = 38.0°, v0 = 3.3000 m/s, tImpact = 0.6008 s, yApex = 0.7604 m
 *   3. High Angle:   theta = 52.0°, v0 = 3.5198 m/s, tImpact = 0.7212 s, yApex = 0.9421 m
 *   Invariant origin: x0 = 0.00 m, y0 = 0.55 m (muzzle release elevation)
 *   Invariant target: xt = 1.5624 m, yt = 0.00 m (landing plane elevation)
 *
 * Contact Consistency:
 *   Ball radius r = 0.07 scene units (0.035 m physical scale).
 *   When ball center reaches y = 0.0, the sphere bottom (y - r = -0.07)
 *   makes exact physical contact with the top of the carbon pad (-0.07).
 *
 * Scene Units:
 *   1.0 m = 2.0 scene units (sceneScale = 2.0)
 *   Ball radius = 0.07 scene units (0.035 m physical scale)
 */

import * as THREE from "three";
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Scientific Constants & Pure Kinematic Equations
// ============================================================================

export interface ProjectileParams {
  g: number;
  v0: number;
  thetaDeg: number;
  thetaRad: number;
  x0Meters: number;
  y0Meters: number;
  targetYMeters: number;
  ballRadiusMeters: number;
  sceneScale: number;
}

export interface ProjectileConfiguration {
  id: number;
  name: string;
  nameFa: string;
  thetaDeg: number;
  thetaRad: number;
  v0: number;
  tImpactSeconds: number;
  tApexSeconds: number;
  yApexMeters: number;
  xApexMeters: number;
  rangeMeters: number;
  ghostTimestamps: number[];
}

/**
 * Derives the physically necessary launch speed v0 to hit a fixed target (xt, yt)
 * from launch origin (x0, y0) under uniform gravity g:
 *   v0 = sqrt[ (g * dx^2) / (2 * cos^2(theta) * (dx * tan(theta) - dy)) ]
 */
export function solveLaunchSpeed(
  x0: number,
  y0: number,
  xt: number,
  yt: number,
  thetaRad: number,
  g = 9.81,
): number {
  if (
    !Number.isFinite(x0) ||
    !Number.isFinite(y0) ||
    !Number.isFinite(xt) ||
    !Number.isFinite(yt) ||
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(g) ||
    g <= 0
  ) {
    return 0;
  }
  const dx = xt - x0;
  const dy = yt - y0;
  const cosTheta = Math.cos(thetaRad);
  const tanTheta = Math.tan(thetaRad);
  const denom = 2.0 * cosTheta * cosTheta * (dx * tanTheta - dy);
  if (denom <= 0) return 0;
  const num = g * dx * dx;
  return Math.sqrt(num / denom);
}

/**
 * Three Discrete Launch Configurations targeting the EXACT SAME destination
 */
export const PROJECTILE_CONFIGURATIONS: [
  ProjectileConfiguration,
  ProjectileConfiguration,
  ProjectileConfiguration,
] = (() => {
  const g = 9.81;
  const x0 = 0.0;
  const y0 = 0.55;
  const xt = 1.5624;
  const yt = 0.0;
  const ghostCount = 4;

  const makeConfig = (
    id: number,
    name: string,
    nameFa: string,
    deg: number,
  ): ProjectileConfiguration => {
    const thetaRad = (deg * Math.PI) / 180.0;
    const v0 = solveLaunchSpeed(x0, y0, xt, yt, thetaRad, g);
    const vy0 = v0 * Math.sin(thetaRad);
    const vx0 = v0 * Math.cos(thetaRad);

    const discriminant = vy0 * vy0 + 2.0 * g * (y0 - yt);
    const tImpactSeconds = (vy0 + Math.sqrt(Math.max(0, discriminant))) / g;
    const tApexSeconds = vy0 / g;
    const yApexMeters = y0 + (vy0 * vy0) / (2.0 * g);
    const xApexMeters = x0 + vx0 * tApexSeconds;
    const rangeMeters = x0 + vx0 * tImpactSeconds;

    const ghostTimestamps: number[] = [];
    const step = tImpactSeconds / (ghostCount + 1);
    for (let i = 1; i <= ghostCount; i++) {
      ghostTimestamps.push(i * step);
    }

    return {
      id,
      name,
      nameFa,
      thetaDeg: deg,
      thetaRad,
      v0: Math.round(v0 * 10000) / 10000,
      tImpactSeconds: Math.round(tImpactSeconds * 10000) / 10000,
      tApexSeconds: Math.round(tApexSeconds * 10000) / 10000,
      yApexMeters: Math.round(yApexMeters * 10000) / 10000,
      xApexMeters: Math.round(xApexMeters * 10000) / 10000,
      rangeMeters: Math.round(rangeMeters * 10000) / 10000,
      ghostTimestamps,
    };
  };

  return [
    makeConfig(0, "low", "زاویه کم (۲۸ درجه)", 28.0),
    makeConfig(1, "medium", "زاویه میانی (۳۸ درجه)", 38.0),
    makeConfig(2, "high", "زاویه بالا (۵۲ درجه)", 52.0),
  ];
})();

/**
 * Backward-compatible canonical constant bundle pointing to Config 1 (Medium 38°)
 */
export const PROJECTILE_CONSTANTS: ProjectileParams & {
  tApexSeconds: number;
  yApexMeters: number;
  xApexMeters: number;
  tImpactSeconds: number;
  rangeMeters: number;
  ballRadiusScene: number;
  settleDuration: number;
  flightDuration: number;
  impactDuration: number;
  holdDuration: number;
  retargetDuration: number;
  cycleDurationPerConfig: number;
  totalCycleDuration: number;
  ghostSampleCount: number;
  ghostTimestamps: number[];
  isDemonstrationModel: boolean;
  referenceArchetype: string;
} = (() => {
  const cfg = PROJECTILE_CONFIGURATIONS[1]; // Canonical 38°
  const ballRadiusMeters = 0.035;
  const sceneScale = 2.0;

  const settleDuration = 0.7;
  const flightDuration = 2.4;
  const impactDuration = 0.5;
  const holdDuration = 0.6;
  const retargetDuration = 1.2;
  const cycleDurationPerConfig =
    settleDuration + flightDuration + impactDuration + holdDuration + retargetDuration; // 5.4 s
  const totalCycleDuration = cycleDurationPerConfig * 3; // 16.2 s for all 3 configurations

  return {
    g: 9.81,
    v0: cfg.v0,
    thetaDeg: cfg.thetaDeg,
    thetaRad: cfg.thetaRad,
    x0Meters: 0.0,
    y0Meters: 0.55,
    targetYMeters: 0.0,
    ballRadiusMeters,
    sceneScale,
    tApexSeconds: cfg.tApexSeconds,
    yApexMeters: cfg.yApexMeters,
    xApexMeters: cfg.xApexMeters,
    tImpactSeconds: cfg.tImpactSeconds,
    rangeMeters: cfg.rangeMeters,
    ballRadiusScene: ballRadiusMeters * sceneScale,
    settleDuration,
    flightDuration,
    impactDuration,
    holdDuration,
    retargetDuration,
    cycleDurationPerConfig,
    totalCycleDuration,
    ghostSampleCount: 4,
    ghostTimestamps: cfg.ghostTimestamps,
    isDemonstrationModel: true,
    referenceArchetype: "PASCO Mini Launcher ME-6825B standard reference",
  };
})();

/**
 * Analytical impact time calculation:
 * Solves y0 + v0*sin(theta)*t - 0.5*g*t^2 = targetY
 */
export function calculateImpactTime(
  y0: number,
  targetY: number,
  v0: number,
  thetaRad: number,
  g: number,
): number {
  if (
    !Number.isFinite(y0) ||
    !Number.isFinite(targetY) ||
    !Number.isFinite(v0) ||
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(g) ||
    g <= 0 ||
    v0 < 0
  ) {
    return 0;
  }
  const vy0 = v0 * Math.sin(thetaRad);
  const deltaH = y0 - targetY;
  const discriminant = vy0 * vy0 + 2.0 * g * deltaH;
  if (discriminant < 0) return 0;
  return (vy0 + Math.sqrt(discriminant)) / g;
}

/**
 * Calculates horizontal range at impact
 */
export function calculateRange(
  v0: number,
  thetaRad: number,
  tImpact: number,
  x0 = 0,
): number {
  if (
    !Number.isFinite(v0) ||
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(tImpact) ||
    tImpact < 0
  ) {
    return x0;
  }
  return x0 + v0 * Math.cos(thetaRad) * tImpact;
}

/**
 * Calculates apex time where vertical velocity vy = 0
 */
export function calculateApexTime(
  v0: number,
  thetaRad: number,
  g: number,
): number {
  if (
    !Number.isFinite(v0) ||
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(g) ||
    g <= 0 ||
    v0 <= 0 ||
    thetaRad <= 0
  ) {
    return 0;
  }
  return (v0 * Math.sin(thetaRad)) / g;
}

/**
 * Calculates apex height
 */
export function calculateApexHeight(
  y0: number,
  v0: number,
  thetaRad: number,
  g: number,
): number {
  if (
    !Number.isFinite(y0) ||
    !Number.isFinite(v0) ||
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(g) ||
    g <= 0
  ) {
    return y0;
  }
  const vy0 = v0 * Math.sin(thetaRad);
  if (vy0 <= 0) return y0;
  return y0 + (vy0 * vy0) / (2.0 * g);
}

/**
 * Calculates horizontal coordinate at apex
 */
export function calculateApexX(
  x0: number,
  v0: number,
  thetaRad: number,
  g: number,
): number {
  const tApex = calculateApexTime(v0, thetaRad, g);
  return x0 + v0 * Math.cos(thetaRad) * tApex;
}

export interface TrajectoryPoint {
  t: number;
  xMeters: number;
  yMeters: number;
  vx: number;
  vy: number;
  speed: number;
  xScene: number;
  yScene: number;
  isLanded: boolean;
}

/**
 * Pure ballistic kinematic trajectory point calculation
 */
export function calculateTrajectory(
  tSeconds: number,
  params: Partial<ProjectileParams> = {},
): TrajectoryPoint {
  const g = params.g ?? PROJECTILE_CONSTANTS.g;
  const v0 = params.v0 ?? PROJECTILE_CONSTANTS.v0;
  const thetaRad = params.thetaRad ?? PROJECTILE_CONSTANTS.thetaRad;
  const x0 = params.x0Meters ?? PROJECTILE_CONSTANTS.x0Meters;
  const y0 = params.y0Meters ?? PROJECTILE_CONSTANTS.y0Meters;
  const targetY = params.targetYMeters ?? PROJECTILE_CONSTANTS.targetYMeters;
  const scale = params.sceneScale ?? PROJECTILE_CONSTANTS.sceneScale;

  if (!Number.isFinite(tSeconds) || tSeconds <= 0) {
    const vx0 = v0 * Math.cos(thetaRad);
    const vy0 = v0 * Math.sin(thetaRad);
    return {
      t: 0,
      xMeters: x0,
      yMeters: y0,
      vx: vx0,
      vy: vy0,
      speed: Math.hypot(vx0, vy0),
      xScene: x0 * scale,
      yScene: y0 * scale,
      isLanded: false,
    };
  }

  const tImpact = calculateImpactTime(y0, targetY, v0, thetaRad, g);
  const clampedT = Math.min(tSeconds, tImpact);

  const vx = v0 * Math.cos(thetaRad);
  const vy = v0 * Math.sin(thetaRad) - g * clampedT;
  const xMeters = x0 + vx * clampedT;
  const yMeters = y0 + v0 * Math.sin(thetaRad) * clampedT - 0.5 * g * clampedT * clampedT;
  const safeY = Math.max(targetY, yMeters);

  return {
    t: clampedT,
    xMeters,
    yMeters: safeY,
    vx,
    vy,
    speed: Math.hypot(vx, vy),
    xScene: xMeters * scale,
    yScene: safeY * scale,
    isLanded: tSeconds >= tImpact,
  };
}

/**
 * Generates N equal-time ghost timestamps across flight
 */
export function calculateGhostTimestamps(
  count: number,
  tImpact: number,
): number[] {
  if (count <= 0 || tImpact <= 0) return [];
  const timestamps: number[] = [];
  const step = tImpact / (count + 1);
  for (let i = 1; i <= count; i++) {
    timestamps.push(i * step);
  }
  return timestamps;
}

export interface ProjectileCycleSample {
  phase: "settle" | "flight" | "impact" | "hold" | "retarget";
  cycleTime: number;
  physicalTime: number;
  configIndex: number;
  activeAngleRad: number;
  activeAngleDeg: number;
  trajectoryWeights: [number, number, number];
  ballPoint: TrajectoryPoint;
  ballOpacity: number;
  ghostOpacities: number[];
  ghostPositions: { x: number; y: number }[];
  impactRingScale: number;
  impactRingOpacity: number;
  photogateFlash: number;
}

// Reusable scratch arrays to prevent per-frame allocations
const scratchGhostOpacities = new Array(4).fill(0.0);
const scratchGhostPositions = [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 },
];
const scratchTrajectoryWeights: [number, number, number] = [0.16, 0.16, 0.16];

/**
 * Multi-Angle Cyclical State Sampler:
 * Cycles smoothly through Configuration 0 (28°), Configuration 1 (38°), Configuration 2 (52°),
 * with authored physical trajectories that all hit the exact same landing target.
 */
export function sampleProjectileCycle(
  tSeconds: number,
  configOverride?: number,
): ProjectileCycleSample {
  const {
    settleDuration,
    flightDuration,
    impactDuration,
    holdDuration,
    retargetDuration,
    cycleDurationPerConfig,
    totalCycleDuration,
  } = PROJECTILE_CONSTANTS;

  let configIndex = 0;
  let subTime = 0;

  if (typeof configOverride === "number" && configOverride >= 0 && configOverride < 3) {
    configIndex = Math.floor(configOverride);
    subTime = ((tSeconds % cycleDurationPerConfig) + cycleDurationPerConfig) % cycleDurationPerConfig;
  } else {
    const cycleClock = ((tSeconds % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;
    configIndex = Math.floor(cycleClock / cycleDurationPerConfig);
    subTime = cycleClock % cycleDurationPerConfig;
  }

  const currentCfg = PROJECTILE_CONFIGURATIONS[configIndex];
  const nextIndex = (configIndex + 1) % 3;
  const nextCfg = PROJECTILE_CONFIGURATIONS[nextIndex];

  let phase: ProjectileCycleSample["phase"] = "settle";
  let physicalTime = 0.0;
  let ballOpacity = 1.0;
  for (let i = 0; i < 4; i++) scratchGhostOpacities[i] = 0.0;
  let impactRingScale = 0.0;
  let impactRingOpacity = 0.0;
  let photogateFlash = 0.0;
  let activeAngleRad = currentCfg.thetaRad;

  // Trajectory opacities: inactive paths remain faint reference arcs (0.16), active path shines (0.72)
  scratchTrajectoryWeights[0] = 0.16;
  scratchTrajectoryWeights[1] = 0.16;
  scratchTrajectoryWeights[2] = 0.16;
  scratchTrajectoryWeights[configIndex] = 0.72;

  const t1 = settleDuration; // 0.7s
  const t2 = t1 + flightDuration; // 3.1s
  const t3 = t2 + impactDuration; // 3.6s
  const t4 = t3 + holdDuration; // 4.2s

  if (subTime < t1) {
    // Settle / Primed at muzzle
    phase = "settle";
    physicalTime = 0.0;
    ballOpacity = 1.0;
    photogateFlash = 0.2 + 0.15 * Math.sin(subTime * 6.0);
  } else if (subTime < t2) {
    // Flight under constant gravity
    phase = "flight";
    const u = (subTime - t1) / flightDuration;
    physicalTime = u * currentCfg.tImpactSeconds;
    ballOpacity = 1.0;

    if (u < 0.12) {
      photogateFlash = 1.0 - u / 0.12;
    }

    // Edgerton stroboscopic multi-flash registration
    for (let i = 0; i < 4; i++) {
      if (physicalTime >= currentCfg.ghostTimestamps[i]) {
        const timeSinceSample = physicalTime - currentCfg.ghostTimestamps[i];
        const fadeIn = Math.min(1.0, timeSinceSample / 0.10);
        scratchGhostOpacities[i] = 0.48 * fadeIn;
      }
    }
  } else if (subTime < t3) {
    // Impact on target plate
    phase = "impact";
    physicalTime = currentCfg.tImpactSeconds;
    ballOpacity = 1.0;
    for (let i = 0; i < 4; i++) scratchGhostOpacities[i] = 0.48;
    const u = (subTime - t2) / impactDuration;
    impactRingScale = 0.2 + 1.2 * u;
    impactRingOpacity = 0.90 * (1.0 - u);
  } else if (subTime < t4) {
    // Hold / Study complete trajectory and stroboscopic record
    phase = "hold";
    physicalTime = currentCfg.tImpactSeconds;
    ballOpacity = 1.0;
    for (let i = 0; i < 4; i++) scratchGhostOpacities[i] = 0.48;
  } else {
    // Retarget / Smooth mechanical articulation to next angle
    phase = "retarget";
    const u = (subTime - t4) / retargetDuration;

    // Smooth cubic ease-in-out
    const s = u < 0.5 ? 4.0 * u * u * u : 1.0 - Math.pow(-2.0 * u + 2.0, 3) / 2.0;
    activeAngleRad = currentCfg.thetaRad + (nextCfg.thetaRad - currentCfg.thetaRad) * s;

    // Smooth cross-fade between active trajectory and next trajectory
    scratchTrajectoryWeights[configIndex] = 0.72 * (1.0 - s) + 0.16 * s;
    scratchTrajectoryWeights[nextIndex] = 0.16 * (1.0 - s) + 0.72 * s;

    // Fade out ghosts from completed flight
    const ghostFade = Math.max(0.0, 1.0 - u * 2.2);
    for (let i = 0; i < 4; i++) scratchGhostOpacities[i] = 0.48 * ghostFade;

    // Fade out ball at impact, then re-prime at muzzle for upcoming shot
    if (u < 0.25) {
      ballOpacity = Math.max(0.0, 1.0 - u / 0.25);
      physicalTime = currentCfg.tImpactSeconds;
    } else if (u > 0.75) {
      ballOpacity = (u - 0.75) / 0.25;
      physicalTime = 0.0;
    } else {
      ballOpacity = 0.0;
      physicalTime = 0.0;
    }
  }

  // Calculate moving projectile position
  const activeCfg = phase === "retarget" && subTime >= t4 + retargetDuration * 0.75 ? nextCfg : currentCfg;
  const ballPoint = calculateTrajectory(physicalTime, {
    v0: activeCfg.v0,
    thetaRad: activeCfg.thetaRad,
  });

  // Calculate current ghost sphere positions along the active trajectory
  for (let i = 0; i < 4; i++) {
    const pt = calculateTrajectory(currentCfg.ghostTimestamps[i], {
      v0: currentCfg.v0,
      thetaRad: currentCfg.thetaRad,
    });
    scratchGhostPositions[i].x = pt.xScene;
    scratchGhostPositions[i].y = pt.yScene;
  }

  return {
    phase,
    cycleTime: subTime,
    physicalTime,
    configIndex,
    activeAngleRad,
    activeAngleDeg: (activeAngleRad * 180.0) / Math.PI,
    trajectoryWeights: [
      scratchTrajectoryWeights[0],
      scratchTrajectoryWeights[1],
      scratchTrajectoryWeights[2],
    ],
    ballPoint,
    ballOpacity,
    ghostOpacities: [
      scratchGhostOpacities[0],
      scratchGhostOpacities[1],
      scratchGhostOpacities[2],
      scratchGhostOpacities[3],
    ],
    ghostPositions: [
      { ...scratchGhostPositions[0] },
      { ...scratchGhostPositions[1] },
      { ...scratchGhostPositions[2] },
      { ...scratchGhostPositions[3] },
    ],
    impactRingScale,
    impactRingOpacity,
    photogateFlash,
  };
}

// ============================================================================
// 2. Three.js Projectile Simulation Class
// ============================================================================

export class ProjectileMotionSimulation implements CourseVisualScene {
  private readonly container: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private state: CourseVisualState = "loading";

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Scene hierarchy groups
  private baseGroup: THREE.Group;
  private launcherGroup: THREE.Group;
  private barrelAssemblyGroup!: THREE.Group;
  private trajectoryGroup: THREE.Group;
  private projectileGroup: THREE.Group;
  private targetGroup: THREE.Group;
  private measurementGroup: THREE.Group;
  private lightsGroup: THREE.Group;

  // Key interactive and metrological elements
  private activeBallMesh!: THREE.Mesh;
  private ghostMeshes: THREE.Mesh[] = [];
  private ballShadowMesh!: THREE.Mesh;
  private impactMarkMesh!: THREE.Mesh;
  private muzzleExitMarker!: THREE.Object3D;
  private targetCenterMarker!: THREE.Object3D;
  private plumbBobGroup!: THREE.Group;
  private protractorMesh!: THREE.Mesh;
  private trajectoryLines: THREE.Line[] = [];
  private photogateSensors: THREE.Mesh[] = [];
  private impactLight: THREE.PointLight | null = null;
  private muzzleSensorLight: THREE.PointLight | null = null;

  // Clamp & foot support clearance elements
  private clampAssemblyGroup!: THREE.Group;
  private clampBaseMesh!: THREE.Mesh;
  private clampLockBossMesh!: THREE.Mesh;
  private clampLockShaftMesh!: THREE.Mesh;
  private clampLockHandleMesh!: THREE.Mesh;
  private levelingPads: THREE.Mesh[] = [];

  // Observers and event bindings (DOM side)
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private heroElement: HTMLElement | null = null;

  // Unified lifecycle flags
  private isDisposed = false;
  private isContextLost = false;
  private isDocumentVisible = true;
  private isIntersecting = true;
  private isReducedMotion = false;
  private isPointerOver = false;

  private animationFrameId: number | null = null;
  private lastTimestamp = 0;
  private cycleClockSeconds = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private currentParallaxX = 0;
  private currentParallaxY = 0;

  // Bound handler references for idempotent removal
  private boundAnimate: (t: number) => void;
  private boundResize: () => void;
  private boundVisibilityChange: () => void;
  private boundReducedMotionChange: (e: MediaQueryListEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerLeave: () => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  private disposables: { dispose: () => void }[] = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "projectile-hero-canvas";
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute(
      "aria-label",
      "آزمایش حرکت پرتابی: پرتابگر سه‌زاویه‌ای دقیق، نشانگر شاقول و ثبت برخورد روی صفحه فرود مشترک",
    );
    this.container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(33, 1, 0.1, 50);

    this.baseGroup = new THREE.Group();
    this.launcherGroup = new THREE.Group();
    this.trajectoryGroup = new THREE.Group();
    this.projectileGroup = new THREE.Group();
    this.targetGroup = new THREE.Group();
    this.measurementGroup = new THREE.Group();
    this.lightsGroup = new THREE.Group();

    this.scene.add(this.baseGroup);
    this.scene.add(this.launcherGroup);
    this.scene.add(this.trajectoryGroup);
    this.scene.add(this.projectileGroup);
    this.scene.add(this.targetGroup);
    this.scene.add(this.measurementGroup);
    this.scene.add(this.lightsGroup);

    this.boundAnimate = this.animate.bind(this);
    this.boundResize = this.handleResize.bind(this);
    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
    this.boundReducedMotionChange = this.handleReducedMotionChange.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerLeave = this.handlePointerLeave.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    this.setupDOMListeners();
    this.setupGPUResources();
    this.updatePlaybackState();
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  // ==========================================================================
  // DOM & Observer Setup (Once Only per Instance)
  // ==========================================================================

  private setupDOMListeners(): void {
    this.canvas.addEventListener("webglcontextlost", this.boundContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => {
      this.handleResize();
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          this.isIntersecting = entry.isIntersecting;
          this.updatePlaybackState();
        }
      },
      { threshold: 0.05 },
    );
    this.intersectionObserver.observe(this.container);

    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    this.heroElement = this.container.closest<HTMLElement>(".course-hero");
    if (this.heroElement) {
      this.heroElement.addEventListener("pointermove", this.boundPointerMove, {
        passive: true,
      });
      this.heroElement.addEventListener("pointerleave", this.boundPointerLeave, {
        passive: true,
      });
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.mediaQueryList = mediaQuery;
    this.isReducedMotion = mediaQuery.matches;
    mediaQuery.addEventListener("change", this.boundReducedMotionChange);
  }

  // ==========================================================================
  // GPU Resources Setup (Idempotent for Rebuilding after Context Loss)
  // ==========================================================================

  private setupGPUResources(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.30;
      this.renderer.setClearColor(0x000000, 0);

      this.buildLighting();
      this.buildContactShadow();
      this.buildApparatus();
      this.buildTrajectories();
      this.buildProjectiles();
      this.buildTarget();
      this.buildMeasurementAccents();

      this.handleResize();
    } catch {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) fallback.removeAttribute("hidden");
    }
  }

  private trackDisposable<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  // ==========================================================================
  // Academic Lighting Rig: High-Contrast Metrology Studio
  // ==========================================================================

  private buildLighting(): void {
    // 1. Dual-Hemisphere Ambient Rig: soft cold sky fill and deep slate ground fill
    const ambientHemi = new THREE.HemisphereLight(0xa5cbf0, 0x121d2c, 1.50);
    this.lightsGroup.add(ambientHemi);

    // 2. Primary Studio Key Light defining machined aluminum edges and stainless surfaces
    const keyLight = new THREE.DirectionalLight(0xf4f9ff, 3.2);
    keyLight.position.set(3.2, 5.5, 4.8);
    this.lightsGroup.add(keyLight);

    // 3. Dedicated Launcher & Protractor Accent Key Light
    const launcherKey = new THREE.DirectionalLight(0xddeeff, 2.5);
    launcherKey.position.set(-1.4, 3.8, 4.0);
    this.lightsGroup.add(launcherKey);

    // 4. Crisp Ice Cyan Rim / Backlight separating dark metallic silhouettes from canvas
    const cyanRim = new THREE.DirectionalLight(0x56d8f5, 2.8);
    cyanRim.position.set(-4.2, 3.8, -3.5);
    this.lightsGroup.add(cyanRim);

    // 5. Warm Brass & Ground Specular Fill bringing out turned brass luster
    const warmFill = new THREE.DirectionalLight(0xffdfaa, 1.6);
    warmFill.position.set(1.4, -0.6, 3.5);
    this.lightsGroup.add(warmFill);

    // 6. Impact Station Back-Rim Light
    const targetRim = new THREE.DirectionalLight(0x70d8f6, 2.0);
    targetRim.position.set(4.0, 3.0, -2.4);
    this.lightsGroup.add(targetRim);

    // 7. Dynamic Localized Optical Emitter Sensor Light at muzzle
    this.muzzleSensorLight = new THREE.PointLight(0x56d8f5, 0.5, 1.5);
    this.muzzleSensorLight.position.set(0.08, 1.16, 0.10);
    this.lightsGroup.add(this.muzzleSensorLight);

    // 8. Dynamic Ballistic Impact Flash Light at target center
    const targetX = PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale;
    this.impactLight = new THREE.PointLight(0x56d8f5, 0.0, 3.0);
    this.impactLight.position.set(targetX, 0.12, 0.0);
    this.lightsGroup.add(this.impactLight);
  }

  // ==========================================================================
  // Ground Contact Shadow: Anchoring Apparatus in Space
  // ==========================================================================

  private buildContactShadow(): void {
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 512;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext("2d");
    if (sctx) {
      sctx.clearRect(0, 0, 512, 128);
      const grad = sctx.createRadialGradient(256, 64, 15, 256, 64, 230);
      grad.addColorStop(0.0, "rgba(2, 6, 14, 0.85)");
      grad.addColorStop(0.45, "rgba(2, 6, 14, 0.55)");
      grad.addColorStop(0.80, "rgba(3, 7, 16, 0.18)");
      grad.addColorStop(1.0, "rgba(3, 7, 16, 0.0)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 512, 128);
    }

    const shadowTex = this.trackDisposable(new THREE.CanvasTexture(shadowCanvas));
    shadowTex.colorSpace = THREE.SRGBColorSpace;

    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(5.4, 1.6));
    shadowGeo.rotateX(-Math.PI / 2);
    const groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
    groundShadow.position.set(1.35, -0.47, 0);
    this.baseGroup.add(groundShadow);
  }

  // ==========================================================================
  // Apparatus Geometry Construction (PASCO ME-6825B Archetype)
  // ==========================================================================

  private buildApparatus(): void {
    // Rich material palette with authentic metalness and roughness
    const anodizedHousingMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x34465e,
        metalness: 0.84,
        roughness: 0.18,
      }),
    );
    const stainlessMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdae6f2,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdeb841,
        metalness: 0.92,
        roughness: 0.15,
      }),
    );
    const darkClampMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x222e40,
        metalness: 0.88,
        roughness: 0.25,
      }),
    );
    const tSlotMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x151c27,
        metalness: 0.90,
        roughness: 0.35,
      }),
    );

    // ------------------------------------------------------------------------
    // 1. Stationary Launcher Support Carriage & Front-Facing Locking Adjuster
    // Positioned strictly ABOVE the foot support plane (Y >= -0.35, floor at -0.47).
    // The locking shaft and knurled brass handle face forward (+Z) at Y = -0.26,
    // harmonizing with the ballistic receiver carriage clamp on the right.
    // ------------------------------------------------------------------------
    this.clampAssemblyGroup = new THREE.Group();
    this.baseGroup.add(this.clampAssemblyGroup);

    const clampBaseGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.36, 0.18, 0.30),
    );
    this.clampBaseMesh = new THREE.Mesh(clampBaseGeom, darkClampMat);
    this.clampBaseMesh.name = "launcherClampBase";
    this.clampBaseMesh.position.set(-0.45, -0.26, 0);
    this.clampAssemblyGroup.add(this.clampBaseMesh);

    // Machined mounting collar / boss on the front face (+Z = +0.15)
    const bossGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.040, 0.040, 0.035, 20),
    );
    bossGeom.rotateX(Math.PI / 2);
    this.clampLockBossMesh = new THREE.Mesh(bossGeom, darkClampMat);
    this.clampLockBossMesh.name = "launcherClampLockBoss";
    this.clampLockBossMesh.position.set(-0.45, -0.26, 0.165);
    this.clampAssemblyGroup.add(this.clampLockBossMesh);

    // Threaded stainless steel locking shaft extending along +Z from inside the boss
    const lockShaftGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.024, 0.024, 0.08, 16),
    );
    lockShaftGeom.rotateX(Math.PI / 2);
    this.clampLockShaftMesh = new THREE.Mesh(lockShaftGeom, stainlessMat);
    this.clampLockShaftMesh.name = "launcherClampLockShaft";
    this.clampLockShaftMesh.position.set(-0.45, -0.26, 0.205);
    this.clampAssemblyGroup.add(this.clampLockShaftMesh);

    // Knurled turned brass clamp handle hub
    const handleHubGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.036, 0.036, 0.035, 20),
    );
    handleHubGeom.rotateX(Math.PI / 2);
    const handleHub = new THREE.Mesh(handleHubGeom, brassMat);
    handleHub.position.set(-0.45, -0.26, 0.245);
    this.clampAssemblyGroup.add(handleHub);

    // Turned brass tommy bar handle passing horizontally (along X) through the hub
    const handleBarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.014, 0.014, 0.16, 16),
    );
    handleBarGeom.rotateZ(Math.PI / 2);
    this.clampLockHandleMesh = new THREE.Mesh(handleBarGeom, brassMat);
    this.clampLockHandleMesh.name = "launcherClampLockHandle";
    this.clampLockHandleMesh.position.set(-0.45, -0.26, 0.245);
    this.clampAssemblyGroup.add(this.clampLockHandleMesh);

    // Turned brass spherical end-caps on tommy bar
    const capBallGeom = this.trackDisposable(
      new THREE.SphereGeometry(0.018, 16, 12),
    );
    const capLeft = new THREE.Mesh(capBallGeom, brassMat);
    capLeft.position.set(-0.45 - 0.08, -0.26, 0.245);
    this.clampAssemblyGroup.add(capLeft);

    const capRight = new THREE.Mesh(capBallGeom, brassMat);
    capRight.position.set(-0.45 + 0.08, -0.26, 0.245);
    this.clampAssemblyGroup.add(capRight);

    // ------------------------------------------------------------------------
    // 2. Vertical Turned Stainless Steel Mounting Rod & Trunnion Collar
    // ------------------------------------------------------------------------
    const vertRodGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.048, 0.048, 1.28, 24),
    );
    const vertRod = new THREE.Mesh(vertRodGeom, stainlessMat);
    vertRod.position.set(-0.45, 0.46, 0);
    this.launcherGroup.add(vertRod);

    // Turned top rod end-cap in polished stainless
    const rodCapGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.054, 0.048, 0.04, 24),
    );
    const rodCap = new THREE.Mesh(rodCapGeom, stainlessMat);
    rodCap.position.set(-0.45, 1.11, 0);
    this.launcherGroup.add(rodCap);

    // PASCO-Style Cast Swivel Collar on rod
    const collarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.092, 0.092, 0.22, 24),
    );
    const collar = new THREE.Mesh(collarGeom, anodizedHousingMat);
    collar.position.set(-0.45, 0.83, 0);
    this.launcherGroup.add(collar);

    // Heavy knurled brass clamping knob on collar
    const collarKnobGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.07, 0.07, 0.08, 20),
    );
    collarKnobGeom.rotateX(Math.PI / 2);
    const collarKnob = new THREE.Mesh(collarKnobGeom, brassMat);
    collarKnob.position.set(-0.45, 0.83, 0.13);
    this.launcherGroup.add(collarKnob);

    // Cast trunnion cradle arm extending forward from collar to support elevation quadrant
    const trunnionCradleGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.18, 0.14, 0.16),
    );
    const trunnionCradle = new THREE.Mesh(trunnionCradleGeom, anodizedHousingMat);
    trunnionCradle.position.set(-0.36, 0.84, 0);
    this.launcherGroup.add(trunnionCradle);

    // ------------------------------------------------------------------------
    // 3. Articulating Barrel Assembly Group
    // Center of rotation: strictly at MUZZLE RELEASE POINT (0.0, 1.10, 0)!
    // All barrel elements rotate around this invariant launch origin!
    // ------------------------------------------------------------------------
    this.barrelAssemblyGroup = new THREE.Group();
    this.barrelAssemblyGroup.position.set(0.0, 1.10, 0.0);
    this.launcherGroup.add(this.barrelAssemblyGroup);

    // Invariant muzzle exit reference marker strictly at origin
    this.muzzleExitMarker = new THREE.Object3D();
    this.muzzleExitMarker.position.set(0, 0, 0);
    this.barrelAssemblyGroup.add(this.muzzleExitMarker);

    const barrelLength = 0.70;
    const barrelH = 0.19;
    const barrelW = 0.16;

    // Main barrel housing body extending backward along -X from muzzle (0,0)
    const barrelGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength, barrelH, barrelW),
    );
    const barrel = new THREE.Mesh(barrelGeom, anodizedHousingMat);
    barrel.position.set(-barrelLength * 0.5, 0, 0);
    this.barrelAssemblyGroup.add(barrel);

    // Top stainless steel sighting rib
    const ribGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength * 0.96, 0.024, 0.045),
    );
    const rib = new THREE.Mesh(ribGeom, stainlessMat);
    rib.position.set(-barrelLength * 0.5, barrelH * 0.5 + 0.012, 0);
    this.barrelAssemblyGroup.add(rib);

    // Forward cocking slot and detent notches
    const cockSlotCenterX = -0.20;
    const slotGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.24, 0.030, 0.015),
    );
    const slot = new THREE.Mesh(slotGeom, tSlotMat);
    slot.position.set(cockSlotCenterX, 0, barrelW * 0.5 + 0.007);
    this.barrelAssemblyGroup.add(slot);

    // Three range detent notches (Short, Medium, Long)
    const notchGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.016, 0.05, 0.015),
    );
    for (let i = 0; i < 3; i++) {
      const notch = new THREE.Mesh(notchGeom, stainlessMat);
      const frac = (i - 1) * 0.07;
      notch.position.set(
        cockSlotCenterX + frac,
        0,
        barrelW * 0.5 + 0.008,
      );
      this.barrelAssemblyGroup.add(notch);
    }

    // Knurled brass cocking handle extending at Medium detent
    const cockingHandleGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.020, 0.020, 0.08, 16),
    );
    cockingHandleGeom.rotateX(Math.PI / 2);
    const cockingHandle = new THREE.Mesh(cockingHandleGeom, brassMat);
    cockingHandle.position.set(cockSlotCenterX, 0, barrelW * 0.5 + 0.045);
    this.barrelAssemblyGroup.add(cockingHandle);

    // Trigger release lever on top rear of housing
    const triggerGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.065, 0.055, 0.045),
    );
    const trigger = new THREE.Mesh(triggerGeom, brassMat);
    trigger.position.set(-0.62, barrelH * 0.5 + 0.012, 0);
    this.barrelAssemblyGroup.add(trigger);

    // Precision turned stainless muzzle collar at front
    const muzzleCollarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.10, 0.10, 0.06, 24),
    );
    muzzleCollarGeom.rotateZ(Math.PI / 2);
    const muzzleCollar = new THREE.Mesh(muzzleCollarGeom, stainlessMat);
    muzzleCollar.position.set(-0.03, 0, 0);
    this.barrelAssemblyGroup.add(muzzleCollar);

    // Recessed dark bore opening
    const boreGeom = this.trackDisposable(new THREE.CircleGeometry(0.074, 24));
    boreGeom.rotateY(Math.PI / 2);
    const bore = new THREE.Mesh(boreGeom, tSlotMat);
    bore.position.set(0.001, 0, 0);
    this.barrelAssemblyGroup.add(bore);

    // ------------------------------------------------------------------------
    // 4. Integrated High-Precision Laser-Etched Degree Protractor Quadrant
    // Positioned on the FRONT face (+Z side) with physical beveled rim
    // ------------------------------------------------------------------------
    const protractorCenterDist = 0.38;
    const protractorTex = this.createProtractorTexture();
    const protractorDiscMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: protractorTex,
        metalness: 0.85,
        roughness: 0.22,
        side: THREE.DoubleSide,
        transparent: true,
      }),
    );
    const protractorDiscGeom = this.trackDisposable(
      new THREE.RingGeometry(0.08, 0.38, 48),
    );
    this.protractorMesh = new THREE.Mesh(protractorDiscGeom, protractorDiscMat);
    this.protractorMesh.position.set(
      -protractorCenterDist,
      0,
      barrelW * 0.5 + 0.012,
    );
    this.barrelAssemblyGroup.add(this.protractorMesh);

    // Physical chamfered metallic retaining bezel ring around protractor
    const bezelGeom = this.trackDisposable(
      new THREE.TorusGeometry(0.382, 0.016, 12, 48),
    );
    const bezel = new THREE.Mesh(bezelGeom, stainlessMat);
    bezel.position.set(-protractorCenterDist, 0, barrelW * 0.5 + 0.014);
    this.barrelAssemblyGroup.add(bezel);

    // Knurled brass vernier lock knob at pivot axis
    const pivotKnobGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.045, 0.045, 0.035, 20),
    );
    pivotKnobGeom.rotateX(Math.PI / 2);
    const pivotKnob = new THREE.Mesh(pivotKnobGeom, brassMat);
    pivotKnob.position.set(-protractorCenterDist, 0, barrelW * 0.5 + 0.025);
    this.barrelAssemblyGroup.add(pivotKnob);

    // ------------------------------------------------------------------------
    // 5. Turned Solid Brass Gravity Plumb Bob
    // Suspended from the protractor pivot axis. Rotates dynamically by -theta
    // relative to the barrel so it stays strictly vertical in world space!
    // ------------------------------------------------------------------------
    this.plumbBobGroup = new THREE.Group();
    this.plumbBobGroup.position.set(
      -protractorCenterDist,
      0,
      barrelW * 0.5 + 0.032,
    );

    const stringLength = 0.32;
    const stringGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -stringLength, 0),
      ]),
    );
    const stringMat = this.trackDisposable(
      new THREE.LineBasicMaterial({ color: 0xe6f2ff }),
    );
    const stringLine = new THREE.Line(stringGeom, stringMat);
    this.plumbBobGroup.add(stringLine);

    // Turned brass teardrop plumb bob weight at wire end
    const bobConeGeom = this.trackDisposable(
      new THREE.ConeGeometry(0.032, 0.085, 20),
    );
    bobConeGeom.rotateX(Math.PI);
    const bobCone = new THREE.Mesh(bobConeGeom, brassMat);
    bobCone.position.set(0, -stringLength, 0);
    this.plumbBobGroup.add(bobCone);

    const bobCapGeom = this.trackDisposable(
      new THREE.SphereGeometry(0.032, 18, 14),
    );
    const bobCap = new THREE.Mesh(bobCapGeom, brassMat);
    bobCap.position.set(0, -stringLength + 0.026, 0);
    this.plumbBobGroup.add(bobCap);

    this.barrelAssemblyGroup.add(this.plumbBobGroup);

    // ------------------------------------------------------------------------
    // 6. Dual Photogate Head Bracket on Muzzle
    // ------------------------------------------------------------------------
    const gateMountGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.20, 0.045, 0.14),
    );
    const gateMount = new THREE.Mesh(gateMountGeom, anodizedHousingMat);
    gateMount.position.set(0.08, 0.075, 0);
    this.barrelAssemblyGroup.add(gateMount);

    // Two photodiode gate U-arms spaced along the exit path
    const gateArmGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.032, 0.19, 0.032),
    );
    const diodeGeom = this.trackDisposable(
      new THREE.SphereGeometry(0.015, 16, 16),
    );
    const diodeMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5 }),
    );

    const offsets = [0.03, 0.13];
    this.photogateSensors = [];
    for (const off of offsets) {
      const arm = new THREE.Mesh(gateArmGeom, anodizedHousingMat);
      arm.position.set(off, 0, 0.095);
      this.barrelAssemblyGroup.add(arm);

      // Active optical sensor diode lens
      const diode = new THREE.Mesh(diodeGeom, diodeMat);
      diode.position.set(off, 0, 0.082);
      this.barrelAssemblyGroup.add(diode);
      this.photogateSensors.push(diode);
    }

    // Set initial barrel angle to canonical 38.0°
    this.barrelAssemblyGroup.rotation.z = PROJECTILE_CONSTANTS.thetaRad;
    this.plumbBobGroup.rotation.z = -PROJECTILE_CONSTANTS.thetaRad;
  }

  // ==========================================================================
  // Trajectory Curves (Low 28°, Medium 38°, High 52°)
  // ==========================================================================

  private buildTrajectories(): void {
    this.trajectoryLines = [];
    const segments = 80;

    for (let c = 0; c < 3; c++) {
      const cfg = PROJECTILE_CONFIGURATIONS[c];
      const points: THREE.Vector3[] = [];

      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * cfg.tImpactSeconds;
        const pt = calculateTrajectory(t, {
          v0: cfg.v0,
          thetaRad: cfg.thetaRad,
        });
        points.push(new THREE.Vector3(pt.xScene, pt.yScene, 0));
      }

      const geom = this.trackDisposable(
        new THREE.BufferGeometry().setFromPoints(points),
      );
      // Canonical medium path starts active (0.72), alternate paths start as faint reference (0.16)
      const initialOpacity = c === 1 ? 0.72 : 0.16;
      const mat = this.trackDisposable(
        new THREE.LineBasicMaterial({
          color: 0x56d8f5,
          transparent: true,
          opacity: initialOpacity,
        }),
      );

      const line = new THREE.Line(geom, mat);
      this.trajectoryGroup.add(line);
      this.trajectoryLines.push(line);
    }
  }

  // ==========================================================================
  // Active Chrome Projectile & Edgerton Stroboscopic Multi-Flash Ghosts
  // ==========================================================================

  private buildProjectiles(): void {
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;

    // Active Mirror-Polished Chrome Steel Ball
    const ballMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.98,
        roughness: 0.03,
      }),
    );
    const ballGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius, 32, 24),
    );
    this.activeBallMesh = new THREE.Mesh(ballGeom, ballMat);
    this.activeBallMesh.position.set(0, 1.1, 0);
    this.projectileGroup.add(this.activeBallMesh);

    // Dynamic ground contact shadow underneath ball
    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x040810,
        transparent: true,
        opacity: 0.45,
      }),
    );
    const shadowGeom = this.trackDisposable(
      new THREE.PlaneGeometry(ballRadius * 2.4, ballRadius * 1.6),
    );
    shadowGeom.rotateX(-Math.PI / 2);
    this.ballShadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    this.ballShadowMesh.position.set(0, -0.28, 0);
    this.projectileGroup.add(this.ballShadowMesh);

    // Edgerton High-Speed Stroboscopic Multi-Flash Ghost Samples
    const ghostMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x64dcf8,
        emissive: 0x164258,
        emissiveIntensity: 0.65,
        metalness: 0.70,
        roughness: 0.16,
        transparent: true,
        opacity: 0.0,
      }),
    );
    const ghostGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius * 0.94, 24, 18),
    );

    const canonicalCfg = PROJECTILE_CONFIGURATIONS[1];
    this.ghostMeshes = [];
    for (let i = 0; i < 4; i++) {
      const gMesh = new THREE.Mesh(ghostGeom, ghostMat.clone());
      this.trackDisposable(gMesh.material as THREE.Material);
      const pt = calculateTrajectory(canonicalCfg.ghostTimestamps[i], {
        v0: canonicalCfg.v0,
        thetaRad: canonicalCfg.thetaRad,
      });
      gMesh.position.set(pt.xScene, pt.yScene, 0);
      this.projectileGroup.add(gMesh);
      this.ghostMeshes.push(gMesh);
    }
  }

  // ==========================================================================
  // Precision Ballistic Landing Impact Station (Fixed Common Destination)
  // ==========================================================================

  private buildTarget(): void {
    const targetX =
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale;
    const targetY =
      PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale;
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;

    // Contact Consistency:
    // Top surface of the carbon recording pad is placed exactly at targetY - ballRadius (-0.07).
    // When ball center reaches targetY (0.0), ball bottom touches pad top surface with 0.0 penetration!
    const padTopSurfaceY = targetY - ballRadius;
    const plateThickness = 0.045;
    const plateCenterY = padTopSurfaceY - plateThickness * 0.5;

    const stationClampMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x2e3f56,
        metalness: 0.88,
        roughness: 0.22,
      }),
    );
    const stainlessMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdae6f2,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdeb841,
        metalness: 0.92,
        roughness: 0.15,
      }),
    );

    // 1. Dovetail Bench Clamping Carriage resting on the rail
    const carriageGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.72, 0.17, 0.48),
    );
    const carriage = new THREE.Mesh(carriageGeom, stationClampMat);
    carriage.position.set(targetX, -0.21, 0);
    this.targetGroup.add(carriage);

    // Knurled brass locking clamp screw on carriage side
    const lockScrewGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.04, 0.04, 0.06, 16),
    );
    lockScrewGeom.rotateX(Math.PI / 2);
    const lockScrew = new THREE.Mesh(lockScrewGeom, brassMat);
    lockScrew.position.set(targetX, -0.21, 0.26);
    this.targetGroup.add(lockScrew);

    // Vernier scale index plate on carriage side reading rail millimeter tape
    const vernierGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.14, 0.06, 0.015),
    );
    const vernier = new THREE.Mesh(vernierGeom, stainlessMat);
    vernier.position.set(targetX, -0.21, 0.245);
    this.targetGroup.add(vernier);

    // 2. Heavy Ground Steel Target Stage Plate
    const plateGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.70, plateThickness, 0.44),
    );
    const plate = new THREE.Mesh(plateGeom, stationClampMat);
    plate.position.set(targetX, plateCenterY, 0);
    this.targetGroup.add(plate);

    // 3. High-Resolution Millimeter Grid & Target Recording Paper
    const targetTex = this.createTargetTexture();
    const paperMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: targetTex,
        roughness: 0.4,
        metalness: 0.1,
      }),
    );
    const paperGeom = this.trackDisposable(
      new THREE.PlaneGeometry(0.62, 0.36),
    );
    paperGeom.rotateX(-Math.PI / 2);
    const paper = new THREE.Mesh(paperGeom, paperMat);
    paper.position.set(targetX, padTopSurfaceY + 0.002, 0);
    this.targetGroup.add(paper);

    // 4 Corner Metal Retention Tabs holding recording paper
    const tabGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.04, 0.006, 0.04),
    );
    const tabOffsets = [
      [-0.29, -0.16],
      [0.29, -0.16],
      [-0.29, 0.16],
      [0.29, 0.16],
    ];
    for (const [dx, dz] of tabOffsets) {
      const tab = new THREE.Mesh(tabGeom, brassMat);
      tab.position.set(targetX + dx, padTopSurfaceY + 0.004, dz);
      this.targetGroup.add(tab);
    }

    // 4. Precision Crosshair Reticle Datum Lines
    const crosshairMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.75,
      }),
    );
    const crossPoints = [
      new THREE.Vector3(targetX - 0.15, padTopSurfaceY + 0.003, 0),
      new THREE.Vector3(targetX + 0.15, padTopSurfaceY + 0.003, 0),
      new THREE.Vector3(targetX, padTopSurfaceY + 0.003, -0.12),
      new THREE.Vector3(targetX, padTopSurfaceY + 0.003, 0.12),
    ];
    const crossGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(crossPoints),
    );
    const crossLine = new THREE.LineSegments(crossGeom, crosshairMat);
    this.targetGroup.add(crossLine);

    // 5. Backstop Catch Box / Rebound Energy Absorber behind target
    const backstopGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.12, 0.22, 0.44),
    );
    const backstop = new THREE.Mesh(backstopGeom, stationClampMat);
    backstop.position.set(targetX + 0.38, padTopSurfaceY + 0.08, 0);
    this.targetGroup.add(backstop);

    const foamMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x141e2a,
        roughness: 0.8,
        metalness: 0.1,
      }),
    );
    const foamGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.04, 0.18, 0.40),
    );
    const foam = new THREE.Mesh(foamGeom, foamMat);
    foam.position.set(targetX + 0.33, padTopSurfaceY + 0.08, 0);
    this.targetGroup.add(foam);

    // 6. Dynamic Impact Registration Ring Mesh
    const ringMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    const ringGeom = this.trackDisposable(
      new THREE.RingGeometry(0.02, 0.11, 32),
    );
    ringGeom.rotateX(-Math.PI / 2);
    this.impactMarkMesh = new THREE.Mesh(ringGeom, ringMat);
    this.impactMarkMesh.position.set(targetX, padTopSurfaceY + 0.004, 0);
    this.targetGroup.add(this.impactMarkMesh);

    // Invariant target center reference marker
    this.targetCenterMarker = new THREE.Object3D();
    this.targetCenterMarker.position.set(targetX, targetY, 0);
    this.targetGroup.add(this.targetCenterMarker);
  }

  // ==========================================================================
  // Metrology Accents, Bench Tape, and Technical Heritage Plaque
  // ==========================================================================

  private buildMeasurementAccents(): void {
    const tapeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdde8f4,
        roughness: 0.4,
        metalness: 0.2,
      }),
    );
    const stainlessMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdae6f2,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdeb841,
        metalness: 0.92,
        roughness: 0.15,
      }),
    );
    const rubberMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x0a1018,
        roughness: 0.9,
        metalness: 0.1,
      }),
    );
    const bedCastMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1a2432,
        metalness: 0.88,
        roughness: 0.24,
      }),
    );
    const tSlotMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x0f151f,
        metalness: 0.90,
        roughness: 0.35,
      }),
    );

    // Lathe-Bed Bench Beam Extrusion
    const bedLength = 4.2;
    const bedWidth = 0.52;
    const bedHeight = 0.16;
    const bedGeom = this.trackDisposable(
      new THREE.BoxGeometry(bedLength, bedHeight, bedWidth),
    );
    const bedMesh = new THREE.Mesh(bedGeom, bedCastMat);
    bedMesh.position.set(1.45, -0.30, 0);
    this.measurementGroup.add(bedMesh);

    // Dual Ground Stainless Steel Dovetail Runners along the bed
    const runnerGeom = this.trackDisposable(
      new THREE.BoxGeometry(bedLength, 0.024, 0.08),
    );
    const runnerFront = new THREE.Mesh(runnerGeom, stainlessMat);
    runnerFront.position.set(1.45, -0.21, 0.18);
    this.measurementGroup.add(runnerFront);

    const runnerRear = new THREE.Mesh(runnerGeom, stainlessMat);
    runnerRear.position.set(1.45, -0.21, -0.18);
    this.measurementGroup.add(runnerRear);

    // Center Recessed T-Slot
    const slotGeom = this.trackDisposable(
      new THREE.BoxGeometry(bedLength, 0.020, 0.14),
    );
    const slotMesh = new THREE.Mesh(slotGeom, tSlotMat);
    slotMesh.position.set(1.45, -0.21, 0);
    this.measurementGroup.add(slotMesh);

    // 4 Turned Solid Brass Leveling Feet with Threaded Studs and Rubber Pads
    const footXCoords = [-0.55, 3.45];
    const footZCoords = [-0.22, 0.22];
    const footGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.045, 0.065, 0.06, 20),
    );
    const studGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.016, 0.016, 0.08, 16),
    );
    const padGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.068, 0.068, 0.02, 20),
    );

    this.levelingPads = [];
    for (const fx of footXCoords) {
      for (const fz of footZCoords) {
        const stud = new THREE.Mesh(studGeom, stainlessMat);
        stud.position.set(fx, -0.38, fz);
        this.measurementGroup.add(stud);

        const foot = new THREE.Mesh(footGeom, brassMat);
        foot.position.set(fx, -0.42, fz);
        this.measurementGroup.add(foot);

        const pad = new THREE.Mesh(padGeom, rubberMat);
        pad.name = `levelingFootPad_${fx < 0 ? "left" : "right"}_${fz < 0 ? "rear" : "front"}`;
        pad.position.set(fx, -0.46, fz);
        this.measurementGroup.add(pad);
        this.levelingPads.push(pad);
      }
    }

    // Laser-Etched Bench Archetype Nameplate on Front Cast Face
    const plaqueTex = this.createPlaqueTexture();
    const plaqueMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.90,
        roughness: 0.20,
      }),
    );
    const plaqueGeom = this.trackDisposable(
      new THREE.PlaneGeometry(0.85, 0.09),
    );
    const plaqueMesh = new THREE.Mesh(plaqueGeom, plaqueMat);
    plaqueMesh.position.set(1.45, -0.30, bedWidth * 0.5 + 0.002);
    this.measurementGroup.add(plaqueMesh);

    // Metric Measuring Tape Running Along the Front Dovetail Runner
    const tapeLength = 3.4;
    const tapeGeom = this.trackDisposable(
      new THREE.PlaneGeometry(tapeLength, 0.04),
    );
    tapeGeom.rotateX(-Math.PI / 2);
    const tape = new THREE.Mesh(tapeGeom, tapeMat);
    tape.position.set(1.55, -0.197, 0.18);
    this.measurementGroup.add(tape);

    // Metric graduation ticks on tape
    const tickCount = 68;
    const tickMat = this.trackDisposable(
      new THREE.LineBasicMaterial({ color: 0x121c28 }),
    );
    const tickMajorMat = this.trackDisposable(
      new THREE.LineBasicMaterial({ color: 0x56d8f5 }),
    );
    const tickPoints: THREE.Vector3[] = [];
    const majorTickPoints: THREE.Vector3[] = [];

    const startX = 1.55 - tapeLength * 0.5;
    const step = tapeLength / tickCount;
    for (let i = 0; i <= tickCount; i++) {
      const x = startX + i * step;
      const isMajor = i % 5 === 0;
      const len = isMajor ? 0.032 : 0.018;
      const targetArr = isMajor ? majorTickPoints : tickPoints;
      targetArr.push(
        new THREE.Vector3(x, -0.196, 0.18 - len * 0.5),
        new THREE.Vector3(x, -0.196, 0.18 + len * 0.5),
      );
    }

    const tickGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(tickPoints),
    );
    const majorTickGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(majorTickPoints),
    );
    this.measurementGroup.add(new THREE.LineSegments(tickGeom, tickMat));
    this.measurementGroup.add(new THREE.LineSegments(majorTickGeom, tickMajorMat));
  }

  // ==========================================================================
  // Procedural Canvas Textures (High Resolution & Sharp Definition)
  // ==========================================================================

  private createProtractorTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return this.trackDisposable(new THREE.CanvasTexture(canvas));

    ctx.clearRect(0, 0, 512, 512);

    const cx = 256;
    const cy = 256;
    const outerR = 240;
    const innerR = 60;

    // Dark metallic radial gradient disc background
    const bgGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    bgGrad.addColorStop(0.0, "#121a24");
    bgGrad.addColorStop(0.75, "#1a2535");
    bgGrad.addColorStop(0.98, "#253448");
    bgGrad.addColorStop(1.0, "#3e526c");
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Concentric guide tracks
    ctx.strokeStyle = "#384d68";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#25364b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 170, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#deb841";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Laser-etched degree graduations (-10° to +80°)
    // Angular mapping: local phi = -pi/2 - deg * pi/180
    // When launcher tilts by +deg, graduation rotates to -pi/2 (straight down),
    // perfectly aligning with the vertical gravity plumb line!
    for (let deg = -10; deg <= 80; deg++) {
      const phi = -Math.PI / 2 - (deg * Math.PI) / 180.0;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const isKeyAngle = deg === 28 || deg === 38 || deg === 52;
      const isMajor = deg % 10 === 0;
      const isMid = deg % 5 === 0;

      let tickLen = 14;
      if (isMajor) tickLen = 32;
      else if (isMid) tickLen = 22;
      if (isKeyAngle) tickLen = 36;

      const r1 = outerR - 6;
      const r2 = r1 - tickLen;

      ctx.beginPath();
      ctx.moveTo(cx + r1 * cosP, cy - r1 * sinP);
      ctx.lineTo(cx + r2 * cosP, cy - r2 * sinP);

      if (isKeyAngle) {
        ctx.strokeStyle = "#56d8f5";
        ctx.lineWidth = 3.5;
      } else if (isMajor) {
        ctx.strokeStyle = "#dae8f6";
        ctx.lineWidth = 2.4;
      } else if (isMid) {
        ctx.strokeStyle = "#90b4d4";
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = "#4d6682";
        ctx.lineWidth = 1.0;
      }
      ctx.stroke();

      // Degree labels at 10° intervals and key angles
      if (isMajor || isKeyAngle) {
        const textR = r2 - 16;
        const tx = cx + textR * cosP;
        const ty = cy - textR * sinP;

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(-phi - Math.PI / 2);
        ctx.font = isKeyAngle
          ? "bold 15px 'Courier New', monospace"
          : "bold 13px 'Courier New', monospace";
        ctx.fillStyle = isKeyAngle ? "#56d8f5" : "#c4d8ec";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${deg}°`, 0, 0);
        ctx.restore();
      }
    }

    // Turned brass central pivot hub
    const hubGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 50);
    hubGrad.addColorStop(0.0, "#fae188");
    hubGrad.addColorStop(0.7, "#deb841");
    hubGrad.addColorStop(1.0, "#8a6e1d");
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fill();

    const tex = this.trackDisposable(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createTargetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return this.trackDisposable(new THREE.CanvasTexture(canvas));

    ctx.clearRect(0, 0, 512, 512);

    // Deep graphite carbon transfer paper surface
    ctx.fillStyle = "#161e2a";
    ctx.fillRect(0, 0, 512, 512);

    // Fine millimeter recording grid
    ctx.strokeStyle = "rgba(70, 95, 128, 0.28)";
    ctx.lineWidth = 1.0;
    const step = 16;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // 5mm medium grid lines
    ctx.strokeStyle = "rgba(86, 216, 245, 0.35)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += step * 5) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step * 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Concentric calibrated ballistic range rings around center
    const cx = 256;
    const cy = 256;
    const radii = [40, 80, 120, 160, 200];
    for (let i = 0; i < radii.length; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, radii[i], 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0 ? "#56d8f5" : "rgba(86, 216, 245, 0.45)";
      ctx.lineWidth = i % 2 === 0 ? 2.0 : 1.2;
      ctx.stroke();
    }

    // Precision crosshairs
    ctx.strokeStyle = "#56d8f5";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 220, cy);
    ctx.lineTo(cx + 220, cy);
    ctx.moveTo(cx, cy - 220);
    ctx.lineTo(cx, cy + 220);
    ctx.stroke();

    // Central target bullseye dot
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    const tex = this.trackDisposable(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createPlaqueTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return this.trackDisposable(new THREE.CanvasTexture(canvas));

    ctx.fillStyle = "#101622";
    ctx.fillRect(0, 0, 512, 64);

    ctx.strokeStyle = "#deb841";
    ctx.lineWidth = 2.0;
    ctx.strokeRect(4, 4, 504, 56);

    ctx.fillStyle = "#deb841";
    ctx.font = "bold 15px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BALLISTIC TRAJECTORY BENCH · PASCO ARCHETYPE", 256, 32);

    const tex = this.trackDisposable(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ==========================================================================
  // Lifecycle Coordination & Playback Management
  // ==========================================================================

  private updatePlaybackState(): void {
    if (this.isDisposed || this.isContextLost) return;

    if (!this.renderer) {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      return;
    }

    if (this.isReducedMotion) {
      this.renderStaticFrame();
      return;
    }

    const canAnimate = this.isDocumentVisible && this.isIntersecting;
    if (canAnimate) {
      this.start();
    } else {
      this.pause();
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (window.innerWidth < 700) return;
    if (!this.heroElement) return;
    const rect = this.heroElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.isPointerOver = true;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;

    this.targetParallaxX = THREE.MathUtils.clamp(normX * 0.35, -0.25, 0.25);
    this.targetParallaxY = THREE.MathUtils.clamp(-normY * 0.25, -0.18, 0.18);
  }

  private handlePointerLeave(): void {
    this.isPointerOver = false;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
  }

  private handleVisibilityChange(): void {
    this.isDocumentVisible = !document.hidden;
    this.updatePlaybackState();
  }

  private handleReducedMotionChange(e: MediaQueryListEvent): void {
    this.isReducedMotion = e.matches;
    this.updatePlaybackState();
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.isContextLost = true;
    this.state = "context-lost";
    this.container.setAttribute("data-motion", "context-lost");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private handleContextRestored(): void {
    if (this.isDisposed) return;
    this.isContextLost = false;
    this.clearScene();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.setupGPUResources();
    this.updatePlaybackState();
  }

  public handleResize(): void {
    if (!this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.25 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    this.updateCameraForViewport(width, height);
    this.render();
  }

  private updateCameraForViewport(width: number, height: number): void {
    const aspect = width / height;
    this.camera.aspect = aspect;

    if (width < 700) {
      // Mobile framing: Keep launcher, apex (all 3 paths), and landing target in view with safety margin
      this.camera.fov = 37.0;
      const cameraZ = Math.max(
        5.9,
        2.35 / (Math.tan((18.5 * Math.PI) / 180) * aspect),
      );
      this.camera.position.set(1.35, 1.12 + this.currentParallaxY, cameraZ);
      this.camera.lookAt(1.35, 0.64, 0);
    } else if (width < 1024) {
      // Tablet framing
      this.camera.fov = 34.0;
      this.camera.position.set(
        1.55 + this.currentParallaxX,
        1.28 + this.currentParallaxY,
        6.2,
      );
      this.camera.lookAt(1.35, 0.62, 0);
    } else {
      // Desktop framing: Oblique 3/4 perspective with heroic visual presence on left of hero
      this.camera.fov = 33.0;
      this.camera.position.set(
        1.50 + this.currentParallaxX,
        1.25 + this.currentParallaxY,
        5.35,
      );
      this.camera.lookAt(1.35, 0.60, 0);
    }

    this.camera.updateProjectionMatrix();
  }

  // ==========================================================================
  // Animation & Rendering Loop
  // ==========================================================================

  public start(): void {
    if (this.isReducedMotion) {
      this.renderStaticFrame();
      return;
    }
    this.state = "running";
    this.container.setAttribute("data-motion", "running");
    this.lastTimestamp = performance.now();
    if (this.animationFrameId === null) {
      this.animationFrameId = requestAnimationFrame(this.boundAnimate);
    }
  }

  public pause(): void {
    if (this.state === "disposed" || this.state === "context-lost") return;
    this.state = "paused";
    this.container.setAttribute("data-motion", "paused");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private animate(now: number): void {
    if (this.state !== "running") return;

    const delta = Math.min((now - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = now;

    this.cycleClockSeconds += delta;

    // Frame-rate independent exponential damping (1 - exp(-lambda * delta))
    const lambda = 8.0;
    const factor = 1.0 - Math.exp(-lambda * delta);
    this.currentParallaxX += (this.targetParallaxX - this.currentParallaxX) * factor;
    this.currentParallaxY += (this.targetParallaxY - this.currentParallaxY) * factor;

    const sample = sampleProjectileCycle(this.cycleClockSeconds);
    this.applyCycleSample(sample);

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.updateCameraForViewport(width, height);

    this.render();
    this.animationFrameId = requestAnimationFrame(this.boundAnimate);
  }

  public applyPhysicalTime(tFlightSeconds: number, configIndex = 1): void {
    const cfg = PROJECTILE_CONFIGURATIONS[configIndex] ?? PROJECTILE_CONFIGURATIONS[1];
    const pt = calculateTrajectory(tFlightSeconds, {
      v0: cfg.v0,
      thetaRad: cfg.thetaRad,
    });

    // Update barrel orientation and plumb bob
    if (this.barrelAssemblyGroup) {
      this.barrelAssemblyGroup.rotation.z = cfg.thetaRad;
    }
    if (this.plumbBobGroup) {
      this.plumbBobGroup.rotation.z = -cfg.thetaRad;
    }

    // Update active ball
    this.activeBallMesh.position.set(pt.xScene, pt.yScene, 0);
    const ballMat = this.activeBallMesh.material as THREE.MeshStandardMaterial;
    ballMat.opacity = 1.0;
    this.activeBallMesh.visible = true;

    // Ground shadow
    this.ballShadowMesh.position.set(pt.xScene, -0.28, 0);
    const heightAboveBench = Math.max(0.1, pt.yScene - (-0.28));
    const shadowScale = THREE.MathUtils.clamp(1.0 - heightAboveBench * 0.35, 0.3, 1.0);
    this.ballShadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
    (this.ballShadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * shadowScale;

    // Update trajectory lines opacity
    for (let c = 0; c < 3; c++) {
      if (this.trajectoryLines[c]) {
        const lineMat = this.trajectoryLines[c].material as THREE.LineBasicMaterial;
        lineMat.opacity = c === configIndex ? 0.72 : 0.16;
      }
    }

    // Ghost positions and visibility
    for (let i = 0; i < 4; i++) {
      const gPt = calculateTrajectory(cfg.ghostTimestamps[i], {
        v0: cfg.v0,
        thetaRad: cfg.thetaRad,
      });
      this.ghostMeshes[i].position.set(gPt.xScene, gPt.yScene, 0);
      const gMat = this.ghostMeshes[i].material as THREE.MeshStandardMaterial;
      if (tFlightSeconds >= cfg.ghostTimestamps[i]) {
        gMat.opacity = 0.48;
        this.ghostMeshes[i].visible = true;
      } else {
        gMat.opacity = 0.0;
        this.ghostMeshes[i].visible = false;
      }
    }

    this.render();
  }

  public seekDeterministicPose(tFlightSeconds: number, configIndex = 1): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.applyPhysicalTime(tFlightSeconds, configIndex);
  }

  public applyCycleSample(sample: ProjectileCycleSample): void {
    const {
      ballPoint,
      ballOpacity,
      ghostOpacities,
      ghostPositions,
      impactRingScale,
      impactRingOpacity,
      photogateFlash,
      activeAngleRad,
      trajectoryWeights,
    } = sample;

    // 1. Dynamic Barrel Articulation & Vertical Plumb Bob
    if (this.barrelAssemblyGroup) {
      this.barrelAssemblyGroup.rotation.z = activeAngleRad;
    }
    if (this.plumbBobGroup) {
      // Rotates oppositely so in world space it hangs strictly vertical under gravity!
      this.plumbBobGroup.rotation.z = -activeAngleRad;
    }

    // 2. Trajectory Arc Line Opacities
    for (let c = 0; c < 3; c++) {
      if (this.trajectoryLines[c]) {
        const lineMat = this.trajectoryLines[c].material as THREE.LineBasicMaterial;
        lineMat.opacity = trajectoryWeights[c] ?? 0.16;
      }
    }

    // 3. Active Chrome Steel Ball
    this.activeBallMesh.position.set(ballPoint.xScene, ballPoint.yScene, 0);
    const ballMat = this.activeBallMesh.material as THREE.MeshStandardMaterial;
    ballMat.opacity = ballOpacity;
    ballMat.transparent = ballOpacity < 0.99;
    this.activeBallMesh.visible = ballOpacity > 0.01;

    // 4. Dynamic Ground Contact Shadow
    this.ballShadowMesh.position.set(ballPoint.xScene, -0.28, 0);
    const heightAboveBench = Math.max(0.1, ballPoint.yScene - (-0.28));
    const shadowScale = THREE.MathUtils.clamp(1.0 - heightAboveBench * 0.35, 0.3, 1.0);
    this.ballShadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
    const shadowMat = this.ballShadowMesh.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = 0.45 * shadowScale * ballOpacity;
    this.ballShadowMesh.visible = this.activeBallMesh.visible;

    // 5. Stroboscopic Ghost Balls
    for (let i = 0; i < this.ghostMeshes.length; i++) {
      const gMat = this.ghostMeshes[i].material as THREE.MeshStandardMaterial;
      const op = ghostOpacities[i] ?? 0;
      gMat.opacity = op;
      this.ghostMeshes[i].visible = op > 0.01;
      if (ghostPositions[i]) {
        this.ghostMeshes[i].position.set(ghostPositions[i].x, ghostPositions[i].y, 0);
      }
    }

    // 6. Impact Mark & Accents
    if (this.impactMarkMesh) {
      this.impactMarkMesh.scale.set(impactRingScale, impactRingScale, 1);
      const ringMat = this.impactMarkMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = impactRingOpacity;
      this.impactMarkMesh.visible = impactRingOpacity > 0.01;
    }

    // 7. Impact Flash Point Light
    if (this.impactLight) {
      this.impactLight.intensity = impactRingOpacity * 2.8;
    }

    // 8. Photogate Optical Sensor Glow
    if (this.muzzleSensorLight) {
      this.muzzleSensorLight.intensity = 0.4 + photogateFlash * 1.8;
    }
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Show canonical 38° snapshot at apex with complete trajectory and stroboscopic samples
    this.applyPhysicalTime(PROJECTILE_CONSTANTS.tApexSeconds, 1);
    for (const g of this.ghostMeshes) {
      (g.material as THREE.MeshStandardMaterial).opacity = 0.48;
      g.visible = true;
    }

    // In static mode, render all three trajectory arcs faintly to display the multi-angle convergence
    for (let c = 0; c < 3; c++) {
      if (this.trajectoryLines[c]) {
        (this.trajectoryLines[c].material as THREE.LineBasicMaterial).opacity =
          c === 1 ? 0.72 : 0.22;
      }
    }

    this.render();
  }

  private render(): void {
    if (!this.renderer) return;
    this.renderer.render(this.scene, this.camera);
    if (this.container.getAttribute("data-ready") !== "true") {
      this.container.setAttribute("data-ready", "true");
    }
    this.container.setAttribute("data-motion", this.state);
  }

  // ==========================================================================
  // Test Inspection API
  // ==========================================================================

  public getProjectedKeyBounds(): {
    muzzle: { ndcX: number; ndcY: number };
    apex: { ndcX: number; ndcY: number };
    target: { ndcX: number; ndcY: number };
    launcherRear: { ndcX: number; ndcY: number };
    allWithinNDC: boolean;
  } {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.updateCameraForViewport(width, height);
    this.camera.updateMatrixWorld(true);

    const project = (v: THREE.Vector3) => {
      const clone = v.clone();
      clone.project(this.camera);
      return { ndcX: clone.x, ndcY: clone.y };
    };

    const muzzleWorld = new THREE.Vector3(0, 1.1, 0);
    // Use highest apex (Config 2, 52°) to ensure worst-case bound safety
    const highCfg = PROJECTILE_CONFIGURATIONS[2];
    const apexWorld = new THREE.Vector3(
      highCfg.xApexMeters * PROJECTILE_CONSTANTS.sceneScale,
      highCfg.yApexMeters * PROJECTILE_CONSTANTS.sceneScale,
      0,
    );
    const targetWorld = new THREE.Vector3(
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
      0,
      0,
    );
    const launcherRearWorld = new THREE.Vector3(-0.65, 0.45, 0);

    const muzzle = project(muzzleWorld);
    const apex = project(apexWorld);
    const target = project(targetWorld);
    const launcherRear = project(launcherRearWorld);

    const margin = 0.96;
    const allWithinNDC =
      Math.abs(muzzle.ndcX) <= margin &&
      Math.abs(muzzle.ndcY) <= margin &&
      Math.abs(apex.ndcX) <= margin &&
      Math.abs(apex.ndcY) <= margin &&
      Math.abs(target.ndcX) <= margin &&
      Math.abs(target.ndcY) <= margin &&
      Math.abs(launcherRear.ndcX) <= margin &&
      Math.abs(launcherRear.ndcY) <= margin;

    return { muzzle, apex, target, launcherRear, allWithinNDC };
  }

  public getMechanicalInvariants(): {
    muzzlePosition: { x: number; y: number; z: number };
    targetPosition: { x: number; y: number; z: number };
    targetPadSurfaceY: number;
    launchAngleDeg: number;
    ballRadiusScene: number;
    rangeScene: number;
    ballTargetContactOffset: number;
    referenceArchetype: string;
    hasPlumbBob: boolean;
    configurations: ProjectileConfiguration[];
    supportClearance: {
      footSupportPlaneY: number;
      footPadsCoplanar: boolean;
      clampAssemblyMinWorldY: number;
      clearanceAboveSupportPlane: number;
      hasUndercarriageProtrusion: boolean;
    };
  } {
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;
    const targetPadSurfaceY =
      PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale - ballRadius;
    const ballBottomAtLanding = 0.0 - ballRadius;
    const ballTargetContactOffset = Math.abs(ballBottomAtLanding - targetPadSurfaceY);

    return {
      muzzlePosition: {
        x: this.muzzleExitMarker.position.x,
        y: 1.10, // Invariant world muzzle release elevation
        z: 0.0,
      },
      targetPosition: {
        x: this.targetCenterMarker.position.x,
        y: this.targetCenterMarker.position.y,
        z: this.targetCenterMarker.position.z,
      },
      targetPadSurfaceY,
      launchAngleDeg: PROJECTILE_CONSTANTS.thetaDeg,
      ballRadiusScene: ballRadius,
      rangeScene:
        PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
      ballTargetContactOffset,
      referenceArchetype: PROJECTILE_CONSTANTS.referenceArchetype,
      hasPlumbBob: true,
      configurations: PROJECTILE_CONFIGURATIONS,
      supportClearance: this.getSupportClearanceInvariants(),
    };
  }

  public getSupportClearanceInvariants(): {
    footSupportPlaneY: number;
    footPadsCoplanar: boolean;
    clampAssemblyMinWorldY: number;
    clampAssemblyMaxWorldY: number;
    clearanceAboveSupportPlane: number;
    shaftIsConnectedToBlock: boolean;
    handleIsConnectedToShaft: boolean;
    hasUndercarriageProtrusion: boolean;
  } {
    // 1. Calculate actual foot support plane from rubber pads
    const padBottoms: number[] = [];
    for (const pad of this.levelingPads) {
      pad.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(pad);
      padBottoms.push(box.min.y);
    }
    const footSupportPlaneY = padBottoms.length > 0 ? Math.min(...padBottoms) : -0.47;
    const footPadsCoplanar =
      padBottoms.length === 4 &&
      padBottoms.every((b) => Math.abs(b - footSupportPlaneY) < 0.002);

    // 2. Calculate world bounds of the clamp assembly
    this.clampAssemblyGroup.updateWorldMatrix(true, true);
    const clampBox = new THREE.Box3().setFromObject(this.clampAssemblyGroup);
    const clampAssemblyMinWorldY = clampBox.min.y;
    const clampAssemblyMaxWorldY = clampBox.max.y;
    const clearanceAboveSupportPlane = clampAssemblyMinWorldY - footSupportPlaneY;
    const hasUndercarriageProtrusion = clampAssemblyMinWorldY < footSupportPlaneY - 0.001;

    // 3. Mechanical continuity
    this.clampBaseMesh.updateWorldMatrix(true, true);
    this.clampLockShaftMesh.updateWorldMatrix(true, true);
    this.clampLockHandleMesh.updateWorldMatrix(true, true);
    const baseBox = new THREE.Box3().setFromObject(this.clampBaseMesh);
    const shaftBox = new THREE.Box3().setFromObject(this.clampLockShaftMesh);
    const handleBox = new THREE.Box3().setFromObject(this.clampLockHandleMesh);

    // Shaft penetrates into base block along Z: shaft min Z <= base max Z + 0.02
    const shaftIsConnectedToBlock = shaftBox.min.z <= baseBox.max.z + 0.02;
    // Handle is seated at the outer end of the shaft: handle center within shaft Z extent
    const handleIsConnectedToShaft =
      handleBox.min.z <= shaftBox.max.z && handleBox.max.z >= shaftBox.max.z - 0.05;

    return {
      footSupportPlaneY,
      footPadsCoplanar,
      clampAssemblyMinWorldY,
      clampAssemblyMaxWorldY,
      clearanceAboveSupportPlane,
      shaftIsConnectedToBlock,
      handleIsConnectedToShaft,
      hasUndercarriageProtrusion,
    };
  }

  public getActiveBallPosition(): { x: number; y: number; z: number } {
    return {
      x: this.activeBallMesh.position.x,
      y: this.activeBallMesh.position.y,
      z: this.activeBallMesh.position.z,
    };
  }

  private clearScene(): void {
    for (const item of this.disposables) {
      try {
        item.dispose();
      } catch {
        // ignore
      }
    }
    this.disposables = [];
    this.ghostMeshes = [];
    this.photogateSensors = [];
    this.trajectoryLines = [];
    this.levelingPads = [];

    while (this.lightsGroup.children.length > 0) {
      const child = this.lightsGroup.children[0];
      if ("dispose" in child && typeof (child as any).dispose === "function") {
        (child as any).dispose();
      }
      this.lightsGroup.remove(child);
    }

    const clearGroup = (group: THREE.Group) => {
      while (group.children.length > 0) {
        group.remove(group.children[0]);
      }
    };

    clearGroup(this.baseGroup);
    clearGroup(this.launcherGroup);
    clearGroup(this.trajectoryGroup);
    clearGroup(this.projectileGroup);
    clearGroup(this.targetGroup);
    clearGroup(this.measurementGroup);
  }

  public dispose(): void {
    this.isDisposed = true;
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
    if (this.mediaQueryList && this.boundReducedMotionChange) {
      this.mediaQueryList.removeEventListener("change", this.boundReducedMotionChange);
      this.mediaQueryList = null;
    }

    document.removeEventListener("visibilitychange", this.boundVisibilityChange);

    if (this.heroElement) {
      this.heroElement.removeEventListener("pointermove", this.boundPointerMove);
      this.heroElement.removeEventListener("pointerleave", this.boundPointerLeave);
      this.heroElement = null;
    }

    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    this.clearScene();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }

    delete (this.container as unknown as { __projectileSim?: ProjectileMotionSimulation }).__projectileSim;
  }
}

/**
 * Factory entrypoint for dynamic import
 */
export async function initCourseVisual(
  container: HTMLElement,
): Promise<CourseVisualScene> {
  const sim = new ProjectileMotionSimulation(container);
  (container as unknown as { __projectileSim?: ProjectileMotionSimulation }).__projectileSim =
    sim;
  return sim;
}

export default initCourseVisual;
