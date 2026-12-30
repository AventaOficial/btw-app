import { useEffect, useState } from 'react';
import Swap from './Swap';
const PREP = 30;
export default function Timer({ title, seconds, onDone, onClose }: { title: string; seconds: number; onDone: () => void; onClose: () => void }) {
  const [phase, setPhase] = useState<'prep' | 'run' | 'end'>('prep');
  const [paused, setPaused] = useState(false);
  const [leftHold, setLeftHold] = useState(PREP);
  const [end, setEnd] = useState(() => Date.now() + PREP * 1000);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (paused) return; const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, [paused]);
  const left = paused ? leftHold : Math.max(0, Math.ceil((end - now) / 1000));
  const finishPhase = () => {
    if (phase === 'prep') { const t = Date.now(); setNow(t); setEnd(t + seconds * 1000); setPhase('run'); setPaused(false); }
    else { setPhase('end'); setPaused(false); navigator.vibrate?.(200); }
  };
  useEffect(() => { if (!paused && left === 0 && phase !== 'end') finishPhase(); }, [left, phase, paused]);
  const total = phase === 'prep' ? PREP : seconds;
  const togglePause = () => {
    if (phase === 'end') return;
    if (paused) { const t = Date.now(); setNow(t); setEnd(t + leftHold * 1000); setPaused(false); }
    else { setLeftHold(left); setPaused(true); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black p-6 text-center">
      <p className="text-sm text-white/60">{phase === 'prep' ? 'Prepárate' : phase === 'run' ? (paused ? 'En pausa' : 'En marcha') : 'Tiempo terminado'}</p>
      <p className="max-w-full break-words text-lg font-semibold">{title}</p>
      <p className="font-mono text-7xl tabular-nums">{phase === 'end' ? '00:00' : `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`}</p>
      <div className="h-1 w-full bg-white/10"><div className="h-1 bg-white" style={{ width: `${phase === 'end' ? 100 : 100 - (left / total) * 100}%` }} /></div>
      {phase === 'end'
        ? <button className="btn" onClick={onDone}>Marcar como hecha</button>
        : <>
          <button className="btn" onClick={finishPhase}><Swap a="Saltar preparación" b="Saltar tiempo" on={phase === 'run'} /></button>
          <button className="ghost" onClick={togglePause}>{paused ? 'Reanudar' : 'Pausar'}</button>
        </>}
      <button className="ghost" onClick={onClose}>Cerrar sin marcar</button>
    </div>
  );
}
