import { day, invalidateStore } from './store';

/** Importa el estado del HTML anterior (btw_fold6_v5) una sola vez, sin borrar el original. */
export function migrate(raw: string | null = localStorage.getItem('btw_fold6_v5'), force = false): boolean {
  if (!raw || (!force && localStorage.getItem('btw.migrated'))) return false;
  try {
    const o = JSON.parse(raw);
    if (!o || !Array.isArray(o.missions)) return false;
    const put = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
    put('btw.missions', o.missions.map((m: { id: number; s: string; u: string; why?: string; done?: boolean; fruit?: string }) => ({
      id: m.id, easy: m.s, full: m.u, why: m.why ?? '', done: !!m.done, fruit: m.fruit,
      easySec: ({ 1: 10, 2: 300, 3: 180 } as Record<number, number>)[m.id] ?? 120,
      fullSec: ({ 1: 1800, 2: 2700, 3: 1200 } as Record<number, number>)[m.id] ?? 120,
    })));
    if (Array.isArray(o.habits)) put('btw.habits', o.habits.map((h: { id: string; name: string; m: number[] }) => ({
      id: h.id, name: h.name,
      dates: h.m.map((v: number, i: number) => (v ? day(i - h.m.length + 1) : '')).filter(Boolean),
    })));
    put('btw.health', { date: day(), kcal: o.kcal ?? 0, prot: o.prot ?? 0, water: o.water ?? 0, sets: o.sets ?? 0 });
    if (typeof o.finance?.bal === 'number') put('btw.opening', o.finance.bal);
    if (o.missionMode === 'uno' || o.missionMode === 'supervivencia') put('btw.mode', o.missionMode);
    put('btw.legacy', o);
    put('btw.migrated', true);
    put('btw.onboarding', { done: true, skipped: true });
    invalidateStore();
    return true;
  } catch { return false; }
}
