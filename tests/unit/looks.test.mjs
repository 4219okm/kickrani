// The rider's colours and how rides open them (js/looks.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { LOOKS, Locker, needText, BEST } from '../../js/looks.js';
const mem = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
test('every part has one colour open from the start, and every other one says what opens it in both languages', () => {
  for (const p in LOOKS) LOOKS[p].forEach((l, i) => { assert.equal(!l[3], i === 0); if (l[3]) for (const en of [false, true]) assert.ok(needText(l[3], en).length > 3); });
});
test('sums add up over rides, a best does not; what opens is told once and kept', () => {
  const s = mem(), a = new Locker(s); assert.deepEqual(a.add('order', 14), []); assert.deepEqual(a.add('order'), [['hood', 1]]); assert.deepEqual(a.add('order'), []);
  a.add('perfect', 3); a.add('perfect', 2); assert.equal(a.life.perfect, 3); assert.ok(BEST.has('perfect')); assert.deepEqual(a.add('perfect', 7), []); assert.deepEqual(a.add('perfect', 10), [['light', 3]]);
  assert.equal(a.wear('hood', 1), true); assert.equal(a.wear('hood', 2), false); const b = new Locker(s); assert.equal(b.on.hood, 1); assert.equal(b.life.order, 16); assert.equal(b.open('light', 3), true);
});
test('a broken or missing store is an empty locker, and a colour not yet open is not worn', () => {
  for (const s of [null, mem({ 'kickrani-looks': '{' }), mem({ 'kickrani-looks': JSON.stringify({ life: { km: 'x' }, on: { hood: 5, helm: 99 } }) }), { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }]) {
    const l = new Locker(s); assert.deepEqual(l.on, { hood: 0, helm: 0, light: 0 }); assert.equal(l.life.km, 0); assert.doesNotThrow(() => l.add('order', 5)); }
});
test('the first colour of each part comes soon, the later ones ask for a good many rides', () => {
  assert.deepEqual(['hood', 'helm', 'light'].map(p => LOOKS[p][1][3]), [['order', 15], ['near', 50], ['km', 10]]);
  const need = {}; for (const p in LOOKS) LOOKS[p].forEach(l => { if (l[3]) (need[l[3][0]] ||= []).push(l[3][1]); }); assert.deepEqual(need.order, [15, 120, 400]); assert.deepEqual(need.near, [400, 50]); assert.deepEqual(need.km, [60, 10]); assert.deepEqual(need.flip, [120, 40]); assert.deepEqual(need.grind, [5000, 2000]); assert.deepEqual(need.roof, [50]);
});
test('next names the closed colour nearest to opening', () => { const l = new Locker(mem()); l.add('near', 40); const n = l.next(); assert.equal(n[0], 'helm'); assert.equal(n[1], 1); assert.ok(Math.abs(n[2] - .8) < 1e-9); });
// what comes next is what a player can get soonest, not what happens to be furthest along
test('a colour is given after the first ride; next is always the open task with the least left to do', () => {
  const l = new Locker(mem()); assert.deepEqual(l.add('ride'), [['hood', 7]]); assert.equal(l.wear('hood', 7), true); assert.deepEqual(l.add('ride'), [], 'once');
  assert.deepEqual(l.next().slice(0, 2), ['hood', 1], 'fifteen deliveries'); l.add('chain', 15); assert.deepEqual(l.next().slice(0, 2), ['hood', 1], 'nearly a chain is still a whole chain to do'); l.add('order', 15); for (const k of ['flip', 'perfect', 'grind']) l.add(k, 1e5); const n = l.next(); assert.deepEqual(LOOKS[n[0]][n[1]][3], ['near', 50]);
  for (const k of ['near', 'km', 'flip', 'perfect']) l.add(k, 1e4); assert.notEqual(LOOKS[l.next()[0]][l.next()[1]][3][0], 'streak', 'a week comes last');
});
