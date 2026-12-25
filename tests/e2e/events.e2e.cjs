// Missions as events on the ride: 출발 rides the 판교 loop and the zone 1 missions come up on the way, one at a time.
// An event runs the mission's rules (no battery drain, a crash is a fall), ends with a strip at the bottom, and the ride goes on.
// R on the strip runs it again from its start, with no banner and no intro (the retry flag); lap 1 keeps the cafe street clear.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

// ride on (the auto-drive, crashes ignored) until cond() holds in the page, at most sec seconds of game time
const until = (p, cond, sec = 200) => p.evaluate(([c, sec]) => { const f = new Function('return ' + c); for (let t = 0; t < sec && !f(); t += .5) __K.sim(.5); return f(); }, [cond, sec]);
// 출발 on a player's third ride: on the very first one no event comes before metre 2390 (firstRideQuiet)
const third = async p => { await p.evaluate(() => { __K.tut.rides = 2; __K.tut.served = true; }); await p.click('#go'); };
const CAFE = [1700, 2300];   // the cafe street's metres on the first lap (KEEP in js/events.js): the start of an event counts, not its banner
const vis = (p, id) => p.evaluate(id => !document.getElementById(id).hidden, id);

test('rideEvent: 출발 offers the run over the terraces as an event, the bot finishes it and the ride goes on', () => withGame(async (p, errors) => {
  await third(p);
  const r0 = await p.evaluate(() => { window.__god = 1; __K.setAuto(true); __K.set({ dist: 1800 }); return { next: __K.RIDE.next && __K.RIDE.next.def.id, mode: __K.st.mode }; });
  assert.equal(r0.mode, 'play');
  assert.ok(await until(p, "(__K.run || __K.setBatt(50), __K.RIDE.phase !== 'idle')", 60), 'no event came up');
  assert.equal(await vis(p, 'evBanner'), true);
  assert.match(await p.textContent('#evBanner'), /^테라스 컵 줍기 · 황금 컵 5개$/);
  const s = await p.evaluate(() => ({ d: __K.st.dist, id: __K.RIDE.cur.id, d0: __K.RIDE.cur.d0 }));
  assert.equal(s.id, 'R4'); assert.ok(s.d0 >= CAFE[1] && s.d >= s.d0 - 151, `lap 1: it starts after the cafe street, its banner no more than 150 m before that ${s.d} ${s.d0}`);
  assert.ok(await until(p, '!!__K.run', 20));
  const b0 = await p.evaluate(() => ({ batt: __K.batt, def: __K.run.def.id, ev: __K.run.ev }));
  assert.equal(b0.def, 'R4'); assert.equal(b0.ev, true); assert.ok(b0.batt > 52, 'an event begins with help for the battery: 50 at its banner, some 8 used in the 150 m to its start, 12 given there ' + b0.batt);
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 120), 'no result strip');
  const r = await p.evaluate(() => ({ mode: __K.st.mode, run: __K.run, batt: __K.batt, d: __K.st.dist, retry: __K.RIDE.canRetry }));
  assert.equal(r.mode, 'play'); assert.equal(r.run, null); assert.equal(r.retry, true);
  assert.match(await p.textContent('#evText'), /^테라스 컵 줍기 · 컵 \d\/5 · /);
  assert.equal(await vis(p, 'result'), false, 'no result screen: the ride goes on');
  const after = await p.evaluate(() => { let down = 0, was = __K.batt; for (let i = 0; i < 24; i++) { __K.sim(.25); if (__K.batt < was) down++; was = __K.batt; } return { mode: __K.st.mode, d: __K.st.dist, down }; });
  assert.equal(after.mode, 'play'); assert.ok(after.d > r.d + 100); assert.ok(after.down > 12, 'the battery drains again after it (cups and a clean spell give some back in between) ' + after.down);
  assert.equal(await vis(p, 'evStrip'), false, 'the strip goes after a few seconds');
  assert.deepEqual(errors, []);
}));
test('rideEventRetry: R on the strip runs the event again from its start, with no banner and no intro', () => withGame(async (p, errors) => {
  await third(p);
  await p.evaluate(() => { window.__god = 1; __K.setAuto(true); __K.set({ dist: 1800 }); });
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 200));
  const d1 = await p.evaluate(() => __K.st.dist);
  await p.keyboard.press('KeyR');
  const r = await p.evaluate(() => ({ retry: __K.isRetry, d: __K.st.dist, d0: __K.run && __K.run.def.d0, run: __K.run && __K.run.def.id, t: __K.run && __K.run.t, state: __K.run && __K.run.state, phase: __K.RIDE.phase, mode: __K.st.mode }));
  assert.equal(r.retry, true); assert.equal(r.run, 'R4'); assert.equal(r.state, 'run'); assert.equal(r.phase, 'run'); assert.equal(r.mode, 'play');
  assert.ok(r.d >= r.d0 && r.d < r.d0 + 60 && d1 > 3000, JSON.stringify(r));   // the page's own frames go on riding
  assert.equal(await vis(p, 'evBanner'), false); assert.equal(await vis(p, 'evStrip'), false);
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => __K.cam.fov > 0 && __K.st.mode), 'play');
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 120), 'the retry ends with its strip');
  assert.equal(await p.evaluate(() => __K.st.mode), 'play');
  // the touch button does the same
  await p.click('#evAgain');
  assert.equal(await p.evaluate(() => __K.run && __K.run.def.id), 'R4');
  assert.deepEqual(errors, []);
}));
test('rideEventFall: a crash in an event is a fall, a crash outside one still ends the ride', () => withGame(async p => {
  await p.click('#go');
  const r = await p.evaluate(() => { __K.P.inv = 999; __K.sim(2); __K.crash('car'); return { mode: __K.st.mode, run: __K.run, next: !!__K.RIDE.on }; });
  assert.equal(r.mode, 'over'); assert.equal(r.run, null);
  assert.equal(await vis(p, 'evBanner'), false);
  await p.evaluate(() => { __K.start(); __K.setAuto(true); window.__god = 1; __K.set({ dist: 2200 }); });
  assert.ok(await until(p, '!!__K.run', 60));
  const f = await p.evaluate(() => { window.__god = 0; __K.P.inv = 0; __K.crash('car'); return { mode: __K.st.mode, falls: __K.run.falls }; });
  assert.equal(f.mode, 'play'); assert.equal(f.falls, 1);
}));
test('rideLap1KeepsCafeStreet: on lap 1 no event starts in or spans the cafe street; each place of the lap has its run, another one on lap 2', () => withGame(async p => {
  await third(p);
  const ev = await p.evaluate(() => {
    window.__god = 1; __K.setAuto(true); const seen = []; let cur = null;   // each event as it comes up: where the rider is then
    for (let t = 0; t < 560 && __K.st.dist < __K.CO.LOOP + 1200; t += .25) { __K.sim(.25); const c = __K.RIDE.cur; if (c && c !== cur) seen.push({ id: c.id, at: Math.min(Math.round(__K.st.dist), c.d0), d0: c.d0, d1: c.d1 }); cur = c; }
    return seen;
  });
  assert.ok(ev.length >= 2, JSON.stringify(ev));
  for (const e of ev) if (e.at < 7788) assert.ok(e.d0 >= CAFE[1] || e.d1 <= CAFE[0], JSON.stringify(e));
  assert.deepEqual(ev.map(e => e.id).slice(0, 6), ['R1', 'R4', 'R5', 'R8', 'R9', 'R2'], JSON.stringify(ev)); assert.ok(ev[5].at > 7788);
}, { init: () => {} }));
test('rideNextAfterOne: whatever missions are done, the ride has the runs of its own places', () => withGame(async p => {
  await third(p);
  const r = await p.evaluate(() => { __K.set({ dist: 1700 }); __K.sim(.1); const n = __K.RIDE.next; return n && { id: n.def.id, at: n.at, d0: n.def.d0, lap: n.lap }; });
  assert.equal(r.id, 'R4'); assert.equal(r.lap, 0); assert.ok(r.d0 >= CAFE[1], JSON.stringify(r));
}, { init: () => localStorage.setItem('kickrani-save1', JSON.stringify({ v: 1, m: { '1-1': { best: 44, medal: 'gold' } } })) }));
// an event is a present: soon, with battery, on a street that keeps its ramps, and never cut off without a word
test('firstEventSoon: the first event comes after 50 to 90 s, gives battery as it begins, and the ramps, the flow and the chain stay', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K, out = {}; window.__god = 1; K.tut.rides = 2; K.tut.served = true; K.start(); K.airDone(); K.setAuto(true); let t = 0; for (; t < 120 && K.RIDE.phase !== 'notice'; t += .1) K.sim(.1); out.t = t; out.id = K.RIDE.cur.id; for (; t < 130 && !K.run; t += 1 / 60) { K.setBatt(50); K.sim(1 / 60); } out.batt = K.batt; let lines = 0; for (const d0 = K.run.def.d1; K.run && K.st.dist < d0 - 5;) { K.sim(.1); if (K.dynList.some(o => o.t === 'ramp') || K.LN.near().length) lines++; } out.lines = lines; return out; });
  assert.ok(r.t > 40 && r.t < 90, JSON.stringify(r)); assert.equal(r.id, 'R1'); assert.ok(r.batt > 58 && r.batt <= 63, JSON.stringify(r)); assert.ok(r.lines > 5, JSON.stringify(r));
}));
test('firstRideQuiet: on a player\'s first ride no event, no surprise and no word about another rider comes before metre 2390; then they do', () => withGame(async p => {
  const { SHOWS } = await import('../../js/surprise.js'), says = [...Object.values(SHOWS).map(s => s.say).filter(Boolean), '차가 후진해요!'];   // the rooms' own ones too
  const r = await p.evaluate(says => { const K = __K, out = [], push = K.ML.push; K.ML.push = function (k, o) { if (k === 'news') out.push([Math.round(K.st.dist), o.t]); return push.call(this, k, o); }; window.__god = 1; K.tut.rides = 0; K.tut.served = false; K.start(); K.airDone(); K.setAuto(true); let ev = 0; for (let t = 0; t < 400 && !ev; t += .1) { K.setBatt(90); K.sim(.1); for (const o of K.dynList) if (says.includes(o.wtxt) && K.st.dist - o.g.position.z < 2390) out.push([Math.round(K.st.dist), o.wtxt]); if (K.RIDE.phase !== 'idle') ev = Math.round(K.st.dist); } return { ev, out }; }, says);
  assert.ok(r.ev >= 2390 && r.ev < 4000, JSON.stringify(r)); for (const [d, t] of r.out) assert.ok(d >= 2390, d + ': ' + t);
}));
test('emptyInEvent: with the battery empty the job is still ridden to its end; a medal brings the ride back to life, without one it ends there and names the job', () => withGame(async p => {
  const go = win => p.evaluate(win => { const K = __K, out = {}; K.start(2150); K.airDone(); K.setAuto(false); let i = 0; for (; i < 60 * 30 && !K.run; i++) { K.P.inv = 99; K.setBatt(90); K.sim(1 / 60); } if (!K.run) return null; out.name = K.run.def.name.ko; K.run.def.medals = win ? { dev: 1, gold: 2, silver: 3, bronze: 900 } : { dev: 1, gold: 2, silver: 3, bronze: 4 };
    for (i = 0; i < 60 * 150 && K.run && K.st.mode === 'play'; i++) { K.P.inv = 99; if (K.hand && !K.hand.judged) K.P.x = K.hand.x + (Math.abs(K.hand.D - K.run.hs[K.run.next]) < 1 ? 0 : 3); K.setBatt(.001); K.sim(1 / 60); if (K.run && K.run.dry) out.dry = 1; } out.after = K.st.mode; K.sim(1); out.end = K.st.mode; out.batt = K.batt; out.why = document.getElementById('why2').textContent; return out; }, win);
  const a = await go(true); assert.ok(a && a.dry, JSON.stringify(a)); assert.equal(a.after, 'play'); assert.equal(a.end, 'play'); assert.ok(a.batt > 10, JSON.stringify(a)); const b = await go(false); assert.equal(b.dry, 1); assert.equal(b.end, 'over', JSON.stringify(b)); assert.ok(b.name && b.why.startsWith(b.name), JSON.stringify(b));
}));
