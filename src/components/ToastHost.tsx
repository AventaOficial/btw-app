import { AnimatePresence, motion } from 'motion/react';
import { dismissToast, useToasts } from '../lib/toast';

export default function ToastHost() {
  const items = useToasts();
  const toast = items[0];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(10px,env(safe-area-inset-top))] z-[60] flex justify-center px-3">
      <AnimatePresence initial={false}>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast-pill pointer-events-auto"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
          >
            <p className="min-w-0 truncate text-xs">{toast.text}</p>
            {toast.undo && <button className="ghost !min-h-[32px] shrink-0 px-3 text-[11px]" onClick={() => { toast.undo?.(); dismissToast(toast.id); }}>Deshacer</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
