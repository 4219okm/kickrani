import test from 'node:test'; import assert from 'node:assert/strict';
import { AirMoves, MOVES, POOLS, CH, SAFE, GATHER, NAMES, called } from '../../js/airmoves.js';
const DT = 1 / 60, TAU = Math.PI * 2, OFF = ['hl', 'hr', 'fl', 'fr'], POS = ['px', 'py', 'pz', 'sx', 'sy', 'sz'], ANG = ['yaw', 'whip', 'bar'];
const seq = s => () => (s = (s * 16807) % 2147483647) / 2147483647, near0 = (o, e = 1e-6) => [...OFF, ...POS, 'up', 'pit', 'rol', 'sp', 'sw', 'sr', 'tw', 'hd', 'hp', 'arc', 'sid', 'man', 'hld', 'hrd'].every(k => Math.abs(o[k]) < e) && ANG.every(k => Math.abs(o[k] / TAU - Math.round(o[k] / TAU)) < e);
const AIR = Object.keys(MOVES).filter(k => MOVES[k].air), HELD = ['tweak'], LOOSE = AIR.filter(k => !HELD.includes(k)), COPY = o => { const r = {}; for (const k of CH) r[k] = o[k]; return r; };
// how far the body and the scooter go in a step, and how far a free hand or foot does (arms and legs about .55 and .8 m long)
const moved = (a, b) => Math.max(Math.hypot(b.px - a.px, b.py - a.py, b.pz - a.pz), Math.hypot(b.sx - a.sx, b.sy - a.sy, b.sz - a.sz));
const apart = o => Math.hypot(o.sx - o.px, o.sy - o.py, o.sz - o.pz);
test('each move, in every air from .5 to 2 s: from nothing to nothing, home .2 s before the wheels are down, no jump of the picture on the way', () => {
  for (const name of LOOSE) { let n = 0; for (let air = .5; air <= 2; air += .05) for (const side of [-1, 1]) {
    const a = new AirMoves({ rnd: seq(7) }); if (!a.play(name, { left: air, side })) { assert.ok(air - SAFE < MOVES[name].D[0] + 1e-9, name + ' refused ' + air); continue; } n++;
    let was = COPY(a.out), t = 0; assert.ok(near0(was), name + ' begins at rest');
    for (; t < air; ) { a.step(DT, air - t); t += DT; const o = COPY(a.out), lim = MOVES[name].shove || .12; assert.ok(moved(was, o) <= lim, `${name} ${air.toFixed(2)} at ${t.toFixed(2)}: ${moved(was, o)}`); if (air - t <= SAFE - DT) assert.ok(near0(o), `${name} ${air.toFixed(2)} not home at ${(air - t).toFixed(2)}`); was = o; }
    assert.equal(a.now, null); }
    assert.ok(n, name + ' is never played'); }
});
test('cut short at any step it comes together within .12 s, and the picture does not jump', () => {
  for (const name of Object.keys(MOVES)) { const air = 1.6; for (let cut = 1; cut < 90; cut++) { const a = new AirMoves({ rnd: seq(3) }); a.play(name, { left: air, side: 1 }); for (let i = 0; i < cut; i++) a.step(DT, air - i * DT); const s = COPY(a.out), far = Math.max(apart(s), Math.hypot(s.px, s.py, s.pz), Math.hypot(s.sx, s.sy, s.sz)); a.gather(); let was = COPY(a.out); assert.ok(moved(s, was) < 1e-9); let g = 0;
    for (let i = 0; i < Math.round(GATHER / DT); i++) { a.step(DT, 0); const o = COPY(a.out), m = moved(was, o); g = Math.max(g, m); was = o; } assert.ok(near0(was), `${name} cut at ${cut}: not together`); assert.ok(g <= Math.max(.12, far / GATHER * DT * 1.6), `${name} cut at ${cut}: ${g} of ${far}`); } }
});
test('when the air turns out shorter than it looked, everything is home before the ground all the same', () => {
  for (const name of LOOSE) for (const [to, at] of [[.5, .15], [.35, .2], [.25, .3], [.7, .1]]) { const a = new AirMoves({ rnd: seq(5) }); let left = 1.7; if (!a.play(name, { left, side: 1 })) continue; for (let t = 0; left > 0; t += DT) { if (t >= at && left > to) left = to; a.step(DT, left); left -= DT; if (left < .1) assert.ok(near0(a.out), `${name}: ${to} s left at ${at}, still out at ${left.toFixed(2)}`); } }
});
test('another tap in the middle of one: the next takes over from where the body is, without a jump', () => {
  for (const one of AIR) for (const two of AIR) for (let at = 2; at < 40; at += 5) { const a = new AirMoves({ rnd: seq(9) }); if (!a.play(one, { left: 1.7, side: 1 })) continue; for (let i = 0; i < at; i++) a.step(DT, 1.7 - i * DT); const s = COPY(a.out), far = Math.max(Math.hypot(s.px, s.py, s.pz), Math.hypot(s.sx, s.sy, s.sz)); a.play(two, { left: 1.7, side: 1 }); assert.ok(moved(s, a.out) < 1e-9); let was = s; for (let i = 0; i < 8; i++) { a.step(DT, 1.7 - i * DT); const o = COPY(a.out); assert.ok(moved(was, o) <= .12 + (MOVES[two].shove || .12) + far / GATHER * DT * 1.6, `${one} to ${two} at ${at}`); was = o; } }
});
test('never the same one twice running, and all of them come', () => {
  for (const pool of Object.keys(POOLS)) { const a = new AirMoves({ rnd: seq(11) }), seen = {}; let last = null, none = 0; for (let i = 0; i < 400; i++) { const k = a.begin(pool, { left: 1.7, side: 1 }); if (!k) { none++; continue; } if (POOLS[pool].length > 1) assert.notEqual(k, last, pool); last = k; seen[k] = (seen[k] || 0) + 1; a.rest(); } for (const k of POOLS[pool]) if (k) assert.ok(seen[k] > 60, `${pool} ${k} ${seen[k]}`); if (POOLS[pool].includes(null)) assert.ok(none > 40 && none < 200, `${pool}: nothing ${none}`); }
});
test('it never looks like a crash: the scooter stays upright, and the free pose is held for .12 s at least', () => {
  for (const name of LOOSE) { const m = MOVES[name], a = new AirMoves({ rnd: seq(2) }), air = m.D[0] + SAFE + .001; assert.ok(a.play(name, { left: air, side: 1 }), name); let held = 0, best = 0; for (let t = 0; t < air; t += DT) { a.step(DT, air - t); const o = a.out; assert.ok(Math.abs(o.sr) < .5 && Math.abs(o.sp) < .7, name + ' tips over'); held = Math.max(...OFF.map(k => o[k])) > .92 ? held + DT : 0; best = Math.max(best, held); } assert.ok(best >= .118, `${name} held ${best.toFixed(3)}`); }
});
test('with less motion only the hands and the feet move', () => {
  for (const name of LOOSE) { const a = new AirMoves({ rnd: seq(4), calm: true }); if (!a.play(name, { left: 1.4, side: 1 })) continue; let off = 0; for (let t = 0; t < 1.4; t += DT) { a.step(DT, 1.4 - t); for (const k of [...POS, ...ANG, 'pit', 'rol', 'sp', 'sw', 'sr']) assert.equal(a.out[k], 0, `${name} ${k}`); off = Math.max(off, ...OFF.map(k => a.out[k])); } assert.ok(off > .9, name); }
});
test('under a low ceiling the body rises no further than there is room, and near the ground the scooter sinks no lower than it', () => {
  for (const name of AIR) { const a = new AirMoves({ rnd: seq(6) }); if (!a.play(name, { left: 1.3, side: 1 })) continue; for (let t = 0; t < 1.3; t += DT) { a.step(DT, 1.3 - t, { room: .1, high: .1 }); assert.ok(a.out.py <= .101 && a.out.sy >= -.051, `${name} ${a.out.py} ${a.out.sy}`); } }
});
test('the catch is said once, as hands or feet come back', () => {
  for (const name of LOOSE) { const a = new AirMoves({ rnd: seq(8) }); if (!a.play(name, { left: 1.6, side: 1 })) continue; let n = 0; for (let t = 0; t < 1.6; t += DT) { a.step(DT, 1.6 - t); if (a.caught) n++; } assert.equal(n, 1, name); }
});
test('a ceiling that comes while the body is up lets it down over a tenth of a second or so, never in one step', () => {
  for (const name of ['stepoff', 'varial', 'send', 'superman']) { const a = new AirMoves({ rnd: () => .3 }); a.play(name, { left: 1.6, side: 1 }); let left = 1.6, was = 0, most = 0, n = 0; for (let i = 0; i < 96; i++) { left -= 1 / 60; const o = a.step(1 / 60, left, { room: i < 26 ? 9 : 0 }); if (i >= 26) { most = Math.max(most, was - o.py); if (o.py > .001) n++; } was = o.py; } assert.ok(most <= 2.8 / 60 + 1e-6, name + ' ' + most); assert.ok(n <= 9, name + ' was up for ' + n); }
});
test('held at the start of the running mount it goes there from the riding pose by degrees, and the mount goes on from it without a step, to either side', () => {
  for (const side of [1, -1]) { const a = new AirMoves(); assert.equal(a.ready('mount', 0, side).on, 0); let was = 0; for (let k = 0; k <= 1.0001; k += .05) { const o = a.ready('mount', Math.min(1, k), side); assert.ok(Math.abs(o.px - was) < .04); was = o.px; } assert.ok(Math.abs(was) > .4 && Math.sign(was) === -side); const q = { ...a.out }; a.play('mount', { side }); assert.ok(Math.abs(a.out.px - q.px) < 1e-9 && Math.abs(a.out.pz - q.pz) < 1e-9 && a.out.hl === q.hl && a.out.hr === q.hr); }
});
test('a third tap waits until the second move is nearly through, is never shorter than .45 s, and comes only if there is time for it', () => {
  for (const one of POOLS.second) for (const [tap, air] of [[.2, 1.6], [.3, 1.3], [.1, 1.2], [.35, 1]]) { const a = new AirMoves({ rnd: seq(5) }); a.play(one, { left: air, side: 1 }); let left = air, was = one, at = null, cut = 0; for (let i = 0; left > 0; i++) { if (i === Math.round(tap / DT)) a.after(['third'], { left }); const u = a.u; left -= DT; a.step(DT, left); if (a.now !== was) { if (was === one) cut = a.now ? u : 1; if (a.now && at === null) { at = i; assert.ok(POOLS.third.includes(a.now)); assert.ok(a.D >= .45); } was = a.now; } } assert.ok(cut >= .7, `${one}: ${cut}`); assert.ok(near0(a.out)); if (air >= 1.6) assert.ok(at !== null, one); if (air <= 1) assert.equal(at, null); }
  const a = new AirMoves({ rnd: seq(5) }); assert.ok(a.after(['send', 'third'], { left: 1.5 }) === 'send'); const b = new AirMoves({ rnd: seq(5) }); assert.ok(POOLS.third.includes(b.after(['send', 'third'], { left: .7 })));
});
test('there is a move for every tap: whatever is drawn fits the time there is, and with hardly any the scooter is still pulled up', () => {
  const a = new AirMoves({ rnd: seq(21) }); for (let i = 0; i < 200; i++) for (const left of [.5, .56, .76, .9]) { assert.ok(a.begin('hop', { left }), 'hop ' + left); } for (const left of [.66, .8, 1]) assert.ok(a.begin('second', { left })); for (const left of [.27, .41, .5]) assert.equal(a.begin('second', { left }) || a.begin('tweak', { left }), 'tweak');
});
test('a move with hands and feet on throws the deck well aside, and it is straight again as the wheels touch', () => {
  for (const name of HELD) for (let air = MOVES[name].D[0] + (MOVES[name].safe ?? SAFE) + .001; air < 1; air += .03) for (const side of [-1, 1]) { const a = new AirMoves({ rnd: seq(3) }); assert.ok(a.play(name, { left: air, side })); let far = 0, turn = () => a.out.sw + a.out.whip; for (let t = 0; t < air; t += DT) { a.step(DT, air - t); far = Math.max(far, Math.abs(turn())); for (const k of OFF) assert.equal(a.out[k], 0); } assert.ok(far > .4, name + ' ' + far); assert.ok(Math.abs(turn()) < .06 && Math.abs(a.out.sp) < .06 && Math.abs(a.out.sr) < .06, `${name} ${air}: ${turn()}`); }
});
// what the riders teach, move by move
const film = (name, o = {}) => { const a = new AirMoves({ rnd: seq(3) }), F = []; assert.ok(a.play(name, { left: 1.6, side: 1, ...o }), name); while (a.now) { const u = a.u; a.step(DT, 1.6 - F.length * DT); F.push({ u, ...COPY(a.out) }); } return F; }, first = (F, f) => F.findIndex(f), last = (F, f) => F.length - 1 - [...F].reverse().findIndex(f);
test('they go down before they go up, nothing is let go in the first tenth, and the knees take the deck at the end', () => {
  for (const name of AIR) if (name !== 'tweak') { const F = film(name); assert.ok(Math.min(...F.filter(q => q.u < .15).map(q => q.py)) < -.03, name + ' does not dip'); for (const q of F) if (q.u < .08 && name !== 'send') for (const k of OFF) assert.ok(q[k] < .45, `${name} ${k} let go at ${q.u}`); }
});
test('hands that were off are on the bar before both feet are on the deck, and the feet come back together', () => {
  for (const name of LOOSE) { const F = film(name), H = q => Math.max(q.hl, q.hr), hands = last(F, q => H(q) > .3), feet = last(F, q => Math.max(q.fl, q.fr) > .3), both = F.some(q => H(q) > .9) && F.some(q => q.fl > .9 && q.fr > .9); if (both) assert.ok(hands < feet, `${name}: hands ${hands}, feet ${feet}`); if (F.some(q => q.fl > .9 && q.fr > .9)) for (const q of F) if (q.u > .75) assert.ok(Math.abs(q.fl - q.fr) < .02, name + ' one foot before the other'); }
});
test('where the trick is done with the feet the hands stay on the bar, and where it is done with the hands the feet stay on the deck', () => {
  for (const name of ['onefoot', 'nofoot', 'cancan', 'click', 'whip', 'heelwhip', 'superman', 'nacnac', 'tweak']) for (const q of film(name)) assert.ok(q.hl === 0 && q.hr === 0, name); for (const name of ['nohand', 'grab', 'barspin', 'tweak']) for (const q of film(name)) assert.ok(q.fl === 0 && q.fr === 0, name);
  for (const q of film('grab')) assert.ok(q.hl === 0, 'one hand stays on the bar'); assert.ok(film('grab').filter(q => q.hrd > .98 && q.hr > .98).length * DT > .15, 'and the other has the tail');
});
test('a tailwhip goes with the back foot and a heelwhip the other way, once round, the front foot out of the way first; the bar goes once round in a barspin with no hand on it', () => {
  for (const [name, s] of [['whip', 1], ['heelwhip', -1]]) for (const side of [1, -1]) { const F = film(name, { side }), a = Math.max(...F.map(q => q.whip * s)); assert.ok(Math.abs(a - TAU) < .01, name + ' ' + a); assert.ok(first(F, q => q.fl > .5) < first(F, q => q.fr > .5)); const on = F.filter(q => q.fr < .5 && q.u < .5).map(q => Math.abs(q.whip)); assert.ok(Math.max(...on) > .15, 'the foot goes with the deck it kicks'); let was = 0; for (const q of F) { assert.ok(q.u >= .9 || q.whip * s >= was - 1e-6 || Math.abs(q.whip) < 1e-6, name + ' goes back'); was = q.whip * s; } }
  const F = film('barspin'); assert.ok(Math.abs(Math.max(...F.map(q => q.bar)) - TAU) < .01); for (const q of F) if (q.bar > 1.6 && q.bar < 5) assert.ok(q.hl > .95 && q.hr > .95, 'a hand in the way of the bar');
});
test('sent ahead, the scooter is never further off than somebody stretched out could follow, and it is caught at the length of the arms', () => {
  const a = new AirMoves({ rnd: seq(3) }); a.play('send', { left: 1.6, side: 1 }); let far = 0, at = null; for (let i = 0; a.now; i++) { a.step(DT, 1.6 - i * DT); const o = a.out, gap = o.pz - o.sz; far = Math.max(far, gap); if (at === null && a.u > .5 && o.hl < .5) at = gap; } assert.ok(far > .9 && far < 1.4, 'gap ' + far); assert.ok(at > .35 && at < .75, 'caught at ' + at);
});
test('a landed air trick is called by what the body did: the last ones of the flight, a plain word where nothing is known', () => {
  assert.equal(called('공중 묘기', ['nohand', 'superman']), '슈퍼맨');
  assert.equal(called('더블 공중 묘기', ['nohand', 'superman', 'cancan']), '슈퍼맨 + 캔캔');
  assert.equal(called('360 스핀 + 공중 묘기', ['click']), '360 스핀 + 힐 클릭');
  assert.equal(called('더블 공중 묘기', ['click', 'click']), '더블 힐 클릭');
  assert.equal(called('공중 묘기', []), '공중 묘기'); assert.equal(called('더블 공중 묘기', ['superman']), '더블 공중 묘기'); assert.equal(called('360 스핀', ['superman']), '360 스핀');
  for (const p of ['hop', 'leap', 'second', 'third', 'tweak']) for (const k of POOLS[p]) assert.ok(NAMES[k], k);
});
test('it keeps the tricks of one flight, and forgets them when asked', () => {
  const m = new AirMoves({ rnd: () => .3 }); m.play('nohand', { left: 2 }); m.play('superman', { left: 2 }); m.play('fist'); assert.deepEqual(m.flown, ['nohand', 'superman']); assert.deepEqual(m.landed(), ['nohand', 'superman']); assert.deepEqual(m.flown, []);
});
