import * as THREE from "three";

export interface FinState {
  basePos: THREE.Vector3;
  currentPos: THREE.Vector3;
  velocity: THREE.Vector3;
  currentQuat: THREE.Quaternion;
  targetQuat: THREE.Quaternion;
  scale: THREE.Vector3;
  shellIndex: number;
  isAccent: boolean;
  phaseOffset: number;
}

export class DipoleFieldModel {
  public dipoleMoment: THREE.Vector3 = new THREE.Vector3(0.15, 1.0, 0.1).normalize();
  public targetDipole: THREE.Vector3 = new THREE.Vector3(0.15, 1.0, 0.1).normalize();
  public pointerWorldPos: THREE.Vector3 = new THREE.Vector3(999, 999, 999);
  public pointerActive: boolean = false;
  public morphProgress: number = 1.0;
  private softeningSq: number = 0.64; // epsilon^2 to prevent singularity

  private tempR: THREE.Vector3 = new THREE.Vector3();
  private tempB: THREE.Vector3 = new THREE.Vector3();
  private tempPtr: THREE.Vector3 = new THREE.Vector3();
  private upAxis: THREE.Vector3 = new THREE.Vector3(0, 1, 0);

  public toggleDipoleOrientation(): void {
    // Smooth magnetic dipole reversal / field reconfiguration
    this.targetDipole.negate();
    this.morphProgress = 0.0;
  }

  public update(dt: number, time: number): void {
    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1.0, this.morphProgress + dt * 1.2);
      this.dipoleMoment.lerp(this.targetDipole, dt * 4.0).normalize();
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
    const ambientX = Math.sin(time * 0.45 + pos.z * 0.6) * 0.12;
    const ambientY = Math.cos(time * 0.38 + pos.x * 0.5) * 0.08;
    const ambientZ = Math.sin(time * 0.52 + pos.y * 0.7) * 0.12;
    outField.x += ambientX;
    outField.y += ambientY;
    outField.z += ambientZ;

    // Pointer perturbation if active
    if (this.pointerActive) {
      const ptrDistSq = this.tempPtr.subVectors(pos, this.pointerWorldPos).lengthSq() + 0.8;
      if (ptrDistSq < 18.0) {
        const ptrForce = (18.0 - ptrDistSq) / 18.0;
        outField.addScaledVector(this.tempPtr.normalize(), ptrForce * 0.45);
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
