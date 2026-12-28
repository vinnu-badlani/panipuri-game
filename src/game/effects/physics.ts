/** A small rigid-body solver for crumbs, spilt toppings, tip coins and binned puris. */
export interface Body {
  on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  rx: number; ry: number; rz: number; wx: number; wy: number; wz: number;
  r: number; t: number; life: number; bounce: number;
  /** Visual size on each axis. */
  sx: number; sy: number; sz: number; color: string; dirty: boolean;
}
export const BODIES = 160;
export const bodies: Body[] = Array.from({ length: BODIES }, () => ({
  on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0,
  r: 0.02, t: 0, life: 1, bounce: 0.4, sx: 1, sy: 1, sz: 1, color: '#fff', dirty: false,
}));
let cursor = 0;
const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;

export interface Spawn { at: [number, number, number]; n: number; color: string | string[]; size: [number, number, number]; spread?: number; up?: number; push?: [number, number]; life?: number; bounce?: number }
export function spawn({ at, n, color, size, spread = 0.6, up = 1.4, push = [0, 0], life = 2.6, bounce = 0.38 }: Spawn) {
  for (let i = 0; i < n; i++) {
    const b = bodies[(cursor = (cursor + 1) % BODIES)];
    const k = 0.7 + Math.random() * 0.6;
    Object.assign(b, {
      on: true, x: at[0] + rnd(0.04), y: at[1] + rnd(0.02), z: at[2] + rnd(0.04), vx: push[0] + rnd(spread), vy: up * (0.5 + Math.random()), vz: push[1] + rnd(spread),
      rx: rnd(3), ry: rnd(3), rz: rnd(3), wx: rnd(14), wy: rnd(14), wz: rnd(14), r: Math.min(...size) * k * 0.5,
      t: 0, life: life * (0.75 + Math.random() * 0.5), bounce, sx: size[0] * k, sy: size[1] * k, sz: size[2] * k,
      color: Array.isArray(color) ? color[i % color.length] : color, dirty: true,
    });
  }
}

/** What a body can land on: the steel counter or the street. */
export const floorAt = (x: number, z: number) => (Math.abs(x) < 1.43 && Math.abs(z) < 0.79 ? 1.0 : 0);

export function stepBody(b: Body, dt: number) {
  const prevY = b.y;
  b.t += dt; b.vy -= 7.5 * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt;
  // Only land on the counter when coming from above it, so things can fall past its edge.
  let floor = floorAt(b.x, b.z);
  if (prevY < floor) floor = 0;
  if (b.y - b.r < floor) {
    b.y = floor + b.r;
    if (b.vy < 0) b.vy = -b.vy * b.bounce;
    if (b.vy < 0.25) b.vy = 0;
    const grip = Math.exp(-7 * dt);
    b.vx *= grip; b.vz *= grip; b.wx *= grip; b.wy *= grip; b.wz *= grip;
  }
  if (b.t >= b.life) b.on = false;
}
