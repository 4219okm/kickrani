import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { RP, RS, MOD, DIM, rng, ceil } from './rooms-node.mjs'; import * as T from '../../js/roomsets.js'; import { tight } from '../../js/tightline.js';
const { ROOMS, lineAt } = RP, hard = q => q[1] !== 'cups' && q[1] !== 'ramp', KINDS = new Map(), kinds = r => { if (!KINDS.has(r.id)) KINDS.set(r.id, T.harvest(Array.from({ length: 12 }, (_, s) => MOD[r.id].rows(rng(s * 97 + 5), s % 3)))); return KINDS.get(r.id); };
const draw = (r, s, set) => RS.lay(r, T.vary(r, MOD[r.id].rows(rng(s * 31 + r.d0), 1 + s % 3), set, { kinds: kinds(r), dims: DIM, ceil, rnd: rng(s * 7 + 1) }), DIM, ceil), WITH = ROOMS.filter(r => T.PLACES[r.id]), N = 40;
// what the rooms really build that is hard and near the way (a rail is ridden along: left out), room by room: [u, x, half width, half depth, foot, top]
const SOLID = JSON.parse(readFileSync(new URL('./rooms-solid.json', import.meta.url)));
const each = fn => { for (const r of WITH) for (const set of [1, 2]) for (let s = 0; s < N; s++) fn(r, draw(r, s, set), `${r.id} set ${set} seed ${s}`); };
test('the set of a room goes by the ride and the lap: never the last lap\'s again, and all three come', () => {
  for (let ride = 1; ride < 40; ride += 7) for (let i = 0; i < 16; i++) { const S = [0, 1, 2].map(lap => T.setOf(i, ride, lap)); assert.equal(new Set(S).size, 3); assert.equal(T.setOf(i, ride, 3), S[0]); assert.ok(T.setOf(i, ride, -1) >= 0); assert.notEqual(T.setOf(i, ride, 0), T.setOf(i + 1, ride, 0)); }
  const r = WITH[0], l = MOD[r.id].rows(rng(3), 1); assert.equal(T.vary(r, l, 0, { kinds: kinds(r), dims: DIM, ceil, rnd: rng(1) }), l); assert.ok(WITH.length >= 13, 'most rooms have them');
});
test('other sets, other places: what stood in the way on one lap does not stand there on the next, and the rooms stay about as full', () => {
  for (const r of WITH) { const n = [0, 0, 0]; let same = 0, all = 0; for (let s = 0; s < N; s++) { const L = [0, 1, 2].map(k => draw(r, s, k).filter(q => hard(q) && !(q[3] && (q[3].told || q[3].stand)) && !['own', 'car', 'bollard', 'turnstile', 'flap', 'pbike'].includes(q[1]))); L.forEach((l, k) => { n[k] += l.length / N; });
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (const q of L[b]) { all++; if (L[a].some(p => Math.abs(p[0] - q[0]) < 3 && Math.abs(p[2] - q[2]) < .8)) same++; } }
    assert.ok(all && same / all < .4, `${r.id}: ${(100 * same / all).toFixed(0)} % as on the lap before`); for (const k of [1, 2]) assert.ok(n[k] > n[0] * .45 && n[k] < n[0] * 1.6 + 2, `${r.id} set ${k}: ${n[k].toFixed(1)} things for ${n[0].toFixed(1)}`); }
});
test('every row of the other sets is seen in time, leaves a way as wide as three riders, marked by its cups, that can be reached from the last one', () => {
  each((r, list, say) => { const h = list.filter(hard), rows = [];
    for (const q of h) { if (!(q[1] === 'pbike' || q[3] && q[3].told)) assert.ok(RS.inTime(r, q, DIM, ceil), `${say} ${q[1]} at ${q[0]}`); if (['own', 'turnstile', 'flap', 'bollard'].includes(q[1]) || q[3] && q[3].stand) continue; const R = rows[rows.length - 1]; if (R && q[0] - R[0][0] < 5.2) R.push(q); else rows.push([q]); }
    let was = null; for (const R of rows) { const low = q => (DIM[q[1]] || [0, 0, 2])[2] <= .95 && (DIM[q[1]] || [0, 9])[1] < .6, w = T.through(r, R[0][0], R.filter(q => !low(q)), DIM); assert.ok(w[1] - w[0] > 1.3, `${say} at ${R[0][0].toFixed(0)}: ${(w[1] - w[0]).toFixed(2)} m, ${R.map(q => q[1] + q[2].toFixed(1))}`);
      if (was) { assert.ok(R[0][0] - was[0] > 8, `${say} ${was[0]} ${R[0][0]}`); assert.ok(T.reach(r, was[1], w, R[0][0] - was[0] + 2), `${say} from ${was[0].toFixed(0)} to ${R[0][0].toFixed(0)}`); } was = [R[0][0], w]; } });
});
test('nothing of the other sets stands in a column, and no way through leads into one', () => {
  each((r, list, say) => { for (const q of list.filter(q => q[1] !== 'ramp')) { const n = q[1] === 'cups' ? q[3].n || 1 : 1, d = q[1] === 'cups' ? [.35, 1.3 * (n - 1), 1] : DIM[q[1]] || [.5, .5, 1], y = lineAt(r, q[0])[1]; if (q[1] === 'own' || q[3] && (q[3].stand || q[3].y !== undefined)) continue;
    const hit = SOLID[r.id].find(([u, x, hx, hz, y0, y1]) => !(hx < .2 && hz > 2) && y1 > y + .15 && y0 < y + 1.5 && Math.abs(u - q[0]) < hz + d[1] && Math.abs(x - q[2]) < hx + d[0] - .06); assert.ok(!hit, `${say} ${q[1]} at ${q[0].toFixed(1)}, ${q[2].toFixed(1)} in ${hit}`); } });
});
test('the golden cups of the timed runs stand where the way is free, whatever set is up', async () => {
  const { SLOTS } = await import('../../js/roomruns.js'); let n = 0, moved = 0; for (const m of SLOTS.flat()) for (const [d, x] of m.cups?.at || []) { const r = ROOMS.find(q => d >= q.d0 && d < q.d1); if (!r) continue; const u = d - r.d0;
    for (let s = 0; s < 30; s++) { const list = draw(r, s, s % 3), X = T.clearAt(r, u, x, list, DIM); n++; if (Math.abs(X - x) > .1) moved++; assert.ok(Math.abs(X) < lineAt(r, u)[2] - .3); for (const q of list) if (hard(q) && Math.abs(q[0] - u) < 5 && (DIM[q[1]] || [0, 0, 2])[2] > .95) assert.ok(Math.abs(q[2] - X) > (DIM[q[1]] || [.5])[0] + .35, `${r.id} ${u.toFixed(0)}: ${q[1]} at ${q[2].toFixed(1)}, the cup at ${X.toFixed(1)}`); } }
  assert.ok(n > 300 && moved > n * .02 && moved < n * .7, `${moved} of ${n}`);
});
test('people in the rider\'s line are few: about one every 250 m, a thing of the room stands where the others would have, and a way through stays', () => {
  const inline = q => q[1] === 'walk' && !(q[3] && q[3].stand); let m = 0, n = 0, was = 0, things = 0, before = 0;
  for (const r of ROOMS) for (const set of [0, 1, 2]) for (let s = 0; s < N; s++) { if (set && !T.PLACES[r.id]) continue; const l = T.vary(r, MOD[r.id].rows(rng(s * 31 + r.d0), 1 + s % 3), set, { kinds: kinds(r), dims: DIM, ceil, rnd: rng(s * 7 + 1) }), f = T.fewer(r, l, { kinds: kinds(r), dims: DIM, ceil, rnd: rng(s * 13 + 5) });
    const k = f.filter(inline).length; m += r.d1 - r.d0; n += k; was += l.filter(inline).length; before += l.filter(hard).length; things += f.filter(hard).length; assert.ok(k <= Math.ceil((r.d1 - r.d0) / 250), `${r.id}: ${k}`);
    for (const q of f) if (!l.includes(q)) { const row = f.filter(p => hard(p) && Math.abs(p[0] - q[0]) < 4.5), w = T.through(r, q[0], row, DIM); assert.ok(w[1] - w[0] > 1.3, `${r.id} at ${q[0]}: ${(w[1] - w[0]).toFixed(2)}`); assert.ok(RS.inTime(r, q, DIM, ceil)); } }
  assert.ok(m / n > 230, `one every ${(m / n).toFixed(0)} m, it was ${(m / was).toFixed(0)}`); assert.ok(things > before * .85, `${things} things of ${before}`);
});
test('a player\'s first ride has every room as it was laid out by hand on its first lap, however many rooms there are; the next laps bring the other sets', () => {
  for (let i = 0; i < 24; i++) for (const ride of [1, 1124, 9973]) assert.deepEqual([-1, 0, 1, 2].map(lap => T.setOf(i, ride, lap, true)), [0, 0, 1, 2]);
});
