import { useEffect, useState } from 'react';
import Timer from './Timer';
import { day, usePersist } from '../store';
type Block = { id: number; date: string; time: string; title: string; min: number; done: boolean };
const slot = (t: string) => t < '12:00' ? 'Mañana' : t < '19:00' ? 'Tarde' : 'Noche';
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export default function Agenda() {
  const [all, setAll] = usePersist<Block[]>('btw.agenda', []);
  const [filter, setFilter] = useState('Todo'), [run, setRun] = useState<Block | null>(null), [, tick] = useState(0);
  const [time, setTime] = useState(''), [title, setTitle] = useState(''), [min, setMin] = useState('');
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 15000); return () => clearInterval(id); }, []);
  const list = all.filter(b => b.date === day() && !b.done && (filter === 'Todo' || slot(b.time) === filter)).sort((a, b) => a.time.localeCompare(b.time));
  const next = list[0], now = new Date().getHours() * 60 + new Date().getMinutes();
  const state = !next ? '' : now < mins(next.time) ? 'Pendiente' : now < mins(next.time) + next.min ? 'En curso' : 'Atrasado';
  const patch = (id: number, p: Partial<Block>) => setAll(all.map(b => b.id === id ? { ...b, ...p } : b));
  return <div className="card space-y-2"><h2 className="font-semibold">Siguiente bloque</h2>
    <div className="flex gap-1">{['Todo', 'Mañana', 'Tarde', 'Noche'].map(s => <button key={s} className={`${s === filter ? 'ghost bg-white/15' : 'ghost'} min-w-0 flex-1 !px-1`} onClick={() => setFilter(s)}>{s}</button>)}</div>
    {next ? <><p className="text-xs text-white/50">{state}{state === 'Atrasado' && ': puedes empezarlo ahora o moverlo'}</p>
      <p className="text-sm">{next.time}, {next.title} ({next.min} min)</p>
      <div className="flex gap-2"><button className="btn" onClick={() => setRun(next)}>Empezar</button>
        {state === 'Atrasado' && <button className="ghost" onClick={() => { const m = Math.min(now + 60, 1439); patch(next.id, { time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }); }}>Mover</button>}</div></>
      : <p className="text-xs text-white/50">Sin bloques. Agrega uno.</p>}
    <details><summary className="text-xs">Agregar bloque</summary>
      <form className="mt-2 space-y-2" onSubmit={e => { e.preventDefault(); setAll([...all, { id: Date.now(), date: day(), time, title: title.trim(), min: Number(min), done: false }]); setTitle(''); }}>
        <input className="field" type="time" required aria-label="Hora" value={time} onChange={e => setTime(e.target.value)} />
        <input className="field" required placeholder="Título" aria-label="Título" value={title} onChange={e => setTitle(e.target.value)} />
        <input className="field" type="number" min="1" required placeholder="Minutos" aria-label="Minutos" value={min} onChange={e => setMin(e.target.value)} />
        <button className="ghost">Guardar bloque</button></form></details>
    {run && <Timer title={run.title} seconds={run.min * 60} onDone={() => { patch(run.id, { done: true }); setRun(null); }} onClose={() => setRun(null)} />}
  </div>;
}
