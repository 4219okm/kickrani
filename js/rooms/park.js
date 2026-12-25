/* 화랑공원: the plain neighbourhood park beside the offices, on a day early in May. Off the last terrace over the crowns of young zelkovas onto a grass rise with tall red pines and a
   worn path down it; then the park's own path of grey blocks winds over mown lawns, past trees staked in the grass, clipped beds and lamp posts, round the pond behind a timber fence;
   a timber deck through last year's reeds, a few flat stones, the arched timber footbridge; under the pergola beside the learning centre, along the row of metasequoias past the
   playground and out to the street. What stands square whatever the way does (the offices beyond the lawn) is given in metres of the map (MAP: X to the right, F ahead, as the way starts). */
import { KIT } from '../promenade.js';
import { ROOMS, lineAt } from '../roomplan.js';
import { World, towers } from './world.js';
import * as FC from '../facade.js';
import * as GR from './greens.js';
import * as HM from './homes.js';
import * as B from './brook.js';
import * as T from './glass.js';
import { young } from './shore.js';
import { brink } from './roofs.js';
const { G, W, HC, hex, mul, LAMP, PANE } = KIT, { lerp, sm, clamp, noise, blend, steps, TAU } = GR, R = ROOMS.find(r => r.id === 'park'), LEN = 450, MAP = new World(R);
const L0 = [], X = u => lineAt(R, clamp(u, 0, LEN), L0)[0], Y = u => lineAt(R, clamp(u, 0, LEN), L0)[1], HWAY = u => lineAt(R, clamp(u, 0, LEN), L0)[2];
const C = { lawn: hex('#84a045'), lawn2: hex('#658a39'), dry: hex('#a3a05c'), bed: hex('#5a5840'), block: hex('#a59d92'), kerb: hex('#bcb7ab'), plank: hex('#8d6f52'), plank2: hex('#745a43'), beam: hex('#54402f'), steel: hex('#3a413e'), pole: hex('#1f2e28'), zinc: hex('#9aa2a4'), granite: hex('#aeaaa0'), asph: hex('#6a6a6c'), line: hex('#e4dfd2'), conc: hex('#a8a59c'), white: hex('#d6d7d1'), dark: hex('#23292a'), timber: hex('#9a7350'), slat: hex('#8a5b3c') };
const WY = -.1;   // the pond's water

/* ---------- the land ---------- */
const nearShore = u => 1.2 + 7 * sm(Math.abs(u - 166) / 46);
// how far into the pond a point lies (metres, about); less than 0: on land
export function wetness(x, u) {
  if (u < 104 || u > 330) return -9; const dx = x - X(u), n = (noise(x * .16 + 7, u * .16) - .5) * 2.6, a = Math.min(-7.4 - nearShore(u) - dx + n * .6, x + 47 + 4 * Math.sin(u * .06), (u - 112) * .8 + n, (322 - u) * .8 + n);
  const b = Math.min((u - 204) * .8, (288 - u) * .8, 27 + 4 * Math.sin(u * .09) - x + n, x + 44); return Math.max(a, b);
}
const hill = u => 1 - sm((u - 70) / 60);
const CENTRE = [14.5, 34, 300, 342], PLAY = [10.4, 22.5, 384, 405], LEVEL = [[CENTRE[0] - 5, CENTRE[1], CENTRE[2] - 2, CENTRE[3] + 2, .44], [...PLAY, .5]];   // where the ground is made level: x, u, height
export function ground(x, u) {
  const dx = x - X(u), y = Y(Math.max(u, 5.2)), hw = HWAY(u) + .7, a = Math.abs(dx), h = hill(u); let land;
  if (dx > 0) land = .42 + h * (3 + 3.4 * sm((a - 9) / 30)) + (1 - h) * .9 * sm((a - 16) / 26) + (noise(x * .09, u * .09) - .5) * 1.3 * sm((a - 8) / 8); else land = .42 + h * 3.2 * (1 - sm((a - 9) / 32)) + (noise(x * .09 + 3, u * .09) - .5) * .9 * sm((a - 8) / 8);
  if (x > 5) for (const [x0, x1, u0, u1, y0] of LEVEL) { const d = Math.max(x0 - x, x - x1, u0 - u, u - u1); if (d < 5) land = lerp(y0, land, sm(d / 5)); }
  const g = lerp(y - .02, land, sm((a - hw) / (u < 118 ? 7 : 4))), w = wetness(x, u); return w < -1.6 ? g : lerp(g, -.95, sm((w + 1.6) / 3.2));
}
const over = u => u > 203.5 && u < 280.5;   // there the way runs on planks and stones over the water
// the path of blocks, 3.5 m wide: where its middle runs. It winds over the lawn; before it and over the pond there is none
const PW = 1.75, BEGIN = 97, wind = (u, a, b) => (.95 * Math.sin((u - a) * .055) + .55 * Math.sin((u - a) * .024)) * sm((u - a) / 12) * (1 - sm((u - b + 14) / 14)), PX = u => X(u) + (u < 210 ? wind(u, BEGIN, 203) : u < 312 ? wind(u, 282, 312) : wind(u, 327, 436));
const paved = u => u > BEGIN && u < 204 || u > 280;
const NET = [-78, -58, -44, -35, -28, -22.5, -18, -14.5, -12, -10, -8.4, -7];
function lawns(P, a, b) {
  const xs = [...NET, u => X(u) - HWAY(u) - .4, u => (X(u) - HWAY(u) + PX(u) - PW) / 2 - .2, u => PX(u) - PW, u => PX(u) + PW, u => (X(u) + HWAY(u) + PX(u) + PW) / 2 + .2, u => X(u) + HWAY(u) + .4, ...NET.map(v => -v).reverse()];
  const col = (x, u, y) => { const n = noise(x * .13, u * .13), m = noise(x * .045 + 9, u * .045), w = wetness(x, u); let c = blend(C.lawn, C.lawn2, clamp(n * .8 + m * .5 - .15, 0, 1)); if (m > .68) c = blend(c, C.dry, (m - .68) * 1.3); if (w > -1) c = blend(c, C.bed, sm((w + 1) / 1.1)); return mul(c, .86 + .26 * noise(x * .5, u * .5)); };
  GR.land(P, P.K, steps(a, b, 2.5), xs, { y: ground, col, lay: (x, u) => { if (wetness(x, u) > 1.5 || over(u) && Math.abs(x - X(u)) < HWAY(u) + .4 || paved(u) && Math.abs(x - PX(u)) < PW - .1 || u > PERG[0] && u < PERG[1] && Math.abs(x) < HWAY(u) + .4) return null; return G.GRASS; } });
  // before the blocks begin: grass worn off where everybody walks
  if (a < BEGIN + 4) GR.strip(P, GR.trail('lawn', '#c6a36c', '#94713f', 14), steps(a, b, 2.5).filter(u => u > 24 && u < BEGIN), [-1.5, -.7, .7, 1.5].map(v => u => PX(u) + v + .5 * Math.sin(u * .11) * (1 - sm((u - 80) / 16))), ground, 9);
}
// the blocks between their two rows of pale edging
function path(P, a, b) {
  const y = u => Y(u) + .012, st = 2.4; P.floor(a, b, u => PX(u) - PW, u => PX(u) + PW, y, G.WEAVE, C.block, st); for (const s of [-1, 1]) P.floor(a, b, u => PX(u) + s * PW - (s > 0 ? 0 : .16), u => PX(u) + s * PW + (s > 0 ? .16 : 0), u => Y(u) + .03, G.GRAIN, C.kerb, st);
}
// the water, from side to side of the hollow: the land that rises out of it draws its shore
const pond = (P, a, b) => B.water(P, a, b, u => Math.max(-50, X(u) - 60), u => over(u) || u > 196 && u < 292 ? 33 : -5, WY, { cells: 9, step: 3, wide: .5, rough: (x, u) => .05 + .22 * noise(x * .08, u * .08), foam: () => 0 });

/* ---------- small things of a park ---------- */
// a lamp on a round post of dark green, its arm on side s; solar: on a post of steel, its cells on top
function post(P, x, u, y, s) { const { H, D } = P, z = P.z(u); H.rod([x, y - .1, z], [x, y + .55, z], .105, W.PLAIN, C.pole, 8, .075); H.rod([x, y + .55, z], [x, y + 3.9, z], .058, W.PLAIN, C.pole, 7, .048); H.rod([x, y + 3.88, z], [x + s * .5, y + 4.3, z], .036, W.PLAIN, C.pole, 5); H.box(Math.min(x + s * .4, x + s * 1.08), Math.max(x + s * .4, x + s * 1.08), y + 4.27, y + 4.38, z - .13, z + .13, W.PLAIN, C.pole); D.box(Math.min(x + s * .5, x + s * 1), Math.max(x + s * .5, x + s * 1), y + 4.24, y + 4.27, z - .09, z + .09, LAMP, hex('#fff0cf'), 'D'); }
function solar(P, x, u, y, s) { const { H, D } = P, z = P.z(u), h = y + 4.5, q = [[x - .62, h - .16, z + .36], [x + .62, h - .16, z + .36], [x + .62, h + .2, z - .36], [x - .62, h + .2, z - .36]]; H.rod([x, y - .1, z], [x, h, z], .055, W.PLAIN, C.zinc, 7); H.rod([x, y, z], [x, y + .06, z], .16, W.PLAIN, C.zinc, 8); H.quad(...q, W.PLAIN, hex('#1d2a3a')); H.quad(...[q[1], q[0], q[3], q[2]].map(v => [v[0], v[1] - .03, v[2]]), W.PLAIN, C.zinc); H.rod([x, y + 3.7, z], [x + s * .9, y + 3.95, z], .028, W.PLAIN, C.zinc, 5); D.box(Math.min(x + s * .5, x + s * 1.15), Math.max(x + s * .5, x + s * 1.15), y + 3.92, y + 4, z - .11, z + .11, W.PLAIN, C.zinc); D.box(Math.min(x + s * .6, x + s * 1.1), Math.max(x + s * .6, x + s * 1.1), y + 3.9, y + 3.92, z - .08, z + .08, LAMP, hex('#f4f6ff'), 'D'); }
// a bench of slats on two iron feet; s: the side its back is on
function bench(P, x, u, y, s) { const { H, D } = P, c = mul(C.slat, .9 + P.r() * .25); for (let i = 0; i < 4; i++) P.box(H, x - .2 + i * .135, u, .055, .88, y + .42, y + .46, W.WOOD, c); for (const h of [.58, .74]) P.box(H, x + s * .27, u, .022, .88, y + h, y + h + .1, W.WOOD, c); for (const e of [-.68, .68]) { P.box(D, x, u + e, .24, .03, y, y + .42, W.PLAIN, C.steel, 'FBRL'); P.box(D, x + s * .3, u + e, .025, .025, y + .3, y + .84, W.PLAIN, C.steel, 'FBRL'); } }
// round posts of timber and two rails between them. x, y: functions of u
function fence(P, a, b, x, y) { const { H, D } = P, n = Math.round((b - a) / 2); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, Math.min(n, i + 1) / n), p = [x(u), y(u), P.z(u)], q = [x(v), y(v), P.z(v)]; H.rod([p[0], p[1] - .15, p[2]], [p[0], p[1] + .86, p[2]], .07, W.WOOD, C.beam, 6); if (i < n) { H.rod([p[0], p[1] + .86, p[2]], [q[0], q[1] + .86, q[2]], .055, W.WOOD, C.plank2, 6); D.rod([p[0], p[1] + .46, p[2]], [q[0], q[1] + .46, q[2]], .045, W.WOOD, C.plank2, 5); } } }
// thin rails beside a deck: flat bars of steel, wires, a hand rail of timber
function railing(P, a, b, x, y, gap = 2) { const { H, D } = P, n = Math.max(1, Math.round((b - a) / gap)); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, Math.min(n, i + 1) / n), z = P.z(u), z2 = P.z(v); P.box(H, x(u), u, .02, .045, y(u) - .2, y(u) + 1.02, W.PLAIN, C.steel, 'FBRL'); if (i < n) { const X0 = x(u), X1 = x(v), h = 1.02, t = .05; H.quad([X0 - t, y(u) + h + .05, z], [X0 + t, y(u) + h + .05, z], [X1 + t, y(v) + h + .05, z2], [X1 - t, y(v) + h + .05, z2], W.WOOD, C.timber); for (const s of [-1, 1]) { const q = [[X0 + s * t, y(u) + h, z], [X1 + s * t, y(v) + h, z2], [X1 + s * t, y(v) + h + .05, z2], [X0 + s * t, y(u) + h + .05, z]]; H.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), W.WOOD, C.timber); } for (const e of P.mob ? [.3, .66] : [.18, .38, .58, .78]) D.rod([X0, y(u) + e, z], [X1, y(v) + e, z2], .009, W.PLAIN, C.zinc, 3); } } }
// a sun shade put up on the grass for an afternoon, half a drum open to one side; a mat with a basket and a bottle on it
function shade(P, x, u, c, turn) { const { D } = P, y = ground(x, u), r = 1.05, cs = Math.cos(turn), sn = Math.sin(turn), n = 6, m = 4, at = (a, h, f) => [x + a * cs + f * sn, y + h, P.z(u) + f * cs - a * sn], p = (i, j) => { const t = Math.PI * i / n, k = Math.cos((j / m - .28) * 1.55); return at(Math.cos(t) * r * k, Math.sin(t) * 1.15 * k + .01, (j / m - .5) * 1.9); }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], k = mul(c, i % 2 ? 1 : .86); D.quad(q[3], q[2], q[1], q[0], W.PLAIN, k); D.quad(...q, W.PLAIN, mul(k, .45)); } }
function mat(P, x, u, w, l, c) { const { D } = P, y = ground(x, u) + .07, z = P.z(u), n = 6; for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n; D.quad([a, y, z + l / 2], [a + w / n, y, z + l / 2], [a + w / n, y, z - l / 2], [a, y, z - l / 2], W.PLAIN, i % 2 ? c : hex('#cfcabb')); } P.box(D, x + w * .2, u, .2, .14, y, y + .26, W.WOOD, hex('#a87a4e')); D.rod([x - w * .2, y, z], [x - w * .2, y + .24, z], .045, W.PLAIN, hex('#54787c'), 6); }
// clipped shrubs shoulder to shoulder from a to b at x(u): box, or azaleas in flower (k 2, 3)
function clipped(P, a, b, x, k = 1, o = {}) { const r = P.r, w = o.w || .55, h = o.h || .62; for (let u = a + .4; u < b; u += w * 1.45) { const c = typeof x === 'function' ? x(u) : x, y = ground(c, u), f = k > 1 && r() < .72 ? k : 1; P.L.dome(c + (r() - .5) * .12, y + h * .2, P.z(u), w, h * (.75 + r() * .12), w * .98, P.mob ? 13 : 17, f, .4, r, { seg: 6, ring: 2, tint: f > 1 ? [1.4, 1.2, 1.32] : [.8, 1.04, .56] }); } }
const grass = (F, P, a, b, n, o = {}) => { const r = P.r; for (let i = 0; i < n; i++) { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1, q = r() * r() * (o.w || 7), x = paved(u) ? PX(u) + s * (PW + .2 + q) : X(u) + s * (1.4 + q); if (wetness(x, u) > -.9 || u > PERG[0] - 1 && u < PERG[1] + 1 && Math.abs(x) < 4.8) continue; const t = .66 + r() * .4, fl = r() < (o.fl ?? .04); F.tuft(x, ground(x, u) - .02, P.z(u), .34 + r() * .4, (o.h || .11) * (.7 + r() * .8) * (fl ? 1.5 : 1), fl ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4), fl ? [t, t, t] : [t * .84, t, t * .44], r() * 3.14, (r() - .5) * .16); } };
// reeds: last year's stand pale and tall with their plumes, this year's come up green between them. at: gives [x, u], n of them
const reeds = (F, P, n, at, h = 1.7, far = 2.6) => { const r = P.r; for (let i = 0; i < n; i++) { const u0 = at(r), [x, u] = u0, q = wetness(x, u); if (q < -.7 || q > far || over(u) && Math.abs(x - X(u)) < HWAY(u) + .5) continue; const old = r() < .58, t = .62 + r() * .36, H = (old ? h : h * .62) * (.6 + r() * .55); F.tuft(x, WY - .12, P.z(u), H * (.7 + r() * .4), H, old && r() < .7 ? 6 : Math.floor(r() * 4), old ? [t * .98, t * .88, t * .6] : [t * .62, t * .9, t * .36], r() * 3.14, (r() - .5) * .25); } };
const beside = (a, b, w) => r => { const u = lerp(a, b, r()), s = r() < .5 ? -1 : 1; return [X(u) + s * (HWAY(u) + .55 + r() * r() * w), u]; }, clumps = (a, b) => r => { for (let k = 0; k < 9; k++) { const u = lerp(a, b, r()), x = -46 + r() * 78; if (noise(x * .16, u * .16 + 4) > .55 && wetness(x, u) > -.7 && wetness(x, u) < 1.8) return [x, u]; } return [-60, 0]; };
// water lilies in rafts, here and there one in flower
function lilies(P, a, b, n) { const r = P.r, D = P.D; for (let k = 0; k < n; k++) { const cu = lerp(a, b, r()), cx = over(cu) ? (r() < .5 ? -1 : 1) * (HWAY(cu) + 1.6 + r() * 9) : X(cu) - HWAY(cu) - 5 - r() * 14; for (let i = 0, m = 6 + r() * 9; i < m; i++) { const t = r() * TAU, q = Math.sqrt(r()) * 1.9, x = cx + Math.cos(t) * q, u = cu + Math.sin(t) * q * 1.3; if (wetness(x, u) < .3 || Math.abs(x - X(u)) < HWAY(u) + .7) continue; const e = .19 + r() * .24, t0 = r() * 6.28, z = P.z(u), y = WY + .02 + r() * .01, c = [.05 + r() * .06, .15 + r() * .09, .04], k0 = D.p.length / 3; D.vert(x, y, z, 0, 1, 0, c, .5, .5, 0); for (let j = 0; j <= 7; j++) { const w = t0 + j / 7 * 5.7; D.vert(x + Math.cos(w) * e, y, z - Math.sin(w) * e, 0, 1, 0, c, .5, .5, 0); } for (let j = 0; j < 7; j++) D.i.push(k0, k0 + 1 + j, k0 + 2 + j); if (r() > .93) D.rod([x, y, z], [x, y + .13, z], .05, W.PLAIN, hex('#dcc9ce'), 6, .12); } } }
// big round stones at the water's edge
function stones(P, a, b, n) { const r = P.r; for (let i = 0, k = 0; i < n * 14 && k < n; i++) { const u = lerp(a, b, r()), x = -46 + r() * 76, q = wetness(x, u); if (q < -.5 || q > .3 || Math.abs(x - X(u)) < HWAY(u) + 1 || Math.abs(x) > 26) continue; B.boulder(P, x, u, WY + .02, .3 + r() * r() * .75, { n: 7, tone: .8 + r() * .25 }); k++; } }

/* ---------- trees ---------- */
const crown = (P, x, u, sy, s = 1, hard, fresh = P.r() < .55) => { const t = GR.tree(P, x, u, ground(x, u), { lm: fresh ? GR.FRESH() : undefined, type: P.mob ? 0 : Math.floor(P.r() * 2), s, hard }); if (sy) t.userData.tree.sy = sy; return t; };
const belt = (P, a, b, x0, x1, n) => { const r = P.r; if (P.mob) n = Math.ceil(n * .6); for (let i = 0; i < n; i++) { const u = lerp(a, b, (i + r()) / n), x = lerp(x0, x1, r()); if (wetness(x, u) > -1.5 || x > CENTRE[0] - 6 && u > CENTRE[2] - 5 && u < CENTRE[3] + 5 && x < CENTRE[1] + 4 || x > PLAY[0] - 2 && x < PLAY[1] + 2 && u > PLAY[2] - 3 && u < PLAY[3] + 3) continue; GR.tree(P, x, u, ground(x, u), { s: .95 + r() * .35, type: P.mob ? (r() < .3 ? 3 : 0) : Math.floor(r() * 4), lm: r() < .4 ? GR.FRESH() : undefined }); } };
// on a phone every third of a list of trees that nobody can touch is left out
const some = (P, l) => P.mob ? l.filter((q, i) => i % 3 !== 1) : l;
// a young one tied to its three poles
const staked = (P, x, u, s = .9) => { young(P, x, u, ground(x, u) + .02, s); const t = P.extra[P.extra.length - 1][0].userData.tree; t.sy = Math.min(t.sy, 1.02); if (P.r() < .6) t.lm = GR.FRESH(); };
const pines = (P, list) => { for (const [x, u, h, l] of list) { GR.pine(P, x, ground(x, u), u, h, { lean: l, pads: P.mob ? 5 : 7, wide: .95, bend: .9, r: h * .0155, cards: P.mob ? 12 : 15, tint: [.56, .76, .54] }); if (Math.abs(x) < 8.4) P.hard(x, u, .26, .26, ground(x, u), ground(x, u) + 5, 'tree'); } };

/* ---------- boards ---------- */
const S = HM.sheet([['plan', 512, 384, (g, w, h) => {   // the park as it lies: the pond in the middle, the paths, the street along one side
  g.fillStyle = '#e9e6da'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a5f4c'; g.fillRect(0, 0, w, 62); g.fillStyle = '#f1efe6'; HM.word(g, '화랑공원 안내', 0, 0, w, 62, .62); g.fillStyle = '#b9cc92'; g.beginPath(); g.roundRect(26, 84, w - 52, h - 130, 40); g.fill(); g.fillStyle = '#8fb4c0'; g.beginPath(); g.ellipse(w * .42, h * .56, 92, 50, .2, 0, 7); g.fill();
  g.strokeStyle = '#f2efe4'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 120); g.bezierCurveTo(130, 110, 210, 130, 330, 150); g.bezierCurveTo(400, 170, 380, 270, 290, 290); g.bezierCurveTo(200, 300, 110, 300, 60, 270); g.moveTo(340, 152); g.lineTo(w - 40, 128); g.stroke(); g.fillStyle = '#7d8f6a'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(44 + (i * 83) % (w - 90), 94 + (i * 47) % (h - 150), 7, 0, 7); g.fill(); } g.fillStyle = '#a5714f'; g.fillRect(w * .74, h * .5, 54, 30); g.fillStyle = '#c24a35'; g.beginPath(); g.arc(w - 58, 128, 9, 0, 7); g.fill(); g.fillStyle = '#4a4f48'; HM.word(g, '현 위치', w - 140, h - 40, 110, 30, .74); g.fillStyle = '#c24a35'; g.beginPath(); g.arc(w - 150, h - 25, 8, 0, 7); g.fill(); }],
  ['wc', 256, 112, (g, w, h) => { g.fillStyle = '#2c6b6a'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill(); g.fillStyle = '#eef2ec'; HM.word(g, '화장실', 60, 4, w - 64, h * .54, .74); HM.word(g, '50m', 60, h * .5, w - 64, h * .46, .74); g.beginPath(); g.moveTo(14, h / 2); g.lineTo(40, h * .28); g.lineTo(40, h * .72); g.fill(); g.fillRect(38, h * .43, 18, h * .14); }]], 512);
// the sign on a lamp's post, across the way at the height of a head and a half
const arm = (P, x, u, y, s) => { const z = P.z(u) + .04; P.H.box(Math.min(x, x + s * .1), Math.max(x, x + s * .1), y + 2.5, y + 2.56, z - .05, z, W.PLAIN, C.pole); HM.sign(P, S, 'wc', P.frame(0, x + s * .5, u), 0, y + 2.35, .8, .35, .05); P.H.box(x + s * .5 - .41, x + s * .5 + .41, y + 2.34, y + 2.71, z - .035, z, W.PLAIN, hex('#2c6b6a'), 'BRLTD'); };

/* ---------- what stands beyond the lawns ---------- */
// offices in a row over there, their fronts to the park, as they stand along its far side: [X0, X1, F0, height, which front]
function row(P, n0, n1, list) { FC.init(P.mob); MAP.build(P, n0, n1, Q => towers(Q, list.map(([a, b, f, h, k], i) => FC.office([a, -f - 24, b, -f - 24, b, -f, a, -f], h, 310 + i * 7 + Math.round(Math.abs(a)), k, { rich: false, road: [0, 1], ends: true })))); }

/* ---------- the pieces ---------- */
function leapOff(P) {
  const r = P.r, a = 5, b = 62; brink(P); lawns(P, a, b);
  // the path along the foot of the houses, laid on the grass; the young trees the rider flies over
  { const us = steps(a, b, 2.5).slice(4, 6); GR.land(P, P.K, us, [...NET.slice(3), -4.6, 0, 4.6, ...NET.slice(3).map(v => -v).reverse()], { y: (x, u) => ground(x, u) + .035, col: () => C.block, lay: () => G.WEAVE }); }
  for (const [x, u, sy] of [[-2.6, 10.5, .74], [2.2, 12, .78], [-.4, 21, .82], [4.4, 20.5, .8], [-4.6, 22, .84], [.8, 26.5, .62]]) crown(P, x, u, sy);
  for (const [x, u, sy] of [[-7.4, 11.5, 1.05], [7.6, 10, 1.15], [-9.6, 21, 1.2], [9.4, 23, 1.1], [-14, 12, 1], [15, 12.5, 1.1], [-16, 23, 1.05], [17, 24, 1.2], [-22, 11, 1.1], [23, 11, 1], [-8.2, 31, .8], [8.6, 32, .86]]) crown(P, x, u, sy);
  belt(P, 8, 62, -72, -30, 9); belt(P, 6, 62, 32, 66, 12);
  // the rise: tall red pines to the left, clipped box and a few azaleas on its shoulders, a bench that looks over the park
  pines(P, [[-7.2, 44.5, 13.5, -.5], [-9.2, 48.6, 14.6, .5], [-6.9, 52.8, 12.8, .3], [-11.4, 55.4, 13.8, -.4], [9.6, 50.6, 13.6, .5], [11.8, 55, 12.6, -.3]]);
  for (const [s, u0, u1, k] of [[1, 28, 36, 1], [-1, 29, 37, 1], [1, 38, 46, 2], [-1, 56, 61, 3], [1, 57, 62, 1]]) { clipped(P, u0, u1, u => s * (HWAY(u) + 1.35), k); clipped(P, u0 + .5, u1 - .4, u => s * (HWAY(u) + 2.3), k); }
  bench(P, 6.9, 49, ground(6.9, 49) + .02, 1); post(P, -5.9, 40.5, ground(-5.9, 40.5), 1); GR.herbs(P, F => { grass(F, P, 28, 62, P.mob ? 420 : 800, { h: .2, w: 8, fl: .05 }); });
}
function crests(P) {
  const r = P.r, a = 62, b = 116; lawns(P, a, b); path(P, BEGIN, b); P.floor(BEGIN - .75, BEGIN + .02, u => PX(u) - PW - .4, u => PX(u) + PW + .4, u => Y(u) + .03, G.GRAIN, C.kerb);
  belt(P, a, b, -74, -34, 9); belt(P, a, b, 30, 72, 14);
  pines(P, [[-7.6, 66, 13, .5], [-9.6, 70.6, 14.4, -.6], [-7.2, 74.6, 12.4, -.3], [8.1, 77, 13.6, .5], [10.4, 80.6, 14.2, -.5], [8.6, 84.4, 12.6, .3], [-12.4, 78, 13, .4]]);
  for (const [x, u] of [[-6.4, 86], [6.7, 92], [-6.3, 96.5], [6.4, 101.5], [-13, 90], [14, 97], [-6.4, 108], [6.6, 113], [15.4, 109], [-17, 82]]) staked(P, x, u);
  clipped(P, 63, 73, u => HWAY(u) + 1.2, 1); clipped(P, 88, 95, u => -HWAY(u) - 1.7, 2); clipped(P, 88.6, 94.6, u => -HWAY(u) - 2.6, 2); clipped(P, 103, 111, u => HWAY(u) + 1.4, 1); clipped(P, 103.4, 110.6, u => HWAY(u) + 2.3, 1); clipped(P, 110, 116, u => -HWAY(u) - 1.3, 3);
  post(P, -5.7, 101, ground(-5.7, 101), 1); solar(P, 5.8, 88, ground(5.8, 88), -1); mat(P, 14, 88, 1.9, 1.6, hex('#7d8fa0')); shade(P, 17, 87, hex('#b9b39c'), -1.2); mat(P, -13.6, 101, 1.8, 1.6, hex('#8f6a5c'));
  GR.herbs(P, F => { grass(F, P, a, b, P.mob ? 420 : 820, { h: .17, w: 8, fl: .06 }); }); B.flats(P, 60, 60, [[86, 108, 22, 44, 60, 1], [92, 114, 72, 94, 66, 1], [80, 102, 122, 144, 57, 1]]);
}
// the fence of timber between the lawn and the pond, in two lengths; between them one steps up to the water's edge
const FENCE = [[127, 33], [168, 28]], EDGE = -5.32;
function pondside(P) {
  const r = P.r, a = 116, b = 206; lawns(P, a, b); path(P, a, 204); pond(P, 108, 206);
  for (const [u0, l] of FENCE) { fence(P, u0, u0 + l, () => EDGE, Y); for (let u = u0; u < u0 + l - .5; u += 3) P.hard(EDGE, u + 1.5, .07, 1.5, Y(u) - .1, Y(u) + .8, 'fence'); }
  // the lawn's side: young trees, benches that look over the water, beds, lamps
  for (const [x, u] of [[6.7, 121], [7, 131], [6.9, 145], [7.1, 157.5], [7, 171], [6.8, 184], [6.9, 197]]) staked(P, x, u); for (const [x, u, sy] of some(P, [[9.8, 126, 1.05], [10.4, 138, 1.15], [9.7, 151, 1], [10.6, 164, 1.1], [9.6, 177.5, 1], [10.8, 190, 1.15]])) crown(P, x, u, sy, 1.1);
  for (const u of [125.4, 139.5, 152, 178, 191]) bench(P, HWAY(u) + 1.1, u, Y(u), 1); for (const u of [119, 148.5, 187.5]) post(P, HWAY(u) + .8, u, Y(u), -1); for (const u of [134.4, 165]) solar(P, HWAY(u) + .9, u, Y(u), -1); arm(P, HWAY(148.5) + .8, 148.5, Y(148.5), -1); post(P, -5.75, 164, Y(164), 1);
  clipped(P, 127, 136, u => HWAY(u) + 2.6, 2); clipped(P, 127.6, 135.4, u => HWAY(u) + 3.5, 2); clipped(P, 154, 163, u => HWAY(u) + 2.5, 1); clipped(P, 154.4, 162.6, u => HWAY(u) + 3.4, 1); clipped(P, 180, 189, u => HWAY(u) + 2.5, 3); clipped(P, 198, 204, u => HWAY(u) + 1.6, 1); clipped(P, 161.6, 167, () => -5.7, 1, { h: .5 });
  belt(P, a, b, 22, 44, 14); pines(P, [[13, 143, 13, .4], [15.4, 146.4, 14, -.5], [12.6, 149.6, 12.4, .3], [15, 171, 13.6, .4], [17.4, 174, 12.6, -.4]]);
  stones(P, 112, 204, 15); GR.willow(P, -15.6, ground(-15.6, 204) + .1, 204, 8.6, 4, B.TINT.willow, { lean: -.5, boughs: 9, low: () => .7 }); lilies(P, 130, 200, 11);
  GR.herbs(P, F => { grass(F, P, a, 203, P.mob ? 420 : 800, { h: .1, w: 6 }); reeds(F, P, P.mob ? 420 : 760, r => { const u = lerp(112, 206, r()), t = (r() + r() - .8) * 2.4; return [X(u) - 7.6 - nearShore(u) - t, u]; }, 1.35); reeds(F, P, P.mob ? 160 : 320, clumps(116, 206), 1.8); }, 100);
  B.birds(P, false, [[-17, WY, 150], [-18.2, WY, 151.4], [-16.4, WY, 152.6], [-13, WY, 184], [-14, WY, 185.5]], { near: 16 });
  row(P, 100, 240, [[52, 82, 214, 36, 'grid'], [14, 44, 218, 46, 'sky'], [-22, 6, 213, 56, 'navy'], [-64, -36, 219, 38, 'grid']]);
}
// boards from a to b on beams, posts under them
function deck(P, a, b, o = {}) {
  const { K, H } = P, r = P.r, st = P.mob ? .6 : .3; for (let u = a; u < b - .01; u += st) { const v = Math.min(b, u + st), w0 = HWAY(u) + .22, w1 = HWAY(v) + .22, p = [[X(u) - w0, Y(u) + .02, P.z(u)], [X(u) + w0, Y(u) + .02, P.z(u)], [X(v) + w1, Y(v) + .02, P.z(v)], [X(v) - w1, Y(v) + .02, P.z(v)]], s = r(), k = st / 1.2 * 1.0; K.quad(...p, G.PLANK, mul(blend(C.plank, C.plank2, r() * .8), .85 + r() * .3), [0, s, 6, s, 6, s + k, 0, s + k]); }
  for (const e of [-1, 1]) { const x = u => X(u) + e * (HWAY(u) + .22); P.wall(a, b, x, u => Y(u) - (o.deep || .26), u => Y(u) + .02, -e, W.WOOD, C.plank2, H, 2.4); railing(P, a + .1, b - .1, u => X(u) + e * (HWAY(u) + .16), u => Y(u) + .02); }
  for (let u = a + 1; u < b && !o.free; u += 3.2) for (const e of [-1, 1]) { const x = X(u) + e * HWAY(u); H.rod([x, -.95, P.z(u)], [x, Y(u) - .02, P.z(u)], .09, W.WOOD, mul(C.beam, .8), 6); }
}
function deckway(P) {
  const { H, D } = P, r = P.r, a = 206, b = 280; lawns(P, a, b); pond(P, 206, 292); deck(P, 203.6, 230); deck(P, 243, 252);
  // where the boards end: flat stones set in the shallow water, irises between them
  for (const [x, u, rx, ru, h] of [[-1.7, 232.4, 1.15, .95, .3], [1.1, 233.2, 1.2, 1, .26], [-.5, 235.5, 1.3, .95, .24], [2, 236.4, .95, .9, .2], [-2.2, 238, 1, .95, .22], [.6, 238.4, 1.25, 1, .26], [-1, 240.7, 1.2, .95, .27], [1.7, 241.2, 1.05, .95, .3]]) B.flat(P, x, u, rx, ru, WY - .55, h, { n: 9, wet: WY + .1, tone: 1.05 + r() * .25 });
  for (const u of [230.1, 242.9]) H.box(-HWAY(u) - .22, HWAY(u) + .22, -.1, .52, P.z(u) - .06, P.z(u) + .06, W.WOOD, C.plank2, 'FB');
  // the footbridge: two bowed girders of dark steel, boards across, thin rails; on a foot of concrete at each bank and two pairs of legs
  { const c = 252, d = 280, x = e => u => X(u) + e * (HWAY(u) + .22); deck(P, c, d, { free: 1, deep: .3 }); for (const e of [-1, 1]) { P.wall(c, d, u => x(e)(u) - e * .18, u => Y(u) - .82, u => Y(u) - .26, -e, W.PLAIN, C.steel, H, 2); for (let u = c + 3.5; u < d; u += 7) P.hard(x(e)(u) - e * .06, u, .06, 3.5, Y(u), Y(u) + .98); for (const u of [259.4, 272.6]) H.rod([x(e)(u) - e * .3, -.95, P.z(u)], [x(e)(u) - e * .3, Y(u) - .5, P.z(u)], .13, W.PLAIN, C.steel, 8); }
    P.roof(c + .6, d - .6, u => -HWAY(u) - .1, u => HWAY(u) + .1, u => Y(u) - .3, W.WOOD, mul(C.beam, .6), 2); for (const u of [259.4, 272.6]) H.box(-3.2, 3.2, Y(u) - 1.02, Y(u) - .8, P.z(u) - .1, P.z(u) + .1, W.PLAIN, C.steel); for (const [p, q] of [[c - .5, c + .7], [d - .7, d + .5]]) H.box(-3.7, 3.7, -1, .16, P.z(q), P.z(p), W.CONC, C.conc, 'FBRL'); }
  belt(P, a, b, 36, 70, 14); stones(P, a, b, 13); lilies(P, a, b, 15); for (const [x, s] of [[9.5, 1], [-12, -1]]) GR.willow(P, x * 1.9, ground(x * 1.9, x > 0 ? 288 : 214), x > 0 ? 288 : 214, 8.2, 4, B.TINT.willow, { lean: s * .6, boughs: 8, low: () => .6 });
  GR.herbs(P, F => { reeds(F, P, P.mob ? 330 : 560, beside(204, 231, 4.4), 1.75, 99); reeds(F, P, P.mob ? 110 : 190, beside(243, 263, 4.6), 1.6, 99); reeds(F, P, P.mob ? 60 : 110, beside(268, 284, 5), 1.5, 99); reeds(F, P, P.mob ? 240 : 460, clumps(a, 288), 1.9); for (let i = 0; i < 44; i++) { const u = 231.6 + r() * 11, x = (r() - .5) * 7.4, t = .7 + r() * .3; if (Math.abs(x) > 2.6 || r() < .3) F.tuft(x, WY - .1, P.z(u), .5, .5 + r() * .25, Math.floor(r() * 4), [t * .6, t * .92, t * .46], r() * 3, .1); } }, 100);
  B.birds(P, false, [[8, WY, 244], [9.2, WY, 245.4], [-11, WY, 228], [-7, WY, 259], [-8, WY, 260.4]], { near: 15 }); B.birds(P, true, [[-9.4, WY - .1, 248, 1.2, -1]], { near: 24 });
}
/* ---------- the pergola and the learning centre ---------- */
const PERG = [311, 327];
function pergola(P) {
  const { K, H, D, L } = P, r = P.r, [u0, u1] = PERG, um = 319, y0 = Y(um), cu = [u0 + .5, u0 + 5.5, u1 - 5.5, u1 - .5];
  P.floor(u0 - 1.35, u1 + .6, -4.75, 4.75, u => Y(u) + .016, G.WEAVE, C.block); for (const s of [-1, 1]) P.floor(u0 - 1.35, u1 + .6, s > 0 ? 4.75 : -4.95, s > 0 ? 4.95 : -4.75, u => Y(u) + .03, G.GRAIN, C.kerb); for (const u of [u0 - 1.4, u1 + .5]) P.floor(u, u + .2, -4.95, 4.95, u => Y(u) + .032, G.GRAIN, C.kerb);
  for (const s of [-1, 1]) { for (const u of cu) { P.box(H, s * 4.2, u, .08, .08, y0 - .1, y0 + 3.42, W.PLAIN, C.steel, 'FBRL'); P.box(D, s * 4.2, u, .15, .15, y0, y0 + .07, W.PLAIN, C.steel); P.hard(s * 4.2, u, .2, .2, y0, y0 + 3.6, 'pole'); } P.box(H, s * 4.2, um, .06, 8.4, y0 + 3.42, y0 + 3.62, W.PLAIN, C.steel, 'FBRLTD');
    for (let k = 0; k < 3; k++) { const a = cu[k] + .5, b = cu[k + 1] - .5, m = (a + b) / 2, h = (b - a) / 2; for (let i = 0; i < 3; i++) P.box(H, s * (4.06 + i * .15), m, .06, h, y0 + .42, y0 + .46, W.WOOD, mul(C.slat, .9 + r() * .2)); for (const e of [-h + .4, h - .4]) P.box(D, s * 4.2, m + e, .2, .05, y0, y0 + .42, W.CONC, C.conc, 'FBRL'); } }
  for (let u = u0 - .1; u < u1 + .2; u += P.mob ? .52 : .4) P.box(H, 0, u, 4.75, .04, y0 + 3.62, y0 + 3.78, W.WOOD, mul(C.timber, .8 + r() * .35), 'FBTDRL');
  for (const [x, u, rx, ru, n] of [[-3.5, u0 + 3, 1.7, 2.6, 44], [3.7, u1 - 4, 1.4, 3, 44], [-2.6, u1 - 2.4, 1.5, 1.6, 22]]) T.vine(P, x, y0 + 3.86, P.z(u), rx, .2, ru, P.mob ? n * .6 | 0 : n, 1, .34, [.75, .95, .5]);
}
const cell = k => { const u = k % 4 / 4, v = (k >> 2) / 2; return [u + .006, v + .49, u + .244, v + .49, u + .244, v + .01, u + .006, v + .01]; };
// a long low house of three floors: glass at its foot set back behind thin columns, above it a box of upright timber slats with long windows in it, a greenhouse at the near end, shrubs on the roof behind a rail; boards before its door
function centre(P) {
  const { H, D, K, L } = P, r = P.r, [x0, x1, u0, u1] = CENTRE, w = (u1 - u0) / 2, y = .5, g = 4, t = 8.4; P.floor(u0 + 2, u1, x0 - 4.4, x0 + 2.2, y + .01, G.PLANK, C.plank, 1.2); P.wall(u0 + 2, u1, x0 - 4.4, .2, y + .01, 1, W.WOOD, C.plank2); P.box(H, (x0 + x1) / 2 + 1, (u0 + u1) / 2, (x1 - x0) / 2 - 1, w - .4, 0, y + t, W.CONC, C.conc, 'FBR');
  P.on(P.frame(1, x0, (u0 + u1) / 2, y), () => {
    for (let x = -w + .6; x < w - 1; x += 2.52) { const q = Math.min(w - .5, x + 2.52); H.quad([x, 0, -2.2], [q, 0, -2.2], [q, g, -2.2], [x, g, -2.2], PANE, [1, 1, 1], cell(Math.floor(r() * 8))); D.box(x - .035, x + .035, 0, g, -2.2, -2.08, W.PLAIN, C.white, 'FRL'); } D.box(-w, w, 2.7, 2.78, -2.2, -2.1, W.PLAIN, C.white, 'FTD'); H.box(-w, w, g, g + .35, -2.3, .06, W.PLAIN, C.white, 'FRLD');
    for (let x = -w + 1.4; x < w; x += 6.6) H.rod([x, 0, -.4], [x, g, -.4], .13, W.PLAIN, C.white, 9);
    // the box: its wall, dark between the slats; windows a storey high here and there
    H.box(-w, w, g + .35, t, -2, -.02, W.PLAIN, hex('#38332c'), 'FRL'); const win = [[-15, -7.5], [-1, 4], [10.5, 16.5]]; for (const [a, b] of win) for (let i = 0, n = Math.round((b - a) / 2.5); i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); H.quad([p, g + .75, .02], [q, g + .75, .02], [q, t - .3, .02], [p, t - .3, .02], PANE, [1, 1, 1], cell(Math.floor(r() * 8))); D.box(p - .04, p + .04, g + .75, t - .3, .02, .12, W.PLAIN, C.dark, 'FRL'); }
    for (let x = -w; x <= w; x += P.mob ? .56 : .38) if (!win.some(([a, b]) => x > a - .1 && x < b + .1)) H.box(x - .05, x + .05, g + .3, t + .05, .04, .22, W.WOOD, mul(C.timber, .85 + r() * .35), 'FRL'); H.box(-w - .1, w + .1, t, t + .32, -2, .3, W.PLAIN, C.white, 'FRLTD');
    for (let x = -w + .4; x < w; x += 2.1) D.box(x - .02, x + .02, t + .3, t + 1.3, -.5, -.46, W.PLAIN, C.steel, 'FRL'); D.box(-w + .4, w, t + 1.26, t + 1.32, -.52, -.44, W.PLAIN, C.steel);
    // the greenhouse, white bars and panes, half round over the end of the house
    { const a = 13.4, b = w - .3, n = 7, R0 = 2.7, at = i => { const q = Math.PI * i / n; return [-3.6 + Math.cos(q) * R0, t + .3 + Math.sin(q) * R0 * .95]; }; for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1); H.quad([a, p[1], p[0]], [b, p[1], p[0]], [b, q[1], q[0]], [a, q[1], q[0]], W.PLAIN, hex('#93a8a4')); for (let x = a; x <= b + .01; x += (b - a) / 4) D.rod([x, p[1], p[0]], [x, q[1], q[0]], .04, W.PLAIN, C.white, 4); D.rod([a, p[1], p[0]], [b, p[1], p[0]], .025, W.PLAIN, C.white, 4); } }
  }, [H, D]);
  // the end one sees across the pond: glass below, slats above, a tall window
  P.on(P.frame(0, (x0 + x1) / 2 + 1, u0 + .4, y), () => {
    const q = (x1 - x0) / 2 - 1; for (let x = -q; x < q - .1; x += 2.5) { const e = Math.min(q, x + 2.5); H.quad([x, 0, .03], [e, 0, .03], [e, g, .03], [x, g, .03], PANE, [1, 1, 1], cell(Math.floor(r() * 8))); D.box(x - .04, x + .04, 0, g, .03, .12, W.PLAIN, C.white, 'FRL'); }
    H.box(-q - 1, q, g, g + .35, 0, .3, W.PLAIN, C.white, 'FRLTD'); H.box(-q - 1, q, g + .35, t, .02, .04, W.PLAIN, hex('#38332c'), 'F'); for (let i = 0; i < 2; i++) H.quad([1.2 + i * 2.5, g + .75, .06], [3.7 + i * 2.5, g + .75, .06], [3.7 + i * 2.5, t - .3, .06], [1.2 + i * 2.5, t - .3, .06], PANE, [1, 1, 1], cell(2 + i * 3)); for (let x = -q - .9; x <= q; x += P.mob ? .56 : .38) if (x < 1.1 || x > 6.3) H.box(x - .05, x + .05, g + .3, t + .05, .05, .22, W.WOOD, mul(C.timber, .85 + r() * .35), 'FRL'); H.box(-q - 1.1, q + .1, t, t + .32, -.3, .3, W.PLAIN, C.white, 'FRLTD');
  }, [H, D]);
  for (let i = 0; i < 7; i++) { const u = u0 + 12 + i * 4 + r(), q = .5 + r() * .35; L.dome(x0 + 1.8, y + t + .4 + q * .3, P.z(u), q * 1.2, q, q * 1.2, 12, i % 3 ? 1 : 4, .5, r, { seg: 5, ring: 2, tint: [.66, .86, .46] }); }
  P.floor(u0, u1, x0 + 1.9, x1, y + t + .02, G.GRASS, mul(C.lawn2, .9), 8);
}
function hall(P) {
  const { D } = P, r = P.r, a = 280, b = 362; lawns(P, a, b); path(P, a, PERG[0] - 1.4); path(P, PERG[1] + .7, b); pond(P, 292, 326); pergola(P); centre(P);
  for (const [x, u] of [[-5.2, 288], [5.4, 290.5], [5.3, 299], [-5.4, 303], [-5.4, 333], [5.5, 336], [-5.6, 343.5], [5.7, 347], [-5.8, 354], [5.9, 357.6]]) staked(P, x, u, .85); for (const [s, u] of [[-1, 295], [1, 306], [1, 341.5], [-1, 348.6]]) post(P, s * (HWAY(u) + .75), u, Y(u), -s); solar(P, HWAY(331) + .8, 331, Y(331), -1); arm(P, HWAY(306) + .75, 306, Y(306), -1);
  clipped(P, 283, 289, u => HWAY(u) + 2.4, 3); clipped(P, 283, 288, u => -HWAY(u) - 2.2, 1); clipped(P, 291.5, 298, u => HWAY(u) + 1.6, 1); clipped(P, 296.5, 302, u => -HWAY(u) - 1.5, 2); clipped(P, 328.6, 335, u => HWAY(u) + 1.7, 1); clipped(P, 344, 353.4, u => -HWAY(u) - 1.6, 1); clipped(P, 344.4, 353, u => -HWAY(u) - 2.5, 1); clipped(P, 349, 356, u => HWAY(u) + 1.5, 2);
  bench(P, -(HWAY(338) + 1), 338, Y(338), -1); bench(P, HWAY(344) + 1, 344, Y(344), 1); pines(P, [[-9.8, 336.5, 13, .4], [-12, 340, 14, -.4], [-9.4, 343, 12.2, .3], [9.6, 292.5, 12.6, -.5], [11.6, 295.4, 13.4, .4]]);
  // the lawn for an afternoon: sun shades, mats
  for (const [x, u, c, t] of [[-15, 331, '#b9b39c', 1.2], [-19.5, 345, '#7f927c', 1.5], [-13.5, 356, '#a99a80', 1.1]]) { shade(P, x, u, hex(c), t); mat(P, x + 2.5, u + .7, 1.9, 1.6, hex(['#7d8fa0', '#8f6a5c', '#7f8f6a'][u % 3])); }
  belt(P, a, b, 46, 74, 10); belt(P, a, b, -72, -26, 16); stones(P, 282, 322, 7); GR.herbs(P, F => { grass(F, P, a, b, P.mob ? 420 : 780, { h: .1, w: 6 }); reeds(F, P, P.mob ? 130 : 260, clumps(280, 322), 1.7); }, 100);
  B.flats(P, 300, 330, [[-128, -106, 236, 258, 58, 1], [-120, -96, 292, 314, 66, 1], [-132, -110, 350, 372, 60, 1]]);
}
/* ---------- the row of metasequoias, the playground, the street ---------- */
function playground(P) {
  const { H, D, K } = P, r = P.r, [x0, x1, u0, u1] = PLAY, y = .56, z = u => P.z(u); P.floor(u0, u1, x0, x1, y, G.GRAIN, hex('#8a6350'), 8); P.floor(u0 + 3, u0 + 11, x0 + 2, x0 + 9, y + .008, G.GRAIN, hex('#5f7d63')); H.box(x0 - .12, x1 + .12, .1, y + .06, z(u1) - .12, z(u1), W.STONE, C.kerb, 'FBT'); H.box(x0 - .12, x1 + .12, .1, y + .06, z(u0), z(u0) + .12, W.STONE, C.kerb, 'FBT'); for (const x of [x0 - .06, x1 + .06]) H.box(x - .06, x + .06, .1, y + .06, z(u1), z(u0), W.STONE, C.kerb, 'RLT');
  const grn = hex('#4a6b58'), yel = hex('#b98a3c'), red = hex('#9a4a38'), steel = C.zinc;
  // two little towers joined by a bridge, a slide, a ladder
  for (const [cx, cu, h] of [[x0 + 4, u0 + 5, 1.5], [x0 + 8, u0 + 5, 1.2]]) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) H.rod([cx + i * .8, y, z(cu + j * .8)], [cx + i * .8, y + 3.1, z(cu + j * .8)], .055, W.PLAIN, grn, 6); H.box(cx - .85, cx + .85, y + h - .06, y + h, z(cu) - .85, z(cu) + .85, W.PLAIN, yel, 'FBRLTD'); for (const s of [-1, 1]) { H.quad(...(s > 0 ? [[cx + 1.05, y + 2.95, z(cu) + 1.05], [cx + 1.05, y + 2.95, z(cu) - 1.05], [cx, y + 3.75, z(cu) - 1.05], [cx, y + 3.75, z(cu) + 1.05]] : [[cx - 1.05, y + 2.95, z(cu) - 1.05], [cx - 1.05, y + 2.95, z(cu) + 1.05], [cx, y + 3.75, z(cu) + 1.05], [cx, y + 3.75, z(cu) - 1.05]]), W.PLAIN, red); H.box(cx - .8, cx + .8, y + h + .1, y + h + .75, z(cu + s * .8) - .02, z(cu + s * .8) + .02, W.PLAIN, s > 0 ? yel : grn, 'FBT'); }
    H.quad([cx - 1.05, y + 2.95, z(cu) + 1.05], [cx + 1.05, y + 2.95, z(cu) + 1.05], [cx, y + 3.75, z(cu) + 1.05], [cx, y + 3.75, z(cu) + 1.05], W.PLAIN, mul(red, .8)); }
  H.box(x0 + 4.8, x0 + 7.2, y + 1.2, y + 1.26, z(u0 + 5) - .45, z(u0 + 5) + .45, W.WOOD, C.plank, 'FBTD'); for (const e of [-.45, .45]) D.rod([x0 + 4.8, y + 2, z(u0 + 5 + e)], [x0 + 7.2, y + 1.9, z(u0 + 5 + e)], .025, W.PLAIN, steel, 4);
  { const X0 = x0 + 3.2, q = [[X0, 1.5], [X0 - .9, 1], [X0 - 1.9, .42], [X0 - 2.7, .26]]; for (let i = 0; i < 3; i++) { const [a, h] = q[i], [b, k] = q[i + 1], Z = z(u0 + 5); H.quad([b, y + k, Z + .28], [a, y + h, Z + .28], [a, y + h, Z - .28], [b, y + k, Z - .28], W.PLAIN, yel); for (const s of [-.3, .3]) for (const t of [1, -1]) { const e = [[b, y + k - .06, Z + s], [a, y + h - .06, Z + s], [a, y + h + .18, Z + s], [b, y + k + .18, Z + s]]; H.quad(...(t > 0 ? e : [e[1], e[0], e[3], e[2]]), W.PLAIN, red); } } }
  for (let i = 0; i < 5; i++) D.rod([x0 + 8.4 + i * .16, y + 1.1 - i * .25, z(u0 + 5.4)], [x0 + 8.4 + i * .16, y + 1.1 - i * .25, z(u0 + 4.6)], .025, W.PLAIN, steel, 4);
  // two swings
  { const a = x0 + 2.4, b = x0 + 7.4, v = u0 + 15.5; for (const x of [a, b]) for (const s of [-1, 1]) H.rod([x, y, z(v + s * 1.05)], [x, y + 2.5, z(v)], .05, W.PLAIN, grn, 6); H.rod([a, y + 2.5, z(v)], [b, y + 2.5, z(v)], .055, W.PLAIN, grn, 6); for (const x of [a + 1.5, a + 3.5]) { for (const e of [-.22, .22]) D.rod([x + e, y + .48, z(v)], [x + e, y + 2.5, z(v)], .012, W.PLAIN, steel, 3); H.box(x - .24, x + .24, y + .44, y + .48, z(v) - .1, z(v) + .1, W.PLAIN, C.dark); } }
}
function last(P) {
  const { K, H, D } = P, r = P.r, a = 362, b = 436; lawns(P, a, b); path(P, a, b); playground(P);
  // metasequoias in a row to the left, close by the way, a second row behind them
  let k = 0; for (let u = 366; u < 434; u += 4.4 + r() * .5, k++) { const x = -(HWAY(u) + 1.15 + r() * .2); GR.spire(P, x, ground(x, u), u, 13.4 + r() * 2.4, 2.15 + r() * .3, P.mob ? 62 : 78, blend([1.15, 1.4, .56], [1.3, 1.42, .5], r()), { low: 2.9, sides: 6 }); P.hard(x, u, .26, .26, 0, 4, 'tree'); if (k % 2) { const x2 = -(11.6 + r()); GR.spire(P, x2, ground(x2, u + 2), u + 2, 13 + r() * 3, 2.4, P.mob ? 34 : 48, [1.08, 1.28, .52], { low: 2.2, sides: 5 }); } }
  for (const u of [368, 378, 408.5, 418, 428]) staked(P, HWAY(u) + 1.9 + (u % 3) * .3, u, .9); for (const [x, u, sy] of some(P, [[13, 372, 1.05], [16, 379, 1], [14, 411, 1.1], [12.6, 420, 1], [18, 426, 1.1]])) crown(P, x, u, sy); for (const u of [373, 396, 413.5, 431]) post(P, HWAY(u) + .75, u, Y(u), -1); solar(P, HWAY(384.5) + .8, 384.5, Y(384), -1);
  clipped(P, 386, 395, u => HWAY(u) + 1.7, 1); clipped(P, 398, 405, u => HWAY(u) + 1.7, 1); clipped(P, 420, 427, u => HWAY(u) + 1.6, 2); clipped(P, 420.4, 426.6, u => HWAY(u) + 2.5, 2); for (const u of [370.6, 382, 406.5, 424.6]) bench(P, HWAY(u) + (u > 420 ? 3.4 : 1), u, Y(u), 1);
  belt(P, 366, 432, 28, 66, 14); belt(P, 366, 432, -72, -17, 20); GR.herbs(P, F => grass(F, P, a, 434, P.mob ? 420 : 780, { h: .1, w: 6 }));
  // the pavement and the street
  for (const [x0, x1, y] of [[-72, -4.5, .15], [-4.5, 4.5, .022], [4.5, 62, .15]]) { P.floor(436, 438.6, x0, x1, y, G.WEAVE, C.block); P.floor(438.6, 438.85, x0, x1, y + .01, G.GRAIN, C.kerb); H.box(x0, x1, -.12, y, P.z(436.02), P.z(435.98), W.STONE, C.kerb, 'F'); } for (const s of [-1, 1]) H.box(Math.min(s * 4.5, s * 4.52), Math.max(s * 4.5, s * 4.52), 0, .15, P.z(438.85), P.z(436), W.STONE, C.kerb, s > 0 ? 'L' : 'R'); P.floor(438.6, LEN + .05, -72, 62, .008, G.ASPH, C.asph, 4); for (const x of [-72, 5.2]) P.floor(444.4, 444.56, x, x + (x < 0 ? 66 : 56), .02, G.GRAIN, C.line);
  // low walls of granite to sit on at both sides of the way in, box behind them; the park's plan on two posts
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const x = s * (6.2 + i * 1.8); H.box(x - .88, x + .88, 0, .62, P.z(435.4) - .24, P.z(435.4) + .24, W.STONE, mul(C.granite, .9 + r() * .15), 'FBRLT'); } P.hard(s * 10.7, 435.4, 5.4, .26, 0, .62, 'wall'); T.hedge(P, s > 0 ? 5.6 : -16, s > 0 ? 16 : -5.6, 433.4, 434.5, .1, .7, [.72, .92, .52]); for (const x of [4.6, 6.2, 7.8]) { H.rod([s * x, .1, P.z(438)], [s * x, .92, P.z(438)], .06, W.PLAIN, C.zinc, 8); D.rod([s * x, .74, P.z(438)], [s * x, .82, P.z(438)], .063, W.PLAIN, hex('#c9a53a'), 8); } }
  { const x = 7.6, u = 430.6, y = ground(x, u), z = P.z(u); for (const e of [-.78, .78]) H.rod([x + e, y - .1, z], [x + e, y + 2.15, z], .045, W.PLAIN, C.pole, 7); H.box(x - .82, x + .82, y + .86, y + 2.06, z - .05, z, W.PLAIN, C.pole); HM.sign(P, S, 'plan', P.frame(0, x, u), 0, y + .9, 1.5, 1.12, .012); P.hard(x, u, .85, .1, y, y + 2.1); }
  row(P, 200, LEN, [[-104, -74, 214, 48, 'navy'], [-146, -114, 224, 40, 'sky'], [-188, -156, 222, 50, 'grid'], [-232, -202, 216, 42, 'sky'], [-274, -244, 219, 36, 'grid']]);
}
export const pieces = [[0, 62, leapOff], [62, 116, crests], [116, 206, pondside], [206, 280, deckway], [280, 362, hall], [362, LEN, last]].map(([a, b, f]) => [a, b, HM.tidy(P => { f(P); GR.done(P, GR.leafy('brook', 0xffffff)); HM.towersUp(P); })]);
export const roof = u => u > PERG[0] - .2 && u < PERG[1] + .2 ? 3.45 : undefined;
export const rails = [...FENCE.map(([u, len]) => ({ u, len, x: EDGE, h: .9, name: '연못가 울타리', kind: 'log' })), ...[3.42, -3.42].map(x => ({ u: 253, len: 26, x, h: 1.08, name: '다리 난간' }))];
export const folk = [
  { u: 15.6, x: -10, y: 3.46, lo: -16, hi: -3 }, { u: 16.6, x: 9, y: 3.46, lo: 2, hi: 17 }, { u: 51, x: 8.8, y: ground(8.8, 51), at: 's', yaw: 1.2 }, { u: 89.6, x: 12.4, y: ground(12.4, 89.6), at: 's' }, { u: 102.4, x: -12, y: ground(-12, 102.4), at: 's', yaw: 2.2 }, { u: 86, x: -14, y: ground(-14, 86), v: 1.1 },
  { u: 132, x: 8.6, y: ground(8.6, 132), v: 1.2, at: 'e' }, { u: 141.4, x: 7, y: ground(7, 141.4), at: 's', yaw: 1.5 }, { u: 160, x: 9, y: ground(9, 160), v: 1.2, at: 'j' }, { u: 165.4, x: -6.4, y: ground(-6.4, 165.4), at: 's', yaw: -1.4 }, { u: 180, x: 8.4, y: ground(8.4, 180), v: -1.2 }, { u: 193, x: 8, y: ground(8, 193), at: 's', yaw: 1.4 },
  { u: 301, x: 11.6, y: .52, at: 's', yaw: 1.4 }, { u: 332, x: 11.4, y: .52, v: -1.2 }, { u: 333.6, x: -12.4, y: ground(-12.4, 333.6), at: 's', yaw: 2 }, { u: 347.4, x: -16.4, y: ground(-16.4, 347.4), at: 's' }, { u: 359, x: -11, y: ground(-11, 359), at: 's', yaw: 1 },
  { u: 372, x: 9, y: ground(9, 372), v: 1.1, at: 'e' }, { u: 391, x: 12.4, y: .57, at: 's', yaw: 1.2 }, { u: 397, x: 9.4, y: ground(9.4, 397), v: -1.2 }, { u: 441, x: -12, y: .16, lo: -20, hi: -7 }
];
/* ---------- what is in the way ---------- */
export const things = {
  seedlings: { dim: [.95, .4, .5], n: 3, say: '모종 상자에 걸림', why: ['모종 상자에 걸림', '낮은 모종 상자는 살짝 뛰면 넘어갑니다.'], en: ['Caught on a seedling crate', 'Caught on a seedling crate', 'A low crate of seedlings takes only a small jump.'], make(K, r) { for (const [x, z] of [[-.46, 0], [.46, 0]]) { const c = r() < .5 ? hex('#3c4440') : hex('#59604f'); K.box(x - .44, x + .44, 0, .17, z - .4, z + .4, W.PLAIN, c, 'FBRL'); K.box(x - .41, x + .41, .12, .14, z - .37, z + .37, W.PLAIN, hex('#4a3526'), 'T'); for (let i = 0; i < 20; i++) { const X0 = x - .32 + (i % 5) * .16, Z = z - .27 + Math.floor(i / 5) * .18, h = .27 + r() * .08; K.rod([X0, .13, Z], [X0, h, Z], .02, W.PLAIN, hex(i % 2 ? '#5d8a3a' : '#4f7a34'), 5, .075); if (r() < .3) K.rod([X0, h, Z], [X0, h + .04, Z], .03, W.PLAIN, r() < .5 ? hex('#c9a63c') : hex('#8d6f9a'), 5, .045); } } } },
  roller: { dim: [.55, .6, 1.0], n: 2, say: '손수레에 부딪힘', why: ['손수레 충돌', '풀을 베는 분의 손수레는 옆으로 비켜 가세요.'], en: ['Hit a wheelbarrow', 'Hit a wheelbarrow', 'Ride round the gardener\'s wheelbarrow.'], make(K, r) { const c = hex(['#3f6a52', '#8a5a38'][Math.floor(r() * 2)]); K.quad([-.4, .42, .5], [.4, .42, .5], [.5, .78, .62], [-.5, .78, .62], W.PLAIN, c); K.quad([.4, .42, -.4], [-.4, .42, -.4], [-.5, .78, -.55], [.5, .78, -.55], W.PLAIN, c); for (const s of [-1, 1]) { const q = [[s * .4, .42, s > 0 ? .5 : -.4], [s * .4, .42, s > 0 ? -.4 : .5], [s * .5, .78, s > 0 ? -.55 : .62], [s * .5, .78, s > 0 ? .62 : -.55]]; K.quad(...q, W.PLAIN, mul(c, .85)); K.rod([s * .28, .3, -.5], [s * .32, .72, 1.05], .022, W.PLAIN, HC.zinc, 5); K.rod([s * .3, 0, .5], [s * .3, .42, .4], .022, W.PLAIN, HC.zinc, 5); } K.rod([-.06, .2, -.62], [.06, .2, -.62], .2, W.PLAIN, HC.black, 12);
    K.rod([0, .72, .02], [0, .98, .02], .5, W.PLAIN, hex('#6f8a3e'), 9, .2); for (let i = 0; i < 16; i++) { const a = r() * 6.28, q = r() * .42; K.rod([Math.cos(a) * q, .8, Math.sin(a) * q], [Math.cos(a) * q * 1.3, .96 + r() * .12, Math.sin(a) * q * 1.3], .02, W.PLAIN, hex(i % 3 ? '#7f9a48' : '#a39a5c'), 3, .005); } K.rod([.16, .8, .5], [.3, 1.02, -.7], .016, W.WOOD, HC.wood, 5); } },
  lawnsign: { dim: [.32, .25, 1.45], n: 2, say: '잔디 안내판에 부딪힘', why: ['잔디 안내판 충돌', '잔디 보호 안내판은 옆으로 돌아가 주세요.'], en: ['Hit a lawn sign', 'Hit a lawn sign', 'Ride round the sign that asks for care of the lawn.'], make(K, r) { K.rod([0, 0, 0], [0, .09, 0], .26, W.CONC, HC.stone, 10, .22); K.rod([0, .08, 0], [0, 1, 0], .024, W.PLAIN, HC.zinc, 6); K.box(-.31, .31, .92, 1.42, -.018, .018, W.PLAIN, hex('#3f6a4c'), 'FBRLT'); for (const z of [.019, -.019]) for (const [y, w, h] of [[1.24, .23, .06], [1.12, .2, .035], [1.04, .23, .035]]) K.box(-w, w, y, y + h, Math.min(z, z * 1.1), Math.max(z, z * 1.1), W.PLAIN, hex('#dfe2d4'), z > 0 ? 'F' : 'B'); } },
  boxes: { dim: [.55, .4, .75], n: 2, say: '도시락 가방에 걸림', why: ['소풍 짐에 걸림', '소풍 온 사람들의 짐은 뛰어넘거나 비켜 가세요.'], en: ['Caught on a picnic bag', 'Caught on the picnic things', 'Jump the picnic things or go round them.'], make(K, r) { const c = [hex('#4a6a80'), hex('#8f5a4a')][Math.floor(r() * 2)]; K.box(-.5, .06, 0, .4, -.22, .22, W.PLAIN, c, 'FBRLT'); K.box(-.52, .08, .4, .47, -.24, .24, W.PLAIN, hex('#cfcbbd'), 'FBRLT'); K.box(-.3, -.14, .47, .55, -.05, .05, W.PLAIN, hex('#b8b4a8'), 'FBRLT'); K.box(.12, .52, 0, .3, -.18, .2, W.WOOD, HC.wood, 'FBRLT'); K.rod([.14, .3, 0], [.32, .56, 0], .015, W.WOOD, HC.woodDark, 4); K.rod([.32, .56, 0], [.5, .3, 0], .015, W.WOOD, HC.woodDark, 4); K.rod([-.2, .55, .02], [.3, .75, .1], .05, W.PLAIN, hex('#a8987a'), 6); } }
};
export const en = { '연못가 울타리': 'Pond fence', '다리 난간': 'Bridge rail' };
export function rows(r) {
  const out = [], any = a => a[Math.floor(r() * a.length)], L = [-2.9, 0, 2.9]; let free = 1;
  // over the crowns: cups along the flight
  for (let i = 0; i < 5; i++) { const u = 11 + i * 5.4, t = (u - 5) / 31.5, y = 12 + 5.5 * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: y - Y(u) + .05 }]); }
  const lane = (u, kinds, o = {}) => { const c = free === 1 ? (r() < .5 ? 0 : 2) : r() < .65 ? 1 : 2 - free; free = c; const t = [0, 1, 2].filter(i => i !== c), hop = r() < (o.hop ?? .35); out.push([u, any(kinds), L[t[0]] * (o.k || 1) + (r() - .5) * .4]); out.push(r() < (o.walk ?? .4) ? [u + 3, 'walk', L[t[1]] * (o.k || 1), { to: r() < .5 ? 1 : -1, who: 'park', jog: r() < .6 }] : [u + (r() - .5) * 3, any(kinds), L[t[1]] * (o.k || 1) + (r() - .5) * .4]); if (hop) out.push([u, 'seedlings', L[c] * (o.k || 1), { turn: 0 }]); out.push([u, 'cups', L[c] * (o.k || 1), { n: 4, hop: hop ? 1 : 0 }]); };
  const S = ['seedlings', 'roller', 'lawnsign', 'boxes']; for (const u of [64, 107]) out.push([u, 'cups', L[any([0, 2])] * .8, { n: 5 }]);   // under the crowns and off the crests nothing stands: it would not be seen in time
  // off the two crests the way down is clear: cups along the flight, nothing to land on
  for (const [a, y0, vy, n] of [[45, 5, 3.4, 4], [70, 4.3, 4.4, 5], [95.5, 2.6, 3.4, 3]]) for (let i = 0; i < n; i++) { const t = .12 + i * .15, u = a + t * 32, y = y0 + vy * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: Math.max(.1, y - Y(u) + .3) }]); }
  lane(124, ['boxes', 'roller', 'seedlings']); lane(143, S); lane(161, S); out.push([180, 'cups', any([-1, 1]) * 2.4, { n: 5 }]); lane(200, ['seedlings', 'lawnsign', 'roller'], { k: .8, walk: .5 });
  // on the boards one passes one other; over the water; the bridge's top; past the pergola and the row of trees
  out.push([219, 'walk', any([-1.7, 1.7]), { to: 1, who: 'park', jog: 1 }]); for (let i = 0; i < 4; i++) out.push([232 + i * 3.2, 'cups', 0, { n: 1, y: .5 + Math.sin((i + .6) / 4.2 * Math.PI) * 1.1 }]); for (let i = 0; i < 5; i++) { const u = 264 + i * 5.2, t = (u - 262) / 32, y = 2.9 + 7 * t - 10 * t * t; out.push([u, 'cups', 0, { n: 1, y: Math.max(0, y - Y(u) + .1) }]); }
  lane(315, ['seedlings', 'boxes'], { k: .72, walk: .5 }); lane(340, S, { k: .8 }); lane(362, S, { k: .85 }); lane(384, S, { k: .9 }); lane(405, S, { k: .9 }); lane(425, ['seedlings', 'lawnsign'], { k: .9 }); return out;
}
