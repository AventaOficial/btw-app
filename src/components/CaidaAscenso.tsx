import { useEffect, useState } from 'react';
import HatchMotion, { type HatchMode } from './HatchMotion';
import Num from './Num';

export default function CaidaAscenso({ progress, beat }: { progress: number; beat?: string }) {
  const [mode, setMode] = useState<HatchMode>('trazo');
  const [punch, setPunch] = useState(false);
  useEffect(() => {
    setPunch(true);
    const id = window.setTimeout(() => setPunch(false), 120);
    return () => clearTimeout(id);
  }, [mode, progress, beat]);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="label">Caída → Ascenso</p>
        <div className="flex rounded-full border border-white/10 p-0.5">
          <button className={`hit rounded-full px-3 text-[11px] ${mode === 'trazo' ? 'bg-white/15' : 'text-white/45'}`} onClick={() => setMode('trazo')}>Trazo</button>
          <button className={`hit rounded-full px-3 text-[11px] ${mode === 'ascii' ? 'bg-white/15' : 'text-white/45'}`} onClick={() => setMode('ascii')}>ASCII</button>
        </div>
      </div>
      <div className={punch ? 'punch' : ''}>
        <HatchMotion scene="caida-ascenso" progress={progress} fps={12} mode={mode} className="mx-auto w-[78%]" />
      </div>
      <div className="flex justify-between px-2 text-[10px] uppercase tracking-[0.18em] text-white/40">
        <span>Caída</span><span className="mono"><Num value={progress} format={n => `${Math.round(n)}%`} /></span><span>Ascenso</span>
      </div>
    </div>
  );
}
