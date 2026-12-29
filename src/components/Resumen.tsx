import { useState } from 'react';
import Matrix from './Matrix';
import { migrate } from '../migrate';
import { EMPTY_HEALTH, HABITS, day, money, usePersist, type Mission, type Tx } from '../store';
export default function Resumen({ onReset }: { onReset: () => void }) {
  const [txs] = usePersist<Tx[]>('btw.txs', []), [opening] = usePersist('btw.opening', 0);
  const [health] = usePersist('btw.health', EMPTY_HEALTH), [habits] = usePersist('btw.habits', HABITS);
  const [fruits] = usePersist<Record<string, number>>('btw.fruits', { domo: 40 });
  const [missions] = usePersist<Mission[]>('btw.missions', []);
  const [fails, setFails] = usePersist<{ date: string; note: string }[]>('btw.fails', []);
  const [note, setNote] = useState(''), [old, setOld] = useState(''), [msg, setMsg] = useState('');
  const h = health.date === day() ? health : EMPTY_HEALTH;
  const balance = txs.reduce((a, t) => a + (t.type === 'inc' ? t.amount : -t.amount), opening);
  return <>
    <div className="card"><h2 className="font-semibold">Realidad</h2><p className="text-sm">{missions.filter(m => !m.done).length} misiones sin marcar. Domo registrado al {fruits.domo ?? 0}%.</p></div>
    <form className="card space-y-2" onSubmit={e => { e.preventDefault(); setFails([{ date: day(), note: note.trim() }, ...fails]); setNote(''); onReset(); }}>
      <h2 className="font-semibold">Reiniciar sistema</h2><p className="text-xs text-white/50">Try → Fail → Experience. Sin culpa: desmarcas las misiones y vuelves a lo mínimo.</p>
      <input className="field" placeholder="¿Qué aprendiste? (opcional)" aria-label="Aprendizaje" value={note} onChange={e => setNote(e.target.value)} />
      <button className="btn">Reiniciar</button><p className="text-xs">Experiencias: {fails.length}</p>
      {fails.slice(0, 3).map((f, i) => f.note && <p key={i} className="text-xs text-white/50">{f.date}: {f.note}</p>)}</form>
    <div className="card space-y-2 text-sm"><h2 className="font-semibold">Resumen del día</h2>
      <p>Economía: {money(balance)}</p><p>Salud: {h.kcal} kcal, {h.prot} g proteína, {h.water} L</p>
      <p>Objetivos: Domo {fruits.domo ?? 0}%{['moto', 'casa', 'familia'].filter(k => k in fruits).map(k => `, ${k} ${fruits[k]}%`)}</p>
      <Matrix dates={habits.flatMap(x => x.dates)} /></div>
    <details className="card"><summary className="text-sm">Importar datos del HTML anterior</summary>
      <textarea className="field my-2" aria-label="JSON anterior" placeholder="Pega el valor de btw_fold6_v5" value={old} onChange={e => setOld(e.target.value)} />
      <button className="ghost" onClick={() => migrate(old, true) ? location.reload() : setMsg('Ese texto no es un respaldo válido.')}>Importar y reemplazar</button><p className="text-xs">{msg}</p></details>
  </>;
}
