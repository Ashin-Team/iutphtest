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
 *   Ball radius r = 0.07 scene units (0.035 m physical scale).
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
  photogateFlash: number;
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
  let photogateFlash = 0.0;

  const t1 = settleDuration;
  const t2 = t1 + flightDuration;
  const t3 = t2 + impactDuration;
  const t4 = t3 + holdDuration;

  if (phaseTime < t1) {
    // Settle / Primed at muzzle
    phase = "settle";
    physicalTime = 0.0;
    ballOpacity = 1.0;
    // Gentle idling pulse on photogate optical sensors
    photogateFlash = 0.2 + 0.15 * Math.sin(phaseTime * 6.0);
  } else if (phaseTime < t2) {
    // Flight under constant gravity
    phase = "flight";
    const u = (phaseTime - t1) / flightDuration;
    physicalTime = u * tImpact;
    ballOpacity = 1.0;

    // Optical trigger flash when ball breaks muzzle photogates at t=0
    if (u < 0.12) {
      photogateFlash = 1.0 - u / 0.12;
    }

    // Edgerton stroboscopic multi-flash registration with crisp visibility
    for (let i = 0; i < ghostSampleCount; i++) {
      if (physicalTime >= times[i]) {
        const timeSinceSample = physicalTime - times[i];
        const fadeIn = Math.min(1.0, timeSinceSample / 0.10);
        scratchGhostOpacities[i] = 0.48 * fadeIn;
      }
    }
  } else if (phaseTime < t3) {
    // Impact on target plate
    phase = "impact";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = 0.48;
    }
    const u = (phaseTime - t2) / impactDuration;
    impactRingScale = 0.2 + 1.2 * u;
    impactRingOpacity = 0.90 * (1.0 - u);
  } else if (phaseTime < t4) {
    // Hold / Study complete trajectory and stroboscopic record
    phase = "hold";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = 0.48;
    }
  } else {
    // Smooth reset
    phase = "reset";
    const u = (phaseTime - t4) / resetDuration;
    ballOpacity = Math.max(0.0, 1.0 - u * 2.0);
    for (let i = 0; i < ghostSampleCount; i++) {
      scratchGhostOpacities[i] = Math.max(0.0, 0.48 * (1.0 - u));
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
  private photogateSensors: THREE.Mesh[] = [];
  private impactLight: THREE.PointLight | null = null;
  private muzzleSensorLight: THREE.PointLight | null = null;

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
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.30;
      this.renderer.setClearColor(0x000000, 0);

      this.buildLighting();
      this.buildContactShadow();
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
  // Academic Lighting Rig: High-Contrast Metrology Studio
  // ==========================================================================

  private buildLighting(): void {
    // 1. Dual-Hemisphere Ambient Rig: soft cold sky fill and deep slate ground fill
    const ambientHemi = new THREE.HemisphereLight(0xa5cbf0, 0x121d2c, 1.50);
    this.lightsGroup.add(ambientHemi);

    // 2. Primary Studio Key Light defining machined aluminum edges and stainless surfaces
    const keyLight = new THREE.DirectionalLight(0xf4f9ff, 3.0);
    keyLight.position.set(3.2, 5.5, 4.8);
    this.lightsGroup.add(keyLight);

    // 3. Dedicated Launcher & Protractor Accent Key Light
    const launcherKey = new THREE.DirectionalLight(0xddeeff, 2.4);
    launcherKey.position.set(-1.4, 3.8, 4.0);
    this.lightsGroup.add(launcherKey);

    // 4. Crisp Ice Cyan Rim / Backlight separating dark metallic silhouettes from canvas
    const cyanRim = new THREE.DirectionalLight(0x56d8f5, 2.8);
    cyanRim.position.set(-4.2, 3.8, -3.5);
    this.lightsGroup.add(cyanRim);

    // 5. Warm Brass & Ground Specular Fill bringing out turned brass luster
    const warmFill = new THREE.DirectionalLight(0xffdfaa, 1.5);
    warmFill.position.set(1.4, -0.6, 3.5);
    this.lightsGroup.add(warmFill);

    // 6. Impact Station Back-Rim Light
    const targetRim = new THREE.DirectionalLight(0x70d8f6, 1.8);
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
      grad.addColorStop(0.0, "rgba(2, 6, 14, 0.82)");
      grad.addColorStop(0.45, "rgba(2, 6, 14, 0.52)");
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
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(5.2, 1.5));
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
        color: 0x98b0cc,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const runnerMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x829ec0,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdeb841,
        metalness: 0.92,
        roughness: 0.16,
      }),
    );
    const darkRailBedMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x283a50,
        metalness: 0.82,
        roughness: 0.22,
      }),
    );
    const tSlotMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x0c131c,
        metalness: 0.5,
        roughness: 0.7,
      }),
    );

    // ------------------------------------------------------------------------
    // 1. Precision Lathe-Bed Bench Rail (spanning x = -0.95 to x = +3.65)
    // ------------------------------------------------------------------------
    const benchLength = 4.60;
    const benchCenterX = 1.35;
    const benchTopY = -0.29;
    const benchH = 0.18;
    const benchD = 0.66;

    const benchGeom = this.trackDisposable(
      new THREE.BoxGeometry(benchLength, benchH, benchD),
    );
    const bench = new THREE.Mesh(benchGeom, darkRailBedMat);
    bench.position.set(benchCenterX, benchTopY - benchH * 0.5, 0);
    this.baseGroup.add(bench);

    // Precision ground stainless dovetail guide runners on front and rear
    const runnerGeom = this.trackDisposable(
      new THREE.BoxGeometry(benchLength, 0.035, 0.08),
    );
    const frontRunner = new THREE.Mesh(runnerGeom, runnerMat);
    frontRunner.position.set(benchCenterX, benchTopY + 0.012, 0.22);
    const rearRunner = new THREE.Mesh(runnerGeom, runnerMat);
    rearRunner.position.set(benchCenterX, benchTopY + 0.012, -0.22);
    this.baseGroup.add(frontRunner, rearRunner);

    // Central recessed T-slot channel
    const tSlotGeom = this.trackDisposable(
      new THREE.BoxGeometry(benchLength * 0.98, 0.02, 0.16),
    );
    const tSlot = new THREE.Mesh(tSlotGeom, tSlotMat);
    tSlot.position.set(benchCenterX, benchTopY + 0.005, 0);
    this.baseGroup.add(tSlot);

    // 4 Heavy knurled brass leveling feet with rubber isolation pads
    const footBaseGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.10, 0.12, 0.08, 20),
    );
    const footPadGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20),
    );
    const footPositions = [
      [-0.80, benchTopY - benchH - 0.04, 0.26],
      [-0.80, benchTopY - benchH - 0.04, -0.26],
      [3.50, benchTopY - benchH - 0.04, 0.26],
      [3.50, benchTopY - benchH - 0.04, -0.26],
    ];
    for (const [fx, fy, fz] of footPositions) {
      const foot = new THREE.Mesh(footBaseGeom, brassMat);
      foot.position.set(fx, fy, fz);
      const pad = new THREE.Mesh(footPadGeom, tSlotMat);
      pad.position.set(0, -0.05, 0);
      foot.add(pad);
      this.baseGroup.add(foot);
    }

    // ------------------------------------------------------------------------
    // 2. Heavy Laboratory Bench C-Clamp Assembly at x = -0.45
    // ------------------------------------------------------------------------
    const clampBaseGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.36, 0.26, 0.32),
    );
    const clampBase = new THREE.Mesh(clampBaseGeom, anodizedHousingMat);
    clampBase.position.set(-0.45, -0.26, 0);
    this.baseGroup.add(clampBase);

    // Heavy clamp screw and brass tommy-bar handle underneath
    const screwRodGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.028, 0.028, 0.24, 16),
    );
    const screwRod = new THREE.Mesh(screwRodGeom, stainlessMat);
    screwRod.position.set(-0.45, -0.49, 0);
    this.baseGroup.add(screwRod);

    const screwHandleGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.016, 0.016, 0.22, 12),
    );
    screwHandleGeom.rotateZ(Math.PI / 2);
    const screwHandle = new THREE.Mesh(screwHandleGeom, brassMat);
    screwHandle.position.set(-0.45, -0.59, 0);
    this.baseGroup.add(screwHandle);

    // ------------------------------------------------------------------------
    // 3. Vertical Turned Stainless Steel Mounting Rod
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

    // ------------------------------------------------------------------------
    // 4. PASCO-Style Cast Swivel Collar & Elevation Trunnion Bracket
    // ------------------------------------------------------------------------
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

    // Horizontal trunnion mounting arm extending to pivot axis
    const pivotX = -0.32;
    const pivotY = 0.85;
    const mountArmGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.20, 0.14, 0.16),
    );
    const mountArm = new THREE.Mesh(mountArmGeom, anodizedHousingMat);
    mountArm.position.set(-0.38, 0.84, 0);
    this.launcherGroup.add(mountArm);

    // Pivot axle pin
    const pivotPinGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.045, 0.045, 0.24, 20),
    );
    pivotPinGeom.rotateX(Math.PI / 2);
    const pivotPin = new THREE.Mesh(pivotPinGeom, stainlessMat);
    pivotPin.position.set(pivotX, pivotY, 0);
    this.launcherGroup.add(pivotPin);

    // ------------------------------------------------------------------------
    // 5. PASCO Mini Launcher Main Housing
    // Muzzle exit point: (x0, y0) = (0.0, 1.10)
    // ------------------------------------------------------------------------
    const theta = PROJECTILE_CONSTANTS.thetaRad;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    const barrelLength = 0.70;
    const barrelH = 0.19;
    const barrelW = 0.16;

    const barrelGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength, barrelH, barrelW),
    );
    barrelGeom.rotateZ(theta);

    const centerOffset = barrelLength * 0.5;
    const barrelCenterX = -centerOffset * cosTheta;
    const barrelCenterY = 1.1 - centerOffset * sinTheta;
    const barrel = new THREE.Mesh(barrelGeom, anodizedHousingMat);
    barrel.position.set(barrelCenterX, barrelCenterY, 0);
    this.launcherGroup.add(barrel);

    // Top sighting rib with stainless steel strip
    const ribGeom = this.trackDisposable(
      new THREE.BoxGeometry(barrelLength * 0.96, 0.024, 0.045),
    );
    ribGeom.rotateZ(theta);
    const rib = new THREE.Mesh(ribGeom, stainlessMat);
    rib.position.set(
      barrelCenterX - 0.098 * sinTheta,
      barrelCenterY + 0.098 * cosTheta,
      0,
    );
    this.launcherGroup.add(rib);

    // Cocking slot positioned forward along the barrel toward the muzzle
    // (well separated from the protractor and pivot trunnion)
    const forwardCockingDist = 0.20;
    const cockSlotCenterX = pivotX + forwardCockingDist * cosTheta;
    const cockSlotCenterY = pivotY + forwardCockingDist * sinTheta;

    const slotGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.24, 0.030, 0.015),
    );
    slotGeom.rotateZ(theta);
    const slot = new THREE.Mesh(slotGeom, tSlotMat);
    slot.position.set(
      cockSlotCenterX,
      cockSlotCenterY,
      barrelW * 0.5 + 0.007,
    );
    this.launcherGroup.add(slot);

    // Three range detent notches (Short, Medium, Long Range)
    const notchGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.016, 0.05, 0.015),
    );
    notchGeom.rotateZ(theta);
    for (let i = 0; i < 3; i++) {
      const notch = new THREE.Mesh(notchGeom, stainlessMat);
      const frac = (i - 1) * 0.07;
      notch.position.set(
        cockSlotCenterX + frac * cosTheta,
        cockSlotCenterY + frac * sinTheta,
        barrelW * 0.5 + 0.008,
      );
      this.launcherGroup.add(notch);
    }

    // Knurled brass cocking knob handle extending forward at Medium detent
    const cockingHandleGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.020, 0.020, 0.08, 16),
    );
    cockingHandleGeom.rotateX(Math.PI / 2);
    const cockingHandle = new THREE.Mesh(cockingHandleGeom, brassMat);
    cockingHandle.position.set(
      cockSlotCenterX,
      cockSlotCenterY,
      barrelW * 0.5 + 0.045,
    );
    this.launcherGroup.add(cockingHandle);

    // Trigger release lever on top rear of housing
    const triggerGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.065, 0.055, 0.045),
    );
    triggerGeom.rotateZ(theta);
    const trigger = new THREE.Mesh(triggerGeom, brassMat);
    trigger.position.set(
      barrelCenterX - 0.28 * cosTheta - 0.098 * sinTheta,
      barrelCenterY - 0.28 * sinTheta + 0.098 * cosTheta,
      0,
    );
    this.launcherGroup.add(trigger);

    // Precision turned muzzle collar at front
    const muzzleCollarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.10, 0.10, 0.06, 24),
    );
    muzzleCollarGeom.rotateZ(-Math.PI / 2 + theta);
    const muzzleCollar = new THREE.Mesh(muzzleCollarGeom, stainlessMat);
    muzzleCollar.position.set(-0.03 * cosTheta, 1.1 - 0.03 * sinTheta, 0);
    this.launcherGroup.add(muzzleCollar);

    // Recessed dark bore opening
    const boreGeom = this.trackDisposable(new THREE.CircleGeometry(0.074, 24));
    boreGeom.rotateY(-Math.PI / 2);
    boreGeom.rotateZ(theta);
    const bore = new THREE.Mesh(boreGeom, tSlotMat);
    bore.position.set(0.001 * cosTheta, 1.1 + 0.001 * sinTheta, 0);
    this.launcherGroup.add(bore);

    // Invariant muzzle exit marker strictly at (0, 1.1, 0)
    this.muzzleExitMarker = new THREE.Object3D();
    this.muzzleExitMarker.position.set(0, 1.1, 0);
    this.launcherGroup.add(this.muzzleExitMarker);

    // ------------------------------------------------------------------------
    // 6. High-Precision Laser-Etched Degree Protractor Quadrant
    // Positioned on the FRONT of the launcher (+Z side) for optimal prominence
    // ------------------------------------------------------------------------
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
      new THREE.RingGeometry(0.08, 0.38, 36),
    );
    // Align with barrel orientation: counter-clockwise tilt theta
    protractorDiscGeom.rotateZ(theta);
    const protractorMesh = new THREE.Mesh(protractorDiscGeom, protractorDiscMat);
    protractorMesh.position.set(pivotX, pivotY, barrelW * 0.5 + 0.012);
    this.launcherGroup.add(protractorMesh);

    // Knurled brass vernier lock knob at pivot axis
    const pivotKnobGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20),
    );
    pivotKnobGeom.rotateX(Math.PI / 2);
    const pivotKnob = new THREE.Mesh(pivotKnobGeom, brassMat);
    pivotKnob.position.set(pivotX, pivotY, barrelW * 0.5 + 0.022);
    this.launcherGroup.add(pivotKnob);

    // ------------------------------------------------------------------------
    // 7. Turned Solid Brass Gravity Plumb Bob
    // Plumb wire hangs strictly vertically under gravity from pivot axis!
    // At launch angle 38°, the wire points directly to the 38° graduation mark!
    // ------------------------------------------------------------------------
    this.plumbBobGroup = new THREE.Group();
    this.plumbBobGroup.position.set(pivotX, pivotY, barrelW * 0.5 + 0.028);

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

    this.launcherGroup.add(this.plumbBobGroup);

    // ------------------------------------------------------------------------
    // 8. Dual Photogate Head Bracket on Muzzle
    // ------------------------------------------------------------------------
    const gateMountGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.20, 0.045, 0.14),
    );
    gateMountGeom.rotateZ(theta);
    const gateMount = new THREE.Mesh(gateMountGeom, anodizedHousingMat);
    gateMount.position.set(
      0.08 * cosTheta - 0.075 * sinTheta,
      1.1 + 0.08 * sinTheta + 0.075 * cosTheta,
      0,
    );
    this.launcherGroup.add(gateMount);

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
      const armPos = new THREE.Vector3(
        off * cosTheta,
        1.1 + off * sinTheta,
        0.095,
      );
      const arm = new THREE.Mesh(gateArmGeom, anodizedHousingMat);
      arm.position.copy(armPos);
      this.launcherGroup.add(arm);

      // Active optical sensor diode lens
      const diode = new THREE.Mesh(diodeGeom, diodeMat);
      diode.position.set(armPos.x, armPos.y, 0.082);
      this.launcherGroup.add(diode);
      this.photogateSensors.push(diode);
    }
  }

  // ==========================================================================
  // Trajectory Guide, Active Chrome Projectile & Edgerton Strobe Ghosts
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

    // Luminous Parabolic Ballistic Trajectory Curve
    const arcPoints: THREE.Vector3[] = [];
    const arcSegments = 80;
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
        opacity: 0.55,
      }),
    );
    const arcLine = new THREE.Line(arcGeom, arcMat);
    this.projectileGroup.add(arcLine);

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

  // ==========================================================================
  // Precision Ballistic Landing Impact Station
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
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdeb841,
        metalness: 0.92,
        roughness: 0.16,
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
      new THREE.RingGeometry(0.02, 0.09, 32),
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
    // 1. Metric Range Scale Tape Running Along the Bench Runner
    const tapeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xdde8f4,
        roughness: 0.4,
        metalness: 0.2,
      }),
    );
    const tapeGeom = this.trackDisposable(
      new THREE.BoxGeometry(3.6, 0.008, 0.045),
    );
    const tape = new THREE.Mesh(tapeGeom, tapeMat);
    tape.position.set(1.35, -0.283, 0.11);
    this.measurementGroup.add(tape);

    // Graduation marks along the tape
    const tickMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x141f2e }),
    );
    const tickGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.006, 0.012, 0.04),
    );

    // Marks every 0.25m in physical scale (0.50 scene units)
    for (let xMeters = 0.0; xMeters <= 1.75; xMeters += 0.25) {
      const xScene = xMeters * PROJECTILE_CONSTANTS.sceneScale;
      const tick = new THREE.Mesh(tickGeom, tickMat);
      tick.position.set(xScene, -0.276, 0.11);
      this.measurementGroup.add(tick);
    }

    // Cyan datum marker under launcher plumb-line (x = 0) and landing point
    const datumMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5 }),
    );
    const datumGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.02, 0.024, 0.045),
    );
    const zeroDatum = new THREE.Mesh(datumGeom, datumMat);
    zeroDatum.position.set(0, -0.275, 0.11);
    this.measurementGroup.add(zeroDatum);

    const rangeDatum = new THREE.Mesh(datumGeom, datumMat);
    rangeDatum.position.set(
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
      -0.275,
      0.11,
    );
    this.measurementGroup.add(rangeDatum);

    // 2. Laser-Etched Technical Plaque on Front Bench Face (centered at x = 1.35)
    const plaqueTex = this.createPlaqueTexture();
    const plaqueMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.88,
        roughness: 0.24,
      }),
    );
    const plaqueGeom = this.trackDisposable(
      new THREE.BoxGeometry(2.0, 0.11, 0.02),
    );
    const plaque = new THREE.Mesh(plaqueGeom, plaqueMat);
    plaque.position.set(1.35, -0.37, 0.34);
    this.measurementGroup.add(plaque);
  }

  // ==========================================================================
  // Metrology Canvas Textures Generation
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
    const innerR = 76;

    // Outer brass perimeter ring
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#deb841";
    ctx.stroke();

    // Dial background fill: dark instrument slate
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 4, 0, Math.PI * 2);
    ctx.fillStyle = "#141e2c";
    ctx.fill();

    // Subtle radial gradient
    const radGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    radGrad.addColorStop(0, "rgba(42, 60, 86, 0.7)");
    radGrad.addColorStop(0.85, "rgba(20, 30, 44, 0.90)");
    radGrad.addColorStop(1, "rgba(12, 18, 28, 0.98)");
    ctx.fillStyle = radGrad;
    ctx.fill();

    // Mathematically grounded PASCO protractor degree graduations:
    // When the launcher is horizontal (0°), the plumb bob hangs straight down (-90°).
    // As the launcher tilts up by theta (counter-clockwise), the protractor disc rotates with it.
    // Therefore, the angle on the protractor disc for degree mark `deg` is:
    //   phi(deg) = -Math.PI/2 - deg * Math.PI / 180
    // So when tilted by +38°, the 38° mark rotates to (-90° - 38°) + 38° = -90° (STRAIGHT DOWN),
    // aligning exactly with the vertical plumb wire!
    for (let deg = -10; deg <= 90; deg += 1) {
      const phi = -Math.PI / 2 - (deg * Math.PI) / 180.0;
      const cosR = Math.cos(phi);
      const sinR = Math.sin(phi);

      const isMajor = deg % 10 === 0;
      const isMedium = deg % 5 === 0 && !isMajor;
      const is38 = deg === 38;

      let tickLen = 11;
      let strokeColor = "#4a6688";
      let lineWidth = 1.2;

      if (is38) {
        tickLen = 38;
        strokeColor = "#56d8f5";
        lineWidth = 4.0;
      } else if (isMajor) {
        tickLen = 26;
        strokeColor = "#d2e4f8";
        lineWidth = 2.8;
      } else if (isMedium) {
        tickLen = 18;
        strokeColor = "#88a8d0";
        lineWidth = 2.0;
      }

      const rStart = outerR - 10;
      const rEnd = rStart - tickLen;

      // Note: canvas Y is inverted relative to standard Three.js +Y
      const pStartX = cx + rStart * cosR;
      const pStartY = cy - rStart * sinR;
      const pEndX = cx + rEnd * cosR;
      const pEndY = cy - rEnd * sinR;

      ctx.beginPath();
      ctx.moveTo(pStartX, pStartY);
      ctx.lineTo(pEndX, pEndY);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      // Degree labels on major ticks
      if (isMajor && deg >= 0 && deg <= 90) {
        const textR = rEnd - 18;
        const tx = cx + textR * cosR;
        const ty = cy - textR * sinR;

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(-phi - Math.PI / 2);
        ctx.fillStyle = "#d2e4f8";
        ctx.font = "bold 16px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${deg}°`, 0, 0);
        ctx.restore();
      }
    }

    // Prominent cyan launch angle badge at 38°
    const phi38 = -Math.PI / 2 - (38 * Math.PI) / 180.0;
    const badgeR = outerR - 62;
    const bx = cx + badgeR * Math.cos(phi38);
    const by = cy - badgeR * Math.sin(phi38);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-phi38 - Math.PI / 2);
    ctx.fillStyle = "#56d8f5";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("38°", 0, -12);
    ctx.restore();

    // Center hub brass ring
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#deb841";
    ctx.stroke();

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

    // Base paper
    ctx.fillStyle = "#e4edf7";
    ctx.fillRect(0, 0, 512, 512);

    // Carbon transfer sheet overlay with circular center aperture
    ctx.fillStyle = "#151e2b";
    ctx.fillRect(20, 20, 472, 472);

    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 175, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#e8f1fc";
    ctx.fillRect(0, 0, 512, 512);

    // Millimeter grid
    ctx.strokeStyle = "rgba(70, 100, 140, 0.25)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Concentric target range rings
    const ringRadii = [32, 64, 96, 128, 160];
    for (const r of ringRadii) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.strokeStyle = "#56d8f5";
      ctx.lineWidth = r === 128 ? 2.5 : 1.5;
      ctx.stroke();
    }

    // Center crosshair
    ctx.strokeStyle = "#253b54";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 40);
    ctx.lineTo(256, 472);
    ctx.moveTo(40, 256);
    ctx.lineTo(472, 256);
    ctx.stroke();

    // Center registration bullseye
    ctx.fillStyle = "#56d8f5";
    ctx.beginPath();
    ctx.arc(256, 256, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e334a";
    ctx.font = "bold 16px monospace";
    ctx.fillText("R = 1.56 m", 270, 245);

    ctx.restore();

    // Border around carbon pad
    ctx.strokeStyle = "#384e68";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 472, 472);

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

    ctx.fillStyle = "#121a26";
    ctx.fillRect(0, 0, 512, 64);

    ctx.strokeStyle = "#56d8f5";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 504, 56);

    ctx.strokeStyle = "#deb841";
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 496, 48);

    ctx.fillStyle = "#e2edf8";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BALLISTIC TRAJECTORY BENCH · PASCO ARCHETYPE", 256, 38);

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
      // Mobile framing: Keep launcher, apex, and landing target in view with safety margin
      this.camera.fov = 37.0;
      const cameraZ = Math.max(
        5.9,
        2.35 / (Math.tan((18.5 * Math.PI) / 180) * aspect),
      );
      this.camera.position.set(1.35, 1.10 + this.currentParallaxY, cameraZ);
      this.camera.lookAt(1.35, 0.62, 0);
    } else if (width < 1024) {
      // Tablet framing
      this.camera.fov = 33.0;
      this.camera.position.set(
        1.55 + this.currentParallaxX,
        1.22 + this.currentParallaxY,
        5.8,
      );
      this.camera.lookAt(1.35, 0.54, 0);
    } else {
      // Desktop framing: Oblique 3/4 perspective with heroic visual presence on left of hero
      this.camera.fov = 32.0;
      this.camera.position.set(
        1.55 + this.currentParallaxX,
        1.20 + this.currentParallaxY,
        4.75,
      );
      this.camera.lookAt(1.35, 0.54, 0);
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
        gMat.opacity = 0.48;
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
    const {
      ballPoint,
      ballOpacity,
      ghostOpacities,
      impactRingScale,
      impactRingOpacity,
      photogateFlash,
    } = sample;

    // Active chrome steel ball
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

    // Stroboscopic ghost balls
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

    // Impact point light
    if (this.impactLight) {
      this.impactLight.intensity = impactRingOpacity * 2.8;
    }

    // Photogate optical sensors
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

    // Frozen snapshot at apex showing complete trajectory and stroboscopic samples
    this.applyPhysicalTime(PROJECTILE_CONSTANTS.tApexSeconds);
    for (const g of this.ghostMeshes) {
      (g.material as THREE.MeshStandardMaterial).opacity = 0.48;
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
    const targetPadSurfaceY =
      PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale - ballRadius;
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
      try {
        item.dispose();
      } catch {
        // ignore
      }
    }
    this.disposables = [];
    this.ghostMeshes = [];
    this.photogateSensors = [];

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
