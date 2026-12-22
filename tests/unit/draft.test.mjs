// The slipstream pays for pulling out from behind a car, not for running into it (js/feel.js pulledOut).
import test from 'node:test'; import assert from 'node:assert/strict'; import { pulledOut } from '../../js/feel.js';
test('pulledOut: the rider has come out sideways from behind the car while it is still ahead', () => {
  assert.equal(pulledOut({ z: 6, dx: 1.2, vx: 3, half: 2.4 }), true); assert.equal(pulledOut({ z: 1.9, dx: .1, vx: 0, half: 2.4 }), false, 'into its back'); assert.equal(pulledOut({ z: 6, dx: 1.2, vx: .1, half: 2.4 }), false, 'the car moved over, not the rider');
  assert.equal(pulledOut({ z: 25, dx: .2, vx: 3, half: 2.4 }), false, 'fallen behind'); assert.equal(pulledOut({ z: -4, dx: 1.4, vx: 3, half: 2.4 }), false);
});
