import * as THREE from 'three';
import { paintAscii } from './hatch';

export type StageKind = 'hero' | 'fruit';

export type StageHandle = {
  id: number;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  kind: StageKind;
  ascii: boolean;
  visible: boolean;
  width: number;
  height: number;
  update: (dt: number, time: number) => void;
  dispose: () => void;
};

type Engine = {
  renderer: THREE.WebGLRenderer;
  stages: Map<number, StageHandle>;
  raf: number;
  last: number;
  nextId: number;
};

let engine: Engine | null = null;
let webglOk: boolean | null = null;

export function webglAvailable() {
  if (webglOk != null) return webglOk;
  try {
    const c = document.createElement('canvas');
    webglOk = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    webglOk = false;
  }
  return webglOk;
}

function ensureEngine(): Engine | null {
  if (engine) return engine;
  if (!webglAvailable()) return null;
  try {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    engine = { renderer, stages: new Map(), raf: 0, last: performance.now(), nextId: 1 };
    const loop = (now: number) => {
      if (!engine) return;
      const dt = Math.min(0.05, (now - engine.last) / 1000);
      engine.last = now;
      for (const stage of engine.stages.values()) blit(engine, stage, dt, now / 1000);
      engine.raf = requestAnimationFrame(loop);
    };
    engine.raf = requestAnimationFrame(loop);
    return engine;
  } catch {
    webglOk = false;
    return null;
  }
}

function blit(eng: Engine, stage: StageHandle, dt: number, time: number) {
  if (!stage.visible) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(2, stage.canvas.clientWidth || stage.width);
  const cssH = Math.max(2, stage.canvas.clientHeight || stage.height);
  const w = Math.max(2, Math.round(cssW * dpr));
  const h = Math.max(2, Math.round(cssH * dpr));
  if (stage.canvas.width !== w || stage.canvas.height !== h) {
    stage.canvas.width = w;
    stage.canvas.height = h;
  }
  stage.width = cssW;
  stage.height = cssH;
  stage.camera.aspect = cssW / cssH;
  stage.camera.updateProjectionMatrix();
  stage.update(dt, time);

  eng.renderer.setSize(cssW, cssH, false);
  eng.renderer.render(stage.scene, stage.camera);

  const ctx = stage.canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(eng.renderer.domElement, 0, 0, w, h);
  if (stage.ascii) {
    const snap = document.createElement('canvas');
    snap.width = w;
    snap.height = h;
    const sctx = snap.getContext('2d');
    sctx?.drawImage(stage.canvas, 0, 0);
    if (sctx && stage.kind === 'hero') {
      const img = sctx.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.min(255, Math.pow((img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3 / 255, 0.62) * 255 * 1.25);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      }
      sctx.putImageData(img, 0, 0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paintAscii(ctx, snap, stage.kind === 'hero' ? 56 : 52, true);
  }
}

export function registerStage( partial: Omit<StageHandle, 'id' | 'visible' | 'width' | 'height'>): StageHandle | null {
  const eng = ensureEngine();
  if (!eng) return null;
  const stage: StageHandle = {
    ...partial,
    id: eng.nextId++,
    visible: true,
    width: 2,
    height: 2,
  };
  eng.stages.set(stage.id, stage);
  return stage;
}

export function unregisterStage(stage: StageHandle | null) {
  if (!engine || !stage) return;
  engine.stages.delete(stage.id);
  stage.dispose();
}

export function setStageVisible(stage: StageHandle | null, visible: boolean) {
  if (stage) stage.visible = visible;
}

export function assetUrl(path: string) {
  const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  return `${base}${path.replace(/^\//, '')}`;
}
