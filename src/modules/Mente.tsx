import { useState } from 'react';
import Desarrollo from './Desarrollo';
import Cerebro from './Cerebro';
import Arbol from './Arbol';
import Frutos from './Frutos';
import Mentores from './Mentores';
import SegChip from '../components/SegChip';
import type { Mission } from '../store';

const SUB = ['Desarrollo', 'Cerebro', 'Árbol', 'Frutos', 'Mentores'] as const;

export default function Mente({ addMission }: { addMission: (m: Mission) => void }) {
  const [s, setS] = useState<(typeof SUB)[number]>('Desarrollo');
  return <div className="stagger space-y-3">
    <div className="chips">
      {SUB.map(x => <SegChip key={x} on={x === s} onClick={() => setS(x)}>{x}</SegChip>)}
    </div>
    {s === 'Desarrollo' && <Desarrollo addMission={addMission} />}
    {s === 'Cerebro' && <Cerebro />}
    {s === 'Árbol' && <Arbol />}
    {s === 'Frutos' && <Frutos />}
    {s === 'Mentores' && <Mentores />}
  </div>;
}
