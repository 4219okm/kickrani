// Shop houses and shopfronts built from real geometry instead of pictures: scanned brick and timber
// (Poly Haven, CC0), recessed windows, see-through storefronts with a furnished interior, awnings,
// balconies, roof gardens. Each kind is built once, merged into a handful of meshes and shared by every copy.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js';
import { C, night, labelMesh, crown } from './city.js';

const T = .3, D = 9, FZ = D / 2, Y0 = .18; // wall thickness, depth, front face plane (model space: front = +z), ground-floor level
const H = {};
const pickOf = a => a[Math.floor(Math.random() * a.length)];

export function initHero(tex) {
  const cl = t => { const c = t.clone(); if (t.image) c.needsUpdate = true; else t.userData.clones.push(c); c.wrapS = c.wrapT = THREE.RepeatWrapping; return c; };
  const set = s => ({ map: cl(s.map), normalMap: cl(s.normalMap), roughnessMap: cl(s.roughnessMap) });
  const bm = set(tex.brick), wm = set(tex.planks);
  const wall = o => new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .4, ...o });
  // glazed wall tile in a running bond, with a little tone change from tile to tile
  const tileT = TX.canvasTex(256, 256, (g, w, h) => {
    const r = TX.rng(77), tw = 64, th = 32; g.fillStyle = '#c9c8c2'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h / th; y++) for (let x = -1; x < w / tw; x++) { const v = 232 + Math.floor(r() * 14); g.fillStyle = `rgb(${v},${v},${v - 5})`; g.fillRect(x * tw + (y % 2) * tw / 2 + 1.5, y * th + 1.5, tw - 3, th - 3); }
  }, { repeat: 1 });
  // wall finishes: bare brick, dark brick, painted brick (the bond shows through the paint), tile, timber cladding
  H.walls = {
    red: wall({ ...bm }), char: wall({ ...bm, color: 0x77716c }),
    white: wall({ normalMap: bm.normalMap, color: 0xe4dfd3, roughness: .92 }), sage: wall({ normalMap: bm.normalMap, color: 0x8aa08a, roughness: .92 }),
    cream: wall({ normalMap: bm.normalMap, color: 0xe2cfa6, roughness: .92 }), tile: wall({ map: tileT, color: 0xe4e3dd, roughness: .35, envMapIntensity: .8 }),
    timber: wall({ ...wm, color: 0x7a5a44 })
  };
  H.wood = new THREE.MeshStandardMaterial({ ...wm, vertexColors: true, roughness: 1, envMapIntensity: .4 });
  // every plain painted part (frames, sills, copings, roof kit) shares one material; the colour is in the vertices
  H.flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, envMapIntensity: .5 });
  // upper windows: a small atlas of rooms behind the glass (colour by day, lit rooms by night)
  const room = lit => (g, w, h) => {
    const r = TX.rng(4242), cw = w / 4, ch = h / 2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x = i * cw, y = j * ch, k = i + j * 4, on = [1, 0, 1, 1, 1, 1, 0, 1][k];
      if (lit) g.fillStyle = on ? ['#ffc97a', '#ffe0ae', '#ffd596', '#f6e6c8'][k % 4] : '#04060a';
      else { const gr = g.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, '#3a444e'); gr.addColorStop(1, '#1a1f25'); g.fillStyle = gr; }
      g.fillRect(x, y, cw, ch);
      if (k % 3 === 0) { // curtains drawn to the sides
        g.fillStyle = lit ? (on ? '#ffe9c4' : '#0a0c10') : '#cfc6b4';
        g.fillRect(x, y, cw * .2, ch); g.fillRect(x + cw * .8, y, cw * .2, ch);
        g.fillStyle = 'rgba(0,0,0,.18)'; for (let q = 0; q < 5; q++) { g.fillRect(x + q * cw * .04, y, 1.5, ch); g.fillRect(x + cw * .8 + q * cw * .04, y, 1.5, ch); }
      } else if (k % 3 === 1) { // blinds half down
        const bh = ch * (.3 + r() * .3); g.fillStyle = lit ? (on ? '#fff0d2' : '#0a0c10') : '#b9b6ae'; g.fillRect(x, y, cw, bh);
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let q = 0; q < bh; q += 5) g.fillRect(x, y + q, cw, 1.5);
      } else { // pendant lamp and a plant on the sill
        g.fillStyle = lit ? '#fff6dc' : '#e8d9b0'; g.beginPath(); g.arc(x + cw * .5, y + ch * .3, cw * .09, 0, 7); g.fill();
        g.fillStyle = lit ? '#1d2a16' : '#3c6a35'; g.beginPath(); g.ellipse(x + cw * .25, y + ch * .86, cw * .14, ch * .16, 0, 0, 7); g.fill();
      }
      if (!lit) { g.fillStyle = 'rgba(190,215,235,.10)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw * .7, y); g.lineTo(x + cw * .2, y + ch); g.lineTo(x, y + ch); g.fill(); }
    }
  };
  H.win = new THREE.MeshStandardMaterial({ map: TX.canvasTex(512, 256, room(false)), emissiveMap: TX.canvasTex(512, 256, room(true)), emissive: 0x8a8a8a, emissiveIntensity: .03, roughness: .08, metalness: .45, envMapIntensity: 1.5 });
  night.mats.push(H.win);
  // storefront glass: an additive mirror layer, so the interior stays visible where the reflection is dark
  H.glass = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .03, envMapIntensity: 1.2, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false });
  // shop interiors are drawn unlit (their light is painted into the vertex colours): dim behind the glass by day, bright after dark
  H.inner = new THREE.MeshBasicMaterial({ vertexColors: true }); night.inner.push(H.inner);
  H.innerMall = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) });
  H.bulb = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffdca0, emissiveIntensity: 0, roughness: .4 }); H.bulb.userData.lamp = 1; night.mats.push(H.bulb);
  // awning fabric: stripes with a scalloped valance cut by alpha
  const fabric = (a, b) => { const t = TX.canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { g.fillStyle = i ? b : a; g.fillRect(i * w / 2, 0, w / 2, h * .8); g.beginPath(); g.ellipse((i + .5) * w / 2, h * .8, w / 4, h * .2, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }, { repeat: 1 }); t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .3 }); };
  H.awn = [fabric('#1f4d3d', '#efe6d0'), fabric('#8e2f2a', '#f1e7d2'), fabric('#22344f', '#ece4d2'), fabric('#2b2b2d', '#d9cdb4')];
}
export const mats = H;

/* ---------- geometry kit ---------- */
// world-metre UVs from position and facing, so a wall built from many boxes carries one continuous bond
function uvWorld(g, tile, turn) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny > nx && ny > nz) { u = p.getX(i); v = p.getZ(i); } else if (nx > nz) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    if (turn) uv.setXY(i, v / tile, u / tile); else uv.setXY(i, u / tile, v / tile);
  }
  return g;
}
const _c = new THREE.Color();
// paint a geometry with one colour; unlit parts get their shading baked in by facing (tops light, undersides dark)
function paint(g, hex, unlit, gain = 1) {
  _c.set(hex); const n = g.attributes.normal, a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length / 3; i++) {
    const ny = n.getY(i), s = gain * (!unlit ? 1 : ny > .5 ? 1 : ny < -.5 ? .5 : Math.abs(n.getX(i)) > .5 ? .72 : .86);
    a[i * 3] = _c.r * s; a[i * 3 + 1] = _c.g * s; a[i * 3 + 2] = _c.b * s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function kit() {
  const B = {};
  const put = (k, g, hex, gain) => { if (hex != null) paint(g, hex, k === 'inner' || k === 'innerF', gain); (B[k] || (B[k] = [])).push(g); return g; };
  return {
    B, put,
    box: (k, w, h, d, x, y, z, hex) => put(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex),
    cyl: (k, r, h, x, y, z, hex, seg = 8, r2 = r) => put(k, new THREE.CylinderGeometry(r2, r, h, seg).translate(x, y, z), hex),
    ball: (k, r, x, y, z, hex, sy = 1, gain = 1) => put(k, (k === 'bulb' || r < .1 ? new THREE.OctahedronGeometry(r) : new THREE.SphereGeometry(r, r < .22 ? 5 : 6, r < .22 ? 3 : 4)).scale(1, sy, 1).translate(x, y, z), hex, gain),
    bush: (x, y, z, s) => { const g = crown(7).clone(); g.scale(s, s * .8, s); g.translate(x, y, z); put('hedge', g); }
  };
}
// Buckets ending in F hold the few parts that still read from far away; the far level draws only those.
const COLORED = { flat: 1, flatF: 1, inner: 1, innerF: 1, wood: 1 };
function finish(B) {
  for (const g of B.wall || []) uvWorld(g, 1.6);
  if (B.wallV) { for (const g of B.wallV) uvWorld(g, 1.6, true); (B.wall = B.wall || []).push(...B.wallV); delete B.wallV; }
  for (const g of B.wood || []) uvWorld(g, 1);
  const P = {}, out = {};
  for (const k in B) P[k] = B[k].map(g => {
    const o = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(a) && !(COLORED[k] && a === 'color')) o.deleteAttribute(a);
    if (COLORED[k] && !o.attributes.color) paint(o, 0xffffff);
    return o;
  });
  const merge = (...ks) => { const gs = ks.flatMap(k => P[k] || []); if (!gs.length) return null; const m = mergeGeometries(gs); m.userData.shared = 1; m.computeBoundingSphere(); return m; };
  for (const k in P) if (k !== 'flatF' && k !== 'innerF') out[k] = merge(k);
  out.flat = merge('flat', 'flatF'); out.flatFar = merge('flatF'); out.innerFar = merge('innerF');
  for (const k in out) if (!out[k]) delete out[k];
  return out;
}

/* ---------- interiors: floor, ceiling, back wall and the furniture of each trade, all in the unlit bucket ---------- */
const ROOM = {
  cafe: [0x8a6a48, 0x2a2623, 0xc9b596], bakery: [0xd9cfbd, 0xefe6d6, 0xe9d9bb], books: [0x6b5a48, 0x2c2a28, 0x3d423e], flowers: [0xcfc8b8, 0xf0ede4, 0xdfe6d2],
  store: [0xe2e2de, 0xf6f6f2, 0xeeeeea], ramen: [0x4a3a2e, 0x1e1a18, 0x6b4a34], fashion: [0xd8d2c8, 0xf2f0ec, 0x2f3a4a], beauty: [0xefe9e2, 0xfbfaf8, 0xf0d5d9]
};
const BOOKS = [0x8a3b32, 0x2f5a7a, 0xd8c8a0, 0x3f6b4f, 0xb9823a, 0x4a3f6a, 0xe8e2d2, 0x7a2f45, 0x2b2b2b, 0xc9a030];
const BREAD = [0xc98a3c, 0xe0b060, 0x9a5a28, 0xd9a050, 0xb87434], GOODS = [0xd9403a, 0xf2c744, 0x2f6fb5, 0x3f9a5a, 0xe8802a, 0xf4f4f0, 0x7a4fa0, 0x26a0a8];
const PETAL = [0xe87a9a, 0xf2c744, 0xd9403a, 0xf6f0e4, 0x9a6ac8, 0xf09a50], CLOTH = [0x2f3a4a, 0xc8b89a, 0x8a3b32, 0x3f6b4f, 0xe8e2d2, 0x2b2b2b, 0xd9a441, 0x7a8c9a];
const PASTEL = [0xf2b8c6, 0xf6e3a1, 0xb8e0d2, 0xd9c2f0, 0xffffff, 0xe8b870, 0xf2998a];
function roomShell(K, type, x0, x1, zb, zi, y0, yc, q = {}) {
  const { box } = K, I = 'inner', xw = x1 - x0, xc = (x0 + x1) / 2, zd = zi - zb, zc = (zi + zb) / 2, [fl, ce, bk] = ROOM[type];
  box(I, xw, .04, zd, xc, y0 - .02, zc, fl); box(I, xw, .08, zd, xc, yc + .04, zc, ce); box(I, xw, yc - y0, .1, xc, (yc + y0) / 2, zb - .05, q.accent ?? bk);
  if (q.sides) for (const x of [x0 - .05, x1 + .05]) box(I, .1, yc - y0, zd, x, (yc + y0) / 2, zc, bk);
}
function interior(K, type, x0, x1, zb, zi, y0, yc, q = {}) {
  const { box, cyl, ball } = K, I = 'inner', xw = x1 - x0, xc = (x0 + x1) / 2, zd = zi - zb, zc = (zi + zb) / 2, deep = zd > 2.6;
  const r = TX.rng(q.seed || 97 + type.length * 131 + type.charCodeAt(0)), pick = a => a[Math.floor(r() * a.length)], [fl, ce, bk] = ROOM[type];
  const Z = f => zb + zd * f; // a depth as a share of the room, 0 at the back wall
  if (!q.bare) roomShell(K, type, x0, x1, zb, zi, y0, yc, q);
  const lamp = (x, z, h = 2.9, col = 0xffd9a0) => { cyl(I, .008, yc - h, x, (yc + h) / 2, z, 0x1a1a1a, 4); cyl(I, .16, .12, x, h + .08, z, 0x2a2623, 10, .05); ball(I, .085, x, h, z, col, 1, 2.6); };
  // a run of shelves filled with blocks of goods
  const shelves = (xa, xb, ys, z, dp, cols, wood, minW = .12, maxW = .3, minH = .14, maxH = .28) => {
    for (const y of ys) { box(I, xb - xa, .04, dp, (xa + xb) / 2, y, z, wood); for (let x = xa + .04; x < xb - maxW;) { const w = minW + r() * (maxW - minW), h = minH + r() * (maxH - minH); if (r() < .9) box(I, w - .02, h, dp * .7, x + w / 2, y + .02 + h / 2, z, pick(cols)); x += w; } }
  };
  const table = (x, z, top, leg, rad = .38) => { cyl(I, rad, .04, x, y0 + .75, z, top, 14); cyl(I, .035, .75, x, y0 + .375, z, leg, 6); cyl(I, .22, .02, x, y0 + .01, z, leg, 10); };
  const chair = (x, z, s, col) => { box(I, .4, .04, .4, x, y0 + .46, z, col); box(I, .04, .44, .4, x + s * .19, y0 + .7, z, col); for (const a of [-.17, .17]) for (const b of [-.17, .17]) box(I, .03, .46, .03, x + a, y0 + .23, z + b, 0x2a2623); };
  const stool = (x, z, col) => { cyl(I, .16, .04, x, y0 + .72, z, col, 10); cyl(I, .025, .72, x, y0 + .36, z, 0x2a2623, 6); };
  const zw = zb + .16; // against the back wall
  if (type === 'cafe') {
    box(I, 2.6, 1.15, .04, x0 + 2.6, 2.75, zb + .02, 0x1e2a25); for (let i = 0; i < 5; i++) box(I, 1.9 - (i % 3) * .3, .035, .02, x0 + 2.5, 3.12 - i * .17, zb + .05, 0xe9e0c8);
    shelves(xc + .4, x1 - 1.2, [1.75, 2.25, 2.75], zw, .28, [0xe9e0c8, 0x3a3632, 0xc9b596, 0x8a5a3a], 0x9a7448, .1, .16, .12, .2);
    box(I, 3.6, 1.02, .75, x0 + 2.6, y0 + .51, zb + 1.1, 0x9a7448); box(I, 3.75, .05, .85, x0 + 2.6, y0 + 1.045, zb + 1.1, 0x3a3632);
    box(I, .7, .45, .5, x0 + 1.4, y0 + 1.3, zb + 1.1, 0x9a9a98); box(I, .9, .4, .5, x0 + 3.1, y0 + 1.27, zb + 1.1, 0xe6dcc6); box(I, .3, .28, .3, x0 + 4.05, y0 + 1.2, zb + 1.1, 0x2a2623);
    if (deep) {
      box(I, 3, .05, .38, x0 + 2.2, y0 + 1.02, zi - .32, 0x9a7448); for (const x of [1.2, 2.2, 3.2]) stool(x0 + x, zi - .72, 0x3a3632);
      for (const [x, z] of [[x1 - 3.2, zi - 1.2], [x1 - 1.5, zi - 1.6], [x1 - 2.4, zi - 3]]) { table(x, z, 0x9a7448, 0x2a2623); chair(x - .62, z, -1, 0x3a3632); chair(x + .62, z, 1, 0x3a3632); }
      for (const [x, f] of [[x0 + 1.9, .32], [x0 + 3.6, .32], [xc - .2, .45], [xc + 1.7, .38], [x1 - 2, .51], [x1 - 2.9, .77], [x0 + 2.3, .83]]) lamp(x, Z(f));
    } else for (const x of [x0 + 2, xc, x1 - 2]) lamp(x, zc);
  } else if (type === 'bakery') {
    shelves(x0 + .4, x1 - .4, [1.35, 1.85, 2.35, 2.85], zw, .34, BREAD, 0xb98a5a, .22, .36, .12, .2);
    box(I, xw - 2.4, .9, .7, xc - .6, y0 + .45, zb + 1.25, 0xf2ece0); box(I, xw - 2.4, .42, .66, xc - .6, y0 + 1.11, zb + 1.25, 0xdbe8ea); box(I, xw - 2.3, .03, .6, xc - .6, y0 + 1.0, zb + 1.25, 0xf7f3ea);
    for (let x = x0 + 1; x < x1 - 2.6; x += .34) for (const z of [-.16, .12]) box(I, .22, .1 + r() * .06, .2, x, y0 + 1.07, zb + 1.25 + z, pick(BREAD));
    box(I, .5, .34, .4, x1 - 1.6, y0 + 1.08, zb + 1.25, 0x2a2623);
    if (deep) {
      for (const x of [x0 + 1.1, x0 + 2.1]) { box(I, .8, .5, .55, x, y0 + .25, zi - .6, 0xb98a50); for (let i = 0; i < 5; i++) box(I, .09, .5, .09, x - .28 + i * .14, y0 + .62, zi - .6 + (i % 2) * .1, pick(BREAD)); }
      table(x1 - 1.6, zi - 1.3, 0xf2ece0, 0x6b3a2a, .34); chair(x1 - 2.2, zi - 1.3, -1, 0x6b3a2a); chair(x1 - 1, zi - 1.3, 1, 0x6b3a2a);
      for (const [x, f] of [[x0 + 1.6, .4], [xc, .34], [x1 - 1.6, .43], [xc - 1, .79], [xc + 1.4, .74]]) lamp(x, Z(f), 2.8, 0xffe2b0);
    } else for (const x of [x0 + 2, xc, x1 - 2]) lamp(x, zc, 2.8, 0xffe2b0);
  } else if (type === 'books') {
    for (let x = x0 + .3; x < x1 - 1.3; x += 1.62) { box(I, .06, 2.9, .34, x, y0 + 1.45, zw, 0x4a3424); shelves(x + .05, x + 1.55, [.3, .86, 1.42, 1.98, 2.54], zw, .3, BOOKS, 0x5a4030, .1, .3, .2, .34); }
    if (deep) {
      box(I, 2.2, .1, 1.1, xc - .6, y0 + .78, zc + .5, 0x7a5a3e); for (const s of [-1, 1]) box(I, .1, .76, 1, xc - .6 + s * 1, y0 + .38, zc + .5, 0x5a4030);
      for (let i = 0; i < 9; i++) { const x = xc - 1.5 + (i % 5) * .45, z = zc + .25 + Math.floor(i / 5) * .5, n = 1 + Math.floor(r() * 4); for (let k = 0; k < n; k++) box(I, .3, .05, .22, x + r() * .04, y0 + .86 + k * .055, z, pick(BOOKS)); }
      box(I, .8, .42, .8, x1 - 1.4, y0 + .3, zi - 1.3, 0xc9a030); box(I, .8, .6, .18, x1 - 1.4, y0 + .8, zi - 1.7, 0xc9a030); cyl(I, .02, 1.6, x1 - .6, y0 + .8, zi - 1.7, 0x2a2623, 6); ball(I, .16, x1 - .6, y0 + 1.65, zi - 1.7, 0xffe2b0, .8, 2.2);
      for (const x of [x0 + 1.2, x0 + 2.4]) { box(I, .9, .7, .5, x, y0 + .35, zi - .55, 0x5a4030); for (let i = 0; i < 6; i++) box(I, .12, .24, .3, x - .36 + i * .145, y0 + .83, zi - .55, pick(BOOKS)); }
      for (const [x, z] of [[xc - .6, zc + .5], [x0 + 2, Z(.36)], [x1 - 2, Z(.38)]]) lamp(x, z, 2.7);
    } else for (const x of [x0 + 2.5, x1 - 2.5]) lamp(x, zc, 2.8);
  } else if (type === 'flowers') {
    const bloom = (x, y, z, s = 1) => { ball(I, .19 * s, x, y, z, 0x4c8a48, .8); if (r() < .8) ball(I, .13 * s, x + (r() - .5) * .08, y + .13 * s, z + .03, pick(PETAL), .6); };
    for (let t = 0; t < 3; t++) { const y = y0 + .4 + t * .42, z = zb + 1.05 - t * .34; box(I, xw - 1.2, .05, .36, xc, y, z, 0xb98a5a);
      for (let x = x0 + .9; x < x1 - .8; x += .72) { cyl(I, .11, .2, x, y + .12, z, 0xb4623a, 6, .14); bloom(x, y + .36, z); } }
    for (let x = x0 + .7; x < x1 - .5; x += 1.3) { cyl(I, .004, .7, x, yc - .35, zc - .3, 0x2a2623, 4); ball(I, .26, x, yc - .82, zc - .3, 0x4c8a48, .8); }
    if (deep) {
      for (let x = x0 + .7; x < x1 - .6; x += .8) { cyl(I, .16, .42, x, y0 + .21, zi - .5, 0x9aa3a6, 6, .2); bloom(x, y0 + .66, zi - .5, 1.3); }
      box(I, 1.8, .06, .8, xc, y0 + .9, zc + .2, 0xc9a878); for (const s of [-1, 1]) box(I, .06, .88, .7, xc + s * .8, y0 + .44, zc + .2, 0xc9a878); cyl(I, .09, .7, xc - .3, y0 + 1.02, zc + .2, 0xe8d8b8, 8);
      for (const [x, f] of [[xc - 1.4, .36], [xc + 1.4, .36], [xc, .74]]) lamp(x, Z(f), 2.9, 0xfff0d0);
    } else for (const x of [x0 + 2.5, x1 - 2.5]) lamp(x, zc, 2.9, 0xfff0d0);
  } else if (type === 'store') {
    for (let x = x0 + .5; x < x1 - 1.2; x += 1) { box(I, .92, 2.1, .12, x + .46, y0 + 1.1, zb + .08, 0xdfe9ee); box(I, .03, 2.1, .14, x, y0 + 1.1, zb + .09, 0x8a9499); for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) box(I, .22, .36, .06, x + .2 + i * .27, y0 + .4 + s * .62, zb + .15, pick(GOODS)); }
    for (let x = x0 + .7; x < x1; x += 2.2) box(I, 1.5, .05, .5, x, yc - .01, zc, 0xffffff), box(I, 1.4, .03, .4, x, yc - .04, zc, 0xffffff);
    if (deep) {
      for (const z of [zc - .3, zc + 1.1]) { const xa = x0 + 1.2, xb = x1 - 3.4; box(I, xb - xa, 1.45, .5, (xa + xb) / 2, y0 + .72, z, 0xf2f2ee); shelves(xa, xb, [y0 + .25, y0 + .65, y0 + 1.05], z + .27, .1, GOODS, 0xdcdcd8, .14, .26, .16, .3); }
      box(I, 2, 1, .7, x1 - 1.6, y0 + .5, zi - 1.2, 0xf2f2ee); box(I, 2, .14, .72, x1 - 1.6, y0 + .78, zi - 1.2, 0x1f6b4a); box(I, .4, .34, .4, x1 - 1.3, y0 + 1.17, zi - 1.2, 0x2a2d33);
    }
  } else if (type === 'ramen') {
    box(I, xw - 1.6, 1.05, .6, xc, y0 + .52, zb + 1.3, 0x4a3222); box(I, xw - 1.4, .06, .78, xc, y0 + 1.08, zb + 1.3, 0x7a5a3e);
    shelves(x0 + .8, x1 - .8, [1.9, 2.4], zw, .26, [0xe9e0c8, 0x3f6b4f, 0x8a5a3a, 0x2b2b2b, 0xd9403a], 0x4a3222, .1, .2, .14, .3);
    for (let x = x0 + 1.2; x < x1 - 1; x += .95) stool(x, zb + 1.95, 0x8a2f2a);
    for (let i = 0; i < 4; i++) box(I, .22, .6, .02, x0 + 1.2 + i * .34, 2.75, zb + .03, 0xe9e0c8);
    if (deep) {
      for (const x of [x0 + 1.7, x1 - 1.7]) { box(I, 1.3, .06, .7, x, y0 + .74, zi - 1.1, 0x7a5a3e); box(I, .08, .72, .08, x, y0 + .36, zi - 1.1, 0x2a2623); for (const s of [-1, 1]) box(I, 1.2, .06, .3, x, y0 + .45, zi - 1.1 + s * .62, 0x4a3222); }
      for (let x = x0 + .8; x < x1 - .5; x += 1.25) { cyl(I, .006, .5, x, yc - .25, zi - .3, 0x1a1a1a, 4); ball(I, .17, x, yc - .68, zi - .3, 0xe2502a, 1.25, 1.7); }
      for (const [x, z] of [[xc - 1.5, zb + 1.3], [xc + 1.5, zb + 1.3]]) lamp(x, z, 2.5, 0xffc98a);
    } else for (const x of [x0 + 2.5, x1 - 2.5]) lamp(x, zc, 2.6, 0xffc98a);
  } else if (type === 'fashion') {
    for (const xr of [x0 + 2.6, x1 - 2.6]) { box(I, 2.6, .03, .03, xr, y0 + 1.65, zw + .15, 0x8a9499); for (const s of [-1, 1]) box(I, .03, 1.65, .03, xr + s * 1.3, y0 + .82, zw + .15, 0x8a9499); for (let x = xr - 1.15; x < xr + 1.2; x += .17) box(I, .05, .8 + r() * .25, .42, x, y0 + 1.18 - r() * .1, zw + .15, pick(CLOTH)); }
    shelves(xc - 1.2, xc + 1.2, [1.2, 1.7, 2.2, 2.7], zw, .3, CLOTH, 0xe8e2d2, .3, .44, .06, .16); box(I, 1.1, 2.3, .03, x0 + .9, y0 + 1.25, zb + .03, 0xcfd9dc);
    for (const [x, c] of [[x0 + 1.3, 0xd9a441], [x0 + 2.2, 0x2f3a4a], [x1 - 1.4, 0x8a3b32]]) { const z = zi - .55; box(I, .7, .12, .5, x, y0 + .06, z, 0xf4f2ee); for (const s of [-1, 1]) cyl(I, .05, .8, x + s * .08, y0 + .52, z, 0x3a3d42, 6); cyl(I, .17, .62, x, y0 + 1.22, z, c, 10, .2); ball(I, .1, x, y0 + 1.66, z, 0xe8e0d6); }
    for (const x of [x0 + 2, xc, x1 - 2]) lamp(x, zc, 3.3, 0xffffff);
  } else if (type === 'beauty') {
    for (const [xa, xb] of [[x0 + .4, xc - 1.6], [xc + 1.6, x1 - .4]]) { box(I, xb - xa, 2.5, .08, (xa + xb) / 2, y0 + 1.5, zb + .05, 0xffffff); shelves(xa + .1, xb - .1, [.5, .9, 1.3, 1.7, 2.1, 2.5], zw, .22, PASTEL, 0xffffff, .06, .12, .08, .16); }
    box(I, 1.5, 1.9, .04, xc, y0 + 1.75, zb + .03, 0xdfe9ee); box(I, 1.7, .12, .1, xc, y0 + 2.78, zb + .07, 0xfff4e6);
    cyl(I, .8, .95, xc, y0 + .47, zc + .1, 0xffffff, 18); for (let i = 0; i < 12; i++) { const a = i * .52; box(I, .07, .14, .07, xc + Math.cos(a) * .55, y0 + 1.02, zc + .1 + Math.sin(a) * .55, pick(PASTEL)); }
    for (const x of [x0 + 2, xc, x1 - 2]) lamp(x, zc, 3.3, 0xfff4f0);
  }
}

/* ---------- a shop house: three bays on the ground floor, flats above ---------- */
const SPEC = {
  cafe: { W: 11, floors: 3, wall: 'red', trim: 0x1c1e21, stone: 0xcbc5b8, wood: 0xd9a878, awn: [0, 1, 2, 3], balcony: 1, roof: 'garden', sign: ['#1c1e21', '#f6ead2'], names: ['카페 판교', '백현 커피집', '카페 운중', '동네 커피', '아침 카페'], enter: 1 },
  bakery: { W: 9, floors: 2, wall: 'cream', trim: 0x6b3a2a, stone: 0xf1e7d2, wood: 0xb98a5a, awn: [1], roof: 'plain', sign: ['#6b3a2a', '#f6ead2'], names: ['빵굽는 판교', '운중 빵집', '동네 빵집'], enter: 1 },
  books: { W: 10, floors: 3, wall: 'char', trim: 0x23262b, stone: 0x8d8a84, wood: 0x8a6a4a, roof: 'plain', sign: ['#e8e2d2', '#23262b'], names: ['백현 서점', '골목 책방', '동네 책방'] },
  flowers: { W: 8, floors: 2, wall: 'sage', trim: 0xf1efe6, stone: 0xf1efe6, wood: 0xc9a878, awn: [0], roof: 'garden', sign: ['#2f4a3a', '#f3efe2'], names: ['동네 꽃집', '판교 꽃집', '운중 화원'] },
  store: { W: 12, floors: 4, wall: 'tile', trim: 0x2a2d33, stone: 0xd8d8d4, wood: 0xcbb89a, roof: 'plain', sign: ['#1f6b4a', '#ffffff'], names: ['편의점', '판교 마트', '24시 편의점'] },
  ramen: { W: 9, floors: 3, wall: 'timber', trim: 0x1a1512, stone: 0x4a443e, wood: 0x8a5a3a, balcony: 1, roof: 'plain', sign: ['#1a1512', '#f2e6cf'], names: ['백현 라멘집', '국수집', '판교 우동', '밤참 국수'] }
};
export const SHOP_TYPES = Object.keys(SPEC);
function houseTpl(type) {
  const o = SPEC[type], K = kit(), { box, cyl, ball, put, bush } = K, W = o.W, n = o.floors, TR = o.trim, SN = o.stone, WD = o.wood;
  // a face frame: wall whose outer surface is the plane axis = c, facing s. a runs along the wall, nn along the outward normal
  const fbox = (F, k, wa, h, dn, a, y, nn, hex) => F.ax === 'z' ? box(k, wa, h, dn, a, y, F.c + F.s * nn, hex) : box(k, dn, h, wa, F.c + F.s * nn, y, a, hex);
  const fplane = (F, k, wa, h, a, y, nn, cell) => {
    const g = new THREE.PlaneGeometry(wa, h);
    if (cell) { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (cell[0] + uv.getX(i) * .96 + .02) / 4, (cell[1] + uv.getY(i) * .96 + .02) / 2); }
    if (F.ax === 'z') { if (F.s < 0) g.rotateY(Math.PI); g.translate(a, y, F.c + F.s * nn); } else { g.rotateY(F.s * Math.PI / 2); g.translate(F.c + F.s * nn, y, a); }
    return put(k, g);
  };
  const wall = (F, a0, a1, y0, y1, holes = []) => {
    const seg = (b0, b1, v0, v1) => { if (b1 - b0 > .01 && v1 - v0 > .01) fbox(F, 'wall', b1 - b0, v1 - v0, T, (b0 + b1) / 2, (v0 + v1) / 2, -T / 2); };
    let a = a0;
    for (const h of holes.slice().sort((p, q) => p.a0 - q.a0)) { seg(a, h.a0, y0, y1); seg(h.a0, h.a1, y0, h.y0); seg(h.a0, h.a1, h.y1, y1); a = h.a1; }
    seg(a, a1, y0, y1);
  };
  let cellN = W;
  const frame = (F, a0, a1, y0, y1, rec, nv, nh, fw = .07) => {
    const w = a1 - a0, h = y1 - y0, ac = (a0 + a1) / 2, yc = (y0 + y1) / 2, nn = -rec + .025;
    fbox(F, 'flat', w, fw, .09, ac, y1 - fw / 2, nn, TR); fbox(F, 'flat', w, fw, .09, ac, y0 + fw / 2, nn, TR);
    fbox(F, 'flat', fw, h, .09, a0 + fw / 2, yc, nn, TR); fbox(F, 'flat', fw, h, .09, a1 - fw / 2, yc, nn, TR);
    for (let i = 1; i <= nv; i++) fbox(F, 'flat', .04, h, .06, a0 + w * i / (nv + 1), yc, nn, TR);
    for (let i = 1; i <= nh; i++) fbox(F, 'flat', w, .04, .06, ac, y0 + h * i / (nh + 1), nn, TR);
  };
  // punched window: recessed pane, frame, sill, soldier-course lintel
  const windowAt = (F, a0, a1, y0, y1, q = {}) => {
    const w = a1 - a0, ac = (a0 + a1) / 2, rec = .2;
    fplane(F, 'win', w, y1 - y0, ac, (y0 + y1) / 2, -rec, [cellN % 4, (cellN >> 2) % 2]); cellN += 3;
    frame(F, a0, a1, y0, y1, rec, q.nv ?? 0, q.nh ?? 0);
    if (q.sill !== false) fbox(F, 'flat', w + .26, .09, .22, ac, y0 - .03, -.05, SN);
    fbox(F, 'wallV', w + .32, .25, .07, ac, y1 + .115, -.005);
    return { a0, a1, y0, y1 };
  };
  const F0 = { ax: 'z', c: FZ, s: 1 }, FB = { ax: 'z', c: -FZ, s: -1 }, FR = { ax: 'x', c: W / 2, s: 1 }, FL = { ax: 'x', c: -W / 2, s: -1 };
  const P = i => 4.45 + (i - 1) * 3.25, ROOF = P(n) + .05, TOP = ROOF + .9, ST = 3.75; // floor lines, roof deck, parapet top, storefront head
  const bays = [[-W / 2 + .6, -1.55], [-1.05, 1.05], [1.55, W / 2 - .6]];

  /* walls */
  wall(F0, -W / 2, W / 2, 0, P(1), bays.map(([a0, a1]) => ({ a0, a1, y0: Y0, y1: ST })));
  for (let i = 1; i < n; i++) {
    const y = P(i), hs = [];
    for (const b of [0, 2]) {
      const [a0, a1] = bays[b], c = (a0 + a1) / 2, bw = a1 - a0;
      if (i === 1) hs.push(windowAt(F0, a0 + .38, a1 - .38, y + .53, y + 2.75, { nv: bw > 3 ? 3 : 1, nh: 2 }));
      else if (bw > 3) hs.push(windowAt(F0, c - 1.3, c - .22, y + .5, y + 2.76, { nh: 2 }), windowAt(F0, c + .22, c + 1.3, y + .5, y + 2.76, { nh: 2 }));
      else hs.push(windowAt(F0, c - .62, c + .62, y + .5, y + 2.76, { nh: 2 }));
    }
    hs.push(i === 1 && o.balcony ? windowAt(F0, -.88, .88, y + .02, y + 2.57, { nv: 1, nh: 1, sill: false }) : windowAt(F0, -.62, .62, y + .5, y + 2.76, { nv: 1, nh: 2 }));
    wall(F0, -W / 2, W / 2, y, i === n - 1 ? TOP : P(i + 1), hs);
  }
  for (const F of [FR, FL]) {
    wall(F, -FZ, FZ - T, 0, P(1));
    for (let i = 1; i < n; i++) { const y = P(i), hs = []; for (const zc of [-1.9, 1.5]) hs.push(windowAt(F, zc - .65, zc + .65, y + .65, y + 2.6, { nv: 1, nh: 1 })); wall(F, -FZ, FZ - T, y, i === n - 1 ? TOP : P(i + 1), hs); }
    cyl('flat', .05, ROOF - .3, F.c + F.s * .08, (ROOF - .3) / 2 + .2, FZ - .5, TR, 8); // downpipe
    fbox(F, 'flat', .5, .7, .16, -2.6, 1.5, .08, TR);                                    // meter box
  }
  wall(FB, -W / 2 + T, W / 2 - T, 0, TOP);
  // bands at the floor lines, corbelled cornice, coping
  for (let i = 1; i < n; i++) { const y = P(i) + (i === 1 ? -.06 : .06); fbox(F0, 'flatF', W + .12, .12, .1, 0, y, 0, SN); for (const F of [FR, FL]) fbox(F, 'flatF', D + .06, .12, .1, 0, y, 0, SN); }
  for (const [y, nn] of [[ROOF - .12, .03], [ROOF, .07]]) { fbox(F0, 'wallV', W + nn * 2, .12, .1, 0, y, nn - .04); for (const F of [FR, FL]) fbox(F, 'wallV', D + nn, .12, .1, nn / 2, y, nn - .04); }
  fbox(F0, 'flatF', W + .16, .1, T + .12, 0, TOP + .05, -T / 2, SN); fbox(FB, 'flatF', W + .16, .1, T + .12, 0, TOP + .05, -T / 2, SN);
  for (const F of [FR, FL]) fbox(F, 'flatF', D - T * 2, .1, T + .12, 0, TOP + .05, -T / 2, SN);

  /* storefront bays: stall riser, glazing with a transom */
  for (const i of [0, 2]) {
    const [a0, a1] = bays[i], w = a1 - a0, ac = (a0 + a1) / 2, rec = .16, g0 = Y0 + .5, tr = 3.02, nm = w > 3 ? 2 : 1;
    fbox(F0, 'flatF', w, .46, .1, ac, Y0 + .23, -rec, TR);
    fbox(F0, 'flat', w + .06, .05, .24, ac, Y0 + .485, -rec + .05, SN);
    fplane(F0, 'glass', w, ST - g0, ac, (g0 + ST) / 2, -rec);
    frame(F0, a0, a1, g0, ST, rec, 0, 0);
    fbox(F0, 'flat', w, .06, .09, ac, tr, -rec + .025, TR);
    for (let k = 1; k <= nm; k++) fbox(F0, 'flat', .05, ST - g0, .07, a0 + w * k / (nm + 1), (g0 + ST) / 2, -rec + .025, TR);
  }
  /* recessed entrance: timber-lined reveal, glazed double door */
  {
    const RD = .95, zc = FZ - RD, hw = 1.05, dh = 2.42;
    for (const s of [-1, 1]) box('wood', .07, ST - Y0, RD - T, s * (hw - .035), (ST + Y0) / 2, FZ - T - (RD - T) / 2, WD);
    box('wood', hw * 2, .06, RD, 0, ST - .03, FZ - RD / 2, WD);
    ball('inner', .07, 0, ST - .12, FZ - RD / 2, 0xffd9a0, 1, 2.4);
    box('flat', hw * 2, .03, RD + .1, 0, Y0 + .003, FZ - RD / 2 + .05, SN);
    const FD = { ax: 'z', c: zc, s: 1 };
    fplane(FD, 'glass', hw * 2 - .14, ST - Y0, 0, (ST + Y0) / 2, -.01);
    frame(FD, -hw + .07, hw - .07, Y0, ST, .02, 0, 0, .06);
    fbox(FD, 'flat', hw * 2 - .14, .06, .09, 0, Y0 + dh + .03, .005, TR);
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? .01 : -hw + .13, x1 = s > 0 ? hw - .13 : -.01, lw = x1 - x0, lc = (x0 + x1) / 2;
      for (const x of [x0 + .055, x1 - .055]) fbox(FD, 'wood', .11, dh, .05, x, Y0 + dh / 2, .03, WD);
      for (const [y, h] of [[Y0 + .16, .32], [Y0 + dh - .06, .12], [Y0 + 1.02, .09]]) fbox(FD, 'wood', lw - .2, h, .05, lc, y, .03, WD);
      fbox(FD, 'flat', .03, .62, .03, s > 0 ? x0 + .15 : x1 - .15, Y0 + 1.15, .09, TR);
    }
  }
  /* sign board with gooseneck lamps, wall lights by the door */
  const SW = Math.min(6.3, W - 3.2);
  fbox(F0, 'flatF', SW, .46, .07, 0, 4, .035, TR);
  for (const x of [-SW / 2 + .65, SW / 2 - .65]) { fbox(F0, 'flat', .025, .025, .42, x, 4.36, .21, TR); cyl('flat', .1, .1, x, 4.33, FZ + .42, TR, 10, .03); ball('bulb', .045, x, 4.27, FZ + .42); }
  for (const x of [-1.3, 1.3]) { fbox(F0, 'flat', .1, .26, .1, x, 2.55, .05, TR); ball('bulb', .07, x, 2.42, FZ + .1); }

  /* awnings over the storefronts */
  if (o.awn) for (const i of [0, 2]) {
    const [a0, a1] = bays[i], x0 = a0 - .1, x1 = a1 + .1, yT = 3.7, yB = 3.1, z0 = FZ + .03, z1 = FZ + 1.3, vh = .26, u = x => x / .5;
    const pos = [], uv = [];
    const tri = (...v) => { for (const q of v) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } };
    const A = [x0, yT, z0, u(x0), .98], Bq = [x1, yT, z0, u(x1), .98], Cq = [x1, yB, z1, u(x1), .45], Dq = [x0, yB, z1, u(x0), .45];
    tri(A, Dq, Cq, A, Cq, Bq);
    tri(Dq, [x0, yB - vh, z1, u(x0), .0], [x1, yB - vh, z1, u(x1), .0], Dq, [x1, yB - vh, z1, u(x1), .0], Cq);
    for (const x of [x0, x1]) tri([x, yT, z0, u(z0), .98], [x, yB, z0, u(z0), .5], [x, yB, z1, u(z1), .5]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    put('awn', g);
    for (const x of [x0 + .03, x1 - .03]) box('flat', .03, .03, z1 - z0, x, yB - .02, (z0 + z1) / 2, TR);
    box('flat', x1 - x0, .03, .03, (x0 + x1) / 2, yB - .02, z1 - .015, TR);
  }
  /* balcony over the entrance: slab, brackets, glass balustrade, planters */
  if (o.balcony) {
    const bw = 3.7, bd = 1.05, y = P(1), zc = FZ + bd / 2;
    box('flatF', bw, .14, bd, 0, y - .07, zc, SN); box('wood', bw - .1, .025, bd - .08, 0, y + .012, zc, WD);
    for (const x of [-1.6, 1.6]) box('flat', .07, .08, bd - .15, x, y - .18, FZ + (bd - .15) / 2, TR);
    for (const x of [-bw / 2 + .04, -bw / 6, bw / 6, bw / 2 - .04]) box('flat', .045, 1.05, .045, x, y + .525, FZ + bd - .04, TR);
    box('flat', bw, .05, .06, 0, y + 1.05, FZ + bd - .04, TR);
    fplane({ ax: 'z', c: FZ + bd - .04, s: 1 }, 'glass', bw - .1, .86, 0, y + .5, 0);
    for (const s of [-1, 1]) { box('flat', .06, .05, bd - .04, s * (bw / 2 - .04), y + 1.05, FZ + (bd - .04) / 2, TR); fplane({ ax: 'x', c: s * (bw / 2 - .04), s }, 'glass', bd - .1, .86, FZ + bd / 2, y + .5, 0); }
    for (const x of [-1.25, 1.25]) { box('flat', .8, .34, .3, x, y + .19, FZ + bd - .26, 0x3a3d42); bush(x, y + .5, FZ + bd - .26, .2); }
  }
  /* roof */
  if (o.roof === 'garden') { // deck, pergola with string lights, planters behind the parapet, stair bulkhead
    box('flatF', W - T * 2, .2, D - T * 2, 0, ROOF - .1, 0, 0x55585c);
    box('wood', W - T * 2 - .3, .04, 4, 0, ROOF + .02, FZ - T - 2.1, WD);
    const pz = [.4, 3.3], py = 2.4, px = W / 2 - .95;
    for (const z of pz) { for (const x of [-px, -1.5, 1.5, px]) box('wood', .14, py, .14, x, ROOF + py / 2, z, WD); box('wood', W - 1.5, .2, .12, 0, ROOF + py + .1, z, WD); }
    for (let x = -px - .1; x <= px + .11; x += .62) box('wood', .07, .15, 3.7, x, ROOF + py + .275, (pz[0] + pz[1]) / 2, WD);
    for (let x = -px + .05; x <= px; x += .5) { ball('bulb', .05, x, ROOF + py - .12 - Math.abs(Math.sin(x * 2.1)) * .08, pz[1] + .09); ball('bulb', .05, x + .25, ROOF + py - .12 - Math.abs(Math.sin(x * 1.7)) * .08, pz[0] - .09); }
    for (const x of [-W * .32, 0, W * .32]) { box('flat', 2, .7, .42, x, ROOF + .37, FZ - T - .26, 0x5a5148); for (const dx of [-.6, 0, .6]) bush(x + dx, ROOF + 1.02, FZ - T - .26, .38); }
    box('flatF', 2.7, 2.5, 2.9, -W / 2 + 2.1, ROOF + 1.25, -2.6, 0x3a3d42); box('wood', .95, 2.05, .05, -W / 2 + 2.1, ROOF + 1.05, -1.13, WD);
    for (const x of [1.6, 2.9]) box('flat', 1, .85, .45, x, ROOF + .5, -3.3, 0xd8d8d4);
  } else { // painted waterproof deck, stair bulkhead, condensers, a water tank on a stand
    box('flatF', W - T * 2, .2, D - T * 2, 0, ROOF - .1, 0, 0x3f7a57);
    box('flatF', 2.7, 2.5, 2.9, -W / 2 + 2.1, ROOF + 1.25, -2.4, 0xb9b4a8); box('flat', .95, 2.05, .05, -W / 2 + 2.1, ROOF + 1.05, -.93, 0x3a3d42);
    for (const x of [.4, 1.7, 3]) if (x < W / 2 - 1) box('flat', 1, .85, .45, x, ROOF + .5, -3.3, 0xd8d8d4);
    for (const s of [-1, 1]) box('flat', .1, .5, 1.3, W / 2 - 2 + s * .5, ROOF + .25, 1.6, 0x55585c); cyl('flatF', .72, 1.35, W / 2 - 2, ROOF + 1.2, 1.6, 0xe2c23a, 12); cyl('flat', .74, .06, W / 2 - 2, ROOF + 1.9, 1.6, 0xb89a28, 12);
  }
  /* interior behind the storefront; from far away one shaded panel stands in for it */
  interior(K, type, -W / 2 + T, W / 2 - T, -.5, FZ - T, Y0, ST + .12);
  { const g = new THREE.PlaneGeometry(W - 1.2, ST - Y0).translate(0, (ST + Y0) / 2, FZ - T - .03), a = new Float32Array(12), [fl, , bk] = ROOM[type];
    for (let i = 0; i < 4; i++) { _c.set(i < 2 ? bk : fl).multiplyScalar(i < 2 ? .8 : .6); a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); put('innerF', g); }

  /* forecourt */
  box('flatF', W, .17, 1.15, 0, .085, FZ + .575, SN);
  const pot = (x, z, s = 1) => { cyl('flat', .2 * s, .34 * s, x, .17 + .17 * s, z, 0xb4623a, 10, .26 * s); bush(x, .17 + .62 * s, z, .3 * s); };
  const bench = (x, z) => { box('wood', 1.7, .06, .42, x, .62, z, WD); box('wood', 1.7, .34, .05, x, .92, z - .2, WD); for (const s of [-1, 1]) box('flat', .06, .45, .4, x + s * .72, .4, z, TR); };
  const board = (x, z) => { for (const s of [-1, 1]) put('wood', new THREE.BoxGeometry(.52, .86, .03).rotateX(-s * .2).translate(x, .6, z + s * .09), WD); };
  const bL = (bays[0][0] + bays[0][1]) / 2, bR = (bays[2][0] + bays[2][1]) / 2;
  if (type === 'cafe') { box('wood', 3, .5, .44, bL, .42, FZ + .32, WD); box('flat', 2.9, .04, .36, bL, .66, FZ + .32, 0x3a3d42); for (const dx of [-1.2, -.6, 0, .6, 1.2]) bush(bL + dx, .9, FZ + .32, .25); bench(bR, FZ + .36); for (const s of [-1, 1]) pot(s * 1.42, FZ + .5, 1.15); board(-2.3, FZ + 1); }
  else if (type === 'bakery') { board(bL, FZ + 1); cyl('flat', .3, .04, bR, .9, FZ + .6, 0xf2ece0, 12); cyl('flat', .03, .72, bR, .53, FZ + .6, TR, 6); for (const s of [-1, 1]) { box('flat', .34, .04, .34, bR + s * .52, .62, FZ + .6, TR); box('flat', .03, .45, .03, bR + s * .52, .4, FZ + .6, TR); } pot(-1.4, FZ + .5); pot(1.4, FZ + .5); }
  else if (type === 'books') { box('wood', 1.6, .5, .5, bL, .62, FZ + .45, WD); for (const s of [-1, 1]) box('flat', .06, .34, .44, bL + s * .6, .34, FZ + .45, TR); for (let i = 0; i < 9; i++) box('flat', .14, .26, .34, bL - .64 + i * .16, 1.0, FZ + .45, BOOKS[i % BOOKS.length]); bench(bR, FZ + .36); pot(1.42, FZ + .5); }
  else if (type === 'flowers') { for (const [bx, n] of [[bL, 4], [bR, 4]]) for (let t = 0; t < 2; t++) { box('wood', n * .46, .05, .34, bx, .5 + t * .36, FZ + .62 - t * .3, WD); for (let i = 0; i < n; i++) { const x = bx - (n - 1) * .23 + i * .46; cyl('flat', .12, .22, x, .64 + t * .36, FZ + .62 - t * .3, 0x9aa3a6, 6, .15); ball('flat', .19, x, .9 + t * .36, FZ + .62 - t * .3, 0x4c8a48, .8); ball('flat', .13, x + .03, 1.03 + t * .36, FZ + .64 - t * .3, PETAL[(i + t * 2) % PETAL.length], .6); } } pot(-1.35, FZ + .5, 1.2); pot(1.35, FZ + .5, 1.2); }
  else if (type === 'store') { // parasol table and stools, an ice-cream chest
    const x = bL, z = FZ + .75; cyl('flat', .04, 2.2, x, 1.27, z, 0xd8d8d4, 6); cyl('flatF', 1.15, .42, x, 2.42, z, 0x2f5fae, 8, .03); cyl('flat', .42, .04, x, .9, z, 0xf4f4f0, 12);
    for (const [dx, dz] of [[-.62, 0], [.62, 0], [0, .5]]) cyl('flat', .15, .46, x + dx, .4, z + dz, 0xc8322f, 8, .13);
    box('flat', 1.4, .85, .6, bR, .6, FZ + .42, 0xf4f4f0); box('flat', 1.42, .12, .62, bR, .98, FZ + .42, 0x2f5fae);
  }
  else if (type === 'ramen') { bench(bL, FZ + .36); for (let i = 0; i < 4; i++) box('flat', .46, .62, .02, -.72 + i * .48, ST - .36, FZ - .02, 0x1f3566); board(bR, FZ + 1); cyl('flat', .16, .42, 1.42, 2.75, FZ + .28, 0xc8322f, 10); ball('bulb', .1, 1.42, 2.75, FZ + .28); }
  const geo = finish(K.B); geo.signW = SW; return geo;
}

// side: +1 right of the road, -1 left. Returns an LOD (front turned to the road), its length along the street,
// the name on the sign and whether one can walk in. Beyond ~70 m only the shell is drawn.
const TPL = {}, NEAR = ['wall', 'flat', 'wood', 'win', 'awn', 'hedge', 'inner', 'bulb', 'glass'], FAR = ['wall', 'flatFar', 'win', 'awn', 'innerFar'], CAST = { wall: 1, awn: 1 }, RECV = { wall: 1, flat: 1, flatFar: 1, wood: 1, awn: 1, hedge: 1 };
export function shopHouse(side, type = 'cafe', name) {
  const S = SPEC[type], t = TPL[type] || (TPL[type] = houseTpl(type)); name = name || pickOf(S.names);
  const M = { wall: H.walls[S.wall], flat: H.flat, flatFar: H.flat, wood: H.wood, win: H.win, glass: H.glass, awn: S.awn ? H.awn[pickOf(S.awn)] : null, hedge: C.hedge, inner: H.inner, innerFar: H.inner, bulb: H.bulb };
  const level = keys => {
    const g = new THREE.Group(); g.userData.baked = 1; g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const k of keys) if (t[k]) { const m = new THREE.Mesh(t[k], M[k]); m.castShadow = !!CAST[k] && keys === NEAR; m.receiveShadow = !!RECV[k]; if (k === 'glass') m.renderOrder = 2; g.add(m); }
    const sign = labelMesh(name, t.signW - .7, .38, S.sign[0], S.sign[1], null, true); sign.position.set(0, 4, FZ + .078); g.add(sign);
    return g;
  };
  const lod = new THREE.LOD(); lod.addLevel(level(NEAR), 0); lod.addLevel(level(FAR), 64);
  lod.position.x = side > 0 ? 11.8 + D / 2 : -(20.8 + D / 2);
  return { g: lod, d: S.W, name, enter: !!S.enter };
}
export const tpl = type => TPL[type] || (TPL[type] = houseTpl(type)), spec = SPEC;   // a kind's merged parts, for the cafe street's rows (js/promenade.js)
export const cafeHouse = (side, name) => shopHouse(side, 'cafe', name);

/* ---------- department-store shop unit: an open front 12 m wide between pilasters, under a sign band ---------- */
// The frame and the bare room of every unit are merged into the store; the fittings are a separate mesh that is only
// drawn close by. deep: units along the back wall have room behind them, the ones on the road side are shallow.
export const BAY = { W: 12, H: 5.75, head: 4.4 };
const BAYS = {
  fashion: { band: 0x23262b, sign: ['#23262b', '#f2efe6'], names: ['여성 캐주얼', '남성 정장', '캐주얼 의류'] }, fashion2: { type: 'fashion', accent: 0xd9c7b8, band: 0xe8e2d6, sign: ['#e8e2d6', '#23262b'], names: ['리넨 · 니트', '홈 패브릭'] },
  beauty: { band: 0xf0d5d9, sign: ['#f0d5d9', '#7a2f45'], names: ['화장품', '판교 뷰티'] }, books: { band: 0x3d423e, sign: ['#3d423e', '#e8e2d2'], names: ['서점', '판교 문고'] },
  cafe: { band: 0x5a4030, sign: ['#5a4030', '#f6ead2'], names: ['카페 아트리움', '커피 바'] }, bakery: { band: 0xe9d9bb, sign: ['#e9d9bb', '#6b3a2a'], names: ['베이커리', '갓 구운 빵'] },
  flowers: { band: 0x2f4a3a, sign: ['#2f4a3a', '#f3efe2'], names: ['꽃 시장', '꽃집'] }
};
export const BAY_TYPES = Object.keys(BAYS);
const BTPL = {};
export function mallBay(kind, deep) {
  const key = kind + (deep ? 'D' : 'S'); if (BTPL[key]) return BTPL[key];
  const S = BAYS[kind], type = S.type || kind, W = BAY.W, HH = BAY.H, yc = BAY.head, dz = deep ? 3.6 : 1.9, x0 = -W / 2 + .4, x1 = W / 2 - .4;
  const KS = kit(), KD = kit(), { box } = KS;
  for (const s of [-1, 1]) box('flat', .4, HH, .34, s * (W / 2 - .2), HH / 2, -.05, 0xcfc9bf);
  box('flat', W - .8, HH - yc, .3, 0, (HH + yc) / 2, -.07, S.band);
  box('flat', W - .8, .07, .12, 0, yc - .035, .03, 0x23272d); box('flat', W - .8, .1, .14, 0, .05, .02, 0x8d8a84);
  for (const x of [-1.7, 1.7]) box('flat', .07, yc, .1, x, yc / 2, .03, 0x23272d);
  roomShell(KS, type, x0, x1, -dz, 0, 0, yc, { sides: true, accent: S.accent });
  box('inner', W - .8, .05, .5, 0, yc - .03, -dz / 2, 0xffffff); // a ceiling light trough that reads from far away
  if (!deep) box('inner', W - .8, HH, .06, 0, HH / 2, -dz - .13, 0xe9e4da); // liner behind the store's street glazing
  for (const s of [-1, 1]) KD.box('inner', 3.6, .5, .9, s * 3.7, .25, -.5, 0xf2f0ec); // display plinths either side of the way in
  interior(KD, type, x0, x1, -dz, 0, 0, yc, { bare: true, seed: 31 + kind.length * 17 + (deep ? 5 : 0) });
  return BTPL[key] = { shell: finish(KS.B), detail: finish(KD.B), spec: S };
}
// build every kind while the loading screen is still up, so no building is assembled in the middle of a ride
export function prewarm() { for (const t of SHOP_TYPES) TPL[t] = TPL[t] || houseTpl(t); for (const k of BAY_TYPES) { mallBay(k, true); mallBay(k, false); } }
export function tplStats(type) { // triangle counts of what has been built so far (dev); with a type, per part
  const n = g => Math.round(g.attributes.position.count / 3), sum = (t, ks) => ks.reduce((a, k) => a + (t[k] ? n(t[k]) : 0), 0), o = {};
  if (type) { for (const k in TPL[type]) if (TPL[type][k].isBufferGeometry) o[k] = n(TPL[type][k]); return o; }
  for (const k in TPL) o[k] = [sum(TPL[k], NEAR), sum(TPL[k], FAR)];
  for (const k in BTPL) o['bay:' + k] = [sum(BTPL[k].shell, ['flat', 'inner']), sum(BTPL[k].detail, ['inner'])];
  return o;
}
