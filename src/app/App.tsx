import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../store/gameStore.ts';
import { useAudio } from '../hooks/useAudio.ts';
import { useControls } from '../hooks/useControls.ts';
import { MainMenu } from '../components/ui/MainMenu.tsx';
import { GameHUD } from '../components/ui/GameHUD.tsx';
import { PauseMenu } from '../components/ui/PauseMenu.tsx';
import { GameOverScreen } from '../components/ui/GameOverScreen.tsx';
import { Toasts } from '../components/ui/Toasts.tsx';
import { BowlIcon, PuriIcon } from '../components/ui/icons.tsx';

const GameCanvas = lazy(() => import('../game/GameCanvas.tsx'));

class NoWebGL extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="absolute inset-0 z-40 grid place-items-center bg-ranidark p-8 text-center text-[18px]"><p className="max-w-sm">The stall needs 3D graphics, and this browser has them switched off. Turn on hardware acceleration, or open the game in Chrome or Safari.</p></div>;
  }
}

/** Signs in the 3D scene are painted with web fonts, so those load first. */
function useFonts() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let live = true;
    const all = Promise.all([['50px Modak', 'Puri'], ['50px Modak', 'पानी'], ['800 50px "Baloo 2"', 'Puri'], ['800 50px "Baloo 2"', 'चाय'], ['600 50px "Baloo 2"', 'Puri']].map(([f, t]) => document.fonts.load(f, t)));
    void Promise.race([all.catch(() => {}), new Promise((r) => setTimeout(r, 4000))]).then(() => { if (live) setOk(true); });
    return () => { live = false; };
  }, []);
  return ok;
}

export function App() {
  useAudio();
  useControls();
  const phase = useGame((s) => s.phase);
  const fonts = useFonts();
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const inRound = phase !== 'menu';
  useEffect(() => { if (inRound) window.scrollTo(0, 0); }, [inRound]);
  return (
    <main className="game" data-phase={phase}>
      <NoWebGL>
        {fonts && <Suspense fallback={null}><GameCanvas onReady={onReady} /></Suspense>}
        {ready && (
          <AnimatePresence>
            {!inRound && <motion.div key="menu" className="pointer-events-none absolute inset-0" exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.25 }}><MainMenu /></motion.div>}
            {inRound && <motion.div key="hud" className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><GameHUD /></motion.div>}
            {phase === 'paused' && <PauseMenu key="pause" />}
            {phase === 'over' && <GameOverScreen key="over" />}
          </AnimatePresence>
        )}
        <Toasts />
        <AnimatePresence>
          {!ready && (
            <motion.div key="load" exit={{ opacity: 0 }} transition={{ duration: 0.45 }} className="absolute inset-0 z-30 grid place-items-center bg-rani" role="status">
              <div className="flex flex-col items-center gap-4">
                <div className="flex items-end gap-2">
                  <BowlIcon id="teekha" className="size-12" />
                  <motion.div animate={{ y: [0, -26, 0], rotate: [0, 180, 360] }} transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}><PuriIcon item={{ pani: 'teekha', chutney: false, sev: true, done: false }} className="size-20" /></motion.div>
                  <BowlIcon id="meetha" className="size-12" />
                </div>
                <p className="font-display text-[34px] text-mari">Puri tal rahi hai…</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </NoWebGL>
    </main>
  );
}
