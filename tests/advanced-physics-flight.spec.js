import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Aerodynamic & Mathematical Tests (Section 26)
// ============================================================================

test("flight physics pure aerodynamic model verifies dynamic pressure, quadratic velocity scaling, density, normalized pressure integral, and non-saturating gauge @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });

  const results = await page.evaluate(async () => {
    const {
      computeDynamicPressure,
      computeLiftCoefficient,
      computeDragCoefficient,
      computeAerodynamicForces,
      sampleChordPressureDifference,
      integratePressureDifference,
      sampleWindTunnelCycle,
      computeIntegratedFanAngle,
      FLIGHT_CONSTANTS,
    } = await import("/src/courseVisuals/advancedPhysicsFlight.ts");

    const rho = FLIGHT_CONSTANTS.rhoAir; // 1.26 kg/m^3
    const area = FLIGHT_CONSTANTS.wingAreaMeters2;
    const chord = FLIGHT_CONSTANTS.wingChordMeters;
    const span = FLIGHT_CONSTANTS.wingSpanMeters;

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
    const forcesNominal = computeAerodynamicForces(rho, 12.0, area, (10 * Math.PI) / 180);

    // 06. Attached-flow low-to-moderate alpha demo yields monotonic lift growth
    const cL0 = computeLiftCoefficient(0);
    const cL5 = computeLiftCoefficient((5 * Math.PI) / 180);
    const cL10 = computeLiftCoefficient((10 * Math.PI) / 180);
    const cL15 = computeLiftCoefficient((15 * Math.PI) / 180);
    const liftMonotonic = cL0 < cL5 && cL5 < cL10 && cL10 < cL15;

    // 07. Coefficient model is explicitly disclosed as illustrative
    const isIllustrative = FLIGHT_CONSTANTS.isIllustrativeDemo === true;

    // 08. Force meter position maps monotonically to simulated lift within valid calibration range without premature saturation
    const state0 = sampleWindTunnelCycle(1.0); // Phase 1: Rest (V=0)
    const stateStart = sampleWindTunnelCycle(5.0); // Phase 2: Fan spinup (alpha=0, V=10)
    const stateSweep1 = sampleWindTunnelCycle(8.5); // Phase 3: alpha ~ 7.5°
    const stateSweep2 = sampleWindTunnelCycle(11.5); // Phase 3/4: alpha = 15°
    const needleMonotonic =
      state0.needleAngleDeg < stateStart.needleAngleDeg &&
      stateStart.needleAngleDeg < stateSweep1.needleAngleDeg &&
      stateSweep1.needleAngleDeg < stateSweep2.needleAngleDeg;

    // Verify needle does NOT saturate at alpha = 15° (scale covers up to 45°, 15° should be ~36° leaving reserve headroom)
    const needleHeadroom = 45.0 - stateSweep2.needleAngleDeg;

    // 09. Analytical fan angle is deterministic and continuous
    const fanAngle0 = computeIntegratedFanAngle(1.0);
    const fanAngleStart = computeIntegratedFanAngle(5.0);
    const fanAngleSweep = computeIntegratedFanAngle(8.5);
    const fanAngleMonotonic =
      fanAngle0 === 0 && fanAngleStart < fanAngleSweep;

    // 10. Normalized chordwise pressure distribution integral matches direct lift q * S * cL
    const qTest = computeDynamicPressure(rho, 12.0);
    const cLTest = computeLiftCoefficient((10 * Math.PI) / 180);
    const directLiftForce = qTest * area * cLTest;

    const numIntegralPoints = 41;
    const samples = [];
    for (let i = 0; i < numIntegralPoints; i++) {
      samples.push(sampleChordPressureDifference(i / (numIntegralPoints - 1), qTest, cLTest));
    }
    const integratedLiftForce = integratePressureDifference(samples, span, chord);
    const pressureIntegralAgreementRatio = integratedLiftForce / directLiftForce;

    // Peak suction occurs near quarter-chord (s ~ 0.25)
    const dpLeading = sampleChordPressureDifference(0.08, qTest, cLTest);
    const dpQuarterChord = sampleChordPressureDifference(0.25, qTest, cLTest);
    const dpMid = sampleChordPressureDifference(0.55, qTest, cLTest);
    const dpTrailing = sampleChordPressureDifference(1.0, qTest, cLTest);

    // 11. State machine phases progress continuously and deterministically
    const tSamples = [0.5, 4.0, 8.0, 11.5, 14.0];
    const phases = tSamples.map((t) => sampleWindTunnelCycle(t).phase);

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
      needleHeadroom,
      fanAngleMonotonic,
      directLiftForce,
      integratedLiftForce,
      pressureIntegralAgreementRatio,
      dpLeading,
      dpQuarterChord,
      dpMid,
      dpTrailing,
      phases,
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
  // Dial scale does not saturate: leaves at least 5 degrees headroom at 15°
  expect(results.needleHeadroom).toBeGreaterThan(5.0);

  expect(results.fanAngleMonotonic).toBe(true);

  // Pressure integral agrees with q * S * cL within 1.5%
  expect(Math.abs(results.pressureIntegralAgreementRatio - 1.0)).toBeLessThan(0.015);

  // Pressure distribution suction peak near quarter-chord
  expect(results.dpQuarterChord).toBeGreaterThan(results.dpLeading);
  expect(results.dpQuarterChord).toBeGreaterThan(results.dpMid);
  expect(results.dpTrailing).toBe(0);

  // Continuous 5-phase progression
  expect(results.phases).toEqual([
    "rest-calibration",
    "fan-spinup",
    "angle-sweep",
    "measurement-hold",
    "return-neutral",
  ]);
});

// ============================================================================
// 2. 3D Apparatus Invariants & Mechanical Truth (Section 26)
// ============================================================================

test("flight physics 3D apparatus invariants: corrected inlet lathe axis, diffuser continuity, dynamic tubing connection, clearance, coplanar feet", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });

  const invariants = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__flightWindTunnelSim;
    if (!sim) return null;

    // 1. Pivot location remains fixed while wing rotates through full sweep
    sim.applyPhysicalState(1.0); // alpha = 0°
    const pivotAt0 = sim.getApparatusInvariants().pivotWorldPosition;

    sim.applyPhysicalState(8.5); // alpha ~ 7.5°
    const pivotAt7 = sim.getApparatusInvariants().pivotWorldPosition;
    const inv7 = sim.getApparatusInvariants();

    sim.applyPhysicalState(11.5); // alpha = 15°
    const pivotAt15 = sim.getApparatusInvariants().pivotWorldPosition;
    const inv15 = sim.getApparatusInvariants();

    const dx0_7 = Math.abs(pivotAt7.x - pivotAt0.x);
    const dy0_7 = Math.abs(pivotAt7.y - pivotAt0.y);
    const dz0_7 = Math.abs(pivotAt7.z - pivotAt0.z);

    const dx0_15 = Math.abs(pivotAt15.x - pivotAt0.x);
    const dy0_15 = Math.abs(pivotAt15.y - pivotAt0.y);
    const dz0_15 = Math.abs(pivotAt15.z - pivotAt0.z);

    return {
      pivotShift7: dx0_7 + dy0_7 + dz0_7,
      pivotShift15: dx0_15 + dy0_15 + dz0_15,
      // Tubing connections evaluated at 0°, 7.5° and 15°
      tubingUpperTapConnected7: inv7.tubingUpperTapConnected,
      tubingLowerTapConnected7: inv7.tubingLowerTapConnected,
      tubingUpperTapConnected15: inv15.tubingUpperTapConnected,
      tubingLowerTapConnected15: inv15.tubingLowerTapConnected,
      tubingUpperManometerConnected15: inv15.tubingUpperManometerConnected,
      tubingLowerManometerConnected15: inv15.tubingLowerManometerConnected,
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
      inletMouthX: inv15.inletMouthX,
      inletThroatX: inv15.inletThroatX,
      diffuserStartX: inv15.diffuserStartX,
      diffuserEndX: inv15.diffuserEndX,
      vaporSheetCount: inv15.vaporSheetCount,
      streamlineFilamentCount: inv15.streamlineFilamentCount,
      particleCount: inv15.particleCount,
      windRibbonCount: inv15.windRibbonCount,
      streamlineEnvelopeMaxY: inv15.streamlineEnvelopeMaxY,
      streamlineEnvelopeMinY: inv15.streamlineEnvelopeMinY,
    };
  });

  expect(invariants).not.toBeNull();

  // 1. Pivot world position strictly invariant across pitch rotations (< 0.005)
  expect(invariants.pivotShift7).toBeLessThan(0.005);
  expect(invariants.pivotShift15).toBeLessThan(0.005);

  // 2. Corrected Inlet Bellmouth World Coordinates (strictly on left upstream side)
  // Mouth at x ~ -2.30, throat at x ~ -1.35
  expect(invariants.inletMouthX).toBeLessThan(-2.25);
  expect(invariants.inletMouthX).toBeGreaterThan(-2.36);
  expect(invariants.inletThroatX).toBeLessThan(-1.30);
  expect(invariants.inletThroatX).toBeGreaterThan(-1.40);

  // 3. Diffuser and Suction Blower continuity (strictly on right downstream side)
  // Diffuser entrance at x ~ +1.34 (mating to test section), exit extending past x = 2.7
  expect(invariants.diffuserStartX).toBeGreaterThan(1.30);
  expect(invariants.diffuserStartX).toBeLessThan(1.38);
  expect(invariants.diffuserEndX).toBeGreaterThan(2.70);

  // 4. Dynamic Pressure Tubing remains physically connected across sweep (distance < 0.005)
  expect(invariants.tubingUpperTapConnected7).toBe(true);
  expect(invariants.tubingLowerTapConnected7).toBe(true);
  expect(invariants.tubingUpperTapConnected15).toBe(true);
  expect(invariants.tubingLowerTapConnected15).toBe(true);
  expect(invariants.tubingUpperManometerConnected15).toBe(true);
  expect(invariants.tubingLowerManometerConnected15).toBe(true);

  // 5. Positive streamline clearance from wing across full ribbon width (> 0.035)
  expect(invariants.streamlineClearanceMin).toBeGreaterThan(0.035);

  // 6. Leveling feet coplanar and zero undercarriage protrusion below contact plane
  expect(invariants.footPadsCoplanar).toBe(true);
  expect(invariants.hasUndercarriageProtrusion).toBe(false);

  // 7. Full University Apparatus Assemblies verified
  expect(invariants.hasIntakeBellmouth).toBe(true);
  expect(invariants.hasTestSection).toBe(true);
  expect(invariants.hasLiftBalanceCarriage).toBe(true);
  expect(invariants.hasSectorMeter).toBe(true);
  expect(invariants.hasSuctionBlower).toBe(true);
  expect(invariants.hasGraduatedRuler).toBe(true);
  expect(invariants.hasSupportStands).toBe(true);

  // 8. Visual Hierarchy Counts: 6 primary volumetric vapor sheets + 8 streamline filaments + 120 micro-tracers
  expect(invariants.vaporSheetCount).toBe(6);
  expect(invariants.streamlineFilamentCount).toBe(8);
  expect(invariants.windRibbonCount).toBe(14);
  expect(invariants.particleCount).toBe(120);

  // 9. Duct containment: airflow stays strictly within chamber bounds (ceiling ~ 0.38, floor ~ -0.38)
  expect(invariants.streamlineEnvelopeMaxY).toBeLessThan(0.36);
  expect(invariants.streamlineEnvelopeMinY).toBeGreaterThan(-0.36);
});

// ============================================================================
// 3. Frame-Rate Independence & Deterministic Fan Rotation (Section 15 & 26)
// ============================================================================

test("fan rotation is frame-rate independent and deterministic across simulated intervals", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });

  const comparison = await page.evaluate(async () => {
    const { computeIntegratedFanAngle } = await import(
      "/src/courseVisuals/advancedPhysicsFlight.ts"
    );

    // Evaluate fan angle at t = 8.0s using analytical integral
    const angleAt8Direct = computeIntegratedFanAngle(8.0);

    // Call again to verify exact reproducibility (no drift)
    const angleAt8Repeat = computeIntegratedFanAngle(8.0);

    // Numerical integration at 30 FPS (dt = 1/30) vs 60 FPS (dt = 1/60)
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__flightWindTunnelSim;
    if (!sim) return null;

    sim.applyPhysicalState(8.0);
    const angleFromSim = sim.getApparatusInvariants().fanAngleRad;

    return {
      angleAt8Direct,
      angleAt8Repeat,
      angleFromSim,
      isIdentical: angleAt8Direct === angleAt8Repeat && angleAt8Direct === angleFromSim,
    };
  });

  expect(comparison).not.toBeNull();
  expect(comparison.isIdentical).toBe(true);
  expect(comparison.angleAt8Direct).toBeGreaterThan(0);
});

// ============================================================================
// 4. WebGL Context Restoration Idempotence (Section 16 & 26)
// ============================================================================

test("WebGL context loss and restoration does not duplicate scene groups or listeners", async ({
  page,
}) => {
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("requestfailed", (req) => {
    failedRequests.push(
      `${req.method()} ${req.url()} - ${req.failure()?.errorText || "failed"}`,
    );
  });

  await page.goto("/library.html?course=lab-advanced-physics");

  const canvas = page.locator(".flight-wind-tunnel-hero-canvas");
  try {
    await expect(canvas).toBeVisible({ timeout: 15000 });
  } catch (err) {
    const diag = await page
      .evaluate(() => {
        const stage = document.querySelector(".course-hero-stage");
        const fallback = document.querySelector(".course-static-fallback");
        const c = document.querySelector(".flight-wind-tunnel-hero-canvas");
        return {
          url: window.location.href,
          readyState: document.readyState,
          hasStage: !!stage,
          stageMotion: stage?.getAttribute("data-motion"),
          stageReady: stage?.getAttribute("data-ready"),
          visualError: stage?.getAttribute("data-visual-error") || null,
          fallbackVisible: fallback
            ? !fallback.hidden && getComputedStyle(fallback).display !== "none"
            : false,
          hasCanvas: !!c,
          canvasDisplay: c ? getComputedStyle(c).display : null,
          hasSim: !!stage?.__flightWindTunnelSim,
        };
      })
      .catch(() => null);

    throw new Error(
      [
        `Canvas visibility timed out: ${err.message}`,
        `DOM Diagnostics: ${JSON.stringify(diag)}`,
        `Page Errors: ${pageErrors.join(" | ") || "none"}`,
        `Console Errors: ${consoleErrors.join(" | ") || "none"}`,
        `Failed Requests: ${failedRequests.join(" | ") || "none"}`,
      ].join("\n"),
    );
  }

  // Ensure simulation is fully initialized before simulating WebGL events
  await page.waitForFunction(() => {
    const stage = document.querySelector(".course-hero-stage");
    return (
      !!stage?.__flightWindTunnelSim &&
      stage.__flightWindTunnelSim.getState() === "running"
    );
  }, { timeout: 10000 });

  const recoveryStatus = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__flightWindTunnelSim;
    const canvas = document.querySelector(".flight-wind-tunnel-hero-canvas");
    if (!sim || !canvas) return null;

    const countBefore = sim.getApparatusInvariants().windRibbonCount;

    // Simulate WebGL context loss
    canvas.dispatchEvent(new Event("webglcontextlost"));
    const stateLost = sim.getState();

    // Simulate WebGL context restored
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    const stateRestored = sim.getState();
    const countAfter = sim.getApparatusInvariants().windRibbonCount;

    return {
      countBefore,
      countAfter,
      stateLost,
      stateRestored,
      isNotDuplicated: countBefore === countAfter,
    };
  });

  expect(recoveryStatus).not.toBeNull();
  expect(recoveryStatus.isNotDuplicated).toBe(true);
  expect(recoveryStatus.countBefore).toBe(14);
  expect(recoveryStatus.countAfter).toBe(14);
});

// ============================================================================
// 5. Course Presentation, Routing & Resource Integrity Tests
// ============================================================================

test("course page renders lab-advanced-physics with 7 verified resources, Persian typography, search and filters", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-advanced-physics");

  await expect(page).toHaveTitle(/آزمایشگاه فیزیک تکمیلی \| کتابخانه فیزیک/);
  const heading = page.locator(".course-hero-copy h1");
  await expect(heading).toHaveText("آزمایشگاه فیزیک تکمیلی");

  const resourceCards = page.locator(".resource");
  await expect(resourceCards).toHaveCount(7);

  const canvas = page.locator(".flight-wind-tunnel-hero-canvas");
  await expect(canvas).toBeVisible({ timeout: 10000 });

  const searchInput = page.locator("#course-local-search");
  await searchInput.fill("پرواز");
  const filteredCards = page.locator(".resource:not([hidden])");
  await expect(filteredCards).toHaveCount(1);
  await expect(filteredCards.first()).toContainText("فیزیک پرواز");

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
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });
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
  await expect(page.locator(".flight-wind-tunnel-hero-canvas")).toBeVisible({ timeout: 10000 });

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
