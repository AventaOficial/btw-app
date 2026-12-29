import { usePersist } from '../store';
const FRUITS = [
  { id: 'domo', name: 'Domo $90k', d: 'M10 70H110M20 70C20 0 100 0 100 70M20 70L40 30L60 70L80 30L100 70M40 30H80L60 17Z' },
  { id: 'moto', name: 'Moto', d: 'M10 55a15 15 0 1 0 30 0a15 15 0 1 0-30 0M80 55a15 15 0 1 0 30 0a15 15 0 1 0-30 0M25 55L48 35H75L95 55M48 35L62 55H25M75 35L70 22H82' },
  { id: 'casa', name: 'Casa', d: 'M10 70H110M25 70V38L60 12L95 38V70M50 70V48H70V70M32 45H43V56H32ZM77 45H88V56H77Z' },
  { id: 'familia', name: 'Familia', d: 'M25 22a8 8 0 1 0 1 0M25 38V55L17 70M25 55L33 70M60 40a6 6 0 1 0 1 0M60 52V62L54 70M60 62L66 70M95 22a8 8 0 1 0 1 0M95 38V55L87 70M95 55L103 70M25 44L60 56L95 44' },
];
export default function Frutos() {
  const [p, setP] = usePersist<Record<string, number>>('btw.fruits', { domo: 40 });
  return <section className="space-y-3"><h1 className="text-xl font-bold">Frutos</h1>
    {FRUITS.map(f => <article key={f.id} className="card">
      <div className="flex justify-between text-sm"><span>{f.name}</span><span>{f.id in p ? `${p[f.id]}%` : 'Sin avance registrado'}</span></div>
      <svg viewBox="0 0 120 80" className="my-2 h-24 w-full" fill="none" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d={f.d} stroke="#fff" strokeOpacity=".15" />
        <path d={f.d} stroke="#fff" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - (p[f.id] ?? 0)} className="transition-[stroke-dashoffset] duration-1000 ease-[steps(15)] motion-reduce:transition-none" />
      </svg>
      <input type="range" step="5" className="w-full accent-white" aria-label={`Avance de ${f.name}`} value={p[f.id] ?? 0} onChange={e => setP({ ...p, [f.id]: Number(e.target.value) })} />
    </article>)}
  </section>;
}
