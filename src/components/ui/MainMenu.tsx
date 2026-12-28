import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { CHALLENGES } from '../../game/mechanics/Modes.ts';
import { ChallengeMenu } from './ChallengeMenu.tsx';
import { HowToPlay } from './HowToPlay.tsx';
import { Shop } from './Shop.tsx';
import { Records } from './Records.tsx';
import { wallet } from '../../data/profile.ts';
import { dailyReward, todayKey } from '../../game/mechanics/Progression.ts';
import { SoundButton } from './GameHUD.tsx';
import { FullscreenButton } from './FullscreenButton.tsx';
import { Coin, Crown, MusicIcon } from './icons.tsx';

export function MainMenu() {
  const [open, setOpen] = useState<'how' | 'king' | 'shop' | 'records' | null>(null);
  const p = useGame((s) => s.profile);
  const { start, setSetting, claimDaily } = useGame.getState();
  const gift = dailyReward(p.lastDaily, p.streak, todayKey());
  const go = (f: () => void) => () => { emit({ t: 'click' }); f(); };
  const play = () => start(p.tutorialDone ? 'classic' : 'practice');
  const up = (i: number) => ({ initial: { y: 60, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { type: 'spring' as const, stiffness: 260, damping: 22, delay: 0.1 + i * 0.07 } });
  return (
    <>
      <div className="layer flex flex-col">
        <div className="ghost flex items-start justify-between">
          <div className="flex flex-col items-start gap-1">
            <div className="pill flex items-center gap-1.5 px-3 text-[17px] leading-8 font-extrabold"><span className="opacity-80">Best</span><span className="text-mari tabular-nums" data-best>{p.best.classic.toLocaleString('en-IN')}</span></div>
            {wallet(p) > 0 && <div className="pill flex items-center gap-1 pr-2.5 pl-1 text-[16px] leading-6 font-extrabold"><Coin className="size-5" />{wallet(p).toLocaleString('en-IN')}</div>}
            {gift && <button className="btn rani hit mt-1 px-3! text-[14px]" style={{ minHeight: 36 }} onClick={claimDaily} data-gift>🎁 +{gift.coins}</button>}
          </div>
          <div className="hit flex gap-2">
            <a className="btn round text-[22px] no-underline" href="#about" aria-label="How to play guide and more about this game" data-about>?</a>
            <button className="btn round" aria-label={p.music ? 'Turn music off' : 'Turn music on'} aria-pressed={p.music} onClick={go(() => setSetting('music', !p.music))}><MusicIcon on={p.music} /></button>
            <SoundButton />
            <FullscreenButton />
          </div>
        </div>
        <motion.header className="menu-head ghost mt-1 text-center min-[820px]:mt-auto min-[820px]:ml-[4vw] min-[820px]:w-[440px]" initial={{ scale: 0.5, opacity: 0, y: -30 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
          <Crown className="mx-auto -mb-1 w-[clamp(54px,9vh,86px)] rotate-[-6deg]" />
          <div className="menu-title paint" role="img" aria-label="Pani Puri King"><span className="block text-[clamp(50px,min(16.5vw,12vh),112px)]">Pani Puri</span><span className="-mt-[.04em] block text-[clamp(62px,min(21vw,15vh),140px)] text-paper">King</span></div>
          <p className="mt-2 inline-block -rotate-2 rounded-lg bg-rani px-3 text-[clamp(16px,2.300vh,21px)] leading-8 font-extrabold text-white">Ek plate aur laga bhaiya!</p>
        </motion.header>
        <div className="ghost flex-1 min-[820px]:max-h-6" />
        <nav className="menu-nav mx-auto flex w-full max-w-[520px] flex-col gap-3.5 pb-2 min-[820px]:mb-auto min-[820px]:ml-[4vw] min-[820px]:w-[440px]" aria-label="Main menu">
          <motion.div {...up(0)}><button className="btn mari w-full min-h-[70px]" onClick={go(play)} data-play><span className="font-display text-[36px] font-normal tracking-wide">Play now</span></button></motion.div>
          <motion.div {...up(1)} className="mt-3 grid grid-cols-3 gap-2.5">
            <button className="btn teal flex-col gap-0! px-1!" onClick={go(() => start('classic'))} data-mode="classic"><span className="text-[17px]">Classic</span><span className="text-[13px] font-semibold">90 seconds</span></button>
            <button className="btn rani flex-col gap-0! px-1!" onClick={go(() => start('rush'))} data-mode="rush"><span className="text-[17px]">Rush Hour</span><span className="text-[13px] font-semibold">{p.best.rush ? `Best ${p.best.rush.toLocaleString('en-IN')}` : 'Survive'}</span></button>
            <button className="btn flex-col gap-0! px-1!" onClick={go(() => setOpen('king'))} data-mode="king"><span className="text-[17px]">Challenge</span><span className="text-[13px] font-semibold">{p.challenges.length}/{CHALLENGES.length} crowns</span></button>
          </motion.div>
          <motion.div {...up(2)} className="grid grid-cols-2 gap-2.5">
            <button className="btn flex-col gap-0! px-1!" onClick={go(() => start('mela'))} data-mode="mela"><span className="text-[17px]">🎪 Festival</span><span className="text-[13px] font-semibold">{p.best.mela ? `Best ${p.best.mela.toLocaleString('en-IN')}` : 'Double points'}</span></button>
            <button className="btn flex-col gap-0! px-1!" onClick={go(() => start('zen'))} data-mode="zen"><span className="text-[17px]">🪷 Zen Stall</span><span className="text-[13px] font-semibold">No rush</span></button>
          </motion.div>
          <motion.div {...up(3)} className="grid grid-cols-3 gap-2.5">
            <button className="btn teal px-1! text-[15px]" style={{ minHeight: 42 }} onClick={go(() => setOpen('shop'))} data-shop>Upgrades</button>
            <button className="btn teal px-1! text-[15px]" style={{ minHeight: 42 }} onClick={go(() => setOpen('records'))} data-records>Records</button>
            <button className="btn px-1! text-[15px]" style={{ minHeight: 42 }} onClick={go(() => setOpen('how'))}>How to play</button>
          </motion.div>
        </nav>
      </div>
      <AnimatePresence>
        {open === 'how' && <HowToPlay key="how" onClose={() => setOpen(null)} />}
        {open === 'king' && <ChallengeMenu key="king" onClose={() => setOpen(null)} />}
        {open === 'shop' && <Shop key="shop" onClose={() => setOpen(null)} />}
        {open === 'records' && <Records key="records" onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </>
  );
}
