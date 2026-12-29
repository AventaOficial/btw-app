import { useEffect, useState } from 'react';
export type Mission = { id: number; easy: string; full: string; easySec: number; fullSec: number; why: string; done: boolean };
export type Decision = { id: number; goal: string; chosen: string; discarded: string[]; reason: string; date: string };
export function usePersist<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin espacio */ } }, [key, value]);
  return [value, set] as const;
}
export const SEED: Mission[] = [
  { id: 1, easy: 'Hacer ejercicio (10 seg)', full: 'Entrenar 30 min', easySec: 10, fullSec: 1800, why: 'Recuperar control físico y energía mental.', done: false },
  { id: 2, easy: 'Revisar Aventa (5 min)', full: 'Avanzar MVP Aventa 45 min', easySec: 300, fullSec: 2700, why: 'Acelerar el flujo para llegar al Domo.', done: false },
  { id: 3, easy: 'Practicar con la moto (3 min)', full: 'Ruta moto 20 min', easySec: 180, fullSec: 1200, why: 'Libertad y dominio paso a paso.', done: false },
];
export const day = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA'); };
export type Habit = { id: string; name: string; dates: string[] };
export const HABITS: Habit[] = ['Beber agua', 'Diario', 'Ejercicio', 'Leer'].map(name => ({ id: name, name, dates: [] }));
export const EMPTY_HEALTH = { date: '', kcal: 0, prot: 0, water: 0, sets: 0 };
export type Wallet = 'personal' | 'trabajo' | 'negocios';
export type Tx = { id: number; date: string; wallet: Wallet; type: 'inc' | 'exp'; concept: string; category: string; amount: number };
export const money = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
