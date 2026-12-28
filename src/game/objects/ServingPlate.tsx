import { useLayoutEffect, useRef } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { G, M, steel } from '../kit.tsx';
import { PURI_RADIUS, crustMat } from './Puri.tsx';

/** Steel thali with a mound of crisp puris, drawn as one instanced mesh. */
export function PuriTray({ position }: { position: [number, number, number] }) {
  const ref = useRef<InstancedMesh>(null!);
  const N = 46;
  useLayoutEffect(() => {
    const o = new Object3D(); const c = new Color(); let i = 0;
    const s = 0.095 / PURI_RADIUS;
    [[17, 0.33], [13, 0.24], [9, 0.15], [6, 0.08], [1, 0]].forEach(([n, r], layer) => {
      for (let k = 0; k < n && i < N; k++, i++) {
        const a = (k / n) * Math.PI * 2 + layer * 0.7;
        o.position.set(Math.cos(a) * r, 0.09 + layer * 0.082, Math.sin(a) * r * 0.72);
        o.rotation.set(i * 1.7, i * 2.3, i); o.scale.set(s, s * 0.88, s); o.updateMatrix();
        ref.current.setMatrixAt(i, o.matrix);
        ref.current.setColorAt(i, c.setHSL(0.09, 0.4, 0.82 + ((i * 37) % 10) * 0.018));
      }
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={position}>
      <M g={G.lathe([[0, 0], [0.36, 0], [0.42, 0.05], [0.43, 0.05], [0.37, -0.012], [0, -0.012]], 32)} m={steel()} s={[1, 1, 0.78]} p={[0, 0.02, 0]} receive cast />
      <instancedMesh ref={ref} args={[G.sph(PURI_RADIUS, 12), crustMat(), N]} castShadow receiveShadow />
    </group>
  );
}
