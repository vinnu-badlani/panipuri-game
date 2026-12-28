import { useEffect, useRef } from 'react';
import { animate } from 'framer-motion';
import { useGame } from '../../store/gameStore.ts';
import { RUSH_LIVES } from '../../game/mechanics/Modes.ts';
import { Coin } from './icons.tsx';

/** Number that rolls to its new value without re-rendering React. */
export function RollingNumber({ value, duration = 0.5, delay = 0, className }: { value: number; duration?: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null), from = useRef(0);
  useEffect(() => {
    const c = animate(from.current, value, { duration, delay, ease: 'easeOut', onUpdate: (v) => { from.current = v; if (ref.current) ref.current.textContent = Math.round(v).toLocaleString('en-IN'); } });
    return () => c.stop();
  }, [value, duration, delay]);
  return <span ref={ref} className={className}>0</span>;
}

export function ScoreDisplay() {
  const pill = useRef<HTMLDivElement>(null);
  const score = useGame((s) => s.stats.score), coins = useGame((s) => s.stats.coins);
  const rush = useGame((s) => s.mode === 'rush'), lives = useGame((s) => s.lives);
  const satisfaction = useGame((s) => s.satisfaction);
  // The counter pops as the flying coins arrive.
  useEffect(() => {
    if (!coins) return;
    const t = setTimeout(() => pill.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', filter: 'brightness(1.5)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }), 900);
    return () => clearTimeout(t);
  }, [coins]);
  const face = satisfaction >= 80 ? '😄' : satisfaction >= 55 ? '🙂' : satisfaction >= 30 ? '😐' : '😠';
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="pill px-3 text-[23px] leading-[34px] font-extrabold text-mari tabular-nums" aria-label={`Score ${score}`}><RollingNumber value={score} /></div>
      <div className="flex items-center gap-1">
      <div ref={pill} className="pill flex items-center gap-1 pr-2.5 pl-1 text-[16px] leading-6 font-extrabold tabular-nums" aria-label={`Coins ${coins}`}><Coin className="size-5" /><RollingNumber value={coins} delay={0.7} /></div>
      <div className="pill flex items-center gap-1 px-1.5 leading-6" role="meter" aria-label="Customer satisfaction" aria-valuenow={satisfaction} aria-valuemin={0} aria-valuemax={100}>
        <span className="text-[15px]" aria-hidden="true">{face}</span>
        <span className="h-2 w-8 overflow-hidden rounded-full bg-white/20"><span className="block h-full origin-left transition-transform duration-500" style={{ transform: `scaleX(${satisfaction / 100})`, background: satisfaction >= 55 ? '#52c234' : satisfaction >= 30 ? '#ffb300' : '#e53935' }} /></span>
      </div>
      {rush && (
        <div className="flex gap-0.5" aria-label={`${lives} chances left`}>
          {Array.from({ length: RUSH_LIVES }, (_, i) => <svg key={i} viewBox="0 0 24 24" className="size-5" fill={i < lives ? '#e91e63' : '#4a0618'} stroke="#fff3d6" strokeWidth="2"><path d="M12 21C4 15 2 11 2 7.500A5.300 5.300 0 0 1 12 5a5.300 5.300 0 0 1 10 2.500C22 11 20 15 12 21z" /></svg>)}
        </div>
      )}
      </div>
    </div>
  );
}
