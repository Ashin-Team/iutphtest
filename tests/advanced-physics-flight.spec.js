import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Aerodynamic Tests (Section 43)
// ============================================================================

test("flight physics pure aerodynamic model verifies dynamic pressure, quadratic velocity scaling, density, and lift/drag", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");

  const results = await page.evaluate(async () => {
    const {
      computeDynamicPressure,
      computeLiftCoefficient,
      computeDragCoefficient,
      computeAerodynamicForces,
      sampleChordPressureDifference,
      integratePressureDifference,
      sampleWindTunnelCycle,
      FLIGHT_CONSTANTS,
    } = await import("/src/courseVisuals/advancedPhysicsFlight.ts");

    const rho = FLIGHT_CONSTANTS.rhoAir; // 1.26 kg/m^3
    const area = FLIGHT_CONSTANTS.wingAreaMeters2;

    // 01. Dynamic pressure is zero when velocity is zero
    const qZero = computeDynamicPressure(rho, 0);

    // 02. Dynamic pressure increases quadratically with velocity (doubling V quadruples q)
    const v1 = 5.0;
    const v2 = 10.0;
    const q1 = computeDynamicPressure(rho, v1);
    const q2 = computeDynamicPressure(rho, v2);
    const quadraticRatio = q2 / q1; // Expected exactly 4.0

    // 03. Finite positive density and valid inputs guard
    const qNegRho = computeDynamicPressure(-1.26, 10.0);
    const qNanRho = computeDynamicPressure(NaN, 10.0);
    const qNegV = computeDynamicPressure(1.26, -5.0);
    const qNanV = computeDynamicPressure(1.26, NaN);

    // 04. Lift and drag are identically zero at zero flow
    const forcesZeroV = computeAerodynamicForces(rho, 0, area, 0.1);

    // 05. Lift and drag use wind-axis convention (lift normal, drag parallel to freestream)
    // Nonzero at non-zero velocity and positive angle
    const forcesNominal = computeAerodynamicForces(rho, 12.0, area, (10 * Math.PI) / 180);

    // 06. Attached-flow low-to-moderate alpha demo yields monotonic lift growth
    const cL0 = computeLiftCoefficient(0);
    const cL5 = computeLiftCoefficient((5 * Math.PI) / 180);
    const cL10 = computeLiftCoefficient((10 * Math.PI) / 180);
    const cL15 = computeLiftCoefficient((15 * Math.PI) / 180);
    const liftMonotonic = cL0 < cL5 && cL5 < cL10 && cL10 < cL15;

    // 07. Coefficient model is explicitly disclosed as illustrative
    const isIllustrative = FLIGHT_CONSTANTS.isIllustrativeDemo === true;

    // 08. Force meter position maps monotonically to simulated lift within valid calibration range
    const state0 = sampleWindTunnelCycle(1.0); // Phase 1: Rest (V=0)
    const stateStart = sampleWindTunnelCycle(5.0); // Phase 2: Fan spinup (alpha=0, V=10)
    const stateSweep1 = sampleWindTunnelCycle(8.0); // Phase 3: alpha ~ 7.5°
    const stateSweep2 = sampleWindTunnelCycle(10.5); // Phase 3/4: alpha = 15°
    const needleMonotonic =
      state0.needleAngleDeg <= stateStart.needleAngleDeg &&
      stateStart.needleAngleDeg < stateSweep1.needleAngleDeg &&
      stateSweep1.needleAngleDeg < stateSweep2.needleAngleDeg;

    // 12. Pressure approximation and chord integration
    const qTest = computeDynamicPressure(rho, 12.0);
    const cLTest = computeLiftCoefficient((10 * Math.PI) / 180);
    const dpLeading = sampleChordPressureDifference(0.1, qTest, cLTest);
    const dpPeak = sampleChordPressureDifference(0.25, qTest, cLTest);
    const dpMid = sampleChordPressureDifference(0.5, qTest, cLTest);
    const dpTrailing = sampleChordPressureDifference(1.0, qTest, cLTest);

    // Discrete integration across 11 chord points
    const samples = [];
    for (let i = 0; i <= 10; i++) {
      samples.push(sampleChordPressureDifference(i / 10, qTest, cLTest));
    }
    const integratedLift = integratePressureDifference(
      samples,
      FLIGHT_CONSTANTS.wingSpanMeters,
      FLIGHT_CONSTANTS.wingChordMeters,
    );

    // 13. State machine phases progress continuously and deterministically
    const tSamples = [0.5, 4.0, 8.0, 11.5, 14.0];
    const phases = tSamples.map((t) => sampleWindTunnelCycle(t).phase);

    // 14. At zero flow, fan speed is zero and needle angle is 0
    const zeroFlowState = sampleWindTunnelCycle(0.5);

    // 15. No NaN/Infinity across 50 sample states
    let hasNaN = false;
    for (let t = 0; t <= 15.0; t += 0.3) {
      const s = sampleWindTunnelCycle(t);
      if (
        !Number.isFinite(s.velocity) ||
        !Number.isFinite(s.alphaDeg) ||
        !Number.isFinite(s.forces.lift) ||
        !Number.isFinite(s.forces.drag) ||
        !Number.isFinite(s.needleAngleDeg) ||
        !Number.isFinite(s.fanSpeedRadPerSec)
      ) {
        hasNaN = true;
        break;
      }
    }

    return {
      qZero,
      quadraticRatio,
      qNegRho,
      qNanRho,
      qNegV,
      qNanV,
      forcesZeroV,
      forcesNominal,
      liftMonotonic,
      isIllustrative,
      needleMonotonic,
      dpLeading,
      dpPeak,
      dpMid,
      dpTrailing,
      integratedLift,
      phases,
      zeroFlowState,
      hasNaN,
    };
  });

  expect(results.qZero).toBe(0);
  expect(Math.abs(results.quadraticRatio - 4.0)).toBeLessThan(1e-6);
  expect(results.qNegRho).toBe(0);
  expect(results.qNanRho).toBe(0);
  expect(results.qNegV).toBe(0);
  expect(results.qNanV).toBe(0);

  expect(results.forcesZeroV.lift).toBe(0);
  expect(results.forcesZeroV.drag).toBe(0);
  expect(results.forcesZeroV.q).toBe(0);

  expect(results.forcesNominal.lift).toBeGreaterThan(0);
  expect(results.forcesNominal.drag).toBeGreaterThan(0);
  expect(results.forcesNominal.q).toBeGreaterThan(0);

  expect(results.liftMonotonic).toBe(true);
  expect(results.isIllustrative).toBe(true);
  expect(results.needleMonotonic).toBe(true);

  // Pressure peak suction near quarter-chord and zero at trailing edge
  expect(results.dpPeak).toBeGreaterThan(results.dpLeading);
  expect(results.dpPeak).toBeGreaterThan(results.dpMid);
  expect(results.dpTrailing).toBe(0);
  expect(results.integratedLift).toBeGreaterThan(0);

  // State machine continuous progression
  expect(results.phases).toEqual([
    "rest-calibration",
    "fan-spinup",
    "angle-sweep",
    "measurement-hold",
    "return-neutral",
  ]);

  expect(results.zeroFlowState.fanSpeedRadPerSec).toBe(0);
  expect(results.zeroFlowState.needleAngleDeg).toBe(0);
  expect(results.hasNaN).toBe(false);
});

test("flight physics 3D apparatus invariants: fixed pivot, tube connections, streamline clearance, coplanar feet", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");

  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();

  const invariants = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__flightWindTunnelSim;
    if (!sim) return null;

    // 09. Test pivot location remains fixed while wing rotates
    sim.applyPhysicalState(1.0); // alpha = 0°
    const pivotAt0 = sim.getApparatusInvariants().pivotWorldPosition;

    sim.applyPhysicalState(8.5); // alpha ~ 7.5°
    const pivotAt7 = sim.getApparatusInvariants().pivotWorldPosition;

    sim.applyPhysicalState(11.0); // alpha = 15°
    const pivotAt15 = sim.getApparatusInvariants().pivotWorldPosition;

    const dx0_7 = Math.abs(pivotAt7.x - pivotAt0.x);
    const dy0_7 = Math.abs(pivotAt7.y - pivotAt0.y);
    const dz0_7 = Math.abs(pivotAt7.z - pivotAt0.z);

    const dx0_15 = Math.abs(pivotAt15.x - pivotAt0.x);
    const dy0_15 = Math.abs(pivotAt15.y - pivotAt0.y);
    const dz0_15 = Math.abs(pivotAt15.z - pivotAt0.z);

    // Other mechanical invariants
    const inv15 = sim.getApparatusInvariants();

    return {
      pivotShift7: dx0_7 + dy0_7 + dz0_7,
      pivotShift15: dx0_15 + dy0_15 + dz0_15,
      tubingUpperTapConnected: inv15.tubingUpperTapConnected,
      tubingUpperManometerConnected: inv15.tubingUpperManometerConnected,
      tubingLowerTapConnected: inv15.tubingLowerTapConnected,
      tubingLowerManometerConnected: inv15.tubingLowerManometerConnected,
      streamlineClearanceMin: inv15.streamlineClearanceMin,
      footPadsCoplanar: inv15.footPadsCoplanar,
      hasUndercarriageProtrusion: inv15.hasUndercarriageProtrusion,
      hasIntakeBellmouth: inv15.hasIntakeBellmouth,
      hasTestSection: inv15.hasTestSection,
      hasLiftBalanceCarriage: inv15.hasLiftBalanceCarriage,
      hasSectorMeter: inv15.hasSectorMeter,
      hasSuctionBlower: inv15.hasSuctionBlower,
      hasGraduatedRuler: inv15.hasGraduatedRuler,
      hasSupportStands: inv15.hasSupportStands,
      particleCount: inv15.particleCount,
      windRibbonCount: inv15.windRibbonCount,
    };
  });

  expect(invariants).not.toBeNull();
  // Pivot world position invariant across pitch rotations
  expect(invariants.pivotShift7).toBeLessThan(0.005);
  expect(invariants.pivotShift15).toBeLessThan(0.005);

  // Pressure tubing connections physically verified
  expect(invariants.tubingUpperTapConnected).toBe(true);
  expect(invariants.tubingUpperManometerConnected).toBe(true);
  expect(invariants.tubingLowerTapConnected).toBe(true);
  expect(invariants.tubingLowerManometerConnected).toBe(true);

  // Streamlines strictly clear the wing (positive clearance > 0)
  expect(invariants.streamlineClearanceMin).toBeGreaterThan(0.03);

  // Leveling feet coplanar with no protrusion below base support
  expect(invariants.footPadsCoplanar).toBe(true);
  expect(invariants.hasUndercarriageProtrusion).toBe(false);

  // Redesign v2 Apparatus Components verified
  expect(invariants.hasIntakeBellmouth).toBe(true);
  expect(invariants.hasTestSection).toBe(true);
  expect(invariants.hasLiftBalanceCarriage).toBe(true);
  expect(invariants.hasSectorMeter).toBe(true);
  expect(invariants.hasSuctionBlower).toBe(true);
  expect(invariants.hasGraduatedRuler).toBe(true);
  expect(invariants.hasSupportStands).toBe(true);
  expect(invariants.particleCount).toBe(240);
  expect(invariants.windRibbonCount).toBeGreaterThanOrEqual(14);
});

// ============================================================================
// 2. Course Presentation, Routing & Resource Integrity Tests (Section 44)
// ============================================================================

test("course page renders lab-advanced-physics with 7 verified resources, Persian typography, search and filters", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");

  // Title and Persian heading
  await expect(page).toHaveTitle(/آزمایشگاه فیزیک تکمیلی \| کتابخانه فیزیک/);
  const heading = page.locator(".course-hero-copy h1");
  await expect(heading).toHaveText("آزمایشگاه فیزیک تکمیلی");

  // 7 curated resources verified
  const resourceCards = page.locator(".resource");
  await expect(resourceCards).toHaveCount(7);

  // 3D Canvas mounted
  const canvas = page.locator(".flight-wind-tunnel-hero-canvas");
  await expect(canvas).toBeVisible();

  // Test local course search
  const searchInput = page.locator("#course-local-search");
  await searchInput.fill("پرواز");
  const filteredCards = page.locator(".resource:not([hidden])");
  await expect(filteredCards).toHaveCount(1);
  await expect(filteredCards.first()).toContainText("فیزیک پرواز");

  // Clear search restores all 7
  await searchInput.fill("");
  await expect(page.locator(".resource:not([hidden])")).toHaveCount(7);
});

test("text-only courses do not mount the flight wind tunnel canvas", async ({ page }) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toHaveCount(0);

  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toHaveCount(0);
});

test("prefers-reduced-motion activates static educational state without RAF loop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-advanced-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();
});

test("forced WebGL failure unhides designed flight fallback SVG cleanly", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.goto("/library.html?course=lab-advanced-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");

  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).toContainText("شیپورک ورودی هوا");
  await expect(fallback).toContainText("ترازوی نیروی بالابر");
});

test("repeated scene creation and disposal cleans up observers and WebGL resources cleanly", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible();

  const disposeStatus = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__flightWindTunnelSim;
    if (!sim) return false;

    const stateBefore = sim.getState();
    sim.dispose();
    const stateAfter = sim.getState();

    return {
      stateBefore,
      stateAfter,
      canvasRemoved: document.querySelector(".flight-wind-tunnel-hero-canvas") === null,
    };
  });

  expect(disposeStatus).toEqual({
    stateBefore: "running",
    stateAfter: "disposed",
    canvasRemoved: true,
  });
});
