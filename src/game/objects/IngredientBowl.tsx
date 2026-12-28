import { useLayoutEffect, useRef } from 'react';
import { BoxGeometry, CapsuleGeometry, Color, InstancedMesh, Object3D, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three';
import type { Filling } from '../types.ts';
import { INGREDIENTS } from '../palette.ts';
import { G, M, mat, steel } from '../kit.tsx';

const PIECE: Record<Filling, () => BufferGeometry> = {
  aloo: () => new BoxGeometry(0.066, 0.052, 0.06),
  chana: () => new SphereGeometry(0.031, 9, 7),
  pyaaz: () => new TorusGeometry(0.036, 0.009, 6, 12),
  sprouts: () => new CapsuleGeometry(0.011, 0.055, 3, 6),
};

/** Steel bowl heaped with an ingredient. */
export function IngredientBowl({ kind }: { kind: Filling }) {
  const ref = useRef<InstancedMesh>(null!);
  const n = kind === 'aloo' ? 40 : 62;
  useLayoutEffect(() => {
    const o = new Object3D(); const base = new Color(INGREDIENTS[kind].color); const c = new Color();
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt((i + 0.5) / n) * 0.155; const a = i * 2.39996;
      o.position.set(Math.cos(a) * r, 0.155 + (1 - (r / 0.155) ** 2) * 0.075, Math.sin(a) * r);
      o.rotation.set(i * 1.3, i * 2.1, i * 0.7); o.scale.setScalar(0.9 + ((i * 13) % 7) * 0.035); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.copy(base).offsetHSL(0, 0, (((i * 29) % 9) - 5) * 0.012));
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [kind, n]);
  return (
    <group>
      <M g={G.lathe([[0, 0.01], [0.1, 0.0], [0.15, 0.05], [0.19, 0.16], [0.205, 0.165], [0.2, 0.172], [0.18, 0.165], [0.14, 0.06], [0, 0.03]], 28)} m={steel()} cast receive />
      <M g={G.cyl(0.175, 0.12, 0.1, 20)} m={mat(INGREDIENTS[kind].dark, 0.9)} p={[0, 0.11, 0]} />
      <instancedMesh ref={ref} args={[undefined, undefined, n]} castShadow={false}>
        <primitive object={PIECE[kind]()} attach="geometry" />
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
    </group>
  );
}
