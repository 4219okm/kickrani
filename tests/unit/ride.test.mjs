import test from 'node:test'; import assert from 'node:assert/strict';
import { RAMPS, rampY, rampSlope, flightTime, airPitch, KERB, kerbHold, kerbDrag, trickFits, flick, shove, shoveAt, SHOVE, FALL, FALL_LEN, fallNew, fallStep, fallPose, flyPose, fallOver, clearOf, guardStep, SCRAPE, scrapeHold, giveWay, arcY, bedSlope, headroom, underTop, EyeLead, leanRoom } from '../../js/ride.js';
import { CH } from '../../js/airmoves.js';
const DT = 1 / 60;

test('a ramp is climbed: from the road to its lip without a step, a quarter of a second for the big one', () => {
  for (const k in RAMPS) { const r = RAMPS[k]; assert.equal(rampY(r, 0), 0); assert.ok(Math.abs(rampY(r, r.len) - r.h) < 1e-9, k);
    for (let u = 0, y = 0; u <= r.len; u += 33 * DT) { const n = rampY(r, u); assert.ok(n >= y && n - y < .13, `${k}: ${(n - y).toFixed(2)} m in one picture at ${u}`); y = n; }
    const deg = Math.atan(rampSlope(r)) * 57.3; assert.ok(deg > 10 && deg < 12.5, `${k} is ${deg.toFixed(1)} degrees steep`); }
  assert.ok(RAMPS.big.len / 33 > .24 && RAMPS.big.len / 33 < .3); assert.ok(flightTime(RAMPS.big) > 1.6 && flightTime(RAMPS.big) < 1.85, 'as long in the air as before (1.8 s)');
  assert.ok(airPitch(12) > .16 && airPitch(-14) === -.14, 'nose up off the lip, 8 degrees down at the landing');
});
test('the kerb pushes back over the last metre instead of stopping the wheel in one picture', () => {
  let x = 0, v = 8.4, was = v, worst = 0, n = 0; const edge = 2; while (v > .3 && n++ < 200) { v = kerbHold(8.4, edge - x); worst = Math.max(worst, was - v); was = v; x = Math.min(edge, x + v * DT); }
  assert.ok(worst * 60 < 80, `braked at ${(worst * 60).toFixed(0)} m/s2`); assert.ok(x > edge - .1 && x <= edge); assert.equal(kerbHold(3, 2), 3, 'free in the middle of the way');
  let s = 30; for (let i = 0; i < 60; i++) s = kerbDrag(s, DT); assert.ok(Math.abs(s / 30 - .88) < .005, `a second along it leaves ${(s / .3).toFixed(1)} %`);
});
test('a trick is only begun when there is room for most of it, the running one counted', () => {
  assert.equal(trickFits(.5, 0, .43), true); assert.equal(trickFits(.5, 0, .39), false); assert.equal(trickFits(.5, .3, .6), false); assert.equal(trickFits(.5, .3, .73), true);
});
test('a flick is 40 px within 90 ms; a slower swipe steers', () => {
  const swipe = (px, ms) => { const l = []; for (let t = 0; t <= ms; t += 8) l.push([t, 100 + px * t / ms, 300]); let r = null; for (let i = 1; i <= l.length; i++) r = r || flick(l.slice(0, i)); return r; };
  assert.equal(swipe(60, 200), null, '60 px in .2 s is steering'); assert.equal(swipe(100, 300), null); assert.equal(swipe(60, 80), 'right'); assert.equal(swipe(-70, 90), 'left'); assert.equal(flick([]), null);
  assert.equal(flick([[0, 0, 0], [60, 4, 55]]), 'down');
});
test('a car the boost hits is shoved clear of the rider and turned, within .3 s', () => {
  for (const off of [0, .3, -.8, 1.1]) { const s = shove(off, 0, 1.86, 4.7); s.t = SHOVE.t; const e = shoveAt(s), x = off + e.x, half = 1.86 / 2 * Math.cos(e.yaw) + 4.7 / 2 * Math.sin(Math.abs(e.yaw)) * 0;
    assert.ok(Math.abs(e.x) >= 2 && Math.abs(e.x) <= 3.4); assert.ok(Math.abs(x) - half > .28, `${x}`); assert.ok(Math.abs(e.yaw * 57.3) > 24 && Math.abs(e.yaw * 57.3) < 26); assert.equal(Math.sign(e.yaw), Math.sign(e.x), 'its tail goes away from the rider'); }
});

// a fall ridden out: boxes move with their own speed; returns the state and how deep the body ever went into any of them
const fall = (v, x, boxes = [], lo = -4, hi = 4) => { const s = fallNew(v, x, boxes[0] && x < boxes[0].x ? -1 : 1); let deep = 0, worst = 0, was = v; const B = boxes.map(b => ({ v: 0, ...b })); for (let i = 0; !fallOver(s) && i < 200; i++) { const dz = fallStep(s, DT, B, lo, hi); for (const b of B) { b.z += dz - b.v * DT; if (b.v < 0) b.v = b.v; deep = Math.max(deep, Math.min(b.hx + .3 - Math.abs(s.x - b.x), b.hz + .3 - Math.abs(b.z))); } if (i) worst = Math.max(worst, Math.abs(was - s.v)); was = s.v; } return { s, deep, worst, B }; };
test('a fall on open road slides the rider 5 to 8 m on and is over in time', () => {
  for (const v of [24, 30, 37, 50]) { const { s, worst } = fall(v, 0); assert.ok(s.path > 5 && s.path < 8, `${v} m/s: ${s.path.toFixed(1)} m`); assert.ok(worst < v * .15, 'no stop in one picture'); assert.equal(s.v, 0); }
  assert.ok(FALL.stop + FALL_LEN < 1.7, `${FALL.stop + FALL_LEN} s`);
});
test('a fall never goes through what was hit: back off the tail of a car, off along a pole or a person', () => {
  const car = { x: .2, z: -(2.35 + .5), hx: .93, hz: 2.35, v: 11 }, wall = { x: 0, z: -.65, hx: 2.4, hz: .35 }, pole = { x: .1, z: -.8, hx: .3, hz: .3 }, bus = { x: 0, z: -6.5, hx: 1.25, hz: 6 };
  for (const [n, b] of Object.entries({ car, wall, pole, bus })) for (const v of [18, 30, 40]) for (const x of [-.6, 0, .5]) { const r = fall(v, x, [b]); assert.ok(r.deep < .1, `${n} at ${v} m/s, ${x} m off: ${r.deep.toFixed(2)} m inside`); if (n === 'wall' || n === 'bus') assert.ok(r.B[0].z < -b.hz - .8, `${n}: room to get up in front of it, ${r.B[0].z.toFixed(2)}`); if (n === 'pole') assert.ok(Math.abs(r.s.x - b.x) > .55, 'beside the pole'); }
});
test('glancing off a person does not send the rider on again at speed: the pace falls and stays low', () => {
  for (const v of [18, 30, 40]) for (const x of [-.4, .15]) { const s = fallNew(v, x, x < 0 ? -1 : 1), b = { x: 0, z: -.8, hx: .3, hz: .3, v: 0 }; let low = v, rise = 0; for (let i = 0; !fallOver(s); i++) { b.z += fallStep(s, DT, [b], -4, 4); if (s.v >= 0) low = Math.min(low, s.v); rise = Math.max(rise, s.v - low); } assert.ok(rise < 3.5, `${v} m/s, ${x} m off: up again by ${rise.toFixed(1)} m/s`); assert.ok(s.path > .8 && s.v === 0, `${s.path}`); }
});
test('the rider stays on the way, and where they fell across it', () => {
  const r = fall(30, 2.4); assert.ok(r.s.x > 2.2 && r.s.x < 3.6, `${r.s.x}`); const e = fall(30, 3.9, [{ x: 3.6, z: -.9, hx: .3, hz: .3 }]); assert.ok(e.s.x <= 4 && e.deep < .15, JSON.stringify([e.s.x, e.deep]));
});
test('the tumble begins and ends in the saddle, and does not jump in between', () => {
  for (const bounced of [0, 1]) { const s = { ...fallNew(30, 0, 1), bounced }; const at = q => ({ y: q.y, rx: q.rx, z: q.z, cam: q.cam }); let was = at(fallPose(s)); assert.ok(Math.abs(was.y - .95) < 1e-9 && Math.abs(was.rx) < 1e-9 && was.cam === 0);
    for (let t = DT; t <= FALL_LEN; t += DT) { s.t = t; const p = fallPose(s); assert.ok(Math.abs(p.y - was.y) < .13 && Math.abs(p.rx - was.rx) < .55 && Math.abs(p.z - was.z) < .09, `${bounced} at ${t.toFixed(2)}`); assert.ok(p.y > .13, 'sitting on the road the hips are a hand over it'); was = at(p); }
    s.t = FALL_LEN; const p = fallPose(s), turn = p.rx / (2 * Math.PI); assert.ok(Math.abs(p.y - .95) < 1e-6 && Math.abs(turn - Math.round(turn)) < 1e-6 && Math.abs(p.sc.roll) < .14 && p.cam === 0); }   // the scooter all but upright, tipped a little to whoever holds it by the bar
});
test('a fall is a tumble and not a flight: never higher than they stood, the hands out before the head is down, over the shoulder, a rest on the ground, up over one knee with a hand on the bar', () => {
  for (const bounced of [0, 1]) for (const side of [1, -1]) { const s = { ...fallNew(30, 0, side), bounced }, bar = side > 0 ? 'hl' : 'hr', other = side > 0 ? 'hr' : 'hl'; let top = 0, spin = 0, was = 0, rest = 0, out = null, kneel = 0, held = 0;
    for (let t = 0; t <= FALL_LEN + 1e-9; t += DT) { s.t = t; const p = fallPose(s), a = p.am; top = Math.max(top, p.y); spin = Math.max(spin, Math.abs(p.rx - was)); was = p.rx; if (p.y < .17) rest += DT; if (out === null && a.hl > .9 && a.hr > .9) out = p.y; if (t > FALL.roll + FALL.lie && p.y > .35 && p.y < .6) kneel += DT; if (t > FALL.roll + .4) held = Math.max(held, a[bar]); }
    assert.ok(top < .95 + .1, `thrown up to ${top}`); assert.ok(spin < .3, `${spin} rad a picture`); assert.ok(rest > FALL.lie + .05, `down for ${rest}`); assert.ok(out > .75, `hands out at ${out}`); assert.ok(kneel > .08, `${kneel}`); assert.ok(held < .25, `the bar let go of: ${held}`); assert.ok(fallPose(s).am[other] > .99); }
  const a = { ...fallPose({ ...fallNew(30, 0, 1), t: .4 }).am }, b = { ...fallPose({ ...fallNew(30, 0, -1), t: .4 }).am }; assert.ok(Math.abs(a.px + b.px) < 1e-9 && Math.abs(a.yaw + b.yaw) < 1e-9 && Math.abs(a.hlx + b.hrx) < 1e-9 && Math.abs(a.fly - b.fry) < 1e-9 && Math.abs(a.pit - b.pit) < 1e-9, 'the same to either side');
});
test('the fall that ends a ride: stretched out over the bars, drawn up for the turn, open and flat at the end', () => {
  const far = a => Math.min(Math.hypot(a.flx, a.fly, a.flz), Math.hypot(a.frx, a.fry, a.frz)), p = k => ({ ...flyPose(k, 1) }); assert.ok(p(.24).hly > .5 && p(.24).hry > .5, 'the hands ahead'); assert.ok(far(p(.5)) < .78 && p(.5).arc < -.7, 'small'); assert.ok(far(p(1)) > .9 && Math.abs(p(1).arc) < .1, 'flat'); const l = { ...flyPose(1, -1) }; assert.ok(Math.abs(l.hd + p(1).hd) < 1e-9); assert.ok(p(1.8).hp > .6, 'and the head comes up again');
});
test('getting up in front of something: beside it on the nearer side with room, where one is if nothing stands there', () => {
  const cone = { x: .2, z: -1.2, hx: .25, hz: .25, v: 0 }; assert.ok(Math.abs(clearOf(0, [cone], -4, 4) - (.2 - .67)) < 1e-9); assert.equal(clearOf(2, [cone], -4, 4), 2); assert.equal(clearOf(0, [{ ...cone, v: 11 }], -4, 4), 0, 'a car drives on by itself');
  const right = clearOf(-3.6, [{ x: -3.5, z: -1, hx: .5, hz: .3, v: 0 }], -4, 4); assert.ok(right > -2.6 - 1e-9 && right < -2.5, `${right}: no room at the edge, so the other side`);
  assert.equal(clearOf(0, [{ x: 0, z: -1, hx: 4, hz: .3, v: 0 }], -4, 4), 0, 'no room at all');
});
test('in the two seconds after a fall nothing is ridden through: round it, or held behind it', () => {
  const ride = (b, lo = -4, hi = 4) => { let x = 0, v = 8, deep = -9, step = 0; b = { ...b }; for (let i = 0; i < 150; i++) { v = Math.min(30, v + 12 * DT); const was = x; [x, v] = guardStep(x, v, DT, [b], lo, hi); step = Math.max(step, Math.abs(x - was)); b.z += (v - b.v) * DT; deep = Math.max(deep, Math.min(b.hx + .28 - Math.abs(x - b.x), b.hz + .4 - Math.abs(b.z))); } return { x, v, deep, step, z: b.z }; };
  const cone = ride({ x: .1, z: -6, hx: .25, hz: .25, v: 0 }); assert.ok(cone.deep < .05 && cone.z > 5 && cone.step < .1, JSON.stringify(cone));
  const bus = ride({ x: .4, z: -12, hx: 1.25, hz: 6, v: 0 }); assert.ok(bus.deep < .05 && bus.z > 5, JSON.stringify(bus));
  const wall = ride({ x: 0, z: -6, hx: 4, hz: .3, v: 0 }); assert.ok(wall.z < -.4 && wall.v < .5, JSON.stringify(wall));
});
test('and the way round is steered: it says where to go in time for a scooter that needs a moment to turn', () => {
  const [, , to] = guardStep(.1, 20, DT, [{ x: .1, z: -6, hx: .25, hz: .25, v: 0 }], -4, 4, .16); assert.ok(Math.abs(to - .1) > .55, 'beside it: ' + to);
  assert.equal(guardStep(.1, 20, DT, [{ x: .1, z: -30, hx: .25, hz: .25, v: 0 }], -4, 4, .16)[2], .1, 'nothing near: nowhere else'); assert.equal(guardStep(2, 20, DT, [{ x: .1, z: -3, hx: .25, hz: .25, v: 0 }], -4, 4, .16)[2], 2, 'already beside it');
});
test('along a car scraped once the rider is held a hand off it, however hard they steer at it, and let go gently', () => {
  let q = 0, v = -6, was = v, worst = 0; for (let i = 0; i < 90; i++) { v = scrapeHold(q, -6); q += v * DT; } assert.ok(q > SCRAPE.off - .03 && q < SCRAPE.off + .06, 'held at ' + q);
  assert.equal(scrapeHold(.1, 4), 4, 'steering away is free'); assert.ok(scrapeHold(2, -6) === -6, 'and far off it is not felt'); assert.ok(SCRAPE.clear > SCRAPE.off);
});
test('cars give a ramp between the lanes a little room; a run of cups follows the flight', () => {
  assert.equal(giveWay(0, 1.5), -.55); assert.equal(giveWay(3, 1.5), .55); assert.equal(giveWay(-3, 1.5), 0); const r = RAMPS.big, T = flightTime(r); assert.ok(Math.abs(arcY(r, 0) - r.h) < 1e-9 && Math.abs(arcY(r, T)) < 1e-9 && arcY(r, r.up / r.G) > 6);
});

test('a ledge is no slope: what rides over it keeps the slope before it, then has the one behind it', () => {
  const ledge = d => d < 100 ? .2 * d : d < 101 ? 20 - 8 * (d - 100) : 12 + .1 * (d - 101); for (let d = 90; d < 110; d += .1) { const k = bedSlope(ledge, d); assert.ok(Math.abs(k - (d < 100 ? .2 : .1)) < .002 || k > .099 && k < .201 && d > 97.7 && d < 103.3, `${k} at ${d.toFixed(1)}`); }
  const hill = d => 3 * Math.sin(d / 14); for (let d = 0; d < 90; d += .7) assert.ok(Math.abs(bedSlope(hill, d) - 3 / 14 * Math.cos(d / 14)) < .03, 'a slope that is one is felt as it is');
});
test('a ceiling stops who jumps up to it; one that comes down over them (the floor falls away at an edge) does not throw them down', () => {
  assert.equal(underTop(1.2, 1.1, 2.05), 1.2); assert.equal(underTop(2.2, 2, 2.05, DT), 2.05, 'up against it'); let y = 3.4, n = 0; const lim = 1.25; while (y > lim) { const w = y; y = underTop(y, y, lim, DT); assert.ok(w - y < .12, `${(w - y).toFixed(2)} m in one step`); n++; } assert.ok(n > 14 && y === lim);
  assert.equal(underTop(1.5, 1.6, .9, DT) < 1.5, true, 'falling already: not held up by it'); assert.ok(underTop(-2, -2, -1.5, DT) === -2, 'below ground as well');
});
test('the edge of a lower ceiling ahead is felt before it is reached', () => {
  const top = d => d < 40 ? undefined : 3, flat = () => 0; assert.equal(headroom(top, flat, 20), 99); let was = 99; for (let d = 32; d < 45; d += .5) { const h = headroom(top, flat, d); assert.ok(h >= 3 && h <= was && (was === 99 || was - h < .71), `${h} at ${d}`); was = h; } assert.equal(was, 3);
  assert.equal(headroom(d => d < 50 ? 3 : undefined, d => d < 50 ? 4 : 0, 49), 3, 'and one that ends with its floor, not after it');
});
test('the eye takes a ledge ahead over a third of a second, a slope as it comes', () => {
  const e = new EyeLead(), way = d => d < 60 ? .3 * d : .3 * d - 9; let was = null, worst = 0, d = 0; for (let i = 0; i < 240; i++) { d += 33 * DT; const y = e.step(way(d), 33 * DT, DT); if (was !== null) worst = Math.max(worst, Math.abs(y - was)); if (i > 5 && d < 59) assert.ok(Math.abs(y - way(d)) < .02, `${y - way(d)} off on the slope`); was = y; }
  assert.ok(worst < .6, `${worst.toFixed(2)} m in one picture`); assert.ok(Math.abs(was - way(d)) < .05, 'and is there after it'); assert.equal(e.step(50, 900, DT), 50, 'set down somewhere else it looks there at once');
});
test('beside a wall the rider does not lean into it', () => {
  assert.equal(leanRoom(-.7, 3, 3), -.7, 'in the middle of the way'); const r = leanRoom(-.7, 3, 0); assert.ok(r > -.3 && r < -.15, `${(r * 57.3).toFixed(0)} degrees against the right wall`); assert.equal(leanRoom(.7, 3, 0), .7, 'away from it as far as they like'); assert.ok(leanRoom(.7, 0, 3) < .3);
  let was = .2; for (let q = 0; q < 1.4; q += .05) { const l = -leanRoom(-.7, 3, q); assert.ok(l >= was - 1e-9 && l - was < .08); was = l; }
});
test('a big leap set down straight pushes on, set down across the way it wobbles and costs a tenth; a hop on the flat gives nothing', async () => {
  const { touchdown } = await import('../../js/ride.js'); const a = touchdown(-9, .4, 1.2, 1); assert.equal(a.k, 'straight'); assert.ok(a.kick >= 3 && a.kick <= 6 && a.keep === 1);
  for (const vx of [5, -5]) { const b = touchdown(-9, vx, 1.2, 1); assert.equal(b.k, 'crooked'); assert.equal(b.kick, 0); assert.ok(Math.abs(b.keep - .9) < .02 && b.wob > .4); }
  assert.equal(touchdown(-9, 2.5, 1.2, 1), null); assert.equal(touchdown(-7.6, 0, .76, 0), null, 'a jump'); assert.equal(touchdown(-10.2, 0, 1.2, 0), null, 'two jumps'); assert.equal(touchdown(-11.2, 4.5, 1.1, 0), null, 'two jumps on the flat while steering cost nothing'); assert.equal(touchdown(-9, 3.6, 1.2, 1), null); assert.equal(touchdown(-13, 0, 1, 0).k, 'straight', 'a drop'); assert.equal(touchdown(-3, 0, .3, 1), null);
});
test('speed is gathered, not given: no shove over 1.6 g on the free ride, a boost no more than 3 g; braking and a mission as they were', async () => {
  const { gather, GATHER } = await import('../../js/ride.js'); const run = (v, to, rate, most, T) => { let top = 0; for (let t = 0; t < T; t += DT) { const n = v + gather(to - v, rate, DT, most); assert.ok(n >= v && n <= to + 1e-9); top = Math.max(top, (n - v) / DT); v = n; } return [v, top]; };
  const [v, a] = run(26, 45, 3.4, GATHER.ride, 1.2); assert.ok(a <= 1.6 * 9.81, `${(a / 9.81).toFixed(1)} g`); assert.ok(v > 40, 'and yet it is there after a second: ' + v.toFixed(1)); assert.ok(run(30, 50, 4.6, GATHER.boost, .5)[1] <= 3.1 * 9.81);
  const same = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-9, m); same(gather(-10, 5, DT, GATHER.ride), -10 * 5 * DT, 'braked as hard as before'); same(gather(3, 1.6, DT, GATHER.ride), 3 * 1.6 * DT, 'the last bit eases in'); same(gather(20, 3.4, DT), 20 * 3.4 * DT, 'no limit given: as before');
});

test('a fall and the last crash say something about every part of the body and the scooter that a move may turn', () => {   // js/actors.js reads them all, in whatever way the rider is moved
  for (const c of CH) for (const [n, p] of [['over the bars', flyPose(.5, 1, 0)], ['tipped over', flyPose(.5, -1, 1)], ['a fall', fallPose({ t: .5, side: 1, from: [0, 0, 0], v: 5 }).am]]) assert.ok(Number.isFinite(p[c]), n + ' leaves out ' + c);
});
