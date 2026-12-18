// The Tancheon course data (js/tancheon.js, from OpenStreetMap by tools/map/tancheon.py): its shape, and that only public
// place names reach the game. The extraction's own sums are tested in Python (tools/map/test_tancheon.py), run from here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as TC from '../../js/tancheon.js';

const SUFFIX = /^[가-힣]{1,11}(교|천|공원)$/;
test('the course runs from 백현교 to 사송교, bridges in order inside it', () => {
  assert.ok(TC.LEN > 4000 && TC.LEN < 6000, 'length ' + TC.LEN);
  assert.equal(TC.BRIDGES[0][3], '백현교'); assert.equal(TC.BRIDGES[TC.BRIDGES.length - 1][3], '사송교');
  for (let i = 0; i < TC.BRIDGES.length; i++) {
    const [a, b, kind] = TC.BRIDGES[i]; assert.ok(a < b && a > 0 && b < TC.LEN); assert.ok(['road', 'foot', 'rail'].includes(kind));
    if (i) assert.ok(a > TC.BRIDGES[i - 1][1], 'bridges do not overlap');
  }
  assert.ok(TC.CONF.some(c => c[1] === '운중천'), 'the 운중천 confluence is on it');
  assert.equal(TC.WOBBLE.length, Math.floor(TC.LEN / 20) + 1);
  assert.ok(TC.WOBBLE.every(x => Math.abs(x) <= 2.6));
});
test('every map name in the game data is a public place name', () => {
  const all = [...TC.BRIDGES.map(b => b[3]).filter(Boolean), ...TC.CONF.map(c => c[1]), ...TC.PARKS.map(p => p[1])];
  assert.deepEqual([...new Set(all)].sort(), [...TC.NAMES].sort());
  for (const n of all) assert.match(n, SUFFIX, n);
  const src = readFileSync(new URL('../../js/tancheon.js', import.meta.url), 'utf8');
  for (const bad of ['코오롱', '스포렉스', '동부코오롱아파트', '놀이터', '아파트']) assert.ok(!src.includes(bad), bad);
});
test('the extraction sums (Python unit tests)', () => {
  const out = execFileSync('python3', ['-I', new URL('../../tools/map/test_tancheon.py', import.meta.url).pathname], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.ok(true, out);
});
