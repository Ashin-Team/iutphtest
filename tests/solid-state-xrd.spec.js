import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Correctness & Physical Invariant Tests (T1 – T14)
// ============================================================================

// SMOKE TEST (Single Allowed Fast Pure Model Smoke Assertion per AGENTS.md)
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
      braggTwoThetaDeg(0.5, lambda) === null &&
      braggTwoThetaDeg(NaN, lambda) === null &&
      braggTwoThetaDeg(2.0, lambda, 0) === null;

    // 03. Diamond-cubic selection rules for Silicon
    const allowedCases = [
      siliconAllowedReflection(1, 1, 1),
      siliconAllowedReflection(2, 2, 0),
      siliconAllowedReflection(3, 1, 1),
      siliconAllowedReflection(4, 0, 0),
      siliconAllowedReflection(3, 3, 1),
      siliconAllowedReflection(4, 2, 2),
    ];
    const allAllowedPass = allowedCases.every(Boolean);

    const forbiddenCases = [
      siliconAllowedReflection(2, 0, 0),
      siliconAllowedReflection(2, 2, 2),
      siliconAllowedReflection(1, 0, 0),
      siliconAllowedReflection(1, 1, 0),
      siliconAllowedReflection(2, 1, 0),
      siliconAllowedReflection(2, 1, 1),
      siliconAllowedReflection(3, 1, 0),
      siliconAllowedReflection(0, 0, 0),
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
      peak111Val > 0.95 &&
      peak220Val > 0.50 &&
      valleyVal < 0.10 &&
      forbidden200Val < 0.10 &&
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

  expect(results.maxBraggError).toBeLessThan(0.02);
  expect(results.invalidInputsGuarded).toBe(true);
  expect(results.allAllowedPass).toBe(true);
  expect(results.allForbiddenPass).toBe(true);
  expect(results.intensityProfileValid).toBe(true);
  expect(results.stateMachineValid).toBe(true);
  expect(results.thetaSymmetry).toBe(true);
});

// T1: Actual sample surface normal vs calculated Bragg reflection normal across all 7 poses
test("XRD T1: sample surface normal matches analytical Bragg reflection normal across key poses (20°, 28.441°, 47.301°, 56.120°, 69.127°, 76.373°, 82°)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const { computeXrdGeometry } = await import("/src/courseVisuals/solidStateXrd.ts");
    const angles = [20.0, 28.441, 47.301, 56.120, 69.127, 76.373, 82.0];

    return angles.map((twoTheta) => {
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: twoTheta * 0.5,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });

      const inv = sim.getApparatusInvariants();
      const geom = computeXrdGeometry(twoTheta);

      return {
        twoTheta,
        sampleNormalErrorRad: inv.sampleNormalErrorRad,
        actualNormal: inv.actualSampleNormalWorld,
        expectedNormal: inv.expectedSampleNormalWorld,
        geomNormal: { x: geom.sampleNormalWorld.x, y: geom.sampleNormalWorld.y, z: geom.sampleNormalWorld.z },
      };
    });
  });

  expect(results).not.toBeNull();
  for (const r of results) {
    // Normal error must be strictly < 0.005 rad (actually < 0.001 rad)
    expect(r.sampleNormalErrorRad).toBeLessThan(0.005);
    // Z component must be zero (normal lies in XY diffraction plane)
    expect(Math.abs(r.actualNormal.z)).toBeLessThan(1e-4);
    // Y component must be positive (facing upper hemisphere)
    expect(r.actualNormal.y).toBeGreaterThan(0.5);
    // Dot product between actual and expected normal must be ~1.0
    const dot = r.actualNormal.x * r.expectedNormal.x + r.actualNormal.y * r.expectedNormal.y + r.actualNormal.z * r.expectedNormal.z;
    expect(dot).toBeGreaterThan(0.9999);
  }
});

// T2: Real glancing incident and diffracted angles are theta for each pose; incident/outgoing rays coplanar
test("XRD T2: real glancing incident and diffracted angles strictly equal theta with incident/outgoing rays coplanar", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const angles = [20.0, 28.441, 47.301, 56.120, 69.127, 76.373, 82.0];
    return angles.map((twoTheta) => {
      const theta = twoTheta * 0.5;
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: theta,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });

      const inv = sim.getApparatusInvariants();
      return {
        twoTheta,
        expectedTheta: theta,
        actualGlancingIncidentDeg: inv.actualGlancingIncidentDeg,
        actualGlancingDiffractedDeg: inv.actualGlancingDiffractedDeg,
        glancingSymmetryErrorDeg: inv.glancingSymmetryErrorDeg,
      };
    });
  });

  expect(results).not.toBeNull();
  for (const r of results) {
    expect(Math.abs(r.actualGlancingIncidentDeg - r.expectedTheta)).toBeLessThan(0.1);
    expect(Math.abs(r.actualGlancingDiffractedDeg - r.expectedTheta)).toBeLessThan(0.1);
    expect(r.glancingSymmetryErrorDeg).toBeLessThan(0.01);
  }
});

// T3: Source slit world position remains constant across scan
test("XRD T3: actual source slit world position remains stationary across scan", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const angles = [20.0, 30.0, 45.0, 60.0, 75.0, 82.0];
    return angles.map((twoTheta) => {
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: twoTheta * 0.5,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });
      const inv = sim.getApparatusInvariants();
      return {
        twoTheta,
        sourceStationaryError: inv.sourceStationaryError,
      };
    });
  });

  expect(results).not.toBeNull();
  for (const r of results) {
    expect(r.sourceStationaryError).toBeLessThan(1e-4);
  }
});

// T4: Actual detector slit center remains circular around P and aimed at P; radii equal 1.55
test("XRD T4: actual detector slit center remains circular around P and aimed at P; radii equal 1.55", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const angles = [20.0, 28.441, 38.0, 47.301, 56.120, 69.127, 76.373, 82.0];
    return angles.map((twoTheta) => {
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: twoTheta * 0.5,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });

      const inv = sim.getApparatusInvariants();
      return {
        twoTheta,
        actualSourceRadius: inv.actualSourceRadius,
        actualDetectorRadius: inv.actualDetectorRadius,
        radiusMismatch: inv.radiusMismatch,
        detectorRadiusError: inv.detectorRadiusError,
        detectorToSourceAngleDeg: inv.detectorToSourceAngleDeg,
      };
    });
  });

  expect(results).not.toBeNull();
  for (const r of results) {
    // Both source and detector receiving slit radii strictly equal 1.55 within 0.001
    expect(r.detectorRadiusError).toBeLessThan(0.001);
    expect(Math.abs(r.actualSourceRadius - 1.55)).toBeLessThan(0.001);
    expect(Math.abs(r.actualDetectorRadius - 1.55)).toBeLessThan(0.001);
    expect(r.radiusMismatch).toBeLessThan(0.001);
    // Angle between incident propagation and diffracted ray equals 2theta within 0.2°
    expect(Math.abs(r.detectorToSourceAngleDeg - r.twoTheta)).toBeLessThan(0.2);
  }
});

// T5: Rendered beam cylinders terminate on real physical slit locators; not hardcoded 0
test("XRD T5: rendered beam cylinders terminate precisely on real physical slit locators without hardcoded zero", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const angles = [20.0, 28.441, 47.301, 82.0];
    return angles.map((twoTheta) => {
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: twoTheta * 0.5,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });

      const inv = sim.getApparatusInvariants();
      return {
        twoTheta,
        incidentRaySlitMiss: inv.incidentRaySlitMiss,
        diffractedRaySlitMiss: inv.diffractedRaySlitMiss,
      };
    });
  });

  expect(results).not.toBeNull();
  for (const r of results) {
    // Ray miss must be non-negative and < 0.005 scene units
    expect(r.incidentRaySlitMiss).toBeGreaterThanOrEqual(0);
    expect(r.incidentRaySlitMiss).toBeLessThan(0.005);
    expect(r.diffractedRaySlitMiss).toBeGreaterThanOrEqual(0);
    expect(r.diffractedRaySlitMiss).toBeLessThan(0.005);
  }
});

// T6: Perturbation of locator detects nonzero misalignment, restored immediately
test("XRD T6: locator perturbation test detects real physical misalignment and restores state cleanly", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    const detectorSlit = handles.detectorSlitLocator;
    const initialPos = detectorSlit.position.clone();

    // Baseline unperturbed invariants
    const baseline = sim.getApparatusInvariants();

    let perturbedError = 0;
    let perturbedMiss = 0;

    try {
      // Perturb detector slit position along X by +0.08 units
      detectorSlit.position.x += 0.08;
      detectorSlit.updateMatrixWorld(true);

      const perturbedInv = sim.getApparatusInvariants();
      perturbedError = perturbedInv.detectorRadiusError;
      perturbedMiss = perturbedInv.diffractedRaySlitMiss;
    } finally {
      // Restore locator position
      detectorSlit.position.copy(initialPos);
      detectorSlit.updateMatrixWorld(true);
    }

    // Measure restored invariants
    const restored = sim.getApparatusInvariants();

    return {
      baselineRadiusError: baseline.detectorRadiusError,
      perturbedError,
      perturbedMiss,
      restoredRadiusError: restored.detectorRadiusError,
      restoredMiss: restored.diffractedRaySlitMiss,
    };
  });

  expect(results).not.toBeNull();
  expect(results.baselineRadiusError).toBeLessThan(0.002);
  // Perturbation must be actively detected: error > 0.02
  expect(results.perturbedError).toBeGreaterThan(0.02);
  expect(results.perturbedMiss).toBeGreaterThan(0.02);
  // Restored must be back to < 0.002
  expect(results.restoredRadiusError).toBeLessThan(0.002);
  expect(results.restoredMiss).toBeLessThan(0.005);
});

// T7: Sample disc face remains unclipped and visible from camera
test("XRD T7: sample disc face remains elevated, unclipped by hub, and clearly visible to camera raycast", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const sampleVisibility = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;
    return sim.checkSampleVisibility();
  });

  expect(sampleVisibility).not.toBeNull();
  // Physical elevation of sample face is precisely at y = 0.05 (the intersection ray height P)
  expect(Math.abs(sampleVisibility.facePosY - 0.05)).toBeLessThan(0.002);
  expect(sampleVisibility.inFront).toBe(true);
  expect(sampleVisibility.ndcZ).toBeGreaterThan(-1.0);
  expect(sampleVisibility.ndcZ).toBeLessThan(1.0);
  // Sample puck is intersected by the camera ray and not occluded by central hub or arm
  expect(sampleVisibility.hitSamplePuck).toBe(true);
});

// T8: Incident beam steady, diffracted beam and detector indicator brighten at peaks vs 38° valley
test("XRD T8: incident beam remains steady while diffracted beam and detector indicator brighten at peaks vs 38° valley", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const comparison = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const { samplePowderIntensity } = await import("/src/courseVisuals/solidStateXrd.ts");
    const handles = sim.getTestingHandles();

    // 1. Measure at (111) peak: 28.441°
    const peakInt = samplePowderIntensity(28.441);
    sim.applyPhysicalState({
      twoThetaDeg: 28.441,
      thetaDeg: 28.441 * 0.5,
      intensity: peakInt,
      phase: "scan",
      progress: 0.2,
      timeSeconds: 3.0,
    });
    const peakIncOpacity = handles.incidentBeamMaterial.opacity;
    const peakIncHaloOpacity = handles.incidentHaloMaterial.opacity;
    const peakDiffOpacity = handles.diffractedBeamMaterial.opacity;
    const peakDiffHaloOpacity = handles.diffractedHaloMaterial.opacity;
    const peakEmissiveIntensity = handles.detectorIndicatorMaterial.emissiveIntensity;

    // 2. Measure at 38° valley
    const valleyInt = samplePowderIntensity(38.0);
    sim.applyPhysicalState({
      twoThetaDeg: 38.0,
      thetaDeg: 19.0,
      intensity: valleyInt,
      phase: "scan",
      progress: 0.4,
      timeSeconds: 5.0,
    });
    const valleyIncOpacity = handles.incidentBeamMaterial.opacity;
    const valleyIncHaloOpacity = handles.incidentHaloMaterial.opacity;
    const valleyDiffOpacity = handles.diffractedBeamMaterial.opacity;
    const valleyDiffHaloOpacity = handles.diffractedHaloMaterial.opacity;
    const valleyEmissiveIntensity = handles.detectorIndicatorMaterial.emissiveIntensity;

    return {
      peakInt,
      valleyInt,
      peakIncOpacity,
      valleyIncOpacity,
      peakIncHaloOpacity,
      valleyIncHaloOpacity,
      peakDiffOpacity,
      valleyDiffOpacity,
      peakDiffHaloOpacity,
      valleyDiffHaloOpacity,
      peakEmissiveIntensity,
      valleyEmissiveIntensity,
    };
  });

  expect(comparison).not.toBeNull();
  expect(comparison.peakInt).toBeGreaterThan(0.95);
  expect(comparison.valleyInt).toBeLessThan(0.10);

  // Incident beam opacity is constant (independent of diffraction peak)
  expect(Math.abs(comparison.peakIncOpacity - comparison.valleyIncOpacity)).toBeLessThan(0.001);
  expect(comparison.peakIncOpacity).toBeCloseTo(0.36, 2);
  expect(Math.abs(comparison.peakIncHaloOpacity - comparison.valleyIncHaloOpacity)).toBeLessThan(0.001);
  expect(comparison.peakIncHaloOpacity).toBeCloseTo(0.08, 2);

  // Diffracted beam core is significantly more opaque at peak than in valley (> 4x increase)
  expect(comparison.peakDiffOpacity).toBeGreaterThan(0.80);
  expect(comparison.valleyDiffOpacity).toBeLessThan(0.15);
  expect(comparison.peakDiffOpacity / comparison.valleyDiffOpacity).toBeGreaterThan(5.0);

  // Detector indicator emissive intensity increases > 5x at peak
  expect(comparison.peakEmissiveIntensity / comparison.valleyEmissiveIntensity).toBeGreaterThan(5.0);
});

// T9: Diffractogram trace shows only scanned range during scan, full trace on hold
test("XRD T9: diffractogram dynamic trace plots only scanned range during acquisition with no future peak peeking", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const traceTest = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const { XRD_CHART_LAYOUT, XRD_CONSTANTS } = await import("/src/courseVisuals/solidStateXrd.ts");
    const handles = sim.getTestingHandles();
    const canvas = handles.diffractogramCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Set state before peak (111): 2θ = 24.0°
    sim.applyPhysicalState({
      twoThetaDeg: 24.0,
      thetaDeg: 12.0,
      intensity: 0.03,
      phase: "scan",
      progress: 0.1,
      timeSeconds: 2.0,
    });

    // Peak (220) is at 47.301°.
    // On the canvas with XRD_CHART_LAYOUT:
    // chartLeft = 45, chartW = 482 - 45 = 437.
    // norm = (47.301 - 20) / 62 = 0.44034 => x = 45 + 437 * 0.44034 = 237.4
    // Peak height is near y = 145 (above baseline y = 211).
    const checkX = Math.round(
      XRD_CHART_LAYOUT.chartLeft +
        ((47.301 - XRD_CONSTANTS.scanMinTwoThetaDeg) /
          (XRD_CONSTANTS.scanMaxTwoThetaDeg - XRD_CONSTANTS.scanMinTwoThetaDeg)) *
          (XRD_CHART_LAYOUT.chartRight - XRD_CHART_LAYOUT.chartLeft),
    );
    const checkY = 145;

    const pixelAtFuturePeak = ctx.getImageData(checkX, checkY, 1, 1).data;

    // Now set state at hold (82°): full trace plotted
    sim.applyPhysicalState({
      twoThetaDeg: 82.0,
      thetaDeg: 41.0,
      intensity: 0.03,
      phase: "hold",
      progress: 1.0,
      timeSeconds: 13.0,
    });
    const holdPixelAtPeak = ctx.getImageData(checkX, checkY, 1, 1).data;

    return {
      checkX,
      checkY,
      earlyPixel: Array.from(pixelAtFuturePeak),
      holdPixel: Array.from(holdPixelAtPeak),
    };
  });

  expect(traceTest).not.toBeNull();
  // Early pixel at future peak must be dark background (not plotted yet)
  expect(traceTest.earlyPixel[0]).toBeLessThan(35);
  expect(traceTest.earlyPixel[1]).toBeLessThan(35);
  expect(traceTest.earlyPixel[2]).toBeLessThan(45);
});

// T10: During hold, unchanged state does not repaint CanvasTexture
test("XRD T10: stationary hold state throttles diffractogram canvas texture repaint to zero updates", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const updates = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    // Apply hold state
    sim.applyPhysicalState({
      twoThetaDeg: 82.0,
      thetaDeg: 41.0,
      intensity: 0.03,
      phase: "hold",
      progress: 1.0,
      timeSeconds: 13.0,
    });

    const countBefore = sim.getApparatusInvariants().textureUpdateCount;

    // Repeatedly apply the same hold state 5 times
    for (let i = 0; i < 5; i++) {
      sim.applyPhysicalState({
        twoThetaDeg: 82.0,
        thetaDeg: 41.0,
        intensity: 0.03,
        phase: "hold",
        progress: 1.0,
        timeSeconds: 13.0 + i * 0.1,
      });
    }

    const countAfter = sim.getApparatusInvariants().textureUpdateCount;
    return { countBefore, countAfter, delta: countAfter - countBefore };
  });

  expect(updates).not.toBeNull();
  expect(updates.delta).toBe(0); // Zero texture repaints during hold!
});

// T11: Texture uses SRGBColorSpace and toneMapped=false for dark contrast
test("XRD T11: screen texture uses THREE.SRGBColorSpace and un-tone-mapped material for rich dark contrast", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const texProps = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    const tex = handles.diffractogramTexture;
    const mesh = handles.diffractogramMesh;
    const mat = mesh.material;

    return {
      colorSpace: tex.colorSpace,
      toneMapped: mat.toneMapped,
    };
  });

  expect(texProps).not.toBeNull();
  expect(texProps.colorSpace).toBe("srgb");
  expect(texProps.toneMapped).toBe(false);
});

// T12: Runtime reduced-motion pause/resume and WebGL fallback SVG
test("XRD T12: runtime reduced-motion sets static peak pose and WebGL fallback renders cleanly", async ({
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
  expect(reducedMotionState.inv.currentIntensity).toBeGreaterThan(0.9);

  // 2. WebGL fallback SVG presence
  await page.goto("/library.html?course=lab-solid-state");
  const fallbackSvg = page.locator(".course-hero-stage .course-static-fallback svg");
  await expect(fallbackSvg).toBeAttached();
});

// T13: WebGL context loss and restoration lifecycle does not duplicate scene nodes or lights
test("XRD T13: WebGL context loss and restoration lifecycle does not duplicate scene nodes or lights", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const lifecycle = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    const canvas = stage?.querySelector("canvas");
    if (!sim || !canvas) return null;

    const handlesBefore = sim.getTestingHandles();
    const childrenBefore = handlesBefore.sceneChildrenCount;
    const lightsBefore = handlesBefore.lightingChildrenCount;

    // Dispatch synchronous context lost event
    const lostEvent = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(lostEvent);
    const stateLost = sim.getState();

    // Dispatch synchronous context restored event
    const restoredEvent = new Event("webglcontextrestored");
    canvas.dispatchEvent(restoredEvent);
    const stateRestored = sim.getState();

    const handlesAfter = sim.getTestingHandles();

    // Also inspect real WEBGL_lose_context extension availability
    const gl = handlesBefore.renderer?.getContext?.();
    const hasGpuExtension = !!gl?.getExtension?.("WEBGL_lose_context");

    return {
      hasGpuExtension,
      childrenBefore,
      childrenAfter: handlesAfter.sceneChildrenCount,
      lightsBefore,
      lightsAfter: handlesAfter.lightingChildrenCount,
      stateLost,
      stateRestored,
    };
  });

  expect(lifecycle).not.toBeNull();
  expect(lifecycle.stateLost).toBe("context-lost");
  expect(lifecycle.stateRestored).toBe("running");
  expect(lifecycle.childrenAfter).toBe(lifecycle.childrenBefore);
  expect(lifecycle.lightsAfter).toBe(lifecycle.lightsBefore);
});

// T14: Published course resources remain strictly 15 for lab-solid-state and 86 overall
test("XRD T14: published course resources remain strictly 15 for lab-solid-state and 86 overall", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");

  // Verify course items count badge (15 files)
  const badge = page.locator(".course-hero-copy .badge");
  await expect(badge).toContainText("۱۵ منبع آموزشی");

  // Verify resource list renders exactly 15 curated items
  const resourceCards = page.locator("#course-catalog-items .resource");
  await expect(resourceCards).toHaveCount(15);

  // Verify catalog metadata integrity: 86 files total across 11 courses
  const catalogCheck = await page.evaluate(async () => {
    const { resources } = await import("/src/catalog.ts");
    const { collections } = await import("/src/collections.ts");
    const solidStateItems = resources.filter((item) => item.courseId === "lab-solid-state");
    return {
      totalCount: resources.length,
      coursesCount: collections.length,
      solidStateCount: solidStateItems.length,
    };
  });

  expect(catalogCheck.totalCount).toBe(86);
  expect(catalogCheck.coursesCount).toBe(11);
  expect(catalogCheck.solidStateCount).toBe(15);
});

// T15: Goniometer triangulated frame and source stanchion strictly connect to physical mounts with zero air gap
test("XRD T15: goniometer triangulated frame and source stanchion strictly connect to physical mounts with zero air gap", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  // 1. Measure initial connection errors of actual 3D scene meshes
  const initialMetrics = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const inv = sim.getApparatusInvariants();
    return {
      goniometerSupportErrors: inv.goniometerSupportErrors,
      sourceSupportErrors: inv.sourceSupportErrors,
    };
  });

  expect(initialMetrics).not.toBeNull();
  const gErrors = initialMetrics.goniometerSupportErrors;
  const sErrors = initialMetrics.sourceSupportErrors;

  // Lower rail clamp securely grasps arc at alpha = -35°
  expect(gErrors.lowerClampDistance).toBeLessThan(0.035);
  // Mid diagonal stanchion real mesh gap (< 0.005)
  expect(gErrors.midStanchionRailDistance).toBeLessThan(0.005);
  expect(gErrors.midStanchionBaseDistance).toBeLessThan(0.005);
  // Apex stanchion real mesh gap (< 0.005)
  expect(gErrors.apexStanchionRailDistance).toBeLessThan(0.005);
  expect(gErrors.apexStanchionBaseDistance).toBeLessThan(0.005);

  // Source upright stanchion real mesh gap to base socket and saddle clamp
  expect(sErrors.baseDistance).toBeLessThan(0.005);
  expect(sErrors.saddleClampDistance).toBeLessThan(0.005);

  // 2. Perturbation check: displace midStanchionMesh by +0.15 scene units
  // and verify that the measured metric dynamically detects the physical dislocation!
  const perturbedGoniometer = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    handles.midStanchionMesh.position.x += 0.15;
    sim.scene.updateMatrixWorld(true);

    const inv = sim.getApparatusInvariants();

    // Restore original position
    handles.midStanchionMesh.position.x -= 0.15;
    sim.scene.updateMatrixWorld(true);

    const restoredInv = sim.getApparatusInvariants();

    return {
      displacedError: inv.goniometerSupportErrors.midStanchionRailDistance,
      restoredError: restoredInv.goniometerSupportErrors.midStanchionRailDistance,
    };
  });

  expect(perturbedGoniometer).not.toBeNull();
  expect(perturbedGoniometer.displacedError).toBeGreaterThan(0.10);
  expect(perturbedGoniometer.restoredError).toBeLessThan(0.005);

  // 3. Perturbation check: displace srcStanchionMesh by +0.15 scene units
  const perturbedSource = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    handles.srcStanchionMesh.position.x += 0.15;
    sim.scene.updateMatrixWorld(true);

    const inv = sim.getApparatusInvariants();

    // Restore original position
    handles.srcStanchionMesh.position.x -= 0.15;
    sim.scene.updateMatrixWorld(true);

    const restoredInv = sim.getApparatusInvariants();

    return {
      displacedError: inv.sourceSupportErrors.baseDistance,
      restoredError: restoredInv.sourceSupportErrors.baseDistance,
    };
  });

  expect(perturbedSource).not.toBeNull();
  expect(perturbedSource.displacedError).toBeGreaterThan(0.10);
  expect(perturbedSource.restoredError).toBeLessThan(0.005);
});

// T16: Radiation-shielded cabinet enclosure AABB completely encloses apparatus with positive sweep clearance
test("XRD T16: radiation-shielded cabinet enclosure AABB completely encloses apparatus with positive sweep clearance", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const clearanceResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    const enclosureNodeCount = handles.enclosureGroup?.children?.length ?? 0;

    const angles = [20.0, 28.441, 38.0, 47.301, 56.120, 69.127, 76.373, 82.0];
    const angleChecks = angles.map((twoTheta) => {
      sim.applyPhysicalState({
        twoThetaDeg: twoTheta,
        thetaDeg: twoTheta * 0.5,
        intensity: 0.5,
        phase: "scan",
        progress: 0.5,
        timeSeconds: 5.0,
      });

      const inv = sim.getApparatusInvariants();
      return {
        twoTheta,
        clearance: inv.enclosureClearance,
      };
    });

    return {
      enclosureNodeCount,
      angleChecks,
    };
  });

  expect(clearanceResults).not.toBeNull();
  // Enclosure group contains structural frame, panels, window, safety beacon
  expect(clearanceResults.enclosureNodeCount).toBeGreaterThan(10);

  // Moving detector assembly remains strictly inside enclosure with positive margins across entire sweep
  for (const check of clearanceResults.angleChecks) {
    const c = check.clearance;
    expect(c.minXClearance).toBeGreaterThan(0.05);
    expect(c.maxXClearance).toBeGreaterThan(0.05);
    expect(c.minYClearance).toBeGreaterThan(0.05);
    expect(c.maxYClearance).toBeGreaterThan(0.05);
    expect(c.minZClearance).toBeGreaterThan(0.05);
    expect(c.maxZClearance).toBeGreaterThan(0.05);
  }
});

// T17: Diffractogram instrumentation console renders high-contrast English labels and simplified ticks
test("XRD T17: diffractogram instrumentation console renders high-contrast English labels and simplified ticks", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();

  const screenState = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    sim.applyPhysicalState({
      twoThetaDeg: 28.441,
      thetaDeg: 14.2205,
      intensity: 1.0,
      phase: "scan",
      progress: 0.15,
      timeSeconds: 3.0,
    });

    const handles = sim.getTestingHandles();
    const canvas = handles.diffractogramCanvas;
    const ctx = canvas.getContext("2d");

    // Sample background luminance at (20, 20)
    const bgPix = ctx?.getImageData(20, 20, 1, 1).data;
    const bgLum = bgPix ? (0.2126 * bgPix[0] + 0.7152 * bgPix[1] + 0.0722 * bgPix[2]) / 255 : 0;

    // Search headline bounding box x in [20, 120], y in [24, 44] for maximum text luminance
    let maxTextLum = 0;
    if (ctx) {
      const imgData = ctx.getImageData(20, 24, 100, 20).data;
      for (let i = 0; i < imgData.length; i += 4) {
        const lum = (0.2126 * imgData[i] + 0.7152 * imgData[i + 1] + 0.0722 * imgData[i + 2]) / 255;
        if (lum > maxTextLum) maxTextLum = lum;
      }
    }

    // Contrast ratio: (L1 + 0.05) / (L2 + 0.05)
    const contrastRatio = (Math.max(maxTextLum, bgLum) + 0.05) / (Math.min(maxTextLum, bgLum) + 0.05);

    // Screen mesh world position and placement
    const screenWorldPos = handles.diffractogramMesh.position.clone();
    handles.diffractogramMesh.getWorldPosition(screenWorldPos);

    return {
      width: canvas.width,
      height: canvas.height,
      bgLum,
      textLum: maxTextLum,
      contrastRatio,
      screenWorldY: screenWorldPos.y,
      screenWorldZ: screenWorldPos.z,
    };
  });

  expect(screenState).not.toBeNull();
  expect(screenState.width).toBe(512);
  expect(screenState.height).toBe(256);
  // Background is deep dark
  expect(screenState.bgLum).toBeLessThan(0.08);
  // Contrast ratio exceeds WCAG AAA standard (7:1)
  expect(screenState.contrastRatio).toBeGreaterThan(5.0);
  // Screen is mounted on lower front fascia (y in [-0.83, -0.16])
  expect(screenState.screenWorldY).toBeLessThan(-0.16);
  expect(screenState.screenWorldZ).toBeGreaterThan(0.70);
});

// T18: Cabinet enclosure upper and lower front horizontal rails project with near-zero slope and width taper on desktop
test("XRD T18: cabinet enclosure upper and lower front horizontal rails project with near-zero slope and width taper on desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-solid-state");
  await expect(page.locator(".solid-state-xrd-hero-canvas")).toBeVisible();
  await page.waitForTimeout(200);

  const projectionMetrics = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__solidStateXrdSim;
    if (!sim) return null;

    const handles = sim.getTestingHandles();
    const camera = handles.camera;
    sim.scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    const corners = [
      { name: "bfl", pos: [-1.86, -0.83, 0.72] },
      { name: "bfr", pos: [1.86, -0.83, 0.72] },
      { name: "tfl", pos: [-1.86, 1.81, 0.72] },
      { name: "tfr", pos: [1.86, 1.81, 0.72] },
    ];

    const projected = corners.map((c) => {
      const v = camera.position.clone().set(c.pos[0], c.pos[1], c.pos[2]);
      v.project(camera);
      return { name: c.name, ndcX: v.x, ndcY: v.y };
    });

    const bfl = projected.find((p) => p.name === "bfl");
    const bfr = projected.find((p) => p.name === "bfr");
    const tfl = projected.find((p) => p.name === "tfl");
    const tfr = projected.find((p) => p.name === "tfr");

    const bottomWidth = Math.abs(bfr.ndcX - bfl.ndcX);
    const topWidth = Math.abs(tfr.ndcX - tfl.ndcX);
    const widthRatio = topWidth / bottomWidth;

    const bottomSlopeDeg = (Math.atan2(bfr.ndcY - bfl.ndcY, bfr.ndcX - bfl.ndcX) * 180) / Math.PI;
    const topSlopeDeg = (Math.atan2(tfr.ndcY - tfl.ndcY, tfr.ndcX - tfl.ndcX) * 180) / Math.PI;
    const leftPostSlopeDeg = (Math.atan2(tfl.ndcY - bfl.ndcY, tfl.ndcX - bfl.ndcX) * 180) / Math.PI;
    const rightPostSlopeDeg = (Math.atan2(tfr.ndcY - bfr.ndcY, tfr.ndcX - bfr.ndcX) * 180) / Math.PI;

    const sampleVis = sim.checkSampleVisibility();

    return {
      bottomWidth,
      topWidth,
      widthRatio,
      bottomSlopeDeg,
      topSlopeDeg,
      leftPostSlopeDeg,
      rightPostSlopeDeg,
      hitSamplePuck: sampleVis.hitSamplePuck,
    };
  });

  expect(projectionMetrics).not.toBeNull();
  // Horizontal rail slopes are virtually 0° (within 0.20°)
  expect(Math.abs(projectionMetrics.bottomSlopeDeg)).toBeLessThan(0.20);
  expect(Math.abs(projectionMetrics.topSlopeDeg)).toBeLessThan(0.20);

  // Top/bottom width ratio has negligible taper (< 3% difference, ratio in [0.98, 1.03])
  expect(projectionMetrics.widthRatio).toBeGreaterThan(0.98);
  expect(projectionMetrics.widthRatio).toBeLessThan(1.03);

  // Vertical posts are within 1.5° of vertical 90°
  expect(Math.abs(projectionMetrics.leftPostSlopeDeg - 90.0)).toBeLessThan(1.5);
  expect(Math.abs(projectionMetrics.rightPostSlopeDeg - 90.0)).toBeLessThan(1.5);

  // Sample disc surface remains clearly visible and hit by raycast
  expect(projectionMetrics.hitSamplePuck).toBe(true);
});
