import { useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import type { Look } from '../types.ts';
import { Vector3 } from 'three';
import { G, M, Baked, brass, damp, mat } from '../kit.tsx';
import { placeBone, solveIK } from '../ik.ts';
import { vdt } from '../juice.ts';

const L1 = 0.23, L2 = 0.23;
/** Hand targets for the right arm (k = 1) in body space; the left arm mirrors x. */
function handTarget(out: Vector3, k: number, p: Pose, t: number, walk: number) {
  out.set(k * 0.31, 0.62, 0.05 - k * walk * 0.2);
  const g = p.gesture ?? 'none';
  if (p.cheer > 0.5) out.set(k * 0.44, 1.5 + Math.sin(t * 16 + k) * 0.06, 0.08);
  else if (p.fume > 0.5) out.set(-k * 0.11, 0.86 + k * 0.03, 0.29);
  else if (g === 'rub') out.set(k * 0.03 + Math.sin(t * 13) * 0.025, 0.86, 0.33);
  else if (g === 'belly') out.set(k * 0.08, 0.72 + Math.sin(t * 5 + k) * 0.04, 0.31);
  else if (k === 1) {
    if (g === 'eat') out.set(0.03, 1.29, 0.37);
    else if (g === 'fan') out.set(0.1 + Math.sin(t * 22) * 0.07, 1.27, 0.4);
    else if (g === 'think') out.set(0.05, 1.2, 0.34);
    else if (g === 'point') out.set(0.36, 1.12 + Math.sin(t * 6) * 0.02, 0.4);
    else if (g === 'call') out.set(0.42 + Math.sin(t * 9) * 0.09, 1.45, 0.14);
    else if (p.wave) out.set(0.42 + Math.sin(t * 7) * 0.11, 1.47, 0.12);
  } else if (g === 'watch') out.set(-0.04, 0.99, 0.32);
}

export type Face = 'happy' | 'neutral' | 'angry' | 'open' | 'chew' | 'sad' | 'spicy' | 'bliss';
/** Body language picked by the customer's behaviour. Arms get there with inverse kinematics. */
export type Gesture = 'none' | 'watch' | 'point' | 'rub' | 'call' | 'think' | 'eat' | 'fan' | 'belly';
export interface Pose {
  face: Face;
  /** 0..1 walking intensity. */
  walk: number;
  /** Arms thrown up in joy. */
  cheer: number;
  /** Impatient foot tap and crossed arms. */
  fume: number;
  /** Confused head tilt. */
  tilt: number;
  wave?: number;
  gesture?: Gesture;
  /** Extra head turn, to look at a neighbour or the menu. */
  look?: number;
}
export const idlePose = (): Pose => ({ face: 'happy', walk: 0, cheer: 0, fume: 0, tilt: 0 });

function Hair({ look }: { look: Look }) {
  const h = mat(look.hair, 0.65), a = mat(look.top, 0.8), b = mat(look.accent, 0.7);
  const cap = <M g={G.dome(0.318, 1.45)} m={h} p={[0, 0.03, -0.035]} r={[-0.32, 0, 0]} cast />;
  switch (look.hairStyle) {
    case 'bald': return <>{[-1, 1].map((s) => <M key={s} g={G.sph(0.1, 10)} m={h} p={[s * 0.26, 0, -0.1]} s={[0.55, 1, 1.2]} />)}</>;
    case 'bun': return <>{cap}<M g={G.sph(0.14)} m={h} p={[0, 0.22, -0.28]} cast />{Array.from({ length: 7 }, (_, i) => <M key={i} g={G.sph(0.035, 8)} m={mat('#fff8e8')} p={[Math.cos(i * 0.9) * 0.13, 0.2 + Math.sin(i * 0.9) * 0.12, -0.24]} />)}</>;
    case 'long': return <>{cap}<M g={G.cap(0.2, 0.32)} m={h} p={[0, -0.2, -0.17]} s={[1.35, 1, 0.65]} cast /></>;
    case 'turban': return (
      <group position={[0, 0.13, -0.03]} rotation={[-0.16, 0, 0]}>
        <M g={G.dome(0.31, 1.5)} m={a} p={[0, 0.03, 0]} cast />
        {[0, 1, 2].map((i) => <M key={i} g={G.tor(0.285 - i * 0.045, 0.07)} m={i % 2 ? b : a} p={[0, 0.02 + i * 0.085, 0]} r={[Math.PI / 2 + 0.12 * (i - 1), 0.1, 0]} />)}
        <M g={G.cone(0.08, 0.2, 10)} m={b} p={[0.05, 0.36, 0.1]} r={[0.2, 0, -0.3]} />
      </group>
    );
    case 'cap': return <>{cap}<M g={G.dome(0.33, 1.4)} m={mat(look.accent, 0.8)} p={[0, 0.06, -0.01]} cast /><M g={G.cyl(0.2, 0.2, 0.03, 18)} m={mat('#d81b60', 0.8)} p={[0, 0.13, 0.28]} s={[1, 1, 0.8]} r={[0.12, 0, 0]} /></>;
    case 'spiky': return <>{cap}{Array.from({ length: 9 }, (_, i) => <M key={i} g={G.cone(0.075, 0.2, 7)} m={h} p={[Math.sin(i * 1.9) * 0.17, 0.3 - (i % 3) * 0.02, -0.04 + Math.cos(i * 1.9) * 0.15]} r={[Math.cos(i * 1.9) * 0.6, 0, -Math.sin(i * 1.9) * 0.7]} />)}</>;
    default: return <>{cap}<M g={G.cap(0.07, 0.24)} m={h} p={[0.03, 0.25, 0.14]} r={[0, 0, Math.PI / 2 - 0.15]} /></>;
  }
}

function Outfit({ look }: { look: Look }) {
  const t = mat(look.top, 0.85), a = mat(look.accent, 0.7);
  const body = <M g={G.lathe([[0, 0.42], [0.3, 0.42], [0.31, 0.55], [0.27, 0.85], [0.2, 1.08], [0.1, 1.14], [0, 1.14]], 22)} m={t} cast />;
  switch (look.outfit) {
    case 'kurta': return <>{body}<M g={G.box(0.07, 0.36, 0.02)} m={a} p={[0, 0.9, 0.235]} r={[-0.24, 0, 0]} />{[0, 1, 2].map((i) => <M key={i} g={G.sph(0.014, 6)} m={brass()} p={[0, 0.8 + i * 0.09, 0.275 - i * 0.022]} />)}<M g={G.tor(0.305, 0.02)} m={a} p={[0, 0.45, 0]} r={[Math.PI / 2, 0, 0]} /></>;
    case 'saree': return <>{body}<M g={G.tor(0.3, 0.05, Math.PI * 1.15)} m={a} p={[0, 0.78, 0.02]} r={[0.5, 0.35, 0.8]} s={[1, 1.15, 0.9]} /><M g={G.tor(0.3, 0.03)} m={a} p={[0, 0.46, 0]} r={[Math.PI / 2, 0, 0]} /></>;
    case 'hoodie': return <>{body}<M g={G.tor(0.17, 0.065)} m={t} p={[0, 1.08, -0.03]} r={[Math.PI / 2 - 0.25, 0, 0]} /><M g={G.rbox(0.28, 0.14, 0.05, 0.02)} m={a} p={[0, 0.63, 0.285]} />{[-1, 1].map((s) => <M key={s} g={G.cyl(0.008, 0.008, 0.16, 6)} m={mat('#ffffff')} p={[s * 0.055, 0.95, 0.235]} r={[-0.2, 0, 0]} />)}</>;
    case 'suit': return <>{body}<M g={G.cone(0.13, 0.36, 3)} m={mat('#fff8ea', 0.8)} p={[0, 0.94, 0.17]} r={[Math.PI - 0.22, 0, 0]} s={[1, 1, 0.5]} /><M g={G.tor(0.15, 0.022, Math.PI * 1.1, 20)} m={brass()} p={[0, 1.03, 0.09]} r={[0.7, 0, Math.PI * 0.95]} s={[1, 1.35, 1]} /><M g={G.sph(0.04, 10)} m={brass()} p={[0, 0.86, 0.275]} /></>;
    default: return <>{body}<M g={G.box(0.05, 0.3, 0.02)} m={a} p={[0, 0.91, 0.235]} r={[-0.24, 0, 0]} />{[-1, 1].map((s) => <M key={s} g={G.box(0.12, 0.07, 0.03)} m={mat('#ffffff', 0.9)} p={[s * 0.07, 1.08, 0.13]} r={[-0.5, 0, s * 0.5]} />)}</>;
  }
}

/** A chunky cartoon person built from shared primitives. `pose` is mutated from outside; nothing here re-renders per frame. */
export function Character({ look, pose, crown, apron, seed = 0, children }: { look: Look; pose: RefObject<Pose>; crown?: boolean; apron?: boolean; seed?: number; children?: ReactNode }) {
  const root = useRef<Group>(null!), head = useRef<Group>(null!);
  const upL = useRef<Mesh>(null!), upR = useRef<Mesh>(null!), foreL = useRef<Mesh>(null!), foreR = useRef<Mesh>(null!), handL = useRef<Mesh>(null!), handR = useRef<Mesh>(null!), legL = useRef<Group>(null!), legR = useRef<Group>(null!);
  const eyes = useRef<Group>(null!), browL = useRef<Mesh>(null!), browR = useRef<Mesh>(null!);
  const smile = useRef<Mesh>(null!), frown = useRef<Mesh>(null!), flat = useRef<Mesh>(null!), open = useRef<Group>(null!), cheeks = useRef<Group>(null!);
  const skin = mat(look.skin, 0.7), dark = mat('#201310', 0.4), lip = mat('#7a1f22', 0.6);
  const s = useMemo(() => ({ brow: 0, cheer: 0, look: 0 }), []);
  const ik = useMemo(() => [-1, 1].map((k) => ({
    k, root: new Vector3(k * 0.235, 1.02, 0), pole: new Vector3(k, -0.35, -0.55), hand: new Vector3(k * 0.31, 0.62, 0.05),
    goal: new Vector3(), elbow: new Vector3(), wrist: new Vector3(),
  })), []);

  useFrame(({ clock }, raw) => {
    const dt = vdt(raw);
    const t = clock.elapsedTime + seed * 1.7;
    const p = pose.current;
    const f = p.face;
    const w = Math.sin(t * 11) * p.walk;
    legL.current.rotation.x = w * 0.7; legR.current.rotation.x = -w * 0.7 + (p.fume > 0.5 ? -0.12 - Math.abs(Math.sin(t * 9)) * 0.18 : 0);
    s.cheer = damp(s.cheer, p.cheer, 12, dt);
    ik.forEach((arm, i) => {
      handTarget(arm.goal, arm.k, p, t, w);
      arm.hand.lerp(arm.goal, 1 - Math.exp(-13 * dt));
      solveIK(arm.root, arm.hand, arm.pole, L1, L2, arm.elbow, arm.wrist);
      placeBone((i ? upR : upL).current, arm.root, arm.elbow);
      placeBone((i ? foreR : foreL).current, arm.elbow, arm.wrist);
      (i ? handR : handL).current.position.copy(arm.wrist);
    });
    s.look = damp(s.look, p.look ?? 0, 5, dt);
    root.current.position.y = Math.abs(Math.sin(t * 11)) * 0.05 * p.walk + Math.abs(Math.sin(t * 9)) * 0.16 * s.cheer;
    root.current.scale.y = 1 + Math.sin(t * 2.2) * 0.008;
    head.current.rotation.set(
      Math.sin(t * 0.8) * 0.03 + (f === 'chew' ? Math.sin(t * 14) * 0.05 : 0) + (f === 'sad' ? 0.2 : 0),
      Math.sin(t * 0.6 + seed) * 0.13 + (f === 'sad' ? Math.sin(t * 13) * 0.22 : 0) + s.look,
      p.tilt * 0.22 * Math.sin(t * 1.7) + Math.sin(t * 1.1) * 0.025,
    );
    // Blink, brows and mouth carry the expression.
    const blink = (t * 0.37) % 1 > 0.965 ? 0.1 : 1;
    eyes.current.scale.y = damp(eyes.current.scale.y, f === 'chew' ? 0.25 : f === 'bliss' ? 0.08 : blink * (f === 'angry' ? 0.78 : f === 'open' ? 1.18 : f === 'spicy' ? 1.3 : 1), 28, dt);
    const brow = f === 'angry' ? 0.5 : f === 'sad' || f === 'spicy' ? -0.45 : f === 'open' || f === 'happy' || f === 'bliss' ? -0.14 : 0;
    s.brow = damp(s.brow, brow, 10, dt);
    browL.current.rotation.z = Math.PI / 2 - s.brow; browR.current.rotation.z = Math.PI / 2 + s.brow;
    browL.current.position.y = browR.current.position.y = 0.135 + (f === 'open' ? 0.03 : 0) - Math.max(0, s.brow) * 0.05;
    smile.current.visible = f === 'happy' || f === 'bliss'; frown.current.visible = f === 'angry' || f === 'sad'; flat.current.visible = f === 'neutral' || f === 'chew';
    open.current.visible = f === 'open' || f === 'spicy';
    const puff = f === 'chew' ? 1.25 + Math.sin(t * 14) * 0.3 : f === 'spicy' ? 1.35 : 1;
    cheeks.current.scale.set(1 + (puff - 1) * 0.1, puff, puff);
  });

  const arm = (up: RefObject<Mesh>, fore: RefObject<Mesh>, hand: RefObject<Mesh>) => (
    <>
      <mesh ref={up} geometry={G.cap(0.068, L1 - 0.05)} material={mat(look.top, 0.85)} castShadow />
      <mesh ref={fore} geometry={G.cap(0.052, L2 - 0.04)} material={skin} />
      <mesh ref={hand} geometry={G.sph(0.072, 12)} material={skin} />
    </>
  );
  const leg = (ref: RefObject<Group>, k: number) => (
    <group ref={ref} position={[k * 0.12, 0.46, 0]}>
      <M g={G.cap(0.085, 0.26)} m={mat(look.outfit === 'saree' ? look.top : look.outfit === 'suit' ? '#3b0c20' : '#4a4f6b', 0.9)} p={[0, -0.18, 0]} cast />
      <M g={G.cap(0.07, 0.09)} m={mat('#5a2c1c', 0.7)} p={[0, -0.4, 0.05]} r={[Math.PI / 2, 0, 0]} />
    </group>
  );
  return (
    <group ref={root}>
      {leg(legL, -1)}{leg(legR, 1)}
      <Baked><Outfit look={look} /></Baked>
      {apron && <><M g={G.rbox(0.4, 0.5, 0.05, 0.02)} m={mat('#fff3d6', 0.9)} p={[0, 0.72, 0.26]} r={[-0.1, 0, 0]} /><M g={G.sph(0.06, 12)} m={mat('#d81b60')} p={[0, 0.8, 0.285]} s={[1, 1, 0.3]} /></>}
      {arm(upL, foreL, handL)}{arm(upR, foreR, handR)}
      <group ref={head} position={[0, 1.42, 0]}>
        <M g={G.sph(0.31, 26)} m={skin} s={[1, 0.98, 0.95]} cast />
        {[-1, 1].map((k) => <M key={k} g={G.sph(0.065, 10)} m={skin} p={[k * 0.3, -0.02, 0]} s={[0.6, 1, 0.8]} />)}
        <group ref={eyes} position={[0, 0.035, 0]}>
          {[-1, 1].map((k) => (
            <group key={k} position={[k * 0.108, 0, 0.262]}>
              <M g={G.sph(0.062, 14)} m={mat('#ffffff', 0.25)} s={[0.88, 1.08, 0.5]} />
              <M g={G.sph(0.034, 12)} m={dark} p={[-k * 0.006, 0, 0.025]} s={[1, 1.1, 0.5]} />
              <M g={G.sph(0.011, 6)} m={mat('#ffffff', 0.2, 0, 0.6)} p={[0.008, 0.016, 0.043]} />
            </group>
          ))}
        </group>
        <mesh ref={browL} geometry={G.cap(0.015, 0.075)} material={mat(look.hair, 0.7)} position={[-0.112, 0.135, 0.272]} />
        <mesh ref={browR} geometry={G.cap(0.015, 0.075)} material={mat(look.hair, 0.7)} position={[0.112, 0.135, 0.272]} />
        <M g={G.sph(0.04, 10)} m={skin} p={[0, -0.035, 0.302]} />
        <group position={[0, -0.125, 0.268]}>
          <mesh ref={smile} geometry={G.tor(0.066, 0.015, Math.PI, 14)} material={lip} rotation={[0.25, 0, Math.PI]} position={[0, 0.03, 0.008]} />
          <mesh ref={frown} geometry={G.tor(0.052, 0.015, Math.PI, 14)} material={lip} rotation={[0.25, 0, 0]} position={[0, -0.03, 0.005]} />
          <mesh ref={flat} geometry={G.cap(0.013, 0.06)} material={lip} rotation={[0, 0, Math.PI / 2]} />
          <group ref={open}>
            <M g={G.sph(0.085, 14)} m={mat('#4a0d12', 0.8)} s={[0.95, 1.05, 0.4]} />
            <M g={G.sph(0.05, 10)} m={mat('#e8607a', 0.6)} p={[0, -0.04, 0.018]} s={[1, 0.6, 0.5]} />
          </group>
        </group>
        <group ref={cheeks}>
          {[-1, 1].map((k) => <M key={k} g={G.sph(0.062, 10)} m={mat('#e0705a', 0.9)} p={[k * 0.185, -0.075, 0.215]} s={[1, 0.8, 0.45]} />)}
        </group>
        {look.moustache && [-1, 1].map((k) => <M key={k} g={G.cap(0.024, crown ? 0.12 : 0.075)} m={mat(look.hair, 0.7)} p={[k * (crown ? 0.075 : 0.05), -0.078, 0.298]} r={[0, 0, Math.PI / 2 - k * (crown ? -0.35 : 0.28)]} />)}
        {look.glasses === 'round' && <>{[-1, 1].map((k) => <M key={k} g={G.tor(0.078, 0.009, Math.PI * 2, 20)} m={dark} p={[k * 0.108, 0.035, 0.305]} />)}<M g={G.box(0.05, 0.012, 0.01)} m={dark} p={[0, 0.045, 0.312]} /></>}
        {look.glasses === 'shades' && <>{[-1, 1].map((k) => <M key={k} g={G.rbox(0.17, 0.115, 0.03, 0.014)} m={mat('#16100f', 0.12, 0.4)} p={[k * 0.105, 0.03, 0.3]} />)}<M g={G.box(0.44, 0.018, 0.02)} m={brass()} p={[0, 0.085, 0.3]} /></>}
        <Baked><Hair look={look} /></Baked>
        {crown && (
          <group position={[0, 0.33, -0.02]} rotation={[-0.1, 0, 0.08]}>
            <M g={G.cyl(0.21, 0.19, 0.1, 24, true)} m={brass()} cast /><M g={G.tor(0.195, 0.02)} m={brass()} p={[0, -0.05, 0]} r={[Math.PI / 2, 0, 0]} />
            {Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return <group key={i} position={[Math.sin(a) * 0.2, 0.1, Math.cos(a) * 0.2]}><M g={G.cone(0.06, 0.15, 6)} m={brass()} /><M g={G.sph(0.028, 8)} m={mat(i % 2 ? '#d81b60' : '#12918c', 0.2)} p={[0, 0.09, 0]} /></group>; })}
          </group>
        )}
      </group>
      {children}
    </group>
  );
}
