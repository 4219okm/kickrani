/* 사옥 필로티: under an office house that stands on forked columns, through sliding doors into its hall, between the entry gates, square to the left
   along a wall of moving colour, past the coffee bar and the wide wooden steps, out by the back doors into a court of mirror glass and through a ring
   of polished steel. The hall's floor lies Y above the street. No name of any house stands anywhere: only 안내, 커피, 출구. */
import * as T from './glass.js';
const { KIT, G, W, HC, hex, mul, GLOW, PANE, LAMP, mat, laid, strip, own, sheet, across, guard, guardX, tower, tree, bed, bench, sign, doors, vee } = T;
const len = 280, Y = 1.2, IN = 76, OUT = 197, SOF = Y + 8.2, L1 = Y + 4.6, L2 = Y + 9.1, TOP = Y + 13.6, S = 13, E = 9.6;   // the doors in and out; the underside of the house; the galleries, the glass roof; how far to its walls, to the galleries' edges
const C = { asph: hex('#6a6a6c'), line: hex('#d8d4c8'), kerb: hex('#a5a29b'), walk: hex('#a39e95'), gran: hex('#b4b0a8'), dark: hex('#66676a'), band: hex('#7d7a75'), white: hex('#d6d5d0'), off: hex('#c6c4bd'), teak: hex('#a5744a'), oak: hex('#b98d5e'), trav: hex('#bdae96'), steel: hex('#aeb5b9'), sofa: ['#3f5f73', '#b5643f', '#6f7f5a', '#8a8f93', '#c79a3f'].map(v => hex(v)), warm: [1, .9, .74], cool: [.92, .97, 1] };
const WW = [.006, .49, .244, .49, .244, .01, .006, .01];
// one lit or dark office window of the kit's picture, its cell k
const cell = k => { const u = k % 4 / 4, v = (k >> 2) / 2; return [u + .006, v + .49, u + .244, v + .49, u + .244, v + .01, u + .006, v + .01]; };

/* ---------- 1: the street, the steps, the forest of columns ---------- */
function forecourt(P) {
  const { K, H, D } = P, r = P.r;
  P.floor(-.05, 11.4, -90, 90, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(5.5, 5.66, x, x + (x < 0 ? 58 : 56), .02, G.GRAIN, C.line);
  for (let i = -4; i <= 4; i++) P.floor(7.6, 10.8, i * .95 - .24, i * .95 + .24, .02, G.GRAIN, C.line);
  P.floor(11.4, 11.65, -90, 90, .1, G.GRAIN, C.kerb); K.box(-90, 90, 0, .1, P.z(11.5) - .1, P.z(11.4), G.GRAIN, C.kerb, 'F'); P.floor(11.65, 15, -90, 90, .1, G.WEAVE, C.walk); P.floor(11.3, 15, -4, 4, .03, G.GRAIN, C.band);
  // the lower court, bands of dark stone across it; the ramp in the middle of the steps
  const y = u => P.line(u)[1]; for (let u = 15; u < 31; u += 4) { P.floor(u, Math.min(31, u + 3.6), -4.05, 4.05, v => y(v) + .02, G.GRAIN, C.gran, 1); P.floor(u + 3.6, Math.min(31, u + 4), -4.05, 4.05, v => y(v) + .02, G.SETT, C.dark, 1); }
  for (const s of [-1, 1]) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; for (let u = 15; u < 26.8; u += 4) { P.floor(u, Math.min(26.8, u + 3.6), ...X(4.4, 58), .1, G.WEAVE, C.gran); P.floor(Math.min(26.7, u + 3.6), Math.min(26.8, u + 4), ...X(4.4, 58), .1, G.SETT, C.dark); }
    for (let i = 0; i < 8; i++) { const a = 26.8 + i * .42, h = .1 + (i + 1) * (Y - .1) / 8; const [x0, x1] = X(4.4, 58); K.box(x0, x1, h - (Y - .1) / 8, h, P.z(a + .5), P.z(a), G.GRAIN, i % 2 ? C.gran : mul(C.gran, .93), 'F'); P.floor(a, a + .42, x0, x1, h, G.GRAIN, i % 2 ? C.gran : mul(C.gran, .93), 60); P.floor(a, a + .05, x0, x1, h + .004, G.GRAIN, C.dark, 60); }
    P.floor(30.16, 37, ...X(4.05, 58), Y, G.GRAIN, C.gran);
    // the low wings of the ramp: their edges are for sliding along
    P.wall(15, 31, s * 4.0, u => y(u) - .1, u => y(u) + .42, s, W.STONE, HC.pale, H, 2); P.wall(15, 31, s * 4.4, 0, u => y(u) + .42, -s, W.STONE, HC.pale, H, 2); for (let u = 15; u < 31; u += 2) H.quad(...(q => q)([[X(4, 4.4)[0], y(u) + .42, P.z(u)], [X(4, 4.4)[1], y(u) + .42, P.z(u)], [X(4, 4.4)[1], y(u + 2) + .42, P.z(u + 2)], [X(4, 4.4)[0], y(u + 2) + .42, P.z(u + 2)]]), W.STONE, HC.white); H.quad([X(4, 4.4)[0], -.1, P.z(15)], [X(4, 4.4)[1], -.1, P.z(15)], [X(4, 4.4)[1], .42, P.z(15)], [X(4, 4.4)[0], .42, P.z(15)], W.STONE, HC.pale);
    P.hard(s * 4.3, 23, .2, 8, 0, 1, 'furn');
    // beds with trees on the lower court, handrails down the steps
    for (const [a, b, u0, u1] of [[7, 13, 16.5, 21.5], [17, 26, 17, 21], [31, 42, 16.5, 21.5]]) { bed(P, ...X(a, b), u0, u1, .1, .45, 'mix', { n: 26 }); tree(P, s * (a + b) / 2, (u0 + u1) / 2, .4, 1.05 + r() * .2, a > 15 ? 0 : 3); }
    for (const x of [8, 14, 22, 32]) { const p = [s * x, .1, P.z(26.5)], q = [s * x, Y, P.z(30.3)]; D.rod([p[0], p[1] + .9, p[2]], [q[0], q[1] + .9, q[2]], .025, W.PLAIN, C.steel, 5); for (const e of [p, q]) D.rod(e, [e[0], e[1] + .9, e[2]], .022, W.PLAIN, C.steel, 5); } }
  for (const x of [-5.2, 5.2, -10, 10, -15, 15]) { D.rod([x, .1, P.z(15.3)], [x, .95, P.z(15.3)], .07, W.PLAIN, HC.zinc, 8); D.disc(x, .95, P.z(15.3), .07, W.PLAIN, HC.white, 8); }
}
function pilotis(P) {
  const { H, D } = P, st = { cast: false }, dark = mat.floor('dark'), x0 = -46, x1 = 42;
  // polished ground under the house, a pale path through it, lamps let into its edges
  for (const [a, b, m] of [[x0, -4.6, dark], [-4.6, 4.6, mat.floor('pale')], [4.6, x1, dark]]) laid(P, m, 37, IN, a, b, Y + .01, m === dark ? [1.25, 1.25, 1.25] : [.92, .92, .9], 13);
  for (const s of [-1, 1]) for (let u = 38.5; u < IN - 2; u += 4.4) strip(P, s * 4.6 - .05, s * 4.6 + .05, Y + .012, Y + .02, u, u + 1.5, C.warm, 'T');
  // the ceiling: slats of teak, lines of light running in with the rider, the joints of the steel over them
  P.roof(36, IN + .4, x0, x1, SOF, W.SEAM, hex('#9c6a40'), 10); for (const x of [-38, -29, -20.6, -12.2, -6.4, -2.2, 2.2, 6.4, 12.2, 20.6, 29, 37]) for (let u = 37 + P.r() * 1.5; u < IN - 3; u += 10.2) strip(P, x - .07, x + .07, SOF - .05, SOF - .01, u, u + 8.6, C.warm, 'DFB');
  for (const u of [45, 54.5, 64, 73]) P.box(H, (x0 + x1) / 2, u, (x1 - x0) / 2, .14, SOF - .1, SOF, W.PLAIN, HC.black, 'FBD');
  H.box(x0 - .3, x1 + .3, SOF - .06, SOF + 1.1, P.z(36) - .3, P.z(36) + .15, W.PLAIN, C.white, 'FBDLR'); for (const s of [x0, x1]) P.wall(36, IN, s, SOF - .06, SOF + 1.1, s < 0 ? 1 : -1, W.PLAIN, C.white);
  strip(P, x0, x1, SOF + .02, SOF + .1, 35.8, 35.84, C.warm, 'F');
  // the forked columns: rows at the sides, two that stand in the way itself
  for (const [x, u, a, du] of [[-9.6, 43, 3.2, 2], [9.6, 43, 3.2, -2], [-9.6, 58, 3.2, -2], [9.6, 58, 3.2, 2], [-9.6, 71, 3.2, 1], [9.6, 71, 3.2, -1], [-21, 44, 4, 1], [21, 44, 4, -1], [-21, 60, 4, -2], [21, 60, 4, 2], [-33, 44, 4, 1], [33, 44, 4, -1], [-33, 60, 4, -1], [33, 60, 4, 1]]) vee(P, x, u, Y, SOF, a, du, HC.white, .46);
  for (const [x, u] of WAYCOL) { const z = P.z(u), f = Y + 3.5; H.rod([x, Y, z], [x, f + .25, z], .4, W.STUCCO, HC.white, 12, .34); for (const [a, d] of [[-3.3, -1.4], [3.3, 1.4], [1.5, -3], [-1.5, 3]]) H.rod([x, f, z], [x + a, SOF, P.z(u + d)], .27, W.STUCCO, HC.white, 9, .2); H.rod([x, Y - .02, z], [x, Y + .16, z], .62, W.PLAIN, HC.zinc, 14, .54); strip(P, x - .44, x + .44, Y + .16, Y + .2, u - .44, u + .44, C.warm, 'FBRL'); P.hard(x, u, .55, .45, Y, Y + 3, 'pole'); }
  // what stands under it: a glowing totem, benches, beds, someone waiting; the hall is seen lit behind its glass
  own(P, mat.screen(), st).box(-6.9, -5.7, Y + .3, Y + 3.1, P.z(52.2), P.z(51.9), 0, [1, 1, 1], 'FB'); P.box(H, -6.3, 52.05, .66, .13, Y, Y + 3.2, W.PLAIN, HC.black, 'RLT'); P.hard(-6.3, 52, .6, .15, Y, Y + 3.2);
  for (const [x, u, l] of [[6.6, 50, 3.4], [6.6, 65, 3], [-6.8, 63.5, 3.4], [-14, 50, 3]]) bench(P, x, u, l, Y); for (const [a, b, u0, u1] of [[12.5, 17.5, 46, 56], [-18, -13, 62, 69], [25, 30, 50, 62], [-30, -24, 48, 60]]) bed(P, a, b, u0, u1, Y, .4, 'grass', { n: 34, tall: .9 });
  // the front of the hall: tall panes with the hall behind them in the middle, stone and lit rooms to the sides
  front(P, IN, 1); for (const s of [-1, 1]) { const a = s > 0 ? S : x0, b = s > 0 ? x1 : -S, z = P.z(IN) + .02, n = 7, w = (b - a) / n; for (let i = 0; i < n; i++) { const p = a + i * w; H.quad([p, Y, z], [p + .8, Y, z], [p + .8, SOF, z], [p, SOF, z], W.STONE, C.trav); for (const [q0, q1] of [[Y + .2, Y + 3.9], [Y + 4.3, SOF - .2]]) { H.quad([p + .8, q0, z - .25], [p + w, q0, z - .25], [p + w, q1, z - .25], [p + .8, q1, z - .25], GLOW, mul(P.r() < .6 ? hex('#ffdca8') : hex('#dfe9ee'), .34 + P.r() * .3)); D.box(p + w * .55, p + w * .55 + .07, q0, q1, z - .2, z - .1, W.PLAIN, HC.steel, 'FRL'); } H.box(p + .8, p + w, Y + 3.9, Y + 4.3, z - .25, z, W.PLAIN, HC.steel, 'FTD'); } across(P, a, b, IN - .06, Y + .2, SOF - .2); }
  tower(P, x0, x1, 36, 75, 42, 'navy', { y: SOF + .5, rich: true });
}
export const WAYCOL = [[-1.7, 46], [1.7, 64.5]];   // the two columns that stand in the riders' way
// a glazed end of the hall at u, its doors in the middle. s: 1 seen from outside coming in, -1 going out
function front(P, u, s) {
  const { H, D } = P, z = P.z(u), c = HC.steel, top = s > 0 ? SOF : TOP, dw = 3.75, dh = Y + 3.3;
  for (let i = 0; i <= 10; i++) { const x = -S + i * 2.6; if (Math.abs(x) < dw - .2) { H.box(x - .05, x + .05, dh + .5, top, z - .12, z + .12, W.PLAIN, c, 'FBRL'); continue; } H.box(x - .05, x + .05, Y, top, z - .12, z + .12, W.PLAIN, c, 'FBRL'); }
  for (const y of [dh + .5, L1, Y + 6.8, ...(s > 0 ? [] : [L2, Y + 11.4])]) if (y < top) H.box(-S, S, y - .05, y + .05, z - .1, z + .1, W.PLAIN, c, 'FBTD');
  across(P, -S, -dw - .3, u, Y, top); across(P, dw + .3, S, u, Y, top); across(P, -dw - .3, dw + .3, u, dh + .5, top);
  // the portal: a deep frame of steel with light along its inner edge
  for (const e of [-1, 1]) { P.box(H, e * (dw + .16), u, .16, .8, Y, dh + .5, W.PLAIN, HC.white, 'FBRL'); P.hard(e * (dw + .2), u, .2, .8, Y, Y + 3.2, 'pole'); for (const q of [-.79, .75]) strip(P, e * dw - .03, e * dw + .03, Y + .1, dh, u + q, u + q + .04, C.warm, 'FBRL'); }
  P.box(H, 0, u, dw, .8, dh, dh + .5, W.PLAIN, HC.white, 'FBTD'); strip(P, -dw, dw, dh - .04, dh + .02, u - .82, u - .78, C.warm, 'FBD'); strip(P, -dw, dw, dh - .04, dh + .02, u + .78, u + .82, C.warm, 'FBD');
  doors(P, u + .3, dw * 2 - .1, Y, 3.2);
}

/* ---------- 2: the hall ---------- */
// the glass roof from a to b: white ribs every few metres, thin bars between them, the solid rim over the galleries
function glassRoof(P, a, b, x0 = -E, x1 = E) {
  const { H } = P; for (let u = a + 1.4; u < b; u += 4.4) { P.box(H, (x0 + x1) / 2, u, (x1 - x0) / 2, .11, TOP - .1, TOP + .62, W.PLAIN, HC.white, 'FBD'); for (const s of [-1, 1]) H.rod([s * 3.4, TOP - .1, P.z(u)], [s * E, TOP - 2.2, P.z(u)], .07, W.PLAIN, HC.white, 5); }
  for (let x = x0 + 2.4; x < x1; x += 2.4) P.wall(a, b, x, TOP + .3, TOP + .44, 1, W.PLAIN, C.off), P.wall(a, b, x, TOP + .3, TOP + .44, -1, W.PLAIN, C.off);
}
// a gallery on one side: its slab, the light in its edge, glass, the offices behind
function gallery(P, s, a, b, y, back = 1) {
  const { H, D } = P, X = (p, q) => s > 0 ? [p, q] : [-q, -p], r = P.r;
  P.roof(a, b, ...X(E, S), y, W.PLAIN, C.white); P.wall(a, b, s * E, y, y + .5, s, W.PLAIN, HC.white); P.floor(a, b, ...X(E, S), y + .5, G.GRAIN, C.gran); strip(P, s * E - .02, s * E + .02, y - .03, y + .05, a, b, C.warm, 'RLD');
  for (let u = a + 1.6; u < b - .5; u += 2.4) strip(P, s * 11.2 - .13, s * 11.2 + .13, y - .015, y - .005, u, u + .26, C.warm, 'D', true);
  guard(P, a, b, s * E, y + .5, 1.1, { len: 2.4, bare: 1 });
  if (back) for (let u = a; u < b - .4; u += 2.7) { const v = Math.min(b, u + 2.7), z0 = P.z(u + .12), z1 = P.z(v), x = s * (S - .02), q = (l, c, uv, y0, y1) => s > 0 ? H.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], l, c, uv) : H.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], l, c, uv); const k = r();
      if (k < .5) q(PANE, [1, 1, 1], cell(Math.floor(r() * 8)), y + .5, y + 3.7); else q(GLOW, mul(k < .8 ? hex('#ffe2b4') : hex('#dce8ee'), .5 + r() * .5), null, y + .5, y + 3.7); D.box(...X(S - .1, S - .02), y + .5, y + 3.7, z0 - .02, z0 + .12, W.PLAIN, HC.steel, 'FBRL'); D.box(...X(S - .1, S - .02), y + 1.5, y + 1.56, z1, z0, W.PLAIN, HC.steel, 'TDRL'); }
}
// round white columns that carry the galleries and the roof
const pillar = (P, x, u, y1 = TOP) => { P.H.rod([x, Y, P.z(u)], [x, y1, P.z(u)], .3, W.STUCCO, HC.white, 12); P.D.rod([x, Y, P.z(u)], [x, Y + .14, P.z(u)], .36, W.PLAIN, C.steel, 12); };
// a sofa along the way with its back to it, and one across: x its back, u its middle
function sofa(P, x, u, l, s, c) { const { D } = P, X = (a, b) => s > 0 ? [x + a, x + b] : [x - b, x - a], z0 = P.z(u + l / 2), z1 = P.z(u - l / 2); D.box(...X(0, .22), Y + .1, Y + .8, z0, z1, W.STUCCO, c, 'FBRLT'); D.box(...X(.22, .95), Y + .14, Y + .44, z0, z1, W.STUCCO, mul(c, 1.12), 'FBRLT'); for (const z of [z0, z1 - .18]) D.box(...X(.2, .95), Y + .14, Y + .62, z, z + .18, W.STUCCO, mul(c, .92), 'FBRLT'); D.box(...X(.1, .85), Y, Y + .1, z0 + .1, z1 - .1, W.PLAIN, HC.black, 'FBRL'); P.hard(x + s * .5, u, .5, l / 2, Y, Y + .8); }
// a low round table; a tree in a pot
const tableR = (P, x, u, h = .4, r = .45) => { P.D.rod([x, Y, P.z(u)], [x, Y + h, P.z(u)], .05, W.PLAIN, HC.black, 6); P.D.disc(x, Y + h + .02, P.z(u), r, W.WOOD, C.oak, 14); P.D.rod([x, Y + h - .02, P.z(u)], [x, Y + h + .02, P.z(u)], r, W.PLAIN, mul(C.oak, .7), 14); };
function indoorTree(P, x, u, h = 4.4) { const { D, H, L } = P, z = P.z(u), r = P.r; H.rod([x, Y, z], [x, Y + .62, z], .52, W.CONC, C.off, 14, .66); D.disc(x, Y + .58, z, .6, W.PLAIN, hex('#43362a'), 14); for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(), q = .25 + r() * .3, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; H.rod([x, Y + .5, z], [X, Y + h * (.62 + r() * .2), Z], .05, W.WOOD, HC.woodDark, 5, .03); } for (let k = 0; k < 5; k++) { const a = k * 1.3 + r(), q = k ? .75 : 0; L.dome(x + Math.cos(a) * q, Y + h * (.72 + r() * .26), z + Math.sin(a) * q, .95, .75, .95, 26, 7, .85, r, { seg: 6, ring: 2, base: -.8, free: 1, tint: [.95, 1.1, .85] }); } P.hard(x, u, .55, .55, Y, Y + 1); }
// three lines of light over the way, hung on wires, round the corner with it
function lines(P, a, b) { for (const [x, y] of [[-2.1, Y + 5.6], [0, Y + 6.3], [2.1, Y + 5.6]]) for (let u = a; u < b; u += P.max) { const v = Math.min(b, u + P.max); strip(P, x - .06, x + .06, y, y + .09, u, v, C.cool, 'RLD'); } for (let u = a + 1; u < b; u += 5.2) for (const x of [-2.1, 0, 2.1]) P.D.rod([x, Y + 6, P.z(u)], [x, TOP, P.z(u)], .008, W.PLAIN, HC.zinc, 3); }

function hall(P) {
  const { H, D, K } = P, r = P.r, a = IN, b = 105, pale = mat.floor('pale'), dark = mat.floor('dark');
  for (const [p, q, m] of [[-S, -3.95, pale], [-3.95, -3.6, dark], [-3.6, 3.6, pale], [3.6, 3.95, dark], [3.95, S, pale]]) laid(P, m, a, b, p, q, Y + .01, [1, 1, 1], 10);
  for (const s of [-1, 1]) { gallery(P, s, a, b, L1); gallery(P, s, a, b, L2); for (const u of [81.5, 91, 100.5]) pillar(P, s * 9.1, u); P.roof(a, b, s > 0 ? E : -S, s > 0 ? S : -E, TOP, W.PLAIN, HC.white); }
  glassRoof(P, a, b);
  // over the doors: a bridge from gallery to gallery, teak below, lamps in it
  P.roof(IN + .8, 81, -E, E, L1, W.SEAM, C.teak); P.floor(IN + .8, 81, -E, E, L1 + .5, G.GRAIN, C.gran); for (const [u, k] of [[IN + .8, 'F'], [81, 'B']]) P.box(H, 0, u, E, .02, L1 - .02, L1 + .5, W.PLAIN, HC.white, k); guardX(P, -E, E, 81, L1 + .5); for (const x of [-7, -4.6, -2.3, 0, 2.3, 4.6, 7]) strip(P, x - .5, x + .5, L1 - .03, L1 - .01, 78.7, 79, C.warm, 'D');
  // right: a wall of teak slats, the desk before it, the word for it over their heads
  P.wall(a, b, S - .05, Y, L1, 1, W.SEAM, C.teak); P.wall(a, b, S - .02, Y, Y + .2, 1, W.PLAIN, HC.black); { const f = P.frame(1, S - .12, 88); sign(P, f, 0, -1.7, 1.7, Y + 2.7, Y + 3.55, .02); strip(P, S - .5, S - .42, L1 - .1, L1 - .04, 82, 95, C.warm, 'LD'); }
  P.box(H, 7.6, 88, .45, 4.6, Y, Y + 1.02, W.STUCCO, HC.white, 'FBRL'); P.box(H, 7.5, 88, .62, 4.75, Y + 1.02, Y + 1.1, W.PLAIN, hex('#e4e2dc'), 'FBRLTD'); strip(P, 7.08, 7.13, Y + .92, Y + .99, 83.4, 92.6, C.warm, 'L'); strip(P, 7.12, 7.16, Y + .03, Y + .1, 83.4, 92.6, C.warm, 'L');
  for (const u of [85.6, 90.2]) { P.box(D, 7.75, u, .03, .3, Y + 1.2, Y + 1.56, W.PLAIN, HC.black, 'FBRLT'); P.box(D, 7.8, u, .06, .06, Y + 1.1, Y + 1.22, W.PLAIN, HC.black, 'FBRL'); } { const z = P.z(92); D.rod([7.6, Y + 1.1, z], [7.6, Y + 1.4, z], .1, W.PLAIN, hex('#3a5a62'), 8, .13); P.L.dome(7.6, Y + 1.72, z, .3, .34, .3, 14, 3, .34, r, { seg: 5, ring: 2, base: -.6, free: 1 }); }
  // left: pale stone, two lit niches, sofas on a rug under hanging lamps
  P.wall(a, b, -S + .05, Y, L1, -1, W.STONE, C.trav); for (const u of [84, 93.5]) { P.box(H, -S + .12, u, .06, 1.7, Y + .8, Y + 3.5, GLOW, hex('#ffd49a'), 'R'); for (const [y, w] of [[1.5, .9], [2.5, .6]]) { P.box(D, -S + .3, u, .16, 1.6, Y + y, Y + y + .04, W.WOOD, C.oak, 'FBRTD'); for (let i = 0; i < 6; i++) { const v = u - 1.3 + i * .5 + r() * .2, h = .25 + r() * .35; P.box(D, -S + .3, v, .09, .05 + r() * .1, Y + y + .04, Y + y + .04 + h, W.PLAIN, mul(C.sofa[Math.floor(r() * 5)], .8 + r() * .5), 'FBRT'); } } }
  P.floor(82, 93, -8.4, -4.9, Y + .016, G.WEAVE, hex('#6b5f58')); sofa(P, -4.25, 86.5, 5.4, -1, C.sofa[0]); sofa(P, -8.2, 86.5, 4, 1, C.sofa[1]); tableR(P, -6.4, 85.4); tableR(P, -6.3, 87.8, .5, .36); indoorTree(P, -7.4, 92.4, 5); indoorTree(P, 5.6, 80.4, 4.2);
  for (const [x, u, y, q] of [[-6.4, 84.6, 5.9, .62], [-7.3, 86.8, 4.7, .42], [-5.6, 88, 7, .5], [-6.6, 90, 5.2, .46]]) { D.rod([x, Y + y + .3, P.z(u)], [x, TOP, P.z(u)], .009, W.PLAIN, HC.black, 3); D.rod([x, Y + y, P.z(u)], [x, Y + y + .3, P.z(u)], q, W.PLAIN, hex('#c9a86a'), 14, q * .3); own(P, mat.bright(), { cast: false, recv: false }).disc(x, Y + y + .02, P.z(u), q * .9, 0, C.warm, 14); { const k = own(P, mat.bright(), { cast: false, recv: false }), n = 14, z = P.z(u), yy = Y + y; for (let i = 0; i < n; i++) { const t = i / n * 6.283, e = (i + 1) / n * 6.283; k.quad([x, yy, z], [x + Math.cos(t) * q * .92, yy, z + Math.sin(t) * q * .92], [x + Math.cos(e) * q * .92, yy, z + Math.sin(e) * q * .92], [x, yy, z], 0, C.warm); } } }
  // the entry gates: four posts of glass and steel, arrows of light on them, a frame of light over all
  for (const x of GATES) { P.box(H, x, 97, .13, .85, Y, Y + .96, W.PLAIN, hex('#d9dcdd'), 'FBRL'); P.box(H, x, 97, .15, .87, Y + .96, Y + 1.02, W.PLAIN, HC.black, 'FBRLTD'); strip(P, x - .07, x + .07, Y + .7, Y + .82, 96.13, 96.15, [.25, 1, .45], 'F'); strip(P, x - .05, x + .05, Y + 1.021, Y + 1.03, 96.4, 97.4, [.25, 1, .45], 'T'); P.hard(x, 97, .15, .86, Y, Y + 1.02, 'pole'); }
  for (const s of [-1, 1]) { P.box(H, s * 3.62, 97, .1, .14, Y, Y + 3.5, W.PLAIN, HC.steel, 'FBRL'); for (let x = 3.9; x < 9; x += 1.7) { across(P, ...(s > 0 ? [x, x + 1.6] : [-x - 1.6, -x]), 97, Y + .08, Y + 1.25); P.box(D, s * (x - .05), 97, .03, .03, Y, Y + 1.28, W.PLAIN, C.steel, 'FBRLT'); } } P.box(H, 0, 97, 3.72, .14, Y + 3.5, Y + 3.8, W.PLAIN, HC.steel, 'FBTD'); strip(P, -3.5, 3.5, Y + 3.47, Y + 3.5, 96.95, 97.05, C.cool, 'DFB');
  lines(P, 99, b);
}
export const GATES = [-3.45, -1.15, 1.15, 3.45];

// the corner: lifts in a wall of stone on the inside, the wall of colour round the outside, three lines of light overhead
function corner(P) {
  const { H, D } = P, a = 105, b = 147, X = -4.9, SC = 9.2, r = P.r; laid(P, mat.floor('pale'), a, b, X, -3.6, Y + .01); laid(P, mat.floor('dark'), a, b, -3.6, -3.35, Y + .01); laid(P, mat.floor('pale'), a, b, -3.35, 3.35, Y + .01); laid(P, mat.floor('dark'), a, b, 3.35, 3.6, Y + .01); laid(P, mat.floor('pale'), a, b, 3.6, S, Y + .01);
  P.wall(a, b, X, Y, TOP, -1, W.STONE, C.trav); P.wall(a, b, X + .03, Y, Y + .22, -1, W.PLAIN, HC.black); for (const [u, k] of [[a, 1], [b, -1]]) { const z = P.z(u); k > 0 ? H.quad([-S, Y, z], [X, Y, z], [X, TOP, z], [-S, TOP, z], W.STONE, C.trav) : H.quad([X, Y, z], [-S, Y, z], [-S, TOP, z], [X, TOP, z], W.STONE, C.trav); }
  { const x0 = -11.9, x1 = -6, y0 = Y + .7, y1 = Y + 10.4, z = P.z(a), L = P.L, q = [[2.6, 3, 1.7], [3.4, 3.5, 1.8], [2.2, 3.1, 2.1], [3.6, 3.2, 1.5]]; H.box(x0 - .12, x1 + .12, y0 - .12, y1 + .12, z, z + .16, W.PLAIN, HC.bronze, 'FRLTD'); H.quad([x0, y0, z + .17], [x1, y0, z + .17], [x1, y1, z + .17], [x0, y1, z + .17], W.PLAIN, hex('#3d5230'));
    for (let i = 0; i < 24; i++) { const c = i % 4, k = Math.floor(i / 4), t = q[Math.floor(r() * 4)]; L.dome(x0 + .75 + c * 1.47 + (r() - .5) * .5, y0 + .8 + k * 1.6 + (r() - .5) * .5, z + .2, .95, 1.05, .22 + r() * .2, 12, [1, 6, 7, 1][Math.floor(r() * 4)], .5, r, { seg: 5, ring: 2, base: -.95, tint: t }); } strip(P, x0, x1, y0 - .24, y0 - .18, a - .3, a - .24, C.warm, 'FTB'); }
  for (const y of [L1 + .2, L2 + .2]) P.wall(a, b, X + .05, y, y + .12, -1, W.PLAIN, HC.bronze); for (let u = a + 2; u < b; u += 6.9) strip(P, X + .01, X + .05, Y + .5, TOP - 1, u, u + .07, C.warm, 'R');
  for (const u of [111, 117.9, 124.8, 131.7]) { P.box(H, X + .06, u, .08, 1.02, Y, Y + 2.62, W.PLAIN, HC.bronze, 'FBRT'); own(P, mat.steel()).box(X + .1, X + .15, Y + .02, Y + 2.45, P.z(u + .82), P.z(u - .82), 0, hex('#c9c3b8'), 'R'); P.box(D, X + .155, u, .004, .008, Y + .02, Y + 2.45, W.PLAIN, HC.black, 'R'); strip(P, X + .15, X + .17, Y + 2.5, Y + 2.58, u - .2, u + .2, r() < .5 ? [1, .5, .2] : [.4, 1, .6], 'R'); P.box(D, X + .08, u + 1.35, .03, .06, Y + 1, Y + 1.25, W.PLAIN, C.steel, 'FBRT'); }
  // the screen, its black frame, the bench under it, the gallery over it
  P.wall(a, b, SC + .1, Y, TOP, 1, W.PLAIN, HC.black); P.wall(a + 1.5, b - 1.5, SC, Y + 1.0, Y + 8.4, 1, 0, [1, 1, 1], own(P, mat.screen(), { cast: false })); P.wall(a, b, SC - .06, Y + .86, Y + 1, 1, W.PLAIN, HC.bronze); P.wall(a, b, SC - .06, Y + 8.4, Y + 8.6, 1, W.PLAIN, HC.bronze); strip(P, SC - .1, SC - .04, Y + 8.6, Y + 8.66, a, b, C.warm, 'L');
  for (let u = a + 2; u < b - 3; u += 7.2) { P.box(H, SC - .8, u + 2.4, .32, 2.3, Y + .02, Y + .42, W.STUCCO, C.sofa[Math.floor(r() * 5)], 'FBRLT'); }
  P.roof(a, b, SC, S, TOP, W.PLAIN, HC.white); gallery(P, 1, a, b, L2, 0); glassRoof(P, a, b, X, E); lines(P, a, b);
  for (const [u, x] of [[108, 6.6], [143, 6.8], [126, 7.2]]) indoorTree(P, x, u, 4.6);
}

// the back of the hall: the coffee bar on the left, wide wooden steps on the right, rings of light overhead, a bridge, the way out
function lounge(P) {
  const { H, D } = P, r = P.r, a = 147, b = OUT; laid(P, mat.floor('pale'), a, b, -S, -4, Y + .01, [1, 1, 1], 10); laid(P, mat.floor('dark'), a, b, -4, 4, Y + .01, [1.5, 1.42, 1.3], 10); laid(P, mat.floor('pale'), a, b, 4, S, Y + .01, [1, 1, 1], 10);
  glassRoof(P, a, b); for (const s of [-1, 1]) { P.roof(a, b, s > 0 ? E : -S, s > 0 ? S : -E, TOP, W.PLAIN, HC.white); gallery(P, s, a, b, L2); for (const u of [151, 161, 173, 184.5, 193]) if (s < 0 || u < 152 || u > 174) pillar(P, s * 9.1, u); }
  gallery(P, -1, a, b, L1); gallery(P, 1, 174, b, L1);
  // the bar: teak and black stone, shelves of cups lit from behind, the board over it
  P.wall(a, b, -S + .05, Y, L1, -1, W.BRICK, hex('#8a7a68')); { const u0 = 154, u1 = 170, m = (u0 + u1) / 2, h = (u1 - u0) / 2; P.box(H, -S + .2, m, .1, h, Y + 1, Y + 3.7, GLOW, hex('#ffc987'), 'R'); for (const y of [1.6, 2.2, 2.8]) { P.box(D, -S + .5, m, .18, h, Y + y, Y + y + .04, W.WOOD, C.oak, 'FBRTD'); for (let u = u0 + .4; u < u1; u += .34 + r() * .3) { const q = .1 + r() * .2; P.box(D, -S + .5, u, .06, .06 + r() * .05, Y + y + .04, Y + y + .04 + q, W.PLAIN, mul([hex('#d9d4c8'), hex('#8c5a3a'), hex('#3a4a44'), hex('#c9a24a')][Math.floor(r() * 4)], .8 + r() * .3), 'FBRT'); } }
    P.box(H, -9.7, m, .4, h, Y, Y + 1.05, W.SEAM, C.teak, 'FBRL'); P.box(H, -9.6, m, .56, h + .1, Y + 1.05, Y + 1.12, W.PLAIN, HC.black, 'FBRLTD'); strip(P, -9.28, -9.24, Y + .98, Y + 1.03, u0, u1, C.warm, 'R'); for (const u of [156.5, 160]) { P.box(D, -9.8, u, .28, .45, Y + 1.12, Y + 1.62, W.PLAIN, hex('#b9bcbd'), 'FBRLT'); P.box(D, -9.5, u, .04, .3, Y + 1.2, Y + 1.3, W.PLAIN, HC.black, 'FBRLT'); } P.box(D, -9.7, 165, .3, 1.3, Y + 1.12, Y + 1.5, PANE, [.9, .9, .9], 'FBRLT');
    P.box(H, -9.7, m, .5, h, Y + 3.5, Y + 4.4, W.PLAIN, HC.black, 'FBRLD'); sign(P, P.frame(-1, -9.18, 160), 1, -1.7, 1.7, Y + 3.52, Y + 4.38, .02); for (let u = u0 + 1; u < u1; u += 1.9) { D.rod([-9.1, Y + 2.5, P.z(u)], [-9.1, Y + 3.5, P.z(u)], .01, W.PLAIN, HC.black, 3); D.rod([-9.1, Y + 2.3, P.z(u)], [-9.1, Y + 2.52, P.z(u)], .17, W.PLAIN, HC.black, 8, .05); strip(P, -9.2, -9, Y + 2.27, Y + 2.3, u - .1, u + .1, C.warm, 'DR', true); D.rod([-8.4, Y, P.z(u)], [-8.4, Y + .7, P.z(u)], .03, W.PLAIN, HC.black, 5); D.disc(-8.4, Y + .72, P.z(u), .2, W.WOOD, C.oak, 9); } }
  for (const [x, u] of [[-6.4, 153.6], [-6.8, 160.5], [-6.2, 175.5], [-6.9, 181]]) { tableR(P, x, u, .72, .42); for (const e of [-.8, .8]) { P.box(D, x, u + e, .2, .2, Y + .42, Y + .46, W.PLAIN, C.sofa[(u | 0) % 5]); P.box(D, x, u + e * 1.24, .2, .02, Y + .46, Y + .86, W.PLAIN, C.sofa[(u | 0) % 5], 'FBRLT'); P.box(D, x, u + e, .16, .16, Y, Y + .42, W.PLAIN, HC.black, 'FBRL'); } }
  // a long bed of green by the way, its stone edge is for sliding along
  P.box(H, -4.4, 168, .45, 7, Y, Y + .62, W.STONE, HC.white, 'FBRL'); for (const e of [-4.8, -4.02]) P.box(H, e, 168, .06, 7, Y + .62, Y + .66, W.STONE, HC.white, 'FBRLT'); P.box(H, -4.4, 168, .4, 6.9, Y + .5, Y + .6, W.PLAIN, hex('#3c2f23'), 'T'); for (let u = 161.6; u < 174.8; u += .62) P.L.tuft(-4.4 + (r() - .5) * .3, Y + .58, P.z(u), .75, .6 + r() * .7, r() < .6 ? 7 : 4, [.85, 1.05, .8], r, .15); P.hard(-4.4, 168, .45, 7, Y, Y + .66);
  // the wide steps of oak up to the gallery: people sit about on them; light under each edge
  { const u0 = 152.5, u1 = 173, x0 = 5.6, n = 9, w = 7.4 / n, h = (L1 + .5 - Y) / n; for (let i = 0; i < n; i++) { const x = x0 + i * w, y = Y + (i + 1) * h; P.wall(u0, u1, x, y - h, y, 1, W.WOOD, mul(C.oak, .95)); P.floor(u0, u1, x, x + w, y, G.PLANK, mul(C.oak, 1.05), 20); strip(P, x - .015, x + .005, y - .05, y - .02, u0, u1, C.warm, 'L', i > 4); const z = P.z(u0) + .005; H.quad([x, Y, z], [x + w, Y, z], [x + w, y, z], [x, y, z], W.WOOD, C.teak); }
    for (const q of [157, 165.5]) for (let i = 0; i < n * 2; i++) { const x = x0 + i * w / 2, y = Y + (i + 1) * h / 2; P.box(D, x + w / 4, q, w / 4, .8, y - h / 2, y, W.WOOD, C.teak, 'FBLT'); } for (let k = 0; k < 14; k++) { const i = Math.floor(r() * (n - 1)), u = u0 + 1 + r() * (u1 - u0 - 2), y = Y + (i + 1) * h; P.box(D, x0 + i * w + .5, u, .22, .24, y, y + .1, W.STUCCO, mul(C.sofa[Math.floor(r() * 5)], .9 + r() * .3)); } }
  // rings of light hung aslant over the way, one after another
  const ring = (x, y, u, R, tx, tz) => { const k = own(P, mat.bright(), { cast: false, recv: false }), n = 30, at = i => { const t = i / n * 6.2832, c = Math.cos(t) * R, s = Math.sin(t) * R; return [x + c, y + c * tx + s * tz, P.z(u) + s]; }; for (let i = 0; i < n; i++) k.rod(at(i), at(i + 1), .055, 0, C.warm, 5); for (const i of [0, 10, 20]) D.rod(at(i), [at(i)[0], TOP, at(i)[2]], .008, W.PLAIN, HC.black, 3); };
  ring(0, Y + 6.4, 153, 2.6, .16, .1); ring(.6, Y + 8.6, 160, 3.6, -.12, .14); ring(-.8, Y + 6.8, 167, 2.1, .1, -.16); ring(.2, Y + 8.2, 174, 3.1, .14, .1);
  // a bridge over it: teak below, glass beside, somebody on it
  P.roof(180, 183.4, -E, E, L1, W.SEAM, C.teak, 9); P.floor(180, 183.4, -E, E, L1 + .5, G.GRAIN, C.gran); for (const [u, k] of [[180, 'F'], [183.4, 'B']]) { P.box(H, 0, u, E, .02, L1 - .02, L1 + .5, W.PLAIN, HC.white, k); guardX(P, -E, E, u, L1 + .5); } for (const x of [-6, -3, 0, 3, 6]) strip(P, x - .6, x + .6, L1 - .03, L1 - .01, 181.6, 181.8, C.warm, 'D'); strip(P, -E, E, L1 - .02, L1 + .04, 179.95, 179.99, C.warm, 'F');
  P.wall(174, b, S - .05, Y, L1, 1, W.STONE, C.trav); P.wall(a, 152.5, S - .05, Y, TOP, 1, W.STONE, C.trav); P.wall(152.5, 174, S - .05, L1, L2, 1, W.SEAM, C.teak); sofa(P, 4.5, 179, 4.6, 1, C.sofa[4]); sofa(P, 8.6, 179, 3.6, -1, C.sofa[2]); tableR(P, 6.7, 179); indoorTree(P, 5.8, 190, 5); indoorTree(P, -5.9, 189.5, 5.4); indoorTree(P, 5.4, 149.6, 4.8);
  sign(P, P.frame(0, 0, OUT - .9), 7, -.95, .95, Y + 3.32, Y + 3.78, .02); front(P, OUT, -1);
}

/* ---------- 3: the court behind ---------- */
function court(P) {
  const { K, H, D } = P, r = P.r, a = OUT + .8, b = 246; P.floor(a, b, -4.2, 4.2, Y + .01, G.GRAIN, hex('#4f5357')); for (let u = a + 1.2; u < b; u += 5.6) P.floor(u, u + .5, -4.2, 4.2, Y + .014, G.SETT, C.dark);
  for (const s of [-1, 1]) { const X = (p, q) => s > 0 ? [p, q] : [-q, -p]; P.floor(a, b, ...X(4.2, 13.2), Y, G.WEAVE, hex('#716d66')); for (let u = a + 2; u < b; u += 4.2) strip(P, s * 4.2 - .04, s * 4.2 + .04, Y + .014, Y + .02, u, u + 1.1, C.warm, 'T'); }
  // basins of still water, their rims are for sliding along
  for (const [s, u0, u1, x1] of BASIN) { const X = (p, q) => s > 0 ? [p, q] : [-q, -p], q = own(P, mat.pool(), { cast: false }), z0 = P.z(u1), z1 = P.z(u0); q.quad([X(4.7, x1)[0], Y + .3, z1], [X(4.7, x1)[1], Y + .3, z1], [X(4.7, x1)[1], Y + .3, z0], [X(4.7, x1)[0], Y + .3, z0], 0, [1, 1, 1]);
    for (const [p, e, v0, v1] of [[4.35, 4.75, u0, u1], [x1 - .05, x1 + .3, u0, u1], [4.35, x1 + .3, u0 - .35, u0], [4.35, x1 + .3, u1, u1 + .35]]) H.box(...X(p, e), Y, Y + .42, P.z(v1), P.z(v0), W.STONE, C.dark, 'FBRLT'); P.hard(s * 4.55, (u0 + u1) / 2, .2, (u1 - u0) / 2 + .3, Y, Y + .42);
    for (let i = 0; i < 9; i++) { const u = u0 + 1 + r() * (u1 - u0 - 2), x = s * (5.6 + r() * (x1 - 6.4)); P.L.tuft(x, Y + .28, P.z(u), .5, .9 + r() * .6, r() < .6 ? 4 : 5, [.95, 1.05, .8], r, 1); } }
  // trees in a grid of square openings, benches between them
  for (const [x, u] of [[-10.8, 203], [10.8, 201.5], [7.4, 205], [-10.9, 236], [-7.6, 241.5], [10.6, 243], [7.2, 246.5], [11, 226]]) { P.floor(u - .8, u + .8, x - .8, x + .8, Y + .012, G.PEB, hex('#6d6456')); tree(P, x, u, Y - .05, .95 + r() * .15, 3 + (x > 0 ? 1 : 0)); }
  for (const [x, u] of [[-7, 203.5], [6.2, 209], [-6.8, 246], [9.4, 232]]) bench(P, x, u, 2.8, Y);
  // the sculpture: two rings of polished steel let into the ground, one leaning on the other; the way goes through both
  hoop(P, 0, 224, 5.1, Y + 2.1, .4, 0); hoop(P, .3, 226.4, 4.95, Y + 2.3, .26, .2); for (const s of [-1, 1]) P.hard(s * 4.75, 225, .4, 1.6, Y, Y + 4, 'pole');
  // mirror houses close both sides
  tower(P, 13.4, 46, 199, 262, 44, 'sky', { rich: !P.mob, ends: false }); tower(P, -50, -13.4, 199, 232, 36, 'teal', { ends: false }); tower(P, -46, -14.6, 236, 271, 52, 'navy', { rich: !P.mob });
  P.floor(199, 271, -15, -13.2, Y - .02, G.WEAVE, C.gran);
  // the back of the hall over the doors, seen when looking round: and the roof edge
  H.box(-S - .4, S + .4, TOP + .2, TOP + 1.1, P.z(OUT) - .5, P.z(OUT) + .5, W.PLAIN, C.white, 'FBTD');
  // down again: the ramp, the steps beside it, the street's own pavement
  const y = u => P.line(u)[1]; P.floor(b, len + .05, -4.1, 4.1, u => y(u) + .015, G.GRAIN, hex('#68665f'), 1.5); for (const s of [-1, 1]) { const X = (p, q) => s > 0 ? [p, q] : [-q, -p], [x0, x1] = X(4.1, 13.2); for (let i = 0; i < 8; i++) { const u = 250 + i * .45, h = Y - (i + 1) * Y / 8; P.floor(u, u + .45, x0, x1, h + .01, G.GRAIN, i % 2 ? C.gran : mul(C.gran, .92), 9); P.floor(u, u + .05, x0, x1, h + .014, G.GRAIN, C.dark, 9); K.box(x0, x1, h, h + Y / 8, P.z(u) - .01, P.z(u), G.GRAIN, C.gran, 'B'); } P.floor(b, 250, x0, x1, Y, G.WEAVE, C.gran); P.floor(253.6, len + .05, x0, s > 0 ? 40 : x1, .02, G.WEAVE, C.gran); if (s < 0) P.floor(253.6, len + .05, -40, x0, .02, G.WEAVE, C.gran);
    P.wall(b, 264, s * 4.1, 0, u => Math.max(0, y(u)) + .36, s, W.STONE, HC.pale, H, 1.5); P.wall(b, 264, s * 4.4, 0, u => Math.max(0, y(u)) + .36, -s, W.STONE, HC.pale, H, 1.5); for (let u = b; u < 264; u += 1.5) H.quad([X(4.1, 4.4)[0], y(u) + .36, P.z(u)], [X(4.1, 4.4)[1], y(u) + .36, P.z(u)], [X(4.1, 4.4)[1], y(u + 1.5) + .36, P.z(u + 1.5)], [X(4.1, 4.4)[0], y(u + 1.5) + .36, P.z(u + 1.5)], W.STONE, HC.white); P.hard(s * 4.3, 255, .18, 9, 0, 1.4); bed(P, ...X(7, 12), 262, 272, .02, .5, 'grass', { n: 30, tall: 1 }); tree(P, s * 9.5, 267, .4, 1.1, s > 0 ? 0 : 1); }
}
export const BASIN = [[-1, 206, 232, 9.8], [1, 213, 239.5, 8.6]];   // side, from, to, its outer edge
// a hoop of polished steel standing across the way
function hoop(P, x, u, R, y, t, lean) { const k = own(P, mat.chrome()), n = 44, m = 9, c = hex('#dfe5e8'); for (let i = 0; i < n; i++) { const A = i / n * 6.2832, B = (i + 1) / n * 6.2832, yy = y + Math.sin((A + B) / 2) * R; if (yy < Y - .8) continue; const at = (a, q) => { const w = t * (.72 + .28 * Math.cos(a * 2 + 1)), rr = R + Math.cos(q) * w, X = x + Math.cos(a) * rr, h = Math.sin(a) * rr; return [X, y + h, P.z(u) - Math.sin(q) * w * 1.3 - h * lean]; }; for (let j = 0; j < m; j++) { const q0 = j / m * 6.2832, q1 = (j + 1) / m * 6.2832, v = [[A, q0], [B, q0], [B, q1], [A, q1]], p = v.map(e => at(...e)), nn = v.map(([a, q]) => [Math.cos(a) * Math.cos(q), Math.sin(a) * Math.cos(q), -Math.sin(q)]), b = k.p.length / 3; p.forEach((e, z) => k.vert(...e, ...nn[z], c, 0, 0, 0)); k.i.push(b, b + 2, b + 1, b, b + 3, b + 2); } } }

export const pieces = [
  [0, IN, P => { forecourt(P); pilotis(P); tower(P, 60, 104, 14, 64, 50, 'teal', { door: -1 }); tower(P, -108, -62, 16, 60, 38, 'band', {}); tower(P, 48, 92, 78, 130, 34, 'grid', {}); }],
  [IN, 105, hall], [105, 147, corner], [147, 198, lounge], [198, len, court]
];
export const roof = u => u > 36 && u < IN ? 8.1 : u >= IN && u < 82 || u > 179 && u < 185 ? 4.5 : u > 82 && u < OUT + 1 ? 12.5 : undefined;
export const mood = u => u > 40 && u < IN - 1 ? { k: .3, expo: 1.25, env: .85, hemi: 1.1, gloss: .8, fog: 0xb9c0c4, near: 60, far: 420, lamp: { gap: 10, y: 6.5, k: 26, col: 0xffdcb0, far: 24 } }
  : u >= IN - 1 && u < OUT + 1 ? { k: .62, expo: 1.5, env: .95, hemi: 1.5, tint: 0xf4efe6, gloss: 1, fog: 0xa9a59c, near: 70, far: 420, lamp: { gap: 10, y: 5.2, k: 34, col: 0xffe2b8, far: 26 } } : u > OUT ? { k: 0, expo: .85, gloss: u < 246 ? .14 : 0 } : null;

/* ---------- what is in the way ---------- */
export const rails = [{ u: 15.5, len: 15, x: -3.95, h: .44, name: '화강석 난간', kind: 'stone' }, { u: 15.5, len: 15, x: 3.95, h: .44, name: '화강석 난간', kind: 'stone' }, { u: 84, len: 5, x: -3.7, h: .82, name: '소파 등받이', kind: 'wood' }, { u: 161.4, len: 13.2, x: -3.75, h: .68, name: '화단 턱', kind: 'stone' }, { u: 206, len: 26, x: -4.0, h: .44, name: '수반 가장자리', kind: 'stone' }, { u: 213, len: 26, x: 4.0, h: .44, name: '수반 가장자리', kind: 'stone' }];
export const folk = [
  ...[[6, -14], [18, -6.4], [20, 14.6], [24, -15], [33, 7], [34, -8], [41, 13], [49, -8.6], [55, 8], [56, 8.9], [66, -8], [68, 7.6]].map(([u, x], i) => ({ u, x, y: u > 27 ? Y : .1, at: i % 3 ? 's' : 'w', v: i % 3 ? 0 : i % 2 ? 1.2 : -1.2 })),
  { u: 85.6, x: 8.6, y: Y, at: 's', yaw: -1.57 }, { u: 90.2, x: 8.6, y: Y, at: 's', yaw: -1.57 }, { u: 84, x: 6.1, y: Y, at: 's', yaw: 1.57 }, { u: 87.4, x: -7.6, y: Y, at: 's' }, { u: 95, x: 8.4, y: Y, lo: 5, hi: 9 }, { u: 80, x: -4, y: L1 + .5, lo: -8.6, hi: 8.6 }, { u: 93, x: 10.6, y: L1 + .5, at: 'w', v: 1.2 }, { u: 88, x: -10.8, y: L1 + .5, at: 's', yaw: 1.57 }, { u: 99, x: -10.6, y: L2 + .5, at: 'w', v: -1.2 },
  { u: 112, x: 6.2, y: Y, at: 's', yaw: 1.57 }, { u: 113, x: 5.6, y: Y, at: 's', yaw: 1.3 }, { u: 121, x: 5.8, y: Y, at: 's', yaw: 1.57 }, { u: 133, x: 6, y: Y, at: 'w', v: -1.2 },
  ...[156, 159.6, 164, 167.5].map((u, i) => ({ u, x: i % 2 ? -10.9 : -8, y: Y, at: 's', yaw: i % 2 ? 1.57 : -1.57 })), ...[[155, 1], [160, 3], [163, 5], [169, 2], [170.5, 6]].map(([u, i]) => ({ u, x: 5.6 + (i + .5) * 7.4 / 9, y: Y + (i + 1) * (L1 + .5 - Y) / 9, at: 's', yaw: -1.57 })), { u: 181.7, x: 0, y: L1 + .5, lo: -8.4, hi: 8.4 }, { u: 188, x: 7.8, y: Y, at: 's' }, { u: 186, x: -7.6, y: Y, at: 'w', v: 1.2 },
  ...[[203, -6], [204, -6.7], [211, 6.6], [235, -6.4], [243, 6.2], [247, -9], [258, 7], [260, -6.6], [270, 6.4], [274, -7]].map(([u, x], i) => ({ u, x, y: u < 250 ? Y : .02, at: i % 2 ? 'w' : 's', v: i % 2 ? (i % 4 === 1 ? 1.2 : -1.2) : 0 }))
];
const box = (K, x0, x1, y0, y1, z0, z1, c, l = W.PLAIN, f = 'FBRLT') => K.box(x0, x1, y0, y1, z0, z1, l, c, f);
export const things = {
  flap: { dim: [.95, .12, 1.0], n: 1, say: '닫힌 게이트에 부딪힘', why: ['출입 게이트 충돌', '초록 화살표가 켜진 칸으로 지나가세요.'], en: ['Hit a closed gate', 'Hit an entry gate', 'Take the lane with the green arrow.'], make(K) { for (const s of [-1, 1]) { const a = s * .06, b = s * .98, P = [[Math.min(a, b), .28, 0], [Math.max(a, b), .28, 0], [Math.max(a, b), .9, 0], [Math.min(a, b), .9, 0]]; K.quad(...P, W.PLAIN, hex('#b9362c')); K.quad(P[1], P[0], P[3], P[2], W.PLAIN, hex('#7d2a24')); box(K, Math.min(a, b), Math.max(a, b), .9, .95, -.03, .03, hex('#e9e6df')); box(K, Math.min(a, b), Math.max(a, b), .5, .62, .01, .02, hex('#f2efe8'), W.PLAIN, 'F'); } } },
  pouf: { dim: [.62, .62, .5], n: 3, say: '둥근 의자에 걸림', why: ['로비 의자에 걸림', '낮은 의자는 살짝 뛰면 넘어갑니다.'], en: ['Caught on a stool', 'Caught on a lobby stool', 'A low stool takes only a small jump.'], make(K, r, k) { const c = C.sofa[(k * 2 + 1) % 5]; K.rod([0, .08, 0], [0, .46, 0], .62, W.STUCCO, c, 18); K.disc(0, .46, 0, .62, W.STUCCO, mul(c, 1.15), 18); K.rod([0, 0, 0], [0, .08, 0], .5, W.PLAIN, HC.black, 14); if (k) { box(K, -.16, .2, .47, .5, -.12, .14, hex('#cfd3d4')); box(K, -.15, .19, .5, .505, -.11, .13, HC.black, W.PLAIN, 'T'); } } },
  slip: { dim: [.3, .3, .66], n: 2, say: '미끄럼 주의 표지에 부딪힘', why: ['미끄럼 주의 표지 충돌', '방금 닦은 바닥입니다. 표지는 뛰어넘어도 됩니다.'], en: ['Hit a wet floor sign', 'Hit the wet floor sign', 'The floor has just been mopped. The sign can be jumped.'], make(K) { for (const s of [-1, 1]) { const P = [[-.3, 0, s * .27], [.3, 0, s * .27], [.22, .66, s * .03], [-.22, .66, s * .03]]; if (s < 0) P.reverse(); K.quad(...P, W.PLAIN, hex('#e3b21c')); const z = y => s * (.275 - y * .364); const Q = [[-.09, .16, z(.16) + s * .004], [.09, .16, z(.16) + s * .004], [0, .5, z(.5) + s * .004], [0, .5, z(.5) + s * .004]]; if (s < 0) K.quad(Q[1], Q[0], Q[2], Q[3], W.PLAIN, HC.black); else K.quad(...Q, W.PLAIN, HC.black); } } },
  cart: { dim: [.42, .62, 1.15], n: 2, say: '청소 수레에 부딪힘', why: ['청소 수레 충돌', '청소 중인 분께 미안한 일이에요. 옆으로 비켜 가세요.'], en: ['Hit a cleaning cart', 'Hit a cleaning cart', 'Someone is working here. Go round it.'], make(K, r, k) { box(K, -.36, .36, .2, .3, -.56, .56, hex('#5c6468')); box(K, -.34, .34, .3, .8, -.5, .02, hex('#e0b52a')); box(K, -.34, .34, .8, .86, -.52, .04, hex('#3a3f42')); box(K, -.28, .28, .3, .72, .1, .5, [hex('#3f78a0'), hex('#4f8a5a')][k % 2]); K.rod([.2, .3, .3], [.3, 1.5, .5], .02, W.PLAIN, hex('#c9ccca'), 5); K.rod([-.2, .3, .3], [-.28, 1.4, .46], .02, W.PLAIN, hex('#a8483c'), 5); for (const s of [-1, 1]) K.rod([s * .34, .3, -.55], [s * .34, 1.12, -.55], .02, W.PLAIN, HC.zinc, 5); K.rod([-.34, 1.12, -.55], [.34, 1.12, -.55], .02, W.PLAIN, HC.zinc, 5); for (const x of [-.3, .3]) for (const z of [-.45, .45]) box(K, x - .03, x + .03, 0, .2, z - .08, z + .08, HC.black); } },
  parcels: { dim: [.5, .45, 1.2], n: 3, say: '택배 상자에 부딪힘', why: ['택배 상자 충돌', '오전 택배가 로비에 쌓여 있어요. 옆으로 피해 가세요.'], en: ['Hit a stack of parcels', 'Hit a stack of parcels', 'The morning post is piled up in the lobby. Go round it.'], make(K, r) { let y = .16; box(K, -.45, .45, .1, .16, -.4, .4, HC.zinc); for (const x of [-.38, .38]) box(K, x - .04, x + .04, 0, .12, -.3, .3, HC.black); for (const s of [-1, 1]) K.rod([s * .4, .16, -.4], [s * .4, 1.2, -.44], .02, W.PLAIN, hex('#b8483a'), 5); while (y < .95) { const h = .24 + r() * .2, w = .32 + r() * .12, d = .28 + r() * .1, x = (r() - .5) * .08, c = mul(hex('#b48a5a'), .8 + r() * .35); box(K, x - w, x + w, y, y + h, -d, d, c); box(K, x - .035, x + .035, y, y + h + .002, -d - .002, d + .002, hex('#d9c08a'), W.PLAIN, 'FBT'); y += h; } } }
};
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], L = [-2.2, 0, 2.2], put = (u, open, list, o = {}) => { for (const i of [0, 1, 2]) if (i !== open) { const k = any(list); out.push(k === 'walk' ? [u + 1.5, 'walk', L[i], { to: r() < .5 ? 1 : -1, who: 'office' }] : [u + (r() - .5) * 2, k, L[i] + (r() - .5) * .3]); } out.push([u, 'cups', L[open], { n: 4, ...o }]); };
  // up the ramp: the cups show which side of the first column is free; then the other side of the second
  if (r() < .6) out.push([24, 'walk', any([-2.4, 2.4]), { to: 1, who: 'office' }]); out.push([35, 'cups', 1.7, { n: 3 }], [46, 'cups', 1.8, { n: 4 }], [64, 'cups', -1.8, { n: 4 }]); out.push(r() < .5 ? [54.5, 'robot', any([-2.4, 2.6])] : [55, 'pouf', any([-2.6, 2.8])]);
  const g = Math.floor(r() * 3); for (const i of [0, 1, 2]) if (i !== g) out.push([97, 'flap', -2.3 + i * 2.3, { turn: 0 }]); out.push([96, 'cups', -2.3 + g * 2.3, { n: 5 }]); if (r() < .6) out.push([86.5, any(['slip', 'pouf']), any([-1.8, 0, 1.8])]);
  out.push([116, 'cups', -1.6, { n: 6 }]); const c = any([0, 2]); put(160, c, ['cart', 'slip', 'parcels', 'walk']); { const h = any([0, 1, 2]); put(174, h, ['cart', 'walk', 'pouf', 'slip']); if (r() < .5) out.push([174, 'pouf', L[h], { turn: 0 }]), out.push([174, 'cups', L[h], { n: 4, hop: 1 }]); }
  put(188, any([0, 2]), ['walk', 'parcels', 'slip']); out.push([211, any(['robot', 'walk']), any([-1.9, 1.9]), { to: -1, who: 'office' }]); out.push([225, 'cups', 0, { n: 5 }]); if (r() < .5) out.push([238, 'walk', any([-2, 2]), { to: 1, jog: 1 }]); out.push([254, 'cups', any([-1.5, 1.5]), { n: 4 }]); return out;
}
export const en = { '화강석 난간': 'granite ledge', '소파 등받이': 'sofa back', '화단 턱': 'planter edge', '수반 가장자리': 'pool edge' };
