import { useState } from 'react';
import { usePersist, type Decision, type Mission } from '../store';
type Path = [name: string, text: string, firstStep: string];
function diagnose(goal: string): { diag: string; paths: Path[] } {
  if (/domo|glamping/i.test(goal)) return { diag: 'Meta $90,000 MXN, cubierto 40%, brecha $54,000. $54,000 / $6,000 = 9 meses ahorrando el 100% del ingreso base.', paths: [
    ['Apalancamiento', 'Buscar 2 socios de $27,000 cada uno', 'Escribir el nombre de 1 posible socio'],
    ['Flujo Aventa', 'Sumar creadores piloto a Aventa con comisión (ingreso por validar)', 'Mandar 1 mensaje a un creador'],
    ['Ahorro táctico', 'Apartar $3,000 al mes: 18 meses', 'Separar hoy el primer monto']] };
  return { diag: 'Sin cifra ni plazo todavía. Primero actúa; luego mide.', paths: [
    ['Acción inmediata', 'Trabajar 2 min en lo que evitas', 'Escribir la primera línea'],
    ['Reinicio físico', 'Caminar 10 min sin teléfono', 'Ponerte los tenis'],
    ['Paso estratégico', 'Definir meta, cifra y fecha en 3 líneas', 'Escribir solo la meta']] };
}
export default function Desarrollo({ addMission }: { addMission: (m: Mission) => void }) {
  const [text, setText] = useState(''), [goal, setGoal] = useState(''), [own, setOwn] = useState(''), [reason, setReason] = useState('');
  const [log, setLog] = usePersist<Decision[]>('btw.decisions', []);
  const result = goal ? diagnose(goal) : null;
  const choose = (p: Path) => {
    if (!result) return;
    const id = Date.now();
    setLog([{ id, goal, chosen: p[1], discarded: result.paths.filter(x => x !== p).map(x => x[1]), reason: reason.trim(), date: new Date().toLocaleDateString('es-MX') }, ...log]);
    // 120 s: regla de los 2 minutos
    addMission({ id, easy: p[2], full: p[1], easySec: 120, fullSec: 120, why: `Elegido para: ${goal}`, done: false });
    setGoal(''); setOwn(''); setReason('');
  };
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-bold">¿A dónde iremos hoy?</h1>
      <form className="space-y-2" onSubmit={e => { e.preventDefault(); setGoal(text.trim()); setText(''); }}>
        <input className="field" value={text} onChange={e => setText(e.target.value)} placeholder="Tu meta o bloqueo" aria-label="Tu meta o bloqueo" />
        <button className="btn w-full">Ver caminos</button>
      </form>
      {result && <>
        <p className="card text-sm">{result.diag}</p>
        <input className="field" value={reason} onChange={e => setReason(e.target.value)} placeholder="¿Por qué descartas los otros? (opcional)" aria-label="Motivo del descarte" />
        {result.paths.map((p, i) => <div key={p[0]} className="card"><p className="text-xs text-white/50">{i + 1}. {p[0]}</p><p className="my-2 text-sm">{p[1]}</p><button className="btn" onClick={() => choose(p)}>Elegir camino</button></div>)}
        <form className="card space-y-2" onSubmit={e => { e.preventDefault(); const v = own.trim(); if (v) choose(['Tu alternativa', v, v]); }}>
          <p className="text-xs text-white/50">4. Tu alternativa</p>
          <input className="field" required value={own} onChange={e => setOwn(e.target.value)} aria-label="Tu alternativa" />
          <button className="btn">Elegir mi camino</button>
        </form>
      </>}
      <h2 className="pt-2 font-semibold">Descartes</h2>
      {!log.length && <p className="text-xs text-white/50">Elige un camino y los otros quedan aquí.</p>}
      {log.map(d => <details key={d.id} className="card text-sm"><summary>{d.date}: {d.chosen}</summary>
        {d.discarded.map(x => <p key={x} className="mt-1 text-xs text-white/50 line-through">{x}</p>)}{d.reason && <p className="mt-2 text-xs">Motivo: {d.reason}</p>}</details>)}
    </section>
  );
}
