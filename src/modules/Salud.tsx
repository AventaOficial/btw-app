import { useEffect, useState } from 'react';
import HatchMotion from '../components/HatchMotion';
import Matrix from '../components/Matrix';
import Num from '../components/Num';
import Swap from '../components/Swap';
import Check from '../components/Check';
import { EMPTY_HEALTH, HABITS, day, usePersist } from '../store';
import { pushToast } from '../lib/toast';

const ZONES = [
  ['torso', 'Torso'], ['core', 'Core'], ['pierna', 'Pierna'], ['espalda', 'Espalda'], ['brazos', 'Brazos'],
] as const;

export default function Salud() {
  const [zone, setZone] = useState<(typeof ZONES)[number][0]>(ZONES[new Date().getDay() % 5][0]);
  const [h, setH] = usePersist('btw.health', EMPTY_HEALTH);
  const today = h.date === day() ? { ...EMPTY_HEALTH, ...h, date: day() } : { ...EMPTY_HEALTH, lastSets: h.sets || h.lastSets || 0, lastDate: h.date, date: day() };
  const add = (p: Partial<typeof EMPTY_HEALTH>) => setH({ ...today, ...p });
  const [habits, setHabits] = usePersist('btw.habits', HABITS);
  const [since, setSince] = useState(0), [acc, setAcc] = useState(0), [rest, setRest] = useState(0), [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (h.date && h.date !== day()) setH({ ...EMPTY_HEALTH, lastSets: h.sets, lastDate: h.date, date: day() }); }, [h, setH]);
  const secs = Math.floor((acc + (since ? Date.now() - since : 0)) / 1000);
  const restLeft = Math.max(0, Math.ceil((rest - Date.now()) / 1000));
  const toggle = () => { if (since) { setAcc(acc + Date.now() - since); setSince(0); } else setSince(Date.now()); };
  const addSet = () => {
    const prev = today.sets;
    add({ sets: prev + 1 });
    setRest(Date.now() + 90000);
    pushToast('Serie registrada', () => setH({ ...today, sets: prev }));
  };
  const meal = () => {
    const prev = { kcal: today.kcal, prot: today.prot };
    add({ kcal: today.kcal + 540, prot: today.prot + 42 });
    pushToast('Comida registrada', () => setH({ ...today, ...prev }));
  };

  return <section className="stagger space-y-3">
    <p className="label">Salud</p>
    <h1 className="display text-3xl font-semibold">Físico de hoy</h1>
    <div className="card">
      <div className="flex flex-wrap gap-1.5">{ZONES.map(([id, name]) => (
        <button key={id} className={`${id === zone ? 'btn' : 'ghost'} !px-3 text-[11px]`} onClick={() => setZone(id)}>{name}</button>
      ))}</div>
      <div className="spotlight mx-auto my-2 w-[78%] py-3">
        <HatchMotion scene="fisico" zone={zone} fps={12} className="mx-auto w-[72%]" />
      </div>
      <button className="btn w-full" onClick={toggle}><Swap a="Empezar" b="Pausar" on={!!since} /></button>
    </div>
    <div className="card tilt">
      <p className="label">Siguiente comida · 14:30</p>
      <p className="text-sm">Pollo, arroz y aguacate</p>
      <p className="my-2 text-xs text-white/55">540 kcal · P 42 g · C 58 g · G 14 g</p>
      <button className="ghost" onClick={meal}>Registrar comida</button>
    </div>
    <div className="card space-y-2">
      <p className="mono text-3xl"><Num value={secs} format={n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`} /></p>
      <p className="text-xs text-white/60">
        <Num value={today.kcal} /> / 1,876 kcal · <Num value={today.prot} /> g proteína · <Num value={today.water} format={n => n.toFixed(2)} /> L · <Num value={today.sets} /> series
      </p>
      <p className="text-xs text-white/45">Sesión previa: {today.lastSets || 0} series{today.lastDate ? ` · ${today.lastDate}` : ''}</p>
      {restLeft > 0 && <p className="mono text-sm">Descanso <Num value={restLeft} /> s</p>}
      <div className="flex flex-wrap gap-2">
        <button className="ghost" onClick={() => { setSince(0); setAcc(0); }}>Reiniciar</button>
        <button className="ghost" onClick={addSet}>+1 serie</button>
        <button className="ghost" onClick={() => add({ water: today.water + 0.25 })}>+ agua</button>
        <button className="ghost" onClick={() => add({ water: Math.max(0, today.water - 0.25) })}>− agua</button>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2">{habits.map(x => {
      const on = x.dates.includes(day());
      return <div key={x.id} className="card tilt min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2"><p className="text-sm">{x.name}</p>
          <Check on={on} label={x.name} onChange={() => setHabits(habits.map(y => y.id !== x.id ? y : { ...y, dates: on ? y.dates.filter(d => d !== day()) : [...y.dates, day()] }))} />
        </div>
        <Matrix dates={x.dates} />
      </div>;
    })}</div>
  </section>;
}
