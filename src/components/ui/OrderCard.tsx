import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { frontCustomer, useGame } from '../../store/gameStore.ts';
import { CUSTOMER_TYPES } from '../../game/customers/CustomerAI.ts';
import { live } from '../../game/mechanics/GameTimer.ts';
import { INGREDIENTS } from '../../game/palette.ts';
import { BowlIcon, PuriIcon } from './icons.tsx';

function PatienceBar({ id }: { id: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const p = Math.max(0, live.patience.get(id) ?? 1);
      if (ref.current) { ref.current.style.transform = `scaleX(${p})`; ref.current.style.background = p > 0.55 ? '#3fae2a' : p > 0.27 ? '#ff9800' : '#e53935'; }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [id]);
  return <div className="h-3 overflow-hidden rounded-full bg-[#e3c79a]" role="meter" aria-label="Customer patience"><div ref={ref} className="h-full origin-left rounded-full" /></div>;
}

const TYPE_COLOR = { regular: '#0f8a86', impatient: '#d32f2f', foodie: '#e06500', confused: '#5b6abf', vip: '#4a0618', funny: '#d81b60' };

/** The front customer's order: what goes in, then one picture per puri. */
export function OrderCard() {
  const c = useGame(frontCustomer);
  return (
    <AnimatePresence mode="popLayout">
      {c && (
        <motion.section
          key={c.id} data-order={JSON.stringify(c.order)} aria-label={`Order from ${c.name}`}
          initial={{ y: -40, opacity: 0, rotate: -3 }} animate={{ y: 0, opacity: 1, rotate: -0.6 }} exit={{ y: -30, opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          className="slip relative w-full max-w-[380px] px-3 pt-1.5 pb-1.5"
        >
          <div className="flex items-center gap-2">
            <strong className="truncate text-[17px] leading-6 font-extrabold">{c.name}</strong>
            <span className="rounded-md px-1.5 text-[13px] leading-[19px] font-extrabold whitespace-nowrap text-white" style={{ background: TYPE_COLOR[c.type] }}>{CUSTOMER_TYPES[c.type].label}</span>
          </div>
          <motion.p key={c.line} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="truncate text-[14px] leading-5 text-ranidark">“{c.line}”</motion.p>
          <PatienceBar id={c.id} />
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex flex-col gap-0.5 border-r-2 border-dashed border-[#d9b37a] pr-2">
              {c.order.fillings.map((f) => (
                <span key={f} className="flex items-center gap-1 text-[15px] leading-6 font-extrabold whitespace-nowrap"><BowlIcon id={f} className={c.order.fillings.length > 1 ? 'size-7' : 'size-9'} />{INGREDIENTS[f].label}</span>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 justify-evenly">
              {c.order.items.map((it, i) => (
                <motion.div key={i} layout className={`flex max-w-[62px] min-w-0 flex-1 flex-col items-center ${it.done ? 'opacity-55' : ''}`}>
                  <motion.div key={`${it.pani}${it.done}`} initial={{ scale: 1.35 }} animate={{ scale: 1 }}><PuriIcon item={it} className="size-11" /></motion.div>
                  <span className="text-[13px] leading-4 font-extrabold whitespace-nowrap" style={{ color: INGREDIENTS[it.pani].dark }}>{it.pani === 'hing' ? 'Hing' : INGREDIENTS[it.pani].label}</span>
                  {[it.chutney && 'Chutney', it.sev && 'Sev'].filter(Boolean).map((x) => <span key={String(x)} className="text-[12px] leading-[13px] font-extrabold whitespace-nowrap text-ranidark">+{x}</span>)}
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
