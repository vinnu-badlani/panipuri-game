import { useGame } from '../../store/gameStore.ts';
import { formatClock } from '../../game/mechanics/GameTimer.ts';
import { comboMultiplier } from '../../game/mechanics/ComboSystem.ts';
import { getChallenge } from '../../game/mechanics/Modes.ts';
import { AnimatePresence, motion } from 'framer-motion';

export function Timer() {
  const clock = useGame((s) => s.clock), mode = useGame((s) => s.mode), combo = useGame((s) => s.combo);
  const ch = getChallenge(useGame((s) => s.challenge));
  const progress = useGame((s) => (ch ? Math.min(ch.goal, ch.progress(s.stats, s.combo)) : 0));
  const countsDown = mode === 'classic' || (ch && ch.time !== null);
  const urgent = countsDown && clock <= 10;
  return (
    <div className="flex flex-col items-center">
      <div className={`pill px-4 pt-0.5 text-[30px] leading-[38px] font-extrabold tabular-nums ${urgent ? 'bg-rani! text-white' : 'text-paper'}`} role="timer" aria-label={countsDown ? 'Time left' : 'Time played'}>
        <motion.span key={urgent ? clock : 'calm'} initial={{ scale: urgent ? 1.35 : 1 }} animate={{ scale: 1 }} className="inline-block">{formatClock(clock)}</motion.span>
      </div>
      {ch && <div className="-mt-1 rounded-full bg-teal px-3 text-[15px] font-extrabold text-white">{progress} / {ch.goal}</div>}
      <AnimatePresence>
        {combo >= 2 && (
          <motion.div key="combo" initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: -3 }} exit={{ scale: 0 }} className="-mt-0.5 rounded-lg bg-mari px-2.5 text-[15px] leading-6 font-extrabold whitespace-nowrap text-maroon">
            <motion.span key={combo} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="inline-block">{combo} combo</motion.span> ×{comboMultiplier(combo).toFixed(1)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
