import { useState } from 'react';
import Desarrollo from './Desarrollo';
import Frutos from './Frutos';
import Mentores from './Mentores';
import type { Mission } from '../store';
const SUB = ['Caminos', 'Frutos', 'Mentores'];
export default function Mente({ addMission }: { addMission: (m: Mission) => void }) {
  const [s, setS] = useState(SUB[0]);
  return <div className="space-y-3"><div className="flex gap-1">{SUB.map(x => <button key={x} className={`${x === s ? 'ghost bg-white/15' : 'ghost'} min-w-0 flex-1`} onClick={() => setS(x)}>{x}</button>)}</div>
    {s === 'Caminos' ? <Desarrollo addMission={addMission} /> : s === 'Frutos' ? <Frutos /> : <Mentores />}</div>;
}
