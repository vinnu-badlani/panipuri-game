import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { onGameEvent } from '../events.ts';
import { BIN, PREP, STATIONS } from '../layout.ts';
import { INGREDIENTS } from '../palette.ts';
import { isFilling } from '../mechanics/CookingSystem.ts';
import { G } from '../kit.tsx';
import { vdt } from '../juice.ts';
import { BODIES, bodies, spawn, stepBody } from './physics.ts';

export function Debris() {
  const ref = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.55 }), []);

  useEffect(() => onGameEvent((e) => {
    const top: [number, number, number] = [PREP.x, PREP.y + 0.16, PREP.z];
    if (e.t === 'crack') spawn({ at: top, n: 11, color: ['#e8a94f', '#c98030', '#ffd88a'], size: [0.06, 0.014, 0.045], spread: 0.7, up: 1.6 });
    if (e.t === 'add' && (isFilling(e.what) || e.what === 'sev')) {
      const [x, y, z] = STATIONS[e.what];
      const sev = e.what === 'sev';
      // A few bits always miss.
      spawn({ at: [x, y + 0.25, z], n: sev ? 7 : 4, color: INGREDIENTS[e.what].color, size: sev ? [0.009, 0.055, 0.009] : [0.032, 0.028, 0.032], spread: 0.35, up: 0.7, push: [(PREP.x - x) * 0.5, (PREP.z - z) * 0.5] });
    }
    if (e.t === 'trash') spawn({ at: [PREP.x, PREP.y, PREP.z], n: 14, color: ['#e8a94f', '#c98030', '#f6d365'], size: [0.085, 0.022, 0.065], spread: 0.3, up: 1.5, push: [(BIN.x - PREP.x) * 1.4, (BIN.z - PREP.z) * 1.4] });
    // Tips land on the counter and bounce.
    if (e.t === 'orderDone') setTimeout(() => spawn({ at: [-0.15, 1.75, -0.55], n: Math.min(9, 2 + Math.floor(e.coins / 8)), color: '#ffc933', size: [0.075, 0.016, 0.075], spread: 0.5, up: 0.6, bounce: 0.55, life: 2 }), 360);
  }), []);

  useFrame((_, raw) => {
    const dt = vdt(raw), m = ref.current;
    let moved = false, painted = false;
    for (let i = 0; i < BODIES; i++) {
      const b = bodies[i];
      if (!b.on) continue;
      stepBody(b, dt); moved = true;
      const fade = b.on ? Math.min(1, (b.life - b.t) * 3) : 0;
      o.position.set(b.x, b.y, b.z); o.rotation.set(b.vy === 0 ? 0 : b.rx, b.ry, b.vy === 0 ? 0 : b.rz);
      o.scale.set(b.sx * fade, b.sy * fade, b.sz * fade); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      if (b.dirty) { m.setColorAt(i, c.set(b.color)); b.dirty = false; painted = true; }
    }
    if (moved) m.instanceMatrix.needsUpdate = true;
    if (painted && m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={(m) => {
        if (!m) return;
        ref.current = m;
        if (m.userData.ready) return;
        m.userData.ready = true; o.scale.setScalar(0); o.updateMatrix();
        for (let i = 0; i < BODIES; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set('#fff')); }
      }}
      args={[G.sph(0.5, 8), material, BODIES]} frustumCulled={false} castShadow
    />
  );
}
