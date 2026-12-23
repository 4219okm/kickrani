import test from 'node:test'; import assert from 'node:assert/strict';
import { goalsFor, Goals, KINDS, dayKey, FIRST_DAY } from '../../js/goals.js';
const been = () => { const s = mem(); s.setItem('kickrani-day', JSON.stringify({ key: '2027-01-01', have: [0, 0, 0], streak: 0, last: '' })); return s; };   // a player who has been here before
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('the same date gives everyone the same three different goals, and dates differ', () => {
  const a = goalsFor('2027-01-05'), b = goalsFor('2027-01-05'); assert.deepEqual(a, b); assert.equal(new Set(a.map(g => g.k)).size, 3);
  const seen = new Set(); for (let d = 1; d < 29; d++) seen.add(goalsFor(`2027-02-${String(d).padStart(2, '0')}`).map(g => g.k).join()); assert.ok(seen.size > 15, seen.size + ' different days');
  for (const g of a) assert.ok(KINDS[g.k].ns.includes(g.n) && KINDS[g.k].ko(g.n) && KINDS[g.k].en(g.n));
});
// a goal is a thing done in one ride: what the rides of a day add up to is no skill
test('a goal is met within one ride: sums start over with each ride, bests count the highest, and each goal is met once', () => {
  const s = been(), g = new Goals(s, '2027-01-05'); g.list = [{ k: 'order', n: 5, lv: 0 }, { k: 'chain', n: 9, lv: 1 }, { k: 'km', n: 8, lv: 2 }]; g.have = [0, 0, 0];
  assert.deepEqual(g.add('order', 3), []); g.newRide(); assert.deepEqual(g.add('order', 2), [], 'another ride'); assert.equal(g.have[0], 3, 'the best ride is what the list shows'); assert.deepEqual(g.add('order', 2), []); assert.equal(g.add('order')[0].k, 'order'); assert.deepEqual(g.add('order', 2), [], 'only once');
  g.add('chain', 5); g.add('chain', 4); assert.equal(g.have[1], 5); assert.equal(g.add('chain', 9).length, 1); assert.deepEqual(g.add('near'), [], 'not one of today\'s');
});
// a tester had met deliver 3, jump 5 and ride 1 km after 49 seconds: the day's goals have to last longer than a first minute, and lead on to the missions
test('the first day of a new player has three simple goals, which add up over the rides: more than a minute\'s worth, a mission among them; the next day has the usual ones', () => {
  const s = mem(), g = new Goals(s, '2027-01-05'); assert.deepEqual(g.list.map(q => q.k), ['order', 'trick', 'mission']); assert.deepEqual(g.list, FIRST_DAY); assert.deepEqual(g.list.map(q => g.text(q)), ['배달 8번', '묘기 3번', '임무 1개 끝내기']); assert.deepEqual(g.list.map(q => g.text(q, true)), ['8 deliveries', '3 tricks', 'Finish a mission']);
  g.add('order', 7); g.newRide(); assert.equal(g.add('order').length, 1); assert.equal(g.add('trick', 2).length, 0); assert.equal(g.add('trick').length, 1); assert.equal(g.add('mission')[0].k, 'mission'); assert.equal(g.streak, 1); g.save(); assert.deepEqual(new Goals(s, '2027-01-05').list, FIRST_DAY, 'the same all day'); assert.deepEqual(new Goals(s, '2027-01-06').list, goalsFor('2027-01-06'));
});
test('the usual goals are skills: no jumps to count, and a stretch without a boost among them', () => {
  const ks = new Set(); for (let d = 1; d < 29; d++) for (const g of goalsFor(`2027-02-${String(d).padStart(2, '0')}`)) ks.add(g.k); assert.ok(!ks.has('jump')); assert.ok(ks.has('dry')); assert.ok(ks.size >= 8);
});
// at 30 to 35 m/s a kilometre is half a minute
test('the easy ones of the usual goals take more than a minute too, where it can be told from the way', () => { assert.ok(KINDS.dry.ns[0] * 1000 / 33 > 60); assert.ok(KINDS.km.ns[0] * 1000 / 33 > 60); });
test('all three on days in a row make a streak; a day left out starts it over; the day is kept, a new day begins empty', () => {
  const s = mem(); const all = key => { const g = new Goals(s, key); g.list.forEach(q => g.add(q.k, q.n)); g.save(); return g; };
  assert.equal(all('2027-01-05').streak, 1); assert.equal(all('2027-01-06').streak, 2); assert.equal(new Goals(s, '2027-01-06').done, 3); assert.equal(new Goals(s, '2027-01-07').done, 0); assert.equal(new Goals(s, '2027-01-07').streak, 2);
  assert.equal(all('2027-01-09').streak, 1);
});
test('a broken or missing store does not stop it', () => { const g = new Goals({ getItem() { throw 0; }, setItem() { throw 0; } }, dayKey(new Date(2027, 0, 5))); assert.equal(g.key, '2027-01-05'); g.add(g.list[0].k, g.list[0].n); assert.equal(g.done, 1); });
