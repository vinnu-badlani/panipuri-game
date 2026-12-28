import { AnimatePresence, motion } from 'framer-motion';
import { frontCustomer, useGame } from '../../store/gameStore.ts';
import { nextStep } from '../../game/mechanics/CookingSystem.ts';
import { INGREDIENTS } from '../../game/palette.ts';
import { emit } from '../../game/events.ts';
import { OrderCard } from './OrderCard.tsx';
import { Popups } from './Popups.tsx';
import { PrepDock } from './PrepDock.tsx';
import { ScoreDisplay } from './ScoreDisplay.tsx';
import { Timer } from './Timer.tsx';
import { PauseIcon, SoundIcon } from './icons.tsx';

export function SoundButton() {
  const on = useGame((s) => s.profile.sound);
  return <button className="btn round" aria-label={on ? 'Turn sound off' : 'Turn sound on'} aria-pressed={on} onClick={() => { useGame.getState().setSetting('sound', !on); emit({ t: 'click' }); }}><SoundIcon on={on} /></button>;
}

function PracticeGuide() {
  const build = useGame((s) => s.build), front = useGame(frontCustomer), served = useGame((s) => s.stats.served);
  const { finishPractice } = useGame.getState();
  const step = front ? nextStep(build, front.order) : 'done';
  const text: Record<string, [number, string]> = {
    pick: [1, 'Pick up a puri. Tap the big button, or the tray.'],
    crack: [2, 'Tap again to crack a hole in it.'],
    bin: [3, 'Not what he asked for. Bin it with Phenko and start again.'],
    serve: [5, 'Ready! Tap Khilao, or drag the puri to him.'],
    done: [5, 'Wah! He loved it.'],
  };
  const [n, msg] = text[step] ?? (step in INGREDIENTS
    ? [['teekha', 'meetha', 'hing'].includes(step) ? 4 : 3, `The order says ${INGREDIENTS[step as 'aloo'].label}. Tap the glowing bowl.`] : [1, '']);
  return (
    <motion.div key={served ? 'done' : 'on'} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="panel mx-auto mb-3 w-full max-w-[460px] px-3 py-2" data-practice={step}>
      <div className="flex gap-1.5" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= n ? 'bg-mari' : 'bg-white/20'}`} />)}</div>
      <div className="mt-1.5 flex items-center gap-3">
        <p className="flex-1 text-[17px] leading-[21px]">{msg}</p>
        <button className={`btn shrink-0 px-3.5! ${served ? 'mari' : ''}`} style={{ minHeight: 44 }} onClick={() => { emit({ t: 'click' }); finishPractice(); }}>{served ? 'Start round' : 'Skip'}</button>
      </div>
    </motion.div>
  );
}

export function GameHUD() {
  const phase = useGame((s) => s.phase), countdown = useGame((s) => s.countdown), practice = useGame((s) => s.mode === 'practice');
  const { pause, toMenu } = useGame.getState();
  return (
    <>
      <div className="layer flex flex-col">
        <div className="ghost grid grid-cols-[1fr_auto_1fr] items-start gap-2">
          <div>{!practice && <ScoreDisplay />}</div>
          {practice ? <div className="pill px-4 text-[22px] leading-9 font-extrabold text-mari">Practice</div> : <Timer />}
          <div className="hit flex justify-end gap-2">
            <SoundButton />
            {practice
              ? <button className="btn round" aria-label="Back to menu" onClick={() => { emit({ t: 'click' }); toMenu(); }}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
              : <button className="btn round mari" aria-label="Pause" onClick={() => { emit({ t: 'click' }); pause(); }}><PauseIcon /></button>}
          </div>
        </div>
        <div className="slip-slot ghost mt-2 flex justify-center min-[820px]:absolute min-[820px]:top-[92px] min-[820px]:left-[max(16px,calc(50%-560px))] min-[820px]:w-[360px]"><OrderCard /></div>
        <div className="ghost flex-1" />
        <div className="ghost">
          {practice && <div className="hit"><PracticeGuide /></div>}
          <div className="hit"><PrepDock /></div>
        </div>
      </div>
      <Popups />
      <AnimatePresence>
        {phase === 'countdown' && (
          <motion.div key={countdown} className="ghost absolute inset-0 grid place-items-center" initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="paint text-[150px]">{countdown}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
