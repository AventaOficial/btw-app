import { useEffect, useState } from 'react';
import CaidaAscenso from '../components/CaidaAscenso';
import Timer from '../components/Timer';
import Agenda from '../components/Agenda';
import Resumen from '../components/Resumen';
import Check from '../components/Check';
import Burst from '../components/Burst';
import Num from '../components/Num';
import { EMPTY_PROFILE, usePersist, type FruitId, type Mission, type Mode, type Profile } from '../store';
import { pushToast } from '../lib/toast';

const QUOTES = [
  ['Construye, destruye, repara.', 'Kenji Nakamura'],
  ['Dios moverá el mar. Nosotros te damos la barca. Tú solo tienes que remar.', 'BTW'],
  ['Be impatient with actions, but patient with results.', 'Naval Ravikant'],
];
const FRUITS: { id: FruitId | ''; name: string }[] = [
  { id: '', name: 'Sin fruto' }, { id: 'domo', name: 'Domo' }, { id: 'moto', name: 'Moto' },
  { id: 'casa', name: 'Casa' }, { id: 'familia', name: 'Familia' },
];
const blank = (): Mission => ({ id: 0, easy: '', full: '', easySec: 120, fullSec: 1200, why: '', done: false });

export default function Hoy({ missions, setMissions, onTab }: {
  missions: Mission[];
  setMissions: (f: (m: Mission[]) => Mission[]) => void;
  onTab: (t: 'Hoy' | 'Salud' | 'Finanzas' | 'Mente') => void;
}) {
  const [q, setQ] = useState(0), [active, setActive] = useState<Mission | null>(null), [burst, setBurst] = useState(false), [pulse, setPulse] = useState(0);
  const [mode, setMode] = usePersist<Mode>('btw.mode', 'supervivencia');
  const [profile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const [draft, setDraft] = useState<Mission | null>(null);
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
      setPulse(n => n + 1);
      const id = window.setTimeout(() => setBurst(false), 800);
      return () => clearTimeout(id);
    }
  }, [done, missions.length]);

  const saveDraft = () => {
    if (!draft) return;
    const easy = draft.easy.trim(), fullText = draft.full.trim();
    if (!easy && !fullText) return;
    const row: Mission = {
      ...draft,
      id: draft.id || Date.now(),
      easy: easy || fullText,
      full: fullText || easy,
      why: draft.why.trim() || 'Bajar la fricción.',
      fruit: draft.fruit || undefined,
      done: draft.id ? draft.done : false,
    };
    const prev = missions;
    setMissions(l => draft.id ? l.map(m => m.id === draft.id ? row : m) : [...l, row]);
    setDraft(null);
    pushToast(draft.id ? 'Misión actualizada' : 'Misión añadida', () => setMissions(() => prev));
  };

  return (
    <section className="stagger relative space-y-3">
      <Burst show={burst} />
      <header className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="label">Hoy</p>
          <h1 className="display truncate text-3xl font-semibold">{profile.name ? profile.name : 'Born To Win'}</h1>
        </div>
        {profile.goal && <p className="max-w-[46%] truncate text-right text-xs text-white/50">{profile.goal}</p>}
      </header>
      <CaidaAscenso progress={progress} pulse={pulse} />
      <div className="flex justify-start"><button className="ghost !min-h-[36px] px-3 text-[11px]" onClick={() => setPulse(n => n + 1)}>Pulso</button></div>
      <button className="card tilt w-full text-center" onClick={() => setQ((q + 1) % QUOTES.length)}>
        <span key={q} className="display block text-2xl leading-tight">{QUOTES[q][0]}</span>
        <span className="mt-1 block text-xs text-white/50">{QUOTES[q][1]}</span>
      </button>
      {profile.why && <p className="px-1 text-xs text-white/50">¿Por qué? {profile.why}</p>}
      <div className="bento">
        <div className="card"><p className="label">Progreso</p><p className="text-xl font-semibold"><Num value={progress} format={n => `${Math.round(n)}%`} /></p></div>
        <div className="card"><p className="label">Modo</p><p className="text-xl font-semibold">{full ? '1%' : 'Supervivencia'}</p></div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 font-semibold">Misiones <Num value={done} />/{missions.length}</h2>
        <div className="flex shrink-0 rounded-full border border-white/15 p-0.5">
          <button className={`hit rounded-full px-2.5 text-[11px] ${!full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('supervivencia')}>Supervivencia</button>
          <button className={`hit rounded-full px-2.5 text-[11px] ${full ? 'bg-white/15' : 'text-white/50'}`} onClick={() => setMode('uno')}>1%</button>
        </div>
      </div>
      {!missions.length && <p className="card text-xs text-white/50">Sin misiones. Añade la primera para empezar el día.</p>}
      {next && <button className="btn w-full" onClick={() => setActive(next)}>Siguiente misión</button>}
      {missions.map(m => (
        <article key={m.id} className="card tilt">
          <div className="flex items-start gap-2">
            <Check on={m.done} label={full ? m.full : m.easy} onChange={v => mark(m.id, v)} />
            <span className={`min-w-0 pt-2 text-sm ${m.done ? 'text-white/40 line-through' : ''}`}>{full ? m.full : m.easy}</span>
          </div>
          <details className="mt-1 text-xs text-white/50"><summary>¿Por qué?</summary>{m.why}</details>
          <div className="mt-2 flex gap-2">
            {!m.done && m.id !== next?.id && <button className="ghost min-w-0 flex-1" onClick={() => setActive(m)}>Empezar</button>}
            <button className="ghost min-w-0 flex-1" onClick={() => setDraft({ ...m })}>Editar</button>
            <button className="ghost min-w-0 flex-1" onClick={() => {
              const prev = missions;
              setMissions(l => l.filter(x => x.id !== m.id));
              pushToast('Misión eliminada', () => setMissions(() => prev));
            }}>Quitar</button>
          </div>
        </article>
      ))}
      {draft ? <form className="card space-y-2" onSubmit={e => { e.preventDefault(); saveDraft(); }}>
        <p className="label">{draft.id ? 'Editar misión' : 'Nueva misión'}</p>
        <input className="field" required placeholder="Supervivencia (mínimo)" aria-label="Supervivencia" value={draft.easy} onChange={e => setDraft({ ...draft, easy: e.target.value })} />
        <input className="field" placeholder="Modo 1% (meta real)" aria-label="Modo 1%" value={draft.full} onChange={e => setDraft({ ...draft, full: e.target.value })} />
        <input className="field" placeholder="¿Por qué?" aria-label="¿Por qué?" value={draft.why} onChange={e => setDraft({ ...draft, why: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input className="field" type="number" min="1" aria-label="Segundos supervivencia" value={draft.easySec} onChange={e => setDraft({ ...draft, easySec: Number(e.target.value) || 120 })} />
          <input className="field" type="number" min="1" aria-label="Segundos 1%" value={draft.fullSec} onChange={e => setDraft({ ...draft, fullSec: Number(e.target.value) || 1200 })} />
        </div>
        <select className="field" aria-label="Fruto" value={draft.fruit ?? ''} onChange={e => setDraft({ ...draft, fruit: e.target.value || undefined })}>
          {FRUITS.map(f => <option key={f.name} value={f.id}>{f.name}</option>)}
        </select>
        <div className="flex gap-2">
          <button className="btn flex-1">Guardar</button>
          <button type="button" className="ghost flex-1" onClick={() => setDraft(null)}>Cancelar</button>
        </div>
      </form> : <button className="ghost w-full" onClick={() => setDraft(blank())}>Añadir misión</button>}
      <Agenda />
      <Resumen onReset={() => { setMissions(l => l.map(m => ({ ...m, done: false }))); setMode('supervivencia'); pushToast('Sistema reiniciado'); }} onTab={onTab} />
      {active && <Timer title={full ? active.full : active.easy} seconds={full ? active.fullSec : active.easySec}
        onDone={() => { mark(active.id, true); setActive(null); }} onClose={() => setActive(null)} />}
    </section>
  );
}
