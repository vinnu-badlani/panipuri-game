import { useState } from 'react';
import { useGame } from '../../store/gameStore.ts';
import { emit } from '../../game/events.ts';
import { ACHIEVEMENTS, levelFor } from '../../game/mechanics/Progression.ts';
import type { Board } from '../../data/profile.ts';
import { Modal } from './Modal.tsx';

const BOARDS: [Board, string][] = [['classic', 'Classic'], ['rush', 'Rush'], ['mela', 'Festival']];

/** Level, this device's leaderboard and achievements. */
export function Records({ onClose }: { onClose: () => void }) {
  const p = useGame((s) => s.profile);
  const [tab, setTab] = useState<Board | 'awards'>('classic');
  const lv = levelFor(p.xp);
  const pick = (t: Board | 'awards') => () => { emit({ t: 'click' }); setTab(t); };
  return (
    <Modal label="Records" onClose={onClose} wide>
      <h2 className="paint mb-2 text-center text-[42px]">Records</h2>
      <div className="mb-3 flex items-center gap-2 text-[16px] font-extrabold">
        <span className="text-mari">Level {lv.level}</span>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-mari" style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
        <span className="tabular-nums opacity-80">{lv.into}/{lv.need}</span>
      </div>
      <label className="mb-3 flex items-center gap-2 text-[16px]">Your name
        <input className="min-w-0 flex-1 rounded-lg bg-paper px-3 py-1 font-extrabold text-maroon" value={p.playerName} maxLength={14} onChange={(e) => useGame.getState().setName(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
      </label>
      <div className="mb-3 grid grid-cols-4 gap-2">
        {BOARDS.map(([id, label]) => <button key={id} className={`btn px-1! text-[14px] ${tab === id ? 'mari' : ''}`} onClick={pick(id)}>{label}</button>)}
        <button className={`btn px-1! text-[14px] ${tab === 'awards' ? 'mari' : ''}`} onClick={pick('awards')} data-awards>Awards</button>
      </div>
      {tab === 'awards' ? (
        <ul className="flex flex-col gap-1.5">
          {ACHIEVEMENTS.map((a) => {
            const got = p.achievements.includes(a.id);
            return <li key={a.id} className={`flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1 ${got ? '' : 'opacity-55'}`}><span className="text-[22px]" aria-hidden="true">{got ? '🏆' : '🔒'}</span><span className="flex flex-1 flex-col leading-5"><strong>{a.title}</strong><span className="text-[13px]">{a.detail}</span></span><span className="text-[14px] text-mari">+{a.reward}</span></li>;
          })}
        </ul>
      ) : p.boards[tab].length ? (
        <ol className="text-[17px] leading-8">
          {p.boards[tab].map((e, i) => <li key={i} className="flex gap-3 border-b border-white/15"><span className="w-6 text-mari">{i + 1}</span><span className="min-w-0 flex-1 truncate">{e.name}</span><span className="text-[13px] opacity-70">{e.served} served</span><strong className="tabular-nums">{e.score.toLocaleString('en-IN')}</strong></li>)}
        </ol>
      ) : <p className="py-6 text-center text-[16px]">No scores yet. Open the stall!</p>}
      <p className="mt-3 text-center text-[13px] opacity-75">Scores are saved on this device.</p>
      <button className="btn rani mt-3 w-full" onClick={() => { emit({ t: 'click' }); onClose(); }}>Back</button>
    </Modal>
  );
}
