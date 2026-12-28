import { Environment, Lightformer } from '@react-three/drei';
import { useMemo } from 'react';
import { BackSide } from 'three';
import { G, paint } from '../kit.tsx';

/** Golden-hour light: low sun, sky bounce and a warm lamp under the awning. */
export function Lighting({ shadow }: { shadow: number }) {
  const sky = useMemo(() => paint('sky', 16, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0f7c93'); g.addColorStop(0.32, '#2fa3a8'); g.addColorStop(0.41, '#8fd0bd'); g.addColorStop(0.46, '#ffd995'); g.addColorStop(0.5, '#ff9e62'); g.addColorStop(1, '#e8774f');
    c.fillStyle = g; c.fillRect(0, 0, 16, 512);
  }), []);
  return (
    <>
      <mesh geometry={G.sph(45, 24)}><meshBasicMaterial map={sky} side={BackSide} fog={false} depthWrite={false} /></mesh>
      <fog attach="fog" args={['#ffb27a', 15, 46]} />
      <hemisphereLight args={['#ffe6c4', '#b5654a', 1.35]} />
      <directionalLight key={shadow} position={[-5.5, 7.5, 5]} intensity={2.7} color="#ffd9a0" castShadow shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-4} shadow-camera-near={1} shadow-camera-far={20} />
      <pointLight position={[0, 2.45, 0.15]} intensity={5.5} distance={4.5} decay={1.6} color="#ffc873" />
      <Environment resolution={64} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={['#cbb8a6']} />
        <Lightformer form="rect" intensity={3} color="#ffe2b0" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={2} color="#ffd0a0" position={[-6, 2, 3]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#8fe3dc" position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[5, 3, 1]} />
      </Environment>
    </>
  );
}
