/* 킥라니 — the words on the picture: the first rides' prompts, what a fall and a mission's end say, and where each line stands so that
   none is cut off or lies on another. Plain numbers and words, no drawing (tests/unit/hudkit.test.mjs); main.js draws what it says. */
export const SHOW = 4;   // seconds a prompt stands at the most
const REST = 2.5, ASKS = 2, RINGS = 3, OK = .7, SLOW = .8, EASE = .3, FLICK = 2.4, STEPS = ['jump', 'steer', 'ring', 'boost'];

/* A player's first ride teaches one thing at a time, in the order its street has them (js/firstride.js): a jump (by a tap of their own: a ramp
   ridden over is none), steering, the ring, the boost. The turn in the air, with time slowed for a moment, comes on a first big ramp of the
   second ride, or of the first one once the rest is done. */
export class Lesson {
  constructor() { this.begin(9); }
  begin(ride) { this.step = ride === 1 ? 0 : 4; this.did = {}; this.t = 0; this.ok = 0; this.asked = 0; this.held = false; this.ramps = ride <= 2 ? 1 : 0; this.air = -1; this.on = 0; }
  end() { this.begin(9); }
  // jumped, steered, done (through a ring), boosted: just now, asked for or not; ring: one near enough to speak of; gauge: a boost to be had;
  // wait: no time for words (in the air, the ramp still to come)
  tick(dt, { jumped, steered, done, boosted, ring, gauge, wait } = {}) {
    const d = this.did; d.jump ||= jumped; d.steer ||= steered; d.ring ||= done; d.boost ||= boosted;
    if (this.over) return; this.on = 1; this.held = false; const k = STEPS[this.step];
    if (this.ok > 0) { if ((this.ok -= dt) <= 0) this.go(); return; }
    if (d[k]) { if (this.t > 0 && this.step < 2) this.ok = OK; else this.go(); return; }   // a ring and a boost have words of their own
    if (wait) { this.held = true; return; }
    if (k === 'ring' && !ring || k === 'boost' && !gauge) { if (k === 'ring' && this.t > 0 && ++this.asked >= RINGS) this.go(); this.t = 0; return; }   // a ring passed by: said again at the next one
    this.t += dt; if (this.t <= SHOW || k === 'ring') return;
    if (++this.asked < ASKS) this.t = -REST; else this.go();   // not done: asked once more after a rest
  }
  go() { this.step++; this.t = 0; this.ok = 0; this.asked = 0; }
  get over() { return this.step > 3; }
  // what stands at the top now: 'jump', 'steer', 'ring', 'boost', 'ok' (done, well done) or null
  get tip() { return this.over || !this.on ? null : this.ok > 0 ? 'ok' : !this.held && this.t > 0 && this.t <= SHOW ? STEPS[this.step] : null; }
  // the green ring has not been spoken of yet: a customer passed now is no mistake of theirs
  get early() { return this.step < 2 || this.step === 2 && !this.t; }
  // off a big ramp: the first one of a ride stops the clock for a moment and shows the flick
  ramp() { if (!this.ramps || !this.over) return false; this.ramps = 0; this.air = 0; return true; }
  // in real time, not the slowed one. air: still up there, trick: a turn has begun
  real(dt, air, trick) { if (this.air < 0) return; this.air += dt; if (!air || trick || this.air > FLICK) this.air = -1; }
  get slow() { return this.air < 0 || this.air > SLOW + EASE ? 1 : this.air <= SLOW ? .4 : .4 + .6 * (this.air - SLOW) / EASE; }
  get flick() { return this.air < 0 ? 0 : this.air + .001; }
}

// what the rider ran into, in a word or two
export const CAUSE = {
  car: '자동차와 부딪힘', taxi: '택시와 부딪힘', bus: '버스와 부딪힘', bike: '오토바이와 부딪힘', pbike: '오토바이와 부딪힘', oncoming: '맞은편 차와 부딪힘', gorani: '고라니와 부딪힘',
  ped: '보행자와 부딪힘', pwalk: '보행자와 부딪힘', walker: '보행자와 부딪힘', waiting: '보행자와 부딪힘', shopper: '보행자와 부딪힘', jogger: '보행자와 부딪힘', cyclist: '자전거와 부딪힘', dog: '강아지 앞에서 넘어짐', robot: '배달 로봇과 부딪힘',
  cone: '고깔에 부딪힘', fence: '펜스에 부딪힘', jersey: '방호벽에 부딪힘', tree: '나무에 부딪힘', pole: '기둥에 부딪힘', furn: '시설물에 부딪힘', bench: '벤치에 부딪힘', hydrant: '소화전에 부딪힘', bollard: '볼라드에 부딪힘', rack: '자전거 거치대에 부딪힘', kicks: '세워 둔 킥보드에 부딪힘', shelter: '정류장에 부딪힘', wall: '벽에 부딪힘', bins: '분리수거함에 부딪힘', kiosk: '안내기에 부딪힘', planter: '화분에 부딪힘', terrace: '테이블에 부딪힘', charger: '충전기에 부딪힘', water: '물에 빠짐'
};
// (what it cost in battery flies to the gauge as a figure of its own: js/main.js lose)
export const fallLine = (why, mission) => [CAUSE[why] || '넘어짐', mission ? '+3초' : ''].filter(Boolean).join(' · ');

// a mission's end: what was reached, and the next medal up with the seconds missing. first: never finished before
const TIER = ['bronze', 'silver', 'gold', 'dev'];
export function medalLines(res, medals) {
  const up = TIER[res.medal ? TIER.indexOf(res.medal) + 1 : 0], out = { head: res.first ? '첫 완주!' : res.newBest ? '최고 기록!' : '', next: up ? [up, +(res.time - medals[up]).toFixed(1)] : null };
  if (res.medal) out.medal = res.medal; return out;
}

// a word beside the rider, w wide, at most `grow` times that as it pops up: x (its near edge) and a scale k at which all of it is on the screen
export function fitSide(x, w, side, W, grow, pad = 12) {
  const k = Math.min(1, (W - 2 * pad) / (w * grow)), full = w * k * grow;
  return { k, x: side > 0 ? Math.max(pad, Math.min(x, W - pad - full)) : Math.min(W - pad, Math.max(x, pad + full)) };
}
// lines under one another from y0 down: each with the size that lets it fit across `max` at its largest (k0 times its size), none touching the next.
// ps: {s: how big, w: its width at the size `base`}
export function popRows(ps, y0, base, max) {
  let y = y0; return ps.map(p => { const k0 = 1.25, fs = Math.min(base * Math.min(1.35, p.s), base * max / (p.w * k0)); y += fs * k0; const r = { y, fs, k0 }; y += fs * .3; return r; });
}

// the ride's best moment for the end panel, in Korean (i18n.js turns it into English)
export function bestMoment({ chain, orders = 0, perfect = 0 } = {}) {
  if (chain && chain.n > 1) return `×${chain.n} 연속 · ${chain.pts.toLocaleString('en-US')}점`;
  return perfect ? `완벽한 전달 ${perfect}번` : orders ? `배달 ${orders}번` : '';
}
