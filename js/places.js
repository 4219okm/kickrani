/* 킥라니 — the pictures on the pages: a small painting for each mission and each zone, and the map with the names of its places. All of it is
   drawn here on a canvas the first time a page wants it; nothing is fetched. A painting is laid out on a square of 100 by 100 units (0,0 top left)
   and scaled to what is asked for; the map is drawn from the same OpenStreetMap data as the city from the air (js/skymap.js). */
import * as SM from './skymap.js';
const TAU = Math.PI * 2, LIME = '#a6d608', LITE = '#c8f25a';
const rnd = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
/* ---- the brushes ---- */
const poly = (g, p, c) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); };
const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); r && g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
const disc = (g, x, y, r, c, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const line = (g, p, w, c, cap = 'round') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); };
const fall = (g, y0, y1, cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
const glow = (g, x, y, r, c, k = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.globalAlpha = k; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const sky = (g, cs, to = 100) => { g.fillStyle = fall(g, 0, to, cs); g.fillRect(0, 0, 100, 100); };
// a street's towers: far ones first, each with its lit side and its rows of windows
function tower(g, x, y, w, h, lit, dark, win, side = .34) {
  box(g, x, y - h, w, h, lit); box(g, x + w * (1 - side), y - h, w * side, h, dark);
  g.fillStyle = win; for (let r = y - h + 3; r < y - 3; r += 4.4) { g.fillRect(x + w * .1, r, w * (.8 - side), 1.9); g.globalAlpha = .55; g.fillRect(x + w * (1 - side) + w * .06, r, w * (side - .12), 1.9); g.globalAlpha = 1; }
}
function hills(g, y, amp, c, seed) { const r = rnd(seed), a = r() * 6, b = r() * 6; g.fillStyle = c; g.beginPath(); g.moveTo(0, 100); for (let x = 0; x <= 100; x += 2) g.lineTo(x, y - amp * (.5 + .32 * Math.sin(x * .07 + a) + .18 * Math.sin(x * .17 + b))); g.lineTo(100, 100); g.fill(); }
// a road into the distance: from the horizon at (vx, y) down to the picture's foot
function road(g, vx, y, c, edge, dash, wide = 62) {
  poly(g, [vx - 2, y, vx + 2, y, 50 + wide, 100, 50 - wide, 100], c); poly(g, [vx - 2, y, vx - 1.6, y, 50 - wide + 7, 100, 50 - wide, 100], edge); poly(g, [vx + 1.6, y, vx + 2, y, 50 + wide, 100, 50 + wide - 7, 100], edge);
  for (let i = 0; i < 4; i++) { const f = u => y + (100 - y) * u * u, a = .28 + i * .2, b = a + .1, X = u => vx + (50 - vx) * u * u, w = u => .3 + 2.6 * u * u; poly(g, [X(a) - w(a), f(a), X(a) + w(a), f(a), X(b) + w(b), f(b), X(b) - w(b), f(b)], dash); }
}
function tree(g, x, y, s, a, b, trunk = '#4a3728') { box(g, x - s * .06, y - s * .5, s * .12, s * .5, trunk); for (const [dx, dy, r] of [[-.24, -.62, .27], [.22, -.66, .28], [0, -.9, .3]]) disc(g, x + dx * s, y + dy * s, r * s, a); for (const [dx, dy, r] of [[-.3, -.72, .15], [.12, -.78, .16], [-.06, -1, .17]]) disc(g, x + dx * s, y + dy * s, r * s, b); }
// a hand-off's ring standing on the road, with its light
function ring(g, x, y, r) { g.save(); const q = g.createLinearGradient(0, y - r * 4.4, 0, y); q.addColorStop(0, 'rgba(158,255,20,0)'); q.addColorStop(1, 'rgba(158,255,20,.42)'); g.fillStyle = q; g.fillRect(x - r * .8, y - r * 4.4, r * 1.6, r * 4.4); g.strokeStyle = 'rgba(158,255,20,.35)'; g.lineWidth = r * .5; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, TAU); g.stroke(); g.strokeStyle = '#b9ff3c'; g.lineWidth = r * .2; g.stroke(); g.restore(); }
function cup(g, x, y, s, a = '#ffd23f', b = '#d79a00', lid = '#fff3bf') { poly(g, [x - s * .34, y - s * .42, x + s * .34, y - s * .42, x + s * .24, y + s * .5, x - s * .24, y + s * .5], a); poly(g, [x + s * .1, y - s * .42, x + s * .34, y - s * .42, x + s * .24, y + s * .5, x + s * .06, y + s * .5], b); poly(g, [x - s * .32, y - s * .1, x + s * .32, y - s * .1, x + s * .28, y + s * .24, x - s * .28, y + s * .24], 'rgba(255,255,255,.5)'); box(g, x - s * .4, y - s * .54, s * .8, s * .14, lid, s * .05); }
// the brick shopping street: two rows running to the end, arches with pale rims above, a pale band, dark shops with awnings below, a round bed in the middle. aw: the awnings
function alley(g, cs, brick, pale, glass, aw) {
  sky(g, cs, 60); tower(g, 42, 44, 14, 34, '#e6e2d8', '#b9b3a6', '#5f9a94'); poly(g, [0, 0, 38, 34, 38, 62, 0, 100], brick[0]); poly(g, [100, 0, 64, 34, 64, 62, 100, 100], brick[1]); poly(g, [0, 100, 38, 62, 64, 62, 100, 100], '#b8ad9e'); box(g, 38, 44, 26, 5, '#a4a5a1'); box(g, 38, 50.5, 26, 2, '#a4a5a1');
  for (const m of [0, 1]) { const X = u => m ? 100 - 36 * u : 38 * u, T = (u, v) => 34 * u + v * (100 - 72 * u), at = (u, v) => [X(u), T(u, v)], quad = (a, b, v0, v1, c) => poly(g, [...at(a, v0), ...at(b, v0), ...at(b, v1), ...at(a, v1)], c);
    [[.02, .3], [.38, .58], [.65, .8], [.85, .95]].forEach(([a, b], i) => { const arch = (e, v, c) => { const p = [...at(a - e, .48)]; for (let k = 0; k <= 8; k++) { const t = k / 8; p.push(...at(a - e + (b - a + e * 2) * t, .26 - v - .13 * Math.sin(t * Math.PI))); } poly(g, [...p, ...at(b + e, .48)], c); }; arch(.035, .025, pale); arch(0, 0, glass); quad(a, b, .39, .405, '#1f2327'); quad(a, b, .43, .445, '#1f2327'); quad(a, b, .6, .97, glass); if ((i + m) % 3 !== 2) { const w = (m ? -1 : 1) * 9 * (1 - a * .75), y = T(a, .6), z = T(b, .6); poly(g, [X(a), y, X(b), z, X(b) + w * .7, z + 7 * (1 - b * .7), X(a) + w, y + 9 * (1 - a * .7)], i === 0 && m ? aw[1] : aw[0]); } }); quad(0, 1, .485, .535, pale); }
  disc(g, 50, 68, 3.4, '#4f7a3c'); disc(g, 48.6, 67, 1, '#d9582f'); disc(g, 51.6, 68.6, 1, '#d9582f');
}
// a bus from its side: x, y the foot of its rear end, w long
function bus(g, x, y, w, a, b, win = '#223548') { const h = w * .36; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + w / 2, y + h * .16, w * .52, h * .12, 0, 0, TAU); g.fill(); box(g, x, y - h, w, h, a, h * .14); box(g, x, y - h * .3, w, h * .22, b); box(g, x + w * .04, y - h * .86, w * .92, h * .42, win, h * .06); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + w * .1, y - h * .84, w * .12, h * .38); g.fillRect(x + w * .5, y - h * .84, w * .08, h * .38); g.fillStyle = a; for (const u of [.24, .44, .64]) g.fillRect(x + w * u, y - h * .86, w * .014, h * .42); box(g, x + w * .8, y - h * .86, w * .1, h * .8, 'rgba(255,255,255,.35)', h * .03); for (const u of [.2, .74]) { disc(g, x + w * u, y, h * .19, '#14171c'); disc(g, x + w * u, y, h * .09, '#8d949c'); } }
// the rider, side on, going right: s high
function rider(g, x, y, s, hood = '#c9ccd2', dark = '#22262e') {
  const X = u => x + u * s, Y = v => y - v * s; line(g, [X(-.36), Y(.09), X(.24), Y(.09)], s * .055, '#eef1f4'); line(g, [X(.24), Y(.09), X(.38), Y(.62)], s * .045, '#eef1f4'); line(g, [X(.31), Y(.62), X(.42), Y(.64)], s * .045, dark); for (const u of [-.37, .3]) { disc(g, X(u), Y(.05), s * .06, '#14171c'); disc(g, X(u), Y(.05), s * .025, LIME); }
  line(g, [X(-.24), Y(.13), X(-.14), Y(.32), X(-.2), Y(.5)], s * .1, dark); line(g, [X(-.02), Y(.13), X(.04), Y(.32), X(-.16), Y(.5)], s * .1, dark); line(g, [X(-.18), Y(.52), X(-.03), Y(.76)], s * .18, hood); line(g, [X(-.02), Y(.74), X(.14), Y(.62), X(.34), Y(.65)], s * .075, hood); disc(g, X(.05), Y(.92), s * .095, '#fff'); box(g, X(.05), Y(.92), s * .1, s * .05, '#26303a', s * .02);
}
function stream(g, y, a, b) { g.fillStyle = fall(g, y, 100, [a, b]); g.fillRect(0, y, 100, 100 - y); }
const ripples = (g, y0, y1, n, c, seed) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * r(), w = 4 + r() * 14 * (y - y0 + 6) / (y1 - y0); line(g, [r() * 100 - w / 2, y, r() * 100 * 0 + (r() * 100), y], .1, 'transparent'); const x = r() * 100; line(g, [x, y, x + w, y], .8, c); } };
function reeds(g, y, h, n, cs, seed) { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = r() * 104 - 2, k = h * (.6 + r() * .5), b = (r() - .5) * 7; g.strokeStyle = cs[i % cs.length]; g.lineWidth = .9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - k * .6, x + b, y - k); g.stroke(); } }

/* ---- the paintings ---- */
const DAYSKY = ['#3f93d8', '#9fd0ee', '#eaf4f2'];
const ART = {
  '1-1'(g) {   // the wide street in the morning, a ring at the stop, the laptop to hand over
    sky(g, DAYSKY, 62); glow(g, 78, 20, 40, 'rgba(255,246,210,.9)'); hills(g, 56, 10, '#86a9a4', 3);
    tower(g, 2, 60, 17, 44, '#dfe5ea', '#aab6c2', '#6d8ea8'); tower(g, 21, 60, 12, 30, '#c9b8a2', '#9c8a74', '#6f7f8d'); tower(g, 66, 60, 13, 34, '#cdd8df', '#96a6b4', '#5f83a1'); tower(g, 81, 60, 19, 50, '#e9e4da', '#b9b0a0', '#7d93a4');
    road(g, 50, 58, '#4b5059', '#c9ccce', '#f2f4f5'); tree(g, 8, 78, 26, '#4f8f4a', '#79b45c'); tree(g, 94, 76, 24, '#4f8f4a', '#79b45c'); ring(g, 67, 74, 9);
    g.save(); g.translate(37, 72); g.rotate(-.1); box(g, -17, -21, 34, 23, '#2b3340', 2.6); box(g, -14.6, -18.6, 29.2, 18, '#74d2ff', 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(-14, -1); g.lineTo(-4, -18.6); g.lineTo(5, -18.6); g.lineTo(-5, -1); g.fill(); poly(g, [-17, 2, 17, 2, 23, 9, -23, 9], '#dfe5ea'); poly(g, [-23, 9, 23, 9, 22, 11, -22, 11], '#a9b4bf'); g.restore();
  },
  '1-2'(g) {   // a bus pulling in, one stop after another
    sky(g, ['#59a6dd', '#bfe0ee', '#f3f1e2'], 70); tower(g, 4, 66, 22, 42, '#d7dfe5', '#a4b1bd', '#6f90a8'); tower(g, 29, 66, 15, 28, '#cbb7a0', '#9f8c77', '#77858f'); tower(g, 74, 66, 24, 50, '#e5e7e6', '#b1babd', '#7a97ab');
    box(g, 0, 66, 100, 34, '#c8c6bf'); box(g, 0, 76, 100, 24, '#474c55'); for (const x of [4, 38, 72]) box(g, x, 88, 20, 2.6, '#eef0f1'); tree(g, 90, 70, 26, '#5a9a4e', '#86bd62');
    box(g, 3, 30, 40, 4, '#2f6d50', 1); box(g, 6, 34, 1.8, 34, '#5a636c'); box(g, 38, 34, 1.8, 34, '#5a636c'); box(g, 9, 38, 27, 20, 'rgba(180,215,230,.55)'); box(g, 10, 60, 24, 3, '#8a6a48'); bus(g, 26, 80, 70, '#3f9b4f', '#f4f6f2'); disc(g, 14, 20, 9, '#1f6fd1'); box(g, 13, 28, 2, 6, '#5a636c'); box(g, 9.4, 16.4, 9.2, 6, '#fff', 1.4); disc(g, 11.6, 23.2, 1.2, '#fff'); disc(g, 16.4, 23.2, 1.2, '#fff');
  },
  '1-3'(g) {   // over the bus in the evening
    sky(g, ['#2c3a78', '#a35e94', '#ff9a63', '#ffd08a'], 78); disc(g, 80, 58, 12, '#fff1c2'); glow(g, 80, 58, 40, 'rgba(255,210,140,.8)'); hills(g, 70, 12, '#6a3f6d', 8); for (const [x, w, h] of [[2, 12, 34], [16, 9, 24], [60, 8, 20], [88, 12, 30]]) box(g, x, 74 - h, w, h, '#4b2f5e');
    box(g, 0, 74, 100, 26, '#3a2f49'); box(g, 0, 74, 100, 1.4, '#ffb27a'); poly(g, [0, 84, 27, 84, 27, 66], '#ffc83a'); poly(g, [0, 84, 27, 84, 27, 66, 25, 66], '#c98a12'); for (let i = 0; i < 4; i++) poly(g, [5 + i * 6, 84, 8 + i * 6, 84, 8 + i * 6, 79 - i * 4, 5 + i * 6, 81 - i * 4], '#2a2238'); bus(g, 40, 86, 56, '#d9423a', '#f6efe4', '#38284a');
    g.setLineDash([2.4, 3]); line(g, [], 1, '#fff'); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(27, 62); g.quadraticCurveTo(48, 12, 90, 50); g.stroke(); g.setLineDash([]); g.save(); g.translate(56, 34); g.rotate(-.12); rider(g, 0, 8, 30); g.restore();
  },
  '1-4'(g) {   // the golden cup over the road at dusk
    sky(g, ['#5b4a8f', '#d6779a', '#ffb36b', '#ffe1a0'], 66); glow(g, 50, 46, 54, 'rgba(255,220,120,.95)'); tower(g, 0, 64, 20, 46, '#7a5478', '#573a5e', '#ffd58a'); tower(g, 80, 64, 20, 52, '#7a5478', '#573a5e', '#ffd58a'); box(g, 22, 44, 9, 20, '#8a5f80'); box(g, 69, 40, 9, 24, '#8a5f80');
    road(g, 50, 62, '#4a3d59', '#c99a76', '#ffdf9a'); for (const [x, y, s] of [[26, 84, 1], [74, 88, 1.15]]) { box(g, x - 9 * s, y - 9 * s, 18 * s, 9 * s, '#23202c', 2); box(g, x - 7 * s, y - 14 * s, 14 * s, 6 * s, '#2f2b3a', 2); for (const d of [-7, 4.6]) box(g, x + d * s, y - 6.4 * s, 3 * s, 2 * s, '#ff4a4a', .6); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, [50 + Math.cos(a) * 25, 44 + Math.sin(a) * 25, 50 + Math.cos(a) * 31, 44 + Math.sin(a) * 31], 1.8, 'rgba(255,240,180,.9)'); } cup(g, 50, 45, 36);
  },
  // the runs through the places (js/roomruns.js)
  R1(g) {   // noon in the brick shopping street
    alley(g, ['#5fb0e6', '#cfeaf5'], ['#b5694a', '#a65c40'], '#ddd3c3', '#2c3136', ['#e8822a', '#cf3b2e']); ring(g, 52, 74, 9); rider(g, 38, 96, 32);
  },
  R2(g) {   // the same street at dusk, cups on both sides of the beds
    alley(g, ['#4b3a7c', '#ef8f73'], ['#7d4644', '#6d3b3e'], '#cbb0a6', '#e9b765', ['#c9692c', '#a83440']); glow(g, 50, 60, 40, 'rgba(255,200,110,.6)'); cup(g, 38, 76, 13); cup(g, 57, 62, 8); cup(g, 64, 86, 24);
  },
  R3(g) {   // from roof to roof into the sunset
    sky(g, ['#4c3b86', '#e0687a', '#ffb25e', '#ffe3a1'], 74); glow(g, 60, 52, 50, 'rgba(255,220,140,.95)'); disc(g, 60, 52, 9, '#fff2c4'); for (const [x, w, h] of [[2, 12, 20], [17, 9, 14], [74, 11, 18], [88, 12, 28]]) box(g, x, 74 - h, w, h, '#7b4a77');
    box(g, 0, 72, 37, 28, '#5a3550'); box(g, 0, 70, 39, 4, '#e8c39c'); box(g, 66, 76, 34, 24, '#4b2c48'); box(g, 64, 74, 36, 4, '#e8c39c'); g.fillStyle = '#ffd98a'; for (const [x, y] of [[6, 80], [16, 80], [26, 80], [6, 89], [26, 89], [72, 84], [83, 84], [93, 92], [72, 92]]) g.fillRect(x, y, 5, 4);
    box(g, 6, 58, 10, 12, '#dfe6ea', 2); box(g, 6, 56, 10, 3, '#b9c4cc', 1); ring(g, 82, 62, 8); g.save(); g.translate(48, 52); g.rotate(-.2); rider(g, 0, 8, 30, '#8f7f9f', '#1b1230'); g.restore();
  },
  R4(g) {   // washing on the terraces, a cup in the wind
    sky(g, ['#7d5aa6', '#f58f7c', '#ffd08a'], 70); glow(g, 30, 50, 46, 'rgba(255,226,150,.9)'); hills(g, 66, 12, '#a7688a', 7); box(g, 0, 70, 100, 30, '#c98f6b'); for (let i = 0; i < 6; i++) line(g, [i * 24 - 30, 100, 38 + i * 6, 70], .9, 'rgba(90,50,60,.35)');
    line(g, [0, 30, 48, 38, 100, 26], 1.2, '#4a2f4a'); [['#e8574f', 8], ['#fff3dc', 22], ['#3f7fb5', 36], ['#f3c14b', 66], ['#4f9d77', 80]].forEach(([c, x], i) => poly(g, [x, 33 + (x < 48 ? x / 9 : (100 - x) / 8 - 2), x + 11, 33 + (x < 48 ? x / 9 : (100 - x) / 8 - 2), x + 13 + i % 2 * 2, 53, x + 3, 54], c)); cup(g, 58, 74, 34);
  },
  R5(g) {   // the court of water: slabs floating on it, birches, the curved deck
    sky(g, ['#4f9fdc', '#d5e9f0'], 50); box(g, 0, 6, 34, 48, '#466a74'); for (const y of [12, 20, 28, 36]) box(g, 0, y, 35, 1.6, '#a9aeac'); poly(g, [34, 54, 34, 2, 50, 2, 42, 54], '#9b9488'); for (const x of [38, 42]) box(g, x, 10, 1.4, 22, '#26343a'); tower(g, 74, 50, 30, 44, '#dfe3e2', '#a9b1b2', '#5d7480'); box(g, 0, 40, 40, 20, '#5d7f72'); for (let x = 2; x < 40; x += 4.6) box(g, x, 40, .8, 20, '#1d2a2c');
    box(g, 0, 58, 100, 42, '#26332e'); poly(g, [40, 54, 60, 47, 100, 43, 100, 62, 62, 60], '#4a4039'); poly(g, [40, 52, 60, 45, 100, 41, 100, 47, 60, 51, 40, 57], '#d9d6cc'); for (const x of [62, 86]) box(g, x, 50, 3, 12, '#8f9290');
    for (const q of [[4, 66, 16, 63, 27, 66, 24, 71, 9, 72], [32, 65, 45, 63, 53, 67, 46, 71, 34, 70], [58, 68, 74, 65, 82, 69, 74, 74, 61, 73], [2, 80, 16, 75, 30, 78, 28, 88, 8, 91], [36, 77, 54, 75, 66, 80, 58, 89, 38, 88], [72, 80, 90, 77, 99, 82, 94, 92, 76, 91], [24, 95, 44, 92, 62, 95, 66, 100, 22, 100]]) poly(g, q, '#d3cfc3');
    for (const [x, h] of [[88, 56], [92, 46]]) line(g, [x, 74, x + 1, 74 - h], 1.4, '#f2efe6'); for (const [x, y, r] of [[86, 24, 6], [94, 30, 6], [90, 40, 5], [84, 36, 4], [96, 44, 4]]) disc(g, x, y, r, 'rgba(170,186,70,.85)'); ring(g, 52, 72, 8); rider(g, 32, 97, 32);
  },
  R6(g) {   // the tunnel for walkers and bicycles, daylight at its end
    box(g, 0, 0, 100, 100, '#8f8d86'); poly(g, [0, 0, 100, 0, 62, 40, 38, 40], '#aeada5'); poly(g, [0, 0, 38, 40, 38, 59, 0, 100], '#d3d1c6'); poly(g, [100, 0, 62, 40, 62, 59, 100, 100], '#c5c3b8'); poly(g, [0, 44, 38, 49, 38, 52, 0, 58], '#4f7480'); poly(g, [100, 44, 62, 49, 62, 52, 100, 58], '#4f7480');
    poly(g, [0, 100, 38, 59, 62, 59, 100, 100], '#86837b'); poly(g, [2, 100, 38.6, 59, 49, 59, 45, 100], '#8a4a3e'); line(g, [46.4, 100, 49.4, 59], 1.6, '#f2efe4'); box(g, 38, 40, 24, 19, '#eaf4f8'); poly(g, [38, 52, 46, 47, 55, 49, 62, 45, 62, 53, 38, 56], '#7fa04c'); glow(g, 50, 49, 26, 'rgba(240,248,250,.7)');
    for (const u of [.12, .42, .68]) { const y = 40 * u, k = 1 - u * .84; for (const s of [-1, 1]) poly(g, [50 + s * 22 * k, y, 50 + s * 30 * k, y, 50 + s * 27 * k, y + 5 * k, 50 + s * 20 * k, y + 5 * k], '#fffdf0'); } cup(g, 55, 65, 9); cup(g, 66, 84, 24);
  },
  R7(g) {   // into the hall of a glass tower
    sky(g, ['#3f8fd6', '#bfe0f0'], 70); tower(g, 4, 72, 30, 62, '#9fc7e0', '#5e8fb3', '#e4f4fb'); tower(g, 62, 72, 34, 50, '#b8d3df', '#7899ab', '#eef8fb'); box(g, 26, 30, 46, 44, '#d6e8ee'); for (let i = 0; i < 6; i++) box(g, 28 + i * 7.4, 33, 5.8, 38, i % 2 ? '#ffe9bd' : '#fff4da'); box(g, 24, 27, 50, 4, '#f4f6f7'); box(g, 0, 72, 100, 28, '#cfd3d4'); for (let i = 0; i < 7; i++) line(g, [50 + (i - 3) * 9, 73, 50 + (i - 3) * 26, 100], .8, 'rgba(90,100,110,.35)'); ring(g, 58, 72, 9); rider(g, 36, 96, 33);
  },
  R8(g) {   // the footbridge over the road, from one office tower to the next
    sky(g, ['#3b8edb', '#a8d8f0', '#eef6ea'], 62); disc(g, 34, 20, 8, 'rgba(255,255,255,.8)', 4); disc(g, 43, 18, 10, 'rgba(255,255,255,.85)', 5); hills(g, 58, 14, '#6f8f5e', 6); tower(g, -8, 82, 28, 76, '#d9d7cf', '#aeaca4', '#48555c'); tower(g, 82, 82, 26, 82, '#a7cbdf', '#6794b2', '#eaf6fb');
    box(g, 0, 78, 100, 22, '#74777c'); box(g, 0, 80, 100, 6, '#8a4a44'); for (let x = 4; x < 100; x += 16) box(g, x, 91, 9, 1.4, '#e9e4d4'); for (const x of [26, 76]) poly(g, [x, 80, x + 3, 80, x + 6, 58, x + 1, 58], '#3f3d48');
    box(g, 12, 47, 76, 12, '#e6dfcf'); for (let y = 0; y < 3; y++) for (let x = 15; x < 86; x += 3) disc(g, x, 50 + y * 3, .8, '#8d8676'); box(g, 11, 45, 78, 2.6, '#cfc8b8'); box(g, 13, 36, 74, 9, 'rgba(210,232,240,.45)'); for (let x = 13; x < 88; x += 7.4) box(g, x, 36, .8, 9, '#eef1f1'); box(g, 13, 35.4, 74, 1.2, '#f4f6f6'); rider(g, 42, 46, 25); cup(g, 64, 32, 18);
  },
  R9(g) {   // the last train at its platform
    box(g, 0, 0, 100, 100, '#28303b'); poly(g, [0, 0, 100, 0, 60, 34, 34, 34], '#4a5563'); for (const u of [.12, .42, .7]) box(g, 46 - 22 * (1 - u), 34 * u, 44 * (1 - u) + 2, 3.4 * (1 - u * .6), '#fdfbe6', 1); poly(g, [100, 8, 60, 36, 60, 66, 100, 92], '#e9edf0'); poly(g, [100, 24, 60, 42, 60, 54, 100, 52], '#23303d'); poly(g, [100, 28, 62, 43.4, 62, 52, 100, 48], '#ffe2a0'); poly(g, [100, 60, 60, 57, 60, 60.5, 100, 70], '#d9493f'); poly(g, [0, 100, 34, 62, 60, 66, 100, 92, 100, 100], '#8d959d'); poly(g, [84, 100, 57, 65.6, 60, 66, 100, 92, 100, 100], '#ffd23f');
    box(g, 5, 14, 24, 11, '#1f6fd0', 2); disc(g, 11, 19.5, 3.4, '#fff'); box(g, 16, 17.6, 10, 3.6, '#fff', 1); ring(g, 46, 66, 8); rider(g, 30, 97, 33);
  },
  R10(g) {   // the wood at night, lamps along the path
    sky(g, ['#0d1733', '#21406a', '#4d6f7e'], 60); disc(g, 74, 16, 6.4, '#fff6d6'); glow(g, 74, 16, 22, 'rgba(255,246,214,.5)'); for (const [x, s] of [[6, 58], [20, 44], [34, 34], [66, 34], [82, 48], [97, 60]]) tree(g, x, 62 + s * .3, s, '#1f4a3a', '#2f6b4b', '#1b1a22'); poly(g, [0, 100, 0, 72, 100, 72, 100, 100], '#1c3a30'); poly(g, [16, 100, 47, 62, 53, 62, 84, 100], '#c9a877'); for (const [x, y, r] of [[43, 66, 1.4], [57, 66, 1.4], [36, 74, 2.2], [65, 74, 2.2], [24, 87, 3.4], [77, 87, 3.4]]) { glow(g, x, y, r * 6, 'rgba(255,210,120,.8)'); disc(g, x, y, r, '#fff0c0'); } cup(g, 50, 78, 26);
  },
  '1-5'(g) {   // the rush of a foggy morning, against the clock
    sky(g, ['#8ea9b8', '#cbd7da', '#efe3cf'], 70); glow(g, 26, 40, 40, 'rgba(255,236,190,.9)'); for (const [x, w, h, a] of [[0, 14, 44, .35], [16, 11, 30, .28], [68, 12, 36, .3], [83, 17, 50, .4]]) box(g, x, 64 - h, w, h, `rgba(74,98,116,${a})`); road(g, 46, 60, '#6d7883', '#aab3b9', '#e4e9ea');
    for (const [x, y, s, c] of [[42, 68, .45, '#8d5555'], [56, 72, .6, '#4d6b86'], [30, 80, .95, '#d8dcdf'], [72, 92, 1.35, '#b8433c']]) { box(g, x - 9 * s, y - 9 * s, 18 * s, 9 * s, c, 2 * s); box(g, x - 7 * s, y - 15 * s, 14 * s, 8 * s, c, 2.4 * s); box(g, x - 5.6 * s, y - 13.4 * s, 11.2 * s, 5 * s, '#33424e', 1.4 * s); for (const d of [-8, 5]) box(g, x + d * s, y - 6.4 * s, 3 * s, 2.2 * s, '#ff5a4a', .6); box(g, x - 8 * s, y - 1, 3.4 * s, 2 * s, '#1c2126'); box(g, x + 4.6 * s, y - 1, 3.4 * s, 2 * s, '#1c2126'); }
    disc(g, 50, 30, 21, '#1b2733'); disc(g, 50, 30, 18, '#fbfdfd'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, [50 + Math.cos(a) * 14.4, 30 + Math.sin(a) * 14.4, 50 + Math.cos(a) * 16.4, 30 + Math.sin(a) * 16.4], i % 3 ? 1 : 1.9, '#1b2733'); } poly(g, [50, 30, 50, 13.6, 58.2, 15.8, 64.2, 21.8, 66.4, 30], 'rgba(230,60,60,.85)'); line(g, [50, 30, 50, 16.5], 2.4, '#1b2733'); line(g, [50, 30, 62, 30], 2.4, '#1b2733'); disc(g, 50, 30, 2.4, '#1b2733'); box(g, 46.8, 4.6, 6.4, 5, '#1b2733', 1);
  },
  '1-6'(g) {   // the sun going down behind the towers on the shortest day
    sky(g, ['#3a2a68', '#b1457c', '#ff7a4d', '#ffc66b'], 66); glow(g, 52, 54, 60, 'rgba(255,200,110,.9)'); disc(g, 52, 50, 19, '#fff0b8'); disc(g, 52, 50, 16.5, '#ffe28a');
    for (const [x, w, h] of [[0, 13, 40], [14, 10, 26], [25, 8, 18], [70, 9, 24], [80, 20, 46]]) { box(g, x, 66 - h, w, h, '#3b2450'); g.fillStyle = '#ffcf7a'; const r = rnd(x + 5); for (let y = 66 - h + 3; y < 62; y += 4) for (let k = x + 2; k < x + w - 2; k += 3) if (r() < .34) g.fillRect(k, y, 1.4, 1.7); }
    g.fillStyle = fall(g, 66, 100, ['#c25b63', '#54305e', '#2d1f44']); g.fillRect(0, 66, 100, 34); for (let i = 0; i < 9; i++) { const y = 68 + i * 3.4, w = 17 - i * 1.2 + (i % 2) * 5; line(g, [52 - w, y, 52 + w, y], 1.5, `rgba(255,214,130,${.85 - i * .08})`); } poly(g, [0, 84, 46, 90, 100, 82, 100, 100, 0, 100], '#1d1530'); reeds(g, 92, 13, 22, ['#1d1530', '#2b1d3f'], 4); rider(g, 28, 88, 27, '#8f7f9f', '#120d1e');
  },
  boss(g) {   // the nine o'clock shuttle, a ring moving at its window
    sky(g, ['#2f82cf', '#8cc6ea', '#dff0f2'], 66); glow(g, 14, 16, 36, 'rgba(255,250,220,.9)'); tower(g, 0, 62, 18, 36, '#dbe3e9', '#a7b5c1', '#6f95b1'); tower(g, 20, 62, 13, 48, '#e8e4dc', '#b9b1a4', '#7f97a6'); tower(g, 36, 62, 18, 30, '#cfdae1', '#9aabb9', '#668aa5');
    box(g, 0, 62, 100, 38, '#b9bdc0'); box(g, 0, 70, 100, 30, '#464b54'); box(g, 0, 93, 100, 2, '#ffd23f'); bus(g, 18, 84, 88, '#f4f7fa', '#2a6fd6'); ring(g, 44, 66, 11);
    for (const [y, w] of [[56, 13], [64, 9], [72, 14]]) line(g, [2, y, 2 + w, y], 1.8, 'rgba(255,255,255,.85)'); disc(g, 80, 24, 15, '#1b2733'); disc(g, 80, 24, 12.4, '#fff'); line(g, [80, 24, 80, 15], 2.2, '#1b2733'); line(g, [80, 24, 72.5, 24], 2.6, '#d8263f'); disc(g, 80, 24, 1.9, '#1b2733');
  },
  T1(g) {   // two streams meeting under a bridge
    sky(g, ['#4aa0d6', '#a9d8ea', '#f2f2dc'], 50); hills(g, 48, 18, '#7ea88f', 5); hills(g, 52, 11, '#5e9167', 12); stream(g, 52, '#8cc7dc', '#2f7fa6'); ripples(g, 58, 98, 26, 'rgba(255,255,255,.5)', 7);
    poly(g, [0, 52, 40, 52, 26, 66, 0, 78], '#6fa84f'); poly(g, [100, 52, 62, 52, 70, 66, 100, 88], '#7fb457'); poly(g, [62, 52, 65, 52, 84, 72, 100, 84, 100, 90, 78, 74], '#d8b98a'); box(g, 0, 32, 100, 7, '#e4e0d6'); box(g, 0, 39, 100, 3, '#a8a397'); for (const x of [18, 50, 82]) { box(g, x - 3, 40, 6, 24, '#c7c2b5'); box(g, x + .6, 40, 2.4, 24, '#9b9688'); } for (let x = 2; x < 100; x += 5) box(g, x, 28, 1, 5, '#c7c2b5'); box(g, 0, 27.4, 100, 1.3, '#d9d5ca');
    reeds(g, 100, 20, 30, ['#4d8a3e', '#76ad4c', '#a7c764'], 9); ring(g, 80, 72, 6.5);
  },
  T2(g) {   // a bunch of cyclists in the autumn light
    sky(g, ['#4f9fd8', '#b8dcea', '#fbeecb'], 56); hills(g, 54, 16, '#8fae86', 9); hills(g, 60, 9, '#c98f45', 21); for (const [x, s] of [[8, 24], [30, 20], [92, 26], [70, 19]]) tree(g, x, 64, s, '#d9862f', '#f0b04a'); box(g, 0, 62, 100, 8, '#8fb35c'); box(g, 0, 69, 100, 31, '#b4574b'); box(g, 0, 69, 100, 1.6, '#f3efe6'); for (const x of [2, 38, 74]) box(g, x, 92, 22, 2, '#f3efe6');
    const bike = (x, y, s, c) => { for (const u of [-.42, .42]) { g.strokeStyle = '#1b1f26'; g.lineWidth = s * .055; g.beginPath(); g.arc(x + u * s, y - s * .27, s * .26, 0, TAU); g.stroke(); } const P = (u, v) => [x + u * s, y - v * s]; line(g, [...P(-.42, .27), ...P(-.12, .27), ...P(.3, .62), ...P(-.2, .62), ...P(-.12, .27)], s * .05, '#eef1f4'); line(g, [...P(.42, .27), ...P(.3, .68), ...P(.42, .7)], s * .05, '#eef1f4'); line(g, [...P(-.2, .7), ...P(.06, .5), ...P(-.08, .22)], s * .11, '#232832'); line(g, [...P(-.2, .78), ...P(.14, 1.02)], s * .2, c); line(g, [...P(.12, .98), ...P(.36, .72)], s * .08, '#e8b58f'); disc(g, x + .25 * s, y - 1.14 * s, s * .11, c); };
    bike(22, 78, 26, '#2f8cff'); bike(76, 80, 27, '#ffd23f'); bike(48, 91, 33, '#ff5a4a');
  },
  T3(g) {   // a water deer grazing in the mist
    sky(g, ['#8fb5b4', '#cfe0d3', '#f4eed3'], 62); glow(g, 72, 26, 44, 'rgba(255,246,214,.95)'); disc(g, 72, 26, 8, '#fffbe8'); hills(g, 52, 18, '#9fbcae', 3); hills(g, 60, 12, '#7ba287', 14); stream(g, 62, '#bcd7d2', '#86b2ad'); ripples(g, 64, 74, 12, 'rgba(255,255,255,.6)', 3); poly(g, [0, 74, 40, 70, 100, 76, 100, 100, 0, 100], '#6d9a52'); poly(g, [0, 84, 60, 80, 100, 86, 100, 100, 0, 100], '#548243'); reeds(g, 84, 26, 18, ['#8aa85a', '#b7bd6c', '#6d9448'], 5);
    const c = '#b77a45', d = '#8f5a30'; for (const [x, w] of [[36, 3.4], [43, 3], [57, 3], [63, 3.4]]) box(g, x, 68, w, 20, x === 43 || x === 57 ? d : c, 1.4); g.fillStyle = c; g.beginPath(); g.ellipse(50, 62, 18, 11, -.05, 0, TAU); g.fill(); g.fillStyle = '#e3c19a'; g.beginPath(); g.ellipse(50, 69, 13, 4, 0, 0, TAU); g.fill(); poly(g, [58, 60, 69, 39, 77, 43, 69, 66], c); g.fillStyle = c; g.beginPath(); g.ellipse(75, 38, 9, 6, .25, 0, TAU); g.fill(); g.beginPath(); g.ellipse(68, 28, 3, 7.4, -.35, 0, TAU); g.fill(); g.beginPath(); g.ellipse(75.4, 27.4, 3, 7.4, .2, 0, TAU); g.fill(); g.fillStyle = '#eec9a4'; g.beginPath(); g.ellipse(75.4, 28.4, 1.4, 4.6, .2, 0, TAU); g.fill(); disc(g, 83.4, 40, 2, '#2a1c12'); disc(g, 76, 36.4, 1.4, '#1b120b'); disc(g, 33, 58, 3, '#efe0c8'); reeds(g, 101, 18, 26, ['#3f6c33', '#5f8f45', '#93ac55'], 11);
  },
  T4(g) {   // the stones across the stream
    sky(g, ['#4a78b8', '#e79a86', '#ffd39a'], 40); hills(g, 38, 14, '#77739a', 6); hills(g, 42, 9, '#4d6d62', 17); stream(g, 40, '#e8b594', '#2d6687'); ripples(g, 44, 96, 34, 'rgba(255,240,220,.5)', 13); poly(g, [0, 40, 30, 40, 14, 50, 0, 54], '#557e4a'); poly(g, [100, 40, 68, 40, 86, 50, 100, 54], '#557e4a');
    for (const [x, y, s] of [[52, 45, .5], [47, 52, .72], [55, 60.5, .98], [46, 72, 1.3], [57, 88, 1.75]]) { g.fillStyle = 'rgba(14,40,60,.45)'; g.beginPath(); g.ellipse(x, y + 4 * s, 11.4 * s, 4 * s, 0, 0, TAU); g.fill(); box(g, x - 10 * s, y - 2 * s, 20 * s, 6 * s, '#7d7f86', 2.4 * s); box(g, x - 10 * s, y - 4 * s, 20 * s, 6 * s, '#c9c6c0', 2.6 * s); box(g, x - 8 * s, y - 3.4 * s, 9 * s, 1.5 * s, 'rgba(255,255,255,.45)', s); }
    g.save(); g.translate(50, 47); g.rotate(-.14); rider(g, 0, 8, 30); g.restore(); reeds(g, 100, 22, 14, ['#2f5b3c', '#4d7f49'], 23);
  },
  T5(g) {   // cherry blossom over the river path
    sky(g, ['#7db9e6', '#d3e8f3', '#ffeef0'], 62); hills(g, 56, 14, '#a9c8b0', 4); stream(g, 58, '#b8dbe8', '#7db4cc'); ripples(g, 60, 70, 10, 'rgba(255,255,255,.7)', 2); poly(g, [0, 70, 100, 64, 100, 100, 0, 100], '#8fbf62'); poly(g, [30, 100, 58, 67.4, 63, 67, 84, 100], '#e9c9a6'); poly(g, [30, 100, 58, 67.4, 59, 67.3, 36, 100], '#fff4e6');
    const r = rnd(8); line(g, [4, 92, 12, 58, 26, 34], 6, '#5b4238'); line(g, [12, 58, 2, 36], 4, '#5b4238'); line(g, [17, 47, 40, 30], 3, '#5b4238'); line(g, [96, 84, 92, 54, 82, 36], 4.4, '#5b4238'); for (const cs of ['#e88fae', '#f6b3c8', '#ffd3df', '#fff0f4']) for (let i = 0; i < 34; i++) { const L = r() < .66, a = r() * TAU, k = Math.sqrt(r()); disc(g, (L ? 20 : 88) + Math.cos(a) * k * (L ? 32 : 20), (L ? 24 : 30) + Math.sin(a) * k * (L ? 20 : 15), 2 + r() * (cs === '#e88fae' ? 5 : 3.4), cs); }
    for (let i = 0; i < 22; i++) { g.save(); g.translate(r() * 100, 40 + r() * 58); g.rotate(r() * 6); disc(g, 0, 0, 1.7, i % 3 ? '#ffc1d3' : '#fff', .95); g.restore(); } cup(g, 58, 72, 19);
  },
};
const made = new Map();
// a picture of w by h css pixels, drawn once and kept: the painting of a mission, or of a zone (its first mission's)
export function picture(id, w, h = w, dpr = Math.min(3, globalThis.devicePixelRatio || 1)) {
  const key = `${id} ${w} ${h} ${dpr}`; let c = made.get(key); if (!c) { made.set(key, c = document.createElement('canvas')); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const g = c.getContext('2d'), s = Math.max(c.width, c.height) / 100; g.scale(s, s); g.translate(-Math.max(0, 100 - c.width / s) / 2, -Math.max(0, 100 - c.height / s) * .45); (ART[id] || ART['1-1'])(g); }
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); o.setAttribute('aria-hidden', 'true'); return o;
}
export const HAS = id => id in ART;

/* ---- the map: the real streets, water and parks in the dark, the two ways lit up, the places by their names ---- */
const un = (a, o, n) => { const p = [a[o] / 2, a[o + 1] / 2]; for (let i = 1; i < n; i++) p.push(p[i * 2 - 2] + a[o + i * 2] / 2, p[i * 2 - 1] + a[o + i * 2 + 1] / 2); return p; };   // metres east and north of exit 1
const LANDC = { 0: '#1d4a66', 1: '#1c3a2a', 2: '#1a2a25', 3: '#1f4230', 5: '#1b3328', 10: '#1f4230' }, ROADC = ['#46536a', '#3d495e', '#354055', '#2a3344'], ROADW = [3.4, 2.8, 2.1, 1];
export const VIEW = [-1010, 1330, -1420, 1290];   // metres: west, east, south, north. It fills the picture's height; the sides are what the shape leaves
// names: [text, east, north, side (-1 the text ends there, 0 centred over it, 1 it begins there), kind ('zone' or none)]
// ways: { pangyo: [[east, north], ...], tancheon }; pins: [[zone, east, north, done]]. Returns the canvas, and at(x, y): the zone nearest to a tap
export function townMap(w, h, dpr, { ways, names, pins = [] }) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.scale(dpr, dpr);
  const s = Math.max(h / (VIEW[3] - VIEW[2]), w / 3300), mx = (VIEW[0] + VIEW[1]) / 2, my = (VIEW[2] + VIEW[3]) / 2, X = x => w / 2 + (x - mx) * s, Y = n => h / 2 - (n - my) * s, way = (p, close) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); close && g.closePath(); };
  g.fillStyle = '#141b27'; g.fillRect(0, 0, w, h); for (const l of SM.LAND) if (LANDC[l[0]]) { way(un(l, 1, (l.length - 1) / 2), 1); g.fillStyle = LANDC[l[0]]; g.fill(); }
  g.lineCap = g.lineJoin = 'round'; for (let k = 3; k >= 0; k--) { g.strokeStyle = ROADC[k]; g.lineWidth = ROADW[k] * Math.max(.8, s * 7); g.globalAlpha = k === 3 ? .6 : 1; for (const l of SM.LINES) if (l[0] === k) { way(un(l, 4, l[3])); g.stroke(); } } g.globalAlpha = 1;
  g.strokeStyle = '#2a6a8d'; g.lineWidth = 2; for (const l of SM.LINES) if (l[0] === 6) { way(un(l, 4, l[3])); g.stroke(); }
  for (const [z, a, b] of [['tancheon', 'rgba(95,190,240,.26)', '#6cc8f5'], ['pangyo', 'rgba(166,214,8,.26)', LIME]]) { const p = ways[z].flat(); way(p, z === 'pangyo'); g.strokeStyle = a; g.lineWidth = 11; g.stroke(); g.strokeStyle = b; g.lineWidth = 4; g.stroke(); }
  for (const [z, x, n, done] of pins) { g.beginPath(); g.arc(X(x), Y(n), 4.6, 0, TAU); g.fillStyle = done ? '#ffd23f' : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#141b27'; g.stroke(); }
  for (const [t, x, n, side, kind] of names) { const big = kind === 'zone', f = big ? 15 : 12; g.font = `${big ? 900 : 700} ${f}px "Noto Sans KR",sans-serif`; const tw = g.measureText(t).width, px = X(x), py = Y(n); if (py < 14 || py > h - 14) continue; let l = side < 0 ? px - tw - 9 : side > 0 ? px + 9 : px - tw / 2; l = Math.max(8, Math.min(w - tw - 8, l));
    if (big) { box(g, l - 9, py - 14, tw + 18, 27, x > 500 ? '#6cc8f5' : LIME, 13.5); g.fillStyle = '#0e1a08'; g.fillText(t, l, py + 5.4); } else { g.lineWidth = 4; g.strokeStyle = 'rgba(13,18,27,.9)'; g.strokeText(t, l, py + 4.4); g.fillStyle = '#dbe3ee'; g.fillText(t, l, py + 4.4); } }
  c.at = (x, y) => { let b = 'pangyo', d = 1e9; for (const z in ways) for (const p of ways[z]) { const q = Math.hypot(X(p[0]) - x, Y(p[1]) - y); if (q < d) { d = q; b = z; } } return b; }; return c;
}
// where metre d of the loop lies on the map
export const wayPoint = d => { const n = SM.WAY.length / 2, i = Math.floor(((d / SM.WAY_STEP) % n + n) % n); return [SM.WAY[i * 2] / 2, SM.WAY[i * 2 + 1] / 2]; };
export const loopWay = () => Array.from({ length: SM.WAY.length / 2 }, (_, i) => [SM.WAY[i * 2] / 2, SM.WAY[i * 2 + 1] / 2]);
