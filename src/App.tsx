import { useState } from 'react';
import Hoy from './modules/Hoy';
import Salud from './modules/Salud';
import Finanzas from './modules/Finanzas';
import Mente from './modules/Mente';
import { SEED, usePersist } from './store';
const TABS = ['Hoy', 'Salud', 'Finanzas', 'Mente'] as const;
export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Hoy');
  const [missions, setMissions] = usePersist('btw.missions', SEED);
  return (
    <div className="mx-auto min-h-dvh max-w-md px-3.5 pb-24 pt-[max(1rem,env(safe-area-inset-top))]">
      {tab === 'Hoy' && <Hoy missions={missions} setMissions={setMissions} />}
      {tab === 'Salud' && <Salud />}
      {tab === 'Finanzas' && <Finanzas />}
      {tab === 'Mente' && <Mente addMission={m => setMissions(l => [...l, m])} />}
      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t border-white/10 bg-black/80 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        {TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`min-h-[56px] min-w-0 flex-1 text-xs ${t === tab ? 'font-semibold' : 'text-white/45'}`}>{t}</button>)}
      </nav>
    </div>
  );
}
