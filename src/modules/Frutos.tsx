import HatchMotion from '../components/HatchMotion';
import Num from '../components/Num';
import { EMPTY_FRUITS, SEED, fruitProgress, usePersist, type FruitId, type Mission } from '../store';

const FRUITS: { id: FruitId; name: string }[] = [
  { id: 'domo', name: 'Domo $90k' },
  { id: 'moto', name: 'Moto' },
  { id: 'casa', name: 'Casa' },
  { id: 'familia', name: 'Familia' },
];

export default function Frutos() {
  const [p, setP] = usePersist<Record<string, number>>('btw.fruits', EMPTY_FRUITS);
  const [missions] = usePersist<Mission[]>('btw.missions', SEED);
  return <section className="stagger space-y-3">
    <h1 className="display text-3xl font-semibold">Frutos</h1>
    <p className="text-xs text-white/50">El trazo solo avanza con datos registrados o misiones marcadas.</p>
    {FRUITS.map(f => {
      const value = fruitProgress(f.id, p, missions);
      return <article key={f.id} className="card tilt">
        <div className="flex justify-between gap-2 text-sm"><span>{f.name}</span><span>{value == null ? 'Sin avance registrado' : <><Num value={value} />%</>}</span></div>
        <HatchMotion scene="fruto" fruit={f.id} progress={value ?? 0} fps={12} />
        <input type="range" step="5" min="0" max="100" className="w-full accent-white" aria-label={`Avance de ${f.name}`} value={p[f.id] ?? 0} onChange={e => setP({ ...p, [f.id]: Number(e.target.value) })} />
      </article>;
    })}
  </section>;
}
