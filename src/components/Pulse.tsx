import { useEffect, useState } from 'react';

const BEATS = ['CAÍDA', 'DISCIPLINA', '1%', 'ASCENSO'];

export default function Pulse({ show, onDone }: { show: boolean; onDone: () => void }) {
  const [i, setI] = useState(0);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!show) return;
    if (reduced) { onDone(); return; }
    setI(0);
    const step = window.setInterval(() => setI(n => n + 1), 220);
    const end = window.setTimeout(onDone, 900);
    return () => { clearInterval(step); clearTimeout(end); };
  }, [show, reduced]);
  if (!show || reduced) return null;
  return (
    <div className="pulse" role="status" aria-live="polite">
      <p className="display text-4xl font-semibold tracking-tight">{BEATS[Math.min(i, BEATS.length - 1)]}</p>
    </div>
  );
}
