// The free ride's customers, its falls, the day's goals and the screen's few buttons (js/orders.js, js/goals.js).
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const phone = { context: { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true } }, go = (p, f, a) => p.evaluate(f, a);

test('firstOrder: the first customer waits within the first 25 seconds, the ring pays battery, chain and speed, and the next one follows', () => withGame(async (p, errs) => {
  const r = await go(p, () => { const K = __K; K.start(); K.airDone(); K.setAuto(false); let t = 0; while (!K.hand && t < 30) { K.P.inv = 99; K.sim(.25); t += .25; } const D = K.hand && K.hand.D, seen = t;
    K.setBatt(50); let got = -1, paid = 0; for (let i = 0; i < 60 * 40 && got < 0; i++) { K.P.inv = 99; if (K.hand) K.P.x = K.hand.x; const was = K.batt; K.sim(1 / 60); if (K.OR.done > 0) { got = t + i / 60; paid = K.batt - was; } } const b = K.batt, n = K.MV.n; let next = false; for (let i = 0; i < 60 && !next; i++) { K.P.inv = 99; K.sim(.25); next = !!K.hand && K.hand.D > D + 100; } return { D: D - K.CO.START, seen, got, paid, b, n, perfect: K.OR.perfect, next }; });
  assert.ok(r.D > 90 && r.D < 420, 'first ring at ' + r.D + ' m'); assert.ok(r.got > 0 && r.got < 25, 'delivered after ' + r.got + ' s'); assert.ok(r.paid > 12 && r.b > 45, JSON.stringify(r)); assert.ok(r.n >= 1 && r.perfect === 1, JSON.stringify(r)); assert.ok(r.next, 'the next customer'); assert.deepEqual(errs, []);
}));
// a player who has ridden before: a fall is 14, and one soon after another costs less (7 here), so the last one is at 5: orders.test (a first ride's falls: ride.e2e)
test('freeFall: a crash on the free ride costs battery and the chain, the ride goes on; with an empty battery it ends', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.start(1000); K.setAuto(false); K.sim(1); K.clearAhead(); K.P.inv = 0; K.setBatt(60); K.MV.add('near', '아슬아슬', 60); K.hitBy('car'); K.sim(.3); const a = { mode: K.st.mode, batt: K.batt, n: K.MV.n, down: K.P.down }; for (let i = 0; i < 8; i++) { K.clearAhead(); K.sim(.5); } const b = { mode: K.st.mode, down: K.P.down, v: K.st.speed }; K.P.inv = 0; K.setBatt(5); K.hitBy('car'); K.sim(.1); return { a, b, c: K.st.mode }; });
  assert.equal(r.a.mode, 'play'); assert.ok(r.a.batt < 47 && r.a.batt > 43, 'battery ' + r.a.batt); assert.equal(r.a.n, 0); assert.ok(r.a.down > 0); assert.equal(r.b.mode, 'play'); assert.ok(!(r.b.down > 0) && r.b.v > 8, JSON.stringify(r.b)); assert.equal(r.c, 'over');
}, { init: () => localStorage.setItem('kickrani-rides', '5') }));
// (it ends in a bend, which carries the rider outward by about a third of a metre from where the finger points)
test('twoFingers: the first finger steers, a second one jumps, and lifting it does not let go of the steering', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, h = document.getElementById('hud'), w = innerWidth; h.setPointerCapture = () => {}; K.start(1000); K.airDone(); K.setAuto(false); K.sim(1); K.clearAhead(); K.P.inv = 99; const ev = (t, id, x, y = 300) => h.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const x0 = K.P.x - K.P.cx; ev('pointerdown', 1, w / 2); ev('pointermove', 1, w / 2 + w * .2); K.sim(.2); ev('pointerdown', 2, w - 40); const air = K.P.air; ev('pointerup', 2, w - 40); for (let i = 0; i < 100; i++) { K.clearAhead(); K.sim(1 / 60); } const went = K.P.x - K.P.cx - x0; ev('pointermove', 1, w / 2 - w * .1, 330); for (let i = 0; i < 90; i++) { K.clearAhead(); K.sim(1 / 60); } return { air, went, back: K.P.x - K.P.cx - x0, walk: K.P.walk }; });
  assert.equal(r.air, true, 'the second finger jumps'); assert.ok(Math.abs(r.went - 2) < .25, 'steered on to ' + r.went); assert.ok(Math.abs(r.back + 1) < .4, 'and back to ' + r.back); assert.equal(r.walk, false);
}, phone));
test('pullDown: a sagging steering finger never gets the rider off; one plain quick pull does', () => withGame(async p => {
  const r = await go(p, async () => { const K = __K, h = document.getElementById('hud'), w = innerWidth; h.setPointerCapture = () => {}; K.start(1000); K.airDone(); K.setAuto(false); K.sim(1); K.P.inv = 99; const ev = (t, x, y) => h.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    ev('pointerdown', w / 2, 300); ev('pointermove', w / 2 + 70, 350); ev('pointermove', w / 2 + 40, 460); const sag = K.P.walk; ev('pointerup', w / 2, 460); ev('pointerdown', w / 2, 300); ev('pointermove', w / 2 + 4, 360); ev('pointermove', w / 2 + 6, 425); return { sag, pull: K.P.walk }; });
  assert.deepEqual(r, { sag: false, pull: true });
}, phone));
test('fewButtons: riding shows pause and boost only; sound and full screen are in the pause panel; the boost button fills and says no when pressed early', () => withGame(async p => {
  await go(p, () => { __K.start(1000); __K.airDone(); __K.settle(); __K.clearAhead(); __K.set({ gauge: .5 }); }); await p.waitForTimeout(400);
  const seen = () => go(p, () => [...document.querySelectorAll('#box button')].filter(b => b.offsetWidth > 0).map(b => b.id)); const a = await seen(); assert.ok(a.includes('pauseBtn') && a.includes('boostBtn') && !a.includes('bm') && !a.includes('autoBtn') && a.length <= 3, a.join());
  const g = await go(p, () => { const b = document.getElementById('boostBtn'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); __K.sim(.1); return { g: parseFloat(b.style.getPropertyValue('--g')), no: b.classList.contains('no'), w: b.offsetWidth }; }); assert.ok(g.g > 40 && g.g < 65, 'ring ' + g.g); assert.ok(g.no); assert.ok(g.w >= 64, 'wide enough for a thumb: ' + g.w);
  await go(p, () => document.getElementById('pauseBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await p.waitForTimeout(200); const b = await seen(); for (const id of ['resume', 'bm', 'bs', 'fsBtn']) assert.ok(b.includes(id), id + ' in ' + b.join());
}, phone));
test('endPanel: soon after the last crash, at once on a tap, with the goals; from there back to the first screen', () => withGame(async (p, errs) => {
  await go(p, () => { __K.start(1000); __K.airDone(); __K.settle(); __K.crash('car'); }); await p.waitForTimeout(420); await go(p, () => document.getElementById('hud').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, cancelable: true })));
  assert.deepEqual(await go(p, () => [document.getElementById('over').hidden, document.querySelectorAll('#goalsOver li').length, /갱신/.test(document.getElementById('best').textContent)]), [false, 3, false]);
  await go(p, () => document.getElementById('overHome').click()); await p.waitForTimeout(500); assert.deepEqual(await go(p, () => [__K.st.mode, document.getElementById('start').hidden, document.getElementById('over').hidden, __K.st.dist]), ['title', false, true, -830]);
  await go(p, () => document.getElementById('go').click()); await p.waitForTimeout(300); assert.equal(await go(p, () => __K.st.mode), 'play'); assert.deepEqual(errs, []);
}, phone));
