import { useEffect } from 'react';
import { onGameEvent } from '../game/events.ts';
import { BIN_AT, MOUTH_AT, PREP_AT, QUEUE, STATIONS } from '../game/anchors.ts';
import { live } from '../game/mechanics/GameTimer.ts';
import { isFilling, isPani } from '../game/mechanics/CookingSystem.ts';
import { frontCustomer, useGame } from '../store/gameStore.ts';
import { setIntensity, setLively, setMusic, setSound, sfx, spatial, suspendAudio, unlockAudio, type P3 } from '../audio/engine.ts';

const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };

/** How hot things are: drives the music's tempo and layers. */
function heat() {
  const s = useGame.getState();
  if (s.phase !== 'playing') return 0;
  const front = frontCustomer(s);
  const patience = front ? (live.patience.get(front.id) ?? 1) : 1;
  if ((live.remaining !== Infinity && live.remaining <= 10) || patience < 0.25 || (s.mode === 'rush' && s.lives === 1)) return 3;
  if (s.combo >= 4 || s.mode === 'mela') return 2;
  return s.customers.length > 1 ? 1 : 0;
}

/** Connects game events and settings to the sound engine. */
export function useAudio() {
  const sound = useGame((s) => s.profile.sound), music = useGame((s) => s.profile.music);
  const busy = useGame((s) => s.phase === 'playing' || s.phase === 'countdown');
  useEffect(() => setSound(sound), [sound]);
  useEffect(() => setMusic(music), [music]);
  useEffect(() => setLively(busy), [busy]);
  useEffect(() => {
    const vis = () => suspendAudio(document.hidden);
    let hovered: Element | null = null;
    const over = (e: PointerEvent) => {
      const b = e.pointerType === 'mouse' ? (e.target as Element | null)?.closest?.('button') ?? null : null;
      if (b && b !== hovered) sfx.hover();
      hovered = b;
    };
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', unlockAudio); window.addEventListener('pointerup', unlockAudio); window.addEventListener('keydown', unlockAudio);
    document.addEventListener('visibilitychange', vis);
    const mood = setInterval(() => setIntensity(heat()), 400);
    // Street life, placed around the scene.
    const street = setInterval(() => {
      if (document.hidden) return;
      const x = Math.random() * 12 - 6, r = Math.random();
      if (r < 0.25) spatial([x, 3.5, -7], sfx.bird);
      else if (r < 0.4) spatial([x, 1, -6], sfx.horn);
      else if (r < 0.52) spatial([x, 1, 5], sfx.cycleBell);
    }, 3200);
    const front: P3 = [QUEUE[0][0], 1.6, QUEUE[0][1]];
    const off = onGameEvent((e) => {
      switch (e.t) {
        case 'click': sfx.click(); break;
        case 'pick': spatial(PREP_AT, sfx.pick); break;
        case 'crack': spatial(PREP_AT, () => { sfx.crack(); sfx.thump(); sfx.crumbs(); }); buzz(12); break;
        case 'add': spatial(STATIONS[e.what], () => {
          if (isPani(e.what)) { sfx.pour(); sfx.drips(); }
          else if (isFilling(e.what)) { sfx.plop(); sfx.crumbs(); }
          else if (e.what === 'sev') sfx.sprinkle(); else sfx.squeeze();
        }); break;
        case 'serve': if (e.ok) spatial(MOUTH_AT, sfx.munch); else { sfx.wrong(); buzz([40, 40, 60]); } break;
        case 'orderDone': if (e.perfect) sfx.perfect(); else sfx.happy(); for (let i = 0; i < Math.min(5, 2 + e.coins / 12); i++) sfx.coin(i); spatial([-0.15, 1, -0.55], sfx.clink); buzz(20); break;
        case 'combo': sfx.combo(e.n); break;
        case 'arrive': spatial(front, sfx.arrive); break;
        case 'leave': spatial(front, sfx.leave); buzz(80); break;
        case 'changeMind': spatial(front, sfx.confused); break;
        case 'step': spatial([e.x, 0, e.z], sfx.step); break;
        case 'deny': sfx.deny(); break;
        case 'trash': spatial(BIN_AT, () => { sfx.trash(); sfx.crumbs(); }); break;
        case 'count': sfx.count(e.n); break;
        case 'lastSeconds': sfx.tick(); break;
        case 'over': sfx.over(e.won); break;
        case 'toast': sfx.chime(); break;
        case 'timeBonus': sfx.bonus(); break;
        case 'buy': sfx.buy(); break;
      }
    });
    return () => {
      off(); clearInterval(mood); clearInterval(street); document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', unlockAudio); window.removeEventListener('pointerup', unlockAudio); window.removeEventListener('keydown', unlockAudio);
    };
  }, []);
}
