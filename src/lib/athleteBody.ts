import * as THREE from 'three';

export const ATHLETE_BONE = {
  hips: 'hips',
  spine: 'spine',
  spine1: 'spine1',
  spine2: 'spine2',
  neck: 'neck',
  head: 'head',
  lShoulder: 'lShoulder',
  lArm: 'lArm',
  lFore: 'lFore',
  lHand: 'lHand',
  rShoulder: 'rShoulder',
  rArm: 'rArm',
  rFore: 'rFore',
  rHand: 'rHand',
  lUpLeg: 'lUpLeg',
  lLeg: 'lLeg',
  lFoot: 'lFoot',
  rUpLeg: 'rUpLeg',
  rLeg: 'rLeg',
  rFoot: 'rFoot',
} as const;

type V3 = [number, number, number];

const JOINT: Record<string, V3> = {
  hips: [0.012, 0.93, 0],
  spine: [0.01, 1.06, 0],
  spine1: [0.004, 1.19, 0],
  spine2: [-0.004, 1.325, 0],
  neck: [0.006, 1.445, 0],
  head: [0.004, 1.575, 0],
  lShoulder: [0.0, 1.392, 0.072],
  lArm: [0.008, 1.368, 0.198],
  lFore: [0.018, 1.092, 0.214],
  lHand: [0.004, 0.842, 0.196],
  rShoulder: [0.0, 1.392, -0.072],
  rArm: [0.008, 1.368, -0.198],
  rFore: [0.018, 1.092, -0.214],
  rHand: [0.004, 0.842, -0.196],
  lUpLeg: [0.01, 0.905, 0.086],
  lLeg: [0.018, 0.505, 0.09],
  lFoot: [0.006, 0.078, 0.082],
  rUpLeg: [0.01, 0.905, -0.086],
  rLeg: [0.018, 0.505, -0.09],
  rFoot: [0.006, 0.078, -0.082],
};

const PARENT: Record<string, string | null> = {
  hips: null,
  spine: 'hips',
  spine1: 'spine',
  spine2: 'spine1',
  neck: 'spine2',
  head: 'neck',
  lShoulder: 'spine2',
  lArm: 'lShoulder',
  lFore: 'lArm',
  lHand: 'lFore',
  rShoulder: 'spine2',
  rArm: 'rShoulder',
  rFore: 'rArm',
  rHand: 'rFore',
  lUpLeg: 'hips',
  lLeg: 'lUpLeg',
  lFoot: 'lLeg',
  rUpLeg: 'hips',
  rLeg: 'rUpLeg',
  rFoot: 'rLeg',
};

const BONE_ORDER = Object.keys(JOINT);

const TETS: [number, number, number, number][] = [
  [0, 5, 1, 6],
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
];

const CORNER: V3[] = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];

function sdSphere(px: number, py: number, pz: number, cx: number, cy: number, cz: number, r: number) {
  const x = px - cx, y = py - cy, z = pz - cz;
  return Math.hypot(x, y, z) - r;
}

function sdEllipsoid(px: number, py: number, pz: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) {
  const x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz;
  const k0 = Math.hypot(x, y, z);
  const k1 = Math.hypot(x / rx, y / ry, z / rz);
  return k0 * (k0 - 1) / Math.max(1e-5, k1);
}

function sdCapsule(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  r: number,
) {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sdf(px: number, py: number, pz: number) {
  let d = sdEllipsoid(px, py, pz, 0.018, 1.656, 0, 0.092, 0.114, 0.084);
  d = smin(d, sdEllipsoid(px, py, pz, 0.07, 1.66, 0, 0.056, 0.092, 0.076), 0.048);
  d = smin(d, sdEllipsoid(px, py, pz, -0.05, 1.69, 0, 0.036, 0.022, 0.066), 0.026);
  d = smin(d, sdCapsule(px, py, pz, -0.028, 1.662, 0, -0.078, 1.628, 0, 0.011), 0.01);
  d = smin(d, sdSphere(px, py, pz, -0.084, 1.624, 0, 0.012), 0.008);
  d = smin(d, sdEllipsoid(px, py, pz, -0.078, 1.59, 0, 0.02, 0.012, 0.024), 0.01);
  d = smin(d, sdEllipsoid(px, py, pz, -0.074, 1.568, 0, 0.022, 0.01, 0.026), 0.01);
  d = smin(d, sdEllipsoid(px, py, pz, -0.07, 1.532, 0, 0.04, 0.03, 0.04), 0.016);
  d = smin(d, sdEllipsoid(px, py, pz, -0.028, 1.546, 0.046, 0.052, 0.042, 0.026), 0.028);
  d = smin(d, sdEllipsoid(px, py, pz, -0.028, 1.546, -0.046, 0.052, 0.042, 0.026), 0.028);
  d = smin(d, sdCapsule(px, py, pz, 0.012, 1.52, 0, 0.014, 1.405, 0, 0.05), 0.038);

  d = smin(d, sdCapsule(px, py, pz, 0.01, 1.36, 0, 0.012, 1.18, 0, 0.118), 0.06);
  d = smin(d, sdEllipsoid(px, py, pz, -0.07, 1.3, 0.0, 0.07, 0.09, 0.15), 0.04);
  d = smin(d, sdEllipsoid(px, py, pz, 0.078, 1.29, 0, 0.06, 0.1, 0.12), 0.045);
  d = smin(d, sdCapsule(px, py, pz, 0.008, 1.16, 0, 0.014, 1.02, 0, 0.09), 0.05);
  d = smin(d, sdEllipsoid(px, py, pz, 0.02, 0.93, 0, 0.1, 0.09, 0.125), 0.05);
  d = smin(d, sdEllipsoid(px, py, pz, 0.086, 0.92, 0.04, 0.05, 0.058, 0.05), 0.035);
  d = smin(d, sdEllipsoid(px, py, pz, 0.086, 0.92, -0.04, 0.05, 0.058, 0.05), 0.035);

  d = smin(d, sdSphere(px, py, pz, 0.01, 1.375, 0.2, 0.064), 0.045);
  d = smin(d, sdSphere(px, py, pz, 0.01, 1.375, -0.2, 0.064), 0.045);
  d = smin(d, sdCapsule(px, py, pz, 0.006, 1.35, 0.2, -0.02, 1.1, 0.168, 0.048), 0.03);
  d = smin(d, sdCapsule(px, py, pz, 0.006, 1.35, -0.2, -0.02, 1.1, -0.168, 0.048), 0.03);
  d = smin(d, sdEllipsoid(px, py, pz, -0.03, 1.23, 0.17, 0.04, 0.07, 0.04), 0.022);
  d = smin(d, sdEllipsoid(px, py, pz, -0.03, 1.23, -0.17, 0.04, 0.07, 0.04), 0.022);
  d = smin(d, sdCapsule(px, py, pz, -0.02, 1.09, 0.168, -0.09, 0.86, 0.1, 0.038), 0.022);
  d = smin(d, sdCapsule(px, py, pz, -0.02, 1.09, -0.168, -0.09, 0.86, -0.1, 0.038), 0.022);
  d = smin(d, sdEllipsoid(px, py, pz, -0.118, 0.8, 0.09, 0.046, 0.052, 0.034), 0.016);
  d = smin(d, sdEllipsoid(px, py, pz, -0.118, 0.8, -0.09, 0.046, 0.052, 0.034), 0.016);
  d = smin(d, sdSphere(px, py, pz, -0.142, 0.786, 0.086, 0.025), 0.012);
  d = smin(d, sdSphere(px, py, pz, -0.142, 0.786, -0.086, 0.025), 0.012);

  d = smin(d, sdCapsule(px, py, pz, 0.016, 0.9, 0.078, 0.02, 0.52, 0.08, 0.07), 0.04);
  d = smin(d, sdCapsule(px, py, pz, 0.016, 0.9, -0.078, 0.02, 0.52, -0.08, 0.07), 0.04);
  d = smin(d, sdEllipsoid(px, py, pz, -0.03, 0.7, 0.08, 0.052, 0.1, 0.056), 0.03);
  d = smin(d, sdEllipsoid(px, py, pz, -0.03, 0.7, -0.08, 0.052, 0.1, 0.056), 0.03);
  d = smin(d, sdSphere(px, py, pz, 0.02, 0.505, 0.08, 0.048), 0.026);
  d = smin(d, sdSphere(px, py, pz, 0.02, 0.505, -0.08, 0.048), 0.026);
  d = smin(d, sdCapsule(px, py, pz, 0.02, 0.49, 0.08, 0.012, 0.1, 0.074, 0.046), 0.028);
  d = smin(d, sdCapsule(px, py, pz, 0.02, 0.49, -0.08, 0.012, 0.1, -0.074, 0.046), 0.028);
  d = smin(d, sdEllipsoid(px, py, pz, 0.05, 0.3, 0.076, 0.044, 0.095, 0.042), 0.026);
  d = smin(d, sdEllipsoid(px, py, pz, 0.05, 0.3, -0.076, 0.044, 0.095, 0.042), 0.026);
  d = smin(d, sdEllipsoid(px, py, pz, -0.08, 0.03, 0.074, 0.138, 0.028, 0.04), 0.018);
  d = smin(d, sdEllipsoid(px, py, pz, -0.08, 0.03, -0.074, 0.138, 0.028, 0.04), 0.018);
  d = smin(d, sdSphere(px, py, pz, -0.19, 0.026, 0.074, 0.026), 0.014);
  d = smin(d, sdSphere(px, py, pz, -0.19, 0.026, -0.074, 0.026), 0.014);
  return d;
}

function lerpEdge(ax: number, ay: number, az: number, av: number, bx: number, by: number, bz: number, bv: number): V3 {
  const t = av === bv ? 0.5 : av / (av - bv);
  return [ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t];
}

function polygonizeTet(
  pts: V3[],
  vals: number[],
  out: number[],
) {
  const inside = vals.map(v => v < 0);
  const idx = (inside[0] ? 1 : 0) | (inside[1] ? 2 : 0) | (inside[2] ? 4 : 0) | (inside[3] ? 8 : 0);
  if (idx === 0 || idx === 15) return;

  const edge = (a: number, b: number) => lerpEdge(pts[a][0], pts[a][1], pts[a][2], vals[a], pts[b][0], pts[b][1], pts[b][2], vals[b]);
  const pushTri = (a: V3, b: V3, c: V3) => {
    out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const pushQuad = (a: V3, b: V3, c: V3, d: V3) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  switch (idx) {
    case 1: pushTri(edge(0, 1), edge(0, 2), edge(0, 3)); break;
    case 2: pushTri(edge(1, 0), edge(1, 3), edge(1, 2)); break;
    case 3: pushQuad(edge(0, 2), edge(0, 3), edge(1, 3), edge(1, 2)); break;
    case 4: pushTri(edge(2, 0), edge(2, 1), edge(2, 3)); break;
    case 5: pushQuad(edge(0, 1), edge(0, 3), edge(2, 3), edge(2, 1)); break;
    case 6: pushQuad(edge(1, 0), edge(1, 3), edge(2, 3), edge(2, 0)); break;
    case 7: pushTri(edge(3, 0), edge(3, 2), edge(3, 1)); break;
    case 8: pushTri(edge(3, 0), edge(3, 1), edge(3, 2)); break;
    case 9: pushQuad(edge(0, 1), edge(0, 2), edge(3, 2), edge(3, 1)); break;
    case 10: pushQuad(edge(1, 0), edge(1, 2), edge(3, 2), edge(3, 0)); break;
    case 11: pushTri(edge(2, 0), edge(2, 3), edge(2, 1)); break;
    case 12: pushQuad(edge(2, 0), edge(2, 1), edge(3, 1), edge(3, 0)); break;
    case 13: pushTri(edge(1, 0), edge(1, 2), edge(1, 3)); break;
    case 14: pushTri(edge(0, 1), edge(0, 3), edge(0, 2)); break;
  }
}

function polygonize(): Float32Array {
  const min: V3 = [-0.32, -0.01, -0.32];
  const max: V3 = [0.26, 1.82, 0.32];
  const nx = 64, ny = 140, nz = 56;
  const sx = (max[0] - min[0]) / (nx - 1);
  const sy = (max[1] - min[1]) / (ny - 1);
  const sz = (max[2] - min[2]) / (nz - 1);
  const field = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    const z = min[2] + k * sz;
    for (let j = 0; j < ny; j++) {
      const y = min[1] + j * sy;
      for (let i = 0; i < nx; i++) {
        field[at(i, j, k)] = sdf(min[0] + i * sx, y, z);
      }
    }
  }

  const tris: number[] = [];
  const pts: V3[] = Array.from({ length: 8 }, () => [0, 0, 0]);
  const vals = new Array<number>(8);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const ii = i + CORNER[c][0];
          const jj = j + CORNER[c][1];
          const kk = k + CORNER[c][2];
          pts[c] = [min[0] + ii * sx, min[1] + jj * sy, min[2] + kk * sz];
          vals[c] = field[at(ii, jj, kk)];
          if (vals[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        for (const tet of TETS) {
          polygonizeTet(
            [pts[tet[0]], pts[tet[1]], pts[tet[2]], pts[tet[3]]],
            [vals[tet[0]], vals[tet[1]], vals[tet[2]], vals[tet[3]]],
            tris,
          );
        }
      }
    }
  }
  return new Float32Array(tris);
}

function distToSegment(px: number, py: number, pz: number, a: V3, b: V3) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const apx = px - a[0], apy = py - a[1], apz = pz - a[2];
  const h = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz || 1)));
  return Math.hypot(apx - abx * h, apy - aby * h, apz - abz * h);
}

function assignSkin(positions: Float32Array) {
  const count = positions.length / 3;
  const indices = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  const segs = BONE_ORDER.map(name => {
    const parent = PARENT[name];
    const a = parent ? JOINT[parent] : JOINT[name];
    const b = JOINT[name];
    const child = BONE_ORDER.find(n => PARENT[n] === name);
    return { a, b: child ? JOINT[child] : b };
  });

  for (let i = 0; i < count; i++) {
    const px = positions[i * 3], py = positions[i * 3 + 1], pz = positions[i * 3 + 2];
    const ranked = segs.map((s, idx) => ({ idx, d: distToSegment(px, py, pz, s.a, s.b) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    let sum = 0;
    const w = ranked.map(r => {
      const v = 1 / Math.pow(r.d + 0.012, 2.4);
      sum += v;
      return v;
    });
    for (let k = 0; k < 4; k++) {
      indices[i * 4 + k] = ranked[k]?.idx ?? 0;
      weights[i * 4 + k] = (w[k] ?? 0) / (sum || 1);
    }
  }
  return { indices, weights };
}

function createSkeleton() {
  const bones: THREE.Bone[] = [];
  const byName = new Map<string, THREE.Bone>();
  for (const name of BONE_ORDER) {
    const bone = new THREE.Bone();
    bone.name = name;
    byName.set(name, bone);
    bones.push(bone);
  }
  for (const name of BONE_ORDER) {
    const bone = byName.get(name)!;
    const parent = PARENT[name];
    const joint = JOINT[name];
    if (!parent) {
      bone.position.set(joint[0], joint[1], joint[2]);
    } else {
      const p = JOINT[parent];
      bone.position.set(joint[0] - p[0], joint[1] - p[1], joint[2] - p[2]);
      byName.get(parent)!.add(bone);
    }
  }
  return { bones, root: byName.get('hips')! };
}

export function createAthlete(material: THREE.Material) {
  const positions = polygonize();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const skin = assignSkin(positions);
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin.indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skin.weights, 4));

  const { bones, root } = createSkeleton();
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.add(root);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.name = 'athlete';

  const group = new THREE.Group();
  group.add(mesh);
  group.userData.mesh = mesh;
  return group;
}

export function makeGroundScribbles() {
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 p = vUv;
        float x = abs(p.x - 0.5) * 2.0;
        float y = p.y;
        float ink = 0.0;
        for (int i = 0; i < 8; i++) {
          float fi = float(i);
          float row = 0.18 + fi * 0.09;
          float wobble = (h(vec2(fi, floor(p.x * 18.0))) - 0.5) * 0.035;
          float width = mix(0.92, 0.28, fi / 7.0) * (1.0 - x * 0.18);
          float band = 1.0 - smoothstep(0.014, 0.03, abs(y - row - wobble));
          float span = 1.0 - smoothstep(width, width + 0.08, x);
          float dash = step(0.12, h(vec2(floor(p.x * 22.0 + fi), fi)));
          ink = max(ink, band * span * dash);
        }
        if (ink < 0.2) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.28), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-0.04, 0.003, 0);
  group.add(mesh);
  group.userData.materials = [material];
  group.userData.groundMat = material;
  return group;
}
