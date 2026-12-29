import { useState } from 'react';
import CaidaAscenso from '../components/CaidaAscenso';
import Timer from '../components/Timer';
import Agenda from '../components/Agenda';
import Resumen from '../components/Resumen';
import type { Mission } from '../store';
const QUOTES = [['Construye, destruye, repara.', 'Kenji Nakamura'], ['Dios moverá el mar. Nosotros te damos la barca. Tú solo tienes que remar.', 'BTW'], ['Be impatient with actions, but patient with results.', 'Naval Ravikant']];
export default function Hoy({ missions, setMissions }: { missions: Mission[]; setMissions: (f: (m: Mission[]) => Mission[]) => void }) {
  const [q, setQ] = useState(0), [full, setFull] = useState(false), [active, setActive] = useState<Mission | null>(null);
  const mark = (id: number, done: boolean) => setMissions(l => l.map(m => (m.id === id ? { ...m, done } : m)));
  return (
    <section className="space-y-3">
      <CaidaAscenso />
      <button className="card w-full text-center" onClick={() => setQ((q + 1) % QUOTES.length)}>
        <span className="block font-serif text-lg">{QUOTES[q][0]}</span><span className="text-xs text-white/50">{QUOTES[q][1]}</span>
      </button>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Misiones de hoy {missions.filter(m => m.done).length}/{missions.length}</h2>
        <button className="ghost" onClick={() => setFull(!full)}>{full ? 'Modo 1%' : 'Supervivencia'}</button>
      </div>
      {missions.map(m => (
        <article key={m.id} className="card">
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 accent-white" checked={m.done} onChange={e => mark(m.id, e.target.checked)} />
            <span className={`min-w-0 text-sm ${m.done ? 'text-white/40 line-through' : ''}`}>{full ? m.full : m.easy}</span></label>
          <details className="mt-1 text-xs text-white/50"><summary>¿Por qué?</summary>{m.why}</details>
          <button className="btn mt-2 w-full" onClick={() => setActive(m)}>Empezar</button>
        </article>
      ))}
      <Agenda />
      <Resumen onReset={() => { setMissions(l => l.map(m => ({ ...m, done: false }))); setFull(false); }} />
      {active && <Timer title={full ? active.full : active.easy} seconds={full ? active.fullSec : active.easySec}
        onDone={() => { mark(active.id, true); setActive(null); }} onClose={() => setActive(null)} />}
    </section>
  );
}
