import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import Sheet from './Sheet';

type Action = { id: string; label: string; hint: string; run: () => void };

export default function CommandMenu({ actions }: { actions: Action[] }) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSheet(s => !s); }
      if (e.key === 'Escape') { setOpen(false); setSheet(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <>
    <div className={`pointer-events-none fixed bottom-[calc(86px+env(safe-area-inset-bottom))] right-[max(0.9rem,calc(50%-13.2rem))] z-40 flex flex-col items-end gap-2 ${open ? 'fab-open' : 'fab-closed'}`}>
      {actions.map((a, i) => (
        <button key={a.id} className="fab-item ghost pointer-events-auto bg-[#0c0c0e]/80 backdrop-blur-md" style={{ transitionDelay: `${i * 28}ms` }} onClick={() => { a.run(); setOpen(false); }}>
          {a.label}
        </button>
      ))}
      <button className="btn hit pointer-events-auto grid h-12 w-12 place-items-center !px-0" aria-expanded={open} aria-label="Registro rápido" onClick={() => setOpen(v => !v)}>
        {open ? <X size={18} /> : <Plus size={18} />}
      </button>
    </div>
    {sheet && <Sheet title="Comandos" onClose={() => setSheet(false)}>
      <p className="label mb-2">Atajo Ctrl/⌘ K</p>
      <div className="space-y-2">{actions.map(a => (
        <button key={a.id} className="card flex w-full items-center justify-between text-left" onClick={() => { a.run(); setSheet(false); }}>
          <span>{a.label}</span><span className="mono text-[10px] text-white/40">{a.hint}</span>
        </button>
      ))}</div>
    </Sheet>}
  </>;
}
