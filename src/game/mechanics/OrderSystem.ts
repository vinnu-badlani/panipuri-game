import type { CustomerType, Filling, Order, OrderItem, Pani } from '../types.ts';
import { PANIS } from './CookingSystem.ts';

export type Rng = () => number;
export const pick = <T,>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const between = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/**
 * Builds an order. `difficulty` runs from 0 (first customer) to 1 (end of a round):
 * more puris, more fillings and more extras as it rises.
 */
export function generateOrder(difficulty: number, type: CustomerType, r: Rng = Math.random, maxCount = 4): Order {
  const d = Math.min(1, Math.max(0, difficulty));
  const vip = type === 'vip';

  let count = d < 0.15 ? 1 : d < 0.4 ? between(r, 1, 2) : d < 0.7 ? between(r, 1, 3) : between(r, 2, 4);
  if (vip) count = Math.max(3, count);
  count = Math.min(count, maxCount);

  const fillings: Filling[] = [pick(r, ['aloo', 'chana'] as const)];
  if (vip || r() < d * 0.75) fillings.push(pick(r, ['pyaaz', 'sprouts'] as const));

  const extraChance = vip ? 0.5 : d < 0.15 ? 0 : 0.12 + d * 0.33;
  const items: OrderItem[] = Array.from({ length: count }, () => ({
    pani: pick(r, PANIS),
    chutney: r() < extraChance,
    sev: r() < extraChance * 0.7,
    done: false,
  }));
  return { fillings, items };
}

/** Confused customers swap the pani on their last unserved puri. */
export function changeMind(order: Order, r: Rng = Math.random): { order: Order; from: Pani; to: Pani } | null {
  const idx = order.items.findLastIndex((i) => !i.done);
  if (idx < 0) return null;
  const from = order.items[idx].pani;
  const to = pick(r, PANIS.filter((p) => p !== from));
  return { from, to, order: { ...order, items: order.items.map((it, i) => (i === idx ? { ...it, pani: to } : it)) } };
}
