import { useState } from 'react';
import { EMPTY_PROFILE, SEED, usePersist, type Mission, type Mode, type Onboarding as OnboardingState, type Profile } from '../store';

const STEPS = ['Identidad', 'Meta', 'Misiones'] as const;

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [profile, setProfile] = usePersist<Profile>('btw.profile', EMPTY_PROFILE);
  const [, setOnboarding] = usePersist<OnboardingState>('btw.onboarding', { done: false, skipped: false });
  const [, setMissions] = usePersist<Mission[]>('btw.missions', SEED);
  const [, setMode] = usePersist<Mode>('btw.mode', 'supervivencia');
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => ({
    name: profile.name, goal: profile.goal, why: profile.why, mode: profile.mode,
    missions: SEED.map(m => ({ ...m })),
  }));

  const finish = (skipped: boolean) => {
    if (!skipped) {
      setProfile({ name: draft.name.trim(), goal: draft.goal.trim(), why: draft.why.trim(), mode: draft.mode });
      setMode(draft.mode);
      setMissions(draft.missions.map((m, i) => ({
        ...SEED[i],
        easy: m.easy.trim() || SEED[i].easy,
        full: m.full.trim() || SEED[i].full,
        why: m.why.trim() || draft.why.trim() || SEED[i].why,
        done: false,
      })));
    }
    setOnboarding({ done: true, skipped });
    onDone();
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-black px-3.5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="mx-auto max-w-md space-y-3">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">BTW · {step + 1}/3</p>
        <h1 id="ob-title" className="text-xl font-bold">Born To Win</h1>
        <p className="text-xs text-white/50">{STEPS[step]}</p>

        {step === 0 && <div className="card space-y-3">
          <p className="text-sm">Elige cómo vas a ejecutar hoy. Supervivencia es el mínimo que no rompe la cadena. 1% es la meta real.</p>
          <input className="field" placeholder="Tu nombre (opcional)" aria-label="Tu nombre" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
          <div className="flex gap-2">
            <button className={draft.mode === 'supervivencia' ? 'btn flex-1' : 'ghost flex-1'} onClick={() => setDraft({ ...draft, mode: 'supervivencia' })}>Supervivencia</button>
            <button className={draft.mode === 'uno' ? 'btn flex-1' : 'ghost flex-1'} onClick={() => setDraft({ ...draft, mode: 'uno' })}>1%</button>
          </div>
        </div>}

        {step === 1 && <div className="card space-y-3">
          <p className="text-sm">Una meta concreta y el motivo raíz. Esto ancla las misiones y los Frutos.</p>
          <input className="field" placeholder="Meta (ej. Domo, Aventa, salud)" aria-label="Meta" value={draft.goal} onChange={e => setDraft({ ...draft, goal: e.target.value })} />
          <textarea className="field min-h-[88px]" placeholder="¿Por qué haces esto?" aria-label="¿Por qué?" value={draft.why} onChange={e => setDraft({ ...draft, why: e.target.value })} />
        </div>}

        {step === 2 && <div className="space-y-2">
          <p className="text-sm">Tres misiones iniciales. Puedes dejar las de ejemplo o reescribirlas.</p>
          {draft.missions.map((m, i) => (
            <div key={m.id} className="card space-y-2">
              <p className="text-xs text-white/45">Misión {i + 1}</p>
              <input className="field" aria-label={`Supervivencia ${i + 1}`} value={m.easy} onChange={e => setDraft({ ...draft, missions: draft.missions.map(x => x.id === m.id ? { ...x, easy: e.target.value } : x) })} />
              <input className="field" aria-label={`Modo 1% ${i + 1}`} value={m.full} onChange={e => setDraft({ ...draft, missions: draft.missions.map(x => x.id === m.id ? { ...x, full: e.target.value } : x) })} />
            </div>
          ))}
        </div>}

        <div className="flex gap-2">
          {step > 0 && <button className="ghost flex-1" onClick={() => setStep(step - 1)}>Atrás</button>}
          {step < 2
            ? <button className="btn flex-1" onClick={() => setStep(step + 1)}>Continuar</button>
            : <button className="btn flex-1" onClick={() => finish(false)}>Empezar</button>}
        </div>
        <button className="ghost w-full" onClick={() => finish(true)}>Omitir e ir a Hoy</button>
      </div>
    </div>
  );
}
