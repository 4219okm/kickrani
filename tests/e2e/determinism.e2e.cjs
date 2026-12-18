// A seed gives the same traffic: run to run, whatever the picture effects do, at any frame rate.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

// one ride: seed, start, auto-drive; `drive` advances it (fixed steps, or frames of a given length)
const ride = (p, { fx = 0, frameMs = 0, secs = 60 } = {}) => p.evaluate(([fx, frameMs, secs]) => {
  __K.seed(1234); __K.spawnLog.length = 0; __K.start(); __K.setAuto(true);
  if (fx) __K.fx(fx);
  if (frameMs) for (let t = 0; t < secs * 1000 && __K.st.mode === 'play'; t += frameMs) __K.loopStep(frameMs);
  else __K.sim(secs, 1 / 60);
  return { log: __K.spawnLog.slice(), dist: __K.st.dist };
}, [fx, frameMs, secs]);

test('sameSeedSameTraffic', () => withGame(async p => {
  const a = await ride(p), b = await ride(p);
  assert.ok(a.log.length > 20, 'something was spawned: ' + a.log.length);
  assert.deepEqual(b.log, a.log);
}));
test('fxDoesNotShiftTraffic', () => withGame(async p => {
  const a = await ride(p), b = await ride(p, { fx: 200 });
  assert.deepEqual(b.log, a.log);
}));
test('frameRateIndependent', () => withGame(async p => {
  const a = await ride(p, { frameMs: 1000 / 30, secs: 50 }), b = await ride(p, { frameMs: 1000 / 144, secs: 50 });
  const upTo = l => l.filter(e => e[2] < 1500);
  assert.ok(upTo(a.log).length > 20); assert.deepEqual(upTo(b.log), upTo(a.log));
}));
