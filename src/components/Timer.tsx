import { useEffect, useState } from 'react';
import Swap from './Swap';
const PREP = 30;
export default function Timer({ title, seconds, onDone, onClose }: { title: string; seconds: number; onDone: () => void; onClose: () => void }) {
  const [phase, setPhase] = useState<'prep' | 'run' | 'end'>('prep');
  const [end, setEnd] = useState(() => Date.now() + PREP * 1000);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  const next = () => {
    if (phase === 'prep') { const t = Date.now(); setNow(t); setEnd(t + seconds * 1000); setPhase('run'); }
    else { setPhase('end'); navigator.vibrate?.(200); }
  };
  useEffect(() => { if (left === 0 && phase !== 'end') next(); }, [left, phase]);
  const total = phase === 'prep' ? PREP : seconds;
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black p-6 text-center">
      <p className="text-sm text-white/60">{phase === 'prep' ? 'Prepárate' : phase === 'run' ? 'En marcha' : 'Tiempo terminado'}</p>
      <p className="max-w-full break-words text-lg font-semibold">{title}</p>
      <p className="font-mono text-7xl tabular-nums">{phase === 'end' ? '00:00' : `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`}</p>
      <div className="h-1 w-full bg-white/10"><div className="h-1 bg-white" style={{ width: `${phase === 'end' ? 100 : 100 - (left / total) * 100}%` }} /></div>
      {phase === 'end'
        ? <button className="btn" onClick={onDone}>Marcar como hecha</button>
        : <button className="btn" onClick={next}><Swap a="Saltar preparación" b="Saltar tiempo" on={phase === 'run'} /></button>}
      <button className="ghost" onClick={onClose}>Cerrar sin marcar</button>
    </div>
  );
}
