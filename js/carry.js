/* 킥라니 — how whatever moves by itself carries itself in the picture. The rules (js/main.js step) say where a thing is, sixty times a second; here, once for every picture that is drawn, its
   body follows from the way it was drawn to go: people turn into the way they step, their feet go at the pace of the ground, a car noses into its lane change, leans and dives on its springs,
   steers its front wheels and lights its brakes, a bicycle leans, a dog trots. Nothing here says where anything is, and nothing here is asked by the rules (tests/unit/carry.test.mjs) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI, TAU = PI * 2;
export const wrap = a => a - TAU * Math.round(a / TAU);
// a value on its way to another without overshoot, however the pictures are spaced: s = { x, v }; w: how briskly (1/s); most: its greatest speed
export function glide(s, to, w, dt, most = 1e9) { const m = most * 2 / w, e = clamp(s.x - to, -m, m), aim = s.x - e, q = (s.v + w * e) * dt, k = Math.exp(-w * dt); s.v = (s.v - w * q) * k; s.x = aim + (e + q) * k; return s.x; }
// a body on its springs: it swings over a little and settles. w: how stiff (1/s), z: how much is swallowed (1: no swing)
export function spring(s, to, w, z, dt) { for (let n = Math.ceil(dt / .012) || 1, h = dt / n; n > 0; n--) { s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; }
// somebody who sets off: how many seconds of full speed they have behind them t seconds later. Not at full speed at a stroke, and no later in the end than if they had been
export const setOff = (t, k) => t <= 0 ? 0 : t - t * Math.exp(-t / k);
// a lane change after its first blinks: how far over (0..1) t seconds after the indicator went on. Half way over at the same moment as at a steady 2.6 m/s from .9 s on, which is what the ride reckons with
export const LANE = { from: .63, t: 1.7 };
export const laneAt = t => { const u = clamp((t - LANE.from) / LANE.t, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
// a car coming up behind a slower one: the speed it has after dt more. It brakes evenly, so as to have the other's speed 5 m behind it, where it used to drop to it at a stroke: a second later it is where it always was, and never more than 1 m from it (tests/unit/carry.test.mjs)
const BRAKE = 4.5, REST = 4.9;
export function follow(v, ahead, gap, dt) { const d = v - ahead; if (d <= 0 || gap <= 0) return v; if (gap < 1.6) return ahead; return gap < REST + d * d / (2 * BRAKE) ? Math.max(ahead, v - (gap < REST ? 1.8 : 1.15) * BRAKE * dt) : v; }
// brakes for a corner taken at `to` m/s, d metres before it
export const before = (v, to, d) => Math.min(v, Math.sqrt(to * to + 2 * 6 * Math.max(0, d)));
// a quarter turn on a road drawn at the pace of the straight: how far into it (m) it is shown q metres on: into the corner on the brakes, out of it under power
export const corner = q => { const u = clamp(q / 16, 0, 1); return q - 5 * u * u * (3 - 2 * u); };
// up and down a kerb: in a step, not from one picture to the next. y: how high they are, to: the ground there
export const kerb = (y, to, dt) => Math.abs(to - y) > .6 ? to : y + clamp(to - y, -1.1 * dt, 1.1 * dt);
// the two clips of people on their feet: over how much ground (m/s) they go, for each metre of stature, when their feet stand still where they tread (measured on every figure)
export const WALK = 1.66, RUN = 3.57;
// which clip somebody goes by at v m/s, and how fast it is played. now: the one they are in (they do not hop between two)
const GAIT = ['idle', 1];   // (the same pair each time: it is asked for everybody in every picture)
export function gait(v, tall, now) {
  if (v < (now === 'idle' ? .3 : .16)) { GAIT[0] = 'idle'; GAIT[1] = 1; return GAIT; } const run = v > (now === 'run' ? 1.9 : 2.3);
  GAIT[0] = run ? 'run' : 'walk'; GAIT[1] = clamp(v / (tall * (run ? RUN : WALK)), .35, 1.7); return GAIT;
}

/* ---------- each picture ---------- */
let rotWorld = null, UP = null;
export function init(o) { rotWorld = o.rotWorld; UP = o.up; }
// everything of a car that rides on its springs in one group, its wheels, its shadow and its light on the road outside it
export function chassis(g, group) {
  const u = g.userData, c = group, out = new Set([...(u.wheels || []), u.beam]); for (const k of g.children.slice()) if (!out.has(k) && !k.renderOrder) c.add(k);
  g.add(c); u.chassis = c; const w = u.wheels || []; let a = 1e9, b = -1e9; for (const q of w) { a = Math.min(a, q.position.z); b = Math.max(b, q.position.z); q.rotation.order = 'YXZ'; } u.front = a + .3; u.base = Math.max(1.2, b - a); return c;
}
const ON_FEET = new Set(['walker', 'pwalk', 'ped', 'waiting', 'decor']), CARS = new Set(['car', 'taxi', 'bus', 'oncoming']);
const start = (d, x, yaw) => ({ d, x, vd: 0, vx: 0, ad: 0, ax: 0, sp: 0, yaw: { x: yaw, v: 0 }, roll: { x: 0, v: 0 }, dive: { x: 0, v: 0 }, st: { x: 0, v: 0 }, brake: 0, n: 0, late: 0, turn: 0, base: null });
/* one of the moving things at its place in this picture. D: metres of the way at the picture's zero; dt: s of the ride since the last picture (0: the ride stands still); late: s this picture lies before the rules' last step.
   Its turn is set on o.g (whoever calls puts back what the rules had there) */
export function carry(o, D, dt, late) {
  const g = o.g, u = g.userData, r = g.rotation; if (o.t === 'gorani' || o.t === 'deer') { if (u.run && !o.dead && g.position.z > -175) o.go ? u.run(Math.max(0, o.a - late * 11)) : u.idle?.(Math.max(0, (o.idle || 0) - late)); return; }
  const feet = !!u.gait && ON_FEET.has(o.t), car = CARS.has(o.t) && !!u.chassis, bike = o.t === 'bike' || o.t === 'cyclist'; if (!feet && !car && !bike && o.t !== 'dog' && o.t !== 'robot') return;
  if (o.dead && !o.shove) return; const z = g.position.z; if (z > 25 || z < -175 || !g.visible) { o.cr = null; return; }
  // where it is drawn, the turn round a corner that js/promenade.js lays over it with it
  let d = D - z, x = g.position.x, yaw = r.y; const box = o.box; if (box) { const c = Math.cos(yaw), s = Math.sin(yaw), p = box.position; x += c * p.x + s * p.z; d += s * p.x - c * p.z; yaw += box.rotation.y; }
  const S = o.cr || (o.cr = start(d, x, yaw)), dd = d - S.d, dx = x - S.x; S.d = d; S.x = x; if (Math.abs(dd) > 3.5 || Math.abs(dx) > 1.6) { S.n = 0; S.vd = S.vx = S.ad = S.ax = 0; S.yaw.x = yaw; S.yaw.v = 0; }
  if (dt > 1e-5 && S.n++ > 0) {   // its speed over the ground, and what is changing of it
    const vd = dd / dt, vx = dx / dt, k = 1 - Math.exp(-dt * (S.n < 3 ? 1e3 : car ? 16 : 13)), od = S.vd, ox = S.vx; S.vd += (vd - S.vd) * k; S.vx += (vx - S.vx) * k; if (S.n > 4) { const q = 1 - Math.exp(-dt * 14); S.ad += ((S.vd - od) / dt - S.ad) * q; S.ax += ((S.vx - ox) / dt - S.ax) * q; } }
  const v = Math.hypot(S.vd, S.vx); if (feet) onFoot(o, S, v, yaw, dt, z); else if (car) drive(o, S, yaw, dd, dx, dt); else if (bike) cycle(o, S, v, yaw, dd, dx, dt, z);
  else { const way = v > .35 ? yaw + clamp(wrap(Math.atan2(S.vx, -S.vd) - yaw), -1, 1) : yaw; toward(S, way, 8, dt, 5); r.y = S.yaw.x; if (o.t === 'dog' && z > -120) u.trot(o.dead ? 0 : Math.hypot(dd, dx) < 1 ? Math.hypot(dd, dx) : 0, dt); }
}
// the nearest way round to a heading
const toward = (S, to, w, dt, most) => glide(S.yaw, S.yaw.x + wrap(to - S.yaw.x), w, dt, most);
function onFoot(o, S, v, yaw, dt, z) {
  const u = o.g.userData, way = v > .35 ? yaw + clamp(wrap(Math.atan2(S.vx, -S.vd) - yaw), -1.05, 1.05) : yaw; toward(S, way, 9, dt, 5.5); o.g.rotation.y = S.yaw.x;
  S.late += dt; if (S.late < 1e-5 || z < -45 && S.late < 1 / 45) return;   // far off thirty or so poses a second are plenty
  const b = u.bones; if (S.base) { b.Spine1.quaternion.copy(S.base[0]); b.Neck.quaternion.copy(S.base[1]); }
  u.gait(v, S.late); S.late = 0;
  // the head goes into the turn first, the shoulders next, the hips after them; a step aside is taken with the eyes still on who comes
  const lead = clamp(wrap(way - S.yaw.x), -.9, .9), want = o.step ? -clamp(wrap(S.yaw.x - yaw), -1, 1) : lead; S.turn += (want - S.turn) * (1 - Math.exp(-dt * 12)); if (z < -60 || Math.abs(S.turn) < .02 && !S.base) return;
  if (!S.base) S.base = [b.Spine1.quaternion.clone(), b.Neck.quaternion.clone()]; else { S.base[0].copy(b.Spine1.quaternion); S.base[1].copy(b.Neck.quaternion); } if (Math.abs(S.turn) < .02) return;
  o.g.updateMatrixWorld(true); rotWorld(b.Spine1, UP, S.turn * .35); rotWorld(b.Neck, UP, S.turn * .55);
}
function drive(o, S, yaw, dd, dx, dt) {
  const u = o.g.userData, r = o.g.rotation, box = o.box, lane = !(box && (box.rotation.y || box.position.x)) && !o.shove && !o.still && o.off === undefined, sp = Math.hypot(S.vd, S.vx), was = S.yaw.x;
  // in its lane it points where it goes, however slowly it goes over; where the rules turn it (into a side street, shoved aside) it is turned already
  const to = lane && sp > 1 ? yaw + clamp(wrap(Math.atan2(-S.vx * Math.sign(Math.cos(yaw) || 1), Math.max(4, Math.abs(S.vd)))), -.3, .3) : yaw; if (lane) { toward(S, to, 14, dt, 1.6); r.y += wrap(S.yaw.x - yaw); } else { S.yaw.x = yaw; S.yaw.v = 0; }
  if (dt < 1e-5) return; const c = Math.cos(S.yaw.x), s = Math.sin(S.yaw.x), side = S.ax * c + S.ad * s, on = S.ad * c - S.ax * s, going = dd * c - dx * s;   // (it faces -z: ahead is -sin, -cos)
  // over to the outside of its bend and down at the nose on the brakes, on soft springs; a bus the more
  const soft = u.len > 6 ? 1.25 : 1, C = u.chassis, ro = spring(S.roll, clamp(side * .0085 * soft, -.055, .055), 8.5 / soft, .5, dt), di = spring(S.dive, clamp(on * .0055, -.03, .03), 9 / soft, .5, dt); C.rotation.z = ro; C.rotation.x = di; C.position.x = Math.sin(ro) * .4; C.position.z = -Math.sin(di) * .4;
  const turn = clamp(wrap(S.yaw.x - was) / dt, -2, 2); glide(S.st, clamp(Math.atan(turn * u.base / Math.max(3, Math.abs(going / dt))), -.55, .55), 14, dt);
  for (const w of u.wheels) { w.rotation.x = (w.rotation.x - (Math.abs(going) < 3 ? going / Math.max(.2, w.position.y) : 0)) % TAU; if (w.position.z < u.front) w.rotation.y = S.st.x; }
  // its brake lights: on while it slows, a moment longer, and brighter than the tail lamps after dark
  S.brake = on < -1.4 && going > -.01 ? .28 : Math.max(0, S.brake - dt); const b = S.brake > 0 && o.g.position.z > -110; if (u.tailF && b !== !!u.lit) { u.lit = b; for (const f of u.tailF) f.scale.setScalar((f.userData.s ??= f.scale.x) * (b ? 1.55 : 1)); }   // (js/main.js shows them by day too while they are lit)
}
function cycle(o, S, v, yaw, dd, dx, dt, z) {
  const u = o.g.userData, r = o.g.rotation, own = !!o.mv && !o.path, dev = own || v < 1 ? 0 : clamp(wrap(Math.atan2(-S.vx, S.vd) - yaw), -.4, .4); if (own) { S.yaw.x = yaw; S.yaw.v = 0; } else { toward(S, yaw + dev, 11, dt, 3); r.y = S.yaw.x; }
  if (dt < 1e-5) return; const c = Math.cos(S.yaw.x), s = Math.sin(S.yaw.x), going = dd * c - dx * s; if (!own) { glide(S.roll, clamp(-(S.ax * c + S.ad * s) / 9.8 * 1.4, -.3, .3), 9, dt); r.z += S.roll.x; }   // into the bend, never against it
  if (u.wheels && Math.abs(going) < 3) for (const w of u.wheels) w.rotation.x = (w.rotation.x - going / Math.max(.2, w.position.y)) % TAU;
  if (u.pedal && z > -90) { S.late += dt; if (z > -40 || S.late > 1 / 32) { u.pedal(S.late * clamp(v / 6.2, .55, 1.35)); S.late = 0; } }
}
