import { useState } from 'react';
import CaidaAscenso from '../components/CaidaAscenso';
import Timer from '../components/Timer';
import Agenda from '../components/Agenda';
import Resumen from '../components/Resumen';
import { EMPTY_PROFILE, usePersist, type Mission, type Mode, type Profile } from '../store';

const QUOTES = [
  ['Construye, destruye, repara.', 'Kenji Nakamura'],
  ['Dios moverá el mar. Nosotros te damos la barca. Tú solo tienes que remar.', 'BTW'],
  ['Be impatient with actions, but patient with results.', 'Naval Ravikant'],
];

export default function Hoy({ missions, setMissions, onTab }: {
  missions: Mission[];
  setMissions: (f: (m: Mission[]) => Mission[]) => void;
  onTab: (t: 'Hoy' | 'Salud' | 'Finanzas' | 'Mente') => void;
}) {
  const [q, setQ] = useState(0), [active, setActive] = useState<Mission | null>(null);
  const [mode, setMode] = usePersist<Mode>('btw.mode', 'supervivencia');
  const [profile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const full = mode === 'uno';
  const mark = (id: number, done: boolean) => setMissions(l => l.map(m => (m.id === id ? { ...m, done } : m)));
  const next = missions.find(m => !m.done);

  return (
    <section className="space-y-3">
      <header className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">Hoy</p>
          <h1 className="truncate text-xl font-bold">{profile.name ? profile.name : 'Born To Win'}</h1>
        </div>
        {profile.goal && <p className="max-w-[46%] truncate text-right text-xs text-white/50">{profile.goal}</p>}
      </header>
      <CaidaAscenso />
      <button className="card w-full text-center" onClick={() => setQ((q + 1) % QUOTES.length)}>
        <span className="block font-serif text-lg">{QUOTES[q][0]}</span>
        <span className="text-xs text-white/50">{QUOTES[q][1]}</span>
      </button>
      {profile.why && <p className="px-1 text-xs text-white/50">¿Por qué? {profile.why}</p>}
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 font-semibold">Misiones {missions.filter(m => m.done).length}/{missions.length}</h2>
        <div className="flex shrink-0 rounded-full border border-white/15 p-0.5">
          <button className={`min-h-[32px] rounded-full px-2.5 text-[11px] ${!full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('supervivencia')}>Supervivencia</button>
          <button className={`min-h-[32px] rounded-full px-2.5 text-[11px] ${full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('uno')}>1%</button>
        </div>
      </div>
      {next && <button className="btn w-full" onClick={() => setActive(next)}>Siguiente misión</button>}
      {missions.map(m => (
        <article key={m.id} className="card">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 accent-white" checked={m.done} onChange={e => mark(m.id, e.target.checked)} />
            <span className={`min-w-0 text-sm ${m.done ? 'text-white/40 line-through' : ''}`}>{full ? m.full : m.easy}</span>
          </label>
          <details className="mt-1 text-xs text-white/50"><summary>¿Por qué?</summary>{m.why}</details>
          {!m.done && m.id !== next?.id && <button className="ghost mt-2 w-full" onClick={() => setActive(m)}>Empezar</button>}
        </article>
      ))}
      <Agenda />
      <Resumen onReset={() => { setMissions(l => l.map(m => ({ ...m, done: false }))); setMode('supervivencia'); }} onTab={onTab} />
      {active && <Timer title={full ? active.full : active.easy} seconds={full ? active.fullSec : active.easySec}
        onDone={() => { mark(active.id, true); setActive(null); }} onClose={() => setActive(null)} />}
    </section>
  );
}
