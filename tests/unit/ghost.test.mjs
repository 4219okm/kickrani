// The best run's ghost: kept as whole numbers every 0.1 s, read back in between by straight lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packSamples, sampleAt } from '../../js/ghost.js';

const ride = sec => Array.from({ length: Math.round(sec * 10) + 1 }, (_, i) => { const t = i / 10; return { t, d: 2280 + 30 * t + t * t, x: Math.sin(t) * 3, y: .16 }; });

test('roundTrip: a time between two samples reads back halfway between them', () => {
  const s = ride(10), p = packSamples(s), a = s[50], b = s[51], r = sampleAt(p, 5.05);
  assert.ok(Math.abs(r.d - (a.d + b.d) / 2) < .1, r.d + ' vs ' + (a.d + b.d) / 2);
  assert.ok(Math.abs(r.x - (a.x + b.x) / 2) < .1);
  assert.ok(Math.abs(r.y - .16) < .1);
});
test('pastEnd: after the end of the record there is no ghost', () => {
  const p = packSamples(ride(10));
  assert.equal(sampleAt(p, 10.5), null);
  assert.notEqual(sampleAt(p, 0), null);
});
test('sizeLimit: two minutes of riding stay under 32 KB', () => {
  assert.ok(JSON.stringify(packSamples(ride(120))).length < 32 * 1024);
});
