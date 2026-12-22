// People and animals never score and never go flying; vehicles keep the boost breakthrough.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

// start a classic ride, clear the road ahead, put one thing in front of (or beside) the rider and ride on for a second
const scene = (p, what, { boost = 0, dx = 0 } = {}) => p.evaluate(([what, boost, dx]) => {
  __K.start(0); __K.clearAhead(); __K.P.inv = 0; __K.hitLog.length = 0;
  const x = __K.P.x + dx;
  const o = what === 'walker' ? __K.walker(x, -4, 1) : __K.spawnTraffic(true, -6, x);
  o.v = 0;   // stands still: the rider reaches it in a fraction of a second
  __K.set({ boost }); const c0 = __K.combo, s0 = __K.score;
  __K.sim(1, 1 / 60);
  return { hits: __K.hitLog.slice(), dCombo: __K.combo - c0, mode: __K.st.mode, y: o.g.position.y, dead: !!o.dead, ds: __K.score - s0 };
}, [what, boost, dx]);

test('boostIntoWalker: a boosted hit on a person is a fall, not a smash, and scores nothing', () => withGame(async p => {
  const r = await scene(p, 'walker', { boost: 3 });
  assert.deepEqual(r.hits[0], { t: 'walker', launched: false, fell: true });
  assert.equal(r.dCombo, 0); assert.equal(r.dead, false); assert.ok(r.y < .5, 'stays on the ground: ' + r.y);
}));
test('boostIntoCar: a boosted hit on a car still smashes through', () => withGame(async p => {
  const r = await scene(p, 'car', { boost: 3 });
  assert.equal(r.hits[0].launched, true); assert.equal(r.mode, 'play');
}));
test('skimWalker: passing close to a person gives no combo', () => withGame(async p => {
  const r = await scene(p, 'walker', { dx: 1.08 });
  assert.equal(r.hits.length, 0); assert.equal(r.dCombo, 0);
}));
test('skimCar: passing close to a car gives one combo', () => withGame(async p => {
  const r = await scene(p, 'car', { dx: 1.75 });
  assert.equal(r.hits.length, 0); assert.equal(r.dCombo, 1);
}));
