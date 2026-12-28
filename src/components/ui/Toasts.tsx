import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onGameEvent } from '../../game/events.ts';

interface Toast { id: number; icon: string; title: string; sub: string }
let n = 0;

/** Achievements, level-ups and gifts. */
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => onGameEvent((e) => {
    if (e.t !== 'toast') return;
    const id = ++n;
    setList((l) => [...l.slice(-2), { id, icon: e.icon, title: e.title, sub: e.sub }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 2600);
  }), []);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30%] z-40 flex flex-col items-center gap-2 px-4" role="status">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ x: 140, opacity: 0, rotate: 4 }} animate={{ x: 0, opacity: 1, rotate: -1 }} exit={{ x: -140, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }} className="panel flex items-center gap-3 px-4 py-2">
            <span className="text-[30px]" aria-hidden="true">{t.icon}</span>
            <span className="flex flex-col leading-5"><strong className="text-[18px] text-mari">{t.title}</strong><span className="text-[13px]">{t.sub}</span></span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
