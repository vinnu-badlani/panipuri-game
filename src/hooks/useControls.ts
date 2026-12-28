import { useEffect } from 'react';
import { useGame } from '../store/gameStore.ts';
import type { Ingredient } from '../game/types.ts';

const KEYS: Record<string, Ingredient> = { 1: 'aloo', 2: 'chana', 3: 'pyaaz', 4: 'sprouts', q: 'teekha', w: 'meetha', e: 'hing', a: 'chutney', s: 'sev' };

/** Keyboard shortcuts, auto-pause when the tab is hidden, and no page scroll while a round is on. */
export function useControls() {
  const inRound = useGame((s) => s.phase !== 'menu');
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const g = useGame.getState();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'm') { g.setSetting('sound', !g.profile.sound); return; }
      if (k === 'escape' || k === 'p') { if (g.phase === 'paused') g.resume(); else g.pause(); return; }
      if (g.phase !== 'playing' || e.repeat) return;
      if (k === ' ' || k === 'enter') { e.preventDefault(); g.action(); }
      else if (k === 'x' || k === 'backspace') { e.preventDefault(); g.bin(); }
      else if (KEYS[k]) { e.preventDefault(); g.add(KEYS[k]); }
    };
    const vis = () => { if (document.hidden) useGame.getState().pause(); };
    window.addEventListener('keydown', key); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); };
  }, []);
  useEffect(() => {
    if (!inRound) return;
    const stop = (e: TouchEvent) => { if (!(e.target as Element | null)?.closest?.('[data-scroll]')) e.preventDefault(); };
    document.addEventListener('touchmove', stop, { passive: false });
    return () => document.removeEventListener('touchmove', stop);
  }, [inRound]);
}
