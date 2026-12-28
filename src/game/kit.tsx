import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, LatheGeometry,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector2, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Geometry and material caches: identical parts share one GPU object for the life of the page. */
const geos = new Map<string, BufferGeometry>();
function cached<T extends BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key) as T | undefined;
  if (!g) geos.set(key, (g = make()));
  return g;
}
export const G = {
  box: (w: number, h: number, d: number) => cached(`b${w},${h},${d}`, () => new BoxGeometry(w, h, d)),
  rbox: (w: number, h: number, d: number, r = 0.04) => cached(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)),
  cyl: (rt: number, rb: number, h: number, s = 20, open = false) => cached(`c${rt},${rb},${h},${s},${open}`, () => new CylinderGeometry(rt, rb, h, s, 1, open)),
  sph: (r: number, s = 18) => cached(`s${r},${s}`, () => new SphereGeometry(r, s, Math.max(6, Math.round(s * 0.7)))),
  dome: (r: number, end = Math.PI / 2, s = 20) => cached(`d${r},${end},${s}`, () => new SphereGeometry(r, s, 10, 0, Math.PI * 2, 0, end)),
  cap: (r: number, l: number) => cached(`cp${r},${l}`, () => new CapsuleGeometry(r, l, 5, 14)),
  cone: (r: number, h: number, s = 16) => cached(`cn${r},${h},${s}`, () => new ConeGeometry(r, h, s)),
  tor: (r: number, t: number, arc = Math.PI * 2, s = 24) => cached(`t${r},${t},${arc},${s}`, () => new TorusGeometry(r, t, 8, s, arc)),
  plane: (w: number, h: number) => cached(`p${w},${h}`, () => new PlaneGeometry(w, h)),
  lathe: (pts: [number, number][], s = 24) => cached(`l${pts.join('|')},${s}`, () => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), s)),
};

const mats = new Map<string, Material>();
export function mat(color: string, rough = 0.75, metal = 0, emissive = 0): MeshStandardMaterial {
  const k = `${color},${rough},${metal},${emissive}`;
  let m = mats.get(k) as MeshStandardMaterial | undefined;
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) { m.emissive.set(color); m.emissiveIntensity = emissive; }
    mats.set(k, m);
  }
  return m;
}
export const steel = () => mat('#dfe3e6', 0.24, 0.95);
export const brass = () => mat('#f0b33c', 0.28, 0.9);

/** Draws a texture on a canvas once and reuses it. */
const texs = new Map<string, CanvasTexture>();
export function paint(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) {
  let t = texs.get(key);
  if (!t) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d')!, w, h);
    t = new CanvasTexture(cv);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); }
    texs.set(key, t);
  }
  return t;
}
const texMats = new Map<string, Material>();
export function texMat(key: string, map: CanvasTexture, opts: { rough?: number; basic?: boolean; transparent?: boolean; glow?: number } = {}) {
  let m = texMats.get(key);
  if (!m) {
    if (opts.basic) m = new MeshBasicMaterial({ map, transparent: !!opts.transparent, depthWrite: !opts.transparent });
    else {
      const s = new MeshStandardMaterial({ map, roughness: opts.rough ?? 0.8, transparent: !!opts.transparent });
      if (opts.glow) { s.emissive.set('#ffffff'); s.emissiveMap = map; s.emissiveIntensity = opts.glow; }
      m = s;
    }
    texMats.set(key, m);
  }
  return m;
}

/** Soft contact shadow baked into a texture: cheap stand-in for ambient occlusion. */
export const blobMat = () => texMat('blob', paint('blob', 128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(50,14,10,.62)'); g.addColorStop(0.6, 'rgba(50,14,10,.25)'); g.addColorStop(1, 'rgba(50,14,10,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}), { basic: true, transparent: true });

export type V3 = [number, number, number];
interface MProps { g: BufferGeometry; m: Material; p?: V3; r?: V3; s?: V3 | number; cast?: boolean; receive?: boolean }
/** Short-hand mesh for procedural models. */
export const M = ({ g, m, p, r, s, cast = false, receive = false }: MProps) => (
  <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow={cast} receiveShadow={receive} />
);
export const Blob = ({ p, s }: { p: V3; s: [number, number] }) => (
  <mesh geometry={G.plane(1, 1)} material={blobMat()} position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[s[0], s[1], 1]} renderOrder={1} />
);

/** Merges everything inside into one mesh per material, so big static scenery costs a handful of draw calls. */
export function Baked({ children }: { children: ReactNode }) {
  const src = useRef<Group>(null!);
  const out = useRef<Group>(null!);
  useLayoutEffect(() => {
    const root = src.current;
    const target = out.current;
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert();
    const groups = new Map<string, { m: Material; cast: boolean; receive: boolean; order: number; list: BufferGeometry[] }>();
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const m = o.material as Material;
      const key = `${m.uuid}${o.castShadow}${o.receiveShadow}`;
      let g = (o.geometry as BufferGeometry).clone();
      if (g.index) g = g.toNonIndexed();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const e = groups.get(key) ?? { m, cast: o.castShadow, receive: o.receiveShadow, order: o.renderOrder, list: [] };
      e.list.push(g); groups.set(key, e);
    });
    const made: Mesh[] = [];
    for (const { m, cast, receive, order, list } of groups.values()) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new Mesh(merged, m);
      mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order;
      mesh.matrixAutoUpdate = false;
      target.add(mesh); made.push(mesh);
    }
    root.visible = false;
    return () => { made.forEach((m) => { target.remove(m); m.geometry.dispose(); }); root.visible = true; };
  }, []);
  return <><group ref={src}>{children}</group><group ref={out} /></>;
}

export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const easeOutBack = (t: number) => { const c = 1.9; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
