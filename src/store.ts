import { useCallback, useSyncExternalStore } from 'react';

export type Mission = { id: number; easy: string; full: string; easySec: number; fullSec: number; why: string; done: boolean; fruit?: string };
export type Decision = { id: number; goal: string; chosen: string; discarded: string[]; reason: string; date: string };
export type Mode = 'supervivencia' | 'uno';
export type Profile = { name: string; goal: string; why: string; mode: Mode };
export type Onboarding = { done: boolean; skipped: boolean };
export type Habit = { id: string; name: string; dates: string[] };
export type Wallet = 'personal' | 'trabajo' | 'negocios';
export type Tx = { id: number; date: string; wallet: Wallet; type: 'inc' | 'exp'; concept: string; category: string; amount: number };
export type Health = typeof EMPTY_HEALTH;
export type Meal = { id: number; date: string; name: string; kcal: number; prot: number };
export type Workout = { date: string; acc: number; since: number };
export type Block = { id: number; date: string; time: string; title: string; min: number; done: boolean };
export type Fail = { date: string; note: string };
export type Mentor = { id: string; title: string };
export type FruitId = 'domo' | 'moto' | 'casa' | 'familia';
export type NodeCard = {
  id: string; title: string; summary: string; notes: string; comments: string;
  ideas: string[]; discarded: string[]; roadmap: string[]; updates: string[];
};

const cache = new Map<string, unknown>();
const subs = new Map<string, Set<() => void>>();

function emit(key: string) { subs.get(key)?.forEach(fn => fn()); }

export function readStore<T>(key: string, initial: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  try {
    const raw = localStorage.getItem(key);
    const value = raw ? (JSON.parse(raw) as T) : initial;
    cache.set(key, value);
    return value;
  } catch {
    cache.set(key, initial);
    return initial;
  }
}

export function writeStore<T>(key: string, value: T) {
  cache.set(key, value);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin espacio */ }
  emit(key);
}

export function invalidateStore(keys?: string[]) {
  if (!keys) cache.clear();
  else keys.forEach(k => cache.delete(k));
  (keys ?? [...subs.keys()]).forEach(emit);
}

export function usePersist<T>(key: string, initial: T) {
  const value = useSyncExternalStore(
    cb => {
      let set = subs.get(key);
      if (!set) { set = new Set(); subs.set(key, set); }
      set.add(cb);
      return () => { set!.delete(cb); };
    },
    () => readStore(key, initial),
    () => initial,
  );
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = readStore(key, initial);
    writeStore(key, typeof next === 'function' ? (next as (p: T) => T)(prev) : next);
  }, [key]);
  return [value, set] as const;
}

export const SEED: Mission[] = [
  { id: 1, easy: 'Hacer ejercicio (10 seg)', full: 'Entrenar 30 min', easySec: 10, fullSec: 1800, why: 'Recuperar control físico y energía mental.', done: false, fruit: 'casa' },
  { id: 2, easy: 'Revisar Aventa (5 min)', full: 'Avanzar MVP Aventa 45 min', easySec: 300, fullSec: 2700, why: 'Acelerar el flujo para llegar al Domo.', done: false, fruit: 'domo' },
  { id: 3, easy: 'Practicar con la moto (3 min)', full: 'Ruta moto 20 min', easySec: 180, fullSec: 1200, why: 'Libertad y dominio paso a paso.', done: false, fruit: 'moto' },
];
export const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA'); };
export const HABITS: Habit[] = ['Beber agua', 'Diario', 'Ejercicio', 'Leer'].map(name => ({ id: name, name, dates: [] }));
export const EMPTY_HEALTH = { date: '', kcal: 0, prot: 0, water: 0, sets: 0, lastSets: 0, lastDate: '' };
export const EMPTY_WORKOUT: Workout = { date: '', acc: 0, since: 0 };
export const NODES: NodeCard[] = [
  { id: 'btw', title: 'Born To Win', summary: 'Sistema operativo personal de mentalidad, salud, finanzas y ejecución.', notes: '', comments: '', ideas: ['Unificar Hoy y Desarrollo'], discarded: [], roadmap: ['MVP V1.0', 'BTW Plus'], updates: ['Base monocromática'] },
  { id: 'domo', title: 'Domo $90k', summary: 'Meta de capital y estructura.', notes: '', comments: '', ideas: [], discarded: [], roadmap: ['Medir saldo real'], updates: [] },
  { id: 'aventa', title: 'Aventa', summary: 'Motor de ingreso paralelo.', notes: '', comments: '', ideas: [], discarded: [], roadmap: ['Primera venta'], updates: [] },
  { id: 'moto', title: 'Moto', summary: 'Libertad y dominio práctico.', notes: '', comments: '', ideas: [], discarded: [], roadmap: ['Ruta base'], updates: [] },
  { id: 'salud', title: 'Salud', summary: 'Entreno, nutrición y hábitos.', notes: '', comments: '', ideas: [], discarded: [], roadmap: ['Racha 14D'], updates: [] },
  { id: 'finanzas', title: 'Finanzas', summary: 'Flujo por wallets y fechas.', notes: '', comments: '', ideas: [], discarded: [], roadmap: ['Cerrar el mes'], updates: [] },
  { id: 'porque', title: '¿Por qué?', summary: 'Motivo raíz del día.', notes: '', comments: '', ideas: [], discarded: [], roadmap: [], updates: [] },
  { id: 'habitos', title: 'Hábitos', summary: 'Matriz 7×5 monocromática.', notes: '', comments: '', ideas: [], discarded: [], roadmap: [], updates: [] },
];
export const EMPTY_FRUITS: Record<string, number> = {};
export const EMPTY_PROFILE: Profile = { name: '', goal: '', why: '', mode: 'supervivencia' };
export const EMPTY_ONBOARDING: Onboarding = { done: false, skipped: false };
export const money = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

export const KEYS = {
  missions: 'btw.missions', health: 'btw.health', habits: 'btw.habits', txs: 'btw.txs', opening: 'btw.opening',
  fruits: 'btw.fruits', decisions: 'btw.decisions', mentors: 'btw.mentors', agenda: 'btw.agenda', fails: 'btw.fails',
  profile: 'btw.profile', onboarding: 'btw.onboarding', mode: 'btw.mode', backups: 'btw.backups', legacy: 'btw.legacy',
  nodes: 'btw.nodes', meals: 'btw.meals', missionDay: 'btw.missionDay', workout: 'btw.workout',
} as const;

export function snapshotBackup(reason: string) {
  const keys = Object.values(KEYS).filter(k => k !== KEYS.backups);
  const data: Record<string, unknown> = {};
  for (const k of keys) {
    const raw = localStorage.getItem(k);
    if (raw != null) try { data[k] = JSON.parse(raw); } catch { data[k] = raw; }
  }
  const fold = localStorage.getItem('btw_fold6_v5');
  if (fold) data.btw_fold6_v5 = fold;
  const prev = readStore<{ at: number; reason: string; data: Record<string, unknown> }[]>(KEYS.backups, []);
  writeStore(KEYS.backups, [{ at: Date.now(), reason, data }, ...prev].slice(0, 5));
}

export function fruitProgress(id: string, fruits: Record<string, number>, missions: Mission[]) {
  if (id in fruits) return Math.max(0, Math.min(100, fruits[id]));
  const linked = missions.filter(m => m.fruit === id);
  if (!linked.length) return null;
  return Math.round((linked.filter(m => m.done).length / linked.length) * 100);
}

export function rollMissionDay(missions: Mission[], setMissions: (next: Mission[] | ((prev: Mission[]) => Mission[])) => void) {
  const today = day();
  const last = readStore(KEYS.missionDay, '');
  if (last && last !== today) setMissions(list => list.map(m => ({ ...m, done: false })));
  if (last !== today) writeStore(KEYS.missionDay, today);
  return missions;
}

export function downloadBackup() {
  const keys = Object.values(KEYS).filter(k => k !== KEYS.backups);
  const data: Record<string, unknown> = { exportedAt: new Date().toISOString() };
  for (const k of keys) {
    const raw = localStorage.getItem(k);
    if (raw != null) try { data[k] = JSON.parse(raw); } catch { data[k] = raw; }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `btw-respaldo-${day()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function restoreBackup(raw: string): boolean {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return false;
    const keys = Object.values(KEYS).filter(k => k !== KEYS.backups);
    let wrote = false;
    for (const k of keys) {
      if (!(k in data)) continue;
      localStorage.setItem(k, JSON.stringify(data[k]));
      wrote = true;
    }
    if (!wrote) return false;
    invalidateStore();
    return true;
  } catch { return false; }
}
