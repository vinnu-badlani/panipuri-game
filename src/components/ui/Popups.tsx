import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onGameEvent } from '../../game/events.ts';
import { juice } from '../../game/juice.ts';

interface Pop { id: number; text: string; sub?: string; tone: 'good' | 'bad' | 'combo' | 'hint'; x?: number; y?: number }
let n = 0;

/** Floating points, combo shouts and gentle "not yet" nudges. */
export function Popups() {
  const [pops, setPops] = useState<Pop[]>([]);
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const add = (p: Omit<Pop, 'id'>, delay = 0, life = 1100) => {
      const id = ++n;
      const later = (f: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
      later(() => setPops((l) => [...l.filter((x) => p.tone !== 'hint' || x.tone !== 'hint'), { ...p, id }]), delay);
      later(() => setPops((l) => l.filter((x) => x.id !== id)), delay + life);
    };
    const off = onGameEvent((e) => {
      if (e.t === 'timeBonus') add({ text: `+${e.seconds}s`, sub: 'Festival bonus', tone: 'good', x: 0.5, y: 0.2 }, 500);
      if (e.t === 'orderDone') add({ x: juice.anchor.x, y: juice.anchor.y, text: `+${e.points}`, sub: e.perfect ? (e.fast ? 'Perfect + Fast!' : 'Perfect!') : 'Served', tone: 'good' }, 340);
      if (e.t === 'penalty') add({ text: `${e.points}`, sub: e.label, tone: 'bad' }, e.label === 'Customer left' ? 0 : 340);
      if (e.t === 'combo') add({ text: e.text, sub: `${e.n} combo`, tone: 'combo' }, 420, 1300);
      if (e.t === 'deny') add({ text: e.msg, tone: 'hint' }, 0, 900);
    });
    return () => { off(); timers.forEach(clearTimeout); };
  }, []);
  return (
    <div className="ghost absolute inset-0 overflow-hidden" aria-live="polite">
      <AnimatePresence>
        {pops.map((p) => p.tone === 'hint' ? (
          <motion.div key={p.id} initial={{ y: 12, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="absolute top-[56%] left-1/2 rounded-xl bg-maroon px-4 py-1 text-[17px] whitespace-nowrap text-paper min-[820px]:top-[60%]">{p.text}</motion.div>
        ) : p.tone === 'combo' ? (
          <motion.div key={p.id} initial={{ scale: 0.2, opacity: 0, x: '-50%', rotate: -10 }} animate={{ scale: [0.2, 1.15, 1], opacity: 1, rotate: -5 }} exit={{ scale: 1.3, opacity: 0 }} className="absolute top-[46%] left-1/2 text-center">
            <div className="paint text-[clamp(40px,12vw,84px)] whitespace-nowrap">{p.text}</div>
          </motion.div>
        ) : (
          <motion.div key={p.id} initial={{ y: 20, scale: 0.4, opacity: 0, x: '-50%' }} animate={{ y: -70, scale: 1, opacity: 1 }} exit={{ y: -110, opacity: 0 }} transition={{ duration: 0.75, ease: 'easeOut' }} className="absolute top-[42%] left-[74%] text-center min-[820px]:left-[62%]"
            style={p.x === undefined ? undefined : { left: `${Math.min(0.82, Math.max(0.18, p.x + 0.18)) * 100}%`, top: `${Math.min(0.6, Math.max(0.28, p.y!)) * 100}%` }}>
            <div className="text-[42px] leading-9 font-extrabold" style={{ color: p.tone === 'good' ? '#ffe14d' : '#ff5a4d', WebkitTextStroke: '7px #4a0618', paintOrder: 'stroke fill' }}>{p.text}</div>
            <div className="mt-1 inline-block rounded-md bg-maroon px-2 text-[14px] whitespace-nowrap text-paper">{p.sub}</div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
