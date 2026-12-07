/**
 * Modern Physics (Theory) — Twin Paradox Special Relativity Visualization
 *
 * Course: modern-physics | فیزیک جدید (Theory)
 * Route: /library.html?course=modern-physics
 *
 * Scientific Model (Normalized Flat-Spacetime Units: t in Earth-frame years,
 * x in light-years, c = 1 ly/yr — adapted from Kenneth S. Krane, Modern Physics,
 * 4th ed., Chapter 2, Section 2.6 "The Twin Paradox"):
 *
 *   - Stationary Earth & distant planet at x = 0 ly and x = 6 ly (Earth inertial frame).
 *   - Traveler spacecraft coasts outbound at +0.6c for t in [0, 10] yr, instantaneously
 *     reverses inertial frame at x = 6 ly, t = 10 yr, and coasts inbound at -0.6c for
 *     t in [10, 20] yr, reuniting at x = 0 ly, t = 20 yr.
 *   - Lorentz factor gamma = 1 / sqrt(1 - 0.6^2) = 1.25 (1/gamma = 0.8).
 *   - Proper times: tau_Earth(t) = t (20 yr at reunion);
 *     tau_Traveler(t) = 0.8 * t (16 yr at reunion). Path-dependent 4-year difference.
 *   - Birthday light signal ledger: Earth emits n = 1..20 signals at t = n yr toward +X
 *     at c = 1 ly/yr. Outbound receives n = 1..4 (f_rec / f_emit = 0.5); inbound receives
 *     n = 5..20 (f_app / f_emit = 2.0), with n = 20 emitted and received at reunion (t = 20).
 *
 * Illustrative conventions explicitly disclosed:
 *   - Planet radii, vertical offsets below the route axis, spacecraft dimensions, and the
 *     brief symbolic 0.50 s attitude yaw blend around turnaround are schematic visual aids.
 *   - The 22-second display loop and departure/reunion editorial holds map to the 20-year
 *     journey deterministically without altering the underlying proper-time physics.
 *   - Flat spacetime special relativity only (no gravity, orbital mechanics, or GR).
 */

import * as THREE from "three";
export { THREE };
import type { CourseVisualScene, CourseVisualState } from "./types.js";

// ============================================================================
// 1. Named Normalized Constants, Anchors, and Display Schedule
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

export interface TwinSceneAnchors {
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
  readonly earthAtmosphereRadius: number;
  readonly destinationCenterX: number;
  readonly destinationCenterY: number;
  readonly destinationCenterZ: number;
  readonly destinationRadius: number;
  readonly destinationAtmosphereRadius: number;
  readonly shipLength: number;
  readonly shipHalfLength: number;
  readonly shipMaxHalfHeight: number;
  readonly clockLeftX: number;
  readonly clockRightX: number;
  readonly clockY: number;
  readonly clockZ: number;
  readonly clockPlaneWidth: number;
  readonly clockPlaneHeight: number;
}

const SOURCE_X = -2.1;
const LY_TO_SCENE = 0.7;
const DESTINATION_X = SOURCE_X + LY_TO_SCENE * DISTANCE_LY; // +2.10
const ROUTE_Y = 0.28;
const ROUTE_Z = 0.0;

export const TWIN_SCENE_ANCHORS: TwinSceneAnchors = Object.freeze({
  sourceX: SOURCE_X,
  destinationX: DESTINATION_X,
  lyToScene: LY_TO_SCENE,
  routeLengthScene: DESTINATION_X - SOURCE_X, // 4.20
  routeY: ROUTE_Y,
  routeZ: ROUTE_Z,
  earthCenterX: SOURCE_X,
  earthCenterY: -0.58,
  earthCenterZ: 0.0,
  earthRadius: 0.58,
  earthAtmosphereRadius: 0.6,
  destinationCenterX: DESTINATION_X,
  destinationCenterY: -0.58,
  destinationCenterZ: 0.0,
  destinationRadius: 0.42,
  destinationAtmosphereRadius: 0.44,
  shipLength: 0.64,
  shipHalfLength: 0.32,
  shipMaxHalfHeight: 0.148,
  clockLeftX: -1.25,
  clockRightX: 1.25,
  clockY: -1.58,
  clockZ: 0.2,
  clockPlaneWidth: 2.04,
  clockPlaneHeight: 0.74,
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
// 2. Pure Physical Model, Birthday Signal Ledger, and Display Sampler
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

export function createBirthdaySignalLedger(): readonly BirthdaySignalEntry[] {
  const c = TWIN_RELATIVITY_CONSTANTS;
  const entries: BirthdaySignalEntry[] = [];

  for (let n = 1; n <= c.birthdaySignalCount; n++) {
    const emitTimeYears = n;
    // Outbound intersection: t - n = 0.6 * t => t = n / 0.4 = 2.5 * n (valid for n = 1..4)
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
      // Inbound intersection: t - n = 0.6 * (20 - t) => t = (n + 12) / 1.6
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

  let emittedCount = 0;
  let receivedCount = 0;
  const activeSignals: ActiveLightSignal[] = [];

  for (const sig of FROZEN_BIRTHDAY_LEDGER) {
    const isEmitted = sig.emitTimeYears <= t + EPS;
    const isReceived = sig.arrivalTimeYears <= t + EPS;
    if (isEmitted) emittedCount += 1;
    if (isReceived) receivedCount += 1;

    // Visible strictly while emit <= t < arrival (n=20 has zero flight duration)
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

  // Optional turnaround announcement check (from B=(6, 10) back toward Earth at c = -1)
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

  // Symbolic yaw around Y: 0 (facing +X) -> -PI (facing -X via front +Z)
  const turnStart = s.turnaroundDisplayS - s.yawBlendHalfWindowS;
  const turnEnd = s.turnaroundDisplayS + s.yawBlendHalfWindowS;
  let shipYawRad = 0.0;
  if (d >= turnEnd) {
    shipYawRad = -Math.PI;
  } else if (d > turnStart) {
    shipYawRad = -Math.PI * smoothstep(turnStart, turnEnd, d);
  }

  // Bounded editorial reception glint envelope centered on ship reference point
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

  // Brief bounded glow on turnaround marker around d = 9.5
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
// 3. Deterministic Procedural Textures (No External Network Requests)
// ============================================================================

function createEarthTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Deep muted ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0.0, "#244d6d");
  oceanGrad.addColorStop(0.2, "#193e5c");
  oceanGrad.addColorStop(0.5, "#173954");
  oceanGrad.addColorStop(0.8, "#193e5c");
  oceanGrad.addColorStop(1.0, "#244d6d");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Helper to draw smooth closed spline continents (non-cartographic illustrative shapes)
  const drawSmoothContinent = (
    pts: ReadonlyArray<readonly [number, number]>,
    fill: string,
    stroke?: string,
  ) => {
    if (pts.length < 3) return;
    ctx.beginPath();
    const n = pts.length;
    const mid0x = ((pts[n - 1][0] + pts[0][0]) * 0.5) * w;
    const mid0y = ((pts[n - 1][1] + pts[0][1]) * 0.5) * h;
    ctx.moveTo(mid0x, mid0y);
    for (let i = 0; i < n; i++) {
      const pCurr = pts[i];
      const pNext = pts[(i + 1) % n];
      const mx = ((pCurr[0] + pNext[0]) * 0.5) * w;
      const my = ((pCurr[1] + pNext[1]) * 0.5) * h;
      ctx.quadraticCurveTo(pCurr[0] * w, pCurr[1] * h, mx, my);
    }
    ctx.closePath();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // Stylized landmass shapes arranged so u ≈ 0.25 (+Z front hemisphere) shows Atlantic, Americas & Afro-Eurasia cleanly
  const shelfColor = "rgba(46, 98, 120, 0.42)";
  const landColor = "#3c6958";
  const highlandColor = "#4b7b63";

  // Americas (left-center of front hemisphere)
  drawSmoothContinent(
    [
      [0.09, 0.19],
      [0.16, 0.18],
      [0.19, 0.26],
      [0.17, 0.36],
      [0.14, 0.43],
      [0.18, 0.49],
      [0.22, 0.57],
      [0.19, 0.7],
      [0.16, 0.79],
      [0.13, 0.69],
      [0.14, 0.55],
      [0.11, 0.44],
      [0.08, 0.33],
    ],
    landColor,
    shelfColor,
  );
  drawSmoothContinent(
    [
      [0.11, 0.23],
      [0.16, 0.24],
      [0.15, 0.35],
      [0.11, 0.32],
    ],
    highlandColor,
  );

  // Greenland accent
  drawSmoothContinent(
    [
      [0.21, 0.12],
      [0.25, 0.11],
      [0.26, 0.17],
      [0.22, 0.18],
    ],
    "#5d857b",
  );

  // Europe + Africa (center of front hemisphere, visible cleanly on +Z)
  drawSmoothContinent(
    [
      [0.27, 0.22],
      [0.36, 0.19],
      [0.39, 0.26],
      [0.35, 0.33],
      [0.28, 0.34],
      [0.26, 0.28],
    ],
    landColor,
    shelfColor,
  );
  drawSmoothContinent(
    [
      [0.27, 0.37],
      [0.36, 0.36],
      [0.41, 0.46],
      [0.38, 0.6],
      [0.34, 0.72],
      [0.3, 0.66],
      [0.29, 0.52],
      [0.25, 0.45],
    ],
    landColor,
    shelfColor,
  );
  drawSmoothContinent(
    [
      [0.3, 0.42],
      [0.36, 0.43],
      [0.35, 0.56],
      [0.31, 0.53],
    ],
    highlandColor,
  );

  // Asia + Australia (extending toward +X / rear hemisphere)
  drawSmoothContinent(
    [
      [0.38, 0.19],
      [0.54, 0.18],
      [0.64, 0.25],
      [0.62, 0.38],
      [0.53, 0.44],
      [0.44, 0.4],
      [0.39, 0.32],
    ],
    landColor,
    shelfColor,
  );
  drawSmoothContinent(
    [
      [0.56, 0.58],
      [0.65, 0.58],
      [0.67, 0.68],
      [0.6, 0.71],
      [0.55, 0.66],
    ],
    highlandColor,
    shelfColor,
  );

  // Subtle translucent atmospheric cloud wisps
  ctx.fillStyle = "rgba(214, 232, 245, 0.08)";
  ctx.beginPath();
  ctx.ellipse(w * 0.24, h * 0.38, 56, 8, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.35, h * 0.62, 48, 7, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.17, h * 0.52, 40, 6, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Restrained polar ice caps
  ctx.fillStyle = "rgba(176, 206, 224, 0.45)";
  ctx.fillRect(0, 0, w, Math.round(h * 0.08));
  ctx.fillRect(0, Math.round(h * 0.91), w, Math.round(h * 0.09));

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

function createDestinationTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const img = ctx.createImageData(w, h);
  const data = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (v - 0.5) * Math.PI;
    const band = Math.sin(lat * 7.0) * 0.5 + Math.cos(lat * 3.0) * 0.3;
    for (let x = 0; x < w; x++) {
      const u = (x / w) * Math.PI * 2.0;
      const mottle =
        Math.sin(u * 2.0 + lat * 4.0) * 0.35 +
        Math.cos(u * 3.0 - lat * 5.0) * 0.25 +
        Math.sin(u * 5.0 + 1.1) * 0.15;
      const tone = clamp(0.52 + band * 0.12 + mottle * 0.11, 0.22, 0.85);
      const idx = (y * w + x) * 4;
      // Warm dusty archive stone / ochre palette
      data[idx] = Math.round(108 + tone * 88);
      data[idx + 1] = Math.round(92 + tone * 72);
      data[idx + 2] = Math.round(70 + tone * 52);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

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

function createAtmosphereMaterial(
  colorHex: number,
  maxAlpha: number,
  power: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uMaxAlpha: { value: maxAlpha },
      uPower: { value: power },
      uOpacity: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uMaxAlpha;
      uniform float uPower;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewPos)), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, uPower);
        gl_FragColor = vec4(uColor, rim * uMaxAlpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

// ============================================================================
// 4. Scoped Clock Readout Plane Helper (No Per-Frame Allocation)
// ============================================================================

interface ClockReadoutController {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly texture: THREE.CanvasTexture;
  update(
    years: number,
    progressRatio: number,
    opacity: number,
    extraNote: string,
    force?: boolean,
  ): void;
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

function toPersianDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

function createClockReadout(
  name: string,
  titleFa: string,
  accentHex: string,
  accentGlowRgba: string,
  trackDisposable: <T extends { dispose: () => void }>(res: T) => T,
): ClockReadoutController {
  const widthPx = 560;
  const heightPx = 212;
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d")!;

  const texture = trackDisposable(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const geometry = trackDisposable(
    new THREE.PlaneGeometry(
      TWIN_SCENE_ANCHORS.clockPlaneWidth,
      TWIN_SCENE_ANCHORS.clockPlaneHeight,
    ),
  );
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

  let lastValueKey = "";

  const draw = (years: number, progressRatio: number, extraNote: string) => {
    ctx.clearRect(0, 0, widthPx, heightPx);

    const cx = widthPx * 0.5;
    // Title row (Persian label, clean Vazirmatn)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.font = "600 32px Vazirmatn, Tahoma, sans-serif";
    ctx.fillStyle = accentHex;
    ctx.fillText(titleFa, cx, 32);

    // Subtle hairline separator & progress fill (unboxed, observatory instrument style)
    const barW = 320;
    const barX = cx - barW * 0.5;
    const barY = 60;
    ctx.fillStyle = "rgba(180, 206, 232, 0.16)";
    ctx.fillRect(barX, barY, barW, 3);
    ctx.fillStyle = accentHex;
    ctx.fillRect(barX, barY, Math.round(barW * clamp(progressRatio, 0, 1)), 3);

    // Subtle tiny tick marks at bar ends
    ctx.fillStyle = "rgba(180, 206, 232, 0.35)";
    ctx.fillRect(barX, barY - 3, 2, 9);
    ctx.fillRect(barX + barW - 2, barY - 3, 2, 9);

    // Main tabular elapsed-time readout (explicit LTR)
    ctx.direction = "ltr";
    const valueStr = `${years.toFixed(1)} y`;
    ctx.font = '700 72px Consolas, "SF Mono", ui-monospace, monospace';
    ctx.shadowColor = accentGlowRgba;
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f2f5fa";
    ctx.fillText(valueStr, cx, 122);
    ctx.shadowBlur = 0;

    // Quiet pure-Persian status / difference note (RTL isolated)
    if (extraNote) {
      ctx.direction = "rtl";
      ctx.font = "500 25px Vazirmatn, Tahoma, sans-serif";
      ctx.fillStyle = "#b4c3d4";
      ctx.fillText(extraNote, cx, 182);
    }
  };

  return {
    mesh,
    material,
    texture,
    update(years, progressRatio, opacity, extraNote, force = false) {
      material.opacity = opacity;
      const quantizedProgress = Math.round(clamp(progressRatio, 0, 1) * 160);
      const formatted = years.toFixed(1);
      const key = `${formatted}|${quantizedProgress}|${extraNote}`;
      if (force || key !== lastValueKey) {
        lastValueKey = key;
        draw(Number(formatted), progressRatio, extraNote);
        texture.needsUpdate = true;
      }
    },
  };
}

// ============================================================================
// 5. Diagnostics & Public Scene Contract
// ============================================================================

export interface TwinLandmarkNDC {
  readonly ndcX: number;
  readonly ndcY: number;
  readonly ndcZ: number;
  readonly inFront: boolean;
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
  readonly ndcBounds: {
    minNdcX: number;
    maxNdcX: number;
    minNdcY: number;
    maxNdcY: number;
  };
  readonly landmarks: Record<string, TwinLandmarkNDC>;
}

export interface TwinGeometryDiagnostics {
  readonly earthStationWorld: { x: number; y: number; z: number };
  readonly destinationStationWorld: { x: number; y: number; z: number };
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
  readonly earthBoundsWorld: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  readonly destinationBoundsWorld: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  readonly minVerticalClearanceToPlanets: number;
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

// ============================================================================
// 6. Main Scoped Scene Class: ModernPhysicsTwinsScene
// ============================================================================

export class ModernPhysicsTwinsScene implements CourseVisualScene {
  private readonly container: HTMLElement;
  private readonly scene = new THREE.Scene();
  private readonly rootGroup = new THREE.Group();
  private readonly lightingGroup = new THREE.Group();
  private readonly planetsGroup = new THREE.Group();
  private readonly routeGroup = new THREE.Group();
  private readonly shipGroup = new THREE.Group();
  private readonly pulsesGroup = new THREE.Group();
  private readonly clocksGroup = new THREE.Group();

  private camera = new THREE.OrthographicCamera(-3.2, 3.2, 1.8, -1.8, 0.5, 30.0);
  private readonly cameraTarget = new THREE.Vector3();
  private renderer: THREE.WebGLRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly opacityMaterials: Array<{ mat: THREE.Material; baseOpacity: number }> = [];

  private earthMesh: THREE.Mesh | null = null;
  private earthAtmoMat: THREE.ShaderMaterial | null = null;
  private destMesh: THREE.Mesh | null = null;
  private destAtmoMat: THREE.ShaderMaterial | null = null;
  private turnMarkerRingMat: THREE.MeshBasicMaterial | null = null;

  private shipHullMesh: THREE.Mesh | null = null;
  private shipNozzleMesh: THREE.Mesh | null = null;
  private shipCanopyMesh: THREE.Mesh | null = null;
  private shipEngineGlowMat: THREE.MeshBasicMaterial | null = null;
  private receptionRingMesh: THREE.Mesh | null = null;
  private receptionRingMat: THREE.MeshBasicMaterial | null = null;

  private pulseSlots: PulseSlot[] = [];
  private clockEarth: ClockReadoutController | null = null;
  private clockTraveler: ClockReadoutController | null = null;
  private routeLabelTex: THREE.CanvasTexture | null = null;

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
      this.planetsGroup,
      this.routeGroup,
      this.shipGroup,
      this.pulsesGroup,
      this.clocksGroup,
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
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.setClearColor(0x000000, 0);
    } catch {
      this.cleanupFailedMount();
      return;
    }

    try {
      this.buildEnvironment();
      this.setupLighting();
      this.buildPlanetsAndStations();
      this.buildRouteAndGuides();
      this.buildSpacecraft();
      this.buildPulsePool();
      this.buildClockReadouts();

      this.isDocumentVisible = typeof document === "undefined" || !document.hidden;
      this.isReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const initialDisplayS = this.isReducedMotion
        ? TWIN_DISPLAY_SCHEDULE.reducedMotionDisplayS
        : TWIN_DISPLAY_SCHEDULE.initialMountDisplayS;
      this.accumulatedDisplayTimeS = initialDisplayS;

      this.computeSweptBounds();
      this.applySample(sampleTwinCycle(initialDisplayS));

      this.setupEventListeners();
      this.handleResize();

      // Redraw labels once local fonts finish loading so Vazirmatn glyphs are crisp
      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (this.isDisposed) return;
          this.clockEarth?.update(
            this.lastAppliedSample.earthElapsedYears,
            this.lastAppliedSample.earthElapsedYears /
              TWIN_RELATIVITY_CONSTANTS.reunionEarthYears,
            this.lastAppliedSample.opacity,
            this.buildEarthExtraNote(this.lastAppliedSample),
            true,
          );
          this.clockTraveler?.update(
            this.lastAppliedSample.travelerElapsedYears,
            this.lastAppliedSample.travelerElapsedYears /
              TWIN_RELATIVITY_CONSTANTS.travelerTotalYears,
            this.lastAppliedSample.opacity,
            this.buildTravelerExtraNote(this.lastAppliedSample),
            true,
          );
          this.render();
        });
      }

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
  // Lighting & Lightweight Procedural Environment
  // ==========================================================================

  private buildEnvironment(): void {
    if (!this.renderer) return;
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b1019);

    const panelGeo = new THREE.PlaneGeometry(10, 6);
    const topMat = new THREE.MeshBasicMaterial({ color: 0x2f3c4e, side: THREE.DoubleSide });
    const topPanel = new THREE.Mesh(panelGeo, topMat);
    topPanel.position.set(0, 6, 2);
    topPanel.rotation.x = Math.PI * 0.42;
    envScene.add(topPanel);

    const sideMat = new THREE.MeshBasicMaterial({ color: 0x263547, side: THREE.DoubleSide });
    const leftPanel = new THREE.Mesh(panelGeo, sideMat);
    leftPanel.position.set(-7, 2, 3);
    leftPanel.rotation.y = Math.PI * 0.35;
    envScene.add(leftPanel);

    const warmMat = new THREE.MeshBasicMaterial({ color: 0x3b332a, side: THREE.DoubleSide });
    const warmPanel = new THREE.Mesh(panelGeo, warmMat);
    warmPanel.position.set(6, -1.5, 4);
    warmPanel.rotation.y = -Math.PI * 0.35;
    envScene.add(warmPanel);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.04);
    this.envRenderTarget = rt;
    this.scene.environment = rt.texture;

    panelGeo.dispose();
    topMat.dispose();
    sideMat.dispose();
    warmMat.dispose();
    pmrem.dispose();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x283548, 0.95);
    this.lightingGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(0xc2d5e8, 0x162030, 0.95);
    this.lightingGroup.add(hemi);

    // Broad neutral key from upper-left/front
    const keyLight = new THREE.DirectionalLight(0xf4f8fc, 2.35);
    keyLight.position.set(-3.2, 4.4, 5.2);
    this.lightingGroup.add(keyLight);

    // Soft neutral fill so dark sides of planets stay legible on dark canvas
    const fillLight = new THREE.DirectionalLight(0x9fb8d0, 0.95);
    fillLight.position.set(3.8, -1.2, 4.2);
    this.lightingGroup.add(fillLight);

    // Subtle cool rim separating silver hull and limbs from dark background
    const rimLight = new THREE.DirectionalLight(0x7fd4ea, 0.78);
    rimLight.position.set(0.6, 3.2, -4.5);
    this.lightingGroup.add(rimLight);
  }

  // ==========================================================================
  // Planets, Station Anchors, and Fine Coordinate Route
  // ==========================================================================

  private buildPlanetsAndStations(): void {
    const a = TWIN_SCENE_ANCHORS;
    const isNarrow =
      typeof window !== "undefined" && window.innerWidth < 700;
    const segW = isNarrow ? 32 : 48;
    const segH = isNarrow ? 24 : 32;

    // Earth globe
    const earthTex = this.trackDisposable(createEarthTexture());
    const earthGeo = this.trackDisposable(new THREE.SphereGeometry(a.earthRadius, segW, segH));
    const earthMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.72,
        metalness: 0.05,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(earthMat, 1.0);
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.name = "earthGlobe";
    earthMesh.position.set(a.earthCenterX, a.earthCenterY, a.earthCenterZ);
    this.earthMesh = earthMesh;
    this.planetsGroup.add(earthMesh);

    // Restrained Earth atmosphere rim
    const earthAtmoGeo = this.trackDisposable(
      new THREE.SphereGeometry(a.earthAtmosphereRadius, segW, segH),
    );
    const earthAtmoMat = this.trackDisposable(createAtmosphereMaterial(0x6bc4e8, 0.25, 3.2));
    this.earthAtmoMat = earthAtmoMat;
    const earthAtmo = new THREE.Mesh(earthAtmoGeo, earthAtmoMat);
    earthAtmo.name = "earthAtmosphere";
    earthAtmo.position.copy(earthMesh.position);
    earthAtmo.renderOrder = 2;
    this.planetsGroup.add(earthAtmo);

    // Distant unnamed world
    const destTex = this.trackDisposable(createDestinationTexture());
    const destGeo = this.trackDisposable(
      new THREE.SphereGeometry(a.destinationRadius, segW, segH),
    );
    const destMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: destTex,
        roughness: 0.82,
        metalness: 0.04,
        transparent: true,
        opacity: 1.0,
      }),
    );
    this.trackOpacity(destMat, 1.0);
    const destMesh = new THREE.Mesh(destGeo, destMat);
    destMesh.name = "destinationPlanet";
    destMesh.position.set(a.destinationCenterX, a.destinationCenterY, a.destinationCenterZ);
    this.destMesh = destMesh;
    this.planetsGroup.add(destMesh);

    // Subtle warm dusty haze rim on distant world
    const destAtmoGeo = this.trackDisposable(
      new THREE.SphereGeometry(a.destinationAtmosphereRadius, segW, segH),
    );
    const destAtmoMat = this.trackDisposable(createAtmosphereMaterial(0xc8bea8, 0.16, 3.4));
    this.destAtmoMat = destAtmoMat;
    const destAtmo = new THREE.Mesh(destAtmoGeo, destAtmoMat);
    destAtmo.name = "destinationAtmosphere";
    destAtmo.position.copy(destMesh.position);
    destAtmo.renderOrder = 2;
    this.planetsGroup.add(destAtmo);

    // Fine vertical schematic leaders from planet rim up to route station anchors
    const leaderMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x5c7890,
        transparent: true,
        opacity: 0.48,
        toneMapped: false,
      }),
    );
    this.trackOpacity(leaderMat, 0.48);

    const earthTopY = a.earthCenterY + a.earthAtmosphereRadius; // +0.02
    const earthLeaderLen = a.routeY - earthTopY; // 0.26
    const earthLeaderGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.0045, 0.0045, earthLeaderLen, 8),
    );
    const earthLeader = new THREE.Mesh(earthLeaderGeo, leaderMat);
    earthLeader.name = "earthStationLeader";
    earthLeader.position.set(a.sourceX, earthTopY + earthLeaderLen * 0.5, a.routeZ);
    this.planetsGroup.add(earthLeader);

    const destTopY = a.destinationCenterY + a.destinationAtmosphereRadius; // -0.14
    const destLeaderLen = a.routeY - destTopY; // 0.42
    const destLeaderGeo = this.trackDisposable(
      new THREE.CylinderGeometry(0.0045, 0.0045, destLeaderLen, 8),
    );
    const destLeader = new THREE.Mesh(destLeaderGeo, leaderMat);
    destLeader.name = "destinationStationLeader";
    destLeader.position.set(a.destinationX, destTopY + destLeaderLen * 0.5, a.routeZ);
    this.planetsGroup.add(destLeader);

    // Station ring & pin markers centered strictly at EarthEvent and TurnEvent
    const earthRingGeo = this.trackDisposable(new THREE.RingGeometry(0.044, 0.058, 32));
    const earthRingMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x56d8f5,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trackOpacity(earthRingMat, 0.85);
    const earthStation = new THREE.Mesh(earthRingGeo, earthRingMat);
    earthStation.name = "earthStationAnchor";
    earthStation.position.set(a.sourceX, a.routeY, a.routeZ);
    this.planetsGroup.add(earthStation);

    const turnRingGeo = this.trackDisposable(new THREE.RingGeometry(0.044, 0.058, 32));
    const turnRingMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0xc8bea8,
        transparent: true,
        opacity: 0.82,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trackOpacity(turnRingMat, 0.82);
    this.turnMarkerRingMat = turnRingMat;
    const turnStation = new THREE.Mesh(turnRingGeo, turnRingMat);
    turnStation.name = "turnStationAnchor";
    turnStation.position.set(a.destinationX, a.routeY, a.routeZ);
    this.planetsGroup.add(turnStation);
  }

  private buildRouteAndGuides(): void {
    const a = TWIN_SCENE_ANCHORS;
    const c = TWIN_RELATIVITY_CONSTANTS;

    // Fine spatial coordinate route axis
    const routeGeo = this.trackDisposable(new THREE.PlaneGeometry(a.routeLengthScene, 0.014));
    const routeMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x6ba7c4,
        transparent: true,
        opacity: 0.45,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trackOpacity(routeMat, 0.45);
    const routeLine = new THREE.Mesh(routeGeo, routeMat);
    routeLine.name = "spatialRouteAxis";
    routeLine.position.set(0.5 * (a.sourceX + a.destinationX), a.routeY, a.routeZ - 0.01);
    this.routeGroup.add(routeLine);

    // Sparse light-year tick marks along 0..6 ly
    const tickGeo = this.trackDisposable(new THREE.PlaneGeometry(0.01, 0.055));
    const tickMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x8db4cc,
        transparent: true,
        opacity: 0.42,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trackOpacity(tickMat, 0.42);
    for (let ly = 1; ly < c.distanceLy; ly++) {
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.name = `routeTick_${ly}ly`;
      tick.position.set(mapLightYearsToScene(ly), a.routeY, a.routeZ - 0.01);
      this.routeGroup.add(tick);
    }

    // Quiet route annotation plane above route (6 ly · v = 0.6c)
    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 512;
    labelCanvas.height = 64;
    const lCtx = labelCanvas.getContext("2d")!;
    lCtx.clearRect(0, 0, 512, 64);
    lCtx.font = '600 30px Consolas, "SF Mono", ui-monospace, monospace';
    lCtx.textAlign = "center";
    lCtx.textBaseline = "middle";
    lCtx.fillStyle = "rgba(184, 202, 222, 0.9)";
    lCtx.fillText("6 ly  ·  v = 0.6c", 256, 32);

    const tex = this.trackDisposable(new THREE.CanvasTexture(labelCanvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.routeLabelTex = tex;

    const labelGeo = this.trackDisposable(new THREE.PlaneGeometry(1.92, 0.24));
    const labelMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    this.trackOpacity(labelMat, 0.9);
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.name = "routeScaleAnnotation";
    labelMesh.position.set(0.0, a.routeY + 0.36, 0.0);
    this.routeGroup.add(labelMesh);
  }

  // ==========================================================================
  // Spacecraft (Horizontal Research Craft, +X Forward, Root at Event Center)
  // ==========================================================================

  private buildSpacecraft(): void {
    const a = TWIN_SCENE_ANCHORS;
    this.shipGroup.name = "travelerSpacecraftRoot";
    this.shipGroup.position.set(a.sourceX, a.routeY, a.routeZ);

    // 1. Continuous satin-aluminum fuselage lathe (y in [-0.265, +0.32], rotated to +X)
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
    const hullGeo = this.trackDisposable(new THREE.LatheGeometry(hullProfile, 36));
    hullGeo.rotateZ(-Math.PI / 2); // Map Lathe +Y to local +X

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

    // 2. Integrated graphite aft nozzle with real recessed inner cavity (overlaps hull at -0.245..-0.265)
    const nozzleProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.275), // Inner cavity floor
      new THREE.Vector2(0.042, -0.275),
      new THREE.Vector2(0.06, -0.32), // Inner lip
      new THREE.Vector2(0.072, -0.32), // Outer bell lip
      new THREE.Vector2(0.06, -0.275),
      new THREE.Vector2(0.082, -0.262),
      new THREE.Vector2(0.092, -0.245),
      new THREE.Vector2(0.0, -0.245),
    ];
    const nozzleGeo = this.trackDisposable(new THREE.LatheGeometry(nozzleProfile, 32));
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

    // Recessed dark cavity backing + tiny low-intensity thruster core inside nozzle
    const cavityCoreGeo = this.trackDisposable(new THREE.CircleGeometry(0.038, 20));
    cavityCoreGeo.rotateY(-Math.PI / 2);
    const cavityCoreMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: 0x070b12,
        transparent: true,
        opacity: 1.0,
        toneMapped: false,
      }),
    );
    this.trackOpacity(cavityCoreMat, 1.0);
    const cavityDisk = new THREE.Mesh(cavityCoreGeo, cavityCoreMat);
    cavityDisk.name = "shipNozzleCavity";
    cavityDisk.position.set(-0.28, 0.0, 0.0);
    this.shipGroup.add(cavityDisk);

    const engineCoreGeo = this.trackDisposable(new THREE.SphereGeometry(0.024, 14, 10));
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
    engineCore.scale.set(1.2, 0.85, 0.85);
    engineCore.position.set(-0.292, 0.0, 0.0);
    this.shipGroup.add(engineCore);

    // 3. Recessed dorsal canopy viewport seated inside upper hull envelope (y <= 0.142)
    const canopyFrameGeo = this.trackDisposable(new THREE.SphereGeometry(0.068, 24, 16));
    canopyFrameGeo.scale(1.55, 0.58, 0.82);
    const canopyFrame = new THREE.Mesh(canopyFrameGeo, graphiteMat);
    canopyFrame.name = "shipCanopyFrame";
    canopyFrame.position.set(0.088, 0.095, 0.0);
    canopyFrame.rotation.z = -0.14;
    this.shipGroup.add(canopyFrame);

    const glassGeo = this.trackDisposable(new THREE.SphereGeometry(0.06, 24, 16));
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

    // 4. Restrained aft dorsal spine + twin lateral stabilizer fins (firmly rooted inside hull)
    const spineGeo = this.trackDisposable(new THREE.BoxGeometry(0.15, 0.045, 0.016));
    const spineMesh = new THREE.Mesh(spineGeo, graphiteMat);
    spineMesh.name = "shipDorsalSpine";
    spineMesh.position.set(-0.135, 0.118, 0.0);
    spineMesh.rotation.z = 0.08;
    this.shipGroup.add(spineMesh);

    const finGeo = this.trackDisposable(new THREE.BoxGeometry(0.16, 0.014, 0.068));
    const finPort = new THREE.Mesh(finGeo, graphiteMat);
    finPort.name = "shipFinPort";
    finPort.position.set(-0.13, 0.0, 0.114);
    finPort.rotation.y = 0.18;
    const finStarboard = new THREE.Mesh(finGeo, graphiteMat);
    finStarboard.name = "shipFinStarboard";
    finStarboard.position.set(-0.13, 0.0, -0.114);
    finStarboard.rotation.y = -0.18;
    this.shipGroup.add(finPort, finStarboard);

    // Subtle machined bulkhead seam collar between forward nose cone and main hull (no luminous strip)
    const seamGeo = this.trackDisposable(new THREE.TorusGeometry(0.112, 0.0045, 10, 32));
    seamGeo.rotateY(Math.PI / 2);
    const seamRing = new THREE.Mesh(seamGeo, graphiteMat);
    seamRing.name = "shipNoseSeam";
    seamRing.position.set(0.165, 0.0, 0.0);
    this.shipGroup.add(seamRing);

    // 5. Bounded editorial reception glint ring centered at ship reference point
    const ringGeo = this.trackDisposable(new THREE.RingGeometry(0.08, 0.105, 32));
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

  // ==========================================================================
  // 20-Slot Reusable Birthday Light Signal Pool
  // ==========================================================================

  private buildPulsePool(): void {
    const c = TWIN_RELATIVITY_CONSTANTS;
    const dotGeo = this.trackDisposable(new THREE.SphereGeometry(0.032, 12, 10));
    const trailGeo = this.trackDisposable(new THREE.PlaneGeometry(1.0, 0.022));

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
      dot.name = `birthdayPulseDot_${i + 1}`;
      dot.position.set(0.0, 0.0, 0.04);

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
      trail.name = `birthdayPulseTrail_${i + 1}`;
      trail.position.set(-0.5, 0.0, 0.035);

      group.add(trail, dot);
      this.pulsesGroup.add(group);
      this.pulseSlots.push({ group, dot, dotMat, trail, trailMat });
    }
  }

  // ==========================================================================
  // Elapsed-Time Readout Planes
  // ==========================================================================

  private buildClockReadouts(): void {
    const a = TWIN_SCENE_ANCHORS;
    this.clockEarth = createClockReadout(
      "clockEarthPlane",
      "زمین",
      "#56d8f5",
      "rgba(86, 216, 245, 0.35)",
      (r) => this.trackDisposable(r),
    );
    this.clockEarth.mesh.position.set(a.clockLeftX, a.clockY, a.clockZ);
    this.clocksGroup.add(this.clockEarth.mesh);

    this.clockTraveler = createClockReadout(
      "clockTravelerPlane",
      "مسافر",
      "#b3a9ff",
      "rgba(179, 169, 255, 0.35)",
      (r) => this.trackDisposable(r),
    );
    this.clockTraveler.mesh.position.set(a.clockRightX, a.clockY, a.clockZ);
    this.clocksGroup.add(this.clockTraveler.mesh);
  }

  // ==========================================================================
  // Apply Sample to Scene (Zero Per-Frame Allocations)
  // ==========================================================================

  private buildEarthExtraNote(sample: TwinCycleSample): string {
    if (sample.isReunionEvent || sample.phase === "fade-out") {
      return `پیام‌ها: ${toPersianDigits(sample.receivedCount)} از ${toPersianDigits(20)}`;
    }
    return `ارسال: ${toPersianDigits(sample.emittedCount)} از ${toPersianDigits(20)}`;
  }

  private buildTravelerExtraNote(sample: TwinCycleSample): string {
    if (sample.isReunionEvent || sample.phase === "fade-out") {
      return "اختلاف: ۴ سال";
    }
    return `دریافت: ${toPersianDigits(sample.receivedCount)} از ${toPersianDigits(20)}`;
  }

  private applySample(sample: TwinCycleSample): void {
    this.lastAppliedSample = sample;
    const a = TWIN_SCENE_ANCHORS;

    // 1. Opacity across all scene elements (editorial fade-in / fade-out only)
    for (const entry of this.opacityMaterials) {
      entry.mat.opacity = entry.baseOpacity * sample.opacity;
    }
    if (this.earthAtmoMat) this.earthAtmoMat.uniforms.uOpacity.value = sample.opacity;
    if (this.destAtmoMat) this.destAtmoMat.uniforms.uOpacity.value = sample.opacity;

    // 2. Ship exact worldline position (center reference point at routeY) + symbolic yaw
    this.shipGroup.position.set(sample.sceneX, a.routeY, a.routeZ);
    this.shipGroup.rotation.set(0.0, sample.shipYawRad, 0.0);

    // Subtle restrained thruster accent only during cruise (0 at departure/reunion holds)
    if (this.shipEngineGlowMat) {
      const cruising = sample.phase === "outbound" || sample.phase === "inbound" || sample.phase === "turnaround";
      this.shipEngineGlowMat.opacity = cruising ? 0.72 * sample.opacity : 0.0;
    }

    // Turnaround marker gentle highlight around d = 9.5
    if (this.turnMarkerRingMat) {
      this.turnMarkerRingMat.opacity = (0.82 + 0.18 * sample.turnaroundMarkerGlow) * sample.opacity;
    }

    // Bounded reception glint centered on ship reference point
    if (this.receptionRingMesh && this.receptionRingMat) {
      if (sample.receptionGlint > 0.01 && sample.opacity > 0.02) {
        this.receptionRingMesh.visible = true;
        const s = 1.0 + (1.0 - sample.receptionGlint) * 0.55;
        this.receptionRingMesh.scale.set(s, s, 1.0);
        this.receptionRingMat.opacity = 0.62 * sample.receptionGlint * sample.opacity;
      } else {
        this.receptionRingMesh.visible = false;
        this.receptionRingMat.opacity = 0.0;
      }
    }

    // 3. 20-slot causal light signal pool
    this.activePulseIds = [];
    this.activePulseWorldXs = [];
    for (let i = 0; i < this.pulseSlots.length; i++) {
      const slot = this.pulseSlots[i];
      const sig = sample.activeSignals[i];
      if (!sig) {
        slot.group.visible = false;
        continue;
      }

      slot.group.visible = true;
      slot.group.position.set(sig.sceneX, a.routeY, a.routeZ);

      // Clamp trail behind pulse so it never extends left of EarthEvent (sourceX)
      const traveledScene = Math.max(0.0, sig.sceneX - a.sourceX);
      const trailLen = Math.min(0.22, traveledScene);
      if (trailLen > 0.004) {
        slot.trail.visible = true;
        slot.trail.scale.set(trailLen, 1.0, 1.0);
        slot.trail.position.set(-trailLen * 0.5, 0.0, 0.035);
      } else {
        slot.trail.visible = false;
      }

      slot.dotMat.opacity = 0.95 * sample.opacity;
      slot.trailMat.opacity = 0.52 * sample.opacity;

      this.activePulseIds.push(sig.id);
      this.activePulseWorldXs.push(sig.sceneX);
    }

    // 4. Elapsed-time readouts (from exact same sample)
    this.clockEarth?.update(
      sample.earthElapsedYears,
      sample.earthElapsedYears / TWIN_RELATIVITY_CONSTANTS.reunionEarthYears,
      sample.opacity,
      this.buildEarthExtraNote(sample),
    );
    this.clockTraveler?.update(
      sample.travelerElapsedYears,
      sample.travelerElapsedYears / TWIN_RELATIVITY_CONSTANTS.travelerTotalYears,
      sample.opacity,
      this.buildTravelerExtraNote(sample),
    );
  }

  // ==========================================================================
  // Swept Bounds & Fixed Frontal Orthographic Camera Fitting
  // ==========================================================================

  private computeSweptBounds(): void {
    const a = TWIN_SCENE_ANCHORS;
    const box = new THREE.Box3();

    this.rootGroup.updateMatrixWorld(true);
    const staticGroups = [this.planetsGroup, this.routeGroup, this.clocksGroup];
    for (const grp of staticGroups) {
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          box.expandByObject(obj);
        }
      });
    }

    // Sweep ship across extreme stations & turnaround yaw angles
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
    this.shipGroup.updateMatrixWorld(true);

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
      azimRad = THREE.MathUtils.degToRad(32);
      elevRad = THREE.MathUtils.degToRad(18);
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

    // Modest 8%–11% margins; on mobile preserve full containment with generous width
    const fillX = this.currentLayoutMode === "mobile" ? 0.92 : 0.88;
    const fillY = this.currentLayoutMode === "mobile" ? 0.85 : 0.84;

    const halfHeight = Math.max(projH / (2.0 * fillY), projW / (2.0 * aspect * fillX));
    const halfWidth = halfHeight * aspect;

    // On mobile portrait, shift the target upward within the vertical slack so the
    // elapsed-time clocks sit cleanly in the exposed band below the CTA without clipping.
    if (this.currentLayoutMode === "mobile" && this.debugCameraView === "front") {
      const verticalSlack = Math.max(0.0, halfHeight * 0.94 - projH * 0.5);
      const mobileShiftY = Math.min(1.34, verticalSlack * 0.92);
      this.cameraTarget.addScaledVector(camUp, mobileShiftY);
    }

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
    this.currentLayoutMode = resolveTwinLayoutMode(windowWidth);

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

    const a = TWIN_SCENE_ANCHORS;
    const landmarks: Record<string, TwinLandmarkNDC> = {
      earthStation: project(new THREE.Vector3(a.sourceX, a.routeY, a.routeZ)),
      turnStation: project(new THREE.Vector3(a.destinationX, a.routeY, a.routeZ)),
      shipRoot: project(this.shipGroup.position.clone()),
      earthBottom: project(
        new THREE.Vector3(a.earthCenterX, a.earthCenterY - a.earthAtmosphereRadius, 0),
      ),
      clockEarthCenter: project(new THREE.Vector3(a.clockLeftX, a.clockY, a.clockZ)),
      clockTravelerCenter: project(new THREE.Vector3(a.clockRightX, a.clockY, a.clockZ)),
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
      landmarks,
    };
  }

  public getGeometryDiagnostics(): TwinGeometryDiagnostics {
    this.rootGroup.updateMatrixWorld(true);
    const a = TWIN_SCENE_ANCHORS;

    const shipBox = new THREE.Box3();
    this.shipGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name !== "shipReceptionGlint") {
        shipBox.expandByObject(obj);
      }
    });

    const earthBox = new THREE.Box3();
    if (this.earthMesh) earthBox.setFromObject(this.earthMesh);

    const destBox = new THREE.Box3();
    if (this.destMesh) destBox.setFromObject(this.destMesh);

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

    const clearEarth = shipBox.min.y - (a.earthCenterY + a.earthAtmosphereRadius);
    const clearDest = shipBox.min.y - (a.destinationCenterY + a.destinationAtmosphereRadius);

    return {
      earthStationWorld: eventAnchor(0),
      destinationStationWorld: eventAnchor(TWIN_RELATIVITY_CONSTANTS.distanceLy),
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
      earthBoundsWorld: {
        minX: earthBox.min.x,
        maxX: earthBox.max.x,
        minY: earthBox.min.y,
        maxY: earthBox.max.y,
        minZ: earthBox.min.z,
        maxZ: earthBox.max.z,
      },
      destinationBoundsWorld: {
        minX: destBox.min.x,
        maxX: destBox.max.x,
        minY: destBox.min.y,
        maxY: destBox.max.y,
        minZ: destBox.min.z,
        maxZ: destBox.max.z,
      },
      minVerticalClearanceToPlanets: Math.min(clearEarth, clearDest),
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
    this.clockEarth = null;
    this.clockTraveler = null;
    this.routeLabelTex = null;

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
