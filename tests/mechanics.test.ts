import test from 'node:test';
import assert from 'node:assert/strict';
import { addIngredient, emptyBuild, findMatch, nextStep } from '../src/game/mechanics/CookingSystem.ts';
import { changeMind, generateOrder } from '../src/game/mechanics/OrderSystem.ts';
import { scoreOrder } from '../src/game/mechanics/ScoringSystem.ts';
import { comboMultiplier } from '../src/game/mechanics/ComboSystem.ts';
import { frontCustomer, useGame } from '../src/store/gameStore.ts';
import { live } from '../src/game/mechanics/GameTimer.ts';
import type { Ingredient, Order } from '../src/game/types.ts';

const g = () => useGame.getState();
/** Plays the correct next step, as a careful player would. */
function step() {
  const c = frontCustomer(g());
  if (!c) return;
  const n = nextStep(g().build, c.order);
  if (n === 'bin') g().bin();
  else if (n === 'pick' || n === 'crack' || n === 'serve') g().action();
  else g().add(n as Ingredient);
}
const begin = () => { while (g().phase === 'countdown') g().tick(0.1); };

test('ingredients need a cracked puri, and pani needs a filling', () => {
  assert.equal(addIngredient(emptyBuild(), 'aloo').ok, false);
  assert.equal(addIngredient({ ...emptyBuild(1), stage: 'whole' }, 'aloo').ok, false);
  assert.equal(addIngredient({ ...emptyBuild(1), stage: 'cracked' }, 'teekha').ok, false);
});

test('only an exact build matches', () => {
  const order: Order = { fillings: ['aloo'], items: [{ pani: 'teekha', chutney: true, sev: false, done: false }] };
  const b = { ...emptyBuild(1), stage: 'cracked' as const, fillings: ['aloo' as const], pani: 'teekha' as const };
  assert.equal(findMatch(b, order), -1);
  assert.equal(findMatch({ ...b, chutney: true }, order), 0);
  assert.equal(findMatch({ ...b, chutney: true, fillings: ['aloo', 'chana'] }, order), -1);
  assert.equal(findMatch({ ...b, chutney: true, pani: 'hing' }, order), -1);
});

test('orders stay valid at every difficulty', () => {
  for (let i = 0; i < 2000; i++) {
    const o = generateOrder(i / 2000, i % 5 ? 'regular' : 'vip');
    assert.ok(o.items.length >= 1 && o.items.length <= 4);
    assert.equal(new Set(o.fillings).size, o.fillings.length);
  }
  assert.equal(generateOrder(0, 'regular').items.length, 1);
});

test('changing mind always picks a different pani', () => {
  for (let i = 0; i < 100; i++) { const c = changeMind(generateOrder(0.9, 'confused'))!; assert.notEqual(c.from, c.to); }
});

test('scoring follows the published values', () => {
  const base = { type: 'regular' as const, puris: 1, combo: 1 };
  assert.equal(scoreOrder({ ...base, hadMistake: true, patienceLeft: 0.2 }).points, 100);
  assert.equal(scoreOrder({ ...base, hadMistake: false, patienceLeft: 0.2 }).points, 150);
  assert.equal(scoreOrder({ ...base, hadMistake: false, patienceLeft: 0.9 }).points, 175);
  assert.equal(comboMultiplier(1), 1); assert.equal(comboMultiplier(100), 3);
});

test('a careful player finishes a classic round with score, combo and saved best', () => {
  g().start('classic'); begin();
  let t = 0;
  while (g().phase === 'playing' && t < 200) { step(); for (let i = 0; i < 7; i++) g().tick(0.1); t += 0.7; }
  const s = g();
  console.log('0.7s per tap:', JSON.stringify(s.stats));
  assert.equal(s.phase, 'over');
  assert.ok(s.stats.served >= 6 && s.stats.wrong === 0 && s.stats.score > 1000);
  assert.equal(s.profile.best.classic, s.stats.score);
});

test('a wrong puri costs points and combo but the order can still be finished', () => {
  g().start('classic'); begin();
  const c = frontCustomer(g())!;
  useGame.setState((s) => ({ stats: { ...s.stats, score: 100 }, combo: 3 }));
  g().action(); g().action();
  g().add(c.order.fillings[0] === 'aloo' ? 'chana' : 'aloo'); g().add('teekha'); g().serve();
  assert.equal(g().stats.score, 70); assert.equal(g().combo, 0); assert.equal(g().stats.wrong, 1);
  while (g().stats.served === 0) step();
  assert.equal(g().stats.perfect, 0);
});

test('ignored customers leave and rush hour ends after three', () => {
  g().start('rush'); begin();
  for (let i = 0; i < 3000 && g().phase === 'playing'; i++) g().tick(0.1);
  assert.equal(g().phase, 'over'); assert.equal(g().stats.lost, 3); assert.equal(g().stats.score, 0);
  console.log('rush, idle player lasts', live.elapsed.toFixed(0), 's');
});

for (const [id, pace] of [['speedFive', 0.5], ['noMistakes', 0.7], ['perfectPuris', 0.65], ['comboTen', 0.7]] as const) {
  test(`challenge ${id} can be won at ${pace}s per tap`, () => {
    let wins = 0;
    for (let n = 0; n < 20; n++) {
      g().start('king', id); begin();
      while (g().phase === 'playing') { step(); g().tick(pace / 2); g().tick(pace / 2); }
      if (g().won) wins++;
    }
    console.log(id, wins, '/20');
    assert.ok(wins >= 14);
  });
}
