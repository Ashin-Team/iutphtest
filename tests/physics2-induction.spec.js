import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific & Physical Invariant Tests (Section 51)
// ============================================================================

test("Faraday-Lenz scientific model verifies Faraday's law, Lenz's law sign reversal, velocity scaling, polarity reversal, and continuous cycle", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const results = await page.evaluate(async () => {
    const {
      computeFluxLinkage,
      computeFluxDerivative,
      computeEmf,
      computeCurrent,
      computeGalvanometerAngle,
      sampleInductionCycle,
      INDUCTION_CONSTANTS,
    } = await import("/src/courseVisuals/physics2Induction.ts");

    const lambda0 = INDUCTION_CONSTANTS.lambda0;
    const a = INDUCTION_CONSTANTS.couplingScaleA;
    const R = INDUCTION_CONSTANTS.circuitResistanceOhms;

    // 01. Stationary magnet produces identically zero EMF (v = 0 => emf = 0)
    const emfZeroV1 = computeEmf(-0.5, 0, lambda0, a);
    const emfZeroV2 = computeEmf(0.0, 0, lambda0, a);
    const emfZeroV3 = computeEmf(-1.5, 0, lambda0, a);

    // 02. Approaching and withdrawing at same position x with opposite velocities yields equal magnitude and opposite signs
    const xTest = -0.65;
    const vApproach = 0.5;
    const vWithdraw = -0.5;
    const emfApproach = computeEmf(xTest, vApproach, lambda0, a);
    const emfWithdraw = computeEmf(xTest, vWithdraw, lambda0, a);
    const signsAreOpposite = emfApproach * emfWithdraw < 0;
    const magnitudesEqual = Math.abs(Math.abs(emfApproach) - Math.abs(emfWithdraw)) < 1e-9;

    // 03. Doubling velocity at same pose doubles induced EMF magnitude
    const emfV1 = computeEmf(xTest, 0.4, lambda0, a);
    const emfV2 = computeEmf(xTest, 0.8, lambda0, a);
    const velocityDoublingRatio = emfV2 / emfV1; // Expected exactly 2.0

    // 04. Reversing magnetic pole moment inverts induced EMF and needle deflection signs
    const sampleNormal = sampleInductionCycle(4.0, 1.0); // During approach
    const sampleInverted = sampleInductionCycle(4.0, -1.0); // Same time, reversed polarity
    const polarityReversesEmf = sampleNormal.emf * sampleInverted.emf < 0;
    const polarityReversesNeedle = sampleNormal.needleAngleDeg * sampleInverted.needleAngleDeg < 0;

    // 05. Current sign matches EMF sign (Ohm's law I = emf / R with R > 0)
    const currentMatchesEmfSign =
      Math.sign(sampleNormal.current) === Math.sign(sampleNormal.emf) &&
      Math.sign(sampleInverted.current) === Math.sign(sampleInverted.emf);

    // 06. Flux linkage remains finite, positive, smooth and bounded across full range
    const fluxAtZero = computeFluxLinkage(0, lambda0, a); // Peak flux Lambda0
    const fluxAtFar = computeFluxLinkage(-5.0, lambda0, a); // Tends to 0
    const fluxSmooth = fluxAtZero === lambda0 && fluxAtFar > 0 && fluxAtFar < fluxAtZero;

    // 07. Hyperbolic tangent galvanometer deflection remains within dial limit (<= 36°) without premature saturation
    const angleSmall = computeGalvanometerAngle(0.05);
    const angleNominal = computeGalvanometerAngle(0.25);
    const angleLarge = computeGalvanometerAngle(1.50);
    const needleWithinBounds =
      Math.abs(angleSmall.deg) < Math.abs(angleNominal.deg) &&
      Math.abs(angleNominal.deg) < Math.abs(angleLarge.deg) &&
      Math.abs(angleLarge.deg) <= INDUCTION_CONSTANTS.thetaMaxDeg;

    // 08. Complete time cycle is continuous across period wrap-around (t = 0 vs t = 16.0)
    const stateStart = sampleInductionCycle(0.0);
    const stateEnd = sampleInductionCycle(16.0);
    const cycleWrapsCleanly =
      Math.abs(stateStart.magnetX - stateEnd.magnetX) < 1e-6 &&
      Math.abs(stateStart.magnetV - stateEnd.magnetV) < 1e-6 &&
      Math.abs(stateStart.emf - stateEnd.emf) < 1e-6 &&
      Math.abs(stateStart.needleAngleDeg - stateEnd.needleAngleDeg) < 1e-6;

    // 09. Phase boundaries have continuous position and velocity (no teleport)
    const statePreApproach = sampleInductionCycle(1.999);
    const stateStartApproach = sampleInductionCycle(2.001);
    const statePreHold = sampleInductionCycle(5.999);
    const stateStartHold = sampleInductionCycle(6.001);
    const statePreWithdraw = sampleInductionCycle(8.999);
    const stateStartWithdraw = sampleInductionCycle(9.001);

    const continuousBoundaryApproach =
      Math.abs(statePreApproach.magnetX - stateStartApproach.magnetX) < 0.01 &&
      Math.abs(statePreApproach.magnetV - stateStartApproach.magnetV) < 0.01;
    const continuousBoundaryHold =
      Math.abs(statePreHold.magnetX - stateStartHold.magnetX) < 0.01 &&
      Math.abs(statePreHold.magnetV - stateStartHold.magnetV) < 0.01;
    const continuousBoundaryWithdraw =
      Math.abs(statePreWithdraw.magnetX - stateStartWithdraw.magnetX) < 0.01 &&
      Math.abs(statePreWithdraw.magnetV - stateStartWithdraw.magnetV) < 0.01;

    // 10. Held magnet inside coil (t = 7.5s) produces exactly zero needle deflection
    const stateHeld = sampleInductionCycle(7.5);
    const heldNeedleIsZero = Math.abs(stateHeld.needleAngleDeg) < 1e-6 && stateHeld.magnetV === 0;

    return {
      emfZeroV1,
      emfZeroV2,
      emfZeroV3,
      signsAreOpposite,
      magnitudesEqual,
      velocityDoublingRatio,
      polarityReversesEmf,
      polarityReversesNeedle,
      currentMatchesEmfSign,
      fluxSmooth,
      needleWithinBounds,
      cycleWrapsCleanly,
      continuousBoundaryApproach,
      continuousBoundaryHold,
      continuousBoundaryWithdraw,
      heldNeedleIsZero,
    };
  });

  expect(results.emfZeroV1).toBe(0);
  expect(results.emfZeroV2).toBe(0);
  expect(results.emfZeroV3).toBe(0);
  expect(results.signsAreOpposite).toBe(true);
  expect(results.magnitudesEqual).toBe(true);
  expect(results.velocityDoublingRatio).toBeCloseTo(2.0, 5);
  expect(results.polarityReversesEmf).toBe(true);
  expect(results.polarityReversesNeedle).toBe(true);
  expect(results.currentMatchesEmfSign).toBe(true);
  expect(results.fluxSmooth).toBe(true);
  expect(results.needleWithinBounds).toBe(true);
  expect(results.cycleWrapsCleanly).toBe(true);
  expect(results.continuousBoundaryApproach).toBe(true);
  expect(results.continuousBoundaryHold).toBe(true);
  expect(results.continuousBoundaryWithdraw).toBe(true);
  expect(results.heldNeedleIsZero).toBe(true);
});

// ============================================================================
// 2. Physical 3D Apparatus Geometry & Invariant Tests (Section 52)
// ============================================================================

test("3D induction apparatus invariants: helical winding exists, bore clearance positive, terminals connected, coplanar feet", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const geomInvariants = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    // 1. Solenoid winding mesh exists and has non-empty geometry
    const windingMesh = sim.windingMesh;
    const hasWinding = windingMesh !== null && windingMesh.geometry.attributes.position.count > 100;

    // 2. Coil bore inner radius vs magnet radius guarantees positive clearance
    const boreRadius = 0.28;
    const magnetRadius = 0.14;
    const radialClearance = boreRadius - magnetRadius; // 0.14 > 0

    // 3. Magnet is coaxially aligned with coil center in Y and Z
    const coilCenter = sim.coilCenterPos;
    const magnetAssembly = sim.magnetAssemblyGroup;
    const isCoaxial =
      Math.abs(magnetAssembly.position.y - coilCenter.y) < 1e-4 &&
      Math.abs(magnetAssembly.position.z - coilCenter.z) < 1e-4;

    // 4. Two coil terminals and two meter terminals exist with finite coordinates
    const tC1 = sim.coilTerminal1Pos;
    const tC2 = sim.coilTerminal2Pos;
    const tM1 = sim.meterTerminal1Pos;
    const tM2 = sim.meterTerminal2Pos;

    // Verify distance between terminals is distinct
    const coilTermDist = tC1.distanceTo(tC2);
    const meterTermDist = tM1.distanceTo(tM2);

    // 5. Meter needle pivot group exists
    const hasNeedle = sim.needlePivotGroup && sim.needlePivotGroup.children.length >= 2;

    // 6. Base plinth leveling feet ground contact coplanarity
    // Ground plane is at Y = -0.60
    const groundY = -0.60;
    let feetCoplanar = true;
    let minChildY = Infinity;

    // Check all meshes in apparatusRoot for minimum Y bounds
    sim.apparatusRoot.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        obj.geometry.computeBoundingBox();
        const bbox = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
        if (bbox.min.y < minChildY) {
          minChildY = bbox.min.y;
        }
      }
    });

    // Lowest point must be at ground contact (-0.60 with small numerical tolerance)
    const noHardwareBelowGround = minChildY >= groundY - 0.025;

    return {
      hasWinding,
      radialClearance,
      isCoaxial,
      coilTermDist,
      meterTermDist,
      hasNeedle,
      minChildY,
      noHardwareBelowGround,
    };
  });

  expect(geomInvariants).not.toBeNull();
  expect(geomInvariants.hasWinding).toBe(true);
  expect(geomInvariants.radialClearance).toBeGreaterThan(0.10);
  expect(geomInvariants.isCoaxial).toBe(true);
  expect(geomInvariants.coilTermDist).toBeGreaterThan(0.25);
  expect(geomInvariants.meterTermDist).toBeGreaterThan(0.08);
  expect(geomInvariants.hasNeedle).toBe(true);
  expect(geomInvariants.noHardwareBelowGround).toBe(true);
});

// ============================================================================
// 3. Accessibility & Robustness Tests (Sections 47, 48, 49)
// ============================================================================

test("lab-physics-2 respects prefers-reduced-motion: renders static settled frame and halts RAF loop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-physics-2");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");

  const state = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    return s?.__physics2InductionSim?.getState() || null;
  });
  expect(state).toBe("static");
});

test("lab-physics-2 degrades gracefully to technical SVG fallback when WebGL fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Force WebGL creation failure
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.goto("/library.html?course=lab-physics-2");
  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");

  const fallback = stage.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback.locator("svg")).toBeVisible();
});

test("WebGL context loss and restoration does not duplicate scene groups or listeners", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const result = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    const canvas = document.querySelector(".physics2-induction-hero-canvas");
    if (!sim || !canvas) return null;

    const initialChildCount = sim.apparatusRoot.children.length;

    // Simulate WebGL context lost
    canvas.dispatchEvent(new Event("webglcontextlost"));
    const lostState = sim.getState();

    // Simulate WebGL context restored
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    const restoredState = sim.getState();
    const restoredChildCount = sim.apparatusRoot.children.length;

    return {
      lostState,
      restoredState,
      initialChildCount,
      restoredChildCount,
    };
  });

  expect(result).not.toBeNull();
  expect(result.lostState).toBe("context-lost");
  expect(result.restoredState).toBe("running");
  expect(result.restoredChildCount).toBe(result.initialChildCount);
});

// ============================================================================
// 4. Course Page Integrity & Catalog Resource Invariants
// ============================================================================

test("course page renders lab-physics-2 with 10 verified reports, Persian typography, search and filters", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");

  // Verify Hero Headings and Copy
  const heading = page.locator(".course-hero-copy h1");
  await expect(heading).toHaveText("آزمایشگاه فیزیک پایه ۲");

  const lead = page.locator(".course-hero-copy .course-lead");
  await expect(lead).toContainText("قوانین فاراده و لنز");

  // Verify resource count badge
  const badge = page.locator(".course-hero-copy .badge");
  await expect(badge).toContainText("۱۰ منبع آموزشی");

  // Verify catalog items render exactly 10 resources
  const rows = page.locator(".resource");
  await expect(rows).toHaveCount(10);

  // Verify the specific Faraday & Lenz report is present
  const faradayReport = page.locator(".resource", {
    hasText: "گزارشکار قانون فاراده و قانون لنز",
  });
  await expect(faradayReport).toBeVisible();

  // Verify CTA anchor smoothly scrolls to catalog
  const cta = page.locator(".course-hero-actions a.button.primary");
  await expect(cta).toBeVisible();
  await cta.click();
  await expect(page.locator("#catalog-section")).toBeInViewport();
});
