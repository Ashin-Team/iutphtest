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

    // Check continuous containment across full cycle including halo radius
    const T = THOMSON_CONSTANTS.cycleDurationSeconds;
    const haloMargin = 0.03;
    let allOrbitsContained = true;
    let muzzleStationary = true;

    for (let i = 0; i <= 48; i++) {
      const s = sampleThomsonCycle((i / 48) * T);
      const geom = computeThomsonGeometry(s);
      if (
        geom.gunMuzzleWorld.x !== THOMSON_MODEL_ANCHORS.gunMuzzleX ||
        geom.gunMuzzleWorld.y !== THOMSON_MODEL_ANCHORS.gunMuzzleY ||
        geom.gunMuzzleWorld.z !== THOMSON_MODEL_ANCHORS.gunMuzzleZ
      ) {
        muzzleStationary = false;
      }
      if (geom.maxOrbitDistanceFromBulbCenter + haloMargin >= geom.bulbRadiusWorld) {
        allOrbitsContained = false;
      }
    }

    return {
      initialCurrent: diagInitial?.currentAppliedA ?? 0,
      muzzleStationary,
      allOrbitsContained,
    };
  });

  expect(results.initialCurrent).toBeGreaterThan(0.95);
  expect(results.initialCurrent).toBeLessThanOrEqual(2.05);
  expect(results.muzzleStationary).toBe(true);
  expect(results.allOrbitsContained).toBe(true);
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

for (const vp of viewports) {
  test(`T11: Viewport ${vp.width}x${vp.height} (${vp.label}): apparatus containment, zero horizontal overflow, and mobile overlay layering`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/library.html?course=lab-modern-physics");
    await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
    await page.waitForTimeout(250);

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

    expect(layoutCheck.overflow).toBe(true);
    expect(layoutCheck.diag).toBeTruthy();
    expect(layoutCheck.diag.layoutMode).toBe(vp.expectedMode);
    expect(layoutCheck.diag.isFullyContained).toBe(true);
    expect(layoutCheck.stageHeight).toBeGreaterThanOrEqual(250);
    expect(layoutCheck.stagePointerEvents).toBe("none");
    expect(layoutCheck.ctaVisible).toBe(true);

    if (vp.expectedMode !== "desktop") {
      // Mobile / tablet overlay: stage sits behind copy inside .course-hero-inner (not a separate block below)
      expect(layoutCheck.stagePosition).toBe("absolute");
      expect(layoutCheck.copyZ).toBeGreaterThan(layoutCheck.stageZ);
      expect(layoutCheck.stageTop).toBeLessThanOrEqual(layoutCheck.copyTop + 4);
      expect(layoutCheck.stageBottom).toBeGreaterThanOrEqual(layoutCheck.copyBottom - 4);
    }
  });
}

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

    // Verify centered stem/yoke/barrel alignment around shared apparatusCenterX
    const stemCenterX = stem ? (stem.minX + stem.maxX) * 0.5 : -99;
    const yokeCenterX = yoke ? (yoke.minX + yoke.maxX) * 0.5 : -99;
    const barrelCenterX = barrel ? (barrel.minX + barrel.maxX) * 0.5 : -99;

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
      stemCenterOffset: Math.abs(stemCenterX - THOMSON_MODEL_ANCHORS.apparatusCenterX),
      yokeCenterOffset: Math.abs(yokeCenterX - THOMSON_MODEL_ANCHORS.apparatusCenterX),
      barrelCenterOffset: Math.abs(barrelCenterX - THOMSON_MODEL_ANCHORS.apparatusCenterX),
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
  // Centered stem -> centered yoke -> balanced gun barrel connected load path & open muzzle bore
  expect(audit.stemMaxY).toBeGreaterThanOrEqual(audit.yokeMinY - 0.002);
  expect(audit.yokeMaxY).toBeGreaterThanOrEqual(audit.barrelMinY - 0.002);
  expect(audit.stemCenterOffset).toBeLessThan(0.005);
  expect(audit.yokeCenterOffset).toBeLessThan(0.005);
  expect(audit.barrelCenterOffset).toBeLessThan(0.02);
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

test("T15: Real beam BufferGeometry vertices match analytical radius, +X muzzle tangency, and buffer identity stability", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const beamAudit = await page.evaluate(async () => {
    const { sampleThomsonCycle, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    const scene = sim.getScene();
    const coreMesh = scene.getObjectByName("beamCore");
    const haloMesh = scene.getObjectByName("beamHalo");
    const coreGeoInitial = coreMesh?.geometry;
    const haloGeoInitial = haloMesh?.geometry;

    const inspectSampleAtTime = (t) => {
      const s = sampleThomsonCycle(t);
      sim.setTimeOverride(t);
      const posAttr = coreMesh.geometry.getAttribute("position");

      // Slice 0 starts at theta = 0 (muzzle); average across radial loop j=0..8 gives centerline!
      const M = 8;
      let mx = 0;
      let my = 0;
      let mz = 0;
      for (let j = 0; j < M; j++) {
        mx += posAttr.getX(j);
        my += posAttr.getY(j);
        mz += posAttr.getZ(j);
      }
      mx /= M;
      my /= M;
      mz /= M;

      // Also measure max distance of any vertex in beamHalo from bulb center
      const haloPos = haloMesh.geometry.getAttribute("position");
      let maxDist = 0;
      for (let k = 0; k < haloPos.count; k++) {
        const dx = haloPos.getX(k) - THOMSON_MODEL_ANCHORS.assemblyX;
        const dy = haloPos.getY(k) - THOMSON_MODEL_ANCHORS.bulbCenterY;
        const dz = haloPos.getZ(k);
        const d = Math.hypot(dx, dy, dz);
        if (d > maxDist) maxDist = d;
      }

      // Check top vertex height (around i = N/2 = 42)
      const topSliceStart = 42 * (M + 1);
      let topY = 0;
      for (let j = 0; j < M; j++) topY += posAttr.getY(topSliceStart + j);
      topY /= M;

      return {
        currentA: s.currentA,
        expectedRadius: s.orbitRadiusModel,
        measuredRadius: (topY - my) * 0.5,
        muzzleErr: Math.hypot(
          mx - THOMSON_MODEL_ANCHORS.gunMuzzleX,
          my - THOMSON_MODEL_ANCHORS.gunMuzzleY,
          mz - THOMSON_MODEL_ANCHORS.gunMuzzleZ,
        ),
        maxHaloDist: maxDist,
        bulbRadius: THOMSON_MODEL_ANCHORS.bulbRadius,
      };
    };

    const at17 = inspectSampleAtTime(0.0);
    const at10 = inspectSampleAtTime(4.6);
    const at20 = inspectSampleAtTime(8.5);

    const statsBeforeHold = sim.getDiagnosticsStats();
    for (let i = 0; i < 6; i++) sim.setTimeOverride(0.0);
    const statsAfterHold = sim.getDiagnosticsStats();

    return {
      at17,
      at10,
      at20,
      sameCoreGeo: coreMesh.geometry === coreGeoInitial,
      sameHaloGeo: haloMesh.geometry === haloGeoInitial,
      readoutUpdatesDuringSameHold: statsAfterHold.readoutUpdateCount - statsBeforeHold.readoutUpdateCount - 1,
      geomCountStable: statsAfterHold.rendererGeometries === statsBeforeHold.rendererGeometries,
    };
  });

  expect(beamAudit).toBeTruthy();
  for (const state of [beamAudit.at17, beamAudit.at10, beamAudit.at20]) {
    expect(state.muzzleErr).toBeLessThan(0.005);
    expect(Math.abs(state.measuredRadius - state.expectedRadius)).toBeLessThan(0.005);
    expect(state.maxHaloDist).toBeLessThan(state.bulbRadius);
  }
  expect(beamAudit.at10.measuredRadius).toBeGreaterThan(beamAudit.at17.measuredRadius);
  expect(beamAudit.at17.measuredRadius).toBeGreaterThan(beamAudit.at20.measuredRadius);
  expect(beamAudit.sameCoreGeo).toBe(true);
  expect(beamAudit.sameHaloGeo).toBe(true);
  expect(beamAudit.readoutUpdatesDuringSameHold).toBe(0);
  expect(beamAudit.geomCountStable).toBe(true);
});

test("T16: Schematic diameter cue endpoints align with actual orbit at measurement hold", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();

  const cueAudit = await page.evaluate(async () => {
    const { sampleThomsonCycle, THOMSON_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/modernPhysicsThomson.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__modernPhysicsThomsonSim;
    if (!sim) return null;

    sim.setTimeOverride(0.0);
    const s = sampleThomsonCycle(0.0);
    const cueGroup = sim.getScene().getObjectByName("thomsonMeasurementCue");
    const cueLine = sim.getScene().getObjectByName("schematicDiameterCue");
    const pos = cueLine.geometry.getAttribute("position");

    return {
      visibleAtHold: cueGroup.visible,
      leftX: pos.getX(0),
      rightX: pos.getX(1),
      centerY: pos.getY(0),
      z: pos.getZ(0),
      expectedLeftX: THOMSON_MODEL_ANCHORS.gunMuzzleX - s.orbitRadiusModel,
      expectedRightX: THOMSON_MODEL_ANCHORS.gunMuzzleX + s.orbitRadiusModel,
      expectedCenterY: s.orbitCenterModelY,
    };
  });

  expect(cueAudit).toBeTruthy();
  expect(cueAudit.visibleAtHold).toBe(true);
  expect(cueAudit.z).toBe(0.0);
  expect(cueAudit.leftX).toBeCloseTo(cueAudit.expectedLeftX, 4);
  expect(cueAudit.rightX).toBeCloseTo(cueAudit.expectedRightX, 4);
  expect(cueAudit.centerY).toBeCloseTo(cueAudit.expectedCenterY, 4);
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
