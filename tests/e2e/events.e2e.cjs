// Missions as events on the ride: 출발 rides the 판교 loop and the zone 1 missions come up on the way, one at a time.
// An event runs the mission's rules (no battery drain, a crash is a fall), ends with a strip at the bottom, and the ride goes on.
// R on the strip runs it again from its start, with no banner and no intro (the retry flag); lap 1 keeps the cafe street clear.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withGame } = require('./lib.cjs');

// ride on (the auto-drive, crashes ignored) until cond() holds in the page, at most sec seconds of game time
const until = (p, cond, sec = 200) => p.evaluate(([c, sec]) => { const f = new Function('return ' + c); for (let t = 0; t < sec && !f(); t += .5) __K.sim(.5); return f(); }, [cond, sec]);
const vis = (p, id) => p.evaluate(id => !document.getElementById(id).hidden, id);

test('rideEvent: 출발 offers 1-1 on 동판교로 as an event, the bot finishes it and the ride goes on', () => withGame(async (p, errors) => {
  await p.click('#go');
  const r0 = await p.evaluate(() => { window.__god = 1; __K.setAuto(true); __K.set({ dist: 1800 }); return { next: __K.RIDE.next && __K.RIDE.next.def.id, mode: __K.st.mode }; });
  assert.equal(r0.mode, 'play');
  assert.ok(await until(p, "(__K.run || __K.setBatt(50), __K.RIDE.phase !== 'idle')", 60), 'no event came up');
  assert.equal(await vis(p, 'evBanner'), true);
  assert.match(await p.textContent('#evBanner'), /배달 요청 · 노트북 배달 — 동판교로 손님 3명/);
  const s = await p.evaluate(() => ({ d: __K.st.dist, id: __K.RIDE.cur.id }));
  assert.equal(s.id, '1-1'); assert.ok(s.d >= 2300, 'lap 1: after the cafe street ' + s.d);
  assert.ok(await until(p, '!!__K.run', 20));
  const b0 = await p.evaluate(() => ({ batt: __K.batt, def: __K.run.def.id, ev: __K.run.ev }));
  assert.equal(b0.def, '1-1'); assert.equal(b0.ev, true); assert.ok(b0.batt > 57, 'an event begins with help for the battery ' + b0.batt);
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 120), 'no result strip');
  const r = await p.evaluate(() => ({ mode: __K.st.mode, run: __K.run, batt: __K.batt, d: __K.st.dist, retry: __K.RIDE.canRetry }));
  assert.equal(r.mode, 'play'); assert.equal(r.run, null); assert.equal(r.retry, true);
  assert.ok(r.batt >= b0.batt, `its customers pay for the way: ${b0.batt} -> ${r.batt}`);
  assert.match(await p.textContent('#evText'), /노트북 배달 · \d+\.\d초 · /);
  assert.equal(await vis(p, 'result'), false, 'no result screen: the ride goes on');
  const after = await p.evaluate(() => { __K.sim(6); return { mode: __K.st.mode, d: __K.st.dist, batt: __K.batt }; });
  assert.equal(after.mode, 'play'); assert.ok(after.d > r.d + 100); assert.ok(after.batt < r.batt, 'the battery drains again after it');
  assert.equal(await vis(p, 'evStrip'), false, 'the strip goes after a few seconds');
  assert.deepEqual(errors, []);
}));
test('rideEventRetry: R on the strip runs the event again from its start, with no banner and no intro', () => withGame(async (p, errors) => {
  await p.click('#go');
  await p.evaluate(() => { window.__god = 1; __K.setAuto(true); __K.set({ dist: 1800 }); });
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 200));
  const d1 = await p.evaluate(() => __K.st.dist);
  await p.keyboard.press('KeyR');
  const r = await p.evaluate(() => ({ retry: __K.isRetry, d: __K.st.dist, run: __K.run && __K.run.def.id, t: __K.run && __K.run.t, state: __K.run && __K.run.state, phase: __K.RIDE.phase, mode: __K.st.mode }));
  assert.equal(r.retry, true); assert.equal(r.run, '1-1'); assert.equal(r.state, 'run'); assert.equal(r.phase, 'run'); assert.equal(r.mode, 'play');
  assert.ok(r.d >= 2300 && r.d < 2360 && d1 > 4000, JSON.stringify(r));   // the page's own frames go on riding
  assert.equal(await vis(p, 'evBanner'), false); assert.equal(await vis(p, 'evStrip'), false);
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => __K.cam.fov > 0 && __K.st.mode), 'play');
  assert.ok(await until(p, "!document.getElementById('evStrip').hidden", 120), 'the retry ends with its strip');
  assert.equal(await p.evaluate(() => __K.st.mode), 'play');
  // the touch button does the same
  await p.click('#evAgain');
  assert.equal(await p.evaluate(() => __K.run && __K.run.def.id), '1-1');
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
test('rideLap1KeepsCafeStreet: on lap 1 no event starts in or spans 1700-2300, 1-2 waits for lap 2', () => withGame(async p => {
  await p.click('#go');
  const ev = await p.evaluate(() => {
    window.__god = 1; __K.setAuto(true); const seen = []; let cur = null;   // each event as it comes up: where the rider is then
    for (let t = 0; t < 560 && __K.st.dist < __K.CO.LOOP + 1200; t += .25) { __K.sim(.25); const c = __K.RIDE.cur; if (c && c !== cur) seen.push({ id: c.id, at: Math.min(Math.round(__K.st.dist), c.d0), d1: c.d1 }); cur = c; }
    return seen;
  });
  assert.ok(ev.length >= 2, JSON.stringify(ev));
  for (const e of ev) if (e.at < 7788) assert.ok(e.at >= 2300 || e.d1 <= 1700, JSON.stringify(e));
  assert.equal(ev[0].id, 'E1', 'the short one on the first road'); assert.equal(ev[1].id, '1-1');
  const two = ev.find(e => e.id === '1-2'); assert.ok(two && two.at > 7788, JSON.stringify(ev));
}, { init: () => {} }));
test('rideNextAfterOne: with 1-1 done, lap 1 offers the next fitting event, not 1-2', () => withGame(async p => {
  await p.click('#go');
  const r = await p.evaluate(() => { __K.set({ dist: 1700 }); __K.sim(.1); const n = __K.RIDE.next; return n && { id: n.def.id, at: n.at, lap: n.lap }; });
  assert.notEqual(r.id, '1-2'); assert.equal(r.lap, 0); assert.ok(r.at >= 2300, JSON.stringify(r));
}, { init: () => localStorage.setItem('kickrani-save1', JSON.stringify({ v: 1, m: { '1-1': { best: 44, medal: 'gold' } } })) }));
// an event is a present: soon, with battery, on a street that keeps its ramps, and never cut off without a word
test('firstEventSoon: the first event comes after 50 to 90 s, gives battery as it begins, and the ramps, the flow and the chain stay', () => withGame(async p => {
  const r = await p.evaluate(() => { const K = __K, out = {}; window.__god = 1; K.start(); K.airDone(); K.setAuto(true); let t = 0; for (; t < 120 && K.RIDE.phase !== 'notice'; t += .1) K.sim(.1); out.t = t; out.id = K.RIDE.cur.id; for (; t < 130 && !K.run; t += 1 / 60) { K.setBatt(50); K.sim(1 / 60); } out.batt = K.batt; let lines = 0; for (const d0 = K.run.def.d1; K.run && K.st.dist < d0 - 5;) { K.sim(.1); if (K.dynList.some(o => o.t === 'ramp') || K.LN.near().length) lines++; } out.lines = lines; return out; });
  assert.ok(r.t > 40 && r.t < 90, JSON.stringify(r)); assert.equal(r.id, 'E1'); assert.ok(r.batt > 66 && r.batt <= 71, JSON.stringify(r)); assert.ok(r.lines > 5, JSON.stringify(r));
}));
test('emptyInEvent: with the battery empty the job is still ridden to its end; a medal brings the ride back to life, without one it ends there and names the job', () => withGame(async p => {
  const go = win => p.evaluate(win => { const K = __K, out = {}; K.start(2150); K.airDone(); K.setAuto(false); let i = 0; for (; i < 60 * 30 && !K.run; i++) { K.P.inv = 99; K.setBatt(90); K.sim(1 / 60); } if (!K.run) return null; out.name = K.run.def.name.ko; K.run.def.medals = win ? { dev: 1, gold: 2, silver: 3, bronze: 900 } : { dev: 1, gold: 2, silver: 3, bronze: 4 };
    for (i = 0; i < 60 * 150 && K.run && K.st.mode === 'play'; i++) { K.P.inv = 99; if (K.hand && !K.hand.judged) K.P.x = K.hand.x + (Math.abs(K.hand.D - K.run.hs[K.run.next]) < 1 ? 0 : 3); K.setBatt(.001); K.sim(1 / 60); if (K.run && K.run.dry) out.dry = 1; } out.after = K.st.mode; K.sim(1); out.end = K.st.mode; out.batt = K.batt; out.why = document.getElementById('why2').textContent; return out; }, win);
  const a = await go(true); assert.ok(a && a.dry, JSON.stringify(a)); assert.equal(a.after, 'play'); assert.equal(a.end, 'play'); assert.ok(a.batt > 10, JSON.stringify(a)); const b = await go(false); assert.equal(b.dry, 1); assert.equal(b.end, 'over', JSON.stringify(b)); assert.ok(b.name && b.why.startsWith(b.name), JSON.stringify(b));
}));
