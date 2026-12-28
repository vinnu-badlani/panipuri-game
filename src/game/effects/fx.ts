import type { V3 } from '../kit.tsx';

/** Plain-object particle pools. Rendering lives in Particles.tsx. */
export interface Particle {
  on: boolean; kind: 'fall' | 'arc' | 'fly';
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  fx: number; fy: number; fz: number; tx: number; ty: number; tz: number;
  h: number; t: number; life: number; size: number; gravity: number; spin: number; color: string; dirty: boolean;
}
export const PARTICLES = 220, COINS = 36;
const make = (n: number): Particle[] => Array.from({ length: n }, () => ({
  on: false, kind: 'fall', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 0, fy: 0, fz: 0, tx: 0, ty: 0, tz: 0,
  h: 0, t: 0, life: 1, size: 0.05, gravity: 0, spin: 0, color: '#fff', dirty: false,
}));
export const pool = make(PARTICLES);
export const coinPool = make(COINS);
let cursor = 0, coinCursor = 0;
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

export const fx = {
  burst(p: V3, color: string | string[], n: number, o: { speed?: number; up?: number; life?: number; size?: number; gravity?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const q = pool[(cursor = (cursor + 1) % PARTICLES)];
      const s = o.speed ?? 1.4;
      Object.assign(q, {
        on: true, kind: 'fall', x: p[0], y: p[1], z: p[2], vx: rnd(s), vy: (o.up ?? 1.8) * (0.6 + Math.random() * 0.7), vz: rnd(s),
        t: 0, life: (o.life ?? 0.8) * (0.7 + Math.random() * 0.6), size: (o.size ?? 0.035) * (0.6 + Math.random() * 0.8),
        gravity: o.gravity ?? 6, spin: rnd(12), color: Array.isArray(color) ? color[i % color.length] : color, dirty: true,
      });
    }
  },
  /** Pieces hop from one point to another, staggered. */
  arc(from: V3, to: V3, color: string, n: number, size = 0.035) {
    for (let i = 0; i < n; i++) {
      const q = pool[(cursor = (cursor + 1) % PARTICLES)];
      Object.assign(q, {
        on: true, kind: 'arc', fx: from[0] + rnd(0.07), fy: from[1], fz: from[2] + rnd(0.07), tx: to[0] + rnd(0.03), ty: to[1], tz: to[2] + rnd(0.03),
        x: 0, y: -9, z: 0, h: 0.42 + Math.random() * 0.15, t: -i * 0.028, life: 0.3, size: size * (0.8 + Math.random() * 0.4), spin: rnd(14), color, dirty: true,
      });
    }
  },
  coins(from: V3, n: number) {
    for (let i = 0; i < Math.min(n, 14); i++) {
      const q = coinPool[(coinCursor = (coinCursor + 1) % COINS)];
      Object.assign(q, { on: true, kind: 'fly', fx: from[0] + rnd(0.1), fy: from[1], fz: from[2], tx: rnd(0.55), ty: 0.45 + Math.random() * 0.4, tz: rnd(0.2) + 0.35, t: -i * 0.035, life: 0.85, size: 1, spin: 9 + Math.random() * 8, dirty: true });
    }
  },
};
