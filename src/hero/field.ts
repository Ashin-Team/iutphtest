import * as THREE from "three";

export interface FinState {
  basePos: THREE.Vector3;
  currentPos: THREE.Vector3;
  velocity: THREE.Vector3;
  currentQuat: THREE.Quaternion;
  targetQuat: THREE.Quaternion;
  scale: THREE.Vector3;
  isAccent: boolean;
}

export class DipoleFieldModel {
  public dipoleMoment: THREE.Vector3 = new THREE.Vector3(0.15, 1.0, 0.1).normalize();
  public targetDipole: THREE.Vector3 = new THREE.Vector3(0.15, 1.0, 0.1).normalize();
  public pointerWorldPos: THREE.Vector3 = new THREE.Vector3(999, 999, 999);
  public pointerActive: boolean = false;
  public morphProgress: number = 1.0;
  private softeningSq = 0.64;

  private startDipole = this.dipoleMoment.clone();
  private rotation = new THREE.Quaternion();
  private rotationStep = new THREE.Quaternion();
  private identity = new THREE.Quaternion();
  private tempR = new THREE.Vector3();
  private tempB = new THREE.Vector3();
  private tempPtr = new THREE.Vector3();
  private upAxis = new THREE.Vector3(0, 1, 0);

  public toggleDipoleOrientation(): void {
    this.targetDipole.negate();
    this.startDipole.copy(this.dipoleMoment);
    this.rotation.setFromUnitVectors(this.startDipole, this.targetDipole);
    this.morphProgress = 0.0;
  }

  public update(dt: number, time: number): void {
    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1, this.morphProgress + dt / 0.9);
      const t = this.morphProgress * this.morphProgress * (3 - 2 * this.morphProgress);
      this.rotationStep.slerpQuaternions(this.identity, this.rotation, t);
      this.dipoleMoment.copy(this.startDipole).applyQuaternion(this.rotationStep).normalize();
      if (this.morphProgress === 1) this.dipoleMoment.copy(this.targetDipole);
    }
  }

  public calculateField(pos: THREE.Vector3, time: number, outField: THREE.Vector3): void {
    const r = this.tempR.copy(pos);
    const rLenSq = r.lengthSq() + this.softeningSq;
    const rLen = Math.sqrt(rLenSq);
    const r5 = rLenSq * rLenSq * rLen;
    const r3 = rLenSq * rLen;

    // B_dipole = 3 * r * (m . r) / r^5 - m / r^3
    const mDotR = this.dipoleMoment.dot(r);
    outField.copy(r).multiplyScalar(3 * mDotR / r5);
    outField.sub(this.tempB.copy(this.dipoleMoment).divideScalar(r3));

    // Ambient subtle vector field drift
    const ambientX = Math.sin(time * 0.32 + pos.z * 0.35) * 0.035;
    const ambientY = Math.cos(time * 0.27 + pos.x * 0.3) * 0.025;
    const ambientZ = Math.sin(time * 0.37 + pos.y * 0.4) * 0.035;
    outField.x += ambientX;
    outField.y += ambientY;
    outField.z += ambientZ;

    // Pointer perturbation if active
    if (this.pointerActive) {
      const ptrDistSq = this.tempPtr.subVectors(pos, this.pointerWorldPos).lengthSq();
      if (ptrDistSq < 12.0) {
        const ptrForce = Math.exp(-ptrDistSq * 0.32);
        outField.addScaledVector(this.tempPtr.normalize(), ptrForce * 0.16);
      }
    }

    if (outField.lengthSq() < 0.0001) {
      outField.set(0, 1, 0);
    } else {
      outField.normalize();
    }
  }

  public computeTargetQuaternion(direction: THREE.Vector3, outQuat: THREE.Quaternion): void {
    outQuat.setFromUnitVectors(this.upAxis, direction);
  }
}
