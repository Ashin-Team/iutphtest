/**
 * Modern Physics (Theory) — Twin Paradox Special Relativity Visualization
 *
 * Course: modern-physics | فیزیک جدید (Theory)
 * Route: /library.html?course=modern-physics
 *
 * Visual Narrative ("Two Lives, Two Paths, One Reunion"):
 *   - Foreground: Two identical museum-grade sculptural human portrait busts
 *     (Earth Twin on left with Ice Cyan #56d8f5 identity accent; Traveler Twin on
 *     right with Soft Violet #b3a9ff identity accent), both starting at illustrative
 *     age 30.0 yr and aging continuously according to their own elapsed proper times
 *     (Earth: 30 -> 50 yr; Traveler: 30 -> 46 yr; 4.0 yr difference at reunion).
 *   - Centerpiece: Exact 1:1 scale Minkowski spacetime sculpture with horizontal x (ly),
 *     vertical ct (yr, c = 1 ly/yr), 45-degree causal birthday light signals, Earth
 *     vertical worldline A(0,0)->C(0,20), and Traveler broken worldline A->B(6,10)->C(0,20).
 *   - Tertiary Context: Compact subordinate spatial strip aligned column-for-column
 *     with the Minkowski x-axis, showing a small contextual Earth globe, turnaround
 *     beacon, satin-aluminum spacecraft, and active causal light pulses.
 *
 * Scientific Model (Kenneth S. Krane, Modern Physics, 4th ed., Ch. 2, Sec. 2.6):
 *   - Flat-spacetime special relativity in Earth's inertial frame (no GR, gravity, or
 *     preferred absolute rest frame). c = 1 ly/yr, beta = 0.6, gamma = 1.25, d = 6 ly.
 *   - Equal starting age 30 and subtle stylized aging cues are illustrative editorial
 *     aids disclosed in documentation; numerical ages and proper times are exact.
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";
import {
  createTwinPortraitBust,
  evaluateTwinAgingState,
  type TwinAgingState,
  type TwinPortraitController,
} from "./twinPortraitBust.js";

// ============================================================================
// 1. Named Normalized Constants, Anchors, Aging Parameters & Display Schedule
// ============================================================================

export interface TwinRelativityConstants {
  readonly beta: number;
  readonly cLightYearsPerYear: number;
  readonly gamma: number;
  readonly inverseGamma: number;
  readonly distanceLy: number;
  readonly legEarthYears: number;
  readonly reunionEarthYears: number;
  readonly travelerLegYears: number;
  readonly travelerTotalYears: number;
  readonly elapsedDifferenceYears: number;
  readonly dopplerRecedingRatio: number;
  readonly dopplerApproachingRatio: number;
  readonly birthdaySignalCount: number;
  readonly outboundReceivedCount: number;
  readonly inboundReceivedCount: number;
  readonly turnaroundAnnouncementArriveEarthYears: number;
  readonly outgoingSimultaneousEarthYearsAtTurn: number;
  readonly incomingSimultaneousEarthYearsAtTurn: number;
}

const BETA = 0.6;
const INV_GAMMA = Math.sqrt(1.0 - BETA * BETA); // 0.8
const GAMMA = 1.0 / INV_GAMMA; // 1.25
const DISTANCE_LY = 6.0;
const LEG_EARTH_YEARS = DISTANCE_LY / BETA; // 10.0
const REUNION_EARTH_YEARS = 2.0 * LEG_EARTH_YEARS; // 20.0
const TRAVELER_LEG_YEARS = LEG_EARTH_YEARS / GAMMA; // 8.0
const TRAVELER_TOTAL_YEARS = REUNION_EARTH_YEARS / GAMMA; // 16.0

export const TWIN_RELATIVITY_CONSTANTS: TwinRelativityConstants = Object.freeze({
  beta: BETA,
  cLightYearsPerYear: 1.0,
  gamma: GAMMA,
  inverseGamma: INV_GAMMA,
  distanceLy: DISTANCE_LY,
  legEarthYears: LEG_EARTH_YEARS,
  reunionEarthYears: REUNION_EARTH_YEARS,
  travelerLegYears: TRAVELER_LEG_YEARS,
  travelerTotalYears: TRAVELER_TOTAL_YEARS,
  elapsedDifferenceYears: REUNION_EARTH_YEARS - TRAVELER_TOTAL_YEARS,
  dopplerRecedingRatio: Math.sqrt((1.0 - BETA) / (1.0 + BETA)),
  dopplerApproachingRatio: Math.sqrt((1.0 + BETA) / (1.0 - BETA)),
  birthdaySignalCount: 20,
  outboundReceivedCount: 4,
  inboundReceivedCount: 16,
  turnaroundAnnouncementArriveEarthYears: LEG_EARTH_YEARS + DISTANCE_LY,
  outgoingSimultaneousEarthYearsAtTurn: LEG_EARTH_YEARS - BETA * DISTANCE_LY,
  incomingSimultaneousEarthYearsAtTurn: LEG_EARTH_YEARS + BETA * DISTANCE_LY,
});

export interface TwinAgingConstants {
  readonly initialAgeYears: number;
  readonly earthReunionAgeYears: number;
  readonly travelerReunionAgeYears: number;
  readonly isIllustrativeStartingAge: boolean;
}

export const TWIN_AGING_CONSTANTS: TwinAgingConstants = Object.freeze({
  initialAgeYears: 30.0,
  earthReunionAgeYears: 30.0 + REUNION_EARTH_YEARS, // 50.0
  travelerReunionAgeYears: 30.0 + TRAVELER_TOTAL_YEARS, // 46.0
  isIllustrativeStartingAge: true,
});

export interface TwinSceneAnchors {
  readonly minkowskiOriginX: number;
  readonly minkowskiOriginY: number;
  readonly minkowskiZ: number;
  readonly minkowskiScalePerUnit: number;
  readonly sourceX: number;
  readonly destinationX: number;
  readonly lyToScene: number;
  readonly routeLengthScene: number;
  readonly routeY: number;
  readonly routeZ: number;
  readonly earthCenterX: number;
  readonly earthCenterY: number;
  readonly earthCenterZ: number;
  readonly earthRadius: number;
  readonly shipScale: number;
  readonly shipLength: number;
  readonly shipHalfLength: number;
  readonly earthBustX: number;
  readonly travelerBustX: number;
  readonly bustY: number;
  readonly bustZ: number;
  readonly bustYawRad: number;
  readonly readoutLeftX: number;
  readonly readoutRightX: number;
  readonly readoutY: number;
  readonly readoutZ: number;
  readonly comparisonBarY: number;
}

// Equal metric scale on Minkowski x (ly) and ct (yr) -> light signals are exact 45 deg
const MINKOWSKI_SCALE = 0.068;
const MINKOWSKI_ORIGIN_X = -0.205;
const MINKOWSKI_ORIGIN_Y = -0.32;
const SOURCE_X = MINKOWSKI_ORIGIN_X; // -0.205 (column-aligned with x=0 on Minkowski)
const DESTINATION_X = SOURCE_X + MINKOWSKI_SCALE * DISTANCE_LY; // +0.203 (column-aligned with x=6)
const ROUTE_Y = -0.60;
const ROUTE_Z = 0.04;
const SHIP_SCALE = 0.25;

export const TWIN_SCENE_ANCHORS: TwinSceneAnchors = Object.freeze({
  minkowskiOriginX: MINKOWSKI_ORIGIN_X,
  minkowskiOriginY: MINKOWSKI_ORIGIN_Y,
  minkowskiZ: -0.02,
  minkowskiScalePerUnit: MINKOWSKI_SCALE,
  sourceX: SOURCE_X,
  destinationX: DESTINATION_X,
  lyToScene: MINKOWSKI_SCALE,
  routeLengthScene: DESTINATION_X - SOURCE_X,
  routeY: ROUTE_Y,
  routeZ: ROUTE_Z,
  earthCenterX: SOURCE_X,
  earthCenterY: ROUTE_Y - 0.125,
  earthCenterZ: 0.0,
  earthRadius: 0.068,
  shipScale: SHIP_SCALE,
  shipLength: 0.64 * SHIP_SCALE,
  shipHalfLength: 0.32 * SHIP_SCALE,
  earthBustX: -1.10,
  travelerBustX: 1.10,
  bustY: 0.23,
  bustZ: 0.16,
  bustYawRad: 0.18,
  readoutLeftX: -1.10,
  readoutRightX: 1.10,
  readoutY: -0.45,
  readoutZ: 0.24,
  comparisonBarY: -0.98,
});

export interface TwinDisplaySchedule {
  readonly loopDurationS: number;
  readonly departureHoldEndS: number;
  readonly fadeInDurationS: number;
  readonly outboundEndS: number;
  readonly turnaroundDisplayS: number;
  readonly inboundEndS: number;
  readonly reunionHoldEndS: number;
  readonly fadeOutStartS: number;
  readonly earthYearsPerDisplaySecond: number;
  readonly yawBlendHalfWindowS: number;
  readonly glintDurationS: number;
  readonly initialMountDisplayS: number;
  readonly reducedMotionDisplayS: number;
}

export const TWIN_DISPLAY_SCHEDULE: TwinDisplaySchedule = Object.freeze({
  loopDurationS: 22.0,
  departureHoldEndS: 1.5,
  fadeInDurationS: 0.6,
  outboundEndS: 9.5,
  turnaroundDisplayS: 9.5,
  inboundEndS: 17.5,
  reunionHoldEndS: 21.0,
  fadeOutStartS: 21.0,
  earthYearsPerDisplaySecond: 1.25,
  yawBlendHalfWindowS: 0.25,
  glintDurationS: 0.18,
  initialMountDisplayS: 0.8,
  reducedMotionDisplayS: 19.0,
});

// ============================================================================
// 2. Pure Physical Model, Ages, Signal Ledger & Display Sampler
// ============================================================================

export type TwinLeg = "departure" | "outbound" | "turnaround" | "inbound" | "reunion";
export type TwinDisplayPhase =
  | "departure"
  | "outbound"
  | "turnaround"
  | "inbound"
  | "reunion"
  | "fade-out";
export type TwinLayoutMode = "desktop" | "mobile";
export type TwinDebugCameraView = "front" | "three-quarter" | "side" | "top" | "rear";

export interface BirthdaySignalEntry {
  readonly id: number;
  readonly emitTimeYears: number;
  readonly arrivalTimeYears: number;
  readonly travelerProperTimeYears: number;
  readonly arrivalXLy: number;
  readonly leg: "outbound" | "inbound";
  readonly isZeroDuration: boolean;
}

export interface ActiveLightSignal {
  readonly id: number;
  readonly emitTimeYears: number;
  readonly arrivalTimeYears: number;
  readonly xLy: number;
  readonly sceneX: number;
  readonly leg: "outbound" | "inbound";
}

export interface TwinFlightSample {
  readonly earthTimeYears: number;
  readonly earthElapsedYears: number;
  readonly travelerElapsedYears: number;
  readonly earthAgeYears: number;
  readonly travelerAgeYears: number;
  readonly xLy: number;
  readonly sceneX: number;
  readonly signedVelocityBeta: number;
  readonly leg: TwinLeg;
  readonly emittedCount: number;
  readonly receivedCount: number;
  readonly activeSignals: readonly ActiveLightSignal[];
  readonly turnaroundAnnouncementXLy: number | null;
  readonly turnaroundAnnouncementReceived: boolean;
}

export interface TwinCycleSample extends TwinFlightSample {
  readonly displaySeconds: number;
  readonly phase: TwinDisplayPhase;
  readonly opacity: number;
  readonly shipYawRad: number;
  readonly receptionGlint: number;
  readonly turnaroundMarkerGlow: number;
  readonly isTurnaroundEvent: boolean;
  readonly isReunionEvent: boolean;
}

const EPS = 1e-9;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

export function mapLightYearsToScene(xLy: number): number {
  if (!Number.isFinite(xLy)) return TWIN_SCENE_ANCHORS.sourceX;
  return TWIN_SCENE_ANCHORS.sourceX + TWIN_SCENE_ANCHORS.lyToScene * xLy;
}

export function mapMinkowskiToScene(xLy: number, tYears: number): { x: number; y: number; z: number } {
  const a = TWIN_SCENE_ANCHORS;
  const sx = Number.isFinite(xLy) ? xLy : 0.0;
  const st = Number.isFinite(tYears) ? tYears : 0.0;
  return {
    x: a.minkowskiOriginX + a.minkowskiScalePerUnit * sx,
    y: a.minkowskiOriginY + a.minkowskiScalePerUnit * st,
    z: a.minkowskiZ,
  };
}

export function eventAnchor(xLy: number): { x: number; y: number; z: number } {
  return {
    x: mapLightYearsToScene(xLy),
    y: TWIN_SCENE_ANCHORS.routeY,
    z: TWIN_SCENE_ANCHORS.routeZ,
  };
}

export function resolveTwinLayoutMode(viewportWidth: number): TwinLayoutMode {
  if (!Number.isFinite(viewportWidth)) return "desktop";
  return viewportWidth < 900 ? "mobile" : "desktop";
}

export function getTwinWorldlinePosition(earthTimeYears: number): {
  earthTimeYears: number;
  xLy: number;
  signedVelocityBeta: number;
  leg: TwinLeg;
} {
  const c = TWIN_RELATIVITY_CONSTANTS;
  if (!Number.isFinite(earthTimeYears)) {
    return { earthTimeYears: 0.0, xLy: 0.0, signedVelocityBeta: c.beta, leg: "departure" };
  }
  const t = clamp(earthTimeYears, 0.0, c.reunionEarthYears);

  if (t <= EPS) {
    return { earthTimeYears: 0.0, xLy: 0.0, signedVelocityBeta: c.beta, leg: "departure" };
  }
  if (t >= c.reunionEarthYears - EPS) {
    return {
      earthTimeYears: c.reunionEarthYears,
      xLy: 0.0,
      signedVelocityBeta: -c.beta,
      leg: "reunion",
    };
  }
  if (Math.abs(t - c.legEarthYears) <= EPS) {
    return {
      earthTimeYears: c.legEarthYears,
      xLy: c.distanceLy,
      signedVelocityBeta: c.beta,
      leg: "turnaround",
    };
  }
  if (t < c.legEarthYears) {
    return {
      earthTimeYears: t,
      xLy: c.beta * t,
      signedVelocityBeta: c.beta,
      leg: "outbound",
    };
  }
  return {
    earthTimeYears: t,
    xLy: c.beta * (c.reunionEarthYears - t),
    signedVelocityBeta: -c.beta,
    leg: "inbound",
  };
}

export function getTwinProperTimes(earthTimeYears: number): {
  earthElapsedYears: number;
  travelerElapsedYears: number;
} {
  const c = TWIN_RELATIVITY_CONSTANTS;
  const t = Number.isFinite(earthTimeYears)
    ? clamp(earthTimeYears, 0.0, c.reunionEarthYears)
    : 0.0;
  return {
    earthElapsedYears: t,
    travelerElapsedYears: c.inverseGamma * t,
  };
}

export function getTwinAges(earthTimeYears: number): {
  earthAgeYears: number;
  travelerAgeYears: number;
} {
  const proper = getTwinProperTimes(earthTimeYears);
  return {
    earthAgeYears: TWIN_AGING_CONSTANTS.initialAgeYears + proper.earthElapsedYears,
    travelerAgeYears: TWIN_AGING_CONSTANTS.initialAgeYears + proper.travelerElapsedYears,
  };
}

export function createBirthdaySignalLedger(): readonly BirthdaySignalEntry[] {
  const c = TWIN_RELATIVITY_CONSTANTS;
  const entries: BirthdaySignalEntry[] = [];

  for (let n = 1; n <= c.birthdaySignalCount; n++) {
    const emitTimeYears = n;
    if (n <= c.outboundReceivedCount) {
      const arrivalTimeYears = emitTimeYears / (1.0 - c.beta);
      entries.push(
        Object.freeze({
          id: n,
          emitTimeYears,
          arrivalTimeYears,
          travelerProperTimeYears: c.inverseGamma * arrivalTimeYears,
          arrivalXLy: c.beta * arrivalTimeYears,
          leg: "outbound" as const,
          isZeroDuration: false,
        }),
      );
    } else {
      const arrivalTimeYears =
        (emitTimeYears + c.beta * c.reunionEarthYears) / (1.0 + c.beta);
      const arrivalXLy = Math.max(0.0, c.beta * (c.reunionEarthYears - arrivalTimeYears));
      entries.push(
        Object.freeze({
          id: n,
          emitTimeYears,
          arrivalTimeYears,
          travelerProperTimeYears: c.inverseGamma * arrivalTimeYears,
          arrivalXLy,
          leg: "inbound" as const,
          isZeroDuration: Math.abs(arrivalTimeYears - emitTimeYears) <= EPS,
        }),
      );
    }
  }

  return Object.freeze(entries);
}

const FROZEN_BIRTHDAY_LEDGER: readonly BirthdaySignalEntry[] = createBirthdaySignalLedger();

export function getBirthdaySignalLedger(): readonly BirthdaySignalEntry[] {
  return FROZEN_BIRTHDAY_LEDGER;
}

export function getTwinSpacetimeEvents(): {
  readonly departure: { readonly xLy: number; readonly tYears: number };
  readonly turnaround: { readonly xLy: number; readonly tYears: number };
  readonly reunion: { readonly xLy: number; readonly tYears: number };
  readonly outgoingSimultaneousEarthYearsAtTurn: number;
  readonly incomingSimultaneousEarthYearsAtTurn: number;
} {
  const c = TWIN_RELATIVITY_CONSTANTS;
  return {
    departure: { xLy: 0.0, tYears: 0.0 },
    turnaround: { xLy: c.distanceLy, tYears: c.legEarthYears },
    reunion: { xLy: 0.0, tYears: c.reunionEarthYears },
    outgoingSimultaneousEarthYearsAtTurn: c.outgoingSimultaneousEarthYearsAtTurn,
    incomingSimultaneousEarthYearsAtTurn: c.incomingSimultaneousEarthYearsAtTurn,
  };
}

export function sampleTwinFlight(earthTimeYears: number): TwinFlightSample {
  const c = TWIN_RELATIVITY_CONSTANTS;
  const t = Number.isFinite(earthTimeYears)
    ? clamp(earthTimeYears, 0.0, c.reunionEarthYears)
    : 0.0;

  const world = getTwinWorldlinePosition(t);
  const proper = getTwinProperTimes(t);
  const ages = getTwinAges(t);

  let emittedCount = 0;
  let receivedCount = 0;
  const activeSignals: ActiveLightSignal[] = [];

  for (const sig of FROZEN_BIRTHDAY_LEDGER) {
    const isEmitted = sig.emitTimeYears <= t + EPS;
    const isReceived = sig.arrivalTimeYears <= t + EPS;
    if (isEmitted) emittedCount += 1;
    if (isReceived) receivedCount += 1;

    if (isEmitted && !isReceived) {
      const xLy = clamp(t - sig.emitTimeYears, 0.0, world.xLy);
      activeSignals.push({
        id: sig.id,
        emitTimeYears: sig.emitTimeYears,
        arrivalTimeYears: sig.arrivalTimeYears,
        xLy,
        sceneX: mapLightYearsToScene(xLy),
        leg: sig.leg,
      });
    }
  }

  let turnaroundAnnouncementXLy: number | null = null;
  let turnaroundAnnouncementReceived = false;
  if (t >= c.legEarthYears - EPS) {
    if (t >= c.turnaroundAnnouncementArriveEarthYears - EPS) {
      turnaroundAnnouncementReceived = true;
    } else {
      turnaroundAnnouncementXLy = clamp(
        c.turnaroundAnnouncementArriveEarthYears - t,
        0.0,
        c.distanceLy,
      );
    }
  }

  return {
    earthTimeYears: t,
    earthElapsedYears: proper.earthElapsedYears,
    travelerElapsedYears: proper.travelerElapsedYears,
    earthAgeYears: ages.earthAgeYears,
    travelerAgeYears: ages.travelerAgeYears,
    xLy: world.xLy,
    sceneX: mapLightYearsToScene(world.xLy),
    signedVelocityBeta: world.signedVelocityBeta,
    leg: world.leg,
    emittedCount,
    receivedCount,
    activeSignals,
    turnaroundAnnouncementXLy,
    turnaroundAnnouncementReceived,
  };
}

export function sampleTwinCycle(displaySeconds: number): TwinCycleSample {
  const s = TWIN_DISPLAY_SCHEDULE;
  const c = TWIN_RELATIVITY_CONSTANTS;
  const T = s.loopDurationS;

  const d = Number.isFinite(displaySeconds)
    ? ((displaySeconds % T) + T) % T
    : s.initialMountDisplayS;

  let earthTimeYears = 0.0;
  let phase: TwinDisplayPhase = "departure";
  let opacity = 1.0;

  if (d < s.departureHoldEndS) {
    earthTimeYears = 0.0;
    phase = "departure";
    opacity = d < s.fadeInDurationS ? smoothstep(0.0, s.fadeInDurationS, d) : 1.0;
  } else if (d < s.outboundEndS) {
    earthTimeYears = s.earthYearsPerDisplaySecond * (d - s.departureHoldEndS);
    phase = "outbound";
    opacity = 1.0;
  } else if (d < s.inboundEndS) {
    earthTimeYears = s.earthYearsPerDisplaySecond * (d - s.departureHoldEndS);
    phase = Math.abs(d - s.turnaroundDisplayS) <= 0.02 ? "turnaround" : "inbound";
    opacity = 1.0;
  } else if (d < s.reunionHoldEndS) {
    earthTimeYears = c.reunionEarthYears;
    phase = "reunion";
    opacity = 1.0;
  } else {
    earthTimeYears = c.reunionEarthYears;
    phase = "fade-out";
    opacity = 1.0 - smoothstep(s.fadeOutStartS, T, d);
  }

  const flight = sampleTwinFlight(earthTimeYears);

  const turnStart = s.turnaroundDisplayS - s.yawBlendHalfWindowS;
  const turnEnd = s.turnaroundDisplayS + s.yawBlendHalfWindowS;
  let shipYawRad = 0.0;
  if (d >= turnEnd) {
    shipYawRad = -Math.PI;
  } else if (d > turnStart) {
    shipYawRad = -Math.PI * smoothstep(turnStart, turnEnd, d);
  }

  let glintAccum = 0.0;
  if (d >= s.departureHoldEndS && d < s.fadeOutStartS) {
    for (const sig of FROZEN_BIRTHDAY_LEDGER) {
      const arrivalDisplayS = s.departureHoldEndS + sig.arrivalTimeYears / s.earthYearsPerDisplaySecond;
      const dt = d - arrivalDisplayS;
      if (dt >= 0.0 && dt <= s.glintDurationS) {
        const u = dt / s.glintDurationS;
        glintAccum += Math.sin(Math.PI * u);
      }
    }
  }
  const receptionGlint = clamp(glintAccum, 0.0, 1.0);

  const distTurn = Math.abs(d - s.turnaroundDisplayS);
  const turnaroundMarkerGlow =
    distTurn < 0.45 ? 1.0 - smoothstep(0.0, 0.45, distTurn) : 0.0;

  return {
    ...flight,
    displaySeconds: d,
    phase,
    opacity,
    shipYawRad,
    receptionGlint,
    turnaroundMarkerGlow,
    isTurnaroundEvent: Math.abs(d - s.turnaroundDisplayS) <= 0.05,
    isReunionEvent: d >= s.inboundEndS && d < s.fadeOutStartS,
  };
}

// ============================================================================
// 3. Deterministic Procedural Earth Emblem Texture & Crisp English Label Planes
// ============================================================================

function createCompactEarthTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0.0, "#244d6d");
  oceanGrad.addColorStop(0.5, "#173954");
  oceanGrad.addColorStop(1.0, "#244d6d");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  const drawSmooth = (pts: ReadonlyArray<readonly [number, number]>, fill: string) => {
    ctx.beginPath();
    const n = pts.length;
    ctx.moveTo(((pts[n - 1][0] + pts[0][0]) * 0.5) * w, ((pts[n - 1][1] + pts[0][1]) * 0.5) * h);
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      ctx.quadraticCurveTo(a[0] * w, a[1] * h, ((a[0] + b[0]) * 0.5) * w, ((a[1] + b[1]) * 0.5) * h);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  drawSmooth(
    [
      [0.1, 0.2],
      [0.18, 0.21],
      [0.16, 0.42],
      [0.21, 0.59],
      [0.16, 0.77],
      [0.11, 0.48],
    ],
    "#3d6b59",
  );
  drawSmooth(
    [
      [0.27, 0.22],
      [0.37, 0.2],
      [0.4, 0.34],
      [0.38, 0.58],
      [0.33, 0.71],
      [0.28, 0.46],
    ],
    "#447460",
  );
  drawSmooth(
    [
      [0.42, 0.2],
      [0.62, 0.22],
      [0.58, 0.42],
      [0.45, 0.38],
    ],
    "#3d6b59",
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export interface RenderedLabelSnapshot {
  readonly earthTitle: string;
  readonly earthAgeText: string;
  readonly earthProperText: string;
  readonly travelerTitle: string;
  readonly travelerAgeText: string;
  readonly travelerProperText: string;
  readonly comparisonText: string;
  readonly axisXLabel: string;
  readonly axisTLabel: string;
}

interface TwinReadoutPlane {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly texture: THREE.CanvasTexture;
  getLastStrings(): { title: string; ageText: string; properText: string };
  update(ageYears: number, properYears: number, opacity: number, force?: boolean): void;
}

function createTwinReadoutPlane(
  name: string,
  titleEn: string,
  accentHex: string,
  trackDisposable: <T extends { dispose: () => void }>(res: T) => T,
): TwinReadoutPlane {
  const widthPx = 480;
  const heightPx = 190;
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d")!;

  const texture = trackDisposable(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const geometry = trackDisposable(new THREE.PlaneGeometry(0.96, 0.38));
  const material = trackDisposable(
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 1.0,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;

  const isEarth = titleEn.startsWith("EARTH");
  const symbol = isEarth ? "\u03c4E" : "\u03c4T";

  let lastKey = "";
  let lastAgeText = "Age 30.0";
  let lastProperText = `${symbol} = 0.0 yr`;

  const draw = (ageText: string, properText: string) => {
    ctx.clearRect(0, 0, widthPx, heightPx);
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Identity label
    ctx.font = '600 28px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillStyle = accentHex;
    ctx.fillText(titleEn, widthPx * 0.5, 34);

    // Primary age readout
    ctx.font = '700 54px Consolas, "SF Mono", ui-monospace, monospace';
    ctx.fillStyle = "#f2f5fa";
    ctx.fillText(ageText, widthPx * 0.5, 96);

    // Proper elapsed time
    ctx.font = '500 30px Consolas, "SF Mono", ui-monospace, monospace';
    ctx.fillStyle = "#a8b8c9";
    ctx.fillText(properText, widthPx * 0.5, 152);
  };

  return {
    mesh,
    material,
    texture,
    getLastStrings() {
      return { title: titleEn, ageText: lastAgeText, properText: lastProperText };
    },
    update(ageYears, properYears, opacity, force = false) {
      material.opacity = opacity;
      const ageText = `Age ${ageYears.toFixed(1)}`;
      const properText = `${symbol} = ${properYears.toFixed(1)} yr`;
      const key = `${ageText}|${properText}`;
      if (force || key !== lastKey) {
        lastKey = key;
        lastAgeText = ageText;
        lastProperText = properText;
        draw(ageText, properText);
        texture.needsUpdate = true;
      }
    },
  };
}

interface ComparisonFooterPlane {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly texture: THREE.CanvasTexture;
  getLastText(): string;
  update(sample: TwinCycleSample, force?: boolean): void;
}

function createComparisonFooterPlane(
  trackDisposable: <T extends { dispose: () => void }>(res: T) => T,
): ComparisonFooterPlane {
  const widthPx = 920;
  const heightPx = 156;
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d")!;

  const texture = trackDisposable(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const geometry = trackDisposable(new THREE.PlaneGeometry(2.36, 0.4));
  const material = trackDisposable(
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 1.0,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "sharedComparisonFooter";

  let lastKey = "";
  let lastCaption = "Earth-frame comparison";

  const draw = (
    earthElapsed: number,
    travelerElapsed: number,
    caption: string,
    isReunion: boolean,
  ) => {
    ctx.clearRect(0, 0, widthPx, heightPx);
    ctx.direction = "ltr";

    // Single shared physical denominator (20.0 yr) -> Earth fills 100%, Traveler fills 80% at reunion
    const denom = TWIN_RELATIVITY_CONSTANTS.reunionEarthYears;
    const barLeft = 170;
    const barMaxW = 580;
    const earthW = Math.round(barMaxW * clamp(earthElapsed / denom, 0.0, 1.0));
    const travW = Math.round(barMaxW * clamp(travelerElapsed / denom, 0.0, 1.0));

    ctx.textBaseline = "middle";
    ctx.font = '600 22px Consolas, "SF Mono", ui-monospace, monospace';

    // Row 1: Earth shared-scale proper time bar
    ctx.textAlign = "right";
    ctx.fillStyle = "#56d8f5";
    ctx.fillText("\u03c4E", barLeft - 18, 28);
    ctx.fillStyle = "rgba(180, 206, 232, 0.14)";
    ctx.fillRect(barLeft, 23, barMaxW, 10);
    ctx.fillStyle = "#56d8f5";
    ctx.fillRect(barLeft, 23, Math.max(2, earthW), 10);

    // Row 2: Traveler shared-scale proper time bar (identical denominator = 20 yr)
    ctx.fillStyle = "#b3a9ff";
    ctx.fillText("\u03c4T", barLeft - 18, 56);
    ctx.fillStyle = "rgba(180, 206, 232, 0.14)";
    ctx.fillRect(barLeft, 51, barMaxW, 10);
    ctx.fillStyle = "#b3a9ff";
    ctx.fillRect(barLeft, 51, Math.max(2, travW), 10);

    // 4-yr gap bracket cue at reunion
    if (isReunion && earthW > travW + 4) {
      ctx.strokeStyle = "rgba(200, 190, 168, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(barLeft + travW, 65);
      ctx.lineTo(barLeft + earthW, 65);
      ctx.stroke();
    }

    // Scale label on right
    ctx.textAlign = "left";
    ctx.fillStyle = "#a8b8c9";
    ctx.fillText("20 yr", barLeft + barMaxW + 16, 42);

    // Primary comparison / reunion caption
    ctx.textAlign = "center";
    ctx.font = isReunion
      ? '600 30px "Segoe UI", system-ui, -apple-system, sans-serif'
      : '500 26px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillStyle = isReunion ? "#f2f5fa" : "#a8b8c9";
    ctx.fillText(caption, widthPx * 0.5, 114);
  };

  return {
    mesh,
    material,
    texture,
    getLastText() {
      return lastCaption;
    },
    update(sample, force = false) {
      material.opacity = sample.opacity;
      const isReunion = sample.isReunionEvent || sample.phase === "fade-out";
      const diff = sample.earthElapsedYears - sample.travelerElapsedYears;
      const caption = isReunion
        ? `Reunion: \u0394\u03c4 = ${diff.toFixed(1)} yr  (Age ${sample.earthAgeYears.toFixed(0)} vs ${sample.travelerAgeYears.toFixed(0)})`
        : "Earth-frame comparison";
      const qE = Math.round(sample.earthElapsedYears * 10);
      const qT = Math.round(sample.travelerElapsedYears * 10);
      const key = `${qE}|${qT}|${isReunion ? 1 : 0}`;
      if (force || key !== lastKey) {
        lastKey = key;
        lastCaption = caption;
        draw(sample.earthElapsedYears, sample.travelerElapsedYears, caption, isReunion);
        texture.needsUpdate = true;
      }
    },
  };
}

function createStaticTextPlane(
  name: string,
  text: string,
  widthWorld: number,
  heightWorld: number,
  canvasW: number,
  canvasH: number,
  fontCss: string,
  colorHex: string,
  align: CanvasTextAlign,
  trackDisposable: <T extends { dispose: () => void }>(res: T) => T,
  trackOpacity: (mat: THREE.Material, baseOpacity: number) => void,
  baseOpacity = 0.9,
): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.direction = "ltr";
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = fontCss;
  ctx.fillStyle = colorHex;
  const x = align === "center" ? canvasW * 0.5 : align === "right" ? canvasW - 6 : 6;
  ctx.fillText(text, x, canvasH * 0.5);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const geo = trackDisposable(new THREE.PlaneGeometry(widthWorld, heightWorld));
  const mat = trackDisposable(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: baseOpacity,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  trackOpacity(mat, baseOpacity);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  return mesh;
}

// ============================================================================
// 4. Diagnostics & Public Scene Contract
// ============================================================================

export interface TwinLandmarkNDC {
  readonly ndcX: number;
  readonly ndcY: number;
  readonly ndcZ: number;
  readonly inFront: boolean;
}

export interface TwinProjectedBox {
  readonly minNdcX: number;
  readonly maxNdcX: number;
  readonly minNdcY: number;
  readonly maxNdcY: number;
}

export interface TwinFramingDiagnostics {
  readonly layoutMode: TwinLayoutMode;
  readonly cameraType: "orthographic";
  readonly stageWidth: number;
  readonly stageHeight: number;
  readonly stageAspect: number;
  readonly cameraPosition: { x: number; y: number; z: number };
  readonly cameraTarget: { x: number; y: number; z: number };
  readonly cameraFrustum: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    near: number;
    far: number;
  };
  readonly isFullyContained: boolean;
  readonly horizontalOccupancy: number;
  readonly verticalOccupancy: number;
  readonly sweptBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  readonly ndcBounds: TwinProjectedBox;
  readonly essentialBounds: TwinProjectedBox;
  readonly portraitBounds: {
    readonly earth: TwinProjectedBox;
    readonly traveler: TwinProjectedBox;
  };
  readonly minkowskiBounds: TwinProjectedBox;
  readonly decorativeBounds: TwinProjectedBox;
  readonly landmarks: Record<string, TwinLandmarkNDC>;
}

export interface TwinGeometryDiagnostics {
  readonly earthStationWorld: { x: number; y: number; z: number };
  readonly destinationStationWorld: { x: number; y: number; z: number };
  readonly minkowskiEventsWorld: {
    readonly A: { x: number; y: number; z: number };
    readonly B: { x: number; y: number; z: number };
    readonly C: { x: number; y: number; z: number };
  };
  readonly minkowskiCurrentMarkersWorld: {
    readonly earth: { x: number; y: number; z: number };
    readonly traveler: { x: number; y: number; z: number };
  };
  readonly twinPortraits: {
    readonly earthBustWorld: { x: number; y: number; z: number };
    readonly travelerBustWorld: { x: number; y: number; z: number };
    readonly earthAging: TwinAgingState;
    readonly travelerAging: TwinAgingState;
    readonly earthMorphInfluence: number;
    readonly travelerMorphInfluence: number;
    readonly earthHairColorHex: string;
    readonly travelerHairColorHex: string;
  };
  readonly renderedLabels: RenderedLabelSnapshot;
  readonly shipRootWorld: { x: number; y: number; z: number };
  readonly shipYawRad: number;
  readonly shipBoundsWorld: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  readonly minVerticalClearanceToEarth: number;
  readonly hullToNozzleGapX: number;
  readonly canopyInsideHullBounds: boolean;
  readonly activePulseMeshCount: number;
  readonly activePulseIds: readonly number[];
  readonly activePulseWorldXs: readonly number[];
}

export interface TwinDiagnosticsStats {
  readonly renderCount: number;
  readonly state: CourseVisualState;
  readonly isRunning: boolean;
  readonly isIntersecting: boolean;
  readonly isDocumentVisible: boolean;
  readonly isReducedMotion: boolean;
  readonly isContextLost: boolean;
  readonly manualOverrideActive: boolean;
  readonly rendererGeometries: number;
  readonly rendererTextures: number;
  readonly rendererPrograms: number;
}

interface PulseSlot {
  readonly group: THREE.Group;
  readonly dot: THREE.Mesh;
  readonly dotMat: THREE.MeshBasicMaterial;
  readonly trail: THREE.Mesh;
  readonly trailMat: THREE.MeshBasicMaterial;
}

interface RaySlot {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.MeshBasicMaterial;
}

// ============================================================================
// 5. Main Scoped Scene Class: ModernPhysicsTwinsScene
// ============================================================================

export class ModernPhysicsTwinsScene implements CourseVisualScene {
  private readonly container: HTMLElement;
  private readonly scene = new THREE.Scene();
  private readonly rootGroup = new THREE.Group();
  private readonly lightingGroup = new THREE.Group();
  private readonly portraitsGroup = new THREE.Group();
  private readonly minkowskiGroup = new THREE.Group();
  private readonly spatialStripGroup = new THREE.Group();
  private readonly shipGroup = new THREE.Group();
  private readonly pulsesGroup = new THREE.Group();
  private readonly readoutsGroup = new THREE.Group();

  private camera = new THREE.OrthographicCamera(-2.0, 2.0, 1.4, -1.4, 0.5, 30.0);
  private readonly cameraTarget = new THREE.Vector3();
  private renderer: THREE.WebGLRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly opacityMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];

  private earthPortrait: TwinPortraitController | null = null;
  private travelerPortrait: TwinPortraitController | null = null;
  private earthReadout: TwinReadoutPlane | null = null;
  private travelerReadout: TwinReadoutPlane | null = null;
  private comparisonFooter: ComparisonFooterPlane | null = null;

  // Minkowski dynamic meshes (pre-allocated, scaled in-place with zero allocations)
  private minkowskiEarthAccruedMesh: THREE.Mesh | null = null;
  private minkowskiTravelerOutMesh: THREE.Mesh | null = null;
  private minkowskiTravelerInMesh: THREE.Mesh | null = null;
  private minkowskiEarthDot: THREE.Mesh | null = null;
  private minkowskiTravelerDot: THREE.Mesh | null = null;
  private minkowskiTurnNodeMat: THREE.MeshBasicMaterial | null = null;
  private minkowskiRaySlots: RaySlot[] = [];

  // Compact tertiary spatial strip & miniature spacecraft
  private earthGlobeMesh: THREE.Mesh | null = null;
  private turnBeaconRingMat: THREE.MeshBasicMaterial | null = null;
  private shipHullMesh: THREE.Mesh | null = null;
  private shipNozzleMesh: THREE.Mesh | null = null;
  private shipCanopyMesh: THREE.Mesh | null = null;
  private shipEngineGlowMat: THREE.MeshBasicMaterial | null = null;
  private receptionRingMesh: THREE.Mesh | null = null;
  private receptionRingMat: THREE.MeshBasicMaterial | null = null;
  private pulseSlots: PulseSlot[] = [];

  private sweptBounds = new THREE.Box3();
  private currentLayoutMode: TwinLayoutMode = "desktop";
  private debugCameraView: TwinDebugCameraView = "front";

  private state: CourseVisualState = "loading";
  private isDisposed = false;
  private isRunning = false;
  private isContextLost = false;
  private isReducedMotion = false;
  private isDocumentVisible = true;
  private isIntersecting = true;
  private manualTimeOverrideS: number | null = null;

  private accumulatedDisplayTimeS = TWIN_DISPLAY_SCHEDULE.initialMountDisplayS;
  private lastFrameTimestampS = 0;
  private animationFrameId: number | null = null;
  private renderCount = 0;
  private lastAppliedSample: TwinCycleSample = sampleTwinCycle(
    TWIN_DISPLAY_SCHEDULE.initialMountDisplayS,
  );

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;
  private boundReducedMotionHandler: ((e: MediaQueryListEvent) => void) | null = null;
  private boundVisibilityHandler: (() => void) | null = null;
  private boundContextLostHandler: ((e: Event) => void) | null = null;
  private boundContextRestoredHandler: (() => void) | null = null;
  private activePulseIds: number[] = [];
  private activePulseWorldXs: number[] = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.rootGroup.name = "twinParadoxRoot";
    this.scene.add(this.lightingGroup);
    this.scene.add(this.rootGroup);
    this.rootGroup.add(
      this.portraitsGroup,
      this.minkowskiGroup,
      this.spatialStripGroup,
      this.shipGroup,
      this.pulsesGroup,
      this.readoutsGroup,
    );
  }

  private trackDisposable<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private trackOpacity(mat: THREE.Material, baseOpacity: number): void {
    mat.transparent = true;
    this.opacityMaterials.push({ mat, baseOpacity });
  }

  public getState(): CourseVisualState {
    return this.state;
  }

  public async mount(): Promise<void> {
    if (this.isDisposed) return;

    const canvas = document.createElement("canvas");
    canvas.className = "modern-physics-twins-hero-canvas";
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
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.setClearColor(0x000000, 0);
    } catch {
      this.cleanupFailedMount();
      return;
    }

    try {
      this.buildEnvironment();
      this.setupLighting();
      this.buildTwinPortraits();
      this.buildMinkowskiSculpture();
      this.buildCompactSpatialStrip();
      this.buildSpacecraft();
      this.buildPulsePool();
      this.buildEnglishReadouts();

      this.isDocumentVisible = typeof document === "undefined" || !document.hidden;
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const initialDisplayS = this.isReducedMotion
        ? TWIN_DISPLAY_SCHEDULE.reducedMotionDisplayS
        : TWIN_DISPLAY_SCHEDULE.initialMountDisplayS;
      this.accumulatedDisplayTimeS = initialDisplayS;

      const windowWidth =
        typeof window !== "undefined" ? window.innerWidth : this.container.clientWidth || 1200;
      this.currentLayoutMode = resolveTwinLayoutMode(windowWidth);
      this.applyLayoutModeTransforms();
      this.computeSweptBounds();
      this.applySample(sampleTwinCycle(initialDisplayS));

      this.setupEventListeners();
      this.handleResize();

      this.evaluateRunState();
      this.container.setAttribute("data-ready", "true");
      (
        this.container as HTMLElement & { __modernPhysicsTwinsSim?: ModernPhysicsTwinsScene }
      ).__modernPhysicsTwinsSim = this;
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
  // Observatory Lighting & Neutral Environment (Symmetric Portrait Illumination)
  // ==========================================================================

  private buildEnvironment(): void {
    if (!this.renderer) return;
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b1019);

    const panelGeo = new THREE.PlaneGeometry(10, 6);
    const topMat = new THREE.MeshBasicMaterial({ color: 0x38465a, side: THREE.DoubleSide });
    const topPanel = new THREE.Mesh(panelGeo, topMat);
    topPanel.position.set(0, 6, 3);
    topPanel.rotation.x = Math.PI * 0.42;
    envScene.add(topPanel);

    const sideMat = new THREE.MeshBasicMaterial({ color: 0x2a384a, side: THREE.DoubleSide });
    const leftPanel = new THREE.Mesh(panelGeo, sideMat);
    leftPanel.position.set(-7, 2, 3);
    leftPanel.rotation.y = Math.PI * 0.35;
    envScene.add(leftPanel);

    const rightPanel = new THREE.Mesh(panelGeo, sideMat);
    rightPanel.position.set(7, 2, 3);
    rightPanel.rotation.y = -Math.PI * 0.35;
    envScene.add(rightPanel);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.04);
    this.envRenderTarget = rt;
    this.scene.environment = rt.texture;

    panelGeo.dispose();
    topMat.dispose();
    sideMat.dispose();
    pmrem.dispose();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x2c3648, 0.78);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xdde6f2, 0x1e2836, 0.96);
    this.lightingGroup.add(hemi);

    // Warm observatory overhead-front key light so warm character faces and slate attire
    // sculpt naturally while giving identical illumination parity to Earth and Traveler twins
    const keyLight = new THREE.DirectionalLight(0xfff1e2, 1.58);
    keyLight.position.set(0.0, 3.8, 5.4);
    this.lightingGroup.add(keyLight);

    // Balanced bilateral soft studio bounce fills
    const fillLeft = new THREE.DirectionalLight(0x98b9d9, 0.56);
    fillLeft.position.set(-4.6, 1.1, 3.8);
    this.lightingGroup.add(fillLeft);

    const fillRight = new THREE.DirectionalLight(0x98b9d9, 0.56);
    fillRight.position.set(4.6, 1.1, 3.8);
    this.lightingGroup.add(fillRight);

    // Soft upper back rim light separating sculpted hair & crewneck shoulders from #0e131e
    const rimLight = new THREE.DirectionalLight(0xa4d7ea, 0.88);
    rimLight.position.set(0.0, 3.2, -4.8);
    this.lightingGroup.add(rimLight);
  }

  // ==========================================================================
  // Primary Subjects: Two Sculptural Twin Portrait Busts
  // ==========================================================================

  private buildTwinPortraits(): void {
    const a = TWIN_SCENE_ANCHORS;

    this.earthPortrait = createTwinPortraitBust(
      "earthTwinBust",
      0x56d8f5,
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    this.earthPortrait.group.position.set(a.earthBustX, a.bustY, a.bustZ);
    this.earthPortrait.group.rotation.set(0.0, a.bustYawRad, 0.0);
    this.earthPortrait.group.scale.setScalar(1.18);
    this.portraitsGroup.add(this.earthPortrait.group);

    this.travelerPortrait = createTwinPortraitBust(
      "travelerTwinBust",
      0xb3a9ff,
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    this.travelerPortrait.group.position.set(a.travelerBustX, a.bustY, a.bustZ);
    this.travelerPortrait.group.rotation.set(0.0, -a.bustYawRad, 0.0);
    this.travelerPortrait.group.scale.setScalar(1.18);
    this.portraitsGroup.add(this.travelerPortrait.group);
  }

  // ==========================================================================
  // Secondary Centerpiece: Exact 1:1 Scale Minkowski Spacetime Sculpture
  // ==========================================================================

  private buildMinkowskiSculpture(): void {
    const a = TWIN_SCENE_ANCHORS;
    const c = TWIN_RELATIVITY_CONSTANTS;
    const s = a.minkowskiScalePerUnit;

    const ptA = mapMinkowskiToScene(0, 0);
    const ptB = mapMinkowskiToScene(c.distanceLy, c.legEarthYears);
    const ptC = mapMinkowskiToScene(0, c.reunionEarthYears);

    // 1. Subtle dark slate instrument backing plate (center around x=0.06, y=0.36)
    const plateW = 0.88;
    const plateH = 1.66;
    const plateCx = 0.0;
    const plateCy = a.minkowskiOriginY + c.reunionEarthYears * s * 0.5;

    const plateGeo = this.trackDisposable(new THREE.PlaneGeometry(plateW, plateH));
    const plateMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x0b121e,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    this.trackOpacity(plateMat, 0.34);
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.name = "minkowskiPlate";
    plateMesh.position.set(plateCx, plateCy, a.minkowskiZ - 0.04);
    this.minkowskiGroup.add(plateMesh);

    // Subtle hairline plate border
    const borderMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x3b4d63,
        transparent: true,
        opacity: 0.20,
        toneMapped: false,
      }),
    );
    this.trackOpacity(borderMat, 0.20);
    const hBorderGeo = this.trackDisposable(new THREE.PlaneGeometry(plateW, 0.005));
    const vBorderGeo = this.trackDisposable(new THREE.PlaneGeometry(0.005, plateH));
    const bTop = new THREE.Mesh(hBorderGeo, borderMat);
    bTop.position.set(plateCx, plateCy + plateH * 0.5, a.minkowskiZ - 0.035);
    const bBot = new THREE.Mesh(hBorderGeo, borderMat);
    bBot.position.set(plateCx, plateCy - plateH * 0.5, a.minkowskiZ - 0.035);
    const bLeft = new THREE.Mesh(vBorderGeo, borderMat);
    bLeft.position.set(plateCx - plateW * 0.5, plateCy, a.minkowskiZ - 0.035);
    const bRight = new THREE.Mesh(vBorderGeo, borderMat);
    bRight.position.set(plateCx + plateW * 0.5, plateCy, a.minkowskiZ - 0.035);
    this.minkowskiGroup.add(bTop, bBot, bLeft, bRight);

    // 2. Coordinate axes & subtle equal-scale grid lines (1 ly = 1 yr = s)
    const axisMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x6f8ca6,
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
      }),
    );
    this.trackOpacity(axisMat, 0.72);
    const gridMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x26374b,
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
      }),
    );
    this.trackOpacity(gridMat, 0.5);

    const xAxisLen = 7.6 * s; // 0..7.6 ly
    const tAxisLen = 21.4 * s; // 0..21.4 yr
    const xAxisGeo = this.trackDisposable(new THREE.PlaneGeometry(xAxisLen, 0.007));
    const xAxisMesh = new THREE.Mesh(xAxisGeo, axisMat);
    xAxisMesh.name = "minkowskiAxisX";
    xAxisMesh.position.set(a.minkowskiOriginX + xAxisLen * 0.5, a.minkowskiOriginY, a.minkowskiZ - 0.02);

    const tAxisGeo = this.trackDisposable(new THREE.PlaneGeometry(0.007, tAxisLen));
    const tAxisMesh = new THREE.Mesh(tAxisGeo, axisMat);
    tAxisMesh.name = "minkowskiAxisCt";
    tAxisMesh.position.set(a.minkowskiOriginX, a.minkowskiOriginY + tAxisLen * 0.5, a.minkowskiZ - 0.02);
    this.minkowskiGroup.add(xAxisMesh, tAxisMesh);

    // Equal-interval grid lines (x = 2, 4, 6 ly; ct = 5, 10, 15, 20 yr)
    const vGridGeo = this.trackDisposable(new THREE.PlaneGeometry(0.004, 20.0 * s));
    for (const gx of [2, 4, 6]) {
      const gl = new THREE.Mesh(vGridGeo, gridMat);
      gl.position.set(a.minkowskiOriginX + gx * s, a.minkowskiOriginY + 10.0 * s, a.minkowskiZ - 0.03);
      this.minkowskiGroup.add(gl);
    }
    const hGridGeo = this.trackDisposable(new THREE.PlaneGeometry(6.5 * s, 0.004));
    for (const gt of [5, 10, 15, 20]) {
      const gl = new THREE.Mesh(hGridGeo, gridMat);
      gl.position.set(a.minkowskiOriginX + 3.25 * s, a.minkowskiOriginY + gt * s, a.minkowskiZ - 0.03);
      this.minkowskiGroup.add(gl);
    }

    // 3. Muted future worldline guides (A->C Earth, A->B->C Traveler)
    const earthFutureMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x26566b,
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
      }),
    );
    this.trackOpacity(earthFutureMat, 0.5);
    const earthTotalLen = ptC.y - ptA.y;
    const earthFutureGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.0045, 0.0045, earthTotalLen, 8),
    );
    const earthFutureMesh = new THREE.Mesh(earthFutureGeo, earthFutureMat);
    earthFutureMesh.name = "minkowskiEarthFuture";
    earthFutureMesh.position.set(ptA.x, 0.5 * (ptA.y + ptC.y), a.minkowskiZ - 0.01);
    this.minkowskiGroup.add(earthFutureMesh);

    const travFutureMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x4b4378,
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
      }),
    );
    this.trackOpacity(travFutureMat, 0.5);
    const legLen = Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y);
    const travFutureLegGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.0045, 0.0045, legLen, 8),
    );
    const outAngle = Math.atan2(ptB.y - ptA.y, ptB.x - ptA.x) - Math.PI * 0.5;
    const inAngle = Math.atan2(ptC.y - ptB.y, ptC.x - ptB.x) - Math.PI * 0.5;

    const travFutureOut = new THREE.Mesh(travFutureLegGeo, travFutureMat);
    travFutureOut.name = "minkowskiTravelerFutureOut";
    travFutureOut.position.set(0.5 * (ptA.x + ptB.x), 0.5 * (ptA.y + ptB.y), a.minkowskiZ - 0.01);
    travFutureOut.rotation.z = outAngle;

    const travFutureIn = new THREE.Mesh(travFutureLegGeo, travFutureMat);
    travFutureIn.name = "minkowskiTravelerFutureIn";
    travFutureIn.position.set(0.5 * (ptB.x + ptC.x), 0.5 * (ptB.y + ptC.y), a.minkowskiZ - 0.01);
    travFutureIn.rotation.z = inAngle;
    this.minkowskiGroup.add(travFutureOut, travFutureIn);

    // 4. Accrued bright worldline segments (unit-height cylinders scaled in place)
    const unitCylGeo = this.trackDisposable(new THREE.CylinderGeometry(0.009, 0.009, 1.0, 10));
    unitCylGeo.translate(0.0, 0.5, 0.0); // Anchor base at y=0 so scale.y sets exact length

    const earthAccruedMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5, transparent: true, opacity: 0.96, toneMapped: false }),
    );
    this.trackOpacity(earthAccruedMat, 0.96);
    this.minkowskiEarthAccruedMesh = new THREE.Mesh(unitCylGeo, earthAccruedMat);
    this.minkowskiEarthAccruedMesh.name = "minkowskiEarthAccrued";
    this.minkowskiEarthAccruedMesh.position.set(ptA.x, ptA.y, a.minkowskiZ + 0.005);

    const travAccruedMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0xb3a9ff, transparent: true, opacity: 0.96, toneMapped: false }),
    );
    this.trackOpacity(travAccruedMat, 0.96);
    this.minkowskiTravelerOutMesh = new THREE.Mesh(unitCylGeo, travAccruedMat);
    this.minkowskiTravelerOutMesh.name = "minkowskiTravelerAccruedOut";
    this.minkowskiTravelerOutMesh.position.set(ptA.x, ptA.y, a.minkowskiZ + 0.005);
    this.minkowskiTravelerOutMesh.rotation.z = outAngle;

    this.minkowskiTravelerInMesh = new THREE.Mesh(unitCylGeo, travAccruedMat);
    this.minkowskiTravelerInMesh.name = "minkowskiTravelerAccruedIn";
    this.minkowskiTravelerInMesh.position.set(ptB.x, ptB.y, a.minkowskiZ + 0.005);
    this.minkowskiTravelerInMesh.rotation.z = inAngle;
    this.minkowskiGroup.add(
      this.minkowskiEarthAccruedMesh,
      this.minkowskiTravelerOutMesh,
      this.minkowskiTravelerInMesh,
    );

    // 5. 20-slot preallocated 45-degree causal light signal rays (dx/d(ct) = +1)
    const rayGeo = this.trackDisposable(new THREE.PlaneGeometry(1.0, 0.006));
    rayGeo.translate(0.5, 0.0, 0.0); // Base at origin so scale.x sets exact 45-deg length
    for (let i = 0; i < c.birthdaySignalCount; i++) {
      const sig = FROZEN_BIRTHDAY_LEDGER[i];
      const emitPt = mapMinkowskiToScene(0.0, sig.emitTimeYears);
      const rayMat = this.trackDisposable(
        new THREE.MeshBasicMaterial({
          color: 0xb0eeff,
          transparent: true,
          opacity: 0.35,
          toneMapped: false,
          side: THREE.DoubleSide,
        }),
      );
      const mesh = new THREE.Mesh(rayGeo, rayMat);
      mesh.name = `minkowskiSignalRay_${sig.id}`;
      mesh.position.set(emitPt.x, emitPt.y, a.minkowskiZ);
      mesh.rotation.z = Math.PI * 0.25; // Exact 45 degrees (equal scale on x and ct)
      mesh.visible = false;
      this.minkowskiGroup.add(mesh);
      this.minkowskiRaySlots.push({ mesh, mat: rayMat });
    }

    // 6. Fixed event rings at A(0,0), B(6,10), C(0,20) + live moving current-event markers
    const eventRingGeo = this.trackDisposable(new THREE.RingGeometry(0.016, 0.025, 24));
    const nodeMatA = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide }),
    );
    this.trackOpacity(nodeMatA, 0.85);
    const nodeA = new THREE.Mesh(eventRingGeo, nodeMatA);
    nodeA.name = "minkowskiNodeA";
    nodeA.position.set(ptA.x, ptA.y, a.minkowskiZ + 0.01);

    const nodeMatB = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0xc8bea8, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide }),
    );
    this.trackOpacity(nodeMatB, 0.85);
    this.minkowskiTurnNodeMat = nodeMatB;
    const nodeB = new THREE.Mesh(eventRingGeo, nodeMatB);
    nodeB.name = "minkowskiNodeB";
    nodeB.position.set(ptB.x, ptB.y, a.minkowskiZ + 0.01);

    const nodeC = new THREE.Mesh(eventRingGeo, nodeMatA);
    nodeC.name = "minkowskiNodeC";
    nodeC.position.set(ptC.x, ptC.y, a.minkowskiZ + 0.01);
    this.minkowskiGroup.add(nodeA, nodeB, nodeC);

    const dotGeo = this.trackDisposable(new THREE.SphereGeometry(0.023, 14, 12));
    const earthDotMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x76e8ff, transparent: true, opacity: 1.0, toneMapped: false }),
    );
    this.trackOpacity(earthDotMat, 1.0);
    this.minkowskiEarthDot = new THREE.Mesh(dotGeo, earthDotMat);
    this.minkowskiEarthDot.name = "minkowskiEarthCurrentDot";

    const travDotMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0xc8c0ff, transparent: true, opacity: 1.0, toneMapped: false }),
    );
    this.trackOpacity(travDotMat, 1.0);
    this.minkowskiTravelerDot = new THREE.Mesh(dotGeo, travDotMat);
    this.minkowskiTravelerDot.name = "minkowskiTravelerCurrentDot";
    this.minkowskiGroup.add(this.minkowskiEarthDot, this.minkowskiTravelerDot);

    // 7. Sparse crisp English physics axis & event labels (no legacy floating header)
    const ctLabel = createStaticTextPlane(
      "minkowskiLabelCt",
      "ct (yr)",
      0.34,
      0.11,
      192,
      64,
      '600 28px Consolas, "SF Mono", ui-monospace, monospace',
      "#b8cade",
      "center",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    ctLabel.position.set(ptA.x - 0.11, ptC.y + 0.08, a.minkowskiZ + 0.02);

    const xLabel = createStaticTextPlane(
      "minkowskiLabelX",
      "x (ly)",
      0.32,
      0.1,
      176,
      56,
      '600 26px Consolas, "SF Mono", ui-monospace, monospace',
      "#b8cade",
      "left",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    xLabel.position.set(ptB.x + 0.16, ptA.y - 0.06, a.minkowskiZ + 0.02);

    const labelB = createStaticTextPlane(
      "minkowskiLabelB",
      "B (6, 10)",
      0.36,
      0.095,
      200,
      52,
      '600 24px Consolas, "SF Mono", ui-monospace, monospace',
      "#c8bea8",
      "left",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    labelB.position.set(ptB.x + 0.21, ptB.y + 0.01, a.minkowskiZ + 0.02);

    const labelC = createStaticTextPlane(
      "minkowskiLabelC",
      "C (0, 20)",
      0.36,
      0.095,
      200,
      52,
      '600 24px Consolas, "SF Mono", ui-monospace, monospace',
      "#56d8f5",
      "left",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
    );
    labelC.position.set(ptC.x + 0.21, ptC.y - 0.01, a.minkowskiZ + 0.02);

    const slopeOutLabel = createStaticTextPlane(
      "minkowskiSlopeOut",
      "+0.6c",
      0.22,
      0.08,
      128,
      48,
      '500 22px Consolas, "SF Mono", ui-monospace, monospace',
      "#b3a9ff",
      "left",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
      0.78,
    );
    slopeOutLabel.position.set(0.5 * (ptA.x + ptB.x) + 0.14, 0.5 * (ptA.y + ptB.y) - 0.02, a.minkowskiZ + 0.02);

    const slopeInLabel = createStaticTextPlane(
      "minkowskiSlopeIn",
      "-0.6c",
      0.22,
      0.08,
      128,
      48,
      '500 22px Consolas, "SF Mono", ui-monospace, monospace',
      "#b3a9ff",
      "left",
      (r) => this.trackDisposable(r),
      (m, op) => this.trackOpacity(m, op),
      0.78,
    );
    slopeInLabel.position.set(0.5 * (ptB.x + ptC.x) + 0.14, 0.5 * (ptB.y + ptC.y) + 0.02, a.minkowskiZ + 0.02);

    this.minkowskiGroup.add(ctLabel, xLabel, labelB, labelC, slopeOutLabel, slopeInLabel);
  }

  // ==========================================================================
  // Tertiary Spatial Strip & Miniature Satin Spacecraft (Aligned with Minkowski x)
  // ==========================================================================

  private buildCompactSpatialStrip(): void {
    const a = TWIN_SCENE_ANCHORS;

    // Fine spatial route axis aligned directly beneath x = 0..6 ly on Minkowski diagram
    const routeGeo = this.trackDisposable(new THREE.PlaneGeometry(a.routeLengthScene, 0.008));
    const routeMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x5c8ca8,
        transparent: true,
        opacity: 0.48,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trackOpacity(routeMat, 0.48);
    const routeLine = new THREE.Mesh(routeGeo, routeMat);
    routeLine.name = "spatialRouteAxis";
    routeLine.position.set(0.5 * (a.sourceX + a.destinationX), a.routeY, a.routeZ - 0.01);
    this.spatialStripGroup.add(routeLine);

    // Compact contextual Earth globe emblem below x = 0
    const earthTex = this.trackDisposable(createCompactEarthTexture());
    const earthGeo = this.trackDisposable(new THREE.SphereGeometry(a.earthRadius, 28, 20));
    const earthMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.72,
        metalness: 0.06,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(earthMat, 1.0);
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.name = "earthGlobe";
    earthMesh.position.set(a.earthCenterX, a.earthCenterY, a.earthCenterZ);
    this.earthGlobeMesh = earthMesh;
    this.spatialStripGroup.add(earthMesh);

    // Subtle leader from Earth emblem to Earth station anchor + turnaround beacon at x = 6
    const leaderGeo = this.trackDisposable(new THREE.CylinderGeometry(0.003, 0.003, 0.052, 8));
    const leaderMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x5c7890, transparent: true, opacity: 0.55, toneMapped: false }),
    );
    this.trackOpacity(leaderMat, 0.55);
    const earthLeader = new THREE.Mesh(leaderGeo, leaderMat);
    earthLeader.name = "earthStationLeader";
    earthLeader.position.set(a.sourceX, a.routeY - 0.026, a.routeZ);
    this.spatialStripGroup.add(earthLeader);

    const ringGeo = this.trackDisposable(new THREE.RingGeometry(0.018, 0.026, 24));
    const earthStationMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0x56d8f5, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide }),
    );
    this.trackOpacity(earthStationMat, 0.85);
    const earthStation = new THREE.Mesh(ringGeo, earthStationMat);
    earthStation.name = "earthStationAnchor";
    earthStation.position.set(a.sourceX, a.routeY, a.routeZ);

    const turnMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({ color: 0xc8bea8, transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide }),
    );
    this.trackOpacity(turnMat, 0.85);
    this.turnBeaconRingMat = turnMat;
    const turnStation = new THREE.Mesh(ringGeo, turnMat);
    turnStation.name = "turnStationAnchor";
    turnStation.position.set(a.destinationX, a.routeY, a.routeZ);
    this.spatialStripGroup.add(earthStation, turnStation);
  }

  private buildSpacecraft(): void {
    const a = TWIN_SCENE_ANCHORS;
    this.shipGroup.name = "travelerSpacecraftRoot";
    this.shipGroup.position.set(a.sourceX, a.routeY, a.routeZ);
    this.shipGroup.scale.setScalar(a.shipScale);

    const hullProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.265),
      new THREE.Vector2(0.088, -0.265),
      new THREE.Vector2(0.102, -0.24),
      new THREE.Vector2(0.116, -0.18),
      new THREE.Vector2(0.124, -0.1),
      new THREE.Vector2(0.126, 0.0),
      new THREE.Vector2(0.123, 0.1),
      new THREE.Vector2(0.112, 0.17),
      new THREE.Vector2(0.088, 0.235),
      new THREE.Vector2(0.056, 0.285),
      new THREE.Vector2(0.026, 0.312),
      new THREE.Vector2(0.0, 0.32),
    ];
    const hullGeo = this.trackDisposable(new THREE.LatheGeometry(hullProfile, 28));
    hullGeo.rotateZ(-Math.PI / 2);

    const hullMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xa6b4bf,
        metalness: 0.7,
        roughness: 0.28,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(hullMat, 1.0);
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.name = "shipHull";
    this.shipHullMesh = hullMesh;
    this.shipGroup.add(hullMesh);

    const nozzleProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.275),
      new THREE.Vector2(0.042, -0.275),
      new THREE.Vector2(0.06, -0.32),
      new THREE.Vector2(0.072, -0.32),
      new THREE.Vector2(0.06, -0.275),
      new THREE.Vector2(0.082, -0.262),
      new THREE.Vector2(0.092, -0.245),
      new THREE.Vector2(0.0, -0.245),
    ];
    const nozzleGeo = this.trackDisposable(new THREE.LatheGeometry(nozzleProfile, 24));
    nozzleGeo.rotateZ(-Math.PI / 2);

    const graphiteMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x26323e,
        metalness: 0.72,
        roughness: 0.36,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(graphiteMat, 1.0);
    const nozzleMesh = new THREE.Mesh(nozzleGeo, graphiteMat);
    nozzleMesh.name = "shipNozzle";
    this.shipNozzleMesh = nozzleMesh;
    this.shipGroup.add(nozzleMesh);

    const engineCoreGeo = this.trackDisposable(new THREE.SphereGeometry(0.024, 12, 10));
    const engineGlowMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x8be3f7,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
      }),
    );
    this.shipEngineGlowMat = engineGlowMat;
    const engineCore = new THREE.Mesh(engineCoreGeo, engineGlowMat);
    engineCore.name = "shipEngineAccent";
    engineCore.position.set(-0.292, 0.0, 0.0);
    this.shipGroup.add(engineCore);

    const glassGeo = this.trackDisposable(new THREE.SphereGeometry(0.06, 18, 12));
    glassGeo.scale(1.42, 0.55, 0.74);
    const glassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x57798b,
        metalness: 0.24,
        roughness: 0.14,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(glassMat, 1.0);
    const canopyGlass = new THREE.Mesh(glassGeo, glassMat);
    canopyGlass.name = "shipCanopy";
    canopyGlass.position.set(0.092, 0.1, 0.0);
    canopyGlass.rotation.z = -0.14;
    this.shipCanopyMesh = canopyGlass;
    this.shipGroup.add(canopyGlass);

    const ringGeo = this.trackDisposable(new THREE.RingGeometry(0.08, 0.11, 24));
    const ringMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xb0eeff,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.receptionRingMat = ringMat;
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.name = "shipReceptionGlint";
    ringMesh.position.set(0.0, 0.0, 0.16);
    ringMesh.visible = false;
    this.receptionRingMesh = ringMesh;
    this.shipGroup.add(ringMesh);
  }

  private buildPulsePool(): void {
    const c = TWIN_RELATIVITY_CONSTANTS;
    const dotGeo = this.trackDisposable(new THREE.SphereGeometry(0.011, 10, 8));
    const trailGeo = this.trackDisposable(new THREE.PlaneGeometry(1.0, 0.007));

    for (let i = 0; i < c.birthdaySignalCount; i++) {
      const group = new THREE.Group();
      group.name = `birthdayPulseSlot_${i + 1}`;
      group.visible = false;

      const dotMat = this.trackDisposable(
        new THREE.MeshBasicMaterial({
          color: 0xd0f7ff,
          transparent: true,
          opacity: 1.0,
          toneMapped: false,
        }),
      );
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(0.0, 0.0, 0.02);

      const trailMat = this.trackDisposable(
        new THREE.MeshBasicMaterial({
          color: 0x56d8f5,
          transparent: true,
          opacity: 0.55,
          toneMapped: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const trail = new THREE.Mesh(trailGeo, trailMat);
      trail.position.set(-0.5, 0.0, 0.015);

      group.add(trail, dot);
      this.pulsesGroup.add(group);
      this.pulseSlots.push({ group, dot, dotMat, trail, trailMat });
    }
  }

  // ==========================================================================
  // Crisp English Readout Planes & Shared-Scale Comparison Footer
  // ==========================================================================

  private buildEnglishReadouts(): void {
    const a = TWIN_SCENE_ANCHORS;

    this.earthReadout = createTwinReadoutPlane(
      "earthTwinReadout",
      "EARTH TWIN",
      "#56d8f5",
      (r) => this.trackDisposable(r),
    );
    this.earthReadout.mesh.position.set(a.readoutLeftX, a.readoutY, a.readoutZ);
    this.readoutsGroup.add(this.earthReadout.mesh);

    this.travelerReadout = createTwinReadoutPlane(
      "travelerTwinReadout",
      "TRAVELER TWIN",
      "#b3a9ff",
      (r) => this.trackDisposable(r),
    );
    this.travelerReadout.mesh.position.set(a.readoutRightX, a.readoutY, a.readoutZ);
    this.readoutsGroup.add(this.travelerReadout.mesh);

    this.comparisonFooter = createComparisonFooterPlane((r) => this.trackDisposable(r));
    this.comparisonFooter.mesh.position.set(0.0, a.comparisonBarY, a.readoutZ);
    this.readoutsGroup.add(this.comparisonFooter.mesh);
  }

  // ==========================================================================
  // Apply Sample (Zero Per-Frame Allocations)
  // ==========================================================================

  private applySample(sample: TwinCycleSample): void {
    this.lastAppliedSample = sample;
    const a = TWIN_SCENE_ANCHORS;
    const c = TWIN_RELATIVITY_CONSTANTS;

    // 1. Editorial fade opacity
    for (const entry of this.opacityMaterials) {
      entry.mat.opacity = entry.baseOpacity * sample.opacity;
    }

    // 2. Continuous twin aging (same deterministic function on both subjects)
    this.earthPortrait?.setAge(sample.earthAgeYears, sample.opacity);
    this.travelerPortrait?.setAge(sample.travelerAgeYears, sample.opacity);

    // 3. Minkowski accrued worldlines & moving current-event markers
    const ptA = mapMinkowskiToScene(0, 0);
    const ptB = mapMinkowskiToScene(c.distanceLy, c.legEarthYears);
    const ptEarthNow = mapMinkowskiToScene(0, sample.earthTimeYears);
    const ptTravNow = mapMinkowskiToScene(sample.xLy, sample.earthTimeYears);

    if (this.minkowskiEarthAccruedMesh) {
      const lenE = Math.max(1e-4, ptEarthNow.y - ptA.y);
      this.minkowskiEarthAccruedMesh.visible = sample.earthTimeYears > 0.002;
      this.minkowskiEarthAccruedMesh.scale.set(1.0, lenE, 1.0);
    }
    if (this.minkowskiTravelerOutMesh && this.minkowskiTravelerInMesh) {
      const tOut = Math.min(sample.earthTimeYears, c.legEarthYears);
      const xOut = c.beta * tOut;
      const ptOutEnd = mapMinkowskiToScene(xOut, tOut);
      const lenOut = Math.hypot(ptOutEnd.x - ptA.x, ptOutEnd.y - ptA.y);
      this.minkowskiTravelerOutMesh.visible = lenOut > 1e-4;
      this.minkowskiTravelerOutMesh.scale.set(1.0, Math.max(1e-4, lenOut), 1.0);

      if (sample.earthTimeYears > c.legEarthYears + 1e-4) {
        const lenIn = Math.hypot(ptTravNow.x - ptB.x, ptTravNow.y - ptB.y);
        this.minkowskiTravelerInMesh.visible = lenIn > 1e-4;
        this.minkowskiTravelerInMesh.scale.set(1.0, Math.max(1e-4, lenIn), 1.0);
      } else {
        this.minkowskiTravelerInMesh.visible = false;
      }
    }
    if (this.minkowskiEarthDot) {
      this.minkowskiEarthDot.position.set(ptEarthNow.x, ptEarthNow.y, a.minkowskiZ + 0.015);
    }
    if (this.minkowskiTravelerDot) {
      this.minkowskiTravelerDot.position.set(ptTravNow.x, ptTravNow.y, a.minkowskiZ + 0.016);
    }
    if (this.minkowskiTurnNodeMat) {
      this.minkowskiTurnNodeMat.opacity = (0.82 + 0.18 * sample.turnaroundMarkerGlow) * sample.opacity;
    }

    // 4. Minkowski 45-degree causal birthday light rays (exact dx/dt = +1)
    for (let i = 0; i < this.minkowskiRaySlots.length; i++) {
      const sig = FROZEN_BIRTHDAY_LEDGER[i];
      const slot = this.minkowskiRaySlots[i];
      if (sample.earthTimeYears < sig.emitTimeYears - EPS || sig.isZeroDuration) {
        slot.mesh.visible = false;
        continue;
      }
      const endT = Math.min(sample.earthTimeYears, sig.arrivalTimeYears);
      const endX = Math.max(0.0, endT - sig.emitTimeYears);
      const rayLen = Math.SQRT2 * endX * a.minkowskiScalePerUnit;
      if (rayLen < 0.002) {
        slot.mesh.visible = false;
        continue;
      }
      const inFlight = sample.earthTimeYears < sig.arrivalTimeYears - EPS;
      // Show all active in-flight rays prominently; keep even-ID settled rays subtle for uncluttered clarity
      if (!inFlight && sig.id % 2 !== 0) {
        slot.mesh.visible = false;
        continue;
      }
      slot.mesh.visible = true;
      slot.mesh.scale.set(rayLen, 1.0, 1.0);
      slot.mat.opacity = (inFlight ? 0.72 : 0.24) * sample.opacity;
    }

    // 5. Compact spatial strip spacecraft & 20-slot active pulse pool (desktop)
    const showSpatialStrip = this.spatialStripGroup.visible;
    this.shipGroup.visible = showSpatialStrip;
    this.shipGroup.position.set(sample.sceneX, a.routeY, a.routeZ);
    this.shipGroup.rotation.set(0.0, sample.shipYawRad, 0.0);

    if (this.shipEngineGlowMat) {
      const cruising = sample.phase === "outbound" || sample.phase === "inbound" || sample.phase === "turnaround";
      this.shipEngineGlowMat.opacity = cruising && showSpatialStrip ? 0.72 * sample.opacity : 0.0;
    }
    if (this.turnBeaconRingMat) {
      this.turnBeaconRingMat.opacity = (0.82 + 0.18 * sample.turnaroundMarkerGlow) * sample.opacity;
    }
    if (this.receptionRingMesh && this.receptionRingMat) {
      if (showSpatialStrip && sample.receptionGlint > 0.01 && sample.opacity > 0.02) {
        this.receptionRingMesh.visible = true;
        const s = 1.0 + (1.0 - sample.receptionGlint) * 0.55;
        this.receptionRingMesh.scale.set(s, s, 1.0);
        this.receptionRingMat.opacity = 0.62 * sample.receptionGlint * sample.opacity;
      } else {
        this.receptionRingMesh.visible = false;
        this.receptionRingMat.opacity = 0.0;
      }
    }

    this.activePulseIds = [];
    this.activePulseWorldXs = [];
    for (let i = 0; i < this.pulseSlots.length; i++) {
      const slot = this.pulseSlots[i];
      const sig = sample.activeSignals[i];
      if (!sig || !showSpatialStrip) {
        slot.group.visible = false;
        if (sig) {
          this.activePulseIds.push(sig.id);
          this.activePulseWorldXs.push(sig.sceneX);
        }
        continue;
      }
      slot.group.visible = true;
      slot.group.position.set(sig.sceneX, a.routeY, a.routeZ);

      const traveledScene = Math.max(0.0, sig.sceneX - a.sourceX);
      const trailLen = Math.min(0.075, traveledScene);
      if (trailLen > 0.002) {
        slot.trail.visible = true;
        slot.trail.scale.set(trailLen, 1.0, 1.0);
        slot.trail.position.set(-trailLen * 0.5, 0.0, 0.015);
      } else {
        slot.trail.visible = false;
      }

      slot.dotMat.opacity = 0.95 * sample.opacity;
      slot.trailMat.opacity = 0.52 * sample.opacity;
      this.activePulseIds.push(sig.id);
      this.activePulseWorldXs.push(sig.sceneX);
    }

    // 6. English readouts & shared-scale comparison footer
    this.earthReadout?.update(sample.earthAgeYears, sample.earthElapsedYears, sample.opacity);
    this.travelerReadout?.update(sample.travelerAgeYears, sample.travelerElapsedYears, sample.opacity);
    this.comparisonFooter?.update(sample);
  }

  // ==========================================================================
  // Layout-Aware Composition, Swept Bounds & Full-Stage Orthographic Camera Fit
  // ==========================================================================

  private applyLayoutModeTransforms(): void {
    const a = TWIN_SCENE_ANCHORS;
    const isMobile = this.currentLayoutMode === "mobile";

    if (isMobile) {
      this.earthPortrait?.group.position.set(-0.78, 0.26, 0.12);
      this.earthPortrait?.group.rotation.set(0.0, 0.22, 0.0);
      this.earthPortrait?.group.scale.setScalar(1.16);

      this.travelerPortrait?.group.position.set(0.78, 0.26, 0.12);
      this.travelerPortrait?.group.rotation.set(0.0, -0.22, 0.0);
      this.travelerPortrait?.group.scale.setScalar(1.16);

      // Keep exact 1:1 x/ct metric scale (uniform scale preserves |dx/d(ct)| = 1)
      this.minkowskiGroup.position.set(0.0, 0.14, -0.14);
      this.minkowskiGroup.scale.setScalar(0.84);

      this.spatialStripGroup.visible = false;
      this.shipGroup.visible = false;

      this.earthReadout?.mesh.position.set(-0.78, -0.82, 0.34);
      this.earthReadout?.mesh.scale.setScalar(0.92);
      this.travelerReadout?.mesh.position.set(0.78, -0.82, 0.34);
      this.travelerReadout?.mesh.scale.setScalar(0.92);
      this.comparisonFooter?.mesh.position.set(0.0, -1.10, 0.34);
      this.comparisonFooter?.mesh.scale.setScalar(0.86);
    } else {
      this.earthPortrait?.group.position.set(a.earthBustX, 0.22, a.bustZ);
      this.earthPortrait?.group.rotation.set(0.0, 0.20, 0.0);
      this.earthPortrait?.group.scale.setScalar(1.22);

      this.travelerPortrait?.group.position.set(a.travelerBustX, 0.22, a.bustZ);
      this.travelerPortrait?.group.rotation.set(0.0, -0.20, 0.0);
      this.travelerPortrait?.group.scale.setScalar(1.22);

      this.minkowskiGroup.position.set(0.0, 0.0, 0.0);
      this.minkowskiGroup.scale.setScalar(1.0);

      this.spatialStripGroup.visible = true;
      this.shipGroup.visible = true;

      this.earthReadout?.mesh.position.set(a.readoutLeftX, -0.44, 0.34);
      this.earthReadout?.mesh.scale.setScalar(1.0);
      this.travelerReadout?.mesh.position.set(a.readoutRightX, -0.44, 0.34);
      this.travelerReadout?.mesh.scale.setScalar(1.0);
      this.comparisonFooter?.mesh.position.set(0.0, a.comparisonBarY, 0.34);
      this.comparisonFooter?.mesh.scale.setScalar(1.0);
    }
    this.rootGroup.updateMatrixWorld(true);
  }

  private computeSweptBounds(): void {
    const a = TWIN_SCENE_ANCHORS;
    const box = new THREE.Box3();

    // Ensure portraits are sampled at both age extrema (30 and 50) under active layout transforms
    const savedEarthAge = this.earthPortrait?.getAgingState().ageYears ?? 30.0;
    const savedTravAge = this.travelerPortrait?.getAgingState().ageYears ?? 30.0;

    for (const age of [30.0, 50.0]) {
      this.earthPortrait?.setAge(age, 1.0, true);
      this.travelerPortrait?.setAge(age, 1.0, true);
      this.rootGroup.updateMatrixWorld(true);
      const groups: THREE.Group[] = [
        this.portraitsGroup,
        this.minkowskiGroup,
        this.readoutsGroup,
      ];
      if (this.spatialStripGroup.visible) {
        groups.push(this.spatialStripGroup);
      }
      for (const grp of groups) {
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            box.expandByObject(obj);
          }
        });
      }
    }
    this.earthPortrait?.setAge(savedEarthAge, 1.0, true);
    this.travelerPortrait?.setAge(savedTravAge, 1.0, true);

    if (this.spatialStripGroup.visible) {
      const savedPos = this.shipGroup.position.clone();
      const savedRotY = this.shipGroup.rotation.y;
      const shipPoses: ReadonlyArray<readonly [number, number]> = [
        [a.sourceX, 0.0],
        [a.destinationX, 0.0],
        [a.destinationX, -Math.PI * 0.5],
        [a.destinationX, -Math.PI],
        [a.sourceX, -Math.PI],
      ];
      for (const [sx, yaw] of shipPoses) {
        this.shipGroup.position.set(sx, a.routeY, a.routeZ);
        this.shipGroup.rotation.set(0.0, yaw, 0.0);
        this.shipGroup.updateMatrixWorld(true);
        this.shipGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.name !== "shipReceptionGlint") {
            box.expandByObject(obj);
          }
        });
      }
      this.shipGroup.position.copy(savedPos);
      this.shipGroup.rotation.set(0.0, savedRotY, 0.0);
    }
    this.rootGroup.updateMatrixWorld(true);

    this.sweptBounds.copy(box);
  }

  private fitCameraToSweptBounds(aspect: number): void {
    if (this.sweptBounds.isEmpty()) {
      this.computeSweptBounds();
    }

    const center = new THREE.Vector3();
    this.sweptBounds.getCenter(center);

    let azimRad = 0.0;
    let elevRad = 0.0;
    if (this.debugCameraView === "three-quarter") {
      azimRad = THREE.MathUtils.degToRad(28);
      elevRad = THREE.MathUtils.degToRad(14);
    } else if (this.debugCameraView === "side") {
      azimRad = THREE.MathUtils.degToRad(86);
      elevRad = THREE.MathUtils.degToRad(6);
    } else if (this.debugCameraView === "top") {
      azimRad = 0;
      elevRad = THREE.MathUtils.degToRad(82);
    } else if (this.debugCameraView === "rear") {
      azimRad = Math.PI;
      elevRad = THREE.MathUtils.degToRad(8);
    }

    const cosE = Math.cos(elevRad);
    const sinE = Math.sin(elevRad);
    const sinA = Math.sin(azimRad);
    const cosA = Math.cos(azimRad);

    const back = new THREE.Vector3(sinA * cosE, sinE, cosA * cosE).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, back).normalize();
    const camUp = new THREE.Vector3().crossVectors(back, right).normalize();

    let minCamX = Infinity;
    let maxCamX = -Infinity;
    let minCamY = Infinity;
    let maxCamY = -Infinity;
    let minCamZ = Infinity;
    let maxCamZ = -Infinity;

    const corner = new THREE.Vector3();
    for (const x of [this.sweptBounds.min.x, this.sweptBounds.max.x]) {
      for (const y of [this.sweptBounds.min.y, this.sweptBounds.max.y]) {
        for (const z of [this.sweptBounds.min.z, this.sweptBounds.max.z]) {
          corner.set(x, y, z).sub(center);
          const cx = corner.dot(right);
          const cy = corner.dot(camUp);
          const cz = corner.dot(back);
          if (cx < minCamX) minCamX = cx;
          if (cx > maxCamX) maxCamX = cx;
          if (cy < minCamY) minCamY = cy;
          if (cy > maxCamY) maxCamY = cy;
          if (cz < minCamZ) minCamZ = cz;
          if (cz > maxCamZ) maxCamZ = cz;
        }
      }
    }

    const midX = 0.5 * (minCamX + maxCamX);
    const midY = 0.5 * (minCamY + maxCamY);
    this.cameraTarget
      .copy(center)
      .addScaledVector(right, midX)
      .addScaledVector(camUp, midY);

    const projW = maxCamX - minCamX;
    const projH = maxCamY - minCamY;
    const projDepth = maxCamZ - minCamZ;

    // Fit centered composition cleanly to the full hero stage on both desktop and mobile
    const fillX = this.currentLayoutMode === "mobile" ? 0.94 : 0.93;
    const fillY = this.currentLayoutMode === "mobile" ? 0.90 : 0.90;

    const halfHeight = Math.max(projH / (2.0 * fillY), projW / (2.0 * aspect * fillX));
    const halfWidth = halfHeight * aspect;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;

    const cameraDistance = projDepth + 6.0;
    this.camera.position.copy(this.cameraTarget).addScaledVector(back, cameraDistance);
    this.camera.up.copy(camUp);
    this.camera.lookAt(this.cameraTarget);
    this.camera.near = 0.5;
    this.camera.far = cameraDistance + projDepth + 6.0;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private handleResize(): void {
    if (!this.renderer || !this.canvas || this.isDisposed) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const windowWidth = typeof window !== "undefined" ? window.innerWidth : width;
    const nextLayoutMode = resolveTwinLayoutMode(windowWidth);
    if (nextLayoutMode !== this.currentLayoutMode || this.sweptBounds.isEmpty()) {
      this.currentLayoutMode = nextLayoutMode;
      this.applyLayoutModeTransforms();
      this.computeSweptBounds();
    }

    const dprCap = width < 700 ? 1.25 : 1.6;
    const dpr = Math.min(window.devicePixelRatio || 1.0, dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    this.fitCameraToSweptBounds(width / height);
    this.render();
  }

  // ==========================================================================
  // Unified Run Eligibility & Frame Loop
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
      if (this.manualTimeOverrideS === null) {
        this.applySample(sampleTwinCycle(TWIN_DISPLAY_SCHEDULE.reducedMotionDisplayS));
      }
      this.render();
      return;
    }

    const eligible = this.isDocumentVisible && this.isIntersecting;
    if (eligible) {
      this.state = "running";
      this.container.setAttribute("data-motion", "running");
      if (this.manualTimeOverrideS === null) {
        this.startAnimationLoop();
      } else {
        this.stopAnimationLoop();
      }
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
      this.isReducedMotion ||
      this.manualTimeOverrideS !== null
    ) {
      return;
    }
    this.isRunning = true;
    this.lastFrameTimestampS = performance.now() * 0.001;
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  private stopAnimationLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private loop = (timestampMs: number): void => {
    if (!this.isRunning || this.isDisposed || this.isContextLost) return;

    const nowS = timestampMs * 0.001;
    const rawDelta = nowS - this.lastFrameTimestampS;
    const delta = Math.min(0.05, Math.max(0.0, Number.isFinite(rawDelta) ? rawDelta : 0));
    this.lastFrameTimestampS = nowS;

    if (this.manualTimeOverrideS === null) {
      const T = TWIN_DISPLAY_SCHEDULE.loopDurationS;
      this.accumulatedDisplayTimeS = (this.accumulatedDisplayTimeS + delta) % T;
      this.applySample(sampleTwinCycle(this.accumulatedDisplayTimeS));
      this.render();
    }

    if (this.isRunning && !this.isDisposed && !this.isContextLost) {
      this.animationFrameId = requestAnimationFrame(this.loop);
    }
  };

  public render(): void {
    if (!this.renderer || this.isDisposed || this.isContextLost) return;
    if (this.container.clientWidth <= 0 || this.container.clientHeight <= 0) return;
    this.renderCount += 1;
    this.renderer.render(this.scene, this.camera);
  }

  // ==========================================================================
  // Scoped Observers & Context Loss Handling
  // ==========================================================================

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
        if (this.isDisposed) return;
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

  // ==========================================================================
  // Scoped QA & Diagnostic API
  // ==========================================================================

  public setTimeOverride(displaySeconds: number | null): void {
    this.manualTimeOverrideS = displaySeconds;
    if (displaySeconds !== null) {
      this.stopAnimationLoop();
      const sample = sampleTwinCycle(displaySeconds);
      this.accumulatedDisplayTimeS = sample.displaySeconds;
      this.applySample(sample);
      this.render();
    } else {
      this.evaluateRunState();
    }
  }

  public setDebugCameraView(view: TwinDebugCameraView): void {
    this.debugCameraView = view;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width > 0 && height > 0) {
      this.fitCameraToSweptBounds(width / height);
      this.render();
    }
  }

  public getSample(): TwinCycleSample {
    return this.lastAppliedSample;
  }

  public getFramingDiagnostics(): TwinFramingDiagnostics {
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);

    const project = (worldPos: THREE.Vector3): TwinLandmarkNDC => {
      const v = worldPos.clone().project(this.camera);
      const inFront =
        Number.isFinite(v.x) &&
        Number.isFinite(v.y) &&
        Number.isFinite(v.z) &&
        v.z >= -1.0 - 1e-4 &&
        v.z <= 1.0 + 1e-4;
      return { ndcX: v.x, ndcY: v.y, ndcZ: v.z, inFront };
    };

    const projectBox = (box: THREE.Box3): TwinProjectedBox => {
      if (box.isEmpty()) {
        return { minNdcX: 0, maxNdcX: 0, minNdcY: 0, maxNdcY: 0 };
      }
      const corners: TwinLandmarkNDC[] = [];
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            corners.push(project(new THREE.Vector3(x, y, z)));
          }
        }
      }
      return {
        minNdcX: Math.min(...corners.map((c) => c.ndcX)),
        maxNdcX: Math.max(...corners.map((c) => c.ndcX)),
        minNdcY: Math.min(...corners.map((c) => c.ndcY)),
        maxNdcY: Math.max(...corners.map((c) => c.ndcY)),
      };
    };

    const sweptCorners: TwinLandmarkNDC[] = [];
    const sb = this.sweptBounds;
    for (const x of [sb.min.x, sb.max.x]) {
      for (const y of [sb.min.y, sb.max.y]) {
        for (const z of [sb.min.z, sb.max.z]) {
          sweptCorners.push(project(new THREE.Vector3(x, y, z)));
        }
      }
    }

    const minNdcX = Math.min(...sweptCorners.map((c) => c.ndcX));
    const maxNdcX = Math.max(...sweptCorners.map((c) => c.ndcX));
    const minNdcY = Math.min(...sweptCorners.map((c) => c.ndcY));
    const maxNdcY = Math.max(...sweptCorners.map((c) => c.ndcY));
    const isFullyContained =
      minNdcX >= -1.0 &&
      maxNdcX <= 1.0 &&
      minNdcY >= -1.0 &&
      maxNdcY <= 1.0 &&
      sweptCorners.every((c) => c.inFront);

    // Live world-space Box3 across active visible groups (accounts for morphs and layout transforms)
    const measureGroupBox = (obj: THREE.Object3D | null | undefined): THREE.Box3 => {
      const box = new THREE.Box3();
      if (!obj) return box;
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh && child.visible) {
          box.expandByObject(child);
        }
      });
      return box;
    };

    const earthBox = measureGroupBox(this.earthPortrait?.group);
    const travelerBox = measureGroupBox(this.travelerPortrait?.group);
    const minkowskiBox = measureGroupBox(this.minkowskiGroup);
    const essentialBox = new THREE.Box3()
      .union(earthBox)
      .union(travelerBox)
      .union(minkowskiBox)
      .union(measureGroupBox(this.readoutsGroup));
    const decorativeBox = this.spatialStripGroup.visible
      ? measureGroupBox(this.spatialStripGroup)
      : new THREE.Box3();

    const a = TWIN_SCENE_ANCHORS;
    const c = TWIN_RELATIVITY_CONSTANTS;
    const transformMinkowski = (xLy: number, tYears: number): THREE.Vector3 => {
      const pt = mapMinkowskiToScene(xLy, tYears);
      return new THREE.Vector3(pt.x, pt.y, pt.z).applyMatrix4(this.minkowskiGroup.matrixWorld);
    };

    const earthCrownPos = earthBox.isEmpty()
      ? new THREE.Vector3(a.earthBustX, 0.56, a.bustZ)
      : new THREE.Vector3(
          0.5 * (earthBox.min.x + earthBox.max.x),
          earthBox.max.y,
          0.5 * (earthBox.min.z + earthBox.max.z),
        );
    const travelerCrownPos = travelerBox.isEmpty()
      ? new THREE.Vector3(a.travelerBustX, 0.56, a.bustZ)
      : new THREE.Vector3(
          0.5 * (travelerBox.min.x + travelerBox.max.x),
          travelerBox.max.y,
          0.5 * (travelerBox.min.z + travelerBox.max.z),
        );

    const earthReadPos = new THREE.Vector3();
    const travReadPos = new THREE.Vector3();
    const footerPos = new THREE.Vector3();
    const shipWorldPos = new THREE.Vector3();
    this.earthReadout?.mesh.getWorldPosition(earthReadPos);
    this.travelerReadout?.mesh.getWorldPosition(travReadPos);
    this.comparisonFooter?.mesh.getWorldPosition(footerPos);
    this.shipGroup.getWorldPosition(shipWorldPos);

    const landmarks: Record<string, TwinLandmarkNDC> = {
      earthTwinCrown: project(earthCrownPos),
      travelerTwinCrown: project(travelerCrownPos),
      earthReadout: project(earthReadPos),
      travelerReadout: project(travReadPos),
      comparisonFooter: project(footerPos),
      minkowskiA: project(transformMinkowski(0, 0)),
      minkowskiB: project(transformMinkowski(c.distanceLy, c.legEarthYears)),
      minkowskiC: project(transformMinkowski(0, c.reunionEarthYears)),
      earthStation: project(new THREE.Vector3(a.sourceX, a.routeY, a.routeZ)),
      turnStation: project(new THREE.Vector3(a.destinationX, a.routeY, a.routeZ)),
      shipRoot: project(shipWorldPos),
    };

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    return {
      layoutMode: this.currentLayoutMode,
      cameraType: "orthographic",
      stageWidth: width,
      stageHeight: height,
      stageAspect: height > 0 ? width / height : 1,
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
      cameraFrustum: {
        left: this.camera.left,
        right: this.camera.right,
        top: this.camera.top,
        bottom: this.camera.bottom,
        near: this.camera.near,
        far: this.camera.far,
      },
      isFullyContained,
      horizontalOccupancy: (maxNdcX - minNdcX) * 0.5,
      verticalOccupancy: (maxNdcY - minNdcY) * 0.5,
      sweptBounds: {
        minX: sb.min.x,
        maxX: sb.max.x,
        minY: sb.min.y,
        maxY: sb.max.y,
        minZ: sb.min.z,
        maxZ: sb.max.z,
      },
      ndcBounds: { minNdcX, maxNdcX, minNdcY, maxNdcY },
      essentialBounds: projectBox(essentialBox),
      portraitBounds: {
        earth: projectBox(earthBox),
        traveler: projectBox(travelerBox),
      },
      minkowskiBounds: projectBox(minkowskiBox),
      decorativeBounds: projectBox(decorativeBox),
      landmarks,
    };
  }

  public getGeometryDiagnostics(): TwinGeometryDiagnostics {
    this.rootGroup.updateMatrixWorld(true);
    const a = TWIN_SCENE_ANCHORS;
    const c = TWIN_RELATIVITY_CONSTANTS;

    const shipBox = new THREE.Box3();
    this.shipGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name !== "shipReceptionGlint") {
        shipBox.expandByObject(obj);
      }
    });

    const hullLocalBox = this.shipHullMesh
      ? new THREE.Box3().setFromObject(this.shipHullMesh)
      : new THREE.Box3();
    const nozzleLocalBox = this.shipNozzleMesh
      ? new THREE.Box3().setFromObject(this.shipNozzleMesh)
      : new THREE.Box3();
    const canopyBox = this.shipCanopyMesh
      ? new THREE.Box3().setFromObject(this.shipCanopyMesh)
      : new THREE.Box3();

    const hullToNozzleGapX = Math.max(
      0.0,
      Math.max(hullLocalBox.min.x - nozzleLocalBox.max.x, nozzleLocalBox.min.x - hullLocalBox.max.x),
    );
    const canopyInsideHullBounds =
      canopyBox.min.x >= hullLocalBox.min.x - 1e-4 &&
      canopyBox.max.x <= hullLocalBox.max.x + 1e-4 &&
      canopyBox.min.y >= hullLocalBox.min.y - 1e-4;

    const minVerticalClearanceToEarth = shipBox.min.y - (a.earthCenterY + a.earthRadius);

    // Sample actual hair temple vertex color (front-side temple vertex index at segU=72, iu=18 -> -PI/2)
    const sampleHairColor = (portrait: TwinPortraitController | null): string => {
      if (!portrait) return "#000000";
      const attr = portrait.hairMesh.geometry.getAttribute("color") as THREE.BufferAttribute;
      const vi = 4 * 73 + 18;
      const col = new THREE.Color(attr.getX(vi), attr.getY(vi), attr.getZ(vi));
      return `#${col.getHexString()}`;
    };

    const earthStr = this.earthReadout?.getLastStrings() ?? {
      title: "",
      ageText: "",
      properText: "",
    };
    const travStr = this.travelerReadout?.getLastStrings() ?? {
      title: "",
      ageText: "",
      properText: "",
    };

    const toWorldMinkowski = (xLy: number, tYears: number) => {
      const pt = mapMinkowskiToScene(xLy, tYears);
      const v = new THREE.Vector3(pt.x, pt.y, pt.z).applyMatrix4(this.minkowskiGroup.matrixWorld);
      return { x: v.x, y: v.y, z: v.z };
    };
    const dotWorld = (dot: THREE.Mesh | null, fallback: { x: number; y: number; z: number }) => {
      if (!dot) return fallback;
      const v = new THREE.Vector3();
      dot.getWorldPosition(v);
      return { x: v.x, y: v.y, z: v.z };
    };

    return {
      earthStationWorld: eventAnchor(0),
      destinationStationWorld: eventAnchor(c.distanceLy),
      minkowskiEventsWorld: {
        A: toWorldMinkowski(0, 0),
        B: toWorldMinkowski(c.distanceLy, c.legEarthYears),
        C: toWorldMinkowski(0, c.reunionEarthYears),
      },
      minkowskiCurrentMarkersWorld: {
        earth: dotWorld(this.minkowskiEarthDot, toWorldMinkowski(0, 0)),
        traveler: dotWorld(this.minkowskiTravelerDot, toWorldMinkowski(0, 0)),
      },
      twinPortraits: {
        earthBustWorld: {
          x: this.earthPortrait?.group.position.x ?? a.earthBustX,
          y: this.earthPortrait?.group.position.y ?? a.bustY,
          z: this.earthPortrait?.group.position.z ?? a.bustZ,
        },
        travelerBustWorld: {
          x: this.travelerPortrait?.group.position.x ?? a.travelerBustX,
          y: this.travelerPortrait?.group.position.y ?? a.bustY,
          z: this.travelerPortrait?.group.position.z ?? a.bustZ,
        },
        earthAging:
          this.earthPortrait?.getAgingState() ?? evaluateTwinAgingState(this.lastAppliedSample.earthAgeYears),
        travelerAging:
          this.travelerPortrait?.getAgingState() ??
          evaluateTwinAgingState(this.lastAppliedSample.travelerAgeYears),
        earthMorphInfluence: this.earthPortrait?.headMesh.morphTargetInfluences?.[0] ?? 0,
        travelerMorphInfluence: this.travelerPortrait?.headMesh.morphTargetInfluences?.[0] ?? 0,
        earthHairColorHex: sampleHairColor(this.earthPortrait),
        travelerHairColorHex: sampleHairColor(this.travelerPortrait),
      },
      renderedLabels: {
        earthTitle: earthStr.title,
        earthAgeText: earthStr.ageText,
        earthProperText: earthStr.properText,
        travelerTitle: travStr.title,
        travelerAgeText: travStr.ageText,
        travelerProperText: travStr.properText,
        comparisonText: this.comparisonFooter?.getLastText() ?? "",
        axisXLabel: "x (ly)",
        axisTLabel: "ct (yr)",
      },
      shipRootWorld: {
        x: this.shipGroup.position.x,
        y: this.shipGroup.position.y,
        z: this.shipGroup.position.z,
      },
      shipYawRad: this.shipGroup.rotation.y,
      shipBoundsWorld: {
        minX: shipBox.min.x,
        maxX: shipBox.max.x,
        minY: shipBox.min.y,
        maxY: shipBox.max.y,
        minZ: shipBox.min.z,
        maxZ: shipBox.max.z,
      },
      minVerticalClearanceToEarth,
      hullToNozzleGapX,
      canopyInsideHullBounds,
      activePulseMeshCount: this.pulseSlots.filter((s) => s.group.visible).length,
      activePulseIds: [...this.activePulseIds],
      activePulseWorldXs: [...this.activePulseWorldXs],
    };
  }

  public getDiagnosticsStats(): TwinDiagnosticsStats {
    return {
      renderCount: this.renderCount,
      state: this.state,
      isRunning: this.isRunning,
      isIntersecting: this.isIntersecting,
      isDocumentVisible: this.isDocumentVisible,
      isReducedMotion: this.isReducedMotion,
      isContextLost: this.isContextLost,
      manualOverrideActive: this.manualTimeOverrideS !== null,
      rendererGeometries: this.renderer?.info.memory.geometries ?? 0,
      rendererTextures: this.renderer?.info.memory.textures ?? 0,
      rendererPrograms: this.renderer?.info.programs?.length ?? 0,
    };
  }

  // ==========================================================================
  // Idempotent Disposal
  // ==========================================================================

  private disposeResourcesOnly(): void {
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.scene.environment = null;

    const unique = new Set(this.disposables);
    for (const d of unique) {
      try {
        d.dispose();
      } catch {
        // Safe idempotent disposal
      }
    }
    this.disposables.length = 0;
    this.opacityMaterials.length = 0;
    this.pulseSlots = [];
    this.minkowskiRaySlots = [];
    this.earthPortrait = null;
    this.travelerPortrait = null;
    this.earthReadout = null;
    this.travelerReadout = null;
    this.comparisonFooter = null;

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
      __modernPhysicsTwinsSim?: ModernPhysicsTwinsScene;
    };
    if (host.__modernPhysicsTwinsSim === this) {
      delete host.__modernPhysicsTwinsSim;
    }
  }
}

export async function initCourseVisual(container: HTMLElement): Promise<CourseVisualScene> {
  const scene = new ModernPhysicsTwinsScene(container);
  await scene.mount();
  return scene;
}

export default initCourseVisual;
