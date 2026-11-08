/**
 * Physics Laboratory 1 (lab-physics-1) 3D Scientific Visualization
 *
 * Signature Phenomenon: Projectile Motion (حرکت پرتابی)
 *
 * Laboratory Apparatus & Ballistics Model:
 * A precision machined tabletop launcher securely mounted to an engineered
 * laboratory rail bench ejects a polished steel sphere at initial launch angle theta
 * and muzzle velocity v0. The sphere traces a deterministic ballistic arc under constant
 * gravitational acceleration g. Semi-transparent time-sliced ghost samples reveal
 * the kinematics of flight (constant horizontal velocity, quadratic vertical descent).
 * A precision landing plate registers impact at the mathematically exact range R.
 *
 * Pure Kinematic Equations (Vacuum Point-Mass Center):
 *   x(t)  = x0 + v0 * cos(theta) * t
 *   y(t)  = y0 + v0 * sin(theta) * t - 0.5 * g * t^2
 *   vx(t) = v0 * cos(theta)
 *   vy(t) = v0 * sin(theta) - g * t
 *
 * Demonstrative Laboratory Parameters:
 *   g       = 9.81 m/s^2
 *   v0      = 3.30 m/s
 *   theta   = 38.0° (0.6632251 rad)
 *   y0      = 0.55 m (muzzle release elevation above landing plane)
 *   x0      = 0.00 m
 *   targetY = 0.00 m (landing plane elevation)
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
 *   Ball radius = 0.08 scene units (0.04 m physical scale)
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
  isDemonstrationModel: boolean;
} = (() => {
  const g = 9.81;
  const v0 = 3.3;
  const thetaDeg = 38.0;
  const thetaRad = (thetaDeg * Math.PI) / 180.0;
  const x0Meters = 0.0;
  const y0Meters = 0.55;
  const targetYMeters = 0.0;
  const ballRadiusMeters = 0.04;
  const sceneScale = 2.0;

  const vy0 = v0 * Math.sin(thetaRad);
  const tApexSeconds = vy0 / g;
  const yApexMeters = y0Meters + (vy0 * vy0) / (2.0 * g);
  const xApexMeters = x0Meters + v0 * Math.cos(thetaRad) * tApexSeconds;

  const discriminant = vy0 * vy0 + 2.0 * g * (y0Meters - targetYMeters);
  const tImpactSeconds = (vy0 + Math.sqrt(Math.max(0, discriminant))) / g;
  const rangeMeters = x0Meters + v0 * Math.cos(thetaRad) * tImpactSeconds;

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
    ghostSampleCount: 6,
    isDemonstrationModel: true,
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
  } = PROJECTILE_CONSTANTS;

  const y0 = params.y0Meters ?? PROJECTILE_CONSTANTS.y0Meters;
  const targetY = params.targetYMeters ?? PROJECTILE_CONSTANTS.targetYMeters;
  const v0 = params.v0 ?? PROJECTILE_CONSTANTS.v0;
  const thetaRad = params.thetaRad ?? PROJECTILE_CONSTANTS.thetaRad;
  const g = params.g ?? PROJECTILE_CONSTANTS.g;

  const tImpact = calculateImpactTime(y0, targetY, v0, thetaRad, g);
  const ghostTimes = calculateGhostTimestamps(ghostSampleCount, tImpact);

  const phaseTime =
    ((tSeconds % totalCycleDuration) + totalCycleDuration) % totalCycleDuration;

  let phase: ProjectileCycleSample["phase"] = "settle";
  let physicalTime = 0.0;
  let ballOpacity = 1.0;
  const ghostOpacities = new Array(ghostSampleCount).fill(0.0);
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
      if (physicalTime >= ghostTimes[i]) {
        const timeSinceSample = physicalTime - ghostTimes[i];
        // Smoothly fade in over 0.2s
        const fadeIn = Math.min(1.0, timeSinceSample / 0.2);
        ghostOpacities[i] = 0.35 * fadeIn;
      }
    }
  } else if (phaseTime < t3) {
    // Impact on target plate
    phase = "impact";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      ghostOpacities[i] = 0.35;
    }
    const u = (phaseTime - t2) / impactDuration;
    impactRingScale = 0.2 + 0.8 * u;
    impactRingOpacity = 0.85 * (1.0 - u);
  } else if (phaseTime < t4) {
    // Settle / Review hold
    phase = "hold";
    physicalTime = tImpact;
    ballOpacity = 1.0;
    for (let i = 0; i < ghostSampleCount; i++) {
      ghostOpacities[i] = 0.35;
    }
  } else {
    // Fade out and reset smoothly
    phase = "reset";
    const u = (phaseTime - t4) / resetDuration;
    ballOpacity = Math.max(0.0, 1.0 - u * 2.0);
    for (let i = 0; i < ghostSampleCount; i++) {
      ghostOpacities[i] = Math.max(0.0, 0.35 * (1.0 - u));
    }
    if (u > 0.6) {
      // Fade back in at muzzle ready for next launch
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
    ghostOpacities,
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

  // Scene hierarchy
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
  private impactRingMesh!: THREE.Mesh;
  private muzzleExitMarker!: THREE.Object3D;
  private targetCenterMarker!: THREE.Object3D;
  private angleNeedle!: THREE.Object3D;

  // Observers and event bindings
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private mediaQueryList: MediaQueryList | null = null;
  private heroElement: HTMLElement | null = null;

  private animationFrameId: number | null = null;
  private lastTimestamp = 0;
  private cycleClockSeconds = 0;
  private isPointerOver = false;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private currentParallaxX = 0;
  private currentParallaxY = 0;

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
      "آزمایش حرکت پرتابی: پرتابه فولادی، زاویه پرتاب ۳۸ درجه و مسیر بالستیک",
    );
    this.container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);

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

    this.init();
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  private init(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.setClearColor(0x000000, 0);

      this.canvas.addEventListener("webglcontextlost", this.boundContextLost, false);
      this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored, false);

      this.buildLighting();
      this.buildApparatus();
      this.buildProjectiles();
      this.buildTarget();
      this.buildMeasurementAccents();

      this.setupObservers();
      this.setupPointerInteractions();

      this.handleResize();

      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.mediaQueryList = mediaQuery;
      mediaQuery.addEventListener("change", this.boundReducedMotionChange);

      if (mediaQuery.matches) {
        this.renderStaticFrame();
      } else {
        this.start();
      }
    } catch {
      this.state = "static";
      this.container.setAttribute("data-motion", "static");
      this.container.setAttribute("data-ready", "true");
      const fallback = this.container.querySelector<HTMLElement>(".course-static-fallback");
      if (fallback) fallback.removeAttribute("hidden");
    }
  }

  // ==========================================================================
  // Apparatus Geometry Construction (Engineered Laboratory Hardware)
  // ==========================================================================

  private trackDisposable<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private buildLighting(): void {
    const ambient = new THREE.AmbientLight(0x243248, 1.8);
    this.lightsGroup.add(ambient);

    // Key light: directional from high right/front for metallic sheen
    const keyLight = new THREE.DirectionalLight(0xf0f7ff, 3.2);
    keyLight.position.set(2.5, 4.5, 4.5);
    this.lightsGroup.add(keyLight);

    // Rim light: ice cyan accent from back-left
    const rimLight = new THREE.DirectionalLight(0x56d8f5, 2.2);
    rimLight.position.set(-2.5, 3.5, -2.5);
    this.lightsGroup.add(rimLight);

    // Soft fill from below
    const fillLight = new THREE.DirectionalLight(0x384a62, 1.2);
    fillLight.position.set(1.5, -1.5, 3.0);
    this.lightsGroup.add(fillLight);

    // Luminous point light near apex to illuminate ball and ghosts as they arc
    const apexGlow = new THREE.PointLight(0x56d8f5, 1.4, 6.0);
    apexGlow.position.set(1.1, 1.6, 1.2);
    this.lightsGroup.add(apexGlow);
  }

  private buildApparatus(): void {
    // 1. Heavy machined aluminum laboratory rail bench
    const railMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x223044,
        metalness: 0.85,
        roughness: 0.25,
      }),
    );
    const railTrimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x48607f,
        metalness: 0.9,
        roughness: 0.2,
      }),
    );
    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.88,
        roughness: 0.22,
      }),
    );

    // Main bench rail extending under launcher and past landing pad
    // Scene bounds: x from -1.1 to 3.8, length = 4.9
    const railLength = 4.9;
    const railGeom = this.trackDisposable(
      new THREE.BoxGeometry(railLength, 0.1, 0.44),
    );
    const railMesh = new THREE.Mesh(railGeom, railMat);
    // Center rail at x = 1.35, y = -0.35, z = 0
    railMesh.position.set(1.35, -0.35, 0);
    this.baseGroup.add(railMesh);

    // Dual dovetail guide runners on top of rail
    const runnerGeom = this.trackDisposable(
      new THREE.BoxGeometry(railLength, 0.02, 0.03),
    );
    const runnerLeft = new THREE.Mesh(runnerGeom, railTrimMat);
    runnerLeft.position.set(1.35, -0.29, -0.12);
    const runnerRight = new THREE.Mesh(runnerGeom, railTrimMat);
    runnerRight.position.set(1.35, -0.29, 0.12);
    this.baseGroup.add(runnerLeft);
    this.baseGroup.add(runnerRight);

    // Precision brass leveling feet with knurled collars
    const footGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.09, 0.11, 0.08, 16),
    );
    const collarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16),
    );

    const footPositions = [
      new THREE.Vector3(-0.85, -0.44, 0),
      new THREE.Vector3(3.55, -0.44, 0),
    ];
    for (const pos of footPositions) {
      const foot = new THREE.Mesh(footGeom, brassMat);
      foot.position.copy(pos);
      const collar = new THREE.Mesh(collarGeom, railTrimMat);
      collar.position.set(pos.x, pos.y + 0.05, pos.z);
      this.baseGroup.add(foot);
      this.baseGroup.add(collar);
    }

    // 2. Heavy vertical support post & clamp assembly
    const clampBaseGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.36, 0.14, 0.38),
    );
    const clampBase = new THREE.Mesh(clampBaseGeom, railTrimMat);
    clampBase.position.set(-0.35, -0.23, 0);
    this.launcherGroup.add(clampBase);

    // Vertical steel column rising from clamp to launcher pivot
    const pillarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.05, 0.055, 1.05, 20),
    );
    const pillar = new THREE.Mesh(pillarGeom, railTrimMat);
    pillar.position.set(-0.35, 0.35, 0);
    this.launcherGroup.add(pillar);

    // Pivot collar housing at y = 0.83
    const pivotCollarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.09, 0.09, 0.16, 20),
    );
    const pivotCollar = new THREE.Mesh(pivotCollarGeom, railMat);
    pivotCollar.position.set(-0.35, 0.83, 0);
    this.launcherGroup.add(pivotCollar);

    // Knurled brass locking knob on pivot axis
    const knobGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.07, 0.07, 0.08, 16),
    );
    knobGeom.rotateX(Math.PI / 2);
    const knob = new THREE.Mesh(knobGeom, brassMat);
    knob.position.set(-0.35, 0.83, 0.12);
    this.launcherGroup.add(knob);

    // Engraved circular protractor quadrant indicating 38° launch elevation
    const protractorMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1d293b,
        metalness: 0.8,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const protractorGeom = this.trackDisposable(
      new THREE.RingGeometry(0.12, 0.32, 24, 1, 0, Math.PI / 2),
    );
    const protractor = new THREE.Mesh(protractorGeom, protractorMat);
    protractor.position.set(-0.35, 0.83, -0.06);
    this.launcherGroup.add(protractor);

    // Launch angle reference needle aligned with 38°
    const needleGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.24, 0.012, 0.01),
    );
    const needleMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5 }),
    );
    const needle = new THREE.Mesh(needleGeom, needleMat);
    needle.position.set(
      -0.35 + 0.12 * Math.cos(PROJECTILE_CONSTANTS.thetaRad),
      0.83 + 0.12 * Math.sin(PROJECTILE_CONSTANTS.thetaRad),
      -0.055,
    );
    needle.rotation.z = PROJECTILE_CONSTANTS.thetaRad;
    this.launcherGroup.add(needle);
    this.angleNeedle = needle;

    // 3. Precision Machined Launching Barrel Assembly
    // Muzzle exit point in scene coordinates:
    // x0 = 0.0, y0 = 1.10 (0.55m * 2.0 scale), z = 0
    const theta = PROJECTILE_CONSTANTS.thetaRad;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    // The barrel is tilted at angle theta, pointing along (cosTheta, sinTheta, 0)
    // Barrel length = 0.58.
    // The muzzle is at (0, 1.10, 0).
    // The center of the barrel cylinder is at (0 - 0.29*cosTheta, 1.10 - 0.29*sinTheta, 0)
    const barrelLength = 0.58;
    const barrelOuterRadius = 0.105;
    const barrelGeom = this.trackDisposable(
      new THREE.CylinderGeometry(
        barrelOuterRadius,
        barrelOuterRadius,
        barrelLength,
        24,
      ),
    );
    // Cylinder by default is along Y axis; rotate so it aligns with launch vector
    barrelGeom.rotateZ(-Math.PI / 2 + theta);

    const barrelCenterX = -0.29 * cosTheta;
    const barrelCenterY = 1.1 - 0.29 * sinTheta;
    const barrel = new THREE.Mesh(barrelGeom, railTrimMat);
    barrel.position.set(barrelCenterX, barrelCenterY, 0);
    this.launcherGroup.add(barrel);

    // Machined muzzle collar / exit ring at (0, 1.10, 0)
    const muzzleCollarGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24),
    );
    muzzleCollarGeom.rotateZ(-Math.PI / 2 + theta);
    const muzzleCollar = new THREE.Mesh(muzzleCollarGeom, brassMat);
    muzzleCollar.position.set(-0.03 * cosTheta, 1.1 - 0.03 * sinTheta, 0);
    this.launcherGroup.add(muzzleCollar);

    // Muzzle exit reference point
    this.muzzleExitMarker = new THREE.Object3D();
    this.muzzleExitMarker.position.set(0, 1.1, 0);
    this.launcherGroup.add(this.muzzleExitMarker);

    // Photogate bracket mounted on the muzzle for timing initial velocity
    const gateArmMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x243245,
        metalness: 0.85,
        roughness: 0.3,
      }),
    );
    const gateArmGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.04, 0.22, 0.04),
    );
    const gateArm = new THREE.Mesh(gateArmGeom, gateArmMat);
    gateArm.position.set(0.06 * cosTheta, 1.1 + 0.06 * sinTheta, 0.14);
    this.launcherGroup.add(gateArm);

    // Miniature optical beam crossing the photogate
    const gateBeamMat = this.trackDisposable(
      new THREE.LineBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const beamPoints = [
      new THREE.Vector3(0.06 * cosTheta, 1.1 + 0.06 * sinTheta, -0.12),
      new THREE.Vector3(0.06 * cosTheta, 1.1 + 0.06 * sinTheta, 0.12),
    ];
    const gateBeamGeom = this.trackDisposable(
      new THREE.BufferGeometry().setFromPoints(beamPoints),
    );
    const gateBeam = new THREE.Line(gateBeamGeom, gateBeamMat);
    this.launcherGroup.add(gateBeam);

    // Mechanical connection arm from pivot collar (-0.35, 0.83) to barrel
    const connArmGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.04, 0.04, 0.22, 16),
    );
    const connArm = new THREE.Mesh(connArmGeom, railTrimMat);
    connArm.position.set(-0.35, 0.94, 0);
    this.launcherGroup.add(connArm);
  }

  private buildProjectiles(): void {
    const ballRadius = PROJECTILE_CONSTANTS.ballRadiusScene;

    // Active chrome steel ball with crisp specular response
    const ballMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.98,
        roughness: 0.08,
      }),
    );
    const ballGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius, 32, 24),
    );
    this.activeBallMesh = new THREE.Mesh(ballGeom, ballMat);
    this.activeBallMesh.position.set(0, 1.1, 0);
    this.projectileGroup.add(this.activeBallMesh);

    // Subtle ballistic trajectory curve guide line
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
        opacity: 0.28,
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

    // Time-sliced ghost sample spheres along ballistic path
    const ghostMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x56d8f5,
        emissive: 0x184858,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.25,
        transparent: true,
        opacity: 0.0,
      }),
    );
    const ghostGeom = this.trackDisposable(
      new THREE.SphereGeometry(ballRadius * 0.9, 20, 16),
    );

    const ghostTimes = calculateGhostTimestamps(
      PROJECTILE_CONSTANTS.ghostSampleCount,
      PROJECTILE_CONSTANTS.tImpactSeconds,
    );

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
    // Calculated landing position: x = range * sceneScale ≈ 3.1248, y = 0
    const targetX =
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale;
    const targetY =
      PROJECTILE_CONSTANTS.targetYMeters * PROJECTILE_CONSTANTS.sceneScale;

    // Landing clamp riser from bench rail to target plane
    const targetClampMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x223044,
        metalness: 0.85,
        roughness: 0.3,
      }),
    );
    const targetStandGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.5, 0.28, 0.36),
    );
    const targetStand = new THREE.Mesh(targetStandGeom, targetClampMat);
    targetStand.position.set(targetX, -0.21, 0);
    this.targetGroup.add(targetStand);

    // Machined aluminum target plate disc (top surface at targetY - 0.08)
    const plateMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x1b2636,
        metalness: 0.9,
        roughness: 0.25,
      }),
    );
    const plateGeom = this.trackDisposable(
      new THREE.CylinderGeometry(0.32, 0.34, 0.05, 32),
    );
    const plate = new THREE.Mesh(plateGeom, plateMat);
    plate.position.set(targetX, targetY - 0.08, 0);
    this.targetGroup.add(plate);

    // Target pad with concentric calibration rings
    const ringMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.35,
      }),
    );
    const rings = [0.08, 0.16, 0.24];
    for (const r of rings) {
      const ringGeom = this.trackDisposable(
        new THREE.RingGeometry(r - 0.005, r + 0.005, 32),
      );
      ringGeom.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.position.set(targetX, targetY - 0.054, 0);
      this.targetGroup.add(ring);
    }

    // Impact ripple ring that pulses upon contact
    const impactMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    const impactGeom = this.trackDisposable(
      new THREE.RingGeometry(0.04, 0.12, 32),
    );
    impactGeom.rotateX(-Math.PI / 2);
    this.impactRingMesh = new THREE.Mesh(impactGeom, impactMat);
    this.impactRingMesh.position.set(targetX, targetY - 0.053, 0);
    this.targetGroup.add(this.impactRingMesh);

    // Target center reference marker
    this.targetCenterMarker = new THREE.Object3D();
    this.targetCenterMarker.position.set(targetX, targetY, 0);
    this.targetGroup.add(this.targetCenterMarker);
  }

  private buildMeasurementAccents(): void {
    // Subtle etched range graduation markings along the base rail
    const tickMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.45,
      }),
    );

    const tickGeom = this.trackDisposable(
      new THREE.BoxGeometry(0.015, 0.03, 0.01),
    );

    // Add tick marks at 0.5m, 1.0m, 1.5m, and exact impact range
    const markPositions = [
      0.0,
      0.5 * PROJECTILE_CONSTANTS.sceneScale,
      1.0 * PROJECTILE_CONSTANTS.sceneScale,
      1.5 * PROJECTILE_CONSTANTS.sceneScale,
      PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
    ];

    for (const x of markPositions) {
      const tick = new THREE.Mesh(tickGeom, tickMat);
      tick.position.set(x, -0.28, 0.18);
      this.measurementGroup.add(tick);
    }
  }

  // ==========================================================================
  // Lifecycle & Observers
  // ==========================================================================

  private setupObservers(): void {
    this.resizeObserver = new ResizeObserver(() => {
      this.handleResize();
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (this.state === "paused") {
              this.start();
            }
          } else {
            if (this.state === "running") {
              this.pause();
            }
          }
        }
      },
      { threshold: 0.05 },
    );
    this.intersectionObserver.observe(this.container);

    document.addEventListener("visibilitychange", this.boundVisibilityChange);
  }

  private setupPointerInteractions(): void {
    this.heroElement = this.container.closest<HTMLElement>(".course-hero");
    if (!this.heroElement) return;

    this.heroElement.addEventListener("pointermove", this.boundPointerMove, {
      passive: true,
    });
    this.heroElement.addEventListener("pointerleave", this.boundPointerLeave, {
      passive: true,
    });
  }

  private handlePointerMove(e: PointerEvent): void {
    if (window.innerWidth < 700) return;
    if (!this.heroElement) return;
    const rect = this.heroElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.isPointerOver = true;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;

    // Subtle restrained parallax strictly clamped within safe bounds
    this.targetParallaxX = THREE.MathUtils.clamp(normX * 0.35, -0.25, 0.25);
    this.targetParallaxY = THREE.MathUtils.clamp(-normY * 0.25, -0.18, 0.18);
  }

  private handlePointerLeave(): void {
    this.isPointerOver = false;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      if (this.state === "running") {
        this.pause();
      }
    } else {
      if (this.state === "paused") {
        this.start();
      }
    }
  }

  private handleReducedMotionChange(e: MediaQueryListEvent): void {
    if (e.matches) {
      this.renderStaticFrame();
    } else {
      this.start();
    }
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.state = "context-lost";
    this.container.setAttribute("data-motion", "context-lost");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private handleContextRestored(): void {
    this.clearScene();
    this.init();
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
      // Mobile framing: keep launcher, apex, and landing target in view with >= 15% safety margin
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
      // Desktop framing: confident visual scale in the stage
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
    if (this.mediaQueryList?.matches) {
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

    // Smooth pointer parallax easing
    const ease = 0.08;
    this.currentParallaxX += (this.targetParallaxX - this.currentParallaxX) * ease;
    this.currentParallaxY += (this.targetParallaxY - this.currentParallaxY) * ease;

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

    // Update dynamic shadow
    this.ballShadowMesh.position.set(pt.xScene, -0.28, 0);
    const heightAboveBench = Math.max(0.1, pt.yScene - (-0.28));
    const shadowScale = THREE.MathUtils.clamp(1.0 - heightAboveBench * 0.35, 0.3, 1.0);
    this.ballShadowMesh.scale.set(shadowScale, shadowScale, shadowScale);
    (this.ballShadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * shadowScale;

    // Show ghosts up to this physical time
    const ghostTimes = calculateGhostTimestamps(
      PROJECTILE_CONSTANTS.ghostSampleCount,
      PROJECTILE_CONSTANTS.tImpactSeconds,
    );
    for (let i = 0; i < this.ghostMeshes.length; i++) {
      const gMat = this.ghostMeshes[i].material as THREE.MeshStandardMaterial;
      if (tFlightSeconds >= ghostTimes[i]) {
        gMat.opacity = 0.35;
        this.ghostMeshes[i].visible = true;
      } else {
        gMat.opacity = 0.0;
        this.ghostMeshes[i].visible = false;
      }
    }

    this.render();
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
    if (this.impactRingMesh) {
      this.impactRingMesh.scale.set(impactRingScale, impactRingScale, 1);
      const ringMat = this.impactRingMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = impactRingOpacity;
      this.impactRingMesh.visible = impactRingOpacity > 0.01;
    }
  }

  public renderStaticFrame(): void {
    this.state = "static";
    this.container.setAttribute("data-motion", "static");
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Static display: Ball frozen near apex showing complete trajectory & all ghost samples
    this.applyPhysicalTime(PROJECTILE_CONSTANTS.tApexSeconds);
    for (const g of this.ghostMeshes) {
      (g.material as THREE.MeshStandardMaterial).opacity = 0.35;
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
    const launcherRearWorld = new THREE.Vector3(-0.9, 0.4, 0);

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
    launchAngleDeg: number;
    ballRadiusScene: number;
    rangeScene: number;
  } {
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
      launchAngleDeg: PROJECTILE_CONSTANTS.thetaDeg,
      ballRadiusScene: PROJECTILE_CONSTANTS.ballRadiusScene,
      rangeScene:
        PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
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
