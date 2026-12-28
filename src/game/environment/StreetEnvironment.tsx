import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { G, M, Baked, Blob, mat, paint, texMat, type V3 } from '../kit.tsx';
import { BulbString } from './Bulbs.tsx';

interface Shop { name: string; sub: string; wall: string; sign: string; awning: string; w: number; h: number; stock: string[] }
const SHOPS: Shop[] = [
  { name: 'चाय अड्डा', sub: 'Cutting Chai • Bun Maska', wall: '#f2a65a', sign: '#7a1f3d', awning: '#1f9e97', w: 3.2, h: 4.1, stock: ['#c0392b', '#f4e3c1', '#8e5a2b'] },
  { name: 'मिठाई घर', sub: 'Jalebi • Laddoo • Barfi', wall: '#e85d88', sign: '#ffb300', awning: '#fff3d6', w: 3.4, h: 4.8, stock: ['#ffb300', '#ff8f3f', '#f7e0a0'] },
  { name: 'Chunnilal & Sons', sub: 'Sarees • Suits • Dupatta', wall: '#2fa39a', sign: '#5b1230', awning: '#ffb300', w: 3.6, h: 4.3, stock: ['#d81b60', '#7bb342', '#3f63c9'] },
  { name: 'फूल माला', sub: 'Fresh Flowers Daily', wall: '#ffcf6b', sign: '#1f6f5c', awning: '#d81b60', w: 2.8, h: 3.9, stock: ['#ff9800', '#ffeb3b', '#ff4f81'] },
  { name: 'Bijli Electricals', sub: 'Fan • Cooler • Bulb', wall: '#7cb8c9', sign: '#c62828', awning: '#fff3d6', w: 3.2, h: 4.6, stock: ['#ffffff', '#b0bec5', '#ffd54a'] },
];

const signMat = (s: Shop) => texMat(`shop-${s.name}`, paint(`shop-${s.name}`, 512, 128, (c, w, h) => {
  c.fillStyle = s.sign; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#fff3d6'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
  const fg = s.sign === '#ffb300' ? '#6b0f2a' : '#ffe7a8';
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '800 58px "Baloo 2", sans-serif'; c.fillText(s.name, w / 2, 54);
  c.font = '600 25px "Baloo 2", sans-serif'; c.fillText(s.sub, w / 2, 100);
}), { rough: 0.7, glow: 0.25 });

function ShopFront({ s, x }: { s: Shop; x: number }) {
  const win = mat('#ffd98f', 0.6, 0, 0.55);
  const trim = mat('#fff3d6', 0.8);
  return (
    <group position={[x, 0, 0]}>
      <M g={G.box(s.w, s.h, 1.6)} m={mat(s.wall, 0.9)} p={[0, s.h / 2, -0.8]} receive />
      <M g={G.box(s.w - 0.5, 1.7, 0.1)} m={mat('#5a2c22', 0.9)} p={[0, 0.95, 0.0]} />
      <M g={G.box(s.w - 0.62, 1.55, 0.04)} m={mat('#ffb765', 0.8, 0, 0.35)} p={[0, 0.95, 0.045]} />
      {[0.55, 1.05, 1.5].map((y, r) => (
        <group key={y}>
          <M g={G.box(s.w - 0.62, 0.04, 0.2)} m={mat('#7a4425', 0.8)} p={[0, y - 0.13, 0.12]} />
          {Array.from({ length: Math.floor((s.w - 0.9) / 0.3) }, (_, i) => (
            <M key={i} g={(i + r) % 2 ? G.box(0.18, 0.2, 0.12) : G.sph(0.105, 8)} m={mat(s.stock[(i + r) % 3], 0.7)} p={[-(s.w - 0.9) / 2 + 0.15 + i * 0.3, y, 0.13]} />
          ))}
        </group>
      ))}
      <M g={G.box(s.w - 0.2, 0.06, 0.95)} m={mat(s.awning, 0.9)} p={[0, 1.98, 0.45]} r={[0.3, 0, 0]} />
      <M g={G.box(s.w - 0.3, 0.62, 0.1)} m={mat('#3b1a14', 0.8)} p={[0, 2.5, 0.05]} />
      <M g={G.plane(s.w - 0.38, 0.55)} m={signMat(s)} p={[0, 2.5, 0.11]} />
      {[-1, 1].map((k) => (
        <group key={k} position={[k * s.w * 0.24, s.h - 0.72, 0]}>
          <M g={G.rbox(0.62, 0.78, 0.1, 0.03)} m={trim} />
          <M g={G.box(0.46, 0.62, 0.04)} m={win} p={[0, 0, 0.05]} />
          <M g={G.box(0.03, 0.62, 0.03)} m={trim} p={[0, 0, 0.08]} />
          <M g={G.box(0.72, 0.07, 0.2)} m={trim} p={[0, -0.42, 0.06]} />
        </group>
      ))}
      <M g={G.box(s.w + 0.12, 0.14, 1.75)} m={trim} p={[0, s.h, -0.75]} />
    </group>
  );
}

function Row({ order, z, flip }: { order: number[]; z: number; flip?: boolean }) {
  let x = -order.reduce((a, i) => a + SHOPS[i].w, 0) / 2;
  return (
    <group position={[0, 0, z]} rotation={[0, flip ? Math.PI : 0, 0]}>
      {order.map((i, k) => { const s = SHOPS[i]; const cx = x + s.w / 2; x += s.w; return <ShopFront key={k} s={s} x={cx} />; })}
    </group>
  );
}

function Plant({ p, c = '#c65a2e' }: { p: V3; c?: string }) {
  return (
    <group position={p}>
      <M g={G.cyl(0.17, 0.12, 0.28, 14)} m={mat(c, 0.8)} p={[0, 0.14, 0]} cast />
      {Array.from({ length: 9 }, (_, i) => <M key={i} g={G.sph(0.13, 8)} m={mat(i % 2 ? '#3f8f3a' : '#5fae45', 0.9)} p={[Math.cos(i * 2.4) * 0.12, 0.4 + (i % 4) * 0.08, Math.sin(i * 2.4) * 0.12]} s={[0.7, 1.15, 0.7]} cast />)}
      {Array.from({ length: 5 }, (_, i) => <M key={i} g={G.sph(0.045, 7)} m={mat('#ff9800', 0.7)} p={[Math.cos(i * 1.3) * 0.19, 0.55 + (i % 3) * 0.09, Math.sin(i * 1.3) * 0.19]} />)}
    </group>
  );
}

function Lamp({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <M g={G.cyl(0.05, 0.08, 3.6, 10)} m={mat('#24524f', 0.6)} p={[0, 1.8, 0]} cast />
      <M g={G.tor(0.28, 0.03, Math.PI, 14)} m={mat('#24524f', 0.6)} p={[0.28, 3.55, 0]} />
      <M g={G.cone(0.2, 0.2, 14)} m={mat('#24524f', 0.6)} p={[0.56, 3.52, 0]} />
      <M g={G.sph(0.11, 12)} m={mat('#ffe2a0', 0.5, 0, 1.4)} p={[0.56, 3.4, 0]} />
    </group>
  );
}

function AutoRickshaw() {
  const y = mat('#ffc21a', 0.45), g = mat('#1c7a4a', 0.5), k = mat('#26201f', 0.8);
  return (
    <group scale={0.95}>
      <M g={G.rbox(1.7, 0.62, 1.05, 0.12)} m={g} p={[0, 0.62, 0]} cast />
      <M g={G.rbox(1.55, 0.2, 1.05, 0.09)} m={y} p={[-0.05, 1.58, 0]} cast />
      <M g={G.rbox(0.3, 0.85, 1.0, 0.08)} m={y} p={[-0.72, 1.15, 0]} />
      <M g={G.cap(0.24, 0.3)} m={y} p={[0.88, 0.68, 0]} s={[1, 1, 1.4]} cast />
      <M g={G.box(0.04, 0.62, 0.92)} m={mat('#bfe6ea', 0.15, 0.2)} p={[0.66, 1.2, 0]} r={[0, 0, 0.18]} />
      {[-1, 1].map((s) => <M key={s} g={G.box(0.05, 0.75, 0.05)} m={k} p={[0.12, 1.2, s * 0.48]} />)}
      <M g={G.box(0.5, 0.4, 0.9)} m={mat('#8b1e3a', 0.8)} p={[-0.3, 1.0, 0]} />
      <M g={G.sph(0.09, 12)} m={mat('#fff1c4', 0.4, 0, 1.2)} p={[1.12, 0.82, 0]} />
      {([[-0.55, 0.5], [-0.55, -0.5], [0.85, 0]] as const).map(([x, z], i) => <M key={i} g={G.cyl(0.24, 0.24, 0.14, 18)} m={k} p={[x, 0.24, z]} r={[Math.PI / 2, 0, 0]} />)}
    </group>
  );
}

function PassingAuto() {
  const ref = useRef<Group>(null!);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime + 9) % 17;
    const g = ref.current;
    g.visible = t < 6.5;
    g.position.set(-11 + t * 3.5, Math.abs(Math.sin(t * 16)) * 0.018, -5.9);
    g.rotation.z = Math.sin(t * 9) * 0.012;
  });
  return <group ref={ref}><AutoRickshaw /></group>;
}

function Bunting({ from, to, n }: { from: V3; to: V3; n: number }) {
  const cs = ['#d81b60', '#ffb300', '#12918c', '#fff3d6', '#ff7043'];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        return <M key={i} g={G.cone(0.13, 0.26, 3)} m={mat(cs[i % 5], 0.9)} s={[1, 1, 0.12]} r={[Math.PI, 0, 0]}
          p={[from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.5 - 0.13, from[2] + (to[2] - from[2]) * t]} />;
      })}
    </>
  );
}

function Dog() {
  const tail = useRef<Group>(null!); const head = useRef<Group>(null!);
  useFrame(({ clock }) => {
    tail.current.rotation.y = Math.sin(clock.elapsedTime * 9) * 0.6;
    head.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.16;
  });
  const f = mat('#d9a25f', 0.9), d = mat('#2a1a14', 0.6);
  return (
    <group position={[2.55, 0, -0.75]} rotation={[0, 0.2, 0]}>
      <Blob p={[0, 0.03, 0]} s={[0.8, 0.9]} />
      <M g={G.sph(0.2, 14)} m={f} p={[0, 0.24, 0]} s={[0.9, 1.2, 1]} cast />
      <M g={G.sph(0.13, 12)} m={mat('#fbe7c6', 0.9)} p={[0, 0.27, 0.1]} s={[0.85, 1.2, 0.85]} />
      {[-1, 1].map((s) => <M key={s} g={G.cap(0.045, 0.2)} m={f} p={[s * 0.09, 0.14, 0.17]} />)}
      <group ref={head} position={[0, 0.58, 0.08]}>
        <M g={G.sph(0.17, 16)} m={f} cast />
        <M g={G.sph(0.085, 12)} m={mat('#fbe7c6', 0.9)} p={[0, -0.05, 0.13]} />
        <M g={G.sph(0.03, 8)} m={d} p={[0, -0.02, 0.21]} />
        {[-1, 1].map((s) => <group key={s}><M g={G.sph(0.022, 8)} m={d} p={[s * 0.065, 0.04, 0.15]} /><M g={G.cone(0.065, 0.16, 8)} m={mat('#a96f35', 0.9)} p={[s * 0.12, 0.13, 0]} r={[0, 0, -s * 0.7]} /></group>)}
      </group>
      <group ref={tail} position={[0, 0.16, -0.18]}><M g={G.cap(0.035, 0.2)} m={f} p={[0, 0.1, -0.08]} r={[-0.6, 0, 0]} /></group>
    </group>
  );
}

export function StreetEnvironment() {
  const road = useMemo(() => texMat('road', paint('road', 512, 512, (c) => {
    c.fillStyle = '#cf8f68'; c.fillRect(0, 0, 512, 512);
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const o = y % 2 ? 32 : 0; c.fillStyle = `hsl(${18 + r() * 10} ${42 + r() * 12}% ${54 + r() * 11}%)`;
      for (const w of [0, -512]) { c.beginPath(); c.roundRect(x * 64 + o + 3 + w, y * 64 + 3, 58, 58, 9); c.fill(); }
    }
  }, [9, 9]), { rough: 0.95 }), []);
  const rangoli = useMemo(() => texMat('rangoli', paint('rangoli', 512, 512, (c) => {
    c.translate(256, 256);
    [['#fff3d6', 250, 24], ['#d81b60', 215, 20], ['#ffb300', 170, 16], ['#12918c', 125, 12], ['#fff3d6', 80, 8]].forEach(([col, r, n]) => {
      for (let i = 0; i < (n as number); i++) { c.save(); c.rotate((i / (n as number)) * Math.PI * 2); c.fillStyle = col as string; c.beginPath(); c.ellipse(0, -(r as number) + 26, 15, 27, 0, 0, 7); c.fill(); c.restore(); }
    });
    c.fillStyle = '#d81b60'; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill();
  }), { rough: 0.95, transparent: true }), []);
  return (
    <group>
      <Baked>
        <M g={G.plane(60, 60)} m={road} r={[-Math.PI / 2, 0, 0]} receive />
        <M g={G.plane(2.6, 2.6)} m={rangoli} r={[-Math.PI / 2, 0, 0]} p={[0, 0.012, -2.7]} receive />
        <M g={G.box(40, 0.16, 1.5)} m={mat('#e2b48a', 0.95)} p={[0, 0.08, -8.6]} receive />
        <M g={G.box(40, 0.16, 1.5)} m={mat('#e2b48a', 0.95)} p={[0, 0.08, 7.1]} receive />
        <Row order={[2, 0, 3, 1, 4, 2, 0]} z={-9.3} />
        <Row order={[3, 4, 1, 0, 2, 3, 1]} z={7.8} flip />
        <Lamp p={[-3.5, 0, -7.6]} /><Lamp p={[4.1, 0, -7.6]} /><Lamp p={[-4.4, 0, 6.6]} />
        <Plant p={[-2.1, 0, -0.2]} /><Plant p={[2.35, 0, 0.1]} c="#12918c" />
        <Plant p={[-2.4, 0.16, -8.3]} c="#d81b60" /><Plant p={[1.7, 0.16, -8.3]} /><Plant p={[3, 0.16, 6.9]} />
        <Bunting from={[-7, 4.3, -5]} to={[7, 4.5, -5]} n={26} /><Bunting from={[-6, 4.4, 3.4]} to={[6, 4.1, 3.4]} n={22} />
        <group position={[4.4, 0, 4.9]} rotation={[0, 2.8, 0]}><AutoRickshaw /></group>
      </Baked>
      <BulbString from={[-7, 3.7, -4.4]} to={[7, 3.9, -4.4]} n={24} sag={0.55} size={0.05} />
      <PassingAuto />
      <Dog />
    </group>
  );
}
