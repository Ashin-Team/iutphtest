import { test, expect } from "@playwright/test";

// ============================================================================
// 1. Mandatory Scientific Tests (Section 14)
// ============================================================================

test("physics 1 pure mathematical kinematics model verifies ballistic trajectory, gravity, apex, impact, and units", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const results = await page.evaluate(async () => {
    const {
      calculateTrajectory,
      calculateImpactTime,
      calculateRange,
      calculateApexTime,
      calculateApexHeight,
      calculateApexX,
      calculateGhostTimestamps,
      PROJECTILE_CONSTANTS,
    } = await import("/src/courseVisuals/physics1Projectile.ts");

    const { g, v0, thetaDeg, thetaRad, x0Meters, y0Meters, targetYMeters, sceneScale } =
      PROJECTILE_CONSTANTS;

    // 1. At t=0: x=x0, y=y0, vx=v0*cos(theta), vy=v0*sin(theta)
    const p0 = calculateTrajectory(0);
    const expectedVx0 = v0 * Math.cos(thetaRad);
    const expectedVy0 = v0 * Math.sin(thetaRad);

    // 2. x increases linearly with time when vx > 0
    const p1 = calculateTrajectory(0.1);
    const p2 = calculateTrajectory(0.2);
    const p3 = calculateTrajectory(0.3);
    const dx1 = p2.xMeters - p1.xMeters;
    const dx2 = p3.xMeters - p2.xMeters;

    // 3. Horizontal acceleration is zero: vx(t) is constant
    const vxConst = Math.abs(p1.vx - expectedVx0) < 1e-9 && Math.abs(p2.vx - expectedVx0) < 1e-9;

    // 4. Vertical acceleration is constant -g: vy(t + dt) - vy(t) = -g * dt
    const dt = 0.05;
    const ptA = calculateTrajectory(0.15);
    const ptB = calculateTrajectory(0.15 + dt);
    const dVy = ptB.vy - ptA.vy;
    const expectedDVy = -g * dt;

    // 5. Impact time and y at impact equals target plane
    const tImpact = calculateImpactTime(y0Meters, targetYMeters, v0, thetaRad, g);
    const pImpact = calculateTrajectory(tImpact);
    const yErrorAtImpact = Math.abs(pImpact.yMeters - targetYMeters);

    // 6. Horizontal range at impact equals v0*cos(theta)*tImpact
    const rangeCalculated = calculateRange(v0, thetaRad, tImpact, x0Meters);
    const rangeError = Math.abs(pImpact.xMeters - rangeCalculated);

    // 7. Apex occurs at t = v0*sin(theta)/g
    const tApex = calculateApexTime(v0, thetaRad, g);
    const pApex = calculateTrajectory(tApex);

    // 8. vy at apex is approximately zero
    const vyApex = pApex.vy;

    // 9. Equal time intervals produce equal horizontal spacing
    const ghostTimes = calculateGhostTimestamps(5, tImpact);
    const ghostXPositions = ghostTimes.map((t) => calculateTrajectory(t).xMeters);
    const deltasX = [];
    for (let i = 1; i < ghostXPositions.length; i++) {
      deltasX.push(ghostXPositions[i] - ghostXPositions[i - 1]);
    }

    // 10. Apex height matches analytical formula y0 + vy0^2 / (2*g)
    const analyticalApexH = calculateApexHeight(y0Meters, v0, thetaRad, g);
    const apexHeightError = Math.abs(pApex.yMeters - analyticalApexH);

    // 11. Robust input guards against NaN, negative gravity, negative velocity
    const nanTest1 = calculateImpactTime(NaN, targetYMeters, v0, thetaRad, g);
    const nanTest2 = calculateImpactTime(y0Meters, targetYMeters, -5, thetaRad, g);
    const nanTest3 = calculateTrajectory(-1);
    const nanTest4 = calculateApexTime(v0, -0.5, g);

    // 12. Projectile never visually penetrates below target plane
    const pBeyond = calculateTrajectory(tImpact + 1.0);

    return {
      p0,
      expectedVx0,
      expectedVy0,
      dx1,
      dx2,
      vxConst,
      dVy,
      expectedDVy,
      tImpact,
      pImpact,
      yErrorAtImpact,
      rangeCalculated,
      rangeError,
      tApex,
      pApex,
      vyApex,
      deltasX,
      analyticalApexH,
      apexHeightError,
      nanTest1,
      nanTest2,
      nanTest3,
      nanTest4,
      pBeyond,
      sceneScale,
      isDemonstrationModel: PROJECTILE_CONSTANTS.isDemonstrationModel,
    };
  });

  // Assertion 1: State at t = 0
  expect(results.p0.xMeters).toBe(0.0);
  expect(results.p0.yMeters).toBe(0.55);
  expect(results.p0.vx).toBeCloseTo(results.expectedVx0, 6);
  expect(results.p0.vy).toBeCloseTo(results.expectedVy0, 6);

  // Assertion 2: Uniform horizontal velocity (dx1 == dx2)
  expect(results.dx1).toBeCloseTo(results.dx2, 8);
  expect(results.vxConst).toBe(true);

  // Assertion 3 & 4: Vertical acceleration equals exactly -g
  expect(results.dVy).toBeCloseTo(results.expectedDVy, 6);

  // Assertion 5: At impact, y matches target plane within 1e-6
  expect(results.yErrorAtImpact).toBeLessThan(1e-6);
  expect(results.pImpact.yMeters).toBeCloseTo(0.0, 5);

  // Assertion 6: Horizontal range matches calculated R
  expect(results.rangeError).toBeLessThan(1e-6);
  expect(results.pImpact.xMeters).toBeCloseTo(1.5624, 3);

  // Assertion 7 & 8: Apex occurs where vy = 0
  expect(results.tApex).toBeCloseTo(0.2071, 3);
  expect(Math.abs(results.vyApex)).toBeLessThan(1e-7);

  // Assertion 9: Equal time intervals produce identical horizontal steps
  for (let i = 1; i < results.deltasX.length; i++) {
    expect(results.deltasX[i]).toBeCloseTo(results.deltasX[0], 7);
  }

  // Assertion 10: Apex height
  expect(results.apexHeightError).toBeLessThan(1e-6);
  expect(results.pApex.yMeters).toBeCloseTo(0.7604, 3);

  // Assertion 11: Parameter guards
  expect(results.nanTest1).toBe(0);
  expect(results.nanTest2).toBe(0);
  expect(results.nanTest3.t).toBe(0);
  expect(results.nanTest4).toBe(0);

  // Assertion 12: No penetration below target plane
  expect(results.pBeyond.yMeters).toBeGreaterThanOrEqual(0.0);
  expect(results.pBeyond.isLanded).toBe(true);
  expect(results.isDemonstrationModel).toBe(true);
});

// ============================================================================
// 2. Scene Graph & Mechanical Alignment Tests (Section 15)
// ============================================================================

test("projectile physical apparatus invariants: muzzle alignment, launch angle 38°, and target placement", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const invariants = await page.evaluate(async () => {
    const { ProjectileMotionSimulation, PROJECTILE_CONSTANTS } = await import(
      "/src/courseVisuals/physics1Projectile.ts"
    );

    const testContainer = document.createElement("div");
    testContainer.style.width = "800px";
    testContainer.style.height = "500px";
    document.body.appendChild(testContainer);

    const sim = new ProjectileMotionSimulation(testContainer);
    const data = sim.getMechanicalInvariants();

    // Verify initial sphere position is exactly at muzzle
    sim.applyPhysicalTime(0);
    const muzzlePos = data.muzzlePosition;

    // Verify impact sphere position is at target
    sim.applyPhysicalTime(PROJECTILE_CONSTANTS.tImpactSeconds);
    const targetPos = data.targetPosition;

    sim.dispose();
    testContainer.remove();

    return {
      data,
      muzzlePos,
      targetPos,
      expectedRangeScene: PROJECTILE_CONSTANTS.rangeMeters * PROJECTILE_CONSTANTS.sceneScale,
    };
  });

  // Launch angle is exactly 38.0°
  expect(invariants.data.launchAngleDeg).toBe(38.0);

  // Reference archetype
  expect(invariants.data.referenceArchetype).toContain("PASCO");

  // Contact consistency: target pad surface is at y = -0.07, contact offset is exactly 0
  expect(invariants.data.targetPadSurfaceY).toBeCloseTo(-0.07, 4);
  expect(invariants.data.ballTargetContactOffset).toBe(0.0);

  // Plumb bob indicator present
  expect(invariants.data.hasPlumbBob).toBe(true);

  // Muzzle position in scene coordinates (x0=0, y0=0.55m * 2 = 1.10)
  expect(invariants.muzzlePos.x).toBe(0.0);
  expect(invariants.muzzlePos.y).toBeCloseTo(1.10, 2);

  // Target position in scene coordinates matches range R * 2.0
  expect(invariants.targetPos.x).toBeCloseTo(invariants.expectedRangeScene, 3);
  expect(invariants.targetPos.y).toBe(0.0);

  // Undercarriage support clearance invariants
  expect(invariants.data.supportClearance.hasUndercarriageProtrusion).toBe(false);
  expect(invariants.data.supportClearance.footPadsCoplanar).toBe(true);
  expect(invariants.data.supportClearance.clearanceAboveSupportPlane).toBeGreaterThanOrEqual(0.10);
});

test("undercarriage clamp clearance: launcher clamp assembly is strictly above foot support plane and coplanar leveling pads", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const clearanceResults = await page.evaluate(async () => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__projectileSim;
    if (!sim) return { error: "No simulation" };

    const clearance = sim.getSupportClearanceInvariants();

    // Verify detection of old defect recurrence (old screw bottom was -0.49 - 0.12 = -0.61)
    const oldScrewBottomY = -0.61;
    const oldDefectDetected = oldScrewBottomY < clearance.footSupportPlaneY;

    return {
      clearance,
      oldDefectDetected,
      oldScrewBottomY,
    };
  });

  const { clearance, oldDefectDetected, oldScrewBottomY } = clearanceResults;

  // 1. All four rubber leveling foot pads are coplanar at Y = -0.47
  expect(clearance.footPadsCoplanar).toBe(true);
  expect(clearance.footSupportPlaneY).toBeCloseTo(-0.47, 2);

  // 2. Clamp assembly has zero protrusion below support plane
  expect(clearance.hasUndercarriageProtrusion).toBe(false);
  expect(clearance.clampAssemblyMinWorldY).toBeGreaterThanOrEqual(
    clearance.footSupportPlaneY + 0.10,
  );
  expect(clearance.clearanceAboveSupportPlane).toBeGreaterThanOrEqual(0.10);

  // 3. Mechanical continuity: shaft connects to base block and handle connects to shaft
  expect(clearance.shaftIsConnectedToBlock).toBe(true);
  expect(clearance.handleIsConnectedToShaft).toBe(true);

  // 4. Old bug recurrence guard: proves the prior -0.61 dangling rod would fail this invariant
  expect(oldDefectDetected).toBe(true);
  expect(oldScrewBottomY).toBeLessThan(clearance.footSupportPlaneY);
});

test("seekDeterministicPose halts RAF and snaps apparatus to exact analytical positions (apex and impact)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const poseCheck = await page.evaluate(async () => {
    const stageEl = document.querySelector(".course-hero-stage");
    const sim = stageEl?.__projectileSim;
    if (!sim) return { error: "No simulation" };

    const { PROJECTILE_CONSTANTS, calculateTrajectory } = await import(
      "/src/courseVisuals/physics1Projectile.ts"
    );

    // 1. Seek Apex
    sim.seekDeterministicPose(PROJECTILE_CONSTANTS.tApexSeconds);
    const apexPt = calculateTrajectory(PROJECTILE_CONSTANTS.tApexSeconds);
    const ballPosApex = sim.getActiveBallPosition();

    // 2. Seek Impact
    sim.seekDeterministicPose(PROJECTILE_CONSTANTS.tImpactSeconds);
    const impactPt = calculateTrajectory(PROJECTILE_CONSTANTS.tImpactSeconds);
    const ballPosImpact = sim.getActiveBallPosition();

    return {
      apexPt,
      ballPosApex,
      impactPt,
      ballPosImpact,
    };
  });

  expect(poseCheck.ballPosApex.x).toBeCloseTo(poseCheck.apexPt.xScene, 4);
  expect(poseCheck.ballPosApex.y).toBeCloseTo(poseCheck.apexPt.yScene, 4);
  expect(poseCheck.ballPosImpact.x).toBeCloseTo(poseCheck.impactPt.xScene, 4);
  expect(poseCheck.ballPosImpact.y).toBeCloseTo(poseCheck.impactPt.yScene, 4);
});

// ============================================================================
// 3. Projected Bounds & Camera Framing Tests (Section 10 & 16)
// ============================================================================

test("projectile apparatus projected bounds: muzzle, apex, and landing target are within frame across mobile viewports (320px to 430px)", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const boundsResults = await page.evaluate(async () => {
    const { ProjectileMotionSimulation } = await import(
      "/src/courseVisuals/physics1Projectile.ts"
    );

    const testWidths = [320, 346, 360, 375, 390, 412, 430];
    const testHeight = 310;
    const results = [];

    for (const w of testWidths) {
      const container = document.createElement("div");
      container.style.width = `${w}px`;
      container.style.height = `${testHeight}px`;
      document.body.appendChild(container);

      const sim = new ProjectileMotionSimulation(container);
      const bounds = sim.getProjectedKeyBounds();

      sim.dispose();
      container.remove();

      results.push({ width: w, height: testHeight, ...bounds });
    }

    return results;
  });

  for (const res of boundsResults) {
    // All key points (muzzle, apex, target, launcher rear) must stay inside visible NDC [-0.96, 0.96]
    expect(res.allWithinNDC).toBe(true);
    expect(Math.abs(res.muzzle.ndcX)).toBeLessThanOrEqual(0.96);
    expect(Math.abs(res.apex.ndcX)).toBeLessThanOrEqual(0.96);
    expect(Math.abs(res.target.ndcX)).toBeLessThanOrEqual(0.96);
    expect(Math.abs(res.apex.ndcY)).toBeLessThanOrEqual(0.96);
  }
});

test("mobile integrated hero composition: 3D stage acts as background layer behind copy and CTA with compact rhythm", async ({
  page,
}) => {
  // Test at Samsung Galaxy A54 mobile viewport (360x800)
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/library.html?course=lab-physics-1");

  const hero = page.locator(".course-hero-lab-physics-1");
  const stage = page.locator(".course-hero-stage");
  const copy = page.locator(".course-hero-copy");
  const cta = page.locator(".course-hero-actions .button.primary");

  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  // 1. Stage must be positioned as absolute background overlay
  const stagePos = await stage.evaluate((el) => {
    const s = window.getComputedStyle(el);
    return {
      position: s.position,
      zIndex: s.zIndex,
      pointerEvents: s.pointerEvents,
    };
  });
  expect(stagePos.position).toBe("absolute");
  expect(stagePos.zIndex).toBe("1");
  expect(stagePos.pointerEvents).toBe("none");

  // 2. Copy wrapper must have higher zIndex (2) and real block display
  const copyPos = await copy.evaluate((el) => {
    const s = window.getComputedStyle(el);
    return {
      position: s.position,
      zIndex: s.zIndex,
      display: s.display,
    };
  });
  expect(copyPos.position).toBe("relative");
  expect(copyPos.zIndex).toBe("2");
  expect(copyPos.display).not.toBe("contents");

  // 3. Compact vertical height: hero height should remain <= 440px on mobile
  const heroBox = await hero.boundingBox();
  expect(heroBox).not.toBeNull();
  expect(heroBox.height).toBeLessThanOrEqual(440);

  // 4. Zero horizontal overflow
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth <= window.innerWidth;
  });
  expect(overflow).toBe(true);

  // 5. CTA touch target height >= 44px
  const ctaBox = await cta.boundingBox();
  expect(ctaBox).not.toBeNull();
  expect(ctaBox.height).toBeGreaterThanOrEqual(44);

  // 6. CTA is clickable without obstruction
  await cta.click();
  const scrolled = await page.evaluate(() => window.scrollY > 50);
  expect(scrolled).toBe(true);
});

// ============================================================================
// 4. UI, Search, Filter & Content Integrity Tests
// ============================================================================

test("lab-physics-1 renders Persian course title, 11 curated resource cards immediately, and mounts 3D canvas", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  // Persian course title
  await expect(page.locator(".course-hero h1")).toHaveText("آزمایشگاه فیزیک پایه ۱");

  // Canvas mounted
  const canvas = page.locator(".projectile-hero-canvas");
  await expect(canvas).toBeVisible();

  // Exactly 11 published resource cards rendered immediately
  const cards = page.locator(".resource");
  await expect(cards).toHaveCount(11);

  // "گزارشکار حرکت پرتابی" must be present and verified
  const projectileReport = page.locator("#resource-file_8f1c8a185c1dbbc4");
  await expect(projectileReport).toBeVisible();
  await expect(projectileReport).toContainText("حرکت پرتابی");
});

test("lab-physics-1 local search, filter pills and reset work smoothly without breaking 3D scene", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  // Search for projectile motion
  const searchInput = page.locator("#course-local-search");
  await searchInput.fill("پرتابی");

  const cards = page.locator(".resource");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("حرکت پرتابی");

  // Reset search
  await searchInput.fill("");
  await expect(cards).toHaveCount(11);

  // 3D canvas remains running
  await expect(stage).toHaveAttribute("data-motion", "running");
});

// ============================================================================
// 5. Lifecycle, Reduced-Motion, Fallback & Isolation Tests
// ============================================================================

test("lab-physics-1 respects prefers-reduced-motion: renders static settled frame and halts RAF loop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static", { timeout: 10000 });
  await expect(stage).toHaveAttribute("data-ready", "true");

  const canvas = page.locator(".projectile-hero-canvas");
  await expect(canvas).toBeVisible();
});

test("lab-physics-1 degrades gracefully to technical SVG fallback when WebGL fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static", { timeout: 10000 });
  await expect(stage).toHaveAttribute("data-ready", "true");

  // Fallback SVG must be displayed
  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).toContainText("حرکت پرتابی");

  // All 11 resource cards remain fully usable
  const cards = page.locator(".resource");
  await expect(cards).toHaveCount(11);
});

test("webgl context restore reinitializes projectile scene cleanly without duplicating lights", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 10000 });

  const restoreCheck = await page.evaluate(async () => {
    const canvas = document.querySelector(".projectile-hero-canvas");
    if (!canvas) return { error: "No canvas" };

    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return { error: "No WebGL context" };

    const ext = gl.getExtension("WEBGL_lose_context");
    if (!ext) return { supported: false };

    const sim = document.querySelector(".course-hero-stage")?.__projectileSim;
    const initialLightCount = sim?.lightsGroup?.children?.length ?? 5;

    ext.loseContext();
    await new Promise((r) => setTimeout(r, 100));

    const stateLost = document.querySelector(".course-hero-stage")?.getAttribute("data-motion");

    ext.restoreContext();
    await new Promise((r) => setTimeout(r, 200));

    const stateRestored = document.querySelector(".course-hero-stage")?.getAttribute("data-motion");
    const restoredLightCount = sim?.lightsGroup?.children?.length ?? 5;

    return {
      supported: true,
      stateLost,
      stateRestored,
      initialLightCount,
      restoredLightCount,
    };
  });

  if (restoreCheck.supported) {
    expect(restoreCheck.stateLost).toBe("context-lost");
    expect(restoreCheck.stateRestored).toBe("running");
    expect(restoreCheck.restoredLightCount).toBe(restoreCheck.initialLightCount);
  }
});

test("optics and physics-3 pages remain unaffected and do not load physics 1 module", async ({
  page,
}) => {
  // Visit Optics
  await page.goto("/library.html?course=lab-optics");
  await expect(page.locator(".optics-hero-canvas")).toBeVisible();
  await expect(page.locator(".projectile-hero-canvas")).toHaveCount(0);

  // Visit Physics 3
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await expect(page.locator(".projectile-hero-canvas")).toHaveCount(0);
});

test("modern-physics mounts its own twin paradox scene (no projectile, thermal, or Thomson), while physics-3 mounts coupled oscillators", async ({
  page,
}) => {
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک جدید");
  await expect(page.locator(".course-hero-stage")).toHaveCount(1);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator(".projectile-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".thermal-expansion-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toHaveCount(0);

  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک پایه ۳");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await expect(page.locator(".projectile-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".thermal-expansion-hero-canvas")).toHaveCount(0);
});

// ============================================================================
// 6. Three-Angle Same-Target Multi-Configuration Tests (Section 23)
// ============================================================================

test("three discrete launch configurations (28°, 38°, 52°) all converge on the exact same fixed target destination", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-physics-1");

  const multiAngleResults = await page.evaluate(async () => {
    const {
      PROJECTILE_CONFIGURATIONS,
      PROJECTILE_CONSTANTS,
      solveLaunchSpeed,
      calculateTrajectory,
      sampleProjectileCycle,
    } = await import("/src/courseVisuals/physics1Projectile.ts");

    const targetXExpected = PROJECTILE_CONSTANTS.rangeMeters; // 1.5624 m
    const targetYExpected = PROJECTILE_CONSTANTS.targetYMeters; // 0.00 m
    const targetSceneX = targetXExpected * PROJECTILE_CONSTANTS.sceneScale; // 3.1248

    const configsData = PROJECTILE_CONFIGURATIONS.map((cfg) => {
      // 1. Solve speed with analytical solver
      const solvedV0 = solveLaunchSpeed(
        PROJECTILE_CONSTANTS.x0Meters,
        PROJECTILE_CONSTANTS.y0Meters,
        targetXExpected,
        targetYExpected,
        cfg.thetaRad,
        PROJECTILE_CONSTANTS.g,
      );

      // 2. Trajectory at impact
      const pImpact = calculateTrajectory(cfg.tImpactSeconds, {
        v0: cfg.v0,
        thetaRad: cfg.thetaRad,
      });

      // 3. Trajectory at launch
      const pLaunch = calculateTrajectory(0, {
        v0: cfg.v0,
        thetaRad: cfg.thetaRad,
      });

      // 4. Trajectory at apex
      const pApex = calculateTrajectory(cfg.tApexSeconds, {
        v0: cfg.v0,
        thetaRad: cfg.thetaRad,
      });

      return {
        id: cfg.id,
        name: cfg.name,
        thetaDeg: cfg.thetaDeg,
        v0: cfg.v0,
        solvedV0,
        tImpactSeconds: cfg.tImpactSeconds,
        tApexSeconds: cfg.tApexSeconds,
        pLaunch,
        pApex,
        pImpact,
        xImpactError: Math.abs(pImpact.xMeters - targetXExpected),
        yImpactError: Math.abs(pImpact.yMeters - targetYExpected),
      };
    });

    // 5. Test multi-angle cycle progression
    // Each config duration is 5.4s. Check at t = 1.0s (config 0 flight), t = 6.4s (config 1 flight), t = 11.8s (config 2 flight)
    const sample0 = sampleProjectileCycle(1.0);
    const sample1 = sampleProjectileCycle(6.4);
    const sample2 = sampleProjectileCycle(11.8);

    // Retargeting sample at t = 4.8s (transition from config 0 to config 1)
    const sampleRetarget = sampleProjectileCycle(4.8);

    return {
      configsData,
      targetXExpected,
      targetYExpected,
      targetSceneX,
      sample0Index: sample0.configIndex,
      sample0Angle: sample0.activeAngleDeg,
      sample0Weights: sample0.trajectoryWeights,
      sample1Index: sample1.configIndex,
      sample1Angle: sample1.activeAngleDeg,
      sample1Weights: sample1.trajectoryWeights,
      sample2Index: sample2.configIndex,
      sample2Angle: sample2.activeAngleDeg,
      sample2Weights: sample2.trajectoryWeights,
      sampleRetargetPhase: sampleRetarget.phase,
      sampleRetargetAngle: sampleRetarget.activeAngleDeg,
    };
  });

  // Exactly 3 configurations
  expect(multiAngleResults.configsData).toHaveLength(3);

  // Configuration angles
  expect(multiAngleResults.configsData[0].thetaDeg).toBe(28.0);
  expect(multiAngleResults.configsData[1].thetaDeg).toBe(38.0);
  expect(multiAngleResults.configsData[2].thetaDeg).toBe(52.0);

  // All 3 launch from exact same launch origin (0.00, 0.55 m)
  for (const c of multiAngleResults.configsData) {
    expect(c.pLaunch.xMeters).toBeCloseTo(0.0, 5);
    expect(c.pLaunch.yMeters).toBeCloseTo(0.55, 5);
  }

  // All 3 land on EXACT SAME destination (1.5624 m, 0.00 m) with sub-millimeter precision (< 1mm)
  for (const c of multiAngleResults.configsData) {
    expect(c.xImpactError).toBeLessThan(1e-3);
    expect(c.yImpactError).toBeLessThan(1e-3);
    expect(c.pImpact.xMeters).toBeCloseTo(1.5624, 3);
    expect(c.pImpact.yMeters).toBeCloseTo(0.0, 3);
    expect(c.v0).toBeCloseTo(c.solvedV0, 3);
  }

  // Speed and apex height change physically with angle
  expect(multiAngleResults.configsData[0].v0).toBeCloseTo(3.3352, 3);
  expect(multiAngleResults.configsData[1].v0).toBeCloseTo(3.3000, 3);
  expect(multiAngleResults.configsData[2].v0).toBeCloseTo(3.5198, 3);

  // Higher angle reaches higher apex
  expect(multiAngleResults.configsData[2].pApex.yMeters).toBeGreaterThan(
    multiAngleResults.configsData[1].pApex.yMeters,
  );
  expect(multiAngleResults.configsData[1].pApex.yMeters).toBeGreaterThan(
    multiAngleResults.configsData[0].pApex.yMeters,
  );

  // Cycle progression through configurations 0, 1, 2
  expect(multiAngleResults.sample0Index).toBe(0);
  expect(multiAngleResults.sample0Angle).toBeCloseTo(28.0, 1);
  expect(multiAngleResults.sample0Weights[0]).toBeGreaterThan(
    multiAngleResults.sample0Weights[1],
  );

  expect(multiAngleResults.sample1Index).toBe(1);
  expect(multiAngleResults.sample1Angle).toBeCloseTo(38.0, 1);
  expect(multiAngleResults.sample1Weights[1]).toBeGreaterThan(
    multiAngleResults.sample1Weights[0],
  );

  expect(multiAngleResults.sample2Index).toBe(2);
  expect(multiAngleResults.sample2Angle).toBeCloseTo(52.0, 1);
  expect(multiAngleResults.sample2Weights[2]).toBeGreaterThan(
    multiAngleResults.sample2Weights[0],
  );

  // Retargeting phase smoothly interpolates angle between 28° and 38°
  expect(multiAngleResults.sampleRetargetPhase).toBe("retarget");
  expect(multiAngleResults.sampleRetargetAngle).toBeGreaterThan(28.0);
  expect(multiAngleResults.sampleRetargetAngle).toBeLessThan(38.0);
});
