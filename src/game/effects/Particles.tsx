import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { onGameEvent } from '../events.ts';
import { BIN, MOUTH, PREP, STATIONS } from '../layout.ts';
import { INGREDIENTS } from '../palette.ts';
import { isFilling, isPani } from '../mechanics/CookingSystem.ts';
import { G, brass, clamp01, smooth, type V3 } from '../kit.tsx';
import { vdt } from '../juice.ts';
import { COINS, PARTICLES, coinPool, fx, pool } from './fx.ts';

const CONFETTI = ['#d81b60', '#ffb300', '#12918c', '#fff3d6', '#7bb342'];

export function Particles() {
  const ref = useRef<InstancedMesh>(null!), coins = useRef<InstancedMesh>(null!);
  const camera = useThree((s) => s.camera);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const hud = useMemo(() => new Vector3(), []);
  const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.06 }), []);

  useEffect(() => onGameEvent((e) => {
    const top: V3 = [PREP.x, PREP.y + 0.14, PREP.z];
    const mouth = MOUTH.toArray() as V3;
    if (e.t === 'crack') fx.burst(top, ['#e8a94f', '#c98030', '#ffd88a'], 16, { speed: 1.1, up: 1.7, size: 0.028 });
    if (e.t === 'add') {
      const i = INGREDIENTS[e.what];
      const [x, y, z] = STATIONS[e.what];
      if (isFilling(e.what) || e.what === 'sev') fx.arc([x, y + 0.24, z], top, i.color, e.what === 'sev' ? 12 : 8, e.what === 'sev' ? 0.018 : 0.042);
      if (e.what === 'chutney') fx.arc([x, y + 0.2, z], top, i.color, 9, 0.026);
      if (isPani(e.what)) setTimeout(() => fx.burst(top, i.color, 12, { speed: 0.55, up: 1.3, size: 0.022, life: 0.5 }), 260);
    }
    if (e.t === 'serve') setTimeout(() => {
      if (e.ok) fx.burst(mouth, e.build.pani ? INGREDIENTS[e.build.pani].color : '#fff', 9, { speed: 0.9, up: 1.1, size: 0.024, life: 0.5 });
      else fx.burst(mouth, ['#e8a94f', '#c98030', '#4db02c'], 18, { speed: 1.4, up: 1.6 });
    }, 330);
    if (e.t === 'orderDone') setTimeout(() => {
      fx.coins(mouth, 4 + Math.floor(e.coins / 6));
      if (e.perfect) fx.burst([0, 2.1, -1.1], CONFETTI, 26, { speed: 1.7, up: 2.9, size: 0.045, life: 1.2, gravity: 5 });
    }, 340);
    if (e.t === 'combo') { for (const x of [-0.9, 0.9]) fx.burst([x, 1.3, -0.6], CONFETTI, 22, { speed: 1, up: 4, size: 0.05, life: 1.5, gravity: 5 }); }
    if (e.t === 'trash') fx.arc([PREP.x, PREP.y, PREP.z], BIN.toArray() as V3, '#e3a048', 8, 0.05);
  }), []);

  useFrame((_, rawDt) => {
    const dt = vdt(rawDt);
    const m = ref.current;
    for (let i = 0; i < PARTICLES; i++) {
      const p = pool[i];
      if (!p.on) continue;
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) { p.on = false; o.scale.setScalar(0); }
      else if (p.kind === 'arc') {
        const e = clamp01(k);
        o.position.set(p.fx + (p.tx - p.fx) * e, p.fy + (p.ty - p.fy) * e + Math.sin(e * Math.PI) * p.h, p.fz + (p.tz - p.fz) * e);
        o.rotation.set(p.t * p.spin, p.t * p.spin, 0); o.scale.setScalar(p.t < 0 ? 0 : p.size);
      } else {
        p.vy -= p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        o.position.set(p.x, p.y, p.z); o.rotation.set(p.t * p.spin, p.t * p.spin * 0.7, p.t * 3);
        o.scale.setScalar(p.size * (1 - k * k));
      }
      o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true;
      if (p.dirty) { m.setColorAt(i, c.set(p.color)); p.dirty = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }
    // Coins pop up, hang, then race to the coin counter in the top-left corner.
    hud.set(-0.78, 0.84, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(2.2).add(camera.position);
    const cm = coins.current;
    for (let i = 0; i < COINS; i++) {
      const p = coinPool[i];
      if (!p.on) continue;
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1 || p.t < 0) { if (k >= 1) p.on = false; o.scale.setScalar(0); }
      else {
        const up = clamp01(k / 0.42), go = smooth(clamp01((k - 0.42) / 0.58));
        const x = p.fx + p.tx * up, y = p.fy + p.ty * (1 - (1 - up) ** 2), z = p.fz + p.tz * up;
        o.position.set(x + (hud.x - x) * go, y + (hud.y - y) * go, z + (hud.z - z) * go);
        o.rotation.set(Math.PI / 2, 0, p.t * p.spin); o.scale.setScalar(1 - go * 0.55);
      }
      o.updateMatrix(); cm.setMatrixAt(i, o.matrix); cm.instanceMatrix.needsUpdate = true;
    }
  });
  const hide = (m: InstancedMesh | null) => {
    if (!m || m.userData.ready) return;
    m.userData.ready = true; o.scale.setScalar(0); o.updateMatrix();
    for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set('#fff')); }
  };
  return (
    <>
      <instancedMesh ref={(m) => { if (m) { ref.current = m; hide(m); } }} args={[G.rbox(1, 0.8, 0.9, 0.25), material, PARTICLES]} frustumCulled={false} />
      <instancedMesh ref={(m) => { if (m) { coins.current = m; hide(m); } }} args={[G.cyl(0.075, 0.075, 0.02, 18), brass(), COINS]} frustumCulled={false} />
    </>
  );
}
