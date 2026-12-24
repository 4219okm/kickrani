import test from 'node:test'; import assert from 'node:assert/strict';
import { Saddle, SADDLE, tuckAt } from '../../js/saddle.js';
const DT = 1 / 60, run = (s, sec, o, f) => { for (let i = 0; i < sec * 60; i++) { const r = s.step(DT, typeof o === 'function' ? o(i * DT) : o); f?.(r, i * DT); } return s.out; };
test('the rider goes down as it gets fast: upright at 100 km/h, tucked at 145, and not all at once', () => {
  assert.equal(tuckAt(27.5), 0); assert.equal(tuckAt(41), 1); assert.ok(tuckAt(33) > .2 && tuckAt(33) < .5); const s = new Saddle(); run(s, 1, { v: 25 }); let was = 0, top = 0; run(s, 3, { v: 42 }, o => { top = Math.max(top, o.low - was); was = o.low; }); assert.ok(was > .95 && top < .07); run(s, 1.5, { v: 42, busy: 1 }); assert.ok(s.out.low < .05, 'round a corner they have other things to do');
});
test('the body never stands still, and never shakes about', () => {
  const s = new Saddle(), G = [], S = []; run(s, 8, { v: 40 }, o => { G.push(o.give); S.push(o.sway); }); for (const [L, a, b] of [[G, .008, .045], [S, .02, .06]]) { const w = Math.max(...L) - Math.min(...L); assert.ok(w > a && w < b, `${w}`); } let j = 0; for (let i = 1; i < G.length; i++) j = Math.max(j, Math.abs(G[i] - G[i - 1])); assert.ok(j < .006, `${j} m a picture`);
});
test('over a bump the knees give and come back, not further than they can', () => {
  const s = new Saddle(); run(s, .5, { v: 32 }); let top = 0, end = 0; run(s, 1.6, t => ({ v: 32, rise: t < .1 ? 3 : t < .2 ? -3 : 0 }), (o, t) => { top = Math.max(top, Math.abs(o.give)); if (t > 1.3) end = Math.max(end, Math.abs(o.give)); }); assert.ok(top > .035 && top < SADDLE.give + .03, `${top}`); assert.ok(end < .03, `${end}`);
  const w = new Saddle(); let m = 0; run(w, 3, t => ({ v: 40, rise: Math.floor(t * 9) % 2 ? 9 : -9 }), o => { m = Math.max(m, Math.abs(o.give)); }); assert.ok(m < SADDLE.give + .03);
});
test('before a leap they sink back, at a jump they dip and push off', () => {
  const s = new Saddle(); run(s, .5, { v: 30 }); const a = { ...run(s, .3, { v: 30, soon: 1 }) }; assert.ok(a.give > .05 && a.back > .03, JSON.stringify(a)); const j = new Saddle(); run(j, .5, { v: 30 }); j.jumped(); let down = 0, up = 0; run(j, .5, { v: 30, air: true }, (o, t) => { if (t < .09) down = Math.max(down, o.give); else up = Math.min(up, o.give); }); assert.ok(down > .04 && up < -.03, `${down} ${up}`);
});
test('slowing sends the hips back, speeding up brings them forward', () => { const s = new Saddle(); run(s, .5, { v: 38 }); run(s, .5, t => ({ v: 38 - 9 * t })); assert.ok(s.out.back > .025); run(s, .7, t => ({ v: 33 + 8 * t })); assert.ok(s.out.back < -.015); });
test('a landing goes through the body: the hips down .18 m at 12 m/s within .08 s and up again .3 s later, then the chest, the head last', () => {
  for (const [v, d] of [[6, .06], [9, .12], [12, .18], [15, .2]]) { const s = new Saddle(); run(s, .6, { v: 30, air: true }); const g0 = s.out.give; s.landed(v); let at = 0, top = 0, end = 0; const pk = { bow: [0, 0], nod: [0, 0] }; run(s, .6, { v: 30 }, (o, t) => { const g = o.give - g0; if (g > top) top = g, at = t; for (const k in pk) if (o[k] > pk[k][0]) pk[k] = [o[k], t]; if (t > .4) end = Math.max(end, Math.abs(g)); });
    assert.ok(Math.abs(top - d) < .03, `${v} m/s: ${top}`); assert.ok(at <= .1, `${v}: down at ${at}`); assert.ok(end < .04, `${v}: ${end}`); assert.ok(pk.bow[1] > at - .001 && pk.nod[1] > pk.bow[1], JSON.stringify(pk)); }
});
test('the knees give in time though the game all but stands still for a moment as the wheels hit', () => {
  const s = new Saddle(); run(s, .6, { v: 30, air: true }); const g = s.out.give; s.landed(12); let t = 0; for (; t < .08; t += 1 / 60) s.step(.12 / 60, { v: 30, real: 1 / 60 }); assert.ok(s.out.give - g > .16, s.out.give - g);
});
