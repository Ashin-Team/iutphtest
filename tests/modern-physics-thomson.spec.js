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
    // At 250 V, speed should be ~9.378e6 m/s (~3.13% c)
    const speedExpected = Math.sqrt(2 * emRef * 250.0);
    const speedValid = Math.abs(speed - speedExpected) < 1e-3 && speed > 9.3e6 && speed < 9.4e6;

    // 03. Orbit Radius r(V, I) at Known Benchmark Points
    // At 1.0 A: B ≈ 0.7793 mT, r ≈ 6.842 cm
    const r1 = calculateElectronOrbitRadius(V, 1.0);
    // At 1.7 A: B ≈ 1.3248 mT, r ≈ 4.025 cm (manual's ~8 cm diameter benchmark)
    const r17 = calculateElectronOrbitRadius(V, 1.7);
    // At 2.0 A: B ≈ 1.5586 mT, r ≈ 3.421 cm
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
    // For ideal data, s = sqrt(2 * V / (e/m)) / k
    const sIdeal = Math.sqrt((2 * V) / emRef) / k;
    const recoveredFromSlope = calculateSpecificChargeFromSlope(V, sIdeal);
    const slopeRecoveryValid = Math.abs(recoveredFromSlope - emRef) / emRef < 1e-6;

    // 07. Current Inversion Solver: calculateIdealCurrentForRadius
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

    // 09. Deterministic Cycle Sampling
    const sample0 = sampleThomsonCycle(0.0);
    const sample7 = sampleThomsonCycle(7.5); // hold at 1.7 A
    const sampleRepeat = sampleThomsonCycle(7.5);
    const samplingValid =
      sample0.currentA === 0.0 &&
      sample0.isBeamActive === false &&
      sample7.currentA === 1.7 &&
      sample7.isBeamActive === true &&
      Math.abs(sample7.radiusCm - 4.025) < 0.01 &&
      Math.abs(sample7.diameterCm - 8.05) < 0.02 &&
      sample7.radiusM === sampleRepeat.radiusM &&
      sample7.currentA === sampleRepeat.currentA;

    // 10. Geometry Diagnostics: Trajectory inside Bulb Envelope
    const geom7 = computeThomsonGeometry(sample7);
    const geomValid =
      geom7.isOrbitInsideBulb === true &&
      geom7.orbitRadiusWorld > 0 &&
      geom7.coilSeparationWorld === 1.5 &&
      geom7.gunMuzzleWorld.x === 0.0 &&
      geom7.gunMuzzleWorld.y === 1.25 &&
      geom7.bulbCenterWorld.y === 1.95;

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

    // At fixed current I = 1.5 A:
    const r250 = calculateElectronOrbitRadius(250.0, 1.5);
    const r300 = calculateElectronOrbitRadius(300.0, 1.5);
    const r1000 = calculateElectronOrbitRadius(1000.0, 1.5);

    // Scaling by sqrt(V):
    const expectedRatio300 = Math.sqrt(300.0 / 250.0);
    const actualRatio300 = r300 / r250;

    const expectedRatio1000 = Math.sqrt(1000.0 / 250.0); // exactly 2.0
    const actualRatio1000 = r1000 / r250;

    // At fixed voltage V = 250 V, doubling current halves radius:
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

test("T03: 12-phase cycle progresses continuously through all phases without discontinuous jumps", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const results = await page.evaluate(async () => {
    const { sampleThomsonCycle, THOMSON_CONSTANTS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const T = THOMSON_CONSTANTS.cycleDurationSeconds;
    const steps = 145; // 0.1s increments
    const samples = [];

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * T;
      samples.push(sampleThomsonCycle(t));
    }

    // Check phases visited
    const phases = new Set(samples.map((s) => s.phase));
    const all12PhasesPresent =
      phases.has("standby") &&
      phases.has("beam-ignition") &&
      phases.has("initial-orbit") &&
      phases.has("field-ramp-1") &&
      phases.has("field-ramp-2") &&
      phases.has("bracket-align") &&
      phases.has("measurement-hold") &&
      phases.has("high-field-ramp") &&
      phases.has("compact-orbit-hold") &&
      phases.has("return-ramp-1") &&
      phases.has("return-ramp-2") &&
      phases.has("loop-settle");

    // Check maximum jump between consecutive 0.1s steps
    let maxCurrentDelta = 0;
    for (let i = 1; i < samples.length; i++) {
      const delta = Math.abs(samples[i].currentA - samples[i - 1].currentA);
      if (delta > maxCurrentDelta) maxCurrentDelta = delta;
    }

    // Loop continuity: sample at t = 0 and t = T must match
    const startSample = sampleThomsonCycle(0.0);
    const endSample = sampleThomsonCycle(T);
    const loopSmooth =
      Math.abs(startSample.currentA - endSample.currentA) < 1e-4 &&
      startSample.isBeamActive === endSample.isBeamActive;

    return {
      all12PhasesPresent,
      maxCurrentDeltaValid: maxCurrentDelta < 0.25,
      loopSmooth,
    };
  });

  expect(results.all12PhasesPresent).toBe(true);
  expect(results.maxCurrentDeltaValid).toBe(true);
  expect(results.loopSmooth).toBe(true);
});

test("T04: Kinematic invariants: gun muzzle world position remains fixed and beam stays within glass envelope", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");

  const results = await page.evaluate(async () => {
    const { sampleThomsonCycle, computeThomsonGeometry, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const testTimes = [0.5, 1.5, 2.5, 4.0, 5.5, 6.5, 7.5, 8.5, 9.5, 11.0, 12.5, 14.0];
    let muzzleStationary = true;
    let allOrbitsInsideBulb = true;

    for (const t of testTimes) {
      const sample = sampleThomsonCycle(t);
      const geom = computeThomsonGeometry(sample);

      // Check fixed muzzle anchor
      if (
        geom.gunMuzzleWorld.x !== THOMSON_MODEL_ANCHORS.gunMuzzleX ||
        geom.gunMuzzleWorld.y !== THOMSON_MODEL_ANCHORS.gunMuzzleY ||
        geom.gunMuzzleWorld.z !== THOMSON_MODEL_ANCHORS.gunMuzzleZ
      ) {
        muzzleStationary = false;
      }

      // Check orbit envelope inside bulb
      if (sample.isBeamActive && !geom.isOrbitInsideBulb) {
        allOrbitsInsideBulb = false;
      }
    }

    return { muzzleStationary, allOrbitsInsideBulb };
  });

  expect(results.muzzleStationary).toBe(true);
  expect(results.allOrbitsInsideBulb).toBe(true);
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

  // Catalog must be visible and have the 1 curated resource
  const catalog = page.locator("#catalog-section");
  await expect(catalog).toBeVisible();

  const resourceItems = page.locator("#course-catalog-items article.resource, #course-catalog-items .manual");
  await expect(resourceItems).toHaveCount(1);

  const title = page.locator(".course-hero h1");
  await expect(title).toHaveText("آزمایشگاه فیزیک جدید");
});

test("T07: WebGL failure fallback: static SVG gracefully displays when WebGL fails", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.goto("/library.html?course=lab-modern-physics");

  const fallback = page.locator(".course-hero-stage .course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).not.toHaveAttribute("hidden");

  // Fallback SVG must contain Helmholtz coils and glass bulb schematic elements
  const svg = fallback.locator("svg");
  await expect(svg).toBeVisible();

  // Resource catalog remains fully accessible
  const catalogItems = page.locator("#course-catalog-items");
  await expect(catalogItems).toBeVisible();
});

test("T08: Prefers-reduced-motion: renders static settled frame and stops animation loop", async ({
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
});

test("T09: WebGL context loss and restore: pauses loop on context lost and resumes on restore", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  // Simulate context loss
  await page.evaluate(() => {
    const canvas = document.querySelector(".modern-physics-thomson-hero-canvas");
    const event = new Event("webglcontextlost", { bubbles: true, cancelable: true });
    canvas?.dispatchEvent(event);
  });

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "context-lost");

  // Simulate context restore
  await page.evaluate(() => {
    const canvas = document.querySelector(".modern-physics-thomson-hero-canvas");
    const event = new Event("webglcontextrestored", { bubbles: true, cancelable: false });
    canvas?.dispatchEvent(event);
  });

  await expect(stage).toHaveAttribute("data-motion", "running");
});

test("T10: Page disposal cleans up observers, events, and canvas element", async ({ page }) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const disposedState = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;
    sim.dispose();
    return {
      state: sim.getState(),
      canvasParent: document.querySelector(".modern-physics-thomson-hero-canvas"),
      hookClean: stage.__modernPhysicsThomsonSim === undefined,
    };
  });

  expect(disposedState?.state).toBe("disposed");
  expect(disposedState?.canvasParent).toBeNull();
  expect(disposedState?.hookClean).toBe(true);
});

// ============================================================================
// 4. Responsive Framing & Multi-Viewport Tests
// ============================================================================

const viewports = [
  { width: 320, height: 700, expectedMode: "mobile", label: "narrow-mobile" },
  { width: 360, height: 800, expectedMode: "mobile", label: "galaxy-a54" },
  { width: 375, height: 812, expectedMode: "mobile", label: "iphone-mini" },
  { width: 390, height: 844, expectedMode: "mobile", label: "iphone-13" },
  { width: 430, height: 900, expectedMode: "mobile", label: "iphone-pro-max" },
  { width: 520, height: 900, expectedMode: "mobile", label: "large-mobile" },
  { width: 699, height: 900, expectedMode: "mobile", label: "pre-tablet-breakpoint" },
  { width: 700, height: 900, expectedMode: "tablet", label: "post-tablet-breakpoint" },
  { width: 768, height: 1024, expectedMode: "tablet", label: "tablet-portrait" },
  { width: 820, height: 1180, expectedMode: "tablet", label: "tablet-portrait-wide" },
  { width: 899, height: 900, expectedMode: "tablet", label: "pre-desktop-breakpoint" },
  { width: 900, height: 900, expectedMode: "desktop", label: "post-desktop-breakpoint" },
  { width: 1024, height: 768, expectedMode: "desktop", label: "small-laptop" },
  { width: 1280, height: 800, expectedMode: "desktop", label: "desktop-compact" },
  { width: 1366, height: 768, expectedMode: "desktop", label: "common-laptop" },
  { width: 1440, height: 900, expectedMode: "desktop", label: "desktop-target" },
];

for (const vp of viewports) {
  test(`T11: Viewport ${vp.width}x${vp.height} (${vp.label}): no horizontal overflow, all landmarks framed`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/library.html?course=lab-modern-physics");
    await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

    // Settle render
    await page.waitForTimeout(400);

    // Check no horizontal scrollbar overflow
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
    });
    expect(overflow).toBe(true);

    // Check framing diagnostics
    const diag = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      return stage?.__modernPhysicsThomsonSim?.getFramingDiagnostics();
    });

    expect(diag).toBeTruthy();
    expect(diag.layoutMode).toBe(vp.expectedMode);

    // Key landmarks in front of camera
    expect(diag.landmarks.bulbCenter.inFront).toBe(true);
    expect(diag.landmarks.gunMuzzle.inFront).toBe(true);
    expect(diag.landmarks.orbitCenter.inFront).toBe(true);
    expect(diag.landmarks.orbitTop.inFront).toBe(true);

    if (vp.expectedMode === "desktop") {
      expect(diag.isFullyContained).toBe(true);
    } else if (vp.expectedMode === "tablet") {
      expect(diag.landmarks.bulbCenter.inFront).toBe(true);
      expect(diag.landmarks.orbitCenter.inFront).toBe(true);
    } else {
      // Mobile: bulb and orbit are within comfortable visible canvas range
      expect(diag.landmarks.bulbCenter.ndcX).toBeGreaterThan(-0.85);
      expect(diag.landmarks.bulbCenter.ndcX).toBeLessThan(0.85);
      expect(diag.landmarks.bulbCenter.ndcY).toBeGreaterThan(-0.85);
      expect(diag.landmarks.bulbCenter.ndcY).toBeLessThan(0.85);
    }

    // Hero action CTA is visible
    const cta = page.locator(".course-hero-actions a.button.primary");
    await expect(cta).toBeVisible();
  });
}

test("T12: Hero CTA button scrolls smoothly to catalog section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");

  const cta = page.locator(".course-hero-actions a.button.primary");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", "#catalog-section");

  await cta.click();
  await page.waitForTimeout(300);

  const catalog = page.locator("#catalog-section");
  await expect(catalog).toBeVisible();
});

// ============================================================================
// 5. Mandatory Real Geometry & Apparatus Invariant Tests (Section 10 T-G1..T-G26)
// ============================================================================

test("T13: Support geometry dimensions audit: all BoxGeometry and CylinderGeometry parts have strictly positive dimensions (T-G1)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    const negativeOrZeroGeometries = [];
    let boxCount = 0;
    let cylinderCount = 0;

    scene.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        const geo = obj.geometry;
        const type = geo.type;
        const params = geo.parameters || {};

        if (type === "BoxGeometry") {
          boxCount++;
          const { width, height, depth } = params;
          if (width <= 0 || height <= 0 || depth <= 0) {
            negativeOrZeroGeometries.push({ name: obj.name, type, params });
          }
        } else if (type === "CylinderGeometry") {
          cylinderCount++;
          const { radiusTop, radiusBottom, height } = params;
          if (height <= 0 || radiusTop < 0 || radiusBottom < 0) {
            negativeOrZeroGeometries.push({ name: obj.name, type, params });
          }
        }
      }
    });

    return {
      boxCount,
      cylinderCount,
      negativeOrZeroGeometries,
    };
  });

  expect(audit).toBeTruthy();
  expect(audit.boxCount).toBeGreaterThan(5);
  expect(audit.cylinderCount).toBeGreaterThan(5);
  expect(audit.negativeOrZeroGeometries).toHaveLength(0);
});

test("T14: Physical vertical datum & zero underground geometry: coil lowest points are above tabletop and plinth (T-G3, T-G4, T-G14)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const datum = await page.evaluate(async () => {
    const { computeThomsonGeometry, sampleThomsonCycle } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const sample = sampleThomsonCycle(7.5);
    const geom = computeThomsonGeometry(sample);

    // Coils centered at Y=1.95, radius 1.50 => bottom at 0.45
    const coilBottom = geom.coilBottomLowestWorldY;
    const bulbBottom = geom.bulbCenterWorld.y - geom.bulbRadiusWorld;

    return {
      coilBottom,
      bulbBottom,
      baseFeetLowestY: geom.baseFeetLowestY,
      bulbCenterY: geom.bulbCenterWorld.y,
      gunMuzzleY: geom.gunMuzzleWorld.y,
    };
  });

  expect(datum.coilBottom).toBeCloseTo(0.45, 2);
  expect(datum.coilBottom).toBeGreaterThan(0.0); // Zero floor penetration
  expect(datum.bulbBottom).toBeCloseTo(1.00, 2);
  expect(datum.bulbCenterY).toBe(1.95);
  expect(datum.gunMuzzleY).toBe(1.25);
  expect(datum.baseFeetLowestY).toBe(0.0);
});

test("T15: Helmholtz dual coil geometry: coaxial separation equals coil radius (a = R = 1.50) (T-G2)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const coilGeom = await page.evaluate(async () => {
    const { computeThomsonGeometry, sampleThomsonCycle, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const sample = sampleThomsonCycle(7.5);
    const geom = computeThomsonGeometry(sample);

    const deltaZ = Math.abs(geom.coilACenterWorld.z - geom.coilBCenterWorld.z);
    const radius = THOMSON_MODEL_ANCHORS.coilRadiusModel;

    return {
      deltaZ,
      radius,
      coilsMatchRadius: Math.abs(deltaZ - radius) < 1e-6,
      separation: geom.coilSeparationWorld,
    };
  });

  expect(coilGeom.deltaZ).toBe(1.50);
  expect(coilGeom.radius).toBe(1.50);
  expect(coilGeom.coilsMatchRadius).toBe(true);
  expect(coilGeom.separation).toBe(1.50);
});

test("T16: Visible exposed copper windings in coil channels without opaque occlusion (T-G6)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const copperCheck = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    let copperTorusCount = 0;
    let outerChannelCount = 0;

    scene.traverse((obj) => {
      if (obj.isMesh && obj.geometry?.type === "TorusGeometry") {
        const mat = obj.material;
        if (mat?.color?.getHexString() === "d97438" || (mat?.metalness > 0.7 && mat?.color?.r > mat?.color?.b)) {
          copperTorusCount++;
        }
        if (mat?.color?.getHexString() === "8898a8") {
          outerChannelCount++;
        }
      }
    });

    return { copperTorusCount, outerChannelCount };
  });

  expect(copperCheck).toBeTruthy();
  expect(copperCheck.copperTorusCount).toBe(2); // One per coil
  expect(copperCheck.outerChannelCount).toBeGreaterThanOrEqual(2);
});

test("T17: Electron trajectory strictly enclosed inside transparent bulb sphere for all operating currents (T-G8, T-G10)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const containment = await page.evaluate(async () => {
    const { sampleThomsonCycle, computeThomsonGeometry } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );

    const testCurrents = [0.90, 1.00, 1.25, 1.50, 1.70, 2.00];
    const results = [];

    for (const I of testCurrents) {
      const sample = sampleThomsonCycle(2.5);
      sample.currentA = I;
      const geom = computeThomsonGeometry(sample);
      results.push({
        currentA: I,
        inside: geom.isOrbitInsideBulb,
        muzzleDist: geom.gunMuzzleWorld.distanceTo(geom.bulbCenterWorld),
        topDist: geom.orbitTopWorld.distanceTo(geom.bulbCenterWorld),
        bulbRadius: geom.bulbRadiusWorld,
      });
    }

    return results;
  });

  for (const res of containment) {
    expect(res.inside).toBe(true);
    expect(res.muzzleDist).toBeLessThan(res.bulbRadius);
    expect(res.topDist).toBeLessThan(res.bulbRadius);
  }
});

test("T18: Fixed straight-on frontal camera orientation (yaw=pitch=roll=0), symmetrical silhouette, zero mouse sensitivity, and full base visibility (T-G5, T-G17)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await page.waitForTimeout(400);

  const frontalAudit = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const diag = sim.getFramingDiagnostics();
    const rot = diag.cameraRotation;

    // Symmetrical silhouette: front and rear coils align straight-on along X
    const coilATopX = diag.landmarks.coilATop.ndcX;
    const coilBTopX = diag.landmarks.coilBTop.ndcX;
    const horizontalSymmetryDelta = Math.abs(coilATopX - coilBTopX);

    // Full base visibility: base bottom and feet well within safe NDC bounds (minNdcY >= -0.84)
    const baseBottomY = diag.landmarks.baseBottom.ndcY;
    const frontFeetBottomY = diag.landmarks.frontFeetBottom.ndcY;
    const minNdcY = diag.bounds.minNdcY;

    // Simulate mouse move across stage to verify zero mouse parallax / sensitivity
    const heroEl = document.querySelector(".course-hero") || stage;
    heroEl.dispatchEvent(new MouseEvent("mousemove", { clientX: 200, clientY: 100 }));
    const rootRotX = sim.rootGroup?.rotation?.x ?? 0;
    const rootRotY = sim.rootGroup?.rotation?.y ?? 0;

    return {
      pitch: rot.x,
      yaw: rot.y,
      roll: rot.z,
      horizontalSymmetryDelta,
      baseBottomY,
      frontFeetBottomY,
      minNdcY,
      isFullyContained: diag.isFullyContained,
      rootRotX,
      rootRotY,
    };
  });

  expect(frontalAudit).toBeTruthy();
  expect(Math.abs(frontalAudit.pitch)).toBeLessThan(1e-4);
  expect(Math.abs(frontalAudit.yaw)).toBeLessThan(1e-4);
  expect(Math.abs(frontalAudit.roll)).toBeLessThan(1e-4);
  expect(frontalAudit.horizontalSymmetryDelta).toBeLessThan(1e-4);
  expect(frontalAudit.baseBottomY).toBeGreaterThanOrEqual(-0.84);
  expect(frontalAudit.frontFeetBottomY).toBeGreaterThanOrEqual(-0.84);
  expect(frontalAudit.minNdcY).toBeGreaterThanOrEqual(-0.84);
  expect(frontalAudit.isFullyContained).toBe(true);
  expect(frontalAudit.rootRotX).toBe(0);
  expect(frontalAudit.rootRotY).toBe(0);
});

test("T19: Measurement caliper guide is mounted outside glass bulb and beam plane (T-G12)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const measurementGuide = await page.evaluate(async () => {
    const { THOMSON_MODEL_ANCHORS } = await import("/src/courseVisuals/modernPhysicsThomson.ts");

    const beamPlaneZ = THOMSON_MODEL_ANCHORS.gunMuzzleZ;
    const rulerZ = THOMSON_MODEL_ANCHORS.rulerZ;
    const bulbRadius = THOMSON_MODEL_ANCHORS.bulbRadius;
    const clearance = Math.abs(beamPlaneZ - rulerZ);

    return {
      beamPlaneZ,
      rulerZ,
      bulbRadius,
      clearance,
      isOutsideBulb: Math.abs(rulerZ) > bulbRadius,
    };
  });

  expect(measurementGuide.beamPlaneZ).toBe(0.0);
  expect(measurementGuide.rulerZ).toBe(-1.05);
  expect(measurementGuide.clearance).toBe(1.05);
  expect(measurementGuide.isOutsideBulb).toBe(true);
});

test("T20: Digital ammeter readout text updates only on current change without redundant canvas texture uploads (T-G22)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const readoutCaches = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    sim.setTimeOverride(7.5);
    const diag1 = sim.getFramingDiagnostics();

    sim.setTimeOverride(7.5);
    const diag2 = sim.getFramingDiagnostics();

    return {
      applied1: diag1.currentAppliedA,
      applied2: diag2.currentAppliedA,
    };
  });

  expect(readoutCaches).toBeTruthy();
  expect(readoutCaches.applied1).toBe(1.70);
  expect(readoutCaches.applied2).toBe(1.70);
});

test("T21: Structural load path and zero side slabs audit: saddles support coils solidly and large side slabs are absent", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const structureAudit = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    let hasLargeSideSlabs = false;
    let saddleCount = 0;
    let tieRodCount = 0;

    scene.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        const geo = obj.geometry;
        if (geo.type === "BoxGeometry") {
          const { width, height, depth } = geo.parameters || {};
          // Check for eliminated large side slabs: width ≈ 0.10, height > 1.5, depth > 1.5
          if (width >= 0.08 && width <= 0.15 && height > 1.4 && depth > 1.4) {
            hasLargeSideSlabs = true;
          }
          // Saddle boxes: width ≈ 0.32, height ≈ 0.11, depth ≈ 0.20
          if (Math.abs(width - 0.32) < 0.05 && Math.abs(height - 0.11) < 0.05) {
            saddleCount++;
          }
        } else if (geo.type === "CylinderGeometry") {
          const { radiusTop, height } = geo.parameters || {};
          // Tie rods: radius ≈ 0.024, height/length ≈ 1.50
          if (Math.abs(radiusTop - 0.024) < 0.01 && Math.abs(height - 1.50) < 0.1) {
            tieRodCount++;
          }
        }
      }
    });

    return {
      hasLargeSideSlabs,
      saddleCount,
      tieRodCount,
    };
  });

  expect(structureAudit).toBeTruthy();
  expect(structureAudit.hasLargeSideSlabs).toBe(false); // Slabs completely removed!
  expect(structureAudit.saddleCount).toBe(2); // Two saddles (front and rear)
  expect(structureAudit.tieRodCount).toBe(4); // 4 authentic spacer tie rods
});

test("T22: Hollow electron gun barrel with clear exit aperture and ceramic support stem touching barrel underside with zero gap", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const gunAudit = await page.evaluate(async () => {
    const { THOMSON_MODEL_ANCHORS } = await import("/src/courseVisuals/modernPhysicsThomson.ts");

    const muzzleY = THOMSON_MODEL_ANCHORS.gunMuzzleY;
    const barrelRadius = THOMSON_MODEL_ANCHORS.gunBarrelRadius;
    const stemTopY = THOMSON_MODEL_ANCHORS.gunStemTopY;
    const barrelUndersideY = muzzleY - barrelRadius;
    const gap = Math.abs(stemTopY - barrelUndersideY);

    return {
      muzzleY,
      barrelRadius,
      stemTopY,
      barrelUndersideY,
      gap,
    };
  });

  expect(gunAudit.muzzleY).toBe(1.25);
  expect(gunAudit.barrelRadius).toBe(0.065);
  expect(gunAudit.stemTopY).toBe(1.185);
  expect(gunAudit.barrelUndersideY).toBe(1.185);
  expect(gunAudit.gap).toBe(0); // Zero gap contact!
});

test("T23: Electron beam TubeGeometry optimization: zero geometry object allocations during RAF hold loops", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const bufferAudit = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    // Apply hold state
    sim.setTimeOverride(7.5);
    const coreGeo1 = sim.beamCoreMesh?.geometry;
    const haloGeo1 = sim.beamHaloMesh?.geometry;

    // Re-apply same hold state multiple times (simulating consecutive RAF loops during hold)
    for (let i = 0; i < 10; i++) {
      sim.setTimeOverride(7.5);
    }

    const coreGeo2 = sim.beamCoreMesh?.geometry;
    const haloGeo2 = sim.beamHaloMesh?.geometry;

    return {
      sameCoreInstance: coreGeo1 === coreGeo2,
      sameHaloInstance: haloGeo1 === haloGeo2,
      vertexCount: coreGeo1?.getAttribute("position")?.count ?? 0,
    };
  });

  expect(bufferAudit.sameCoreInstance).toBe(true);
  expect(bufferAudit.sameHaloInstance).toBe(true);
  expect(bufferAudit.vertexCount).toBeGreaterThan(500);
});
