import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { INGREDIENTS } from '../../game/palette.ts';
import { PANIS } from '../../game/mechanics/CookingSystem.ts';
import { SCORING } from '../../game/mechanics/ScoringSystem.ts';
import { Modal } from './Modal.tsx';
import { BowlIcon, PuriIcon } from './icons.tsx';

export function HowToPlay({ onClose }: { onClose: () => void }) {
  const steps = ['Pick a puri and crack it.', 'Add every filling on the slip.', 'Pour the pani in the picture.', 'Add chutney or sev if it shows them.', 'Serve before patience runs out.'];
  return (
    <Modal label="How to play" onClose={onClose} wide>
      <h2 className="paint mb-3 text-center text-[42px]">How to play</h2>
      <ol className="flex flex-col gap-1.5 text-[17px] leading-6">
        {steps.map((s, i) => <li key={s} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-mari text-[18px] font-extrabold text-maroon">{i + 1}</span>{s}</li>)}
      </ol>
      <div className="my-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/10 p-3">
        {PANIS.map((p) => <div key={p} className="flex flex-col items-center text-center text-[15px] leading-5"><div className="flex"><BowlIcon id={p} className="size-10" /><PuriIcon item={{ pani: p, chutney: false, sev: false, done: false }} className="size-10" /></div><strong className="font-extrabold text-mari">{INGREDIENTS[p].label}</strong>{INGREDIENTS[p].hint}</div>)}
      </div>
      <p className="text-[16px] leading-6">A served order earns {SCORING.correct}, no mistakes adds {SCORING.perfectBonus} and quick hands add {SCORING.fastBonus}. Perfect orders in a row build a combo. A wrong puri costs {-SCORING.wrongServe}, and a customer who walks off costs {-SCORING.customerLeft}.</p>
      <p className="mt-2 hidden text-[15px] leading-5 opacity-85 min-[820px]:block">Keyboard: Space for the big button, 1 to 4 for fillings, Q W E for pani, A chutney, S sev, X bin, P pause, M sound.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="btn" onClick={() => { emit({ t: 'click' }); onClose(); }}>Close</button>
        <button className="btn mari" onClick={() => { emit({ t: 'click' }); useGame.getState().start('practice'); }}>Practise now</button>
      </div>
    </Modal>
  );
}
