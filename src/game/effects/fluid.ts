import { BufferGeometry, BufferAttribute } from 'three';

/**
 * A height-field wave simulation on a round surface: the pani in each jar and in the puri.
 * Poke it and ripples travel out, hit the wall and come back.
 */
export class Fluid {
  readonly geometry = new BufferGeometry();
  private h: Float32Array;
  private v: Float32Array;
  private pos: BufferAttribute;
  private energy = 1;
  private acc = 0;
  readonly radius: number;
  private rings: number;
  private segs: number;

  constructor(radius: number, rings = 7, segs = 24) {
    this.radius = radius; this.rings = rings; this.segs = segs;
    const n = 1 + rings * segs;
    this.h = new Float32Array(n); this.v = new Float32Array(n);
    const p = new Float32Array(n * 3), idx: number[] = [];
    for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) {
      const i = this.at(r, s), a = (s / segs) * Math.PI * 2, d = (r / rings) * radius;
      p[i * 3] = Math.cos(a) * d; p[i * 3 + 2] = Math.sin(a) * d;
      const nx = this.at(r, s + 1);
      if (r === 1) idx.push(0, nx, i);
      else { const q = this.at(r - 1, s), qn = this.at(r - 1, s + 1); idx.push(q, qn, i, qn, nx, i); }
    }
    this.pos = new BufferAttribute(p, 3);
    this.geometry.setAttribute('position', this.pos);
    this.geometry.setIndex(idx);
    this.geometry.computeVertexNormals();
  }

  private at(r: number, s: number) { return r === 0 ? 0 : 1 + (r - 1) * this.segs + ((s + this.segs) % this.segs); }

  /** Push the surface at (x, z) in local units; negative amounts dent it. */
  poke(x: number, z: number, amount: number) {
    const r = Math.min(this.rings - 1, Math.round((Math.hypot(x, z) / this.radius) * this.rings));
    const s = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * this.segs);
    this.v[this.at(r, s)] += amount;
    if (r > 0) { this.v[this.at(r, s + 1)] += amount * 0.5; this.v[this.at(r, s - 1)] += amount * 0.5; }
    this.energy = 1;
  }

  step(dt: number) {
    if (this.energy < 0.00002) return;
    this.acc = Math.min(this.acc + dt, 0.05);
    let moved = false;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60; moved = true;
      const { h, v, rings, segs } = this;
      let centre = 0;
      for (let s = 0; s < segs; s++) centre += h[this.at(1, s)];
      v[0] += (centre / segs - h[0]) * 0.2;
      for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) {
        const i = this.at(r, s);
        const avg = (h[this.at(r - 1, s)] + h[this.at(Math.min(rings, r + 1), s)] + h[this.at(r, s - 1)] + h[this.at(r, s + 1)]) / 4;
        v[i] += (avg - h[i]) * 0.35;
      }
      let e = 0;
      for (let i = 0; i < h.length; i++) { v[i] *= 0.965; h[i] = (h[i] + v[i]) * 0.996; e = Math.max(e, Math.abs(v[i]) + Math.abs(h[i]) * 0.1); }
      this.energy = e;
    }
    if (!moved) return;
    for (let i = 0; i < this.h.length; i++) this.pos.setY(i, Math.max(-0.02, Math.min(0.025, this.h[i])));
    this.pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}
