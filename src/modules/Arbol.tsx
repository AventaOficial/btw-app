import { useState } from 'react';
import NodeSheet from '../components/NodeSheet';
import { NODES, usePersist, type NodeCard } from '../store';

export default function Arbol() {
  const [nodes, setNodes] = usePersist<NodeCard[]>('btw.nodes', NODES);
  const [open, setOpen] = useState<string | null>(null);
  const root = nodes.find(n => n.id === 'btw') ?? nodes[0];
  const kids = nodes.filter(n => n.id !== 'btw');
  const current = nodes.find(n => n.id === open);
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-bold">Árbol</h1>
      <button className="card tilt w-full text-left" onClick={() => setOpen(root.id)}>
        <p className="label">Raíz</p>
        <p className="font-semibold">{root.title}</p>
      </button>
      <div className="ml-3 space-y-2 border-l border-white/15 pl-3">
        {kids.map(n => (
          <button key={n.id} className="card tilt w-full text-left" onClick={() => setOpen(n.id)}>
            <p className="text-sm">{n.title}</p>
            <p className="text-xs text-white/45">{n.summary}</p>
          </button>
        ))}
      </div>
      {current && <NodeSheet node={current} onClose={() => setOpen(null)} onSave={n => setNodes(nodes.map(x => x.id === n.id ? n : x))} />}
    </section>
  );
}
