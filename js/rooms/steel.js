/* The steel of the container market (market.js): one picture for every container (its two long sides, its doors, its blind end, its roof, bare paint
   for the frames), painted here, with the relief that goes with it. The picture's alpha says where there is still paint: there it takes the
   colour a container is given (at its corners' points), elsewhere it is rust. So a whole piece of the market is one draw. */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import * as TX from '../tex.js';
const { W, HC, hex, mul } = KIT;
const TW = 2048, TH = 1024, RIBS = 44;
export const LONG = 12.19, SHORT = 6.06, DEEP = 2.44, HIGH = 2.59;   // a container's sizes in metres
// where each part is in the picture (dots from the upper left)
const AT = { A: [0, 0, 2048, 384], B: [0, 384, 2048, 768], DOOR: [0, 768, 256, 1024], END: [256, 768, 512, 1024], TOP: [512, 768, 1536, 1024], IN: [1536, 768, 1792, 1024], BAR: [1792, 768, 2048, 1024] };
let M = null; export const steel = mob => M || (M = make(mob));

function make(mob) {
  const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }, r = TX.rng(4711), N = 2;   // the relief is drawn at half the size
  const g = can(TW, TH), m = can(TW, TH), h = can(TW / N, TH / N); g.fillStyle = '#efefec'; g.fillRect(0, 0, TW, TH); m.fillStyle = '#fff'; m.fillRect(0, 0, TW, TH); h.fillStyle = '#808080'; h.fillRect(0, 0, TW / N, TH / N); h.scale(1 / N, 1 / N);
  const inside = ([x0, y0, x1, y1], f) => { for (const c of [g, m, h]) { c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); } f(x0, y0, x1 - x0, y1 - y0); for (const c of [g, m, h]) c.restore(); };
  // the folds: outer flat, slope, inner flat, slope; along x or (up) one over the other
  const folds = (x, y, w, hh, n, deep, dark, up) => { const L = up ? hh : w, p = L / n; for (let i = 0; i < n; i++) { const o = i * p, G = c => up ? c.createLinearGradient(0, y + o, 0, y + o + p) : c.createLinearGradient(x + o, 0, x + o + p, 0), a = G(h), b = G(g), v = t => { const q = Math.round(128 + 127 * deep * t); return `rgb(${q},${q},${q})`; }, k = t => `rgba(20,18,16,${t * dark})`;
      for (const [t, e] of [[0, 1], [.25, 1], [.5, -1], [.75, -1], [1, 1]]) a.addColorStop(t, v(e)); for (const [t, e] of [[0, .06], [.24, .02], [.27, .62], [.5, .6], [.53, .42], [.74, .3], [.78, .12], [.98, .02], [1, .06]]) b.addColorStop(t, k(e));
      h.fillStyle = a; g.fillStyle = b; for (const c of [h, g]) up ? c.fillRect(x, y + o, w, p + .5) : c.fillRect(x + o, y, p + .5, hh); } };
  const dent = (x, y, R, k) => { const q = h.createRadialGradient(x, y, 0, x, y, R), v = k > 0 ? 255 : 0; q.addColorStop(0, `rgba(${v},${v},${v},${Math.abs(k)})`); q.addColorStop(.55, `rgba(${v},${v},${v},${Math.abs(k) * .35})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); h.fillStyle = q; h.fillRect(x - R, y - R, R * 2, R * 2); };
  const RUST = ['#6a3b20', '#7d4524', '#4e2c1a', '#8a5530'];
  const chip = (x, y, a, b) => { g.fillStyle = RUST[Math.floor(r() * 4)]; m.fillStyle = `rgba(0,0,0,${.75 + r() * .25})`; for (const c of [g, m]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); } };
  const rust = (x, y, R, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = r() * r() * R, e = 1 + r() * R * .2; chip(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q * .7, e, e * (.5 + r() * .5)); }
    for (let i = 0; i < n / 4; i++) { const X = x + (r() - .5) * R * 1.8, l = R * (.6 + r() * 2.4), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(122,72,40,${.25 + r() * .3})`); q.addColorStop(1, 'rgba(122,72,40,0)'); g.fillStyle = q; g.fillRect(X, y, 1 + r() * 2.5, l); } };
  const weather = (x, y, w, hh, k) => {   // sun-bleached patches, rain down from the top, mud up from below, scuffs
    for (let i = 0; i < 7 * k; i++) { const X = x + r() * w, Y = y + r() * hh, R = 60 + r() * 150, q = g.createRadialGradient(X, Y, 0, X, Y, R), l = r() < .5 ? 255 : 90; q.addColorStop(0, `rgba(${l},${l},${l - 10},.16)`); q.addColorStop(1, `rgba(${l},${l},${l - 10},0)`); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 70 * k; i++) { const X = x + r() * w, l = hh * (.2 + r() * .8), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(52,46,38,${.06 + r() * .16})`); q.addColorStop(1, 'rgba(52,46,38,0)'); g.fillStyle = q; g.fillRect(X, y, 1 + r() * 5, l); }
    { const q = g.createLinearGradient(0, y + hh * .72, 0, y + hh); q.addColorStop(0, 'rgba(70,58,44,0)'); q.addColorStop(1, 'rgba(70,58,44,.34)'); g.fillStyle = q; g.fillRect(x, y + hh * .72, w, hh * .28); }
    for (let i = 0; i < 26 * k; i++) { g.fillStyle = r() < .6 ? 'rgba(255,255,255,.3)' : 'rgba(40,34,28,.3)'; g.fillRect(x + r() * w, y + hh * (.25 + r() * .7), 12 + r() * 110, 1 + r() * 1.6); } };
  const rails = (x, y, w, hh, a, b, c) => { for (const [X, Y, ww, H2] of [[x, y, w, a], [x, y + hh - b, w, b], [x, y, c, hh], [x + w - c, y, c, hh]]) { g.fillStyle = '#e6e6e2'; g.fillRect(X, Y, ww, H2); h.fillStyle = '#c0c0c0'; h.fillRect(X, Y, ww, H2); } g.fillStyle = 'rgba(10,10,10,.5)'; g.fillRect(x + c, y + a, w - 2 * c, 5); g.fillRect(x + c, y + a, 4, hh - a - b); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + c, y + hh - b, w - 2 * c, 2); };
  for (const k of ['A', 'B']) inside(AT[k], (x, y, w, hh) => { folds(x, y, w, hh, RIBS, .5, 1); for (let i = 0; i < 9; i++) dent(x + r() * w, y + 50 + r() * (hh - 100), 40 + r() * 90, (r() < .8 ? -1 : 1) * (.2 + r() * .3)); weather(x, y, w, hh, 1); rails(x, y, w, hh, 12, 22, 18);
    for (const [q, p] of [[8, .06], [8, .94], [w - 8, .08], [w - 8, .9]]) rust(x + q, y + hh * p, 26, 16); for (let i = 0; i < 13; i++) rust(x + r() * w, y + hh - 24 - r() * 8, 14 + r() * 26, 10 + r() * 12); for (let i = 0; i < 12; i++) rust(x + 40 + r() * (w - 80), y + 30 + r() * (hh - 90), 6 + r() * 16, 3 + r() * 9); for (let i = 0; i < 5; i++) rust(x + r() * w, y + 13, 20, 8); });
  inside(AT.END, (x, y, w, hh) => { folds(x, y, w, hh, 9, .45, 1); dent(x + 90, y + 130, 80, -.3); weather(x, y, w, hh, .3); rails(x, y, w, hh, 14, 18, 18); for (let i = 0; i < 6; i++) rust(x + r() * w, y + hh - 18, 20, 9); rust(x + 10, y + 12, 20, 10); });
  inside(AT.TOP, (x, y, w, hh) => { folds(x, y, w, hh, RIBS, .22, .55); weather(x, y, w, hh, .6); rails(x, y, w, hh, 8, 8, 14); for (let i = 0; i < 15; i++) rust(x + r() * w, y + r() * hh, 10 + r() * 16, 8); });
  inside(AT.IN, (x, y, w, hh) => { weather(x, y, w, hh, .5); for (let i = 0; i < 7; i++) rust(x + r() * w, y + hh * (.7 + r() * .3), 16, 8); });
  inside(AT.BAR, (x, y, w, hh) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(50,44,36,${r() * .16})`; g.fillRect(x + r() * w, y + r() * hh, 20 + r() * 90, 2 + r() * 8); } for (let i = 0; i < 26; i++) rust(x + r() * w, y + r() * hh, 9, 6); });
  inside(AT.DOOR, (x, y, w, hh) => {   // two leaves, each with five flat hollows; the rubber round them, the sill, the head
    const q = 16, a = (w - 2 * q) / 2; for (const s of [0, 1]) { const X = x + q + s * a; for (let i = 0; i < 5; i++) { const Y = y + 20 + i * 42; h.fillStyle = '#4c4c4c'; h.fillRect(X + 12, Y + 6, a - 24, 30); g.fillStyle = 'rgba(20,18,16,.18)'; g.fillRect(X + 12, Y + 6, a - 24, 30); g.fillStyle = 'rgba(20,18,16,.4)'; g.fillRect(X + 12, Y + 6, a - 24, 3); g.fillRect(X + 12, Y + 6, 3, 30); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X + 12, Y + 34, a - 24, 2); } }
    weather(x, y, w, hh, .3); for (const c of [g]) { c.fillStyle = '#191a1b'; c.fillRect(x + w / 2 - 3, y + 14, 6, hh - 32); c.fillRect(x + q - 2, y + 14, 5, hh - 32); c.fillRect(x + w - q - 3, y + 14, 5, hh - 32); c.fillRect(x + q, y + 12, w - 2 * q, 5); c.fillRect(x + q, y + hh - 20, w - 2 * q, 5); } for (let i = 0; i < 8; i++) rust(x + r() * w, y + hh - 20 + r() * 8, 18, 9); for (const X of [x + 8, x + w - 8]) rust(X, y + 30 + r() * 190, 14, 8); });
  // into the two pictures: colours with the paint in alpha, the relief's slopes. Row 0 of a picture made of data is its foot
  const px = new Uint32Array(g.getImageData(0, 0, TW, TH).data.buffer), mk = m.getImageData(0, 0, TW, TH).data, out = new Uint32Array(TW * TH);
  for (let y = 0; y < TH; y++) for (let x = 0, a = y * TW, b = (TH - 1 - y) * TW; x < TW; x++, a++, b++) out[b] = (px[a] & 0xffffff) | mk[a * 4] << 24;
  const nw = TW / N, nh = TH / N, ht = h.getImageData(0, 0, nw, nh).data, no = new Uint8Array(nw * nh * 4), K = 3.1 / 255;   // so steep that the folds come out as deep as they are
  for (let y = 0; y < nh; y++) { const u = Math.max(0, y - 1) * nw, d = Math.min(nh - 1, y + 1) * nw, o = y * nw; for (let x = 0; x < nw; x++) { const l = Math.max(0, x - 1), q = Math.min(nw - 1, x + 1), dx = (ht[(o + l) * 4] - ht[(o + q) * 4]) * K, dy = (ht[(d + x) * 4] - ht[(u + x) * 4]) * K, e = 127 / Math.sqrt(dx * dx + dy * dy + 1), b = ((nh - 1 - y) * nw + x) * 4; no[b] = 128 + dx * e; no[b + 1] = 128 + dy * e; no[b + 2] = 128 + e; no[b + 3] = 255; } }
  const tex = (d, w, hh, srgb) => { const t = new THREE.DataTexture(d, w, hh, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = mob ? 4 : 8; t.needsUpdate = true; return t; };
  const q = new THREE.MeshStandardMaterial({ map: tex(new Uint8Array(out.buffer), TW, TH, true), normalMap: tex(no, nw, nh, false), vertexColors: true, roughness: .55, metalness: 0, envMapIntensity: .75 });
  q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 stx = texture2D( map, vMapUv ); float still = stx.a; diffuseColor.rgb *= stx.rgb;')
    .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix( vec3( min( 1., 1.6 * max( vColor.r, max( vColor.g, vColor.b ) ) ) ), vColor.rgb, still );').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( .95, vMapUv.y < .25 && vMapUv.x > .25 ? .9 : roughnessFactor, still );'); };
  q.customProgramCacheKey = () => 'marketsteel'; return q;
}

/* ---------- faces of it, in the frame the kit K stands in ---------- */
// a b c d counter-clockwise as seen, from the lower left; p: the part of the picture, and of it (u0..u1 from the left, v0..v1 from its foot)
export function face(K, a, b, c, d, p, col, u0 = 0, u1 = 1, v0 = 0, v1 = 1) { const [X0, Y0, X1, Y1] = AT[p], e = 1.5, U = u => (X0 + e + (X1 - X0 - 2 * e) * u) / TW, V = v => (Y1 - e - (Y1 - Y0 - 2 * e) * v) / TH; K.quad(a, b, c, d, 0, col, [U(u0), V(v0), U(u1), V(v0), U(u1), V(v1), U(u0), V(v1)]); }
// a bar, a post, a sheet: a box in bare paint
let shift = 0;
export function bar(K, x0, x1, y0, y1, z0, z1, col, f = 'FBRLTD') {
  for (const s of f) { const w = s === 'R' || s === 'L' ? z1 - z0 : x1 - x0, h = s === 'T' || s === 'D' ? z1 - z0 : y1 - y0, du = Math.min(.9, w * .4), dv = Math.min(.9, h * .4), o = (shift = (shift + .137) % 1) * (1 - du), p = (shift * 7.3 % 1) * (1 - dv), q = (a, b, c, d) => face(K, a, b, c, d, 'BAR', col, o, o + du, p, p + dv);
    if (s === 'F') q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); else if (s === 'B') q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); else if (s === 'R') q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    else if (s === 'L') q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); else if (s === 'T') q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); else q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); }
}
const foot = (c, k = .8) => [mul(c, k), mul(c, k), c, c];   // a little darker towards the ground
/* a container. Its front, a long side, is the plane z = 0 of the frame f, its middle at x = X, its foot at y (over the frame's); o:
   L its length, h its height, f its faces (F the front, B, R, L, T, D), v 0..3 which side of the picture and which way round, open [x0, x1, y0, y1] a hole in the
   front, doors 'R' or 'L': the end the doors are at, frame 0: without the raised frame, dark: how dark its foot is */
export function container(P, f, X, y, col, o = {}) {
  const K = P.own(steel(P.mob)), L = o.L ?? LONG, h = o.h ?? HIGH, x0 = X - L / 2, x1 = X + L / 2, z1 = -DEEP, v = o.v ?? 0, part = v & 1 ? 'B' : 'A', half = L < 8 ? .5 : 1, off = half < 1 && v & 2 ? .5 : 0, F = o.f ?? 'FRLT', d = o.dark ?? .8;
  const U = x => { const t = (x - x0) / L; return off + half * (v & 2 && half === 1 ? 1 - t : t); }, C = yy => mul(col, d + (1 - d) * Math.min(1, yy / h * 1.8));
  P.on(f, () => {
    const side = (a, b, c, e) => { if (b - a > .01 && e - c > .01) face(K, [a, y + c, 0], [b, y + c, 0], [b, y + e, 0], [a, y + e, 0], part, [C(c), C(c), C(e), C(e)], U(a), U(b), c / h, e / h); };
    if (F.includes('F')) { const q = o.open; if (!q) side(x0, x1, 0, h); else { side(x0, q[0], 0, h); side(q[1], x1, 0, h); side(q[0], q[1], 0, q[2]); side(q[0], q[1], q[3], h); } }
    if (F.includes('B')) face(K, [x1, y, z1], [x0, y, z1], [x0, y + h, z1], [x1, y + h, z1], part, foot(col, d), 0, half);
    if (F.includes('R')) o.doors === 'R' ? doors(P, K, x1, 1, y, h, col) : face(K, [x1, y, 0], [x1, y, z1], [x1, y + h, z1], [x1, y + h, 0], 'END', foot(col, d));
    if (F.includes('L')) o.doors === 'L' ? doors(P, K, x0, -1, y, h, col) : face(K, [x0, y, z1], [x0, y, 0], [x0, y + h, 0], [x0, y + h, z1], 'END', foot(col, d));
    if (F.includes('T')) face(K, [x0, y + h, 0], [x1, y + h, 0], [x1, y + h, z1], [x0, y + h, z1], 'TOP', mul(col, .92), 0, half);
    if (F.includes('D')) face(K, [x0, y, z1], [x1, y, z1], [x1, y, 0], [x0, y, 0], 'IN', mul(col, .4));
    if (o.frame !== 0 && F.includes('F')) { const p = .045, c = mul(col, .94), dk = mul(col, .7); bar(K, x0, x0 + .17, y, y + h, -.1, p, c, 'FRL'); bar(K, x1 - .17, x1, y, y + h, -.1, p, c, 'FRL'); bar(K, x0 + .17, x1 - .17, y, y + .17, -.08, p - .01, dk, 'FT'); bar(K, x0 + .17, x1 - .17, y + h - .1, y + h, -.08, p - .01, c, 'FD');
      for (const a of [x0, x1 - .19]) for (const b of [y, y + h - .12]) bar(K, a - .012, a + .202, b - .004, b + .124, -.1, p + .022, dk, 'FRLTD'); }
  }, [P.H, P.D, P.GL, P.K, K]);
}
// the end with the doors, in the container's own frame: at x, s 1: it looks to +x. Four rods from sill to head, their handles, the hinges
function doors(P, K, x, s, y, h, col) {
  const z = t => s > 0 ? -DEEP * t : -DEEP * (1 - t), a = z(0), b = z(1); face(K, [x, y, a], [x, y, b], [x, y + h, b], [x, y + h, a], 'DOOR', foot(col, .86)); const D = P.D, o = s * .05, zc = HC.zinc;
  for (const t of [.16, .4, .6, .84]) { D.rod([x + o, y + .12, z(t)], [x + o, y + h - .1, z(t)], .019, W.PLAIN, zc, 5); for (const q of [.12, .34, .66, .9]) D.box(x + o - .035, x + o + .035, y + h * q - .04, y + h * q + .04, z(t) - .05, z(t) + .05, W.PLAIN, mul(zc, .8), s > 0 ? 'RFBT' : 'LFBT'); }
  for (const t of [.22, .66]) D.box(x + (s > 0 ? .06 : -.1), x + (s > 0 ? .1 : -.06), y + 1.02, y + 1.07, Math.min(z(t), z(t + .12)), Math.max(z(t), z(t + .12)), W.PLAIN, zc, 'FBRLTD');
}
// one that stands on its end, 12 m high: its middle (x, u), hx half its width across the way, its foot at y; the colour from its foot to its head
export function upright(P, f, X, y, w, col, o = {}) {
  const K = P.own(steel(P.mob)), h = o.h ?? LONG, x0 = X - w / 2, x1 = X + w / 2, z1 = -DEEP; P.on(f, () => { const q = (a, b, p, c) => face(K, a([0]), b([0]), b([1]), a([1]), p, c), Y = t => y + h * t[0];
    const turn = (a, b, c) => { const [X0, Y0, X1, Y1] = AT[o.v ? 'B' : 'A'], e = 2, u0 = (X0 + e) / TW, u1 = (X1 - e) / TW, v0 = (Y0 + e) / TH, v1 = (Y1 - e) / TH; K.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], 0, c, [u0, v0, u0, v1, u1, v1, u1, v0]); };
    turn([x0, 0], [x1, 0], foot(col, .85)); turn([x1, 0], [x1, z1], foot(col, .85)); turn([x0, z1], [x0, 0], foot(col, .85)); if (o.back) turn([x1, z1], [x0, z1], foot(col, .85)); face(K, [x0, y + h, 0], [x1, y + h, 0], [x1, y + h, z1], [x0, y + h, z1], 'END', col);
    for (const a of [x0, x1 - .17]) bar(K, a, a + .17, y, y + h, -.1, .05, mul(col, .94), 'FRL'); for (const b of [y, y + h - .17]) bar(K, x0, x1, b, b + .17, -.1, .055, mul(col, .8), 'FTD'); for (const [a, b] of [[x0 - .05, x0], [x1, x1 + .05]]) for (const z of [-.17, z1]) bar(K, a, b, y, y + h, z, z + .17, mul(col, .9), 'FRLB'); }, [P.H, P.D, P.GL, P.K, K]);
}
