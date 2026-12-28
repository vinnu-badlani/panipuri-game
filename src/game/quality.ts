import { create } from 'zustand';

export type Tier = 'high' | 'medium' | 'low';
export type QualitySetting = 'auto' | Tier;

export interface TierConfig { dpr: number; post: boolean; samples: number; ao: boolean; ssr: boolean; dof: boolean; bloom: number; shadow: number; crowd: number }
export const TIERS: Record<Tier, TierConfig> = {
  high: { dpr: 1.75, post: true, samples: 4, ao: true, ssr: true, dof: true, bloom: 5, shadow: 2048, crowd: 22 },
  medium: { dpr: 1.3, post: true, samples: 2, ao: true, ssr: false, dof: true, bloom: 4, shadow: 1024, crowd: 14 },
  low: { dpr: 1, post: false, samples: 0, ao: false, ssr: false, dof: false, bloom: 0, shadow: 1024, crowd: 8 },
};

/** Phones start on medium; the frame-rate monitor moves "auto" up or down from there. */
export const startTier = (): Tier =>
  typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';

export const useQuality = create<{ auto: Tier; step(dir: 1 | -1): void }>((set) => ({
  auto: startTier(),
  step: (dir) => set((s) => {
    const order: Tier[] = ['low', 'medium', 'high'];
    return { auto: order[Math.min(2, Math.max(0, order.indexOf(s.auto) + dir))] };
  }),
}));
