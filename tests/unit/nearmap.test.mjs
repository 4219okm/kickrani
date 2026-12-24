// The little map on a phone (js/nearmap.js): the next few hundred metres, always whole in its corner, steady, turned the way the rider looks.
import test from 'node:test'; import assert from 'node:assert/strict';
import { NearMap, AHEAD, PAD } from '../../js/nearmap.js'; import { Way } from '../../js/bend.js'; import { cornersOf } from '../../js/roomplan.js';
import { LEN } from '../../js/pangyo.js';
const LOOP = LEN + 650 + 830, TURNS = [[1320, 1760, -Math.PI], [5265, 5485, -Math.PI / 2], [5600, 5830, -Math.PI / 2]],   // the roads' own corners (js/main.js), enough of them
  way = new Way([], LOOP, { turns: cornersOf(TURNS), at0: Math.PI }), W = 78, H = 104;
test('all the way round the course the next metres stay in the corner, and nothing jumps', () => {
  const m = new NearMap(); let was = null, worst = 0, jump = 0;
  for (let d = 0; d < LOOP; d += 28 / 60) { const p = m.look(way, d, W, H, 1 / 60); for (const [x, y] of p) worst = Math.max(worst, -x, x - W, -y, y - H); if (was) for (const i of [0, 20, 40]) jump = Math.max(jump, Math.hypot(p[i][0] - was[i][0], p[i][1] - was[i][1])); was = p; }
  assert.ok(worst < 2, 'out of its corner by ' + worst.toFixed(1)); assert.ok(jump < 4, 'jumped by ' + jump.toFixed(1));
});
test('a right turn ahead goes to the right, a left one to the left; the rider is the lowest point of a straight way', () => {
  const turns = cornersOf(TURNS), r = turns.find(t => t[0] > 1000 && t[2] > 1), l = turns.find(t => t[0] > 1000 && t[2] < -1), side = t => { const m = new NearMap(); m.look(way, t[0] - 20, W, H, 1); return m.at(t[1] - t[0] + 50)[0] - m.at(0)[0]; }; assert.ok(side(r) > 8); assert.ok(side(l) < -8);
  const s = new NearMap(), one = new Way([], 1000), p = s.look(one, 100, W, H, 1); assert.ok(Math.abs(p[0][1] - (H - PAD)) < .1); assert.ok(Math.abs(p.at(-1)[1] - PAD) < 2); assert.ok(Math.abs(p[0][0] - W / 2) < .01);
  assert.ok(AHEAD >= 300 && AHEAD <= 400); const [, a] = s.at(100), [, b] = s.at(200); assert.ok(a > b, 'further on is higher up');
});
test('somewhere else at once (a new ride): there at once', () => { const m = new NearMap(); m.look(way, 100, W, H, 1 / 60); const a = m.look(way, 1500, W, H, 1 / 60), b = new NearMap().look(way, 1500, W, H, 1); a.forEach((p, i) => assert.ok(Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) < .01)); });
