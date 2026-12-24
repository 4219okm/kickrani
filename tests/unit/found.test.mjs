// The places found, the next one and where a ride can be taken up again (js/found.js), with the ride's own places.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Places } from '../../js/found.js'; import { ROOMS } from '../../js/roomplan.js'; import { LEN } from '../../js/pangyo.js';
const LOOP = LEN + 650 + 830, START = -830, box = () => { const m = {}; return { m, getItem: k => m[k] ?? null, setItem(k, v) { m[k] = String(v); } }; }, get = s => new Places(ROOMS, START, LOOP, s || box());
test('in the order they are ridden, each once', () => {
  const p = get(); assert.equal(p.list.length, ROOMS.length); for (let i = 1; i < p.list.length; i++) assert.ok(p.list[i].at >= p.list[i - 1].end - 1e-6, p.list[i].id);
  assert.equal(p.last(0), -1); assert.equal(p.last(p.list[2].at + 1), 2); assert.equal(p.next(0).id, p.list[0].id); assert.equal(Math.round(p.next(p.list[0].at - 340).left), 340);
  assert.equal(p.next(p.list.at(-1).at + 1).id, p.list[0].id, 'after the last one the first comes round again'); assert.equal(p.last(LOOP + 5), p.list.length - 1);
});
test('a ride is taken up at the last place it reached, and only once the first one is behind', () => {
  const p = get(), [a, b] = p.list; assert.equal(p.from(a.at - 50), null); assert.equal(p.from(a.at + 20), null, 'still in the first'); assert.equal(p.from(a.end + 1).id, p.list[p.last(a.end + 1)].id); assert.equal(p.from(b.at + 5).id, b.id);
  assert.equal(p.from(LOOP + 100).id, p.list.at(-1).id);
});
test('what was found is kept; a place that is no more is left out; a browser that keeps nothing still counts this visit', () => {
  const s = box(), p = get(s); assert.equal(p.reach(ROOMS[3].id), true); assert.equal(p.reach(ROOMS[3].id), false); assert.equal(p.reach('nowhere'), false);
  assert.equal(get(s).found.size, 1); s.m['kickrani-places'] = JSON.stringify(['gone', ROOMS[0].id]); assert.deepEqual([...get(s).found], [ROOMS[0].id]); s.m['kickrani-places'] = '{'; assert.equal(get(s).found.size, 0);
  const q = new Places(ROOMS, START, LOOP, { getItem() { throw new Error(); }, setItem() { throw new Error(); } }); assert.equal(q.reach(ROOMS[0].id), true); assert.equal(q.found.size, 1);
});
