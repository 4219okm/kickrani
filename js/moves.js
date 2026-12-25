/* 킥라니 — what the rider can do with the scooter besides staying up: turns in the air, rails, carving, and the chain and the flow they
   build. Plain numbers, no pictures (tests/unit/moves.test.mjs); main.js feeds it every step and draws and plays what it says.
   A chain: every new move adds its points to a pot and one step to the multiplier. A delivery banks it (a PERFECT one carries half its
   steps on into the next), so does time when nothing follows; it is lost when the rider lands in the middle of a trick or falls. It wants
   different moves: the same kind twice running is no step, the third time in one chain it is hardly worth anything, and without a ramp,
   a rail, a roof or a close call in it a chain stops at x5. Flow (0..1): how well the ride is going; it is speed. */
export const FLOW = { window: 3.2, up: .06, rest: 2.5, decay: .045, wobble: .4 }, CAP = 20, SOFT = 5;
const HARD = new Set(['ramp', 'grind', 'roof', 'near', 'near2', 'between']);
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
// the tricks: how long one takes, what it is worth, which way it turns the scooter and the rider; safe: cut short by the ground it is not counted, and that is all (only what was flicked can spoil a landing)
export const TRICKS = {
  spinL: { t: .5, pts: 120, yaw: TAU, name: n => `${n * 360} 스핀`, kind: 'spin' },
  spinR: { t: .5, pts: 120, yaw: -TAU, name: n => `${n * 360} 스핀`, kind: 'spin' },
  flip: { t: .72, pts: 240, pitch: TAU, name: n => ['백플립', '더블 백플립', '트리플 백플립'][Math.min(n, 3) - 1], kind: 'flip' },
  grab: { t: .55, pts: 150, name: n => ['공중 묘기', '더블 공중 묘기', '트리플 공중 묘기'][Math.min(n, 3) - 1], kind: 'grab', safe: 1 },
  send: { t: .55, pts: 150, name: n => ['보내고 타기', '더블 보내고 타기', '트리플 보내고 타기'][Math.min(n, 3) - 1], kind: 'send', safe: 1 }   // the scooter sent ahead in big air, and gone after (js/airmoves.js)
};
export const carveLevel = c => c >= 1.15 ? 3 : c >= .7 ? 2 : c >= .34 ? 1 : 0;
const KICK = [0, 3, 5, 8], CPTS = [0, 40, 90, 180];
// a rail {x, y: its top} takes the wheels of someone coming down on it at (x, y) with vertical speed vy
export const railCatch = (r, x, y, vy, reach = 1) => vy <= 0 && Math.abs(x - r.x) < reach && y > r.y - .35 && y < r.y + .7;

export class Moves {
  constructor() { this.T = TRICKS; this.flow = 0; this.reset(); }
  reset() { this.n = 0; this.pot = 0; this.left = 0; this.seen = {}; this.was = ''; this.hard = false; this.last = ''; this.quiet = 0; this.now = null; this.next = null; this.u = 0; this.done = []; this.yaw = this.pitch = 0; this.carve = 0; this.side = 0; this.gr = null; this.best = 0; }
  up(k) { this.n = Math.min(Math.max(this.n, this.hard ? CAP : SOFT), this.n + k); }   // k steps more, as far as this chain can go
  // k: what sort of move, name: as shown
  add(k, name, pts) {
    const s = this.seen[k] = (this.seen[k] || 0) + 1, stale = s > 2, p = Math.round(pts * (stale ? .25 : 1) / 5) * 5; if (HARD.has(k)) this.hard = true;
    if (!stale && k !== this.was || !this.n) this.up(1); this.was = k; this.pot += p; this.left = FLOW.window; this.last = name; this.quiet = 0; if (!stale) this.flow = Math.min(1, this.flow + FLOW.up); return p;
  }
  lose() { const had = this.pot * this.n; this.n = this.pot = this.left = 0; this.seen = {}; this.was = ''; this.hard = false; return had; }
  bank() { const e = { k: 'bank', pts: Math.round(this.pot * this.n), n: this.n }; this.lose(); this.best = Math.max(this.best, e.pts); return e; }
  // a delivery: its points and steps go in, and the pot is banked. A miss leaves the chain as it is
  deliver(gr, pts, steps) {
    if (gr === 'MISS') return null; this.up(steps); this.pot += pts; this.flow = Math.min(1, this.flow + FLOW.up * steps); this.quiet = 0;
    const e = this.bank(); this.n = gr === 'PERFECT' ? Math.max(1, Math.floor(e.n / 2)) : gr === 'GOOD' ? 1 : 0; if (this.n) this.left = FLOW.window; return e;
  }
  // begins a trick, or keeps one for the moment the running one ends
  trick(k) { if (!TRICKS[k]) return false; if (!this.now) { this.now = k; this.u = 0; return true; } if (!this.next) { this.next = k; return true; } return false; }
  // lat: sideways speed as a share of the most there is (-1..1); ground: wheels on the ground; grind: metres of rail in this step
  step(dt, { lat, ground, grind = 0 }) {
    const out = [];
    if (this.now) {
      const t = TRICKS[this.now]; this.u += dt / t.t; const e = ease(clamp(this.u, 0, 1)); this.yaw = (t.yaw || 0) * e; this.pitch = (t.pitch || 0) * e;
      if (this.u >= 1) { this.done.push(this.now); out.push({ k: 'turned', trick: this.now }); this.now = this.next; this.next = null; this.u = 0; this.yaw = this.pitch = 0; }
    }
    if (grind && this.gr) this.gr.m += grind;
    // carving: held over to one side it charges; let up or thrown over to the other side it is let go
    const s = Math.abs(lat) > .5 ? Math.sign(lat) : 0;
    if (ground && s && (!this.side || s === this.side)) { this.side = s; const was = carveLevel(this.carve); this.carve += dt * (.55 + .5 * Math.abs(lat)); const l = carveLevel(this.carve); if (l > was) out.push({ k: 'charge', level: l }); }
    else if (this.side && (s !== this.side && Math.abs(lat) < .35 || s === -this.side || !ground)) {
      const l = ground ? carveLevel(this.carve) : 0; if (l) { const pts = this.add('carve', ['', '꺾기', '크게 꺾기', '끝까지 꺾기'][l], CPTS[l]); out.push({ k: 'carve', level: l, kick: KICK[l], pts }); }
      this.carve = 0; this.side = 0;
    }
    this.quiet += dt; if (this.quiet > FLOW.rest) this.flow = Math.max(0, this.flow - FLOW.decay * dt);
    if (this.n && ground) { this.left -= dt; if (this.left <= 0) { if (this.pot) out.push(this.bank()); else this.lose(); } }
    return out;
  }
  // the wheels are down again after air seconds. Nearly round counts as round. as: says what the tricks are called, from the plain words (js/airmoves.js called)
  land(air, as = s => s) {
    if (this.now && this.u > .8) this.done.push(this.now);
    const bad = this.now && !TRICKS[this.now].safe && this.u <= .8 && this.u > .12, d = this.done; this.now = this.next = null; this.u = 0; this.yaw = this.pitch = 0; this.done = [];
    if (bad) { const lost = this.lose(); this.flow = Math.max(0, this.flow - FLOW.wobble); return { k: 'wobble', lost }; }
    if (!d.length) return { k: 'land', air };
    const by = {}; for (const t of d) by[t] = (by[t] || 0) + 1; const names = Object.keys(by).map(t => TRICKS[t].name(by[t])), kinds = Object.keys(by).length;
    const pts = d.reduce((a, t, i) => a + TRICKS[t].pts * (1 + i * .5), 0) * (kinds > 1 ? 1.3 : 1), name = as(names.join(' + '));
    return { k: 'clean', name, n: d.length, pts: this.add([...new Set(Object.keys(by).map(t => TRICKS[t].kind))].sort().join('+') + d.length, name, pts) };
  }
  grindOn(name) { this.gr = { name, m: 0 }; }
  grindOff() { const g = this.gr; this.gr = null; if (!g || g.m < 1) return null; const pts = this.add('grind', `${g.name} 그라인드 ${Math.round(g.m)}m`, 40 + g.m * 8); return { k: 'grind', m: g.m, pts, name: g.name }; }
  // a fall, or a hit that a helmet or a boost took
  hit() { const lost = this.lose(); this.now = this.next = null; this.done = []; this.yaw = this.pitch = 0; this.gr = null; this.carve = this.side = 0; this.flow = Math.max(0, this.flow - .5); return lost; }
}
