import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleGeometry, Color, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry } from 'three';
import { useGame } from '../../store/gameStore.ts';
import { vdt } from '../juice.ts';

const TOPS = ['#e23d6d', '#1c8c8c', '#f08a24', '#3f63c9', '#7bb342', '#f2c230', '#c23b2e', '#fff3d6'];
const SKINS = ['#8d5524', '#a8693a', '#c68642', '#d99a5e'];
/** Walking lanes: both pavements and the far side of the road. */
const LANES = [-7.9, -8.6, -6.9, 6.3, 7.0];

interface Walker { x: number; lane: number; dir: number; speed: number; phase: number; wait: number; size: number }

/**
 * The bazaar crowd. Each passer-by strolls, sometimes stops to window-shop, gives way to slower
 * walkers, and the street gets busier as your combo grows. Five draw calls however many there are.
 */
export function Crowd({ count }: { count: number }) {
  const body = useRef<InstancedMesh>(null!), head = useRef<InstancedMesh>(null!), hair = useRef<InstancedMesh>(null!), legs = useRef<InstancedMesh>(null!), arms = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const walkers = useMemo<Walker[]>(() => Array.from({ length: count }, (_, i) => {
    const lane = i % LANES.length;
    return { x: ((i * 0.618) % 1) * 22 - 11, lane, dir: lane % 2 ? 1 : -1, speed: 0.55 + ((i * 0.37) % 1) * 0.6, phase: i * 2.1, wait: 0, size: 0.9 + ((i * 0.53) % 1) * 0.2 };
  }), [count]);
  const geo = useMemo(() => ({ body: new CapsuleGeometry(0.21, 0.4, 3, 10), head: new SphereGeometry(0.19, 12, 9), hair: new SphereGeometry(0.2, 12, 7, 0, Math.PI * 2, 0, 1.5), limb: new CapsuleGeometry(0.065, 0.36, 2, 6) }), []);
  const mats = useMemo(() => [0, 1].map(() => new MeshStandardMaterial({ roughness: 0.85 })), []);

  useLayoutEffect(() => {
    const c = new Color();
    walkers.forEach((_, i) => {
      body.current.setColorAt(i, c.set(TOPS[(i * 5) % TOPS.length]));
      head.current.setColorAt(i, c.set(SKINS[(i * 3) % SKINS.length]));
      hair.current.setColorAt(i, c.set(i % 7 === 3 ? '#d81b60' : '#1d1412'));
      for (const k of [0, 1]) { legs.current.setColorAt(i * 2 + k, c.set('#4a4f6b')); arms.current.setColorAt(i * 2 + k, c.set(SKINS[(i * 3) % SKINS.length])); }
    });
  }, [walkers]);

  useFrame(({ clock }, raw) => {
    const dt = vdt(raw), t = clock.elapsedTime;
    const bustle = 1 + Math.min(0.6, useGame.getState().combo * 0.06);
    const put = (m: InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, swing: number, pivot: number, s: number) => {
      // Limbs swing from the joint `pivot` above their centre.
      o.position.set(x + Math.sin(yaw) * Math.sin(swing) * pivot * s, (y + pivot - Math.cos(swing) * pivot) * s, z);
      o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.set(swing, yaw, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    };
    walkers.forEach((w, i) => {
      if (w.wait > 0) w.wait -= dt;
      else {
        const ahead = walkers.some((q) => q !== w && q.lane === w.lane && (q.x - w.x) * w.dir > 0 && (q.x - w.x) * w.dir < 0.7);
        w.x += w.dir * w.speed * bustle * (ahead ? 0.35 : 1) * dt;
        w.phase += dt * w.speed * bustle * 6.5;
        if (Math.random() < dt * 0.04) w.wait = 1 + Math.random() * 3;
      }
      if (w.x * w.dir > 11.5) w.x = -11.5 * w.dir;
      const walking = w.wait <= 0;
      const z = LANES[w.lane], yaw = walking ? (w.dir * Math.PI) / 2 : w.lane < 3 ? Math.PI : 0;
      const bob = walking ? Math.abs(Math.sin(w.phase)) * 0.045 : Math.sin(t * 2 + i) * 0.006;
      const sw = walking ? Math.sin(w.phase) * 0.55 : 0, s = w.size;
      put(body.current, i, w.x, 0.86 + bob, z, yaw, 0, 0, s);
      put(head.current, i, w.x, 1.45 + bob, z, yaw, 0, 0, s);
      put(hair.current, i, w.x, 1.47 + bob, z - 0.01, yaw, 0, 0, s);
      for (const k of [-1, 1]) {
        const j = i * 2 + (k > 0 ? 1 : 0), ox = Math.cos(yaw) * k, oz = -Math.sin(yaw) * k;
        put(legs.current, j, w.x + ox * 0.11, 0.25, z + oz * 0.11, yaw, sw * k, 0.24, s);
        put(arms.current, j, w.x + ox * 0.27, 0.8 + bob, z + oz * 0.27, yaw, -sw * k, 0.22, s);
      }
    });
    for (const m of [body, head, hair, legs, arms]) m.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group key={count}>
      <instancedMesh ref={body} args={[geo.body, mats[0], count]} frustumCulled={false} />
      <instancedMesh ref={head} args={[geo.head, mats[1], count]} frustumCulled={false} />
      <instancedMesh ref={hair} args={[geo.hair, mats[1], count]} frustumCulled={false} />
      <instancedMesh ref={legs} args={[geo.limb, mats[0], count * 2]} frustumCulled={false} />
      <instancedMesh ref={arms} args={[geo.limb, mats[1], count * 2]} frustumCulled={false} />
    </group>
  );
}
