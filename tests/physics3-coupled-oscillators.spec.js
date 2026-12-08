import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// ============================================================================
// Group A: Pure Analytical Physics Model (A01 – A16) — Single @smoke Test
// ============================================================================

test("A01-A16: coupled oscillators pure analytical SI model, normal modes, EOM residual, energy conservation, recurrence, and edge guards @smoke", async ({
  page,
}) => {
  await page.goto("/library.html?course=physics-3");

  const audit = await page.evaluate(async () => {
    const {
      PHYSICS3_OSCILLATOR_CONSTANTS,
      PHYSICS3_OSCILLATOR_ANCHORS,
      calculateCoupledModeFrequencies,
      normalizeDisplayTimeSeconds,
      sampleCoupledOscillators,
      sampleCoupledOscillatorsWithInitialState,
      getSpringEndpoints,
    } = await import("/src/courseVisuals/physics3CoupledOscillators.ts");

    const c = PHYSICS3_OSCILLATOR_CONSTANTS;
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    // A01 & A02: Parameters, normal-mode frequencies, and display scaling
    const freqs = calculateCoupledModeFrequencies(
      c.massKg,
      c.endSpringStiffnessNPerM,
      c.couplingSpringStiffnessNPerM,
    );
    const paramsValid =
      c.massKg === 0.5 &&
      c.endSpringStiffnessNPerM === 18 &&
      c.couplingSpringStiffnessNPerM === 7 &&
      c.initialAmplitudeM === 0.072 &&
      c.sceneUnitsPerMetre === 5.0 &&
      c.physicalSecondsPerDisplaySecond === 0.25 &&
      Math.abs(freqs.omegaSymmetricRadPerS - 6.0) < 1e-12 &&
      Math.abs(freqs.omegaAntisymmetricRadPerS - 8.0) < 1e-12 &&
      Math.abs(c.displayLoopDurationS - 4 * Math.PI) < 1e-12 &&
      Math.abs(c.physicalLoopDurationS - Math.PI) < 1e-12 &&
      Math.abs(c.symmetricPeriodDisplayS - (2 * Math.PI) / 6 / 0.25) < 1e-12 &&
      Math.abs(c.antisymmetricPeriodDisplayS - (2 * Math.PI) / 8 / 0.25) < 1e-12;

    // A03: Reference states at t = 0, pi, 2*pi, 3*pi, 4*pi
    const s0 = sampleCoupledOscillators(0);
    const sPi = sampleCoupledOscillators(Math.PI);
    const s2Pi = sampleCoupledOscillators(2 * Math.PI);
    const s3Pi = sampleCoupledOscillators(3 * Math.PI);
    const s4Pi = sampleCoupledOscillators(4 * Math.PI);

    const refStatesValid =
      Math.abs(s0.q1M - 0.072) < 1e-12 &&
      Math.abs(s0.q2M) < 1e-12 &&
      Math.abs(s0.v1MPerS) < 1e-12 &&
      Math.abs(s0.v2MPerS) < 1e-12 &&
      Math.abs(sPi.q1M - 0.036) < 1e-12 &&
      Math.abs(sPi.q2M - -0.036) < 1e-12 &&
      Math.abs(sPi.v1MPerS - 0.216) < 1e-12 &&
      Math.abs(sPi.v2MPerS - 0.216) < 1e-12 &&
      Math.abs(s2Pi.q1M) < 1e-12 &&
      Math.abs(s2Pi.q2M - -0.072) < 1e-12 &&
      Math.abs(s2Pi.v1MPerS) < 1e-12 &&
      Math.abs(s2Pi.v2MPerS) < 1e-12 &&
      Math.abs(s3Pi.q1M - 0.036) < 1e-12 &&
      Math.abs(s3Pi.q2M - -0.036) < 1e-12 &&
      Math.abs(s3Pi.v1MPerS - -0.216) < 1e-12 &&
      Math.abs(s3Pi.v2MPerS - -0.216) < 1e-12 &&
      Math.abs(s4Pi.q1M - s0.q1M) < 1e-12 &&
      Math.abs(s4Pi.q2M - s0.q2M) < 1e-12 &&
      Math.abs(s4Pi.v1MPerS - s0.v1MPerS) < 1e-12 &&
      Math.abs(s4Pi.v2MPerS - s0.v2MPerS) < 1e-12;

    // A04, A06, A07, A08, A09, A15, A16: Dense 256-point phase grid audit
    const N = 256;
    let maxEomResidual = 0;
    let maxEnergyDrift = 0;
    let maxEsDrift = 0;
    let maxEaDrift = 0;
    let maxLocalSumErr = 0;
    let maxBeatIdentityErr = 0;
    let maxEndpointErr = 0;
    let maxSiScaleErr = 0;
    let minLleft = Infinity;
    let maxLleft = -Infinity;
    let minLmid = Infinity;
    let maxLmid = -Infinity;
    let minLright = Infinity;
    let maxLright = -Infinity;
    let maxAbsQ = 0;

    for (let i = 0; i < N; i++) {
      const t = (i / N) * c.displayLoopDurationS;
      const s = sampleCoupledOscillators(t);
      const tau = s.physicalTimeSeconds;

      // EOM residuals: m*a1 = -(k+kc)*q1 + kc*q2, m*a2 = kc*q1 - (k+kc)*q2
      const res1 = Math.abs(c.massKg * s.a1MPerS2 - s.force1N);
      const res2 = Math.abs(c.massKg * s.a2MPerS2 - s.force2N);
      maxEomResidual = Math.max(maxEomResidual, res1, res2);

      // Energy conservation & constant modal energies
      maxEnergyDrift = Math.max(maxEnergyDrift, Math.abs(s.totalEnergyJ - 0.0648));
      maxEsDrift = Math.max(maxEsDrift, Math.abs(s.symmetricModeEnergyJ - 0.023328));
      maxEaDrift = Math.max(maxEaDrift, Math.abs(s.antisymmetricModeEnergyJ - 0.041472));
      maxLocalSumErr = Math.max(
        maxLocalSumErr,
        Math.abs(s.localEnergy1J + s.localEnergy2J - s.totalEnergyJ),
        Math.abs(s.symmetricModeEnergyJ + s.antisymmetricModeEnergyJ - s.totalEnergyJ),
      );

      // Beat identities (A16)
      const beatQ1 = c.initialAmplitudeM * Math.cos(7 * tau) * Math.cos(tau);
      const beatQ2 = c.initialAmplitudeM * Math.sin(7 * tau) * Math.sin(tau);
      maxBeatIdentityErr = Math.max(
        maxBeatIdentityErr,
        Math.abs(s.q1M - beatQ1),
        Math.abs(s.q2M - beatQ2),
      );

      // Spring lengths & endpoints
      const ep = getSpringEndpoints(s);
      maxEndpointErr = Math.max(
        maxEndpointErr,
        Math.abs(ep.left.lengthScene - s.leftSpringLengthScene),
        Math.abs(ep.coupling.lengthScene - s.couplingSpringLengthScene),
        Math.abs(ep.right.lengthScene - s.rightSpringLengthScene),
      );

      minLleft = Math.min(minLleft, s.leftSpringLengthScene);
      maxLleft = Math.max(maxLleft, s.leftSpringLengthScene);
      minLmid = Math.min(minLmid, s.couplingSpringLengthScene);
      maxLmid = Math.max(maxLmid, s.couplingSpringLengthScene);
      minLright = Math.min(minLright, s.rightSpringLengthScene);
      maxLright = Math.max(maxLright, s.rightSpringLengthScene);
      maxAbsQ = Math.max(maxAbsQ, Math.abs(s.q1M), Math.abs(s.q2M));

      // SI vs scene/display conversion check (A15)
      const k1Check = 0.5 * c.massKg * s.v1MPerS * s.v1MPerS;
      const v1SceneExpected = s.v1MPerS * c.sceneUnitsPerMetre * c.physicalSecondsPerDisplaySecond;
      maxSiScaleErr = Math.max(
        maxSiScaleErr,
        Math.abs(s.kinetic1J - k1Check),
        Math.abs(s.v1ScenePerDisplayS - v1SceneExpected),
      );
    }

    // A05: Finite-difference derivatives in physical time (interior + periodic boundary at t=0)
    const dt = 1e-4; // display s
    const dTau = dt * c.physicalSecondsPerDisplaySecond;
    const probeTimes = [0, 1.3, Math.PI, 2 * Math.PI, 8.7, c.displayLoopDurationS - 0.002];
    let maxDerivErrV = 0;
    let maxDerivErrA = 0;
    for (const tp of probeTimes) {
      const sPlus = sampleCoupledOscillators(tp + dt);
      const sMinus = sampleCoupledOscillators(tp - dt);
      const sMid = sampleCoupledOscillators(tp);
      const fdV1 = (sPlus.q1M - sMinus.q1M) / (2 * dTau);
      const fdV2 = (sPlus.q2M - sMinus.q2M) / (2 * dTau);
      const fdA1 = (sPlus.v1MPerS - sMinus.v1MPerS) / (2 * dTau);
      const fdA2 = (sPlus.v2MPerS - sMinus.v2MPerS) / (2 * dTau);
      maxDerivErrV = Math.max(
        maxDerivErrV,
        Math.abs(fdV1 - sMid.v1MPerS),
        Math.abs(fdV2 - sMid.v2MPerS),
      );
      maxDerivErrA = Math.max(
        maxDerivErrA,
        Math.abs(fdA1 - sMid.a1MPerS2),
        Math.abs(fdA2 - sMid.a2MPerS2),
      );
    }

    // A08: Coupling energy at t=0 is positive (not "100% in left mass") and local shares reverse at 2*pi
    const localTransferValid =
      s0.couplingEnergyJ > 0.01 &&
      s0.localEnergy1J < s0.totalEnergyJ &&
      s0.localEnergy1J > s0.localEnergy2J &&
      Math.abs(s2Pi.localEnergy2J - s0.localEnergy1J) < 1e-12 &&
      Math.abs(s2Pi.localEnergy1J - s0.localEnergy2J) < 1e-12;

    // A10 & A11: Continuity at loop boundary & deterministic rewind/negative wrapping
    const eps = 1e-5;
    const sBeforeEnd = sampleCoupledOscillators(c.displayLoopDurationS - eps);
    const sAfterStart = sampleCoupledOscillators(eps);
    const boundaryContinuous =
      Math.abs(sBeforeEnd.q1M - sAfterStart.q1M) < 1e-8 &&
      Math.abs(sBeforeEnd.q2M - sAfterStart.q2M) < 1e-8 &&
      Math.abs(sBeforeEnd.v1MPerS + sAfterStart.v1MPerS) < 1e-8 && // odd around turning point t=0
      Math.abs(sBeforeEnd.a1MPerS2 - sAfterStart.a1MPerS2) < 1e-6;

    const sNeg = sampleCoupledOscillators(-Math.PI);
    const negWrapValid =
      Math.abs(sNeg.q1M - s3Pi.q1M) < 1e-12 &&
      Math.abs(sNeg.v1MPerS - s3Pi.v1MPerS) < 1e-12 &&
      normalizeDisplayTimeSeconds(NaN) === 0 &&
      normalizeDisplayTimeSeconds(Infinity) === 0 &&
      normalizeDisplayTimeSeconds(-Infinity) === 0;

    // A12: Invalid frequency parameters throw RangeError
    let invalidParamsRejected = true;
    for (const [m, k, kc] of [
      [0, 18, 7],
      [-1, 18, 7],
      [NaN, 18, 7],
      [0.5, 0, 7],
      [0.5, -5, 7],
      [0.5, 18, -0.1],
      [0.5, 18, Infinity],
    ]) {
      try {
        calculateCoupledModeFrequencies(m, k, kc);
        invalidParamsRejected = false;
      } catch (err) {
        if (!(err instanceof RangeError)) invalidParamsRejected = false;
      }
    }

    // A13: kc = 0 limit (degenerate frequencies, q2 remains 0, no energy transfer)
    const kcZeroFreqs = calculateCoupledModeFrequencies(0.5, 18, 0);
    const kcZeroSample = sampleCoupledOscillatorsWithInitialState(2.5, {
      couplingSpringStiffnessNPerM: 0,
      wrapToDefaultLoop: false,
    });
    const kcZeroValid =
      Math.abs(kcZeroFreqs.omegaSymmetricRadPerS - kcZeroFreqs.omegaAntisymmetricRadPerS) < 1e-12 &&
      Math.abs(kcZeroSample.q2M) < 1e-12 &&
      Math.abs(kcZeroSample.v2MPerS) < 1e-12;

    // A14: Pure in-phase (Lmid constant) and pure antiphase (Lmid extension = -10*q1M)
    const inPhase = sampleCoupledOscillatorsWithInitialState(1.9, {
      initialQ1M: c.initialAmplitudeM,
      initialQ2M: c.initialAmplitudeM,
    });
    const antiPhase = sampleCoupledOscillatorsWithInitialState(1.9, {
      initialQ1M: c.initialAmplitudeM,
      initialQ2M: -c.initialAmplitudeM,
    });
    const pureModesValid =
      Math.abs(inPhase.q1M - inPhase.q2M) < 1e-12 &&
      Math.abs(inPhase.couplingSpringLengthScene - a.couplingSpringRestLengthScene) < 1e-12 &&
      Math.abs(antiPhase.q1M + antiPhase.q2M) < 1e-12 &&
      Math.abs(
        antiPhase.couplingSpringLengthScene -
          a.couplingSpringRestLengthScene -
          -10.0 * antiPhase.q1M,
      ) < 1e-12;

    return {
      paramsValid,
      refStatesValid,
      maxEomResidual,
      maxEnergyDrift,
      maxEsDrift,
      maxEaDrift,
      maxLocalSumErr,
      maxBeatIdentityErr,
      maxEndpointErr,
      maxSiScaleErr,
      maxDerivErrV,
      maxDerivErrA,
      minLleft,
      maxLleft,
      minLmid,
      maxLmid,
      minLright,
      maxLright,
      maxAbsQ,
      localTransferValid,
      boundaryContinuous,
      negWrapValid,
      invalidParamsRejected,
      kcZeroValid,
      pureModesValid,
    };
  });

  expect(audit.paramsValid).toBe(true);
  expect(audit.refStatesValid).toBe(true);
  expect(audit.maxEomResidual).toBeLessThan(1e-11);
  expect(audit.maxEnergyDrift).toBeLessThan(1e-12);
  expect(audit.maxEsDrift).toBeLessThan(1e-12);
  expect(audit.maxEaDrift).toBeLessThan(1e-12);
  expect(audit.maxLocalSumErr).toBeLessThan(1e-12);
  expect(audit.maxBeatIdentityErr).toBeLessThan(1e-12);
  expect(audit.maxEndpointErr).toBeLessThan(1e-12);
  expect(audit.maxSiScaleErr).toBeLessThan(1e-12);
  expect(audit.maxDerivErrV).toBeLessThan(1e-6);
  expect(audit.maxDerivErrA).toBeLessThan(1e-5);
  expect(audit.minLleft).toBeGreaterThanOrEqual(0.92 - 1e-6);
  expect(audit.maxLleft).toBeLessThanOrEqual(1.64 + 1e-6);
  expect(audit.minLmid).toBeGreaterThanOrEqual(0.96 - 1e-6);
  expect(audit.maxLmid).toBeLessThanOrEqual(1.68 + 1e-6);
  expect(audit.minLright).toBeGreaterThanOrEqual(0.92 - 1e-6);
  expect(audit.maxLright).toBeLessThanOrEqual(1.64 + 1e-6);
  expect(audit.maxAbsQ).toBeLessThanOrEqual(0.072 + 1e-12);
  expect(audit.localTransferValid).toBe(true);
  expect(audit.boundaryContinuous).toBe(true);
  expect(audit.negWrapValid).toBe(true);
  expect(audit.invalidParamsRejected).toBe(true);
  expect(audit.kcZeroValid).toBe(true);
  expect(audit.pureModesValid).toBe(true);
});

// ============================================================================
// Group B: Real Transformed 3D Geometry, Contacts, Springs & Negative Controls
// ============================================================================

async function waitSimReady(page) {
  await page.waitForFunction(
    () =>
      document.querySelector(".course-hero-stage")?.getAttribute("data-ready") === "true" &&
      Boolean(document.querySelector(".course-hero-stage")?.__physics3CoupledSim),
  );
}

test("B01-B22: real transformed load-path contacts, identical equal blocks, 6 spring endpoints, constant circular wire, pitch clearance, and valid normals", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  const report = await page.evaluate(async () => {
    const { THREE, PHYSICS3_OSCILLATOR_ANCHORS, sampleCoupledOscillators } = await import(
      "/src/courseVisuals/physics3CoupledOscillators.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    const scene = sim.getScene();
    const a = PHYSICS3_OSCILLATOR_ANCHORS;

    const getBox = (name) => {
      const obj = scene.getObjectByName(name);
      if (!obj) return null;
      obj.updateWorldMatrix(true, true);
      const b = new THREE.Box3().setFromObject(obj);
      return {
        exists: true,
        min: { x: b.min.x, y: b.min.y, z: b.min.z },
        max: { x: b.max.x, y: b.max.y, z: b.max.z },
        size: { x: b.max.x - b.min.x, y: b.max.y - b.min.y, z: b.max.z - b.min.z },
      };
    };

    // B01-B07: Static load-path & equal block dimensions
    sim.setTimeOverride(0);
    const slab = getBox("oscillatorBaseSlab");
    const deck = getBox("oscillatorDeck");
    const feet = [0, 1, 2, 3].map((i) => getBox(`oscillatorFoot_${i}`));
    const railFront = getBox("oscillatorRailFront");
    const railRear = getBox("oscillatorRailRear");
    const leftFoot = getBox("oscillatorLeftSupportFoot");
    const rightFoot = getBox("oscillatorRightSupportFoot");
    const leftUp = getBox("oscillatorLeftSupport");
    const rightUp = getBox("oscillatorRightSupport");
    const seatWL = getBox("oscillatorSeatWallL");
    const seatWR = getBox("oscillatorSeatWallR");
    const m1Body = getBox("oscillatorMass1Body");
    const m2Body = getBox("oscillatorMass2Body");

    const allStaticFinite = [
      slab,
      deck,
      ...feet,
      railFront,
      railRear,
      leftFoot,
      rightFoot,
      leftUp,
      rightUp,
      seatWL,
      seatWR,
      m1Body,
      m2Body,
    ].every(
      (b) =>
        b &&
        Number.isFinite(b.min.x) &&
        Number.isFinite(b.min.y) &&
        Number.isFinite(b.min.z) &&
        b.size.x > 0 &&
        b.size.y > 0 &&
        b.size.z > 0,
    );

    const feetGroundedAndUnderPlinth = feet.every(
      (f) =>
        Math.abs(f.min.y - a.floorY) < 0.002 &&
        Math.abs(f.max.y - slab.min.y) < 0.002 &&
        f.min.x > slab.min.x &&
        f.max.x < slab.max.x &&
        f.min.z > slab.min.z &&
        f.max.z < slab.max.z,
    );

    const deckContactsSlab = Math.abs(deck.min.y - slab.max.y) < 0.002;
    const railsContactDeck =
      Math.abs(railFront.min.y - deck.max.y) < 0.002 &&
      Math.abs(railRear.min.y - deck.max.y) < 0.002 &&
      railFront.min.x > deck.min.x &&
      railFront.max.x < deck.max.x;

    const supportsSeatedOnDeck =
      Math.abs(leftFoot.min.y - deck.max.y) < 0.002 &&
      Math.abs(rightFoot.min.y - deck.max.y) < 0.002 &&
      leftFoot.min.x >= slab.min.x - 1e-3 &&
      rightFoot.max.x <= slab.max.x + 1e-3 &&
      Math.abs(leftUp.min.y - leftFoot.max.y) < 0.002 &&
      Math.abs(rightUp.min.y - rightFoot.max.y) < 0.002 &&
      seatWL.min.x <= leftUp.max.x &&
      seatWR.max.x >= rightUp.min.x;

    const massesEqualSize =
      Math.abs(m1Body.size.x - m2Body.size.x) < 1e-4 &&
      Math.abs(m1Body.size.y - m2Body.size.y) < 1e-4 &&
      Math.abs(m1Body.size.z - m2Body.size.z) < 1e-4 &&
      Math.abs(m1Body.size.y - a.blockHeightY) < 1e-3;

    // Verify zero mass accent stripes / emissive inlays and identical non-emissive shared material
    const m1BodyObj = scene.getObjectByName("oscillatorMass1Body");
    const m2BodyObj = scene.getObjectByName("oscillatorMass2Body");
    const m1GroupObj = scene.getObjectByName("oscillatorMass1Group");
    const m2GroupObj = scene.getObjectByName("oscillatorMass2Group");
    const noMassStripesOrEmission = (() => {
      const forbidden = [
        "oscillatorMass1Accent",
        "oscillatorMass2Accent",
        "oscillatorMass1TopAccent",
        "oscillatorMass2TopAccent",
      ];
      if (forbidden.some((n) => Boolean(scene.getObjectByName(n)))) return false;
      if (!m1BodyObj || !m2BodyObj || !m1GroupObj || !m2GroupObj) return false;
      if (m1BodyObj.geometry !== m2BodyObj.geometry || m1BodyObj.material !== m2BodyObj.material) {
        return false;
      }
      let clean = true;
      for (const grp of [m1GroupObj, m2GroupObj]) {
        grp.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mat = obj.material;
            if (mat && mat.emissive && mat.emissive.getHex() !== 0x000000 && (mat.emissiveIntensity ?? 1) > 0) {
              clean = false;
            }
          }
        });
      }
      return clean;
    })();

    // Verify intentional seat overlaps (wall seats embed 0.02 into upright; mass seats embed 0.01 into body)
    const seat1L = getBox("oscillatorSeat1L");
    const seat1R = getBox("oscillatorSeat1R");
    const seat2L = getBox("oscillatorSeat2L");
    const seat2R = getBox("oscillatorSeat2R");
    const intentionalSeatOverlapsValid =
      Math.abs(seatWL.min.x - (leftUp.max.x - 0.02)) < 0.002 &&
      Math.abs(seatWL.max.x - a.wallLeftSeatX) < 0.002 &&
      Math.abs(seatWR.max.x - (rightUp.min.x + 0.02)) < 0.002 &&
      Math.abs(seatWR.min.x - a.wallRightSeatX) < 0.002 &&
      Math.abs(seat1L.max.x - (m1Body.min.x + 0.01)) < 0.002 &&
      Math.abs(seat1R.min.x - (m1Body.max.x - 0.01)) < 0.002 &&
      Math.abs(seat2L.max.x - (m2Body.min.x + 0.01)) < 0.002 &&
      Math.abs(seat2R.min.x - (m2Body.max.x - 0.01)) < 0.002;

    // Track spring mesh/geometry identity across phases (B16)
    const springLObj = scene.getObjectByName("oscillatorSpringLeft");
    const springCObj = scene.getObjectByName("oscillatorSpringCoupling");
    const springRObj = scene.getObjectByName("oscillatorSpringRight");
    const initIds = {
      lMesh: springLObj.uuid,
      lGeo: springLObj.geometry.uuid,
      cMesh: springCObj.uuid,
      cGeo: springCObj.geometry.uuid,
      rMesh: springRObj.uuid,
      rGeo: springRObj.geometry.uuid,
    };

    // B08-B21 across multiple phases including compression (0) and extension (pi/2)
    const phases = [0, Math.PI * 0.5, Math.PI, 2 * Math.PI, 3 * Math.PI];
    let maxEndpointGap = 0;
    let maxLengthErr = 0;
    let minClearanceAll = Infinity;
    let maxWireRadiusErr = 0;
    let allContactsOk = true;
    let minBodyGap = Infinity;
    let springClearsCarriageAndDeck = true;
    let noBelowFloorVertex = true;

    for (const t of phases) {
      sim.setTimeOverride(t);
      const mech = sim.getMechanicalDiagnostics();
      const s = sampleCoupledOscillators(t);

      maxEndpointGap = Math.max(maxEndpointGap, mech.endpointGaps.maxGap);
      maxLengthErr = Math.max(
        maxLengthErr,
        Math.abs(mech.springs.left.lengthScene - s.leftSpringLengthScene),
        Math.abs(mech.springs.coupling.lengthScene - s.couplingSpringLengthScene),
        Math.abs(mech.springs.right.lengthScene - s.rightSpringLengthScene),
      );

      for (const sp of [mech.springs.left, mech.springs.coupling, mech.springs.right]) {
        minClearanceAll = Math.min(minClearanceAll, sp.minNonAdjacentClearanceScene);
        maxWireRadiusErr = Math.max(
          maxWireRadiusErr,
          Math.abs(sp.measuredWireRadiusMin - a.wireRadius),
          Math.abs(sp.measuredWireRadiusMax - a.wireRadius),
        );
        if (sp.turns !== 10) allContactsOk = false;
      }

      if (
        !mech.carriageRailContacts.mass1OnRailX ||
        !mech.carriageRailContacts.mass2OnRailX ||
        !mech.carriageRailContacts.mass1RailOverlapZ ||
        !mech.carriageRailContacts.mass2RailOverlapZ ||
        mech.carriageRailContacts.mass1PadGapY > 0.002 ||
        mech.carriageRailContacts.mass2PadGapY > 0.002
      ) {
        allContactsOk = false;
      }

      const b1 = getBox("oscillatorMass1Body");
      const b2 = getBox("oscillatorMass2Body");
      const c1 = getBox("oscillatorMass1Carriage");
      const c2 = getBox("oscillatorMass2Carriage");
      const spC = getBox("oscillatorSpringCoupling");
      if (Math.abs(b1.min.y - c1.max.y) > 0.002 || Math.abs(b2.min.y - c2.max.y) > 0.002) {
        allContactsOk = false;
      }
      minBodyGap = Math.min(minBodyGap, b2.min.x - b1.max.x);
      if (spC.min.y <= c1.max.y + 0.05 || spC.max.y >= leftUp.max.y - 0.05) {
        springClearsCarriageAndDeck = false;
      }
      if (slab.min.y < 0 || b1.min.y < 0 || spC.min.y < 0) {
        noBelowFloorVertex = false;
      }
    }

    const identityPreserved =
      scene.getObjectByName("oscillatorSpringLeft").uuid === initIds.lMesh &&
      scene.getObjectByName("oscillatorSpringLeft").geometry.uuid === initIds.lGeo &&
      scene.getObjectByName("oscillatorSpringCoupling").uuid === initIds.cMesh &&
      scene.getObjectByName("oscillatorSpringCoupling").geometry.uuid === initIds.cGeo &&
      scene.getObjectByName("oscillatorSpringRight").uuid === initIds.rMesh &&
      scene.getObjectByName("oscillatorSpringRight").geometry.uuid === initIds.rGeo;

    // B22: Validate all mesh position & normal buffers have zero NaNs and unit-length normals
    let allBuffersValid = true;
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        const pos = obj.geometry.getAttribute("position");
        const norm = obj.geometry.getAttribute("normal");
        if (pos) {
          for (let i = 0; i < pos.count; i++) {
            if (
              !Number.isFinite(pos.getX(i)) ||
              !Number.isFinite(pos.getY(i)) ||
              !Number.isFinite(pos.getZ(i))
            ) {
              allBuffersValid = false;
              break;
            }
          }
        }
        if (norm) {
          for (let i = 0; i < norm.count; i++) {
            const len = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
            if (!Number.isFinite(len) || Math.abs(len - 1.0) > 0.02) {
              allBuffersValid = false;
              break;
            }
          }
        }
      }
    });

    return {
      allStaticFinite,
      feetGroundedAndUnderPlinth,
      deckContactsSlab,
      railsContactDeck,
      supportsSeatedOnDeck,
      massesEqualSize,
      noMassStripesOrEmission,
      intentionalSeatOverlapsValid,
      maxEndpointGap,
      maxLengthErr,
      minClearanceAll,
      maxWireRadiusErr,
      allContactsOk,
      minBodyGap,
      springClearsCarriageAndDeck,
      noBelowFloorVertex,
      identityPreserved,
      allBuffersValid,
    };
  });

  expect(report.allStaticFinite).toBe(true);
  expect(report.feetGroundedAndUnderPlinth).toBe(true);
  expect(report.deckContactsSlab).toBe(true);
  expect(report.railsContactDeck).toBe(true);
  expect(report.supportsSeatedOnDeck).toBe(true);
  expect(report.massesEqualSize).toBe(true);
  expect(report.noMassStripesOrEmission).toBe(true);
  expect(report.intentionalSeatOverlapsValid).toBe(true);
  expect(report.maxEndpointGap).toBeLessThan(0.002);
  expect(report.maxLengthErr).toBeLessThan(0.002);
  expect(report.minClearanceAll).toBeGreaterThan(0.015);
  expect(report.maxWireRadiusErr).toBeLessThan(0.0005);
  expect(report.allContactsOk).toBe(true);
  expect(report.minBodyGap).toBeGreaterThan(0.5);
  expect(report.springClearsCarriageAndDeck).toBe(true);
  expect(report.noBelowFloorVertex).toBe(true);
  expect(report.identityPreserved).toBe(true);
  expect(report.allBuffersValid).toBe(true);
});

test("B23-B24: negative controls verify diagnostics detect broken spring seat and off-rail carriage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  const neg = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    const scene = sim.getScene();
    sim.setTimeOverride(0);

    // Baseline clean
    const baseMech = sim.getMechanicalDiagnostics();

    // B23: Deliberately offset seat1L and verify endpoint gap diagnostic detects failure
    const seat1L = scene.getObjectByName("oscillatorSeat1L");
    const origSeatX = seat1L.position.x;
    seat1L.position.x += 0.15;
    const brokenSeatMech = sim.getMechanicalDiagnostics();
    seat1L.position.x = origSeatX;
    const restoredSeatMech = sim.getMechanicalDiagnostics();

    // B24: Deliberately displace mass1Group off rail (Y unchanged) and verify contact check fails
    const m1Group = scene.getObjectByName("oscillatorMass1Group");
    const origM1X = m1Group.position.x;
    m1Group.position.x = -3.1;
    const offRailMech = sim.getMechanicalDiagnostics();
    m1Group.position.x = origM1X;
    const restoredRailMech = sim.getMechanicalDiagnostics();

    return {
      baseMaxGap: baseMech.endpointGaps.maxGap,
      brokenSeatMaxGap: brokenSeatMech.endpointGaps.maxGap,
      restoredSeatMaxGap: restoredSeatMech.endpointGaps.maxGap,
      baseOnRail: baseMech.carriageRailContacts.mass1OnRailX,
      offRailDetected: offRailMech.carriageRailContacts.mass1OnRailX,
      restoredOnRail: restoredRailMech.carriageRailContacts.mass1OnRailX,
    };
  });

  expect(neg.baseMaxGap).toBeLessThan(0.002);
  expect(neg.brokenSeatMaxGap).toBeGreaterThan(0.14);
  expect(neg.restoredSeatMaxGap).toBeLessThan(0.002);
  expect(neg.baseOnRail).toBe(true);
  expect(neg.offRailDetected).toBe(false);
  expect(neg.restoredOnRail).toBe(true);
});

test("B26: all six spring seats taper narrower toward their spring contact plane in world vertex slices (with inverted-taper negative control)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  const taperAudit = await page.evaluate(async () => {
    const { THREE, PHYSICS3_OSCILLATOR_ANCHORS } = await import(
      "/src/courseVisuals/physics3CoupledOscillators.ts"
    );
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    const scene = sim.getScene();
    const a = PHYSICS3_OSCILLATOR_ANCHORS;
    sim.setTimeOverride(0);

    const seats = [
      { name: "oscillatorSeatWallL", springDir: 1 },
      { name: "oscillatorSeat1L", springDir: -1 },
      { name: "oscillatorSeat1R", springDir: 1 },
      { name: "oscillatorSeat2L", springDir: -1 },
      { name: "oscillatorSeat2R", springDir: 1 },
      { name: "oscillatorSeatWallR", springDir: -1 },
    ];

    const measureSeatTaper = (seatName, springDir) => {
      const mesh = scene.getObjectByName(seatName);
      mesh.updateWorldMatrix(true, false);
      const pos = mesh.geometry.getAttribute("position");
      const v = new THREE.Vector3();

      let minX = Infinity;
      let maxX = -Infinity;
      const worldVerts = [];
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        worldVerts.push({ x: v.x, y: v.y, z: v.z });
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
      }

      const springFaceX = springDir === 1 ? maxX : minX;
      const mountFaceX = springDir === 1 ? minX : maxX;

      const avgOuterRadiusAtSlice = (targetX) => {
        let maxR = 0;
        let count = 0;
        for (const p of worldVerts) {
          if (Math.abs(p.x - targetX) < 0.002) {
            const r = Math.hypot(p.y - a.springAxisY, p.z - a.springAxisZ);
            if (r > 0.005) {
              maxR = Math.max(maxR, r);
              count += 1;
            }
          }
        }
        return { maxR, count };
      };

      const springSlice = avgOuterRadiusAtSlice(springFaceX);
      const mountSlice = avgOuterRadiusAtSlice(mountFaceX);
      return {
        seatName,
        springFaceX,
        mountFaceX,
        springRadius: springSlice.maxR,
        mountRadius: mountSlice.maxR,
        springCount: springSlice.count,
        mountCount: mountSlice.count,
        narrowerTowardSpring: springSlice.maxR > 0 && mountSlice.maxR > springSlice.maxR + 0.015,
      };
    };

    const baseline = seats.map((s) => measureSeatTaper(s.name, s.springDir));

    // Negative control: invert oscillatorSeat1L orientation in try/finally and confirm detection
    const seat1L = scene.getObjectByName("oscillatorSeat1L");
    const origRotY = seat1L.rotation.y;
    let invertedCheck;
    let restoredCheck;
    try {
      seat1L.rotation.y = Math.PI;
      invertedCheck = measureSeatTaper("oscillatorSeat1L", -1);
    } finally {
      seat1L.rotation.y = origRotY;
      restoredCheck = measureSeatTaper("oscillatorSeat1L", -1);
    }

    return { baseline, invertedCheck, restoredCheck };
  });

  for (const s of taperAudit.baseline) {
    expect(s.springCount, `${s.seatName} spring slice verts`).toBeGreaterThan(10);
    expect(s.mountCount, `${s.seatName} mount slice verts`).toBeGreaterThan(10);
    expect(s.narrowerTowardSpring, `${s.seatName} tapers narrower toward spring`).toBe(true);
  }
  expect(taperAudit.invertedCheck.narrowerTowardSpring).toBe(false);
  expect(taperAudit.restoredCheck.narrowerTowardSpring).toBe(true);
});

test("B25: debug multi-angle views (three-quarter, side, top, rear) render cleanly and restore front view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  const debugDir = path.resolve(process.cwd(), ".local", "visual-qa");
  fs.mkdirSync(debugDir, { recursive: true });
  const stage = page.locator(".course-hero-stage");

  for (const view of ["three-quarter", "side", "top", "rear"]) {
    await page.evaluate((v) => {
      const sim = document.querySelector(".course-hero-stage")?.__physics3CoupledSim;
      sim?.setTimeOverride(0);
      sim?.setDebugCameraView(v);
    }, view);
    await page.waitForTimeout(120);
    await stage.screenshot({ path: path.join(debugDir, `physics3-coupled-debug-${view}.png`) });
  }

  // Restore production front view and confirm exact yaw=0
  const restored = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__physics3CoupledSim;
    sim?.setDebugCameraView("front");
    return sim?.getFramingDiagnostics();
  });
  expect(restored.isFullyContained).toBe(true);
  expect(Math.abs(restored.cameraRotation.y)).toBeLessThan(1e-5);
  expect(Math.abs(restored.cameraRotation.z)).toBeLessThan(1e-5);
});

// ============================================================================
// Group C: Temporal Rendering, Pointer Immunity, Resource Stability
// ============================================================================

test("C01-C13: temporal rendering matches analytic positions/velocities, loop continuity, pointer immunity, stable camera & GPU counts", async ({
  page,
}) => {
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  // Move pointer across stage to test pointer immunity (C09)
  const initialCam = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage")?.__physics3CoupledSim;
    const f = sim.getFramingDiagnostics();
    return { pos: f.cameraPosition, rot: f.cameraRotation, frustum: f.cameraFrustum };
  });

  await page.mouse.move(100, 200);
  await page.mouse.move(400, 350);
  await page.mouse.move(250, 180);
  await page.waitForTimeout(100);

  const audit = await page.evaluate(async () => {
    const { PHYSICS3_OSCILLATOR_CONSTANTS, sampleCoupledOscillators } = await import(
      "/src/courseVisuals/physics3CoupledOscillators.ts"
    );
    const sim = document.querySelector(".course-hero-stage").__physics3CoupledSim;
    const scene = sim.getScene();
    const m1 = scene.getObjectByName("oscillatorMass1Group");
    const m2 = scene.getObjectByName("oscillatorMass2Group");
    const root = scene.getObjectByName("oscillatorRootGroup");
    const T = PHYSICS3_OSCILLATOR_CONSTANTS.displayLoopDurationS;

    // Check pointer didn't move root or camera
    const afterPointerCam = sim.getFramingDiagnostics();
    const rootUntouched =
      root.position.x === 0 &&
      root.position.y === 0 &&
      root.position.z === 0 &&
      root.rotation.x === 0 &&
      root.rotation.y === 0 &&
      root.rotation.z === 0;

    // C01-C02, C06-C07: Check reference phases & amplitude transfer
    const refTimes = [0, Math.PI * 0.5, Math.PI, 2 * Math.PI, 3 * Math.PI];
    let maxPosErr = 0;
    let maxYzRotDrift = 0;
    const lengthsL = [];
    const lengthsC = [];
    const lengthsR = [];

    const statsBefore = sim.getDiagnosticsStats();

    for (const t of refTimes) {
      sim.setTimeOverride(t);
      const s = sampleCoupledOscillators(t);
      const mech = sim.getMechanicalDiagnostics();
      maxPosErr = Math.max(
        maxPosErr,
        Math.abs(m1.position.x - s.mass1SceneX),
        Math.abs(m2.position.x - s.mass2SceneX),
      );
      maxYzRotDrift = Math.max(
        maxYzRotDrift,
        Math.abs(m1.position.y),
        Math.abs(m1.position.z),
        Math.abs(m2.position.y),
        Math.abs(m2.position.z),
        Math.abs(m1.rotation.x),
        Math.abs(m1.rotation.y),
        Math.abs(m1.rotation.z),
        Math.abs(m2.rotation.x),
        Math.abs(m2.rotation.y),
        Math.abs(m2.rotation.z),
      );
      lengthsL.push(mech.springs.left.lengthScene);
      lengthsC.push(mech.springs.coupling.lengthScene);
      lengthsR.push(mech.springs.right.lengthScene);
    }

    // Visible transfer between t=0 and t=2*pi (C07)
    sim.setTimeOverride(0);
    const x1At0 = m1.position.x;
    const x2At0 = m2.position.x;
    sim.setTimeOverride(2 * Math.PI);
    const x1At2Pi = m1.position.x;
    const x2At2Pi = m2.position.x;

    // C05: Rewind determinism
    sim.setTimeOverride(Math.PI);
    const m1First = m1.position.x;
    const lenCFirst = sim.getMechanicalDiagnostics().springs.coupling.lengthScene;
    sim.setTimeOverride(0);
    sim.setTimeOverride(Math.PI);
    const rewindExact =
      Math.abs(m1.position.x - m1First) < 1e-12 &&
      Math.abs(sim.getMechanicalDiagnostics().springs.coupling.lengthScene - lenCFirst) < 1e-12;

    // C08: Finite-difference velocity from rendered mesh transforms at t = pi
    const h = 1e-3;
    sim.setTimeOverride(Math.PI - h);
    const m1Prev = m1.position.x;
    const m2Prev = m2.position.x;
    sim.setTimeOverride(Math.PI + h);
    const m1Next = m1.position.x;
    const m2Next = m2.position.x;
    const sPi = sampleCoupledOscillators(Math.PI);
    const velRenderErr = Math.max(
      Math.abs((m1Next - m1Prev) / (2 * h) - sPi.v1ScenePerDisplayS),
      Math.abs((m2Next - m2Prev) / (2 * h) - sPi.v2ScenePerDisplayS),
    );

    // C04: Loop wrap continuity
    sim.setTimeOverride(T - 0.005);
    const m1Pre = m1.position.x;
    const m2Pre = m2.position.x;
    sim.setTimeOverride(0.005);
    const wrapJump = Math.max(Math.abs(m1.position.x - m1Pre), Math.abs(m2.position.x - m2Pre));

    // C11: Run 60 synthetic updates across 2+ loops and verify GPU geometry/texture counts do not grow
    for (let k = 0; k < 60; k++) {
      sim.setTimeOverride((k / 20) * T);
    }
    const statsAfter = sim.getDiagnosticsStats();
    const camAfter = sim.getFramingDiagnostics();

    // C12: In manual override, wait briefly and verify renderCount does not spin
    const countBeforeWait = sim.getDiagnosticsStats().renderCount;
    await new Promise((r) => setTimeout(r, 150));
    const countAfterWait = sim.getDiagnosticsStats().renderCount;

    return {
      rootUntouched,
      afterPointerCam: {
        pos: afterPointerCam.cameraPosition,
        rot: afterPointerCam.cameraRotation,
        frustum: afterPointerCam.cameraFrustum,
      },
      camAfter: {
        pos: camAfter.cameraPosition,
        rot: camAfter.cameraRotation,
        frustum: camAfter.cameraFrustum,
      },
      maxPosErr,
      maxYzRotDrift,
      allThreeVary:
        Math.max(...lengthsL) - Math.min(...lengthsL) > 0.3 &&
        Math.max(...lengthsC) - Math.min(...lengthsC) > 0.3 &&
        Math.max(...lengthsR) - Math.min(...lengthsR) > 0.3,
      transferObserved: Math.abs(x1At0 - x1At2Pi) > 0.3 && Math.abs(x2At0 - x2At2Pi) > 0.3,
      rewindExact,
      velRenderErr,
      wrapJump,
      geometriesStable: statsBefore.rendererGeometries === statsAfter.rendererGeometries,
      texturesStable: statsBefore.rendererTextures === statsAfter.rendererTextures,
      noSpinInOverride: countAfterWait === countBeforeWait,
    };
  });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(audit.rootUntouched).toBe(true);
  expect(audit.afterPointerCam).toEqual(initialCam);
  expect(audit.camAfter).toEqual(initialCam);
  expect(audit.maxPosErr).toBeLessThan(1e-10);
  expect(audit.maxYzRotDrift).toBeLessThan(1e-12);
  expect(audit.allThreeVary).toBe(true);
  expect(audit.transferObserved).toBe(true);
  expect(audit.rewindExact).toBe(true);
  expect(audit.velRenderErr).toBeLessThan(1e-3);
  expect(audit.wrapJump).toBeLessThan(0.01);
  expect(audit.geometriesStable).toBe(true);
  expect(audit.texturesStable).toBe(true);
  expect(audit.noSpinInOverride).toBe(true);
});

// ============================================================================
// Group D: Responsive 22-Viewport Matrix + Landscape + Route Isolation
// ============================================================================

const VIEWPORT_MATRIX = [
  [320, 568],
  [320, 640],
  [360, 640],
  [360, 800],
  [375, 667],
  [390, 844],
  [414, 896],
  [430, 932],
  [480, 800],
  [600, 900],
  [699, 900],
  [700, 900],
  [768, 1024],
  [820, 1180],
  [899, 900],
  [900, 900],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [844, 390], // Landscape mobile
];

test("D01-D11: 22-viewport + landscape responsive framing, mobile absolute overlay behind copy, CTA hit-testing, and zero overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  // D01-D02: Course metadata & canvas presence
  await expect(page.locator(".course-hero h1")).toHaveText("فیزیک پایه ۳");
  await expect(page.locator(".course-hero .badge")).toContainText("درس نظری");
  await expect(page.locator(".resource")).toHaveCount(1);
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toHaveCount(1);

  for (const [width, height] of VIEWPORT_MATRIX) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(80);

    const check = await page.evaluate(() => {
      const stage = document.querySelector(".course-hero-stage");
      const copy = document.querySelector(".course-hero-copy");
      const inner = document.querySelector(".course-hero-inner");
      const canvas = document.querySelector(".physics3-coupled-oscillators-hero-canvas");
      const cta = document.querySelector(".course-hero-actions a.primary");
      const sim = stage.__physics3CoupledSim;

      const stageStyle = getComputedStyle(stage);
      const copyStyle = getComputedStyle(copy);
      const canvasStyle = getComputedStyle(canvas);
      const stageRect = stage.getBoundingClientRect();
      const copyRect = copy.getBoundingClientRect();
      const innerRect = inner.getBoundingClientRect();
      const ctaRect = cta.getBoundingClientRect();

      const hitEl = document.elementFromPoint(
        ctaRect.left + ctaRect.width * 0.5,
        ctaRect.top + ctaRect.height * 0.5,
      );
      const ctaClickable = Boolean(hitEl && (hitEl === cta || cta.contains(hitEl)));

      // Check full swept framing at t=0 and t=2*pi
      sim.setTimeOverride(0);
      const f0 = sim.getFramingDiagnostics();
      sim.setTimeOverride(2 * Math.PI);
      const f2 = sim.getFramingDiagnostics();

      const hasHorizontalOverflow =
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;

      const copyOverlapsStage =
        copyRect.left < stageRect.right &&
        copyRect.right > stageRect.left &&
        copyRect.top < stageRect.bottom &&
        copyRect.bottom > stageRect.top;

      return {
        isMobileOverlay: window.innerWidth <= 899,
        stagePos: stageStyle.position,
        stageZ: Number(stageStyle.zIndex) || 0,
        copyZ: Number(copyStyle.zIndex) || 0,
        stagePointerEvents: stageStyle.pointerEvents,
        canvasPointerEvents: canvasStyle.pointerEvents,
        stageMatchesInner:
          Math.abs(stageRect.top - innerRect.top) < 2 &&
          Math.abs(stageRect.bottom - innerRect.bottom) < 2 &&
          Math.abs(stageRect.left - innerRect.left) < 2 &&
          Math.abs(stageRect.right - innerRect.right) < 2,
        desktopStageLeftOfCopy: stageRect.right <= copyRect.left + 8,
        copyOverlapsStage,
        ctaClickable,
        ctaHeight: ctaRect.height,
        hasHorizontalOverflow,
        contained0: f0.isFullyContained,
        contained2: f2.isFullyContained,
        feetInBounds:
          f0.landmarks.footFrontLeft.ndcY >= -1.0 &&
          f0.landmarks.footFrontRight.ndcY >= -1.0 &&
          f0.landmarks.footFrontLeft.inFront &&
          f0.landmarks.footFrontRight.inFront,
        occX: f0.horizontalOccupancy,
      };
    });

    expect(check.hasHorizontalOverflow, `overflow at ${width}x${height}`).toBe(false);
    expect(check.stagePointerEvents, `stage pointer-events at ${width}x${height}`).toBe("none");
    expect(check.canvasPointerEvents, `canvas pointer-events at ${width}x${height}`).toBe("none");
    expect(check.ctaClickable, `CTA clickable at ${width}x${height}`).toBe(true);
    expect(check.ctaHeight, `CTA 44px touch target at ${width}x${height}`).toBeGreaterThanOrEqual(
      44,
    );
    expect(check.contained0, `swept contained t=0 at ${width}x${height}`).toBe(true);
    expect(check.contained2, `swept contained t=2pi at ${width}x${height}`).toBe(true);
    expect(check.feetInBounds, `feet visible at ${width}x${height}`).toBe(true);
    expect(check.occX, `horizontal occupancy at ${width}x${height}`).toBeGreaterThan(0.55);

    if (check.isMobileOverlay) {
      expect(check.stagePos, `mobile overlay position at ${width}x${height}`).toBe("absolute");
      expect(check.copyZ, `copy z > stage z at ${width}x${height}`).toBeGreaterThan(check.stageZ);
      expect(check.stageMatchesInner, `stage inset:0 at ${width}x${height}`).toBe(true);
      expect(check.copyOverlapsStage, `copy overlaps stage at ${width}x${height}`).toBe(true);
    } else {
      expect(check.desktopStageLeftOfCopy, `desktop RTL visual on left at ${width}x${height}`).toBe(
        true,
      );
    }
  }
});

test("D13-D17: catalog search/CTA work, lab-physics-3 stays thermal expansion, modern-physics mounts twins visual, other scenes isolated", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });

  // Target course search & CTA
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);
  await page.locator("#course-local-search").fill("شیرزاد");
  await expect(page.locator(".resource")).toHaveCount(1);
  await page.locator("#course-local-search").fill("ناموجود_xyz");
  await expect(page.locator(".empty")).toBeVisible();
  await page.locator("#course-reset").click();
  await expect(page.locator(".resource")).toHaveCount(1);

  // D15: lab-physics-3 remains thermal expansion, never coupled oscillators
  await page.goto("/library.html?course=lab-physics-3");
  await expect(page.locator(".thermal-expansion-hero-canvas")).toBeVisible();
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toHaveCount(0);

  // D16: modern-physics mounts its own Twin Paradox scene, never coupled oscillators or Thomson
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".course-hero-stage")).toHaveCount(1);
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toHaveCount(0);
  await expect(page.locator(".modern-physics-thomson-hero-canvas")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(1);

  // D17: other accepted scene does not request physics3CoupledOscillators
  const requests = [];
  page.on("request", (req) => requests.push(req.url()));
  await page.goto("/library.html?course=lab-nuclear-physics");
  await expect(page.locator(".nuclear-mca-hero-canvas")).toBeVisible();
  expect(requests.some((u) => u.includes("physics3CoupledOscillators"))).toBe(false);
});

// ============================================================================
// Group E: Lifecycle, Reduced Motion, Context Loss, Offscreen Pause, Fallback
// ============================================================================

test("E01-E04, E08-E14: accessibility attributes, reduced motion, offscreen & visibility gating, context loss/restore, and idempotent disposal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  // E01-E02
  const canvas = page.locator(".physics3-coupled-oscillators-hero-canvas");
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect(canvas).toHaveAttribute("tabindex", "-1");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "running");

  // E08: Scroll fully offscreen -> pauses RAF
  await page.evaluate(() => {
    document.body.style.minHeight = "2600px";
    window.scrollTo(0, 1800);
  });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "paused",
  );
  const pausedRenderCount1 = await page.evaluate(
    () => document.querySelector(".course-hero-stage").__physics3CoupledSim.getDiagnosticsStats().renderCount,
  );
  await page.waitForTimeout(180);
  const pausedRenderCount2 = await page.evaluate(
    () => document.querySelector(".course-hero-stage").__physics3CoupledSim.getDiagnosticsStats().renderCount,
  );
  expect(pausedRenderCount2).toBe(pausedRenderCount1);

  // E09: Visibilitychange while still offscreen must NOT resume
  await page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(100);
  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "paused");

  // Return onscreen -> resumes running
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "running",
  );

  // E10: Context loss & restore while running
  const ctxRestore = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    const cvs = stage.querySelector("canvas");
    cvs.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    const lostState = sim.getState();
    const lostRunning = sim.getDiagnosticsStats().isRunning;
    cvs.dispatchEvent(new Event("webglcontextrestored"));
    const restoredState = sim.getState();
    return { lostState, lostRunning, restoredState };
  });
  expect(ctxRestore.lostState).toBe("context-lost");
  expect(ctxRestore.lostRunning).toBe(false);
  expect(ctxRestore.restoredState).toBe("running");

  // E04 & E11: Toggle prefers-reduced-motion live -> static, and context restore stays static
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "static",
  );
  const reducedRestore = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    const cvs = stage.querySelector("canvas");
    cvs.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    cvs.dispatchEvent(new Event("webglcontextrestored"));
    return { state: sim.getState(), isRunning: sim.getDiagnosticsStats().isRunning };
  });
  expect(reducedRestore.state).toBe("static");
  expect(reducedRestore.isRunning).toBe(false);

  // Unreduce -> resumes running cleanly
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => document.querySelector(".course-hero-stage")?.getAttribute("data-motion") === "running",
  );

  // E12-E13: Dispose twice safely removes canvas & hook
  const disposeAudit = await page.evaluate(() => {
    const stage = document.querySelector(".course-hero-stage");
    const sim = stage.__physics3CoupledSim;
    sim.dispose();
    sim.dispose(); // idempotent second call
    return {
      state: sim.getState(),
      hookRemoved: !("__physics3CoupledSim" in stage),
      canvasCount: stage.querySelectorAll("canvas").length,
    };
  });
  expect(disposeAudit.state).toBe("disposed");
  expect(disposeAudit.hookRemoved).toBe(true);
  expect(disposeAudit.canvasCount).toBe(0);

  // E14: Rapid navigation between routes leaves no stale canvases
  await page.goto("/library.html?course=physics-3");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await page.goto("/library.html?course=modern-physics");
  await expect(page.locator(".modern-physics-twins-hero-canvas")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("E03: prefers-reduced-motion on initial load renders single static WebGL frame at t=0 without RAF progression", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");
  await waitSimReady(page);

  await expect(page.locator(".course-hero-stage")).toHaveAttribute("data-motion", "static");
  await expect(page.locator(".physics3-coupled-oscillators-hero-canvas")).toBeVisible();

  const before = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__physics3CoupledSim;
    return {
      renderCount: sim.getDiagnosticsStats().renderCount,
      isRunning: sim.getDiagnosticsStats().isRunning,
      t: sim.getSample().displayTimeSeconds,
    };
  });
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => {
    const sim = document.querySelector(".course-hero-stage").__physics3CoupledSim;
    return {
      renderCount: sim.getDiagnosticsStats().renderCount,
      isRunning: sim.getDiagnosticsStats().isRunning,
      t: sim.getSample().displayTimeSeconds,
    };
  });

  expect(before.isRunning).toBe(false);
  expect(after.isRunning).toBe(false);
  expect(before.t).toBe(0);
  expect(after.t).toBe(0);
  expect(after.renderCount).toBe(before.renderCount);
});

test("E05-E06, E15: forced WebGL failure cleans canvas, reveals static SVG fallback, keeps catalog usable, and makes zero external requests", async ({
  page,
}) => {
  const externalRequests = [];
  page.on("request", (req) => {
    const url = req.url();
    if (!url.startsWith("http://127.0.0.1:") && !url.startsWith("data:")) {
      externalRequests.push(url);
    }
  });

  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = function (type) {
      if (typeof type === "string" && type.includes("webgl")) return null;
      return null;
    };
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library.html?course=physics-3");

  const stage = page.locator(".course-hero-stage");
  const fallback = stage.locator(".course-static-fallback");
  await expect(stage).toHaveAttribute("data-ready", "true");
  await expect(stage).toHaveAttribute("data-motion", "static");
  await expect(fallback).toBeVisible();
  await expect(stage.locator("canvas")).toHaveCount(0);
  await expect(page.locator(".resource")).toHaveCount(1);
  expect(externalRequests).toEqual([]);

  // Verify fallback SVG depicts unpowered masses without cyan/violet stripes and connects 3 springs to 6 sockets
  const svgAudit = await page.evaluate(() => {
    const svg = document.querySelector(".course-static-fallback svg");
    if (!svg) return null;
    const html = svg.outerHTML;
    const hasCyanOrViolet = /56d8f5|b4a5ee/i.test(html);
    const paths = Array.from(svg.querySelectorAll("path"));
    const polygons = Array.from(svg.querySelectorAll("polygon"));
    return {
      hasCyanOrViolet,
      springPathCount: paths.length,
      socketPolygonCount: polygons.length,
      leftStartsAtWallL: paths[0]?.getAttribute("d")?.startsWith("M 52 109.3") ?? false,
      leftEndsAtM1L: paths[0]?.getAttribute("d")?.endsWith("186.5 109.3") ?? false,
      midStartsAtM1R: paths[1]?.getAttribute("d")?.startsWith("M 255.4 109.3") ?? false,
      midEndsAtM2L: paths[1]?.getAttribute("d")?.endsWith("334.1 109.3") ?? false,
      rightStartsAtM2R: paths[2]?.getAttribute("d")?.startsWith("M 403 109.3") ?? false,
      rightEndsAtWallR: paths[2]?.getAttribute("d")?.endsWith("508 109.3") ?? false,
    };
  });

  expect(svgAudit).not.toBeNull();
  expect(svgAudit.hasCyanOrViolet).toBe(false);
  expect(svgAudit.springPathCount).toBe(3);
  expect(svgAudit.socketPolygonCount).toBe(6);
  expect(svgAudit.leftStartsAtWallL).toBe(true);
  expect(svgAudit.leftEndsAtM1L).toBe(true);
  expect(svgAudit.midStartsAtM1R).toBe(true);
  expect(svgAudit.midEndsAtM2L).toBe(true);
  expect(svgAudit.rightStartsAtM2R).toBe(true);
  expect(svgAudit.rightEndsAtWallR).toBe(true);
});
