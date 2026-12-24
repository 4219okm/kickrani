// a file that does not come is asked for again (js/again.js): a phone on the move loses one now and then
import test from 'node:test'; import assert from 'node:assert/strict';
import { get, images, TRIES } from '../../js/again.js';
const ok = { ok: true, status: 200 }, now = f => f();
test('get: a request that fails is made again, and the answer given', async () => {
  let n = 0; const r = await get('a', { ask: async () => { if (++n < TRIES) throw new TypeError('Failed to fetch'); return ok; }, wait: now }); assert.equal(r, ok); assert.equal(n, TRIES);
});
test('get: a busy server is asked again, a file that is not there is not', async () => {
  let n = 0; assert.equal(await get('a', { ask: async () => ++n < 2 ? { ok: false, status: 503 } : ok, wait: now }), ok); assert.equal(n, 2);
  n = 0; assert.equal((await get('a', { ask: async () => { n++; return { ok: false, status: 404 }; }, wait: now })).status, 404); assert.equal(n, 1);
});
test('get: after the last try the failure is told', async () => { let n = 0; await assert.rejects(get('a', { ask: async () => { n++; throw new TypeError('gone'); }, wait: now }), /gone/); assert.equal(n, TRIES); });
test('images: a picture that fails is loaded again; the failure is told once, at the end', () => {
  let n = 0, told = 0, got = 0, bad = 1; class Loader { load(url, done, going, fail) { n++; bad-- > 0 ? fail(new Error('x')) : done({ url }); } }
  images(Loader, now); new Loader().load('a', q => { got++; assert.equal(q.url, 'a'); }, undefined, () => told++); assert.deepEqual([n, got, told], [2, 1, 0]);
  n = got = 0; bad = 99; new Loader().load('a', () => got++, undefined, () => told++); assert.deepEqual([n, got, told], [TRIES, 0, 1]);
  bad = 99; new Loader().load('a', () => got++);   // nobody to tell
});
test('images: what waits to be asked for again still counts among what is being fetched', () => {
  let open = 0, least = 9, bad = 2; const held = []; class Loader { constructor() { this.manager = { itemStart() { open++; }, itemEnd() { open--; least = Math.min(least, open); } }; } load(url, done, going, fail) { this.manager.itemStart(url); if (bad-- > 0) fail(new Error('x')); else { done({}); least = 9; } this.manager.itemEnd(url); } }
  images(Loader, f => held.push(f)); let got = 0; new Loader().load('a', () => got++); while (held.length) { assert.equal(open, 1); held.shift()(); } assert.equal(got, 1); assert.equal(open, 0);
});
