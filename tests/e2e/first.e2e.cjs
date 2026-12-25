// A player's first ride (js/firstride.js, js/hudkit.js Lesson): its own street, the order it teaches in, no danger before the first delivery;
// and the clear first seconds of every later ride.
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const phone = { context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }, go = (p, f, a) => p.evaluate(f, a);
// in the page: day(n): the game's clock n days on; ride({late, see, secs, hand}): a newcomer's first ride. hand: 0 nothing touched, 1 a finger that is
// `late` steps of 1/30 s behind what it sees (`see` metres ahead), taps when it is asked to
const kit = { ...phone, init: () => {
  const D = Date; window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + (window.__days || 0) * 864e5])); } static now() { return D.now() + (window.__days || 0) * 864e5; } };
  window.newcomer = ({ late = 10, see = 34, secs = 45, hand = 1, rides = 0 }) => {
    const K = __K, P = K.P, hud = document.getElementById('hud'); hud.setPointerCapture = () => {}; const ev = (t, x, y, id) => hud.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    K.tut.rides = rides; K.tut.served = rides > 0; K.setAuto(false); K.start(); K.settle(); K.camStep(1 / 60); const out = { falls: [], words: [], near: [], ring1: null, taps: 0 }, skip = new Set(['item', 'ramp', 'oncoming', 'decor']), q = []; let fin = null, was = false, tip = null, tipT = 0, tapped = false;
    const solid = L => { const th = [], x = P.cx; for (const o of K.dynList) { const z = -o.g.position.z; if (z > 0 && z < L && !skip.has(o.t)) th.push([o.g.position.x - x, z, o.t]); } for (const o of K.scenery) for (const c of o.userData.cols || []) { const z = -(o.position.z + (c.z || 0)); if (z > 0 && z < L) th.push([o.position.x + (c.x || 0) - x, z, c.why]); } return th; };
    for (let i = 0; i < secs * 30; i++) {
      const t = i / 30, m = K.st.dist - K.CO.START, hw = K.CO.phw(K.st.dist); if (K.st.mode !== 'play') { out.falls.push([t, 'END']); break; }
      const f = !!P.fall; if (f && !was) out.falls.push([+t.toFixed(1), Math.round(m), K.pops.map(q => q.t).join('/')]); was = f; if (K.OR.done && out.ring1 === null) out.ring1 = +t.toFixed(1);
      const w = K.LES.tip || (K.LES.flick ? 'flick' : null); if (w !== tip) { tip = w; tipT = t; if (w && w !== 'ok') out.words.push([w, +t.toFixed(1), Math.round(m), P.air]); }
      if (!K.OR.done) for (const [x, z, w] of solid(60)) if (Math.abs(x) < K.CO.phw(K.st.dist + z) - .2) out.near.push([w, Math.round(m + z), +x.toFixed(1)]);
      if (hand) {
        if (tip === 'jump' && t - tipT > 1 && !tapped && !P.air) { tapped = true; out.taps++; ev('pointerdown', 300, 600, 2); ev('pointerup', 300, 600, 2); } if (tip !== 'jump') tapped = false;
        if (i % 6 === 0) { const th = solid(see), free = x => Math.min(99, ...th.filter(o => Math.abs(o[0] - x) < 1.6).map(o => o[1])), x0 = P.x - P.cx, h = K.hand, g = h && !h.judged && h.D - K.st.dist < 90 ? h.x - P.cx : null; let best = g ?? x0, bd = free(best) - Math.abs(best - x0) * 2; if (free(best) < 99) for (let x = .5 - hw; x <= hw - .5; x += .4) { const d = free(x) - Math.abs(x - (g ?? x0)) * 3; if (d > bd) { bd = d; best = x; } } q.push([i + late, best]); }
        while (q.length && q[0][0] <= i) { const b = q.shift()[1], x = P.x - P.cx; if (Math.abs(b - x) < .25) { if (fin) { ev('pointerup', fin.X, 541, 1); fin = null; } continue; } if (!fin) { fin = { x0: x, X: 200 }; ev('pointerdown', 200, 540, 1); } fin.X = Math.max(10, Math.min(380, 200 + (b - fin.x0) * 39)); ev('pointermove', fin.X, 540, 1); }
      }
      K.sim(1 / 30);
    }
    if (fin) ev('pointerup', fin.X, 541, 1); return { ...out, rings: K.OR.done, m: Math.round(K.st.dist - K.CO.START) };
  }; } };

test('firstStreet: the same on every day, nothing in the way before the first delivery; one who touches nothing reaches the first ring unhurt', () => withGame(async (p, errs) => {
  const r = await go(p, () => [0, 1, 7, 19].map(d => { window.__days = d; return newcomer({ hand: 0, secs: 15 }); })); assert.deepEqual(errs, []);
  for (const o of r) { assert.deepEqual(o.falls, []); assert.deepEqual(o.near, [], 'in the way'); assert.ok(o.m > 290, 'past the first ring: ' + o.m); assert.equal(o.words[0][0], 'jump'); }
  assert.deepEqual(r.map(o => o.m), [r[0].m, r[0].m, r[0].m, r[0].m]);
}, kit));
test('firstHand: a hand .3 to .4 s late falls at most once in the first 45 seconds and serves a customer; jump, steering, ring and boost come in that order', () => withGame(async (p, errs) => {
  const r = await go(p, () => [[9, 28], [10, 34], [11, 31], [12, 40], [12, 28], [10, 25], [9, 40], [11, 26], [12, 34], [10, 30], [11, 38], [9, 24]].map(([late, see]) => newcomer({ late, see }))); assert.deepEqual(errs, []);
  for (const o of r) { assert.ok(o.falls.length <= 1, JSON.stringify(o.falls)); assert.ok(o.rings >= 2, 'served ' + o.rings); assert.ok(o.ring1 < 14, 'the first after ' + o.ring1); assert.deepEqual(o.near, []); const at = k => o.words.findIndex(w => w[0] === k); assert.equal(at('jump'), 0); assert.ok(at('ring') > 0); assert.ok(at('boost') > at('ring')); assert.ok(at('steer') < at('ring')); assert.ok(o.words.every(w => !w[3] || w[0] === 'flick'), 'no word in the air ' + JSON.stringify(o.words)); }
}, kit));
test('roomBeside: whatever stands on the way in the first places of a first ride leaves the middle free', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, P = K.P, out = [], seen = new Set(), built = ['item', 'ramp', 'decor', 'oncoming', 'car', 'walker']; K.tut.rides = 0; K.tut.served = false; K.setAuto(false); K.start(); K.settle(); K.camStep(1 / 60);
    for (let i = 0; i < 1500 && K.st.dist - K.CO.START < 1000; i++) { P.inv = 9; P.x = P.cx; for (const o of K.dynList) if (!seen.has(o)) { seen.add(o); const d = K.st.dist - o.g.position.z, m = Math.round(d - K.CO.START); if (o.room && m < 1020 && !built.includes(o.t)) out.push([o.t, m, +(o.g.position.x - K.CO.px(d)).toFixed(1)]); } K.sim(1 / 30); } return out; });
  assert.ok(r.length >= 2, 'somebody by the stream, something between the offices (the first ring keeps its own place clear): ' + JSON.stringify(r)); for (const [k, m, x] of r) assert.ok(Math.abs(x) >= 1.9, `${k} at ${m} m stands ${x} m from the middle`);
}, kit));
test('ownJump: the ramp thrown over without a tap is no jump; it is asked for again. The steering waits until the ramp is behind the rider', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.start(); K.settle(); K.camStep(1 / 60); K.sim(5.5); const a = { air: K.P.air, big: K.RD.big, did: !!K.LES.did.jump }; K.sim(4); const again = K.LES.tip; K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); K.jump(); K.sim(1.2); const b = { step: K.LES.step, tip: K.LES.tip, m: K.st.dist - K.CO.START }; for (let i = 0; i < 400 && !(K.LES.tip === 'steer'); i++) K.sim(1 / 60); return { a, again, b, steer: K.st.dist - K.CO.START, air: K.P.air }; });
  assert.deepEqual(r.a, { air: true, big: 1, did: false }); assert.equal(r.again, 'jump'); assert.equal(r.b.step, 1); assert.equal(r.b.tip, null, 'the ramp is still to come at ' + r.b.m); assert.ok(r.steer > 110 && r.steer < 150, 'asked at ' + r.steer); assert.equal(r.air, false);
}, kit));
test('wordAndPicture: a warning never takes the place of a lesson\'s word, and the finger shown is the one the word speaks of', () => withGame(async p => {
  const words = () => p.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __K.hudText.join('|'); });
  await go(p, () => { __K.start(); __K.settle(); __K.camStep(1 / 60); __K.sim(.5); __K.set({ warn: '고라니 출몰!' }); }); let w = await words(); assert.match(w, /톡 치면 점프해요/); assert.doesNotMatch(w, /출몰/);
  await go(p, () => { __K.LES.end(); }); w = await words(); assert.match(w, /고라니 출몰!/); await go(p, () => { __K.start(1000); }); await p.waitForTimeout(200); w = await words(); assert.doesNotMatch(w, /출몰/, 'a new ride begins without the last one\'s warning');
}, kit));
test('ringWord: the first ring is spoken of with its distance', () => withGame(async p => {
  const m = await go(p, () => { const K = __K; K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); K.jump(); for (let i = 0; i < 1500 && K.LES.tip !== 'ring'; i++) { if (K.LES.step === 1) K.LES.tick(1 / 60, { steered: true }); K.sim(1 / 60); } return K.hand && K.hand.D - K.st.dist; }); assert.ok(m > 60 && m < 135, 'the ring is ' + m + ' m off');
  assert.match(await p.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __K.hudText.join('|'); }), /초록 고리로! \d+m/);
}, kit));
test('boostTaught: after the first delivery the boost is full and pointed at; pressed, the lesson is over', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); K.jump(); for (let i = 0; i < 60 * 25 && K.LES.tip !== 'boost'; i++) { if (K.hand) K.P.x += (K.hand.x - K.P.x) * .05; if (K.LES.step === 1) K.LES.tick(1 / 60, { steered: true }); K.sim(1 / 60); } return { tip: K.LES.tip, done: K.OR.done, rides: K.tut.rides, kept: localStorage.getItem('kickrani-rides') }; });
  assert.deepEqual(r, { tip: 'boost', done: 1, rides: 1, kept: '1' }); await p.waitForFunction(() => __K.hudText.includes('부스트를 눌러 보세요') && document.getElementById('boostBtn').classList.contains('full'));
  await go(p, () => document.getElementById('boostBtn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await go(p, () => __K.sim(.1)); assert.equal(await go(p, () => __K.LES.over), true);
}, kit));
test('firstCounts: a first ride given up before a customer was served is no ride yet: the next one is the first again', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, s = () => [K.tut.rides, localStorage.getItem('kickrani-rides'), K.LES.step]; K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); const a = s(); K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); const b = s(); K.OR.done = 1; K.sim(.1); K.start(); const c = s(); return { a, b, c }; }); assert.deepEqual(r, { a: [1, '0', 0], b: [1, '0', 0], c: [2, '2', 4] });
}, kit));
test('laterStart: on any later ride nothing is met within the first six seconds, whatever the day', () => withGame(async (p, errs) => {
  const r = await go(p, () => { const out = []; for (let d = 0; d < 20; d++) { window.__days = d; const K = __K, o = newcomer({ hand: 0, secs: 6, rides: 5 }); out.push([d, o.falls, K.dynList.filter(q => ['bike', 'pwalk', 'walker', 'cone', 'jogger'].includes(q.t)).length]); } return out; }); assert.deepEqual(errs, []);
  for (const [d, falls] of r) assert.deepEqual(falls, [], 'day ' + d); assert.ok(r.some(o => o[2] > 0), 'the street is not empty for good');
}, kit));
// a finger as people have it: down, across in a tenth of a second and off the glass again; x: css pixels across
const swipe = `(async (x, n = 5) => { const hud = document.getElementById('hud'); hud.setPointerCapture = () => {}; const ev = (t, X) => hud.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: X, clientY: 540, bubbles: true, cancelable: true })); ev('pointerdown', 200); for (let i = 1; i <= n; i++) { ev('pointermove', 200 + x * i / n); __K.sim(1 / 60); } ev('pointerup', 200 + x); })`;
test('quickSwipe: the steering is learnt by a quick swipe too, most of whose way is ridden after the finger is off', () => withGame(async p => {
  const r = await go(p, () => { const K = __K; K.start(); K.settle(); K.camStep(1 / 60); K.sim(1); K.jump(); for (let i = 0; i < 1500 && K.LES.tip !== 'steer'; i++) K.sim(1 / 60); return { tip: K.LES.tip, x: K.P.x - K.P.cx }; }); assert.equal(r.tip, 'steer');
  await p.evaluate(`${swipe}(70)`); const s = await go(p, () => { const at = __K.P.x - __K.P.cx; for (let i = 0; i < 36 && !__K.LES.did.steer; i++) __K.sim(1 / 60); return { at, x: __K.P.x - __K.P.cx, did: !!__K.LES.did.steer }; });
  assert.ok(Math.abs(s.at - r.x) < 1.1, 'the finger was off after ' + (s.at - r.x)); assert.ok(s.did, JSON.stringify(s));
}, kit));
test('nameWaits: the plate with the place\'s name waits while a customer is just ahead and comes once they are passed; to one further off it does not give way', () => withGame(async p => {
  const see = () => p.evaluate(async () => { __K.hud.length = 0; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const l = __K.hud.filter(h => h.k === 'line').at(-1); return l && l.kind; });
  const at = async m => { await go(p, m => { const K = __K; K.tut.rides = 5; K.tut.served = true; K.seed(4); K.start(1000); K.airDone(); K.RIDE.off(); K.settle(); K.LES.end(); K.setAuto(false); for (let i = 0; i < 60 * 40 && !(K.hand && !K.hand.judged && K.hand.D - K.st.dist < m && K.hand.D - K.st.dist > m - 20); i++) { K.P.inv = 9; K.setBatt(90); K.sim(1 / 60); } K.clearAhead(); K.set({ speed: 8 }); K.ML.clear(); K.setZone(); K.sim(1 / 60); }, m); };
  await at(130); assert.equal(await see(), 'place'); await at(50); assert.equal(await see(), 'ring', 'the customer, 50 m off');
  await go(p, () => { const K = __K, h = K.hand; for (let i = 0; i < 60 * 8 && !h.judged; i++) { K.P.inv = 9; K.sim(1 / 60); } K.clearAhead(); }); assert.equal(await see(), 'place');
}, kit));
test('batteryEnds: a ride whose last battery went with a fall says that it was the battery, and what was hit', () => withGame(async p => {
  const r = await go(p, () => { const K = __K, t = () => [document.getElementById('why').textContent, document.getElementById('why2').textContent], out = []; for (const why of ['pwalk', 'batt']) { K.start(1000); K.airDone(); K.RIDE.off(); K.setAuto(false); K.sim(1); K.clearAhead(); K.setBatt(why === 'batt' ? .01 : 2); K.P.inv = 0; why === 'batt' ? K.sim(.5) : K.hitBy(why); out.push([K.st.mode, ...t()]); } return out; });
  assert.deepEqual(r, [['over', '배터리가 다 떨어졌어요', '보행자와 충돌'], ['over', '배터리가 다 떨어졌어요', '오늘은 걸어서 출근합니다.']]);
}, kit));
