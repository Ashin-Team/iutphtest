import * as THREE from "three";
import { type FinState } from "./field";

export function createTaperedFinGeometry(): THREE.BufferGeometry {
  // Low-poly tapered aerodynamic fin: 5 radial facets, sleek bevel
  const radiusTop = 0.035;
  const radiusBottom = 0.11;
  const height = 1.05;
  const radialSegments = 5;
  const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1);
  geom.computeVertexNormals();
  return geom;
}

export function generateShellInstances(isMobile: boolean): FinState[] {
  const finStates: FinState[] = [];
  const targetCount = isMobile ? 220 : 720;

  // 3 nested elliptical volumetric shells with central void and asymmetric aperture
  const shells = [
    { count: Math.round(targetCount * 0.32), a: 2.2, b: 1.6, c: 2.0, tilt: 0.2, yMin: -1.2, yMax: 1.2 },
    { count: Math.round(targetCount * 0.42), a: 3.5, b: 2.3, c: 3.1, tilt: -0.35, yMin: -1.8, yMax: 1.8 },
    { count: Math.round(targetCount * 0.26), a: 4.8, b: 3.1, c: 4.2, tilt: 0.5, yMin: -2.3, yMax: 2.3 },
  ];

  let id = 0;
  shells.forEach((shell, shellIdx) => {
    for (let i = 0; i < shell.count; i++) {
      // Golden spiral distribution on ellipsoid surface
      const phi = Math.acos(-1 + (2 * i) / shell.count);
      const theta = Math.sqrt(shell.count * Math.PI) * phi;

      // Deliberate asymmetry: omit or thin out a section (-0.5 to 0.4 radians) to leave an open sculptural silhouette
      if (shellIdx === 2 && Math.sin(theta) > 0.65 && Math.cos(phi) > 0.2) {
        continue;
      }

      // Base coordinates on ellipsoid shell
      let x = shell.a * Math.sin(phi) * Math.cos(theta);
      let y = shell.b * Math.cos(phi);
      let z = shell.c * Math.sin(phi) * Math.sin(theta);

      // Apply shell tilt rotation around Z and X
      const cosT = Math.cos(shell.tilt);
      const sinT = Math.sin(shell.tilt);
      const tx = x * cosT - y * sinT;
      const ty = x * sinT + y * cosT;
      x = tx;
      y = ty;

      // Ensure clear central void (no instances within r < 1.0)
      const dist = Math.sqrt(x * x + y * y + z * z);
      if (dist < 1.0) {
        const factor = 1.0 / dist;
        x *= factor;
        y *= factor;
        z *= factor;
      }

      const basePos = new THREE.Vector3(x, y, z);
      // Reveal origin: start slightly contracted near center
      const currentPos = basePos.clone().multiplyScalar(0.25);
      const velocity = new THREE.Vector3(0, 0, 0);

      // Subtle scale variation per shell
      const scaleMultiplier = 0.85 + (shellIdx * 0.12) + (Math.random() * 0.2 - 0.1);
      const scale = new THREE.Vector3(scaleMultiplier, scaleMultiplier, scaleMultiplier);

      // Distribute cyan focal highlights (~7% of instances) and violet accents (~3%)
      const isAccent = (id % 14 === 0);

      finStates.push({
        basePos,
        currentPos,
        velocity,
        currentQuat: new THREE.Quaternion(),
        targetQuat: new THREE.Quaternion(),
        scale,
        shellIndex: shellIdx,
        isAccent,
        phaseOffset: Math.random() * Math.PI * 2,
      });

      id++;
    }
  });

  return finStates;
}
