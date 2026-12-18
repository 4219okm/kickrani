import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, sim, hashSeed } from '../../js/rng.js';

test('makeRng: same seed, same sequence, all in [0,1)', () => {
  const a = makeRng(7), b = makeRng(7);
  for (let i = 0; i < 1000; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); }
  assert.notEqual(makeRng(7)(), makeRng(8)());
});
test('hashSeed depends on order', () => { assert.notEqual(hashSeed(1, 2), hashSeed(2, 1)); assert.equal(hashSeed(1, 2), hashSeed(1, 2)); assert.ok(Number.isInteger(hashSeed(3, 4))); });
test('sim.seed resets the game stream', () => {
  sim.seed(5); const g = makeRng(5);
  for (let i = 0; i < 3; i++) assert.equal(sim.rand(), g());
});
