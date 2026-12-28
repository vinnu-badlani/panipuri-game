import type { Ingredient, OrderItem } from '../../game/types.ts';
import { INGREDIENTS } from '../../game/palette.ts';

const ring = (n: number, f: (x: number, y: number, i: number) => React.ReactNode, spread = 1) =>
  Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.6) / n) * 16 * spread, a = i * 2.4; return f(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, i); });

function Contents({ id }: { id: Ingredient }) {
  const { color, dark } = INGREDIENTS[id];
  switch (id) {
    case 'aloo': return <>{ring(13, (x, y, i) => <rect key={i} x={x - 5} y={y - 4.5} width="10" height="9" rx="2.4" fill={i % 3 ? color : '#ffe79a'} stroke={dark} strokeWidth=".9" transform={`rotate(${i * 41} ${x} ${y})`} />)}</>;
    case 'chana': return <>{ring(17, (x, y, i) => <g key={i}><circle cx={x} cy={y} r="4.5" fill={i % 3 ? color : '#eab06a'} stroke={dark} strokeWidth=".9" /><path d={`M${x - 2} ${y - 1.5}q2 2 4 0`} stroke={dark} strokeWidth=".9" fill="none" /></g>)}</>;
    case 'pyaaz': return <>{ring(10, (x, y, i) => <g key={i} fill="none"><circle cx={x} cy={y} r="5.6" stroke={i % 2 ? color : '#f7c6dd'} strokeWidth="2.6" /><circle cx={x} cy={y} r="7" stroke={dark} strokeWidth=".9" /></g>)}</>;
    case 'sprouts': return <>{ring(14, (x, y, i) => <g key={i} transform={`rotate(${i * 67} ${x} ${y})`}><path d={`M${x} ${y}q6-5 8 1`} stroke="#fbfdec" strokeWidth="2.4" fill="none" strokeLinecap="round" /><ellipse cx={x} cy={y} rx="3.6" ry="2.8" fill="#8fb63f" stroke={dark} strokeWidth=".8" /></g>)}</>;
    case 'sev': return <>{ring(20, (x, y, i) => <path key={i} d={`M${x - 6} ${y}q3-4 6 0t6 0`} transform={`rotate(${i * 53} ${x} ${y})`} stroke={i % 3 ? color : dark} strokeWidth="2.2" fill="none" strokeLinecap="round" />)}</>;
    default: return (
      <>
        <circle cx="32" cy="32" r="20" fill={color} />
        <path d="M17 28q7-6 15 0t15 0" stroke="#fff" strokeOpacity=".4" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        {id === 'teekha' && ring(6, (x, y, i) => <path key={i} d={`M${x} ${y}q5-6 9 0q-4 5-9 0`} fill="#1f6b10" transform={`rotate(${i * 60} ${x} ${y})`} />, 0.8)}
        {id === 'teekha' && <path d="M25 40q8 5 15-3l3-2" stroke="#e53935" strokeWidth="4" fill="none" strokeLinecap="round" />}
        {id === 'meetha' && <><ellipse cx="27" cy="38" rx="6" ry="4" fill={dark} transform="rotate(-20 27 38)" /><ellipse cx="38" cy="36" rx="5.4" ry="3.6" fill="#f0a24a" transform="rotate(25 38 36)" /></>}
        {id === 'hing' && ring(11, (x, y, i) => <ellipse key={i} cx={x} cy={y} rx="3.6" ry="1.4" fill="#d5a570" transform={`rotate(${i * 47} ${x} ${y})`} />, 0.85)}
        {id === 'chutney' && <path d="M32 21a11 11 0 1 1-9 5a7 7 0 1 1 8 11" stroke="#e8517a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      </>
    );
  }
}

/** Top-down steel katori holding the ingredient. */
export const BowlIcon = ({ id, className }: { id: Ingredient; className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#8d979e" /><circle cx="32" cy="31" r="29" fill="#eef2f4" />
    <path d="M7 24A27 27 0 0 1 34 4" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
    <circle cx="32" cy="32" r="23.5" fill="#a3adb4" /><circle cx="32" cy="33" r="22.5" fill={INGREDIENTS[id].dark} />
    <Contents id={id} />
  </svg>
);

/** A filled puri as it should look when served. */
export const PuriIcon = ({ item, className }: { item: Pick<OrderItem, 'pani' | 'chutney' | 'sev' | 'done'>; className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <ellipse cx="32" cy="36" rx="27" ry="25" fill="#b9711f" /><ellipse cx="32" cy="34.5" rx="26" ry="24" fill="#f0b352" />
    <path d="M12 44a24 20 0 0 0 20 13" stroke="#d48a2e" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M12 27l5-7 6 1 5-6 7 3 7-2 4 5 6 2 1 7-3 7-8 5-10 2-10-2-8-5z" fill="#7a4314" />
    <path d="M15 28l4-6 5 1 5-5 6 3 6-2 4 5 5 2 1 5-3 6-7 4-9 2-9-2-6-4z" fill={INGREDIENTS[item.pani].color} />
    <path d="M22 26q5-3.500 10-1" stroke="#fff" strokeOpacity=".55" strokeWidth="2.600" fill="none" strokeLinecap="round" />
    {item.chutney && <path d="M23 34q5-7 10 0t10-1" stroke="#a3173c" strokeWidth="5" fill="none" strokeLinecap="round" />}
    {item.sev && <g stroke="#ffd23f" strokeWidth="2.600" strokeLinecap="round" fill="none"><path d="M20 24l9 5M30 19l-3 10M34 22l9 3M38 18l-4 10M24 31l9-3M41 27l-8 5" /></g>}
    {item.done && <g><circle cx="46" cy="47" r="13" fill="#2f9e44" stroke="#fff3d6" strokeWidth="3" /><path d="M40 47l4.500 5 8-9" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}
  </svg>
);

export const Crown = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 120 70" className={className} aria-hidden="true">
    <path d="M12 60L6 20l27 18L60 6l27 32 27-18-6 40z" fill="#ffb300" stroke="#4a0618" strokeWidth="7" strokeLinejoin="round" />
    <path d="M18 54h84" stroke="#d81b60" strokeWidth="9" /><circle cx="60" cy="36" r="6.500" fill="#d81b60" /><circle cx="34" cy="43" r="4.500" fill="#0f8a86" /><circle cx="86" cy="43" r="4.500" fill="#0f8a86" />
    {[[6, 18], [60, 7], [114, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.500" fill="#fff3d6" stroke="#4a0618" strokeWidth="3" />)}
  </svg>
);
export const Coin = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#c77c00" /><circle cx="12" cy="11.300" r="10" fill="#ffc933" /><path d="M8 6.500h8M8 10h8M9 6.500c6 0 6 6.500 0 6.500l5.500 5" stroke="#8a4b00" strokeWidth="1.800" fill="none" strokeLinecap="round" /></svg>
);
const P = ({ d, className = 'size-6' }: { d: string; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const PauseIcon = () => <P d="M8 5v14M16 5v14" />;
export const SoundIcon = ({ on }: { on: boolean }) => <P d={on ? 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11' : 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM17 9.500l5 5M22 9.500l-5 5'} />;
export const MusicIcon = ({ on }: { on: boolean }) => <P d={on ? 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0' : 'M9 18V9M9 5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0M3 3l18 18'} />;
export const BinIcon = () => <P className="size-7" d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />;
export const TickIcon = () => <P d="M5 12.500l5 5L20 6.500" />;
