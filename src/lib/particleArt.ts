export type InkMode = 'dark' | 'light' | 'contrast';
export type Crop = { x: number; y: number; w: number; h: number };
export type Focus = { id: string; x: number; y: number };

export type Artwork = {
  id: string;
  src: string;
  title: string;
  short: string;
  mode: InkMode;
  split?: boolean;
  crop?: Crop;
  darkCut?: number;
  lightCut?: number;
  foci: Focus[];
};

const BASE = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';

export const ARTWORKS: Artwork[] = [
  {
    id: 'rise',
    src: `${BASE}art/caida-ascenso.jpg`,
    title: 'Caída → Ascenso',
    short: 'Caída',
    mode: 'dark',
    split: true,
    darkCut: 128,
    foci: [
      { id: 'head', x: 0.52, y: 0.16 },
      { id: 'shoulders', x: 0.48, y: 0.28 },
      { id: 'core', x: 0.50, y: 0.48 },
    ],
  },
  {
    id: 'joe',
    src: `${BASE}art/why-not-me.jpg`,
    title: 'WHY NOT ME?',
    short: 'Joe',
    mode: 'light',
    lightCut: 148,
    foci: [
      { id: 'text', x: 0.50, y: 0.14 },
      { id: 'head', x: 0.64, y: 0.56 },
      { id: 'fists', x: 0.46, y: 0.62 },
    ],
  },
  {
    id: 'sisyphus',
    src: `${BASE}art/sisyphus.jpg`,
    title: 'Sísifo',
    short: 'Roca',
    mode: 'dark',
    darkCut: 118,
    crop: { x: 0.08, y: 0.22, w: 0.84, h: 0.58 },
    foci: [
      { id: 'boulder', x: 0.62, y: 0.38 },
      { id: 'body', x: 0.36, y: 0.58 },
      { id: 'slope', x: 0.70, y: 0.72 },
    ],
  },
  {
    id: 'vitruvian',
    src: `${BASE}art/vitruvian.jpg`,
    title: 'Vitruvio',
    short: 'Vitruvio',
    mode: 'dark',
    darkCut: 92,
    crop: { x: 0.05, y: 0.20, w: 0.90, h: 0.58 },
    foci: [
      { id: 'head', x: 0.50, y: 0.22 },
      { id: 'center', x: 0.50, y: 0.48 },
      { id: 'arms', x: 0.82, y: 0.34 },
    ],
  },
  {
    id: 'shadow',
    src: `${BASE}art/shadow-punch.jpg`,
    title: 'Sombra interior',
    short: 'Sombra',
    mode: 'contrast',
    darkCut: 72,
    lightCut: 198,
    crop: { x: 0.08, y: 0.08, w: 0.84, h: 0.84 },
    foci: [
      { id: 'inner', x: 0.64, y: 0.26 },
      { id: 'fists', x: 0.56, y: 0.34 },
      { id: 'shadow', x: 0.36, y: 0.30 },
    ],
  },
  {
    id: 'atlas',
    src: `${BASE}art/atlas.jpg`,
    title: 'Atlas',
    short: 'Atlas',
    mode: 'dark',
    darkCut: 108,
    crop: { x: 0.05, y: 0.03, w: 0.90, h: 0.94 },
    foci: [
      { id: 'sphere', x: 0.50, y: 0.26 },
      { id: 'head', x: 0.58, y: 0.46 },
      { id: 'knee', x: 0.40, y: 0.80 },
    ],
  },
];

export type Cloud = {
  xy: Float32Array;
  count: number;
};

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadArtImage(src: string) {
  const hit = imageCache.get(src);
  if (hit) return hit;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });
  imageCache.set(src, pending);
  return pending;
}

function lumAt(data: Uint8ClampedArray, i: number) {
  return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
}

function inkScore(
  lum: number,
  mode: InkMode,
  darkCut: number,
  lightCut: number,
) {
  if (mode === 'dark') {
    if (lum >= darkCut) return 0;
    return Math.min(1, (darkCut - lum) / 80);
  }
  if (mode === 'light') {
    if (lum <= lightCut) return 0;
    return Math.min(1, (lum - lightCut) / 90);
  }
  if (lum <= darkCut) return Math.min(1, (darkCut - lum) / 70);
  if (lum >= lightCut) return Math.min(1, (lum - lightCut) / 50);
  return 0;
}

export function sampleInk(
  img: HTMLImageElement,
  count: number,
  mode: InkMode,
  crop: Crop = { x: 0, y: 0, w: 1, h: 1 },
  cuts: { darkCut?: number; lightCut?: number } = {},
): Cloud {
  const maxSide = 520;
  const srcW = Math.max(1, img.naturalWidth * crop.w);
  const srcH = Math.max(1, img.naturalHeight * crop.h);
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const w = Math.max(24, Math.round(srcW * scale));
  const h = Math.max(24, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { xy: new Float32Array(0), count: 0 };
  ctx.drawImage(
    img,
    img.naturalWidth * crop.x,
    img.naturalHeight * crop.y,
    srcW,
    srcH,
    0,
    0,
    w,
    h,
  );
  const { data } = ctx.getImageData(0, 0, w, h);
  const darkCut = cuts.darkCut ?? 120;
  const lightCut = cuts.lightCut ?? 150;

  const ink: number[] = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const lum = lumAt(data, i);
      const score = inkScore(lum, mode, darkCut, lightCut);
      if (score <= 0.08) continue;
      ink.push(x, y);
    }
  }

  if (ink.length < 8) return { xy: new Float32Array(0), count: 0 };

  const inkCount = ink.length / 2;
  const order = Array.from({ length: inkCount }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  const xy = new Float32Array(count * 2);
  for (let p = 0; p < count; p++) {
    const idx = order[p % inkCount];
    const x = ink[idx * 2] + (Math.random() - 0.5) * 0.55;
    const y = ink[idx * 2 + 1] + (Math.random() - 0.5) * 0.55;
    xy[p * 2] = x / w;
    xy[p * 2 + 1] = y / h;
  }
  return { xy: sortCloud(xy, count), count };
}

export function sortCloud(xy: Float32Array, count: number) {
  const order = Array.from({ length: count }, (_, i) => i);
  let cx = 0, cy = 0;
  for (let i = 0; i < count; i++) {
    cx += xy[i * 2];
    cy += xy[i * 2 + 1];
  }
  cx /= Math.max(1, count);
  cy /= Math.max(1, count);
  order.sort((a, b) => {
    const aa = Math.atan2(xy[a * 2 + 1] - cy, xy[a * 2] - cx);
    const bb = Math.atan2(xy[b * 2 + 1] - cy, xy[b * 2] - cx);
    if (aa !== bb) return aa - bb;
    const da = (xy[a * 2] - cx) ** 2 + (xy[a * 2 + 1] - cy) ** 2;
    const db = (xy[b * 2] - cx) ** 2 + (xy[b * 2 + 1] - cy) ** 2;
    return da - db;
  });
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const s = order[i];
    out[i * 2] = xy[s * 2];
    out[i * 2 + 1] = xy[s * 2 + 1];
  }
  return out;
}

export function fitCloud(
  src: Float32Array,
  count: number,
  box: { x: number; y: number; w: number; h: number },
) {
  let minX = 1, minY = 1, maxX = 0, maxY = 0;
  for (let i = 0; i < count; i++) {
    const x = src[i * 2], y = src[i * 2 + 1];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const bw = Math.max(0.04, maxX - minX);
  const bh = Math.max(0.04, maxY - minY);
  const scale = Math.min(box.w / bw, box.h / bh);
  const ox = box.x + (box.w - bw * scale) / 2 - minX * scale;
  const oy = box.y + (box.h - bh * scale) / 2 - minY * scale;
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    out[i * 2] = src[i * 2] * scale + ox;
    out[i * 2 + 1] = src[i * 2 + 1] * scale + oy;
  }
  return out;
}

export function lerpCloud(a: Float32Array, b: Float32Array, t: number, out: Float32Array) {
  const n = Math.min(a.length, b.length, out.length);
  const u = t < 0 ? 0 : t > 1 ? 1 : t;
  for (let i = 0; i < n; i++) out[i] = a[i] + (b[i] - a[i]) * u;
  return out;
}

export function valueNoise(x: number, y: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const h = (ix: number, iy: number) => {
    const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function particleBudget(width: number) {
  if (width < 380) return 3200;
  if (width < 800) return 4000;
  return 4800;
}

export function cloudBounds(src: Float32Array, count: number) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = src[i * 2], y = src[i * 2 + 1];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

export function mapFocus(
  focus: Focus,
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
) {
  return {
    x: bounds.minX + focus.x * (bounds.maxX - bounds.minX),
    y: bounds.minY + focus.y * (bounds.maxY - bounds.minY),
  };
}

export function liveFoci(px: Float32Array, py: Float32Array, count: number) {
  const bounds = cloudBoundsFromLive(px, py, count);
  const h = Math.max(1, bounds.maxY - bounds.minY);
  const band = (y0: number, y1: number) => {
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < count; i++) {
      const t = (py[i] - bounds.minY) / h;
      if (t >= y0 && t <= y1) {
        sx += px[i];
        sy += py[i];
        n++;
      }
    }
    if (!n) return { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 };
    return { x: sx / n, y: sy / n };
  };
  return [band(0, 0.22), band(0.34, 0.62), band(0.68, 1)];
}

function cloudBoundsFromLive(px: Float32Array, py: Float32Array, count: number) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    if (px[i] < minX) minX = px[i];
    if (py[i] < minY) minY = py[i];
    if (px[i] > maxX) maxX = px[i];
    if (py[i] > maxY) maxY = py[i];
  }
  return { minX, minY, maxX, maxY };
}
