import { useState } from 'react';
import Matrix from './Matrix';
import { migrate } from '../migrate';
import {
  EMPTY_FRUITS, EMPTY_HEALTH, EMPTY_PROFILE, HABITS, SEED, day, downloadBackup, fruitProgress, money, restoreBackup, snapshotBackup, usePersist,
  type Fail, type Health, type Habit, type Mission, type Profile, type Tx,
} from '../store';

export default function Resumen({ onReset, onTab }: { onReset: () => void; onTab: (t: 'Hoy' | 'Salud' | 'Finanzas' | 'Mente') => void }) {
  const [txs] = usePersist<Tx[]>('btw.txs', []);
  const [opening] = usePersist('btw.opening', 0);
  const [health] = usePersist<Health>('btw.health', EMPTY_HEALTH);
  const [habits] = usePersist<Habit[]>('btw.habits', HABITS);
  const [fruits] = usePersist<Record<string, number>>('btw.fruits', EMPTY_FRUITS);
  const [missions] = usePersist<Mission[]>('btw.missions', SEED);
  const [profile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const [fails, setFails] = usePersist<Fail[]>('btw.fails', []);
  const [note, setNote] = useState(''), [old, setOld] = useState(''), [msg, setMsg] = useState(''), [pack, setPack] = useState('');
  const h = health.date === day() ? health : EMPTY_HEALTH;
  const balance = txs.reduce((a, t) => a + (t.type === 'inc' ? t.amount : -t.amount), opening);
  const fruitLine = (['domo', 'moto', 'casa', 'familia'] as const)
    .map(k => { const v = fruitProgress(k, fruits, missions); return v == null ? null : `${k} ${v}%`; })
    .filter((x): x is string => x != null).join(', ') || 'Sin avance registrado';

  return <>
    <div className="card">
      <h2 className="font-semibold">Realidad</h2>
      <p className="text-sm">{missions.filter(m => !m.done).length} misiones sin marcar. {profile.goal ? `Meta: ${profile.goal}. ` : ''}Frutos: {fruitLine}.</p>
    </div>
    <form className="card space-y-2" onSubmit={e => {
      e.preventDefault();
      snapshotBackup('reinicio');
      setFails([{ date: day(), note: note.trim() }, ...fails]);
      setNote('');
      onReset();
    }}>
      <h2 className="font-semibold">Reiniciar sistema</h2>
      <p className="text-xs text-white/50">Try → Fail → Experience. Sin culpa: desmarcas las misiones y vuelves a lo mínimo. Los respaldos se conservan.</p>
      <input className="field" placeholder="¿Qué aprendiste? (opcional)" aria-label="Aprendizaje" value={note} onChange={e => setNote(e.target.value)} />
      <button className="ghost">Reiniciar</button>
      <p className="text-xs">Experiencias: {fails.length}</p>
      {fails.slice(0, 3).map((f, i) => f.note && <p key={i} className="text-xs text-white/50">{f.date}: {f.note}</p>)}
    </form>
    <div className="card space-y-2 text-sm">
      <h2 className="font-semibold">Resumen del día</h2>
      <button className="block min-h-[44px] w-full text-left" onClick={() => onTab('Finanzas')}>Economía: {money(balance)}</button>
      <button className="block min-h-[44px] w-full text-left" onClick={() => onTab('Salud')}>Salud: {h.kcal} kcal, {h.prot} g proteína, {h.water} L</button>
      <button className="block min-h-[44px] w-full text-left" onClick={() => onTab('Mente')}>Objetivos: {fruitLine}</button>
      <Matrix dates={habits.flatMap(x => x.dates)} />
    </div>
    <div className="card space-y-2">
      <h2 className="font-semibold">Respaldo</h2>
      <p className="text-xs text-white/50">Descarga o restaura el estado local. No incluye claves porque la app no usa ninguna.</p>
      <button className="ghost w-full" onClick={() => { snapshotBackup('exportar'); downloadBackup(); }}>Descargar respaldo</button>
      <textarea className="field" aria-label="JSON de respaldo" placeholder="Pega un respaldo JSON de BTW" value={pack} onChange={e => setPack(e.target.value)} />
      <button className="ghost w-full" onClick={() => {
        snapshotBackup('antes-de-restaurar');
        restoreBackup(pack) ? location.reload() : setMsg('Ese texto no es un respaldo válido.');
      }}>Restaurar respaldo</button>
    </div>
    <details className="card"><summary className="text-sm">Importar datos del HTML anterior</summary>
      <textarea className="field my-2" aria-label="JSON anterior" placeholder="Pega el valor de btw_fold6_v5" value={old} onChange={e => setOld(e.target.value)} />
      <button className="ghost" onClick={() => {
        snapshotBackup('antes-de-importar');
        migrate(old, true) ? location.reload() : setMsg('Ese texto no es un respaldo válido.');
      }}>Importar y reemplazar</button>
      <p className="text-xs">{msg}</p>
    </details>
  </>;
}
