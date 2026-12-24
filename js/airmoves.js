/* 킥라니 — what the rider does with the body in the air and between jumps: hands and feet let go of the scooter, the two part and come together again
   before the ground. Plain numbers, no pictures (tests/unit/airmoves.test.mjs); js/actors.js bends the bones after them, js/main.js says when.
   Nothing here is ever asked by the ride itself: where the rider is, how fast, what they hit and how they land is the same with it and without.
   The channels: hl hr fl fr: how far each hand and foot has let go (0: on the bar, on the deck, 1: free); up: the back straightened; tw, hd, hp: the chest
   turned, the head turned (left positive) and lifted; px py pz, yaw pit rol: the body moved (m: right, up, back) and turned about the hips; sx sy sz, sp sw sr: the
   scooter; whip: the deck swung round the stem. Then where a free hand or foot goes, from its shoulder or hip, in lengths of the arm or leg: right, up, back */
export const CH = ['hl', 'hr', 'fl', 'fr', 'up', 'tw', 'hd', 'hp', 'px', 'py', 'pz', 'yaw', 'pit', 'rol', 'sx', 'sy', 'sz', 'sp', 'sw', 'sr', 'whip', 'hlx', 'hly', 'hlz', 'hrx', 'hry', 'hrz', 'flx', 'fly', 'flz', 'frx', 'fry', 'frz'];
const N = CH.length, FREE = CH.indexOf('hlx'), AT = Object.fromEntries(CH.map((k, i) => [k, i])), TAU = Math.PI * 2, ROUND = [AT.yaw, AT.whip];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
export const SAFE = .2, GATHER = 7 / 60, DOWN = 2.8, WAIT = .72, HASTE = 1.35;   // s: hands and feet are on again so long before the wheels are down; how long it takes to come together when something cuts a move short; m/s: how fast the body comes down at most when a ceiling comes; how much of a move is done before one asked for meanwhile takes over (after), and how much faster it goes then
// where hands and feet are at rest when they are free and nothing else is said
const HOME = { hlx: -.5, hly: -.5, hlz: -.4, hrx: .5, hry: -.5, hrz: -.4, flx: -.1, fly: -.85, flz: -.1, frx: .1, fry: -.85, frz: .1 };
const L = (x, y, z) => ({ hlx: x, hly: y, hlz: z }), R = (x, y, z) => ({ hrx: x, hry: y, hrz: z }), A = (x, y, z) => ({ flx: x, fly: y, flz: z }), B = (x, y, z) => ({ frx: x, fry: y, frz: z });
const HANDS = v => ({ hl: v, hr: v }), FEET = v => ({ fl: v, fr: v }), ALL = v => ({ ...HANDS(v), ...FEET(v) });
/* the moves. D: how long one takes, at least and at most (s); c: when the hands or feet are back (share of it: a slap); cue: when a sole scrapes the road; keys: [when, what], the rest stays as it was before.
   air: done in the air, home before the ground; mir: may be done to the other side as well; safe: home so long before the ground, where that is not SAFE (nothing lets go in it); full: how long it has to be to go all the way; shove: how far it may go in a step (m), where it is meant to be thrown */
export const MOVES = {
  // both hands off the bar and up in a V, and back
  nohand: { air: 1, mir: 1, D: [.3, .62], c: .86, keys: [[.13, { hl: .9, hr: .25, up: .3, ...L(-.6, .1, -.45), ...R(.5, .05, -.6) }], [.24, { ...HANDS(1), up: .7, ...L(-.66, .55, -.25), ...R(.6, .3, -.4) }], [.4, { up: 1, py: .05, hp: .2, rol: .05, ...L(-.6, .8, -.05), ...R(.66, .7, -.05) }], [.68, { up: 1, py: .06, ...HANDS(1), ...L(-.62, .78, .02), ...R(.7, .7, .02) }], [.84, { hl: .85, hr: .6, up: .5, py: .02, rol: .02, ...L(-.46, .2, -.65), ...R(.42, .05, -.72) }]] },
  // the rear foot kicked out to the side and behind, the arm across from it thrown out against it
  onefoot: { air: 1, mir: 1, D: [.3, .62], c: .88, keys: [[.2, { fr: 1, hl: 1, rol: .06, tw: -.1, ...B(.46, -.66, .3), ...L(-.7, .1, -.3) }], [.38, { up: .5, rol: .2, tw: -.2, ...B(.74, -.46, .48), ...L(-.86, .46, .1) }], [.68, { fr: 1, hl: 1, up: .5, rol: .22, ...B(.78, -.42, .52), ...L(-.86, .5, .12) }], [.86, { fr: .6, hl: .6, up: .2, rol: .06, ...B(.35, -.8, .1), ...L(-.45, 0, -.6) }]] },
  // off the deck altogether: a stamp, the knees to the chest, the scooter falls away below them and swings up under the soles again
  stepoff: { air: 1, D: [.46, .66], c: .88, keys: [[.1, { py: -.05 }], [.28, { ...ALL(1), up: .4, py: .22, sy: -.08, sp: .22, ...L(-.8, 0, -.3), ...R(.8, 0, -.3), ...A(-.2, -.42, -.42), ...B(.2, -.42, -.36) }], [.44, { up: .6, py: .36, sy: -.17, sp: .12, ...L(-.92, .3, .05), ...R(.92, .3, .05), ...A(-.24, -.3, -.42), ...B(.24, -.3, -.36) }], [.66, { ...ALL(1), up: .5, py: .32, sy: -.13, sp: -.08, ...L(-.88, .26, -.05), ...R(.88, .26, -.05), ...A(-.2, -.45, -.36), ...B(.2, -.45, -.26) }], [.87, { ...FEET(.35), ...HANDS(.45), up: .1, py: .07, sy: 0, sp: 0, ...L(-.4, -.1, -.75), ...R(.4, -.1, -.75), ...A(-.08, -.85, -.12), ...B(.08, -.85, .1) }]] },
  // the hands stay; the deck is thrown round the stem under the drawn-up feet
  whip: { air: 1, mir: 1, D: [.46, .64], c: .9, keys: [[.12, { py: -.03, rol: -.04 }], [.24, { ...FEET(1), py: .16, whip: .5, rol: .1, ...A(-.2, -.42, -.36), ...B(.24, -.42, -.3) }], [.48, { py: .24, whip: 3.1, rol: -.08, up: .2, ...A(-.22, -.36, -.36), ...B(.26, -.36, -.3) }], [.72, { ...FEET(1), py: .2, whip: 5.7, rol: -.05, up: .1, ...A(-.16, -.5, -.3), ...B(.16, -.5, -.2) }], [.84, { whip: TAU, py: .08, rol: 0, ...FEET(.6), ...A(-.08, -.8, -.14), ...B(.08, -.8, .1) }]] },
  // let go with everything, once round over a scooter that flies straight on, arms close to the chest
  varial: { air: 1, mir: 1, D: [.46, .68], c: .9, keys: [[.12, { py: -.03, tw: -.25 }], [.26, { ...ALL(1), up: .8, py: .2, sy: -.06, yaw: .7, tw: 0, ...L(-.3, -.35, -.45), ...R(.3, -.35, -.45), ...A(-.1, -.8, -.12), ...B(.1, -.8, -.02) }], [.48, { up: 1, py: .34, sy: -.12, yaw: 3.2, ...L(-.22, -.3, -.42), ...R(.22, -.3, -.42), ...A(-.09, -.82, 0), ...B(.09, -.82, .06) }], [.72, { ...ALL(1), up: .7, py: .26, sy: -.08, yaw: 5.7, ...L(-.4, -.2, -.6), ...R(.4, -.2, -.6), ...A(-.09, -.82, -.05), ...B(.09, -.82, .05) }], [.86, { ...ALL(.45), up: .2, py: .07, sy: 0, yaw: TAU, ...L(-.42, -.1, -.75), ...R(.42, -.1, -.75) }]] },
  // the scooter shoved on ahead, two strides through the air after it, hands on, feet on, and back to where the ride goes on
  send: { air: 1, mir: 1, D: [.62, 1.3], full: .74, c: .76, shove: .25, keys: [[.07, { pz: .1, py: -.04, up: -.1 }], [.16, { ...HANDS(.4), ...FEET(.5), pz: .06, sz: -.3, py: .05, up: .1, ...L(-.3, 0, -.95), ...R(.3, 0, -.95), ...A(-.1, -.8, -.3), ...B(.1, -.85, .3) }],
    [.27, { ...ALL(1), pz: 0, py: .14, sz: -1.25, sx: .3, up: .55, hp: -.1, ...L(-.45, -.2, .5), ...R(.4, .05, -.75), ...A(-.1, -.6, -.62), ...B(.1, -.68, .6) }], [.37, { pz: -.05, py: .2, sz: -2.15, sx: .5, ...L(-.4, .05, -.75), ...R(.45, -.2, .5), ...A(-.1, -.68, .6), ...B(.1, -.6, -.62) }],
    [.47, { pz: -.24, py: .22, sz: -2.6, sx: .58, up: .45, hp: -.15, ...L(-.42, -.1, .3), ...R(.4, .1, -.75), ...A(-.1, -.6, -.62), ...B(.1, -.68, .6) }], [.57, { ...ALL(1), pz: -.58, px: .12, py: .2, sz: -2.35, sx: .55, up: .2, ...L(-.34, .16, -.9), ...R(.34, .16, -.9), ...A(-.1, -.7, .58), ...B(.1, -.62, -.55) }],
    [.67, { ...HANDS(.95), ...FEET(1), pz: -.98, px: .28, py: .17, sz: -1.75, sx: .42, up: .05, ...L(-.3, .02, -.97), ...R(.3, .02, -.97), ...A(-.1, -.72, .3), ...B(.1, -.74, .5) }], [.77, { ...HANDS(0), ...FEET(.8), pz: -1.12, px: .3, py: .11, sz: -1.15, sx: .3, up: 0, hp: 0, ...A(-.08, -.75, .05), ...B(.08, -.78, .3) }], [.87, { ...FEET(0), pz: -.6, px: .15, py: .02, sz: -.6, sx: .15 }]] },
  // one hand on the bar, everything else flung out behind and to one side, as long as they are
  superman: { air: 1, mir: 1, D: [.45, .74], full: .5, c: .88, keys: [[.18, { ...FEET(1), hl: .8, py: .12, pit: -.4, yaw: .2, ...A(-.12, -.8, .2), ...B(.14, -.8, .3), ...L(-.7, .3, -.3) }], [.38, { hl: 1, py: .34, px: .2, pz: .3, pit: -1.05, yaw: .62, up: .6, hp: .5, ...A(-.1, -.98, 0), ...B(.16, -.96, .1), ...L(-.96, .3, .1) }], [.66, { ...FEET(1), hl: 1, py: .34, px: .2, pz: .3, pit: -1.05, yaw: .6, up: .6, hp: .5, ...A(-.1, -.98, .02), ...B(.2, -.95, .14), ...L(-.96, .24, .16) }], [.87, { ...FEET(.5), hl: .5, py: .08, px: .03, pz: .05, pit: -.15, yaw: .08, up: 0, hp: 0, ...A(-.08, -.8, -.1), ...B(.08, -.8, .2), ...L(-.42, 0, -.75) }]] },
  // away from it with everything, arms and legs as wide as they go, the scooter hanging below
  star: { air: 1, mir: 1, D: [.45, .7], c: .88, keys: [[.1, { py: -.04 }], [.3, { ...ALL(1), up: 1, py: .3, sy: -.15, hp: .25, rol: .04, ...L(-.82, .36, -.1), ...R(.82, .36, -.1), ...A(-.5, -.78, .04), ...B(.5, -.78, .1) }], [.64, { ...ALL(1), up: 1, py: .34, sy: -.17, hp: .25, rol: .12, ...L(-.84, .5, 0), ...R(.84, .5, 0), ...A(-.55, -.74, .06), ...B(.55, -.74, .12) }], [.87, { ...ALL(.4), up: .12, py: .06, sy: 0, hp: 0, rol: 0, ...L(-.42, -.1, -.75), ...R(.42, -.1, -.75), ...A(-.08, -.85, -.12), ...B(.08, -.85, .1) }]] },
  // the hands stay on the bar, the body flies out level to one side like a flag
  flag: { air: 1, mir: 1, D: [.45, .72], c: .88, keys: [[.15, { ...FEET(.9), py: .1, rol: .3, px: .06, ...A(-.1, -.6, -.1), ...B(.12, -.6, .05) }], [.36, { ...FEET(1), py: .3, rol: 1.12, px: .32, pz: .08, up: .4, hp: .2, ...A(-.07, -.98, .08), ...B(.14, -.94, .22) }], [.66, { ...FEET(1), py: .3, rol: 1.16, px: .33, pz: .08, up: .4, hp: .2, ...A(-.07, -.98, .1), ...B(.18, -.92, .26) }], [.87, { ...FEET(.5), py: .06, rol: .14, px: .03, pz: 0, up: 0, hp: 0, ...A(-.08, -.8, -.1), ...B(.08, -.8, .15) }]] },
  // both heels thrown up to one side and clicked together, a hand in the air across from them
  click: { air: 1, mir: 1, D: [.45, .68], c: .88, keys: [[.14, { py: -.03 }], [.32, { ...FEET(1), hl: 1, py: .24, rol: .42, px: .06, up: .5, ...L(-.72, .5, -.1), ...A(.3, -.66, .3), ...B(.86, -.42, .2) }], [.46, { rol: .5, py: .28, ...L(-.7, .7, 0), ...A(.62, -.62, .3), ...B(.74, -.58, .28) }], [.56, { ...A(.4, -.72, .3), ...B(.88, -.42, .24) }], [.68, { ...FEET(1), hl: 1, rol: .46, py: .24, px: .06, up: .5, ...L(-.7, .7, 0), ...A(.62, -.62, .3), ...B(.74, -.58, .28) }], [.88, { ...FEET(.4), hl: .4, rol: .06, py: .05, px: 0, up: .1, ...L(-.42, -.1, -.75), ...A(-.04, -.85, 0), ...B(.14, -.84, .1) }]] },
  // hands and feet stay: the scooter pulled up under them and its tail thrown aside. For when there is no time, or no hand to spare in a bend
  tweak: { air: 1, mir: 1, D: [.2, .48], c: 2, safe: .06, keys: [[.34, { py: .05, sy: .12, sp: .3, sw: .44, rol: -.08 }], [.62, { py: .05, sy: .12, sp: .16, sw: .48, rol: -.08 }]] },
  /* ---- wheels on the ground ---- */
  // one stroke of the rear foot on the road
  kick: { D: [.5, .5], c: 2, cue: .3, keys: [[.17, { fr: 1, py: -.03, pz: .02, up: -.05, rol: .03, ...B(.28, -.78, -.5) }], [.34, { fr: 1, py: -.14, pz: -.02, up: -.2, rol: .05, ...B(.32, -1.02, -.24) }], [.6, { fr: 1, py: -.1, pz: -.1, up: -.15, rol: .04, tw: -.1, ...B(.32, -.88, .66) }], [.76, { fr: 1, py: 0, pz: -.06, rol: .02, ...B(.3, -.6, .72) }]] },
  // onto the scooter from beside it, tipped a little towards them, the outer hand on the bar all along: two steps, a shove, a hop
  mount: { mir: 1, D: [.62, .62], c: .8, from: { px: -.46, pz: -.38, py: -.1, sr: .13, ...FEET(1), hl: 1, up: .8, ...A(-.02, -.94, -.28), ...B(.02, -.94, .3), ...L(-.35, -.6, .5) }, keys: [[.22, { px: -.44, pz: -.34, sr: .13, py: -.1, up: .5, fl: 1, fr: 1, hl: 1, ...A(-.02, -.82, .55), ...B(.02, -.95, -.25), ...L(-.35, -.4, -.6) }], [.42, { px: -.4, pz: -.24, sr: .12, py: -.1, up: .1, hl: .6, ...A(-.02, -.62, -.5), ...B(.04, -.98, .1), ...L(-.3, -.1, -.9) }], [.62, { px: -.17, pz: -.1, py: .2, up: 0, sr: .06, hl: 0, ...FEET(1), ...A(.04, -.6, -.36), ...B(-.05, -.62, .52) }], [.82, { px: 0, pz: 0, py: .05, sr: 0, ...FEET(.3), up: 0, ...A(-.05, -.82, -.2), ...B(.08, -.82, .22) }]] },
  // one arm shaken out after a hard landing
  shake: { mir: 1, D: [.95, .95], c: .92, keys: [[.16, { hr: 1, up: .35, hd: -.25, ...R(.62, -.5, -.3) }], [.28, { ...R(.8, -.62, 0) }], [.38, { ...R(.6, -.36, -.3) }], [.48, { ...R(.82, -.6, .02) }], [.58, { ...R(.62, -.36, -.28) }], [.7, { hr: 1, up: .35, hd: -.2, ...R(.78, -.58, -.05) }], [.88, { hr: .5, up: .1, hd: 0, ...R(.45, -.2, -.7) }]] },
  // a look back over the shoulder
  glance: { mir: 1, D: [1.1, 1.1], c: .92, keys: [[.16, { hl: 1, up: .4, tw: .45, hd: .8, rol: -.03, ...L(-.62, -.45, .1) }], [.31, { hl: 1, up: .8, tw: 1.12, hd: 1.5, hp: -.08, rol: -.1, px: -.05, ...L(-.5, -.62, .52) }], [.66, { hl: 1, up: .8, tw: 1.18, hd: 1.55, hp: -.08, rol: -.1, px: -.05, ...L(-.48, -.64, .56) }], [.88, { hl: .55, up: .2, tw: .15, hd: .15, hp: 0, rol: 0, px: 0, ...L(-.45, -.2, -.65) }]] },
  // a fist in the air, pumped once
  fist: { mir: 1, D: [1.05, 1.05], c: .92, keys: [[.18, { hr: 1, up: .7, hp: .2, ...R(.4, .3, -.45) }], [.32, { hr: 1, up: 1, hp: .3, ...R(.3, .96, -.05) }], [.46, { ...R(.42, .5, -.25) }], [.58, { ...R(.28, .98, 0) }], [.76, { hr: 1, up: .9, hp: .2, ...R(.32, .92, -.02) }], [.9, { hr: .5, up: .3, hp: 0, ...R(.42, .1, -.7) }]] },
  // a long clear stretch: up out of the crouch, tall
  tall: { D: [1.5, 1.5], c: 2, keys: [[.25, { up: 1, hp: .12 }], [.75, { up: 1, hp: .12 }]] },
  // or one hand off the bar, hanging out in the wind
  onehand: { mir: 1, D: [1.5, 1.5], c: .93, keys: [[.18, { hr: 1, up: .5, ...R(.5, -.55, -.2) }], [.34, { hr: 1, up: .75, ...R(.52, -.8, .28) }], [.76, { hr: 1, up: .75, ...R(.6, -.74, .3) }], [.91, { hr: .5, up: .2, ...R(.45, -.25, -.65) }]] }
};
// what comes when: at a hop, at the second tap in the air, at a third in big air, on a long clear stretch
export const POOLS = { hop: ['nohand', 'onefoot', 'click'], third: ['superman', 'star', 'flag', 'click'], send: ['send'], tweak: ['tweak'], leap: ['nohand', 'onefoot'], second: ['stepoff', 'whip', 'varial', 'star', 'flag'], clear: ['tall', 'onehand'], rival: ['stepoff', 'varial', 'whip', 'nohand', 'star'] };
const SWAP = CH.map(k => { const m = { l: 'r', r: 'l' }[k[1]]; return /^[hf][lr]/.test(k) ? AT[k[0] + m + k.slice(2)] : AT[k]; }), FLIP = CH.map(k => /x$/.test(k) || ['yaw', 'rol', 'tw', 'hd', 'sw', 'sr', 'whip'].includes(k) ? -1 : 1);
// a smooth line through a channel's keys that never swings past them (Fritsch and Carlson)
function slopes(u, v) {
  const n = u.length, d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (u[i + 1] - u[i]));
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = u[i] - u[i - 1], b = u[i + 1] - u[i], w1 = 2 * b + a, w2 = b + 2 * a; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } return m;
}
for (const k in MOVES) {   // every key with every channel, and the slopes through them
  const m = MOVES[k], u = [0, ...m.keys.map(q => q[0]), 1], V = u.map(() => new Array(N).fill(0));
  for (let c = 0; c < N; c++) {
    const n = CH[c]; let v = m.from && n in m.from ? m.from[n] : 0; if (c >= FREE && !(m.from && n in m.from)) { const f = m.keys.find(q => n in q[1]); v = f ? f[1][n] : HOME[n]; }
    V[0][c] = v; m.keys.forEach((q, i) => { if (n in q[1]) v = q[1][n]; V[i + 1][c] = v; }); V[u.length - 1][c] = c >= FREE ? v : ROUND.includes(c) ? Math.round(v / TAU) * TAU : 0;
  }
  m.u = u; m.V = V; m.S = CH.map((_, c) => slopes(u, V.map(q => q[c])));
}
export class AirMoves {
  // rnd: chance (never the ride's own: js/main.js fxRnd); calm: less motion: hands and feet only
  constructor({ rnd = Math.random, calm = false } = {}) { this.rnd = rnd; this.calm = calm; this.last = {}; this.bag = {}; this.v = new Float64Array(N); this.a = new Float64Array(N); this.b = new Float64Array(N); this.out = { on: 0 }; this.rest(); }
  rest() { this.now = null; this.u = 0; this.gt = 1e9; this.k = 1; this.caught = null; this.queue = 0; this.next = null; this.at = 0; CH.forEach((k, c) => { this.v[c] = c >= FREE ? HOME[k] : 0; }); this.say(); }
  say() { const o = this.out; let on = 0; for (let c = 0; c < N; c++) { o[CH[c]] = this.v[c]; if (c < FREE && Math.abs(this.v[c]) > 1e-7) on = 1; } o.on = on; return o; }
  get busy() { return this.now !== null; }
  get apart() { return this.out.on === 1; }
  // the next of a pool, shuffled, never one twice running, nor the one named in not. Returns its name, or null: none this time, or no room for one
  begin(pool, o = {}) {
    const P = POOLS[pool], as = pool === 'leap' ? 'hop' : pool; let b = this.bag[pool]; if (!b || !b.length) { b = this.bag[pool] = P.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } }
    const T = o.left ?? Infinity, fit = k => (P.length < 2 || k !== this.last[as]) && k !== o.not && (!MOVES[k].air || T - (MOVES[k].safe ?? SAFE) >= MOVES[k].D[0]), i = b.findIndex(fit), k = i < 0 ? P.filter(fit)[0] : b.splice(i, 1)[0];   // one there is time for
    if (!k || !this.play(k, o)) return null; this.last[as] = k; return k;
  }
  // one of these pools (the first with one that fits) as soon as the running move is nearly through: it is not cut short for it
  after(pools, o = {}) { if (this.now && MOVES[this.now].air && this.u < WAIT) { this.next = [pools, { ...o, not: this.now }]; return null; } this.next = null; for (const p of pools) { const k = this.begin(p, o); if (k) return k; } return null; }
  // left: seconds until the wheels are down; side: to which side (-1 left, 1 right; else by chance); n: so many strokes
  play(name, { left = Infinity, side = 0, n = 1 } = {}) {
    const m = MOVES[name], D = m.air ? Math.min(m.D[1], left - (m.safe ?? SAFE)) : m.D[1]; if (D < m.D[0]) return false;
    this.a.set(this.v); for (const c of ROUND) this.a[c] -= Math.round(this.a[c] / TAU) * TAU; this.gt = this.apart ? 0 : 1e9;
    this.now = name; this.u = 0; this.D = D; this.mir = m.mir && (side || (this.rnd() < .5 ? -1 : 1)) < 0; this.queue = n - 1; this.next = null; this.caught = null; if (m.from) { this.gt = 1e9; this.read(); this.say(); } return true;
  }
  // held at the first moment of a move that starts from somewhere else than the riding pose (getting up beside the scooter), k of the way there from riding
  ready(name, k, side = 1) { const m = MOVES[name]; this.now = null; this.u = 0; this.gt = 1e9; this.mir = m.mir && side < 0; for (let c = 0; c < N; c++) this.b[c] = m.V[0][c]; for (let c = 0; c < N; c++) { const v = this.mir ? this.b[SWAP[c]] * FLIP[c] : this.b[c]; this.v[c] = this.calm && c >= AT.px && c < FREE ? 0 : c < FREE ? v * k : v; } return this.say(); }
  gather() { this.next = null; if (!this.now && this.gt < GATHER || !this.apart && !this.now) return; const off = this.v[0] + this.v[1] + this.v[2] + this.v[3] > .5; this.a.set(this.v); for (const c of ROUND) this.a[c] -= Math.round(this.a[c] / TAU) * TAU; this.now = null; this.gt = 0; this.owed = off; }
  // the move as it stands at u, into v
  read() {
    const m = MOVES[this.now], U = m.u, x = clamp(this.u, 0, 1); let i = 0; while (i < U.length - 2 && U[i + 1] < x) i++; const h = U[i + 1] - U[i], t = (x - U[i]) / h, t2 = t * t, t3 = t2 * t, p = m.V[i], q = m.V[i + 1], a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = 3 * t2 - 2 * t3, d = (t3 - t2) * h, w = this.b;
    for (let k = 0; k < N; k++) w[k] = a * p[k] + b * m.S[k][i] + c * q[k] + d * m.S[k][i + 1];
    if (this.mir) for (let k = 0; k < N; k++) this.v[k] = w[SWAP[k]] * FLIP[k]; else this.v.set(w); if (m.full && this.D < m.full) { const f = this.D / m.full; for (let k = AT.px; k < FREE; k++) this.v[k] *= f; }
  }
  // left: seconds until the wheels are down now; room: m over the head; high: m under the wheels
  step(dt, left = Infinity, { room = 9, high = 9 } = {}) {
    this.caught = this.cue = null; let done = false; if (this.next && (!this.now || this.u >= WAIT)) this.after(this.next[0], { ...this.next[1], left });
    if (this.now) {
      const m = MOVES[this.now], was = this.u, rem = (1 - was) * this.D, have = left - (m.safe ?? SAFE); let r = this.next ? HASTE : 1;
      if (m.air && rem > have + dt) { if (rem > have * 1.8 + dt) { this.gather(); } else r = Math.max(r, rem / Math.max(have, dt)); }
      if (this.now) { this.u += dt * r / this.D; if (was < m.c && this.u >= m.c) this.caught = this.now; if (was < m.cue && this.u >= m.cue) this.cue = this.now; if (this.u >= 1 - 1e-9) { if (this.queue > 0) { this.queue--; this.u = 0; } else { done = true; this.now = null; } } }
    }
    if (this.now) this.read(); else for (let c = 0; c < FREE; c++) this.v[c] = 0;
    if (this.gt < GATHER) { this.gt += dt; const s = this.gt >= GATHER - 1e-6 ? 1 : smooth(this.gt / GATHER); for (let c = 0; c < N; c++) this.v[c] = !this.now && c >= FREE ? this.a[c] : this.a[c] + (this.v[c] - this.a[c]) * s; if (s === 1) { this.gt = 1e9; if (this.owed) { this.owed = false; if (!this.now) this.caught = 'gather'; } } }
    if (this.calm) for (let c = AT.px; c < FREE; c++) this.v[c] = 0;
    { const r = Math.max(0, room), y = this.v[AT.py]; if (y > r) this.v[AT.py] = Math.min(y, Math.max(r, this.at - DOWN * dt)); this.at = this.v[AT.py]; } this.v[AT.sy] = Math.max(this.v[AT.sy], -Math.max(0, high - .05)); return this.say();
  }
}
