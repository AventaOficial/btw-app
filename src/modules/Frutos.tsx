import Fruit3D from '../components/Fruit3D';
import Num from '../components/Num';
import { EMPTY_FRUITS, SEED, fruitProgress, usePersist, type FruitId, type Mission } from '../store';
import { pushToast } from '../lib/toast';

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
      const overridden = f.id in p;
      return <article key={f.id} className="card tilt">
        <div className="flex justify-between gap-2 text-sm"><span>{f.name}</span><span>{value == null ? 'Sin avance registrado' : <><Num value={value} />%</>}</span></div>
        <Fruit3D fruit={f.id} progress={value ?? 0} recorded={value != null} />
        <input type="range" step="5" min="0" max="100" className="w-full accent-white" aria-label={`Avance de ${f.name}`} value={value ?? 0} onChange={e => setP({ ...p, [f.id]: Number(e.target.value) })} />
        {overridden && <button className="ghost mt-2 w-full" onClick={() => {
          const prev = p;
          const next = { ...p };
          delete next[f.id];
          setP(next);
          pushToast('Fruto sigue las misiones', () => setP(prev));
        }}>Seguir misiones</button>}
      </article>;
    })}
  </section>;
}
