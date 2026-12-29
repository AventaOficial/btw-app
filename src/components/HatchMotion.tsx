import { useEffect, useRef, useState } from 'react';
import type { FruitId } from '../store';

export type HatchScene = 'caida-ascenso' | 'fruto';
export type HatchMotionProps = {
  /** Escena de trazo: ciclo Caída→Ascenso o construcción de un Fruto. */
  scene: HatchScene;
  /** Avance registrado 0–100. En frutos recorta el trazo; en caída-ascenso interpola la pose. */
  progress?: number;
  fruit?: FruitId;
  /** Fotogramas por segundo. Se limita a 12–18. */
  fps?: number;
  className?: string;
  label?: string;
};

type P = [number, number];
const FALL: P[] = [[78, 52], [68, 62], [56, 100], [64, 135], [58, 170], [74, 90], [78, 116]];
const RISE: P[] = [[66, 22], [60, 38], [58, 95], [60, 132], [58, 170], [52, 68], [52, 98]];
const BONES: [number, number, number][] = [[1, 2, 11], [2, 3, 8], [3, 4, 5], [1, 5, 4], [5, 6, 3]];
const FRUIT_PATH: Record<FruitId, string> = {
  domo: 'M10 70H110M20 70C20 0 100 0 100 70M20 70L40 30L60 70L80 30L100 70M40 30H80L60 17Z',
  moto: 'M10 55a15 15 0 1 0 30 0a15 15 0 1 0-30 0M80 55a15 15 0 1 0 30 0a15 15 0 1 0-30 0M25 55L48 35H75L95 55M48 35L62 55H25M75 35L70 22H82',
  casa: 'M10 70H110M25 70V38L60 12L95 38V70M50 70V48H70V70M32 45H43V56H32ZM77 45H88V56H77Z',
  familia: 'M25 22a8 8 0 1 0 1 0M25 38V55L17 70M25 55L33 70M60 40a6 6 0 1 0 1 0M60 52V62L54 70M60 62L66 70M95 22a8 8 0 1 0 1 0M95 38V55L87 70M95 55L103 70M25 44L60 56L95 44',
};
const FRAMES = 24;
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) - 0.5; };
const clampFps = (n: number) => Math.min(18, Math.max(12, Math.round(n)));

function hatchFigure(t: number, seed: number) {
  const p = FALL.map((a, i) => [a[0] + (RISE[i][0] - a[0]) * t, a[1] + (RISE[i][1] - a[1]) * t] as P);
  let d = '';
  BONES.forEach(([a, b, w], k) => {
    const [x1, y1] = p[a], [x2, y2] = p[b], len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u, j = noise(seed + k * 31 + i) * 5;
      d += `M${x + nx * w + j} ${y + ny * w}L${x - nx * w} ${y - ny * w + j}`;
    }
  });
  for (let i = 0; i < 12; i++) {
    const j = noise(seed + i) * 3, r = 10 - (i % 4);
    d += `M${p[0][0] - r + j} ${p[0][1]}a${r} ${r + 2} ${i * 15} 1 0 ${r * 2} ${j}a${r} ${r + 2} 0 1 0 ${-r * 2} ${-j}`;
  }
  return d;
}

function hatchFruit(fruit: FruitId, progress: number, seed: number) {
  const p = Math.max(0, Math.min(100, progress)) / 100;
  let hatch = '';
  const lines = Math.round(6 + p * 16);
  for (let i = 0; i < lines; i++) {
    const y = 12 + i * (56 / Math.max(lines - 1, 1)) + noise(seed + i) * 1.4;
    const x1 = 14 + noise(seed + i * 3) * 3, x2 = 14 + 92 * Math.max(0.12, p) + noise(seed + i * 7) * 2;
    hatch += `M${x1} ${y}L${x2} ${y + 8 + noise(seed + i) * 2}`;
    if (p > 0.45) hatch += `M${x1 + 6} ${y + 10}L${x2 - 4} ${y - 2}`;
  }
  return { path: FRUIT_PATH[fruit], hatch, p };
}

export default function HatchMotion({ scene, progress = 0, fruit = 'domo', fps = 12, className, label }: HatchMotionProps) {
  const host = useRef<HTMLDivElement>(null);
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(true);
  const [frame, setFrame] = useState(0);
  const rate = clampFps(fps);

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

  const seed = reduced ? 1 : frame % 3 * 97;
  const aria = label ?? (scene === 'caida-ascenso' ? 'De la caída al ascenso' : `Fruto ${fruit}`);

  if (scene === 'fruto') {
    const { path, hatch, p } = hatchFruit(fruit, progress, seed);
    return (
      <div ref={host} className={className}>
        <svg viewBox="0 0 120 80" className="h-24 w-full" fill="none" stroke="#fff" strokeLinecap="round" role="img" aria-label={aria}>
          <path d={path} strokeOpacity=".15" strokeWidth="1.5" />
          <path d={path} strokeWidth="1.5" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - p * 100} />
          <path d={hatch} strokeOpacity={0.18 + p * 0.55} strokeWidth=".7" />
        </svg>
      </div>
    );
  }

  const cycle = frame % (FRAMES * 2);
  const k = Math.min(cycle / (FRAMES - 1), 1);
  const t = reduced ? 1 : (progress > 0 ? Math.max(0, Math.min(1, progress / 100)) : k * k * (3 - 2 * k));

  return (
    <div ref={host} className={className}>
      <svg viewBox={reduced ? '0 0 240 180' : '0 0 120 180'} className="mx-auto h-48 w-full" role="img" aria-label={aria}>
        {reduced
          ? <><path d={hatchFigure(0, 1)} fill="none" stroke="#fff" strokeWidth=".7" strokeLinecap="round" /><g transform="translate(120 0)"><path d={hatchFigure(1, 2)} fill="none" stroke="#fff" strokeWidth=".7" strokeLinecap="round" /></g></>
          : <path d={hatchFigure(t, seed)} fill="none" stroke="#fff" strokeWidth=".7" strokeLinecap="round" />}
        <path d={`M10 174H${reduced ? 230 : 110}`} stroke="#fff" strokeOpacity=".35" />
      </svg>
    </div>
  );
}
