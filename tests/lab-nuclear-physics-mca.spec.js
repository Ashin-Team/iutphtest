import { test, expect } from "@playwright/test";

// ============================================================================
// Group A: Pure Scientific Model & Causal Event Ledger (A01 – A22)
// ============================================================================

test("A01-A22: nuclear MCA pure spectroscopy math, Compton edge, channel mapping, deterministic ledger, and causal timeline @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-nuclear-physics");

  const audit = await page.evaluate(async () => {
    const {
      NUCLEAR_MCA_CONSTANTS,
      calculateComptonEdgeKeV,
      energyToChannel,
      channelCenterKeV,
      createSyntheticEventLedger,
      sampleMcaCycle,
      computeMcaResetDisplayOpacity,
    } = await import("/src/courseVisuals/nuclearPhysicsMca.ts");

    const c = NUCLEAR_MCA_CONSTANTS;
    const edge662 = calculateComptonEdgeKeV(c.eGammaKeV);

    // Check positive sample energies for Compton edge bounds
    const sampleEnergies = [50, 180, 511, 662, 1173, 1332];
    const edgeBoundsValid = sampleEnergies.every((e) => {
      const edge = calculateComptonEdgeKeV(e);
      return Number.isFinite(edge) && edge >= 0 && edge < e;
    });

    // Check invalid Compton inputs throw RangeError
    let invalidComptonRejected = true;
    for (const bad of [0, -100, NaN, Infinity, -Infinity]) {
      try {
        calculateComptonEdgeKeV(bad);
        invalidComptonRejected = false;
      } catch (err) {
        if (!(err instanceof RangeError)) invalidComptonRejected = false;
      }
    }

    // Check energyToChannel & channelCenterKeV
    const endpointCh = energyToChannel(c.eMaxDisplayKeV);
    const zeroCh = energyToChannel(0);
    let invalidEnergyRejected = true;
    for (const bad of [-0.1, c.eMaxDisplayKeV + 0.1, NaN, Infinity]) {
      try {
        energyToChannel(bad);
        invalidEnergyRejected = false;
      } catch (err) {
        if (!(err instanceof RangeError)) invalidEnergyRejected = false;
      }
    }

    const centersOrdered = Array.from({ length: c.binCount - 1 }, (_, i) => i).every(
      (i) => channelCenterKeV(i + 1) > channelCenterKeV(i),
    );

    // Determinism across seeds
    const ledgerA1 = createSyntheticEventLedger(c.defaultSeed);
    const ledgerA2 = createSyntheticEventLedger(c.defaultSeed);
    const ledgerB = createSyntheticEventLedger(c.defaultSeed + 17);

    const sameSeedIdentical =
      ledgerA1.events.length === ledgerA2.events.length &&
      ledgerA1.events.every(
        (ev, idx) =>
          ev.energyKeV === ledgerA2.events[idx].energyKeV &&
          ev.channel === ledgerA2.events[idx].channel &&
          ev.kind === ledgerA2.events[idx].kind,
      );
    const diffSeedChanged = ledgerA1.events.some(
      (ev, idx) => ev.energyKeV !== ledgerB.events[idx].energyKeV,
    );

    // Event bounds, causal timestamps, and representative uniqueness
    const allPhotopeakBounded = ledgerA1.events
      .filter((e) => e.kind === "photopeak")
      .every((e) => e.energyKeV >= c.photopeakMinKeV && e.energyKeV <= c.photopeakMaxKeV);
    const allComptonBounded = ledgerA1.events
      .filter((e) => e.kind === "compton")
      .every((e) => e.energyKeV >= c.continuumMinKeV && e.energyKeV <= edge662 + 1e-9);
    const allStrictlyCausal = ledgerA1.events.every(
      (e) =>
        e.emissionTime < e.crystalTime &&
        e.crystalTime < e.photoCathodeTime &&
        e.photoCathodeTime < e.anodeTime &&
        e.anodeTime < e.mcaArrivalTime,
    );
    const allCentersWithinHalfBin = ledgerA1.events.every(
      (e) => Math.abs(channelCenterKeV(e.channel) - e.energyKeV) <= c.binWidthKeV * 0.5 + 1e-9,
    );

    const repBatches = ledgerA1.representatives.map((r) => r.batchId);
    const repInEventsOnce = ledgerA1.representatives.every(
      (r) => ledgerA1.events.filter((e) => e.id === r.id).length === 1,
    );

    // Snapshot & timeline invariants (derived from constants)
    const t0 = sampleMcaCycle(0, ledgerA1);
    const tBeforeArrival = sampleMcaCycle(
      c.firstBatchStartSeconds + c.mcaArrivalLocalTime - 0.02,
      ledgerA1,
    );
    const tAtArrival0 = sampleMcaCycle(
      c.firstBatchStartSeconds + c.mcaArrivalLocalTime + 0.005,
      ledgerA1,
    );
    const holdProbeTime = (c.holdStartSeconds + c.holdEndSeconds) * 0.5;
    const tHold = sampleMcaCycle(holdProbeTime, ledgerA1);
    const tNegWrap = sampleMcaCycle(holdProbeTime - c.cycleDurationSeconds, ledgerA1);
    const tRewind = sampleMcaCycle(0.0, ledgerA1);

    // Atomic reset boundary & continuous reset displayOpacity checks (A4, A5)
    const tBeforeReset = sampleMcaCycle(c.resetTimeSeconds - 0.02, ledgerA1);
    const tAfterReset = sampleMcaCycle(c.resetTimeSeconds + 0.02, ledgerA1);
    const resetFadeOpacities = [0.1, 0.4, 0.7, 0.95].map((p) =>
      computeMcaResetDisplayOpacity("reset-fade", p),
    );
    const resetReadyOpacities = [0.1, 0.5, 0.9].map((p) =>
      computeMcaResetDisplayOpacity("reset-ready", p),
    );
    const timelineSumMatches =
      Math.abs(
        c.gammaFlightDuration +
          c.scintillationDuration +
          c.pmtCascadeDuration +
          c.cableSignalDuration -
          c.mcaArrivalLocalTime,
      ) < 1e-9;
    const phaseDurationsPositive =
      c.gammaFlightDuration > 0 &&
      c.scintillationDuration > 0 &&
      c.pmtCascadeDuration > 0 &&
      c.cableSignalDuration > 0 &&
      c.resetTimeSeconds > c.resetFadeStartSeconds &&
      c.cycleDurationSeconds > c.resetTimeSeconds;
    const yTicksExact =
      Number.isInteger(ledgerA1.yTickStep) &&
      Number.isInteger(ledgerA1.yTickCount) &&
      ledgerA1.yTickStep * ledgerA1.yTickCount === ledgerA1.yAxisMax;

    const snapshotSumsMatch = ledgerA1.snapshots.every(
      (s) => s.counts.reduce((acc, v) => acc + v, 0) === s.totalCount,
    );

    let nonDecreasingPerBin = true;
    for (let s = 1; s < ledgerA1.snapshots.length; s++) {
      for (let ch = 0; ch < c.binCount; ch++) {
        if (ledgerA1.snapshots[s].counts[ch] < ledgerA1.snapshots[s - 1].counts[ch]) {
          nonDecreasingPerBin = false;
        }
      }
    }

    const maxFinalCount = Math.max(...ledgerA1.snapshots[ledgerA1.snapshots.length - 1].counts);

    // Pulse height proportionality to energy (batch 0 photopeak vs batch 1 compton)
    const tBatch0Readout = sampleMcaCycle(
      c.firstBatchStartSeconds + c.mcaArrivalLocalTime + 0.05,
      ledgerA1,
    );
    const tBatch1Readout = sampleMcaCycle(
      c.firstBatchStartSeconds + c.batchIntervalSeconds + c.mcaArrivalLocalTime + 0.05,
      ledgerA1,
    );

    return {
      eGammaKeV: c.eGammaKeV,
      edge662,
      edgeBoundsValid,
      invalidComptonRejected,
      binWidthKeV: c.binWidthKeV,
      expectedWidth: c.eMaxDisplayKeV / c.binCount,
      endpointCh,
      zeroCh,
      binCount: c.binCount,
      invalidEnergyRejected,
      centersOrdered,
      sameSeedIdentical,
      diffSeedChanged,
      allPhotopeakBounded,
      allComptonBounded,
      allStrictlyCausal,
      allCentersWithinHalfBin,
      repBatches,
      repInEventsOnce,
      t0Total: t0.totalCount,
      tBeforeTotal: tBeforeArrival.totalCount,
      tAtArrival0Total: tAtArrival0.totalCount,
      tHoldTotal: tHold.totalCount,
      tNegWrapTotal: tNegWrap.totalCount,
      tRewindTotal: tRewind.totalCount,
      tHoldCounts: tHold.counts,
      tNegWrapCounts: tNegWrap.counts,
      tBeforeResetTotal: tBeforeReset.totalCount,
      tAfterResetTotal: tAfterReset.totalCount,
      resetFadeOpacities,
      resetReadyOpacities,
      timelineSumMatches,
      phaseDurationsPositive,
      yTicksExact,
      snapshotSumsMatch,
      nonDecreasingPerBin,
      yAxisMax: ledgerA1.yAxisMax,
      maxFinalCount,
      expectedFinalTotal: c.baselineCount + c.batchCount * c.batchSize,
      batch0Kind: tBatch0Readout.representativeEvent?.kind,
      batch1Kind: tBatch1Readout.representativeEvent?.kind,
      batch0Pulse: tBatch0Readout.pulseHeightNormalized,
      batch1Pulse: tBatch1Readout.pulseHeightNormalized,
      batch0Energy: tBatch0Readout.lastEventEnergyKeV,
      batch1Energy: tBatch1Readout.lastEventEnergyKeV,
    };
  });

  expect(audit.eGammaKeV).toBe(662);
  expect(audit.edge662).toBeGreaterThan(477);
  expect(audit.edge662).toBeLessThan(479);
  expect(audit.edgeBoundsValid).toBe(true);
  expect(audit.invalidComptonRejected).toBe(true);
  expect(audit.binWidthKeV).toBeCloseTo(audit.expectedWidth, 9);
  expect(audit.zeroCh).toBe(0);
  expect(audit.endpointCh).toBe(audit.binCount - 1);
  expect(audit.invalidEnergyRejected).toBe(true);
  expect(audit.centersOrdered).toBe(true);
  expect(audit.sameSeedIdentical).toBe(true);
  expect(audit.diffSeedChanged).toBe(true);
  expect(audit.allPhotopeakBounded).toBe(true);
  expect(audit.allComptonBounded).toBe(true);
  expect(audit.allStrictlyCausal).toBe(true);
  expect(audit.allCentersWithinHalfBin).toBe(true);
  expect(audit.repBatches).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  expect(audit.repInEventsOnce).toBe(true);
  expect(audit.t0Total).toBe(192);
  expect(audit.tBeforeTotal).toBe(192);
  expect(audit.tAtArrival0Total).toBe(224);
  expect(audit.tHoldTotal).toBe(audit.expectedFinalTotal);
  expect(audit.tNegWrapTotal).toBe(audit.tHoldTotal);
  expect(audit.tNegWrapCounts).toEqual(audit.tHoldCounts);
  expect(audit.tRewindTotal).toBe(192);
  expect(audit.snapshotSumsMatch).toBe(true);
  expect(audit.nonDecreasingPerBin).toBe(true);
  expect(audit.yAxisMax).toBeGreaterThan(audit.maxFinalCount);
  expect(audit.batch0Kind).toBe("photopeak");
  expect(audit.batch1Kind).toBe("compton");
  expect(audit.batch0Energy).toBeGreaterThan(audit.batch1Energy);
  expect(audit.batch0Pulse).toBeGreaterThan(audit.batch1Pulse);
  expect(audit.tBeforeResetTotal).toBe(audit.expectedFinalTotal);
  expect(audit.tAfterResetTotal).toBe(192);
  expect(audit.resetFadeOpacities[0]).toBeGreaterThan(audit.resetFadeOpacities[1]);
  expect(audit.resetFadeOpacities[1]).toBeGreaterThan(audit.resetFadeOpacities[2]);
  expect(audit.resetFadeOpacities[2]).toBeGreaterThan(audit.resetFadeOpacities[3]);
  expect(audit.resetReadyOpacities[0]).toBeLessThan(audit.resetReadyOpacities[1]);
  expect(audit.resetReadyOpacities[1]).toBeLessThan(audit.resetReadyOpacities[2]);
  expect(audit.timelineSumMatches).toBe(true);
  expect(audit.phaseDurationsPositive).toBe(true);
  expect(audit.yTicksExact).toBe(true);
});

// ============================================================================
// Group B: Real Transformed Mechanical Geometry & Connected Load Paths (B01–B25)
// ============================================================================

test("B01-B25: real transformed meshes verify grounded feet, source stand, coaxial detector, contoured cradles, analyzer panel, and connected cables", async ({
  page,
}) => {
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();

  const audit = await page.evaluate(async () => {
    const { THREE, NUCLEAR_MCA_MODEL_ANCHORS, NUCLEAR_MCA_CONSTANTS } = await import(
      "/src/courseVisuals/nuclearPhysicsMca.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage?.__nuclearMcaSim;
    if (!sim) return null;

    const scene = sim.getScene();
    const c = NUCLEAR_MCA_CONSTANTS;
    const cableMidTime =
      c.firstBatchStartSeconds +
      c.gammaFlightDuration +
      c.scintillationDuration +
      c.pmtCascadeDuration +
      c.cableSignalDuration * 0.5;
    sim.setTimeOverride(cableMidTime); // active cable signal phase
    scene.updateMatrixWorld(true);
    const a = NUCLEAR_MCA_MODEL_ANCHORS;

    const requiredNames = [
      "nuclearBaseSlab",
      "nuclearDeckPlate",
      "footPad_0",
      "footPad_1",
      "footPad_2",
      "footPad_3",
      "footBrass_0",
      "sourceStandFoot",
      "sourceStandStem",
      "sourceTokenCradle",
      "sourceToken",
      "sourceTokenLabel",
      "sourceCueAnchor",
      "detectorFrontCollar",
      "detectorEntranceWindow",
      "detectorCutawaySleeve",
      "detectorRearCollar",
      "detectorRearCapBody",
      "detectorSignalPort",
      "detectorHvPort",
      "naiCrystal",
      "opticalCoupler",
      "pmtPhotocathode",
      "pmtSupportRail_0",
      "pmtSupportRail_1",
      "pmtDynode_0",
      "pmtDynode_4",
      "pmtDynodePin_0",
      "pmtDynodePin_4",
      "pmtCollectorAnode",
      "pmtCollectorSupportStem",
      "pmtCollectorInsulatorCollar",
      "detectorCradleA",
      "detectorCradleB",
      "analyzerHousing",
      "analyzerBezel",
      "analyzerScreen",
      "analyzerControlStrip",
      "analyzerKnob",
      "analyzerSignalPort",
      "analyzerHvPort",
      "cableSignal",
      "cableHv",
      "signalPulseCue",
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
        centerX: (b.min.x + b.max.x) * 0.5,
        centerY: (b.min.y + b.max.y) * 0.5,
        centerZ: (b.min.z + b.max.z) * 0.5,
      };
    };

    // Overall solid bounds excluding contactShadow
    const solidMinY = (() => {
      let minY = Infinity;
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name !== "contactShadow") {
          const b = new THREE.Box3().setFromObject(obj);
          minY = Math.min(minY, b.min.y);
        }
      });
      return minY;
    })();

    const slabBox = boxOf("nuclearBaseSlab");
    const deckBox = boxOf("nuclearDeckPlate");
    const feet = [0, 1, 2, 3].map((i) => ({
      pad: boxOf(`footPad_${i}`),
      brass: boxOf(`footBrass_${i}`),
    }));

    const sourceFootBox = boxOf("sourceStandFoot");
    const sourceCradleBox = boxOf("sourceTokenCradle");
    const sourceTokenBox = boxOf("sourceToken");
    const sourceAnchorPos = new THREE.Vector3();
    scene.getObjectByName("sourceCueAnchor")?.getWorldPosition(sourceAnchorPos);

    const winBox = boxOf("detectorEntranceWindow");
    const crystalBox = boxOf("naiCrystal");
    const couplerBox = boxOf("opticalCoupler");
    const pcBox = boxOf("pmtPhotocathode");
    const anodeBox = boxOf("pmtCollectorAnode");
    const sleeveBox = boxOf("detectorCutawaySleeve");
    const cradleABox = boxOf("detectorCradleA");
    const cradleBBox = boxOf("detectorCradleB");
    const analyzerBox = boxOf("analyzerHousing");
    const screenBox = boxOf("analyzerScreen");
    const stripBox = boxOf("analyzerControlStrip");

    // Screen normal check (+Z toward camera)
    const screenObj = scene.getObjectByName("analyzerScreen");
    const screenNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(
      screenObj.getWorldQuaternion(new THREE.Quaternion()),
    );

    // Dynodes inside PMT envelope & G01 real transformed pin->rail & pin->tilted-plate contacts
    const dynodesInside = [0, 1, 2, 3, 4].every((i) => {
      const b = boxOf(`pmtDynode_${i}`);
      if (!b) return false;
      const dy = Math.max(Math.abs(b.minY - a.axisY), Math.abs(b.maxY - a.axisY));
      const dz = Math.max(Math.abs(b.minZ - a.axisZ), Math.abs(b.maxZ - a.axisZ));
      return Math.hypot(dy, dz) < a.detectorInnerRadius && b.minX > a.pmtStartX && b.maxX < a.pmtEndX;
    });

    const checkPinContacts = (pinObj, dynObj, railCenterY, railCenterZ) => {
      if (!pinObj || !dynObj) return { railDist: 999, plateDist: 999, connected: false };
      pinObj.updateMatrixWorld(true);
      dynObj.updateMatrixWorld(true);
      const posAttr = pinObj.geometry.attributes.position;
      let minPinLocalY = Infinity;
      let maxPinLocalY = -Infinity;
      for (let v = 0; v < posAttr.count; v++) {
        const y = posAttr.getY(v);
        if (y < minPinLocalY) minPinLocalY = y;
        if (y > maxPinLocalY) maxPinLocalY = y;
      }
      const pA = new THREE.Vector3(0, minPinLocalY, 0).applyMatrix4(pinObj.matrixWorld);
      const pB = new THREE.Vector3(0, maxPinLocalY, 0).applyMatrix4(pinObj.matrixWorld);

      const railDistA = Math.hypot(pA.y - railCenterY, pA.z - railCenterZ);
      const railDistB = Math.hypot(pB.y - railCenterY, pB.z - railCenterZ);
      const railEnd = railDistA <= railDistB ? pA : pB;
      const plateEnd = railDistA <= railDistB ? pB : pA;
      const railDist = Math.min(railDistA, railDistB);

      const invDyn = dynObj.matrixWorld.clone().invert();
      const plateLocal = plateEnd.clone().applyMatrix4(invDyn);
      const halfX = 0.085 * 0.5;
      const halfY = 0.018 * 0.5;
      const halfZ = 0.14 * 0.5;
      const dxOut = Math.max(0, Math.abs(plateLocal.x) - halfX);
      const dyOut = Math.max(0, Math.abs(plateLocal.y) - halfY);
      const dzOut = Math.max(0, Math.abs(plateLocal.z) - halfZ);
      const plateDist = Math.hypot(dxOut, dyOut, dzOut);

      return {
        railDist,
        plateDist,
        connected: railDist <= 0.014 && plateDist <= 0.002,
      };
    };

    const pinContacts = [0, 1, 2, 3, 4].map((i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      const pinObj = scene.getObjectByName(`pmtDynodePin_${i}`);
      const dynObj = scene.getObjectByName(`pmtDynode_${i}`);
      return checkPinContacts(pinObj, dynObj, a.axisY + sign * 0.15, a.axisZ - 0.12);
    });

    // Negative control for G01: perturb pin_0 by +0.04 in Y and verify contact check rejects it
    const pin0 = scene.getObjectByName("pmtDynodePin_0");
    const dyn0 = scene.getObjectByName("pmtDynode_0");
    const origY = pin0 ? pin0.position.y : 0;
    let negativeControlRejected = false;
    if (pin0 && dyn0) {
      pin0.position.y = origY + 0.04;
      const badCheck = checkPinContacts(pin0, dyn0, a.axisY + 0.15, a.axisZ - 0.12);
      negativeControlRejected = !badCheck.connected;
      pin0.position.y = origY;
      pin0.updateMatrixWorld(true);
    }

    // G02 Collector support stem & ceramic rails socketing check
    const collectorStemBox = boxOf("pmtCollectorSupportStem");
    const collectorCollarBox = boxOf("pmtCollectorInsulatorCollar");
    const rearCollarBox = boxOf("detectorRearCollar");
    const rail0Box = boxOf("pmtSupportRail_0");
    const rail1Box = boxOf("pmtSupportRail_1");
    const collectorSupported = Boolean(
      collectorStemBox &&
        collectorCollarBox &&
        rearCollarBox &&
        anodeBox &&
        collectorStemBox.minX <= anodeBox.maxX &&
        collectorStemBox.maxX >= rearCollarBox.minX &&
        collectorCollarBox.minX <= rearCollarBox.minX &&
        collectorCollarBox.maxX >= rearCollarBox.minX,
    );
    const railsSocketed = Boolean(
      rail0Box &&
        rail1Box &&
        pcBox &&
        rearCollarBox &&
        rail0Box.minX <= pcBox.maxX &&
        rail0Box.maxX >= rearCollarBox.minX &&
        rail1Box.minX <= pcBox.maxX &&
        rail1Box.maxX >= rearCollarBox.minX,
    );

    // G04 Curved source badge vertices flush with sourceToken radius
    const badgeObj = scene.getObjectByName("sourceTokenLabel");
    let sourceBadgeCurvedFlush = false;
    if (badgeObj) {
      badgeObj.updateMatrixWorld(true);
      const bPos = badgeObj.geometry.attributes.position;
      let maxErr = 0;
      for (let v = 0; v < bPos.count; v++) {
        const wPt = new THREE.Vector3().fromBufferAttribute(bPos, v).applyMatrix4(badgeObj.matrixWorld);
        const rad = Math.hypot(wPt.y - a.axisY, wPt.z - a.axisZ);
        maxErr = Math.max(maxErr, Math.abs(rad - (a.sourceHolderRadius + 0.0018)));
      }
      sourceBadgeCurvedFlush = maxErr < 0.001;
    }

    // Cable endpoint & obstacle clearance checks
    const curves = sim.getCableCurves();
    const stats = sim.getDiagnosticsStats();

    let minCableY = Infinity;
    let cablesClearObstacles = true;
    for (const curve of [curves.signal, curves.hv]) {
      if (!curve) {
        cablesClearObstacles = false;
        continue;
      }
      for (let i = 0; i <= 32; i++) {
        const pt = curve.getPoint(i / 32);
        minCableY = Math.min(minCableY, pt.y);
        // Must stay above deck & within gap or port insertion zones
        if (pt.y - a.cableRadius < a.deckTopY) cablesClearObstacles = false;
        if (pt.x < a.rearCapEndX + 0.03 || pt.x > a.analyzerLeftX - 0.03) {
          // Only allowed near actual endpoints
          if (i > 2 && i < 30) cablesClearObstacles = false;
        }
      }
    }

    // Signal pulse cue tracking exact signalCurve
    const pulseObj = scene.getObjectByName("signalPulseCue");
    const sample = sim.getSample();
    const expectedPulsePt = curves.signal.getPointAt(sample.cableSignalProgress);
    const pulseDistFromCurve = pulseObj.position.distanceTo(expectedPulsePt);

    return {
      missingNames,
      solidMinY,
      slabBox,
      deckBox,
      feet,
      sourceFootBox,
      sourceCradleBox,
      sourceTokenBox,
      sourceAnchorPos: sourceAnchorPos.toArray(),
      winBox,
      crystalBox,
      couplerBox,
      pcBox,
      anodeBox,
      sleeveBox,
      cradleABox,
      cradleBBox,
      analyzerBox,
      screenBox,
      stripBox,
      screenNormalZ: screenNormal.z,
      dynodesInside,
      pinContacts,
      negativeControlRejected,
      collectorSupported,
      railsSocketed,
      sourceBadgeCurvedFlush,
      cableEndpoints: stats.cableEndpoints,
      minCableY,
      cablesClearObstacles,
      pulseDistFromCurve,
      anchors: a,
    };
  });

  expect(audit).toBeTruthy();
  expect(audit.missingNames).toEqual([]);
  expect(audit.solidMinY).toBeGreaterThanOrEqual(-0.002);

  // Feet contact floor (y=0) and slab bottom (y=0.08), inside plinth X/Z
  for (const f of audit.feet) {
    expect(f.pad.minY).toBeCloseTo(0, 3);
    expect(Math.abs(f.brass.maxY - audit.slabBox.minY)).toBeLessThan(0.004);
    expect(f.pad.minX).toBeGreaterThanOrEqual(audit.slabBox.minX);
    expect(f.pad.maxX).toBeLessThanOrEqual(audit.slabBox.maxX);
    expect(f.pad.minZ).toBeGreaterThanOrEqual(audit.slabBox.minZ);
    expect(f.pad.maxZ).toBeLessThanOrEqual(audit.slabBox.maxZ);
  }

  // Source stand grounded on deck, contacts token, positive separation to detector
  expect(Math.abs(audit.sourceFootBox.minY - audit.deckBox.maxY)).toBeLessThan(0.004);
  expect(audit.sourceCradleBox.maxY).toBeGreaterThan(audit.sourceTokenBox.minY);
  expect(Math.abs(audit.sourceAnchorPos[0] - audit.sourceTokenBox.maxX)).toBeLessThan(0.005);
  expect(audit.winBox.minX - audit.sourceTokenBox.maxX).toBeGreaterThan(0.3);

  // Coaxial detector chain
  for (const part of [audit.winBox, audit.crystalBox, audit.couplerBox, audit.pcBox, audit.anodeBox]) {
    expect(Math.abs(part.centerY - audit.anchors.axisY)).toBeLessThan(0.004);
    expect(Math.abs(part.centerZ - audit.anchors.axisZ)).toBeLessThan(0.004);
  }
  expect(Math.abs(audit.crystalBox.maxX - audit.couplerBox.minX)).toBeLessThan(0.004);
  expect(Math.abs(audit.couplerBox.maxX - audit.pcBox.minX)).toBeLessThan(0.004);
  expect(audit.dynodesInside).toBe(true);
  expect(audit.pinContacts.every((p) => p.connected)).toBe(true);
  expect(audit.negativeControlRejected).toBe(true);
  expect(audit.collectorSupported).toBe(true);
  expect(audit.railsSocketed).toBe(true);
  expect(audit.sourceBadgeCurvedFlush).toBe(true);

  // Cradles grounded on deck and reach sleeve outer radius without entering interior
  for (const cradle of [audit.cradleABox, audit.cradleBBox]) {
    expect(Math.abs(cradle.minY - audit.deckBox.maxY)).toBeLessThan(0.004);
    expect(cradle.minX).toBeGreaterThan(audit.deckBox.minX);
    expect(cradle.maxX).toBeLessThan(audit.deckBox.maxX);
    expect(cradle.minZ).toBeGreaterThan(audit.deckBox.minZ);
    expect(cradle.maxZ).toBeLessThan(audit.deckBox.maxZ);
    expect(cradle.maxY).toBeGreaterThanOrEqual(audit.sleeveBox.minY - 0.005);
    expect(cradle.maxY).toBeLessThan(audit.anchors.axisY - audit.anchors.crystalRadius);
  }

  // Analyzer grounded on deck, screen & strip contained, screen faces +Z
  expect(Math.abs(audit.analyzerBox.minY - audit.deckBox.maxY)).toBeLessThan(0.004);
  expect(audit.screenBox.minX).toBeGreaterThan(audit.analyzerBox.minX);
  expect(audit.screenBox.maxX).toBeLessThan(audit.analyzerBox.maxX);
  expect(audit.screenBox.minY).toBeGreaterThan(audit.analyzerBox.minY);
  expect(audit.screenBox.maxY).toBeLessThan(audit.analyzerBox.maxY);
  expect(audit.stripBox.minY).toBeGreaterThan(audit.analyzerBox.minY);
  expect(audit.screenNormalZ).toBeGreaterThan(0.99);

  // Connected cables & signal marker tracking exact curve
  expect(audit.cableEndpoints.signalStartDist).toBeLessThan(0.002);
  expect(audit.cableEndpoints.signalEndDist).toBeLessThan(0.002);
  expect(audit.cableEndpoints.hvStartDist).toBeLessThan(0.002);
  expect(audit.cableEndpoints.hvEndDist).toBeLessThan(0.002);
  expect(audit.cablesClearObstacles).toBe(true);
  expect(audit.minCableY).toBeGreaterThan(audit.deckBox.maxY);
  expect(audit.pulseDistFromCurve).toBeLessThan(0.003);
});

// ============================================================================
// Group C: Render, Animation Synchronization & Pointer Immunity (C01 – C18)
// ============================================================================

test("C01-C18: causal animation phases, rewind determinism, stable GPU resources, and pointer immunity", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();

  const simAudit = await page.evaluate(async () => {
    const { NUCLEAR_MCA_CONSTANTS, NUCLEAR_MCA_MODEL_ANCHORS } = await import(
      "/src/courseVisuals/nuclearPhysicsMca.ts"
    );
    const sim = document.querySelector(".course-hero-stage")?.__nuclearMcaSim;
    if (!sim) return null;

    const c = NUCLEAR_MCA_CONSTANTS;
    const a = NUCLEAR_MCA_MODEL_ANCHORS;
    const scene = sim.getScene();
    const camBefore = sim.getCamera().position.toArray();
    const rotBefore = sim.getCamera().rotation.toArray();

    const b0 = c.firstBatchStartSeconds;
    const tGamma = b0 + c.gammaFlightDuration * 0.5;
    const tScint = b0 + c.gammaFlightDuration + c.scintillationDuration * 0.5;
    const tPmtBase = b0 + c.gammaFlightDuration + c.scintillationDuration;
    const tCable = tPmtBase + c.pmtCascadeDuration + c.cableSignalDuration * 0.5;
    const tArrivedPeak = b0 + c.mcaArrivalLocalTime + 0.04;
    const tArrivedCompton = b0 + c.batchIntervalSeconds + c.mcaArrivalLocalTime + 0.04;
    const tHold1 = c.holdStartSeconds + 0.4;
    const tHold2 = c.holdStartSeconds + 1.0;

    // Check phases sequentially
    sim.setTimeOverride(tGamma); // gamma flight
    const sGamma = sim.getSample();
    const gammaPos = scene.getObjectByName("gammaCueGroup")?.position.x ?? 0;
    const pulseAtGamma = scene.getObjectByName("signalPulseCue")?.visible ?? true;

    sim.setTimeOverride(tScint); // scintillation
    const sScint = sim.getSample();
    const flashCore = scene.getObjectByName("crystalFlashCore");
    const flashOuter = scene.getObjectByName("crystalFlashOuter");
    const flashHalo = scene.getObjectByName("crystalFlashHalo");
    const flashVisible = flashCore?.visible ?? false;
    const flashX = flashCore?.position.x ?? 0;
    // P03: Check full flash core/outer/halo envelope fits strictly inside crystal cylinder bounds
    const flashCoreMaxR = 0.075 * (flashCore?.scale.x ?? 1);
    const flashOuterMaxR = 0.135 * (flashOuter?.scale.x ?? 1);
    const flashHaloHalf = 0.5 * (flashHalo?.scale.x ?? 0);
    const flashContainedInCrystal =
      flashX - Math.max(flashCoreMaxR, flashOuterMaxR, flashHaloHalf) >= a.crystalStartX &&
      flashX + Math.max(flashCoreMaxR, flashOuterMaxR, flashHaloHalf) <= a.crystalEndX &&
      Math.max(flashCoreMaxR, flashOuterMaxR, flashHaloHalf) <= a.crystalRadius;

    // P01: Check stage-wise PMT multiplication (1 -> 2 -> 3 -> 4 -> 5 -> 6) across all 6 stages
    const pmtStageCounts = [];
    let pmtElectronsContained = true;
    for (let st = 0; st < 6; st++) {
      sim.setTimeOverride(tPmtBase + ((st + 0.5) / 6) * c.pmtCascadeDuration);
      let visCount = 0;
      for (let i = 0; i < 6; i++) {
        const el = scene.getObjectByName(`pmtElectron_${i}`);
        if (el?.visible) {
          visCount += 1;
          const r = Math.hypot(el.position.y - a.axisY, el.position.z - a.axisZ);
          if (
            r >= a.pmtEnvelopeRadius ||
            el.position.x < a.pmtStartX ||
            el.position.x > a.pmtEndX
          ) {
            pmtElectronsContained = false;
          }
        }
      }
      pmtStageCounts.push(visCount);
    }
    sim.setTimeOverride(tPmtBase + c.pmtCascadeDuration * 0.5);
    const sPmt = sim.getSample();
    const pmtDotVisible = scene.getObjectByName("pmtElectron_0")?.visible ?? false;

    sim.setTimeOverride(tCable); // cable signal
    const sCable = sim.getSample();
    const cablePulseVisible = scene.getObjectByName("signalPulseCue")?.visible ?? false;

    // Pixel helper for M01 (verify zero full-height violet spike above highlighted bar)
    const screenObj = scene.getObjectByName("analyzerScreen");
    const screenTex = screenObj?.material?.map;
    const screenTexUuidStart = screenTex?.uuid ?? "";
    const inspectHighlightAboveBar = (sample) => {
      const canvas = screenObj?.material?.map?.image;
      const ctx = canvas?.getContext("2d");
      if (!ctx || sample.highlightedChannel === null) return { ok: false, maxAboveR: 999 };
      const plotLeft = 68;
      const plotRight = canvas.width - 22;
      const plotTop = 62;
      const plotBottom = canvas.height - 86;
      const plotW = plotRight - plotLeft;
      const plotH = plotBottom - plotTop;
      const ch = sample.highlightedChannel;
      const cnt = sample.counts[ch];
      const barH = Math.min(plotH - 2, (cnt / sample.yAxisMax) * plotH);
      const by = plotBottom - barH;
      const sampleX = Math.round(plotLeft + (ch + 0.5) * (plotW / sample.counts.length));
      const endY = Math.floor(by) - 10;
      let maxBrightViolet = 0;
      for (let py = plotTop + 4; py < endY; py++) {
        const px = ctx.getImageData(sampleX, py, 1, 1).data;
        if (px[0] > 120 && px[2] > 170) {
          maxBrightViolet += 1;
        }
      }
      return { ok: maxBrightViolet === 0, maxBrightViolet };
    };

    sim.setTimeOverride(tArrivedPeak); // arrived at MCA (Batch 0 photopeak)
    const sArrived = sim.getSample();
    const peakPixelCheck = inspectHighlightAboveBar(sArrived);

    sim.setTimeOverride(tArrivedCompton); // arrived at MCA (Batch 1 Compton)
    const sCompton = sim.getSample();
    const comptonPixelCheck = inspectHighlightAboveBar(sCompton);

    // M02 & M07: endpoint hold (zero extra repaints), reset fade opacity & atomic swap
    sim.setTimeOverride(tHold1);
    const sHold = sim.getSample();
    const statsHold1 = sim.getDiagnosticsStats();
    sim.setTimeOverride(tHold2);
    const statsHold2 = sim.getDiagnosticsStats();

    sim.setTimeOverride(c.resetFadeStartSeconds + 0.12);
    const sFade1 = sim.getSample();
    sim.setTimeOverride(c.resetTimeSeconds - 0.05);
    const sFade2 = sim.getSample();
    sim.setTimeOverride(c.resetTimeSeconds + 0.08);
    const sReady1 = sim.getSample();
    sim.setTimeOverride(c.cycleDurationSeconds - 0.08);
    const sReady2 = sim.getSample();

    // Rewind back to 0.0 and verify exact baseline restoration & stable geometry/texture counts
    sim.setTimeOverride(0.0);
    const sRewind = sim.getSample();
    const statsRewind = sim.getDiagnosticsStats();
    const screenTexUuidEnd = scene.getObjectByName("analyzerScreen")?.material?.map?.uuid ?? "";

    return {
      camBefore,
      rotBefore,
      sGamma: { phase: sGamma.phase, total: sGamma.totalCount, gammaPos, pulseAtGamma },
      sScint: {
        phase: sScint.phase,
        total: sScint.totalCount,
        flashVisible,
        flashX,
        flashContainedInCrystal,
      },
      sPmt: { phase: sPmt.phase, total: sPmt.totalCount, pmtDotVisible },
      pmtStageCounts,
      pmtElectronsContained,
      sCable: { phase: sCable.phase, total: sCable.totalCount, cablePulseVisible },
      sArrived: {
        phase: sArrived.phase,
        total: sArrived.totalCount,
        highlighted: sArrived.highlightedChannel,
      },
      peakPixelCheck,
      comptonPixelCheck,
      sHold: { phase: sHold.phase, total: sHold.totalCount },
      holdNoExtraRepaint: statsHold1.graphRepaints === statsHold2.graphRepaints,
      resetSequence: {
        fade1Op: sFade1.displayOpacity,
        fade1Total: sFade1.totalCount,
        fade2Op: sFade2.displayOpacity,
        fade2Total: sFade2.totalCount,
        ready1Op: sReady1.displayOpacity,
        ready1Total: sReady1.totalCount,
        ready2Op: sReady2.displayOpacity,
        ready2Total: sReady2.totalCount,
      },
      sRewind: { phase: sRewind.phase, total: sRewind.totalCount },
      statsHold: statsHold1,
      statsRewind,
      sameScreenTexture: screenTexUuidStart !== "" && screenTexUuidStart === screenTexUuidEnd,
    };
  });

  expect(simAudit).toBeTruthy();
  expect(simAudit.sGamma.phase).toBe("gamma-flight");
  expect(simAudit.sGamma.total).toBe(192);
  expect(simAudit.sGamma.pulseAtGamma).toBe(false);
  expect(simAudit.sScint.phase).toBe("scintillation");
  expect(simAudit.sScint.flashVisible).toBe(true);
  expect(simAudit.sScint.flashX).toBeGreaterThan(-1.56);
  expect(simAudit.sScint.flashX).toBeLessThan(-0.96);
  expect(simAudit.sScint.flashContainedInCrystal).toBe(true);
  expect(simAudit.sPmt.phase).toBe("pmt-cascade");
  expect(simAudit.sPmt.pmtDotVisible).toBe(true);
  expect(simAudit.pmtStageCounts).toEqual([1, 2, 3, 4, 5, 6]);
  expect(simAudit.pmtElectronsContained).toBe(true);
  expect(simAudit.sCable.phase).toBe("cable-signal");
  expect(simAudit.sCable.cablePulseVisible).toBe(true);
  expect(simAudit.sCable.total).toBe(192); // no count change before arrival
  expect(simAudit.sArrived.phase).toBe("mca-readout");
  expect(simAudit.sArrived.total).toBe(224);
  expect(simAudit.sArrived.highlighted).not.toBeNull();
  expect(simAudit.peakPixelCheck.ok).toBe(true);
  expect(simAudit.comptonPixelCheck.ok).toBe(true);
  expect(simAudit.sHold.total).toBe(512);
  expect(simAudit.holdNoExtraRepaint).toBe(true);
  expect(simAudit.resetSequence.fade1Total).toBe(512);
  expect(simAudit.resetSequence.fade2Total).toBe(512);
  expect(simAudit.resetSequence.fade1Op).toBeGreaterThan(simAudit.resetSequence.fade2Op);
  expect(simAudit.resetSequence.ready1Total).toBe(192);
  expect(simAudit.resetSequence.ready2Total).toBe(192);
  expect(simAudit.resetSequence.ready2Op).toBeGreaterThan(simAudit.resetSequence.ready1Op);
  expect(simAudit.sRewind.total).toBe(192);
  expect(simAudit.statsRewind.geometries).toBe(simAudit.statsHold.geometries);
  expect(simAudit.statsRewind.textures).toBe(simAudit.statsHold.textures);
  expect(simAudit.sameScreenTexture).toBe(true);

  // Pointer/mouse immunity
  await page.mouse.move(140, 180);
  await page.mouse.move(480, 380);
  await page.waitForTimeout(200);

  const camAfter = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__nuclearMcaSim;
    return {
      pos: sim?.getCamera().position.toArray(),
      rot: sim?.getCamera().rotation.toArray(),
    };
  });
  expect(camAfter.pos).toEqual(simAudit.camBefore);
  expect(camAfter.rot).toEqual(simAudit.rotBefore);
});

// ============================================================================
// Group D: Responsive 22-Viewport Matrix, Mobile Overlay & Framing (D01 – D14)
// ============================================================================

const viewports = [
  { width: 320, height: 568, expectedMode: "mobile", label: "compact-phone-320x568" },
  { width: 320, height: 700, expectedMode: "mobile", label: "compact-tall-phone-320x700" },
  { width: 346, height: 740, expectedMode: "mobile", label: "narrow-phone-346" },
  { width: 360, height: 640, expectedMode: "mobile", label: "short-android-360x640" },
  { width: 360, height: 800, expectedMode: "mobile", label: "galaxy-a54-360x800" },
  { width: 375, height: 667, expectedMode: "mobile", label: "compact-ios-375" },
  { width: 390, height: 844, expectedMode: "mobile", label: "modern-phone-390" },
  { width: 412, height: 915, expectedMode: "mobile", label: "large-android-412" },
  { width: 414, height: 896, expectedMode: "mobile", label: "iphone-plus-414" },
  { width: 430, height: 900, expectedMode: "mobile", label: "large-phone-430" },
  { width: 480, height: 800, expectedMode: "mobile", label: "phablet-480" },
  { width: 520, height: 800, expectedMode: "mobile", label: "small-tablet-520" },
  { width: 540, height: 720, expectedMode: "mobile", label: "surface-duo-540" },
  { width: 568, height: 320, expectedMode: "mobile", label: "landscape-phone-568x320" },
  { width: 600, height: 800, expectedMode: "mobile", label: "compact-tablet-600" },
  { width: 699, height: 900, expectedMode: "mobile", label: "breakpoint-699" },
  { width: 700, height: 900, expectedMode: "tablet", label: "breakpoint-700" },
  { width: 768, height: 1024, expectedMode: "tablet", label: "tablet-768" },
  { width: 820, height: 1180, expectedMode: "tablet", label: "tablet-820" },
  { width: 899, height: 900, expectedMode: "tablet", label: "breakpoint-899" },
  { width: 900, height: 900, expectedMode: "desktop", label: "breakpoint-900" },
  { width: 901, height: 900, expectedMode: "desktop", label: "post-breakpoint-901" },
  { width: 1024, height: 768, expectedMode: "desktop", label: "small-desktop-1024" },
  { width: 1280, height: 720, expectedMode: "desktop", label: "short-desktop-1280" },
  { width: 1366, height: 768, expectedMode: "desktop", label: "laptop-1366" },
  { width: 1440, height: 900, expectedMode: "desktop", label: "reference-desktop-1440" },
  { width: 1600, height: 900, expectedMode: "desktop", label: "wide-hd-1600" },
  { width: 1920, height: 1080, expectedMode: "desktop", label: "wide-desktop-1920" },
];

test("D01-D14: 28-viewport responsive matrix: full containment, overlay layering, zero overflow, and CTA hit-test", async ({
  page,
}) => {
  await page.setViewportSize({ width: viewports[0].width, height: viewports[0].height });
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  await page.waitForTimeout(200);

  for (const vp of viewports) {
    const ctx = `${vp.width}x${vp.height} (${vp.label})`;
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);

    const check = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      const copy = document.querySelector(".course-hero-copy");
      const cta = document.querySelector(".course-hero-actions a.button.primary");
      const catalog = document.querySelector("#catalog-section");
      const diag = stage?.__nuclearMcaSim?.getFramingDiagnostics();

      const stageRect = stage?.getBoundingClientRect();
      const copyRect = copy?.getBoundingClientRect();
      const ctaRect = cta?.getBoundingClientRect();
      const catalogRect = catalog?.getBoundingClientRect();
      const stageStyle = stage ? window.getComputedStyle(stage) : null;
      const copyStyle = copy ? window.getComputedStyle(copy) : null;

      let ctaHitOk = false;
      if (ctaRect) {
        if (ctaRect.bottom > window.innerHeight || ctaRect.top < 0) {
          cta.scrollIntoView({ block: "center", behavior: "instant" });
        }
        const refreshedRect = cta.getBoundingClientRect();
        const hit = document.elementFromPoint(
          refreshedRect.left + refreshedRect.width * 0.5,
          refreshedRect.top + refreshedRect.height * 0.5,
        );
        ctaHitOk = Boolean(hit && hit.closest("a.button.primary") === cta);
      }

      return {
        overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        diag,
        stageRect: stageRect
          ? { top: stageRect.top, bottom: stageRect.bottom, width: stageRect.width, height: stageRect.height }
          : null,
        copyRect: copyRect ? { top: copyRect.top, bottom: copyRect.bottom } : null,
        ctaRect: ctaRect ? { width: ctaRect.width, height: ctaRect.height } : null,
        ctaHitOk,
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
    expect(check.diag.horizontalOccupancy, ctx).toBeGreaterThanOrEqual(0.55);
    expect(check.diag.landmarks.baseLeftFoot.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.baseRightFoot.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.sourceToken.inFront, ctx).toBe(true);
    expect(check.diag.landmarks.analyzerTopRight.inFront, ctx).toBe(true);
    expect(check.stagePointerEvents, ctx).toBe("none");
    expect(check.ctaRect.height, ctx).toBeGreaterThanOrEqual(44);
    expect(check.ctaHitOk, ctx).toBe(true);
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

// ============================================================================
// Group E: Lifecycle, Reduced Motion, Fallback SVG & Accessibility (E01 – E18)
// ============================================================================

test("E01-E18: WebGL lifecycle, reduced motion static endpoint, WebGL failure fallback, offscreen pause, and clean disposal", async ({
  page,
}) => {
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");

  const stage = page.locator(".course-hero-stage");
  const canvas = page.locator(".nuclear-mca-hero-canvas");
  await expect(canvas).toBeVisible();
  await expect(stage).toHaveAttribute("aria-hidden", "true");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "running");
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
  await expect(page.locator("#course-catalog-items .resource")).toHaveCount(1);

  // Offscreen scroll pauses animation, scrolling back resumes (use compact height so stage scrolls fully out of view)
  await page.setViewportSize({ width: 1440, height: 480 });
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(stage).toHaveAttribute("data-motion", "paused");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(stage).toHaveAttribute("data-motion", "running");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Context loss & restore
  await page.evaluate(() => {
    const c = document.querySelector(".nuclear-mca-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextlost", { bubbles: true, cancelable: true }));
  });
  await expect(stage).toHaveAttribute("data-motion", "context-lost");
  await page.evaluate(() => {
    const c = document.querySelector(".nuclear-mca-hero-canvas");
    c?.dispatchEvent(new Event("webglcontextrestored", { bubbles: true, cancelable: false }));
  });
  await expect(stage).toHaveAttribute("data-motion", "running");

  // Resize does not duplicate canvas
  await page.setViewportSize({ width: 899, height: 900 });
  await page.setViewportSize({ width: 900, height: 900 });
  await expect(canvas).toHaveCount(1);

  // Idempotent disposal
  const disposed = await page.evaluate(() => {
    const s = document.querySelector(".course-hero-stage");
    const sim = s?.__nuclearMcaSim;
    sim.dispose();
    sim.dispose();
    return {
      state: sim.getState(),
      canvasCount: document.querySelectorAll(".nuclear-mca-hero-canvas").length,
      hasHook: Boolean(s?.__nuclearMcaSim),
    };
  });
  expect(disposed.state).toBe("disposed");
  expect(disposed.canvasCount).toBe(0);
  expect(disposed.hasHook).toBe(false);
  expect(consoleErrors).toEqual([]);
});

test("E04-E05: prefers-reduced-motion renders static endpoint (N=512) without RAF loop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");

  const stage = page.locator(".course-hero-stage");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();

  const stateInfo = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__nuclearMcaSim;
    return {
      state: sim?.getState(),
      sample: sim?.getSample(),
    };
  });
  expect(stateInfo.state).toBe("static");
  expect(stateInfo.sample.totalCount).toBe(512);
  expect(stateInfo.sample.statusLabel).toBe("HOLD");
});

test("E11-E12: forced WebGL failure removes canvas and reveals accessible fallback SVG", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (type.includes("webgl")) return null;
      return null;
    };
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=lab-nuclear-physics");

  const stage = page.locator(".course-hero-stage");
  const fallback = page.locator(".course-static-fallback");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(fallback).toBeVisible();
  await expect(page.locator(".nuclear-mca-hero-canvas")).toHaveCount(0);
  await expect(page.locator("#course-catalog-items .resource")).toHaveCount(1);
});
