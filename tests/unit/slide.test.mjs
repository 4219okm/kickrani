import test from 'node:test'; import assert from 'node:assert/strict';
import { Slide, SLIDE, Push, Corners, cornerOf, outward, cornerSteer, glance, within } from '../../js/slide.js';
import { steerPush } from '../../js/feel.js'; import { ROOMS } from '../../js/roomplan.js'; import { Way } from '../../js/bend.js';
const DT = 1 / 60, ride = (s, sec, o) => { let e = null; for (let i = 0; i < Math.round(sec * 60); i++) e = s.step(DT, { k: .06, v: 28, push: false, ground: true, ...o }) || e; return e; };
test('only a square corner is slid round: a road that sways is not', () => { assert.equal(cornerOf(.005), 0); assert.equal(cornerOf(-.012), 0); assert.equal(cornerOf(.05), 1); assert.equal(cornerOf(-.05), -1); });
test('a bend carries the rider outward, a square corner harder, the more the faster; never without end', () => {
  assert.ok(outward(4, false) > 0 && outward(-4, false) < 0); assert.ok(outward(55, true) > outward(4, false)); assert.ok(outward(70, true) > 1.5 * outward(35, true)); for (const g of [5, 20, 60, 200]) { assert.ok(Math.abs(outward(g, true)) <= 6); assert.ok(Math.abs(outward(g, false)) <= 1.6); } assert.equal(outward(0, true), 0);
});

// a right corner of L metres ridden at v by someone who does what hand(t, u, metres into the corner) says: a key's side, or { x } for a finger. Half the way: hw
const Q = Math.PI / 2, corner = (hand, { L = 28, v = 29, hw = 3.3, u = 0 } = {}) => {
  const W = new Way([], 7788, { turns: [[100, 100 + L, Q]] }), s = new Slide(), p = new Push(); let d = 100 - v * .5, a = 0, vx = 0, held = 0, was = 0, slid = 0, max = -9, min = 9, pay = null, edge = 0;
  for (let t = 0; d < 100 + L + 4; t += DT) { d += v * DT; const k = W.curve(d), dir = cornerOf(k), h = hand(t, u, d - 100), key = typeof h === 'number' ? h : 0, x = typeof h === 'number' ? undefined : h.x; held = key && key === was ? held + DT : 0; was = key;
    const top = 5.8, r = Math.min(1, held / .5), want = x === undefined ? key * top * (.34 + .66 * r * r * (3 - 2 * r)) : Math.sign(x - u) * Math.min(top, 6.5 * Math.abs(x - u)); const push = p.step(DT, { dir, key, held, x, hw });
    const e = s.step(DT, { k, push, v, ground: true }); if (e) { pay = e; held = 0; }   // (as main.js has it: the hand's push starts afresh after a slide)
    const to = dir ? cornerSteer({ want, dir, g: v * v * k, on: s.on, u, vx, hw, to: x }) : want; [vx, a] = steerPush(vx, a, to, 11, DT); u += vx * DT; if (Math.abs(u) > hw) { u = Math.sign(u) * hw; vx = 0; edge = edge || Math.sign(u); } slid = Math.max(slid, s.on); if (d > 100) { max = Math.max(max, u); min = Math.min(min, u); } }
  return { u, max, min, slid, pay, edge };
};
test('hands off: slow it is ridden round, fast it runs wide into the outer wall', () => {
  const slow = corner(() => 0, { v: 17 }), fast = corner(() => 0, { v: 29 }), wide = corner(() => 0, { v: 36, L: 40, hw: 4 }); assert.equal(slow.edge, 0, `${slow.min}`); assert.ok(slow.min < -1, 'but wide'); assert.equal(fast.edge, -1, `${fast.min}`); assert.equal(wide.edge, -1); for (const r of [slow, fast]) { assert.equal(r.slid, 0); assert.equal(r.pay, null); }
});
test('held into it from its start to its end the rider slides round inside the middle, and never onto the inner kerb', () => {
  for (const [L, v, hw] of [[26, 27, 4], [28, 29, 3.3], [30, 31, 3], [40, 36, 4], [64, 40, 3.6]]) for (const from of [-4, 0, 3]) { const r = corner((t, u, s) => s > from && s < L ? 1 : 0, { L, v, hw }); assert.ok(r.slid === 1 && r.edge === 0, `${L} m at ${v}: ${JSON.stringify(r)}`); assert.ok(r.max < hw - .9, `${L} m: ${r.max.toFixed(2)} of ${hw}`); assert.equal(r.pay.level, 2); }
});
test('a finger that rests is no push: no slide, no pay, and at speed it is carried off its line; moved to the inside it slides', () => {
  const rest = corner(() => ({ x: 0 })); assert.equal(rest.slid, 0); assert.equal(rest.pay, null); assert.ok(rest.min < -1, `${rest.min}`); const calm = corner(() => ({ x: 0 }), { v: 17 }); assert.ok(calm.min > -.5, `slow it holds the line: ${calm.min}`);
  const push = corner((t, u, s) => ({ x: s < -3 ? 0 : Math.min(1.8, (s + 3) * .3) })); assert.equal(push.slid, 1); assert.equal(push.pay.level, 2); assert.ok(push.max < 2 && push.edge === 0); assert.equal(corner((t, u, s) => ({ x: s < -3 ? 0 : -1.5 })).slid, 0, 'moved the other way');
});
test('a tap is no push either', () => { const r = corner((t, u, s) => s > 4 && s < 6 ? 1 : 0); assert.equal(r.slid, 0); });
test('held into the corner the scooter steps out, let go it comes back', () => {
  const s = new Slide(); ride(s, .3, { push: true }); assert.ok(s.on > .95 && s.dir === 1 && s.yaw > .3); ride(s, .5); assert.ok(s.on < .05);
  const l = new Slide(); ride(l, .3, { k: -.06, push: true }); assert.ok(l.on > .95 && l.dir === -1 && l.yaw < -.3);
});
test('a corner held all the way pays best, half of it or one that touched the wall a little, a touch nothing; it is paid once, at its end', () => {
  const run = (hold, wide) => { const s = new Slide(); assert.equal(ride(s, hold, { push: true }), null); s.wide = wide; assert.equal(ride(s, 1 - hold), null); const e = ride(s, .2, { k: 0 }); assert.equal(ride(s, 1, { k: 0 }), null); return e; };
  const a = run(.95), b = run(.5), c = run(.1), w = run(.95, true); assert.equal(a.level, 2); assert.equal(b.level, 1); assert.equal(c, null); assert.equal(w.level, 1); assert.ok(a.kick > b.kick && a.pts > b.pts && b.kick > 0);
});
test('it scrubs off speed while it lasts and gives back more than that at the end', () => {
  const s = new Slide(); let lost = 0; for (let i = 0; i < 60; i++) { s.step(DT, { k: .06, v: 28, push: true, ground: true }); lost += s.drag * DT; } const e = ride(s, .1, { k: 0 }); assert.ok(lost > 2 && lost < 7, `${lost}`); assert.ok(e.kick >= lost, `${e.kick} for ${lost}`);
});
test('in the air, on foot and hardly rolling nothing slides', () => { for (const o of [{ ground: false }, { v: 6 }]) { const s = new Slide(); assert.equal(ride(s, .8, { push: true, ...o }), null); assert.equal(s.on, 0); assert.equal(s.drag, 0); } });
test('two corners one after the other the other way round are two slides', () => { const s = new Slide(); ride(s, .9, { push: true }); const e = s.step(DT, { k: -.06, v: 28, push: true, ground: true }); assert.equal(e.level, 2); ride(s, .3, { k: -.06, push: true }); assert.equal(s.dir, -1); });
test('the pace of a corner: braked for in time, free again before it ends, and at it the view turns about 100 degrees a second at most', () => {
  for (const r of ROOMS) { if (!(r.corners || []).length) continue; const T = r.corners, C = new Corners(T, 7788), W = new Way([], 7788, { turns: T }); let v = 42, was = null, top = 0, at = 0, slow = null;
    for (let d = -100; d < r.d1 - r.d0 + 60; d += v * DT) { const p = C.pace(d); if (slow !== null && slow < 99 && p < slow) assert.ok((slow - p) / DT < 9.5, `${r.id}: brakes ${(slow - p) / DT} m/s² at ${d}`); slow = p; v = Math.min(42, p, v + 12 * DT); const w = C.even(d), e = W.heading(d) + (w ? glance(x => W.heading(x), d, w) : 0); if (was !== null && Math.abs(e - was) / DT > top) { top = Math.abs(e - was) / DT; at = d; } was = e; if (w) assert.ok(Math.abs(e - W.heading(d)) < .26, `${r.id}: looks ${(e - W.heading(d)) * 57.3} degrees aside at ${d}`); }
    assert.ok(top * 57.3 < 110, `${r.id}: ${(top * 57.3).toFixed(0)} degrees a second at ${at.toFixed(0)}`); }
});
test('the rider never leaves the picture, and nothing jumps as the camera takes them along', () => {
  const m = .22; assert.equal(within(.05, m), .05); let was = 0; for (let a = 0; a < 2; a += .01) { const w = within(a, m); assert.ok(w < m + 1e-9 && w >= was && w - was <= .01 + 1e-9); assert.equal(within(-a, m), -w); was = w; } assert.ok(was > m * .97);
});
test('a corner may keep a pace of its own: longer at the same pace turns calmer; without one it is ridden the faster the longer it is', () => {
  const at = t => new Corners([t], 7788).pace(110), top = ([a, b, r, v]) => { const C = new Corners([[a, b, r, v]], 7788), W = new Way([], 7788, { turns: [[a, b, r, v]] }), e = d => W.heading(d) + glance(x => W.heading(x), d, C.even(d)); let m = 0; for (let d = a - 20; d < b + 10; d += .5) m = Math.max(m, Math.abs(e(d + .5) - e(d)) / .5 * Math.min(42, C.pace(a + 1))); return m; };
  assert.ok(at([100, 142, Q]) > 44 && Math.abs(at([100, 142, Q, 27.5]) - 27.5) < 1e-9 && at([100, 126, Q, 99]) < 28); assert.ok(top([100, 142, Q, 27.5]) < top([100, 126, Q]) * .8, `${top([100, 142, Q, 27.5])} ${top([100, 126, Q])}`);
});
test('the side of the next corner is known in time to go round to it', () => { const C = new Corners([[100, 130, Q], [200, 230, -Q]], 7788); assert.equal(C.next(0), 0); assert.equal(C.next(20), 1); assert.equal(C.next(115), 1); assert.equal(C.next(135), -1); assert.equal(C.next(240), 0); });
