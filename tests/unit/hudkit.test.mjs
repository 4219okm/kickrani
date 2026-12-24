// The first rides' prompts, what a fall and a result say, where words on the picture stand (js/hudkit.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Lesson, SHOW, fallLine, CAUSE, medalLines, fitSide, popRows, bestMoment } from '../../js/hudkit.js';
const ride = (l, sec, s = {}) => { const seen = []; for (let i = 0; i < sec * 60; i++) { l.tick(1 / 60, s); seen.push(l.tip); } return seen; };

const taught = (l, sec = 1) => { for (const s of [{ jumped: true }, { steered: true }, { ring: true, done: true }, { gauge: true, boosted: true }]) { ride(l, sec, { ring: s.ring, gauge: s.gauge }); l.tick(1 / 60, s); ride(l, sec); } };
test('a first ride asks for one thing at a time, each at most four seconds: jump, steer, the ring, the boost', () => {
  const l = new Lesson(); l.begin(1); const seen = ride(l, 40, { ring: true, gauge: true }); let run = 0, last = null;
  for (const t of seen) { run = t && t === last ? run + 1 : 1; last = t; assert.ok(!t || run <= SHOW * 60 + 1, t + ' stood ' + run / 60 + ' s'); }
  assert.deepEqual([...new Set(seen.filter(Boolean))].slice(0, 3), ['jump', 'steer', 'ring']); l.tick(1 / 60, { done: true }); assert.ok(ride(l, 2, { gauge: true }).includes('boost'));
});
test('what is asked for ends the prompt; the jump and the steering are praised for a moment, the ring and the boost have words of their own', () => {
  const l = new Lesson(); l.begin(1); ride(l, 1); assert.equal(l.tip, 'jump'); l.tick(1 / 60, { jumped: true }); assert.equal(l.tip, 'ok'); ride(l, 1); assert.equal(l.tip, 'steer'); l.tick(1 / 60, { steered: true }); assert.equal(l.tip, 'ok'); ride(l, 1); assert.equal(l.tip, null, 'the ring is not near yet');
  l.tick(1 / 60, { ring: true }); assert.equal(l.tip, 'ring'); l.tick(1 / 60, {}); assert.equal(l.tip, null, 'passed by'); ride(l, 1, { ring: true }); assert.equal(l.tip, 'ring', 'and said again at the next one');
  l.tick(1 / 60, { ring: true, done: true }); assert.notEqual(l.tip, 'ok'); ride(l, 1); assert.equal(l.tip, null, 'the gauge is not full'); l.tick(1 / 60, { gauge: true }); assert.equal(l.tip, 'boost'); l.tick(1 / 60, { boosted: true }); assert.equal(l.tip, null); assert.ok(l.over);
});
test('no prompt stands while the rider is in the air or the ramp is still to come: the next one waits for the landing', () => {
  const l = new Lesson(); l.begin(1); ride(l, 1); l.tick(1 / 60, { jumped: true, wait: true }); assert.equal(l.tip, 'ok', 'the praise comes at once'); const up = ride(l, 3, { wait: true }).slice(60); assert.ok(up.every(t => !t), 'nothing up there'); l.tick(1 / 60, {}); assert.equal(l.tip, 'steer');
});
test('off a ramp without a tap is no jump of their own: asked again after a rest, and not for ever', () => {
  const l = new Lesson(); l.begin(1); ride(l, 3); ride(l, 2, { wait: true }); assert.equal(l.tip, null); const s = ride(l, 9); assert.ok(s.includes('jump')); assert.ok(s.includes(null)); assert.ok(ride(l, 12).includes('steer'));
});
test('a customer passed before the ring was spoken of is no mistake', () => {
  const l = new Lesson(); l.begin(1); assert.ok(l.early); ride(l, 1); l.tick(1 / 60, { jumped: true }); ride(l, 1); l.tick(1 / 60, { steered: true }); ride(l, 1); assert.ok(l.early, 'no ring near yet'); l.tick(1 / 60, { ring: true }); assert.equal(l.early, false);
  const o = new Lesson(); o.begin(3); assert.equal(o.early, false);
});
test('what was done before it is asked for counts: it is not asked for any more', () => { const l = new Lesson(); l.begin(1); l.tick(1 / 60, { steered: true, boosted: true }); ride(l, 1); l.tick(1 / 60, { jumped: true }); const s = ride(l, 3, { ring: true }); assert.ok(!s.includes('steer')); assert.ok(s.includes('ring')); l.tick(1 / 60, { ring: true, done: true }); assert.ok(!ride(l, 5, { gauge: true }).includes('boost')); });
test('the turn in the air is taught on the first big ramp of the second ride, and on the first ride once the rest is done: time at .4 for .8 s; once a ride, not on the third', () => {
  for (const n of [1, 2, 3]) { const l = new Lesson(); l.begin(n); assert.equal(l.slow, 1); if (n === 1) { l.ramp(); assert.equal(l.flick, 0, 'not on top of the jump'); taught(l); assert.ok(l.over); } l.ramp(); if (n === 3) { assert.equal(l.slow, 1); assert.equal(l.flick, 0); continue; }
    let t = 0; for (; l.slow <= .401; t += 1 / 60) l.real(1 / 60, true); assert.ok(t > .75 && t < .87, 'slow for ' + t); assert.ok(l.flick > 0); for (let i = 0; i < 180; i++) l.real(1 / 60, true); assert.equal(l.slow, 1); assert.equal(l.flick, 0); l.ramp(); assert.equal(l.slow, 1, 'once a ride'); }
});
test('the flick goes once the trick has begun, or the wheels are down', () => { for (const [air, trick] of [[true, true], [false, false]]) { const l = new Lesson(); l.begin(2); l.ramp(); l.real(.1, true); l.real(1 / 60, air, trick); assert.equal(l.slow, 1); assert.equal(l.flick, 0); } });
test('from the second ride on there is nothing to ask for', () => { for (const n of [2, 3, 9]) { const l = new Lesson(); l.begin(n); assert.ok(ride(l, 20, { ring: true, gauge: true }).every(t => !t)); } });

test('a fall is named by its cause, with what it cost', () => {
  assert.equal(fallLine('pwalk', false, 14), '보행자와 부딪힘 · 배터리 -14'); assert.equal(fallLine('car', true, 0), '자동차와 부딪힘 · +3초'); assert.equal(fallLine('car', true, 14), '자동차와 부딪힘 · +3초 · 배터리 -14');   // an event on the ride costs both
  assert.equal(fallLine('car', false, 0), '자동차와 부딪힘'); assert.equal(fallLine('who knows', false, 14), '넘어짐 · 배터리 -14');
  for (const k in CAUSE) assert.ok(CAUSE[k].length <= 14, CAUSE[k]);
  // whatever can be run into says what it was: a hydrant is no bench
  assert.equal(CAUSE.hydrant, '소화전에 부딪힘'); assert.ok(Object.entries(CAUSE).every(([k, t]) => !t.includes('벤치') || k === 'bench')); assert.ok(!CAUSE.furn.includes('벤치'));
  const JS = new URL('../../js/', import.meta.url), src = [...readdirSync(JS), ...readdirSync(new URL('rooms/', JS)).map(f => 'rooms/' + f)].filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(f, JS), 'utf8')).join('\n');
  const own = new Set([...src.matchAll(/([a-zA-Z]+): \{ dim: /g)].map(m => m[1])), whys = new Set([...src.matchAll(/\bwhy: '([a-zA-Z]+)'/g), ...src.matchAll(/P\.hard\([^;]*?, '([a-zA-Z]+)'\)/g)].map(m => m[1]));
  assert.ok(whys.size > 12); for (const k of whys) assert.ok(CAUSE[k] || own.has(k), `${k}: no words for it`);
});
test('the result says what was reached and how far the next medal is, never "no medal, new best"', () => {
  const m = { dev: 43, gold: 45.6, silver: 52.1, bronze: 60.8 };
  assert.deepEqual(medalLines({ time: 84, medal: null, first: true, newBest: true }, m), { head: '첫 완주!', next: ['bronze', 23.2] });
  assert.deepEqual(medalLines({ time: 70, medal: null, newBest: true }, m), { head: '최고 기록!', next: ['bronze', 9.2] });
  assert.deepEqual(medalLines({ time: 70, medal: null }, m), { head: '', next: ['bronze', 9.2] });
  assert.deepEqual(medalLines({ time: 50, medal: 'silver', newBest: true }, m), { medal: 'silver', head: '최고 기록!', next: ['gold', 4.4] });
  assert.deepEqual(medalLines({ time: 42, medal: 'dev', first: true, newBest: true }, m), { medal: 'dev', head: '첫 완주!', next: null });
});
test('a word at the side stays whole on the screen at its largest', () => {
  for (const side of [-1, 1]) for (const x of [-50, 20, 200, 380, 500]) for (const w of [60, 130, 220]) { const r = fitSide(x, w, side, 390, 1.6), k = r.k * 1.6, a = side > 0 ? r.x : r.x - w * k, b = side > 0 ? r.x + w * k : r.x; assert.ok(a >= 11.9 && b <= 378.1, `${a}..${b}`); }
});
test('lines under one another never touch, at their largest', () => {
  const ps = [{ s: 1.35, w: 300 }, { s: 1.05, w: 150 }, { s: 1, w: 500 }], rows = popRows(ps, 200, 19, 366); let b = 200;
  rows.forEach((r, i) => { assert.ok(r.y - r.fs * r.k0 * .95 >= b - .01, i + ' starts above ' + b); b = r.y; assert.ok(ps[i].w * r.fs / 19 * r.k0 <= 366.1); });
});
test('the best moment of a ride: its richest chain, else its deliveries, else nothing', () => {
  assert.equal(bestMoment({ chain: { n: 7, pts: 2340 }, orders: 3 }), '×7 연속 · 2,340점'); assert.equal(bestMoment({ chain: { n: 1, pts: 60 }, orders: 3, perfect: 2 }), '완벽한 전달 2번'); assert.equal(bestMoment({ orders: 3 }), '배달 3번'); assert.equal(bestMoment({}), '');
});
