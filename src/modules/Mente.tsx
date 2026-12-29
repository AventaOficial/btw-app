import { useState } from 'react';
import Desarrollo from './Desarrollo';
import Cerebro from './Cerebro';
import Arbol from './Arbol';
import Frutos from './Frutos';
import Mentores from './Mentores';
import type { Mission } from '../store';

const SUB = ['Desarrollo', 'Cerebro', 'Árbol', 'Frutos', 'Mentores'] as const;

export default function Mente({ addMission }: { addMission: (m: Mission) => void }) {
  const [s, setS] = useState<(typeof SUB)[number]>('Desarrollo');
  return <div className="stagger space-y-3">
    <div className="flex gap-1 overflow-x-auto pb-1">
      {SUB.map(x => <button key={x} className={`${x === s ? 'ghost bg-white/15' : 'ghost'} shrink-0 !px-3`} onClick={() => setS(x)}>{x}</button>)}
    </div>
    {s === 'Desarrollo' && <Desarrollo addMission={addMission} />}
    {s === 'Cerebro' && <Cerebro />}
    {s === 'Árbol' && <Arbol />}
    {s === 'Frutos' && <Frutos />}
    {s === 'Mentores' && <Mentores />}
  </div>;
}
