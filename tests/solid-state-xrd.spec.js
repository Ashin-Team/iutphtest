import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Correctness & Physical Invariant Tests
// ============================================================================

test("XRD pure scientific model verifies Bragg's law, NIST SRM 640f Si peaks, selection rules, and bounded powder profile @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const {
      cubicPlaneSpacingAngstrom,
      braggTwoThetaDeg,
      siliconAllowedReflection,
      samplePowderIntensity,
      sampleXrdCycle,
      computeXrdGeometry,
      XRD_CONSTANTS,
      SILICON_REFERENCE_PEAKS,
    } = await import("/src/courseVisuals/solidStateXrd.ts");

    const a = XRD_CONSTANTS.siliconLatticeAngstrom; // 5.43114 Å
    const lambda = XRD_CONSTANTS.wavelengthAngstrom; // 1.5405929 Å (Cu Kα1)

    // 01. Bragg Law: calculate peak 2θ positions for Silicon powder reference
    // Reference NIST SRM 640f peak centers:
    // (111): 28.441°, (220): 47.301°, (311): 56.120°, (400): 69.127°, (331): 76.373°
    const nistTable = [
      { hkl: [1, 1, 1], nistDeg: 28.441 },
      { hkl: [2, 2, 0], nistDeg: 47.301 },
      { hkl: [3, 1, 1], nistDeg: 56.120 },
      { hkl: [4, 0, 0], nistDeg: 69.127 },
      { hkl: [3, 3, 1], nistDeg: 76.373 },
    ];

    const braggErrors = nistTable.map(({ hkl, nistDeg }) => {
      const d = cubicPlaneSpacingAngstrom(a, hkl[0], hkl[1], hkl[2]);
      const calcTwoTheta = braggTwoThetaDeg(d, lambda);
      const absErr = Math.abs(calcTwoTheta - nistDeg);
      return { hkl, d, calcTwoTheta, nistDeg, absErr };
    });

    const maxBraggError = Math.max(...braggErrors.map((e) => e.absErr));

    // 02. Invalid numerical inputs guard
    const invalidInputsGuarded =
      cubicPlaneSpacingAngstrom(0, 1, 1, 1) === null &&
      cubicPlaneSpacingAngstrom(-5.4, 1, 1, 1) === null &&
      cubicPlaneSpacingAngstrom(NaN, 1, 1, 1) === null &&
      cubicPlaneSpacingAngstrom(a, 0, 0, 0) === null &&
      braggTwoThetaDeg(0, lambda) === null &&
      braggTwoThetaDeg(-1, lambda) === null &&
      braggTwoThetaDeg(0.5, lambda) === null && // |lambda / 2d| > 1
      braggTwoThetaDeg(NaN, lambda) === null &&
      braggTwoThetaDeg(2.0, lambda, 0) === null; // order < 1

    // 03. Diamond-cubic selection rules for Silicon
    // Allowed: all odd, or all even with sum % 4 == 0
    const allowedCases = [
      siliconAllowedReflection(1, 1, 1),
      siliconAllowedReflection(2, 2, 0),
      siliconAllowedReflection(3, 1, 1),
      siliconAllowedReflection(4, 0, 0),
      siliconAllowedReflection(3, 3, 1),
      siliconAllowedReflection(4, 2, 2),
    ];
    const allAllowedPass = allowedCases.every(Boolean);

    // Forbidden: mixed parity or all even with sum = 4n+2
    const forbiddenCases = [
      siliconAllowedReflection(2, 0, 0), // sum = 2 (forbidden)
      siliconAllowedReflection(2, 2, 2), // sum = 6 (forbidden)
      siliconAllowedReflection(1, 0, 0), // mixed parity
      siliconAllowedReflection(1, 1, 0), // mixed parity
      siliconAllowedReflection(2, 1, 0), // mixed parity
      siliconAllowedReflection(2, 1, 1), // mixed parity
      siliconAllowedReflection(3, 1, 0), // mixed parity
      siliconAllowedReflection(0, 0, 0), // zero
    ];
    const allForbiddenPass = forbiddenCases.every((v) => v === false);

    // 04. Deterministic powder diffraction intensity profile
    const baseVal = samplePowderIntensity(20.0);
    const peak111Val = samplePowderIntensity(28.441);
    const peak220Val = samplePowderIntensity(47.301);
    const valleyVal = samplePowderIntensity(38.0);
    const forbidden200Angle = braggTwoThetaDeg(cubicPlaneSpacingAngstrom(a, 2, 0, 0), lambda);
    const forbidden200Val = samplePowderIntensity(forbidden200Angle);

    const intensityProfileValid =
      baseVal >= 0.02 &&
      baseVal <= 0.05 &&
      peak111Val > 0.95 && // 100% relative peak
      peak220Val > 0.50 && // 55% relative peak
      valleyVal < 0.10 && // background between peaks
      forbidden200Val < 0.10 && // no fake peak at forbidden 200
      Math.abs(samplePowderIntensity(28.441) - samplePowderIntensity(28.441)) === 0;

    // 05. XRD State Machine across complete 16s cycle
    const sInit = sampleXrdCycle(0.5);
    const sScanStart = sampleXrdCycle(1.5);
    const sScanMid = sampleXrdCycle(7.0);
    const sScanEnd = sampleXrdCycle(12.4);
    const sHold = sampleXrdCycle(13.0);
    const sReturn = sampleXrdCycle(15.0);
    const sWrap = sampleXrdCycle(16.0);

    const stateMachineValid =
      sInit.phase === "initial" &&
      sInit.twoThetaDeg === 20.0 &&
      sScanStart.phase === "scan" &&
      sScanMid.phase === "scan" &&
      sScanMid.twoThetaDeg > sScanStart.twoThetaDeg &&
      sScanEnd.phase === "scan" &&
      sScanEnd.twoThetaDeg > sScanMid.twoThetaDeg &&
      sHold.phase === "hold" &&
      sHold.twoThetaDeg === 82.0 &&
      sReturn.phase === "return" &&
      sReturn.twoThetaDeg < 82.0 &&
      sReturn.twoThetaDeg > 20.0 &&
      sWrap.twoThetaDeg === sInit.twoThetaDeg;

    // 06. Kinematic angular invariants: theta = twoTheta / 2 for all frames
    const thetaSymmetry = [sInit, sScanMid, sHold, sReturn].every(
      (s) => Math.abs(s.thetaDeg - s.twoThetaDeg * 0.5) < 1e-9,
    );

    return {
      braggErrors,
      maxBraggError,
      invalidInputsGuarded,
      allAllowedPass,
      allForbiddenPass,
      intensityProfileValid,
      stateMachineValid,
      thetaSymmetry,
    };
  });

  // Verify all physics assertions
  expect(results.maxBraggError).toBeLessThan(0.02); // Maximum error against NIST < 0.02 degrees!
  expect(results.invalidInputsGuarded).toBe(true);
  expect(results.allAllowedPass).toBe(true);
  expect(results.allForbiddenPass).toBe(true);
  expect(results.intensityProfileValid).toBe(true);
  expect(results.stateMachineValid).toBe(true);
  expect(results.thetaSymmetry).toBe(true);
});

test("XRD 3D apparatus verifies fixed source, circular detector orbit, sample pivot stability, and beam geometry invariants", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const invariantResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const { sampleXrdCycle, XRD_CONSTANTS } = await import("/src/courseVisuals/solidStateXrd.ts");

    // Test across several representative poses in the scan:
    // 1. Initial pose at 20°
    // 2. (111) peak at 28.441° (t = 3.0s)
    // 3. (220) peak at 47.301° (t = 6.35s)
    // 4. (400) peak at 69.127° (t = 10.22s)
    // 5. Final hold at 82° (t = 13.0s)
    const testTimes = [0.5, 3.0, 6.35, 10.22, 13.0];
    const snapshots = testTimes.map((t) => {
      const sample = sampleXrdCycle(t);
      sim.applyPhysicalState(sample);
      const inv = sim.getApparatusInvariants();
      const diag = sim.getFramingDiagnostics();
      return { t, sample, inv, diag };
    });

    return { snapshots, rExpected: XRD_CONSTANTS.detectorRadius };
  });

  expect(invariantResults).not.toBeNull();
  const { snapshots, rExpected } = invariantResults;

  for (const snap of snapshots) {
    const { inv, diag } = snap;

    // 01. Specimen pivot must not drift from (0, 0.05, 0)
    expect(inv.samplePivotDrift).toBeLessThan(1e-4);

    // 02. Detector radius from pivot P must equal R_detector across entire scan
    expect(inv.detectorRadiusError).toBeLessThan(1e-4);

    // 03. Source must remain completely stationary throughout
    expect(inv.sourceStationaryError).toBeLessThan(1e-4);

    // 04. Glancing incident angle and glancing diffracted angle must be exactly symmetric (theta)
    expect(inv.glancingSymmetryErrorDeg).toBeLessThan(1e-4);

    // 05. Theta / TwoTheta ratio must strictly be 0.5
    expect(inv.thetaTwoThetaRatio).toBeCloseTo(0.5, 4);

    // 06. All major landmarks must remain in front of the camera
    expect(diag.landmarks.sampleCenter.inFront).toBe(true);
    expect(diag.landmarks.sourceHousing.inFront).toBe(true);
    expect(diag.landmarks.detectorStart.inFront).toBe(true);
    expect(diag.landmarks.detectorEnd.inFront).toBe(true);
  }
});

test("XRD hero verifies static reduced-motion pose, WebGL fallback SVG, and full disposal lifecycle", async ({
  page,
}) => {
  // 1. Reduced-motion test
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-solid-state");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");

  const reducedMotionState = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__solidStateXrdSim;
    if (!sim) return null;
    return {
      state: sim.getState(),
      inv: sim.getApparatusInvariants(),
    };
  });

  expect(reducedMotionState).not.toBeNull();
  expect(reducedMotionState.state).toBe("static");
  // In reduced-motion, settled at (111) peak: elevated intensity > 0.9
  expect(reducedMotionState.inv.currentIntensity).toBeGreaterThan(0.9);

  // 2. Clean disposal test
  const disposedCleanly = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__solidStateXrdSim;
    if (!sim) return false;
    sim.dispose();
    return sim.getState() === "disposed" && s.querySelector("canvas") === null;
  });
  expect(disposedCleanly).toBe(true);

  // 3. Fallback SVG presence test
  await page.goto("/library.html?course=lab-solid-state");
  const fallbackSvg = page.locator(".course-hero-stage .course-static-fallback svg");
  await expect(fallbackSvg).toBeAttached();
});

test("lab-solid-state route preserves exactly 15 canonical resources and navigation integrity", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");

  // Verify breadcrumb and page title
  await expect(page).toHaveTitle(/آزمایشگاه حالت جامد/);
  const heading = page.locator(".course-hero-copy h1");
  await expect(heading).toHaveText("آزمایشگاه حالت جامد");

  // Verify course items count badge (15 files)
  const badge = page.locator(".course-hero-copy .badge");
  await expect(badge).toContainText("۱۵ منبع آموزشی");

  // Verify resource list renders exactly 15 curated items
  const resourceCards = page.locator("#course-catalog-items .resource");
  await expect(resourceCards).toHaveCount(15);

  // Verify primary CTA button is present and clickable
  const cta = page.locator(".course-hero-actions a.button.primary");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", "#catalog-section");
});
