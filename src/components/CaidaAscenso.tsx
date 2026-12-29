import { useEffect, useState } from 'react';
type P = [number, number];
// cabeza, cuello, cadera, rodilla, pie, codo, mano
const FALL: P[] = [[78,52],[68,62],[56,100],[64,135],[58,170],[74,90],[78,116]];
const RISE: P[] = [[66,22],[60,38],[58,95],[60,132],[58,170],[52,68],[52,98]];
const BONES = [[1,2,11],[2,3,8],[3,4,5],[1,5,4],[5,6,3]];
const FRAMES = 36, FPS = 12;
const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) - 0.5; };

function Figure({ t, seed }: { t: number; seed: number }) {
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
  return <path d={d} fill="none" stroke="#fff" strokeWidth=".7" strokeLinecap="round" />;
}

export default function CaidaAscenso() {
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [f, setF] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setF(n => n + 1), 1000 / FPS);
    return () => clearInterval(id);
  }, [reduced]);
  const c = f % (FRAMES * 2); // 3 s sube, 3 s se sostiene
  const k = Math.min(c / (FRAMES - 1), 1), t = k * k * (3 - 2 * k);
  return (
    <svg viewBox={reduced ? '0 0 240 180' : '0 0 120 180'} className="mx-auto h-48 w-full" role="img" aria-label="De la caída al ascenso">
      {reduced ? <><Figure t={0} seed={1} /><g transform="translate(120 0)"><Figure t={1} seed={2} /></g></> : <Figure t={t} seed={f % 3 * 97} />}
      <path d={`M10 174H${reduced ? 230 : 110}`} stroke="#fff" strokeOpacity=".35" />
    </svg>
  );
}
