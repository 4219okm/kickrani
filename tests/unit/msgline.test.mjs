// The one line of words over the road (js/msgline.js): never two at a time, the most important first, nothing told long after it happened.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MsgLine, RANK, LIFE, rows } from '../../js/msgline.js';
// what stood there over sec seconds: [what, for how long]
const run = (l, sec, states = () => [], held) => { const seen = []; for (let t = 0; t < sec; t += 1 / 60) { const m = l.tick(1 / 60, states(t), held && held(t)), k = m ? m.kind + (m.t ? ' ' + m.t : '') : '-'; if (!seen.length || seen.at(-1)[0] !== k) seen.push([k, 0]); seen.at(-1)[1] += 1 / 60; } return seen; };
const kinds = s => s.map(x => x[0]);
test('danger before the ring, the ring before the place, the place before points', () => {
  const order = ['warn', 'ring', 'place', 'points']; for (let i = 1; i < order.length; i++) assert.ok(RANK[order[i - 1]] > RANK[order[i]]);
  const l = new MsgLine(); l.push('points', { t: '+60' }); l.push('place', { t: '옥상 길' }); assert.equal(l.tick(1 / 60, [{ kind: 'ring' }, { kind: 'warn' }, { kind: 'far' }]).kind, 'warn');
  assert.equal(l.tick(1 / 60, [{ kind: 'ring' }]).kind, 'ring'); assert.equal(l.tick(1 / 60, [{ kind: 'far' }]).kind, 'place');
});
test('a place\'s name comes at once, stands its time though points come in, and they are told right after it', () => {
  const l = new MsgLine(); l.push('place', { t: '숲길' }); const s = []; for (let i = 0; i < 260; i++) { if (i === 110) l.push('points', { t: '+300' }); const m = l.tick(1 / 60, [{ kind: 'far' }]); s.push(m.kind); }
  assert.equal(s[0], 'place'); assert.ok(s.lastIndexOf('place') / 60 > LIFE.place[1] - .1); assert.equal(s[s.lastIndexOf('place') + 1], 'points'); assert.equal(s.at(-1), 'far');
});
test('a danger cuts in at once and what it cut short comes again if there is time; a ring just ahead waits for the least time of what stands', () => {
  let l = new MsgLine(); l.push('place', { t: '숲길' }); let s = run(l, 5, t => [t > .3 && t < 1.5 && { kind: 'warn' }, { kind: 'far' }]); assert.deepEqual(kinds(s), ['place 숲길', 'warn', 'place 숲길', 'far']); assert.ok(s[0][1] < .35);
  l = new MsgLine(); l.push('place', { t: '숲길' }); s = run(l, 5, t => [t > .3 && { kind: 'ring' }]); assert.deepEqual(kinds(s), ['place 숲길', 'ring']); assert.ok(s[0][1] >= LIFE.place[0] - .02 && s[0][1] < LIFE.place[0] + .1);
});
test('points: the newest of them, at the pace of being read, none long after they were made', () => {
  const l = new MsgLine(), s = []; for (let i = 0; i < 120; i++) { if (i % 6 === 0 && i < 60) l.push('points', { t: '+' + i }); const m = l.tick(1 / 60); s.push(m && m.t); }
  const seen = [...new Set(s)].filter(Boolean); assert.deepEqual([seen[0], seen.at(-1)], ['+0', '+54']); assert.ok(seen.length <= 4, seen.join()); for (const t of seen.slice(0, -1)) assert.ok(s.filter(x => x === t).length >= 27, t);
  l.clear(); l.push('points', { t: '+60' }); assert.deepEqual(kinds(run(l, 2, () => [{ kind: 'ring' }])), ['ring'], 'the ring took too long: they are past');
});
test('a fall takes the words of what went well away; the same words again start over, they do not stand twice', () => {
  const l = new MsgLine(); l.push('points', { t: '초근접! +120' }); l.tick(1 / 60); l.push('fall', { t: '벽에 부딪힘' }); assert.deepEqual(kinds(run(l, 3)), ['fall 벽에 부딪힘', '-']);
  l.push('points', { t: 'a' }); run(l, .8); l.push('points', { t: 'a' }); const s = run(l, 2); assert.equal(s[0][0], 'points a'); assert.ok(s[0][1] > .8); assert.deepEqual(kinds(s), ['points a', '-']);
});
test('while an event\'s banner stands there nothing else does; the place comes after it if it is still the place', () => {
  const l = new MsgLine(); l.push('place', { t: '언덕 주택가' }); assert.deepEqual(kinds(run(l, 6, () => [], t => t < 3)), ['-', 'place 언덕 주택가', '-']); l.push('place', { t: '언덕 주택가' }); assert.deepEqual(kinds(run(l, 8, () => [], t => t < 5)), ['-']);
});
test('words that do not fit get smaller, but never under the least size: then they stand in two rows of about the same length', () => {
  const w = (t, s) => t.length * s * .9; assert.deepEqual(rows('옥상 길', 226, 20, 16, w), { size: 20, rows: ['옥상 길'] }); assert.deepEqual(rows('앞 라이더를 따라가 봐요', 226, 20, 16, w), { size: 19, rows: ['앞 라이더를 따라가 봐요'] });
  const r = rows('급한 손님! 시간 안에 닿으면 두 배로 받아요', 226, 20, 16, w); assert.equal(r.size, 16); assert.equal(r.rows.length, 2); assert.ok(Math.abs(r.rows[0].length - r.rows[1].length) < 7, r.rows.join('|')); for (const t of r.rows) assert.ok(w(t, 16) <= 226);
});
