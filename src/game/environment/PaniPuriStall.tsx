import { useMemo } from 'react';
import { G, M, Baked, Blob, blobMat, brass, mat, paint, steel, texMat } from '../kit.tsx';
import { COUNTER_Y, STATIONS } from '../layout.ts';
import { FILLINGS, PANIS } from '../mechanics/CookingSystem.ts';
import { IngredientBowl } from '../objects/IngredientBowl.tsx';
import { PaniContainer, TopperPot } from '../objects/PaniContainer.tsx';
import { PuriTray } from '../objects/ServingPlate.tsx';
import { BulbString } from './Bulbs.tsx';
import { Jiggle } from '../objects/Jiggle.tsx';
import { useGame } from '../../store/gameStore.ts';

/** Bought decorations. */
function Decor() {
  const lights = useGame((s) => !!s.profile.upgrades.lights), gold = useGame((s) => !!s.profile.upgrades.gold);
  return (
    <>
      {lights && <>
        <BulbString from={[-W / 2, ROOF + 0.3, 0]} to={[W / 2, ROOF + 0.3, 0]} n={17} sag={-0.12} size={0.045} />
        {[-1, 1].map((s) => <BulbString key={s} from={[s * (W / 2 + 0.05), ROOF - 0.1, -D / 2]} to={[s * (W / 2 + 0.05), 1.15, -D / 2 - 0.1]} n={9} sag={0.05} size={0.026} />)}
      </>}
      {gold && <>
        {[-1, 1].map((s) => <M key={s} g={G.rbox(W + 0.16, 0.05, 0.05, 0.02)} m={brass()} p={[0, 0.33, s * (D / 2 - 0.03)]} />)}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <M key={`${sx}${sz}`} g={G.sph(0.08, 16)} m={brass()} p={[sx * (W / 2 - 0.02), ROOF + 0.11, sz * (D / 2 - 0.04)]} cast />))}
      </>}
    </>
  );
}

const PINK = '#d81b60', TEAL = '#0f8a86', MARI = '#ffb300', CREAM = '#fff3d6', RED = '#c62828';

/** Hand-painted truck-art panel: lotus, diamonds and scalloped border. */
const panel = (key: string, bg: string, w: number, h: number, title?: string, sub?: string) => texMat(`panel-${key}`, paint(`panel-${key}`, w, h, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const b = h * 0.11;
  c.fillStyle = MARI; c.fillRect(0, 0, w, b); c.fillRect(0, h - b, w, b);
  for (let x = b / 2; x < w; x += b * 1.25) for (const y of [b / 2, h - b / 2]) {
    c.fillStyle = PINK; c.beginPath(); c.moveTo(x, y - b * 0.36); c.lineTo(x + b * 0.36, y); c.lineTo(x, y + b * 0.36); c.lineTo(x - b * 0.36, y); c.fill();
  }
  const lotus = (x: number, y: number, r: number) => {
    for (let k = -2; k <= 2; k++) {
      c.save(); c.translate(x, y + r * 0.4); c.rotate(k * 0.5); c.fillStyle = k % 2 ? '#ff80ab' : '#fff';
      c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.23, r * 0.62, 0, 0, 7); c.fill(); c.restore();
    }
    c.fillStyle = MARI; c.beginPath(); c.arc(x, y + r * 0.38, r * 0.2, 0, 7); c.fill();
  };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (title) {
    lotus(h * 0.42, h / 2, h * 0.22); lotus(w - h * 0.42, h / 2, h * 0.22);
    let s = h * (sub ? 0.46 : 0.6); const max = w - h * 1.45;
    do { c.font = `${s}px Modak, "Baloo 2", sans-serif`; s -= 2; } while (c.measureText(title).width > max);
    const y = sub ? h * 0.42 : h * 0.54;
    c.lineJoin = 'round'; c.lineWidth = h * 0.06; c.strokeStyle = '#4a0618'; c.strokeText(title, w / 2, y); c.fillStyle = MARI; c.fillText(title, w / 2, y);
    if (sub) { c.font = `800 ${h * 0.16}px "Baloo 2", sans-serif`; c.fillStyle = CREAM; c.fillText(sub, w / 2, h * 0.75); }
  } else for (let i = 0; i < Math.round(w / h) + 1; i++) lotus(h * 0.55 + i * h * 1.0, h / 2, h * 0.25);
}), { rough: 0.55 });

const menuBoard = () => texMat('menu', paint('menu', 384, 512, (c, w, h) => {
  c.fillStyle = '#26352f'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#9c6b3c'; c.lineWidth = 22; c.strokeRect(0, 0, w, h);
  c.fillStyle = '#ffd54a'; c.textAlign = 'center'; c.font = '58px Modak, sans-serif'; c.fillText('MENU', w / 2, 84);
  c.font = '700 33px "Baloo 2", sans-serif';
  [['Pani Puri', '₹20'], ['Dahi Puri', '₹40'], ['Sev Puri', '₹35'], ['Masala Puri', '₹35'], ['Extra Pani', 'FREE']].forEach(([a, b], i) => {
    c.fillStyle = '#fdf6e3'; c.textAlign = 'left'; c.fillText(a, 34, 150 + i * 56);
    c.fillStyle = '#ff9dbf'; c.textAlign = 'right'; c.fillText(b, w - 34, 150 + i * 56);
  });
  c.textAlign = 'center'; c.fillStyle = '#9fe0c4'; c.font = '600 28px "Baloo 2", sans-serif'; c.fillText('Aaj nagad, kal udhaar!', w / 2, 462);
}), { rough: 0.9 });

const stripes = () => texMat('awning', paint('awning', 512, 32, (c) => {
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff3d6' : RED; c.fillRect(i * 32, 0, 32, 32); }
}), { rough: 0.9 });

const W = 2.75, D = 1.5, ROOF = 2.72;

function Wheel({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.36, z]}>
      <M g={G.tor(0.32, 0.045)} m={mat('#2b2320', 0.8)} cast />
      <M g={G.tor(0.26, 0.02)} m={mat(MARI, 0.5)} />
      <M g={G.cyl(0.06, 0.06, 0.12, 14)} m={brass()} r={[Math.PI / 2, 0, 0]} />
      {Array.from({ length: 6 }, (_, i) => <M key={i} g={G.box(0.52, 0.03, 0.03)} m={mat(RED, 0.6)} r={[0, 0, (i * Math.PI) / 6]} />)}
    </group>
  );
}

export function PaniPuriStall() {
  const scallops = useMemo(() => Array.from({ length: 14 }, (_, i) => -W / 2 - 0.1 + (i + 0.5) * ((W + 0.2) / 14)), []);
  return (
    <group>
      <Baked>
        {/* Cart body and steel counter */}
        <M g={G.rbox(W, 0.62, D - 0.1, 0.04)} m={mat(TEAL, 0.6)} p={[0, 0.62, 0]} cast receive />
        <M g={G.plane(W - 0.1, 0.52)} m={panel('front', TEAL, 1024, 200, 'गोलगप्पे • पानी पूरी', 'Ek plate aur laga bhaiya!')} p={[0, 0.64, -(D - 0.1) / 2 - 0.006]} r={[0, Math.PI, 0]} />
        <M g={G.plane(W - 0.1, 0.5)} m={panel('back', PINK, 1024, 200)} p={[0, 0.64, (D - 0.1) / 2 + 0.006]} />
        {[-1, 1].map((s) => <M key={s} g={G.plane(D - 0.2, 0.5)} m={panel('side', PINK, 512, 200)} p={[(s * W) / 2 + s * 0.006, 0.64, 0]} r={[0, (s * Math.PI) / 2, 0]} />)}
        <M g={G.rbox(W + 0.12, 0.07, D + 0.08, 0.03)} m={mat('#d9dee1', 0.3, 0.8)} p={[0, COUNTER_Y - 0.035, 0]} cast receive />
        <M g={G.box(W + 0.13, 0.025, 0.02)} m={brass()} p={[0, COUNTER_Y - 0.035, (D + 0.08) / 2]} />
        <M g={G.box(W + 0.13, 0.025, 0.02)} m={brass()} p={[0, COUNTER_Y - 0.035, -(D + 0.08) / 2]} />
        {[-0.95, 0.95].flatMap((x) => [-0.72, 0.72].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} />))}

        {/* Prep board under the puri in hand */}
        <M g={G.cyl(0.2, 0.17, 0.035, 28)} m={mat('#f3e2bf', 0.7)} p={[0, COUNTER_Y + 0.018, 0.5]} cast receive />
        <M g={G.tor(0.185, 0.012)} m={mat(PINK, 0.4)} p={[0, COUNTER_Y + 0.036, 0.5]} r={[Math.PI / 2, 0, 0]} />

        {/* Baked contact shadows on the counter */}
        {Object.values(STATIONS).map(([x, y, z], i) => <Blob key={i} p={[x, y + 0.004, z]} s={[0.56, 0.5]} />)}
        <Blob p={[0, COUNTER_Y + 0.004, -0.12]} s={[1.1, 0.85]} />

        {/* Posts, roof and awning */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (W / 2 - 0.02), 0, sz * (D / 2 - 0.04)]}>
            <M g={G.cyl(0.03, 0.03, ROOF - COUNTER_Y, 10)} m={mat(MARI, 0.5)} p={[0, (ROOF + COUNTER_Y) / 2, 0]} cast />
            {[1.35, 1.7, 2.05, 2.4].map((y) => <M key={y} g={G.cyl(0.036, 0.036, 0.09, 10)} m={mat(PINK, 0.5)} p={[0, y, 0]} />)}
          </group>
        )))}
        <M g={G.box(W + 0.2, 0.05, D + 0.2)} m={stripes()} p={[0, ROOF, 0]} cast />
        <M g={G.box(W + 0.2, 0.04, 0.9)} m={stripes()} p={[0, ROOF + 0.13, -0.42]} r={[0.32, 0, 0]} cast />
        <M g={G.box(W + 0.2, 0.04, 0.9)} m={stripes()} p={[0, ROOF + 0.13, 0.42]} r={[-0.32, 0, 0]} cast />
        {[-1, 1].flatMap((s) => scallops.map((x, i) => (
          <M key={`${s}${i}`} g={G.cyl(0.105, 0.105, 0.02, 16)} m={mat(i % 2 ? '#fff3d6' : RED, 0.9)} p={[x, ROOF - 0.04, s * (D / 2 + 0.1)]} r={[Math.PI / 2, 0, 0]} />
        )))}
        {/* Menu boards: one faces the street, one leans beside the cart */}
        <M g={G.box(0.5, 0.66, 0.03)} m={menuBoard()} p={[-1.62, 0.62, -0.95]} r={[-0.16, Math.PI - 0.3, 0]} cast />
        {/* Chilli-lemon charm */}
        <M g={G.sph(0.04, 12)} m={mat('#ffe04a', 0.5)} p={[1.12, 2.32, -0.72]} s={[1, 1.2, 1]} />
        {[0, 1, 2, 3].map((i) => <M key={i} g={G.cone(0.016, 0.12, 8)} m={mat('#3d9b2c', 0.5)} p={[1.12 + (i % 2 ? 0.025 : -0.025), 2.22 - i * 0.045, -0.72]} r={[Math.PI, 0, i % 2 ? 0.7 : -0.7]} />)}
        <M g={G.cyl(0.004, 0.004, 0.32, 5)} m={mat('#222')} p={[1.12, 2.5, -0.72]} />
        {/* Leaf bowls, steel tumblers, bin */}
        {[0, 1, 2, 3, 4].map((i) => <M key={i} g={G.lathe([[0, 0], [0.05, 0.005], [0.1, 0.05], [0.095, 0.05], [0.05, 0.012], [0, 0.01]], 12)} m={mat('#7ea04b', 0.8)} p={[-0.3, COUNTER_Y + i * 0.014, -0.6]} />)}
        {[0, 1].map((i) => <M key={i} g={G.cyl(0.05, 0.04, 0.12, 16)} m={steel()} p={[0.32 + i * 0.09, COUNTER_Y + 0.06, -0.62 + i * 0.05]} cast />)}
        <M g={G.cyl(0.24, 0.19, 0.55, 20, true)} m={mat('#2f7d5b', 0.7)} p={[1.78, 0.28, 0.75]} cast />
        <M g={G.tor(0.24, 0.02)} m={mat('#1d5a40', 0.7)} p={[1.78, 0.55, 0.75]} r={[Math.PI / 2, 0, 0]} />
        <mesh geometry={G.plane(1, 1)} material={blobMat()} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[4.4, 2.9, 1]} />
      </Baked>

      <Decor />
      <PuriTray position={[0, COUNTER_Y, -0.12]} />
      {FILLINGS.map((k) => <Jiggle key={k} on={k} position={STATIONS[k]}><IngredientBowl kind={k} /></Jiggle>)}
      {PANIS.map((k) => <Jiggle key={k} on={k} position={STATIONS[k]}><PaniContainer kind={k} /></Jiggle>)}
      <Jiggle on="chutney" position={STATIONS.chutney}><TopperPot kind="chutney" /></Jiggle>
      <Jiggle on="sev" position={STATIONS.sev}><TopperPot kind="sev" /></Jiggle>

      <BulbString from={[-W / 2, ROOF - 0.1, D / 2 + 0.12]} to={[W / 2, ROOF - 0.1, D / 2 + 0.12]} n={11} sag={0.1} />
      <BulbString from={[-W / 2, ROOF - 0.12, -D / 2 - 0.12]} to={[W / 2, ROOF - 0.12, -D / 2 - 0.12]} n={13} sag={0.14} />
    </group>
  );
}
