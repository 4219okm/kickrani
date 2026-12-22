import test from 'node:test'; import assert from 'node:assert/strict';
import { goalsFor, Goals, KINDS, dayKey } from '../../js/goals.js';
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('the same date gives everyone the same three different goals, and dates differ', () => {
  const a = goalsFor('2027-01-05'), b = goalsFor('2027-01-05'); assert.deepEqual(a, b); assert.equal(new Set(a.map(g => g.k)).size, 3);
  const seen = new Set(); for (let d = 1; d < 29; d++) seen.add(goalsFor(`2027-02-${String(d).padStart(2, '0')}`).map(g => g.k).join()); assert.ok(seen.size > 15, seen.size + ' different days');
  for (const g of a) assert.ok(KINDS[g.k].ns.includes(g.n) && KINDS[g.k].ko(g.n) && KINDS[g.k].en(g.n));
});
test('sums add up over rides, bests count the highest, and each goal is met once', () => {
  const s = mem(), g = new Goals(s, '2027-01-05'); g.list = [{ k: 'order', n: 5, lv: 0 }, { k: 'chain', n: 9, lv: 1 }, { k: 'km', n: 8, lv: 2 }]; g.have = [0, 0, 0];
  assert.deepEqual(g.add('order', 3), []); assert.equal(g.add('order', 2)[0].k, 'order'); assert.deepEqual(g.add('order', 2), [], 'only once');
  g.add('chain', 5); g.add('chain', 4); assert.equal(g.have[1], 5); assert.equal(g.add('chain', 9).length, 1); assert.deepEqual(g.add('near'), [], 'not one of today\'s');
});
test('all three on days in a row make a streak; a day left out starts it over; the day is kept, a new day begins empty', () => {
  const s = mem(); const all = key => { const g = new Goals(s, key); g.list.forEach(q => g.add(q.k, q.n)); g.save(); return g; };
  assert.equal(all('2027-01-05').streak, 1); assert.equal(all('2027-01-06').streak, 2); assert.equal(new Goals(s, '2027-01-06').done, 3); assert.equal(new Goals(s, '2027-01-07').done, 0); assert.equal(new Goals(s, '2027-01-07').streak, 2);
  assert.equal(all('2027-01-09').streak, 1);
});
test('a broken or missing store does not stop it', () => { const g = new Goals({ getItem() { throw 0; }, setItem() { throw 0; } }, dayKey(new Date(2027, 0, 5))); assert.equal(g.key, '2027-01-05'); g.add(g.list[0].k, g.list[0].n); assert.equal(g.done, 1); });
