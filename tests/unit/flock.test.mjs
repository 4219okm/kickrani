import test from 'node:test'; import assert from 'node:assert/strict'; import { register } from 'node:module'; import { readFileSync } from 'node:fs';
import { ROOMS } from '../../js/roomplan.js';
// (the module draws with three, which the page takes from the net: only its plain half is loaded here)
const src = readFileSync(new URL('../../js/flock.js', import.meta.url), 'utf8').replace("import * as THREE from 'three';", 'const THREE = { Matrix4: class {}, Quaternion: class {}, Vector3: class {}, Euler: class {} };').replace("'./rng.js'", JSON.stringify(new URL('../../js/rng.js', import.meta.url).href));
const { Flight, SPOTS, N } = await import('data:text/javascript,' + encodeURIComponent(src));
test('the pigeons sit on the streets between the rooms, never in one or right at its door', () => { for (const s of SPOTS) for (const r of ROOMS) assert.ok(s < r.d0 - 20 || s > r.d1 + 20, `${s} in ${r.id}`); });
test('they are gone before the rider is there, at any pace: none is ever within reach of them', () => {
  for (const v of [6, 14, 24, 34, 44]) for (const x of [-3, -1.5, 0, 1.5, 3]) { const f = new Flight(3); let a = 90, up = 0, near = 9; for (let i = 0; i < 1200 && a > -30; i++) { const dt = 1 / 60; a -= v * dt; if (f.step(dt, a, v)) up++; for (let k = 0; k < N; k++) { const [bx, by, bu, , , s] = f.at(k); if (s && Math.abs(a + bu) < .6 && by < 1.9) near = Math.min(near, Math.abs(bx - x)); } } assert.equal(up, 1, 'once'); assert.ok(near > .35, `at ${v} m/s, ${x}: ${near.toFixed(2)} m`); }
});
