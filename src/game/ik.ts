import { Vector3, type Object3D } from 'three';

const dir = new Vector3(), side = new Vector3(), UP = new Vector3(0, 1, 0);

/** Two-bone inverse kinematics: finds the elbow and wrist that reach `target`, bending toward `pole`. */
export function solveIK(root: Vector3, target: Vector3, pole: Vector3, l1: number, l2: number, elbow: Vector3, end: Vector3) {
  dir.subVectors(target, root);
  const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, dir.length()));
  dir.normalize();
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  side.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  elbow.copy(root).addScaledVector(dir, along).addScaledVector(side, out);
  end.copy(root).addScaledVector(dir, d);
}

/** Lays a bone mesh (long on Y) between two joints. */
export function placeBone(o: Object3D, a: Vector3, b: Vector3) {
  o.position.addVectors(a, b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(UP, side.subVectors(b, a).normalize());
}
