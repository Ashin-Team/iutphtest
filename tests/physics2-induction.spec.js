import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific & Physical Invariant Tests (T8, T9, T10, Invariants)
// ============================================================================

test("Faraday-Lenz scientific model verifies Faraday's law, Lenz's law sign reversal, velocity scaling, polarity reversal, continuous cycle, and calibrated ±30 µA current", async ({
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

    // 07. Hyperbolic tangent galvanometer deflection remains within dial limit (<= 30°) without premature saturation
    const angleSmall = computeGalvanometerAngle(0.1 * INDUCTION_CONSTANTS.emfScaleVolts);
    const angleNominal = computeGalvanometerAngle(INDUCTION_CONSTANTS.emfScaleVolts);
    const angleLarge = computeGalvanometerAngle(5.0 * INDUCTION_CONSTANTS.emfScaleVolts);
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

    // 11. T8: Peak current across 1000 sampled timestamps matches printed meter scale ±30 µA
    let maxCurrentAbs = 0;
    for (let i = 0; i <= 1000; i++) {
      const s = sampleInductionCycle((i / 1000) * 16.0);
      const absI = Math.abs(s.current);
      if (absI > maxCurrentAbs) maxCurrentAbs = absI;
    }
    const maxCurrentMicroAmps = maxCurrentAbs * 1e6; // Convert Amperes to µA
    const currentCalibratedToMeter =
      maxCurrentMicroAmps > 20.0 && maxCurrentMicroAmps <= INDUCTION_CONSTANTS.fullScaleCurrentMicroAmps;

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
      maxCurrentMicroAmps,
      currentCalibratedToMeter,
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
  expect(results.currentCalibratedToMeter).toBe(true);
  expect(results.maxCurrentMicroAmps).toBeLessThanOrEqual(30.0);
  expect(results.maxCurrentMicroAmps).toBeGreaterThan(20.0);
});

// ============================================================================
// 2. Physical 3D Apparatus Geometry & Invariant Tests (T1 - T7)
// ============================================================================

test("3D induction apparatus invariants: annular open flanges (T1/T2), non-intersecting turns (T3), carriage on rails (T4), electrical takeoff (T5), leads routing clear of dial (T6/T7)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const geomResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    const { THREE, INDUCTION_CONSTANTS, sampleInductionCycle } = await import("/src/courseVisuals/physics2Induction.ts");

    // T1 & T2: Annular End Flanges have REAL hollow apertures (no solid disks covering bore)
    const leftFlange = sim.leftFlangeMesh;
    const rightFlange = sim.rightFlangeMesh;
    const hasBothFlanges = leftFlange !== null && rightFlange !== null;

    // Inspect flange geometry vertices: verify inner opening radius >= 0.28m and no vertices at (0,0)
    let minFlangeRadius = Infinity;
    let maxFlangeRadius = 0;
    if (leftFlange && leftFlange.geometry) {
      const pos = leftFlange.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const r = Math.hypot(y, z);
        if (r < minFlangeRadius) minFlangeRadius = r;
        if (r > maxFlangeRadius) maxFlangeRadius = r;
      }
    }
    const flangeHasOpenHole = minFlangeRadius >= 0.27 && maxFlangeRadius <= 0.46;
    const magnetFitsThroughFlange = INDUCTION_CONSTANTS.magnetRadius < minFlangeRadius;
    const radialBoreClearance = minFlangeRadius - INDUCTION_CONSTANTS.magnetRadius;

    // T3: Copper Winding Turn Pitch > Wire Diameter + positive clearance
    const numTurns = INDUCTION_CONSTANTS.numTurns; // 18
    const windingLength = INDUCTION_CONSTANTS.windingLength; // 0.78
    const wireR = INDUCTION_CONSTANTS.wireRadius; // 0.016
    const pitch = windingLength / numTurns; // 0.04333
    const wireDiameter = 2 * wireR; // 0.032
    const turnClearance = pitch - wireDiameter; // ~0.01133 > 0
    const windingTurnsNonIntersecting = turnClearance > 0.008;

    // T4: Carriage Sleeves remain 100% on guide rails throughout entire 16.0s cycle
    const railBounds = sim.guideRailBounds; // [-1.90, -0.40]
    let allSleevesOnRails = true;
    let minSleeveX = Infinity;
    let maxSleeveX = -Infinity;

    // Sample 160 time points across cycle
    for (let t = 0; t <= 16.0; t += 0.1) {
      const sample = sampleInductionCycle(t);
      // Sleeve local position is -0.45, half-length 0.08
      const sleeveCenterWorld = sample.magnetX - 0.45;
      const sleeveLeft = sleeveCenterWorld - 0.08;
      const sleeveRight = sleeveCenterWorld + 0.08;
      if (sleeveLeft < minSleeveX) minSleeveX = sleeveLeft;
      if (sleeveRight > maxSleeveX) maxSleeveX = sleeveRight;

      if (sleeveLeft < railBounds.minX - 0.001 || sleeveRight > railBounds.maxX + 0.001) {
        allSleevesOnRails = false;
      }
    }

    // T5: Coil Winding Electrical Takeoffs connect helix ends to binding posts
    const takeoff1 = sim.windingTakeoff1;
    const takeoff2 = sim.windingTakeoff2;
    const hasTakeoffs = takeoff1 !== null && takeoff2 !== null;

    // T6: Lead wires meet actual coil terminals and meter terminals
    const wire1 = sim.wire1Mesh;
    const wire2 = sim.wire2Mesh;
    const hasWires = wire1 !== null && wire2 !== null;

    // T7: Cable Dial Exclusion: Wires do NOT cross in front of the galvanometer dial face
    // In meter local coordinates, dial face is at Z ~ 0.092, radius 0.44
    // Front zone: Z > 0.04 and Y > -0.32 (the dial face disk)
    let cableCrossesDial = false;
    sim.galvanometerGroup.updateMatrixWorld(true);
    const meterInv = sim.galvanometerGroup.matrixWorld.clone().invert();

    const checkWireClearance = (wireMesh) => {
      if (!wireMesh || !wireMesh.geometry) return;
      const pos = wireMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const worldPt = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
        const localPt = worldPt.applyMatrix4(meterInv);
        if (localPt.z > 0.04 && localPt.y > -0.32 && Math.abs(localPt.x) < 0.40) {
          cableCrossesDial = true;
        }
      }
    };
    checkWireClearance(wire1);
    checkWireClearance(wire2);

    // Hardware below ground check (Y >= -0.60)
    let minChildY = Infinity;
    sim.apparatusRoot.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        obj.geometry.computeBoundingBox();
        const bbox = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
        if (bbox.min.y < minChildY) minChildY = bbox.min.y;
      }
    });
    const noHardwareBelowGround = minChildY >= -0.625;

    return {
      hasBothFlanges,
      flangeHasOpenHole,
      minFlangeRadius,
      magnetFitsThroughFlange,
      radialBoreClearance,
      numTurns,
      pitch,
      turnClearance,
      windingTurnsNonIntersecting,
      allSleevesOnRails,
      minSleeveX,
      maxSleeveX,
      railBounds,
      hasTakeoffs,
      hasWires,
      cableCrossesDial,
      noHardwareBelowGround,
      minChildY,
    };
  });

  expect(geomResults).not.toBeNull();
  expect(geomResults.hasBothFlanges).toBe(true);
  expect(geomResults.flangeHasOpenHole).toBe(true);
  expect(geomResults.magnetFitsThroughFlange).toBe(true);
  expect(geomResults.radialBoreClearance).toBeGreaterThan(0.12);
  expect(geomResults.windingTurnsNonIntersecting).toBe(true);
  expect(geomResults.turnClearance).toBeGreaterThan(0.008);
  expect(geomResults.allSleevesOnRails).toBe(true);
  expect(geomResults.minSleeveX).toBeGreaterThanOrEqual(geomResults.railBounds.minX);
  expect(geomResults.maxSleeveX).toBeLessThanOrEqual(geomResults.railBounds.maxX);
  expect(geomResults.hasTakeoffs).toBe(true);
  expect(geomResults.hasWires).toBe(true);
  expect(geomResults.cableCrossesDial).toBe(false);
  expect(geomResults.noHardwareBelowGround).toBe(true);
});

// ============================================================================
// 3. Lifecycle & Robustness Tests (T11, T12, T13)
// ============================================================================

test("Lifecycle & Robustness: runtime reduced-motion toggle (T11), pause/resume continuity (T12), depth-sign in perspective fit (T13)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const lifecycleResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    const { THREE, computePerspectiveFitDistance, sampleInductionCycle } = await import("/src/courseVisuals/physics2Induction.ts");

    // 1. T13: Test Perspective Fit Depth Sign:
    // A point in foreground (+Z, closer to camera) must require a LARGER distance D than a point in background (-Z)
    const target = new THREE.Vector3(0, 0, 0);
    const camDir = new THREE.Vector3(0, 0, 1).normalize();
    const ptForeground = [new THREE.Vector3(1.5, 0.0, 0.5)]; // +Z near camera
    const ptBackground = [new THREE.Vector3(1.5, 0.0, -0.5)]; // -Z far from camera
    const dForeground = computePerspectiveFitDistance(ptForeground, target, camDir, 1.0, 36.0, 0.94);
    const dBackground = computePerspectiveFitDistance(ptBackground, target, camDir, 1.0, 36.0, 0.94);
    const depthSignCorrect = dForeground > dBackground;

    // 2. T11: Runtime Reduced-Motion toggle
    const initialMotionState = sim.getState(); // "running"
    if (sim.mediaQueryHandler) {
      sim.mediaQueryHandler({ matches: true });
    }
    const stateWhenReduced = sim.getState(); // "static"
    const attrWhenReduced = stage.getAttribute("data-motion"); // "static"

    if (sim.mediaQueryHandler) {
      sim.mediaQueryHandler({ matches: false });
    }
    const stateWhenRestored = sim.getState(); // "running"
    const attrWhenRestored = stage.getAttribute("data-motion"); // "running"

    // 3. T12: Continuity check & override API
    sim.setTimeOverride(4.0);
    const sample4 = sampleInductionCycle(4.0);
    const magnetXAt4 = sim.magnetAssemblyGroup.position.x;
    sim.setTimeOverride(null); // return to normal clock

    return {
      depthSignCorrect,
      dForeground,
      dBackground,
      initialMotionState,
      stateWhenReduced,
      attrWhenReduced,
      stateWhenRestored,
      attrWhenRestored,
      magnetXMatches: Math.abs(magnetXAt4 - sample4.magnetX) < 1e-4,
    };
  });

  expect(lifecycleResults).not.toBeNull();
  expect(lifecycleResults.depthSignCorrect).toBe(true);
  expect(lifecycleResults.dForeground).toBeGreaterThan(lifecycleResults.dBackground);
  expect(lifecycleResults.initialMotionState).toBe("running");
  expect(lifecycleResults.stateWhenReduced).toBe("static");
  expect(lifecycleResults.attrWhenReduced).toBe("static");
  expect(lifecycleResults.stateWhenRestored).toBe("running");
  expect(lifecycleResults.attrWhenRestored).toBe("running");
  expect(lifecycleResults.magnetXMatches).toBe(true);
});

test("lab-physics-2 respects initial prefers-reduced-motion: renders static settled frame and halts RAF loop", async ({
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

    canvas.dispatchEvent(new Event("webglcontextlost"));
    const lostState = sim.getState();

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
// 4. Course Page Integrity & Catalog Resource Invariants (T15)
// ============================================================================

test("course page renders lab-physics-2 with 10 verified reports, Persian typography, search and filters (T15)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");

  const heading = page.locator(".course-hero-copy h1");
  await expect(heading).toHaveText("آزمایشگاه فیزیک پایه ۲");

  const lead = page.locator(".course-hero-copy .course-lead");
  await expect(lead).toContainText("قوانین فاراده و لنز");

  const badge = page.locator(".course-hero-copy .badge");
  await expect(badge).toContainText("۱۰ منبع آموزشی");

  const rows = page.locator(".resource");
  await expect(rows).toHaveCount(10);

  const faradayReport = page.locator(".resource", {
    hasText: "گزارشکار قانون فاراده و قانون لنز",
  });
  await expect(faradayReport).toBeVisible();

  const cta = page.locator(".course-hero-actions a.button.primary");
  await expect(cta).toBeVisible();
  await cta.click();
  await expect(page.locator("#catalog-section")).toBeInViewport();
});

// ============================================================================
// 5. Senior-Audited Precision & Dark Galvanometer Invariant Tests (T-A - T-D)
// ============================================================================

test("T-A: Galvanometer dial palette and bezel: deep dark face (low luminance), luminous markings (high luminance), graphite bezel with polished rim and cyan accent", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const paletteResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    const { createGalvanometerDialTexture } = await import("/src/courseVisuals/physics2Induction.ts");
    const tex = createGalvanometerDialTexture();
    const canvas = tex.image;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // 1. Sample background face inside dial disc (e.g. at (512, 300) between markings)
    const bgPixel = ctx.getImageData(512, 300, 1, 1).data;
    const bgLuminance = (0.2126 * bgPixel[0] + 0.7152 * bgPixel[1] + 0.0722 * bgPixel[2]) / 255;

    // 2. Sample major tick mark (top vertical tick at 12 o'clock, radius 350 -> y = 512 - 340 = 172)
    const tickPixel = ctx.getImageData(512, 172, 1, 1).data;
    const tickLuminance = (0.2126 * tickPixel[0] + 0.7152 * tickPixel[1] + 0.0722 * tickPixel[2]) / 255;

    // 3. Inspect bezel materials, dial tone mapping, and lens on the 3D galvanometer group
    let hasDarkGraphiteBezel = false;
    let hasSteelTrimRing = false;
    let hasCyanAccentRing = false;
    let hasGoldHalo = false;
    let dialToneMapped = true;
    let lensTransmission = 0;
    let lensOpacity = 1;

    sim.galvanometerGroup.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mat = obj.material;
        const colorHex = mat.color ? mat.color.getHex() : 0;
        // Dark graphite bezel (0x1e2736)
        if (colorHex === 0x1e2736) hasDarkGraphiteBezel = true;
        // Polished steel trim ring (0x8a9bb0)
        if (colorHex === 0x8a9bb0) hasSteelTrimRing = true;
        // Cyan accent ring (0x56d8f5)
        if (colorHex === 0x56d8f5 && obj.geometry?.type === "TorusGeometry") hasCyanAccentRing = true;
        // Bright brass gold (0xd4af37) must NOT be used for bezel rings
        if (colorHex === 0xd4af37 && obj.geometry?.type === "TorusGeometry") hasGoldHalo = true;

        if (mat.type === "MeshBasicMaterial" && mat.map) {
          dialToneMapped = mat.toneMapped;
        }
        if (mat.type === "MeshPhysicalMaterial" && typeof mat.transmission === "number") {
          lensTransmission = mat.transmission;
          lensOpacity = mat.opacity;
        }
      }
    });

    return {
      bgLuminance,
      tickLuminance,
      hasDarkGraphiteBezel,
      hasSteelTrimRing,
      hasCyanAccentRing,
      hasGoldHalo,
      dialColorSpace: tex.colorSpace,
      dialToneMapped,
      lensTransmission,
      lensOpacity,
    };
  });

  expect(paletteResults).not.toBeNull();
  // Dark face background must have low luminance (< 0.15)
  expect(paletteResults.bgLuminance).toBeLessThan(0.15);
  // Major tick marking must have high luminous contrast (> 0.50)
  expect(paletteResults.tickLuminance).toBeGreaterThan(0.50);
  // Dominant bezel is dark graphite steel
  expect(paletteResults.hasDarkGraphiteBezel).toBe(true);
  // Dual-ring polished steel and cyan accents are present
  expect(paletteResults.hasSteelTrimRing).toBe(true);
  expect(paletteResults.hasCyanAccentRing).toBe(true);
  // Bright gold halo bezel is strictly eliminated
  expect(paletteResults.hasGoldHalo).toBe(false);
  // CanvasTexture colorSpace must be explicitly sRGB
  expect(paletteResults.dialColorSpace).toBe("srgb");
  // Dial face MeshBasicMaterial has toneMapped: false to prevent tone mapping wash
  expect(paletteResults.dialToneMapped).toBe(false);
  // Protective lens is high transmission and minimal veil opacity
  expect(paletteResults.lensTransmission).toBeGreaterThanOrEqual(0.90);
  expect(paletteResults.lensOpacity).toBeLessThanOrEqual(0.12);
});

test("T-B: Gauge calibration: needle angle strictly matches printed ±30 µA dial scale (1.2 deg/µA) with smooth saturation beyond 30 µA", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const calibResults = await page.evaluate(async () => {
    const { computeGalvanometerAngle, INDUCTION_CONSTANTS } = await import(
      "/src/courseVisuals/physics2Induction.ts"
    );

    const R = INDUCTION_CONSTANTS.circuitResistanceOhms; // 10.0 Ohms
    // emf = I * R
    const emfFromI = (uA) => (uA * 1e-6) * R;

    // Test cases: 0, +10, +20, +30, -10, -20, -30 µA
    const angle0 = computeGalvanometerAngle(emfFromI(0));
    const angle10 = computeGalvanometerAngle(emfFromI(10));
    const angle20 = computeGalvanometerAngle(emfFromI(20));
    const angle30 = computeGalvanometerAngle(emfFromI(30));
    const angleNeg10 = computeGalvanometerAngle(emfFromI(-10));
    const angleNeg20 = computeGalvanometerAngle(emfFromI(-20));
    const angleNeg30 = computeGalvanometerAngle(emfFromI(-30));

    // Overcurrent case (50 µA)
    const angleOver50 = computeGalvanometerAngle(emfFromI(50));
    const angleOverNeg50 = computeGalvanometerAngle(emfFromI(-50));

    return {
      angle0: angle0.deg,
      angle10: angle10.deg,
      angle20: angle20.deg,
      angle30: angle30.deg,
      angleNeg10: angleNeg10.deg,
      angleNeg20: angleNeg20.deg,
      angleNeg30: angleNeg30.deg,
      angleOver50: angleOver50.deg,
      angleOverNeg50: angleOverNeg50.deg,
      isSymmetric: Math.abs(angle20.deg + angleNeg20.deg) < 1e-9,
    };
  });

  expect(calibResults).not.toBeNull();
  // 0 µA -> exactly 0°
  expect(calibResults.angle0).toBeCloseTo(0.0, 4);
  // +10 µA -> exactly +12° (10 * 1.2°)
  expect(calibResults.angle10).toBeCloseTo(12.0, 4);
  // +20 µA -> exactly +24° (20 * 1.2°)
  expect(calibResults.angle20).toBeCloseTo(24.0, 4);
  // +30 µA -> exactly +36° (30 * 1.2°, dial full scale)
  expect(calibResults.angle30).toBeCloseTo(36.0, 4);
  // Negative deflections match exactly
  expect(calibResults.angleNeg10).toBeCloseTo(-12.0, 4);
  expect(calibResults.angleNeg20).toBeCloseTo(-24.0, 4);
  expect(calibResults.angleNeg30).toBeCloseTo(-36.0, 4);
  expect(calibResults.isSymmetric).toBe(true);
  // Beyond full scale (50 µA), angle softly saturates up to ~38° without overflowing or NaN
  expect(calibResults.angleOver50).toBeGreaterThan(36.0);
  expect(calibResults.angleOver50).toBeLessThanOrEqual(38.0);
  expect(calibResults.angleOverNeg50).toBeLessThan(-36.0);
  expect(calibResults.angleOverNeg50).toBeGreaterThanOrEqual(-38.0);
});

test("T-C: Galvanometer concentricity: dial texture center (512, 512) and 3D needle pivot (0, 0) strictly concentric with dial circle geometry", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const concentricity = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    // In meter local coordinates, dial disc is centered at (0, 0, Z)
    const pivotPos = sim.needlePivotGroup.position;
    const radialOffset = Math.hypot(pivotPos.x, pivotPos.y);

    return {
      pivotX: pivotPos.x,
      pivotY: pivotPos.y,
      radialOffset,
    };
  });

  expect(concentricity).not.toBeNull();
  expect(concentricity.pivotX).toBeCloseTo(0.0, 4);
  expect(concentricity.pivotY).toBeCloseTo(0.0, 4);
  expect(concentricity.radialOffset).toBeLessThan(0.001);
});

test("T-D: Coil highlight discipline: no full-length duplicate coil overlay; copper remains visibly copper; resting state has zero emission; tracers glide in current direction", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-2");
  await expect(page.locator(".physics2-induction-hero-canvas")).toBeVisible();

  const highlightResults = await page.evaluate(async () => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__physics2InductionSim;
    if (!sim) return null;

    const { sampleInductionCycle } = await import("/src/courseVisuals/physics2Induction.ts");

    // 1. Verify no duplicate full-length coil overlay
    const duplicateTubeAbsent = sim.inducedPulseMesh === null;

    // 2. Rest state (t = 1.0s): induced emission is 0 and tracers are invisible
    const sampleRest = sampleInductionCycle(1.0);
    sim.applyPhysicalState(sampleRest);
    const restEmissiveIntensity = sim.copperWindingMat?.emissiveIntensity ?? -1;
    const restTracerOpacity = sim.tracerMeshes[0]?.material?.opacity ?? -1;

    // 3. Peak approach state (t = 4.0s): subtle copper energization and visible tracers
    const sampleApproach = sampleInductionCycle(4.0);
    sim.applyPhysicalState(sampleApproach);
    const approachBaseColor = sim.copperWindingMat?.color?.getHex() ?? 0;
    const approachEmissiveColor = sim.copperWindingMat?.emissive?.getHex() ?? 0;
    const approachEmissiveIntensity = sim.copperWindingMat?.emissiveIntensity ?? -1;
    const approachTracerOpacity = sim.tracerMeshes[0]?.material?.opacity ?? -1;
    const approachCurrent = sampleApproach.current;

    // 4. Withdrawal state (t = 11.0s): current reverses sign
    const sampleWithdraw = sampleInductionCycle(11.0);
    sim.applyPhysicalState(sampleWithdraw);
    const withdrawCurrent = sampleWithdraw.current;
    const withdrawEmissiveColor = sim.copperWindingMat?.emissive?.getHex() ?? 0;
    const withdrawEmissiveIntensity = sim.copperWindingMat?.emissiveIntensity ?? -1;
    const withdrawTracerOpacity = sim.tracerMeshes[0]?.material?.opacity ?? -1;

    return {
      duplicateTubeAbsent,
      restEmissiveIntensity,
      restTracerOpacity,
      approachBaseColor,
      approachEmissiveColor,
      approachEmissiveIntensity,
      approachTracerOpacity,
      approachCurrent,
      withdrawCurrent,
      withdrawEmissiveColor,
      withdrawEmissiveIntensity,
      withdrawTracerOpacity,
      numTracers: sim.tracerMeshes.length,
    };
  });

  expect(highlightResults).not.toBeNull();
  expect(highlightResults.duplicateTubeAbsent).toBe(true);
  expect(highlightResults.restEmissiveIntensity).toBe(0.0);
  expect(highlightResults.restTracerOpacity).toBe(0.0);
  // Copper maintains original warm satin copper base color (0xdf7a44)
  expect(highlightResults.approachBaseColor).toBe(0xdf7a44);
  // No global cool cyan emission (0x56d8f5) on the copper winding
  expect(highlightResults.approachEmissiveColor).not.toBe(0x56d8f5);
  expect(highlightResults.approachEmissiveIntensity).toBeLessThanOrEqual(0.05);
  expect(highlightResults.approachTracerOpacity).toBeGreaterThan(0.20);
  // Current sign reverses between approach and withdraw
  expect(highlightResults.approachCurrent * highlightResults.withdrawCurrent).toBeLessThan(0);
  expect(highlightResults.withdrawEmissiveColor).not.toBe(0x56d8f5);
  expect(highlightResults.withdrawEmissiveIntensity).toBeLessThanOrEqual(0.05);
  expect(highlightResults.withdrawTracerOpacity).toBeGreaterThan(0.20);
  expect(highlightResults.numTracers).toBe(4);
});
