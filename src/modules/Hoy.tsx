import { useEffect, useState } from 'react';
import CaidaAscenso from '../components/CaidaAscenso';
import Timer from '../components/Timer';
import Agenda from '../components/Agenda';
import Resumen from '../components/Resumen';
import Check from '../components/Check';
import Burst from '../components/Burst';
import Pulse from '../components/Pulse';
import Num from '../components/Num';
import { EMPTY_PROFILE, usePersist, type Mission, type Mode, type Profile } from '../store';
import { pushToast } from '../lib/toast';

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
  const [q, setQ] = useState(0), [active, setActive] = useState<Mission | null>(null), [burst, setBurst] = useState(false), [pulse, setPulse] = useState(false);
  const [mode, setMode] = usePersist<Mode>('btw.mode', 'supervivencia');
  const [profile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const full = mode === 'uno';
  const done = missions.filter(m => m.done).length;
  const progress = missions.length ? (done / missions.length) * 100 : 0;
  const mark = (id: number, nextDone: boolean) => {
    const prev = missions.find(m => m.id === id)?.done ?? false;
    setMissions(l => l.map(m => (m.id === id ? { ...m, done: nextDone } : m)));
    pushToast(nextDone ? 'Misión marcada' : 'Misión reabierta', () => setMissions(l => l.map(m => (m.id === id ? { ...m, done: prev } : m))));
  };
  const next = missions.find(m => !m.done);
  useEffect(() => {
    if (missions.length && done === missions.length) {
      setBurst(true);
      setPulse(true);
      const id = window.setTimeout(() => setBurst(false), 800);
      return () => clearTimeout(id);
    }
  }, [done, missions.length]);

  return (
    <section className="stagger relative space-y-3">
      <Burst show={burst} />
      <Pulse show={pulse} onDone={() => setPulse(false)} />
      <header className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="label">Hoy</p>
          <h1 className="display truncate text-3xl font-semibold">{profile.name ? profile.name : 'Born To Win'}</h1>
        </div>
        {profile.goal && <p className="max-w-[46%] truncate text-right text-xs text-white/50">{profile.goal}</p>}
      </header>
      <CaidaAscenso progress={progress} beat={mode} />
      <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-1 bg-white" style={{ width: `${progress}%` }} /></div>
      <div className="flex justify-end"><button className="ghost !min-h-[36px] px-3 text-[11px]" onClick={() => setPulse(true)}>Pulso</button></div>
      <button className="card tilt w-full text-center" onClick={() => setQ((q + 1) % QUOTES.length)}>
        <span key={q} className="display block text-2xl leading-tight">{QUOTES[q][0]}</span>
        <span className="mt-1 block text-xs text-white/50">{QUOTES[q][1]}</span>
      </button>
      {profile.why && <p className="px-1 text-xs text-white/50">¿Por qué? {profile.why}</p>}
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 font-semibold">Misiones <Num value={done} />/{missions.length}</h2>
        <div className="flex shrink-0 rounded-full border border-white/15 p-0.5">
          <button className={`hit rounded-full px-2.5 text-[11px] ${!full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('supervivencia')}>Supervivencia</button>
          <button className={`hit rounded-full px-2.5 text-[11px] ${full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('uno')}>1%</button>
        </div>
      </div>
      {next && <button className="btn w-full" onClick={() => setActive(next)}>Siguiente misión</button>}
      {missions.map(m => (
        <article key={m.id} className="card tilt">
          <div className="flex items-start gap-2">
            <Check on={m.done} label={full ? m.full : m.easy} onChange={v => mark(m.id, v)} />
            <span className={`min-w-0 pt-2 text-sm ${m.done ? 'text-white/40 line-through' : ''}`}>{full ? m.full : m.easy}</span>
          </div>
          <details className="mt-1 text-xs text-white/50"><summary>¿Por qué?</summary>{m.why}</details>
          {!m.done && m.id !== next?.id && <button className="ghost mt-2 w-full" onClick={() => setActive(m)}>Empezar</button>}
        </article>
      ))}
      <Agenda />
      <Resumen onReset={() => { setMissions(l => l.map(m => ({ ...m, done: false }))); setMode('supervivencia'); pushToast('Sistema reiniciado'); }} onTab={onTab} />
      {active && <Timer title={full ? active.full : active.easy} seconds={full ? active.fullSec : active.easySec}
        onDone={() => { mark(active.id, true); setActive(null); }} onClose={() => setActive(null)} />}
    </section>
  );
}
