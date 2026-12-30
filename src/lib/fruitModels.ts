import * as THREE from 'three';
import type { FruitId } from '../store';

function tube(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, segs = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length() || 0.001;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, len, segs), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function add(group: THREE.Group, mesh: THREE.Object3D) {
  group.add(mesh);
  return mesh;
}

export function buildDomo(mat: THREE.Material) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.34, 0.2, 48), mat);
  plinth.position.y = 0.1;
  add(g, plinth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 10, 56), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  add(g, ring);

  const ico = new THREE.IcosahedronGeometry(1.04, 1);
  const edges = new THREE.EdgesGeometry(ico);
  const ep = edges.getAttribute('position');
  for (let i = 0; i < ep.count; i += 2) {
    const a = new THREE.Vector3().fromBufferAttribute(ep, i);
    const b = new THREE.Vector3().fromBufferAttribute(ep, i + 1);
    if (a.y < -0.04 && b.y < -0.04) continue;
    a.y = Math.max(a.y, 0) + 0.22;
    b.y = Math.max(b.y, 0) + 0.22;
    add(g, tube(a, b, 0.02, mat, 6));
  }

  const glass = new THREE.Mesh(new THREE.IcosahedronGeometry(0.97, 1), mat);
  glass.position.y = 0.22;
  add(g, glass);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
  core.position.y = 0.68;
  add(g, core);

  const portal = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.038, 10, 28, Math.PI), mat);
  portal.position.set(0, 0.3, 1.0);
  add(g, portal);
  const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), mat);
  jamb.position.set(-0.3, 0.42, 1.0);
  add(g, jamb);
  const jambR = jamb.clone();
  jambR.position.x = 0.3;
  add(g, jambR);

  g.userData.bounds = { minY: 0, maxY: 1.32 };
  g.userData.lookY = 0.62;
  return g;
}

export function buildMoto(mat: THREE.Material) {
  const g = new THREE.Group();
  const wheel = (x: number) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 14, 32), mat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(x, 0.32, 0);
    add(g, tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.016, 8, 28), mat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(x, 0.32, 0);
    add(g, rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 14), mat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, 0.32, 0);
    add(g, hub);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 22), mat);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(x + 0.045, 0.32, 0);
    add(g, disc);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      add(g, tube(
        new THREE.Vector3(x, 0.32, 0),
        new THREE.Vector3(x, 0.32 + Math.sin(ang) * 0.22, Math.cos(ang) * 0.22),
        0.007, mat, 5,
      ));
    }
  };
  wheel(-0.78);
  wheel(0.78);

  add(g, tube(new THREE.Vector3(0.78, 0.32, 0.055), new THREE.Vector3(0.46, 0.9, 0.055), 0.02, mat));
  add(g, tube(new THREE.Vector3(0.78, 0.32, -0.055), new THREE.Vector3(0.46, 0.9, -0.055), 0.02, mat));
  add(g, tube(new THREE.Vector3(0.42, 0.96, 0.18), new THREE.Vector3(0.42, 0.96, -0.18), 0.015, mat));
  add(g, tube(new THREE.Vector3(0.42, 0.96, 0.18), new THREE.Vector3(0.34, 0.9, 0.24), 0.013, mat));
  add(g, tube(new THREE.Vector3(0.42, 0.96, -0.18), new THREE.Vector3(0.34, 0.9, -0.24), 0.013, mat));

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), mat);
  lamp.position.set(0.58, 0.76, 0);
  add(g, lamp);
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 22), mat);
  lampRing.rotation.y = Math.PI / 2;
  lampRing.position.copy(lamp.position);
  add(g, lampRing);

  const tankPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.15, 0.03),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.13, 0.28),
    new THREE.Vector2(0.03, 0.34),
  ];
  const tank = new THREE.Mesh(new THREE.LatheGeometry(tankPts, 20), mat);
  tank.rotation.z = -Math.PI / 2;
  tank.position.set(0.16, 0.78, 0);
  tank.scale.set(1.2, 1, 0.7);
  add(g, tank);

  add(g, tube(new THREE.Vector3(0.42, 0.86, 0), new THREE.Vector3(-0.12, 0.7, 0), 0.02, mat));
  add(g, tube(new THREE.Vector3(0.22, 0.6, 0.09), new THREE.Vector3(-0.42, 0.48, 0.09), 0.016, mat));
  add(g, tube(new THREE.Vector3(0.22, 0.6, -0.09), new THREE.Vector3(-0.42, 0.48, -0.09), 0.016, mat));
  add(g, tube(new THREE.Vector3(-0.12, 0.7, 0), new THREE.Vector3(-0.5, 0.56, 0), 0.018, mat));

  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), mat);
  engine.position.set(0.02, 0.48, 0);
  add(g, engine);
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 0.22), mat);
    fin.position.set(0.02, 0.4 + i * 0.032, 0);
    add(g, fin);
  }

  add(g, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.4, 0.11),
    new THREE.Vector3(-0.28, 0.32, 0.16),
    new THREE.Vector3(-0.62, 0.3, 0.14),
    new THREE.Vector3(-0.9, 0.34, 0.1),
  ]), 28, 0.026, 8, false), mat));

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.16), mat);
  seat.position.set(-0.28, 0.7, 0);
  seat.rotation.z = 0.1;
  add(g, seat);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat);
  tail.scale.set(1.5, 0.7, 0.85);
  tail.position.set(-0.58, 0.66, 0);
  add(g, tail);

  add(g, tube(new THREE.Vector3(-0.42, 0.48, 0.07), new THREE.Vector3(-0.78, 0.32, 0.07), 0.018, mat));
  add(g, tube(new THREE.Vector3(-0.42, 0.48, -0.07), new THREE.Vector3(-0.78, 0.32, -0.07), 0.018, mat));
  const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), mat);
  shock.position.set(-0.5, 0.52, 0.07);
  shock.rotation.z = -0.65;
  add(g, shock);

  g.userData.bounds = { minY: 0, maxY: 1.05 };
  g.userData.lookY = 0.5;
  return g;
}

export function buildCasa(mat: THREE.Material) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.4), mat);
  plinth.position.y = 0.07;
  add(g, plinth);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.48, 0.96), mat);
  lower.position.set(-0.28, 0.38, 0);
  add(g, lower);

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), mat);
  column.position.set(0.62, 0.38, 0.38);
  add(g, column);
  const columnB = column.clone();
  columnB.position.z = -0.38;
  add(g, columnB);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 1.18), mat);
  slab.position.set(0.28, 0.68, 0);
  add(g, slab);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.5, 0.88), mat);
  upper.position.set(0.18, 0.98, 0);
  add(g, upper);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 1.42), mat);
  roof.position.set(0.22, 1.28, 0);
  add(g, roof);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.02, 0.08), mat);
  soffit.position.set(0.22, 1.24, 0.67);
  add(g, soffit);

  const facade = (w: number, h: number, x: number, y: number, z: number) => {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.025), mat);
    glass.position.set(x, y, z);
    add(g, glass);
    const n = Math.max(3, Math.round(w / 0.16));
    for (let i = 0; i <= n; i++) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.016, h + 0.02, 0.035), mat);
      mull.position.set(x - w / 2 + (i / n) * w, y, z + 0.01);
      add(g, mull);
    }
  };
  facade(1.05, 0.38, -0.22, 0.4, 0.51);
  facade(1.05, 0.4, 0.28, 1.04, 0.47);

  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.18), mat);
    step.position.set(-0.62, 0.1 + i * 0.05, 0.78 + i * 0.07);
    add(g, step);
  }
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.4), mat);
  terrace.position.set(0.72, 0.18, 0.72);
  add(g, terrace);

  g.userData.bounds = { minY: 0, maxY: 1.42 };
  g.userData.lookY = 0.7;
  return g;
}

function sculptFigure(mat: THREE.Material, scale: number) {
  const fig = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.07, 0.02),
    new THREE.Vector2(0.09, 0.12),
    new THREE.Vector2(0.08, 0.34),
    new THREE.Vector2(0.11, 0.5),
    new THREE.Vector2(0.1, 0.62),
    new THREE.Vector2(0.14, 0.74),
    new THREE.Vector2(0.13, 0.84),
    new THREE.Vector2(0.06, 0.9),
    new THREE.Vector2(0.05, 0.96),
    new THREE.Vector2(0.001, 0.98),
  ];
  add(fig, new THREE.Mesh(new THREE.LatheGeometry(pts, 22), mat));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), mat);
  head.scale.set(0.9, 1.15, 0.92);
  head.position.y = 1.08;
  add(fig, head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 10), mat);
  neck.position.y = 0.98;
  add(fig, neck);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat);
  shoulders.scale.set(2.15, 0.72, 0.95);
  shoulders.position.y = 0.84;
  add(fig, shoulders);
  const arm = (side: number) => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), mat);
    upper.position.set(side * 0.16, 0.7, 0.01);
    upper.rotation.z = side * 0.18;
    add(fig, upper);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2, 4, 8), mat);
    lower.position.set(side * 0.2, 0.46, 0.03);
    lower.rotation.z = side * 0.08;
    add(fig, lower);
  };
  arm(1);
  arm(-1);
  fig.scale.setScalar(scale);
  return fig;
}

export function buildFamilia(mat: THREE.Material) {
  const g = new THREE.Group();
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.02, 0.14, 40), mat);
  pedestal.position.y = 0.07;
  add(g, pedestal);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.022, 8, 40), mat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.14;
  add(g, lip);

  const a = sculptFigure(mat, 1.02);
  a.position.set(-0.34, 0.14, 0.08);
  a.rotation.y = 0.28;
  add(g, a);
  const b = sculptFigure(mat, 0.72);
  b.position.set(0.0, 0.14, 0.22);
  add(g, b);
  const c = sculptFigure(mat, 0.98);
  c.position.set(0.34, 0.14, 0.06);
  c.rotation.y = -0.28;
  add(g, c);

  g.userData.bounds = { minY: 0, maxY: 1.42 };
  g.userData.lookY = 0.7;
  return g;
}

export function buildFruit(id: FruitId, mat: THREE.Material) {
  if (id === 'domo') return buildDomo(mat);
  if (id === 'moto') return buildMoto(mat);
  if (id === 'casa') return buildCasa(mat);
  return buildFamilia(mat);
}

export function cloneWire(root: THREE.Object3D, wireMat: THREE.Material) {
  const wire = root.clone(true);
  wire.traverse(obj => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) mesh.material = wireMat;
  });
  return wire;
}
