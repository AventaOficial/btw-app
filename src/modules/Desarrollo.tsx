import { useState } from 'react';
import { EMPTY_FRUITS, EMPTY_PROFILE, SEED, fruitProgress, money, usePersist, type Decision, type Mission, type Profile, type Tx } from '../store';

type Path = [name: string, text: string, firstStep: string];

function diagnose(goal: string, ctx: { domo: number | null; balance: number; why: string }): { diag: string; paths: Path[] } {
  if (/domo|glamping/i.test(goal)) {
    if (ctx.domo == null) return { diag: 'Aún no hay avance registrado del Domo. Primero mide: anota el capital real y el primer paso.', paths: [
      ['Medir', 'Registrar el saldo y lo ya cubierto del Domo', 'Anotar el saldo actual'],
      ['Flujo Aventa', 'Sumar creadores piloto a Aventa con comisión (ingreso por validar)', 'Mandar 1 mensaje a un creador'],
      ['Ahorro táctico', 'Apartar un monto fijo este mes', 'Separar hoy el primer monto']] };
    const gap = Math.max(0, 90000 * (1 - ctx.domo / 100));
    return { diag: `Meta $90,000 MXN, cubierto ${ctx.domo}% según registro, brecha ${money(gap)}. Balance actual ${money(ctx.balance)}.`, paths: [
      ['Apalancamiento', 'Buscar 2 socios para cubrir la brecha', 'Escribir el nombre de 1 posible socio'],
      ['Flujo Aventa', 'Sumar creadores piloto a Aventa con comisión (ingreso por validar)', 'Mandar 1 mensaje a un creador'],
      ['Ahorro táctico', 'Apartar un monto fijo: recalcular meses con el balance real', 'Separar hoy el primer monto']] };
  }
  return { diag: ctx.why ? `Sin cifra ni plazo todavía. Motivo registrado: ${ctx.why}` : 'Sin cifra ni plazo todavía. Primero actúa; luego mide.', paths: [
    ['Acción inmediata', 'Trabajar 2 min en lo que evitas', 'Escribir la primera línea'],
    ['Reinicio físico', 'Caminar 10 min sin teléfono', 'Ponerte los tenis'],
    ['Paso estratégico', 'Definir meta, cifra y fecha en 3 líneas', 'Escribir solo la meta']] };
}

export default function Desarrollo({ addMission }: { addMission: (m: Mission) => void }) {
  const [text, setText] = useState(''), [goal, setGoal] = useState(''), [own, setOwn] = useState(''), [reason, setReason] = useState('');
  const [log, setLog] = usePersist<Decision[]>('btw.decisions', []);
  const [fruits] = usePersist<Record<string, number>>('btw.fruits', EMPTY_FRUITS);
  const [missions] = usePersist<Mission[]>('btw.missions', SEED);
  const [txs] = usePersist<Tx[]>('btw.txs', []);
  const [opening] = usePersist('btw.opening', 0);
  const [profile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const balance = txs.reduce((a, t) => a + (t.type === 'inc' ? t.amount : -t.amount), opening);
  const result = goal ? diagnose(goal, { domo: fruitProgress('domo', fruits, missions), balance, why: profile.why }) : null;
  const choose = (p: Path) => {
    if (!result) return;
    const id = Date.now();
    setLog([{ id, goal, chosen: p[1], discarded: result.paths.filter(x => x !== p).map(x => x[1]), reason: reason.trim(), date: new Date().toLocaleDateString('es-MX') }, ...log]);
    addMission({ id, easy: p[2], full: p[1], easySec: 120, fullSec: 120, why: `Elegido para: ${goal}`, done: false, fruit: /domo|glamping/i.test(goal) ? 'domo' : undefined });
    setGoal(''); setOwn(''); setReason('');
  };
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-bold">¿A dónde iremos hoy?</h1>
      {profile.goal && <p className="text-xs text-white/50">Meta activa: {profile.goal}</p>}
      <div className="card">
        <p className="label">Pulso de realidad</p>
        <p className="text-sm">Balance {money(balance)} · Domo {fruitProgress('domo', fruits, missions) ?? 'sin registro'}{typeof fruitProgress('domo', fruits, missions) === 'number' ? '%' : ''}</p>
      </div>
      <form className="space-y-2" onSubmit={e => { e.preventDefault(); setGoal(text.trim()); setText(''); }}>
        <input className="field" value={text} onChange={e => setText(e.target.value)} placeholder="Tu meta o bloqueo" aria-label="Tu meta o bloqueo" />
        <button className="btn w-full">Ver caminos</button>
      </form>
      {result && <>
        <p className="card text-sm">{result.diag}</p>
        <input className="field" value={reason} onChange={e => setReason(e.target.value)} placeholder="¿Por qué descartas los otros? (opcional)" aria-label="Motivo del descarte" />
        {result.paths.map((p, i) => <div key={p[0]} className="card"><p className="text-xs text-white/50">{i + 1}. {p[0]}</p><p className="my-2 text-sm">{p[1]}</p><button className="ghost" onClick={() => choose(p)}>Elegir camino</button></div>)}
        <form className="card space-y-2" onSubmit={e => { e.preventDefault(); const v = own.trim(); if (v) choose(['Tu alternativa', v, v]); }}>
          <p className="text-xs text-white/50">4. Tu alternativa</p>
          <input className="field" required value={own} onChange={e => setOwn(e.target.value)} aria-label="Tu alternativa" />
          <button className="ghost">Elegir mi camino</button>
        </form>
      </>}
      <h2 className="pt-2 font-semibold">Descartes</h2>
      {!log.length && <p className="text-xs text-white/50">Elige un camino y los otros quedan aquí.</p>}
      {log.map(d => <details key={d.id} className="card text-sm"><summary>{d.date}: {d.chosen}</summary>
        {d.discarded.map(x => <p key={x} className="mt-1 text-xs text-white/50 line-through">{x}</p>)}{d.reason && <p className="mt-2 text-xs">Motivo: {d.reason}</p>}</details>)}
    </section>
  );
}
