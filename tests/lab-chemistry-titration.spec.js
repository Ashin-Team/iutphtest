import { test, expect } from "@playwright/test";

// ============================================================================
// Group A: Pure State, Deterministic Schedule & Chemistry (@smoke single check)
// ============================================================================

test("A01-A15: chemistry titration deterministic schedule, 5-dose near-endpoint ledger, transient vs persistent pink, and boundary safety @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(async () => {
    const {
      TITRATION_MODEL_ANCHORS,
      TITRATION_SCHEDULE,
      TITRATION_LOOP_DURATION_SECONDS,
      sampleTitrationCycle,
      computeDropletTrajectory,
      sampleFlaskInnerRadius,
      sampleFlaskOuterRadius,
    } = await import("/src/courseVisuals/chemistryTitration.ts");

    // A01: Repeated sampling at identical timestamp yields exact identical state
    const sA = sampleTitrationCycle(4.25);
    const sB = sampleTitrationCycle(4.25);
    const deterministicMatch = JSON.stringify(sA) === JSON.stringify(sB);

    // A02: Loop wrap & reset semantics
    const s0 = sampleTitrationCycle(0.0);
    const sWrap = sampleTitrationCycle(TITRATION_LOOP_DURATION_SECONDS);
    const sPreReset = sampleTitrationCycle(14.95);
    const sMidResetBefore = sampleTitrationCycle(15.49);
    const sMidResetAfter = sampleTitrationCycle(15.51);

    // A03: Negative and non-finite inputs remain finite and safe
    const sNeg = sampleTitrationCycle(-1.5);
    const sWrappedNeg = sampleTitrationCycle(TITRATION_LOOP_DURATION_SECONDS - 1.5);
    const sNaN = sampleTitrationCycle(Number.NaN);
    const sInf = sampleTitrationCycle(Number.POSITIVE_INFINITY);
    const allFinite = [sNeg, sNaN, sInf].every((s) =>
      Object.values(s).every((v) => typeof v !== "number" || Number.isFinite(v)),
    );

    // A04-A09, A12-A15: Boundary checks around every release and impact across all 5 doses
    const eps = 1e-4;
    const doseChecks = TITRATION_SCHEDULE.map((dose, idx) => {
      const preGrow = sampleTitrationCycle(dose.growStart - eps);
      const midGrow = sampleTitrationCycle((dose.growStart + dose.release) * 0.5);
      const preRel = sampleTitrationCycle(dose.release - eps);
      const atRel = sampleTitrationCycle(dose.release);
      const midFall = sampleTitrationCycle((dose.release + dose.impact) * 0.5);
      const preImp = sampleTitrationCycle(dose.impact - eps);
      const atImp = sampleTitrationCycle(dose.impact);
      const midMix = sampleTitrationCycle(dose.impact + 0.22);
      const atMixEnd = sampleTitrationCycle(dose.mixEnd);
      const atSettle = sampleTitrationCycle(dose.settleEnd);

      // Monotone downward flight
      const f1 = sampleTitrationCycle(dose.release + 0.15);
      const f2 = sampleTitrationCycle(dose.release + 0.35);
      const f3 = sampleTitrationCycle(dose.release + 0.55);
      const monotoneFall = f1.dropWorldY > f2.dropWorldY && f2.dropWorldY > f3.dropWorldY;

      const trajRel = computeDropletTrajectory(atRel);
      const trajPreImp = computeDropletTrajectory(preImp);
      const trajAtImp = computeDropletTrajectory(atImp);

      return {
        idx,
        orderValid: dose.growStart < dose.release && dose.release < dose.impact && dose.impact < dose.mixEnd,
        preRelCount: preRel.releasedCount,
        atRelCount: atRel.releasedCount,
        preRelInFlight: preRel.inFlightDose,
        atRelInFlight: atRel.inFlightDose,
        preImpDelivered: preImp.deliveredCount,
        atImpDelivered: atImp.deliveredCount,
        atImpInFlight: atImp.inFlightDose,
        preImpPlume: preImp.plumeStrength,
        midMixPlume: midMix.plumeStrength,
        settlePlume: atSettle.plumeStrength,
        settleBulk: atSettle.bulkPinkIntensity,
        midGrowDropState: midGrow.dropState,
        midFallDropState: midFall.dropState,
        atImpDropState: atImp.dropState,
        monotoneFall,
        centeredDuringGrow: Math.hypot(midGrow.flaskOffsetX, midGrow.flaskOffsetZ) === 0,
        centeredDuringFall: Math.hypot(midFall.flaskOffsetX, midFall.flaskOffsetZ) === 0,
        centeredAtSettle: Math.hypot(atSettle.flaskOffsetX, atSettle.flaskOffsetZ) === 0,
        swirlingDuringMix: Math.hypot(midMix.flaskOffsetX, midMix.flaskOffsetZ) > 0.002,
        valveOpenGrow: midGrow.valveOpenFactor > 0.3,
        valveClosedBefore: preGrow.valveOpenFactor === 0 || idx > 0,
        dropStartsAtTip: Math.abs(trajRel.worldY - TITRATION_MODEL_ANCHORS.tipOutletWorldY) < 0.05,
        dropVisibleBeforeImpact: trajPreImp.visible,
        dropHiddenAtImpact: !trajAtImp.visible,
        mixEndBulk: atMixEnd.bulkPinkIntensity,
      };
    });

    // A09: Endpoint hold check at two distinct times
    const holdA = sampleTitrationCycle(12.9);
    const holdB = sampleTitrationCycle(14.5);

    // A10: Monotonic burette descent & flask rise over active cycle [0 .. 14.9]
    let buretteMonotoneDown = true;
    let flaskMonotoneUp = true;
    let prevB = Infinity;
    let prevF = -Infinity;
    for (let t = 0; t <= 14.9; t += 0.1) {
      const s = sampleTitrationCycle(t);
      if (s.buretteLiquidTopY > prevB + 1e-7) buretteMonotoneDown = false;
      if (s.flaskFillY < prevF - 1e-7) flaskMonotoneUp = false;
      prevB = s.buretteLiquidTopY;
      prevF = s.flaskFillY;
    }

    // Profile sanity
    const profileConsistent =
      sampleFlaskInnerRadius(1.2) > 0.1 &&
      sampleFlaskOuterRadius(1.2) > sampleFlaskInnerRadius(1.2) &&
      sampleFlaskInnerRadius(0.01) === 0;

    return {
      deterministicMatch,
      s0,
      sWrap,
      sPreReset,
      sMidResetBefore,
      sMidResetAfter,
      negMatchesWrapped: Math.abs(sNeg.normalizedTime - sWrappedNeg.normalizedTime) < 1e-9,
      allFinite,
      doseCount: TITRATION_SCHEDULE.length,
      doseChecks,
      holdA,
      holdB,
      buretteMonotoneDown,
      flaskMonotoneUp,
      profileConsistent,
    };
  });

  expect(audit.deterministicMatch).toBe(true);
  expect(audit.s0.deliveredCount).toBe(0);
  expect(audit.s0.bulkPinkIntensity).toBe(0);
  expect(audit.sWrap.deliveredCount).toBe(0);
  expect(audit.sPreReset.deliveredCount).toBe(5);
  expect(audit.sPreReset.isEndpointReached).toBe(true);
  expect(audit.sMidResetBefore.deliveredCount).toBe(5);
  expect(audit.sMidResetAfter.deliveredCount).toBe(0);
  expect(audit.sMidResetAfter.releasedCount).toBe(0);
  expect(audit.negMatchesWrapped).toBe(true);
  expect(audit.allFinite).toBe(true);
  expect(audit.doseCount).toBe(5);
  expect(audit.buretteMonotoneDown).toBe(true);
  expect(audit.flaskMonotoneUp).toBe(true);
  expect(audit.profileConsistent).toBe(true);

  for (const d of audit.doseChecks) {
    expect(d.orderValid).toBe(true);
    expect(d.atRelCount).toBe(d.idx + 1);
    expect(d.preRelCount).toBe(d.idx);
    expect(d.atRelInFlight).toBe(1);
    expect(d.preImpDelivered).toBe(d.idx);
    expect(d.atImpDelivered).toBe(d.idx + 1);
    expect(d.atImpInFlight).toBe(0);
    expect(d.preImpPlume).toBe(0);
    expect(d.midMixPlume).toBeGreaterThan(0.1);
    expect(d.midGrowDropState).toBe("growing");
    expect(d.midFallDropState).toBe("falling");
    expect(d.atImpDropState).toBe("hidden");
    expect(d.monotoneFall).toBe(true);
    expect(d.centeredDuringGrow).toBe(true);
    expect(d.centeredDuringFall).toBe(true);
    expect(d.centeredAtSettle).toBe(true);
    expect(d.swirlingDuringMix).toBe(true);
    expect(d.valveOpenGrow).toBe(true);
    expect(d.dropStartsAtTip).toBe(true);
    expect(d.dropVisibleBeforeImpact).toBe(true);
    expect(d.dropHiddenAtImpact).toBe(true);
    if (d.idx < 4) {
      // Pre-endpoint: transient pink fades back clear before next dose
      expect(d.settlePlume).toBeLessThan(0.05);
      expect(d.settleBulk).toBeLessThan(0.05);
    } else {
      // Dose 5: persistent uniform pale pink endpoint
      expect(d.mixEndBulk).toBeCloseTo(1.0, 4);
    }
  }

  expect(audit.holdA.bulkPinkIntensity).toBeCloseTo(1.0, 4);
  expect(audit.holdB.bulkPinkIntensity).toBeCloseTo(1.0, 4);
  expect(audit.holdA.plumeStrength).toBe(0);
  expect(audit.holdB.plumeStrength).toBe(0);
  expect(audit.holdA.valveOpenFactor).toBe(0);
  expect(audit.holdB.valveOpenFactor).toBe(0);
  expect(audit.holdA.deliveredCount).toBe(5);
});

// ============================================================================
// Group B: Real Transformed Mechanical Geometry & Load-Path Audits
// ============================================================================

test("B01-B20: real transformed meshes verify grounded feet, socket/rod/clamp load path, open burette/flask bores, stopcock joints, and swirl clearances", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(async () => {
    const { THREE, TITRATION_MODEL_ANCHORS, sampleTitrationCycle } = await import(
      "/src/courseVisuals/chemistryTitration.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__chemistryTitrationSim;
    if (!sim) return null;

    const scene = sim.getScene();
    sim.setTimeOverride(0.0);
    scene.updateMatrixWorld(true);

    const requiredNames = [
      "chemistryBase",
      "chemistryDeck",
      "footPad_0",
      "footPad_1",
      "footPad_2",
      "footPad_3",
      "footBrass_0",
      "standSocket",
      "standRod",
      "clampCollar",
      "clampFastener",
      "clampArm",
      "buretteGripLeft",
      "buretteGripRight",
      "buretteGlass",
      "buretteGraduations",
      "buretteLiquidBody",
      "buretteMeniscus",
      "stopcockBody",
      "stopcockSpindle",
      "stopcockHandle",
      "buretteTip",
      "flaskGroup",
      "flaskGlass",
      "flaskLiquidBody",
      "flaskLiquidSurface",
      "titrationDroplet",
    ];
    const missingNames = requiredNames.filter((n) => !scene.getObjectByName(n));

    const boxOf = (name) => {
      const obj = scene.getObjectByName(name);
      if (!obj) return null;
      const b = new THREE.Box3().setFromObject(obj);
      return {
        minX: b.min.x,
        maxX: b.max.x,
        minY: b.min.y,
        maxY: b.max.y,
        minZ: b.min.z,
        maxZ: b.max.z,
      };
    };

    // Check all solid meshes have finite positions, positive extents, and minY >= 0
    let lowestSolidMinY = Infinity;
    let nonFiniteCount = 0;
    let nonPositiveExtentCount = 0;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.name !== "contactShadow") {
        const b = new THREE.Box3().setFromObject(obj);
        if (b.min.y < lowestSolidMinY) lowestSolidMinY = b.min.y;
        const size = new THREE.Vector3();
        b.getSize(size);
        if (size.x <= 0 || size.y <= 0 || size.z <= 0) {
          nonPositiveExtentCount++;
        }
        const pos = obj.geometry?.getAttribute("position");
        if (pos) {
          for (let i = 0; i < pos.count; i++) {
            if (
              !Number.isFinite(pos.getX(i)) ||
              !Number.isFinite(pos.getY(i)) ||
              !Number.isFinite(pos.getZ(i))
            ) {
              nonFiniteCount++;
            }
          }
        }
      }
    });

    const base = boxOf("chemistryBase");
    const deck = boxOf("chemistryDeck");
    const feet = [0, 1, 2, 3].map((i) => ({
      pad: boxOf(`footPad_${i}`),
      brass: boxOf(`footBrass_${i}`),
    }));
    const socket = boxOf("standSocket");
    const rod = boxOf("standRod");
    const collar = boxOf("clampCollar");
    const fastener = boxOf("clampFastener");
    const arm = boxOf("clampArm");
    const gripLeft = boxOf("buretteGripLeft");
    const gripRight = boxOf("buretteGripRight");
    const burette = boxOf("buretteGlass");
    const stopcock = boxOf("stopcockBody");
    const handle = boxOf("stopcockHandle");
    const spindle = boxOf("stopcockSpindle");
    const tip = boxOf("buretteTip");
    const flask = boxOf("flaskGlass");

    // Check real open bores at burette upper lip, burette tip outlet, and flask mouth
    const minRadialInZone = (meshName, yMin, yMax, centerX, centerZ) => {
      const mesh = scene.getObjectByName(meshName);
      if (!mesh) return -1;
      const pos = mesh.geometry.getAttribute("position");
      const v = new THREE.Vector3();
      let minR = Infinity;
      let count = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        if (v.y >= yMin && v.y <= yMax) {
          const r = Math.hypot(v.x - centerX, v.z - centerZ);
          if (r < minR) minR = r;
          count++;
        }
      }
      return count > 0 ? minR : -1;
    };

    const a = TITRATION_MODEL_ANCHORS;
    const buretteTopMinR = minRadialInZone("buretteGlass", 4.08, 4.12, a.axisX, a.axisZ);
    const tipOutletMinR = minRadialInZone("buretteTip", 1.935, 1.955, a.axisX, a.axisZ);
    const flaskMouthMinR = minRadialInZone("flaskGlass", 1.56, 1.60, a.axisX, a.axisZ);

    // Raycast down central axis from above burette lip through tip & flask mouth to verify no hidden horizontal cap
    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(a.axisX, 4.5, a.axisZ),
      new THREE.Vector3(0, -1, 0),
    );
    const buretteHits = raycaster.intersectObject(scene.getObjectByName("buretteGlass"), false);
    const flaskMouthRay = new THREE.Raycaster(
      new THREE.Vector3(a.axisX, 1.80, a.axisZ),
      new THREE.Vector3(0, -1, 0),
    );
    const flaskHits = flaskMouthRay.intersectObject(scene.getObjectByName("flaskGlass"), false);
    const highestFlaskCenterHitY =
      flaskHits.length > 0 ? Math.max(...flaskHits.map((h) => h.point.y)) : -1;

    // Check clamp grip inner radius never enters burette bore (must be >= buretteOuterRadius - 0.002)
    const gripLeftMinR = minRadialInZone(
      "buretteGripLeft",
      a.clampGripCenterY - 0.05,
      a.clampGripCenterY + 0.05,
      a.axisX,
      a.axisZ,
    );
    const gripRightMinR = minRadialInZone(
      "buretteGripRight",
      a.clampGripCenterY - 0.05,
      a.clampGripCenterY + 0.05,
      a.axisX,
      a.axisZ,
    );

    // Check flask motion extrema across mixing phase (deck contact, footprint containment, stand clearance)
    let minFlaskBottomY = Infinity;
    let maxFlaskBottomY = -Infinity;
    let minFlaskStandGap = Infinity;
    let flaskInsideDeck = true;

    for (let t = 1.65; t <= 2.75; t += 0.05) {
      sim.setTimeOverride(t);
      scene.updateMatrixWorld(true);
      const fBox = boxOf("flaskGlass");
      minFlaskBottomY = Math.min(minFlaskBottomY, fBox.minY);
      maxFlaskBottomY = Math.max(maxFlaskBottomY, fBox.minY);
      if (
        fBox.minX < deck.minX ||
        fBox.maxX > deck.maxX ||
        fBox.minZ < deck.minZ ||
        fBox.maxZ > deck.maxZ
      ) {
        flaskInsideDeck = false;
      }
      const fCenter = new THREE.Vector2(
        (fBox.minX + fBox.maxX) * 0.5,
        (fBox.minZ + fBox.maxZ) * 0.5,
      );
      const gap =
        fCenter.distanceTo(new THREE.Vector2(a.standX, a.standZ)) -
        a.flaskMaxOuterRadius -
        a.standSocketOuterRadius;
      minFlaskStandGap = Math.min(minFlaskStandGap, gap);
    }

    // Check stopcock handle attaches to spindle across open & shut states
    sim.setTimeOverride(0.8); // growing / valve open
    scene.updateMatrixWorld(true);
    const handleOpen = boxOf("stopcockHandle");
    const spindleOpen = boxOf("stopcockSpindle");
    sim.setTimeOverride(0.0);

    return {
      missingNames,
      lowestSolidMinY,
      nonFiniteCount,
      nonPositiveExtentCount,
      base,
      deck,
      feet,
      socket,
      rod,
      collar,
      fastener,
      arm,
      gripLeft,
      gripRight,
      burette,
      stopcock,
      handle,
      spindle,
      handleOpen,
      spindleOpen,
      tip,
      flask,
      buretteTopMinR,
      tipOutletMinR,
      flaskMouthMinR,
      buretteCenterRayHitCount: buretteHits.length,
      highestFlaskCenterHitY,
      gripLeftMinR,
      gripRightMinR,
      minFlaskBottomY,
      maxFlaskBottomY,
      flaskInsideDeck,
      minFlaskStandGap,
      anchors: a,
    };
  });

  expect(audit).toBeTruthy();
  expect(audit.missingNames).toEqual([]);
  expect(audit.nonFiniteCount).toBe(0);
  expect(audit.nonPositiveExtentCount).toBe(0);
  expect(audit.lowestSolidMinY).toBeGreaterThanOrEqual(-0.002);

  // Feet grounded on Y=0, meeting base underside, inside base X/Z footprint
  for (const f of audit.feet) {
    expect(f.pad.minY).toBeCloseTo(0.0, 3);
    expect(f.brass.maxY).toBeCloseTo(audit.base.minY, 3);
    expect(f.pad.minX).toBeGreaterThanOrEqual(audit.base.minX);
    expect(f.pad.maxX).toBeLessThanOrEqual(audit.base.maxX);
    expect(f.pad.minZ).toBeGreaterThanOrEqual(audit.base.minZ);
    expect(f.pad.maxZ).toBeLessThanOrEqual(audit.base.maxZ);
  }

  // Socket & stand rod load path
  expect(audit.socket.minY).toBeCloseTo(audit.deck.maxY, 3);
  expect(audit.socket.minX).toBeGreaterThanOrEqual(audit.deck.minX);
  expect(audit.socket.maxX).toBeLessThanOrEqual(audit.deck.maxX);
  expect(audit.rod.minY).toBeGreaterThan(audit.socket.minY);
  expect(audit.rod.minY).toBeLessThan(audit.socket.maxY - 0.02);
  expect((audit.rod.minX + audit.rod.maxX) * 0.5).toBeCloseTo(audit.anchors.standX, 3);
  expect((audit.rod.minZ + audit.rod.maxZ) * 0.5).toBeCloseTo(audit.anchors.standZ, 3);

  // Collar coaxial with rod; fastener touches collar; arm reaches collar & grip
  expect((audit.collar.minX + audit.collar.maxX) * 0.5).toBeCloseTo(audit.anchors.standX, 3);
  expect((audit.collar.minZ + audit.collar.maxZ) * 0.5).toBeCloseTo(audit.anchors.standZ, 3);
  expect(audit.fastener.maxX).toBeGreaterThan(audit.collar.minX);
  expect(audit.arm.minX).toBeLessThan(audit.collar.maxX);
  expect(audit.arm.maxX).toBeGreaterThan(audit.gripLeft.minX - 0.03);

  // Grip wraps outer burette wall cleanly without penetrating glass bore
  expect(audit.gripLeftMinR).toBeGreaterThanOrEqual(audit.anchors.buretteOuterRadius - 0.002);
  expect(audit.gripRightMinR).toBeGreaterThanOrEqual(audit.anchors.buretteOuterRadius - 0.002);

  // Burette, stopcock, tip, flask coaxial centerline & positive air gap
  expect((audit.burette.minX + audit.burette.maxX) * 0.5).toBeCloseTo(audit.anchors.axisX, 3);
  expect((audit.tip.minX + audit.tip.maxX) * 0.5).toBeCloseTo(audit.anchors.axisX, 3);
  expect((audit.flask.minX + audit.flask.maxX) * 0.5).toBeCloseTo(audit.anchors.axisX, 3);
  expect(audit.stopcock.maxY).toBeGreaterThan(audit.burette.minY);
  expect(audit.tip.maxY).toBeGreaterThan(audit.stopcock.minY);
  expect(audit.tip.minY - audit.flask.maxY).toBeGreaterThan(0.30);

  // Stopcock handle attaches to spindle in both shut and open states
  expect(audit.handle.minZ).toBeGreaterThan(audit.spindle.minZ);
  expect(audit.handleOpen.minZ).toBeGreaterThan(audit.spindleOpen.minZ);

  // Open bores verified by vertex radial inspection & central raycasts
  expect(audit.buretteTopMinR).toBeGreaterThan(0.065);
  expect(audit.tipOutletMinR).toBeGreaterThan(0.010);
  expect(audit.flaskMouthMinR).toBeGreaterThan(0.135);
  expect(audit.buretteCenterRayHitCount).toBe(0);
  expect(audit.highestFlaskCenterHitY).toBeLessThan(audit.anchors.deckTopY + 0.06);

  // Flask swirl containment & stand clearance
  expect(audit.minFlaskBottomY).toBeCloseTo(audit.deck.maxY, 3);
  expect(audit.maxFlaskBottomY).toBeCloseTo(audit.deck.maxY, 3);
  expect(audit.flaskInsideDeck).toBe(true);
  expect(audit.minFlaskStandGap).toBeGreaterThan(0.40);
});

// ============================================================================
// Group C: Liquid Volume Containment, Droplet Path & Memory Stability
// ============================================================================

test("C01-C14: liquid vertices contained inside inner flask/burette profiles, drop clears mouth, shader colors shift only at endpoint, zero allocation growth", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(async () => {
    const {
      THREE,
      TITRATION_MODEL_ANCHORS,
      TITRATION_SCHEDULE,
      sampleFlaskInnerRadius,
      sampleTitrationCycle,
    } = await import("/src/courseVisuals/chemistryTitration.ts");

    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__chemistryTitrationSim;
    if (!sim) return null;
    const scene = sim.getScene();
    const a = TITRATION_MODEL_ANCHORS;

    const flaskLiqBody = scene.getObjectByName("flaskLiquidBody");
    const flaskLiqSurf = scene.getObjectByName("flaskLiquidSurface");
    const buretteLiq = scene.getObjectByName("buretteLiquidBody");
    const droplet = scene.getObjectByName("titrationDroplet");
    const flaskGroup = scene.getObjectByName("flaskGroup");

    const checkLiquidContainmentAtTime = (t) => {
      sim.setTimeOverride(t);
      scene.updateMatrixWorld(true);
      const s = sampleTitrationCycle(t);

      let maxFlaskViolation = -Infinity;
      let minFlaskFloorGap = Infinity;
      let nonFinite = 0;

      for (const mesh of [flaskLiqBody, flaskLiqSurf]) {
        const pos = mesh.geometry.getAttribute("position");
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
            nonFinite++;
            continue;
          }
          const r = Math.hypot(x, z);
          const rInner = sampleFlaskInnerRadius(y);
          maxFlaskViolation = Math.max(maxFlaskViolation, r - rInner);
          minFlaskFloorGap = Math.min(minFlaskFloorGap, y - a.flaskInnerFloorY);
        }
      }

      // Burette liquid radial containment
      let maxBuretteViolation = -Infinity;
      const bPos = buretteLiq.geometry.getAttribute("position");
      for (let i = 0; i < bPos.count; i++) {
        const r = Math.hypot(bPos.getX(i), bPos.getZ(i));
        maxBuretteViolation = Math.max(maxBuretteViolation, r - a.buretteInnerRadius);
      }

      return {
        t,
        maxFlaskViolation,
        minFlaskFloorGap,
        maxBuretteViolation,
        nonFinite,
        flaskXOffset: flaskGroup.position.x - a.axisX,
        expectedXOffset: s.flaskOffsetX,
      };
    };

    const containmentSamples = [0.0, 2.0, 4.4, 9.1, 11.9, 13.5].map(checkLiquidContainmentAtTime);

    // Droplet trajectory across Dose 1 flight (release=0.90, impact=1.65)
    const d0 = TITRATION_SCHEDULE[0];
    const flightSamples = [0.90, 1.05, 1.25, 1.45, 1.62].map((t) => {
      sim.setTimeOverride(t);
      scene.updateMatrixWorld(true);
      const dropBox = new THREE.Box3().setFromObject(droplet);
      const dropMaxR = Math.max(
        Math.hypot(dropBox.min.x - a.axisX, dropBox.min.z - a.axisZ),
        Math.hypot(dropBox.max.x - a.axisX, dropBox.max.z - a.axisZ),
      );
      return {
        t,
        visible: droplet.visible,
        worldX: droplet.position.x,
        worldY: droplet.position.y,
        worldZ: droplet.position.z,
        dropMaxR,
        mouthInnerR: a.flaskMouthInnerRadius,
      };
    });

    // At impact, droplet must be hidden
    sim.setTimeOverride(d0.impact);
    const atImpactVisible = droplet.visible;

    // Uniforms & material checks at pre-endpoint settled vs transient vs endpoint
    sim.setTimeOverride(5.1); // settled clear after dose 2
    const statsClear = sim.getDiagnosticsStats();
    sim.setTimeOverride(8.85); // transient pink dose 4
    const statsTransient = sim.getDiagnosticsStats();
    sim.setTimeOverride(13.5); // stable endpoint
    const statsEndpoint = sim.getDiagnosticsStats();

    // Jump backward & forward, verify no stale transforms or geometry allocation growth
    const beforeMem = sim.getDiagnosticsStats();
    for (let i = 0; i < 20; i++) {
      sim.setTimeOverride((i * 0.73) % 16.0);
    }
    const afterMem = sim.getDiagnosticsStats();

    return {
      containmentSamples,
      flightSamples,
      atImpactVisible,
      statsClear,
      statsTransient,
      statsEndpoint,
      geoGrowth: afterMem.geometries - beforeMem.geometries,
      texGrowth: afterMem.textures - beforeMem.textures,
      axisX: a.axisX,
      axisZ: a.axisZ,
    };
  });

  expect(audit).toBeTruthy();
  for (const c of audit.containmentSamples) {
    expect(c.nonFinite).toBe(0);
    expect(c.maxFlaskViolation).toBeLessThan(-0.004);
    expect(c.minFlaskFloorGap).toBeGreaterThanOrEqual(0.002);
    expect(c.maxBuretteViolation).toBeLessThan(-0.002);
    expect(c.flaskXOffset).toBeCloseTo(c.expectedXOffset, 5);
  }

  for (const f of audit.flightSamples) {
    expect(f.visible).toBe(true);
    expect(f.worldX).toBeCloseTo(audit.axisX, 5);
    expect(f.worldZ).toBeCloseTo(audit.axisZ, 5);
    expect(f.dropMaxR).toBeLessThan(f.mouthInnerR - 0.08);
  }
  expect(audit.atImpactVisible).toBe(false);

  expect(audit.statsClear.liquidUniforms.bulkPink).toBeLessThan(0.02);
  expect(audit.statsClear.liquidUniforms.plumeStrength).toBeLessThan(0.02);
  expect(audit.statsTransient.liquidUniforms.plumeStrength).toBeGreaterThan(0.5);
  expect(audit.statsEndpoint.liquidUniforms.bulkPink).toBeCloseTo(1.0, 4);
  expect(audit.statsEndpoint.liquidUniforms.plumeStrength).toBeLessThan(0.02);

  expect(audit.geoGrowth).toBe(0);
  expect(audit.texGrowth).toBe(0);
});

// ============================================================================
// Group D: Responsive Fit, Fixed Camera & Mobile Overlay DOM Audits
// ============================================================================

const viewports = [
  { width: 320, height: 700, expectedMode: "mobile", label: "smallest-phone" },
  { width: 320, height: 568, expectedMode: "mobile", label: "short-narrow-phone" },
  { width: 346, height: 740, expectedMode: "mobile", label: "narrow-phone" },
  { width: 360, height: 800, expectedMode: "mobile", label: "common-phone" },
  { width: 360, height: 640, expectedMode: "mobile", label: "short-phone" },
  { width: 375, height: 812, expectedMode: "mobile", label: "iphone-x" },
  { width: 390, height: 844, expectedMode: "mobile", label: "iphone-13" },
  { width: 414, height: 896, expectedMode: "mobile", label: "large-phone-414" },
  { width: 430, height: 900, expectedMode: "mobile", label: "large-phone-430" },
  { width: 600, height: 800, expectedMode: "mobile", label: "small-tablet-600" },
  { width: 699, height: 800, expectedMode: "mobile", label: "pre-tablet-699" },
  { width: 700, height: 900, expectedMode: "tablet", label: "post-tablet-700" },
  { width: 768, height: 1024, expectedMode: "tablet", label: "tablet-768" },
  { width: 820, height: 1180, expectedMode: "tablet", label: "tablet-820" },
  { width: 844, height: 390, expectedMode: "tablet", label: "landscape-phone-844" },
  { width: 899, height: 900, expectedMode: "tablet", label: "last-overlay-899" },
  { width: 900, height: 900, expectedMode: "desktop", label: "first-desktop-900" },
  { width: 1024, height: 768, expectedMode: "desktop", label: "compact-desktop-1024" },
  { width: 1280, height: 720, expectedMode: "desktop", label: "compact-desktop-1280" },
  { width: 1366, height: 768, expectedMode: "desktop", label: "common-desktop-1366" },
  { width: 1440, height: 900, expectedMode: "desktop", label: "target-desktop-1440" },
  { width: 1920, height: 1080, expectedMode: "desktop", label: "wide-desktop-1920" },
];

test("D01-D12: 22-viewport responsive matrix: full apparatus containment, zero overflow, overlay layering, and occupancy", async ({
  page,
}) => {
  await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();
  await page.waitForTimeout(200);

  for (const vp of viewports) {
    const ctx = `${vp.width}x${vp.height} (${vp.label})`;
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(100);

    const check = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      const copy = document.querySelector(".course-hero-copy");
      const cta = document.querySelector(".course-hero-actions a.button.primary");
      const catalog = document.querySelector("#catalog-section");
      const diag = stage?.__chemistryTitrationSim?.getFramingDiagnostics();

      const stageRect = stage?.getBoundingClientRect();
      const copyRect = copy?.getBoundingClientRect();
      const ctaRect = cta?.getBoundingClientRect();
      const catalogRect = catalog?.getBoundingClientRect();
      const stageStyle = stage ? window.getComputedStyle(stage) : null;
      const copyStyle = copy ? window.getComputedStyle(copy) : null;

      return {
        overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        diag,
        stageRect: stageRect
          ? { top: stageRect.top, bottom: stageRect.bottom, height: stageRect.height, width: stageRect.width }
          : null,
        copyRect: copyRect
          ? { top: copyRect.top, bottom: copyRect.bottom, height: copyRect.height }
          : null,
        ctaRect: ctaRect
          ? { top: ctaRect.top, bottom: ctaRect.bottom, width: ctaRect.width, height: ctaRect.height }
          : null,
        catalogTop: catalogRect?.top ?? 0,
        stagePosition: stageStyle?.position ?? "",
        stagePointerEvents: stageStyle?.pointerEvents ?? "",
        stageZ: Number(stageStyle?.zIndex || 0),
        copyZ: Number(copyStyle?.zIndex || 0),
      };
    });

    expect(check.overflow, ctx).toBe(true);
    expect(check.diag, ctx).toBeTruthy();
    expect(check.diag.layoutMode, ctx).toBe(vp.expectedMode);
    expect(check.diag.isFullyContained, ctx).toBe(true);
    expect(check.diag.verticalOccupancy, ctx).toBeGreaterThanOrEqual(0.60);
    expect(check.diag.landmarks.buretteTopLip.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.baseLeftFoot.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.baseRightFoot.inFront, ctx).toBe(true);
    expect(check.stagePointerEvents, ctx).toBe("none");
    expect(check.ctaRect.width, ctx).toBeGreaterThan(0);
    expect(check.ctaRect.height, ctx).toBeGreaterThanOrEqual(44);
    expect(check.catalogTop, ctx).toBeGreaterThan(check.copyRect.bottom - 2);

    if (vp.expectedMode !== "desktop") {
      expect(check.stagePosition, ctx).toBe("absolute");
      expect(check.copyZ, ctx).toBeGreaterThan(check.stageZ);
      expect(check.stageRect.top, ctx).toBeLessThanOrEqual(check.copyRect.top + 4);
      expect(check.stageRect.bottom, ctx).toBeGreaterThanOrEqual(check.copyRect.bottom - 4);
    } else {
      expect(check.stageRect.height, ctx).toBeGreaterThanOrEqual(420);
    }
  }
});

test("D06-D07: Fixed frontal camera has zero pointer/mouse sensitivity and CTA scrolls to catalog", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();

  const before = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__chemistryTitrationSim;
    const cam = sim?.getCamera();
    const root = sim?.getScene()?.getObjectByName("chemistryTitrationRoot");
    return {
      pos: cam?.position.toArray(),
      rot: [cam?.rotation.x, cam?.rotation.y, cam?.rotation.z],
      rootRot: root?.rotation.toArray(),
    };
  });

  await page.mouse.move(160, 220);
  await page.mouse.move(520, 400);
  await page.waitForTimeout(250);

  const after = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__chemistryTitrationSim;
    const cam = sim?.getCamera();
    const root = sim?.getScene()?.getObjectByName("chemistryTitrationRoot");
    return {
      pos: cam?.position.toArray(),
      rot: [cam?.rotation.x, cam?.rotation.y, cam?.rotation.z],
      rootRot: root?.rotation.toArray(),
    };
  });

  expect(after.pos).toEqual(before.pos);
  expect(after.rot).toEqual(before.rot);
  expect(Math.abs(after.rot[1])).toBeLessThan(1e-5);
  expect(Math.abs(after.rot[2])).toBeLessThan(1e-5);
  expect(after.rootRot).toEqual([0, 0, 0, "XYZ"]);

  const cta = page.locator(".course-hero-actions a.button.primary");
  await cta.click();
  await expect(page.locator("#catalog-section")).toBeVisible();
});

// ============================================================================
// Group E: Lifecycle, Reduced Motion, Fallback SVG & Accessibility
// ============================================================================

test("E01-E13: WebGL lifecycle, reduced motion endpoint snapshot, fallback on WebGL failure, offscreen pause, and disposal", async ({
  page,
}) => {
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-chemistry");

  const stage = page.locator(".course-hero-stage");
  const canvas = page.locator(".chemistry-titration-hero-canvas");
  await expect(canvas).toBeVisible();
  await expect(stage).toHaveAttribute("aria-hidden", "true");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "running");
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
  await expect(page.locator("#course-catalog-items .resource")).toHaveCount(14);

  // Offscreen scroll pauses animation, scrolling back resumes
  await page.evaluate(() => window.scrollTo(0, 1400));
  await expect(stage).toHaveAttribute("data-motion", "paused");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(stage).toHaveAttribute("data-motion", "running");

  // Context loss & restore
  await page.evaluate(() => {
    const c = document.querySelector(".chemistry-titration-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextlost", { bubbles: true, cancelable: true }));
  });
  await expect(stage).toHaveAttribute("data-motion", "context-lost");
  await page.evaluate(() => {
    const c = document.querySelector(".chemistry-titration-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextrestored", { bubbles: true, cancelable: false }));
  });
  await expect(stage).toHaveAttribute("data-motion", "running");

  // Resize does not duplicate canvas
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(canvas).toHaveCount(1);

  // Dispose idempotently removes canvas & diagnostics hook
  const disposed = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__chemistryTitrationSim;
    sim.dispose();
    sim.dispose();
    return {
      state: sim.getState(),
      canvasCount: document.querySelectorAll(".chemistry-titration-hero-canvas").length,
      hookGone: s.__chemistryTitrationSim === undefined,
    };
  });
  expect(disposed.state).toBe("disposed");
  expect(disposed.canvasCount).toBe(0);
  expect(disposed.hookGone).toBe(true);
  expect(consoleErrors).toEqual([]);
});

test("E03-E04: Prefers-reduced-motion renders settled pink endpoint snapshot and stays static across context restore", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library.html?course=lab-chemistry");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".chemistry-titration-hero-canvas")).toBeVisible();

  const endpointStats = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__chemistryTitrationSim;
    return {
      state: sim?.getState(),
      diag: sim?.getFramingDiagnostics(),
      stats: sim?.getDiagnosticsStats(),
    };
  });
  expect(endpointStats.state).toBe("static");
  expect(endpointStats.diag.currentPhase).toBe("endpoint-hold");
  expect(endpointStats.diag.deliveredCount).toBe(5);
  expect(endpointStats.stats.liquidUniforms.bulkPink).toBeCloseTo(1.0, 4);

  await page.evaluate(() => {
    const c = document.querySelector(".chemistry-titration-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextlost", { bubbles: true, cancelable: true }));
    c?.dispatchEvent(new Event("webglcontextrestored", { bubbles: true, cancelable: false }));
  });
  await expect(stage).toHaveAttribute("data-motion", "static");
});

test("E08-E09: WebGL failure removes canvas, shows static fallback SVG cleanly on desktop and mobile", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    };
  });

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 360, height: 800 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/library.html?course=lab-chemistry");

    const stage = page.locator(".course-hero-stage");
    await expect(stage).toHaveAttribute("data-motion", "static");
    await expect(stage).toHaveAttribute("data-ready", "true");
    await expect(page.locator(".chemistry-titration-hero-canvas")).toHaveCount(0);

    const fallback = page.locator(".course-hero-stage .course-static-fallback");
    await expect(fallback).toBeVisible();
    await expect(fallback).not.toHaveAttribute("hidden");
    const svgBox = await fallback.locator("svg").boundingBox();
    expect(svgBox.width).toBeGreaterThan(150);
    expect(svgBox.height).toBeGreaterThan(200);
    await expect(page.locator("#course-catalog-items .resource")).toHaveCount(14);
  }
});
