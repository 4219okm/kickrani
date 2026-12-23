// The colours of the rider: opened by free rides, picked on their own page, kept for the next visit (js/looks.js).
const test = require('node:test'), assert = require('node:assert/strict'); const { withGame } = require('./lib.cjs');
const phone = { context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }, go = (p, f, a) => p.evaluate(f, a);
test('looksOpenAndKept: fifty close calls open a helmet, the end panel says so, it is put on and still on after a reload', () => withGame(async (p, errs) => {
  await go(p, () => { __K.start(1000); __K.airDone(); __K.setAuto(false); __K.settle(); for (let i = 0; i < 50; i++) __K.goal('near'); __K.crash('car'); });
  await p.waitForFunction(() => !document.getElementById('over').hidden); assert.match(await go(p, () => document.getElementById('lookNew').className + document.getElementById('lookNew').textContent), /got.*노랑 헬멧/);
  await go(p, () => document.getElementById('overLooks').click()); await p.waitForTimeout(200);
  const r = await go(p, () => { const R = [...document.querySelectorAll('#lookRows .sw')], h = R[1].children; h[2].click(); const shut = document.getElementById('lookNote').textContent; document.querySelectorAll('#lookRows .sw')[1].children[1].click(); const on = document.querySelectorAll('#lookRows .sw')[1].children[1]; const box = on.getBoundingClientRect(); return { rows: R.length, shut, on: on.className, w: box.width, fits: document.getElementById('looks').scrollHeight <= innerHeight + 2 }; });
  assert.equal(r.rows, 3); assert.match(r.shut, /하늘 헬멧 · 배달 120번 \(0\/120\)/); assert.match(r.on, /on/); assert.ok(r.w >= 38, 'big enough for a finger: ' + r.w); assert.ok(r.fits);
  await go(p, () => document.getElementById('lookBack').click()); assert.deepEqual(await go(p, () => [document.getElementById('looks').hidden, document.getElementById('start').hidden, __K.st.mode]), [true, false, 'title']);
  assert.equal(await go(p, () => JSON.parse(localStorage.getItem('kickrani-looks')).on.helm), 1); assert.deepEqual(errs, []);
}, phone));
