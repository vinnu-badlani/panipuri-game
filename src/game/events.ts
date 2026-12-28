import type { Ingredient, PuriBuild } from './types.ts';

/** One-shot moments that sound, particles and animations react to. */
export type GameEvent =
  | { t: 'click' } | { t: 'pick' } | { t: 'crack' } | { t: 'trash'; build: PuriBuild }
  | { t: 'add'; what: Ingredient } | { t: 'deny'; msg: string }
  | { t: 'serve'; build: PuriBuild; ok: boolean; customerId: number }
  | { t: 'orderDone'; customerId: number; points: number; coins: number; perfect: boolean; fast: boolean; combo: number }
  | { t: 'penalty'; points: number; label: string }
  | { t: 'arrive' } | { t: 'leave'; customerId: number } | { t: 'changeMind'; customerId: number }
  | { t: 'combo'; n: number; text: string } | { t: 'count'; n: number } | { t: 'lastSeconds' }
  | { t: 'over'; won: boolean }
  | { t: 'step'; x: number; z: number } | { t: 'hover' }
  | { t: 'toast'; icon: string; title: string; sub: string }
  | { t: 'timeBonus'; seconds: number } | { t: 'buy' };

const listeners = new Set<(e: GameEvent) => void>();
export const emit = (e: GameEvent) => listeners.forEach((l) => l(e));
export function onGameEvent(l: (e: GameEvent) => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
