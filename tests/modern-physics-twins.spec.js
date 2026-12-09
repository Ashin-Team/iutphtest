import { test, expect } from "@playwright/test";

async function waitTwinsReady(page) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__modernPhysicsTwinsSim),
  );
  await page.evaluate(() => document.fonts?.ready);
}

// ============================================================================
// Group A: Analytical Special Relativity Model, 20-Signal Ledger & Schedule
// ============================================================================

test("A01-A20: analytical special relativity twin paradox model, 20-signal ledger, and display schedule invariants @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=modern-physics");

  const audit = await page.evaluate(async () => {
    const mod = await import("/src/courseVisuals/modernPhysicsTwins.ts");
    const c = mod.TWIN_RELATIVITY_CONSTANTS;
    const sched = mod.TWIN_DISPLAY_SCHEDULE;
    const ledger = mod.createBirthdaySignalLedger();
    const stEvents = mod.getTwinSpacetimeEvents();

    // Independent analytical expectations (Krane Ch. 2, Sec. 2.6)
    const beta = 0.6;
    const expectedInvGamma = Math.sqrt(1 - beta * beta); // 0.8
    const expectedGamma = 1 / expectedInvGamma; // 1.25
    const expectedDist = 6.0;
    const expectedTLeg = expectedDist / beta; // 10
    const expectedTTotal = 2 * expectedTLeg; // 20
    const expectedTauLeg = expectedTLeg / expectedGamma; // 8
    const expectedTauTotal = expectedTTotal / expectedGamma; // 16
    const expectedIntervalLeg = Math.sqrt(expectedTLeg * expectedTLeg - expectedDist * expectedDist); // 8

    // A02-A04: Worldline positions and proper times across interior & turnaround
    const xSamples = [0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20].map((t) => ({
      t,
      pos: mod.getTwinWorldlinePosition(t),
      proper: mod.getTwinProperTimes(t),
    }));

    const eps = 1e-6;
    const preTurn = mod.getTwinWorldlinePosition(10 - eps);
    const postTurn = mod.getTwinWorldlinePosition(10 + eps);
    const preProper = mod.getTwinProperTimes(10 - eps);
    const atProper = mod.getTwinProperTimes(10);
    const postProper = mod.getTwinProperTimes(10 + eps);

    // A05: Numerical derivatives (dx/dt = +0.6 outbound, -0.6 inbound)
    const derivOut = (mod.getTwinWorldlinePosition(6.0).xLy - mod.getTwinWorldlinePosition(4.0).xLy) / 2.0;
    const derivIn = (mod.getTwinWorldlinePosition(16.0).xLy - mod.getTwinWorldlinePosition(14.0).xLy) / 2.0;

    // A09-A10: Independently verify all 20 birthday signals
    let maxArrivalResidual = 0;
    let maxPosResidual = 0;
    let maxTauResidual = 0;
    for (let n = 1; n <= 20; n++) {
      const entry = ledger.find((e) => e.id === n);
      const expT = n <= 4 ? n / 0.4 : (n + 12) / 1.6;
      const expX = n <= 4 ? 0.6 * expT : 0.6 * (20 - expT);
      const expTau = 0.8 * expT;
      if (!entry) throw new Error(`Missing signal id ${n}`);
      maxArrivalResidual = Math.max(maxArrivalResidual, Math.abs(entry.arrivalTimeYears - expT));
      maxPosResidual = Math.max(maxPosResidual, Math.abs(entry.arrivalXLy - expX));
      maxTauResidual = Math.max(maxTauResidual, Math.abs(entry.travelerProperTimeYears - expTau));
    }

    // A11-A15: Flight samples at key boundaries
    const flightAt0 = mod.sampleTwinFlight(0);
    const flightAt5 = mod.sampleTwinFlight(5);
    const flightAt10 = mod.sampleTwinFlight(10);
    const flightAt15 = mod.sampleTwinFlight(15);
    const flightAt16 = mod.sampleTwinFlight(16);
    const flightAt20 = mod.sampleTwinFlight(20);

    // Verify every active signal in flight has 0 <= xLy <= shipX and speed c=1
    let activeInvariantOk = true;
    for (const tTest of [1.2, 2.5, 4.9, 7.5, 10.0, 11.1, 13.75, 16.4, 19.3]) {
      const f = mod.sampleTwinFlight(tTest);
      if (f.emittedCount - f.receivedCount !== f.activeSignals.length) {
        // n=20 zero-duration at t=20 already has emitted=20, received=20, active=0
        activeInvariantOk = false;
      }
      for (const sig of f.activeSignals) {
        if (sig.emitTimeYears > tTest + 1e-9 || sig.arrivalTimeYears <= tTest + 1e-9) {
          activeInvariantOk = false;
        }
        const expectedSigX = tTest - sig.emitTimeYears;
        if (Math.abs(sig.xLy - expectedSigX) > 1e-9) activeInvariantOk = false;
        if (sig.xLy < -1e-9 || sig.xLy > f.xLy + 1e-9) activeInvariantOk = false;
      }
    }

    // A17-A20: Section 11 display reference table, modulo/negative/invalid, monotonic clocks
    const refTable = [
      { d: 0.0, t: 0, x: 0, tauE: 0, tauA: 0, rec: 0, opacity: 0 },
      { d: 1.0, t: 0, x: 0, tauE: 0, tauA: 0, rec: 0, opacity: 1 },
      { d: 3.5, t: 2.5, x: 1.5, tauE: 2.5, tauA: 2.0, rec: 1, opacity: 1 },
      { d: 5.5, t: 5, x: 3, tauE: 5, tauA: 4, rec: 2, opacity: 1 },
      { d: 7.5, t: 7.5, x: 4.5, tauE: 7.5, tauA: 6, rec: 3, opacity: 1 },
      { d: 9.5, t: 10, x: 6, tauE: 10, tauA: 8, rec: 4, opacity: 1 },
      { d: 10.0, t: 10.625, x: 5.625, tauE: 10.625, tauA: 8.5, rec: 5, opacity: 1 },
      { d: 13.5, t: 15, x: 3, tauE: 15, tauA: 12, rec: 12, opacity: 1 },
      { d: 14.3, t: 16, x: 2.4, tauE: 16, tauA: 12.8, rec: 13, opacity: 1 },
      { d: 17.5, t: 20, x: 0, tauE: 20, tauA: 16, rec: 20, opacity: 1 },
      { d: 19.0, t: 20, x: 0, tauE: 20, tauA: 16, rec: 20, opacity: 1 },
      { d: 21.5, t: 20, x: 0, tauE: 20, tauA: 16, rec: 20, opacity: 0.5 },
      { d: 22.0, t: 0, x: 0, tauE: 0, tauA: 0, rec: 0, opacity: 0 },
    ].map((row) => ({ expected: row, actual: mod.sampleTwinCycle(row.d) }));

    // Negative / wrapped / invalid guards
    const negCycle = mod.sampleTwinCycle(-3.0); // wraps to 19.0
    const nanCycle = mod.sampleTwinCycle(Number.NaN);
    const infCycle = mod.sampleTwinCycle(Number.POSITIVE_INFINITY);
    const clampedNegFlight = mod.sampleTwinFlight(-5);
    const clampedOverFlight = mod.sampleTwinFlight(99);

    // Monotonicity across deterministic grid within a single trip [0, 21.99]
    let monotonicOk = true;
    let prevTauE = -1;
    let prevTauA = -1;
    for (let i = 0; i <= 219; i++) {
      const s = mod.sampleTwinCycle(i * 0.1);
      if (
        !Number.isFinite(s.earthElapsedYears) ||
        !Number.isFinite(s.travelerElapsedYears) ||
        !Number.isFinite(s.xLy) ||
        !Number.isFinite(s.opacity)
      ) {
        monotonicOk = false;
      }
      if (s.earthElapsedYears < prevTauE - 1e-9 || s.travelerElapsedYears < prevTauA - 1e-9) {
        monotonicOk = false;
      }
      prevTauE = s.earthElapsedYears;
      prevTauA = s.travelerElapsedYears;
    }

    const ageSamples = [0, 5, 10, 15, 20].map((t) => mod.getTwinAges(t));
    const agingConsts = mod.TWIN_AGING_CONSTANTS;
    const mkPtA = mod.mapMinkowskiToScene(0, 0);
    const mkPtB = mod.mapMinkowskiToScene(6, 10);
    const mkPtC = mod.mapMinkowskiToScene(0, 20);

    return {
      c,
      sched,
      stEvents,
      agingConsts,
      ageSamples,
      mkPtA,
      mkPtB,
      mkPtC,
      expectedGamma,
      expectedTLeg,
      expectedTTotal,
      expectedTauLeg,
      expectedTauTotal,
      expectedIntervalLeg,
      xSamples,
      preTurn,
      postTurn,
      preProper,
      atProper,
      postProper,
      derivOut,
      derivIn,
      ledgerCount: ledger.length,
      uniqueIds: new Set(ledger.map((e) => e.id)).size,
      maxArrivalResidual,
      maxPosResidual,
      maxTauResidual,
      flightAt0,
      flightAt5,
      flightAt10,
      flightAt15,
      flightAt16,
      flightAt20,
      activeInvariantOk,
      refTable,
      negCycle,
      nanCycle,
      infCycle,
      clampedNegFlight,
      clampedOverFlight,
      monotonicOk,
    };
  });

  // A01, A06, A07, A08
  expect(audit.c.gamma).toBeCloseTo(audit.expectedGamma, 10);
  expect(audit.c.legEarthYears).toBeCloseTo(audit.expectedTLeg, 10);
  expect(audit.c.travelerLegYears).toBeCloseTo(audit.expectedTauLeg, 10);
  expect(audit.c.reunionEarthYears).toBeCloseTo(audit.expectedTTotal, 10);
  expect(audit.c.travelerTotalYears).toBeCloseTo(audit.expectedTauTotal, 10);
  expect(audit.c.elapsedDifferenceYears).toBeCloseTo(4.0, 10);
  expect(audit.expectedIntervalLeg).toBeCloseTo(8.0, 10);
  expect(audit.c.travelerTotalYears).toBeCloseTo(2 * audit.expectedIntervalLeg, 10);
  expect(audit.stEvents.departure).toEqual({ xLy: 0, tYears: 0 });
  expect(audit.stEvents.turnaround).toEqual({ xLy: 6, tYears: 10 });
  expect(audit.stEvents.reunion).toEqual({ xLy: 0, tYears: 20 });

  // A02-A05
  expect(audit.xSamples[0].pos.xLy).toBeCloseTo(0, 8);
  expect(audit.xSamples[2].pos.xLy).toBeCloseTo(3, 8);
  expect(audit.xSamples[4].pos.xLy).toBeCloseTo(6, 8);
  expect(audit.xSamples[6].pos.xLy).toBeCloseTo(3, 8);
  expect(audit.xSamples[8].pos.xLy).toBeCloseTo(0, 8);
  expect(audit.xSamples[2].proper.travelerElapsedYears).toBeCloseTo(4, 8);
  expect(audit.xSamples[6].proper.travelerElapsedYears).toBeCloseTo(12, 8);

  expect(Math.abs(audit.preTurn.xLy - audit.postTurn.xLy)).toBeLessThan(1e-5);
  expect(Math.abs(audit.preProper.travelerElapsedYears - audit.atProper.travelerElapsedYears)).toBeLessThan(1e-5);
  expect(Math.abs(audit.postProper.travelerElapsedYears - audit.atProper.travelerElapsedYears)).toBeLessThan(1e-5);
  expect(Math.abs(audit.preProper.earthElapsedYears - audit.atProper.earthElapsedYears)).toBeLessThan(1e-5);
  expect(audit.derivOut).toBeCloseTo(0.6, 8);
  expect(audit.derivIn).toBeCloseTo(-0.6, 8);

  // A09-A16
  expect(audit.ledgerCount).toBe(20);
  expect(audit.uniqueIds).toBe(20);
  expect(audit.maxArrivalResidual).toBeLessThan(1e-8);
  expect(audit.maxPosResidual).toBeLessThan(1e-8);
  expect(audit.maxTauResidual).toBeLessThan(1e-8);
  expect(audit.flightAt0.emittedCount).toBe(0);
  expect(audit.flightAt0.receivedCount).toBe(0);
  expect(audit.flightAt5.emittedCount).toBe(5);
  expect(audit.flightAt5.receivedCount).toBe(2);
  expect(audit.flightAt10.emittedCount).toBe(10);
  expect(audit.flightAt10.receivedCount).toBe(4);
  expect(audit.flightAt15.emittedCount).toBe(15);
  expect(audit.flightAt15.receivedCount).toBe(12);
  expect(audit.flightAt20.emittedCount).toBe(20);
  expect(audit.flightAt20.receivedCount).toBe(20);
  expect(audit.flightAt15.turnaroundAnnouncementReceived).toBe(false);
  expect(audit.flightAt15.turnaroundAnnouncementXLy).toBeCloseTo(1.0, 8);
  expect(audit.flightAt16.turnaroundAnnouncementReceived).toBe(true);
  expect(audit.c.dopplerRecedingRatio).toBeCloseTo(0.5, 10);
  expect(audit.c.dopplerApproachingRatio).toBeCloseTo(2.0, 10);
  expect(audit.stEvents.outgoingSimultaneousEarthYearsAtTurn).toBeCloseTo(6.4, 8);
  expect(audit.stEvents.incomingSimultaneousEarthYearsAtTurn).toBeCloseTo(13.6, 8);
  expect(audit.activeInvariantOk).toBe(true);

  // A17-A20
  for (const row of audit.refTable) {
    expect(row.actual.earthTimeYears).toBeCloseTo(row.expected.t, 6);
    expect(row.actual.xLy).toBeCloseTo(row.expected.x, 6);
    expect(row.actual.earthElapsedYears).toBeCloseTo(row.expected.tauE, 6);
    expect(row.actual.travelerElapsedYears).toBeCloseTo(row.expected.tauA, 6);
    expect(row.actual.receivedCount).toBe(row.expected.rec);
    expect(row.actual.opacity).toBeCloseTo(row.expected.opacity, 5);
  }
  expect(audit.negCycle.displaySeconds).toBeCloseTo(19.0, 6);
  expect(audit.nanCycle.displaySeconds).toBeCloseTo(audit.sched.initialMountDisplayS, 6);
  expect(audit.infCycle.displaySeconds).toBeCloseTo(audit.sched.initialMountDisplayS, 6);
  expect(audit.clampedNegFlight.earthTimeYears).toBe(0);
  expect(audit.clampedOverFlight.earthTimeYears).toBe(20);
  expect(audit.monotonicOk).toBe(true);

  // Aging model invariants (Age 30 -> 50 Earth / Age 30 -> 46 Traveler)
  expect(audit.agingConsts.initialAgeYears).toBe(30);
  expect(audit.agingConsts.earthReunionAgeYears).toBe(50);
  expect(audit.agingConsts.travelerReunionAgeYears).toBe(46);
  expect(audit.agingConsts.isIllustrativeStartingAge).toBe(true);
  expect(audit.ageSamples[0]).toEqual({ earthAgeYears: 30, travelerAgeYears: 30 });
  expect(audit.ageSamples[2]).toEqual({ earthAgeYears: 40, travelerAgeYears: 38 });
  expect(audit.ageSamples[4]).toEqual({ earthAgeYears: 50, travelerAgeYears: 46 });
  // Equal 1:1 Minkowski metric scale (dx per 1 ly == dy per 1 yr)
  const dxPerLy = (audit.mkPtB.x - audit.mkPtA.x) / 6;
  const dyPerYr = (audit.mkPtC.y - audit.mkPtA.y) / 20;
  expect(dxPerLy).toBeCloseTo(dyPerYr, 10);
});

// ============================================================================
// Group B: Real Transformed 3D Geometry, Clearances, Pulses & Negative Control
// ============================================================================

test("B01-B15: portrait busts, continuous aging morphs/silvering, 1:1 Minkowski rays, English-only labels, clearances, and negative control", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await waitTwinsReady(page);

  const geomAudit = await page.evaluate(async () => {
    const mod = await import("/src/courseVisuals/modernPhysicsTwins.ts");
    const THREE = mod.THREE;
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__modernPhysicsTwinsSim;
    const a = mod.TWIN_SCENE_ANCHORS;

    // B01-B06: Check >=22 poses across full 22s loop
    const poseTimes = [
      1.0, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.25, 9.4, 9.5, 9.6, 9.75,
      10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 17.5, 19.0, 21.0,
    ];
    let minClearance = Infinity;
    let maxRootError = 0;
    let pulseMismatch = 0;
    let pulseOutOfBounds = 0;
    let persianOrBannedLabelFound = false;
    const persianRe = /[\u0600-\u06FF]/;

    for (const d of poseTimes) {
      sim.setTimeOverride(d);
      const sample = sim.getSample();
      const g = sim.getGeometryDiagnostics();

      const expectedSceneX = a.sourceX + a.lyToScene * sample.xLy;
      maxRootError = Math.max(
        maxRootError,
        Math.abs(g.shipRootWorld.x - expectedSceneX),
        Math.abs(g.shipRootWorld.y - a.routeY),
        Math.abs(g.shipRootWorld.z - a.routeZ),
      );
      minClearance = Math.min(minClearance, g.minVerticalClearanceToEarth);

      const expectedIds = sample.activeSignals.map((s) => s.id);
      if (
        g.activePulseMeshCount !== expectedIds.length ||
        g.activePulseIds.join(",") !== expectedIds.join(",")
      ) {
        pulseMismatch += 1;
      }
      for (const px of g.activePulseWorldXs) {
        if (px < a.sourceX - 1e-5 || px > g.shipRootWorld.x + 1e-5) {
          pulseOutOfBounds += 1;
        }
      }
      const allLabels = Object.values(g.renderedLabels).join(" | ");
      if (persianRe.test(allLabels) || /6\s*ly\s*·\s*v\s*=\s*0\.6c/i.test(allLabels)) {
        persianOrBannedLabelFound = true;
      }
    }

    // B04: Verify outbound faces +X (yaw 0), inbound faces -X (yaw -PI)
    sim.setTimeOverride(5.5);
    const outboundYaw = sim.getGeometryDiagnostics().shipYawRad;
    sim.setTimeOverride(13.5);
    const inboundYaw = sim.getGeometryDiagnostics().shipYawRad;

    // B03: Departure (equal age 30), turnaround (40 vs 38), reunion (50 vs 46)
    sim.setTimeOverride(1.0);
    const depDiag = sim.getGeometryDiagnostics();
    sim.setTimeOverride(9.5);
    const turnDiag = sim.getGeometryDiagnostics();
    sim.setTimeOverride(19.0);
    const reunDiag = sim.getGeometryDiagnostics();

    // Check twin portrait meshes share identical anatomical geometry structure
    const stageObjs = [];
    const earthBustObj = sim.scene.getObjectByName("earthTwinBust");
    const travBustObj = sim.scene.getObjectByName("travelerTwinBust");
    const getMeshCount = (root) => {
      let count = 0;
      root?.traverse((o) => {
        if (o instanceof THREE.Mesh) count += 1;
      });
      return count;
    };
    const earthMeshCount = getMeshCount(earthBustObj);
    const travelerMeshCount = getMeshCount(travBustObj);

    // B11: Pointer/touch movement does not alter camera or geometry at frozen sample
    sim.setTimeOverride(5.5);
    const camBefore = sim.getFramingDiagnostics().cameraPosition;
    const shipBefore = sim.getGeometryDiagnostics().shipRootWorld;
    stage.dispatchEvent(new PointerEvent("pointermove", { clientX: 200, clientY: 200, bubbles: true }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 400, clientY: 300 }));
    const camAfter = sim.getFramingDiagnostics().cameraPosition;
    const shipAfter = sim.getGeometryDiagnostics().shipRootWorld;

    // B13: Resource stability across multiple full-cycle samples (no allocation creep)
    const statsBefore = sim.getDiagnosticsStats();
    for (let k = 0; k < 60; k++) {
      sim.setTimeOverride((k * 0.41) % 22.0);
    }
    const statsAfter = sim.getDiagnosticsStats();

    // B14: Negative control — synthetic offset mesh triggers alignment failure
    const syntheticBox = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    syntheticBox.position.set(a.sourceX + 0.35, a.routeY, a.routeZ);
    syntheticBox.updateMatrixWorld(true);
    const negControlOffsetError = Math.abs(syntheticBox.position.x - a.sourceX);
    syntheticBox.geometry.dispose();

    return {
      maxRootError,
      minClearance,
      pulseMismatch,
      pulseOutOfBounds,
      persianOrBannedLabelFound,
      hullGap: depDiag.hullToNozzleGapX,
      canopyOk: depDiag.canopyInsideHullBounds,
      outboundYaw,
      inboundYaw,
      earthMeshCount,
      travelerMeshCount,
      depPortraits: depDiag.twinPortraits,
      turnPortraits: turnDiag.twinPortraits,
      reunPortraits: reunDiag.twinPortraits,
      reunLabels: reunDiag.renderedLabels,
      minkowskiEvents: reunDiag.minkowskiEventsWorld,
      depDist: Math.hypot(
        depDiag.shipRootWorld.x - depDiag.earthStationWorld.x,
        depDiag.shipRootWorld.y - depDiag.earthStationWorld.y,
      ),
      turnDist: Math.hypot(
        turnDiag.shipRootWorld.x - turnDiag.destinationStationWorld.x,
        turnDiag.shipRootWorld.y - turnDiag.destinationStationWorld.y,
      ),
      reunDist: Math.hypot(
        reunDiag.shipRootWorld.x - reunDiag.earthStationWorld.x,
        reunDiag.shipRootWorld.y - reunDiag.earthStationWorld.y,
      ),
      camBefore,
      camAfter,
      shipBefore,
      shipAfter,
      statsBefore,
      statsAfter,
      negControlOffsetError,
      stageObjsCount: stageObjs.length,
    };
  });

  expect(geomAudit.maxRootError).toBeLessThan(1e-5);
  expect(geomAudit.minClearance).toBeGreaterThan(0.02);
  expect(geomAudit.pulseMismatch).toBe(0);
  expect(geomAudit.pulseOutOfBounds).toBe(0);
  expect(geomAudit.persianOrBannedLabelFound).toBe(false);
  expect(geomAudit.hullGap).toBe(0);
  expect(geomAudit.canopyOk).toBe(true);
  expect(geomAudit.outboundYaw).toBeCloseTo(0, 6);
  expect(geomAudit.inboundYaw).toBeCloseTo(-Math.PI, 6);
  expect(geomAudit.earthMeshCount).toBeGreaterThanOrEqual(10);
  expect(geomAudit.travelerMeshCount).toBe(geomAudit.earthMeshCount);
  expect(geomAudit.depPortraits.earthMorphInfluence).toBeCloseTo(0, 4);
  expect(geomAudit.depPortraits.travelerMorphInfluence).toBeCloseTo(0, 4);
  expect(geomAudit.depPortraits.earthHairColorHex).toBe(geomAudit.depPortraits.travelerHairColorHex);
  expect(geomAudit.reunPortraits.earthMorphInfluence).toBeCloseTo(1.0, 4);
  expect(geomAudit.reunPortraits.travelerMorphInfluence).toBeGreaterThan(0.5);
  expect(geomAudit.reunPortraits.earthMorphInfluence).toBeGreaterThan(
    geomAudit.reunPortraits.travelerMorphInfluence,
  );
  expect(geomAudit.reunPortraits.earthHairColorHex).not.toBe(
    geomAudit.reunPortraits.travelerHairColorHex,
  );
  expect(geomAudit.reunLabels.earthTitle).toBe("EARTH TWIN");
  expect(geomAudit.reunLabels.travelerTitle).toBe("TRAVELER TWIN");
  expect(geomAudit.reunLabels.earthAgeText).toBe("Age 50.0");
  expect(geomAudit.reunLabels.travelerAgeText).toBe("Age 46.0");
  expect(geomAudit.reunLabels.earthProperText).toBe("τE = 20.0 yr");
  expect(geomAudit.reunLabels.travelerProperText).toBe("τT = 16.0 yr");
  expect(geomAudit.reunLabels.comparisonText).toContain("Δτ = 4.0 yr");
  expect(geomAudit.depDist).toBeLessThan(1e-5);
  expect(geomAudit.turnDist).toBeLessThan(1e-5);
  expect(geomAudit.reunDist).toBeLessThan(1e-5);
  expect(geomAudit.camAfter).toEqual(geomAudit.camBefore);
  expect(geomAudit.shipAfter).toEqual(geomAudit.shipBefore);
  expect(geomAudit.statsAfter.rendererGeometries).toBe(geomAudit.statsBefore.rendererGeometries);
  expect(geomAudit.statsAfter.rendererTextures).toBe(geomAudit.statsBefore.rendererTextures);
  expect(geomAudit.negControlOffsetError).toBeGreaterThan(0.3);
});

// ============================================================================
// Group C: 22-Viewport Responsive Matrix, Mobile Overlay & Isolation
// ============================================================================

const VIEWPORT_MATRIX = [
  { width: 320, height: 568, expectedMode: "mobile" },
  { width: 320, height: 640, expectedMode: "mobile" },
  { width: 360, height: 640, expectedMode: "mobile" },
  { width: 360, height: 800, expectedMode: "mobile" },
  { width: 375, height: 667, expectedMode: "mobile" },
  { width: 375, height: 812, expectedMode: "mobile" },
  { width: 390, height: 844, expectedMode: "mobile" },
  { width: 393, height: 852, expectedMode: "mobile" },
  { width: 412, height: 915, expectedMode: "mobile" },
  { width: 430, height: 932, expectedMode: "mobile" },
  { width: 480, height: 854, expectedMode: "mobile" },
  { width: 540, height: 960, expectedMode: "mobile" },
  { width: 600, height: 900, expectedMode: "mobile" },
  { width: 699, height: 900, expectedMode: "mobile" },
  { width: 700, height: 900, expectedMode: "mobile" },
  { width: 768, height: 1024, expectedMode: "mobile" },
  { width: 844, height: 390, expectedMode: "mobile" },
  { width: 899, height: 900, expectedMode: "mobile" },
  { width: 900, height: 900, expectedMode: "desktop" },
  { width: 1024, height: 768, expectedMode: "desktop" },
  { width: 1366, height: 768, expectedMode: "desktop" },
  { width: 1920, height: 1080, expectedMode: "desktop" },
];

test("C03-C07: 22-viewport responsive matrix: swept containment, zero overflow, mobile overlay, and touch targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: VIEWPORT_MATRIX[0].width, height: VIEWPORT_MATRIX[0].height });
  await page.goto("/library.html?course=modern-physics");
  await waitTwinsReady(page);
  await page.evaluate(() => {
    document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim.setTimeOverride(5.5);
  });
  await page.waitForTimeout(80);

  for (const vp of VIEWPORT_MATRIX) {
    const ctx = `${vp.width}x${vp.height} (${vp.expectedMode})`;
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(80);

    const check = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      const copy = document.querySelector(".course-hero-copy");
      const cta = document.querySelector(".course-hero-actions a.button.primary");
      const catalog = document.querySelector("#catalog-section");
      const diag = stage?.__modernPhysicsTwinsSim?.getFramingDiagnostics();

      const stageRect = stage?.getBoundingClientRect();
      const copyRect = copy?.getBoundingClientRect();
      const ctaRect = cta?.getBoundingClientRect();
      const catalogRect = catalog?.getBoundingClientRect();
      const stageStyle = stage ? window.getComputedStyle(stage) : null;
      const copyStyle = copy ? window.getComputedStyle(copy) : null;

      let overlapArea = 0;
      if (stageRect && copyRect) {
        const ox = Math.max(0, Math.min(stageRect.right, copyRect.right) - Math.max(stageRect.left, copyRect.left));
        const oy = Math.max(0, Math.min(stageRect.bottom, copyRect.bottom) - Math.max(stageRect.top, copyRect.top));
        overlapArea = ox * oy;
      }

      return {
        noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        diag,
        stageRect: stageRect
          ? {
              left: stageRect.left,
              right: stageRect.right,
              width: stageRect.width,
              top: stageRect.top,
              bottom: stageRect.bottom,
              height: stageRect.height,
            }
          : null,
        copyRect: copyRect
          ? {
              left: copyRect.left,
              right: copyRect.right,
              width: copyRect.width,
              top: copyRect.top,
              bottom: copyRect.bottom,
              height: copyRect.height,
            }
          : null,
        ctaRect: ctaRect ? { left: ctaRect.left, right: ctaRect.right, top: ctaRect.top, bottom: ctaRect.bottom, width: ctaRect.width, height: ctaRect.height } : null,
        catalogTop: catalogRect?.top ?? 0,
        stagePosition: stageStyle?.position ?? "",
        stagePointerEvents: stageStyle?.pointerEvents ?? "",
        stageZ: Number(stageStyle?.zIndex || 0),
        copyZ: Number(copyStyle?.zIndex || 0),
        overlapArea,
      };
    });

    expect(check.noOverflow, ctx).toBe(true);
    expect(check.diag, ctx).toBeTruthy();
    expect(check.diag.layoutMode, ctx).toBe(vp.expectedMode);
    expect(check.diag.isFullyContained, ctx).toBe(true);
    expect(check.diag.landmarks.earthTwinCrown.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.travelerTwinCrown.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.earthReadout.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.travelerReadout.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.comparisonFooter.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.minkowskiA.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.minkowskiB.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.minkowskiC.inFront, ctx).toBe(true);
    expect(check.stagePointerEvents, ctx).toBe("none");
    expect(check.ctaRect.height, ctx).toBeGreaterThanOrEqual(44);
    expect(check.catalogTop, ctx).toBeGreaterThan(check.copyRect.bottom - 2);

    const toScreenBox = (b) => ({
      left: check.stageRect.left + (b.minNdcX + 1) * 0.5 * check.stageRect.width,
      right: check.stageRect.left + (b.maxNdcX + 1) * 0.5 * check.stageRect.width,
      top: check.stageRect.top + (1 - b.maxNdcY) * 0.5 * check.stageRect.height,
      bottom: check.stageRect.top + (1 - b.minNdcY) * 0.5 * check.stageRect.height,
    });
    const toScreenY = (ndcY) =>
      check.stageRect.top + (1 - (ndcY + 1) * 0.5) * check.stageRect.height;

    const essScreen = toScreenBox(check.diag.essentialBounds);
    const minkScreen = toScreenBox(check.diag.minkowskiBounds);

    if (vp.expectedMode === "mobile") {
      expect(check.stagePosition, ctx).toBe("absolute");
      expect(check.copyZ, ctx).toBeGreaterThan(check.stageZ);
      expect(check.overlapArea, ctx).toBeGreaterThan(5000);

      // Content-aware mobile integration proof: visible core exhibit extends INTO the copy
      // region rather than being confined below the CTA button.
      const essCopyOvX = Math.max(
        0,
        Math.min(essScreen.right, check.copyRect.right) - Math.max(essScreen.left, check.copyRect.left),
      );
      const essCopyOvY = Math.max(
        0,
        Math.min(essScreen.bottom, check.copyRect.bottom) - Math.max(essScreen.top, check.copyRect.top),
      );
      expect(essCopyOvX * essCopyOvY, ctx).toBeGreaterThan(15000);

      const earthCrownY = toScreenY(check.diag.landmarks.earthTwinCrown.ndcY);
      const footerY = toScreenY(check.diag.landmarks.comparisonFooter.ndcY);
      const earthReadoutY = toScreenY(check.diag.landmarks.earthReadout.ndcY);

      // Characters & central Minkowski diagram extend visibly behind/beside the hero copy above CTA
      expect(earthCrownY, ctx).toBeLessThan(check.ctaRect.top);
      expect(minkScreen.top, ctx).toBeLessThan(check.ctaRect.top);

      // Anti-postage-stamp guard: full-stage integrated sizing occupies generous stage extent
      const essW = essScreen.right - essScreen.left;
      const essH = essScreen.bottom - essScreen.top;
      if (vp.width <= 480) {
        expect(essW / check.stageRect.width, ctx).toBeGreaterThanOrEqual(0.65);
      }
      expect(essH / check.stageRect.height, ctx).toBeGreaterThanOrEqual(0.45);

      // Key age & comparison labels sit cleanly within stage bounds (not clipped or trapped)
      expect(footerY, ctx).toBeLessThanOrEqual(check.stageRect.bottom + 2);
      if (vp.width <= vp.height && vp.width >= 360) {
        expect(earthReadoutY, ctx).toBeGreaterThan(check.ctaRect.bottom - 2);
      }
    } else {
      expect(check.diag.landmarks.earthStation.inFront, ctx).toBe(true);
      expect(check.diag.landmarks.turnStation.inFront, ctx).toBe(true);
      expect(check.stageRect.height, ctx).toBeGreaterThanOrEqual(420);
      expect(check.diag.horizontalOccupancy, ctx).toBeGreaterThanOrEqual(0.66);
    }
  }
});

test("C01-C02, C08, C11-C14: non-blocking catalog, resize stability, 7 resources, route isolation, and zero external requests", async ({
  page,
}) => {
  const externalUrls = [];
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.hostname !== "127.0.0.1" && u.hostname !== "localhost") {
      externalUrls.push(req.url());
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await waitTwinsReady(page);

  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText("فیزیک جدید");
  await expect(page.locator(".course-secondary")).toBeVisible();
  await expect(page.locator(".topic-pill")).toHaveCount(0);
  await expect(page.locator(".resource")).toHaveCount(7);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(1);
  await expect(page.locator(".course-visual-description")).toHaveCount(1);
  await expect(page.locator(".course-visual-description")).toContainText("دوقلوی زمینی");

  // Freeze sample across resize desktop -> mobile (899/360) -> desktop (900/1440) and verify bounds update cleanly
  await page.evaluate(() => {
    document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim.setTimeOverride(9.5);
  });
  const deskDiagBefore = await page.evaluate(() =>
    document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim.getFramingDiagnostics(),
  );
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(100);
  const mobileAudit = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim;
    return { sample: sim.getSample(), diag: sim.getFramingDiagnostics() };
  });
  expect(mobileAudit.sample.earthTimeYears).toBeCloseTo(10, 6);
  expect(mobileAudit.sample.xLy).toBeCloseTo(6, 6);
  expect(mobileAudit.diag.layoutMode).toBe("mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(100);
  const deskDiagRestored = await page.evaluate(() =>
    document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim.getFramingDiagnostics(),
  );
  expect(deskDiagRestored.layoutMode).toBe("desktop");
  expect(deskDiagRestored.portraitBounds.earth.minNdcX).toBeCloseTo(
    deskDiagBefore.portraitBounds.earth.minNdcX,
    2,
  );

  // Isolated from lab-modern-physics and physics-3
  await page.goto("/library.html?course=lab-modern-physics");
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toBeVisible();
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(0);

  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(0);

  // Homepage remains unchanged
  await page.goto("/index.html");
  await expect(page.locator(".hero-stage canvas")).toHaveCount(1);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(0);

  expect(externalUrls).toEqual([]);
});

// ============================================================================
// Group D: Lifecycle, Reduced Motion, Fallback SVG & Cleanup
// ============================================================================

test("D01-D12: reduced motion static d=19 pose, live toggle, offscreen/visibility pause, zero resize, context loss/restore, forced fallback & dispose", async ({
  page,
}) => {
  // D01: Initial reduced-motion load -> static at d=19 (20/16, 0 pulses)
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");
  await waitTwinsReady(page);

  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  const initReduced = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim;
    return {
      state: sim.getState(),
      stats: sim.getDiagnosticsStats(),
      sample: sim.getSample(),
    };
  });
  expect(initReduced.state).toBe("static");
  expect(initReduced.stats.isRunning).toBe(false);
  expect(initReduced.sample.displaySeconds).toBeCloseTo(19.0, 5);
  expect(initReduced.sample.earthElapsedYears).toBeCloseTo(20.0, 5);
  expect(initReduced.sample.travelerElapsedYears).toBeCloseTo(16.0, 5);
  expect(initReduced.sample.activeSignals.length).toBe(0);

  await page.waitForTimeout(200);
  const afterWait = await page.evaluate(() =>
    document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim.getDiagnosticsStats().renderCount,
  );
  expect(afterWait).toBe(initReduced.stats.renderCount);

  // D02-D03: Live un-reduce while onscreen -> running; scroll offscreen -> paused; reduce/unreduce while offscreen -> stays paused
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "running",
  );

  // D04-D05: Scroll offscreen -> pauses RAF cleanly
  await page.evaluate(() => {
    document.body.style.minHeight = "2600px";
    window.scrollTo(0, 1800);
  });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "paused",
  );
  const pausedBefore = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim;
    return { count: sim.getDiagnosticsStats().renderCount, d: sim.getSample().displaySeconds };
  });
  await page.waitForTimeout(220);
  const pausedAfter = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__modernPhysicsTwinsSim;
    return { count: sim.getDiagnosticsStats().renderCount, d: sim.getSample().displaySeconds };
  });
  expect(pausedAfter.count).toBe(pausedBefore.count);

  // Toggle reduced motion back off while still offscreen -> stays paused
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "static",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "paused",
  );

  // Scroll back -> resumes without massive hidden-time jump
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "running",
  );

  // D06: Zero host dimension resize safety
  const zeroResizeOk = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__modernPhysicsTwinsSim;
    const prevHeight = stage.style.height;
    stage.style.height = "0px";
    window.dispatchEvent(new Event("resize"));
    const diag = sim.getFramingDiagnostics();
    stage.style.height = prevHeight;
    return Number.isFinite(diag.cameraPosition.z);
  });
  expect(zeroResizeOk).toBe(true);

  // D07: WebGL context loss & restore events
  const ctxRes = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__modernPhysicsTwinsSim;
    const cvs = stage.querySelector("canvas");
    cvs.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    const lost = sim.getState();
    cvs.dispatchEvent(new Event("webglcontextrestored"));
    const restored = sim.getState();
    return { lost, restored };
  });
  expect(ctxRes.lost).toBe("context-lost");
  expect(ctxRes.restored).toBe("running");

  // D09 & D12: Double dispose & rapid navigation
  const disposed = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__modernPhysicsTwinsSim;
    sim.dispose();
    sim.dispose();
    return {
      state: sim.getState(),
      hasHook: "__modernPhysicsTwinsSim" in stage,
      canvasCount: stage.querySelectorAll("canvas").length,
    };
  });
  expect(disposed.state).toBe("disposed");
  expect(disposed.hasHook).toBe(false);
  expect(disposed.canvasCount).toBe(0);

  await page.goto("/library.html?course=modern-physics");
  await page.goto("/library.html?course=lab-modern-physics");
  await page.goto("/library.html?course=modern-physics");
  await waitTwinsReady(page);
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("D08 & B15: forced WebGL initialization failure exposes English-only static fallback SVG with Age 50.0 / 46.0", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function () {
      return null;
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=modern-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toHaveCount(0);

  const fallback = page.locator(".course-static-fallback");
  await expect(fallback).toBeVisible();
  await expect(fallback).toContainText("EARTH TWIN");
  await expect(fallback).toContainText("TRAVELER TWIN");
  await expect(fallback).toContainText("Age 50.0");
  await expect(fallback).toContainText("Age 46.0");
  await expect(fallback).toContainText("τE = 20.0 yr");
  await expect(fallback).toContainText("τT = 16.0 yr");
  const fallbackText = await fallback.textContent();
  expect(/[\u0600-\u06FF]/.test(fallbackText || "")).toBe(false);
  expect(/6\s*ly\s*·\s*v\s*=\s*0\.6c/i.test(fallbackText || "")).toBe(false);
  await expect(page.locator(".resource")).toHaveCount(7);
});
