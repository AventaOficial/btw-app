import { dismissToast, useToasts } from '../lib/toast';

export default function ToastHost() {
  const items = useToasts();
  if (!items.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md flex-col gap-2 px-3.5">
      {items.map(t => (
        <div key={t.id} className="card toast-in pointer-events-auto flex items-center justify-between gap-2 py-2">
          <p className="min-w-0 text-xs">{t.text}</p>
          {t.undo && <button className="ghost !min-h-[36px] px-3" onClick={() => { t.undo?.(); dismissToast(t.id); }}>Deshacer</button>}
        </div>
      ))}
    </div>
  );
}
