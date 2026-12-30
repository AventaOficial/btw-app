import { useEffect, useState } from 'react';
import Timer from './Timer';
import { day, usePersist } from '../store';
import { pushToast } from '../lib/toast';
type Block = { id: number; date: string; time: string; title: string; min: number; done: boolean };
const slot = (t: string) => t < '12:00' ? 'Mañana' : t < '19:00' ? 'Tarde' : 'Noche';
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export default function Agenda() {
  const [all, setAll] = usePersist<Block[]>('btw.agenda', []);
  const [filter, setFilter] = useState('Todo'), [run, setRun] = useState<Block | null>(null), [, tick] = useState(0);
  const [time, setTime] = useState(''), [title, setTitle] = useState(''), [min, setMin] = useState('');
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 15000); return () => clearInterval(id); }, []);
  const today = all.filter(b => b.date === day() && (filter === 'Todo' || slot(b.time) === filter)).sort((a, b) => a.time.localeCompare(b.time));
  const list = today.filter(b => !b.done);
  const done = today.filter(b => b.done);
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const stateOf = (b: Block) => now < mins(b.time) ? 'Pendiente' : now < mins(b.time) + b.min ? 'En curso' : 'Atrasado';
  const patch = (id: number, p: Partial<Block>) => setAll(all.map(b => b.id === id ? { ...b, ...p } : b));
  return <div className="card space-y-2"><h2 className="font-semibold">Agenda de hoy</h2>
    <div className="flex gap-1">{['Todo', 'Mañana', 'Tarde', 'Noche'].map(s => <button key={s} className={`${s === filter ? 'ghost bg-white/15' : 'ghost'} min-w-0 flex-1 !px-1`} onClick={() => setFilter(s)}>{s}</button>)}</div>
    {!list.length && <p className="text-xs text-white/50">Sin bloques pendientes. Agrega uno.</p>}
    {list.map(b => {
      const state = stateOf(b);
      return <article key={b.id} className="space-y-2 border-t border-white/10 pt-2 first:border-0 first:pt-0">
        <p className="text-xs text-white/50">{state}{state === 'Atrasado' && ': puedes empezarlo ahora o moverlo'}</p>
        <p className="text-sm">{b.time}, {b.title} ({b.min} min)</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setRun(b)}>Empezar</button>
          {state === 'Atrasado' && <button className="ghost" onClick={() => { const m = Math.min(now + 60, 1439); patch(b.id, { time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }); pushToast('Bloque reubicado'); }}>Mover</button>}
          <button className="ghost" onClick={() => {
            const prev = all;
            setAll(all.filter(x => x.id !== b.id));
            pushToast('Bloque quitado', () => setAll(prev));
          }}>Quitar</button>
        </div>
      </article>;
    })}
    {!!done.length && <details><summary className="text-xs text-white/50">Hechos hoy · {done.length}</summary>
      {done.map(b => <p key={b.id} className="mt-1 text-xs text-white/40 line-through">{b.time}, {b.title}</p>)}
    </details>}
    <details><summary className="text-xs">Agregar bloque</summary>
      <form className="mt-2 space-y-2" onSubmit={e => { e.preventDefault(); setAll([...all, { id: Date.now(), date: day(), time, title: title.trim(), min: Number(min), done: false }]); setTitle(''); pushToast('Bloque guardado'); }}>
        <input className="field" type="time" required aria-label="Hora" value={time} onChange={e => setTime(e.target.value)} />
        <input className="field" required placeholder="Título" aria-label="Título" value={title} onChange={e => setTitle(e.target.value)} />
        <input className="field" type="number" min="1" required placeholder="Minutos" aria-label="Minutos" value={min} onChange={e => setMin(e.target.value)} />
        <button className="ghost">Guardar bloque</button></form></details>
    {run && <Timer title={run.title} seconds={run.min * 60} onDone={() => { patch(run.id, { done: true }); setRun(null); }} onClose={() => setRun(null)} />}
  </div>;
}
