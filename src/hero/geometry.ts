import * as THREE from "three";
import { type FinState } from "./field";

export type HeroCandidate = "A" | "B" | "C";

/**
 * Creates a precision-machined, faceted metallic blade with genuine 3D volume,
 * distinct top ridge keel, sloping flank bevels, and beveled prow/tail.
 */
export function createTaperedFinGeometry(candidate: HeroCandidate = "A"): THREE.BufferGeometry {
  let stations: Array<{ y: number; w: number; top: number; bot: number }>;
  let prowApex: [number, number, number];
  let tailApex: [number, number, number];

  if (candidate === "B") {
    // Candidate B: Diamond crown blade — wider facets, sharp geometric chamfers
    stations = [
      { y: -0.26, w: 0.04, top: 0.025, bot: -0.018 },
      { y: -0.07, w: 0.16, top: 0.075, bot: -0.045 },
      { y:  0.09, w: 0.17, top: 0.080, bot: -0.048 },
      { y:  0.26, w: 0.05, top: 0.028, bot: -0.020 },
    ];
    prowApex = [0, 0.32, 0.01];
    tailApex = [0, -0.32, 0.00];
  } else if (candidate === "C") {
    // Candidate C: Sleek aerodynamic instrument fin — elongated, knife-edge prow
    stations = [
      { y: -0.32, w: 0.025, top: 0.020, bot: -0.012 },
      { y: -0.09, w: 0.12,  top: 0.058, bot: -0.032 },
      { y:  0.11, w: 0.13,  top: 0.062, bot: -0.035 },
      { y:  0.30, w: 0.035, top: 0.022, bot: -0.015 },
    ];
    prowApex = [0, 0.38, 0.005];
    tailApex = [0, -0.36, 0.00];
  } else {
    // Candidate A (Sculptural Dipole): Balanced architectural blade with keel ridge
    stations = [
      { y: -0.28, w: 0.035, top: 0.024, bot: -0.016 },
      { y: -0.08, w: 0.145, top: 0.068, bot: -0.038 },
      { y:  0.10, w: 0.155, top: 0.074, bot: -0.042 },
      { y:  0.28, w: 0.042, top: 0.026, bot: -0.018 },
    ];
    prowApex = [0, 0.34, 0.008];
    tailApex = [0, -0.34, 0.00];
  }

  // Center the Z dimension so rotation has zero eccentric wobble
  const zOffset = -0.015;
  const positions: number[] = [];

  function addTri(p1: number[], p2: number[], p3: number[]): void {
    positions.push(p1[0], p1[1], p1[2] + zOffset);
    positions.push(p2[0], p2[1], p2[2] + zOffset);
    positions.push(p3[0], p3[1], p3[2] + zOffset);
  }

  function addQuad(p1: number[], p2: number[], p3: number[], p4: number[]): void {
    addTri(p1, p2, p3);
    addTri(p1, p3, p4);
  }

  // Construct faceted body between stations
  for (let i = 0; i < stations.length - 1; i++) {
    const s0 = stations[i];
    const s1 = stations[i + 1];
    const t0 = [0, s0.y, s0.top], r0 = [s0.w / 2, s0.y, 0], b0 = [0, s0.y, s0.bot], l0 = [-s0.w / 2, s0.y, 0];
    const t1 = [0, s1.y, s1.top], r1 = [s1.w / 2, s1.y, 0], b1 = [0, s1.y, s1.bot], l1 = [-s1.w / 2, s1.y, 0];

    // Outward facing facets:
    addQuad(t0, t1, r1, r0); // Top-Right (catches key light)
    addQuad(r0, r1, b1, b0); // Bottom-Right (catches fill light)
    addQuad(b0, b1, l1, l0); // Bottom-Left
    addQuad(l0, l1, t1, t0); // Top-Left (catches rim light)
  }

  // Prow cap (front tip)
  const last = stations[stations.length - 1];
  const tL = [0, last.y, last.top], rL = [last.w / 2, last.y, 0], bL = [0, last.y, last.bot], lL = [-last.w / 2, last.y, 0];
  addTri(tL, prowApex, rL);
  addTri(rL, prowApex, bL);
  addTri(bL, prowApex, lL);
  addTri(lL, prowApex, tL);

  // Tail cap (rear tip)
  const first = stations[0];
  const tF = [0, first.y, first.top], rF = [first.w / 2, first.y, 0], bF = [0, first.y, first.bot], lF = [-first.w / 2, first.y, 0];
  addTri(tF, rF, tailApex);
  addTri(rF, bF, tailApex);
  addTri(bF, lF, tailApex);
  addTri(lF, tF, tailApex);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds arc-length lookup table for the dipole meridian curve:
 * r(theta) = sin^2(theta), x = sin^3(theta), y = sin^2(theta) * cos(theta)
 */
function buildArcLengthTable(poleAngle: number, steps = 512): {
  thetaAt: (fraction: number) => number;
} {
  const lengths = [0];
  let previous = new THREE.Vector2();
  for (let i = 0; i <= steps; i++) {
    const theta = poleAngle + (Math.PI - 2 * poleAngle) * (i / steps);
    const sin = Math.sin(theta);
    const point = new THREE.Vector2(sin ** 3, sin ** 2 * Math.cos(theta));
    if (i > 0) lengths.push(lengths[i - 1] + point.distanceTo(previous));
    previous = point;
  }
  const totalLength = lengths[steps];

  return {
    thetaAt: (fraction: number): number => {
      const target = totalLength * Math.max(0, Math.min(1, fraction));
      let step = 1;
      while (step < steps && lengths[step] < target) step++;
      const f = (target - lengths[step - 1]) / (lengths[step] - lengths[step - 1] || 1);
      return poleAngle + (Math.PI - 2 * poleAngle) * (step - 1 + f) / steps;
    },
  };
}

export function generateShellInstances(isMobile: boolean, candidate: HeroCandidate = "A"): FinState[] {
  const fins: FinState[] = [];
  const basisMat = new THREE.Matrix4();
  const bAxis = new THREE.Vector3();
  const tAxis = new THREE.Vector3();
  const nAxis = new THREE.Vector3();

  if (candidate === "B") {
    // =========================================================================
    // CANDIDATE B: Layered Magnetic Crown
    // 5 depth-separated shells, interlaced azimuths, dense volumetric presence
    // =========================================================================
    const shells = [2.4, 3.2, 4.0, 4.9, 5.8];
    const planes = isMobile ? 4 : 6;
    const samples = isMobile ? 8 : 12;

    shells.forEach((radius, shellIndex) => {
      // Shell-dependent polar angle cutoff ensures open central breathing zone
      const poleAngle = 0.68 - shellIndex * 0.025;
      const { thetaAt } = buildArcLengthTable(poleAngle);
      const azimuthOffset = (shellIndex % 2 === 1 ? Math.PI / planes : 0) + 0.35;

      for (let plane = 0; plane < planes; plane++) {
        const azimuth = (plane / planes) * Math.PI * 2 + azimuthOffset;
        for (let i = 0; i < samples; i++) {
          const fraction = samples > 1 ? i / (samples - 1) : 0.5;
          const theta = thetaAt(fraction);
          const sin = Math.sin(theta);
          const cos = Math.cos(theta);
          const r = radius * sin * sin;

          const basePos = new THREE.Vector3(
            r * sin * Math.cos(azimuth),
            r * cos,
            r * sin * Math.sin(azimuth),
          );

          tAxis.set(
            3 * radius * sin * sin * cos * Math.cos(azimuth),
            radius * sin * (2 - 3 * sin * sin),
            3 * radius * sin * sin * cos * Math.sin(azimuth),
          ).normalize();

          bAxis.set(-Math.sin(azimuth), 0, Math.cos(azimuth)).normalize();
          nAxis.crossVectors(bAxis, tAxis).normalize();

          basisMat.makeBasis(bAxis, tAxis, nAxis);
          const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

          const polarTaper = 0.68 + 0.32 * Math.sin(theta);
          const shellScale = 0.78 + (shellIndex / (shells.length - 1)) * 0.34;
          const s = polarTaper * shellScale;

          const id = fins.length;
          fins.push({
            basePos,
            currentPos: basePos.clone(),
            currentQuat: baseQuat.clone(),
            targetQuat: baseQuat.clone(),
            baseQuat: baseQuat.clone(),
            scale: new THREE.Vector3(s, s, s),
            isAccent: id % 17 === 0,
            shellIndex,
            planeIndex: plane,
            sampleIndex: i,
            phase: (shellIndex * 0.4) + (plane * 0.3) + fraction * Math.PI * 2,
          });
        }
      }
    });

    return fins;
  }

  if (candidate === "C") {
    // =========================================================================
    // CANDIDATE C: Kinetic Field Instrument
    // 3 primary shells + 1 inclined secondary orbital ring family
    // =========================================================================
    const shells = [2.6, 3.8, 5.0];
    const planes = isMobile ? 3 : 5;
    const samples = isMobile ? 9 : 13;

    shells.forEach((radius, shellIndex) => {
      const poleAngle = 0.66 - shellIndex * 0.025;
      const { thetaAt } = buildArcLengthTable(poleAngle);

      for (let plane = 0; plane < planes; plane++) {
        const azimuth = (plane / planes + shellIndex * 0.06) * Math.PI * 2 + 0.4;
        for (let i = 0; i < samples; i++) {
          const fraction = samples > 1 ? i / (samples - 1) : 0.5;
          const theta = thetaAt(fraction);
          const sin = Math.sin(theta);
          const cos = Math.cos(theta);
          const r = radius * sin * sin;

          const basePos = new THREE.Vector3(
            r * sin * Math.cos(azimuth),
            r * cos,
            r * sin * Math.sin(azimuth),
          );

          tAxis.set(
            3 * radius * sin * sin * cos * Math.cos(azimuth),
            radius * sin * (2 - 3 * sin * sin),
            3 * radius * sin * sin * cos * Math.sin(azimuth),
          ).normalize();

          bAxis.set(-Math.sin(azimuth), 0, Math.cos(azimuth)).normalize();
          nAxis.crossVectors(bAxis, tAxis).normalize();

          basisMat.makeBasis(bAxis, tAxis, nAxis);
          const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

          const polarTaper = 0.70 + 0.30 * Math.sin(theta);
          const shellScale = 0.82 + shellIndex * 0.14;
          const s = polarTaper * shellScale;

          const id = fins.length;
          fins.push({
            basePos,
            currentPos: basePos.clone(),
            currentQuat: baseQuat.clone(),
            targetQuat: baseQuat.clone(),
            baseQuat: baseQuat.clone(),
            scale: new THREE.Vector3(s, s, s),
            isAccent: id % 19 === 0,
            shellIndex,
            planeIndex: plane,
            sampleIndex: i,
            phase: shellIndex * 0.5 + fraction * Math.PI * 2,
          });
        }
      }
    });

    // Secondary equatorial orbital ring
    const ringRadius = 3.6;
    const ringSamples = isMobile ? 12 : 18;
    const ringInc = THREE.MathUtils.degToRad(26);
    for (let k = 0; k < ringSamples; k++) {
      const angle = (k / ringSamples) * Math.PI * 2;
      const x0 = ringRadius * Math.cos(angle);
      const z0 = ringRadius * Math.sin(angle);
      const pos = new THREE.Vector3(
        x0,
        -z0 * Math.sin(ringInc),
        z0 * Math.cos(ringInc),
      );
      const tan = new THREE.Vector3(
        -ringRadius * Math.sin(angle),
        -ringRadius * Math.cos(angle) * Math.sin(ringInc),
        ringRadius * Math.cos(angle) * Math.cos(ringInc),
      ).normalize();
      const norm = pos.clone().normalize();
      const binorm = new THREE.Vector3().crossVectors(tan, norm).normalize();
      basisMat.makeBasis(binorm, tan, norm);
      const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

      const id = fins.length;
      fins.push({
        basePos: pos,
        currentPos: pos.clone(),
        currentQuat: baseQuat.clone(),
        targetQuat: baseQuat.clone(),
        baseQuat: baseQuat.clone(),
        scale: new THREE.Vector3(0.85, 0.85, 0.85),
        isAccent: k % 6 === 0,
        shellIndex: 99,
        planeIndex: 0,
        sampleIndex: k,
        phase: angle,
      });
    }

    return fins;
  }

  // =========================================================================
  // CANDIDATE A: Sculptural Dipole (Default & Primary Recommended Candidate)
  // 4 shells, progressive helical azimuth twist, flowing organic streamline ribbons,
  // curated polar breathing zone preventing source congestion
  // =========================================================================
  const shells = [2.5, 3.4, 4.4, 5.4];
  const planes = isMobile ? 4 : 6;
  const samples = isMobile ? 9 : 13;

  shells.forEach((radius, shellIndex) => {
    // Shell-dependent cutoff: inner shells terminate further from singularity (r_min >= 1.2)
    // creating a clean negative-space breathing eye through the center of the toroid
    const poleAngle = 0.68 - shellIndex * 0.03;
    const { thetaAt } = buildArcLengthTable(poleAngle);

    // Helical phase progression across shells gives dynamic 3D depth and prevents planar overlap
    const azimuthShift = shellIndex * 0.12 + 0.42;

    for (let plane = 0; plane < planes; plane++) {
      const azimuth = (plane / planes) * Math.PI * 2 + azimuthShift;
      for (let i = 0; i < samples; i++) {
        const fraction = samples > 1 ? i / (samples - 1) : 0.5;
        const theta = thetaAt(fraction);
        const sin = Math.sin(theta);
        const cos = Math.cos(theta);
        const r = radius * sin * sin;

        const basePos = new THREE.Vector3(
          r * sin * Math.cos(azimuth),
          r * cos,
          r * sin * Math.sin(azimuth),
        );

        // Exact physical dipole field streamline tangent
        tAxis.set(
          3 * radius * sin * sin * cos * Math.cos(azimuth),
          radius * sin * (2 - 3 * sin * sin),
          3 * radius * sin * sin * cos * Math.sin(azimuth),
        ).normalize();

        // Stable orthonormal basis: b is azimuthal, n is outward normal
        bAxis.set(-Math.sin(azimuth), 0, Math.cos(azimuth)).normalize();
        nAxis.crossVectors(bAxis, tAxis).normalize();

        basisMat.makeBasis(bAxis, tAxis, nAxis);
        const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

        // Smooth polar tapering so blades enter the magnetic cusps gracefully
        const polarTaper = 0.66 + 0.34 * Math.sin(theta);
        const shellScale = 0.78 + (shellIndex / (shells.length - 1)) * 0.32;
        const s = polarTaper * shellScale;

        const id = fins.length;
        fins.push({
          basePos,
          currentPos: basePos.clone(),
          currentQuat: baseQuat.clone(),
          targetQuat: baseQuat.clone(),
          baseQuat: baseQuat.clone(),
          scale: new THREE.Vector3(s, s, s),
          isAccent: id % 18 === 0,
          shellIndex,
          planeIndex: plane,
          sampleIndex: i,
          phase: shellIndex * 0.45 + plane * 0.25 + fraction * Math.PI * 2,
        });
      }
    }
  });

  return fins;
}
