// The coffee run on 카페거리: the first classic ride plays its cinematic (letterbox, back to the ride with the gauge full,
// past the cafe); once seen, or on a retry after a crash, it goes by in a quick fade; any key skips the cinematic.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

const ride = p => p.evaluate(() => { __K.start(); __K.P.inv = 999; __K.coffeeRun.force(); return __K.st.dist; });
// watch the run through real frames until it is over: did the letterbox show, which way did it go
const watch = (p, ms = 90000) => p.evaluate(ms => new Promise((res, rej) => {
  const seen = { letterbox: false, modes: new Set(), phases: new Set(), started: false }, t0 = performance.now();
  const tick = () => {
    const s = __K.coffeeRun.state; __K.P.inv = 999;
    if (s.active) { seen.started = true; seen.modes.add(s.mode); seen.phases.add(s.phase); if (s.letterbox) seen.letterbox = true; if (s.door) seen.door = s.door; }
    if (seen.started && !s.active) return res({ letterbox: seen.letterbox, modes: [...seen.modes], phases: [...seen.phases], door: seen.door || null, mode: __K.st.mode, gauge: __K.gauge, dist: __K.st.dist, seen: s.seen, cine: document.body.classList.contains('cine'), fade: +getComputedStyle(document.getElementById('fade')).opacity, viewIsStreet: __K.rider.root.parent === __K.scene });
    if (performance.now() - t0 > ms) return rej(new Error('coffee run did not finish: ' + JSON.stringify(s)));
    requestAnimationFrame(tick);
  };
  tick();
}), ms);

test('coffeeFirstRideThenSeen: the cinematic plays once, back on the road with the gauge full; after a reload it goes by quickly', () => withGame(async (p, errors) => {
  const d0 = await ride(p);
  assert.ok(d0 > 1780 && d0 < 2000, 'on the cafe street: ' + d0);
  const a = await watch(p);
  assert.equal(a.letterbox, true); assert.deepEqual(a.modes, ['cine']);
  for (const k of ['brake', 'walkin', 'hand', 'out', 'ride']) assert.ok(a.phases.includes(k), k + ' in ' + a.phases);
  assert.equal(a.mode, 'play'); assert.equal(a.gauge, 1); assert.equal(a.seen, true);
  assert.ok(a.dist > d0 + 20, 'past the cafe: ' + a.dist); assert.equal(a.cine, false); assert.equal(a.viewIsStreet, true);
  await p.waitForTimeout(300); assert.ok(+(await p.evaluate(() => getComputedStyle(document.getElementById('fade')).opacity)) < .05, 'the fade lifts');
  await p.reload(); await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 });
  const d1 = await ride(p), b = await watch(p, 30000);
  assert.equal(b.letterbox, false); assert.deepEqual(b.modes, ['quick']); assert.equal(b.mode, 'play'); assert.equal(b.gauge, 1); assert.ok(b.dist > d1 + 20, String(b.dist));
  assert.deepEqual(errors, []);
}));

test('coffeeRetryAndSkip: a retry after a crash goes by quickly; a key press skips the cinematic', () => withGame(async (p, errors) => {
  await p.evaluate(() => { __K.coffeeRun.resetSeen(); __K.start(); __K.crash('car'); });
  await p.waitForFunction(() => __K.st.mode === 'over');
  await p.waitForTimeout(400);
  const d1 = await ride(p);   // started again from the game-over screen
  assert.equal(await p.evaluate(() => __K.coffeeRun.state.retry), true);
  const a = await watch(p, 30000);
  assert.equal(a.letterbox, false); assert.deepEqual(a.modes, ['quick']); assert.equal(a.gauge, 1); assert.ok(a.dist > d1 + 20);
  // a fresh ride (not a retry), never seen: the cinematic, skipped with a key
  await p.evaluate(() => { __K.coffeeRun.resetSeen(); });
  await ride(p);
  assert.equal(await p.evaluate(() => __K.coffeeRun.state.retry), false);
  await p.waitForFunction(() => __K.coffeeRun.state.letterbox && __K.coffeeRun.state.t > 1, null, { timeout: 60000 });
  assert.equal(await p.evaluate(() => document.getElementById('boostBtn').hidden || getComputedStyle(document.getElementById('boostBtn')).display === 'none'), true, 'no HUD buttons');
  await p.keyboard.press('KeyX');
  const b = await watch(p, 20000);
  assert.ok(b.modes.includes('quick'), String(b.modes)); assert.equal(b.mode, 'play'); assert.equal(b.gauge, 1); assert.equal(b.cine, false); assert.equal(b.viewIsStreet, true);
  assert.deepEqual(errors, []);
}));

test('coffeeAutoDrive: the bot rides through it in the logic alone, no cinematic', () => withGame(async (p, errors) => {
  const r = await p.evaluate(() => { __K.coffeeRun.resetSeen(); __K.start(); __K.setAuto(true); __K.coffeeRun.force(); const d0 = __K.st.dist; let s = null, saw = new Set();
    for (let i = 0; i < 600; i++) { __K.sim(1 / 60); s = __K.coffeeRun.state; if (s.active) saw.add(s.mode); if (s.done && !s.active) break; }
    __K.setAuto(false); return { saw: [...saw], done: s.done, active: s.active, mode: __K.st.mode, gauge: __K.gauge, d: __K.st.dist - d0 }; });
  assert.deepEqual(r.saw, ['quick']); assert.equal(r.done, true); assert.equal(r.active, false); assert.equal(r.gauge, 1); assert.ok(r.d > 20);
  assert.deepEqual(errors, []);
}));
