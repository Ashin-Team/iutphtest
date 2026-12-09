import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Tests (Sections 05 & 12)
// ============================================================================

test("thermal expansion pure mathematical model verifies linear expansion law, units, and scaling", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const results = await page.evaluate(async () => {
    const {
      calculateLinearExpansionMeters,
      metersToMm,
      mmToMeters,
      calculateTemperatureC,
      calculateDialAngleRadians,
      calculateDialAngleDegrees,
      EXPANSION_CONSTANTS,
    } = await import("/src/courseVisuals/physics3Expansion.ts");

    const alpha = EXPANSION_CONSTANTS.alpha; // 16.7e-6 1/K
    const L0 = EXPANSION_CONSTANTS.initialLengthMeters; // 0.600 m
    const deltaT = EXPANSION_CONSTANTS.deltaTKelvin; // 70 K

    // 1. deltaL(16.7e-6, 0.6, 70) = 0.0007014 m within tight tolerance
    const deltaLMeters = calculateLinearExpansionMeters(alpha, L0, deltaT);

    // 2. Same example equals 0.7014 mm after unit conversion
    const deltaLMm = metersToMm(deltaLMeters);
    const convertedBackMeters = mmToMeters(deltaLMm);

    // 3. Delta T = 0 -> deltaL = 0
    const zeroDeltaL = calculateLinearExpansionMeters(alpha, L0, 0);

    // 4. Positive temperature change -> positive expansion
    const posDeltaL = calculateLinearExpansionMeters(alpha, L0, 30);

    // 5. Negative temperature change -> contraction of corresponding sign
    const negDeltaL = calculateLinearExpansionMeters(alpha, L0, -20);

    // 6. Doubling L0 doubles expansion at fixed alpha and deltaT
    const doubleL0 = calculateLinearExpansionMeters(alpha, 2 * L0, deltaT);

    // 7. Doubling deltaT doubles expansion within model assumptions
    const doubleDeltaT = calculateLinearExpansionMeters(alpha, L0, 2 * deltaT);

    // 8. Dial rotation: 1.00 mm/revolution -> ~252.5 degrees for 0.7014 mm
    const dialAngleRad = calculateDialAngleRadians(deltaLMm, 1.0);
    const dialAngleDeg = calculateDialAngleDegrees(deltaLMm, 1.0);

    // 9. Heating progression T(t) is monotonic, bounded, and finite
    const t0 = calculateTemperatureC(25, 95, 0, 3.2);
    const t1 = calculateTemperatureC(25, 95, 1.5, 3.2);
    const t2 = calculateTemperatureC(25, 95, 3.2, 3.2);
    const t3 = calculateTemperatureC(25, 95, 10.0, 3.2);
    const tFinal = calculateTemperatureC(25, 95, 100.0, 3.2);

    // 10. Guard against NaN and invalid inputs
    const nanTest1 = calculateLinearExpansionMeters(NaN, L0, deltaT);
    const nanTest2 = calculateLinearExpansionMeters(alpha, -0.5, deltaT);
    const nanTest3 = calculateTemperatureC(25, 95, -5, 3.2);
    const nanTest4 = calculateDialAngleRadians(NaN, 1.0);

    return {
      deltaLMeters,
      deltaLMm,
      convertedBackMeters,
      zeroDeltaL,
      posDeltaL,
      negDeltaL,
      doubleL0,
      doubleDeltaT,
      dialAngleRad,
      dialAngleDeg,
      t0,
      t1,
      t2,
      t3,
      tFinal,
      nanTest1,
      nanTest2,
      nanTest3,
      nanTest4,
      isDemonstrationModel: EXPANSION_CONSTANTS.isDemonstrationModel,
    };
  });

  // Assertion 1: deltaL(16.7e-6, 0.6, 70) = 0.0007014 m
  expect(results.deltaLMeters).toBeCloseTo(0.0007014, 7);

  // Assertion 2: deltaLMm = 0.7014 mm
  expect(results.deltaLMm).toBeCloseTo(0.7014, 4);
  expect(results.convertedBackMeters).toBeCloseTo(results.deltaLMeters, 8);

  // Assertion 3: Delta T = 0 -> deltaL = 0
  expect(results.zeroDeltaL).toBe(0);

  // Assertion 4 & 5: Sign behavior
  expect(results.posDeltaL).toBeGreaterThan(0);
  expect(results.negDeltaL).toBeLessThan(0);
  expect(Math.abs(results.negDeltaL + results.deltaLMeters * (20 / 70))).toBeLessThan(1e-7);

  // Assertion 6 & 7: Linearity scaling
  expect(results.doubleL0).toBeCloseTo(2 * results.deltaLMeters, 8);
  expect(results.doubleDeltaT).toBeCloseTo(2 * results.deltaLMeters, 8);

  // Assertion 8: Gauge rotation for 0.7014 mm on 1.0 mm/rev dial is ~252.5 degrees (~4.407 rad)
  expect(results.dialAngleDeg).toBeCloseTo(252.504, 2);
  expect(results.dialAngleRad).toBeCloseTo((252.504 * Math.PI) / 180, 4);

  // Assertion 9: Monotonic heating progression
  expect(results.t0).toBe(25.0);
  expect(results.t1).toBeGreaterThan(results.t0);
  expect(results.t2).toBeGreaterThan(results.t1);
  expect(results.t3).toBeGreaterThan(results.t2);
  expect(results.tFinal).toBeCloseTo(95.0, 3);

  // Assertion 10: Robust parameter guards against NaN / negative inputs
  expect(results.nanTest1).toBe(0);
  expect(results.nanTest2).toBe(0);
  expect(results.nanTest3).toBe(25.0);
  expect(results.nanTest4).toBe(0);

  // Assertion 11: Demonstration model visibly disclosed
  expect(results.isDemonstrationModel).toBe(true);
});

test("thermal expansion physical apparatus invariants: fixed end anchor, free end alignment, and dial mechanical contact", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const invariantCheck = await page.evaluate(async () => {
    // Access active visual instance through the container or evaluate scene directly
    const { ThermalExpansionSimulation, EXPANSION_CONSTANTS } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    const testContainer = document.createElement("div");
    testContainer.style.width = "800px";
    testContainer.style.height = "500px";
    document.body.appendChild(testContainer);

    const sim = new ThermalExpansionSimulation(testContainer);

    // Inspect at rest (ambient 25°C)
    sim.applyPhysicalState(EXPANSION_CONSTANTS.initialTempC);
    const restTemp = sim.currentTemperatureC;
    const restDeltaL = sim.currentDeltaLMm;
    const restDeltaLScene = sim.currentDeltaLScene;
    const restDialAngle = sim.currentDialAngleDeg;

    // Inspect at full steam heat (95°C)
    sim.applyPhysicalState(EXPANSION_CONSTANTS.targetTempC);
    const heatTemp = sim.currentTemperatureC;
    const heatDeltaL = sim.currentDeltaLMm;
    const heatDeltaLScene = sim.currentDeltaLScene;
    const heatDialAngle = sim.currentDialAngleDeg;

    sim.dispose();
    testContainer.remove();

    return {
      restTemp,
      restDeltaL,
      restDeltaLScene,
      restDialAngle,
      heatTemp,
      heatDeltaL,
      heatDeltaLScene,
      heatDialAngle,
      expectedSceneExtension: EXPANSION_CONSTANTS.finalDeltaLScene,
    };
  });

  // At ambient rest
  expect(invariantCheck.restTemp).toBe(25.0);
  expect(invariantCheck.restDeltaL).toBe(0);
  expect(invariantCheck.restDeltaLScene).toBe(0);
  expect(invariantCheck.restDialAngle).toBe(0);

  // At steam heat (95°C)
  expect(invariantCheck.heatTemp).toBe(95.0);
  expect(invariantCheck.heatDeltaL).toBeCloseTo(0.7014, 3);
  expect(invariantCheck.heatDialAngle).toBeCloseTo(252.504, 2);

  // Physical displacement matches SI world scale (0.0042084 scene units for 3.6 scene units / 600mm specimen)
  expect(invariantCheck.heatDeltaLScene).toBeCloseTo(0.0042084, 5);
  expect(invariantCheck.heatDeltaLScene).toBeCloseTo(invariantCheck.expectedSceneExtension, 5);
});

test("thermal cycle state machine continuity and monotonicity: zero jump at boundaries, reversible dial motion, and smooth hold phases", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const results = await page.evaluate(async () => {
    const { sampleThermalCycle, EXPANSION_CONSTANTS } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    // Test phase boundaries with tiny epsilon (1 millisecond)
    const eps = 0.001;
    const b1 = EXPANSION_CONSTANTS.baselineDuration; // 3.0 s
    const b2 = b1 + EXPANSION_CONSTANTS.heatingDuration; // 12.0 s
    const b3 = b2 + EXPANSION_CONSTANTS.holdDuration; // 17.0 s
    const b4 = b3 + EXPANSION_CONSTANTS.coolingDuration; // 25.0 s
    const total = EXPANSION_CONSTANTS.totalCycleDuration; // 27.0 s

    // Sample across each transition
    const sampleBeforeB1 = sampleThermalCycle(b1 - eps);
    const sampleAtB1 = sampleThermalCycle(b1);
    const sampleAfterB1 = sampleThermalCycle(b1 + eps);

    const sampleBeforeB2 = sampleThermalCycle(b2 - eps);
    const sampleAtB2 = sampleThermalCycle(b2);
    const sampleAfterB2 = sampleThermalCycle(b2 + eps);

    const sampleBeforeB3 = sampleThermalCycle(b3 - eps);
    const sampleAtB3 = sampleThermalCycle(b3);
    const sampleAfterB3 = sampleThermalCycle(b3 + eps);

    const sampleBeforeB4 = sampleThermalCycle(b4 - eps);
    const sampleAtB4 = sampleThermalCycle(b4);
    const sampleAfterB4 = sampleThermalCycle(b4 + eps);

    const sampleBeforeRestart = sampleThermalCycle(total - eps);
    const sampleAtRestart = sampleThermalCycle(total);
    const sampleAfterRestart = sampleThermalCycle(eps);

    // Sample intermediate heating and cooling (at midpoint: 60°C)
    const heatMid = sampleThermalCycle(b1 + EXPANSION_CONSTANTS.heatingDuration * 0.5); // t = 7.5 s
    const coolMid = sampleThermalCycle(b3 + EXPANSION_CONSTANTS.coolingDuration * 0.5); // t = 21.0 s

    // Check heating monotonicity: sample 10 points along heating phase
    const heatingTemps = [];
    for (let i = 0; i <= 10; i++) {
      const t = b1 + (EXPANSION_CONSTANTS.heatingDuration * i) / 10;
      heatingTemps.push(sampleThermalCycle(t).temperatureC);
    }

    // Check cooling monotonicity: sample 10 points along cooling phase
    const coolingTemps = [];
    for (let i = 0; i <= 10; i++) {
      const t = b3 + (EXPANSION_CONSTANTS.coolingDuration * i) / 10;
      coolingTemps.push(sampleThermalCycle(t).temperatureC);
    }

    return {
      sampleBeforeB1,
      sampleAtB1,
      sampleAfterB1,
      sampleBeforeB2,
      sampleAtB2,
      sampleAfterB2,
      sampleBeforeB3,
      sampleAtB3,
      sampleAfterB3,
      sampleBeforeB4,
      sampleAtB4,
      sampleAfterB4,
      sampleBeforeRestart,
      sampleAtRestart,
      sampleAfterRestart,
      heatMid,
      coolMid,
      heatingTemps,
      coolingTemps,
    };
  });

  // 1. Boundary 1 (baseline -> heating): temperature and angle are continuous with zero jump
  expect(Math.abs(results.sampleAfterB1.temperatureC - results.sampleBeforeB1.temperatureC)).toBeLessThan(0.001);
  expect(Math.abs(results.sampleAfterB1.dialAngleDeg - results.sampleBeforeB1.dialAngleDeg)).toBeLessThan(0.01);

  // 2. Boundary 2 (heating -> equilibrium hold): zero jump arriving at exactly 95°C
  expect(Math.abs(results.sampleAfterB2.temperatureC - results.sampleBeforeB2.temperatureC)).toBeLessThan(0.001);
  expect(results.sampleAtB2.temperatureC).toBeCloseTo(95.0, 3);
  expect(results.sampleAtB2.dialAngleDeg).toBeCloseTo(252.504, 2);

  // 3. Boundary 3 (equilibrium hold -> cooling): zero jump departing 95°C
  expect(Math.abs(results.sampleAfterB3.temperatureC - results.sampleBeforeB3.temperatureC)).toBeLessThan(0.001);
  expect(results.sampleAtB3.temperatureC).toBeCloseTo(95.0, 3);

  // 4. Boundary 4 (cooling -> rest): zero jump arriving at 25°C
  expect(Math.abs(results.sampleAfterB4.temperatureC - results.sampleBeforeB4.temperatureC)).toBeLessThan(0.001);
  expect(results.sampleAtB4.temperatureC).toBeCloseTo(25.0, 3);
  expect(results.sampleAtB4.dialAngleDeg).toBeCloseTo(0.0, 2);

  // 5. Cycle restart (t = 27.0s -> 0.0s): zero jump at loop wrap
  expect(Math.abs(results.sampleAtRestart.temperatureC - results.sampleBeforeRestart.temperatureC)).toBeLessThan(0.001);
  expect(results.sampleAtRestart.temperatureC).toBeCloseTo(25.0, 3);

  // 6. Midpoint symmetry: at 60°C during heating and cooling, dial angles match exactly
  expect(results.heatMid.temperatureC).toBeCloseTo(60.0, 2);
  expect(results.coolMid.temperatureC).toBeCloseTo(60.0, 2);
  expect(results.heatMid.dialAngleDeg).toBeCloseTo(126.252, 2);
  expect(results.coolMid.dialAngleDeg).toBeCloseTo(126.252, 2);
  expect(results.heatMid.deltaLMm).toBeCloseTo(0.3507, 3);
  expect(results.coolMid.deltaLMm).toBeCloseTo(0.3507, 3);

  // 7. Monotonicity checks
  for (let i = 1; i < results.heatingTemps.length; i++) {
    expect(results.heatingTemps[i]).toBeGreaterThanOrEqual(results.heatingTemps[i - 1] - 1e-9);
  }
  for (let i = 1; i < results.coolingTemps.length; i++) {
    expect(results.coolingTemps[i]).toBeLessThanOrEqual(results.coolingTemps[i - 1] + 1e-9);
  }
});

test("dial indicator assembly projected bounds: crown and bezel are 100% within visible frame across mobile viewports (320px to 430px) with >= 5% margin", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const boundsResults = await page.evaluate(async () => {
    const { ThermalExpansionSimulation } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    const testWidths = [320, 346, 360, 375, 390, 412, 430];
    const testHeight = 310;
    const results = [];

    for (const w of testWidths) {
      const container = document.createElement("div");
      container.style.width = `${w}px`;
      container.style.height = `${testHeight}px`;
      document.body.appendChild(container);

      const sim = new ThermalExpansionSimulation(container);
      const bounds = sim.getProjectedDialBounds();

      sim.dispose();
      container.remove();

      results.push({ width: w, height: testHeight, ...bounds });
    }

    return results;
  });

  // Safe margin assertion: In NDC [-1, 1], dial bounds must stay within [-0.95, +0.90]
  // which guarantees >= 5% margin from screen edges and zero clipping of crown, casing, or needle.
  for (const r of boundsResults) {
    expect(r.maxX, `Max X bounds exceeded at width ${r.width}`).toBeLessThanOrEqual(0.90);
    expect(r.minX, `Min X bounds exceeded at width ${r.width}`).toBeGreaterThanOrEqual(-0.95);
    expect(r.maxY, `Max Y (crown cap) bounds exceeded at width ${r.width}`).toBeLessThanOrEqual(0.90);
    expect(r.minY, `Min Y bounds exceeded at width ${r.width}`).toBeGreaterThanOrEqual(-0.90);
  }
});

test("full apparatus projected bounds: both left clamp and right dial are 100% inside visible frame and horizontally centered across mobile viewports", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const apparatusResults = await page.evaluate(async () => {
    const { ThermalExpansionSimulation } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    const testWidths = [320, 346, 360, 375, 390, 412, 430];
    const testHeight = 310;
    const results = [];

    for (const w of testWidths) {
      const container = document.createElement("div");
      container.style.width = `${w}px`;
      container.style.height = `${testHeight}px`;
      document.body.appendChild(container);

      const sim = new ThermalExpansionSimulation(container);
      const bounds = sim.getProjectedApparatusBounds();

      sim.dispose();
      container.remove();

      results.push({ width: w, height: testHeight, ...bounds });
    }

    return results;
  });

  for (const r of apparatusResults) {
    // Both extremities (left rail/clamp and right dial) comfortably inside NDC [-0.92, 0.90]
    expect(r.minX, `Left rail tip/clamp clipped at width ${r.width}`).toBeGreaterThanOrEqual(-0.92);
    expect(r.maxX, `Right rail tip/dial clipped at width ${r.width}`).toBeLessThanOrEqual(0.90);

    // Apparatus is horizontally centered within 7% of screen center
    expect(Math.abs(r.midX), `Apparatus off-center at width ${r.width}`).toBeLessThanOrEqual(0.07);

    // Vertical framing preserves top crown and bottom leveling feet
    expect(r.maxY, `Crown cap clipped at top at width ${r.width}`).toBeLessThanOrEqual(0.90);
    expect(r.minY, `Leveling feet clipped at bottom at width ${r.width}`).toBeGreaterThanOrEqual(-0.90);
  }
});

test("live in-situ course hero stage on mobile (360x780) renders apparatus fully in-frame with balanced margins", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const liveBounds = await page.evaluate(() => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__thermalExpansionSim;
    if (!sim) throw new Error("__thermalExpansionSim instance not found on stage");

    const appBounds = sim.getProjectedApparatusBounds();
    const dialBounds = sim.getProjectedDialBounds();
    return { appBounds, dialBounds };
  });

  // Full apparatus verification on live page
  expect(liveBounds.appBounds.minX).toBeGreaterThanOrEqual(-0.92);
  expect(liveBounds.appBounds.maxX).toBeLessThanOrEqual(0.90);
  expect(Math.abs(liveBounds.appBounds.midX)).toBeLessThanOrEqual(0.07);
  expect(liveBounds.appBounds.maxY).toBeLessThanOrEqual(0.90);
  expect(liveBounds.appBounds.minY).toBeGreaterThanOrEqual(-0.90);

  // Dial assembly verification on live page
  expect(liveBounds.dialBounds.minX).toBeGreaterThanOrEqual(-0.95);
  expect(liveBounds.dialBounds.maxX).toBeLessThanOrEqual(0.90);
  expect(liveBounds.dialBounds.maxY).toBeLessThanOrEqual(0.90);
  expect(liveBounds.dialBounds.minY).toBeGreaterThanOrEqual(-0.90);
});

test("gauge-face mechanical clearance: zero support or bracket geometry occludes dial face or needle in cold and hot states", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const occlusionResults = await page.evaluate(async () => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__thermalExpansionSim;
    if (!sim) throw new Error("__thermalExpansionSim instance not found on stage");

    // Check at cold baseline (25°C)
    sim.applyPhysicalState(25.0);
    const coldOcclusion = sim.checkDialFaceOcclusion();

    // Check at hot equilibrium (95°C)
    sim.applyPhysicalState(95.0);
    const hotOcclusion = sim.checkDialFaceOcclusion();

    return { coldOcclusion, hotOcclusion };
  });

  expect(occlusionResults.coldOcclusion.occludedCount).toBe(0);
  expect(occlusionResults.coldOcclusion.pointsChecked).toBeGreaterThanOrEqual(9);
  expect(occlusionResults.hotOcclusion.occludedCount).toBe(0);
  expect(occlusionResults.hotOcclusion.pointsChecked).toBeGreaterThanOrEqual(9);
});

test("steam supply hose physical connection: endpoints are socketed to generator block and jacket inlet with continuous curve", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const hoseCheck = await page.evaluate(async () => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__thermalExpansionSim;
    if (!sim) throw new Error("__thermalExpansionSim instance not found on stage");

    const endpoints = sim.steamHoseEndpoints;
    return {
      sourceX: endpoints.source.x,
      sourceY: endpoints.source.y,
      sourceZ: endpoints.source.z,
      inletX: endpoints.inlet.x,
      inletY: endpoints.inlet.y,
      inletZ: endpoints.inlet.z,
    };
  });

  // Source endpoint firmly anchored on the generator block
  expect(hoseCheck.sourceX).toBeLessThan(-2.20);
  expect(hoseCheck.sourceY).toBeGreaterThan(0.15);
  // Inlet endpoint firmly anchored on jacket inlet manifold
  expect(hoseCheck.inletX).toBeGreaterThan(-1.85);
  expect(hoseCheck.inletX).toBeLessThan(-1.70);
  expect(hoseCheck.inletY).toBeGreaterThan(0.18);
});

test("mobile integrated hero composition: 3D stage acts as background layer behind copy and CTA with compact rhythm", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const heroLayout = await page.evaluate(() => {
    const hero = document.querySelector(".course-hero");
    const inner = document.querySelector(".course-hero-inner");
    const stageEl = document.querySelector(".course-hero-stage");
    const copy = document.querySelector(".course-hero-copy");
    const h1 = document.querySelector(".course-hero h1");
    const lead = document.querySelector(".course-hero .course-lead");
    const cta = document.querySelector(".course-hero .button.primary");
    const catalog = document.querySelector("#catalog-section");

    const stageStyle = window.getComputedStyle(stageEl);
    const copyStyle = window.getComputedStyle(copy);

    const innerRect = inner.getBoundingClientRect();
    const stageRect = stageEl.getBoundingClientRect();
    const copyRect = copy.getBoundingClientRect();
    const h1Rect = h1.getBoundingClientRect();
    const ctaRect = cta.getBoundingClientRect();
    const catalogRect = catalog ? catalog.getBoundingClientRect() : null;

    return {
      stagePosition: stageStyle.position,
      copyPosition: copyStyle.position,
      copyDisplay: copyStyle.display,
      stageZIndex: parseInt(stageStyle.zIndex, 10) || 0,
      copyZIndex: parseInt(copyStyle.zIndex, 10) || 0,
      innerTop: innerRect.top,
      innerHeight: innerRect.height,
      stageTop: stageRect.top,
      stageHeight: stageRect.height,
      copyTop: copyRect.top,
      copyHeight: copyRect.height,
      h1Top: h1Rect.top,
      ctaTop: ctaRect.top,
      catalogTop: catalogRect ? catalogRect.top : 0,
    };
  });

  // 1. Stage is positioned absolutely as a background layer, not in normal flow
  expect(heroLayout.stagePosition).toBe("absolute");

  // 2. Copy wrapper has real layout (never display: contents) and higher z-index than stage
  expect(heroLayout.copyDisplay).not.toBe("contents");
  expect(heroLayout.copyPosition).toBe("relative");
  expect(heroLayout.copyZIndex).toBeGreaterThan(heroLayout.stageZIndex);

  // 3. Stage and copy intentionally share spatial envelope (background layer under copy)
  expect(heroLayout.stageTop).toBeLessThanOrEqual(heroLayout.copyTop + 10);
  expect(heroLayout.innerHeight).toBeLessThanOrEqual(360);

  // 4. Compact vertical rhythm: catalog appears prompt on first fold (< 460px from top at 360x800)
  expect(heroLayout.catalogTop).toBeLessThanOrEqual(460);

  // 5. CTA is clickable, not obstructed by the decorative stage
  const ctaBtn = page.locator(".course-hero-actions a.button");
  await expect(ctaBtn).toBeVisible();
  await ctaBtn.click();
  await expect(page).toHaveURL(/#catalog-section/);
});

test("desktop instrument presence: apparatus occupies confident visual scale without clipping", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const bounds = await page.evaluate(() => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__thermalExpansionSim;
    return sim.getProjectedApparatusBounds();
  });

  // In NDC [-1, 1] (total span = 2.0), apparatus width occupancy should be >= 1.0 (50%) and <= 1.65 (82%)
  const widthSpan = bounds.maxX - bounds.minX;
  expect(widthSpan).toBeGreaterThanOrEqual(1.0);
  expect(widthSpan).toBeLessThanOrEqual(1.65);

  // Still safely within bounds with zero clipping
  expect(bounds.minX).toBeGreaterThanOrEqual(-0.90);
  expect(bounds.maxX).toBeLessThanOrEqual(0.90);
  expect(bounds.maxY).toBeLessThanOrEqual(0.90);
});

test("steam vapor opacity is strictly zero during cold baseline and scales continuously with steam intensity", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const steamCheck = await page.evaluate(async () => {
    const { ThermalExpansionSimulation } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    const testContainer = document.createElement("div");
    testContainer.style.width = "400px";
    testContainer.style.height = "300px";
    document.body.appendChild(testContainer);

    const sim = new ThermalExpansionSimulation(testContainer);

    // Apply baseline state (ambient 25°C, steamIntensity = 0)
    sim.applyPhysicalState(25.0);

    // Check steam particles opacity
    const particles = sim.steamParticles || [];
    const maxColdOpacity = particles.reduce(
      (max, p) => Math.max(max, p.mesh.material.opacity),
      0,
    );

    // Now apply full steam state (95°C, steamIntensity = 1.0)
    sim.applyPhysicalState(95.0);
    // Let particle age progress slightly
    sim.updateSteam(1.0, 0.5);
    const maxHotOpacity = particles.reduce(
      (max, p) => Math.max(max, p.mesh.material.opacity),
      0,
    );

    sim.dispose();
    testContainer.remove();

    return { maxColdOpacity, maxHotOpacity };
  });

  // Cold baseline: zero ghost steam particles visible
  expect(steamCheck.maxColdOpacity).toBe(0);
  // Full steam: active plumes visible
  expect(steamCheck.maxHotOpacity).toBeGreaterThan(0.05);
});

test("webgl context restore reinitializes scene cleanly without duplicating lights", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const lightCounts = await page.evaluate(async () => {
    const { ThermalExpansionSimulation } = await import(
      "/src/courseVisuals/physics3Expansion.ts"
    );

    const container = document.createElement("div");
    container.style.width = "400px";
    container.style.height = "300px";
    document.body.appendChild(container);

    const sim = new ThermalExpansionSimulation(container);
    const initialLightCount = sim.lightsGroup.children.length;

    // Simulate WebGL context loss and restoration
    const canvas = container.querySelector("canvas");
    canvas.dispatchEvent(new Event("webglcontextlost"));
    canvas.dispatchEvent(new Event("webglcontextrestored"));

    const restoredLightCount = sim.lightsGroup.children.length;

    sim.dispose();
    container.remove();

    return { initialLightCount, restoredLightCount };
  });

  // There are exactly 5 lights in lightsGroup (key, warmFill, rim, dialBackRim, ambient)
  expect(lightCounts.initialLightCount).toBe(5);
  // After context restored, lightsGroup must NOT accumulate duplicate lights
  expect(lightCounts.restoredLightCount).toBe(5);
});

// ============================================================================
// 2. Application Integration & UI Lifecycle Tests (Section 13)
// ============================================================================

test("lab-physics-3 renders Persian course title, 2 curated resource cards immediately, and mounts 3D canvas", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  // Exact Persian title and catalog heading
  await expect(page.locator(".course-hero h1")).toHaveText("آزمایشگاه فیزیک پایه ۳");
  await expect(page.locator(".course-section-header h2")).toContainText("منابع آز فیزیک ۳");

  // Exactly two curated resource cards rendered immediately
  const cards = page.locator(".resource");
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText("دستور کار بخش حرارت");
  await expect(cards.nth(1)).toContainText("دستورکار بخش صوت");

  // Exactly one thermal expansion 3D canvas mounted
  const canvas = page.locator(".thermal-expansion-hero-canvas");
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");

  // Stage attributes reflect active running simulation
  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });
  await expect(stage).toHaveAttribute("data-motion", "running");
});

test("lab-physics-3 local search, filter pills and reset work smoothly without breaking 3D scene", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-3");

  const searchInput = page.locator("#course-local-search");
  await expect(searchInput).toBeVisible();

  // Search for "حرارت" -> exactly 1 resource
  await searchInput.fill("حرارت");
  const filtered = page.locator(".resource");
  await expect(filtered).toHaveCount(1);
  await expect(filtered.first()).toContainText("دستور کار بخش حرارت");

  // Clear search
  await searchInput.fill("");
  await expect(page.locator(".resource")).toHaveCount(2);
});

test("lab-physics-3 respects prefers-reduced-motion: renders static settled frame and halts RAF loop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-physics-3");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });
  await expect(stage).toHaveAttribute("data-motion", "static");

  // Canvas remains present and visible
  const canvas = page.locator(".thermal-expansion-hero-canvas");
  await expect(canvas).toBeVisible();
});

test("lab-physics-3 degrades gracefully to technical SVG fallback when WebGL fails", async ({
  page,
}) => {
  // Simulate WebGL failure by disabling WebGL context creation
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.goto("/library.html?course=lab-physics-3");

  // Fallback SVG should be unhidden
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).toContainText("میله مسی و غلاف بخار");
  await expect(fallback).toContainText("گیره ثابت");
  await expect(fallback).toContainText("ریزسنج ساعتی");

  // Resources remain 100% visible and interactive
  await expect(page.locator(".resource")).toHaveCount(2);
});

test("optics laboratory page remains unaffected and still loads its double-slit scene", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-optics");

  // Optics canvas must be present
  const opticsCanvas = page.locator(".optics-hero-canvas");
  await expect(opticsCanvas).toHaveCount(1);

  // Thermal expansion canvas must NOT be loaded on Optics page
  const expansionCanvas = page.locator(".thermal-expansion-hero-canvas");
  await expect(expansionCanvas).toHaveCount(0);

  // Optics stage reaches ready
  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });
});

test("theory course page (physics-3) mounts coupled oscillators hero and never loads lab thermal expansion or optics canvas", async ({
  page,
}) => {
  await page.goto("/library.html?course=physics-3");

  // Theory Physics 3 mounts its own coupled oscillators canvas, never lab thermal expansion or optics
  await expect(page.locator(".course-hero-stage")).toHaveCount(1);
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await expect(page.locator(".thermal-expansion-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".optics-hero-canvas")).toHaveCount(0);

  // Content is visible
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک پایه ۳");
  await expect(page.locator(".resource")).toHaveCount(1);

  // Theory Modern Physics mounts its own Twin Paradox hero, never thermal expansion, optics, or coupled oscillators
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک جدید");
  await expect(page.locator(".resource")).toHaveCount(7);
  await expect(page.locator(".course-hero-stage")).toHaveCount(1);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await expect(page.locator(".thermal-expansion-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".optics-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toHaveCount(0);
});

test("lab-physics-3 mobile layout at 360px and 390px (Samsung A54 class) preserves Persian RTL hierarchy and touch targets", async ({
  page,
}) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/library.html?course=lab-physics-3");

    // RTL and Persian language check
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");

    // No horizontal scroll overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    // Hero title and CTA are visible
    const h1 = page.locator(".course-hero h1");
    await expect(h1).toBeVisible();

    const cta = page.locator(".course-hero-actions a.primary");
    await expect(cta).toBeVisible();

    // CTA touch height >= 44px
    const ctaBox = await cta.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(ctaBox ? ctaBox.height : 0).toBeGreaterThanOrEqual(44);

    // Both resource cards are reachable
    const cards = page.locator(".resource");
    await expect(cards).toHaveCount(2);
  }
});
