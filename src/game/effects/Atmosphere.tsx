import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, CircleGeometry, Color, ConeGeometry, CubeCamera, DoubleSide, HalfFloatType, InstancedMesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PMREMGenerator, ShaderMaterial, WebGLCubeRenderTarget,
} from 'three';
import { PUDDLES } from '../layout.ts';
import { G, type V3 } from '../kit.tsx';

/** A soft cone of light in hazy air: brightest looking through its middle, fading toward the floor. */
const shaftMat = (color: string, strength: number) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
  uniforms: { color: { value: new Color(color) }, strength: { value: strength }, time: { value: 0 } },
  vertexShader: `varying float vH; varying vec3 vN, vV, vW; void main(){ vH = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
    vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 color; uniform float strength, time; varying float vH; varying vec3 vN, vV, vW;
    void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
      float swirl = 0.82 + 0.18 * sin(vW.x * 4.0 + time * 0.7) * sin(vW.y * 3.0 - time * 0.9 + vW.z * 3.0);
      gl_FragColor = vec4(color, edge * swirl * strength * smoothstep(0.0, 0.55, vH) * (1.0 - smoothstep(0.9, 1.0, vH))); }`,
});

function Shafts() {
  const lamp = useMemo(() => shaftMat('#ffcc7a', 0.17), []);
  const stall = useMemo(() => shaftMat('#ffc36a', 0.045), []);
  const cone = useMemo(() => new ConeGeometry(1, 1, 28, 1, true), []);
  useFrame(({ clock }) => { lamp.uniforms.time.value = stall.uniforms.time.value = clock.elapsedTime; });
  const lamps: V3[] = [[-2.94, 1.7, -7.6], [4.66, 1.7, -7.6], [-3.84, 1.7, 6.6]];
  return (
    <>
      {lamps.map((p) => <mesh key={p[0]} geometry={cone} material={lamp} position={p} scale={[1.25, 3.4, 1.25]} renderOrder={5} />)}
      {[-0.75, 0.75].map((x) => <mesh key={x} geometry={cone} material={stall} position={[x, 1.85, 0.05]} scale={[0.75, 1.6, 0.75]} renderOrder={5} />)}
    </>
  );
}

/** Dust and steam motes drifting through the lamp light, one draw call. */
function Motes({ n = 90 }) {
  const ref = useRef<InstancedMesh>(null!);
  const o = useMemo(() => new Object3D(), []);
  const mat = useMemo(() => new MeshBasicMaterial({ color: new Color('#ffd9a0').multiplyScalar(1.7), transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending }), []);
  const seeds = useMemo(() => Array.from({ length: n }, (_, i) => [((i * 0.618) % 1) * 7 - 3.5, ((i * 0.414) % 1) * 2.6 + 0.4, ((i * 0.732) % 1) * 6 - 4, i] as const), [n]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seeds.forEach(([x, y, z, s], i) => {
      o.position.set(x + Math.sin(t * 0.21 + s) * 0.35, 0.4 + ((y + t * 0.035 * (1 + (s % 3))) % 2.6), z + Math.cos(t * 0.17 + s * 2) * 0.3);
      o.scale.setScalar(0.004 + 0.004 * Math.abs(Math.sin(t * 1.3 + s))); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.sph(1, 6), mat, n]} frustumCulled={false} />;
}

function Puddles() {
  const geo = useMemo(() => new CircleGeometry(1, 30), []);
  const water = useMemo(() => new MeshStandardMaterial({ color: '#8a5a48', roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.55 }), []);
  const ref = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    const o = new Object3D();
    PUDDLES.forEach(([x, z, rx, rz], i) => { o.position.set(x, 0.006, z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(rx, rz, 1); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); });
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[geo, water, PUDDLES.length]} receiveShadow />;
}

/**
 * Bounce light: photographs the finished street once from above the counter and uses that as the
 * environment, so walls, awnings and sky tint everything near them.
 */
function LightProbe() {
  const { gl, scene } = useThree();
  const frames = useRef(0);
  const made = useRef<{ dispose(): void } | null>(null);
  useFrame(() => {
    if (++frames.current !== 8) return;
    const cube = new WebGLCubeRenderTarget(64, { type: HalfFloatType });
    const probe = new CubeCamera(0.1, 80, cube);
    probe.position.set(0, 1.9, -0.4);
    probe.update(gl, scene);
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromCubemap(cube.texture);
    scene.environment = env.texture; scene.environmentIntensity = 0.55;
    cube.dispose(); pmrem.dispose(); made.current = env;
  });
  useEffect(() => () => made.current?.dispose(), []);
  return null;
}

export const Atmosphere = () => <><Shafts /><Motes /><Puddles /><LightProbe /></>;
