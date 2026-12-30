import { useEffect, useRef, useState } from 'react';
import Hero3D from './Hero3D';
import Num from './Num';

type HatchMode = 'trazo' | 'ascii';

export default function CaidaAscenso({
  progress, pulse,
}: { progress: number; beat?: string; pulse: number }) {
  const [mode, setMode] = useState<HatchMode>('trazo');
  const [preview, setPreview] = useState<number | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  const scrub = (clientX: number) => {
    const el = bar.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    setPreview(t * 100);
  };

  useEffect(() => {
    const up = () => setPreview(null);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const shown = preview ?? progress;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="label">Caída → Ascenso</p>
        <div className="flex rounded-full border border-white/10 p-0.5">
          <button className={`hit rounded-full px-3 text-[11px] ${mode === 'trazo' ? 'bg-white/15' : 'text-white/45'}`} onClick={() => setMode('trazo')}>Trazo</button>
          <button className={`hit rounded-full px-3 text-[11px] ${mode === 'ascii' ? 'bg-white/15' : 'text-white/45'}`} onClick={() => setMode('ascii')}>ASCII</button>
        </div>
      </div>
      <Hero3D progress={progress} ascii={mode === 'ascii'} pulse={pulse} preview={preview} />
      <div
        ref={bar}
        className="scrub px-2"
        role="slider"
        aria-label="Vista previa de caída a ascenso"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(shown)}
        tabIndex={0}
        onPointerDown={e => { (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId); scrub(e.clientX); }}
        onPointerMove={e => { if (e.buttons) scrub(e.clientX); }}
      >
        <div className="mb-1 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-1 bg-white" style={{ width: `${shown}%` }} />
        </div>
        <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-white/40">
          <span>Caída</span><span className="mono"><Num value={shown} format={n => `${Math.round(n)}%`} /></span><span>Ascenso</span>
        </div>
      </div>
    </div>
  );
}
