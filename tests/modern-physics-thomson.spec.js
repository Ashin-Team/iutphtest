import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Correctness & Smoke Test (Single Allowed Smoke Test)
// ============================================================================

test("Thomson pure scientific model verifies Helmholtz magnetic field B(I)=kI, electron acceleration v(V), Lorentz radius r(V,I), specific charge recovery from r and slope, and input boundary guards @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const {
      THOMSON_CONSTANTS,
      THOMSON_MODEL_ANCHORS,
      computeHelmholtzCenterField,
      calculateElectronSpeed,
      calculateElectronOrbitRadius,
      calculateSpecificChargeFromRadius,
      calculateSpecificChargeFromSlope,
      calculateIdealCurrentForRadius,
      sampleThomsonCycle,
      computeThomsonGeometry,
    } = await import("/src/courseVisuals/modernPhysicsThomson.ts");

    const V = THOMSON_CONSTANTS.defaultAcceleratingVoltageV; // 250.0 V
    const emRef = THOMSON_CONSTANTS.electronSpecificChargeMagnitude; // 1.75882000838e11 C/kg
    const k = THOMSON_CONSTANTS.helmholtzFieldFactorK;

    // 01. Helmholtz Field Linear Scaling B = k * I
    const b0 = computeHelmholtzCenterField(0.0);
    const b1 = computeHelmholtzCenterField(1.0);
    const b2 = computeHelmholtzCenterField(2.0);
    const bLinear = Math.abs(b2 - 2 * b1) < 1e-12 && Math.abs(b1 - k) < 1e-12 && b0 === 0;

    // 02. Non-relativistic Electron Speed v = sqrt(2 * (e/m) * V)
    const speed = calculateElectronSpeed(V);
    const speedExpected = Math.sqrt(2 * emRef * 250.0);
    const speedValid = Math.abs(speed - speedExpected) < 1e-3 && speed > 9.3e6 && speed < 9.4e6;

    // 03. Orbit Radius r(V, I) at Known Benchmark Points
    const r1 = calculateElectronOrbitRadius(V, 1.0);
    const r17 = calculateElectronOrbitRadius(V, 1.7);
    const r2 = calculateElectronOrbitRadius(V, 2.0);

    const radiusBenchmarksValid =
      r1 !== null &&
      r17 !== null &&
      r2 !== null &&
      Math.abs(r1 * 100.0 - 6.842) < 0.01 &&
      Math.abs(r17 * 100.0 - 4.025) < 0.01 &&
      Math.abs(r2 * 100.0 - 3.421) < 0.01;

    // 04. Inverse Monotonicity: Increasing I decreases r
    const monotonicCurrent = r1 > r17 && r17 > r2;

    // 05. Specific Charge Recovery from Single Measurement (V, I, r)
    const recoveredEM1 = calculateSpecificChargeFromRadius(V, 1.0, r1);
    const recoveredEM17 = calculateSpecificChargeFromRadius(V, 1.7, r17);
    const recoveredEM2 = calculateSpecificChargeFromRadius(V, 2.0, r2);
    const emRecoveryValid =
      Math.abs(recoveredEM1 - emRef) / emRef < 1e-6 &&
      Math.abs(recoveredEM17 - emRef) / emRef < 1e-6 &&
      Math.abs(recoveredEM2 - emRef) / emRef < 1e-6;

    // 06. Specific Charge Recovery from Slope s = dI / d(1/r)
    const sIdeal = Math.sqrt((2 * V) / emRef) / k;
    const recoveredFromSlope = calculateSpecificChargeFromSlope(V, sIdeal);
    const slopeRecoveryValid = Math.abs(recoveredFromSlope - emRef) / emRef < 1e-6;

    // 07. Current Inversion Solver
    const solvedCurrent17 = calculateIdealCurrentForRadius(V, r17);
    const currentInversionValid = Math.abs(solvedCurrent17 - 1.7) < 1e-6;

    // 08. Input Guards and Non-Physical Inputs
    const guardsValid =
      calculateElectronSpeed(0) === 0 &&
      calculateElectronSpeed(-100) === 0 &&
      calculateElectronOrbitRadius(V, 0) === null &&
      calculateElectronOrbitRadius(V, -0.0) === null &&
      calculateElectronOrbitRadius(0, 1.0) === null &&
      calculateElectronOrbitRadius(-250, 1.0) === null &&
      calculateSpecificChargeFromRadius(V, 0, 0.05) === null &&
      calculateSpecificChargeFromRadius(V, 1.0, 0) === null &&
      calculateSpecificChargeFromSlope(V, 0) === null &&
      calculateIdealCurrentForRadius(V, 0) === null;

    // 09. Deterministic Cycle Sampling (starts active at t=0 in 1.70 A benchmark)
    const sample0 = sampleThomsonCycle(0.0);
    const sampleRepeat = sampleThomsonCycle(0.0);
    const sampleLarge = sampleThomsonCycle(4.6);
    const samplingValid =
      sample0.currentA === 1.7 &&
      sample0.isBeamActive === true &&
      Math.abs(sample0.radiusCm - 4.025) < 0.01 &&
      Math.abs(sample0.diameterCm - 8.05) < 0.02 &&
      sample0.radiusM === sampleRepeat.radiusM &&
      sampleLarge.currentA === 1.0 &&
      sampleLarge.radiusM > sample0.radiusM;

    // 10. Geometry Diagnostics: Trajectory inside Bulb Envelope & Coaxial Coils
    const geom0 = computeThomsonGeometry(sample0);
    const geomValid =
      geom0.isOrbitInsideBulb === true &&
      geom0.orbitRadiusWorld > 0 &&
      geom0.coilSeparationWorld === 1.5 &&
      geom0.gunMuzzleWorld.x === THOMSON_MODEL_ANCHORS.gunMuzzleX &&
      geom0.gunMuzzleWorld.y === THOMSON_MODEL_ANCHORS.gunMuzzleY &&
      geom0.bulbCenterWorld.y === THOMSON_MODEL_ANCHORS.bulbCenterY;

    return {
      bLinear,
      speedValid,
      radiusBenchmarksValid,
      monotonicCurrent,
      emRecoveryValid,
      slopeRecoveryValid,
      currentInversionValid,
      guardsValid,
      samplingValid,
      geomValid,
    };
  });

  expect(results.bLinear).toBe(true);
  expect(results.speedValid).toBe(true);
  expect(results.radiusBenchmarksValid).toBe(true);
  expect(results.monotonicCurrent).toBe(true);
  expect(results.emRecoveryValid).toBe(true);
  expect(results.slopeRecoveryValid).toBe(true);
  expect(results.currentInversionValid).toBe(true);
  expect(results.guardsValid).toBe(true);
  expect(results.samplingValid).toBe(true);
  expect(results.geomValid).toBe(true);
});

// ============================================================================
// 2. Physical & Mathematical Invariant Tests
// ============================================================================

test("T02: Thomson orbit radius scales as sqrt(V) and is strictly inversely proportional to current", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const results = await page.evaluate(async () => {
    const { calculateElectronOrbitRadius } = await import("/src/courseVisuals/modernPhysicsThomson.ts");

    const r250 = calculateElectronOrbitRadius(250.0, 1.5);
    const r300 = calculateElectronOrbitRadius(300.0, 1.5);
    const r1000 = calculateElectronOrbitRadius(1000.0, 1.5);

    const expectedRatio300 = Math.sqrt(300.0 / 250.0);
    const actualRatio300 = r300 / r250;
    const actualRatio1000 = r1000 / r250;

    const r1A = calculateElectronOrbitRadius(250.0, 1.0);
    const r2A = calculateElectronOrbitRadius(250.0, 2.0);
    const halfRatio = r2A / r1A;

    return {
      ratio300Valid: Math.abs(actualRatio300 - expectedRatio300) < 1e-6,
      ratio1000Valid: Math.abs(actualRatio1000 - 2.0) < 1e-6,
      halvedValid: Math.abs(halfRatio - 0.5) < 1e-6,
    };
  });

  expect(results.ratio300Valid).toBe(true);
  expect(results.ratio1000Valid).toBe(true);
  expect(results.halvedValid).toBe(true);
});

test("T03: Smooth active cycle spans 1.00 A to 2.00 A continuously without dark standby or wrap discontinuity", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const results = await page.evaluate(async () => {
    const { sampleThomsonCycle, THOMSON_CONSTANTS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const T = THOMSON_CONSTANTS.cycleDurationSeconds;
    const steps = 120;
    const samples = [];
    for (let i = 0; i <= steps; i++) {
      samples.push(sampleThomsonCycle((i / steps) * T));
    }

    const phases = new Set(samples.map((s) => s.phase));
    const allPhasesVisited =
      phases.has("measurement-hold") &&
      phases.has("ramp-to-large") &&
      phases.has("large-orbit-hold") &&
      phases.has("ramp-to-compact") &&
      phases.has("compact-orbit-hold") &&
      phases.has("return-to-benchmark");

    let maxCurrentDelta = 0;
    let alwaysActive = true;
    let coherentRadius = true;

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      if (!s.isBeamActive || s.currentA < 0.99 || s.currentA > 2.01) alwaysActive = false;
      if (Math.abs(s.orbitRadiusModel - s.radiusM * THOMSON_CONSTANTS.modelScale) > 1e-6) {
        coherentRadius = false;
      }
      if (i > 0) {
        const delta = Math.abs(s.currentA - samples[i - 1].currentA);
        if (delta > maxCurrentDelta) maxCurrentDelta = delta;
      }
    }

    const startSample = sampleThomsonCycle(0.0);
    const endSample = sampleThomsonCycle(T);
    const loopSmooth =
      Math.abs(startSample.currentA - endSample.currentA) < 1e-6 &&
      Math.abs(startSample.indicatorOpacity - endSample.indicatorOpacity) < 1e-6 &&
      Math.abs(startSample.orbitRadiusModel - endSample.orbitRadiusModel) < 1e-6;

    return {
      allPhasesVisited,
      alwaysActive,
      coherentRadius,
      maxCurrentDeltaValid: maxCurrentDelta < 0.12,
      loopSmooth,
    };
  });

  expect(results.allPhasesVisited).toBe(true);
  expect(results.alwaysActive).toBe(true);
  expect(results.coherentRadius).toBe(true);
  expect(results.maxCurrentDeltaValid).toBe(true);
  expect(results.loopSmooth).toBe(true);
});

test("T04: First-frame paint matches active benchmark without initial shutoff jump, and orbit stays enclosed across all cycle timestamps", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const { sampleThomsonCycle, computeThomsonGeometry, THOMSON_MODEL_ANCHORS, THOMSON_CONSTANTS } =
      await import("/src/courseVisuals/modernPhysicsThomson.ts");

    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    const diagInitial = sim?.getFramingDiagnostics();

    // Check continuous containment & exact orbit-to-bulb horizontal alignment across holds and transitions
    const T = THOMSON_CONSTANTS.cycleDurationSeconds;
    const haloMargin = 0.03;
    let allOrbitsContained = true;
    let muzzleStationary = true;
    let maxCenterlineMismatchX = 0;
    let maxBottomMismatch = 0;

    const checkTimestamps = [0.0, 2.65, 4.6, 6.55, 8.5, 10.2];
    for (let i = 0; i <= 48; i++) {
      checkTimestamps.push((i / 48) * T);
    }

    for (const t of checkTimestamps) {
      const s = sampleThomsonCycle(t);
      const geom = computeThomsonGeometry(s);
      if (
        geom.gunMuzzleWorld.x !== THOMSON_MODEL_ANCHORS.gunMuzzleX ||
        geom.gunMuzzleWorld.y !== THOMSON_MODEL_ANCHORS.gunMuzzleY ||
        geom.gunMuzzleWorld.z !== THOMSON_MODEL_ANCHORS.gunMuzzleZ
      ) {
        muzzleStationary = false;
      }
      maxCenterlineMismatchX = Math.max(
        maxCenterlineMismatchX,
        Math.abs(geom.orbitCenterWorld.x - geom.bulbCenterWorld.x),
        Math.abs(geom.gunMuzzleWorld.x - geom.bulbCenterWorld.x),
      );
      maxBottomMismatch = Math.max(
        maxBottomMismatch,
        Math.hypot(
          geom.orbitCenterWorld.x - geom.gunMuzzleWorld.x,
          geom.orbitCenterWorld.y - geom.orbitRadiusWorld - geom.gunMuzzleWorld.y,
          geom.orbitCenterWorld.z - geom.gunMuzzleWorld.z,
        ),
      );
      if (geom.maxOrbitDistanceFromBulbCenter + haloMargin >= geom.bulbRadiusWorld) {
        allOrbitsContained = false;
      }
    }

    return {
      initialCurrent: diagInitial?.currentAppliedA ?? 0,
      muzzleStationary,
      allOrbitsContained,
      maxCenterlineMismatchX,
      maxBottomMismatch,
    };
  });

  expect(results.initialCurrent).toBeGreaterThan(0.95);
  expect(results.initialCurrent).toBeLessThanOrEqual(2.05);
  expect(results.muzzleStationary).toBe(true);
  expect(results.allOrbitsContained).toBe(true);
  expect(results.maxCenterlineMismatchX).toBeLessThanOrEqual(1e-6);
  expect(results.maxBottomMismatch).toBeLessThanOrEqual(1e-6);
});

// ============================================================================
// 3. UI, Staging, Accessibility & Lifecycle Tests
// ============================================================================

test("T05: Scene mounting: canvas mounts, stage has data-motion=running, data-ready=true and aria-hidden=true", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toBeVisible();
  await expect(stage).toHaveAttribute("aria-hidden", "true");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "running");

  const canvas = page.locator(".modern-physics-thomson-hero-canvas");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
});

test("T06: Core resource catalog renders immediately without waiting for WebGL", async ({ page }) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const catalog = page.locator("#catalog-section");
  await expect(catalog).toBeVisible();

  const resourceItems = page.locator("#course-catalog-items article.resource, #course-catalog-items .manual");
  await expect(resourceItems).toHaveCount(1);

  const title = page.locator(".course-hero h1");
  await expect(title).toHaveText("آزمایشگاه فیزیک جدید");
});

test("T07: WebGL failure fallback: cleans up failed canvas, shows static SVG, and sets data-ready=true", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    };
  });

  await page.goto("/library.html?course=lab-modern-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toHaveCount(0);

  const fallback = page.locator(".course-hero-stage .course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).not.toHaveAttribute("hidden");
  await expect(fallback.locator("svg")).toBeVisible();
  await expect(page.locator("#course-catalog-items")).toBeVisible();

  // Verify SVG fallback axis x=208 consistency across stem, aperture tangent (208, 218), orbit, and diameter cue
  const svgMetrics = await page.evaluate(() => {
    const svg = document.querySelector(".course-hero-stage .course-static-fallback svg");
    if (!svg) return null;
    const circles = Array.from(svg.querySelectorAll("circle")).filter((c) => c.getAttribute("r") === "34");
    const lines = Array.from(svg.querySelectorAll("line"));
    const stem = lines.find((l) => l.getAttribute("x1") === "208" && l.getAttribute("y1") === "270");
    const cue = lines.find((l) => l.getAttribute("y1") === "184" && l.getAttribute("y2") === "184");
    const aperture = Array.from(svg.querySelectorAll("ellipse")).find(
      (e) => e.getAttribute("rx") === "2.5",
    );
    const barrel = Array.from(svg.querySelectorAll("rect")).find((r) => r.getAttribute("y") === "213");
    const cueLabel = Array.from(svg.querySelectorAll("text")).find((t) =>
      t.textContent?.includes("8.05"),
    );

    return {
      orbitCxs: circles.map((c) => c.getAttribute("cx")),
      orbitCys: circles.map((c) => c.getAttribute("cy")),
      stemX: [stem?.getAttribute("x1"), stem?.getAttribute("x2")],
      apertureCx: aperture?.getAttribute("cx"),
      apertureCy: aperture?.getAttribute("cy"),
      barrelEnd: barrel ? Number(barrel.getAttribute("x")) + Number(barrel.getAttribute("width")) : -1,
      cueSpan: cue ? [cue.getAttribute("x1"), cue.getAttribute("x2")] : null,
      cueLabelX: cueLabel?.getAttribute("x"),
    };
  });

  expect(svgMetrics).toBeTruthy();
  expect(svgMetrics.orbitCxs).toEqual(["208", "208"]);
  expect(svgMetrics.orbitCys).toEqual(["184", "184"]);
  expect(svgMetrics.stemX).toEqual(["208", "208"]);
  expect(svgMetrics.apertureCx).toBe("208");
  expect(svgMetrics.apertureCy).toBe("218");
  expect(svgMetrics.barrelEnd).toBe(208);
  expect(svgMetrics.cueSpan).toEqual(["174", "242"]);
  expect(svgMetrics.cueLabelX).toBe("208");
});

test("T08: Prefers-reduced-motion: renders static settled frame and stays static across context restore", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-modern-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");

  const canvas = page.locator(".modern-physics-thomson-hero-canvas");
  await expect(canvas).toBeVisible();

  const state = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    return s?.__modernPhysicsThomsonSim?.getState();
  });
  expect(state).toBe("static");

  // Context loss + restore under reduced-motion must remain static, never resume RAF
  await page.evaluate(() => {
    const c = document.querySelector(".modern-physics-thomson-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextlost", { bubbles: true, cancelable: true }));
    c?.dispatchEvent(new Event("webglcontextrestored", { bubbles: true, cancelable: false }));
  });
  await expect(stage).toHaveAttribute("data-motion", "static");
});

test("T09: WebGL context loss, restore, visibility pause, and disposal lifecycle", async ({ page }) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const stage = page.locator(".course-hero-stage");

  // Context loss -> context-lost
  await page.evaluate(() => {
    const canvas = document.querySelector(".modern-physics-thomson-hero-canvas");
    canvas?.dispatchEvent(new Event("webglcontextlost", { bubbles: true, cancelable: true }));
  });
  await expect(stage).toHaveAttribute("data-motion", "context-lost");

  // Context restore -> running
  await page.evaluate(() => {
    const canvas = document.querySelector(".modern-physics-thomson-hero-canvas");
    canvas?.dispatchEvent(new Event("webglcontextrestored", { bubbles: true, cancelable: false }));
  });
  await expect(stage).toHaveAttribute("data-motion", "running");

  // Disposal cleans up canvas and hook idempotently
  const disposedState = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__modernPhysicsThomsonSim;
    if (!sim) return null;
    sim.dispose();
    sim.dispose();
    return {
      state: sim.getState(),
      canvasCount: document.querySelectorAll(".modern-physics-thomson-hero-canvas").length,
      hookClean: s.__modernPhysicsThomsonSim === undefined,
    };
  });

  expect(disposedState?.state).toBe("disposed");
  expect(disposedState?.canvasCount).toBe(0);
  expect(disposedState?.hookClean).toBe(true);
});

// ============================================================================
// 4. Responsive Framing, Containment & Non-Overlap Tests
// ============================================================================

const viewports = [
  { width: 320, height: 700, expectedMode: "mobile", label: "narrow-mobile" },
  { width: 360, height: 800, expectedMode: "mobile", label: "galaxy-a54" },
  { width: 375, height: 667, expectedMode: "mobile", label: "short-iphone" },
  { width: 390, height: 844, expectedMode: "mobile", label: "iphone-13" },
  { width: 430, height: 900, expectedMode: "mobile", label: "iphone-pro-max" },
  { width: 699, height: 900, expectedMode: "mobile", label: "pre-tablet-breakpoint" },
  { width: 700, height: 900, expectedMode: "tablet", label: "post-tablet-breakpoint" },
  { width: 768, height: 1024, expectedMode: "tablet", label: "tablet-portrait" },
  { width: 899, height: 900, expectedMode: "tablet", label: "pre-desktop-breakpoint" },
  { width: 900, height: 900, expectedMode: "desktop", label: "post-desktop-breakpoint" },
  { width: 1024, height: 768, expectedMode: "desktop", label: "small-laptop" },
  { width: 1280, height: 800, expectedMode: "desktop", label: "desktop-compact" },
  { width: 1366, height: 768, expectedMode: "desktop", label: "common-laptop" },
  { width: 1440, height: 900, expectedMode: "desktop", label: "desktop-target" },
  { width: 1920, height: 1080, expectedMode: "desktop", label: "desktop-wide" },
];

test("T11: 15-viewport responsive matrix: apparatus containment, zero horizontal overflow, and mobile overlay layering", async ({
  page,
}) => {
  await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(200);

  for (const vp of viewports) {
    const ctx = `${vp.width}x${vp.height} (${vp.label})`;
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(100);

    const layoutCheck = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      const copy = document.querySelector(".course-hero-copy");
      const cta = document.querySelector(".course-hero-actions a.button.primary");
      const diag = stage?.__modernPhysicsThomsonSim?.getFramingDiagnostics();

      const stageRect = stage?.getBoundingClientRect();
      const copyRect = copy?.getBoundingClientRect();
      const stageStyle = stage ? window.getComputedStyle(stage) : null;
      const copyStyle = copy ? window.getComputedStyle(copy) : null;
      const ctaRect = cta?.getBoundingClientRect();

      return {
        overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        diag,
        stageHeight: stageRect?.height ?? 0,
        stageTop: stageRect?.top ?? 0,
        stageBottom: stageRect?.bottom ?? 0,
        copyTop: copyRect?.top ?? 0,
        copyBottom: copyRect?.bottom ?? 0,
        stagePosition: stageStyle?.position ?? "",
        stagePointerEvents: stageStyle?.pointerEvents ?? "",
        stageZ: Number(stageStyle?.zIndex || 0),
        copyZ: Number(copyStyle?.zIndex || 0),
        ctaVisible: Boolean(ctaRect && ctaRect.width > 0 && ctaRect.height >= 44),
      };
    });

    expect(layoutCheck.overflow, ctx).toBe(true);
    expect(layoutCheck.diag, ctx).toBeTruthy();
    expect(layoutCheck.diag.layoutMode, ctx).toBe(vp.expectedMode);
    expect(layoutCheck.diag.isFullyContained, ctx).toBe(true);
    expect(layoutCheck.stageHeight, ctx).toBeGreaterThanOrEqual(250);
    expect(layoutCheck.stagePointerEvents, ctx).toBe("none");
    expect(layoutCheck.ctaVisible, ctx).toBe(true);

    if (vp.expectedMode !== "desktop") {
      // Mobile / tablet overlay: stage sits behind copy inside .course-hero-inner (not a separate block below)
      expect(layoutCheck.stagePosition, ctx).toBe("absolute");
      expect(layoutCheck.copyZ, ctx).toBeGreaterThan(layoutCheck.stageZ);
      expect(layoutCheck.stageTop, ctx).toBeLessThanOrEqual(layoutCheck.copyTop + 4);
      expect(layoutCheck.stageBottom, ctx).toBeGreaterThanOrEqual(layoutCheck.copyBottom - 4);
    }
  }
});

test("T12: Hero CTA button scrolls smoothly to catalog section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");

  const cta = page.locator(".course-hero-actions a.button.primary");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", "#catalog-section");
  await cta.click();
  await expect(page.locator("#catalog-section")).toBeVisible();
});

// ============================================================================
// 5. Real Transformed Mesh, Load Path & Behavioral Audits
// ============================================================================

test("T13: Complete mechanical load path audit via real transformed Box3 bounds (feet at Y=0, deck contact, controller inside base, contoured cradles)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(async () => {
    const { THREE, THOMSON_MODEL_ANCHORS } = await import("/src/courseVisuals/modernPhysicsThomson.ts");
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    scene.updateMatrixWorld(true);

    const boxOf = (name) => {
      const obj = scene.getObjectByName(name);
      if (!obj) return null;
      const b = new THREE.Box3().setFromObject(obj);
      return { minX: b.min.x, maxX: b.max.x, minY: b.min.y, maxY: b.max.y, minZ: b.min.z, maxZ: b.max.z };
    };

    // Check every solid mesh (excluding floor contactShadow) has minY >= 0
    let lowestSolidMinY = Infinity;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.name !== "contactShadow") {
        const b = new THREE.Box3().setFromObject(obj);
        if (b.min.y < lowestSolidMinY) lowestSolidMinY = b.min.y;
      }
    });

    const deck = boxOf("upperDeck");
    const ctrl = boxOf("thomsonController");
    const ctrlHousing = boxOf("controllerHousing");
    const cradle0 = boxOf("coilCradle_0");
    const cradle1 = boxOf("coilCradle_1");
    const socket = boxOf("tubeSocket");
    const foot0 = boxOf("footPad_0");
    const stem = boxOf("ceramicStem");
    const yoke = boxOf("gunMountYoke");
    const barrel = boxOf("gunBarrel");
    const aperture = boxOf("gunMuzzleAperture");
    const leadP = boxOf("internalLead_P");
    const leadN = boxOf("internalLead_N");
    const bulb = boxOf("glassEnvelopeFresnel");

    const bulbCenterX = bulb ? (bulb.minX + bulb.maxX) * 0.5 : THOMSON_MODEL_ANCHORS.assemblyX;
    const stemCenterX = stem ? (stem.minX + stem.maxX) * 0.5 : -99;
    const yokeCenterX = yoke ? (yoke.minX + yoke.maxX) * 0.5 : -99;
    const apertureCenterX = aperture ? (aperture.minX + aperture.maxX) * 0.5 : -99;
    const apertureCenterY = aperture ? (aperture.minY + aperture.maxY) * 0.5 : -99;

    // Physical contact & compact upstream extent (muzzle lies at bulbCenterX, so barrel extends upstream)
    const yokeBarrelOverlapX =
      yoke && barrel ? Math.min(yoke.maxX, barrel.maxX) - Math.max(yoke.minX, barrel.minX) : -1;
    const barrelExtentX = barrel ? barrel.maxX - barrel.minX : 99;

    // Verify open muzzle bore (no opaque cap blocking center exit)
    const barrelMesh = scene.getObjectByName("gunBarrel");
    const barrelPos = barrelMesh?.geometry?.getAttribute("position");
    let minMuzzleRadial = Infinity;
    if (barrelPos && barrelMesh) {
      const v = new THREE.Vector3();
      for (let i = 0; i < barrelPos.count; i++) {
        v.fromBufferAttribute(barrelPos, i).applyMatrix4(barrelMesh.matrixWorld);
        if (Math.abs(v.x - THOMSON_MODEL_ANCHORS.gunMuzzleX) < 0.005) {
          const r = Math.hypot(v.y - THOMSON_MODEL_ANCHORS.gunMuzzleY, v.z);
          if (r < minMuzzleRadial) minMuzzleRadial = r;
        }
      }
    }

    // Check internal leads and barrel stay strictly inside the glass bulb/neck envelope
    const maxRadiusFromCenter = (box) => {
      if (!box) return Infinity;
      let worst = 0;
      for (const x of [box.minX, box.maxX]) {
        for (const z of [box.minZ, box.maxZ]) {
          const r = Math.hypot(x - bulbCenterX, z);
          if (r > worst) worst = r;
        }
      }
      return worst;
    };

    // Check zero target reticle at 12/3/6/9 o'clock: no spacer rods at X=assemblyX or Y=bulbCenterY
    let hasCrosshairRod = false;
    scene.traverse((obj) => {
      if (obj.name.startsWith("shoulderSpacer_")) {
        const b = new THREE.Box3().setFromObject(obj);
        const cy = (b.min.y + b.max.y) * 0.5;
        const cx = (b.min.x + b.max.x) * 0.5;
        if (
          Math.abs(cx - THOMSON_MODEL_ANCHORS.assemblyX) < 0.05 ||
          Math.abs(cy - THOMSON_MODEL_ANCHORS.bulbCenterY) < 0.05
        ) {
          hasCrosshairRod = true;
        }
      }
    });

    return {
      lowestSolidMinY,
      footMinY: foot0?.minY ?? -1,
      deckMaxY: deck?.maxY ?? 0,
      ctrlMinY: ctrl?.minY ?? -1,
      ctrlMaxY: ctrl?.maxY ?? -1,
      ctrlHousingMinY: ctrlHousing?.minY ?? -1,
      ctrlHousingMaxY: ctrlHousing?.maxY ?? -1,
      cradle0MinY: cradle0?.minY ?? -1,
      cradle1MinY: cradle1?.minY ?? -1,
      socketMinY: socket?.minY ?? -1,
      stemMaxY: stem?.maxY ?? 0,
      yokeMinY: yoke?.minY ?? 10,
      yokeMaxY: yoke?.maxY ?? 0,
      barrelMinY: barrel?.minY ?? 10,
      barrelMaxX: barrel?.maxX ?? -99,
      bulbCenterX,
      stemCenterOffset: Math.abs(stemCenterX - bulbCenterX),
      yokeCenterOffset: Math.abs(yokeCenterX - bulbCenterX),
      apertureCenterOffset: Math.abs(apertureCenterX - bulbCenterX),
      apertureYErr: Math.abs(apertureCenterY - THOMSON_MODEL_ANCHORS.gunMuzzleY),
      yokeBarrelOverlapX,
      barrelExtentX,
      maxLeadNeckRadius: Math.max(maxRadiusFromCenter(leadP), maxRadiusFromCenter(leadN)),
      neckRadius: THOMSON_MODEL_ANCHORS.neckRadius,
      minMuzzleRadial,
      hasCrosshairRod,
    };
  });

  expect(audit).toBeTruthy();
  // Zero underground geometry (regression guard against V3 gauge below tabletop!)
  expect(audit.lowestSolidMinY).toBeGreaterThanOrEqual(-0.002);
  expect(audit.footMinY).toBeCloseTo(0.0, 2);
  // Controller and all its controls fit strictly within controller housing / above deckTopY
  expect(audit.ctrlMinY).toBeGreaterThanOrEqual(audit.deckMaxY - 0.01);
  expect(audit.ctrlMinY).toBeGreaterThanOrEqual(audit.ctrlHousingMinY - 0.002);
  expect(audit.ctrlMaxY).toBeLessThanOrEqual(audit.ctrlHousingMaxY + 0.002);
  // Cradles and tube socket rest flush on deck
  expect(audit.cradle0MinY).toBeCloseTo(audit.deckMaxY, 2);
  expect(audit.cradle1MinY).toBeCloseTo(audit.deckMaxY, 2);
  expect(audit.socketMinY).toBeCloseTo(audit.deckMaxY, 2);
  // Centered stem -> centered yoke -> compact upstream barrel -> centered muzzle aperture & open bore
  expect(audit.stemMaxY).toBeGreaterThanOrEqual(audit.yokeMinY - 0.002);
  expect(audit.yokeMaxY).toBeGreaterThanOrEqual(audit.barrelMinY - 0.002);
  expect(audit.yokeBarrelOverlapX).toBeGreaterThan(0.02);
  expect(audit.stemCenterOffset).toBeLessThan(1e-4);
  expect(audit.yokeCenterOffset).toBeLessThan(1e-4);
  expect(audit.apertureCenterOffset).toBeLessThan(1e-4);
  expect(audit.apertureYErr).toBeLessThan(1e-4);
  expect(Math.abs(audit.barrelMaxX - audit.bulbCenterX)).toBeLessThan(1e-4);
  expect(audit.barrelExtentX).toBeGreaterThan(0.08);
  expect(audit.barrelExtentX).toBeLessThanOrEqual(0.14);
  expect(audit.maxLeadNeckRadius).toBeLessThan(audit.neckRadius - 0.02);
  expect(audit.minMuzzleRadial).toBeGreaterThan(0.025);
  expect(audit.hasCrosshairRod).toBe(false);
});

test("T14: Real connected cable endpoints match transformed terminal anchors and clear bulb/floor", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const cableAudit = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;
    const stats = sim.getDiagnosticsStats();
    const { anchorRefs, cableEndpoints } = stats;

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    return {
      count: cableEndpoints.length,
      supplyStartMiss: dist(cableEndpoints[0].start, anchorRefs.ctrlPosTermPos),
      supplyEndMiss: dist(cableEndpoints[0].end, anchorRefs.frontCoilTermPos),
      bridgeStartMiss: dist(cableEndpoints[1].start, anchorRefs.frontCoilTermPos),
      bridgeEndMiss: dist(cableEndpoints[1].end, anchorRefs.rearCoilTermPos),
      returnStartMiss: dist(cableEndpoints[2].start, anchorRefs.rearCoilTermPos),
      returnEndMiss: dist(cableEndpoints[2].end, anchorRefs.ctrlNegTermPos),
      minCableY: Math.min(...cableEndpoints.map((c) => c.minY)),
    };
  });

  expect(cableAudit).toBeTruthy();
  expect(cableAudit.count).toBe(3);
  expect(cableAudit.supplyStartMiss).toBeLessThan(0.03);
  expect(cableAudit.supplyEndMiss).toBeLessThan(0.03);
  expect(cableAudit.bridgeStartMiss).toBeLessThan(0.03);
  expect(cableAudit.bridgeEndMiss).toBeLessThan(0.03);
  expect(cableAudit.returnStartMiss).toBeLessThan(0.03);
  expect(cableAudit.returnEndMiss).toBeLessThan(0.03);
  expect(cableAudit.minCableY).toBeGreaterThanOrEqual(0.32);
});

test("T15: Real beam BufferGeometry vertices (core and halo) center on bulb X axis, match analytical radius and aperture tangency", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const beamAudit = await page.evaluate(async () => {
    const { THREE, sampleThomsonCycle, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    scene.updateMatrixWorld(true);
    const coreMesh = scene.getObjectByName("beamCore");
    const haloMesh = scene.getObjectByName("beamHalo");
    const bulbMesh = scene.getObjectByName("glassEnvelopeFresnel");
    const apertureMesh = scene.getObjectByName("gunMuzzleAperture");
    const coreGeoInitial = coreMesh?.geometry;
    const haloGeoInitial = haloMesh?.geometry;

    const bulbBox = new THREE.Box3().setFromObject(bulbMesh);
    const bulbCenterWorldX = (bulbBox.min.x + bulbBox.max.x) * 0.5;
    const apertureCenterWorld = new THREE.Box3().setFromObject(apertureMesh).getCenter(new THREE.Vector3());

    const N = 84;
    const M = 8;

    const sliceWorldCenter = (mesh, sliceIdx) => {
      const posAttr = mesh.geometry.getAttribute("position");
      const v = new THREE.Vector3();
      const acc = new THREE.Vector3();
      const base = sliceIdx * (M + 1);
      // Average only unique radial vertices j = 0..M-1 (do not double-count seam vertex j = M)
      for (let j = 0; j < M; j++) {
        v.fromBufferAttribute(posAttr, base + j).applyMatrix4(mesh.matrixWorld);
        acc.add(v);
      }
      return acc.divideScalar(M);
    };

    const fullOrbitWorldCenter = (mesh) => {
      const acc = new THREE.Vector3();
      // Average only unique angular slices i = 0..N-1 (do not double-count wrap slice i = N)
      for (let i = 0; i < N; i++) {
        acc.add(sliceWorldCenter(mesh, i));
      }
      return acc.divideScalar(N);
    };

    const inspectSampleAtTime = (t) => {
      const s = sampleThomsonCycle(t);
      sim.setTimeOverride(t);
      scene.updateMatrixWorld(true);

      const coreStart = sliceWorldCenter(coreMesh, 0);
      const coreWrap = sliceWorldCenter(coreMesh, N);
      const coreRight = sliceWorldCenter(coreMesh, 21); // theta = pi/2
      const coreTop = sliceWorldCenter(coreMesh, 42); // theta = pi
      const coreLeft = sliceWorldCenter(coreMesh, 63); // theta = 3*pi/2
      const coreCenter = fullOrbitWorldCenter(coreMesh);

      const haloStart = sliceWorldCenter(haloMesh, 0);
      const haloWrap = sliceWorldCenter(haloMesh, N);
      const haloCenter = fullOrbitWorldCenter(haloMesh);

      // Measure max world distance of any vertex in beamHalo from bulb center
      const haloPos = haloMesh.geometry.getAttribute("position");
      const v = new THREE.Vector3();
      let maxDist = 0;
      for (let k = 0; k < haloPos.count; k++) {
        v.fromBufferAttribute(haloPos, k).applyMatrix4(haloMesh.matrixWorld);
        const dx = v.x - bulbCenterWorldX;
        const dy = v.y - THOMSON_MODEL_ANCHORS.bulbCenterY;
        const d = Math.hypot(dx, dy, v.z);
        if (d > maxDist) maxDist = d;
      }

      return {
        currentA: s.currentA,
        expectedRadius: s.orbitRadiusModel,
        measuredRadiusY: (coreTop.y - coreStart.y) * 0.5,
        measuredRadiusX: (coreRight.x - coreLeft.x) * 0.5,
        coreCenterOffsetX: Math.abs(coreCenter.x - bulbCenterWorldX),
        haloCenterOffsetX: Math.abs(haloCenter.x - bulbCenterWorldX),
        coreCenterOffsetY: Math.abs(coreCenter.y - s.orbitCenterModelY),
        haloCenterOffsetY: Math.abs(haloCenter.y - s.orbitCenterModelY),
        coreApertureErr: coreStart.distanceTo(apertureCenterWorld),
        haloApertureErr: haloStart.distanceTo(apertureCenterWorld),
        coreWrapGap: coreStart.distanceTo(coreWrap),
        haloWrapGap: haloStart.distanceTo(haloWrap),
        horizontalSymmetryErr: Math.abs((coreLeft.x + coreRight.x) * 0.5 - bulbCenterWorldX),
        maxHaloDist: maxDist,
        bulbRadius: THOMSON_MODEL_ANCHORS.bulbRadius,
      };
    };

    const samples = [
      inspectSampleAtTime(0.0), // 1.70 A hold
      inspectSampleAtTime(2.65), // ramp-to-large transition
      inspectSampleAtTime(4.6), // 1.00 A hold
      inspectSampleAtTime(6.55), // ramp-to-compact transition
      inspectSampleAtTime(8.5), // 2.00 A hold
    ];

    const statsBeforeHold = sim.getDiagnosticsStats();
    for (let i = 0; i < 6; i++) sim.setTimeOverride(0.0);
    const statsAfterHold = sim.getDiagnosticsStats();

    return {
      samples,
      at17: samples[0],
      at10: samples[2],
      at20: samples[4],
      sameCoreGeo: coreMesh.geometry === coreGeoInitial,
      sameHaloGeo: haloMesh.geometry === haloGeoInitial,
      readoutUpdatesDuringSameHold: statsAfterHold.readoutUpdateCount - statsBeforeHold.readoutUpdateCount - 1,
      geomCountStable: statsAfterHold.rendererGeometries === statsBeforeHold.rendererGeometries,
    };
  });

  expect(beamAudit).toBeTruthy();
  expect(beamAudit.at17.currentA).toBeCloseTo(1.7, 5);
  expect(beamAudit.at10.currentA).toBeCloseTo(1.0, 5);
  expect(beamAudit.at20.currentA).toBeCloseTo(2.0, 5);

  for (const state of beamAudit.samples) {
    expect(state.coreCenterOffsetX).toBeLessThanOrEqual(1e-4);
    expect(state.haloCenterOffsetX).toBeLessThanOrEqual(1e-4);
    expect(state.coreCenterOffsetY).toBeLessThanOrEqual(1e-4);
    expect(state.haloCenterOffsetY).toBeLessThanOrEqual(1e-4);
    expect(state.horizontalSymmetryErr).toBeLessThanOrEqual(1e-4);
    expect(state.coreApertureErr).toBeLessThanOrEqual(1e-4);
    expect(state.haloApertureErr).toBeLessThanOrEqual(1e-4);
    expect(state.coreWrapGap).toBeLessThanOrEqual(1e-4);
    expect(state.haloWrapGap).toBeLessThanOrEqual(1e-4);
    expect(Math.abs(state.measuredRadiusY - state.expectedRadius)).toBeLessThanOrEqual(1e-4);
    expect(Math.abs(state.measuredRadiusX - state.expectedRadius)).toBeLessThanOrEqual(1e-4);
    expect(state.maxHaloDist).toBeLessThan(state.bulbRadius);
  }
  expect(beamAudit.at10.measuredRadiusY).toBeGreaterThan(beamAudit.at17.measuredRadiusY);
  expect(beamAudit.at17.measuredRadiusY).toBeGreaterThan(beamAudit.at20.measuredRadiusY);
  expect(beamAudit.sameCoreGeo).toBe(true);
  expect(beamAudit.sameHaloGeo).toBe(true);
  expect(beamAudit.readoutUpdatesDuringSameHold).toBe(0);
  expect(beamAudit.geomCountStable).toBe(true);
});

test("T16: Schematic diameter cue endpoints, ticks, and label center on actual bulb/orbit centerline", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const cueAudit = await page.evaluate(async () => {
    const { THREE, sampleThomsonCycle, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    sim.setTimeOverride(0.0);
    const s = sampleThomsonCycle(0.0);
    const scene = sim.getScene();
    scene.updateMatrixWorld(true);
    const cueGroup = scene.getObjectByName("thomsonMeasurementCue");
    const cueLine = scene.getObjectByName("schematicDiameterCue");
    const cueLabel = scene.getObjectByName("schematicDiameterLabel");
    const bulbMesh = scene.getObjectByName("glassEnvelopeFresnel");
    const bulbBox = new THREE.Box3().setFromObject(bulbMesh);
    const bulbCenterX = (bulbBox.min.x + bulbBox.max.x) * 0.5;
    const pos = cueLine.geometry.getAttribute("position");
    const labelPos = new THREE.Vector3();
    cueLabel.getWorldPosition(labelPos);
    const diag = sim.getFramingDiagnostics();

    return {
      visibleAtHold: cueGroup.visible,
      bulbCenterX,
      leftX: pos.getX(0),
      rightX: pos.getX(1),
      upperBarMidX: (pos.getX(6) + pos.getX(7)) * 0.5,
      centerY: pos.getY(0),
      z: pos.getZ(0),
      labelX: labelPos.x,
      expectedLeftX: bulbCenterX - s.orbitRadiusModel,
      expectedRightX: bulbCenterX + s.orbitRadiusModel,
      expectedCenterY: s.orbitCenterModelY,
      currentAppliedA: diag.currentAppliedA,
      orbitRadiusCm: diag.orbitRadiusCm,
      expectedRadiusCm: s.radiusCm,
    };
  });

  expect(cueAudit).toBeTruthy();
  expect(cueAudit.visibleAtHold).toBe(true);
  expect(cueAudit.z).toBe(0.0);
  expect(cueAudit.leftX).toBeCloseTo(cueAudit.expectedLeftX, 4);
  expect(cueAudit.rightX).toBeCloseTo(cueAudit.expectedRightX, 4);
  expect((cueAudit.leftX + cueAudit.rightX) * 0.5).toBeCloseTo(cueAudit.bulbCenterX, 4);
  expect(cueAudit.upperBarMidX).toBeCloseTo(cueAudit.bulbCenterX, 4);
  expect(cueAudit.labelX).toBeCloseTo(cueAudit.bulbCenterX, 4);
  expect(cueAudit.centerY).toBeCloseTo(cueAudit.expectedCenterY, 4);
  expect(cueAudit.currentAppliedA).toBeCloseTo(1.7, 4);
  expect(cueAudit.orbitRadiusCm).toBeCloseTo(cueAudit.expectedRadiusCm, 4);
});

test("T17: Fixed frontal camera (yaw=pitch=roll=0) and zero mouse/touch sensitivity across animation frames", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const before = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__modernPhysicsThomsonSim;
    const cam = sim?.getCamera();
    const root = sim?.getScene()?.getObjectByName("thomsonRoot");
    return {
      pos: cam?.position.toArray(),
      rot: [cam?.rotation.x, cam?.rotation.y, cam?.rotation.z],
      rootRot: root?.rotation.toArray(),
    };
  });

  await page.mouse.move(150, 200);
  await page.mouse.move(480, 380);
  await page.waitForTimeout(250);

  const after = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__modernPhysicsThomsonSim;
    const cam = sim?.getCamera();
    const root = sim?.getScene()?.getObjectByName("thomsonRoot");
    return {
      pos: cam?.position.toArray(),
      rot: [cam?.rotation.x, cam?.rotation.y, cam?.rotation.z],
      rootRot: root?.rotation.toArray(),
    };
  });

  expect(after.pos).toEqual(before.pos);
  expect(Math.abs(after.rot[0])).toBeLessThan(1e-5);
  expect(Math.abs(after.rot[1])).toBeLessThan(1e-5);
  expect(Math.abs(after.rot[2])).toBeLessThan(1e-5);
  expect(after.rootRot).toEqual([0, 0, 0, "XYZ"]);
});
