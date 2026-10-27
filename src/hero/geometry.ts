import * as THREE from "three";
import { type FinState } from "./field";

export function createTaperedFinGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.018, 0.065, 0.58, 4, 1);
  geometry.computeVertexNormals();
  return geometry;
}

export function generateShellInstances(isMobile: boolean): FinState[] {
  const fins: FinState[] = [];
  const planes = isMobile ? 3 : 4;
  const samples = isMobile ? 12 : 16;
  const shells = [2.7, 3.8, 4.9];
  const poleAngle = 0.65;
  // Invert an arc-length table of the meridian curve, whose shape is shared
  // by all shells. This avoids the polar bunching caused by uniform theta.
  const steps = 512;
  const lengths = [0];
  let previous = new THREE.Vector2();
  for (let i = 0; i <= steps; i++) {
    const theta = poleAngle + (Math.PI - 2 * poleAngle) * i / steps;
    const sin = Math.sin(theta);
    const point = new THREE.Vector2(sin ** 3, sin ** 2 * Math.cos(theta));
    if (i) lengths.push(lengths[i - 1] + point.distanceTo(previous));
    previous = point;
  }
  const thetaAt = (index: number): number => {
    const target = lengths[steps] * index / (samples - 1);
    let step = 1;
    while (step < steps && lengths[step] < target) step++;
    const fraction = (target - lengths[step - 1]) / (lengths[step] - lengths[step - 1]);
    return poleAngle + (Math.PI - 2 * poleAngle) * (step - 1 + fraction) / steps;
  };

  shells.forEach((radius, shellIndex) => {
    for (let plane = 0; plane < planes; plane++) {
      const azimuth = (plane / planes + shellIndex * 0.025) * Math.PI * 2;
      for (let i = 0; i < samples; i++) {
        const theta = thetaAt(i);
        const sin = Math.sin(theta);
        const cos = Math.cos(theta);
        const r = radius * sin * sin;
        const basePos = new THREE.Vector3(
          r * sin * Math.cos(azimuth),
          r * cos,
          r * sin * Math.sin(azimuth),
        );
        const tangent = new THREE.Vector3(
          3 * radius * sin * sin * cos * Math.cos(azimuth),
          radius * sin * (2 - 3 * sin * sin),
          3 * radius * sin * sin * cos * Math.sin(azimuth),
        ).normalize();
        const currentQuat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0), tangent,
        );
        const id = fins.length;
        const scale = 0.88 + shellIndex * 0.07 + Math.sin((id + 1) * 12.9898) * 0.045;
        fins.push({
          basePos,
          currentPos: basePos.clone(),
          currentQuat,
          targetQuat: currentQuat.clone(),
          scale: new THREE.Vector3(scale, scale, scale),
          isAccent: id % 22 === 0,
        });
      }
    }
  });

  return fins;
}
