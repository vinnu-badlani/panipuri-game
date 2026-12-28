import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { wallet } from '../../data/profile.ts';
import { UPGRADES, upgradeCost } from '../../game/mechanics/Progression.ts';
import { Modal } from './Modal.tsx';
import { Coin } from './icons.tsx';

export function Shop({ onClose }: { onClose: () => void }) {
  const p = useGame((s) => s.profile);
  return (
    <Modal label="Upgrades" onClose={onClose} wide>
      <h2 className="paint mb-1 text-center text-[42px]">Upgrades</h2>
      <p className="mb-4 flex items-center justify-center gap-1 text-[19px] font-extrabold text-mari" data-wallet><Coin className="size-6" />{wallet(p).toLocaleString('en-IN')}</p>
      <div className="flex flex-col gap-3.5">
        {UPGRADES.map((u) => {
          const level = p.upgrades[u.id] ?? 0, cost = upgradeCost(u.id, level);
          return (
            <button key={u.id} data-upgrade={u.id} className={`btn justify-start! text-left ${cost !== null && wallet(p) >= cost ? 'mari' : ''}`} onClick={() => useGame.getState().buy(u.id)}>
              <span className="text-[28px]" aria-hidden="true">{u.icon}</span>
              <span className="flex min-w-0 flex-1 flex-col"><span className="text-[18px]">{u.title} {u.costs.length > 1 && <span aria-label={`level ${level} of ${u.costs.length}`}>{'●'.repeat(level)}{'○'.repeat(u.costs.length - level)}</span>}</span><span className="text-[14px] leading-5 font-semibold">{u.detail}</span></span>
              <span className="flex shrink-0 items-center gap-1 text-[16px]">{cost === null ? 'Owned' : <><Coin className="size-4" />{cost}</>}</span>
            </button>
          );
        })}
        <p className="text-center text-[14px] opacity-85">Helpers work in Classic, Rush Hour and Festival.</p>
        <button className="btn rani" onClick={() => { emit({ t: 'click' }); onClose(); }}>Back</button>
      </div>
    </Modal>
  );
}
