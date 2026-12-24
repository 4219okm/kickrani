import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ROOMS, lineAt, cutIn, cornersOf } from '../../js/roomplan.js';
const LOOP = 7788, S = s => 6958 + s, src = readFileSync(new URL('../../js/course.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../../js/main.js', import.meta.url), 'utf8'), TURNS = new Function('CO', 'return ' + main.match(/const TURNS = (\[\[[\s\S]*?\]\]);/)[1])({ S });
test('rooms lie in order, none over another, and each starts and ends on the street or on its neighbour', () => {
  ROOMS.forEach((r, i) => { const L = r.d1 - r.d0, a = lineAt(r, 0), b = lineAt(r, L - 1e-6), p = ROOMS[i - 1], q = ROOMS[i + 1]; assert.ok(L >= 130 && L <= 480, r.id); if (p) assert.ok(r.d0 >= p.d1, r.id); const [x0, h0] = r.enter || [0, 0]; assert.ok(Math.abs(a[0] - x0) < .01 && Math.abs(b[0]) < .01, r.id + ' middle');
    if (!p || p.d1 !== r.d0) assert.ok(Math.abs(a[1] - h0) < .01, r.id + ' starts at street height'); else { const e = lineAt(p, p.d1 - p.d0 - 1e-6); assert.ok(Math.abs(e[1] - a[1]) < .02, `${p.id} -> ${r.id}: ${e[1]} ${a[1]}`); }
    if (!q || q.d0 !== r.d1) assert.ok(Math.abs(b[1]) < .02, r.id + ' ends at street height'); });
});
test('the way through a room is wide enough to ride and never steeper than a rider can take, but for its ledges', () => {
  for (const r of ROOMS) { const J = r.keys.filter(k => k[4] === 'j').map(k => k[0]); for (let u = 0; u < r.d1 - r.d0; u += 1) { const [x, y, hw] = lineAt(r, u), [x1, y1] = lineAt(r, u + 1); assert.ok(hw >= 2.6 && hw <= 6, `${r.id} ${u} half width ${hw}`); assert.ok(Math.abs(x1 - x) < .35, `${r.id} ${u} aside ${x1 - x}`); if (J.some(j => j - 1 >= u - .01 && j - 1 <= u + 1.01)) continue;  assert.ok(Math.abs(y1 - y) < .32, `${r.id} ${u} slope ${y1 - y}`); } }
});
test('corners are square (or a curl of three quarters round), lie inside their room, and take 1 to 1.6 s at the room\'s pace (a wide sweep in the park and the curl may take longer)', () => {
  for (const r of ROOMS) { let was = -1; for (const [a, b, t] of r.corners || []) { assert.ok(a >= 0 && b <= r.d1 - r.d0 && a >= was, r.id); was = b; assert.ok([1, 3].some(q => Math.abs(Math.abs(t) - q * Math.PI / 2) < 1e-6), r.id); const s = (b - a) / r.vmax; assert.ok(s > .75 && s < 3.4, `${r.id} ${s}`); } }
});
test('a gentle swing goes aside and comes back: no corner, and nothing of it is left at the end', () => { for (const r of ROOMS) if (r.swing) { let sum = 0, was = 0; for (const [a, b, t] of r.swing) { assert.ok(a >= was && b <= r.d1 - r.d0, r.id); was = b; sum += t; assert.ok(Math.abs(t) < .7 && (b - a) / Math.abs(t) > 40, r.id); } assert.ok(Math.abs(sum) < 1e-9, r.id); } });
test('판교 lies the right way round behind the rooms: together they turn as far as the road there did', () => {
  const sum = T => T.reduce((s, t) => s + t[2], 0), A = cornersOf(TURNS), B = TURNS, upto = (T, d) => sum(T.filter(t => t[1] <= d)), whole = x => Math.abs(x / (Math.PI * 2) - Math.round(x / (Math.PI * 2))) < 1e-6;
  // wherever the rider is out on the street between groups of rooms, the heading is the old one (or whole turns from it)
  for (const d of [900, 1900, 2300, 4300, 4870, 6958, 7788]) assert.ok(whole(upto(A, d) - upto(B, d)), `at ${d}: ${upto(A, d)} for ${upto(B, d)}`);
});
test('gaps are leapt from a ledge', () => { for (const r of ROOMS) for (const [a, b] of r.leaps || []) { assert.ok(b - a >= 8 && b - a <= 60, r.id); assert.ok(r.keys.some(k => k[4] === 'j' && Math.abs(k[0] - a) < .6), `${r.id} ${a} has no ledge`); } });

test('the hours of the lap: they only go on, the light changes in a jump only below ground, elsewhere the sun walks slowly', async () => {
  const { HOURS, hourAt } = await import('../../js/roomplan.js'); const dark = d => ROOMS.some(r => r.deep && d >= r.d0 + 8 && d <= r.d1 - 8); let was = hourAt(0);
  const L3 = 3 * 7788; assert.ok(Math.abs(hourAt(L3 - 1e-6)[0] % 1 - hourAt(0)[0] % 1) < 1e-3 && Math.abs(hourAt(L3 - .01)[1] - hourAt(0)[1]) < .5, 'three laps on it is the first again');   // the second and the third have hours of their own
  for (let d = 4; d < 6508; d += 4) { const h = hourAt(d); assert.ok(h[0] >= was[0] - 1e-9, d); if (!dark(d) && !dark(d - 4)) { assert.ok(h[0] - was[0] < .007, `${d} hour ${h[0] - was[0]}`); assert.ok(Math.abs(h[1] - was[1]) < .5, `${d} sun ${h[1] - was[1]}`); } was = h; }
  const t = d => hourAt(d)[0] % 1; assert.ok(t(2450) > .4 && t(2540) < .5, 'a clear afternoon on the hill'); assert.ok(t(2700) > .59 && t(2880) < .64, 'sunset over the roofs'); assert.ok(t(3000) > .65 && t(3300) < .69, 'the last pink light in the park'); assert.ok(t(3720) < .1, 'morning at the building site'); assert.ok(t(5500) > .5 && t(5600) < .58, 'the low sun on the glass bridge'); assert.ok(t(6300) > .75 && t(6300) < .93, 'night in the wood'); assert.ok(HOURS.length > 8);
});

test('no car is sent to a room it could not turn off in front of: a room without a street across it (street: 0) has none coming up to it', async () => {
  const { noCars } = await import('../../js/roomplan.js'), R = [{ id: 'a', d0: 100, d1: 300 }, { id: 'b', d0: 700, d1: 900, street: 0 }];
  assert.ok(noCars(690, false, R) && noCars(520, false, R) && !noCars(480, false, R) && !noCars(690, true, R), 'ours stay away from its near end');
  assert.ok(noCars(910, true, R) && !noCars(1110, true, R) && !noCars(910, false, R), 'and those that come toward the rider from its far end');
  assert.ok(!noCars(90, false, R) && !noCars(310, true, R), 'a room with a street before it keeps its cars'); assert.equal(ROOMS.find(r => r.id === 'sunken').street, 0);
});
test('the hours of a ride: they only go on, the light changes in a jump only below ground, elsewhere the sun walks slowly', async () => {
  const { HOURS, hourAt } = await import('../../js/roomplan.js'), L = 7788, dark = d => { const m = ((d % L) + L) % L; return ROOMS.some(r => r.deep && m >= r.d0 + 8 && m <= r.d1 - 8); }; let was = hourAt(-1100);
  for (let d = -1096; d < 4 * L; d += 4) { const h = hourAt(d), on = ((h[0] - was[0]) % 1 + 1) % 1; assert.ok(on < .5, `${d}: from ${was[0]} back to ${h[0]}`); if (!dark(d) && !dark(d - 4)) { assert.ok(on < .007, `${d} hour ${on}`); assert.ok(Math.abs(h[1] - was[1]) < .5, `${d} sun ${h[1] - was[1]}`); } was = h; }
  assert.ok(Math.abs(hourAt(L - 1e-6)[0] % 1 - hourAt(L)[0] % 1) < 1e-3, 'on over the lap\'s end'); for (const d of [100, 2700, 5500]) assert.ok(Math.abs(hourAt(d)[0] % 1 - hourAt(d + 3 * L)[0] % 1) < 1e-9, 'the fourth lap is the first again');
});
test('the same places in another light on the second lap and on the third: dusk and night, then daybreak', async () => {
  const { hourAt } = await import('../../js/roomplan.js'), L = 7788, t = (d, lap) => hourAt(d + (lap - 1) * L)[0] % 1, out = ROOMS.filter(r => !r.deep);
  for (const r of out) { const m = (r.d0 + r.d1) / 2, a = t(m, 1), b = t(m, 2), c = t(m, 3); if (r.id !== 'grove') { assert.ok(b > .62 && b < .93, `${r.id} lap 2: ${b}`); assert.ok(Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) > .1 || r.id === 'park', `${r.id} ${a} ${b}`); } else assert.ok(b > .93, 'the wood sees the first light'); assert.ok(c > .93 || c < .11, `${r.id} lap 3: ${c}`); }
});
test('what lies beyond closed walls is hidden only while the way out cannot be seen: the loading yard\'s behind its corner, the underpass\'s above its steps', async () => {
  const { wayOut, roomsTill } = await import('../../js/roomplan.js'), { Way } = await import('../../js/bend.js');
  for (const r of ROOMS) if (r.out) { const [a, from, at, w] = r.out; assert.ok(a < from && from < at && at <= r.d1 - r.d0 && w >= lineAt(r, at)[2], r.id); assert.equal(wayOut(r, a - 1), null); assert.equal(wayOut(r, at - 5), null, 'close to it all is shown'); assert.ok(wayOut(r, from - 1).shut && !wayOut(r, from).shut); assert.equal(wayOut(r, from).ahead, at - from); }
  { const m = ROOMS.find(r => r.id === 'mall'), n = ROOMS[ROOMS.indexOf(m) + 1]; assert.ok(m.d0 + 230 + roomsTill(m, 230) > n.d0 + 16, 'the next room begins in sight'); assert.equal(roomsTill(m, 100), m.out[2] - 100, 'none past the way out before that is seen'); assert.equal(roomsTill(null, 0), 1e9); assert.equal(roomsTill(ROOMS.find(r => r.id === 'alley'), 10), 1e9); }
  assert.equal(wayOut(ROOMS.find(r => r.id === 'alley'), 60), null); assert.equal(wayOut(null, 0), null);
  // the yard: no straight line from the passage (5.2 m to its walls, 11 in the hall) to the shutter before `from`
  const r = ROOMS.find(q => q.id === 'dock'), W = new Way([], LOOP, { turns: cornersOf([], [r]) }), put = (x, u) => { const d = r.d0 + u, h = W.at(W.H, d); return [W.at(W.X, d) + x * Math.cos(h), W.at(W.F, d) - x * Math.sin(h), h]; };
  const mid = []; for (let u = 30; u <= 147; u += .5) mid.push([...put(0, u), u > 92 && u < 126 ? 11 : 5.2]); const inside = (x, y) => mid.some(([a, b, h, w]) => { const p = x - a, q = y - b; return Math.abs(p * Math.sin(h) + q * Math.cos(h)) <= .5 && Math.abs(p * Math.cos(h) - q * Math.sin(h)) <= w; });
  const free = u => [-4, 0, 4].some(x => [-4.6, 0, 4.6].some(t => { const [a, b] = put(x, u), [c, d] = put(t, r.out[2]), n = Math.ceil(Math.hypot(c - a, d - b)); for (let i = 1; i < n; i++) if (!inside(a + (c - a) * i / n, b + (d - b) * i / n)) return false; return true; }));
  for (let u = r.out[0]; u < r.out[1]; u += 3) assert.ok(!free(u), `the shutter is seen from ${u}`); assert.ok(free(80), 'and seen after the corner');
  // the underpass: from an eye 1.6 m over its floor the ceiling's edge at the steps hides all that stands on the street above them
  const q = ROOMS.find(o => o.id === 'link'), eye = lineAt(q, 60)[1] + 1.6, edge = -.4, top = 116; const u = q.out[1] - 4; assert.ok(edge + (edge - eye) / (q.out[2] - u) * (top - q.out[2]) < 0);
});
test('the department store: up to its first floor and down again, one long leap in slow motion, a square corner each way; it begins and ends at street height', () => {
  const m = ROOMS.find(r => r.id === 'mall'), y = u => lineAt(m, u)[1], L = m.d1 - m.d0, [[a, b, lift, slow]] = m.leaps; assert.equal(y(0) + y(L - .01), 0);
  assert.ok(y(a - 2) >= 6 && y(b) < y(a - 2) - 1.5 && y(b) > 3, 'from the gallery onto the stage'); assert.ok(b - a >= 25 && lift >= 5 && slow > .3 && slow < 1, 'the longest leap, the longest look at it'); assert.deepEqual(m.corners.map(c => Math.sign(c[2])), [1, -1]);
});
