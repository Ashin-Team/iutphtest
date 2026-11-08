/**
 * Physics Laboratory 1 (lab-physics-1) 3D Scientific Visualization
 *
 * Signature Phenomenon: Projectile Motion (حرکت پرتابی)
 *
 * Source-Grounded Laboratory Apparatus Archetype:
 * Modeled after the documented standard university mechanics laboratory apparatus:
 * the PASCO Mini Projectile Launcher (ME-6825B) with table clamp, vertical rod mount,
 * stamped degree protractor quadrant (-45° to +90°), turned-brass gravity plumb-bob
 * angle reference, three-position cocking slots, dual-beam optical photogate bracket,
 * chrome steel projectile, metric measuring bench tape, and a carbon-paper impact
 * registration landing platform.
 *
 * Pure Kinematic Equations (Vacuum Point-Mass Center):
 *   x(t)  = x0 + v0 * cos(theta) * t
 *   y(t)  = y0 + v0 * sin(theta) * t - 0.5 * g * t^2
 *   vx(t) = v0 * cos(theta)
 *   vy(t) = v0 * sin(theta) - g * t
 *
 * Demonstrative Laboratory Parameters (Illustrative Educational Reconstruction):
 *   g       = 9.81 m/s^2
 *   v0      = 3.30 m/s
 *   theta   = 38.0° (0.6632251 rad)
 *   y0      = 0.55 m (muzzle release elevation above landing plane)
 *   x0      = 0.00 m
 *   targetY = 0.00 m (landing plane elevation for ball center)
 *
 * Contact Consistency:
 *   Ball radius r = 0.07 scene units.
 *   When ball center reaches y = 0.0, the sphere bottom (y - r = -0.07)
 *   makes exact physical contact with the top of the carbon pad (-0.07).
 *
 * Derived Analytical Values:
 *   tApex   = (v0 * sin(theta)) / g ≈ 0.2071 s
 *   yApex   = y0 + (v0 * sin(theta))^2 / (2 * g) ≈ 0.7604 m
 *   xApex   = x0 + v0 * cos(theta) * tApex ≈ 0.5386 m
 *   tImpact = (v0 * sin(theta) + sqrt((v0 * sin(theta))^2 + 2 * g * (y0 - targetY))) / g ≈ 0.6008 s
 *   Range R = x0 + v0 * cos(theta) * tImpact ≈ 1.5624 m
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
  resetDuration: number;
  totalCycleDuration: number;
  ghostSampleCount: number;
  ghostTimestamps: number[];
  isDemonstrationModel: boolean;
  referenceArchetype: string;
} = (() => {
  const g = 9.81;
  const v0 = 3.3;
  const thetaDeg = 38.0;
  const thetaRad = (thetaDeg * Math.PI) / 180.0;
  const x0Meters = 0.0;
  const y0Meters = 0.55;
  const targetYMeters = 0.0;
  const ballRadiusMeters = 0.035;
  const sceneScale = 2.0;

  const vy0 = v0 * Math.sin(thetaRad);
  const tApexSeconds = vy0 / g;
  const yApexMeters = y0Meters + (vy0 * vy0) / (2.0 * g);
  const xApexMeters = x0Meters + v0 * Math.cos(thetaRad) * tApexSeconds;

  const discriminant = vy0 * vy0 + 2.0 * g * (y0Meters - targetYMeters);
  const tImpactSeconds = (vy0 + Math.sqrt(Math.max(0, discriminant))) / g;
  const rangeMeters = x0Meters + v0 * Math.cos(thetaRad) * tImpactSeconds;

  const ghostSampleCount = 4;
  const ghostTimestamps: number[] = [];
  const step = tImpactSeconds / (ghostSampleCount + 1);
  for (let i = 1; i <= ghostSampleCount; i++) {
    ghostTimestamps.push(i * step);
  }

  return {
    g,
    v0,
    thetaDeg,
    thetaRad,
    x0Meters,
    y0Meters,
    targetYMeters,
    ballRadiusMeters,
    sceneScale,
    tApexSeconds,
    yApexMeters,
    xApexMeters,
    tImpactSeconds,
    rangeMeters,
    ballRadiusScene: ballRadiusMeters * sceneScale,
    settleDuration: 0.8,
    flightDuration: 3.2,
    impactDuration: 0.6,
    holdDuration: 1.0,
    resetDuration: 0.8,
    totalCycleDuration: 6.4,
    ghostSampleCount,
    ghostTimestamps,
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
  const yMeters = y0 + (v0 * Math.sin(thetaRad)) * clampedT - 0.5 * g * clampedT * clampedT;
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
  phase: "settle" | "flight" | "impact" | "hold" | "reset";
  cycleTime: number;
  physicalTime: number;
  ballPoint: TrajectoryPoint;
  ballOpacity: number;
  ghostOpacities: number[];
  impactRingScale: number;
  impactRingOpacity: number;
}

// Reusable scratch state to prevent per-frame allocations
const scratchGhostOpacities = new Array(PROJECTILE_CONSTANTS.ghostSampleCount).fill(0.0);

/**
 * Deterministic cyclical state sampler
 */
export function sampleProjectileCycle(
  tSeconds: number,
  params: Partial<ProjectileParams> = {},
): ProjectileCycleSample {
  const {
    settleDuration,
    flightDuration,
    impactDuration,
    holdDuration,
    resetDuration,
    totalCycleDuration,
    ghostSampleCount,
    ghostTimestamps,
  } = PROJECTILE_CONSTANTS;

  const y0 = params.y0Meters ?? PROJECTILE_CONSTANTS.y0Meters;
  const targetY = params.targetYMeters ?? PROJECTILE_CONSTANTS.targetYMeters;
  const v0 = params.v0 ?? PROJECTILE_CONSTANTS.v0;
  const thetaRad = params.thetaRad ?? PROJECTILE_CONSTANTS.thetaRad;
  const g = params.g ?? PROJECTILE_CONSTANTS.g;

  const tImpact = calculateImpactTime(y0, targetY, v0, thetaRad, g);
  const times = params.v0 ? calculateGhostTimestamps(ghostSampleCount, tImpact) : ghostTimestamps;

  const phaseTime =
    ((tSeconds % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;

  let phase: ProjectileCycleSample["phase"] = "settle";
  let physicalTime = 0.0;
  let ballOpacity = 1.0;
  for (let i = 0; i < ghostSampleCount; i++) scratchGhostOpacities[i] = 0.0;
  let impactRingScale = 0.0;
  let impactRingOpacity = 0.0;

  const t1 = settleDuration;
  const t2 = t1 + flightDuration;
  const t3 = t2 + impactDuration;
  const t4 = t3 + holdDuration;

  if (phaseTime < t1) {
    // Settle / Primed at muzzle
    phase = "settle";
    physicalTime = 0.0;
    ballOpacity = 1.0;
  } else if (phaseTime < t2) {
    // Flight under constant gravity
    phase = "flight";
    const u = (phaseTime - t1) / flightDuration;
    physicalTime = u * tImpact;
    ballOpacity = 1.0;

    for (let i = 0; i < ghostSampleCount; i++) {
      if (physicalTime >= times[i]) {
        const timeSinceSample = physicalTime - times[i];
        const fadeIn = Math.min(1.0, timeSinceSample / 0.15);
        scratchGhostOpacities[i] = 0.25 * fadeIn;
      }
    }
  } else if (phaseTime < t3) {
    // Impact on target plate
    phase = "impact";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = 0.25;
    }
    const u = (phaseTime - t2) / impactDuration;
    impactRingScale = 0.2 + 0.8 * u;
    impactRingOpacity = 0.75 * (1.0 - u);
  } else if (phaseTime < t4) {
    // Hold / Study complete trajectory
    phase = "hold";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = 0.25;
    }
  } else {
    // Smooth reset
    phase = "reset";
    const u = (phaseTime - t4) / resetDuration;
    ballOpacity = Math.max(0.0, 1.0 - u * 2.0);
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = Math.max(0.0, 0.25 * (1.0 - u));
    }
    if (u > 0.6) {
      const reIn = (u - 0.6) / 0.4;
      ballOpacity = reIn;
      physicalTime = 0.0;
    } else {
      physicalTime = tImpact;
    }
  }

  const ballPoint = calculateTrajectory(physicalTime, params);

  return {
    phase,
    cycleTime: phaseTime,
    physicalTime,
    ballPoint,
    ballOpacity,
    ghostOpacities: scratchGhostOpacities,
    impactRingScale,
    impactRingOpacity,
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
  private projectileGroup: THREE.Group;
  private targetGroup: THREE.Group;
  private measurementGroup: THREE.Group;
  private lightsGroup: THREE.Group;

  // Key interactive elements
  private activeBallMesh!: THREE.Mesh;
  private ghostMeshes: THREE.Mesh[] = [];
  private ballShadowMesh!: THREE.Mesh;
  private impactMarkMesh!: THREE.Mesh;
  private muzzleExitMarker!: THREE.Object3D;
  private targetCenterMarker!: THREE.Object3D;
  private plumbBobGroup!: THREE.Group;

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
      "آزمایش حرکت پرتابی: پرتابگر زاویه‌دار استاندارد، زاویه پرتاب ۳۸ درجه، شاقول زاویه‌سنج، و مسیر بالستیک",
    );
    this.container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);

    this.baseGroup = new THREE.Group();
    this.launcherGroup = new THREE.Group();
    this.projectileGroup = new THREE.Group();
    this.targetGroup = new THREE.Group();
    this.measurementGroup = new THREE.Group();
    this.lightsGroup = new THREE.Group();

    this.scene.add(this.baseGroup);
    this.scene.add(this.launcherGroup);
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
      this.renderer.setClearColor(0x000000, 0);

      this.buildLighting();
      this.buildApparatus();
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
  // Apparatus Geometry Construction (PASCO ME-6825B Archetype)
  // ==========================================================================

  private buildLighting(): void {
    const ambient = new THREE.AmbientLight(0x28384e, 1.6);
    this.lightsGroup.add(ambient);

    // Key light: directional from high right/front for rich metallic contrast
    const keyLight = new THREE.DirectionalLight(0xf5faff, 3.4);
    keyLight.position.set(3.0, 5.0, 4.2);
    this.lightsGroup.add(keyLight);

    // Rim light: ice cyan accent from back-left for crisp silhouette separation
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.2);
    rimLight.position.set(-3.0, 3.6, -2.5);
    this.lightsGroup.add(rimLight);

    // Fill light from low front
    const fillLight = new THREE.DirectionalLight(0x32445a, 1.2);
    fillLight.position.set(1.5, -1.2, 3.0);
    this.lightsGroup.add(fillLight);

    // Local highlight near apex
    const apexGlow = new THREE.PointLight(0x56d8f5, 1.2, 7.0);
    apexGlow.position.set(1.1, 1.65, 1.2);
    this.lightsGroup.add(apexGlow);
  }

  private buildApparatus(): void {
    // Shared industrial materials
    const darkHousingMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1e2838,
        metalness: 0.82,
        roughness: 0.28,
      }),
    );
    const stainlessMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x96a8be,
        metalness: 0.94,
        roughness: 0.16,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.88,
        roughness: 0.22,
      }),
    );
    const protractorMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x141d2a,
        metalness: 0.75,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const tickMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x9ec5ea }),
    );

    // 1. Bench Surface / Table Slab
    const benchGeom = this.trackDisposable(
      new THREE.BoxGeometry(5.2, 0.12, 0.55),
    );
    const benchMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x161e2b,
        metalness: 0.75,
        roughness: 0.35,
      }),
    );
    const bench = new THREE.Mesh(benchGeom, benchMat);
    bench.position.set(1.35, -0.36, 0);
    this.baseGroup.add(bench);

    // Front runner rail
    const runnerGeom = this.trackDisposable(
      new THREE.BoxGeometry(5.2, 0.02, 0.025),
    );
    const runner = new THREE.Mesh(runnerGeom, stainlessMat);
    runner.position.set(1.35, -0.29, 0.16);
    this.baseGroup.add(runner);

    // 2. Heavy Laboratory Bench C-Clamp Assembly at x = -0.45
    const clampBaseGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.32, 0.22, 0.28),
    );
    const clampBase = new THREE.Mesh(clampBaseGeom, darkHousingMat);
    clampBase.position.set(-0.45, -0.28, 0);
    this.baseGroup.add(clampBase);

    // Clamp tightening thumbscrew under bench
    const screwRodGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.025, 0.025, 0.22, 16),
    );
    const screwRod = new THREE.Mesh(screwRodGeom, stainlessMat);
    screwRod.position.set(-0.45, -0.48, 0);
    this.baseGroup.add(screwRod);

    const screwHandleGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.015, 0.015, 0.22, 12),
    );
    screwHandleGeom.rotateZ(Math.PI / 2);
    const screwHandle = new THREE.Mesh(screwHandleGeom, brassMat);
    screwHandle.position.set(-0.45, -0.58, 0);
    this.baseGroup.add(screwHandle);

    // 3. Vertical Stainless Steel Mounting Rod
    const vertRodGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.045, 0.045, 1.25, 20),
    );
    const vertRod = new THREE.Mesh(vertRodGeom, stainlessMat);
    vertRod.position.set(-0.45, 0.45, 0);
    this.launcherGroup.add(vertRod);

    // 4. PASCO-Style Cast Aluminum Mounting Bracket & Swivel Collar
    const collarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.085, 0.085, 0.2, 20),
    );
    const collar = new THREE.Mesh(collarGeom, darkHousingMat);
    collar.position.set(-0.45, 0.83, 0);
    this.launcherGroup.add(collar);

    // Brass clamping knob on swivel collar
    const knobGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.065, 0.065, 0.08, 16),
    );
    knobGeom.rotateX(Math.PI / 2);
    const knob = new THREE.Mesh(knobGeom, brassMat);
    knob.position.set(-0.45, 0.83, 0.12);
    this.launcherGroup.add(knob);

    // Mounting arm extending from collar to launcher pivot axis
    const pivotX = -0.32;
    const pivotY = 0.85;
    const mountArmGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.18, 0.12, 0.14),
    );
    const mountArm = new THREE.Mesh(mountArmGeom, darkHousingMat);
    mountArm.position.set(-0.38, 0.84, 0);
    this.launcherGroup.add(mountArm);

    // Pivot axle
    const pivotPinGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.04, 0.04, 0.22, 16),
    );
    pivotPinGeom.rotateX(Math.PI / 2);
    const pivotPin = new THREE.Mesh(pivotPinGeom, stainlessMat);
    pivotPin.position.set(pivotX, pivotY, 0);
    this.launcherGroup.add(pivotPin);

    // 5. PASCO Mini Launcher Main Housing
    // Muzzle exit point: (x0, y0) = (0.0, 1.10)
    const theta = PROJECTILE_CONSTANTS.thetaRad;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    // Rectangular barrel housing tilted at angle theta
    const barrelLength = 0.68;
    const barrelH = 0.18;
    const barrelW = 0.15;
    const barrelGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength, barrelH, barrelW),
    );
    barrelGeom.rotateZ(theta);

    // Center of housing is offset backwards from muzzle exit along the barrel axis
    const centerOffset = barrelLength * 0.5;
    const barrelCenterX = -centerOffset * cosTheta;
    const barrelCenterY = 1.1 - centerOffset * sinTheta;
    const barrel = new THREE.Mesh(barrelGeom, darkHousingMat);
    barrel.position.set(barrelCenterX, barrelCenterY, 0);
    this.launcherGroup.add(barrel);

    // Top rib / sight rail
    const ribGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength * 0.95, 0.02, 0.04),
    );
    ribGeom.rotateZ(theta);
    const rib = new THREE.Mesh(ribGeom, stainlessMat);
    rib.position.set(
      barrelCenterX - 0.09 * sinTheta,
      barrelCenterY + 0.09 * cosTheta,
      0,
    );
    this.launcherGroup.add(rib);

    // Side cocking slots on housing: Short, Medium, Long range detents
    const slotMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x060c16 }),
    );
    const slotGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.35, 0.025, 0.01),
    );
    slotGeom.rotateZ(theta);
    const slot = new THREE.Mesh(slotGeom, slotMat);
    slot.position.set(
      barrelCenterX - 0.05 * cosTheta,
      barrelCenterY - 0.05 * sinTheta,
      barrelW * 0.5 + 0.005,
    );
    this.launcherGroup.add(slot);

    // Three range detent notches
    const notchGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.015, 0.05, 0.01),
    );
    notchGeom.rotateZ(theta);
    for (let i = 0; i < 3; i++) {
      const notch = new THREE.Mesh(notchGeom, stainlessMat);
      const frac = (i - 1) * 0.11;
      notch.position.set(
        barrelCenterX + frac * cosTheta,
        barrelCenterY + frac * sinTheta,
        barrelW * 0.5 + 0.006,
      );
      this.launcherGroup.add(notch);
    }

    // Trigger release lever on top rear of housing
    const triggerGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.06, 0.05, 0.04),
    );
    triggerGeom.rotateZ(theta);
    const trigger = new THREE.Mesh(triggerGeom, brassMat);
    trigger.position.set(
      barrelCenterX - 0.26 * cosTheta - 0.09 * sinTheta,
      barrelCenterY - 0.26 * sinTheta + 0.09 * cosTheta,
      0,
    );
    this.launcherGroup.add(trigger);

    // Machined muzzle collar at front
    const muzzleCollarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.095, 0.095, 0.05, 24),
    );
    muzzleCollarGeom.rotateZ(-Math.PI / 2 + theta);
    const muzzleCollar = new THREE.Mesh(muzzleCollarGeom, stainlessMat);
    muzzleCollar.position.set(-0.025 * cosTheta, 1.1 - 0.025 * sinTheta, 0);
    this.launcherGroup.add(muzzleCollar);

    // Bore entrance opening
    const boreGeom = this.trackDisposable(
      new THREE.CircleGeometry(0.072, 24),
    );
    boreGeom.rotateY(-Math.PI / 2);
    boreGeom.rotateZ(theta);
    const boreMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x060c16 }),
    );
    const bore = new THREE.Mesh(boreGeom, boreMat);
    bore.position.set(0.001 * cosTheta, 1.1 + 0.001 * sinTheta, 0);
    this.launcherGroup.add(bore);

    // Muzzle exit reference point (used for tests and ballistics)
    this.muzzleExitMarker = new THREE.Object3D();
    this.muzzleExitMarker.position.set(0, 1.1, 0);
    this.launcherGroup.add(this.muzzleExitMarker);

    // 6. Stamped Degree Protractor Quadrant on Side of Housing
    const protractorGeom = this.trackDisposable(
      new THREE.RingGeometry(0.12, 0.34, 32, 1, -Math.PI / 4, (3 * Math.PI) / 4),
    );
    // Rotate with barrel so 0° mark is aligned with barrel horizontal
    protractorGeom.rotateZ(theta);
    const protractor = new THREE.Mesh(protractorGeom, protractorMat);
    protractor.position.set(pivotX, pivotY, -barrelW * 0.5 - 0.005);
    this.launcherGroup.add(protractor);

    // Angle calibration ticks on protractor face
    const tickAngles = [0, 15, 30, 38, 45, 60, 75, 90];
    for (const deg of tickAngles) {
      const rad = (deg * Math.PI) / 180.0;
      const is38 = deg === 38;
      const tLen = is38 ? 0.05 : 0.03;
      const tMeshGeom = this.trackDisposable(
        new THREE.BoxGeometry(tLen, 0.008, 0.005),
      );
      tMeshGeom.rotateZ(theta - rad);
      const tMesh = new THREE.Mesh(
        tMeshGeom,
        is38 ? this.trackDisposable(new THREE.MeshBasicMaterial({ color: 0x56d8f5 })) : tickMat,
      );
      const rPos = 0.3;
      tMesh.position.set(
        pivotX + rPos * Math.cos(theta - rad),
        pivotY + rPos * Math.sin(theta - rad),
        -barrelW * 0.5 - 0.007,
      );
      this.launcherGroup.add(tMesh);
    }

    // 7. Turned Solid Brass Gravity Plumb Bob
    // Plumb bob string hangs strictly vertically under gravity from pivot axis!
    this.plumbBobGroup = new THREE.Group();
    this.plumbBobGroup.position.set(pivotX, pivotY, -barrelW * 0.5 - 0.012);

    const stringLength = 0.28;
    const stringGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -stringLength, 0),
      ]),
    );
    const stringMat = this.trackDisposable(
      new THREE.LineBasicMaterial({ color: 0xe0ecf8 }),
    );
    const stringLine = new THREE.Line(stringGeom, stringMat);
    this.plumbBobGroup.add(stringLine);

    // Turned brass teardrop plumb bob weight at string end
    const bobConeGeom = this.trackDisposable(
      new THREE.ConeGeometry(0.028, 0.07, 16),
    );
    bobConeGeom.rotateX(Math.PI);
    const bobCone = new THREE.Mesh(bobConeGeom, brassMat);
    bobCone.position.set(0, -stringLength, 0);
    this.plumbBobGroup.add(bobCone);

    const bobCapGeom = this.trackDisposable(
      new THREE.SphereGeometry(0.028, 16, 12),
    );
    const bobCap = new THREE.Mesh(bobCapGeom, brassMat);
    bobCap.position.set(0, -stringLength + 0.02, 0);
    this.plumbBobGroup.add(bobCap);

    this.launcherGroup.add(this.plumbBobGroup);

    // 8. Dual Photogate Head on Muzzle
    const gateMountGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.18, 0.04, 0.12),
    );
    gateMountGeom.rotateZ(theta);
    const gateMount = new THREE.Mesh(gateMountGeom, darkHousingMat);
    gateMount.position.set(
      0.08 * cosTheta - 0.07 * sinTheta,
      1.1 + 0.08 * sinTheta + 0.07 * cosTheta,
      0,
    );
    this.launcherGroup.add(gateMount);

    // Two photodiode gate U-arms
    const gateArmGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.03, 0.18, 0.03),
    );
    const offsets = [0.03, 0.13];
    for (const off of offsets) {
      const armPos = new THREE.Vector3(
        off * cosTheta,
        1.1 + off * sinTheta,
        0.09,
      );
      const arm = new THREE.Mesh(gateArmGeom, darkHousingMat);
      arm.position.copy(armPos);
      this.launcherGroup.add(arm);

      // Photodiode emitter/sensor lens indicator
      const diodeGeom = this.trackDisposable(
        new THREE.SphereGeometry(0.012, 12, 12),
      );
      const diodeMat = this.trackDisposable(
        new THREE.MeshBasicMaterial({ color: 0x56d8f5 }),
      );
      const diode = new THREE.Mesh(diodeGeom, diodeMat);
      diode.position.set(armPos.x, armPos.y, 0.075);
      this.launcherGroup.add(diode);
    }
  }

  private buildProjectiles(): void {
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;

    // Active Chrome Steel Ball: mirror specular finish
    const ballMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.98,
        roughness: 0.06,
      }),
    );
    const ballGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius, 32, 24),
    );
    this.activeBallMesh = new THREE.Mesh(ballGeom, ballMat);
    this.activeBallMesh.position.set(0, 1.1, 0);
    this.projectileGroup.add(this.activeBallMesh);

    // Subtle Ballistic Trajectory Guide Curve (fine dashed line)
    const arcPoints: THREE.Vector3[] = [];
    const arcSegments = 64;
    for (let i = 0; i <= arcSegments; i++) {
      const t = (i / arcSegments) * PROJECTILE_CONSTANTS.tImpactSeconds;
      const pt = calculateTrajectory(t);
      arcPoints.push(new THREE.Vector3(pt.xScene, pt.yScene, 0));
    }
    const arcGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(arcPoints),
    );
    const arcMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.22,
      }),
    );
    const arcLine = new THREE.Line(arcGeom, arcMat);
    this.projectileGroup.add(arcLine);

    // Dynamic contact shadow beneath projectile
    const shadowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x040810,
        transparent: true,
        opacity: 0.45,
      }),
    );
    const shadowGeom = this.trackDisposable(
      new THREE.PlaneGeometry(ballRadius * 2.2, ballRadius * 1.5),
    );
    shadowGeom.rotateX(-Math.PI / 2);
    this.ballShadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    this.ballShadowMesh.position.set(0, -0.28, 0);
    this.projectileGroup.add(this.ballShadowMesh);

    // Stroboscopic Multi-Flash Ghost Samples (subtle, non-beaded)
    const ghostMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x143c4a,
        emissiveIntensity: 0.35,
        metalness: 0.65,
        roughness: 0.25,
        transparent: true,
        opacity: 0.0,
      }),
    );
    const ghostGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius * 0.92, 24, 18),
    );

    const ghostTimes = PROJECTILE_CONSTANTS.ghostTimestamps;
    this.ghostMeshes = [];
    for (let i = 0; i < PROJECTILE_CONSTANTS.ghostSampleCount; i++) {
      const gMesh = new THREE.Mesh(ghostGeom, ghostMat.clone());
      this.trackDisposable(gMesh.material as THREE.Material);
      const pt = calculateTrajectory(ghostTimes[i]);
      gMesh.position.set(pt.xScene, pt.yScene, 0);
      this.projectileGroup.add(gMesh);
      this.ghostMeshes.push(gMesh);
    }
  }

  private buildTarget(): void {
    const targetX =
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale;
    const targetY =
      PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale;
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;

    // Contact Consistency:
    // Top surface of the carbon recording pad is placed exactly at targetY - ballRadius (-0.07).
    // Thus when ball center is at targetY (0.0), ball bottom touches pad top surface with zero penetration!
    const padTopSurfaceY = targetY - ballRadius;
    const plateThickness = 0.04;
    const plateCenterY = padTopSurfaceY - plateThickness * 0.5;

    // Heavy Metal Target Base Plate
    const plateMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x222e3e,
        metalness: 0.88,
        roughness: 0.25,
      }),
    );
    const plateGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.65, plateThickness, 0.42),
    );
    const plate = new THREE.Mesh(plateGeom, plateMat);
    plate.position.set(targetX, plateCenterY, 0);
    this.targetGroup.add(plate);

    // Support block resting on bench
    const supportGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.55, 0.18, 0.38),
    );
    const support = new THREE.Mesh(supportGeom, plateMat);
    support.position.set(targetX, -0.21, 0);
    this.targetGroup.add(support);

    // White Laboratory Recording Paper Strip
    const paperMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xe6eef8,
        roughness: 0.7,
      }),
    );
    const paperGeom = this.trackDisposable(
      new THREE.PlaneGeometry(0.55, 0.32),
    );
    paperGeom.rotateX(-Math.PI / 2);
    const paper = new THREE.Mesh(paperGeom, paperMat);
    paper.position.set(targetX, padTopSurfaceY + 0.001, 0);
    this.targetGroup.add(paper);

    // Dark Carbon Transfer Sheet with Center Registration Window
    const carbonMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x121822,
        roughness: 0.5,
      }),
    );
    const carbonGeom = this.trackDisposable(
      new THREE.PlaneGeometry(0.48, 0.28),
    );
    carbonGeom.rotateX(-Math.PI / 2);
    const carbon = new THREE.Mesh(carbonGeom, carbonMat);
    carbon.position.set(targetX, padTopSurfaceY + 0.002, 0);
    this.targetGroup.add(carbon);

    // Precision Impact Center Crosshair & Millimeter Metric Target Rings
    const crosshairMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const crossPoints = [
      new THREE.Vector3(targetX - 0.12, padTopSurfaceY + 0.003, 0),
      new THREE.Vector3(targetX + 0.12, padTopSurfaceY + 0.003, 0),
      new THREE.Vector3(targetX, padTopSurfaceY + 0.003, -0.1),
      new THREE.Vector3(targetX, padTopSurfaceY + 0.003, 0.1),
    ];
    const crossGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(crossPoints),
    );
    const crossLine = new THREE.LineSegments(crossGeom, crosshairMat);
    this.targetGroup.add(crossLine);

    // Subtle impact registration ring
    const ringMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    const ringGeom = this.trackDisposable(
      new THREE.RingGeometry(0.02, 0.08, 32),
    );
    ringGeom.rotateX(-Math.PI / 2);
    this.impactMarkMesh = new THREE.Mesh(ringGeom, ringMat);
    this.impactMarkMesh.position.set(targetX, padTopSurfaceY + 0.004, 0);
    this.targetGroup.add(this.impactMarkMesh);

    // Target center reference marker
    this.targetCenterMarker = new THREE.Object3D();
    this.targetCenterMarker.position.set(targetX, targetY, 0);
    this.targetGroup.add(this.targetCenterMarker);
  }

  private buildMeasurementAccents(): void {
    // 1. Metric Range Scale Tape Running Along the Bench
    const tapeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd8e4f0,
        roughness: 0.45,
      }),
    );
    const tapeGeom = this.trackDisposable(
      new THREE.BoxGeometry(3.6, 0.008, 0.04),
    );
    const tape = new THREE.Mesh(tapeGeom, tapeMat);
    tape.position.set(1.6, -0.29, 0.09);
    this.measurementGroup.add(tape);

    // Range graduation marks along the tape
    const tickMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x141e2c }),
    );
    const tickGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.006, 0.012, 0.035),
    );

    // Marks every 0.25m in physical scale (0.50 scene units)
    for (let xMeters = 0.0; xMeters <= 1.6; xMeters += 0.25) {
      const xScene = xMeters * PROJECTILE_CONSTANTS.sceneScale;
      const tick = new THREE.Mesh(tickGeom, tickMat);
      tick.position.set(xScene, -0.283, 0.09);
      this.measurementGroup.add(tick);
    }

    // Cyan datum marker under launcher plumb-line (x = 0) and landing point
    const datumMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5 }),
    );
    const datumGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.018, 0.02, 0.04),
    );
    const zeroDatum = new THREE.Mesh(datumGeom, datumMat);
    zeroDatum.position.set(0, -0.282, 0.09);
    this.measurementGroup.add(zeroDatum);

    const rangeDatum = new THREE.Mesh(datumGeom, datumMat);
    rangeDatum.position.set(
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
      -0.282,
      0.09,
    );
    this.measurementGroup.add(rangeDatum);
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
      // Mobile framing: Keep launcher, apex, and landing target in view with >= 15% safety margin
      this.camera.fov = 38.0;
      const cameraZ = Math.max(
        6.4,
        2.55 / (Math.tan((19 * Math.PI) / 180) * aspect),
      );
      this.camera.position.set(1.35, 1.12 + this.currentParallaxY, cameraZ);
      this.camera.lookAt(1.35, 0.56, 0);
    } else if (width < 1024) {
      // Tablet framing
      this.camera.fov = 34.0;
      this.camera.position.set(
        1.45 + this.currentParallaxX,
        1.10 + this.currentParallaxY,
        6.4,
      );
      this.camera.lookAt(1.45, 0.54, 0);
    } else {
      // Desktop framing: Confident visual presence on left of hero
      this.camera.fov = 32.0;
      this.camera.position.set(
        1.45 + this.currentParallaxX,
        1.08 + this.currentParallaxY,
        5.4,
      );
      this.camera.lookAt(1.45, 0.52, 0);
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

  public applyPhysicalTime(tFlightSeconds: number): void {
    const pt = calculateTrajectory(tFlightSeconds);
    this.activeBallMesh.position.set(pt.xScene, pt.yScene, 0);
    (this.activeBallMesh.material as THREE.MeshStandardMaterial).opacity = 1.0;
    this.activeBallMesh.visible = true;

    // Dynamic ground shadow
    this.ballShadowMesh.position.set(pt.xScene, -0.28, 0);
    const heightAboveBench = Math.max(0.1, pt.yScene - (-0.28));
    const shadowScale = THREE.MathUtils.clamp(1.0 - heightAboveBench * 0.35, 0.3, 1.0);
    this.ballShadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
    (this.ballShadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * shadowScale;

    // Show ghosts up to this physical time
    const ghostTimes = PROJECTILE_CONSTANTS.ghostTimestamps;
    for (let i = 0; i < this.ghostMeshes.length; i++) {
      const gMat = this.ghostMeshes[i].material as THREE.MeshStandardMaterial;
      if (tFlightSeconds >= ghostTimes[i]) {
        gMat.opacity = 0.25;
        this.ghostMeshes[i].visible = true;
      } else {
        gMat.opacity = 0.0;
        this.ghostMeshes[i].visible = false;
      }
    }

    this.render();
  }

  public seekDeterministicPose(tFlightSeconds: number): void {
    // Halts RAF so the requested pose is preserved deterministically for visual tests
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.applyPhysicalTime(tFlightSeconds);
  }

  public applyCycleSample(sample: ProjectileCycleSample): void {
    const { ballPoint, ballOpacity, ghostOpacities, impactRingScale, impactRingOpacity } =
      sample;

    // Active ball
    this.activeBallMesh.position.set(ballPoint.xScene, ballPoint.yScene, 0);
    const ballMat = this.activeBallMesh.material as THREE.MeshStandardMaterial;
    ballMat.opacity = ballOpacity;
    ballMat.transparent = ballOpacity < 0.99;
    this.activeBallMesh.visible = ballOpacity > 0.01;

    // Dynamic ground shadow
    this.ballShadowMesh.position.set(ballPoint.xScene, -0.28, 0);
    const heightAboveBench = Math.max(0.1, ballPoint.yScene - (-0.28));
    const shadowScale = THREE.MathUtils.clamp(1.0 - heightAboveBench * 0.35, 0.3, 1.0);
    this.ballShadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
    const shadowMat = this.ballShadowMesh.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = 0.45 * shadowScale * ballOpacity;
    this.ballShadowMesh.visible = this.activeBallMesh.visible;

    // Ghosts
    for (let i = 0; i < this.ghostMeshes.length; i++) {
      const gMat = this.ghostMeshes[i].material as THREE.MeshStandardMaterial;
      const op = ghostOpacities[i] ?? 0;
      gMat.opacity = op;
      this.ghostMeshes[i].visible = op > 0.01;
    }

    // Impact ring
    if (this.impactMarkMesh) {
      this.impactMarkMesh.scale.set(impactRingScale, impactRingScale, 1);
      const ringMat = this.impactMarkMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = impactRingOpacity;
      this.impactMarkMesh.visible = impactRingOpacity > 0.01;
    }
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Frozen snapshot at apex showing complete trajectory and stroboscopic samples
    this.applyPhysicalTime(PROJECTILE_CONSTANTS.tApexSeconds);
    for (const g of this.ghostMeshes) {
      (g.material as THREE.MeshStandardMaterial).opacity = 0.25;
      g.visible = true;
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
    const apexWorld = new THREE.Vector3(
      PROJECTILE_CONSTANTS.xApexMeters * PROJECTILE_CONSTANTS.sceneScale,
      PROJECTILE_CONSTANTS.yApexMeters * PROJECTILE_CONSTANTS.sceneScale,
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
  } {
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;
    const targetPadSurfaceY = PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale - ballRadius;
    const ballBottomAtLanding = 0.0 - ballRadius;
    const ballTargetContactOffset = Math.abs(ballBottomAtLanding - targetPadSurfaceY);

    return {
      muzzlePosition: {
        x: this.muzzleExitMarker.position.x,
        y: this.muzzleExitMarker.position.y,
        z: this.muzzleExitMarker.position.z,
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
      item.dispose();
    }
    this.disposables = [];
    this.ghostMeshes = [];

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
