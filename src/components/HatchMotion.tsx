import { useEffect, useRef, useState } from 'react';
import type { FruitId } from '../store';
import {
  BODY_FRONT, FALL_POLY, RISE_POLY, groundShadow, hatchPolygon, lerpPoly, noise, paintAscii, type Pt,
} from '../lib/hatch';

export type HatchScene = 'caida-ascenso' | 'fruto' | 'fisico';
export type HatchMode = 'trazo' | 'ascii';
export type HatchMotionProps = {
  scene: HatchScene;
  progress?: number;
  fruit?: FruitId;
  zone?: 'torso' | 'core' | 'pierna' | 'espalda' | 'brazos';
  fps?: number;
  mode?: HatchMode;
  className?: string;
  label?: string;
};

const FRUIT_POLY: Record<FruitId, Pt[]> = {
  domo: [[18, 78], [22, 52], [36, 28], [60, 16], [84, 28], [98, 52], [102, 78]],
  moto: [[18, 68], [30, 68], [36, 56], [50, 40], [72, 38], [88, 50], [100, 68], [88, 72], [70, 58], [52, 72], [34, 72]],
  casa: [[18, 78], [18, 46], [60, 16], [102, 46], [102, 78], [70, 78], [70, 54], [50, 54], [50, 78]],
  familia: [[24, 30], [34, 30], [36, 42], [42, 78], [28, 78], [22, 46], [24, 30], [54, 42], [64, 42], [68, 78], [50, 78], [54, 42], [86, 30], [96, 30], [100, 78], [84, 78], [86, 42]],
};

const clampFps = (n: number) => Math.min(18, Math.max(12, Math.round(n)));

function drawFigure(ctx: CanvasRenderingContext2D, t: number, seed: number, ox = 0) {
  const poly = lerpPoly(FALL_POLY, RISE_POLY, t).map(([x, y]) => [x + ox, y] as Pt);
  hatchPolygon(ctx, poly, seed, 1.25, 0.96);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  const foot = poly.reduce((a, p) => (p[1] > a[1] ? p : a), poly[0]);
  groundShadow(ctx, foot[0], foot[1] + 2, 36, seed);
}

function drawFruit(ctx: CanvasRenderingContext2D, fruit: FruitId, progress: number, seed: number) {
  const p = Math.max(0, Math.min(100, progress)) / 100;
  const poly = FRUIT_POLY[fruit];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 120 * Math.max(0.08, p), 90);
  ctx.clip();
  hatchPolygon(ctx, poly, seed, 1.7, 0.35 + p * 0.6);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D, zone: HatchMotionProps['zone'], seed: number) {
  hatchPolygon(ctx, BODY_FRONT, seed, 1.7, 0.55);
  const bands: Record<string, [number, number]> = {
    torso: [40, 78], core: [78, 112], pierna: [128, 200], espalda: [40, 100], brazos: [46, 96],
  };
  const [y0, y1] = bands[zone ?? 'torso'];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, ctx.canvas.width, y1 - y0);
  ctx.clip();
  hatchPolygon(ctx, BODY_FRONT, seed + 11, 1.25, 1);
  ctx.restore();
}

export default function HatchMotion({
  scene, progress = 0, fruit = 'domo', zone = 'torso', fps = 12, mode = 'trazo', className, label,
}: HatchMotionProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(true);
  const [frame, setFrame] = useState(0);
  const rate = clampFps(fps);
  const t = Math.max(0, Math.min(1, progress / 100));

  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !visible) return;
    const id = window.setInterval(() => setFrame(n => n + 1), 1000 / rate);
    return () => clearInterval(id);
  }, [reduced, visible, rate]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = scene === 'caida-ascenso' ? 240 : scene === 'fisico' ? 120 : 120;
    const h = scene === 'caida-ascenso' ? 210 : scene === 'fisico' ? 210 : 90;
    c.width = w * dpr; c.height = h * dpr;
    c.style.width = '100%'; c.style.height = 'auto';
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const seed = reduced ? 2 : frame * 1.7 + noise(frame) * 4;
    if (scene === 'caida-ascenso') {
      drawFigure(ctx, 0, reduced ? 1 : seed, 0);
      drawFigure(ctx, reduced ? 1 : t, reduced ? 3 : seed + 5, 110);
    } else if (scene === 'fruto') drawFruit(ctx, fruit, progress, seed);
    else drawBody(ctx, zone, seed);
    if (mode === 'ascii') {
      const snap = document.createElement('canvas');
      snap.width = c.width; snap.height = c.height;
      snap.getContext('2d')?.drawImage(c, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      paintAscii(ctx, snap, scene === 'caida-ascenso' ? 78 : scene === 'fisico' ? 48 : 56, mode === 'ascii');
    }
  }, [scene, progress, fruit, zone, mode, frame, reduced, t]);

  const aria = label ?? (scene === 'caida-ascenso' ? 'De la caída al ascenso' : scene === 'fisico' ? 'Físico de hoy' : `Fruto ${fruit}`);
  return (
    <div ref={host} className={`hero-stage ${className ?? ''}`}>
      <canvas ref={canvas} role="img" aria-label={aria} className="mx-auto block max-w-full" />
      {scene === 'caida-ascenso' && (
        <svg className="grain" aria-hidden="true">
          <filter id="btw-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#btw-grain)" />
        </svg>
      )}
    </div>
  );
}
