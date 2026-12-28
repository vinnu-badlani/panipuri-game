import type { CustomerType } from '../types.ts';
import { comboMultiplier } from './ComboSystem.ts';

/** Every number that affects score or coins lives here. */
export const SCORING = {
  correct: 100,
  perfectBonus: 50,
  fastBonus: 25,
  extraPuri: 25,
  wrongServe: -30,
  customerLeft: -50,
  /** Served with at least this much patience left counts as fast. */
  fastThreshold: 0.6,
  /** Patience a customer loses when handed the wrong puri. */
  wrongPatienceHit: 0.15,
  coinsPerPuri: 5,
  coinsPerfect: 5,
  foodieTip: 15,
  vipCoinFactor: 3,
  vipScoreFactor: 1.5,
} as const;

export interface OrderScoreInput {
  type: CustomerType;
  puris: number;
  hadMistake: boolean;
  /** 0..1 of patience left. */
  patienceLeft: number;
  /** Combo count including this order when it is perfect. */
  combo: number;
}
export interface OrderScore { points: number; coins: number; perfect: boolean; fast: boolean; multiplier: number }

export function scoreOrder(o: OrderScoreInput): OrderScore {
  const perfect = !o.hadMistake;
  const fast = o.patienceLeft >= SCORING.fastThreshold;
  let base = SCORING.correct + (o.puris - 1) * SCORING.extraPuri;
  if (perfect) base += SCORING.perfectBonus;
  if (fast) base += SCORING.fastBonus;
  if (o.type === 'vip') base *= SCORING.vipScoreFactor;
  const multiplier = perfect ? comboMultiplier(o.combo) : 1;

  let coins = o.puris * SCORING.coinsPerPuri + (perfect ? SCORING.coinsPerfect : 0);
  if (o.type === 'vip') coins *= SCORING.vipCoinFactor;
  if (o.type === 'foodie' && perfect) coins += SCORING.foodieTip;
  return { points: Math.round(base * multiplier), coins, perfect, fast, multiplier };
}

export const applyPenalty = (score: number, penalty: number) => Math.max(0, score + penalty);
