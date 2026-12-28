import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Color, InstancedMesh, MeshBasicMaterial, Object3D, TubeGeometry, Vector3 } from 'three';
import { G, mat, type V3 } from '../kit.tsx';

const glow = new MeshBasicMaterial();
const COLORS = ['#ffd98a', '#ff7eb0', '#ffd98a', '#7fe6d8'].map((c) => new Color(c).multiplyScalar(2.6));

/** A sagging wire of coloured bulbs that twinkle. One draw call for all bulbs. */
export function BulbString({ from, to, n, sag, size = 0.032 }: { from: V3; to: V3; n: number; sag: number; size?: number }) {
  const ref = useRef<InstancedMesh>(null!);
  const pts = useMemo(() => {
    const a = new Vector3(...from), b = new Vector3(...to);
    return Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; return p; });
  }, [from.join(), to.join(), n, sag]);
  const wire = useMemo(() => new TubeGeometry(new CatmullRomCurve3(pts), n * 2, 0.006, 4), [pts, n]);
  useLayoutEffect(() => {
    const o = new Object3D();
    pts.forEach((p, i) => { o.position.copy(p).y -= size; o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); ref.current.setColorAt(i, COLORS[i % 4]); });
    ref.current.instanceMatrix.needsUpdate = true;
    return () => wire.dispose();
  }, [pts, size, wire]);
  const last = useRef(-1);
  useFrame(({ clock }) => {
    const beat = Math.floor(clock.elapsedTime * 2.5);
    if (beat === last.current) return;
    last.current = beat;
    const c = new Color();
    for (let i = 0; i < n; i++) ref.current.setColorAt(i, c.copy(COLORS[i % 4]).multiplyScalar((i + beat) % 3 ? 1 : 0.62));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={wire} material={mat('#3a2a26')} />
      <instancedMesh ref={ref} args={[G.sph(size, 10), glow, n]} />
    </group>
  );
}
