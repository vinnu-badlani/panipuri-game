import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshStandardMaterial, type Group } from 'three';
import type { Pani } from '../types.ts';
import { INGREDIENTS } from '../palette.ts';
import { G, M, brass, mat, paint, steel, texMat } from '../kit.tsx';
import { Fluid } from '../effects/fluid.ts';
import { onGameEvent } from '../events.ts';
import { vdt } from '../juice.ts';

let glassM: MeshStandardMaterial | null = null;
const glass = () => (glassM ??= new MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, depthWrite: false }));

const label = (key: string, text: string, bg: string, fg = '#fff6dc') => texMat(`lbl-${key}`, paint(`lbl-${key}`, 256, 112, (c, w, h) => {
  c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
  c.strokeStyle = fg; c.lineWidth = 5; c.beginPath(); c.roundRect(13, 13, w - 26, h - 26, 19); c.stroke();
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = 66; do { c.font = `800 ${size}px "Baloo 2", sans-serif`; size -= 3; } while (c.measureText(text).width > w - 48);
  c.fillText(text, w / 2, h / 2 + 5);
}), { basic: true, transparent: true });

/** Tall glass jar of flavoured pani with a ladle, a brass lid ring and bits floating on top. */
export function PaniContainer({ kind }: { kind: Pani }) {
  const info = INGREDIENTS[kind];
  const surf = useRef<Group>(null!);
  const fluid = useMemo(() => new Fluid(0.135), []);
  const liquid = useMemo(() => new MeshStandardMaterial({ color: info.color, roughness: 0.1, transparent: true, opacity: 0.94, emissive: info.color, emissiveIntensity: 0.28 }), [info.color]);
  const top = useMemo(() => new MeshStandardMaterial({ color: info.color, roughness: 0.03, metalness: 0.25, emissive: info.color, emissiveIntensity: 0.22 }), [info.color]);
  const drip = useRef(Math.random() * 2);
  // Dipping the ladle dents the surface, then it comes out dripping.
  useEffect(() => onGameEvent((e) => {
    if (e.t !== 'add' || e.what !== kind) return;
    fluid.poke(0.05, -0.02, -0.022);
    setTimeout(() => fluid.poke(-0.03, 0.03, -0.012), 240);
    setTimeout(() => fluid.poke(0.02, 0.05, 0.01), 520);
  }), [fluid, kind]);
  useFrame(({ clock }, dt) => {
    if ((drip.current -= dt) < 0) { drip.current = 0.5 + Math.random() * 1.6; fluid.poke((Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.18, -0.0028); }
    fluid.step(vdt(dt));
    surf.current.rotation.y = Math.sin(clock.elapsedTime * 0.5 + info.color.length) * 0.4;
  });
  const garnish = kind === 'teekha' ? '#2f8a18' : kind === 'meetha' ? '#ffcf70' : '#c9a071';
  return (
    <group>
      <M g={G.cyl(0.165, 0.175, 0.04, 28)} m={brass()} p={[0, 0.02, 0]} cast />
      <mesh geometry={G.cyl(0.138, 0.138, 0.3, 26)} material={liquid} position={[0, 0.19, 0]} castShadow />
      <mesh geometry={fluid.geometry} material={top} position={[0, 0.343, 0]} />
      <group ref={surf} position={[0, 0.35, 0]}>
        {Array.from({ length: 7 }, (_, i) => (
          <M key={i} g={kind === 'teekha' ? G.box(0.03, 0.006, 0.018) : G.sph(0.012, 6)} m={mat(garnish)} p={[Math.cos(i * 2.4) * (0.03 + i * 0.012), 0.004, Math.sin(i * 2.4) * (0.03 + i * 0.012)]} r={[0, i, 0]} />
        ))}
      </group>
      <mesh geometry={G.lathe([[0.15, 0.03], [0.158, 0.2], [0.152, 0.4], [0.162, 0.42]], 28)} material={glass()} renderOrder={3} />
      <M g={G.tor(0.16, 0.012)} m={brass()} p={[0, 0.42, 0]} r={[Math.PI / 2, 0, 0]} />
      <group position={[0.06, 0.36, -0.03]} rotation={[0.1, 0, -0.32]}>
        <M g={G.cyl(0.009, 0.009, 0.42, 8)} m={steel()} p={[0, 0.12, 0]} />
        <M g={G.sph(0.024, 10)} m={steel()} p={[0, 0.34, 0]} />
      </group>
      <M g={G.plane(0.27, 0.118)} m={label(kind, info.label, info.dark)} p={[0, 0.17, 0.172]} />
    </group>
  );
}

/** Chutney pot and sev jar share the small-pot shape. */
export function TopperPot({ kind }: { kind: 'chutney' | 'sev' }) {
  const info = INGREDIENTS[kind];
  return (
    <group>
      <M g={G.lathe([[0, 0], [0.09, 0], [0.135, 0.07], [0.12, 0.15], [0.135, 0.18], [0.12, 0.185], [0.1, 0.15], [0, 0.14]], 24)} m={kind === 'chutney' ? mat('#c65a2e', 0.7) : brass()} cast />
      {kind === 'chutney' ? (
        <>
          <M g={G.cyl(0.108, 0.1, 0.02, 20)} m={mat(info.color, 0.12)} p={[0, 0.165, 0]} />
          <M g={G.cyl(0.008, 0.008, 0.26, 8)} m={mat('#a86a35')} p={[0.05, 0.26, 0]} r={[0, 0, -0.4]} />
        </>
      ) : Array.from({ length: 26 }, (_, i) => (
        <M key={i} g={G.cap(0.008, 0.09)} m={mat(info.color, 0.5)} p={[Math.cos(i * 2.4) * 0.016 * Math.sqrt(i), 0.2 - i * 0.0015, Math.sin(i * 2.4) * 0.016 * Math.sqrt(i)]} r={[1.4, i, i * 0.7]} />
      ))}
      <M g={G.plane(0.2, 0.0875)} m={label(kind, info.label, info.dark)} p={[0, 0.075, 0.145]} />
    </group>
  );
}
