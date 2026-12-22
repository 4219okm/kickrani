// Which of the photographed skies hang over the ride, by the height of the sun (js/skyphoto.js). The module draws with three.js; only its pure part is read here
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const src = readFileSync(new URL('../../js/skyphoto.js', import.meta.url), 'utf8'), pair = new Function(src.slice(src.indexOf('const PM ='), src.indexOf('// the height the picture is hung at')).replace('export function pair', 'function pair') + 'return pair;')();
test('the skies follow the sun down without a jump, and every one named is there', () => {
  assert.equal(pair(40, false).a, 'day'); assert.equal(pair(12, false).a, 'gold'); assert.equal(pair(3, false).a, 'dusk'); assert.equal(pair(-12, false).a, 'after'); assert.equal(pair(9, true).a, 'dawn');
  for (const am of [false, true]) for (let e = 60; e > -30; e -= .1) { const p = pair(e, am), q = pair(e - .1, am), w = (o, n) => (o.a === n ? 1 - o.k : 0) + (o.b === n ? o.k : 0); for (const n of ['day', 'gold', 'dusk', 'after', 'dawn']) assert.ok(Math.abs(w(p, n) - w(q, n)) < .06, `${n} at ${e.toFixed(1)}`); for (const n of [p.a, p.b]) assert.ok(existsSync(new URL(`../../assets/sky/${n}.jpg`, import.meta.url)), n); }
});
