import { useEffect, useState } from 'react';
import Hoy from './modules/Hoy';
import Salud from './modules/Salud';
import Finanzas from './modules/Finanzas';
import Mente from './modules/Mente';
import Onboarding from './components/Onboarding';
import { EMPTY_ONBOARDING, SEED, usePersist, type Mission, type Onboarding as OnboardingState } from './store';

const TABS = ['Hoy', 'Salud', 'Finanzas', 'Mente'] as const;

function needsOnboarding() {
  try {
    if (localStorage.getItem('btw.onboarding')) return false;
    if (localStorage.getItem('btw.missions') || localStorage.getItem('btw.migrated')) return false;
    return true;
  } catch { return true; }
}

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Hoy');
  const [missions, setMissions] = usePersist<Mission[]>('btw.missions', SEED);
  const [onboarding, setOnboarding] = usePersist<OnboardingState>('btw.onboarding', EMPTY_ONBOARDING);
  const [gate, setGate] = useState(needsOnboarding);

  useEffect(() => {
    if (!gate && !onboarding.done && (localStorage.getItem('btw.missions') || localStorage.getItem('btw.migrated'))) {
      setOnboarding({ done: true, skipped: true });
    }
  }, [gate, onboarding.done, setOnboarding]);

  return (
    <div className="mx-auto min-h-dvh max-w-md px-3.5 pb-24 pt-[max(1rem,env(safe-area-inset-top))]">
      {gate ? <Onboarding onDone={() => setGate(false)} /> : <>
        {tab === 'Hoy' && <Hoy missions={missions} setMissions={setMissions} onTab={setTab} />}
        {tab === 'Salud' && <Salud />}
        {tab === 'Finanzas' && <Finanzas />}
        {tab === 'Mente' && <Mente addMission={m => setMissions(l => [...l, m])} />}
        <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t border-white/10 bg-black/80 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          {TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`min-h-[56px] min-w-0 flex-1 text-xs ${t === tab ? 'font-semibold' : 'text-white/45'}`}>{t}</button>)}
        </nav>
      </>}
    </div>
  );
}
