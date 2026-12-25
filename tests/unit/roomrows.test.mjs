import test from 'node:test'; import assert from 'node:assert/strict';
import { RP, RS, MOD, DIM, THINGS, rng, ceil } from './rooms-node.mjs';
import { tight } from '../../js/tightline.js';
const { ROOMS, lineAt } = RP, hard = q => q[1] !== 'cups' && q[1] !== 'ramp', SEEDS = 60, each = fn => { for (const r of ROOMS) for (let s = 1; s <= SEEDS; s++) fn(r, RS.lay(r, MOD[r.id].rows(rng(s * 31 + (s % 3) * 977 + r.d0), s % 3), DIM, ceil), s); };
test('nothing stands or moves in a room that is not in sight for 1.2 seconds at the pace ridden there, unless it announces itself', () => {
  let n = 0; each((r, list, s) => { for (const q of list.filter(hard)) { n++; if (q[1] === 'pbike' || q[3] && q[3].told) continue; const t = RS.timeTo(r, q, DIM, ceil); assert.ok(t >= RS.SIGHT - 1e-6, `${r.id} ${q[1]} at ${q[0].toFixed(1)}: ${t.toFixed(2)} s (seed ${s})`); } }); assert.ok(n > 5000, String(n));
});
test('the pace it is judged by is one really ridden: well over what the room is laid out for', () => { for (const r of ROOMS) assert.ok(RS.PACE[r.id] >= r.vmax, r.id); assert.ok(RS.pace({ vmax: 30 }) > 35 && RS.pace(null) > 30); });
test('whatever a row asks for, somebody makes: the things a room borrows from another one too', () => {
  const made = new Set(['cups', 'ramp', 'walk', 'pbike', 'robot', 'cone', 'car', 'own', ...Object.keys(THINGS)]); each((r, list) => { for (const q of list) assert.ok(made.has(q[1]), `${r.id} ${q[1]} at ${q[0].toFixed(1)}`); });
});
test('every room still has something to go round, and its rows have room between them', () => {
  const N = {}; each((r, list) => { const h = list.filter(hard); N[r.id] = (N[r.id] || 0) + h.length / SEEDS; const rows = []; for (const q of h) if (!rows.length || q[0] - rows[rows.length - 1] > 6) rows.push(q[0]); for (let i = 1; i < rows.length; i++) assert.ok(rows[i] - rows[i - 1] > 8, `${r.id} ${rows[i - 1]} ${rows[i]}`); });
  for (const r of ROOMS) assert.ok(N[r.id] >= Math.min(4, (r.d1 - r.d0) / 75), `${r.id} ${N[r.id]}`);   // a short room has fewer
});
test('a row always leaves one way through: a gap as wide as a rider with room to spare, or something low to jump', () => {
  each((r, list, s) => { for (const q of list.filter(hard)) { const at = list.filter(p => hard(p) && Math.abs(p[0] - q[0]) < 2.6), hw = lineAt(r, q[0])[2]; if (at.some(p => p[1] === 'own' || p[1] === 'turnstile')) continue;   // gates and booths have lanes of their own
    const iv = at.map(p => { const h = (DIM[p[1]] || [.5])[0] + .3; return [p[2] - h, p[2] + h, (DIM[p[1]] || [0, 0, 1])[2]]; }).sort((a, b) => a[0] - b[0]); let x = -hw, best = 0; for (const [a, b] of iv) { best = Math.max(best, a - x); x = Math.max(x, b); } best = Math.max(best, hw - x);
    assert.ok(best > .5 || at.some(p => (DIM[p[1]] || [0, 0, 2])[2] <= 1.05), `${r.id} ${q[1]} at ${q[0].toFixed(1)}: ${best.toFixed(2)} m (seed ${s})`); } });
});
test('a row that would come too suddenly is put where it is seen, or left out; its cups stay', () => {
  const alley = ROOMS.find(r => r.id === 'alley'), in1 = [[99, 'crates', -2.1], [100, 'board', 0], [99, 'cups', 2.1, { n: 4 }]], far = RS.lay(alley, in1, DIM, ceil); assert.equal(far.length, 3); assert.ok(far[0][0] >= 112 && far[1][0] - far[0][0] === 0 || far.every(q => q[0] >= 112), JSON.stringify(far));
  const near = RS.lay(alley, [...in1, [122, 'bins', 0]], DIM, ceil); assert.deepEqual(near.map(q => q[1]), ['cups', 'bins'], 'no room before the next one'); assert.equal(near[0][0], 99);
  assert.deepEqual(RS.lay(alley, [[40, 'crates', 0]], DIM, ceil), [[40, 'crates', 0]], 'on the straight it stays where it was put');
});
test('what stands round a corner is seen late, on the straight early', () => {
  const r = ROOMS.find(q => q.id === 'alley'), t = u => RS.seenFor(r.d0 + u, 0, 1, 33, 0, null, r); assert.ok(t(99) < 1); assert.ok(t(45) > 1.4); assert.ok(RS.seenFor(r.d0 + 99, 0, 1, 20, 0, null, r) > t(99), 'slower: longer'); const h = ROOMS.find(q => q.id === 'park'); assert.ok(RS.seenFor(h.d0 + 20, 0, 1, 41, 0, null, h) < .8, 'under a ledge');
});
test('who moves on the way is met where their row lies, whatever pace the rider keeps', () => {
  for (const own of [-1.25, 1.25, -3, 3, -5, -3.4]) for (const speed of [24, 34, 46, 58]) {
    let from = 0, d = RS.startAt(340, own, 340, 42), v = own, met = null; const start = d; for (let i = 0; i < 4000 && met === null; i++) { v = RS.meetPace({ d, v: own, was: v, D: 340, from, speed }); assert.ok(Math.sign(v) === Math.sign(own) && Math.abs(v) <= Math.abs(own) * 1.61 && Math.abs(v) >= Math.abs(own) * .44); d += v / 60; from += speed / 60; if (from >= d) met = d; }
    assert.ok(Math.abs(met - 340) < (Math.abs(own) > 3.2 ? 9 : 4), `${own} m/s, ridden at ${speed}: met ${(met - 340).toFixed(1)} m off, set out ${(start - 340).toFixed(1)}`);
  }
});
test('no gap at the edge of the way that looks open and is not: what stands near the edge stands at it, or leaves room for a rider', () => {
  each((r, list, s) => { for (const q of list.filter(hard)) { const d = DIM[q[1]]; if (!d || ['own', 'car', 'turnstile', 'flap', 'bollard'].includes(q[1])) continue; const hw = lineAt(r, q[0])[2], g = hw - Math.abs(q[2]) - d[0]; assert.ok(g < .16 || g > .59, `${r.id} ${q[1]} at ${q[0].toFixed(1)}, ${q[2].toFixed(2)}: ${g.toFixed(2)} m to the edge (seed ${s})`); } });
});
test('the low fences on the footbridge stand edge to edge across the way, but for one lane without', () => {
  const r = ROOMS.find(q => q.id === 'sky'); for (let s = 1; s <= SEEDS; s++) { const h = RS.lay(r, MOD.sky.rows(rng(s * 31 + r.d0), 0), DIM, ceil).filter(q => q[1] === 'mend').map(q => q[2]).sort((a, b) => a - b), hw = lineAt(r, 184)[2], w = DIM.mend[0]; assert.equal(h.length, 3);
    const gaps = []; let x = -hw; for (const c of [...h, hw + w]) { if (c - w - x > .12) gaps.push(c - w - x); x = c + w; } assert.equal(gaps.length, 1, h.join()); assert.ok(gaps[0] > 1.5, gaps.join()); }
});
// ---- the tight side ----
const HOLDS = new Set(['walk', 'pbike', 'robot', 'own', 'car']);
test('beside about every second row a pink line passes close by something, never through it, never along a person', () => {
  const N = {}, R = {}; each((r, list, s) => {
    const pink = tight(r, list, DIM, rng(s * 53 + r.d0)), h = list.filter(hard); N[r.id] = (N[r.id] || 0) + pink.length / SEEDS; let n = 0, was = -99; for (const q of h) if (q[0] - was > 13) { n++; was = q[0]; } R[r.id] = (R[r.id] || 0) + n / SEEDS;
    for (const [u, k, x, o] of pink) { assert.equal(k, 'berry'); assert.equal(o.n, 3); const say = `${r.id} ${u.toFixed(1)}, ${x.toFixed(2)} (seed ${s})`; let near = 9; assert.ok(Math.abs(x) <= lineAt(r, u)[2] - .1, say);
      for (const q of h) { const d = DIM[q[1]] || [.5, .5, 1]; if (Math.abs(q[0] - u) > 3 + d[1]) continue; near = Math.min(near, Math.abs(q[2] - x) - d[0] - .28); } assert.ok(near >= .12 && near <= .75, `${say}: ${near.toFixed(2)} m off`);
      assert.ok(!h.some(q => HOLDS.has(q[1]) && Math.abs(q[0] - u) < 12 && Math.abs(q[2] - x) < 1.8), say + ' beside somebody'); assert.ok(!list.some(q => q[1] === 'cups' && Math.abs(q[0] - u) < 7 && Math.abs(q[2] - x) < .95), say + ' among the other cups'); }
  });
  let a = 0, b = 0; for (const r of ROOMS) { a += N[r.id]; b += R[r.id]; assert.ok(N[r.id] >= .5, `${r.id} ${N[r.id].toFixed(2)}`); } assert.ok(a / b > .25 && a / b < .6, `${a.toFixed(1)} lines beside ${b.toFixed(1)} rows`);
});
