import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';

export function Modal({ label, onClose, children, wide }: { label: string; onClose?: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <motion.div className="hit absolute inset-0 z-20 grid place-items-center bg-[#4a0618]/45 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} data-scroll
        initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85, y: 20 }} transition={{ type: 'spring', stiffness: 380, damping: 25 }}
        className={`panel max-h-full w-full overflow-y-auto p-5 outline-none ${wide ? 'max-w-[520px]' : 'max-w-[380px]'}`}>
        {children}
      </motion.div>
    </motion.div>
  );
}
