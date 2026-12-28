import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { CHALLENGES } from '../../game/mechanics/Modes.ts';
import { Modal } from './Modal.tsx';
import { Crown } from './icons.tsx';

export function ChallengeMenu({ onClose }: { onClose: () => void }) {
  const done = useGame((s) => s.profile.challenges);
  return (
    <Modal label="King Challenge" onClose={onClose} wide>
      <h2 className="paint mb-1 text-center text-[42px]">King Challenge</h2>
      <p className="mb-4 text-center text-[17px]">{done.length === CHALLENGES.length ? 'All four crowns are yours!' : `${done.length} of ${CHALLENGES.length} crowns won`}</p>
      <div className="flex flex-col gap-3.5">
        {CHALLENGES.map((c) => (
          <button key={c.id} data-challenge={c.id} className="btn justify-start! text-left" onClick={() => { emit({ t: 'click' }); useGame.getState().start('king', c.id); }}>
            <Crown className={`w-11 shrink-0 ${done.includes(c.id) ? '' : 'opacity-30 grayscale'}`} />
            <span className="flex flex-col"><span className="text-[19px]">{c.title}</span><span className="text-[15px] leading-5 font-semibold">{c.detail}</span></span>
          </button>
        ))}
        <button className="btn rani" onClick={() => { emit({ t: 'click' }); onClose(); }}>Back</button>
      </div>
    </Modal>
  );
}
