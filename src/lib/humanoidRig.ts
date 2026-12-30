import * as THREE from 'three';

export const BONE = {
  hips: 'mixamorigHips',
  spine: 'mixamorigSpine',
  spine1: 'mixamorigSpine1',
  spine2: 'mixamorigSpine2',
  neck: 'mixamorigNeck',
  head: 'mixamorigHead',
  lShoulder: 'mixamorigLeftShoulder',
  lArm: 'mixamorigLeftArm',
  lFore: 'mixamorigLeftForeArm',
  rShoulder: 'mixamorigRightShoulder',
  rArm: 'mixamorigRightArm',
  rFore: 'mixamorigRightForeArm',
  lUpLeg: 'mixamorigLeftUpLeg',
  lLeg: 'mixamorigLeftLeg',
  rUpLeg: 'mixamorigRightUpLeg',
  rLeg: 'mixamorigRightLeg',
} as const;

type Offset = { x?: number; y?: number; z?: number };

/** Caída: slump de pie, ~34° de columna, mirada al suelo, brazos abajo. */
const FALL: Record<string, Offset> = {
  [BONE.hips]: { x: 0.05 },
  [BONE.spine]: { x: 0.18 },
  [BONE.spine1]: { x: 0.2 },
  [BONE.spine2]: { x: 0.16 },
  [BONE.neck]: { x: 0.34 },
  [BONE.head]: { x: 0.4 },
  [BONE.lShoulder]: { x: 0.08, z: -0.06 },
  [BONE.rShoulder]: { x: 0.08, z: 0.06 },
  [BONE.lArm]: { x: -0.16, z: -1.3 },
  [BONE.rArm]: { x: -0.16, z: 1.3 },
  [BONE.lFore]: { y: -0.21 },
  [BONE.rFore]: { y: 0.21 },
  [BONE.lLeg]: { x: -0.12 },
  [BONE.rLeg]: { x: -0.12 },
};

/** Ascenso: erguido, pecho abierto, cabeza al frente, brazos a los lados. */
const RISE: Record<string, Offset> = {
  [BONE.spine]: { x: -0.03 },
  [BONE.spine1]: { x: -0.04 },
  [BONE.spine2]: { x: -0.045 },
  [BONE.neck]: { x: -0.08 },
  [BONE.head]: { x: -0.1 },
  [BONE.lShoulder]: { z: 0.05, y: -0.04 },
  [BONE.rShoulder]: { z: -0.05, y: 0.04 },
  [BONE.lArm]: { z: -1.32 },
  [BONE.rArm]: { z: 1.32 },
};

const LEGS = new Set<string>([BONE.hips, BONE.lUpLeg, BONE.rUpLeg, BONE.lLeg, BONE.rLeg]);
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
      obj.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(breath, 0, 0)));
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
