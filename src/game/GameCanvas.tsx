import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { ACESFilmicToneMapping, PCFShadowMap } from 'three';
import { useGame } from '../store/gameStore.ts';
import { GameScene } from './GameScene.tsx';
import { TIERS, useQuality } from './quality.ts';
import { PostFX } from './effects/PostFX.tsx';

/** Compiles every shader up front so the first pour does not hitch, then reports ready. */
function Warmup({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    gl.compileAsync(scene, camera).catch(() => {}).then(() => requestAnimationFrame(() => { if (alive) onReady(); }));
    return () => { alive = false; };
  }, [gl, scene, camera, onReady]);
  return null;
}

export default function GameCanvas({ onReady }: { onReady: () => void }) {
  const paused = useGame((s) => s.phase === 'paused');
  const setting = useGame((s) => s.profile.quality);
  const auto = useQuality((s) => s.auto);
  const tier = setting === 'auto' ? auto : setting;
  const cfg = TIERS[tier];
  const max = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, cfg.dpr);
  const [scale, setScale] = useState(1);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(document.getElementById('root')!);
    return () => io.disconnect();
  }, []);
  const dpr = Math.max(0.75, max * scale);
  // Resolution gives way first; effects only drop a tier once that is not enough.
  const decline = () => {
    if (scale > 0.75) setScale((s) => s - 0.15);
    else if (setting === 'auto') { useQuality.getState().step(-1); setScale(1); }
  };
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }} dpr={dpr} frameloop={!onScreen ? 'never' : paused ? 'demand' : 'always'}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      camera={{ fov: 45, near: 0.1, far: 90, position: [2, 2.2, -6] }} style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
    >
      <PerformanceMonitor onDecline={decline} onIncline={() => setScale((s) => Math.min(1, s + 0.1))} flipflops={4}>
        <GameScene cfg={cfg} />
      </PerformanceMonitor>
      {cfg.post && <PostFX cfg={cfg} />}
      <Warmup onReady={onReady} />
    </Canvas>
  );
}
