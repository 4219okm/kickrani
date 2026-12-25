import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { RP, RS, MOD, DIM, rng, ceil } from './rooms-node.mjs'; import * as T from '../../js/roomsets.js'; import * as S from '../../js/surprise.js';
const { ROOMS, lineAt } = RP, HERE = ROOMS.filter(r => S.SHOWS[r.id]), solid = JSON.parse(readFileSync(new URL('./rooms-solid.json', import.meta.url)));
const laid = (r, s, on = true) => { const own = S.stage(r, MOD[r.id].rows(rng(s * 31 + r.d0), s % 3), on, s % 2 ? 1 : -1), kinds = T.harvest(Array.from({ length: 8 }, (_, k) => MOD[r.id].rows(rng(k * 97 + 5), k % 3))), v = T.vary(r, own, s % 3, { kinds, dims: DIM, ceil, rnd: rng(s * 7 + 1), clear: on && S.SHOWS[r.id].clear }); return RS.lay(r, on ? S.sweep(r.id, v) : v, DIM, ceil); };
test('a surprise on every second visit: not twice running in a place, not in two rooms running', () => {
  for (const ride of [1, 2, 37, 4400]) for (let i = 0; i < 16; i++) for (let lap = -1; lap < 4; lap++) { assert.notEqual(S.isOn(i, ride, lap), S.isOn(i, ride, lap + 1)); assert.notEqual(S.isOn(i, ride, lap), S.isOn(i + 1, ride, lap)); }
  let on = 0; for (let ride = 1; ride <= 100; ride++) on += S.isOn(3, ride, 0); assert.ok(on > 40 && on < 60); assert.ok(HERE.length >= 14, 'every room has one of its own'); const own = HERE.map(r => S.SHOWS[r.id]).filter(s => s.say).map(s => s.say); assert.equal(new Set(own).size, own.length);
});
test('it is laid out where nothing else stands, and leaves one way that is plainly free and marked by cups', () => {
  for (const r of HERE) { const s = S.SHOWS[r.id]; if (s.mine) continue; for (let k = 0; k < 40; k++) { const list = laid(r, k), side = k % 2 ? 1 : -1, say = `${r.id} seed ${k}`, mine = list.filter(q => q[1] !== 'cups' && q[3] && (q[3].show || (s.rows || []).length && (q[3].told === 1 || q[3].told === s.say))); assert.equal(mine.length, (s.own ? 1 : 0) + (s.rows || []).length, say);
    for (const q of list) if (q[1] !== 'cups' && !mine.includes(q) && !(q[3] && (q[3].stand || q[3].told))) assert.ok(q[0] < s.clear[0] || q[0] > s.clear[1], `${say}: ${q[1]} at ${q[0]}`);
    if (s.cups === undefined) continue; const c = list.find(q => q[1] === 'cups' && q[0] === s.u && q[3].n === 6), hw = lineAt(r, s.u)[2]; assert.ok(c, say); assert.ok(Math.abs(c[2]) < hw - .3); const over = side * (s.x ?? 1); if (s.x) assert.ok(Math.sign(c[2]) === -Math.sign(over) || !c[2], say);
    const w = T.through(r, s.u, mine.filter(q => !['ball', 'balloons', 'bubbles', 'sheets', 'dark', 'panes', 'truck'].includes(q[3].show)).map(q => q[1] === 'own' ? [q[0], { load: 'timbers' }[q[3].show] || 'own', q[2]] : q), DIM); assert.ok(w[1] - w[0] > 2.2 && c[2] > w[0] && c[2] < w[1], `${say}: ${w.map(v => v.toFixed(1))}, cups at ${c[2].toFixed(1)}`); } }
});
test('no surprise stands in a wall or on a ledge, a gap or a square corner; without it the room is its old self', () => {
  for (const r of HERE) { const s = S.SHOWS[r.id]; if (s.mine) continue; const u = s.u; assert.ok(!(r.leaps || []).some(([a, b]) => u > a - 10 && u < b + 8) && !r.keys.some(k => k[4] === 'j' && Math.abs(k[0] - u) < 9), r.id); assert.ok(s.own === 'truck' || !(r.corners || []).some(([a, b]) => b - a < 60 && u > a - 2 && u < b + 2), `${r.id} in a corner`);
    assert.ok(!solid[r.id].some(([q, x, hx, hz]) => !(hx < .2 && hz > 2) && Math.abs(q - u) < hz + 4 && Math.abs(x) - hx < lineAt(r, u)[2] - .4), r.id); }
  for (const r of HERE) for (let k = 0; k < 10; k++) assert.ok(!laid(r, k, false).some(q => q[3] && q[3].show));
});
test('whatever comes with a surprise is known as part of it, so that a first ride can go without: things made for it and people alike', () => {
  for (const r of HERE) { if (S.SHOWS[r.id].mine) continue; const old = new Set(MOD[r.id].rows(rng(5 + r.d0), 0).map(q => JSON.stringify(q))); for (const q of S.stage(r, MOD[r.id].rows(rng(5 + r.d0), 0), true, 1)) assert.equal(S.ofShow(q[1], q[3]), !old.has(JSON.stringify(q)) && q[1] !== 'cups', `${r.id}: ${q[1]} at ${q[0]}`); }
});
test('every word of theirs is known in English', () => { for (const s of Object.values(S.SHOWS)) if (s.say) assert.ok(S.EN[s.say]); });
