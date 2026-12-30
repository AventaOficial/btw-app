import { useEffect, useState } from 'react';
import HatchMotion from '../components/HatchMotion';
import Matrix from '../components/Matrix';
import Num from '../components/Num';
import Swap from '../components/Swap';
import Check from '../components/Check';
import { EMPTY_HEALTH, EMPTY_WORKOUT, HABITS, day, usePersist, type Meal, type Workout } from '../store';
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
  const [meals, setMeals] = usePersist<Meal[]>('btw.meals', []);
  const [workout, setWorkout] = usePersist<Workout>('btw.workout', EMPTY_WORKOUT);
  const live = workout.date === day() ? workout : { ...EMPTY_WORKOUT, date: day() };
  const [meal, setMeal] = useState({ name: '', kcal: '', prot: '' });
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(id); }, []);
  useEffect(() => { if (h.date && h.date !== day()) setH({ ...EMPTY_HEALTH, lastSets: h.sets, lastDate: h.date, date: day() }); }, [h, setH]);
  useEffect(() => { if (workout.date && workout.date !== day()) setWorkout({ ...EMPTY_WORKOUT, date: day() }); }, [workout, setWorkout]);
  const secs = Math.floor((live.acc + (live.since ? Date.now() - live.since : 0)) / 1000);
  const [rest, setRest] = useState(0);
  const restLeft = Math.max(0, Math.ceil((rest - Date.now()) / 1000));
  const toggle = () => {
    if (live.since) setWorkout({ ...live, acc: live.acc + Date.now() - live.since, since: 0, date: day() });
    else setWorkout({ ...live, since: Date.now(), date: day() });
  };
  const addSet = () => {
    const prev = today.sets;
    add({ sets: prev + 1 });
    setRest(Date.now() + 90000);
    pushToast('Serie registrada', () => setH({ ...today, sets: prev }));
  };
  const todayMeals = meals.filter(m => m.date === day());
  const saveMeal = () => {
    const kcal = Number(meal.kcal), prot = Number(meal.prot);
    if (!meal.name.trim() || !(kcal >= 0) || !(prot >= 0) || (!kcal && !prot)) return;
    const row: Meal = { id: Date.now(), date: day(), name: meal.name.trim(), kcal, prot };
    const prevMeals = meals, prevH = today;
    setMeals([row, ...meals]);
    add({ kcal: today.kcal + kcal, prot: today.prot + prot });
    setMeal({ name: '', kcal: '', prot: '' });
    pushToast('Comida registrada', () => { setMeals(prevMeals); setH(prevH); });
  };

  return <section className="stagger space-y-3">
    <p className="label">Salud</p>
    <h1 className="display text-3xl font-semibold">Físico de hoy</h1>
    <div className="card">
      <div className="chips">{ZONES.map(([id, name]) => (
        <button key={id} className={`${id === zone ? 'btn' : 'ghost'} !px-3 text-[11px]`} onClick={() => setZone(id)}>{name}</button>
      ))}</div>
      <div className="spotlight mx-auto my-2 w-[78%] py-3">
        <HatchMotion scene="fisico" zone={zone} fps={12} className="mx-auto w-[72%]" />
      </div>
      <button className="btn w-full" onClick={toggle}><Swap a="Empezar" b="Pausar" on={!!live.since} /></button>
    </div>
    <form className="card space-y-2" onSubmit={e => { e.preventDefault(); saveMeal(); }}>
      <p className="label">Registrar comida</p>
      <input className="field" required placeholder="Qué comiste" aria-label="Qué comiste" value={meal.name} onChange={e => setMeal({ ...meal, name: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <input className="field" required type="number" min="0" step="1" placeholder="kcal" aria-label="kcal" value={meal.kcal} onChange={e => setMeal({ ...meal, kcal: e.target.value })} />
        <input className="field" required type="number" min="0" step="1" placeholder="Proteína g" aria-label="Proteína g" value={meal.prot} onChange={e => setMeal({ ...meal, prot: e.target.value })} />
      </div>
      <button className="btn w-full">Guardar comida</button>
      {!todayMeals.length && <p className="text-xs text-white/50">Aún no hay comidas registradas hoy.</p>}
      {todayMeals.map(m => <div key={m.id} className="flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 truncate">{m.name}</span>
        <span className="mono shrink-0 text-xs text-white/55">{m.kcal} kcal · {m.prot} g</span>
        <button type="button" className="ghost !min-h-[36px] px-3 text-[11px]" onClick={() => {
          const prevMeals = meals, prevH = today;
          setMeals(meals.filter(x => x.id !== m.id));
          add({ kcal: Math.max(0, today.kcal - m.kcal), prot: Math.max(0, today.prot - m.prot) });
          pushToast('Comida quitada', () => { setMeals(prevMeals); setH(prevH); });
        }}>Quitar</button>
      </div>)}
    </form>
    <div className="bento">
      <div className="card span-2">
        <p className="label">Sesión</p>
        <p className="mono text-3xl"><Num value={secs} format={n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`} /></p>
        <p className="text-xs text-white/45">Sesión previa: {today.lastSets || 0} series{today.lastDate ? ` · ${today.lastDate}` : ''}</p>
        {restLeft > 0 && <p className="mono text-sm">Descanso <Num value={restLeft} /> s</p>}
      </div>
      <div className="card"><p className="label">kcal</p><p className="text-xl font-semibold"><Num value={today.kcal} /></p></div>
      <div className="card"><p className="label">Proteína</p><p className="text-xl font-semibold"><Num value={today.prot} /> g</p></div>
      <div className="card"><p className="label">Agua</p><p className="text-xl font-semibold"><Num value={today.water} format={n => n.toFixed(2)} /> L</p></div>
      <div className="card"><p className="label">Series</p><p className="text-xl font-semibold"><Num value={today.sets} /></p></div>
      <div className="card span-2 flex flex-wrap gap-2">
        <button className="ghost" onClick={() => setWorkout({ date: day(), acc: 0, since: 0 })}>Reiniciar</button>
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
