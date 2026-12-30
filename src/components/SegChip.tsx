import { motion } from 'motion/react';

export default function SegChip({
  on, children, onClick, grow,
}: { on: boolean; children: string; onClick: () => void; grow?: boolean }) {
  return (
    <motion.button
      type="button"
      layout
      onClick={onClick}
      className={`${on ? 'btn' : 'ghost'} ${grow ? 'min-w-0 flex-1 !px-1' : '!px-3'}`}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      {children}
    </motion.button>
  );
}
