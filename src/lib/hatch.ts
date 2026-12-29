export type Pt = [number, number];

export const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

export function lerpPoly(a: Pt[], b: Pt[], t: number): Pt[] {
  const n = Math.min(a.length, b.length);
  return Array.from({ length: n }, (_, i) => [a[i][0] + (b[i][0] - a[i][0]) * t, a[i][1] + (b[i][1] - a[i][1]) * t]);
}

export function hatchPolygon(
  ctx: CanvasRenderingContext2D,
  poly: Pt[],
  seed: number,
  gap = 1.65,
  alpha = 0.92,
) {
  if (poly.length < 3) return;
  const ys = poly.map(p => p[1]);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  for (let y = minY; y <= maxY; y += gap) {
    const xs: number[] = [];
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1 || 1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const j = noise(seed + y * 3 + i) * 0.7;
      ctx.beginPath();
      ctx.moveTo(xs[i] + j * 0.3, y + j);
      ctx.lineTo(xs[i + 1] - j * 0.2, y + j * 0.35);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function groundShadow(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, seed: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 7; i++) {
    const yy = y + i * 1.3;
    const ww = w * (1 - i * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - ww / 2 + noise(seed + i) * 2, yy);
    ctx.lineTo(cx + ww / 2 + noise(seed + i + 9) * 2, yy);
    ctx.stroke();
  }
  ctx.restore();
}

const ASCII = ' .:-=+*#%@';

export function paintAscii(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, cols = 72, glow = true) {
  const rows = Math.max(28, Math.round(cols * (src.height / src.width) * 0.58));
  const tmp = document.createElement('canvas');
  tmp.width = cols; tmp.height = rows;
  const t = tmp.getContext('2d');
  if (!t) return;
  t.drawImage(src, 0, 0, cols, rows);
  const data = t.getImageData(0, 0, cols, rows).data;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = `${Math.max(6, ctx.canvas.width / cols * 0.92)}px ui-monospace, monospace`;
  ctx.textBaseline = 'top';
  if (glow) { ctx.shadowColor = 'rgba(255,255,255,0.55)'; ctx.shadowBlur = 7; }
  const cw = ctx.canvas.width / cols, ch = ctx.canvas.height / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const v = (data[i] + data[i + 1] + data[i + 2]) / 3 / 255;
      const chs = ASCII[Math.min(ASCII.length - 1, Math.floor(v * (ASCII.length - 1)))];
      if (chs !== ' ') ctx.fillText(chs, x * cw, y * ch);
    }
  }
  ctx.shadowBlur = 0;
}

/** Perfil Caída: encorvado, mirada abajo. Coordenadas en 120×210. */
export const FALL_POLY: Pt[] = [
  [58, 58], [64, 46], [74, 44], [84, 50], [90, 58], [86, 66], [78, 70],
  [76, 80], [80, 92], [78, 108], [74, 122], [72, 136],
  [78, 150], [80, 170], [86, 192], [78, 196], [70, 194],
  [68, 174], [66, 154], [62, 134], [54, 122], [46, 108], [44, 92],
  [48, 78], [54, 66], [56, 56],
];

/** Perfil Ascenso: pecho abierto, mirada arriba. */
export const RISE_POLY: Pt[] = [
  [62, 30], [70, 18], [80, 14], [88, 20], [90, 30], [84, 38], [78, 42],
  [76, 50], [84, 60], [88, 76], [86, 96], [82, 114], [80, 132],
  [84, 152], [82, 172], [90, 194], [80, 198], [72, 196],
  [70, 174], [68, 152], [66, 132], [64, 112], [64, 92],
  [66, 72], [66, 54], [64, 40],
];

export const BODY_FRONT: Pt[] = [
  [60, 8], [68, 10], [73, 18], [72, 28], [66, 34],
  [80, 38], [96, 44], [102, 54], [96, 62], [86, 60],
  [84, 74], [80, 90], [74, 104], [72, 116], [78, 128],
  [82, 150], [80, 174], [78, 200], [70, 204], [66, 198],
  [64, 174], [62, 150], [60, 132],
  [58, 150], [56, 174], [54, 198], [50, 204], [42, 200],
  [40, 174], [38, 150], [42, 128], [48, 116], [46, 104],
  [40, 90], [36, 74], [34, 60], [24, 62], [18, 54], [24, 44], [40, 38],
  [54, 34], [48, 28], [47, 18], [52, 10],
];
