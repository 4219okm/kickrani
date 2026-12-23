import test from 'node:test'; import assert from 'node:assert/strict';
import { ROOMS } from '../../js/roomplan.js'; import { AIR, OPEN, at, Beat } from '../../js/roomair.js';
test('every room has an air of its own: how it echoes, how shut in it is, where the camera rides', () => {
  for (const r of ROOMS) { const a = AIR[r.id]; assert.ok(a, r.id); assert.ok(a.echo >= 0 && a.echo <= 1 && a.shut >= 0 && a.shut <= 1, r.id); const [b, h, f] = a.cam; assert.ok(Math.abs(b) <= 1.4 && Math.abs(h) <= 1 && Math.abs(f) <= 7, r.id); }
  for (const id of ['garage', 'under', 'metro']) assert.ok(AIR[id].shut > .6 && AIR[id].cam[1] < 0, id); for (const id of ['roofs', 'sky', 'grove']) assert.equal(AIR[id].shut, 0, id);
});
test('neighbours in a group sound and look different', () => { for (let i = 1; i < ROOMS.length; i++) if (ROOMS[i].d0 === ROOMS[i - 1].d1) { const a = AIR[ROOMS[i - 1].id], b = AIR[ROOMS[i].id]; assert.ok(Math.abs(a.cam[0] - b.cam[0]) + Math.abs(a.cam[1] - b.cam[1]) + Math.abs(a.echo - b.echo) > .3, ROOMS[i].id); } });
test('the shut-in part goes by the roof: under the sky, at the mouth of a tunnel, it is open again', () => { const g = ROOMS.find(r => r.id === 'garage'); assert.equal(at(g, 0).shut, AIR.garage.shut); assert.equal(at(g, 1).shut, 0); assert.ok(at(g, .5).echo > at(g, 1).echo); assert.equal(at(null, 1), OPEN); });
test('the small sounds of a place come at their own times, never two at once, none while nothing is ridden', () => {
  const b = new Beat(() => .5), said = []; for (let i = 0; i < 60 * 20; i++) { const k = b.step(1 / 60, 'grove'); if (k) said.push([i, k]); } assert.ok(said.length >= 5 && said.length < 30, said.length); for (let i = 1; i < said.length; i++) assert.ok(said[i][0] - said[i - 1][0] > 20);
  const c = new Beat(() => .5); for (let i = 0; i < 600; i++) assert.equal(c.step(1 / 60, null), null);
});
