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
export const FALL = { stop: .07, brake: .45, roll: .74, lie: .14, up: .62, guard: 2, go: 8 };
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
/* What a body does in it, key by key, for one thrown to the right (mirrored for the other side). Two ways down: over the bars, the hands out first, then rolled over the
   shoulder and the pack on to the seat of the trousers, feet ahead; or, off something that did not give way, pushed back from it and sat down hard. Both slide to the same rest, half lying on one arm;
   a beat, a shake of the head; then a foot set down, a hand and a knee on the ground, the other hand takes the bar, and they stand up with it.
   h: the hips over the ground (m); px, pz: across and along, pit, yaw, rol: the body turned (rad, forward negative); the rest as in js/airmoves.js. W: where a hand or foot goes from its shoulder or
   hip as the street has it (right, up, back, in lengths of the limb), B: as the body has it. sole: how far a foot is held as for standing, dn: how far the ground is what holds them up */
const W = (x, y, z) => [x, y, z, 1], B = (x, y, z) => [x, y, z], T2 = Math.PI * 2, OFF = { hl: 1, hr: 1, fl: 1, fr: 1, up: 1 };
const OVER = [
  [.07, { up: .3, pit: -.3, h: 1.03, pz: -.08, arc: -.2, hp: .3, hr: .25, fr: .5, L: B(-.2, -.3, -.8), R: B(.25, -.2, -.85), A: W(-.1, -.8, .3), D: W(.14, -.7, .45), sp: -.3, sy: .15, sz: .06, sr: -.12 }],
  [.17, { ...OFF, pit: -1.12, yaw: .2, rol: -.12, h: 1.0, pz: -.45, px: .06, arc: .05, hp: .6, L: W(-.22, -.35, -.88), R: W(.26, -.42, -.84), A: W(-.12, .1, .92), D: W(.18, .22, .72), sp: -.24, sy: .13, sz: .3, sx: -.14, sr: -.5, sw: .15 }],
  [.27, { ...OFF, pit: -1.85, yaw: .38, rol: -.4, h: .8, pz: -.85, px: .14, arc: -.3, hp: .1, L: W(-.3, -.9, -.4), R: W(.2, -.95, -.15), A: W(-.14, .42, .75), D: W(.18, .2, .62), sp: -.05, sy: .12, sz: .44, sx: -.38, sr: -1.15, sw: .34, dn: .2 }],
  [.36, { ...OFF, pit: -2.7, yaw: .5, rol: -.55, h: .56, pz: -1.12, px: .24, arc: -.95, hp: -.5, tw: .2, L: W(-.55, -.55, -.35), R: B(.02, -.5, -.6), A: B(-.12, -.62, -.34), D: B(.13, -.5, -.5), sp: 0, sy: .1, sz: .42, sx: -.52, sr: -1.5, sw: .48, dn: .8 }],
  [.46, { ...OFF, pit: -3.7, yaw: .46, rol: -.34, h: .38, pz: -1.22, px: .36, arc: -1.05, hp: -.6, tw: .1, L: B(-.4, -.55, -.5), R: B(.3, -.5, -.55), A: B(-.13, -.5, -.52), D: B(.13, -.44, -.58), sz: .34, sx: -.6, sr: -1.36, sw: .56, dn: 1 }],
  [.57, { ...OFF, pit: -4.6, yaw: .36, rol: -.16, h: .2, pz: -1.12, px: .47, arc: -.7, hp: -.4, tw: 0, L: W(-.8, .1, -.1), R: W(.8, -.1, .3), A: W(-.14, .5, -.68), D: W(.16, .72, -.5), sz: .2, sx: -.68, sr: -1.44, sw: .62, dn: 1 }],
  [.7, { ...OFF, pit: -5.25, yaw: .34, rol: -.12, h: .15, pz: -.96, px: .52, arc: -.45, hp: -.25, L: W(-.55, -.1, -.6), R: W(.55, -.7, .5), A: W(-.14, .2, -.8), D: W(.16, .16, -.95), sz: .06, sx: -.72, sr: -1.42, sw: .66, dn: 1 }]];
const BACK = [
  [.07, { up: .2, pit: -.4, h: 1.0, pz: -.16, arc: -.3, hp: .2, hr: .2, fr: .4, L: B(-.2, -.1, -.9), R: B(.25, -.1, -.9), A: W(-.1, -.85, .2), D: W(.14, -.75, .4), sp: -.2, sy: .1, sz: .03, sr: -.08 }],
  [.17, { ...OFF, pit: -.42, h: .98, pz: -.12, px: .08, arc: -.45, hp: .3, L: W(-.3, -.05, -.88), R: W(.32, 0, -.86), A: W(-.12, -.82, .2), D: W(.14, -.7, .35), sp: -.1, sy: .1, sz: .1, sx: -.16, sr: -.5, sw: .15 }],
  [.3, { ...OFF, pit: .3, yaw: .2, rol: .08, h: .74, pz: .16, px: .24, arc: -.3, hp: -.1, L: W(-.75, .5, -.2), R: W(.8, .3, .1), A: W(-.16, -.72, -.45), D: W(.2, -.45, -.75), sp: 0, sy: .12, sz: .2, sx: -.38, sr: -1.2, sw: .34 }],
  [.42, { ...OFF, pit: .72, yaw: .3, rol: -.16, h: .24, pz: .34, px: .38, arc: -.55, hp: -.4, L: W(-.7, .25, -.5), R: W(.6, -.75, .4), A: W(-.14, .2, -.8), D: W(.18, .45, -.75), sy: .1, sz: .28, sx: -.56, sr: -1.5, sw: .48, dn: .8 }],
  [.54, { ...OFF, pit: 1.2, yaw: .34, rol: -.12, h: .17, pz: .24, px: .47, arc: -.6, hp: -.5, L: W(-.8, .25, -.1), R: W(.8, -.3, .3), A: W(-.14, .55, -.55), D: W(.16, .72, -.5), sz: .24, sx: -.66, sr: -1.36, sw: .58, dn: 1 }],
  [.7, { ...OFF, pit: .95, yaw: .34, rol: -.12, h: .15, pz: .1, px: .52, arc: -.45, hp: -.2, L: W(-.55, -.1, -.6), R: W(.55, -.7, .5), A: W(-.14, .2, -.8), D: W(.16, .16, -.95), sz: .2, sx: -.72, sr: -1.42, sw: .66, dn: 1 }]];
// from the rest on, the same for both: t from the end of the roll
const RISE = [
  [.06, { ...OFF, pit: .74, yaw: .36, rol: -.12, h: .145, pz: -.86, px: .54, arc: -.4, hp: -.5, hd: -.28, L: W(-.1, -.4, -.82), R: W(.42, -.8, .4), A: W(-.13, .03, -.66), D: W(.14, .02, -.97), sole: .6, sy: .1, sx: -.72, sr: -1.42, sw: .66, dn: 1 }],
  [.17, { ...OFF, pit: .66, yaw: .4, rol: -.1, h: .15, pz: -.84, px: .54, arc: -.42, hp: -.1, hd: .5, L: W(-.35, -.4, -.7), R: W(.4, -.82, .36), A: W(-.13, .02, -.58), D: W(.14, 0, -.8), sole: .8, sy: .1, sx: -.72, sr: -1.42, sw: .66, dn: 1 }],
  [.32, { ...OFF, pit: -.72, yaw: .5, rol: -.06, h: .42, pz: -.72, px: .52, arc: -.3, hp: .2, hd: .3, hl: .35, L: W(-.7, -.45, -.4), R: W(.3, -.92, -.35), A: W(-.12, -.36, -.42), D: W(.12, -.36, .52), sole: 1, sy: .1, sx: -.68, sr: -1.3, sw: .58, dn: 1 }],
  [.46, { ...OFF, pit: -.66, yaw: .36, h: .54, pz: -.5, px: .57, arc: -.12, hp: .2, hd: .1, hl: 0, L: W(-.5, -.5, -.6), R: W(.26, -.75, -.45), A: W(-.1, -.56, -.34), D: W(.12, -.52, .5), sole: 1, sy: .05, sx: -.42, sr: -.8, sw: .32, dn: .9 }],
  [.6, { ...OFF, pit: -.3, yaw: .12, h: .82, pz: -.42, px: .53, arc: 0, hp: .1, hd: 0, hl: 0, L: W(-.4, -.6, -.6), R: W(.3, -.85, -.2), A: W(-.08, -.9, -.12), D: W(.1, -.84, .34), sole: 1, sx: -.12, sr: -.3, sw: .08, dn: .6 }]];
const NUM = ['hl', 'hr', 'fl', 'fr', 'up', 'tw', 'hd', 'hp', 'arc', 'sid', 'px', 'pz', 'yaw', 'pit', 'rol', 'sx', 'sy', 'sz', 'sp', 'sw', 'sr', 'h', 'sole', 'dn', 'hlx', 'hly', 'hlz', 'hrx', 'hry', 'hrz', 'flx', 'fly', 'flz', 'frx', 'fry', 'frz'], LIMB = { L: 'hl', R: 'hr', A: 'fl', D: 'fr' }, HIP = 1.02;
const flipped = NUM.map(k => { const m = { l: 'r', r: 'l' }[k[1]]; return NUM.indexOf(/^[hf][lr]/.test(k) ? k[0] + m + k.slice(2) : k); }), signs = NUM.map(k => /x$/.test(k) || ['yaw', 'rol', 'tw', 'hd', 'sid', 'sw', 'sr'].includes(k) ? -1 : 1);
// v as the street has it, seen from a body turned by yaw, pit, rol (the turns undone in that order)
function seen([x, y, z], yaw, pit, rol) {
  let c = Math.cos(-yaw), n = Math.sin(-yaw); [x, z] = [x * c + z * n, z * c - x * n]; c = Math.cos(-pit); n = Math.sin(-pit); [y, z] = [y * c - z * n, y * n + z * c]; c = Math.cos(-rol); n = Math.sin(-rol); return [x * c - y * n, x * n + y * c, z];
}
// a list of keys as smooth lines through them that never swing past one (Fritsch and Carlson). A limb nobody has spoken of yet goes from where its first key has it
function lines(keys) {
  const t = [0, ...keys.map(k => k[0])], V = t.map(() => new Float64Array(NUM.length)); V[0][NUM.indexOf('h')] = HIP;
  keys.forEach(([, k], i) => { for (const n in k) { if (LIMB[n]) { const v = k[n][3] ? seen(k[n], k.yaw || 0, k.pit || 0, k.rol || 0) : k[n]; 'xyz'.split('').forEach((a, j) => { const c = NUM.indexOf(LIMB[n] + a); V[i + 1][c] = v[j]; if (!i) V[0][c] = v[j]; }); } else V[i + 1][NUM.indexOf(n)] = k[n]; } });
  const S = V.map(() => new Float64Array(NUM.length)), n = t.length; for (let c = 0; c < NUM.length; c++) { const d = i => (V[i + 1][c] - V[i][c]) / (t[i + 1] - t[i]); for (let i = 1; i < n - 1; i++) if (d(i - 1) * d(i) > 0) { const a = t[i] - t[i - 1], b = t[i + 1] - t[i], w1 = 2 * b + a, w2 = b + 2 * a; S[i][c] = (w1 + w2) / (w1 / d(i - 1) + w2 / d(i)); } }
  return { t, V, S };
}
// the rise after either way down: over the bars they have turned once, so its angles lie a whole turn on; off a wall it all lies further back, and comes forward as they stand up
const after = (dp, dz) => RISE.map(([t, k], i) => [FALL.roll + t, { ...k, pit: k.pit + dp, pz: k.pz + dz * [1, 1, .8, .45, .1][i], sz: (k.sz || 0) + dz * [1, 1, .8, .45, .1][i] * .9 }]), STAND = dp => [[FALL.roll + FALL.lie + FALL.up, { ...OFF, pit: dp, h: .93, px: .46, pz: -.38, hl: 0, L: B(-.4, -.6, -.6), R: B(.35, -.6, .5), A: B(-.02, -.94, .3), D: B(.02, -.94, -.28), sole: 1, sr: -.13 }]];
const DOWN = [lines([...OVER, ...after(-T2, 0), ...STAND(-T2)]), lines([...BACK, ...after(0, .96), ...STAND(0)])], REST = { py: 0, whip: 0, man: 0, bar: 0, hld: 0, hrd: 0 }, ALL = { ...REST };   // REST: what only a trick turns
// the lines D at t into a, m: mirrored
function at({ t: T, V, S }, t, m, a) {
  for (const k in a) a[k] = 0; let i = 0; while (i < T.length - 2 && T[i + 1] <= t) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, C = (u3 - 2 * u2 + u) * h, E = 3 * u2 - 2 * u3, F = (u3 - u2) * h, p = V[i], q = V[i + 1], P = S[i], Q = S[i + 1];
  for (let c = 0; c < NUM.length; c++) { const j = m ? flipped[c] : c, v = A * p[j] + C * P[j] + E * q[j] + F * Q[j]; a[NUM[c]] = m ? v * signs[c] : v; } a.on = 1; return a;
}
/* what trunk and limbs do in the one that ends a ride (js/main.js updateCrash turns and throws the body itself): over the bars stretched out, the hands ahead; drawn up small for the turn; opened again
   to meet the ground, down flat; and then the head comes up, is shaken, a hand goes to the helmet: nothing worse than that. Beside somebody on foot they only tip over: an arm out to break it, the knees drawn up, on their side. p: 0..1 of the way, and on */
const FLY = lines([[.1, { ...OFF, arc: -.1, hp: .4, L: B(-.28, -.05, -.92), R: B(.28, -.1, -.92), A: B(-.12, -.9, .3), D: B(.14, -.78, .45) }], [.24, { ...OFF, arc: .22, hp: .55, L: B(-.34, .7, -.5), R: B(.34, .66, -.52), A: B(-.13, -.92, .24), D: B(.18, -.8, .45) }], [.42, { ...OFF, arc: -1, hp: -.4, tw: .1, L: B(-.2, -.5, -.6), R: B(.2, -.45, -.62), A: B(-.13, -.5, -.5), D: B(.14, -.44, -.56) }],
  [.62, { ...OFF, arc: -.9, hp: -.35, tw: .15, L: B(-.35, -.3, -.7), R: B(.3, -.4, -.65), A: B(-.13, -.56, -.46), D: B(.16, -.5, -.5) }], [.82, { ...OFF, arc: -.05, hp: .4, L: B(-.55, .5, -.5), R: B(.55, .4, -.55), A: B(-.2, -.9, -.1), D: B(.24, -.86, -.12) }], [1, { ...OFF, arc: .06, hp: .15, hd: .85, L: B(-.68, .55, -.12), R: B(.72, -.05, -.16), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }],
  [1.3, { ...OFF, arc: .06, hp: .15, hd: .85, L: B(-.68, .55, -.12), R: B(.72, -.05, -.16), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }], [1.6, { ...OFF, arc: .16, hp: .75, hd: .3, L: B(-.55, .5, -.2), R: B(.4, .5, .3), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }], [1.85, { ...OFF, arc: .18, hp: .7, hd: -.35, L: B(-.55, .5, -.2), R: B(-.04, .66, .46), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }], [2.1, { ...OFF, arc: .16, hp: .6, hd: .3, L: B(-.55, .5, -.2), R: B(-.04, .66, .46), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }], [2.4, { ...OFF, arc: .14, hp: .5, hd: 0, L: B(-.55, .5, -.2), R: B(-.04, .64, .46), A: B(-.16, -.97, .02), D: B(.3, -.93, .02) }]]);
const TIP = lines([[.15, { ...OFF, arc: -.05, sid: .2, L: B(-.7, .4, -.3), R: B(.75, .3, -.4), A: B(-.16, -.88, -.1), D: B(.16, -.8, -.35) }], [.5, { ...OFF, arc: -.3, sid: .3, L: B(-.4, .1, -.8), R: B(.6, .5, -.4), A: B(-.14, -.72, -.45), D: B(.14, -.8, -.3) }], [1, { ...OFF, arc: -.4, sid: .15, hp: -.1, L: B(.1, -.2, -.85), R: B(.16, .5, -.6), A: B(-.06, -.66, -.55), D: B(.06, -.86, -.35) }]]), AIRBORNE = { ...REST };
export const flyPose = (p, side = 1, soft) => at(soft ? TIP : FLY, clamp(p, 0, soft ? 1 : 2.4), side < 0, AIRBORNE);
/* how the body and the scooter lie at this moment, the hips at `hip` when it began. y: the hips over the ground; rx: turned over forward, turn: the whole turns in it at the end; z: ahead of (-) the place where the ride goes on; am: all of it, for js/actors.js Rider.pose; sc: the
   scooter; cam: how far the camera has gone down to them; q: how far they are up again */
export function fallPose(s, hip = .95) {
  const t = clamp(s.t, 0, FALL_LEN), a = at(DOWN[s.bounced ? 1 : 0], t, s.side < 0, ALL); a.hw = smooth(clamp(t / .12, 0, 1)) * (1 - smooth(clamp((t - FALL_LEN + .2) / .2, 0, 1)));
  return { am: a, turn: s.bounced ? 0 : -T2, y: hip + (a.h - hip) * a.hw, rx: a.pit, z: a.pz, q: smooth(clamp((t - FALL.roll - FALL.lie) / FALL.up, 0, 1)), sc: { x: a.sx, z: a.sz, yaw: a.sw, roll: a.sr, y: a.sy, slide: t < FALL.roll && Math.abs(s.v) > 2 ? 1 : 0 },
    cam: smooth(clamp(t / .16, 0, 1)) * (1 - smooth(clamp((t - FALL.roll - .02) / (FALL.up + .06), 0, 1))) };
}
