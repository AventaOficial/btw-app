import { useSyncExternalStore } from 'react';

export type ToastItem = { id: number; text: string; undo?: () => void };
let items: ToastItem[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach(fn => fn());

export function pushToast(text: string, undo?: () => void) {
  const id = Date.now();
  items = [{ id, text, undo }, ...items].slice(0, 2);
  emit();
  window.setTimeout(() => { items = items.filter(t => t.id !== id); emit(); }, 4200);
}

export function dismissToast(id: number) {
  items = items.filter(t => t.id !== id);
  emit();
}

export function useToasts() {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => items, () => items);
}
