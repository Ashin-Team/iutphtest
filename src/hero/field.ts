import * as THREE from "three";

export interface FinState {
  basePos: THREE.Vector3;
  currentPos: THREE.Vector3;
  currentQuat: THREE.Quaternion;
  targetQuat: THREE.Quaternion;
  baseQuat: THREE.Quaternion;
  scale: THREE.Vector3;
  isAccent: boolean;
  shellIndex: number;
  planeIndex: number;
  sampleIndex: number;
  phase: number;
}

/** Ideal point-dipole direction, evaluated only outside the source. */
export class DipoleFieldModel {
  public readonly dipoleMoment = new THREE.Vector3(0, 1, 0);
  private readonly tempR = new THREE.Vector3();

  public calculateField(pos: THREE.Vector3, _time: number, outField: THREE.Vector3): void {
    const r = this.tempR.copy(pos);
    const r2 = r.lengthSq();
    if (!Number.isFinite(r2) || r2 < 1e-8) {
      outField.set(0, 1, 0);
      return;
    }
    const invR3 = 1 / (r2 * Math.sqrt(r2));
    const mDotR = this.dipoleMoment.dot(r);
    outField.copy(r).multiplyScalar(3 * mDotR / r2).sub(this.dipoleMoment).multiplyScalar(invR3);
    if (!Number.isFinite(outField.lengthSq()) || outField.lengthSq() < 1e-16) outField.copy(this.dipoleMoment);
    outField.normalize();
  }

  public computeTargetQuaternion(direction: THREE.Vector3, outQuat: THREE.Quaternion): void {
    outQuat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  }
}
