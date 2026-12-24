/* 킥라니 — what gives the ride a body: ramps that are climbed, a kerb that pushes back, falls that throw the rider, cars that give way.
   Plain numbers, no pictures (tests/unit/ride.test.mjs); main.js feeds them every step, js/tumble.js and js/actors.js draw them. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);

/* ---------- ramps ----------
   len, h: how long and how high; half: half the deck's width; hit: how far off the middle the wheels still take it; ease: the rounded
   foot; up: the vertical speed the lip gives (m/s); G: the gravity of that flight. The lip stands at the ramp's own distance, its foot len before it */
export const RAMPS = {
  big: { len: 9, h: 1.7, half: 1.05, hit: 1.28, ease: 1.1, up: 12, G: 15 },
  wide: { len: 9, h: 1.7, half: 3.3, hit: 3.6, ease: 1.1, up: 12, G: 15 },   // the first one of a player's first ride, across the whole way (js/firstride.js)
  line: { len: 4.8, h: .9, half: .75, hit: .98, ease: .6, up: 10.4, G: 20 },
  bus: { len: 9, h: 1.7, half: 1.3, hit: 1.4, ease: 1.1, up: 11.5, G: 20 }   // the one before a standing bus (mission 1-3)
};
export const rampSlope = r => r.h / (r.len - r.ease / 2);
// how high the deck is u metres from its foot
export function rampY(r, u) { const s = rampSlope(r); return u <= 0 ? 0 : u < r.ease ? s * u * u / (2 * r.ease) : Math.min(r.h, s * (u - r.ease / 2)); }
export const rampRise = (r, u) => rampSlope(r) * clamp(u / r.ease, 0, 1);   // and how steep there
export const flightTime = r => (r.up + Math.sqrt(r.up * r.up + 2 * r.G * r.h)) / r.G;
// the cars either side of it keep their lane, a little further over: how far a car at x moves for a ramp at rx
export const giveWay = (x, rx) => Math.abs(x - rx) < 1.8 ? (Math.sign(x - rx) || 1) * .55 : 0;
// a cup's height t seconds after the lip, for a run of them along the flight
export const arcY = (r, t) => r.h + r.up * t - r.G / 2 * t * t;
// how steep the way is under the wheels: the gentler of what lies behind and what lies ahead of them, so that a ledge, which breaks off within a
// metre, tips nobody over. y: its height by the metre
export const bedSlope = (y, d) => { const a = (y(d - .9) - y(d - 2.2)) / 1.3, b = (y(d + 2.2) - y(d + .9)) / 1.3; return Math.abs(a) < Math.abs(b) ? a : b; };
// how much room there is over the way at d. top: the ceiling over the floor by the metre (undefined: none), y: the floor's height. One that begins
// further on, or steps down there, is felt from 8 m before it: the rider comes down to it, not through its edge
export function headroom(top, y, d) { let m = 99; const y0 = y(d); for (let s = 0; s <= 8; s++) { const t = top(d + s); if (t !== undefined) m = Math.min(m, t + y(d + s) - y0 + s * .35); } return m; }
// under a ceiling: y the height just reached, was the one a step ago, lim the highest there is room for. It ends a jump; where it is the ceiling that
// has come down (measured from a floor that falls away at an edge) it eases the rider under it, at 7 m/s at most
export const underTop = (y, was, lim, dt = 1 / 60) => y <= lim ? y : Math.max(lim, Math.min(y, was) - 7 * dt);
// the step towards a speed: gap m/s are still missing, taken at rate a second, but gathered at `most` m/s² at best, so that the push out of a corner
// is a pull and not a jump of the picture
export const GATHER = { ride: 15, boost: 30 };
export const gather = (gap, rate, dt, most = Infinity) => Math.min(gap * Math.min(1, dt * rate), most * dt);
// the height of the way ahead as the eye has it: a slope as it is, a ledge taken over about a third of a second
export class EyeLead {
  constructor() { this.y = null; this.o = this.v = 0; }
  step(y, dz, dt) {   // y: that height now, dz: metres ridden since the last
    if (this.y === null || Math.abs(dz) > 12) { this.o = this.v = 0; this.y = y; return y; }
    const up = y - this.y, slope = clamp(up, -Math.abs(dz) * .5, Math.abs(dz) * .5); this.o -= up - slope; this.y = y;
    const w = 9, n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-w * w * this.o - 2 * w * this.v) * h; this.o += this.v * h; } return y + this.o;
  }
}
// the lean (rad, to the left positive) there is room for beside a wall. left, right: metres from the rider to where the way ends on each side
export const leanRoom = (lean, left, right) => { const m = q => Math.asin(clamp((q + .36) / 1.55, 0, .9)); return clamp(lean, -m(right), m(left)); };
export const airPitch = vy => clamp(vy * .0145, -.14, .2);   // nose up as it leaves, 8 degrees down as it lands

/* ---------- the kerb ----------
   The nearer the edge the less speed towards it: what is left of the way is what is left to brake in. v: speed towards the edge */
export const KERB = { a: 38, touch: .12, drag: .128, hard: 5, back: 1.4, bump: .92, wide: .55 };   // bump, wide: what is left of the speed at the first touch of a corner's outer wall, and the drag along it
export const kerbHold = (v, room) => Math.min(v, Math.sqrt(2 * KERB.a * Math.max(0, room)));
// left alone against it, the wheel is let off again
export const kerbBack = room => KERB.back * clamp(1 - room / .3, 0, 1);
export const kerbDrag = (speed, dt, wide) => speed * Math.exp(-(wide ? KERB.wide : KERB.drag) * dt);

/* ---------- a trick asked for in the air ---------- need: seconds it takes, left: seconds the running one still wants, air: seconds until the ground */
export const TRICK_ROOM = .84;   // .8 of it is what lands clean (js/moves.js), and a step or two
export const trickFits = (need, left, air) => air >= left + need * TRICK_ROOM;
// a flick in the air: how far the finger went within the last 90 ms. pts: [ms, x, y], the newest last
export const FLICK = { ms: 90, px: 40 };
export function flick(pts) {
  const n = pts[pts.length - 1]; if (!n) return null; let a = n; for (const p of pts) if (n[0] - p[0] <= FLICK.ms) { a = p; break; }
  const dx = n[1] - a[1], dy = n[2] - a[2]; if (Math.max(Math.abs(dx), Math.abs(dy)) < FLICK.px) return null;
  return Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy > 0 ? 'down' : 'up';
}

/* ---------- a car the boost runs into ---------- shoved aside and turned, its tail away from the rider, in .3 s; rolls out */
export const SHOVE = { t: .3, by: 2, turn: 25 * Math.PI / 180 };
export function shove(ox, x, w, len) {   // ox, w, len: the car's middle, width and length; x: the rider
  const side = Math.sign(ox - x) || 1, turn = len > 7 ? SHOVE.turn * .4 : SHOVE.turn, need = w / 2 * Math.cos(turn) + len / 2 * Math.sin(turn) + .4 - Math.abs(ox - x);
  return { t: 0, side, by: clamp(need, SHOVE.by, 3.4), turn: side * turn };
}
export const shoveAt = s => { const u = clamp(s.t / SHOVE.t, 0, 1), e = 1 - (1 - u) ** 3; return { x: s.side * s.by * e, yaw: s.turn * (1 - (1 - u) ** 2) }; };

/* ---------- down again after a big leap ---------- the wheels straight along the way push on, set down while still going across they slip: a wobble and a
   tenth of the speed. vy, vx: how fast down and across, air: seconds in the air, far: off a ramp or over a gap (else only a drop higher than two jumps
   counts, so hopping about on the flat wins nothing). kick: m/s on top, keep: the share of the speed kept, wob: how much it shakes */
export const LAND = { drop: 12.5, straight: 1.8, across: 4, keep: .9 };   // drop: an ordinary double jump comes down at 11.2: that is none
export function touchdown(vy, vx, air, far) {
  const o = Math.abs(vx); if (!(far && air > .6) && -vy < LAND.drop) return null;
  return o > LAND.across ? { k: 'crooked', kick: 0, keep: LAND.keep, wob: .7 } : o < LAND.straight ? { k: 'straight', kick: clamp(2.6 + air * 1.6, 3, 6), keep: 1, wob: 0 } : null;
}

/* ---------- a fall ----------
   stop: the blink of standstill as it hits (real time); brake: the slide to a halt; roll: the tumble; up: back on the scooter; guard: how long
   nothing hurts after it. s.v: speed along the way (it may turn round: a bounce), s.x: where the rider is across it. */
export const FALL = { stop: .07, brake: .45, roll: .72, lie: .08, up: .5, guard: 2, go: 8 };
export const FALL_LEN = FALL.roll + FALL.lie + FALL.up;
const BODY = { x: .36, z: .45 };   // half the room a tumbling body takes
export function fallNew(v, x, side, lean = 0) { return { t: 0, v: Math.min(v, 34), v0: Math.max(6, Math.min(v, 34)), x, vx: side * 1.4, side: side || 1, lean, bounced: 0, path: 0 }; }
// back off what was run into: turned round, a little to the side where there is room
function knock(s, b, rel, away, open) {
  if (!s.bounced) { s.bounced = 1; s.vx = (open ? away : -away) * 3.2; s.side = Math.sign(s.vx); }
  s.v = Math.min(s.v, b.v - clamp(rel * .16, 3.6, 5)); s.v0 = Math.max(6, Math.abs(s.v) * 1.2); return s.vx;
}
// one step. boxes: what stands near, {x, z (metres, ahead negative), hx, hz, v (its own speed along the way)}. lo..hi: the way's edges.
// Returns the metres ridden on in this step (below 0: thrown back)
export function fallStep(s, dt, boxes = [], lo = -99, hi = 99) {
  s.t += dt;
  const cut = s.v0 / FALL.brake * dt; s.v = Math.abs(s.v) <= cut ? 0 : s.v - Math.sign(s.v) * cut;
  s.vx -= clamp(s.vx, -7 * dt, 7 * dt); let vx = s.vx, held = 0; s.keep = Math.max(0, (s.keep || 0) - cut * .6);
  for (const b of boxes) {
    const dx = s.x - b.x, pen = b.hx + BODY.x - Math.abs(dx), gap = Math.abs(b.z) - b.hz - BODY.z; if (pen <= 0) continue;
    const near = b.z < 0 ? -1 : 1, away = dx < 0 ? -1 : 1, open = away > 0 ? b.x + b.hx + BODY.x <= hi + .2 : b.x - b.hx - BODY.x >= lo - .2;
    if (gap <= 0) {   // inside it already: out the shortest way, at a push, never in one leap
      if ((pen < -gap + .3 || near < 0 && pen < .75) && open) { vx = away * Math.min(8, pen / dt); held = 1; s.side = away; if (near < 0) { s.keep = Math.max(s.keep, Math.min(s.v * .75, 7)); s.v = Math.min(s.v, Math.max(b.v, 0) + 6); s.v0 = Math.max(6, s.v, s.keep); } } else if (near < 0) knock(s, b, 24, away, open); else s.v = Math.max(s.v, b.v + 2);
      continue;
    }
    const rel = near < 0 ? s.v - b.v : b.v - s.v; if (rel <= 0 || gap > rel * .5) continue;
    if (pen < .75 && open && near < 0) { vx = away * Math.max(6.5, Math.abs(vx)); held = 1; s.side = away; s.vx = away * 1.4; const m = b.v + Math.max(4, gap * 6.5 / pen); if (s.v > m) { s.keep = Math.max(s.keep, Math.min(s.v * .75, 7)); s.v = m; s.v0 = Math.max(6, m, s.keep); } }   // off along its side
    else if (gap < rel * dt + .02) { if (near < 0) vx = knock(s, b, rel, away, open); }
  }
  if (!held && s.keep && !s.bounced) { s.v += Math.max(0, s.keep - s.v) * .5; if (s.keep - s.v < 1) s.keep = 0; }   // clear of it: on again with what is left
  s.x = clamp(s.x + vx * dt, Math.min(lo, s.x), Math.max(hi, s.x)); const dz = s.v * dt; s.path += dz; return dz;
}
export const fallOver = s => s.t >= FALL_LEN;
// getting up in front of something that stands there: the nearest place across the way beside it, on the side with room (where they are, if there is none)
export function clearOf(x, boxes, lo, hi) {
  for (let n = 0; n < 2; n++) for (const b of boxes) {
    const w = b.hx + .42; if (Math.abs(b.v) > 3 || b.z > 1 || b.z + b.hz < -6 || Math.abs(x - b.x) >= w) continue;
    const l = b.x - w, r = b.x + w, L = l >= lo - .3, R = r <= hi + .3; if (!L && !R) continue; x = L && (!R || x - l < r - x) ? l : r;
  }
  return x;
}
// for a while after a fall nothing hurts, but nothing is ridden through either: eased round the side of what is in the way, held behind it where
// there is no room. v: the speed; returns [x, v, where it is heading for (x: nowhere else)]. lag: the seconds a steered scooter needs to get going
export function guardStep(x, v, dt, boxes, lo, hi, lag = 0) {
  let to = x;
  for (const b of boxes) {
    const dx = x - b.x, pen = b.hx + .34 - Math.abs(dx), gap = -b.z - b.hz - .5; if (pen <= 0 || b.z > b.hz + .5) continue;
    const away = dx < 0 ? -1 : 1, fits = s => s > 0 ? b.x + b.hx + .34 <= hi + .3 : b.x - b.hx - .34 >= lo - .3, s = fits(away) ? away : fits(-away) ? -away : 0, need = s === away ? pen : 2 * (b.hx + .34) - pen, rel = v - b.v;
    if (rel <= 0 && gap > 0) continue;
    if (s && gap < need / 5 * rel + .4 + lag * rel) { x += s * Math.min(need, 5.5 * dt); to = b.x + s * (b.hx + .34); }
    if (gap > 0) v = Math.min(v, b.v + (s ? gap * 5.5 / Math.max(.05, need) + .5 : gap * 3)); else if (!s) v = Math.min(v, Math.max(0, b.v));
  }
  return [x, Math.max(0, v), to];
}
// a car's side just scraped along: the rider is held `off` metres clear of it by their own steering, not touched again. q: how far the rider is from
// it to the side (room to be hit counted off), out: the sideways speed away from it (+). Returns the speed away to have now
export const SCRAPE = { off: .15, clear: .25, push: 7, t: .12 };
export const scrapeHold = (q, out) => q < SCRAPE.off ? Math.max(out, Math.min(2.5, (SCRAPE.off - q) * 12)) : -kerbHold(-out, q - SCRAPE.off);
// how the body and the scooter lie at this moment. y: the hips over the ground, hip: their height on the scooter; rx, ry: turned over
// forward, rolled about its own length; z: ahead of (-) the place they come to rest; loose: how far the limbs fly; sc: the scooter; cam: how
// far the camera has gone down to them
export function fallPose(s, hip = .95) {
  const t = s.t, p = clamp(t / FALL.roll, 0, 1), q = smooth(clamp((t - FALL.roll - FALL.lie) / FALL.up, 0, 1)), low = .26, T = FALL.roll * .8, up = s.bounced ? 2.6 : 3.9, g = 2 * (hip + up * T - low) / (T * T);
  let y = t < T ? hip + up * t - g * t * t / 2 : low + .1 * Math.sin(clamp((t - T) / (FALL.roll - T), 0, 1) * Math.PI);
  const e = 1 - (1 - p) ** 1.7, turns = s.bounced ? .25 : 1.25, rx0 = -2 * Math.PI * turns * (s.bounced ? 1 - (1 - p) ** 3 : e), end = -2 * Math.PI * (turns - .25);
  y = y + (hip - y) * q + .22 * Math.sin(q * Math.PI);
  const lay = smooth(clamp(t / .28, 0, 1)) * (1 - smooth(clamp(q / .75, 0, 1)));
  return { y, rx: rx0 + (end - rx0) * q, ry: s.bounced ? s.side * 2 * Math.PI * smooth(p) : s.side * .5 * Math.sin(p * Math.PI), rz: s.lean * (1 - p) * (1 - p), z: (s.bounced ? .35 : -1) * smooth(p) * (1 - q), loose: Math.sin(p * Math.PI) ** .7 * (1 - q), q,
    sc: { x: -s.side * .75 * lay, z: 1.05 * lay, roll: -s.side * 1.42 * lay, yaw: s.side * .9 * lay, y: .1 * lay, slide: t < FALL.roll && Math.abs(s.v) > 2 ? 1 : 0 },
    cam: smooth(clamp(t / .16, 0, 1)) * (1 - smooth(clamp((t - FALL.roll - .02) / (FALL.up + .06), 0, 1))) };
}
