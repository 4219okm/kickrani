import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ROOMS, lineAt, cutIn, cornersOf } from '../../js/roomplan.js';
const LOOP = 7788, S = s => 6958 + s, src = readFileSync(new URL('../../js/course.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../../js/main.js', import.meta.url), 'utf8'), TURNS = new Function('CO', 'return ' + main.match(/const TURNS = (\[\[[\s\S]*?\]\]);/)[1])({ S });
test('rooms lie in order, none over another, and each starts and ends on the street or on its neighbour', () => {
  ROOMS.forEach((r, i) => { const L = r.d1 - r.d0, a = lineAt(r, 0), b = lineAt(r, L - 1e-6), p = ROOMS[i - 1], q = ROOMS[i + 1]; assert.ok(L >= 150 && L <= 480, r.id); if (p) assert.ok(r.d0 >= p.d1, r.id); assert.ok(Math.abs(a[0]) < .01 && Math.abs(b[0]) < .01, r.id + ' middle');
    if (!p || p.d1 !== r.d0) assert.ok(Math.abs(a[1]) < .01, r.id + ' starts at street height'); else { const e = lineAt(p, p.d1 - p.d0 - 1e-6); assert.ok(Math.abs(e[1] - a[1]) < .02, `${p.id} -> ${r.id}: ${e[1]} ${a[1]}`); }
    if (!q || q.d0 !== r.d1) assert.ok(Math.abs(b[1]) < .02, r.id + ' ends at street height'); });
});
test('the way through a room is wide enough to ride and never steeper than a rider can take, but for its ledges', () => {
  for (const r of ROOMS) { const J = r.keys.filter(k => k[4] === 'j').map(k => k[0]); for (let u = 0; u < r.d1 - r.d0; u += 1) { const [x, y, hw] = lineAt(r, u), [x1, y1] = lineAt(r, u + 1); assert.ok(hw >= 2.6 && hw <= 6, `${r.id} ${u} half width ${hw}`); assert.ok(Math.abs(x1 - x) < .35, `${r.id} ${u} aside ${x1 - x}`); if (J.some(j => j - 1 >= u - .01 && j - 1 <= u + 1.01)) continue;  assert.ok(Math.abs(y1 - y) < .32, `${r.id} ${u} slope ${y1 - y}`); } }
});
test('corners are square, lie inside their room, and take 1 to 1.6 s at the room\'s pace (a wide sweep in the park may take longer)', () => {
  for (const r of ROOMS) { let was = -1; for (const [a, b, t] of r.corners || []) { assert.ok(a >= 0 && b <= r.d1 - r.d0 && a >= was, r.id); was = b; assert.ok(Math.abs(Math.abs(t) - Math.PI / 2) < 1e-6, r.id); const s = (b - a) / r.vmax; assert.ok(s > .75 && s < 3.4, `${r.id} ${s}`); } }
});
test('판교 lies the right way round behind the rooms: together they turn as far as the road there did', () => {
  const sum = T => T.reduce((s, t) => s + t[2], 0), A = cornersOf(TURNS), B = TURNS, upto = (T, d) => sum(T.filter(t => t[1] <= d)), whole = x => Math.abs(x / (Math.PI * 2) - Math.round(x / (Math.PI * 2))) < 1e-6;
  // wherever the rider is out on the street between groups of rooms, the heading is the old one (or whole turns from it)
  for (const d of [900, 1900, 2300, 4300, 4870, 6958, 7788]) assert.ok(whole(upto(A, d) - upto(B, d)), `at ${d}: ${upto(A, d)} for ${upto(B, d)}`);
});
test('gaps are leapt from a ledge', () => { for (const r of ROOMS) for (const [a, b] of r.leaps || []) { assert.ok(b - a >= 8 && b - a <= 60, r.id); assert.ok(r.keys.some(k => k[4] === 'j' && Math.abs(k[0] - a) < .6), `${r.id} ${a} has no ledge`); } });

test('the hours of the lap: they only go on, the light changes in a jump only below ground, elsewhere the sun walks slowly', async () => {
  const { HOURS, hourAt } = await import('../../js/roomplan.js'); const dark = d => ROOMS.some(r => r.deep && d >= r.d0 + 8 && d <= r.d1 - 8); let was = hourAt(0);
  assert.ok(Math.abs(hourAt(7788 - 1e-6)[0] - hourAt(0)[0] - 2) < 1e-3 && Math.abs(hourAt(7787.99)[1] - hourAt(0)[1]) < .5, 'the lap closes');
  for (let d = 4; d < 7788; d += 4) { const h = hourAt(d); assert.ok(h[0] >= was[0] - 1e-9, d); if (!dark(d) && !dark(d - 4)) { assert.ok(h[0] - was[0] < .007, `${d} hour ${h[0] - was[0]}`); assert.ok(Math.abs(h[1] - was[1]) < .5, `${d} sun ${h[1] - was[1]}`); } was = h; }
  const t = d => hourAt(d)[0] % 1; assert.ok(t(2450) > .4 && t(2540) < .5, 'a clear afternoon on the hill'); assert.ok(t(2700) > .59 && t(2880) < .64, 'sunset over the roofs'); assert.ok(t(3000) > .65 && t(3300) < .69, 'the last pink light in the park'); assert.ok(t(3720) < .1, 'morning at the building site'); assert.ok(t(5500) > .5 && t(5600) < .58, 'the low sun on the glass bridge'); assert.ok(t(6300) > .75 && t(6300) < .93, 'night in the wood'); assert.ok(HOURS.length > 8);
});

test('no car is sent to a room it could not turn off in front of: a room without a street across it (street: 0) has none coming up to it', async () => {
  const { noCars } = await import('../../js/roomplan.js'), R = [{ id: 'a', d0: 100, d1: 300 }, { id: 'b', d0: 700, d1: 900, street: 0 }];
  assert.ok(noCars(690, false, R) && noCars(520, false, R) && !noCars(480, false, R) && !noCars(690, true, R), 'ours stay away from its near end');
  assert.ok(noCars(910, true, R) && !noCars(1110, true, R) && !noCars(910, false, R), 'and those that come toward the rider from its far end');
  assert.ok(!noCars(90, false, R) && !noCars(310, true, R), 'a room with a street before it keeps its cars'); assert.equal(ROOMS.find(r => r.id === 'sunken').street, 0);
});
