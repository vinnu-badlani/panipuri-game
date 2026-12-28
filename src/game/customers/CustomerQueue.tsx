import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group } from 'three';
import { useGame, isWaiting } from '../../store/gameStore.ts';
import type { Look } from '../types.ts';
import { Blob, damp } from '../kit.tsx';
import { view } from '../camera.ts';
import { Customer } from './Customer.tsx';
import { Character, idlePose } from './Character.tsx';

export function CustomerQueue() {
  const customers = useGame((s) => s.customers);
  let slot = 0;
  return <>{customers.map((c) => <Customer key={c.id} data={c} slot={isWaiting(c) ? slot++ : 0} />)}</>;
}

const KING: Look = { skin: '#b5763f', hair: '#1d1412', hairStyle: 'short', top: '#d81b60', accent: '#ffb300', outfit: 'kurta', moustache: true, glasses: 'none', scale: 1 };
const FAN_A: Look = { skin: '#c68642', hair: '#2b1a14', hairStyle: 'bun', top: '#12918c', accent: '#ffd54a', outfit: 'saree', moustache: false, glasses: 'none', scale: 1 };
const FAN_B: Look = { skin: '#a8693a', hair: '#1d1412', hairStyle: 'cap', top: '#f08a24', accent: '#fff3d6', outfit: 'hoodie', moustache: false, glasses: 'none', scale: 1 };

/** The Pani Puri King and two fans, on stage only while the menu camera is out front. */
export function MenuCast() {
  const roomy = useThree((s) => s.size.width / s.size.height > 0.8);
  const g = useRef<Group>(null!), king = useRef<Group>(null!);
  const pose = useRef({ ...idlePose(), wave: 1 });
  const a = useRef(idlePose()), b = useRef(idlePose());
  const k = useRef(1);
  useFrame(({ clock }, dt) => {
    k.current = damp(k.current, view.k < 0.3 ? 1 : 0, 9, dt);
    g.current.visible = k.current > 0.02;
    king.current.scale.setScalar(Math.max(0.001, k.current * 1.16));
    const t = clock.elapsedTime;
    pose.current.wave = Math.sin(t * 0.9) > -0.3 ? 1 : 0;
    a.current.face = t % 4 < 0.5 ? 'open' : t % 4 < 2 ? 'chew' : 'happy';
    b.current.face = (t + 2) % 4 < 0.5 ? 'open' : (t + 2) % 4 < 2 ? 'chew' : 'happy';
    b.current.cheer = (t + 2) % 4 > 3 ? 1 : 0;
  });
  return (
    <group ref={g}>
      <group ref={king} position={[0, 0.12, 1.12]} rotation={[0, Math.PI, 0]}><Character look={KING} pose={pose} crown apron /></group>
      {roomy && <><group position={[-1.5, 0, -1.25]} rotation={[0, 2.5, 0]} scale={1.05}><Blob p={[0, 0.03, 0]} s={[1.05, 0.85]} /><Character look={FAN_A} pose={a} seed={3} /></group>
      <group position={[1.95, 0, -0.95]} rotation={[0, -2.2, 0]} scale={1.05}><Blob p={[0, 0.03, 0]} s={[1.05, 0.85]} /><Character look={FAN_B} pose={b} seed={8} /></group></>}
    </group>
  );
}
