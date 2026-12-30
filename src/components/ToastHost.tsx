import { AnimatePresence, motion } from 'motion/react';
import { dismissToast, useToasts } from '../lib/toast';

export default function ToastHost() {
  const items = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md flex-col gap-2 px-3.5">
      <AnimatePresence initial={false}>
        {items.map(t => (
          <motion.div
            key={t.id}
            className="card pointer-events-auto flex items-center justify-between gap-2 py-2"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <p className="min-w-0 text-xs">{t.text}</p>
            {t.undo && <button className="ghost !min-h-[36px] px-3" onClick={() => { t.undo?.(); dismissToast(t.id); }}>Deshacer</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
