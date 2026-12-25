// Tricks, rails, carving and the chain, as a player meets them on the classic ride (js/moves.js, js/lines.js).
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const go = (p, f, a) => p.evaluate(f, a);
const ride = p => go(p, () => { __K.start(1000); __K.setAuto(false); __K.sim(.5); __K.clearAhead(); __K.P.inv = 99; });

test('trickAndLanding: a spin turned in time lands clean, pays into the chain and gives speed; one cut short loses the chain', () => withGame(async p => {
  await ride(p);
  const a = await go(p, () => { const K = __K; K.P.vy = 13; K.P.air = true; K.P.jumps = 1; K.RD.air = 0; K.RD.big = 1; K.sim(.1); const ok = K.trick('spinR'); K.sim(.25); const mid = K.MV.yaw; K.sim(3 - .35); return { ok, mid, n: K.MV.n, air: K.P.air, flow: K.MV.flow }; });
  assert.equal(a.ok, true); assert.ok(Math.abs(a.mid) > 1, String(a.mid)); assert.equal(a.air, false); assert.ok(a.n >= 1, JSON.stringify(a)); assert.ok(a.flow > 0);
  const b = await go(p, () => { const K = __K; const n0 = K.MV.n; K.RD.big = 0; K.P.vy = 5; K.P.y = .01; K.P.air = true; K.RD.air = 0; K.MV.now = 'flip'; K.MV.u = 0; K.sim(.7); return { n0, n: K.MV.n, wob: K.RD.wob, mode: K.st.mode }; });
  assert.ok(b.n0 >= 1); assert.equal(b.n, 0); assert.equal(b.mode, 'play');
}));
test('bodyMoves: a tap in big air sends the scooter ahead and the rider goes after it; they are together again before the wheels are down', () => withGame(async p => {
  const r = await go(p, async () => { const K = __K, P = K.P, f = () => new Promise(r => requestAnimationFrame(() => setTimeout(r))); K.start(1200); K.setAuto(false); K.settle(); K.sim(.2); K.clearAhead(); await f();
    P.inv = 99; P.vy = 12; P.air = true; P.jumps = 1; K.RD.air = 0; K.RD.big = 1; K.sim(.1); const no = K.noSend(); K.jump(); const trick = K.MV.now, seen = {}; let apart = 0, home = null;
    for (let i = 0; i < 600 && !home; i++) { P.inv = 99; K.clearAhead(); await f(); const o = K.AM.out; if (K.AM.now) seen[K.AM.now] = 1; if (P.air) apart = Math.max(apart, Math.abs(o.sz - o.pz)); else home = [o.hl, o.hr, o.fl, o.fr, o.px, o.py, o.pz, o.sx, o.sy, o.sz, o.whip].map(v => Math.abs(v)); }
    return { no, trick, seen: Object.keys(seen), apart, home, last: K.MV.last }; });
  assert.equal(r.no, ''); assert.equal(r.trick, 'send'); assert.ok(r.seen.includes('send'), JSON.stringify(r)); assert.ok(r.apart > .8, JSON.stringify(r)); assert.ok(r.home && Math.max(...r.home) < .02, JSON.stringify(r)); assert.match(r.last, /보내고 타기/);
}));
test('railRidden: ridden at from the front, a guard rail takes the wheels up, pays by the metre and lets go at its end', () => withGame(async p => {
  await go(p, () => { __K.start(1000); __K.setAuto(false); });
  const r = await go(p, () => { const K = __K, R = K.LN.L.find(f => f.kind === 'guard' && f.d > 1050); K.start(R.d - 60); K.setAuto(false); K.P.inv = 99; let top = 0, on = 0; K.P.x = K.P.cx + R.off * .93; for (let i = 0; i < 60 * 6; i++) { K.P.inv = 99; if (!K.RD.rail && K.st.dist < R.d + 1) K.P.x = K.P.cx + R.off * .93; K.sim(1 / 60); if (K.RD.rail) { on++; top = Math.max(top, K.P.y); } if (on && !K.RD.rail) break; } return { on, top, n: K.MV.n, last: K.MV.last, h: R.h }; });
  assert.ok(r.on > 40, JSON.stringify(r)); assert.ok(Math.abs(r.top - r.h) < .1); assert.ok(r.n >= 1); assert.match(r.last, /그라인드/);
}));
test('linesOnlyOnTheRide: the ramps and rails are on the classic ride, and a mission\'s street has none of them', () => withGame(async p => {
  const a = await go(p, () => { __K.start(1000); return { lines: __K.dynList.filter(o => o.line).length }; }); assert.ok(a.lines >= 1);
  const b = await go(p, async () => { await __K.startMission('1-1'); __K.sim(2); return { lines: __K.dynList.filter(o => o.line).length, run: !!__K.run }; }); assert.equal(b.run, true); assert.equal(b.lines, 0);
}));
test('roofJump: coming down on a car throws the rider up again instead of ending the ride', () => withGame(async p => {
  await ride(p);
  const r = await go(p, () => { const K = __K; K.P.inv = 0; const P = K.P; const o = K.spawnTraffic(true, -14, 0); o.v = K.st.speed; P.x = P.cx = 0; P.y = 2.4; P.vy = -1; P.air = true; o.g.position.z = 0; const n0 = K.MV.n; let up = 0; for (let i = 0; i < 40; i++) { K.sim(1 / 60); up = Math.max(up, P.vy); } return { mode: K.st.mode, up, dn: K.MV.n - n0 }; });
  assert.equal(r.mode, 'play'); assert.ok(r.up > 6, JSON.stringify(r)); assert.ok(r.dn >= 1);
}));
test('railCaughtSmoothly: hopped onto from the side, the wheels settle on the rail, they do not snap to it', () => withGame(async p => {
  await go(p, () => { __K.start(1000); __K.setAuto(false); });
  const r = await go(p, () => { const K = __K, R = K.LN.L.find(f => f.kind === 'guard' && f.d > 1050), P = K.P, out = []; for (const y0 of [.25, .45, .65]) { K.start(R.d - 60); K.setAuto(false); let on = 0, step = 0, was = null; for (let i = 0; i < 60 * 6 && on < 30; i++) { P.inv = 99; K.clearAhead(); const u = K.st.dist - R.d; if (!on && u < 12) { P.x = K.P.cx + R.off * .5; P.vx = 0; } if (!on && u >= 12) { P.x = K.CO.px(K.st.dist) + R.off; P.vx = 0; if (!P.air) { P.y = R.h + y0; P.vy = -2; P.air = true; P.jumps = 1; K.RD.air = .5; } } const y1 = P.y, v1 = P.vy; K.sim(1 / 60); if (K.RD.rail) { if (!on) step = Math.abs(P.y - y1 - v1 / 60); else step = Math.max(step, Math.abs(P.y - was)); on++; was = P.y; } } out.push({ y0, on, step }); } return out; });
  for (const o of r) { assert.ok(o.on > 10, JSON.stringify(r)); assert.ok(o.step < .16, 'the height jumped ' + JSON.stringify(r)); }
}));
// a clock of its own: every picture a sixtieth of a second after the last, however slow the machine
const clock = () => { const rn = performance.now.bind(performance), rr = requestAnimationFrame.bind(window); let on = 0, t = 0; const q = []; performance.now = () => on ? t : rn(); window.requestAnimationFrame = f => on ? q.push(f) : rr(f); window.__hold = () => { t = rn(); on = 1; }; window.__held = () => q.length; window.__next = () => { t += 1000 / 60; for (const f of q.splice(0)) f(t); }; };
// (shownZ: how far between two steps of the game the picture is; rider, camera and way all move by it, so it is no leap)
test('offAndOnWithoutACut: thrown off, getting up and on again, and getting off at full speed, the body never leaps from one picture to the next', () => withGame(async p => {
  await go(p, () => { const K = __K; K.start(1000); K.airDone(); K.setAuto(false); K.settle(); K.clearAhead(); K.R.render = () => { }; __hold(); }); await p.waitForFunction(() => __held() > 0, null, { polling: 100 });   // not by the frames: they are held
  const r = await go(p, () => { const K = __K, P = K.P, V = new K.THREE.Vector3(), hip = () => { const v = K.rider.b.Hips.getWorldPosition(V); return [v.x, v.y, v.z - K.shownZ]; }, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const run = (n, f) => { let was = hip(), most = 0, at = 0; for (let i = 0; i < n; i++) { K.clearAhead(); __next(); const h = hip(), m = d(h, was); if (m > most) most = m, at = i; was = h; f?.(i); } return { most: +most.toFixed(3), at }; };
    const off = () => Math.min(...[['RightHand', 1], ['LeftHand', -1]].map(([b, s]) => K.rider.b[b].getWorldPosition(V).distanceTo(K.rider.scooter.localToWorld(new K.THREE.Vector3(s * K.rider.sc.grip, K.rider.sc.bar[0], K.rider.sc.bar[1])))));   // the wrist from the grip
    P.inv = 99; run(60); P.lean = .6; __next(); P.inv = 0; const out = { ride: off(), hand: 9, mount: 0 }; K.hitBy('car'); out.fell = !!P.fall; out.fall = run(150, () => { const f = P.fall; if (f && f.t > 1.1) out.hand = Math.min(out.hand, off()); if (K.AM.now === 'mount') out.mount++; if (f) { let low = 9; for (const n in K.rider.b) low = Math.min(low, K.rider.b[n].getWorldPosition(V).y - (P.gy + P.y) - (/Head/.test(n) ? .1 : .04)); out.under = Math.min(out.under ?? 9, low); if (f.t > .6 && f.t < .85) out.over = Math.max(out.over ?? -9, low); } });
    P.inv = 99; run(60); K.set({ speed: 30 }); __next(); dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' })); out.walk = P.walk; out.off = run(90); return out; });
  assert.equal(r.fell, true); assert.ok(r.fall.most < .26, JSON.stringify(r)); assert.ok(r.hand < r.ride + .04, 'a hand on the bar ' + JSON.stringify(r)); assert.ok(r.mount > 20, JSON.stringify(r)); assert.ok(r.under > -.02, 'nothing under the road ' + JSON.stringify(r)); assert.ok(r.over < .1, 'they lie on it, not over it ' + JSON.stringify(r)); assert.equal(r.walk, true); assert.ok(r.off.most < .15, JSON.stringify(r));
}, { init: clock }));
