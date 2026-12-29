import { useEffect, useState } from 'react';
import Matrix from '../components/Matrix';
import { EMPTY_HEALTH, HABITS, day, usePersist } from '../store';
const ZONES = [['Torso', 'M38 46H82L78 70H42Z'], ['Core', 'M44 72H76V108H44Z'], ['Pierna', 'M43 126L58 130L53 208H44ZM77 126L62 130L67 208H76Z']];
export default function Salud() {
  const [zone, setZone] = useState(new Date().getDay() % 3);
  const [h, setH] = usePersist('btw.health', EMPTY_HEALTH);
  const today = h.date === day() ? h : { ...EMPTY_HEALTH, date: day() };
  const add = (p: Partial<typeof EMPTY_HEALTH>) => setH({ ...today, ...p });
  const [habits, setHabits] = usePersist('btw.habits', HABITS);
  const [since, setSince] = useState(0), [acc, setAcc] = useState(0), [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(id); }, []);
  const secs = Math.floor((acc + (since ? Date.now() - since : 0)) / 1000);
  const toggle = () => { if (since) { setAcc(acc + Date.now() - since); setSince(0); } else setSince(Date.now()); };
  return <section className="space-y-3"><h1 className="text-xl font-bold">Salud</h1>
    <div className="card">
      <div className="flex gap-2">{ZONES.map((z, i) => <button key={z[0]} className={`${i === zone ? 'btn' : 'ghost'} min-w-0 flex-1`} onClick={() => setZone(i)}>{z[0]}</button>)}</div>
      <svg viewBox="0 0 120 220" className="mx-auto my-2 h-56" role="img" aria-label={`Zona de hoy: ${ZONES[zone][0]}`}>
        <g fill="#fff" fillOpacity=".15"><ellipse cx="60" cy="22" rx="11" ry="13" /><path d="M36 46Q60 36 84 46L96 108H86L78 66V110L76 126L68 212H62L60 135L58 212H52L44 126L42 110V66L34 108H24Z" /></g>
        <path d={ZONES[zone][1]} fill="#fff" />
      </svg>
      <button className="btn w-full" onClick={toggle}>{since ? 'Pausar' : 'Empezar'}</button>
    </div>
    <div className="card"><p className="text-xs text-white/50">Siguiente comida, 14:30 (ejemplo del prototipo)</p>
      <p className="text-sm">Pollo, arroz y aguacate</p><p className="my-2 text-xs">540 kcal, proteína 42 g, carbohidratos 58 g, grasas 14 g</p>
      <button className="ghost" onClick={() => add({ kcal: today.kcal + 540, prot: today.prot + 42 })}>Registrar comida</button></div>
    <div className="card space-y-2"><p className="font-mono text-3xl tabular-nums">{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</p>
      <p className="text-xs">{today.kcal} / 1,876 kcal, {today.prot} g proteína, {today.water} L, {today.sets} series</p>
      <div className="flex flex-wrap gap-2"><button className="ghost" onClick={() => { setSince(0); setAcc(0); }}>Reiniciar cronómetro</button>
        <button className="ghost" onClick={() => add({ sets: today.sets + 1 })}>+1 serie</button>
        <button className="ghost" onClick={() => add({ water: today.water + 0.25 })}>+ agua</button>
        <button className="ghost" onClick={() => add({ water: Math.max(0, today.water - 0.25) })}>− agua</button></div></div>
    <div className="grid grid-cols-2 gap-2">{habits.map(x => { const on = x.dates.includes(day()); return <div key={x.id} className="card min-w-0 space-y-2"><p className="text-sm">{x.name}</p><Matrix dates={x.dates} />
      <button className="ghost w-full" aria-pressed={on} onClick={() => setHabits(habits.map(y => y.id !== x.id ? y : { ...y, dates: on ? y.dates.filter(d => d !== day()) : [...y.dates, day()] }))}>{on ? 'Hecho' : 'Check-In'}</button></div>; })}</div>
  </section>;
}
