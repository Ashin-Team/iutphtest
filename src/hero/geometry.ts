import * as THREE from "three";
import { type FinState } from "./field";

export function createTaperedFinGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.018, 0.075, 0.82, 4, 1);
  geometry.computeVertexNormals();
  return geometry;
}

export function generateShellInstances(isMobile: boolean): FinState[] {
  const fins: FinState[] = [];
  const planes = isMobile ? 3 : 4;
  const samples = isMobile ? 16 : 20;
  const shells = [2.7, 3.8, 4.9];
  const poleAngle = 0.36;

  shells.forEach((radius, shellIndex) => {
    for (let plane = 0; plane < planes; plane++) {
      const azimuth = (plane / planes + shellIndex * 0.025) * Math.PI * 2;
      for (let i = 0; i < samples; i++) {
        const theta = poleAngle + (Math.PI - poleAngle * 2) * i / (samples - 1);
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
          currentPos: basePos.clone().multiplyScalar(0.25),
          velocity: new THREE.Vector3(),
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
