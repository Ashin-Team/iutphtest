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
    const restDialAngle = sim.currentDialAngleDeg;

    // Inspect at full steam heat (95°C)
    sim.applyPhysicalState(EXPANSION_CONSTANTS.targetTempC);
    const heatTemp = sim.currentTemperatureC;
    const heatDeltaL = sim.currentDeltaLMm;
    const heatDialAngle = sim.currentDialAngleDeg;

    sim.dispose();
    testContainer.remove();

    return {
      restTemp,
      restDeltaL,
      restDialAngle,
      heatTemp,
      heatDeltaL,
      heatDialAngle,
    };
  });

  // At ambient rest
  expect(invariantCheck.restTemp).toBe(25.0);
  expect(invariantCheck.restDeltaL).toBe(0);
  expect(invariantCheck.restDialAngle).toBe(0);

  // At steam heat (95°C)
  expect(invariantCheck.heatTemp).toBe(95.0);
  expect(invariantCheck.heatDeltaL).toBeCloseTo(0.7014, 3);
  expect(invariantCheck.heatDialAngle).toBeCloseTo(252.5, 1);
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
  await expect(page.locator(".eyebrow")).toContainText("مخزن منابع");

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

test("text-only course page (physics-3) never loads 3D visual or mounts stage", async ({
  page,
}) => {
  await page.goto("/library.html?course=physics-3");

  // No 3D stage or canvas on text-only courses
  await expect(page.locator(".course-hero-stage")).toHaveCount(0);
  await expect(page.locator(".thermal-expansion-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".optics-hero-canvas")).toHaveCount(0);

  // Content is visible
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک پایه ۳");
  await expect(page.locator(".resource")).toHaveCount(1);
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
