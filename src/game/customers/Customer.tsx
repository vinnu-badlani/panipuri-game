import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Group, type Mesh } from 'three';
import type { Customer as CustomerData } from '../types.ts';
import { emit, onGameEvent } from '../events.ts';
import { juice, vdt } from '../juice.ts';
import { QUEUE } from '../layout.ts';
import { live } from '../mechanics/GameTimer.ts';
import { G, Blob, damp, mat } from '../kit.tsx';
import { fx } from '../effects/fx.ts';
import { moodFor } from './CustomerAI.ts';
import { Character, idlePose, type Face, type Gesture } from './Character.tsx';

/** One person in the queue: walks in, waits, reacts and walks off. */
export function Customer({ data, slot }: { data: CustomerData; slot: number }) {
  const g = useRef<Group>(null!);
  const bar = useRef<Group>(null!), fill = useRef<Mesh>(null!);
  const pose = useRef(idlePose());
  const camera = useThree((s) => s.camera);
  const head = useMemo(() => new Vector3(), []);
  const a = useRef({ now: 0, open: 0, chew: 0, sad: 0, puff: 0, left: 0, pani: '' as string, after: 0, act: 'none' as Gesture, actUntil: 0, nextAct: 1.5, look: 0, step: 0 }).current;

  useEffect(() => onGameEvent((e) => {
    if (e.t === 'serve' && e.customerId === data.id) {
      a.open = a.now + 0.42;
      if (e.ok) { a.chew = a.now + 1.05; a.pani = e.build.pani ?? ''; a.after = a.now + 2.2; } else a.sad = a.now + 1.3;
    }
  }), [data.id, a]);

  useFrame((_, raw) => {
    const dt = vdt(raw);
    a.now += dt;
    const o = g.current;
    const waiting = data.state === 'waiting';
    const p = live.patience.get(data.id) ?? 1;
    if (!waiting) a.left += dt;
    const hold = data.state === 'happyLeave' ? 0.75 : 0.45;
    const [tx, tz] = waiting ? QUEUE[Math.min(slot, QUEUE.length - 1)] : a.left < hold ? [o.position.x, o.position.z] : [data.state === 'happyLeave' ? 7 : -7, -2.6];
    const dx = tx - o.position.x, dz = tz - o.position.z;
    const dist = Math.hypot(dx, dz);
    const speed = data.state === 'angryLeave' ? 4.6 : 4.4;
    const move = Math.min(dist, speed * dt * (dist < 0.7 ? 0.35 + dist : 1));
    if (dist > 0.01) { o.position.x += (dx / dist) * move; o.position.z += (dz / dist) * move; }
    const walking = dist > 0.12;
    o.rotation.y = damp(o.rotation.y, walking ? Math.atan2(dx, dz) * 0.75 : Math.atan2(-o.position.x * 0.5, 4), 10, dt);

    const mood = moodFor(p);
    let face: Face = mood;
    if (data.state === 'happyLeave') face = a.left < hold ? 'chew' : 'happy';
    if (data.state === 'angryLeave') face = 'angry';
    if (a.now < a.sad) face = 'sad';
    if (a.now < a.chew) face = 'chew';
    if (a.now < a.open) face = 'open';
    // Teekha burns, meetha and hing melt: they react to what they were actually given.
    let gesture: Gesture = 'none';
    if (a.now < a.chew && a.now >= a.open - 0.2) gesture = 'eat';
    else if (a.now < a.after && a.now >= a.chew) {
      if (a.pani === 'teekha') { face = 'spicy'; gesture = 'fan'; } else { face = 'bliss'; gesture = 'belly'; }
    } else if (waiting && !walking) {
      // Idle behaviour: each type has its own habits, and patience changes them.
      if (a.now > a.nextAct) {
        const habits: Gesture[] = data.type === 'impatient' ? ['watch', 'watch', 'call'] : data.type === 'confused' ? ['think', 'think', 'point'] : data.type === 'foodie' ? ['rub', 'belly', 'point'] : data.type === 'vip' ? ['watch', 'point', 'none'] : data.type === 'funny' ? ['belly', 'call', 'rub'] : ['rub', 'point', 'none'];
        a.act = mood === 'angry' ? (Math.random() < 0.5 ? 'watch' : 'call') : habits[Math.floor(Math.random() * habits.length)];
        a.actUntil = a.now + 1.1 + Math.random();
        a.nextAct = a.actUntil + 0.8 + Math.random() * (mood === 'happy' ? 3 : 1);
        // Sometimes they glance at whoever is next to them, or up at the menu.
        a.look = Math.random() < 0.35 ? (Math.random() < 0.5 ? -0.75 : 0.75) : 0;
      }
      if (a.now < a.actUntil) gesture = a.act; else a.look = 0;
    }
    const q = pose.current;
    q.face = face;
    q.gesture = gesture;
    q.look = waiting ? a.look : 0;
    if (walking && (a.step -= dt) < 0) { a.step = 0.29; emit({ t: 'step', x: o.position.x, z: o.position.z }); }
    // A little squash as they land each hop of joy.
    const sq = q.cheer ? Math.abs(Math.sin((a.now + data.id * 1.7) * 9)) * 0.07 - 0.035 : 0;
    const base = 1.13 * data.look.scale;
    o.scale.set(base * (1 - sq * 0.6), base * (1 + sq), base * (1 - sq * 0.6));
    if (slot === 0 && waiting) {
      head.set(o.position.x, 2.05, o.position.z).project(camera);
      juice.anchor.x = head.x * 0.5 + 0.5; juice.anchor.y = 0.5 - head.y * 0.5;
    }
    q.walk = damp(q.walk, walking ? 1 : 0, 12, dt);
    q.cheer = data.state === 'happyLeave' && a.left > 0.35 ? 1 : 0;
    q.fume = (waiting && mood === 'angry') || data.state === 'angryLeave' ? 1 : 0;
    q.tilt = data.type === 'confused' && waiting ? 1 : 0;

    if (q.fume && (a.puff -= dt) < 0) {
      a.puff = 0.3;
      fx.burst([o.position.x, 1.95, o.position.z], '#fff4ea', 2, { speed: 0.5, up: 1.1, life: 0.6, size: 0.06, gravity: -0.5 });
    }
    const showBar = waiting && slot > 0;
    bar.current.visible = showBar;
    if (showBar) {
      fill.current.scale.x = Math.max(0.01, p); fill.current.position.x = -(1 - p) * 0.26;
      fill.current.material = mat(p > 0.55 ? '#52c234' : p > 0.27 ? '#ffb300' : '#e53935', 0.6, 0, 0.6);
      bar.current.rotation.y = -o.rotation.y;
    }
  });
  return (
    <group ref={g} position={[data.id % 2 ? 6 : -6, 0, -2.9]} scale={1.13 * data.look.scale}>
      <Blob p={[0, 0.03, 0]} s={[1.05, 0.85]} />
      <Character look={data.look} pose={pose} seed={data.id} />
      <group ref={bar} position={[0, 1.9, 0]} visible={false}>
        <mesh geometry={G.rbox(0.58, 0.1, 0.03, 0.014)} material={mat('#3b0c20')} />
        <mesh ref={fill} geometry={G.box(0.52, 0.055, 0.02)} material={mat('#52c234')} position={[0, 0, 0.014]} />
      </group>
    </group>
  );
}
