import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { onGameEvent } from '../events.ts';
import type { Ingredient } from '../types.ts';
import { vdt } from '../juice.ts';

/** A damped spring that squashes a bowl or jar when it is used. */
export function Jiggle({ on, position, children }: { on: Ingredient; position: [number, number, number]; children: ReactNode }) {
  const g = useRef<Group>(null!);
  const s = useRef({ x: 0, v: 0 }).current;
  useEffect(() => onGameEvent((e) => { if (e.t === 'add' && e.what === on) s.v = -3.2; }), [on, s]);
  useFrame((_, raw) => {
    if (Math.abs(s.x) < 1e-4 && Math.abs(s.v) < 1e-3) return;
    const dt = vdt(raw);
    s.v += (-380 * s.x - 14 * s.v) * dt; s.x += s.v * dt;
    g.current.scale.set(1 - s.x * 0.6, 1 + s.x, 1 - s.x * 0.6);
  });
  return <group ref={g} position={position}>{children}</group>;
}
