import { useRef, useState, type ReactNode } from 'react';

export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const start = useRef(0);
  const [dy, setDy] = useState(0);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-b-none pb-[max(1rem,env(safe-area-inset-bottom))]"
        style={{ transform: `translateY(${dy}px)` }}
        onClick={e => e.stopPropagation()}
        onPointerDown={e => { start.current = e.clientY; }}
        onPointerMove={e => { if (start.current) setDy(Math.max(0, e.clientY - start.current)); }}
        onPointerUp={() => { if (dy > 80) onClose(); setDy(0); start.current = 0; }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{title}</h2>
          <button className="ghost hit px-3" onClick={onClose}>Cerrar</button>
        </div>
        {children}
      </div>
    </div>
  );
}
