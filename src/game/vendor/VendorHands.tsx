import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, Vector3 } from 'three';
import { useGame } from '../../store/gameStore.ts';
import { onGameEvent } from '../events.ts';
import { BIN, PREP, STATIONS, TRAY } from '../layout.ts';
import { isPani } from '../mechanics/CookingSystem.ts';
import { G, M, brass, clamp01, damp, mat, smooth } from '../kit.tsx';
import { placeBone, solveIK } from '../ik.ts';
import { view } from '../camera.ts';
import { vdt } from '../juice.ts';

const UPPER = 1.0, FORE = 0.72;
const skin = () => mat('#b5763f', 0.65);

/** One move: go to a point, linger, come home. */
interface Reach { t: number; to: Vector3; go: number; hold: number; back: number; lift: number; grip: number }

function Fingers({ side, curl }: { side: number; curl: { current: number } }) {
  const joints = useRef<Group[]>([]);
  useFrame(() => joints.current.forEach((j, i) => { j.rotation.x = -curl.current * (i % 2 ? 1.1 : 0.7); }));
  const seg = (len: number) => <M g={G.cap(0.022, len)} m={skin()} p={[0, 0, -len / 2 - 0.01]} r={[Math.PI / 2, 0, 0]} />;
  return (
    <>
      <M g={G.rbox(0.155, 0.065, 0.13, 0.03)} m={skin()} p={[0, 0, -0.05]} cast />
      {[-1.5, -0.5, 0.5, 1.5].map((f, i) => (
        <group key={f} position={[f * 0.037, 0, -0.115]} ref={(g) => { if (g) joints.current[i * 2] = g; }}>
          {seg(0.05)}
          <group position={[0, 0, -0.068]} ref={(g) => { if (g) joints.current[i * 2 + 1] = g; }}>{seg(0.038)}</group>
        </group>
      ))}
      <group position={[-side * 0.075, -0.008, -0.04]} rotation={[0, side * 0.75, 0]}><M g={G.cap(0.027, 0.07)} m={skin()} p={[0, 0, -0.045]} r={[Math.PI / 2, 0, 0]} /></group>
    </>
  );
}

/** side: -1 is the screen's left hand, +1 the right. */
function Arm({ side, reach, rest }: { side: number; reach: { current: Reach | null }; rest: (out: Vector3) => number }) {
  const upper = useRef<Mesh>(null!), fore = useRef<Mesh>(null!), hand = useRef<Group>(null!), band = useRef<Group>(null!);
  const curl = useRef(0.3);
  const v = useMemo(() => ({
    shoulder: new Vector3(), base: new Vector3(side * 0.95, 0.55, 2.35), idle: new Vector3(side * 0.6, 1.1, 0.82), pole: new Vector3(side, -0.5, 0.3), pos: new Vector3(side * 0.55, 1.1, 0.8),
    goal: new Vector3(), home: new Vector3(), elbow: new Vector3(), wrist: new Vector3(), aim: new Vector3(),
  }), [side]);

  useFrame(({ clock }, raw) => {
    const dt = vdt(raw);
    let grip = rest(v.home);
    v.home.y += Math.sin(clock.elapsedTime * 1.9 + side) * 0.008;
    v.goal.copy(v.home);
    const r = reach.current;
    if (r) {
      r.t += dt;
      const k = r.t < r.go ? smooth(clamp01(r.t / r.go)) : 1 - smooth(clamp01((r.t - r.go - r.hold) / r.back));
      v.goal.lerp(r.to, k);
      v.goal.y += Math.sin(k * Math.PI) * r.lift;
      grip = grip + (r.grip - grip) * k;
      if (r.t > r.go + r.hold + r.back) reach.current = null;
    }
    v.pos.lerp(v.goal, 1 - Math.exp(-28 * dt));
    curl.current = damp(curl.current, grip, 16, dt);
    // The shoulders lean after the hand, so long reaches stay comfortable and the elbows stay off screen.
    v.shoulder.copy(v.base).addScaledVector(v.aim.subVectors(v.pos, v.idle), 0.7);
    solveIK(v.shoulder, v.pos, v.pole, UPPER, FORE, v.elbow, v.wrist);
    placeBone(upper.current, v.shoulder, v.elbow);
    placeBone(fore.current, v.elbow, v.wrist);
    placeBone(band.current, v.elbow, v.wrist);
    hand.current.position.copy(v.wrist);
    v.aim.subVectors(v.wrist, v.elbow).normalize();
    hand.current.rotation.set(Math.asin(Math.max(-1, Math.min(1, v.aim.y))) * 0.6, Math.atan2(-v.aim.x, -v.aim.z), side * 0.3);
  });

  return (
    <>
      <mesh ref={upper} geometry={G.cap(0.085, UPPER - 0.12)} material={mat('#d81b60', 0.85)} castShadow />
      <mesh ref={fore} geometry={G.cap(0.058, FORE - 0.06)} material={skin()} castShadow />
      <group ref={band}>
        <M g={G.cyl(0.075, 0.088, 0.14, 16)} m={mat('#d81b60', 0.85)} p={[0, -0.2, 0]} />
        <M g={G.tor(0.062, 0.009)} m={brass()} p={[0, 0.17, 0]} r={[Math.PI / 2, 0, 0]} />
      </group>
      <group ref={hand}><Fingers side={side} curl={curl} /></group>
    </>
  );
}

/** The vendor's own hands, seen from behind the counter. They act out every step of a puri. */
export function VendorHands() {
  const root = useRef<Group>(null!);
  const left = useRef<Reach | null>(null), right = useRef<Reach | null>(null);
  const move = (to: [number, number, number], o: Partial<Reach> = {}): Reach => ({ t: 0, to: new Vector3(...to), go: 0.09, hold: 0.04, back: 0.18, lift: 0.14, grip: 1, ...o });

  useEffect(() => onGameEvent((e) => {
    if (e.t === 'pick') left.current = move([TRAY.x - 0.05, TRAY.y + 0.24, TRAY.z + 0.14]);
    if (e.t === 'crack') right.current = move([PREP.x + 0.06, PREP.y + 0.2, PREP.z + 0.06], { go: 0.07, back: 0.2, lift: 0.2, grip: 0.95 });
    if (e.t === 'add') {
      const [x, y, z] = STATIONS[e.what];
      const pani = isPani(e.what);
      const arm = x < 0 ? left : right;
      arm.current = move([x + (x < 0 ? -0.04 : 0.04), y + (pani ? 0.6 : 0.34), z + 0.17], { hold: pani ? 0.3 : 0.05, grip: pani ? 1 : 0.85 });
    }
    if (e.t === 'serve') left.current = move([-0.06, PREP.y + 0.2, -0.45], { go: 0.14, hold: 0.06, back: 0.28, grip: 0.35 });
    if (e.t === 'trash') left.current = move([BIN.x * 0.6, 1.3, BIN.z], { go: 0.14, back: 0.24, grip: 0.1 });
  }), []);

  useFrame(() => { root.current.visible = view.k > 0.92; });

  // Left hand cups the puri from below while it is being prepared.
  const restL = (out: Vector3) => {
    const holding = useGame.getState().build.stage !== 'empty';
    if (holding) { out.set(PREP.x - 0.2, PREP.y - 0.1, PREP.z + 0.13); return 0.6; }
    out.set(-0.62, 1.1, 0.82); return 0.35;
  };
  const restR = (out: Vector3) => { out.set(0.6, 1.1, 0.82); return 0.35; };

  return (
    <group ref={root}>
      <Arm side={-1} reach={left} rest={restL} />
      <Arm side={1} reach={right} rest={restR} />
    </group>
  );
}
