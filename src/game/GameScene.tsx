import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { useGame } from '../store/gameStore.ts';
import { live } from './mechanics/GameTimer.ts';
import { STATIONS } from './layout.ts';
import { clamp01, damp, smooth } from './kit.tsx';
import { reducedMotion, view } from './camera.ts';
import type { Ingredient } from './types.ts';
import { Lighting } from './environment/Lighting.tsx';
import { PaniPuriStall } from './environment/PaniPuriStall.tsx';
import { StreetEnvironment } from './environment/StreetEnvironment.tsx';
import { CustomerQueue, MenuCast } from './customers/CustomerQueue.tsx';
import { PuriStation } from './objects/PuriStation.tsx';
import { Particles } from './effects/Particles.tsx';
import { Debris } from './effects/Debris.tsx';
import { Atmosphere } from './effects/Atmosphere.tsx';
import { Crowd } from './customers/Crowd.tsx';
import { VendorHands } from './vendor/VendorHands.tsx';
import { juice } from './juice.ts';
import { onGameEvent } from './events.ts';
import { useEffect, useMemo } from 'react';
import type { TierConfig } from './quality.ts';

function CameraRig() {
  const { camera, size } = useThree();
  const look = useMemo(() => new Vector3(), []);
  const calm = useMemo(reducedMotion, []);
  const s = useMemo(() => ({ t: 0, lean: 0 }), []);
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const cam = camera as PerspectiveCamera;
    const inGame = useGame.getState().phase !== 'menu';
    s.t = clamp01(s.t + (inGame ? dt : -dt) / (calm ? 0.01 : 1.35));
    const k = (view.k = smooth(s.t));
    const aspect = size.width / size.height;
    const tall = clamp01((1.25 - aspect) / 0.75);
    const t = clock.elapsedTime;

    // Orbit round the cart in cylindrical coordinates so the move swings, never cuts through the stall.
    const sway = calm ? 0 : Math.sin(t * 0.22) * 0.16;
    const angle = MathUtils.lerp(Math.PI - 0.34 + sway, 0, k);
    const radius = MathUtils.lerp(6.1 + tall * 1.5, 4.75, k);
    const height = MathUtils.lerp(2.15, 2.72 + tall * 0.2, k);
    cam.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
    look.set(0, MathUtils.lerp(1.62, 1.22, k), MathUtils.lerp(0, -0.55, k));
    if (inGame && !calm) { cam.position.x += Math.sin(t * 0.5) * 0.035; cam.position.y += Math.sin(t * 0.7) * 0.015; }
    live.shake = damp(live.shake, 0, 7, dt);
    if (!calm && live.shake > 0.01) { cam.position.x += Math.sin(t * 71) * live.shake * 0.07; cam.position.y += Math.cos(t * 83) * live.shake * 0.06; }
    // Smooth follow: lean toward whichever side of the counter is being worked.
    s.lean = damp(s.lean, inGame && !calm ? juice.leanX : 0, 5, dt);
    juice.leanX = damp(juice.leanX, 0, 1.6, dt);
    juice.punch = damp(juice.punch, 0, 7, dt);
    cam.position.x += s.lean * 0.09; look.x += s.lean * 0.13;
    cam.lookAt(look);

    // Keep the full counter in frame on narrow phones, and centre the action between the HUD and the buttons.
    const halfWidth = MathUtils.lerp(1.72, 1.24, k);
    const dist = MathUtils.lerp(radius, radius - 0.35, k);
    const fov = MathUtils.radToDeg(2 * Math.atan(Math.max(Math.tan(MathUtils.degToRad(19)), halfWidth / dist / aspect)));
    const shift = MathUtils.lerp(size.height * (tall * 0.02), size.height * (-0.055 + (1 - tall) * 0.12), k);
    cam.fov = fov * (1 - (calm ? 0 : juice.punch * 0.035));
    // Wide menus keep the logo and buttons on the left, so the stall sits right of centre.
    // Sideways phones do the same during play to clear the order slip.
    const short = size.height <= 520 && aspect > 1;
    const side = MathUtils.lerp(size.width >= 820 ? -size.width * 0.17 : 0, short ? -size.width * 0.13 : 0, k);
    cam.setViewOffset(size.width, size.height, side, shift, size.width, size.height);
    cam.updateProjectionMatrix();
  }, -1);
  return null;
}

/** Turns game moments into hit stop, flashes, camera punches and leans. */
function Feel() {
  useEffect(() => onGameEvent((e) => {
    const flash = (amount: number, color: [number, number, number]) => { if (!reducedMotion()) { juice.flash = amount; juice.flashColor = color; } };
    if (e.t === 'crack') { juice.stop = 0.055; juice.punch = 0.5; }
    if (e.t === 'add') juice.leanX = STATIONS[e.what][0];
    if (e.t === 'serve' && !e.ok) setTimeout(() => { juice.stop = 0.09; flash(0.5, [1, 0.08, 0.05]); }, 320);
    if (e.t === 'orderDone') setTimeout(() => { juice.stop = 0.07; juice.punch = e.perfect ? 1 : 0.5; if (e.perfect) flash(0.3, [1, 0.75, 0.3]); }, 340);
    if (e.t === 'combo' && e.n >= 5) setTimeout(() => flash(0.55, [1, 0.45, 0.8]), 420);
    if (e.t === 'leave') flash(0.4, [1, 0.1, 0.05]);
  }), []);
  return null;
}

/** Runs the rules. Rendering and rules share a frame but nothing else. */
function Loop() {
  useFrame((_, dt) => useGame.getState().tick(Math.min(dt, 0.25)));
  return null;
}

/** Generous invisible targets over the bowls and jars. */
function TapTargets() {
  const tap = (f: () => void) => (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); f(); };
  const g = useGame.getState;
  return (
    <group>
      {(Object.keys(STATIONS) as Ingredient[]).map((i) => {
        const [x, y, z] = STATIONS[i];
        const h = i === 'teekha' || i === 'meetha' || i === 'hing' ? 0.46 : 0.26;
        return <mesh key={i} position={[x, y + h / 2, z]} visible={false} onPointerDown={tap(() => g().add(i))}><boxGeometry args={[0.36, h, 0.32]} /></mesh>;
      })}
      <mesh position={[0, 1.22, -0.12]} visible={false} onPointerDown={tap(() => g().pickPuri())}><boxGeometry args={[0.86, 0.45, 0.62]} /></mesh>
    </group>
  );
}

export function GameScene({ cfg }: { cfg: TierConfig }) {
  return (
    <>
      <Loop />
      <CameraRig />
      <Lighting shadow={cfg.shadow} />
      <StreetEnvironment />
      <PaniPuriStall />
      <MenuCast />
      <CustomerQueue />
      <PuriStation />
      <TapTargets />
      <Particles />
      <Debris />
      <VendorHands />
      <Crowd count={cfg.crowd} />
      <Atmosphere />
      <Feel />
    </>
  );
}
