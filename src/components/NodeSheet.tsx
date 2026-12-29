import { useState } from 'react';
import Sheet from './Sheet';
import type { NodeCard } from '../store';

const TABS = ['Resumen', 'Notas', 'Comentarios', 'Ideas', 'Descartes', 'Roadmap', 'Actualizaciones'] as const;

export default function NodeSheet({ node, onClose, onSave }: { node: NodeCard; onClose: () => void; onSave: (n: NodeCard) => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Resumen');
  return (
    <Sheet title={node.title} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map(t => <button key={t} className={`${t === tab ? 'ghost bg-white/15' : 'ghost'} !px-3 text-[11px]`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === 'Resumen' && <p className="text-sm text-white/80">{node.summary}</p>}
      {tab === 'Notas' && <textarea className="field min-h-[120px]" value={node.notes} onChange={e => onSave({ ...node, notes: e.target.value })} />}
      {tab === 'Comentarios' && <textarea className="field min-h-[120px]" value={node.comments} onChange={e => onSave({ ...node, comments: e.target.value })} />}
      {tab === 'Ideas' && (node.ideas.length ? node.ideas.map(x => <p key={x} className="card mb-2 text-sm">{x}</p>) : <p className="text-xs text-white/45">Sin ideas todavía.</p>)}
      {tab === 'Descartes' && (node.discarded.length ? node.discarded.map(x => <p key={x} className="card mb-2 text-sm line-through text-white/50">{x}</p>) : <p className="text-xs text-white/45">Sin descartes.</p>)}
      {tab === 'Roadmap' && (node.roadmap.length ? node.roadmap.map(x => <p key={x} className="card mb-2 text-sm">→ {x}</p>) : <p className="text-xs text-white/45">Sin roadmap.</p>)}
      {tab === 'Actualizaciones' && (node.updates.length ? node.updates.map(x => <p key={x} className="card mb-2 mono text-xs">{x}</p>) : <p className="text-xs text-white/45">Sin actualizaciones.</p>)}
    </Sheet>
  );
}
