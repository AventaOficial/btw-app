import { useState } from 'react';
import NodeSheet from '../components/NodeSheet';
import { NODES, usePersist, type NodeCard } from '../store';

const POS: Record<string, [number, number]> = {
  btw: [160, 120], domo: [160, 36], aventa: [250, 70], moto: [268, 150],
  salud: [220, 210], finanzas: [100, 210], porque: [52, 150], habitos: [70, 70],
};

export default function Cerebro() {
  const [nodes, setNodes] = usePersist<NodeCard[]>('btw.nodes', NODES);
  const [open, setOpen] = useState<string | null>(null);
  const current = nodes.find(n => n.id === open);
  return (
    <section className="space-y-3">
      <h1 className="text-xl font-bold">Cerebro</h1>
      <p className="text-xs text-white/50">Toca un nodo para abrir la ficha.</p>
      <svg viewBox="0 0 320 250" className="card h-64 w-full" role="img" aria-label="Grafo de nodos">
        {nodes.filter(n => n.id !== 'btw').map(n => {
          const a = POS.btw, b = POS[n.id] ?? [160, 120];
          return <line key={n.id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgba(255,255,255,.2)" />;
        })}
        {nodes.map(n => {
          const [x, y] = POS[n.id] ?? [160, 120];
          return (
            <g key={n.id} onClick={() => setOpen(n.id)} className="cursor-pointer">
              <circle cx={x} cy={y} r={n.id === 'btw' ? 10 : 6} fill="#fff" />
              <text x={x} y={y + 18} textAnchor="middle" fill="rgba(255,255,255,.8)" fontSize="9">{n.title}</text>
            </g>
          );
        })}
      </svg>
      {current && <NodeSheet node={current} onClose={() => setOpen(null)} onSave={n => setNodes(nodes.map(x => x.id === n.id ? n : x))} />}
    </section>
  );
}
