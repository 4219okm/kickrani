// What a lap brings, and the best rides of today and of all time (js/laps.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { lapAt, lapPts, lapInfo, Records, dayNumber } from '../../js/laps.js';
const mem = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); } });

test('a lap is ridden from where the ride began, and only going on counts', () => {
  assert.equal(lapAt(-830, -830, 7788), 1); assert.equal(lapAt(6957, -830, 7788), 1); assert.equal(lapAt(6958, -830, 7788), 2); assert.equal(lapAt(6958 + 7788, -830, 7788), 3);
});
test('each lap ridden round pays more than the one before', () => { assert.deepEqual([1, 2, 3].map(lapPts), [5000, 10000, 15000]); });
test('each lap has more on the road than the one before, and something of its own to say', () => {
  let was = 0; const said = new Set(); for (let l = 1; l <= 5; l++) { const i = lapInfo(l); assert.ok(i.traffic > was || l > 4, l + ''); was = i.traffic; if (l > 1) { assert.ok(i.ko && i.en); said.add(i.ko); } }
  assert.ok(said.size >= 3); assert.equal(lapInfo(1).traffic, 1); assert.equal(lapInfo(2).traffic, 1.3); assert.equal(lapInfo(3).weather, 'rain'); assert.ok(lapInfo(9).traffic <= 2);
});
test('the best of today and the best of all time are kept side by side; a new day begins with none', () => {
  const s = mem({ 'kickrani-best3': '5000' }), r = new Records(s, '2027-01-05'); assert.equal(r.all, 5000); assert.equal(r.today, 0);
  assert.deepEqual(r.add(1200), { today: true, all: false, first: true }); assert.deepEqual(r.add(900), { today: false, all: false, first: false }); assert.deepEqual(r.add(7000), { today: true, all: true, first: false });
  const n = new Records(s, '2027-01-05'); assert.equal(n.today, 7000); assert.equal(n.all, 7000); n.open('2027-01-06'); assert.equal(n.today, 0); assert.equal(n.all, 7000); assert.equal(s.o['kickrani-best3'], '7000');
});
test('a broken or missing store does not stop it', () => { for (const s of [null, mem({ 'kickrani-best3': 'x', 'kickrani-today': '{' }), { getItem() { throw 0; }, setItem() { throw 0; } }]) { const r = new Records(s, 'd'); assert.equal(r.all, 0); assert.equal(r.add(10).all, true); assert.equal(r.today, 10); } });
test('a date is a number of its own, the same for everyone', () => { assert.equal(dayNumber('2027-01-05'), dayNumber('2027-01-05')); assert.notEqual(dayNumber('2027-01-05'), dayNumber('2027-01-06')); assert.ok(Number.isInteger(dayNumber('2027-01-05'))); });
