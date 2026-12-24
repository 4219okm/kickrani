/* 먹자골목 뒷길: the lane behind the restaurants. The road ends at a row of houses; between two of them a lane barely two cars wide goes in, turns
   square to the right between back doors, runs under wires, washing and a bridge of rooms, and turns square to the left out again. */
import { KIT } from '../promenade.js';
const { G, W, HC, hex, mul, SIGN, LAMP, CLOTH, GLOW } = KIT;
const FACE = 4.15, len = 240;   // how far the fronts stand from the middle
const C = { slab: hex('#8f8b84'), dark: hex('#5d5a55'), asph: hex('#6a6a6c'), lane: hex('#8c8a86'), gut: hex('#a9a69e'), pat: hex('#8f8c85'), kerb: hex('#a5a29b'), pipe: hex('#b9b7b0'), gas: hex('#c9a23a'), unit: hex('#cfcfca'), fan: hex('#3c3f42'), crate: ['#3d6f9e', '#a8483c', '#4f7a4a', '#c08a34'].map(v => hex(v)), pole: hex('#98958d'), line: hex('#d8d4c8') };

// what hangs on a front and stands before it. f: the front's frame, w: its width
function clutter(P, f, w, k) {
  const { D, H } = P, r = P.r, h = w / 2;
  P.on(f, () => {
    // the units of the air conditioning on their brackets, their pipes down the wall
    for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const x = -h + .9 + r() * (w - 1.8), y = 4.1 + Math.floor(r() * 2) * 3.05 + r() * .3; D.box(x - .42, x + .42, y, y + .66, .12, .46, W.PLAIN, C.unit, 'FRLTD'); D.disc && fan(D, x - .1, y + .33, .465); D.box(x + .24, x + .4, y + .08, y + .58, .46, .47, W.PLAIN, C.fan, 'F'); D.rod([x + .36, y, .1], [x + .36, .2, .1], .03, W.PLAIN, C.pipe, 4); }
    // rain pipe, gas pipe and its meters
    { const x = h - .18; D.rod([x, 0, .09], [x, 9.4, .09], .055, W.PLAIN, C.pipe, 6); const g = -h + .35; D.rod([g, .3, .07], [g, 8.6, .07], .022, W.PLAIN, C.gas, 4); D.rod([g, 3.45, .07], [g + w * .5, 3.45, .07], .022, W.PLAIN, C.gas, 4); if (k % 2) for (let i = 0; i < 3; i++) D.box(g + .12 + i * .34, g + .38 + i * .34, 1.3, 1.62, .02, .2, W.PLAIN, C.unit, 'FRLT'); }
    // a sign on edge, two storeys tall: the trade, lit at night
    { const i = (k * 5 + 3) % 16, x = (k % 2 ? -1 : 1) * (h - .55), y = 4.3 + r() * .5, u = i % 4 / 4, v = Math.floor(i / 4) / 4, uv = [u + .004, v + .246, u + .246, v + .246, u + .246, v + .004, u + .004, v + .004]; H.box(x - .07, x + .07, y, y + 1.02, .22, 1.16, W.PLAIN, HC.black, 'FTDB');
      for (const q of [1, -1]) { const X = x + q * .075; q > 0 ? H.quad([X, y + .03, 1.14], [X, y + .03, .24], [X, y + .99, .24], [X, y + .99, 1.14], SIGN + W.BLADE, [1, 1, 1], uv) : H.quad([X, y + .03, .24], [X, y + .03, 1.14], [X, y + .99, 1.14], [X, y + .99, .24], SIGN + W.BLADE, [1, 1, 1], uv); } D.rod([x, y + .8, 0], [x, y + .8, .3], .02, W.PLAIN, HC.black, 4); }
  });
}
const fan = (K, x, y, z) => { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; K.quad([x, y, z], [x + Math.cos(a) * .25, y + Math.sin(a) * .25, z], [x + Math.cos(b) * .25, y + Math.sin(b) * .25, z], [x + Math.cos(b) * .25, y + Math.sin(b) * .25, z], W.PLAIN, C.fan); } };
// along the foot of the walls: crates, kegs, bins, pots, a gas bottle, stools round a drum
function foot(P, s, u, k) {
  const { D, L } = P, r = P.r, x = s * (FACE - .38), X = (v, w) => [Math.min(s * v, s * w), Math.max(s * v, s * w)];
  if (k === 0) for (let j = 0, n = 3; j < n; j++) for (let i = 0, m = 1 + Math.floor(r() * 4); i < m; i++) { const c = C.crate[Math.floor(r() * 4)], v = u + j * .46; P.box(D, x + s * r() * .05, v, .19, .2, i * .29 + .02, i * .29 + .29, W.PLAIN, mul(c, .8 + r() * .3)); P.box(D, x - s * .192, v, .005, .15, i * .29 + .1, i * .29 + .2, W.PLAIN, mul(c, .35), 'RL'); }
  if (k === 1) { for (const v of [0, .55]) P.box(D, x, u + v, .22, .24, .02, .98, W.PLAIN, hex('#3f5648')), P.box(D, x, u + v, .25, .27, .98, 1.05, W.PLAIN, hex('#33473b')); }
  if (k === 2) for (let i = 0; i < 4; i++) { const v = u + i * .42, h = .26 + r() * .16; D.rod([x, 0, P.z(v)], [x, h, P.z(v)], .13, W.PLAIN, [hex('#8f5a44'), hex('#4c5358'), hex('#a39a89')][i % 3], 8, .17); L.tuft(x, h - .04, P.z(v), .6, .55 + r() * .5, r() < .5 ? 7 : 4, [.9, 1, .9], r, .3); }
  if (k === 3) { for (const v of [0, .34]) D.rod([x, 0, P.z(u + v)], [x, 1.1, P.z(u + v)], .14, W.PLAIN, hex('#7f8f97'), 8, .12); P.box(D, x + s * .12, u + .17, .03, .5, .8, .84, W.PLAIN, HC.black); }
  if (k === 4) { D.rod([x - s * .1, 0, P.z(u)], [x - s * .1, .72, P.z(u)], .28, W.PLAIN, hex('#84898b'), 10); D.disc(x - s * .1, .73, P.z(u), .34, W.PLAIN, hex('#b9bcbc'), 10); for (const v of [-.62, .62]) { D.rod([x, 0, P.z(u + v)], [x, .44, P.z(u + v)], .15, W.PLAIN, hex('#b0483a'), 8, .13); D.disc(x, .44, P.z(u + v), .15, W.PLAIN, hex('#c45746'), 8); } }
  if (k === 5) { P.box(D, x, u, .06, .7, .9, 1.9, W.PLAIN, HC.black); P.box(D, x - s * .065, u, .005, .6, 1.0, 1.8, W.PLAIN, hex('#d9d4c4'), 'RL'); }
}
// a concrete post with its transformer and the bundles that hang from it
function post(P, s, u) {
  const { H, D } = P, x = s * (FACE - .32), z = P.z(u); H.rod([x, 0, z], [x, 9.6, z], .16, W.CONC, C.pole, 8, .11); for (let i = 0; i < 6; i++) H.rod([x, .3 + i * .28, z], [x, .44 + i * .28, z], .164, W.PLAIN, i % 2 ? HC.black : C.gas, 8, .163);
  for (const y of [8.1, 9]) H.box(x - .9, x + .9, y, y + .09, z - .05, z + .05, W.PLAIN, HC.zinc, 'FBTD'); for (const v of [-.42, .42]) H.rod([x + v, 6.9, z + .02], [x + v, 7.8, z + .02], .24, W.PLAIN, HC.zinc, 9);
  for (let k = 0; k < 5; k++) H.box(x - .16 * s - .2, x - .16 * s + .2, 3.2 + k * .5, 3.5 + k * .5, z - .2, z + .2, W.PLAIN, k % 2 ? HC.dark : C.unit, 'FBRLT'); }
// the ground: worn slabs, a drain down the middle, patches of asphalt
function ground(P, a, b) {
  P.floor(a, b, -FACE - .5, FACE + .5, .02, G.ASPH, C.lane); P.floor(a, b, u => P.line(u)[0] - .22, u => P.line(u)[0] + .22, .028, G.GRAIN, C.gut);
  for (const s of [-1, 1]) P.floor(a, b, s > 0 ? FACE - .85 : -FACE - .1, s > 0 ? FACE + .1 : -FACE + .85, .035, G.SETT, C.kerb);
  for (let u = a + 5; u < b - 4; u += 11 + P.r() * 9) { const x = -2 + P.r() * 3, w = 1 + P.r() * 1.4; P.floor(u, u + 1.5 + P.r() * 2.5, x, x + w, .03, P.r() < .5 ? G.GRAIN : G.ASPH, P.r() < .5 ? C.pat : C.asph); }
}
// the fronts of one side from a to b, each width metres; which: designs
function side(P, s, a, b, list, first) {
  const w = (b - a) / list.length; list.forEach((i, k) => { const u = a + w * (k + .5), f = P.frame(s, s * FACE, u, .02), set = P.house(f, i, { W: w, awn: k % 3 === first % 3 ? KIT.DESIGNS[i].awn : null, stair: 0, bare: 1, terr: 0, blade: 0, n: 3 + (i + k) % 2 }); clutter(P, f, w, k + first + (s > 0 ? 3 : 0)); });
}
const LAMPS = hex('#ffd9a0');
function overhead(P, a, b) {   // every few metres something passes over the rider: wires, a line of lamps, washing, a sheet of cloth
  let k = 0; for (let u = a + 2; u < b - 1; u += 5.2 + P.r() * 2.4, k++) { const y = 4.9 + P.r() * 1.6, v = u + (P.r() - .5) * 3;
    for (let j = 0; j < 3; j++) P.cable([-FACE, y + j * .17, u], [FACE, y + .3 + j * .12, v], .35 + j * .1);
    if (k % 3 === 1) for (let j = 1; j < 9; j++) { const t = j / 9, x = -FACE + 2 * FACE * t, z = P.z(u + (v - u) * t), Y = y + .3 * t - 1.4 * t * (1 - t) - .16; P.D.box(x - .05, x + .05, Y - .1, Y, z - .05, z + .05, LAMP, LAMPS, 'FBRLD'); }
    if (k % 3 === 2) for (let j = 1; j < 7; j++) { const t = j / 7.5, x = -FACE + 2 * FACE * t, z = P.z(u + (v - u) * t), Y = y + .3 * t - 1.4 * t * (1 - t), w = .26 + P.r() * .1, h = .5 + P.r() * .4, c = hex(['#d9d6cf', '#6c86a0', '#b98a7a', '#e2d7b8', '#5d6b5c'][Math.floor(P.r() * 5)]); P.D.quad([x - w, Y - h, z], [x + w, Y - h, z], [x + w, Y, z], [x - w, Y, z], CLOTH, c); P.D.quad([x + w, Y - h, z - .01], [x - w, Y - h, z - .01], [x - w, Y, z - .01], [x + w, Y, z - .01], CLOTH, mul(c, .7)); }
  }
}
function feet(P, a, b) { for (const s of [-1, 1]) { let k = Math.floor(P.r() * 6); for (let u = a + 1.5 + P.r() * 3; u < b - 1.5; u += 3.2 + P.r() * 4.2) { foot(P, s, u, k % 6); k += 1 + Math.floor(P.r() * 3); } } }

// the street the road runs into: across the way, and the row of houses that closes it
function mouth(P) {
  const { K, H } = P; P.floor(-.05, 11.4, -72, 62, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(5.5, 5.66, x, x + (x < 0 ? 58 : 56), .02, G.GRAIN, C.line);
  P.floor(11.4, 11.65, -72, 62, .15, G.GRAIN, C.kerb); K.box(-72, 62, 0, .15, P.z(11.5) - .1, P.z(11.4), G.GRAIN, C.kerb, 'F'); for (const [x0, x1] of [[-72, -FACE], [FACE, 62]]) P.floor(11.65, 15, x0, x1, .15, G.WEAVE, C.slab);
  P.floor(11.3, 15, -FACE, FACE, u => u < 12.5 ? .02 + .0 * u : .02, G.SETT, C.dark);
  const row = (s, list) => { let x = FACE; for (const [i, w, o] of list) { const f = P.frame(0, s * (x + w / 2), 15, .15); P.house(f, i, { W: w, stair: 0, ...o }); x += w; } };
  row(-1, [[3, 9.6, { n: 4 }], [6, 11.5], [0, 10.5], [8, 12], [5, 12.5], [1, 11.5]]); row(1, [[9, 9, { n: 4 }], [2, 12], [4, 9.5], [11, 11], [7, 10.5]]);
  // the arch over the way in
  for (const s of [-1, 1]) { H.box(s * (FACE - .3) - .14, s * (FACE - .3) + .14, 0, 5.4, P.z(14.6) - .14, P.z(14.6) + .14, W.PLAIN, HC.steel, 'FBRL'); }
  H.box(-FACE + .1, FACE - .1, 4.5, 5.6, P.z(14.6) - .16, P.z(14.6) + .16, W.PLAIN, hex('#7a2f28'), 'FBTD'); for (let i = 0; i < 9; i++) { const x = -FACE + .5 + i * (2 * FACE - 1) / 8; P.D.box(x - .07, x + .07, 4.3, 4.44, P.z(14.6) + .02, P.z(14.6) + .16, LAMP, LAMPS, 'FRLD'); }
}
// where it comes out: the same the other way round, seen from inside: only the street and what stands across it
function way(P) { const { K } = P; P.floor(len - 11.4, len + .05, -72, 62, .008, G.ASPH, C.asph, 4); for (const [x0, x1] of [[-72, -FACE], [FACE, 62]]) P.floor(len - 15, len - 11.4, x0, x1, .15, G.WEAVE, C.slab); P.floor(len - 15, len - 11.4, -FACE, FACE, .02, G.SETT, C.dark); }

export const pieces = [
  [0, 62, P => { mouth(P); ground(P, 15, 62); side(P, -1, 24.6, 62, [6, 10, 1, 3], 0); side(P, 1, 24, 62, [5, 0, 8, 6], 1); overhead(P, 20, 62); feet(P, 16, 62); post(P, -1, 33); post(P, 1, 55); }],
  [62, 124, P => { ground(P, 62, 124); side(P, -1, 62, 124, [2, 9, 4, 7, 0, 11], 2); side(P, 1, 62, 124, [1, 3, 10, 6, 8, 5, 9], 0); overhead(P, 62, 124); feet(P, 62, 124); post(P, -1, 79); post(P, 1, 108); }],
  [124, 178, P => { ground(P, 124, 178); side(P, -1, 124, 178, [8, 6, 3, 1, 10], 1); side(P, 1, 124, 178, [7, 2, 11, 0, 4], 2); overhead(P, 124, 178); feet(P, 124, 178); post(P, -1, 141); post(P, -1, 170); bridge(P, 132, 139); }],
  [178, 240, P => { ground(P, 178, 225); side(P, -1, 178, 225, [5, 9, 2, 6], 0); side(P, 1, 178, 225, [3, 10, 1, 8, 0], 1); overhead(P, 178, 224); feet(P, 178, 222); post(P, 1, 196); way(P); }]
];
// rooms built across the lane from house to house: one rides under them
function bridge(P, a, b) {
  const { H, D } = P; for (const [y0, y1] of [[3.9, 6.9]]) { P.roof(a, b, -FACE, FACE, y0, W.CONC, HC.conc); for (const [u, k] of [[a, 'F'], [b, 'B']]) { const z = P.z(u); k === 'F' ? H.quad([-FACE, y0, z], [FACE, y0, z], [FACE, y1, z], [-FACE, y1, z], W.BRICK, HC.red) : H.quad([FACE, y0, z], [-FACE, y0, z], [-FACE, y1, z], [FACE, y1, z], W.BRICK, HC.red); }
    const z = P.z(a) + .03; for (const x of [-2.4, 0, 2.4]) { H.quad([x - .8, y0 + .9, z], [x + .8, y0 + .9, z], [x + .8, y0 + 2.4, z], [x - .8, y0 + 2.4, z], KIT.PANE, [1, 1, 1], [.006, .49, .244, .49, .244, .01, .006, .01]); D.box(x - .88, x + .88, y0 + .82, y0 + .9, z, z + .08, W.PLAIN, HC.coping, 'FTD'); }
    for (const x of [-1.6, 1.6]) D.box(x - .5, x + .5, y0 - .06, y0, P.z(b) + 3, P.z(a) - 3, GLOW, hex('#ffe9c4'), 'D'); }
}
/* ---------- what is in the way ---------- */
export const en = { '골목 배달 오토바이!': 'Delivery bike ahead!' };
export function rows(r) {
  const out = [], L = [-2.1, 0, 2.1], any = a => a[Math.floor(r() * a.length)]; let free = 1;
  const still = ['crates', 'board', 'table', 'bins', 'kegs'];
  // about every 20 m two of three lanes are taken (none where a corner hides the way: the next one comes when it is seen in time); the clear one, marked by its cups, is never the last one again
  for (const u of [33, 53, 73, 122, 145, 163, 180, 229]) {
    const c = free === 1 ? (r() < .5 ? 0 : 2) : r() < .65 ? 1 : 2 - free; free = c; const t = [0, 1, 2].filter(i => i !== c), hop = r() < .3;
    out.push([u, any(still), L[t[0]] + (r() - .5) * .3]); out.push(r() < .4 ? [u + 2, 'walk', L[t[1]] * 1.05, { to: r() < .5 ? 1 : -1 }] : [u + (r() - .5) * 3, any(still), L[t[1]] + (r() - .5) * .3]);
    if (hop) out.push([u, 'pallet', L[c]]); out.push([u, 'cups', L[c], { n: 4, hop: hop ? 1 : 0 }]);
  }
  out.push([112, 'pbike', any([-1.6, 1.6])]); return out;
}
