import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig, motion } from 'motion/react';
import { Brain, HeartPulse, Sun, Wallet } from 'lucide-react';
import Hoy from './modules/Hoy';
import Salud from './modules/Salud';
import Finanzas from './modules/Finanzas';
import Mente from './modules/Mente';
import Onboarding from './components/Onboarding';
import ToastHost from './components/ToastHost';
import CommandMenu from './components/CommandMenu';
import { EMPTY_ONBOARDING, KEYS, SEED, day, readStore, rollMissionDay, usePersist, type Mission, type Onboarding as OnboardingState } from './store';
import { pushToast } from './lib/toast';

const TABS = [
  { id: 'Hoy', icon: Sun },
  { id: 'Salud', icon: HeartPulse },
  { id: 'Finanzas', icon: Wallet },
  { id: 'Mente', icon: Brain },
] as const;

function needsOnboarding() {
  try {
    if (localStorage.getItem('btw.onboarding')) return false;
    if (localStorage.getItem('btw.missions') || localStorage.getItem('btw.migrated')) return false;
    return true;
  } catch { return true; }
}

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('Hoy');
  const [missions, setMissions] = usePersist<Mission[]>('btw.missions', SEED);
  const [onboarding, setOnboarding] = usePersist<OnboardingState>('btw.onboarding', EMPTY_ONBOARDING);
  const [gate, setGate] = useState(needsOnboarding);

  useEffect(() => {
    if (!gate && !onboarding.done && (localStorage.getItem('btw.missions') || localStorage.getItem('btw.migrated'))) {
      setOnboarding({ done: true, skipped: true });
    }
  }, [gate, onboarding.done, setOnboarding]);

  useEffect(() => {
    if (gate) return;
    const last = readStore(KEYS.missionDay, '');
    const today = day();
    if (last && last !== today && missions.some(m => m.done)) pushToast('Nuevo día: misiones listas');
    rollMissionDay(missions, setMissions);
  }, [gate, missions, setMissions]);

  const go = (t: (typeof TABS)[number]['id']) => {
    setTab(t);
    window.scrollTo(0, 0);
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
      <div className="aurora" aria-hidden="true" />
      <div className="app-shell mx-auto min-h-dvh max-w-md px-3.5">
        {gate ? <Onboarding onDone={() => setGate(false)} /> : <>
          <motion.div
            key={tab}
            className="stagger"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {tab === 'Hoy' && <Hoy missions={missions} setMissions={setMissions} onTab={go} />}
            {tab === 'Salud' && <Salud />}
            {tab === 'Finanzas' && <Finanzas />}
            {tab === 'Mente' && <Mente addMission={m => setMissions(l => [...l, m])} />}
          </motion.div>
          {createPortal(<>
            <CommandMenu actions={[
              { id: 'mision', label: 'Misión', hint: 'Hoy', run: () => { go('Hoy'); pushToast('Añade la misión en Hoy'); } },
              { id: 'entreno', label: 'Entreno', hint: 'Salud', run: () => go('Salud') },
              { id: 'comida', label: 'Comida', hint: 'Salud', run: () => go('Salud') },
              { id: 'gasto', label: 'Gasto', hint: 'Finanzas', run: () => go('Finanzas') },
              { id: 'nodo', label: 'Nodo', hint: 'Mente', run: () => go('Mente') },
            ]} />
            <ToastHost />
            <nav className="tabbar" aria-label="Principal">
              {TABS.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => go(id)}
                  className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] ${id === tab ? 'font-semibold text-white' : 'text-white/45'}`}
                >
                  {id === tab && <motion.span layoutId="tab-pill" className="tab-pill" />}
                  <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  {id}
                </button>
              ))}
            </nav>
          </>, document.body)}
        </>}
      </div>
    </MotionConfig>
  );
}
