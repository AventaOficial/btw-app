import { useState } from 'react';
import Sheet from './Sheet';
import type { NodeCard } from '../store';

const TABS = ['Resumen', 'Notas', 'Comentarios', 'Ideas', 'Descartes', 'Roadmap', 'Actualizaciones'] as const;
const LISTS = {
  Ideas: 'ideas', Descartes: 'discarded', Roadmap: 'roadmap', Actualizaciones: 'updates',
} as const;

export default function NodeSheet({ node, onClose, onSave }: { node: NodeCard; onClose: () => void; onSave: (n: NodeCard) => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Resumen');
  const [draft, setDraft] = useState('');
  const key = tab in LISTS ? LISTS[tab as keyof typeof LISTS] : null;
  const items = key ? node[key] : [];
  return (
    <Sheet title={node.title} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map(t => <button key={t} className={`${t === tab ? 'ghost bg-white/15' : 'ghost'} !px-3 text-[11px]`} onClick={() => { setTab(t); setDraft(''); }}>{t}</button>)}
      </div>
      {tab === 'Resumen' && <p className="text-sm text-white/80">{node.summary}</p>}
      {tab === 'Notas' && <textarea className="field min-h-[120px]" value={node.notes} onChange={e => onSave({ ...node, notes: e.target.value })} />}
      {tab === 'Comentarios' && <textarea className="field min-h-[120px]" value={node.comments} onChange={e => onSave({ ...node, comments: e.target.value })} />}
      {key && <>
        {!items.length && <p className="text-xs text-white/45">Nada aquí todavía.</p>}
        {items.map(x => <div key={x} className="card mb-2 flex items-start justify-between gap-2 text-sm">
          <p className={`min-w-0 ${tab === 'Descartes' ? 'line-through text-white/50' : ''}`}>{tab === 'Roadmap' ? `→ ${x}` : x}</p>
          <button className="ghost !min-h-[40px] shrink-0 px-3 text-[11px]" onClick={() => onSave({ ...node, [key]: items.filter(i => i !== x) })}>Quitar</button>
        </div>)}
        <form className="mt-2 flex gap-2" onSubmit={e => {
          e.preventDefault();
          const v = draft.trim();
          if (!v) return;
          onSave({ ...node, [key]: [...items, v] });
          setDraft('');
        }}>
          <input className="field" value={draft} onChange={e => setDraft(e.target.value)} placeholder={`Añadir a ${tab.toLowerCase()}`} aria-label={`Añadir a ${tab}`} />
          <button className="btn shrink-0">Añadir</button>
        </form>
      </>}
    </Sheet>
  );
}
