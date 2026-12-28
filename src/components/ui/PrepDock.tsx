import { frontCustomer, useGame } from '../../store/gameStore.ts';
import { canServe, nextStep } from '../../game/mechanics/CookingSystem.ts';
import { INGREDIENTS } from '../../game/palette.ts';
import type { Ingredient } from '../../game/types.ts';
import { BinIcon, BowlIcon } from './icons.tsx';

/** Acts on touch-down for speed; onClick covers keyboard and assistive tech. */
export const press = (f: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => { if (e.button === 0) f(); },
  onClick: (e: React.MouseEvent) => { if (e.detail === 0) f(); },
});

const ORDER: Ingredient[] = ['aloo', 'chana', 'pyaaz', 'sprouts', 'sev', 'teekha', 'meetha', 'hing', 'chutney'];

export function PrepDock() {
  const build = useGame((s) => s.build);
  const practice = useGame((s) => s.mode === 'practice');
  const front = useGame(frontCustomer);
  const { add, action, bin } = useGame.getState();
  const next = practice && front ? nextStep(build, front.order) : null;
  const has = (i: Ingredient) => (build.fillings as Ingredient[]).includes(i) || build.pani === i || (i === 'chutney' && build.chutney) || (i === 'sev' && build.sev);
  const ready = canServe(build);
  const label = build.stage === 'empty' ? 'Puri uthao' : build.stage === 'whole' ? 'Phodo!' : ready ? 'Khilao!' : build.fillings.length ? 'Pani daalo' : 'Masala bharo';
  const sub = build.stage === 'empty' ? 'Pick' : build.stage === 'whole' ? 'Crack' : ready ? 'Serve' : build.fillings.length ? 'Add pani' : 'Add filling';
  const active = build.stage !== 'cracked' || ready;
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-2">
      <button {...press(action)} data-action={build.stage} aria-label={sub}
        className={`btn order-2 min-h-[56px] w-full self-center min-[820px]:order-none min-[820px]:max-w-[360px] ${ready ? 'rani' : 'mari'} ${active ? '' : 'opacity-75'} ${next === 'pick' || next === 'crack' || next === 'serve' ? 'pulse' : ''}`}>
        <span className="font-display text-[27px] leading-7 font-normal tracking-wide">{label}</span>
        <span className="text-[15px] opacity-85">{sub}</span>
      </button>
      <div className="dock">
        {ORDER.map((i) => (
          <button key={i} {...press(() => add(i))} data-add={i} aria-label={`${INGREDIENTS[i].label}, ${INGREDIENTS[i].hint}`}
            className={`bowl ${has(i) ? 'used' : ''} ${next === i ? 'pulse' : ''} ${practice && next !== i ? 'dim' : ''}`}>
            <BowlIcon id={i} className="dish" />
            <span className="tag" style={{ background: INGREDIENTS[i].dark }}>{INGREDIENTS[i].label}</span>
            <span className="key">{INGREDIENTS[i].key}</span>
          </button>
        ))}
        <button {...press(bin)} data-add="bin" aria-label="Throw this puri away" className={`bowl ${build.stage === 'empty' ? 'dim' : ''} ${next === 'bin' ? 'pulse' : ''}`}>
          <span className="dish grid place-items-center rounded-full border-4 border-[#7fd1ab] bg-[#1d5a40] text-white"><BinIcon /></span>
          <span className="tag bg-[#123b2a]">Phenko</span><span className="key">X</span>
        </button>
      </div>
    </div>
  );
}
