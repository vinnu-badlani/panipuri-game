import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { Modal } from './Modal.tsx';
import { MusicIcon, SoundIcon } from './icons.tsx';
import { FullscreenButton } from './FullscreenButton.tsx';

export function AudioToggles() {
  const { sound, music } = useGame((s) => s.profile);
  const set = (k: 'sound' | 'music', v: boolean) => { useGame.getState().setSetting(k, v); emit({ t: 'click' }); };
  return (
    <div className="grid grid-cols-2 gap-3">
      <button className={`btn px-2! whitespace-nowrap ${sound ? 'teal' : ''}`} aria-pressed={sound} onClick={() => set('sound', !sound)}><SoundIcon on={sound} />{sound ? 'Sound on' : 'Sound off'}</button>
      <button className={`btn px-2! whitespace-nowrap ${music ? 'teal' : ''}`} aria-pressed={music} onClick={() => set('music', !music)}><MusicIcon on={music} />{music ? 'Music on' : 'Music off'}</button>
    </div>
  );
}

const QUALITY = ['auto', 'high', 'medium', 'low'] as const;

export function PauseMenu() {
  const { resume, replay, toMenu, closeStall, setQuality } = useGame.getState();
  const quality = useGame((s) => s.profile.quality), zen = useGame((s) => s.mode === 'zen');
  const go = (f: () => void) => () => { emit({ t: 'click' }); f(); };
  return (
    <Modal label="Paused">
      <h2 className="paint mb-1 text-center text-[52px]">Chai break</h2>
      <p className="mb-4 text-center text-[17px]">The queue will wait. For now.</p>
      <div className="flex flex-col gap-4">
        <button className="btn mari min-h-[58px] text-[22px]" onClick={go(resume)}>Resume</button>
        <AudioToggles />
        <FullscreenButton wide />
        <button className="btn" data-quality={quality} onClick={go(() => setQuality(QUALITY[(QUALITY.indexOf(quality) + 1) % QUALITY.length]))}>Graphics: {quality[0].toUpperCase() + quality.slice(1)}</button>
        {zen && <button className="btn teal" onClick={go(closeStall)}>Close the stall</button>}
        <button className="btn" onClick={go(replay)}>Restart round</button>
        <button className="btn rani" onClick={go(toMenu)}>Main menu</button>
      </div>
    </Modal>
  );
}
