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

const FALL: Record<string, Offset> = {
  [BONE.hips]: { x: 0.2 },
  [BONE.spine]: { x: 0.36 },
  [BONE.spine1]: { x: 0.3 },
  [BONE.spine2]: { x: 0.24 },
  [BONE.neck]: { x: 0.48 },
  [BONE.head]: { x: 0.58 },
  [BONE.lShoulder]: { x: 0.12, z: -0.1 },
  [BONE.rShoulder]: { x: 0.12, z: 0.1 },
  [BONE.lArm]: { x: -0.08, z: 0.06 },
  [BONE.rArm]: { x: -0.08, z: -0.06 },
  [BONE.lFore]: { x: 0.18 },
  [BONE.rFore]: { x: 0.18 },
  [BONE.lUpLeg]: { x: 0.16 },
  [BONE.rUpLeg]: { x: 0.16 },
  [BONE.lLeg]: { x: -0.28 },
  [BONE.rLeg]: { x: -0.28 },
};

const RISE: Record<string, Offset> = {
  [BONE.hips]: { x: -0.03 },
  [BONE.spine]: { x: -0.07 },
  [BONE.spine1]: { x: -0.09 },
  [BONE.spine2]: { x: -0.11 },
  [BONE.neck]: { x: -0.14 },
  [BONE.head]: { x: -0.18 },
  [BONE.lShoulder]: { z: 0.08, y: -0.05 },
  [BONE.rShoulder]: { z: -0.08, y: 0.05 },
};

const LEGS = new Set<string>([BONE.hips, BONE.lUpLeg, BONE.rUpLeg, BONE.lLeg, BONE.rLeg, BONE.spine]);
const HEAD = new Set<string>([BONE.neck, BONE.head]);

const rest = new Map<string, THREE.Quaternion>();
const idleQ = new Map<string, THREE.Quaternion>();

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const windowEase = (p: number, a: number, b: number) => smooth((p - a) / Math.max(0.0001, b - a));

export function captureIdlePose(root: THREE.Object3D, mixer: THREE.AnimationMixer, idle: THREE.AnimationClip | undefined) {
  rest.clear();
  idleQ.clear();
  root.traverse(obj => {
    if ((obj as THREE.Bone).isBone) rest.set(obj.name, obj.quaternion.clone());
  });
  if (idle) {
    const action = mixer.clipAction(idle);
    action.reset();
    action.play();
    mixer.setTime(0);
    root.updateMatrixWorld(true);
  }
  root.traverse(obj => {
    if ((obj as THREE.Bone).isBone) idleQ.set(obj.name, obj.quaternion.clone());
  });
}

function applyOffset(bone: THREE.Object3D, base: THREE.Quaternion, offset: Offset | undefined, amount: number) {
  bone.quaternion.copy(base);
  if (!offset || amount <= 0) return;
  bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(
    (offset.x ?? 0) * amount,
    (offset.y ?? 0) * amount,
    (offset.z ?? 0) * amount,
    'XYZ',
  )));
}

export function applyRisePose(root: THREE.Object3D, progress: number, time: number, breathe: boolean) {
  const p = clamp01(progress);
  const legsT = windowEase(p, 0, 0.46);
  const torsoT = windowEase(p, 0.16, 0.74);
  const headT = windowEase(p, 0.4, 1);
  const breath = breathe ? Math.sin(time * 1.7) * 0.016 : 0;

  root.traverse(obj => {
    if (!(obj as THREE.Bone).isBone) return;
    const base = idleQ.get(obj.name) ?? rest.get(obj.name);
    if (!base) return;
    let groupT = torsoT;
    if (LEGS.has(obj.name)) groupT = legsT;
    if (HEAD.has(obj.name)) groupT = headT;
    applyOffset(obj, base, FALL[obj.name], 1 - groupT);
    if (RISE[obj.name]) {
      const e = RISE[obj.name]!;
      obj.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(
        (e.x ?? 0) * groupT,
        (e.y ?? 0) * groupT,
        (e.z ?? 0) * groupT,
      )));
    }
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
