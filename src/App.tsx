import { useEffect, useState } from 'react';
import Hoy from './modules/Hoy';
import Salud from './modules/Salud';
import Finanzas from './modules/Finanzas';
import Mente from './modules/Mente';
import Onboarding from './components/Onboarding';
import ToastHost from './components/ToastHost';
import CommandMenu from './components/CommandMenu';
import { EMPTY_HEALTH, EMPTY_ONBOARDING, SEED, day, usePersist, type Health, type Mission, type Onboarding as OnboardingState } from './store';
import { pushToast } from './lib/toast';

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
  const [health, setHealth] = usePersist<Health>('btw.health', EMPTY_HEALTH);
  const [onboarding, setOnboarding] = usePersist<OnboardingState>('btw.onboarding', EMPTY_ONBOARDING);
  const [gate, setGate] = useState(needsOnboarding);

  useEffect(() => {
    if (!gate && !onboarding.done && (localStorage.getItem('btw.missions') || localStorage.getItem('btw.migrated'))) {
      setOnboarding({ done: true, skipped: true });
    }
  }, [gate, onboarding.done, setOnboarding]);

  const go = (t: (typeof TABS)[number]) => {
    const run = () => setTab(t);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (doc.startViewTransition) doc.startViewTransition(run);
    else run();
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md px-3.5 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      {gate ? <Onboarding onDone={() => setGate(false)} /> : <>
        <div key={tab} className="stagger">
          {tab === 'Hoy' && <Hoy missions={missions} setMissions={setMissions} onTab={go} />}
          {tab === 'Salud' && <Salud />}
          {tab === 'Finanzas' && <Finanzas />}
          {tab === 'Mente' && <Mente addMission={m => setMissions(l => [...l, m])} />}
        </div>
        <CommandMenu actions={[
          { id: 'mision', label: 'Misión', hint: 'Hoy', run: () => { setMissions(l => [...l, { id: Date.now(), easy: 'Acción de 2 min', full: 'Bloque de 20 min', easySec: 120, fullSec: 1200, why: 'Bajar la fricción.', done: false }]); go('Hoy'); pushToast('Misión añadida'); } },
          { id: 'entreno', label: 'Entreno', hint: 'Salud', run: () => go('Salud') },
          { id: 'comida', label: 'Comida', hint: 'Salud', run: () => { const today = health.date === day() ? health : { ...EMPTY_HEALTH, date: day() }; setHealth({ ...today, kcal: today.kcal + 540, prot: today.prot + 42 }); go('Salud'); pushToast('Comida registrada'); } },
          { id: 'gasto', label: 'Gasto', hint: 'Finanzas', run: () => go('Finanzas') },
          { id: 'nodo', label: 'Nodo', hint: 'Mente', run: () => go('Mente') },
        ]} />
        <ToastHost />
        <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t border-white/10 bg-black/80 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          {TABS.map(t => <button key={t} onClick={() => go(t)} className={`min-h-[56px] min-w-0 flex-1 text-xs ${t === tab ? 'shimmer font-semibold' : 'text-white/45'}`}>{t}</button>)}
        </nav>
      </>}
    </div>
  );
}
