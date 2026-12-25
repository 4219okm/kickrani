/* 백현동 카페거리 as it is: no cars, a paved street from house to house with a stone-edged stream down its middle, lawn islands with round
   pines, terraces, and two closed rows of three- and four-storey houses with shops below. Built once, a chunk of the street at a time, and
   shown again each lap. A chunk is a few draws: its ground (one material: the paving, setts, grass and boards are layers of one texture),
   its houses (one material as well: walls, windows, rooms, signs and lamps), and close by the glass, the plants and the water.
   Places are d (metres along the way) and x (to the right of the middle of the old road). No name of any real shop: signs say the trade.
   The cars that used to drive here: see "traffic" at the end. */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as HERO from './hero.js';
import * as ACT from './actors.js';
import * as PZ from './plaza.js';
import * as TX from './tex.js';
import * as UM from './umbrellas.js';
import { corner, kerb } from './carry.js';

const { d0: D0, d1: D1 } = CO.CAFE, Y = CO.CAFE_Y, FACE = 11.8, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const NEAR = D0 - 7.4, FAR = D1 + 7, HALF = 6.5;   // the middles of the two streets that cross at its ends, and half their width
const S0 = D0 + 17, S1 = D1 - 18, HW = .85, KERB = .25, BED = .185, FLOW = .31;   // the stream: where it begins and ends, half the water's width, its kerb, its bed, its surface
const px = CO.cafeX, py = d => d < D0 || d > D1 ? 0 : CO.cafeY(d), HWAY = 3.2;
const ease = (d, a, b) => { const t = clamp((d - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TURNS = [[D0 + 151, D0 + 163], [D0 + 281, D0 + 293]];   // where the stream passes under the way
const side = d => -1 + 2 * ease(d, ...TURNS[0]) - 2 * ease(d, ...TURNS[1]);   // -1: the stream is on the way's left
export const stream = d => px(d) + 5 * side(d);
const slope = d => (stream(d + .1) - stream(d - .1)) / .2, stretch = d => Math.hypot(1, slope(d));   // how much wider it is measured straight across the street
const bridgeAt = d => TURNS.some(([a, b]) => d > a - 1.2 && d < b + 1.2);
export const near = (d, m = 0) => { if (CO.COURSE !== 'pangyo') return false; const w = CO.wrap(d); return w > NEAR - HALF - 1 - m && w < FAR + HALF + .8 + m; };

let MOB = false, M = null;
const hex = (h, k = 1) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* ================= textures: layers of one picture ================= */
// ground layers and wall layers, with the metres one repeat of each covers
const G = { SLAB: 0, WEAVE: 1, SETT: 2, GRASS: 3, PLANK: 4, GRAIN: 5, ASPH: 6, PEB: 7 }, GT = [4.8, 2.4, 1.6, 3.2, 1.2, 1, 4, 2.4];
const W = { PLAIN: 0, BRICK: 1, OLD: 2, STUCCO: 3, STONE: 4, SEAM: 5, WOOD: 6, CONC: 7, DAY: 8, NIGHT: 9, SIGN: 10, BLADE: 11 }, WT = [1, 2.4, 1.6, 2.4, 2.4, 2, 1.2, 2.4, 1, 1, 1, 1];
// what a face is (added to its layer): a plain face, a shop's room behind the glass, an upper window, a lamp, a sign, a lamp inside a shop, cloth the light comes through
const ROOM = 32, PANE = 64, LAMP = 96, SIGN = 128, GLOW = 160, CLOTH = 192;

export const SIGNS = [   // the trade, the board, the letters
  ['커피', '#20221f', '#f0e6d2'], ['빵집', '#e9dfc9', '#5a3421'], ['꽃집', '#2f4636', '#f2ecdc'], ['책방', '#efe9dc', '#23303d'], ['파스타', '#5e2320', '#f3e7d0'], ['국수', '#2a2522', '#efe0c2'], ['찻집', '#44513f', '#f0ead8'], ['케이크', '#e6d3cf', '#6a3038'],
  ['브런치', '#25364a', '#f2ead8'], ['옷가게', '#d9d6cf', '#26282b'], ['그릇', '#8d6a4c', '#f8efdd'], ['공방', '#3a3d40', '#e9d3a6'], ['와인', '#3b1d26', '#ecdcbf'], ['디저트', '#efe6d3', '#7a4a2b'], ['커피', '#ded5c2', '#2c2622'], ['샐러드', '#35523a', '#f3f0df']];

function textures(tex) {
  const can = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  // the photographed granite in grey: any piece of any size of it, from inside one of its slabs
  const grain = (() => { const [c, g] = can(1024); g.filter = 'grayscale(1) brightness(1.55) contrast(.9)'; g.drawImage(tex.grain.map.image, 0, 0, 1024, 1024); g.filter = 'none'; return c; })();
  const layered = (n, K, draw, bump) => {   // K layers of n x n: the colours, how bright each is on average, and (bump) their relief
    const data = new Uint8Array(n * n * 4 * K), avg = [], bn = Math.min(n, 1024), nor = bump && !MOB ? new Uint8Array(bn * bn * 4 * K) : null, [c, g] = can(n), [c2, g2] = can(8);
    for (let k = 0; k < K; k++) {
      const r = TX.rng(500 + k * 37); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); draw[k](g, n, r);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const px = g.getImageData(0, 0, n, n).data; data.set(px, k * n * n * 4);
      const s = [0, 0, 0]; for (let i = 0; i < px.length; i += 4 * 61) for (let j = 0; j < 3; j++) s[j] += (px[i + j] / 255) ** 2.2; const cnt = Math.ceil(px.length / 244); avg.push(new THREE.Vector3(...s.map(v => cnt / v)));
      if (nor) { const L = new Float32Array(n * n), str = bump[k]; for (let i = 0; i < n * n; i++) L[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765;
        for (let y = 0, o = k * n * n * 4; y < n; y++) { const y0 = (y + n - 1) % n * n, y1 = (y + 1) % n * n; for (let x = 0; x < n; x++, o += 4) { const x0 = (x + n - 1) % n, x1 = (x + 1) % n, dx = (L[y * n + x0] - L[y * n + x1]) * str, dy = (L[y1 + x] - L[y0 + x]) * str, q = 127 / Math.sqrt(dx * dx + dy * dy + 1); nor[o] = 128 + dx * q; nor[o + 1] = 128 + dy * q; nor[o + 2] = 128 + q; nor[o + 3] = 255; } } }
    }
    const make = (d, srgb) => { const t = new THREE.DataArrayTexture(d, n, n, K); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = MOB ? 4 : 8; t.needsUpdate = true; return t; };
    return { map: make(data, true), nor: nor && make(nor, false), avg };
  };
  // a slab: its own piece of granite, its own tone, a joint round it
  const slab = (g, n, r, x, y, w, h, j, tone, a = .5) => { const v = Math.round(255 * tone); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + j / 2, y + j / 2, w - j, h - j); g.globalAlpha = a; g.globalCompositeOperation = 'overlay';
    const q = 1024 / 3, sx = q * Math.floor(r() * 3) + 8 + r() * 60, sy = (r() < .5 ? 8 : 520) + r() * 200; g.drawImage(grain, sx, sy, Math.min(260, w * 1024 / n), Math.min(260, h * 1024 / n), x + j / 2, y + j / 2, w - j, h - j); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const joint = (g, n, v) => { g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(0, 0, n, n); };
  const cover = (g, n, im, f) => { g.filter = f || 'none'; g.drawImage(im, 0, 0, n, n); g.filter = 'none'; };
  const ground = layered(MOB ? 512 : 1024, 8, [
    (g, n, r) => {   // small pavers, .24 m, in rows across the street: cream and grey, and every couple of metres a band of red and pink ones
      joint(g, n, 142); const T = { L: ['#cbc5b8', '#c3beb3', '#b7b3ab', '#d0cabc'], P: ['#c39d8d', '#bd9385'], R: ['#a46a59', '#9b6353', '#ac7462'], G: ['#83807a', '#8c8881'] }, c = n / 20, j = Math.max(1, n * .0016), at = i => Math.round(i * c), rows = 'LLLLLLRPRLLLLGLLLPRP';
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const k = rows[y], t = k === 'L' && r() < .07 ? 'P' : k, X = at(x), Y = at(y), w = at(x + 1) - X - j, h = at(y + 1) - Y - j; g.fillStyle = T[t][Math.floor(r() * T[t].length)]; g.fillRect(X + j / 2, Y + j / 2, w, h); g.globalAlpha = .34; g.globalCompositeOperation = 'overlay'; g.drawImage(grain, 10 + r() * 230, 10 + r() * 90, 60, 60, X + j / 2, Y + j / 2, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } },
    (g, n, r) => { joint(g, n, 90); const j = Math.max(1.3, n * .002), c = n / 12; for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) for (let k = 0; k < 2; k++) { const t = .7 + r() * .22; (x + y) % 2 ? slab(g, n, r, x * c, y * c + k * c / 2, c, c / 2, j, t, .55) : slab(g, n, r, x * c + k * c / 2, y * c, c / 2, c, j, t, .55); } },
    (g, n, r) => { joint(g, n, 84); const j = n * .006, c = n / 16; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) slab(g, n, r, x * c, y * c, c, c, j, .66 + r() * .3, .6); },
    (g, n) => cover(g, n, tex.grass.map.image, 'brightness(.92)'),
    (g, n) => cover(g, n, tex.planks.map.image, 'contrast(.8) brightness(1.15)'),
    (g, n) => { g.drawImage(grain, 20, 20, 300, 300, 0, 0, n, n); },
    (g, n) => cover(g, n, tex.asphalt.map.image),
    (g, n, r) => {   // the stream's bed: silt, gravel and round stones, brown and grey, the big ones last
      g.fillStyle = '#6d5c44'; g.fillRect(0, 0, n, n); const m = n / 3.2; for (let i = 0; i < 1500; i++) { const f = i / 1500, e = (f < .7 ? .015 + r() * .035 : .05 + r() * .09) * m, x = r() * n, y = r() * n, a = r() * 3.14, q = .6 + r() * .35, h = 26 + r() * 16, l = 24 + r() * 34, sa = 8 + r() * 20;
        for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const X = x + ox, Y = y + oy; if (X < -e * 2 || X > n + e * 2 || Y < -e * 2 || Y > n + e * 2) continue; g.fillStyle = 'rgba(24,18,10,.5)'; g.beginPath(); g.ellipse(X + e * .12, Y + e * .16, e * 1.08, e * q * 1.1, a, 0, 7); g.fill(); g.fillStyle = `hsl(${h},${sa}%,${l}%)`; g.beginPath(); g.ellipse(X, Y, e, e * q, a, 0, 7); g.fill(); if (e > 5) { g.fillStyle = `hsla(${h},${sa}%,${l + 14}%,.5)`; g.beginPath(); g.ellipse(X - e * .18, Y - e * .2, e * .55, e * q * .5, a, 0, 7); g.fill(); } } } }
  ], [1.8, 2.2, 2.4, 2, 1.6, 1.2, 2, 1.6]);
  const bricks = (g, n, r, cols, rows, j, base, tone, a) => { joint(g, n, base); const w = n / cols, h = n / rows; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const o = y % 2 ? w / 2 : 0, t = tone + (r() - .5) * .3 * (r() < .2 ? 1.6 : 1); for (const q of x === cols - 1 && o ? [0, -cols] : [0]) { g.fillStyle = `rgb(${255 * t | 0},${252 * t | 0},${244 * t | 0})`; g.fillRect((x + q) * w + o + j / 2, y * h + j / 2, w - j, h - j); } } g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.drawImage(tex.stucco.map.image, 0, 0, n, n); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const F = (n, w = 800) => `${w} ${n}px "Noto Sans KR",sans-serif`, wn = MOB ? 512 : 1024;
  const text = (g, t, x, y, w, h, big) => { g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = h * big; g.font = F(fs); while (g.measureText(t).width > w * .86) { fs -= 1; g.font = F(fs); } g.fillText(t, x + w / 2, y + h * .53); };
  const walls = layered(wn, 12, [
    (g, n) => { g.globalAlpha = .12; g.drawImage(tex.stucco.map.image, 0, 0, n, n); },
    (g, n, r) => bricks(g, n, r, 12, 36, Math.max(1.6, n / 260), 178, .74, .5),
    (g, n) => cover(g, n, tex.brick.map.image, 'saturate(.8)'),
    (g, n) => cover(g, n, tex.stucco.map.image, 'saturate(.3) contrast(1.1)'),
    (g, n, r) => { joint(g, n, 92); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const t = .74 + r() * .12, o = y % 2 ? n / 6 : 0, sd = r() * 999 | 0; for (const q of x === 2 && o ? [0, -3] : [0]) slab(g, n, TX.rng(sd + 1), (x + q) * n / 3 + o, y * n / 4, n / 3, n / 4, n * .003, t, .45); } },
    (g, n) => { g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5; i++) { const x = i * n / 5; g.fillStyle = '#5c5c5c'; g.fillRect(x, 0, n * .008, n); g.fillStyle = '#f2f2f2'; g.fillRect(x + n * .008, 0, n * .008, n); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + n * .016, 0, n * .02, n); } },
    (g, n) => cover(g, n, tex.planks.map.image, 'contrast(.85) brightness(1.2)'),
    (g, n, r) => { cover(g, n, tex.stucco.map.image, 'saturate(0) contrast(1.35)'); g.fillStyle = 'rgba(0,0,0,.42)'; for (const v of [0, .5]) { g.fillRect(0, v * n, n, n * .005); } g.fillRect(0, 0, n * .005, n); g.fillStyle = 'rgba(0,0,0,.35)'; for (const x of [.12, .38, .62, .88]) for (const y of [.13, .37, .63, .87]) { g.beginPath(); g.arc(x * n, y * n, n * .007, 0, 7); g.fill(); } },
    (g, n) => g.drawImage(HERO.mats.win.map.image, 0, 0, n, n),
    (g, n) => g.drawImage(HERO.mats.win.emissiveMap.image, 0, 0, n, n),
    (g, n) => SIGNS.forEach(([t, bg, fg], i) => { const x = i % 2 * n / 2, y = Math.floor(i / 2) * n / 8; g.fillStyle = bg; g.fillRect(x, y, n / 2, n / 8); g.fillStyle = fg; text(g, t.split('').join(' '), x, y, n / 2, n / 8, .56); }),
    (g, n) => SIGNS.forEach(([t, bg, fg], i) => { const c = n / 4, x = i % 4 * c, y = Math.floor(i / 4) * c; g.fillStyle = bg; g.fillRect(x, y, c, c); g.strokeStyle = fg; g.lineWidth = c * .018; g.strokeRect(x + c * .07, y + c * .07, c * .86, c * .86); g.fillStyle = fg; text(g, t, x, y, c, c, .34); })
  ], [.6, 2, 2.2, 1.8, 1.4, 3, 1.6, 1.2, 0, 0, 0, 0]);
  // plants cut out of one sheet: pine needles, small leaves, azaleas in two colours, reeds, irises, a solid dark green, big leaves
  const [lc, l] = can(1024); { const N = 256, r = TX.rng(909), cell = (i, f) => { l.save(); l.beginPath(); l.rect(i % 4 * N, Math.floor(i / 4) * N * 2, N, N * (i > 3 ? 2 : 2)); l.clip(); l.translate(i % 4 * N, Math.floor(i / 4) * N * 2); f(); l.restore(); };
    const tone = (h, s, v) => `hsl(${h},${s}%,${v}%)`, H = N * 2;
    const loose = () => (r() + r()) / 2 * (r() < .5 ? 1 : 1.12);   // thick in the middle, a few left at the rim: no round outline
    cell(0, () => { for (let k = 0; k < 96; k++) { const a = r() * 6.28, q = loose() * .84, cx = N / 2 + Math.cos(a) * q * N * .46, cy = H / 2 + Math.sin(a) * q * H * .46, v = 27 + r() * 18 + k * .12; for (let i = 0; i < 17; i++) { const b = r() * 6.28, e = 18 + r() * 16; l.strokeStyle = tone(76 + r() * 24, 30 + r() * 14, v + r() * 16); l.lineWidth = 1.8; l.beginPath(); l.moveTo(cx, cy); l.lineTo(cx + Math.cos(b) * e * .75, cy + Math.sin(b) * e * 1.5); l.stroke(); } } });
    const leaves = (n, h, s, v0, v1, len) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, q = loose() * .98, cx = N / 2 + Math.cos(a) * q * N * .44, cy = H / 2 + Math.sin(a) * q * H * .44; l.fillStyle = tone(h + (r() - .5) * 26, s + (r() - .5) * 14, v0 + (v1 - v0) * (k / n) * (.6 + r() * .5)); l.beginPath(); l.ellipse(cx, cy, len * (.7 + r() * .5), len * (.6 + r() * .3), r() * 3.14, 0, 7); l.fill(); } };
    cell(1, () => leaves(560, 94, 36, 16, 46, 10));
    const flowers = (h, v) => { leaves(430, 96, 34, 15, 38, 10); for (let k = 0; k < 92; k++) { const a = r() * 6.28, q = loose() * .92, cx = N / 2 + Math.cos(a) * q * N * .43, cy = H / 2 + Math.sin(a) * q * H * .43, c0 = v * (.72 + r() * .4); for (let i = 0; i < 5; i++) { const b = i * 1.257 + a; l.fillStyle = tone(h + (r() - .5) * 8, 52, c0); l.beginPath(); l.ellipse(cx + Math.cos(b) * 5, cy + Math.sin(b) * 9, 5.5, 8, b, 0, 7); l.fill(); } l.fillStyle = tone(h, 60, c0 * .6); l.fillRect(cx - 1, cy - 2, 3, 4); } };
    cell(2, () => flowers(336, 72)); cell(3, () => flowers(338, 55));
    const blades = (n, h, s, v0, v1, w, top, bend) => { for (let k = 0; k < n; k++) { const x0 = N * (.22 + r() * .56), t = H * (1 - top * (.5 + r() * .5)), x1 = clamp(x0 + (r() - .5) * N * bend, 5, N - 5), gr = l.createLinearGradient(0, H, 0, t), v = v0 + (v1 - v0) * r(); gr.addColorStop(0, tone(h, s, v * .55)); gr.addColorStop(.5, tone(h + 4, s, v)); gr.addColorStop(1, tone(h - 16, s + 6, v * 1.25)); l.fillStyle = gr; l.beginPath(); l.moveTo(x0 - w, H); l.quadraticCurveTo(x0 - w * .6, H * .5 + t * .5, x1, t); l.quadraticCurveTo(x0 + w * .9, H * .5 + t * .5, x0 + w, H); l.fill(); } };
    cell(4, () => { blades(38, 78, 36, 32, 58, 4.5, .97, .75); for (let k = 0; k < 9; k++) { const x = N * (.2 + r() * .6), t = H * (.05 + r() * .16), c = x + (r() - .5) * 16; l.strokeStyle = tone(48, 28, 46); l.lineWidth = 2.4; l.beginPath(); l.moveTo(x, H); l.lineTo(c, t + 30); l.stroke(); for (let i = 0; i < 60; i++) { l.strokeStyle = tone(36 + r() * 10, 26, 50 + r() * 22); l.lineWidth = 1.4; const y = t + r() * 80; l.beginPath(); l.moveTo(c, y); l.lineTo(c + (r() - .5) * 26, y + 16 + r() * 22); l.stroke(); } } });
    cell(5, () => { blades(26, 94, 34, 28, 48, 6.5, .72, .55); for (let k = 0; k < 7; k++) { const x = N * (.16 + r() * .68), t = H * (.1 + r() * .22), v = 38 + r() * 20, hu = r() < .7 ? 262 : 226; l.strokeStyle = tone(96, 32, 30); l.lineWidth = 3; l.beginPath(); l.moveTo(x, H); l.lineTo(x, t); l.stroke(); for (let i = 0; i < 6; i++) { const b = i * 1.05 + r() * .4; l.fillStyle = tone(hu + r() * 10, 48, v + (i % 2) * 14); l.beginPath(); l.ellipse(x + Math.cos(b) * 13, t + Math.sin(b) * 17, 10, 17, b + 1.57, 0, 7); l.fill(); } l.fillStyle = '#e2b13a'; l.fillRect(x - 2, t - 3, 5, 7); } });
    cell(6, () => { l.fillStyle = tone(100, 32, 11); l.fillRect(0, 0, N, H); leaves(700, 98, 34, 12, 26, 9); });
    cell(7, () => { for (let k = 0; k < 26; k++) { const a = -1.57 + (r() - .5) * 2.6, e = N * (.24 + r() * .22), x0 = N / 2 + (r() - .5) * 20, y0 = H * .72, x1 = x0 + Math.cos(a) * e, y1 = y0 + Math.sin(a) * e * 2.2, v = 16 + r() * 20; l.strokeStyle = tone(80, 20, 20); l.lineWidth = 2.5; l.beginPath(); l.moveTo(N / 2, H); l.lineTo(x1, y1); l.stroke(); l.fillStyle = tone(104 + r() * 16, 36, v); l.beginPath(); l.ellipse(x1, y1, 17 + r() * 9, 44 + r() * 20, a + 1.57, 0, 7); l.fill(); l.strokeStyle = tone(100, 30, v + 12); l.lineWidth = 1.5; l.beginPath(); l.moveTo(x1 - Math.cos(a) * 20, y1 - Math.sin(a) * 40); l.lineTo(x1 + Math.cos(a) * 16, y1 + Math.sin(a) * 30); l.stroke(); } });
    // the empty parts take their plant's mean colour, so that no rim shows round a leaf
    const im = l.getImageData(0, 0, 1024, 1024), q = im.data, av = Array.from({ length: 8 }, () => [0, 0, 0, 1]), at = i => { const k = i / 4; return av[Math.floor(k % 1024 / 256) + (k >= 524288 ? 4 : 0)]; }; for (let i = 0; i < q.length; i += 4) if (q[i + 3] > 200) { const a = at(i); a[0] += q[i]; a[1] += q[i + 1]; a[2] += q[i + 2]; a[3]++; }
    for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 160) { const a = at(i); for (let j = 0; j < 3; j++) q[i + j] = a[j] / a[3]; }
    const dt = new THREE.DataTexture(new Uint8Array(q.buffer), 1024, 1024); dt.flipY = false; dt.colorSpace = THREE.SRGBColorSpace; dt.generateMipmaps = true; dt.minFilter = THREE.LinearMipmapLinearFilter; dt.magFilter = THREE.LinearFilter; dt.anisotropy = 4; dt.needsUpdate = true; textures.leaf = dt; }
  return { ground, walls };
}

/* ================= materials ================= */
const U = { uOn: { value: 0 }, uPixH: { value: 1 / 900 } };   // how far the lights are on; the height of one pixel of the picture
export const pixel = v => { U.uPixH.value = v; };
// a material whose colour comes from the layer each face names (attribute tx: u, v, layer + what the face is) times the colour at its corners
function layerMat(t, rough, o, before) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }); if (before) before(m);
  const night = before ? '\n\tdiffuseColor.rgb *= 1. - .5 * uOn; if ( abs( vGX ) < 12. ) selfC += diffuseColor.rgb * vec3( 1., .68, .36 ) * uOn * 2.6 * exp( ( abs( vGX ) - 11.8 ) * .5 );' : '';
  const pre = m.onBeforeCompile, n = t.avg.length, U2 = { tA: { value: t.map }, tN: { value: t.nor }, uAvg: { value: t.avg }, uR: { value: rough }, uOn: U.uOn, uPixH: U.uPixH };
  m.onBeforeCompile = sh => {
    if (before) pre(sh); Object.assign(sh.uniforms, U2);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tx; varying vec3 vTx; varying float vGX, vThin; uniform float uPixH;').replace('#include <begin_vertex>', `#include <begin_vertex>
	vTx = tx; vGX = position.x; vThin = 1.;
	// a wire, a rail, a rope (Kit.rod: its radius lies behind the point of its layer): never drawn thinner than 1.4 pixels, or it breaks into dots and dashes; what it
	// is too thick by, it is the paler for, where it hangs before the sky
	{ float r = ( tx.z - floor( tx.z + .5 ) ) / 9.; if ( r > .0005 ) { float w = - ( modelViewMatrix * vec4( position, 1. ) ).z * uPixH * 1.4 / projectionMatrix[ 1 ][ 1 ]; if ( w > r ) { transformed += objectNormal * ( w - r ); vThin = max( .2, r / w ); } } }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, ( 1. - vThin ) * smoothstep( 0., .06, normalize( vFogRay ).y ) );\n#endif\n#include <fog_fragment>').replace('#include <common>', `#include <common>
varying vec3 vTx; varying float vGX, vThin; uniform mediump sampler2DArray tA; uniform vec3 uAvg[ ${n} ]; uniform float uR[ ${n} ]; uniform float uOn;${t.nor ? ' uniform mediump sampler2DArray tN;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float tk = floor( vTx.z + .5 ), kind = floor( tk / 32. ), tl = tk - kind * 32.; int li = int( tl ); vec3 selfC = vec3( 0. );
	if ( kind != 2. ) diffuseColor.rgb *= texture( tA, vec3( vTx.xy, tl ) ).rgb * ( kind == 4. ? vec3( 1. ) : uAvg[ li ] );
	if ( kind == 1. ) { selfC = diffuseColor.rgb * mix( vec3( .17 ), vec3( .98, .82, .6 ), uOn ); diffuseColor.rgb = vec3( 0. ); }
	else if ( kind == 2. ) { vec3 wn = texture( tA, vec3( vTx.xy, 9. ) ).rgb; diffuseColor.rgb *= texture( tA, vec3( vTx.xy, 8. ) ).rgb; selfC = wn * wn * ( .02 + uOn * .55 ); }
	else if ( kind == 3. ) { selfC = diffuseColor.rgb * ( uOn * 5. ); }
	else if ( kind == 4. ) selfC = diffuseColor.rgb * ( .05 + uOn * .7 );
	else if ( kind == 5. ) { selfC = diffuseColor.rgb * mix( .55, 2.6, uOn ); diffuseColor.rgb = vec3( 0. ); }
	else if ( kind == 6. ) selfC = diffuseColor.rgb * mix( .42, .05, uOn );${night}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = kind == 2. ? .07 : uR[ li ];')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tif ( kind == 2. ) metalnessFactor = .42;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += selfC;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${t.nor ? `
	if ( kind == 0. ) { vec3 e0 = dFdx( - vViewPosition ), e1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vTx.xy ), s1 = dFdy( vTx.xy ); vec3 p1 = cross( e1, normal ), p0 = cross( normal, e0 ), tT = p1 * s0.x + p0 * s1.x, tB = p1 * s0.y + p0 * s1.y; float dt = max( dot( tT, tT ), dot( tB, tB ) ), sc = dt == 0. ? 0. : inversesqrt( dt ); vec3 nm = texture( tN, vec3( vTx.xy, tl ) ).xyz * 2. - 1.; normal = normalize( mat3( tT * sc, tB * sc, normal ) * nm ); }` : ''}`);
  };
  const key = 'promenade' + n + (t.nor ? 'n' : '') + (before ? 'g' : ''); m.customProgramCacheKey = () => key; return m;
}
// the stream: the square's water (js/plaza.js) made shallow: its ripples small and running on, brown and clear over the stones where one
// looks down into it, further off the reeds and the houses in it and only a little of the sky
function streamMat() {
  const m = PZ.waterMat(), pre = m.onBeforeCompile; m.transparent = true; m.depthWrite = false;
  m.onBeforeCompile = sh => { pre(sh); sh.fragmentShader = sh.fragmentShader.replace('float wv( vec2 p ) {', 'float wv( vec2 p ) { p *= vec2( 2.6, 1.5 ); p.y -= uT * 1.3;')
    .replace(/totalEmissiveRadiance = mix\([^;]*;/, 'float FC = min( 1., F * 1.15 ); diffuseColor.a = mix( .3, .9, FC ); totalEmissiveRadiance = mix( vec3( .05, .036, .017 ) * uDay, mix( vec3( .085, .08, .05 ) * ( uDay + .06 ), sky * .6, smoothstep( .22, .7, R.y + ( w0 - .5 ) * .3 ) ), FC ) + vec3( .9, .7, .45 ) * uNight * F * .08;'); };
  m.customProgramCacheKey = () => 'promwater'; return m;
}
// the shopfronts' glass adds only what lies on it: the houses across the street (their walls, their windows, sky above their roofs),
// little seen straight on, more the flatter one looks along it. The room behind is dim by day and lit after dark
function glassMat() {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.2, .205, .21), roughness: .04, metalness: 1, envMapIntensity: 1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;').replace('#include <opaque_fragment>', `{ vec3 rw = inverseTransformDirection( reflect( - normalize( vViewPosition ), normal ), viewMatrix ); float t = 23.6 / max( abs( rw.x ), .05 );
	vec2 h = vec2( vGP.z + rw.z * t, vGP.y + rw.y * t - .5 ); float k = fract( sin( floor( h.x / 10.6 ) * 12.99 ) * 437.5 ), sky = smoothstep( -.4, .4, h.y - 9. - 4. * k ), far = 1. - smoothstep( .25, 1., fwidth( h.x ) );
	vec2 w = fract( h / 3.3 + vec2( k, 0. ) ); float win = step( .24, w.x ) * step( w.x, .74 ) * step( .24, w.y ) * step( w.y, .8 ) * far;
	outgoingLight *= mix( mix( .42 + .4 * k, .1, win ) * ( .35 + .65 * smoothstep( -.5, 4., h.y ) ), 1., sky ); }
	#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'promglass'; return m;
}
function materials(tex, uneven) {
  const { ground, walls } = textures(tex), leaf = textures.leaf;
  M = {
    ground: layerMat(ground, [.84, .85, .85, .95, .7, .8, .92, .6], { envMapIntensity: .6 }, m => uneven(m, 1)),
    wall: layerMat(walls, [.62, .9, .92, .95, .6, .42, .8, .85, .1, .1, .5, .5], { envMapIntensity: .6 }),
    water: streamMat(),
    glass: glassMat(),
    leaf: new THREE.MeshStandardMaterial({ map: leaf, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .95 })
  };
  M.leaf.shadowSide = THREE.DoubleSide; Object.assign(M.ground, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });   // over the road's painted lines, which lie a centimetre up
  // reeds and flowers nod in the wind: the higher the more (attribute sw)
  M.leaf.onBeforeCompile = sh => { sh.uniforms.uWind = CITY.C.wind; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sw; uniform float uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tif ( sw > 0. ) { float wa = uWind * 1.7 + position.x * .7 + position.z * .35; transformed.x += ( sin( wa ) + .5 * sin( wa * 2.3 + 1. ) ) * sw * .07; transformed.z += cos( wa * .8 ) * sw * .05; }'); };
  M.leaf.customProgramCacheKey = () => 'promleaf';
  CITY.night.mats.push({ userData: { lamp: 1 }, set emissiveIntensity(v) { U.uOn.value = v / 4; } });   // told the hour with the street's own lamps
}

/* ================= the kit: faces gathered into one mesh ================= */
// Faces are given in a frame of their own (at): the ground's is the street itself (x, y, metres ahead turned to -z); a house's has its
// front in the plane z = 0 looking to +z, x along it to the right as one stands before it, y up from the paving
class Kit {
  constructor(tiles) { this.T = tiles; this.p = []; this.n = []; this.c = []; this.x = []; this.i = []; this.at = null; this.shift = 0; }
  vert(x, y, z, nx, ny, nz, c, u, v, l) {
    const a = this.at; if (a) { const X = a.x + a.ux * x + a.wx * z, Z = a.z + a.uz * x + a.wz * z; const N = a.ux * nx + a.wx * nz, M2 = a.uz * nx + a.wz * nz; this.p.push(X, a.y + y, Z); this.n.push(N, ny, M2); } else { this.p.push(x, y, z); this.n.push(nx, ny, nz); }
    this.c.push(c[0], c[1], c[2]); this.x.push(u, v, l);
  }
  // a b c d counter-clockwise as seen; uv: its own coordinates, else metres laid flat on the face; c: one colour or four
  quad(a, b, c, d, L, col, uv) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2]; let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, q = Math.hypot(nx, ny, nz);
    if (q < 1e-7) { const f1x = c[0] - b[0], f1y = c[1] - b[1], f1z = c[2] - b[2]; nx = e1y * f1z - e1z * f1y; ny = e1z * f1x - e1x * f1z; nz = e1x * f1y - e1y * f1x; q = Math.hypot(nx, ny, nz); if (q < 1e-7) return; }
    nx /= q; ny /= q; nz /= q; const k = this.p.length / 3, t = this.T[L % 32], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), four = Array.isArray(col[0]), P = [a, b, c, d];
    for (let j = 0; j < 4; j++) { const v = P[j]; let u0, v0; if (uv) { u0 = uv[j * 2]; v0 = uv[j * 2 + 1]; } else if (ay > ax && ay > az) { u0 = v[0] / t; v0 = (v[2] - this.shift) / t; } else if (ax > az) { u0 = (v[2] - this.shift) / t; v0 = -v[1] / t; } else { u0 = (v[0] + this.shift) / t; v0 = -v[1] / t; }
      this.vert(v[0], v[1], v[2], nx, ny, nz, four ? col[j] : col, u0, v0, L); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // a box from corner to corner; f: which faces to draw (F +z, B -z, R +x, L -x, T top, D bottom)
  box(x0, x1, y0, y1, z0, z1, L, c, f = 'FRLT') {
    for (const s of f) {
      if (s === 'F') this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], L, c); else if (s === 'B') this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], L, c);
      else if (s === 'R') this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], L, c); else if (s === 'L') this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], L, c);
      else if (s === 'T') this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], L, c); else this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], L, c);
    }
  }
  // a thin round thing between two points: n sides
  rod(a, b, r, L, c, n = 5, r2 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.hypot(...d), w = d.map(v => v / q), s = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const u = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]], ul = Math.hypot(...u); for (let i = 0; i < 3; i++) u[i] /= ul; const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const thin = Math.max(r, r2) < .046 ? 9 : 0, k = this.p.length / 3; for (let e = 0; e < 2; e++) for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, cs = Math.cos(t), sn = Math.sin(t), nn = [0, 1, 2].map(j => u[j] * cs + v[j] * sn), o = e ? b : a, rr = e ? r2 : r; this.vert(o[0] + nn[0] * rr, o[1] + nn[1] * rr, o[2] + nn[2] * rr, nn[0], nn[1], nn[2], c, i / n, e * q, L + rr * thin); }
    for (let i = 0; i < n; i++) this.i.push(k + i, k + i + 1, k + n + 2 + i, k + i, k + n + 2 + i, k + n + 1 + i);
  }
  disc(x, y, z, r, L, c, n = 10) { const k = this.p.length / 3; this.vert(x, y, z, 0, 1, 0, c, .5, .5, L); for (let i = 0; i <= n; i++) { const t = i / n * 6.2832; this.vert(x + Math.cos(t) * r, y, z - Math.sin(t) * r, 0, 1, 0, c, .5, .5, L); } for (let i = 0; i < n; i++) this.i.push(k, k + 1 + i, k + 2 + i); }
  // a finished geometry of the shop-house kit (js/hero.js): its colours if it has them, else c; uv as they are
  geo(g, L, c, dy, dz, own) {
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, C = own && g.attributes.color, k = this.p.length / 3, n = P.count;
    for (let i = 0; i < n; i++) this.vert(P.getX(i), P.getY(i) + dy, P.getZ(i) + dz, N.getX(i), N.getY(i), N.getZ(i), C ? [C.getX(i) * c[0], C.getY(i) * c[1], C.getZ(i) * c[2]] : c, UV.getX(i), L >= PANE && L < LAMP ? 1 - UV.getY(i) : -UV.getY(i), L);
    if (g.index) for (const v of g.index.array) this.i.push(v + k); else for (let i = 0; i < n; i++) this.i.push(k + i);
  }
  mesh(mat, cast, recv = true) {
    if (!this.i.length) return null; const n = this.p.length / 3, g = new THREE.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { C[i * 4 + 3] = 255; N[i * 4 + j] = Math.round(this.n[i * 3 + j] * 127); C[i * 4 + j] = clamp(Math.round(this.c[i * 3 + j] * 255), 0, 255); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('tx', new THREE.Float32BufferAttribute(this.x, 3)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = recv; return m;
  }
}
// glass and plants: plain meshes with uv
class Leaves {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.w = []; this.i = []; this.q = []; }
  // a card: middle of its foot or of itself, two half axes, which plant, its tone, normals n (4 or 1), sway at the top
  card(c, a, b, cell, tone, nor, sw = 0) {
    const k = this.p.length / 3, u0 = (cell % 4) / 4 + .004; this.q.push(this.i.length); const u1 = u0 + .242, v0 = Math.floor(cell / 4) / 2 + .004, v1 = v0 + .492;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], q) => { const x = c[0] + a[0] * i + b[0] * j, y = c[1] + a[1] * i + b[1] * j, z = c[2] + a[2] * i + b[2] * j; this.p.push(x, y, z); const m = typeof nor === 'function' ? nor(x, y, z) : nor; this.n.push(m[0], m[1], m[2]); const s = typeof tone === 'function' ? tone(x, y, z) : tone; this.c.push(s[0], s[1], s[2]); this.t.push(i < 0 ? u0 : u1, j < 0 ? v1 : v0); this.w.push(j > 0 ? sw : 0); });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // upright, two crossed: reeds, irises, big leaves in a pot
  tuft(x, y, z, w, h, cell, s, r, sw = 1) { const t = r() * 3.14; for (let k = 0; k < 2; k++) { const a = t + k * 1.57; this.card([x, y + h / 2, z], [Math.cos(a) * w / 2, 0, Math.sin(a) * w / 2], [(r() - .5) * .12 * h, h / 2, (r() - .5) * .12 * h], cell, s, [0, .92, .38], sw); } }
  // a rounded bush: cards lying on a dome over a dark middle. rx ry rz: its half sizes; base: how far down its sides the leaves go
  dome(x, y, z, rx, ry, rz, n, cell, size, r, o = {}) {
    const nr = (X, Y2, Z) => { const a = (X - x) / rx, b = (Y2 - y) / ry + .12, c = (Z - z) / rz, q = Math.hypot(a, b, c) || 1; return [a / q, b / q, c / q]; }, base = o.base ?? -.1, tint = o.tint || [1, 1, 1];
    const tone = (X, Y2) => { const q = clamp((Y2 - y) / ry, -.3, 1), v = .6 + .5 * Math.max(0, q); return [tint[0] * v, tint[1] * v, tint[2] * v]; };
    // the middle: a dark half ball that keeps the light from showing through
    const S = o.seg || 8, R = o.ring || 3, k = this.p.length / 3, q = .74;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { const ph = lerp(1.571, base < -.2 ? -.4 : -.05, i / R), th = j / S * 6.2832, nx = Math.cos(ph) * Math.cos(th), ny = Math.sin(ph), nz = Math.cos(ph) * Math.sin(th), X = x + nx * rx * q, Y2 = y + ny * ry * q, Z = z + nz * rz * q; this.p.push(X, Y2, Z); this.n.push(nx, ny, nz); const s = tone(X, Y2).map(v => v * 1.25); this.c.push(...s); this.t.push(.5 + .02 + j / S * .2, .52 + i / R * .4); this.w.push(0); }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = k + i * (S + 1) + j; this.i.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, ny = lerp(1, base, u ** .92), th = i * 2.39996 + r() * .5, c = Math.sqrt(Math.max(0, 1 - ny * ny)), nx = c * Math.cos(th), nz = c * Math.sin(th), k2 = .9 + r() * .14, C = [x + nx * rx * k2, y + ny * ry * k2, z + nz * rz * k2];
      // two axes across the outward way, tilted a little at random, so that the outline is ragged
      let ax = [-nz, 0, nx], al = Math.hypot(ax[0], ax[2]); if (al < .05) { ax = [1, 0, 0]; al = 1; } ax = ax.map(v => v / al); let bx = [ny * ax[2] - nz * ax[1], nz * ax[0] - nx * ax[2], nx * ax[1] - ny * ax[0]]; const tl = .25 + r() * .6, s1 = size * (.8 + r() * .45) / 2, sp = r() * 6.28;
      bx = [bx[0] * (1 - tl) + nx * tl, bx[1] * (1 - tl) + ny * tl, bx[2] * (1 - tl) + nz * tl]; const bl = Math.hypot(...bx); bx = bx.map(v => v / bl); if (bx[1] < 0 && !o.free) bx = bx.map(v => -v);
      const e = [ax[0] + nx * .25 * Math.cos(sp), ax[1] + ny * .25 * Math.cos(sp), ax[2] + nz * .25 * Math.cos(sp)];
      this.card(C, e.map(v => v * s1), bx.map(v => v * s1), cell, tone, nr);
    }
  }
  // seen from far off: every third card, larger (and what is not a card as it is)
  thin(f = 3, k = 1.62) {
    const o = new Leaves(), cards = new Set(this.q), map = new Map(), put = v => { if (!map.has(v)) { map.set(v, o.p.length / 3); for (const [a, m] of [['p', 3], ['n', 3], ['c', 3], ['t', 2], ['w', 1]]) for (let j = 0; j < m; j++) o[a].push(this[a][v * m + j]); } return map.get(v); };
    for (let i = 0, n = 0; i < this.i.length;) { if (!cards.has(i)) { for (let j = 0; j < 3; j++) o.i.push(put(this.i[i + j])); i += 3; continue; } if (n++ % f === 0) { const v = this.i[i], a = o.p.length / 3; for (let j = 0; j < 6; j++) o.i.push(put(this.i[i + j])); for (let x = 0; x < 3; x++) { let m = 0; for (let j = 0; j < 4; j++) m += this.p[(v + j) * 3 + x] / 4; for (let j = 0; j < 4; j++) { const e = map.get(v + j); o.p[e * 3 + x] = m + (o.p[e * 3 + x] - m) * k; } } } i += 6; }
    return o;
  }
  mesh(mat, cast) {
    if (!this.i.length) return null; const n = this.p.length / 3, g = new THREE.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const l = Math.hypot(this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]) || 1; C[i * 4 + 3] = 255; for (let j = 0; j < 3; j++) { N[i * 4 + j] = Math.round(this.n[i * 3 + j] / l * 127); C[i * 4 + j] = clamp(Math.round(this.c[i * 3 + j] * 255), 0, 255); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('sw', new THREE.Float32BufferAttribute(this.w, 1)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; return m;
  }
}

/* ================= the ground ================= */
const COL = {
  path: hex('#9a8d82'), cream: hex('#c4bba9'), char: hex('#7b756e'), weave: hex('#a89788'), sett: hex('#99948c'), walk: hex('#a29184'), kerb: hex('#ad8678'), kerbDark: hex('#6b584c'), bed: hex('#86745a'), rock: hex('#8a8070'), grass: hex('#7f8f5c'), deck: hex('#a08a70'), beam: hex('#6f5f4e'), stone: hex('#a39d92')
};
const wallX = FACE + .6;
// the lines the paving changes at, across the street (each a function of d); what lies between two of them is told by its middle
const LINES = [() => -wallX, () => -8.2, () => -7.9, () => -5.35, () => -5.05, () => 6, () => 6.3, () => 8.1, () => 8.4, () => wallX, () => 4.45, d => px(d) - 3.5, d => px(d) - HWAY, d => px(d) + HWAY, d => px(d) + 3.5,
  d => stream(d) - (HW + KERB) * stretch(d), d => stream(d) - HW * stretch(d), d => stream(d) + HW * stretch(d), d => stream(d) + (HW + KERB) * stretch(d)];
function zone(x, d) {
  const p = px(d), s = stream(d), k = stretch(d), wet = d > S0 && d < S1, q = Math.abs(x - p), e = Math.abs(x - s) / k;
  if (q < HWAY && bridgeAt(d)) return 'deck'; if (wet && e < HW) return null; if (wet && e < HW + KERB) return 'kerb';
  if (q < HWAY) return 'path'; if (q < 3.5) return 'char';
  const left = CO.cafeRight(d) > .5;   // the side with the lawns: over the stream
  if (left && x < p) { if (wet && x > s) return 'sett'; return x > -5.05 ? 'sett' : x > -5.35 || x < -7.9 && x > -8.2 ? 'char' : x > -7.9 ? 'walk' : 'weave'; }
  if (!left && x > p) { if (wet && x < s) return 'sett'; return x < 6 ? 'sett' : x < 6.3 || x > 8.1 && x < 8.4 ? 'char' : x < 8.1 ? 'walk' : 'weave'; }
  return 'weave';
}
const LAYER = { path: G.SLAB, cream: G.SLAB, walk: G.SLAB, char: G.SETT, sett: G.SETT, weave: G.WEAVE, kerb: G.GRAIN, deck: G.PLANK };
// how far to each side one may walk: up to the houses on this side of the stream
export const foot = d => CO.cafeRight(CO.wrap(d)) > .5 ? [px(CO.wrap(d)) - 3.4, 10.4] : [-10.4, px(CO.wrap(d)) + 3.4];
// is a spot r wide on that side clear of what stands there: walls (half a metre off them), tables and chairs, planters, boards, the posts at the ends, the stream?
const FURN = [];
export function clear(x, d, r) {
  const w = CO.wrap(d), [a, b] = foot(w); if (x < a || x > b || Math.abs(x) > FACE - .5 - r) return false;
  if (w > S0 && w < S1 && Math.abs(x - stream(w)) < (HW + KERB) * stretch(w) + r) return false;
  for (const e of [D0 + 1.1, D0 + 13, D1 - 13, D1 - 1.1]) if (Math.abs(w - e) < .4 + r) return false;
  if (Math.abs(x) > 9 - r && LIST) for (const q of LIST) if (q.s * x > 0 && Math.abs(q.d + q.h.W / 2 - w) < .3 + r) return false;
  for (const l of FURN) if (l) for (const f of l) if (Math.abs(f[0] - x) < f[2] + r && Math.abs(f[1] - w) < f[3] + r) return false;
  return true;
}
export const groundAt = (x, d) => { const w = CO.wrap(d); return Math.max(py(w), x > 4.4 ? .195 : .02); };
function paving(T, a, b) {
  const K = T.K, z = d => T.dc - d, rows = new Set([a, b]);
  for (let d = Math.ceil(a); d < b; d++) { rows.add(d); if (TURNS.some(([p, q]) => d > p - 4 && d < q + 3)) for (const f of [.25, .5, .75]) if (d + f < b) rows.add(d + f); }
  for (const v of [S0, S1]) if (v > a && v < b) rows.add(v);
  const R = [...rows].sort((p, q) => p - q);
  for (let i = 0; i < R.length - 1; i++) {
    const p = R[i], q = R[i + 1], m = (p + q) / 2; if (q - p < .001) continue;
    const ls = LINES.map(f => [f(p), f(q), f(m)]).filter(l => l[2] >= -wallX && l[2] <= wallX).sort((u, v) => u[2] - v[2]); let n = 0;
    for (let j = 1; j <= ls.length; j++) {
      const A = ls[n], B = ls[j]; if (!B) break; if (B[2] - A[2] < .004) continue; const mid = (A[2] + B[2]) / 2, k = zone(mid, m), nx = ls[j + 1] && ls[j + 1][2] - B[2] > .004 && B[2] !== 4.45 ? zone((B[2] + ls[j + 1][2]) / 2, m) : null;
      if (k !== null && k === nx && mid < 4.45 === (ls[j + 1][2] + B[2]) / 2 < 4.45 && k !== 'kerb') continue;   // the same paving goes on past this line
      n = j; if (k === null) continue;
      const up = k === 'kerb' ? .08 : k === 'deck' ? .012 : 0, y0 = groundAt(mid, p) + up, y1 = groundAt(mid, q) + up, P = [[A[0], y0, z(p)], [B[0], y0, z(p)], [B[1], y1, z(q)], [A[1], y1, z(q)]], t = GT[LAYER[k]];
      K.quad(...P, LAYER[k], COL[k === 'char' && k === zone(px(m), m) ? 'char' : k], k === 'deck' ? P.flatMap(v => [(v[2] - K.shift) / t, v[0] / t]) : undefined);
      if (k === 'kerb') { const s = stream(m), out = mid > s ? 1 : 0, w = out ? A : B, o = out ? B : A, g = (e, ya, yb, da, db, c) => !out ? K.quad([e[1], ya, z(q)], [e[0], ya, z(p)], [e[0], yb, z(p)], [e[1], yb, z(q)], G.GRAIN, [c, c, db, db]) : K.quad([e[0], ya, z(p)], [e[1], ya, z(q)], [e[1], yb, z(q)], [e[0], yb, z(p)], G.GRAIN, [c, c, db, db]);
        // inside: down to the bed, wet and dark at the foot; outside: the little step up from the paving
        const inn = (e, ya, yb, ca, cb) => !out ? K.quad([e[0], ya, z(p)], [e[1], ya, z(q)], [e[1], yb, z(q)], [e[0], yb, z(p)], G.GRAIN, [ca, ca, cb, cb]) : K.quad([e[1], ya, z(q)], [e[0], ya, z(p)], [e[0], yb, z(p)], [e[1], yb, z(q)], G.GRAIN, [ca, ca, cb, cb]);
        inn(w, BED, Y - .14, mul(COL.kerbDark, .5), mul(COL.kerbDark, .8)); inn(w, Y - .14, Y + .08, mul(COL.kerb, .8), COL.kerb); g(o, y0 - .08, y0, 0, COL.kerb, mul(COL.kerb, .75)); }
    }
    if (m > S0 && m < S1) { const e = d => [stream(d) - HW * stretch(d) - .02, stream(d) + HW * stretch(d) + .02], u = e(p), v = e(q); K.quad([u[0], BED, z(p)], [u[1], BED, z(p)], [v[1], BED, z(q)], [v[0], BED, z(q)], G.PEB, COL.bed); if (T.WT) T.WT.push([u[0], u[1], z(p), v[0], v[1], z(q)]); }
  }
  // the stream's two ends: a block of granite across it, the water coming out from under it
  for (const [v, s] of [[S0, 1], [S1, -1]]) if (v >= a && v < b) { const x = stream(v), y = Y; K.box(x - 1.25, x + 1.25, BED, y + .34, z(v) - .3, z(v) + .3, G.GRAIN, COL.kerb, 'FBRLT'); K.box(x - .5, x + .5, y - .12, y - .04, s > 0 ? z(v) - .5 : z(v) + .3, s > 0 ? z(v) - .3 : z(v) + .5, G.GRAIN, COL.kerbDark, 'FBRLT'); }
  // the bridges' low edge beams
  for (const [p, q] of TURNS) { const d0 = p - 1.2, d1 = q + 1.2; if (d0 > b || d1 < a) continue; for (const s of [-1, 1]) for (let d = Math.max(a, d0); d < Math.min(b, d1) - .01; d += 1) { const e = Math.min(d + 1, d1, b), xa = px(d) + s * 3.35, xb = px(e) + s * 3.35, w = .15, y = Y + .2;
      K.quad([xa - w, y, z(d)], [xa + w, y, z(d)], [xb + w, y, z(e)], [xb - w, y, z(e)], G.PLANK, COL.beam); K.quad([xa + w, y - .5, z(d)], [xb + w, y - .5, z(e)], [xb + w, y, z(e)], [xa + w, y, z(d)], G.PLANK, mul(COL.beam, .8)); K.quad([xb - w, y - .5, z(e)], [xa - w, y - .5, z(d)], [xa - w, y, z(d)], [xb - w, y, z(e)], G.PLANK, mul(COL.beam, .8));
      if (d === Math.max(a, d0) || e === d1) { const dd = d === Math.max(a, d0) ? d : e, xx = px(dd) + s * 3.35; K.quad([xx - w, y - .3, z(dd)], [xx + w, y - .3, z(dd)], [xx + w, y, z(dd)], [xx - w, y, z(dd)], G.PLANK, COL.beam); K.quad([xx + w, y - .3, z(dd)], [xx - w, y - .3, z(dd)], [xx - w, y, z(dd)], [xx + w, y, z(dd)], G.PLANK, COL.beam); } } }
}
// a lawn island with its granite kerb, between two edges that follow the stream; humped a little
function island(T, d0, d1, xa, xb) {
  const K = T.K, z = d => T.dc - d, N = Math.max(6, Math.round((d1 - d0) / 1.1)), rows = [];
  for (let i = 0; i <= N; i++) { const u = -1 + 2 * i / N, f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), .5), d = lerp(d0, d1, i / N), c = (xa(d) + xb(d)) / 2, h = (xb(d) - xa(d)) / 2 * Math.max(.3, f); rows.push([d, c, h, f]); }
  const kw = .13, kh = .13, up = f => .1 + .26 * f;
  for (let i = 0; i < N; i++) { const [d, c, h, f] = rows[i], [e, c2, h2, f2] = rows[i + 1], y = Y + kh, A = z(d), B = z(e);
    for (const s of [-1, 1]) { const o0 = c + s * h, o1 = c2 + s * h2, i0 = c + s * (h - kw), i1 = c2 + s * (h2 - kw); s > 0 ? K.quad([o0, Y, A], [o1, Y, B], [o1, y, B], [o0, y, A], G.GRAIN, COL.stone) : K.quad([o1, Y, B], [o0, Y, A], [o0, y, A], [o1, y, B], G.GRAIN, COL.stone); s > 0 ? K.quad([i0, y, A], [o0, y, A], [o1, y, B], [i1, y, B], G.GRAIN, COL.stone) : K.quad([o0, y, A], [i0, y, A], [i1, y, B], [o1, y, B], G.GRAIN, COL.stone);
      const m0 = c + s * h * .45, m1 = c2 + s * h2 * .45, ym0 = Y + up(f), ym1 = Y + up(f2), g = COL.grass, g2 = mul(COL.grass, .8);
      s > 0 ? K.quad([m0, ym0, A], [i0, y - .02, A], [i1, y - .02, B], [m1, ym1, B], G.GRASS, [g, g2, g2, g]) : K.quad([i0, y - .02, A], [m0, ym0, A], [m1, ym1, B], [i1, y - .02, B], G.GRASS, [g2, g, g, g2]); }
    K.quad([c - h * .45, Y + up(f), A], [c + h * .45, Y + up(f), A], [c2 + h2 * .45, Y + up(f2), B], [c2 - h2 * .45, Y + up(f2), B], G.GRASS, COL.grass); }
  for (const [i, s] of [[0, 1], [N, -1]]) { const [d, c, h] = rows[i], y = Y + kh, A = z(d); s > 0 ? K.quad([c - h, Y, A], [c + h, Y, A], [c + h, y, A], [c - h, y, A], G.GRAIN, COL.stone) : K.quad([c + h, Y, A], [c - h, Y, A], [c - h, y, A], [c + h, y, A], G.GRAIN, COL.stone); }
}
// a street across, over the old lanes and out between the houses; the crossing in line with the promenade
function crossStreet(T, d, sg) {
  const K = T.K, z = v => T.dc - v, c = hex('#59595a'), w = hex('#c9c9c3'), y = .016;
  const flat = (x0, x1, d0, d1, ya, yb, col, L = G.ASPH) => { if (d1 - d0 > 8) { flat(x0, x1, d0, (d0 + d1) / 2, ya, yb, col, L); d0 = (d0 + d1) / 2; } K.quad([x0, ya, z(d0)], [x1, yb, z(d0)], [x1, yb, z(d1)], [x0, ya, z(d1)], L, col); }, e0 = d - HALF, e1 = d + HALF;
  for (let x = -13; x < 4.1; x += 4.3) flat(x, Math.min(4.2, x + 4.3), e0, e1, y, y, c); flat(4.2, 4.9, e0, e1, y, .2, c); flat(-13.9, -13, e0, e1, .2, y, c); flat(4.9, 126, e0, e1, .2, .2, c); flat(-126, -13.9, e0, e1, .2, .2, c);
  // clipped hedges along the side street, between the rider and where the cars drive out of sight
  for (const s of [-1, 1]) { const x0 = sg > 0 ? 44 : 23, zz = z(e0 - 1.6); K.box(s > 0 ? x0 : -126, s > 0 ? 126 : -x0, 0, 2.1, zz - .6, zz + .6, G.GRASS, hex('#46592f'), 'FBRLT'); }
  for (const [x0, x1, yy] of [[5.2, 126, .206], [-126, -14.2, .206]]) for (const o of [-.08, .08]) flat(x0, x1, d + o - .05, d + o + .05, yy, yy, hex('#c79a2f'), G.GRAIN);
  // granite round the feet of the corner houses, over what is left there of the old road's kerb
  { const p = sg > 0 ? e1 : e0 - 1.8; for (const s of [-1, 1]) K.box(s > 0 ? wallX - .02 : -24, s > 0 ? 24 : .02 - wallX, 0, .225, z(p + 1.8), z(p), G.SETT, COL.sett, 'FBRLT'); }
  // bars along the cars' way, one beside the other in the walkers'
  for (let k = -5; k <= 5; k++) flat(-4.2, 4, d + k * 1.08 - .24, d + k * 1.08 + .24, y + .006, y + .006, w, G.GRAIN);
  for (const s of [-1, 1]) { const yy = s > 0 ? .206 : y + .006; flat(s > 0 ? 5.4 : -6.2, s > 0 ? 6 : -5.6, s > 0 ? d - 6 : d + .4, s > 0 ? d - .4 : d + 6, yy, yy, w, G.GRAIN); }
}

/* ================= the houses ================= */
const HC = {
  white: hex('#d2cfc8'), cream: hex('#c9bda4'), beige: hex('#b8a084'), sand: hex('#a8916f'), grey: hex('#8b8984'), stone: hex('#a7a297'), pale: hex('#bcb7ac'), conc: hex('#9f9c95'), dark: hex('#3b3e41'), zinc: hex('#70757a'), bronze: hex('#4d4037'), wood: hex('#a87a4e'), woodDark: hex('#6e4d33'), red: hex('#8f5a48'), black: hex('#26282a'), sage: hex('#7c8a74'),
  steel: hex('#2c2f32'), coping: hex('#8e8c87')
};
// the shops: floor, back wall (layer, colour), side walls, ceiling, what stands in it, its fabric
const TRADES = {
  cafe: { fl: [W.WOOD, '#a77f55'], bk: [W.BRICK, '#b9a890'], sd: '#cfc4b2', ce: '#d9d0c0', cloth: '#2f4a3e', kit: 'bar' }, bakery: { fl: [W.STONE, '#b9ab96'], bk: [W.PLAIN, '#d8c29a'], sd: '#dccfb8', ce: '#e2d8c6', cloth: '#a9804f', kit: 'bread' },
  flowers: { fl: [W.CONC, '#9b978e'], bk: [W.PLAIN, '#93a58d'], sd: '#cfd3c4', ce: '#dadacd', cloth: '#5d7a5c', kit: 'flowers' }, books: { fl: [W.WOOD, '#8e6843'], bk: [W.WOOD, '#7c5836'], sd: '#cbbfa8', ce: '#d6ccba', cloth: '#31425a', kit: 'books' },
  pasta: { fl: [W.STONE, '#8b7b69'], bk: [W.PLAIN, '#a8503f'], sd: '#d8c8b0', ce: '#d9ccb8', cloth: '#7a2f2b', kit: 'tables' }, wine: { fl: [W.WOOD, '#5f4230'], bk: [W.BRICK, '#6d4b40'], sd: '#8c7763', ce: '#a89882', cloth: '#45232c', kit: 'bar' },
  dress: { fl: [W.CONC, '#b5b0a6'], bk: [W.PLAIN, '#d9d4cb'], sd: '#dcd7ce', ce: '#e6e2da', cloth: '#c9c1b2', kit: 'dress' }, craft: { fl: [W.CONC, '#94908a'], bk: [W.PLAIN, '#6b7f88'], sd: '#c4c3bb', ce: '#d2cfc6', cloth: '#4e6470', kit: 'books' }
};
const TRADE_OF = [['cafe', 0], ['bakery', 1], ['flowers', 2], ['books', 3], ['pasta', 4], ['pasta', 5], ['cafe', 6], ['bakery', 7], ['pasta', 8], ['dress', 9], ['craft', 10], ['craft', 11], ['wine', 12], ['bakery', 13], ['cafe', 14], ['pasta', 15]];
const PAL = ['#b8483a', '#d9a441', '#3f6c8c', '#5f7f56', '#d7cdbb', '#8a5a7a', '#2f3b46', '#c97b4a'].map(h => hex(h)), BREAD = ['#b9793a', '#8f5426', '#d2a05c', '#a5652f'].map(h => hex(h)), CLOTHES = ['#5a6b7d', '#c7b89d', '#8d5a4a', '#33373c', '#a9b39b', '#d5cfc3'].map(h => hex(h));
const RL = ROOM + W.PLAIN;

// one house. f: where its front stands (frame()); o: what it is
function house(T, f, o, id) {
  const { K, D, GL, L } = T; for (const k of [K, D, GL]) { k.at = f; k.shift = (id * 3.71) % 48; }
  const w2 = o.W / 2, r = TX.rng(7000 + id * 13), gh = o.gh || 4, fh = o.fh || 3.3, n = o.n, trim = o.trim || HC.steel, [wl, wc] = o.wall, pt = (x, y, z) => [f.x + f.ux * x + f.wx * z, f.y + y, f.z + f.uz * x + f.wz * z];
  const bush = (x, y, z, rx, ry, rz, num, cell, size, opt) => { const p = pt(x, y, z), s = Math.abs(f.uz) > .5; L.dome(p[0], p[1], p[2], s ? rz : rx, ry, s ? rx : rz, num, cell, size, r, { seg: 6, ring: 2, ...opt }); };
  const F = (x0, x1, y0, y1, z, l, c, uv) => K.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], l, c, uv);
  const bars = (k, x0, x1, y0, y1, z, nv, nh, c, fw = .06) => { const q = (a, b, e, g) => k.quad([a, e, z], [b, e, z], [b, g, z], [a, g, z], W.PLAIN, c); q(x0, x1, y0, y0 + fw); q(x0, x1, y1 - fw, y1); q(x0, x0 + fw, y0 + fw, y1 - fw); q(x1 - fw, x1, y0 + fw, y1 - fw); for (let i = 1; i < nv; i++) { const x = lerp(x0, x1, i / nv); q(x - fw / 2, x + fw / 2, y0 + fw, y1 - fw); } for (let i = 1; i < nh; i++) { const y = lerp(y0, y1, i / nh); q(x0 + fw, x1 - fw, y - fw / 2, y + fw / 2); } };
  const reveal = (x0, x1, y0, y1, z, dep, l, c, floor = c) => { const q = z - dep; K.quad([x0, y0, z], [x1, y0, z], [x1, y0, q], [x0, y0, q], l, floor); K.quad([x0, y1, q], [x1, y1, q], [x1, y1, z], [x0, y1, z], l, c); K.quad([x0, y0, z], [x0, y0, q], [x0, y1, q], [x0, y1, z], l, c); K.quad([x1, y0, q], [x1, y0, z], [x1, y1, z], [x1, y1, q], l, c); };
  const pane = (x0, x1, y0, y1, z, nv = 2, nh = 1, c = trim) => { const cw = Math.max(1, Math.round((x1 - x0) / 2.2)); for (let i = 0; i < cw; i++) { const k = Math.floor(r() * 8), u = k % 4 / 4, v = (k >> 2) / 2; F(lerp(x0, x1, i / cw), lerp(x0, x1, (i + 1) / cw), y0, y1, z, PANE, [1, 1, 1], [u + .006, v + .49, u + .244, v + .49, u + .244, v + .01, u + .006, v + .01]); } bars(K, x0, x1, y0, y1, z + .04, nv, nh, c); };
  const wall = (x0, x1, y0, y1, z, holes, l = wl, c = wc) => { let a = x0; for (const h of holes.slice().sort((p, q) => p[0] - q[0])) { if (h[0] - a > .01) F(a, h[0], y0, y1, z, l, c); if (h[2] - y0 > .01) F(h[0], h[1], y0, h[2], z, l, c); if (y1 - h[3] > .01) F(h[0], h[1], h[3], y1, z, l, c); a = h[1]; } if (x1 - a > .01) F(a, x1, y0, y1, z, l, c); };
  const window = (h, z, dep = .2, nv = 2, nh = 1, sill = true) => { reveal(h[0], h[1], h[2], h[3], z, dep, wl, mul(wc, .92)); pane(h[0], h[1], h[2], h[3], z - dep, nv, nh); if (sill) K.box(h[0] - .08, h[1] + .08, h[2] - .07, h[2], z, z + .07, W.PLAIN, o.sill || HC.coping, 'FTD'); };
  const rail = (x0, x1, y, z, kind, ends = 0) => {   // a balustrade 1.05 m high along the front (and back to the wall at its ends)
    const rn = (a, b, h, t) => K.box(a, b, y + h - t, y + h, z - .03, z + .03, W.PLAIN, trim, 'FBTD'); rn(x0, x1, 1.05, .05);
    if (kind === 'glass') { GL.quad([x0, y + .08, z], [x1, y + .08, z], [x1, y + 1, z], [x0, y + 1, z], 0, [1, 1, 1]); for (let i = 0, k = Math.max(1, Math.round((x1 - x0) / 1.5)); i <= k; i++) { const x = lerp(x0, x1, i / k); F(x - .02, x + .02, y, y + 1, z + .01, W.PLAIN, trim); } }
    else { rn(x0, x1, .1, .035); const k = Math.round((x1 - x0) / .16); for (let i = 0; i <= k; i++) { const x = lerp(x0, x1, i / k); F(x - .011, x + .011, y + .08, y + 1.02, z, W.PLAIN, trim); } }
    for (const [x, s] of ends ? [[x0, -1], [x1, 1]] : []) { K.box(x - .025, x + .025, y + 1, y + 1.05, z - ends, z, W.PLAIN, trim, 'RLT'); const a = [x, y + .08, s > 0 ? z : z - ends], b = [x, y + .08, s > 0 ? z - ends : z]; GL.quad(a, b, [b[0], y + 1, b[2]], [a[0], y + 1, a[2]], 0, [1, 1, 1]); }
  };
  const pots = (x0, x1, y, z, cell = 1, h = .32) => { K.box(x0, x1, y, y + .28, z - .13, z + .13, W.PLAIN, o.pot || HC.bronze, 'FRLT'); const k = Math.max(1, Math.round((x1 - x0) / .7)); for (let i = 0; i < k; i++) bush(lerp(x0, x1, (i + .5) / k), y + .3, z, (x1 - x0) / k * .62, h * (.8 + r() * .5), .26, MOB ? 12 : 22, cell, .38, { base: -.35 }); };

  /* ground floor */
  const pier = o.pier ?? .4, st = o.stair ? 4.6 : 0, sx = o.stair || 1, a0 = -w2 + pier + (sx < 0 ? st : 0), a1 = w2 - pier - (sx > 0 ? st : 0), oh = gh - .82, zc = -.24;
  const gl = o.base || o.wall, H0 = -Y;
  F(-w2, a0, H0, gh, 0, ...gl); F(a1, w2, H0, gh, 0, ...gl); F(a0, a1, oh, gh, 0, ...(o.fascia || gl)); F(a0, a1, H0, .02, 0, W.CONC, HC.conc);
  reveal(a0, a1, .02, oh, 0, -zc, gl[0], mul(gl[1], .85), mul(HC.conc, .8));
  // the shopfront: bays with a door in the middle one
  const nb = Math.max(3, Math.round((a1 - a0) / 1.75) | 1), bw = (a1 - a0) / nb, frm = o.front || trim, kick = o.kick || 0; for (let i = 0; i <= nb; i++) { const x = a0 + i * bw; K.box(x - .04, x + .04, .02, oh, zc - .05, zc + .06, W.PLAIN, frm, 'FRL'); }
  K.box(a0, a1, oh - .09, oh, zc - .05, zc + .06, W.PLAIN, frm, 'FD'); if (o.transom !== 0) K.box(a0, a1, 2.42, 2.5, zc - .05, zc + .06, W.PLAIN, frm, 'FTD');
  const db = (nb - 1) / 2; for (let i = 0; i < nb; i++) { const x = a0 + i * bw; if (i === db) { for (const q of [x + .07, x + bw - .17]) F(q, q + .1, .02, 2.42, zc + .03, W.PLAIN, frm); F(x + .07, x + bw - .07, .02, .2, zc + .03, W.PLAIN, frm); K.box(x + .22, x + .25, .8, 1.7, zc + .06, zc + .1, W.PLAIN, HC.wood, 'FRL'); } else F(x + .04, x + bw - .04, .02, .12 + kick, zc + .03, kick ? W.WOOD : W.PLAIN, kick ? o.kickC || HC.woodDark : frm); }
  GL.quad([a0, .05, zc], [a1, .05, zc], [a1, oh - .05, zc], [a0, oh - .05, zc], 0, [1, 1, 1]);
  room(T, a0, a1, oh, TRADES[o.trade], r, bush, { deep: 4.8 });
  // the sign: letters on a board over the shopfront; and one hung out from the wall
  const plate = (i, x0, x1, y0, y1, z) => { const u = i % 2 / 2, v = Math.floor(i / 2) / 8; F(x0, x1, y0, y1, z, SIGN + W.SIGN, [1, 1, 1], [u + .01, v + .123, u + .49, v + .123, u + .49, v + .002, u + .01, v + .002]); };
  { const i = o.sign, sw = 2.5, sc = (a0 + a1) / 2 + (o.signX || 0), y = oh + .12, z = .09; plate(i, sc - sw / 2, sc + sw / 2, y, y + .625, z); K.box(sc - sw / 2, sc + sw / 2, y, y + .625, 0, z, W.PLAIN, hex(SIGNS[i][1], .8), 'RLTD'); }
  if (o.blade) { const x = o.blade * (w2 - .3), y = 2.75, i = o.sign, u = i % 4 / 4, v = Math.floor(i / 4) / 4, a = .16, b = .86, uv = [u + .004, v + .246, u + .246, v + .246, u + .246, v + .004, u + .004, v + .004]; for (const q of [1, -1]) { const X = x + q * .045; q > 0 ? K.quad([X, y, b], [X, y, a], [X, y + .7, a], [X, y + .7, b], SIGN + W.BLADE, [1, 1, 1], uv) : K.quad([X, y, a], [X, y, b], [X, y + .7, b], [X, y + .7, a], SIGN + W.BLADE, [1, 1, 1], uv); } K.box(x - .045, x + .045, y, y + .7, a, b, W.PLAIN, HC.steel, 'FTD'); K.box(x - .02, x + .02, y + .72, y + .76, 0, b, W.PLAIN, HC.steel, 'RLT'); }
  // awning: a sloped cloth with a hanging edge; striped ones in two tones
  if (o.awn) { const y = oh + .06, out = 1.35, dr = .5, [c1, c2, bays] = o.awn, sp = bays ? Array.from({ length: nb }, (_, i) => [a0 + i * bw + .08, a0 + (i + 1) * bw - .08]) : [[a0 - .1, a1 + .1]];
    for (const [p, q] of sp) { const m = c2 ? Math.max(3, Math.round((q - p) / .3)) : 1; for (let i = 0; i < m; i++) { const x0 = lerp(p, q, i / m), x1 = lerp(p, q, (i + 1) / m), c = c2 && i % 2 ? c2 : c1; K.quad([x0, y - dr, out], [x1, y - dr, out], [x1, y, .05], [x0, y, .05], W.PLAIN, c); F(x0, x1, y - dr - .2, y - dr, out, W.PLAIN, mul(c, .92)); }
      K.quad([p, y - .02, .05], [q, y - .02, .05], [q, y - dr - .02, out - .01], [p, y - dr - .02, out - .01], CLOTH, mul(c1, .8)); for (const [x, s] of [[p, -1], [q, 1]]) s > 0 ? K.quad([x, y - dr, out], [x, y - dr, .05], [x, y, .05], [x, y, .05], W.PLAIN, mul(c1, .8)) : K.quad([x, y - dr, .05], [x, y - dr, out], [x, y, .05], [x, y, .05], W.PLAIN, mul(c1, .8)); } }
  // lamps on the piers
  for (const x of [a0 - pier / 2, a1 + pier / 2]) { K.box(x - .06, x + .06, 2.35, 2.62, .05, .17, LAMP, hex('#e8c48c'), 'FRLD'); K.box(x - .075, x + .075, 2.62, 2.66, 0, .185, W.PLAIN, trim, 'FRLT'); }
  // plants beside the door, a bench under a window
  if (!o.bare) { const x0 = a0 + db * bw, big = r() < .5; for (const [x, s] of [[x0 - .35, 1], [x0 + bw + .35, 1]]) { const e = .2 + r() * .06; K.box(x - e, x + e, 0, .5, .28 - e + .1, .28 + e + .1, W.PLAIN, o.pot || HC.dark, 'FRLT'); big ? bush(x, .86, .38, .3, .42, .3, MOB ? 14 : 24, 1, .36, { base: -.8, free: 1 }) : L.tuft(...pt(x, .46, .38), .8, 1.15, 7, [.9, 1, .85], r, .3); }
    if (o.trade !== 'flowers' && nb > 3) { const bx = a0 + bw * .1, bl = Math.min(1.8, bw * (db - .35)); for (let i = 0; i < 3; i++) K.box(bx, bx + bl, .42, .46, .3 + i * .14, .42 + i * .14, W.WOOD, HC.wood, i === 2 ? 'FTRL' : 'TRL'); for (const x of [bx + .1, bx + bl - .16]) K.box(x, x + .06, 0, .42, .32, .66, W.PLAIN, HC.steel, 'FRL'); }
    if (o.trade === 'flowers') for (const s of [-1, 1]) for (let t = 0; t < 2; t++) for (let i = 0; i < 4; i++) { const x = (a0 + a1) / 2 + s * (bw * .9 + i * .42), z = .85 - t * .36, y = t * .34; K.box(x - .13, x + .13, y, y + .3, z - .13, z + .13, W.PLAIN, hex('#8f979a'), t ? 'FT' : 'FRLT'); bush(x, y + .42, z, .2, .22, .2, 10, i % 3 ? 2 + (i + t) % 2 : 5, .3, { base: -.2 }); }
  }

  /* upper floors */
  let top = gh + (n - 1) * fh; const back = [];
  for (let i = 0; i < n - 1; i++) {
    const y0 = gh + i * fh, y1 = y0 + fh, last = i === n - 2, z = last && o.set ? -o.set : 0, u = o.up[i % o.up.length], e = .02;
    if (last && o.set) {   // the top floor stands back: a roof terrace in front of it
      K.quad([-w2, y0, 0], [w2, y0, 0], [w2, y0, z], [-w2, y0, z], W.WOOD, HC.wood); K.box(-w2, w2, y0, y0 + .12, -.3, 0, W.PLAIN, HC.coping, 'FTB'); rail(-w2 + .1, w2 - .1, y0 + .12, -.14, 'glass', o.set - .2);
      if (o.roofplants !== 0) pots(-w2 + .5, w2 * (.1 + r() * .5), y0, -.55, r() < .3 ? 2 : 1, .42);
      const [tl, tc] = o.top || o.wall; const h = [-w2 + .7, w2 - .7, y0 + .15, y1 - .55]; wall(-w2, w2, y0, y1, z, [h], tl, tc); reveal(...h, z, .15, tl, tc); pane(...h, z - .15, Math.round((h[1] - h[0]) / 1.5), 1);
      if (o.pergola) { for (const x of [-w2 + .4, 0, w2 - .4]) K.box(x - .06, x + .06, y0, y0 + 2.5, -.75, -.63, W.WOOD, HC.woodDark, 'FBRL'); K.box(-w2 + .2, w2 - .2, y0 + 2.5, y0 + 2.66, -.76, -.62, W.WOOD, HC.woodDark, 'FBTD'); for (let q = 0; q <= 9; q++) { const x = lerp(-w2 + .3, w2 - .3, q / 9); K.box(x - .035, x + .035, y0 + 2.62, y0 + 2.76, z, -.4, W.WOOD, HC.woodDark, 'FRLD'); } }
      else if (o.sail) { const x = w2 * .35, y = y0 + 2.35; K.rod(pt0(x, y0, z * .5), pt0(x, y + .3, z * .5), .025, W.PLAIN, HC.zinc, 5); const s = 1.15, q = [[-s, -s], [s, -s], [s, s], [-s, s]]; for (let k = 0; k < 4; k++) { const [ax, az] = q[k], [bx, bz] = q[(k + 1) % 4]; K.quad([x + bx, y, z * .5 + bz], [x + ax, y, z * .5 + az], [x, y + .42, z * .5], [x, y + .42, z * .5], W.PLAIN, o.awn ? o.awn[0] : HC.cream); K.quad([x + ax, y, z * .5 + az], [x + bx, y, z * .5 + bz], [x, y + .4, z * .5], [x, y + .4, z * .5], CLOTH, mul(o.awn ? o.awn[0] : HC.cream, .8)); } }
      continue;
    }
    if (u === 'none') { F(-w2, w2, y0, y1, 0, wl, wc); continue; }
    if (u === 'punch' || u === 'tall') { const c = o.cols || Math.max(2, Math.round(o.W / 3.1)), ww = o.ww || 1.35, sy = u === 'tall' ? .12 : .85, hs = []; for (let k = 0; k < c; k++) { const x = lerp(-w2, w2, (k + .5) / c) + (o.stagger ? (i % 2 ? .35 : -.35) : 0); hs.push([x - ww / 2, x + ww / 2, y0 + sy, y0 + 2.6]); }
      wall(-w2, w2, y0, y1, 0, hs); hs.forEach((h, k) => { window(h, 0, .2, ww > 1.7 ? 3 : 2, u === 'tall' ? 1 : 2, u !== 'tall'); if (u === 'tall') rail(h[0] - .05, h[1] + .05, y0 + .1, .1, 'bars'); if (o.panel) { F(h[1] + .03, h[1] + .6, h[2], h[3], .025, W.WOOD, HC.wood); K.box(h[1] + .03, h[1] + .6, h[2], h[3], 0, .025, W.WOOD, HC.wood, 'RT'); } if (o.box && (k + i) % 2 === 0 && u !== 'tall') pots(h[0], h[1], h[2] - .02, .17, r() < .5 ? 2 : 1, .24); }); }
    else if (u === 'band') { const h = [-w2 + .45, w2 - .45, y0 + .75, y0 + 2.75]; wall(-w2, w2, y0, y1, 0, [h]); window(h, 0, .28, Math.round((h[1] - h[0]) / 1.4), 1); if (o.fins) for (let k = 0, m = Math.round((h[1] - h[0]) / .42); k <= m; k++) { const x = lerp(h[0], h[1], k / m); if ((k + i * 5) % 11 < 7) K.box(x - .03, x + .03, h[2] - .2, h[3] + .2, .02, .2, W.WOOD, HC.wood, 'FRL'); } }
    else if (u === 'loggia') { const L0 = o.flip ? [-w2 + .35, .3] : [-.3, w2 - .35], h = [L0[0], L0[1], y0 + .1, y1 - .4], hw = o.flip ? [w2 * .55 - .7, w2 * .55 + .7, y0 + .85, y0 + 2.6] : [-w2 * .55 - .7, -w2 * .55 + .7, y0 + .85, y0 + 2.6], dp = 1.5; wall(-w2, w2, y0, y1, 0, [h, hw]); window(hw, 0, .2, 2, 2); reveal(...h, 0, dp, wl, mul(wc, .75), HC.wood); pane(h[0], h[1], h[2], h[3], -dp, Math.round((h[1] - h[0]) / 1.2), 1); rail(h[0], h[1], y0 + .1, -.06, o.rail || 'glass'); pots(h[0] + .2, h[0] + 1.6, y0 + .1, -.4, r() < .4 ? 3 : 1, .5); if (r() < .7) L.tuft(...pt(h[1] - .5, y0 + .3, -.7), 1.1, 1.7, 7, [.85, .95, .8], r, .3); }
    else if (u === 'balcony') { const c = 2, ww = 2.1, hs = []; for (let k = 0; k < c; k++) { const x = lerp(-w2, w2, (k + .5) / c); hs.push([x - ww / 2, x + ww / 2, y0 + .1, y0 + 2.6]); } wall(-w2, w2, y0, y1, 0, hs); hs.forEach((h, k) => { window(h, 0, .2, 3, 1, false); if ((k + i) % 2 === 0 || o.allbal) { const p = h[0] - .3, q = h[1] + .3; K.box(p, q, y0 - .1, y0 + .08, 0, 1.15, W.PLAIN, HC.coping, 'FRLTD'); rail(p + .03, q - .03, y0 + .08, 1.1, o.rail || 'bars', 1.05); pots(p + .2, q - .2, y0 + .1, .85, (k + i) % 3 ? 1 : 2, .4); } }); }
    else if (u === 'box') { const h = [-w2 + .8, w2 - .8, y0 + .35, y1 - .3], bd = .6, bc = o.boxC || HC.dark, t = .16; wall(-w2, w2, y0, y1, 0, []); K.box(h[0], h[1], h[2], h[3], 0, bd, o.boxL ?? W.PLAIN, bc, 'RLTD'); wallRing(h, bd, t, bc); const g = [h[0] + t, h[1] - t, h[2] + t, h[3] - t]; reveal(...g, bd, .3, W.PLAIN, bc); pane(...g, bd - .3, Math.round((g[1] - g[0]) / 1.7), 1); }
    else if (u === 'screen') { const xs = o.flip ? [-w2 + .3, 0] : [0, w2 - .3], h = [xs[0] + .1, xs[1] - .1, y0 + .3, y0 + 2.75], k0 = o.flip ? w2 * .5 : -w2 * .5, hw = [k0 - 1.1, k0 + 1.1, y0 + .5, y0 + 2.6]; wall(-w2, w2, y0, y1, 0, [h, hw]); window(hw, 0, .22, 2, 1); window(h, 0, .3, 3, 1, false); for (let k = 0, m = Math.round((xs[1] - xs[0]) / .2); k <= m; k++) { const x = lerp(xs[0], xs[1], k / m); K.box(x - .035, x + .035, y0 - .02, y1 + .02, .03, .14, W.WOOD, o.batten || HC.wood, 'FRL'); } }
    if (o.course) K.box(-w2, w2, y1 - .09, y1 + .07, 0, .06, W.PLAIN, o.course, 'FTD');
  }
  function pt0(x, y, z) { return [x, y, z]; }
  function wallRing(h, z, t, c) { F(h[0], h[1], h[2], h[2] + t, z, W.PLAIN, c); F(h[0], h[1], h[3] - t, h[3], z, W.PLAIN, c); F(h[0], h[0] + t, h[2] + t, h[3] - t, z, W.PLAIN, c); F(h[1] - t, h[1], h[2] + t, h[3] - t, z, W.PLAIN, c); }

  /* its sides, its top */
  const zt = o.set ? -o.set : 0, yt = top, y2 = o.set ? top - fh : top, dep = -9;
  for (const s of [-1, 1]) { const x = s * w2, q = (z0, z1, a, b, l, c) => s > 0 ? K.quad([x, a, z1], [x, a, z0], [x, b, z0], [x, b, z1], l, c) : K.quad([x, a, z0], [x, a, z1], [x, b, z1], [x, b, z0], l, c); q(dep, 0, H0, y2, wl, wc); if (o.set) q(dep, zt, y2, yt, ...(o.top || o.wall)); }
  { const pc = o.cope || HC.coping, ph = .42; const [tl, tc] = o.set ? o.top || o.wall : o.wall; F(-w2, w2, yt, yt + ph, zt, tl, tc); for (const s of [-1, 1]) { const x = s * w2; s > 0 ? K.quad([x, yt, zt], [x, yt, dep], [x, yt + ph, dep], [x, yt + ph, zt], tl, tc) : K.quad([x, yt, dep], [x, yt, zt], [x, yt + ph, zt], [x, yt + ph, dep], tl, tc); } K.box(-w2 - .03, w2 + .03, yt + ph, yt + ph + .07, zt - .3, zt + .06, W.PLAIN, pc, 'FTDRLB'); K.quad([-w2, yt + .1, zt], [w2, yt + .1, zt], [w2, yt + .1, dep], [-w2, yt + .1, dep], W.CONC, HC.conc);
    if (o.eave) K.box(-w2 - .1, w2 + .1, yt - .25, yt - .08, zt, zt + o.eave, W.WOOD, HC.wood, 'FTDRL');
    if (o.head) { const a = o.head * w2 * .4; K.box(a - 1.4, a + 1.4, yt, yt + 2.3, -7.5, -4.4, W.PLAIN, HC.zinc, 'FRLT'); }
    if (o.terr) {   // a railing round the roof, set a little back from its edge; behind it plants, and here and there a parasol
      const y = yt + ph + .07, zz = -.2, e = w2 - .15, c = hex('#a9adae'), bar = (h, t) => { K.box(-e, e, y + h, y + h + t, zz - .02, zz + .02, W.PLAIN, c, 'FBTD'); for (const s of [-1, 1]) K.box(s * e - .02, s * e + .02, y + h, y + h + t, -6, zz, W.PLAIN, c, 'RLTD'); }; bar(.78, .045); bar(.5, .025); bar(.22, .025);
      const m = Math.round(e * 2 / 1.6); for (let i = 0; i <= m; i++) { const x = lerp(-e, e, i / m); K.box(x - .02, x + .02, y, y + .8, zz - .02, zz + .02, W.PLAIN, c, 'FBRL'); } for (const s of [-1, 1]) for (const q of [-1.9, -3.6, -6]) K.box(s * e - .02, s * e + .02, y, y + .8, q - .02, q + .02, W.PLAIN, c, 'FBRL');
      const p = r(), x = (p - .5) * w2; pots(-w2 * .8, -w2 * .8 + 2.4, yt + .1, -.75, 1, .75); if (p < .6) { const Y0 = yt + .1, q = 1.25, z = -2.2, P = [[-q, -q], [q, -q], [q, q], [-q, q]], cl = o.awn ? o.awn[0] : HC.cream; K.box(x - .025, x + .025, Y0, Y0 + 2.7, z - .025, z + .025, W.PLAIN, HC.zinc, 'FRL'); for (let k = 0; k < 4; k++) { const [ax, az] = P[k], [bx, bz] = P[(k + 1) % 4]; K.quad([x + bx, Y0 + 2.3, z + bz], [x + ax, Y0 + 2.3, z + az], [x, Y0 + 2.72, z], [x, Y0 + 2.72, z], W.PLAIN, cl); K.quad([x + ax, Y0 + 2.3, z + az], [x + bx, Y0 + 2.3, z + bz], [x, Y0 + 2.7, z], [x, Y0 + 2.7, z], CLOTH, mul(cl, .8)); } } } }
  // stairs outside, up along the front to the floor above
  if (o.stair) { const s = sx, x0 = s > 0 ? w2 - .15 : -w2 + .15, m = 17, run = 4.4 / m, rise = (gh + .1) / m, zi = .05, zo = 1.15, sc = o.stairC || HC.steel; for (let i = 0; i < m; i++) { const xa = x0 - s * (4.4 - i * run), xb = xa + s * run, y = (i + 1) * rise; K.box(Math.min(xa, xb), Math.max(xa, xb), y - .05, y, zi, zo, W.WOOD, HC.wood, s > 0 ? 'FTLD' : 'FTRD'); }
    const lo = [x0 - s * 4.4, 0], hi = [x0, gh + .1]; for (const z of [zi, zo]) { const q = [[lo[0], lo[1], z], [lo[0] + s * .3, lo[1], z], [hi[0], hi[1] - .28, z], [hi[0], hi[1], z]]; if (s < 0) q.reverse(); K.quad(...q, W.PLAIN, sc); const b = q.slice().reverse().map(v => [v[0], v[1], v[2] - .02]); K.quad(...b, W.PLAIN, sc); K.rod([lo[0], 1, z], [hi[0], hi[1] + 1, z], .025, W.PLAIN, sc, 5); for (let i = 0; i <= 8; i++) { const x = lerp(lo[0], hi[0], i / 8), y = lerp(lo[1], hi[1], i / 8); K.box(x - .015, x + .015, y, y + 1, z - .015, z + .015, W.PLAIN, sc, 'FRLB'); } }
    // the wall beside the shop, with a door to the floors above
    const dx = s > 0 ? w2 - pier - st + .5 : -w2 + pier + st - 1.45; F(dx, dx + .95, .02, 2.2, .02, W.PLAIN, HC.black); K.box(dx + .1, dx + .13, .9, 1.3, .02, .06, W.PLAIN, HC.zinc, 'FRL'); }
  if (o.end) endWall(T, f, o, id, o.end);
  for (const k of [K, D, GL]) { k.at = null; k.shift = 0; }
}
// the side of a corner house, seen from the road: a window round the corner with its awning, windows above, and a painted wall or ivy
function endWall(T, f, o, id, s) {
  const { K, L } = T, a = { x: f.x + f.ux * s * o.W / 2, z: f.z + f.uz * s * o.W / 2, y: f.y, ux: -s * f.wx, uz: -s * f.wz, wx: s * f.ux, wz: s * f.uz }, r = TX.rng(8100 + id), gh = o.gh || 4, fh = o.fh || 3.3, trim = o.trim || HC.steel; K.at = a;
  const F = (u0, u1, y0, y1, z, l, c, uv) => { const x0 = s > 0 ? u0 : -u1, x1 = s > 0 ? u1 : -u0; K.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], l, c, uv); }, B = (u0, u1, y0, y1, z0, z1, l, c, q) => K.box(s > 0 ? u0 : -u1, s > 0 ? u1 : -u0, y0, y1, z0, z1, l, c, q);
  const win = (u0, u1, y0, y1, nv, nh) => { const k = Math.floor(r() * 8), u = k % 4 / 4, v = (k >> 2) / 2, w = .07; F(u0, u1, y0, y1, .02, PANE, [1, 1, 1], [u + .006, v + .49, u + .244, v + .49, u + .244, v + .01, u + .006, v + .01]); for (const [p, q, e, g] of [[u0 - w, u1 + w, y0 - w, y0], [u0 - w, u1 + w, y1, y1 + w], [u0 - w, u0, y0, y1], [u1, u1 + w, y0, y1]]) B(p, q, e, g, 0, .1, W.PLAIN, trim, 'FRLTD'); for (let i = 1; i < nv; i++) { const x = lerp(u0, u1, i / nv); F(x - .03, x + .03, y0, y1, .05, W.PLAIN, trim); } for (let i = 1; i < nh; i++) { const y = lerp(y0, y1, i / nh); F(u0, u1, y - .03, y + .03, .05, W.PLAIN, trim); } };
  const fan = (u, y, R, a0, a1, c, z, n = 18) => { const x = s > 0 ? u : -u; for (let i = 0; i < n; i++) { const p = lerp(a0, a1, i / n), q = lerp(a0, a1, (i + 1) / n), b = [x + Math.cos(p) * R, y + Math.sin(p) * R, z], c2 = [x + Math.cos(q) * R, y + Math.sin(q) * R, z]; K.quad([x, y, z], b, c2, c2, W.PLAIN, c); } };
  F(0, 9, -Y, .55, .03, W.STONE, HC.grey); B(0, 9, .55, .6, 0, .05, W.PLAIN, HC.coping, 'FT'); win(.7, 3.7, .75, 3.05, 3, 1);
  { const c = o.awn ? o.awn[0] : hex('#c9bda4'), y = 3.55, m = 10; for (let i = 0; i < m; i++) { const u0 = lerp(.5, 3.9, i / m), u1 = lerp(.5, 3.9, (i + 1) / m), q = c, x0 = s > 0 ? u0 : -u1, x1 = s > 0 ? u1 : -u0; K.quad([x0, y - .45, 1.15], [x1, y - .45, 1.15], [x1, y, .04], [x0, y, .04], W.PLAIN, q); K.quad([x0, y - .63, 1.15], [x1, y - .63, 1.15], [x1, y - .45, 1.15], [x0, y - .45, 1.15], W.PLAIN, mul(q, .92)); K.quad([x0, y - .02, .04], [x1, y - .02, .04], [x1, y - .47, 1.14], [x0, y - .47, 1.14], CLOTH, mul(q, .8)); } }
  const n = o.n - 1 - (o.set ? 1 : 0), top = gh + n * fh, mural = id % 2 === 0; for (let i = 0; i < n; i++) { const y = gh + i * fh; win(1.0, 2.3, y + .85, y + 2.55, 2, 2); win(3.0, 4.0, y + .85, y + 2.55, 1, 2); F(2.42, 2.9, y + .85, y + 2.55, .03, W.WOOD, HC.wood); }
  if (o.set) win(4.6, 7.6, top + .3, top + 2.6, 3, 1);
  if (mural) { const u0 = 4.7, u1 = 8.75, y0 = .85, y1 = top - .35, um = (u0 + u1) / 2, c = ['#d6cbb4', '#c08a45', '#6f8468', '#3a5a60', '#a9583f', '#e0d8c6'].map(v => hex(v)), hw = (u1 - u0) / 2; F(u0, u1, y0, y1, .02, W.STUCCO, c[0]);
    fan(um + .55, y1 - 1.5, 1.05, 0, 6.2832, c[1], .028, 28); fan(u0 + hw * .72, y0 + 2.1, hw * .72, 0, 3.1416, c[2], .032); fan(u1 - hw * .62, y0 + 1.5, hw * .62, 0, 3.1416, c[3], .036); F(u0, u0 + hw * 1.44, y0, y0 + 2.1, .032, W.STUCCO, c[2]); F(u1 - hw * 1.24, u1, y0, y0 + 1.5, .036, W.STUCCO, c[3]); fan(u0 + hw * .95, y0 + .75, hw * .5, 0, 3.1416, c[4], .04); F(u0 + hw * .45, u0 + hw * 1.45, y0, y0 + .75, .04, W.STUCCO, c[4]);
    for (const [y, q] of [[y0 + .52, c[5]], [y0 + .26, c[0]]]) for (let i = 0; i < 16; i++) { const p = i / 16, e = (i + 1) / 16, w = v => y + Math.sin(v * 9.4) * .09, a0 = lerp(u0, u1, p), a1 = lerp(u0, u1, e), x0 = s > 0 ? a0 : -a1, x1 = s > 0 ? a1 : -a0, h0 = w(s > 0 ? p : e), h1 = w(s > 0 ? e : p); K.quad([x0, h0 - .07, .044], [x1, h1 - .07, .044], [x1, h1 + .07, .044], [x0, h0 + .07, .044], W.PLAIN, q); } }
  // ivy climbing from the back corner, or a little of it at the foot of the picture
  for (let i = 0, m = (mural ? .35 : 1) * (MOB ? 110 : 230); i < m; i++) { const q = Math.pow(r(), .8), u = mural ? 9 - r() * r() * 1.1 : 9 - (1 - Math.pow(q, 1.5) * .72) * r() * 5.4, y = -.3 + q * (mural ? 3.2 : top - .3) * (.75 + .25 * Math.sin(u * 2.1)), x = s > 0 ? u : -u, z = .06 + r() * .1, v = .6 + r() * .55, e = .26 + r() * .16, b = r() * .8 - .4, c = Math.cos(b) * e, d = Math.sin(b) * e, t = .1 * e, w = (p, h, g) => [a.ux * p + a.wx * g, h, a.uz * p + a.wz * g], C = w(x, y + a.y, z); L.card([a.x + C[0], C[1], a.z + C[2]], w(c, d, t), w(-d, c, t * 1.6), 1, [v, v, v * .9], w(.1, .35, 1), 0); }
  K.at = f;
}
// what is behind the glass: a lit room with its trade's things in it. K: what can be seen from far off; D: the small things
function room(T, x0, x1, oh, t, r, bush, { deep, at = -.32 }) {
  const { K, D } = T, z0 = at, z1 = at - deep, y0 = .03, y1 = oh + .12, h = (s, k = 1) => hex(s, k), g = (c, a, b) => [mul(c, a), mul(c, a), mul(c, b), mul(c, b)], k0 = t.kit, P = (k, L, c, ...q) => k.quad(...q, ROOM + L, c);
  P(K, t.fl[0], g(h(t.fl[1]), .75, .6), [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); P(K, 0, g(h(t.ce), .6, .85), [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  P(K, t.bk[0], g(h(t.bk[1]), .62, 1.05), [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); P(K, 0, [mul(h(t.sd), .5), mul(h(t.sd), .6), mul(h(t.sd), .95), mul(h(t.sd), .7)], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); P(K, 0, [mul(h(t.sd), .6), mul(h(t.sd), .5), mul(h(t.sd), .7), mul(h(t.sd), .95)], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  const w = x1 - x0, B = (k, a, b, c, d, e, f, col, L = 0) => { P(k, L, mul(col, .88), [a, c, f], [b, c, f], [b, d, f], [a, d, f]); P(k, L, col, [a, d, f], [b, d, f], [b, d, e], [a, d, e]); P(k, L, mul(col, .66), [b, c, f], [b, c, e], [b, d, e], [b, d, f]); P(k, L, mul(col, .66), [a, c, e], [a, c, f], [a, d, f], [a, d, e]); };
  const lite = (k, a, b, c, d, y, col = '#ffe9c4') => k.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], GLOW, hex(col));
  for (const z of [z0 - 1.1, z0 - 2.9]) for (let i = 0, n = Math.max(1, Math.round(w / 2.4)); i < n; i++) { const x = lerp(x0, x1, (i + .5) / n); lite(K, x - .6, x + .6, z - .05, z + .05, y1 - .03); }
  const pend = (x, z, y, c) => { D.quad([x - .008, y, z], [x + .008, y, z], [x + .008, y1, z], [x - .008, y1, z], ROOM, hex('#2b2b2b')); for (const [a, b] of [[[1, 0], [0, 1]], [[0, 1], [-1, 0]], [[-1, 0], [0, -1]], [[0, -1], [1, 0]]]) P(D, 0, c, [x + a[0] * .17, y, z + a[1] * .17], [x + b[0] * .17, y, z + b[1] * .17], [x + b[0] * .05, y + .2, z + b[1] * .05], [x + a[0] * .05, y + .2, z + a[1] * .05]); lite(D, x - .11, x + .11, z - .11, z + .11, y + .01, '#fff0d0'); };
  const shelf = (k, a, b, n, y, dy, it, iw, cols, z = z1) => { for (let q = 0; q < n; q++) { B(k, a, b, y + q * dy - .04, y + q * dy, z, z + .32, h('#6f5136')); for (let x = a + .06; x < b - iw; x += iw * (1.05 + r() * .25)) if (r() < .92) { const ih = it * (.7 + r() * .4), c = cols[Math.floor(r() * cols.length)]; P(D, 0, mul(c, .9), [x, y + q * dy, z + .24], [x + iw, y + q * dy, z + .24], [x + iw, y + q * dy + ih, z + .24], [x, y + q * dy + ih, z + .24]); if (ih < .2) P(D, 0, c, [x, y + q * dy + ih, z + .24], [x + iw, y + q * dy + ih, z + .24], [x + iw, y + q * dy + ih, z + .02], [x, y + q * dy + ih, z + .02]); } } };
  const table = (x, z, c = h('#a07a50')) => { B(D, x - .36, x + .36, .7, .74, z - .36, z + .36, c); B(D, x - .03, x + .03, .03, .7, z - .03, z + .03, h('#2a2a2a')); for (const s of [-1, 1]) { B(D, x + s * .62 - .2, x + s * .62 + .2, .42, .46, z - .2, z + .2, h('#4a3a2c')); B(D, x + s * .82 - .02, x + s * .82 + .02, .46, .86, z - .2, z + .2, h('#4a3a2c')); } const m = PAL[Math.floor(r() * PAL.length)]; B(D, x - .05, x + .05, .74, .84, z - .05, z + .05, mul(m, 1)); };
  const plant = (x, z, s = 1) => { B(D, x - .17, x + .17, .03, .42, z - .17, z + .17, h('#b9b2a4')); const f = K.at; T.L.tuft(f.x + f.ux * x + f.wx * z, f.y + .36, f.z + f.uz * x + f.wz * z, 1.1 * s, 1.5 * s, 7, [1.1, 1.25, 1], r, 0); };
  const bar = (a, b, c) => { B(K, a, b, .03, 1.02, z1 + 1.1, z1 + 1.75, c, W.WOOD); B(K, a - .04, b + .04, 1.02, 1.08, z1 + 1.05, z1 + 1.8, h('#d8d2c6')); };
  const guest = (x, z, up) => { const c = CLOTHES[Math.floor(r() * CLOTHES.length)], b = up ? .86 : .5, q = (y0, y1, r0, col, r1 = r0) => D.rod([x, y0, z], [x, y1, z], r0, ROOM, col, 7, r1); q(.03, b, .12, mul(c, .5)); q(b, b + .5, .15, c, .19); q(b + .5, b + .58, .19, c, .06); q(b + .62, b + .76, .08, h('#b98d70'), .1); q(b + .76, b + .88, .11, h('#231c18'), .05); };
  if (k0 !== 'flowers') { guest(x1 - 1.3 - .62, z0 - .95, 0); if (w > 6) guest(x0 + w * .3, z1 + .75, 1); if (w > 7 && r() < .6) guest(x1 - 2.3, z0 - 2.2, 1); }
  const k = k0;
  if (k === 'bar') { bar(x0 + .5, x0 + w * .58, h('#8a6240')); shelf(K, x0 + .4, x0 + w * .62, 3, 1.35, .42, .3, .1, [...PAL, h('#d8cfbd'), h('#3b2a20')]); B(D, x0 + 1, x0 + 1.75, 1.08, 1.5, z1 + 1.2, z1 + 1.65, h('#b8bcc0')); B(D, x0 + 1.95, x0 + 2.2, 1.08, 1.42, z1 + 1.3, z1 + 1.55, h('#2b2d30')); for (let x = x0 + .9; x < x0 + w * .58; x += 1.05) pend(x, z1 + 1.6, 2.05, h('#33302c')); table(x1 - 1.3, z0 - .95); if (w > 7) table(x1 - 3.3, z0 - .95); table(x1 - 1.4, z0 - 2.7); plant(x1 - .45, z1 + .5, 1.15); plant(x0 + .45, z0 - .45, .9); }
  else if (k === 'bread') { shelf(K, x0 + .3, x1 - .3, 3, .95, .48, .14, .27, BREAD); B(K, x0 + .5, x1 - w * .45, .03, .92, z0 - 1.3, z0 - .6, h('#b08a5c'), W.WOOD); for (let x = x0 + .6; x < x1 - w * .45 - .3; x += .34) for (const z of [z0 - .78, z0 - 1.12]) { const c = BREAD[Math.floor(r() * 4)]; B(D, x, x + .26, .92, 1.0 + r() * .06, z - .1, z + .1, c); } bar(x1 - w * .38, x1 - .4, h('#c9b08a')); for (let x = x0 + 1; x < x1 - .6; x += 1.6) pend(x, z0 - 1, 2.15, h('#c9a25c')); plant(x1 - .5, z0 - .5, .9); }
  else if (k === 'flowers') { for (let q = 0; q < 3; q++) B(K, x0 + .4, x1 - w * .42, .03, .35 + q * .3, z0 - 1.5 - q * .4, z0 - 1.1 - q * .4, h('#9a7c58'), W.WOOD); for (let q = 0; q < 3; q++) for (let x = x0 + .6; x < x1 - w * .45; x += .42) { B(D, x - .1, x + .1, .35 + q * .3, .6 + q * .3, z0 - 1.4 - q * .4, z0 - 1.2 - q * .4, h('#a9b0b2')); bush(x, .74 + q * .3, z0 - 1.3 - q * .4, .18, .2, .18, 8, r() < .6 ? 2 + Math.floor(r() * 2) : 5, .3, { base: -.2, tint: [1.2, 1.2, 1.2] }); } bar(x1 - w * .36, x1 - .4, h('#cfc7b6')); for (const x of [x0 + .5, x1 - .5, (x0 + x1) / 2]) plant(x, z0 - .5, 1); pend(x1 - w * .2, z1 + 1.6, 2, h('#e4ded0')); }
  else if (k === 'books') { shelf(K, x0 + .2, x1 - .2, 5, .5, .46, .34, .075, PAL.concat(CLOTHES)); B(K, x0 + w * .25, x1 - w * .25, .03, .72, z0 - 2, z0 - 1, h('#8a6642'), W.WOOD); for (let x = x0 + w * .27; x < x1 - w * .29; x += .34) { const c = PAL[Math.floor(r() * 8)]; B(D, x, x + .24, .72, .78 + r() * .12, z0 - 1.5, z0 - 1.15, c); } for (let x = x0 + 1; x < x1; x += 1.9) pend(x, z0 - 1.5, 2.1, h('#31463f')); plant(x0 + .5, z0 - .5, 1.05); }
  else if (k === 'tables') { for (let x = x0 + 1.15; x < x1 - .9; x += 2.05) { table(x, z0 - .85, h('#e4ddd0')); table(x + .4 < x1 - 1 ? x + .4 : x, z0 - 2.6, h('#e4ddd0')); pend(x, z0 - .85, 1.95, h('#8f3a2c')); } B(K, x0 + .4, x0 + w * .45, .03, 1.08, z1 + .4, z1 + 1, h('#5e4230'), W.WOOD); for (let i = 0; i < 3; i++) { const x = lerp(x0 + w * .52, x1 - .9, i / 2); P(D, 0, h('#3a2b20'), [x - .3, 1.3, z1 + .03], [x + .3, 1.3, z1 + .03], [x + .3, 2.05, z1 + .03], [x - .3, 2.05, z1 + .03]); P(D, 0, PAL[Math.floor(r() * 8)], [x - .24, 1.36, z1 + .04], [x + .24, 1.36, z1 + .04], [x + .24, 1.99, z1 + .04], [x - .24, 1.99, z1 + .04]); } plant(x1 - .45, z1 + .5, 1.2); }
  else if (k === 'dress') { for (const [a, b, z] of [[x0 + .4, x0 + w * .42, z1 + .6], [x1 - w * .42, x1 - .4, z1 + .6], [x0 + w * .3, x0 + w * .7, z0 - 2]]) { B(D, a, b, 1.62, 1.65, z - .015, z + .015, h('#2b2b2b')); for (let x = a + .1; x < b - .1; x += .13) { const c = CLOTHES[Math.floor(r() * CLOTHES.length)], l = .7 + r() * .4; B(D, x, x + .07, 1.6 - l, 1.6, z - .22, z + .22, c); } } for (const x of [x0 + .8, x1 - .8]) { const c = CLOTHES[Math.floor(r() * 6)]; B(D, x - .2, x + .2, .85, 1.5, z0 - .75, z0 - .5, c); B(D, x - .24, x + .24, .4, .85, z0 - .8, z0 - .45, mul(c, .7)); B(D, x - .02, x + .02, .03, .4, z0 - .64, z0 - .6, h('#2b2b2b')); B(D, x - .07, x + .07, 1.52, 1.76, z0 - .7, z0 - .56, h('#d9cfc0')); } plant((x0 + x1) / 2 + .8, z0 - .5, 1); }
}

// one of the shop houses of js/hero.js, taken into the row: its walls, joinery, rooms and lamps in this street's own materials
const HERO_W = { red: [W.OLD, hex('#94604c')], cream: [W.STUCCO, hex('#d2cfc8')], char: [W.BRICK, hex('#5b5753')], sage: [W.CONC, hex('#aaa7a0')], tile: [W.STONE, hex('#b4b2aa')], timber: [W.WOOD, hex('#8a6a4c')] };
function heroHouse(T, f, type, sign, awn) {
  const { K, D, GL, L } = T, t = HERO.tpl(type), S = HERO.spec[type], [wl, wc] = HERO_W[S.wall] || HERO_W.cream, dy = -.16, dz = -4.5; for (const k of [K, D, GL]) k.at = f;
  const wallUV = (k, g, l, c) => { const P = g.attributes.position, N = g.attributes.normal, tl = k.T[l], b = k.p.length / 3; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)); k.vert(x, y + dy, z + dz, N.getX(i), N.getY(i), N.getZ(i), c, (ny > nx && ny > nz ? x : nx > nz ? z : x) / tl, (ny > nx && ny > nz ? z : -y) / tl, l); } for (let i = 0; i < P.count; i++) k.i.push(b + i); };
  wallUV(K, t.wall, wl, wc); K.geo(t.win, PANE, [1, 1, 1], dy, dz); K.geo(t.flat, W.PLAIN, [.85, .85, .85], dy, dz, 1); { const g = t.wood, c = g.attributes.color; wallUV(K, g, W.WOOD, c ? [c.getX(0), c.getY(0), c.getZ(0)] : hex('#8a6644')); }
  D.geo(t.inner, RL, [1.1, 1.1, 1.1], dy, dz, 1); D.geo(t.bulb, LAMP, hex('#ffe0ae'), dy, dz); GL.geo(t.glass, 0, [1, 1, 1], dy, dz);
  { const w = S.W / 2 - .45, c = TRADES[type] || TRADES.pasta, q = (l, col, ...p) => K.quad(...p, ROOM + l, col), a = hex(c.bk[1], .75), b = hex(c.ce, .8), e = hex(c.sd, .6); q(0, [a, a, b, b], [-w, 0, -5.2], [w, 0, -5.2], [w, 3.6, -5.2], [-w, 3.6, -5.2]); q(0, b, [-w, 3.62, -5.2], [w, 3.62, -5.2], [w, 3.62, -.4], [-w, 3.62, -.4]); q(0, mul(e, .6), [-w, 0, -.4], [w, 0, -.4], [w, 0, -5.2], [-w, 0, -5.2]); q(0, e, [-w, 0, -.4], [-w, 0, -5.2], [-w, 3.6, -5.2], [-w, 3.6, -.4]); q(0, e, [w, 0, -5.2], [w, 0, -.4], [w, 3.6, -.4], [w, 3.6, -5.2]); }
  if (t.awn && awn) { const g = t.awn, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, [c1, c2] = awn; for (const s of [1, -1]) { const b = K.p.length / 3; for (let i = 0; i < P.count; i++) K.vert(P.getX(i), P.getY(i) + dy - (s < 0 ? .015 : 0), P.getZ(i) + dz, N.getX(i) * s, N.getY(i) * s, N.getZ(i) * s, mul(c1, s < 0 ? .5 : 1), 0, 0, W.PLAIN); for (let i = 0; i < P.count; i += 3) s > 0 ? K.i.push(b + i, b + i + 1, b + i + 2) : K.i.push(b + i, b + i + 2, b + i + 1); } }
  { const i = sign, w = 1.25, y = 4 + dy - .31, z = .1, u = i % 2 / 2, v = Math.floor(i / 2) / 8; K.quad([-w, y, z], [w, y, z], [w, y + .625, z], [-w, y + .625, z], SIGN + W.SIGN, [1, 1, 1], [u + .01, v + .123, u + .49, v + .123, u + .49, v + .002, u + .01, v + .002]); K.box(-w, w, y, y + .625, 0, z, W.PLAIN, hex(SIGNS[i][1], .8), 'RLTD'); }
  K.box(-S.W / 2, S.W / 2, -Y, .02, -9, 0, W.CONC, HC.conc, 'FRL');
  // its bushes: the same places, in this street's leaves
  { const g = t.hedge; if (g) { g.computeBoundingBox(); const P = g.attributes.position, seen = [], r = TX.rng(77), n = P.count; for (let i = 0; i < n; i += 9) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let c = seen.find(q => Math.hypot(q.x / q.n - x, q.y / q.n - y, q.z / q.n - z) < .55); if (!c) seen.push(c = { x: 0, y: 0, z: 0, n: 0 }); c.x += x; c.y += y; c.z += z; c.n++; } for (const q of seen) { const x = q.x / q.n, y = q.y / q.n + dy, z = q.z / q.n + dz; L.dome(f.x + f.ux * x + f.wx * z, f.y + y, f.z + f.uz * x + f.wz * z, .3, .34, .3, MOB ? 10 : 16, r() < .3 ? 2 : 1, .34, r, { seg: 5, ring: 2, base: -.6, free: 1 }); } } }
  for (const k of [K, D, GL]) k.at = null;
}

/* ================= the rows ================= */
const aw = (a, b, bays) => [hex(a), b ? hex(b) : null, bays];
// the designs: storeys, walls, how each floor is made
const DESIGNS = [   // all flat-roofed: white render, brick, bare concrete, stone, sheet metal and wood; terr: a railing round the roof, people go up there
  { W: 10.5, n: 3, wall: [W.STUCCO, HC.white], up: ['punch', 'box'], ww: 2.1, boxC: HC.black, trim: HC.black, terr: 1, awn: aw('#c9bda4') },
  { W: 11.5, n: 4, wall: [W.BRICK, HC.beige], up: ['loggia', 'punch', 'loggia'], trim: HC.black, head: 1, front: hex('#2c4a40'), awn: aw('#2f4a3e'), base: [W.BRICK, HC.beige] },
  { W: 12, n: 4, wall: [W.STONE, HC.stone], up: ['band'], fins: 1, set: 2.7, top: [W.SEAM, HC.dark], sail: 1, fascia: [W.STONE, HC.grey] },
  { W: 9.5, n: 3, wall: [W.SEAM, HC.dark], up: ['box'], boxC: HC.wood, boxL: W.WOOD, cope: HC.black, front: HC.wood, blade: 1, terr: 1, base: [W.CONC, HC.conc] },
  { W: 9, n: 3, wall: [W.WOOD, HC.wood], up: ['balcony', 'punch'], ww: 1.9, cope: HC.dark, base: [W.STUCCO, HC.white], fascia: [W.STUCCO, HC.white], allbal: 1, rail: 'glass', terr: 1, awn: aw('#3b4a44') },
  { W: 13, n: 3, wall: [W.CONC, HC.conc], up: ['punch', 'band'], ww: 2.3, stagger: 1, cols: 3, stair: 1, set: 3, sail: 1, front: HC.black },
  { W: 11, n: 4, wall: [W.BRICK, HC.grey], up: ['band', 'punch', 'band'], ww: 2, head: 1, terr: 1, awn: aw('#7a2f2b', null, 1), blade: -1 },
  { W: 10, n: 3, wall: [W.CONC, hex('#b4b1aa')], up: ['loggia'], flip: 1, set: 2.8, pergola: 1, awn: aw('#5c5a55'), rail: 'bars', front: HC.woodDark, kick: .5 },
  { W: 11, n: 4, wall: [W.STONE, HC.pale], up: ['screen', 'screen', 'band'], batten: HC.wood, blade: 1, trim: HC.bronze, terr: 1 },
  { W: 9, n: 3, wall: [W.BRICK, HC.red], up: ['balcony', 'band'], rail: 'glass', terr: 1, awn: aw('#31425a'), trim: HC.black },
  { W: 12.5, n: 3, wall: [W.STUCCO, HC.white], up: ['screen', 'punch'], flip: 1, stair: -1, set: 2.6, pergola: 1, front: HC.wood, blade: 1 },
  { W: 10, n: 4, wall: [W.SEAM, HC.zinc], up: ['punch', 'box', 'punch'], ww: 1.8, boxC: HC.black, base: [W.STONE, HC.grey], head: -1, awn: aw('#45232c') }
];
const SHOP_OF = { cafe: [0, 14, 6], bakery: [1, 13, 7], books: [3], flowers: [2], ramen: [5] };
const doors = [];   // the cafes on the right one can walk into (js/coffeerun.js)
function rows() {
  const list = [], a = NEAR + HALF + .45, b = FAR - HALF - .45, r = TX.rng(41);
  for (const s of [-1, 1]) {
    const seq = []; let d = a, last = [], lastSign = [], k = 0; const want = s > 0 ? [1869, 1893.5, 1916, 2103, 2128, 2152, 2174] : [1846, 1980, 2110];
    while (d < b - 5) {
      const w = want.find(v => v - d > 3.6 && v - d < 16); let h;
      if (w !== undefined && w - d < 6.6) { const type = s < 0 ? ['flowers', 'books', 'cafe'][k % 3] : k % 2 ? 'bakery' : 'cafe'; k++; h = { hero: type, W: HERO.spec[type].W, sign: SHOP_OF[type][k % SHOP_OF[type].length], door: s > 0 }; if (w - d < h.W / 2) h.W0 = 1; }
      else { let i, n = 0; do i = Math.floor(r() * DESIGNS.length); while (last.includes(i) && n++ < 30); last = [i, ...last].slice(0, 4); let g; n = 0; do g = Math.floor(r() * SIGNS.length); while (lastSign.includes(g) && n++ < 30); lastSign = [g, ...lastSign].slice(0, 6); h = { ...DESIGNS[i], sign: g, trade: TRADE_OF[g][0], i }; h.W *= .96 + r() * .08; h.gh = 3.9 + Math.floor(r() * 4) * .1; h.fh = 3.15 + Math.floor(r() * 3) * .1; if (r() < .5) h.flip = !h.flip; if (h.stair && r() < .5) h.stair *= -1; if (h.blade && r() < .5) h.blade *= -1;
        if (r() < .3 && h.awn) { const c = ['#3d5a4c', '#8a3b34', '#c4b697', '#3c4c63', '#6b6f5c', '#b98a4a'][Math.floor(r() * 6)]; h.awn = [hex(c), h.awn[1], h.awn[2]]; } }
      seq.push([d + h.W / 2, h]); d += h.W;
    }
    // squeezed or stretched a little to end at the corner
    const over = d - b, own = seq.filter(q => !q[1].hero), each = over / own.length; let x = a; for (const q of seq) { if (!q[1].hero) q[1].W -= each; q[0] = x + q[1].W / 2; x += q[1].W; }
    seq[0][1].end = s; seq[seq.length - 1][1].end = -s;   // the corners show their sides
    for (const [c, h] of seq) list.push({ d: c, s, h });
  }
  return list;
}

/* ================= what stands and grows in the street ================= */
const CH = [NEAR - HALF, 1836, 1904, 1972, 2040, 2108, 2176, FAR + HALF];   // the chunks: from here to there
let CK = null, LIST = null;
const strip = d => CO.cafeRight(d) > .5 ? [-5, stream(d) - (HW + KERB) * stretch(d) - .4] : [stream(d) + (HW + KERB) * stretch(d) + .4, 5.95];
function green() {   // the lawn islands and the gaps between them, once
  const out = [], r = TX.rng(63), runs = [[S0 + 5, TURNS[0][0] - 5], [TURNS[0][1] + 5, TURNS[1][0] - 5], [TURNS[1][1] + 5, S1 - 4]];
  for (const [a, b] of runs) { const n = Math.round((b - a + 5) / 17.5), L = (b - a + 5) / n; for (let i = 0; i < n; i++) out.push({ d0: a + i * L, d1: a + (i + 1) * L - 5, gap: i < n - 1, i: out.length, seed: r() * 1e6 | 0 }); }
  return out;
}
function plantIsland(T, o) {
  const { L, K } = T, r = TX.rng(o.seed), z = d => T.dc - d, y = Y + .3; island(T, o.d0, o.d1, d => strip(d)[0], d => strip(d)[1]); const len = o.d1 - o.d0, two = len > 11 && o.i % 3 !== 1, mid = d => (strip(d)[0] + strip(d)[1]) / 2;
  const pine = (d, k) => { const x = mid(d) + (r() - .5) * .3, h = (1.65 + r() * .45) * k, rx = Math.min(1.75, 1.45 * k + r() * .2), rz = (1.5 + r() * .35) * k; for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * .5, e = .55 + r() * .25; K.rod([x + Math.cos(a) * .1, y - .1, z(d) + Math.sin(a) * .1], [x + Math.cos(a) * rx * e, y + h * .62, z(d) + Math.sin(a) * rz * e], .055, W_G, hex('#6d5442'), 4, .035); } L.dome(x, y + h * .46, z(d), rx, h * .6, rz, MOB ? 190 : 430, 0, MOB ? .58 : .5, r, { base: -.5, seg: 10, ring: 3, tint: [.86, .93, .82] }); };
  if (two) { pine(o.d0 + len * .27, 1); pine(o.d0 + len * .73, .86 + r() * .2); } else pine(o.d0 + len * .5, 1.12);
  const spots = two ? [.05, .13, .43, .5, .58, .88, .95] : [.1, .18, .3, .72, .82, .9]; const cell = 2 + o.i % 2; for (const u of spots) { const d = lerp(o.d0, o.d1, u), x = mid(d) + (r() - .5) * 1.5, k = .36 + r() * .2; L.dome(x, y + .02, z(d), k * 1.35, k, k * 1.35, MOB ? 34 : 70, r() < .6 ? cell : 1, .3, r, { seg: 7, ring: 2 }); }
  for (let i = 0; i < (MOB ? 5 : 9); i++) { const d = lerp(o.d0 + .6, o.d1 - .6, r()), e = strip(d), x = lerp(e[0] + .4, e[1] - .35, r() < .5 ? r() * .15 : 1 - r() * .15), v = .8 + r() * .3; L.tuft(x, y - .1, z(d), .5, .5 + r() * .25, r() < .4 ? 5 : 4, [v, v, v], r, .5); }
}
const W_G = G.GRAIN;
const gaps = () => green().filter(o => o.gap).map(o => o.d1 + 2.5);
function reeds(T, a, b) {   // reeds and grasses, a metre to two high, in clumps along both banks and here and there right across, thinner toward the way so that one sees the water; stones between them
  const { L, K } = T, z = d => T.dc - d, r = TX.rng(Math.round(a * 7)), kd = MOB ? .5 : .32, G0 = gaps(), clear = (d, m) => bridgeAt(d) || bridgeAt(d + 1) || bridgeAt(d - 1) || G0.some(g => Math.abs(g - d) < m);
  for (let d = Math.max(a, S0 + 1); d < Math.min(b, S1 - 1); d += kd) {
    if (clear(d, 1.5)) continue; const s = stream(d), k = stretch(d);
    for (const e of [-1, 1]) { const n = Math.sin(d * .31 + e * 1.3) + Math.sin(d * .117 + e * 2.1 + 1) * .8 + Math.sin(d * .9 + e) * .25; const open = e === -Math.sign(side(d)); if (n < (open ? .75 : -.45) || r() < .12) continue; const iris = Math.sin(d * .083 + e) > .82, h = iris ? .75 + r() * .25 : clamp(.95 + n * .42 + r() * .4, .8, 1.9), v = .78 + r() * .4, w = n > 1 && r() < .5 ? r() * .5 : HW - .06 - r() * .26;
      L.tuft(s + e * w * k, FLOW - .06, z(d + r() * .3), iris ? .6 : .62 + h * .22, h, iris ? 5 : 4, [v, v, v * .9], r); }
  }
  for (let d = Math.max(a, S0 + 1); d < Math.min(b, S1 - 1); d += .8 + r() * 1.3) { if (clear(d, .9)) continue; const e = .12 + r() * r() * .26, x = stream(d) + (r() - .5) * 1.2, v = .62 + r() * .6; boulder(K, x, BED - .02, z(d), e, Math.min(.3, e * (.8 + r() * .5)), mul(COL.rock, v), r); }
}
// a round stone: six sides, drawn in and flattened at the top
function boulder(K, x, y, z, e, h, c, r) {
  const n = 6, o = r() * 6, ring = (q, t) => Array.from({ length: n }, (_, i) => { const a = o + i / n * 6.2832, k = q * (.85 + ((i * 37) % 7) / 7 * .3); return [x + Math.cos(a) * e * k, y + h * t, z - Math.sin(a) * e * k * .8]; }), A = ring(1, 0), B = ring(.86, .62), C = [x, y + h, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.quad(A[i], A[j], B[j], B[i], G.GRAIN, mul(c, .6)); K.quad(B[i], B[j], C, C, G.GRAIN, c); }
}
// a slim lamp: a post, a lantern
function lampPost(T, x, d, y) { const { K } = T, z = T.dc - d, c = HC.steel; K.box(x - .13, x + .13, y, y + .06, z - .13, z + .13, W_G, c, 'FBRLT'); K.rod([x, y, z], [x, y + 3.5, z], .04, W_G, c, 6, .03); T.S.box(x - .1, x + .1, y + 3.5, y + 3.86, z - .1, z + .1, LAMP, hex('#e6cda0'), 'FBRL'); K.box(x - .15, x + .15, y + 3.86, y + 3.9, z - .15, z + .15, W_G, c, 'FBRLTD'); T.pool.push([x, y, z, 2.6]); }
function bench(T, x, d, s, Y) { const K = T.S, z = T.dc - d; for (let i = 0; i < 4; i++) K.box(x - .22 + i * .115, x - .13 + i * .115, .42 + Y, .46 + Y, z - .9, z + .9, W.WOOD, HC.wood, 'RLTFB'); for (let i = 0; i < 3; i++) { const X = x - s * .26; K.box(X - .02, X + .02, Y + .56 + i * .13, Y + .66 + i * .13, z - .9, z + .9, W.WOOD, HC.wood, 'RLTFB'); } for (const e of [-.7, .7]) { K.box(x - .24, x + .24, Y, Y + .42, z + e - .04, z + e + .04, W.PLAIN, HC.steel, 'FBRL'); K.box(x - s * .28 - .02, x - s * .28 + .02, Y + .4, Y + .95, z + e - .03, z + e + .03, W.PLAIN, HC.steel, 'FBRLT'); } }
// lamps strung from house to house
function strings(T, a, b, d0, d1, step) {
  for (let i = 0, d = d0; d < d1; d += step, i++) { if (d < a || d >= b) continue; const { S } = T, z0 = T.dc - d, z1 = T.dc - (d + step * (i % 2 ? .15 : .85)) , n = 14, P = u => [lerp(-FACE, FACE, u), Y + 6.1 - 1.15 * (1 - (2 * u - 1) ** 2), lerp(z0, z1, u)];
    for (let k = 0; k < n; k++) { const p = P(k / n), q = P((k + 1) / n); for (const s of [1, -1]) s > 0 ? S.quad([p[0], p[1] - .012, p[2]], [q[0], q[1] - .012, q[2]], [q[0], q[1] + .012, q[2]], [p[0], p[1] + .012, p[2]], W.PLAIN, HC.black) : S.quad([q[0], q[1] - .012, q[2]], [p[0], p[1] - .012, p[2]], [p[0], p[1] + .012, p[2]], [q[0], q[1] + .012, q[2]], W.PLAIN, HC.black); }
    for (let k = 1, m = 26; k < m; k++) { const [x, y, z] = P(k / m), e = .055, c = hex('#f3dcae'); S.quad([x - e, y - .15, z], [x, y - .15, z + e], [x, y - .03, z + e * .5], [x - e * .5, y - .03, z], LAMP, c); S.quad([x, y - .15, z + e], [x + e, y - .15, z], [x + e * .5, y - .03, z], [x, y - .03, z + e * .5], LAMP, c); S.quad([x + e, y - .15, z], [x, y - .15, z - e], [x, y - .03, z - e * .5], [x + e * .5, y - .03, z], LAMP, c); S.quad([x, y - .15, z - e], [x - e, y - .15, z], [x - e * .5, y - .03, z], [x, y - .03, z - e * .5], LAMP, c); } }
}
// one stretch of the street: its meshes, near and far
function chunk(i) {
  const a = CH[i], b = CH[i + 1], dc = Math.round((a + b) / 2), g = new THREE.Group(), T = { dc, K: new Kit(GT), L: new Leaves(), WT: [], pool: [], i };
  const H = new Kit(WT), D = new Kit(WT), GL = new Kit(WT); T.K.shift = dc % 48; T.S = D;
  /* ground */
  if (i === 0) crossStreet(T, NEAR, 1); if (i === CH.length - 2) crossStreet(T, FAR, -1);
  { const kerb = (d0, d1) => { for (const [x0, x1, y] of [[-FACE - .6, 4.45, .028], [4.45, FACE + .6, .2]]) T.K.quad([x0, y, dc - d0], [x1, y, dc - d0], [x1, y, dc - d1], [x0, y, dc - d1], G.GRAIN, COL.kerb); }; if (i === 0) kerb(NEAR + HALF, D0); if (i === CH.length - 2) kerb(D1, FAR - HALF); }
  paving(T, Math.max(a, D0), Math.min(b, D1));
  for (const o of green()) if ((o.d0 + o.d1) / 2 >= a && (o.d0 + o.d1) / 2 < b) { plantIsland(T, o); if (o.gap) gapAt(T, o); }
  reeds(T, a, b); strings({ S: H, dc }, a, b, D0 + 12, UM.GATE[0] - 7, 11);
  /* houses */
  const TH = { K: H, D, GL, L: T.L }; LIST.forEach((q, k) => { if (q.d < a || q.d >= b) return; const f = q.s > 0 ? { x: FACE, y: Y, z: dc - q.d, ux: 0, uz: 1, wx: -1, wz: 0 } : { x: -FACE, y: Y, z: dc - q.d, ux: 0, uz: -1, wx: 1, wz: 0 }; q.h.hero ? heroHouse(TH, f, q.h.hero, q.h.sign, [[HC.white, 0], [hex('#33503f'), 0], [hex('#8a3b34'), 0], [hex('#31425a'), 0]][k % 4]) : house(TH, f, q.h, k); });
  for (const q of LIST) {   // where two houses meet, a long planter keeps their terraces apart
    const d = q.d + q.h.W / 2; if (d < Math.max(a, D0 + 12) || d >= b || d > D1 - 12) continue; const r = TX.rng(Math.round(d * 10)), z = dc - d, x0 = q.s * 9.1, x1 = q.s * 10.7; H.box(Math.min(x0, x1), Math.max(x0, x1), Y, Y + .5, z - .23, z + .23, r() < .5 ? W.CONC : W.WOOD, r() < .5 ? HC.conc : HC.woodDark, 'FBRLT');
    for (const u of [.2, .5, .8]) T.L.dome(lerp(x0, x1, u), Y + .6, z, .36, .3 + r() * .28, .3, MOB ? 14 : 26, r() < .22 ? 2 : 1, .36, r, { seg: 5, ring: 2, base: -.3 });
  }
  { const trees = []; for (let d = Math.ceil((a - 15) / 23) * 23 + 11; d < b + 8; d += 23) trees.push([CO.cafeRight(d) > .5 ? -8.05 : 8.25, d]); UM.across(T, H, D, a, b, { KIT, Y, FACE, mob: MOB, trees }); }   // its second picture (js/umbrellas.js)
  ends(T, H, i);
  const near = new THREE.Group(), far = new THREE.Group(), add = (m, to = g, o) => { if (m) { m.geometry.computeBoundingSphere(); if (o) Object.assign(m, o); to.add(m); } return m; };
  add(T.K.mesh(M.ground, true)); add(H.mesh(M.wall, true)); add(T.L.mesh(M.leaf, true), near); add(T.L.thin().mesh(M.leaf, false), far); add(D.mesh(M.wall, false), near); add(GL.mesh(M.glass, false, false), near, { renderOrder: 2 });
  if (T.WT.length) { const p = [], n = []; for (const [x0, x1, z0, u0, u1, z1] of T.WT) { p.push(x0, 0, z0, x1, 0, z0, u1, 0, z1, x0, 0, z0, u1, 0, z1, u0, 0, z1); for (let k = 0; k < 6; k++) n.push(0, 1, 0); } const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); w.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const m = new THREE.Mesh(w, M.water); m.position.y = FLOW; m.receiveShadow = true; add(m); }
  if (T.pool.length) { const p = [], u = [], ix = []; T.pool.forEach(([x, y, z, r], k) => { p.push(x - r, y + .03, z + r, x + r, y + .03, z + r, x + r, y + .03, z - r, x - r, y + .03, z - r); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }); const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); w.setIndex(ix); add(new THREE.Mesh(w, CITY.C.poolMat), near, { renderOrder: 2 }); }
  const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(far, MOB ? 72 : 105); g.add(lod);
  g.userData.reuse = 1; g.userData.baked = 1; g.userData.own = 1; g.userData.prom = 1; g.userData.span = Math.max(0, b - dc); g.traverse(o => { o.userData.prom = 1; if (o.geometry) o.geometry.userData.shared = 1; });
  return { g, dc, a, b };
}
// between two islands: a lamp, a bench, a way over the stream
function gapAt(T, o) {
  const d = o.d1 + 2.5, s = stream(d), k = stretch(d), right = CO.cafeRight(d) > .5, K = T.K, z = T.dc - d, wood = o.i % 2, up = wood ? .12 : 0; lampPost(T, right ? -4.6 : 5.6, d + 1.6, Y);
  if (wood) {   // a deck of planks between the lawns, and from it a bridge of planks over the water
    const [x0, x1] = strip(d), far = right ? -5.05 : 6, near = right ? s - 1.2 * k : s + 1.2 * k, a = Math.min(far, near), b = Math.max(far, near), e = COL.beam; K.box(a, b, Y, Y + up, z - 2, z + 2, G.PLANK, COL.deck, 'T'); K.box(a, b, Y - .02, Y + up - .005, z - 2.02, z + 2.02, G.PLANK, e, 'FBRL');
    K.box(s - 1.32 * k, s + 1.32 * k, Y + .08, Y + .15, z - .8, z + .8, G.PLANK, COL.deck, 'FBRLT'); for (const q of [-.8, .8]) { K.box(s - 1.32 * k, s + 1.32 * k, Y - .08, Y + .24, z + q - .06, z + q + .06, G.PLANK, e, 'FBRLT'); for (const x of [-1.25, 1.25]) K.box(s + x * k - .05, s + x * k + .05, Y, Y + .95, z + q - .05, z + q + .05, G.PLANK, e, 'FBRLT'); K.box(s - 1.3 * k, s + 1.3 * k, Y + .88, Y + .95, z + q - .035, z + q + .035, G.PLANK, e, 'FBRLTD'); }
    for (const q of [-1.55, 1.55]) { const x = (x0 + x1) / 2 + (right ? -.6 : .6); K.box(x - .45, x + .45, Y + up, Y + up + .42, z + q - .22, z + q + .22, G.PLANK, mul(e, .9), 'FBRLT'); for (const j of [-.22, .22]) T.L.tuft(x + j, Y + up + .36, z + q, .55, .7, 4, [.9, .95, .8], TX.rng(o.seed + j * 9 + q | 0), .4); }
  } else for (const e of [-.42, .12, .62]) K.box(s + (e - .1) * 1 - .2, s + (e - .1) * 1 + .24, BED, Y - .1, z - .4 + e * .3, z + .4 + e * .3, G.GRAIN, COL.stone, 'FBRLT');
  T.benches = 1; T.S.at = null; bench(T, right ? -4.35 : 5.3, wood ? d : d - .9, right ? 1 : -1, Y + up);
}
// the two ends: posts that keep cars out, a slim gate with the street's name, trees in round beds
function ends(T, H, i) {
  const K = T.K, last = CH.length - 2; if (i !== 0 && i !== last) return; const d = i ? D1 - 13 : D0 + 13, z = T.dc - d, y = Y, x = px(d), w = 5.1, c = HC.steel;
  for (const s of [-1, 1]) { K.box(x + s * w - .09, x + s * w + .09, y, y + 5.2, z - .09, z + .09, G.GRAIN, c, 'FBRL'); K.box(x + s * w - .3, x + s * w + .3, y, y + .3, z - .3, z + .3, G.GRAIN, COL.stone, 'FBRLT'); }
  K.box(x - w - .09, x + w + .09, y + 5.2, y + 5.36, z - .09, z + .09, G.GRAIN, c, 'FBRLTD'); K.box(x - w, x + w, y + 4.36, y + 4.42, z - .04, z + .04, G.GRAIN, c, 'FBTD');
  // posts keep the cars out, on both sides of the riders' way
  const e = i ? D1 - 1.1 : D0 + 1.1, ye = py(e), xe = px(e); for (let v = -FACE + 1.1; v < FACE - .8; v += 1.45) { if (Math.abs(v - xe) < HWAY + 1.1) continue; const g = T.dc - e; K.rod([v, ye - .05, g], [v, ye + .82, g], .065, G.GRAIN, HC.steel, 8); K.disc(v, ye + .82, g, .065, G.GRAIN, HC.steel, 8); K.rod([v, ye + .68, g], [v, ye + .74, g], .068, G.GRAIN, COL.cream, 8); }
}

export function init({ mob }) {   // which stretches there are; their making waits for the pictures (build)
  if (CO.COURSE !== 'pangyo') return []; MOB = mob;
  return CH.slice(0, -1).map((a, i) => ({ d: a, make: () => { const c = CK[i]; return { g: c.g, d0: c.dc, extra: extras(c, i) }; } }));
}
export function build({ tex, uneven }) {
  if (CO.COURSE !== 'pangyo' || CK) return; materials(tex, uneven); LIST = rows(); CK = CH.slice(0, -1).map((_, i) => chunk(i)); furniture();
}
// lent to the rooms (js/rooms.js): the way a street is put together here, its materials (once they are made) and its houses
export const KIT = { Kit, Leaves, G, GT, W, WT, ROOM, PANE, LAMP, SIGN, GLOW, CLOTH, HC, DESIGNS, SIGNS, TRADE_OF, hex, mul, house: (...a) => house(...a), endWall: (...a) => endWall(...a), get M() { return M; } };
export const stats = () => CK && CK.map(c => { const o = {}, n = m => Math.round((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3); for (const m of c.g.children) if (m.isLOD) m.levels.forEach((l, k) => { o[k ? 'far' : 'near'] = l.object.children.map(n); }); else (o.always = o.always || []).push(n(m)); return o; });

/* ================= what stands loose on it: terraces, people sitting, trees, the doors ================= */
// one table with its two chairs, and what shades it; made once, drawn as instances with the street's other furniture (city.js PROPS)
function furniture() {
  const kit = f => { const K = new Kit(WT); f(K); const m = K.mesh(M.wall); m.geometry.userData.shared = 1; return m.geometry; }, S = W.PLAIN;
  const chair = (K, z, s, c, wood) => { for (const x of [-.18, .18]) for (const q of [-.18, .18]) K.rod([x * 1.1, 0, z + q * 1.1], [x, .44, z + q], .014, S, c, 3); K.box(-.21, .21, .43, .46, z - .21, z + .21, wood ? W.WOOD : S, wood || c, 'FBRLT'); const b = z + s * .2; for (const x of [-.18, .18]) K.rod([x, .44, b], [x, .82, b + s * .05], .013, S, c, 3); for (const [y, h] of [[.6, .07], [.74, .08]]) K.box(-.2, .2, y, y + h, b + s * .02 - .012, b + s * .02 + .012, wood ? W.WOOD : S, wood || c, 'FBT'); };
  const table = (K, top, l, c) => { const k = 14, y = .73, r = .37; K.disc(0, y, 0, r, l, top, k); for (let i = 0; i < k; i++) { const a = i / k * 6.2832, b = (i + 1) / k * 6.2832, p = [Math.cos(a) * r, -Math.sin(a) * r], q = [Math.cos(b) * r, -Math.sin(b) * r]; K.quad([p[0], y - .03, p[1]], [q[0], y - .03, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], S, mul(top, .7)); } K.rod([0, .02, 0], [0, y - .02, 0], .028, S, c, 6); K.disc(0, .025, 0, .21, S, c, 10); };
  const cups = (K, r) => { for (const [x, z, c] of [[.12, .16, '#d8d3c8'], [-.1, -.17, '#8a5a3a'], [.02, .02, '#5c6f4c']]) K.box(x - .035, x + .035, .73, .82, z - .035, z + .035, S, hex(c), 'FBRLT'); };
  const parasol = (K, c, n = 8) => { const y = 2.28, r = 1.32, h = .46; K.rod([0, 0, 0], [0, y + h, 0], .022, W.WOOD, HC.wood, 6); K.box(-.24, .24, 0, .07, -.24, .24, S, HC.grey, 'FBRLT'); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, b = (i + 1.5) / n * 6.2832, p = [Math.cos(a) * r, y, -Math.sin(a) * r], q = [Math.cos(b) * r, y, -Math.sin(b) * r], t = [0, y + h, 0], f = mul(c, .9 + .1 * (i % 2)); K.quad(p, q, t, t, S, f); K.quad([q[0], y - .012, q[2]], [p[0], y - .012, p[2]], [0, y + h - .02, 0], [0, y + h - .02, 0], CLOTH, mul(c, .8)); K.quad([p[0], y - .13, p[2]], [q[0], y - .13, q[2]], q, p, S, mul(c, .85)); K.quad([q[0], y - .13, q[2]], [p[0], y - .13, p[2]], p, q, S, mul(c, .45)); } };
  const steel = HC.steel, P = CITY.PROPS, put = (k, geo, cast) => { P[k] = { geo, mat: M.wall, cast }; };
  put('pmA', kit(K => { table(K, hex('#a47d54'), W.WOOD, steel); chair(K, .74, 1, steel, HC.wood); chair(K, -.74, -1, steel, HC.wood); parasol(K, hex('#c9c0ac')); cups(K); }), !MOB);
  put('pmB', kit(K => { table(K, hex('#b9b5aa'), W.STONE, steel); chair(K, .74, 1, hex('#5a6a5c')); chair(K, -.74, -1, hex('#5a6a5c')); parasol(K, hex('#3f5648')); cups(K); }), !MOB);
  put('pmC', kit(K => { table(K, hex('#b9b5aa'), W.STONE, steel); chair(K, .74, 1, hex('#7d4a34'), hex('#a5673f')); chair(K, -.74, -1, hex('#7d4a34'), hex('#a5673f')); cups(K); }), false);
  put('pmBoard', kit(K => { for (const s of [1, -1]) { const q = [[-.27, .02, s * .24], [.27, .02, s * .24], [.27, .92, s * .03], [-.27, .92, s * .03]]; if (s < 0) { q.reverse(); [q[0], q[1], q[2], q[3]] = [q[2], q[3], q[0], q[1]]; } K.quad(...q, W.WOOD, HC.woodDark); const e = q.map(v => [v[0] * .86, .47 + (v[1] - .47) * .88, v[2] * 1 + s * .012]); K.quad(...e, S, hex('#2b3030')); for (let i = 0; i < 4; i++) { const y = .72 - i * .13, z = s * (.24 - .21 * (y - .02) / .9) + s * .02, w = .17 - (i % 3) * .03; s > 0 ? K.quad([-w, y - .025, z], [w, y - .025, z], [w, y + .015, z], [-w, y + .015, z], S, hex(i ? '#a9a698' : '#d0b070')) : K.quad([w, y - .025, z], [-w, y - .025, z], [-w, y + .015, z], [w, y + .015, z], S, hex(i ? '#a9a698' : '#d0b070')); } } }), false);
  ['casual_f', 'casual_m', 'office_f2', 'casual_m2'].slice(0, MOB ? 3 : 4).forEach((n, i) => { const p = ACT.seated(n, i); if (p) P['pmSit' + i] = { ...p, cast: false }; SITS = i + 1; });
}
let SITS = 0;
// this lap's loose things of one stretch: [thing, how far from the stretch's middle]
function extras(c, i) {
  const stand = FURN[i] = []; const out = [], put = (o, x, y, d) => { o.position.x = x; o.position.y = y; o.userData.prom = 1; out.push([o, c.dc - d]); return o; }, r = TX.rng(900 + i * 31);
  const prop = (k, x, d, ry, far, n = 1.6) => { const o = new THREE.Object3D(); o.userData.prop = { k, items: [[0, 0, 0, ry]], c: [0, 1, 0], r: n, far }; return put(o, x, groundAt(x, d), d); };
  for (const q of LIST) {
    if (q.d < c.a || q.d >= c.b) continue; const s = q.s, h = q.h, tr = h.hero || h.trade; if (h.door) { const o = new THREE.Object3D(); o.userData.lobby = { side: 1, d: h.W, name: SIGNS[h.sign][0], kind: 'cafe' }; put(o, FACE, Y, q.d); }
    if (q.d < D0 + 12 || q.d > D1 - 12) continue;
    // on the side of the street where the way runs the terrace keeps to the houses
    const right = CO.cafeRight(q.d), own = s > 0 ? right > .02 : right < .98, x = s * (own ? s > 0 ? 9.75 : 9.3 : 9.95);
    if (['cafe', 'bakery', 'pasta', 'wine', 'ramen'].includes(tr)) { const n = Math.floor(h.W / 3.1), k = ['pmA', 'pmB', 'pmC'][Math.floor(r() * 3)]; for (let j = 0; j < n; j++) { const u = (j + .5) / n * h.W - h.W / 2; if (Math.abs(u) < 1.25 || h.stair && u * (s > 0 ? 1 : -1) * -h.stair > -.5) continue; if (r() < .12) continue; const d = q.d + u, ry = (r() - .5) * .5, X = x + (r() - .5) * .3; prop(k, X, d, ry, MOB ? 95 : 150); stand.push([X, d, .55, 1.05]);
      for (const e of [0, Math.PI]) if (r() < (MOB ? .42 : .55)) prop('pmSit' + Math.floor(r() * SITS), X + Math.sin(ry + e) * .72, d - Math.cos(ry + e) * .72, ry + e + Math.PI, MOB ? 48 : 80, 1); } }
    stand.push([s * (own ? 10.3 : 10.6), q.d + (s > 0 ? 1.5 : -1.5), .4, .4]); prop('pmBoard', s * (own ? 10.3 : 10.6), q.d + (s > 0 ? 1.5 : -1.5), s > 0 ? -.35 - (r() < .5 ? 0 : 1.2) : .35 + (r() < .5 ? 0 : 1.2), 60, .8);
  }
  // crowns that reach over the walk: slim street trees on the far side of the stream from the way
  for (let d = Math.ceil((c.a - 11) / 23) * 23 + 11; d < c.b; d += 23) { if (d < D0 + 6 || d > D1 - 6 || d > UM.GATE[0] - 3 && d < UM.GATE[1] + 3) continue; const R = CO.cafeRight(d); if (R > .02 && R < .98) continue; const t = CITY.tree(0, .96 + r() * .12, d % 2 ? 0 : 1, false, false); t.userData.tree.ry = r() * 6; put(t, R > .5 ? -8.05 : 8.25, Y - .05, d); stand.push([R > .5 ? -8.05 : 8.25, d, .3, .3]); }
  // the piers of the house across the street
  for (const [x, d, hx, hz] of UM.solids()) if (d >= c.a && d < c.b) { const o = new THREE.Object3D(); o.userData.cols = [{ hx, hz, h: 99, why: 'wall' }]; put(o, x, Y, d); stand.push([x, d, hx, hz]); }
  // trees behind the hedges of the streets across
  if (i === 0 || i === CH.length - 2) for (const s of [-1, 1]) for (let x = i ? 30 : 46; x < 126; x += 9.5) { const t = CITY.tree(0, 1.05 + r() * .2, undefined, true, false); put(t, s * (x + r() * 3), 0, (i ? FAR : NEAR) - HALF - 4.2 - r() * 2); }
  if (i === 0 || i === CH.length - 2) { const d = i ? D1 - 13 : D0 + 13; const m = CITY.labelMesh('백현동 카페거리', 5.2, .74, '#23282a', '#f2ead8', null, true); const a = new THREE.Group(); a.add(m); a.userData.prom = 1; put(a, px(d), Y + 4.44 + .37, d - .1); }
  return out;
}

/* ================= traffic: the cars turn off before the street and come back after it =================
   They are still thrown, and still drive on down the old lanes as far as the game's dice are concerned (so every seed keeps its
   traffic); between the two streets that cross at the ends they are only not there: not seen, not heard, not in anyone's way (hid).
   What is seen of them at the ends is laid over that: a quarter turn into the side street, and out of it again */
const R0 = 7, QT = R0 * Math.PI / 2, OUT = QT + 112;
const shell = o => { if (!o.box) { const b = o.box = new THREE.Group(); for (const c of o.g.children.slice()) b.add(c); o.g.add(b); } return o.box; };
function lay(o, q, sx, sd, w0, w, yaw) {   // q metres past the start (or before the end) of its turn at w0; sx: to which side, sd: which way along d the road runs from w0 into the turn
  const q0 = q; q = q > 0 ? corner(q) : q; const a = Math.min(q, QT) / R0, x = sx * (R0 * (1 - Math.cos(a)) + Math.max(0, q - QT)), d = w0 + sd * R0 * Math.sin(a), b = shell(o), dz = -(d - w), t = o.g.rotation.y, c = Math.cos(t), s = Math.sin(t), X = o.g.position.x + x;
  b.position.set(c * x - s * dz, X > 4.6 || X < -13.6 ? .2 : 0, s * x + c * dz); b.rotation.y = yaw * a; o.g.visible = q0 < OUT;
}
export function turnOff(o, d, ahead, X) {
  if (CO.COURSE !== 'pangyo') return; const w = CO.wrap(d), on = o.t !== 'car' && o.t !== 'taxi' && o.t !== 'bus';
  const s0 = NEAR - 3.2 - R0, s1 = FAR + 3.2 + R0;   // same-way cars leave past s0 and are back by s1; those coming the other way the other way round
  if (w <= s0 - (on ? 0 : 40) || w >= s1) { if (o.hid && !o.held) free(o); if (o.held) { if (ahead > 45 || ahead < -12 || w < s0) free(o); else o.g.visible = false; } return; }
  // the indicator goes before the turn and through it
  { const b = o.g.userData.blink, n = on ? w - s1 : s0 - w; if (b && b.length && !o.lc && !on && n < 40 && n > -QT - 4) { const v = Math.floor(w / 4) % 2 === 0; if (b[1]) b[1].visible = v; } }
  let q, p; if (on) { q = s1 - w; p = w - s0; if (q < p) { o.hid = q > 4 ? 1 : 0; lay(o, q, -1, -1, s1, w, -1); } else { o.hid = 1; lay(o, p, -1, 1, s0, w, 1); } return; }
  if (w < s0) return; if (o.turn === undefined) o.turn = o.g.position.x < -1 || o.g.position.x < 1 && ahead > -6 && ahead < 25 && X > o.g.position.x ? -1 : 1;   // out of the rider's way
  const a = o.turn > 0 ? s0 : s0 + 6.4; q = w - a; p = s1 - w; if (q <= 0) return;
  if (q < p) { o.hid = q > 4 ? 1 : 0; lay(o, q, o.turn, 1, a, w, -o.turn); return; }   // solid till it is well into its turn
  o.hid = 1;
  if (p < OUT && o.em === undefined) o.em = ahead > 62 || ahead < -18 ? 1 : 0; o.held = o.em ? 0 : 1; if (!o.em) o.g.visible = false; else lay(o, p, 1, -1, s1, w, 1);
}
function free(o) { o.hid = o.held = 0; o.turn = o.em = undefined; o.g.visible = true; const b = o.g.userData.blink; if (b && b[1] && !o.lc) b[1].visible = false; if (o.box) { o.box.position.set(0, 0, 0); o.box.rotation.y = 0; } }
const CARS = new Set(['car', 'taxi', 'bus', 'oncoming']);
// what main.js lays along a road: not here (well behind the rows, trees may stand)
export const shut = (o, d) => { const x = Math.abs(o.position.x), w = CO.wrap(d); return near(d, x > 10.5 ? 6 : 0) && o.userData.real === undefined && !(o.userData.tree && x > 25 && Math.abs(w - NEAR) > 10 && Math.abs(w - FAR) > 10); };
// a real building by the street: how far to pull it back from the corner, or null: it would stand in the rows or right behind them
export const back = r => { if (r.near > 60 || !near(r.d, r.half)) return 0; const o = r.d + r.half - (NEAR - HALF); return o > 0 && o < 5 ? o + .6 : null; };
export const isCar = o => CARS.has(o.t) || o.t === 'bike' && !o.path;
// something set out in the street as it was: moved onto the street as it is. o.lx keeps where the dice put it
export function adopt(o, d) {
  if (isCar(o) || !CO.inCafe(d)) return; const g = o.g, x = g.position.x, off = x - CO.wasX(d); o.lx = x;
  if (o.path) { o.off = clamp(o.off * 1.9, -2.5, 2.3); g.position.x = o.x = CO.px(d) + o.off; }
  else if (o.t === 'cone') { o.x = g.position.x = CO.px(d) + clamp(off * 1.9, -2.6, 2.6); g.position.y = CO.py(d); }
  else if (o.t === 'item' || o.t === 'ramp') o.x = g.position.x = CO.px(d) + off;
  else if (o.t === 'walker' || o.t === 'robot' || o.t === 'dog') { o.lane = Math.sign(x); if (o.t !== 'dog') stroll(o, d); }
  else if (o.t === 'ped' || o.t === 'waiting') { o.hid = 1; g.visible = false; }
}
// where people walk: past the terraces on one side, along the lawns on the other, never on the riders' way
export function stroll(o, d) {
  const set = o.at === undefined, w = CO.wrap(d), g = o.g, R = CO.cafeRight(w), k = ((o.lx * 7.3) % 1 + 1) % 1, inside = near(d, -HALF), asked = o.at === undefined ? 0 : o.x - o.at;
  if (asked) o.aside = clamp((o.aside || 0) + asked, -.5, .5);   // the bell asked them to step aside: a little, they walk clear of the riders anyway
  if (o.lane > 0) { const x = lerp(6.75 + k * .9, 8.02 + k * .12, R), e = ease(w, D0 - 12, D0 + 4) * (1 - ease(w, D1 - 4, D1 + 12)); o.x = lerp(o.lx, x, e); } else { o.x = lerp(-7.05 - k * .2, -7.3 + k * 1.2, R); if (!inside) g.visible = false; }
  o.at = o.x; const sx = o.x + (o.aside || 0) - g.position.x; if (set || Math.abs(sx) < .002 || Math.abs(sx) > 1.5) { g.position.x += sx; o.cw = 0; } else g.position.x += o.cw = (o.cw || 0) + clamp(clamp(sx * .06, -.022, .022) - (o.cw || 0), -.0016, .0016); const y = inside && w > D0 && w < D1 ? groundAt(o.x, w) : .16; g.position.y = set ? y : kerb(g.position.y, y, 1 / 60);
}
