import type { Extra, Filling, Ingredient, Order, OrderItem, Pani, PuriBuild } from '../types.ts';

export const FILLINGS: Filling[] = ['aloo', 'chana', 'pyaaz', 'sprouts'];
export const PANIS: Pani[] = ['teekha', 'meetha', 'hing'];
export const EXTRAS: Extra[] = ['chutney', 'sev'];

export const isFilling = (i: Ingredient): i is Filling => (FILLINGS as string[]).includes(i);
export const isPani = (i: Ingredient): i is Pani => (PANIS as string[]).includes(i);

export const emptyBuild = (id = 0): PuriBuild => ({
  id, stage: 'empty', fillings: [], pani: null, chutney: false, sev: false,
});

export type CookResult = { ok: true; build: PuriBuild } | { ok: false; reason: string };

/** Adds an ingredient if the puri is ready for it. Never mutates its input. */
export function addIngredient(b: PuriBuild, i: Ingredient): CookResult {
  if (b.stage === 'empty') return { ok: false, reason: 'Pehle puri uthao!' };
  if (b.stage === 'whole') return { ok: false, reason: 'Pehle puri phodo!' };
  if (isFilling(i)) {
    if (b.fillings.includes(i)) return { ok: false, reason: 'Already in the puri' };
    return { ok: true, build: { ...b, fillings: [...b.fillings, i] } };
  }
  if (b.fillings.length === 0) return { ok: false, reason: 'Filling first!' };
  if (isPani(i)) {
    if (b.pani) return { ok: false, reason: 'Pani is already in. Bin it to redo' };
    return { ok: true, build: { ...b, pani: i } };
  }
  if (b[i]) return { ok: false, reason: 'Already added' };
  return { ok: true, build: { ...b, [i]: true } };
}

export const canServe = (b: PuriBuild) => b.stage === 'cracked' && b.fillings.length > 0 && b.pani !== null;

export function matchesItem(b: PuriBuild, order: Order, item: OrderItem): boolean {
  return (
    canServe(b) &&
    b.fillings.length === order.fillings.length &&
    order.fillings.every((f) => b.fillings.includes(f)) &&
    b.pani === item.pani &&
    b.chutney === item.chutney &&
    b.sev === item.sev
  );
}

/** Index of the first unserved puri on the order that this build satisfies, or -1. */
export const findMatch = (b: PuriBuild, order: Order) =>
  order.items.findIndex((it) => !it.done && matchesItem(b, order, it));

/** What the player should do next for the first unserved puri. Drives the practice hints. */
export function nextStep(b: PuriBuild, order: Order): Ingredient | 'pick' | 'crack' | 'serve' | 'bin' {
  const item = order.items.find((i) => !i.done);
  if (b.stage === 'empty' || !item) return 'pick';
  if (b.stage === 'whole') return 'crack';
  if (
    b.fillings.some((f) => !order.fillings.includes(f)) ||
    (b.pani && b.pani !== item.pani) || (b.chutney && !item.chutney) || (b.sev && !item.sev)
  ) return 'bin';
  const missing = order.fillings.find((f) => !b.fillings.includes(f));
  if (missing) return missing;
  if (!b.pani) return item.pani;
  if (item.chutney && !b.chutney) return 'chutney';
  if (item.sev && !b.sev) return 'sev';
  return 'serve';
}
