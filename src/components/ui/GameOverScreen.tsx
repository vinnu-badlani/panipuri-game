import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { getChallenge } from '../../game/mechanics/Modes.ts';
import { formatClock, live } from '../../game/mechanics/GameTimer.ts';
import { Modal } from './Modal.tsx';
import { levelFor, starsFor } from '../../game/mechanics/Progression.ts';
import { RollingNumber } from './ScoreDisplay.tsx';
import { Coin, Crown } from './icons.tsx';

const title = (score: number) => (score >= 4500 ? 'Pani Puri King!' : score >= 2800 ? 'Golgappa Guru' : score >= 1400 ? 'Chaat Champion' : score >= 500 ? 'Thela Trainee' : 'Kachcha Khiladi');

export function GameOverScreen() {
  const { stats, mode, challenge, won, newBest, endReason, satisfaction } = useGame.getState();
  const profile = useGame((s) => s.profile);
  const stars = starsFor(satisfaction), level = levelFor(profile.xp);
  const ch = getChallenge(challenge);
  const [note, setNote] = useState('');
  const [seconds] = useState(() => live.elapsed);
  // Players are still tapping when the clock hits zero, so the buttons wake up a beat later.
  const [armed, setArmed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setArmed(true), 1100); return () => clearTimeout(t); }, []);
  const go = (f: () => void) => () => { emit({ t: 'click' }); f(); };
  const { replay, toMenu } = useGame.getState();

  const share = async () => {
    emit({ t: 'click' });
    const what = ch ? (won ? `won the ${ch.title} challenge` : `scored ${stats.score} in ${ch.title}`) : `scored ${stats.score.toLocaleString('en-IN')} in ${mode === 'rush' ? 'Rush Hour' : mode === 'mela' ? 'Festival' : mode === 'zen' ? 'the Zen Stall' : 'Classic'}`;
    const text = `I ${what} on Pani Puri King! ${stats.served} customers served, best combo ${stats.bestCombo}. Ek plate aur laga bhaiya!`;
    const url = window.top === window && location.protocol.startsWith('http') ? location.origin : undefined;
    try { if (navigator.share) { await navigator.share({ title: 'Pani Puri King', text, url }); return; } }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url ? `${text} ${url}` : text); setNote('Score copied. Paste it anywhere!'); }
    catch { setNote(text); }
  };
  const rows: [string, number][] = [['Customers served', stats.served], ['Perfect orders', stats.perfect], ['Wrong orders', stats.wrong], ['Walked away', stats.lost], ['Best combo', stats.bestCombo]];
  return (
    <Modal label="Round over">
      <div className="text-center" data-over>
        {(newBest || won) && <motion.div initial={{ y: -80, rotate: -40, opacity: 0 }} animate={{ y: 0, rotate: -6, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 11, delay: 0.5 }}><Crown className="mx-auto -mb-1 w-20" /></motion.div>}
        <h2 className="paint text-[clamp(34px,10.500vw,46px)]">{ch ? (won ? 'Crown won!' : 'So close!') : title(stats.score)}</h2>
        <p className="mt-2 text-[16px]">{ch ? `${ch.title}: ${won ? ch.detail : endReason}` : mode === 'rush' ? `${endReason}. You lasted ${formatClock(seconds)}` : endReason}</p>
        <div className="text-[68px] leading-[72px] font-extrabold text-mari tabular-nums" data-final={stats.score}><RollingNumber value={stats.score} duration={1.2} delay={0.25} /></div>
        {newBest ? <motion.p initial={{ scale: 0 }} animate={{ scale: [0, 1.25, 1] }} transition={{ delay: 1.3 }} className="inline-block rounded-lg bg-rani px-3 text-[17px] leading-8 font-extrabold text-white">New high score!</motion.p>
          : !ch && mode !== 'zen' && <p className="text-[16px] opacity-85">Best {profile.best[mode === 'rush' ? 'rush' : mode === 'mela' ? 'mela' : 'classic'].toLocaleString('en-IN')}</p>}
        <p className="text-[24px] leading-8 tracking-widest text-mari" aria-label={`Customer satisfaction ${stars} of 5 stars`}>{'★'.repeat(stars)}<span className="opacity-30">{'★'.repeat(5 - stars)}</span></p>
        <p className="text-[13px] opacity-80">Customer satisfaction · Level {level.level} ({level.into}/{level.need} XP)</p>
      </div>
      <dl className="my-3 text-[17px] leading-8">
        {rows.map(([k, v], i) => <motion.div key={k} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.35 + i * 0.08 }} className="flex justify-between border-b border-white/15"><dt>{k}</dt><dd className="font-extrabold tabular-nums">{v}</dd></motion.div>)}
        <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.8 }} className="flex items-center justify-between text-mari"><dt>Coins earned</dt><dd className="flex items-center gap-1 font-extrabold"><Coin className="size-5" />{stats.coins}</dd></motion.div>
      </dl>
      <div className={`flex flex-col gap-3.5 transition-opacity ${armed ? '' : 'pointer-events-none opacity-50'}`}>
        <button className="btn mari min-h-[58px] text-[22px]" onClick={go(replay)}>Play again</button>
        <div className="grid grid-cols-2 gap-3"><button className="btn" onClick={go(toMenu)}>Main menu</button><button className="btn teal" onClick={share}>Share score</button></div>
        {note && <p className="text-center text-[15px] leading-5" role="status">{note}</p>}
      </div>
    </Modal>
  );
}
