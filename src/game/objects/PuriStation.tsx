import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Mesh, MeshStandardMaterial, Plane, Raycaster, Vector2, Vector3, type Group } from 'three';
import { useGame } from '../../store/gameStore.ts';
import { onGameEvent } from '../events.ts';
import type { Pani, PuriBuild } from '../types.ts';
import { canServe } from '../mechanics/CookingSystem.ts';
import { MOUTH, PREP, STATIONS, TRAY } from '../layout.ts';
import { INGREDIENTS } from '../palette.ts';
import { G, M, clamp01, damp, easeOutBack, mat, smooth, steel } from '../kit.tsx';
import { PuriModel } from './Puri.tsx';
import { vdt } from '../juice.ts';

/** The puri in hand: lifts from the tray, floats over the board, and can be tapped or dragged to the customer. */
function HeldPuri() {
  const build = useGame((s) => s.build);
  const g = useRef<Group>(null!), ring = useRef<Mesh>(null!);
  const { camera, gl } = useThree();
  const a = useRef({ id: 0, t: 1, punch: 0, stretch: 0, last: new Vector3(), drag: null as null | { x: number; y: number; to: Vector3 } }).current;
  if (build.id !== a.id) { a.id = build.id; a.t = 0; a.drag = null; }

  useEffect(() => onGameEvent((e) => {
    if (e.t === 'crack' || e.t === 'add') a.punch = 1;
    if (e.t === 'deny') a.punch = -1;
  }), [a]);

  useFrame(({ clock }, raw) => {
    const o = g.current;
    if (build.stage === 'empty') return;
    const dt = vdt(raw);
    a.t += dt;
    a.punch = damp(a.punch, 0, 9, dt);
    const k = clamp01(a.t / 0.26), e = smooth(k);
    const bob = Math.sin(clock.elapsedTime * 3) * 0.018;
    if (a.drag) o.position.lerp(a.drag.to, 1 - Math.exp(-22 * dt));
    else if (k < 1) o.position.set(TRAY.x + (PREP.x - TRAY.x) * e, TRAY.y + 0.25 + (PREP.y - TRAY.y - 0.25) * e + Math.sin(k * Math.PI) * 0.35, TRAY.z + (PREP.z - TRAY.z) * e);
    else { o.position.x = damp(o.position.x, PREP.x + (a.punch < 0 ? Math.sin(clock.elapsedTime * 45) * 0.05 * -a.punch : 0), 18, dt); o.position.y = damp(o.position.y, PREP.y + bob, 14, dt); o.position.z = damp(o.position.z, PREP.z, 14, dt); }
    const p = Math.max(0, a.punch);
    const pop = k < 1 ? 0.55 + 0.45 * easeOutBack(k) : 1;
    // The shell gives a little as it is dragged about.
    a.stretch = damp(a.stretch, Math.min(0.22, o.position.distanceTo(a.last) / Math.max(dt, 0.004) * 0.05), 12, dt);
    a.last.copy(o.position);
    const q = a.drag ? a.stretch : 0;
    o.scale.set(pop * (1 + p * 0.22 - q * 0.5), pop * (1 - p * 0.2 + q), pop * (1 + p * 0.22 - q * 0.5));
    o.rotation.y = build.stage === 'whole' ? clock.elapsedTime * 0.9 : damp(o.rotation.y % (Math.PI * 2), 0, 8, dt);
    o.rotation.x = 0.16;
    if (ring.current) { ring.current.rotation.z = clock.elapsedTime; ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 7) * 0.05); }
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!canServe(build)) { useGame.getState().action(); return; }
    const plane = new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()), PREP);
    const ray = new Raycaster(), ndc = new Vector2();
    const start = { x: e.clientX, y: e.clientY };
    a.drag = { ...start, to: PREP.clone() };
    const move = (ev: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (a.drag) ray.ray.intersectPlane(plane, a.drag.to);
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      const dy = start.y - ev.clientY, moved = Math.hypot(ev.clientX - start.x, dy);
      a.drag = null;
      // A tap serves, and so does a drag up toward the customer. Any other drag drops it back.
      if (ev.type === 'pointerup' && (moved < 12 || dy > 45)) useGame.getState().serve();
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };

  if (build.stage === 'empty') return <group ref={g} />;
  const ready = canServe(build);
  return (
    <group ref={g} position={TRAY} onPointerDown={down}>
      <group scale={1.28}><PuriModel build={build} /></group>
      <mesh visible={false}><sphereGeometry args={[0.33, 8, 6]} /></mesh>
      {ready && <mesh ref={ring} geometry={G.tor(0.29, 0.012, Math.PI * 1.75, 36)} material={mat('#ffe27a', 0.4, 0, 1.3)} rotation={[Math.PI / 2, 0, 0]} />}
    </group>
  );
}

/** Steel ladle that swings over and pours the chosen pani. */
function PourLadle() {
  const g = useRef<Group>(null!), stream = useRef<Mesh>(null!), pool = useRef<Mesh>(null!);
  const a = useRef({ t: 9, kind: 'teekha' as Pani }).current;
  const liquid = useMemo(() => new MeshStandardMaterial({ roughness: 0.08, transparent: true, opacity: 0.92, emissiveIntensity: 0.3 }), []);
  useEffect(() => onGameEvent((e) => {
    if (e.t === 'add' && (e.what === 'teekha' || e.what === 'meetha' || e.what === 'hing')) {
      a.t = 0; a.kind = e.what; liquid.color.set(INGREDIENTS[e.what].color); liquid.emissive.set(INGREDIENTS[e.what].color);
    }
  }), [a, liquid]);
  useFrame((_, dt) => {
    a.t += dt;
    const o = g.current;
    o.visible = a.t < 0.72;
    if (!o.visible) return;
    const [sx, , sz] = STATIONS[a.kind];
    const side = Math.sign(sx);
    const go = smooth(clamp01(a.t / 0.17)), back = smooth(clamp01((a.t - 0.52) / 0.2));
    const k = go * (1 - back);
    const px = PREP.x + side * 0.17, py = PREP.y + 0.5, pz = PREP.z - 0.02;
    o.position.set(sx + (px - sx) * k, 1.45 + (py - 1.45) * k, sz + (pz - sz) * k);
    o.rotation.z = side * 1.0 * clamp01((a.t - 0.13) / 0.12) * (1 - back);
    const flow = clamp01((a.t - 0.17) / 0.08), stop = clamp01((a.t - 0.46) / 0.08);
    const s = stream.current;
    s.visible = flow > 0 && stop < 1;
    const top = py - 0.06 - stop * 0.36, bottom = py - 0.06 - flow * 0.38;
    s.position.set(PREP.x + side * 0.03, (top + bottom) / 2, pz); s.scale.set(1, Math.max(0.01, top - bottom), 1);
    pool.current.visible = a.t < 0.45;
  });
  return (
    <>
      <group ref={g} visible={false}>
        <M g={G.dome(0.1, Math.PI / 2)} m={steel()} r={[Math.PI, 0, 0]} />
        <mesh ref={pool} geometry={G.cyl(0.092, 0.092, 0.012, 18)} material={liquid} position={[0, -0.008, 0]} />
        <M g={G.cyl(0.011, 0.011, 0.5, 8)} m={steel()} p={[0, 0.2, -0.14]} r={[-0.45, 0, 0]} />
      </group>
      <mesh ref={stream} geometry={G.cyl(0.02, 0.028, 1, 10)} material={liquid} visible={false} />
    </>
  );
}

interface Flight { key: number; build: PuriBuild; ok: boolean }
function FlyingPuri({ f, done }: { f: Flight; done: () => void }) {
  const g = useRef<Group>(null!); const t = useRef(0);
  useFrame((_, dt) => {
    t.current += vdt(dt);
    const k = clamp01(t.current / 0.34), e = k * k * (2 - k);
    g.current.position.set(PREP.x + (MOUTH.x - PREP.x) * e, PREP.y + (MOUTH.y - PREP.y) * e + Math.sin(k * Math.PI) * 0.42, PREP.z + (MOUTH.z - PREP.z) * e);
    g.current.scale.setScalar(1.28 - k * 0.5); g.current.rotation.z = Math.sin(k * Math.PI) * 0.3;
    if (k >= 1) done();
  });
  return <group ref={g} position={PREP}><PuriModel build={f.build} /></group>;
}

export function PuriStation() {
  const [flights, setFlights] = useState<Flight[]>([]);
  useEffect(() => onGameEvent((e) => { if (e.t === 'serve') setFlights((l) => [...l, { key: e.build.id, build: e.build, ok: e.ok }]); }), []);
  return (
    <>
      <HeldPuri />
      <PourLadle />
      {flights.map((f) => <FlyingPuri key={f.key} f={f} done={() => setFlights((l) => l.filter((x) => x.key !== f.key))} />)}
    </>
  );
}
