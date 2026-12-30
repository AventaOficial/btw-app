import { useState } from 'react';
import { usePersist } from '../store';
import { pushToast } from '../lib/toast';
type Mentor = { id: string; title: string };
const videoId = (u: string) => u.match(/(?:youtu\.be\/|[?&]v=|shorts\/)([\w-]{11})/)?.[1];
export default function Mentores() {
  const [list, setList] = usePersist<Mentor[]>('btw.mentors', []);
  const [url, setUrl] = useState(''), [title, setTitle] = useState(''), [error, setError] = useState('');
  return <section className="space-y-3"><h1 className="text-xl font-bold">Mentores</h1>
    <form className="space-y-2" onSubmit={e => { e.preventDefault(); const id = videoId(url);
      if (!id) return setError('Pega un link de un video de YouTube.');
      setList([{ id, title: title.trim() || 'Video guardado' }, ...list.filter(m => m.id !== id)]); setUrl(''); setTitle(''); setError('');
      pushToast('Mentor guardado'); }}>
      <input className="field" value={url} onChange={e => setUrl(e.target.value)} placeholder="Link de YouTube" aria-label="Link de YouTube" />
      <input className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Mentor o título" aria-label="Mentor o título" />
      <button className="ghost w-full">Guardar mentor</button>{error && <p className="text-xs">{error}</p>}
    </form>
    {!list.length && <p className="card text-xs text-white/50">Aún no hay mentores. Pega un link de YouTube para guardarlo aquí.</p>}
    {list.map(m => <article key={m.id} className="card">
      <a className="block" href={`https://www.youtube.com/watch?v=${m.id}`} target="_blank" rel="noreferrer">
        <div className="skeleton aspect-video w-full" />
        <img className="aspect-video w-full rounded-xl object-cover grayscale" src={`https://img.youtube.com/vi/${m.id}/hqdefault.jpg`} alt="" onLoad={e => { (e.currentTarget.previousElementSibling as HTMLElement | null)?.remove(); }} />
        <p className="mt-2 text-sm">{m.title}</p>
      </a>
      <button className="ghost mt-2 w-full" onClick={() => {
        const prev = list;
        setList(list.filter(x => x.id !== m.id));
        pushToast('Mentor quitado', () => setList(prev));
      }}>Quitar</button>
    </article>)}
  </section>;
}
