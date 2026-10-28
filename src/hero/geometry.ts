import * as THREE from "three";
import { type FinState } from "./field";

export function createTaperedFinGeometry(): THREE.BufferGeometry {
  // A swept, faceted blade: local Y follows the field, with a broad face
  // and a narrow bevel that catches the light from different viewpoints.
  const shape = new THREE.Shape();
  shape.moveTo(-0.045, -0.42);
  shape.lineTo(0.065, -0.38);
  shape.lineTo(0.19, 0.08);
  shape.lineTo(0.09, 0.43);
  shape.lineTo(-0.04, 0.19);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 1, steps: 1 });
  geometry.translate(0, 0, -0.0225);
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
      const azimuth = (plane / planes + shellIndex * 0.055) * Math.PI * 2 + 0.32;
      for (let i = 0; i < samples; i++) {
        // Stagger the ends of adjacent sweeps to open the dense source region.
        if ((i === 0 || i === samples - 1) && (plane + shellIndex) % 2 === 0) continue;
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
        const scale = (shellIndex === 2 ? 1.12 : shellIndex === 1 ? 0.91 : 0.78) * (0.92 + 0.08 * Math.sin((id + 1) * 2.4));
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
