import * as THREE from 'three';
import { ATHLETE_BONE as BONE } from './athleteBody';

type Offset = { x?: number; y?: number; z?: number };

/** Caída: slump de pie, ~32° de columna, cabeza hundida, puños abajo. */
const FALL: Record<string, Offset> = {
  [BONE.hips]: { z: 0.06 },
  [BONE.spine]: { z: 0.16 },
  [BONE.spine1]: { z: 0.18 },
  [BONE.spine2]: { z: 0.14 },
  [BONE.neck]: { z: 0.42 },
  [BONE.head]: { z: 0.5 },
  [BONE.lShoulder]: { z: 0.1, x: 0.04 },
  [BONE.rShoulder]: { z: 0.1, x: -0.04 },
  [BONE.lArm]: { z: 0.12, x: 0.04 },
  [BONE.rArm]: { z: 0.12, x: -0.04 },
  [BONE.lFore]: { z: 0.08 },
  [BONE.rFore]: { z: 0.08 },
};

/** Ascenso: erguido, pecho abierto, mentón al cielo (~36°), puños junto a los muslos. */
const RISE: Record<string, Offset> = {
  [BONE.spine]: { z: -0.04 },
  [BONE.spine1]: { z: -0.05 },
  [BONE.spine2]: { z: -0.06 },
  [BONE.neck]: { z: -0.32 },
  [BONE.head]: { z: -0.4 },
  [BONE.lShoulder]: { z: -0.04, x: -0.03 },
  [BONE.rShoulder]: { z: -0.04, x: 0.03 },
  [BONE.lArm]: { z: -0.06, x: 0.02 },
  [BONE.rArm]: { z: -0.06, x: -0.02 },
  [BONE.lFore]: { z: 0.04 },
  [BONE.rFore]: { z: 0.04 },
};

const LEGS = new Set<string>([BONE.hips, BONE.lUpLeg, BONE.rUpLeg, BONE.lLeg, BONE.rLeg, BONE.lFoot, BONE.rFoot]);
const HEAD = new Set<string>([BONE.neck, BONE.head]);

const rest = new Map<string, THREE.Quaternion>();

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const windowEase = (p: number, a: number, b: number) => smooth((p - a) / Math.max(0.0001, b - a));

function quatOf(offset: Offset | undefined) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(
    offset?.x ?? 0,
    offset?.y ?? 0,
    offset?.z ?? 0,
    'XYZ',
  ));
}

export function captureRestPose(root: THREE.Object3D) {
  rest.clear();
  root.traverse(obj => {
    if ((obj as THREE.Bone).isBone) rest.set(obj.name, obj.quaternion.clone());
  });
}

export function applyRisePose(root: THREE.Object3D, progress: number, time: number, breathe: boolean) {
  const p = clamp01(progress);
  const legsT = windowEase(p, 0, 0.42);
  const torsoT = windowEase(p, 0.14, 0.72);
  const headT = windowEase(p, 0.38, 1);
  const breath = breathe ? Math.sin(time * 1.7) * 0.012 : 0;

  root.traverse(obj => {
    if (!(obj as THREE.Bone).isBone) return;
    const base = rest.get(obj.name);
    if (!base) return;
    let groupT = torsoT;
    if (LEGS.has(obj.name)) groupT = legsT;
    if (HEAD.has(obj.name)) groupT = headT;
    const fall = quatOf(FALL[obj.name]);
    const rise = quatOf(RISE[obj.name]);
    const posed = fall.clone().slerp(rise, groupT);
    obj.quaternion.copy(base).multiply(posed);
    if (breathe && (obj.name === BONE.spine2 || obj.name === BONE.lShoulder || obj.name === BONE.rShoulder)) {
      obj.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, breath)));
    }
  });
  root.updateMatrixWorld(true);
}

export function listRigBones(root: THREE.Object3D) {
  const names: string[] = [];
  root.traverse(obj => {
    if ((obj as THREE.Bone).isBone) names.push(obj.name);
  });
  return names;
}
