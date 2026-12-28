import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, Mesh, MeshStandardMaterial, SphereGeometry, type Group } from 'three';
import type { Filling, PuriBuild } from '../types.ts';
import { INGREDIENTS } from '../palette.ts';
import { G, M, damp, mat, paint } from '../kit.tsx';
import { Fluid } from '../effects/fluid.ts';
import { vdt } from '../juice.ts';

const R = 0.17;
const HOLE = 0.72;

/** Crisp fried shell: blistered golden texture. */
const crust = () => paint('crust', 256, 128, (c, w, h) => {
  c.fillStyle = '#e3a048'; c.fillRect(0, 0, w, h);
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 230; i++) {
    const x = r() * w, y = r() * h, s = 3 + r() * 13;
    c.fillStyle = r() < 0.55 ? `rgba(255,214,128,${0.12 + r() * 0.3})` : `rgba(166,84,20,${0.08 + r() * 0.22})`;
    for (const dx of [-w, 0, w]) { c.beginPath(); c.ellipse(x + dx, y, s, s * 0.65, 0, 0, 7); c.fill(); }
  }
});
let shell: MeshStandardMaterial | null = null;
export const crustMat = () => (shell ??= new MeshStandardMaterial({
  map: crust(), bumpMap: crust(), bumpScale: 1.2, roughness: 0.55, side: DoubleSide, emissive: '#7a3c08', emissiveIntensity: 0.16,
}));

let openGeo: SphereGeometry | null = null;
const openShell = () => {
  if (openGeo) return openGeo;
  openGeo = new SphereGeometry(R, 26, 16, 0, Math.PI * 2, HOLE, Math.PI - HOLE);
  // Jagged rim, so the hole looks cracked and not cut.
  const p = openGeo.attributes.position;
  for (let i = 0; i <= 26; i++) {
    const k = 1 + Math.sin((i % 26) * 2.4) * 0.045 + Math.sin((i % 26) * 5.1) * 0.03;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + (k - 1) * 0.35, p.getZ(i) * k);
  }
  return openGeo;
};

const rimR = R * Math.sin(HOLE) * 0.98;
const rimY = R * Math.cos(HOLE);

const BITS: Record<Filling, [number, number, number][]> = {
  aloo: [[-0.035, 0, 0.02], [0.03, 0.005, -0.03], [0.0, 0.012, 0.04]],
  chana: [[0.05, 0.012, 0.02], [-0.045, 0.012, -0.035], [0.01, 0.02, -0.055]],
  pyaaz: [[0.02, 0.028, 0.055], [-0.06, 0.024, 0.02], [0.055, 0.026, -0.03]],
  sprouts: [[-0.02, 0.032, 0.06], [0.06, 0.03, 0.045], [-0.05, 0.03, -0.05]],
};

function FillingBits({ f }: { f: Filling }) {
  const { color } = INGREDIENTS[f];
  return (
    <>
      {BITS[f].map((p, i) =>
        f === 'aloo' ? <M key={i} g={G.rbox(0.07, 0.055, 0.065, 0.015)} m={mat(color, 0.85)} p={p} r={[i, i * 2, 0.3]} />
        : f === 'chana' ? <M key={i} g={G.sph(0.03, 12)} m={mat(color, 0.6)} p={p} />
        : f === 'pyaaz' ? <M key={i} g={G.tor(0.024, 0.008, Math.PI * 1.3, 10)} m={mat(color, 0.4)} p={p} r={[1.2 + i, i, 0]} />
        : <group key={i} position={p} rotation={[0.4, i * 2, 0.6]}><M g={G.sph(0.017, 10)} m={mat('#8fae3f', 0.6)} /><M g={G.cap(0.007, 0.05)} m={mat('#f3f6dc', 0.6)} p={[0.02, 0.012, 0]} r={[0, 0, -1]} /></group>)}
    </>
  );
}

/** The puri at any stage of being prepared. */
export function PuriModel({ build }: { build: Pick<PuriBuild, 'stage' | 'fillings' | 'pani' | 'chutney' | 'sev'> }) {
  const water = useRef<Mesh>(null);
  const level = useRef(0);
  const fluid = useMemo(() => new Fluid(rimR * 0.94, 5, 18), []);
  const slosh = useRef(0);
  const waterMat = useMemo(() => {
    const m = new MeshStandardMaterial({ roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.9 });
    if (build.pani) { m.color.set(INGREDIENTS[build.pani].color); m.emissive.set(INGREDIENTS[build.pani].color); m.emissiveIntensity = 0.18; }
    return m;
  }, [build.pani]);
  useEffect(() => {
    if (build.pani) { fluid.poke(0, 0, -0.018); const t = setTimeout(() => fluid.poke(0.04, 0.02, -0.012), 130); return () => clearTimeout(t); }
  }, [build.pani, build.chutney, build.sev, fluid]);
  useFrame(({ clock }, dt) => {
    if ((slosh.current -= dt) < 0 && build.pani) { slosh.current = 0.35; fluid.poke(Math.sin(clock.elapsedTime * 7) * 0.08, Math.cos(clock.elapsedTime * 5) * 0.08, -0.0022); }
    fluid.step(vdt(dt));
    level.current = damp(level.current, build.pani ? 1 : 0, 6, dt);
    if (water.current) {
      water.current.position.y = rimY - 0.075 + level.current * 0.07 + Math.sin(clock.elapsedTime * 5) * 0.002;
      water.current.visible = level.current > 0.02;
    }
  });
  if (build.stage === 'whole') return <group scale={[1, 0.9, 1]}><mesh geometry={G.sph(R, 26)} material={crustMat()} castShadow /></group>;
  return (
    <group scale={[1, 0.95, 1]}>
      <mesh geometry={openShell()} material={crustMat()} castShadow />
      <M g={G.cyl(rimR * 0.98, rimR * 0.5, 0.02, 18)} m={mat('#6b3410', 0.9)} p={[0, rimY - 0.085, 0]} />
      {build.fillings.map((f) => <group key={f} position={[0, rimY - 0.035, 0]}><FillingBits f={f} /></group>)}
      <mesh ref={water} geometry={fluid.geometry} material={waterMat} visible={false} />
      {build.chutney && (
        <group position={[0, rimY + 0.012, 0]}>
          <M g={G.tor(0.05, 0.016, Math.PI * 1.7, 18)} m={mat(INGREDIENTS.chutney.color, 0.15)} r={[Math.PI / 2, 0, 0.4]} />
          <M g={G.sph(0.022, 10)} m={mat(INGREDIENTS.chutney.color, 0.15)} s={[1, 0.6, 1]} />
        </group>
      )}
      {build.sev && Array.from({ length: 11 }, (_, i) => (
        <M key={i} g={G.cap(0.007, 0.07)} m={mat(INGREDIENTS.sev.color, 0.5)}
          p={[Math.sin(i * 2.4) * 0.055, rimY + 0.022 + (i % 3) * 0.01, Math.cos(i * 2.4) * 0.055]} r={[1.4 + Math.sin(i) * 0.3, i * 1.3, i * 0.9]} />
      ))}
    </group>
  );
}

export { R as PURI_RADIUS };
export type PuriGroup = Group;
