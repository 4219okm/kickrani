/* 킥라니 — the roads of 판교: the junctions with their side streets, the planted median, what stands along the kerbs, the blue signs.
   x is the game's (carriageway -13.5 … 4.5), D metres along the course; ahead is -z.
   Three kinds of thing:
   - the ground (init, frame): the pavements, the kerbs, the lawns and the lane paint are long planes standing still under textures that
     scroll. Here they get rows of vertices, and every frame the rows leave a hole where a junction comes by;
   - the junctions and the signs over the road: pieces built once and shown each lap (pieces);
   - the median, the rails at the kerb, the guiding strip, the cars waiting in the side streets: short cells drawn as instances in one
     group that moves with the street, set out 300 m ahead (step). Nothing here can be hit and nothing here throws the game's dice. */
import * as THREE from 'three';
import * as TX from './tex.js';
import { thin as lighter, tinted, farMat } from './thin.js';
import * as CITY from './city.js';
import * as ACT from './actors.js';
import * as CO from './course.js';
import { layout } from './lines.js';
import { JUNCTIONS, HS, R, GAP, junctionAt } from './junctions.js';
export { JUNCTIONS };
import { ROOMS, noCars } from './roomplan.js';
import { corner as intoBend } from './carry.js';
const crossings = () => CO.roomsOn() ? JUNCTIONS.filter(j => !CO.roomAt(j.d)) : JUNCTIONS;
// where the ground is open for the rooms of the free ride, as [near, far] z
function roomHoles(dist, back, ahead) { const out = [], lap = CO.LOOP; if (CO.roomsOn()) for (let k = Math.floor((dist - back) / lap); k <= Math.floor((dist + ahead) / lap); k++) for (const r of ROOMS) { const a = r.d0 + k * lap, b = r.d1 + k * lap; if (b > dist - back && a < dist + ahead) out.push([dist - a, dist - b]); } return out; }

const XR = 4.48, XL = -13.48, BACK = { '1': 6.32, '-1': 6.52 }, LAWN = { '1': 65.5, '-1': 46.5 };   // the kerbs' faces; how deep the pavements are, how far the lawns go (from the kerb)
const PAVE = 2.4, ASPH = 6, PHASE = 40;   // metres a tile of paving and of asphalt covers; a texture's v is (D + PHASE) / tile everywhere, so what stands still meets what scrolls
const TOP = .16;                           // the pavement's height
const on = () => CO.COURSE === 'pangyo';
let O = null, M = {}, W = null, last = 0;

/* ---------- textures drawn here ---------- */
// a normal map from a drawn height (its red channel)
function normalOf(src, k) {
  const w = src.width, h = src.height, a = src.getContext('2d').getImageData(0, 0, w, h).data, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), o = im.data, H = (x, y) => a[(((y + h) % h) * w + (x + w) % w) * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = 127.5 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o[i] = 127.5 + dx * l; o[i + 1] = 127.5 + dy * l; o[i + 2] = 127.5 + l; o[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
const wrapTex = (c, linear) => { const t = new THREE.CanvasTexture(c); t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
// the pavement: pale grey concrete blocks, 20 x 10 cm, three greys mixed, two rows of darker ones now and then
export function blocks(mob) {
  const N = mob ? 512 : 1024, U = N / 12, V = N / 24, r = TX.rng(4711), c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = N;
  const g = c.getContext('2d'), q = e.getContext('2d'), J = Math.max(1, N / 512); g.fillStyle = '#6d6a64'; g.fillRect(0, 0, N, N); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  for (let y = 0; y < 24; y++) for (let x = -1; x < 12; x++) {
    const X = (x + (y % 2) / 2) * U, dark = r() < .12 ? .84 : 1, v = (158 + r() * 26) * dark, w = r() * 6, l = 200 + r() * 55 | 0;
    if (X < -U / 2 - 1) continue;
    for (const ox of X + U > N ? [0, -N] : [0]) { g.fillStyle = `rgb(${v | 0},${v - 2 - w * .3 | 0},${v - 7 - w | 0})`; g.fillRect(X + ox + J, y * V + J, U - 2 * J, V - 2 * J); q.fillStyle = `rgb(${l},${l},${l})`; q.fillRect(X + ox + J * 1.6, y * V + J * 1.6, U - 3.2 * J, V - 3.2 * J); }
  }
  for (let i = 0; i < N * 26; i++) { const a = r(), s = 1 + r() * J; g.fillStyle = a < .5 ? `rgba(60,56,50,${r() * .22})` : `rgba(235,232,224,${r() * .2})`; g.fillRect(r() * N, r() * N, s, s); }   // the concrete's grit
  const f = document.createElement('canvas'); f.width = f.height = 4; { const w = f.getContext('2d'); w.fillStyle = '#e6e6e6'; w.fillRect(0, 0, 4, 4); }
  return { map: wrapTex(c), normalMap: wrapTex(normalOf(e, mob ? .012 : .009), true), roughnessMap: wrapTex(f, true) };
}
// kerb stones of grey granite: two to a tile, 1 m each
function granite() {
  const r = TX.rng(99);
  return TX.canvasTex(64, 512, (g, w, h) => {
    for (const k of [0, 1]) { const v = 150 + k * 12; g.fillStyle = `rgb(${v},${v - 1},${v - 5})`; g.fillRect(0, k * h / 2, w, h / 2); }
    for (let i = 0; i < 9000; i++) { const a = r(); g.fillStyle = a < .4 ? `rgba(52,50,48,${r() * .5})` : a < .8 ? `rgba(226,224,220,${r() * .5})` : `rgba(150,120,104,${r() * .3})`; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
    g.fillStyle = 'rgba(40,38,36,.85)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h / 2 - 1, w, 3);
    const gr = g.createLinearGradient(0, 0, w * .3, 0); gr.addColorStop(0, 'rgba(38,34,30,.55)'); gr.addColorStop(1, 'rgba(38,34,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w * .3, h);   // dirt off the road on its face
  }, { repeat: 1 });
}
// one sheet for all the small solid things: [u0, v0, u1, v1] of its parts. white: a plain part (the vertices carry the colour); dots, bars:
// four guiding tiles of 30 cm in a row
const SHEET = { white: [.05, .06, .2, .19], dots: [0, .5, 1, .75], bars: [0, .75, 1, 1] };
function sheet() {
  const r = TX.rng(5);
  return TX.canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(90,86,80,${r() * .12})`; g.fillRect(r() * w, h / 2 + r() * h / 2, 2, 2); }
    for (const [row, y] of [[1, 0], [0, h / 4]]) for (let k = 0; k < 4; k++) {   // row 1: bars, 0: dots
      const s = w / 4, x = k * s, v = r() * 14 | 0; g.fillStyle = `rgb(${206 - v},${158 - v},${38})`; g.fillRect(x, y, s, s);
      if (row) for (let b = 0; b < 4; b++) { const X = x + s * (.14 + b * .24); g.fillStyle = 'rgba(96,66,8,.6)'; g.fillRect(X + s * .1, y + s * .07, s * .035, s * .86); g.fillStyle = 'rgba(244,205,96,.9)'; g.fillRect(X, y + s * .07, s * .1, s * .86); }
      else for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const X = x + s * (a + .5) / 6, Y = y + s * (b + .5) / 6; g.fillStyle = 'rgba(96,66,8,.6)'; g.beginPath(); g.arc(X + 1.4, Y + 1.4, s * .052, 0, 7); g.fill(); g.fillStyle = 'rgba(244,205,96,.95)'; g.beginPath(); g.arc(X, Y, s * .05, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(70,52,16,.7)'; g.fillRect(x, y, 2, s); g.fillRect(x, y, s, 2);
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(66,56,40,${r() * .3})`; g.fillRect(r() * w, r() * h / 2, 1 + r() * 3, 1 + r() * 2); }
  });
}
// how road paint wears: its alpha, 2 m a tile
function worn() {
  const r = TX.rng(31);
  return TX.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${r() * r() * .6})`; const s = .6 + r() * 1.1; g.fillRect(r() * w, r() * h, s, s); }
    for (let i = 0; i < 34; i++) { const x = r() * w, y = r() * h, q = 8 + r() * 34, a = .1 + r() * .22; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); k.addColorStop(0, `rgba(0,0,0,${a})`); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, w, h); } }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(0,0,0,${.2 + r() * .35})`; g.lineWidth = .8 + r(); g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - .5) * 26; y += (r() - .5) * 26; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: 1 });
}

/* ---------- a mesh put together from quads and triangles, each turned to face the way it is told ---------- */
const WHITE = [1, 1, 1], UP = [0, 1, 0];
class Geo {
  constructor(col) { this.p = []; this.n = []; this.t = []; this.c = col ? [] : null; this.i = []; }
  poly(v, n, uv, col = WHITE) {   // v: 3 or 4 points around, uv: one pair each
    const k = this.p.length / 3, [a, b, c] = v, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    v.forEach((q, i) => { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.t.push(uv[i][0], uv[i][1]); if (this.c) this.c.push(col[0], col[1], col[2]); });
    for (let m = 1; m < v.length - 1; m++) s >= 0 ? this.i.push(k, k + m, k + m + 1) : this.i.push(k, k + m + 1, k + m);
  }
  // flat, its texture by the metre: f(x, z) -> [u, v]
  flat(v, f, col) { this.poly(v, UP, v.map(q => f(q[0], q[2])), col); }
  // plain coloured (the sheet's white part)
  plain(v, n, col) { const w = SHEET.white, u = [[w[0], w[1]], [w[2], w[1]], [w[2], w[3]], [w[0], w[3]]]; this.poly(v, n, v.map((q, i) => u[i]), col); }
  box(x0, x1, y0, y1, z0, z1, col, floor) {
    this.plain([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], col); this.plain([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], col);
    this.plain([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], col); this.plain([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], col);
    this.plain([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], UP, col); if (floor) this.plain([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], col);
  }
  post(x, z, y0, y1, r0, r1, n, col, cap = true) {   // an upright round post
    const P = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2; this.plain([P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1)], [Math.cos(m), 0, Math.sin(m)], col); if (cap) this.plain([P(a, r1, y1), P(b, r1, y1), [x, y1, z]], UP, col); }
  }
  geo() {
    const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.t, 2); if (this.c) A('color', this.c, 3);
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  mesh(mat, cast = false, recv = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

/* ---------- the long planes: rows of vertices, and holes ---------- */
const NEAR = 40, FAR = -860, BASE = (() => { const a = []; for (let z = NEAR; z > -360; z -= 8) a.push(z); for (let z = -360; z > FAR; z -= 50) a.push(z); a.push(FAR); return a; })(), MAXR = BASE.length + 14;
const V = z => .5 - (z + 410) / 900;   // the planes' v (main.js groundPlane)
let WHOLE = null, holed = false;
const RUN = [];                        // {g, prof}: a profile across the way ([x, y, u] points) carried along the rows
function runGeo(prof) {
  const n = prof.length - 1, g = new THREE.BufferGeometry(), N = MAXR * n * 4, p = new Float32Array(N * 3), no = new Float32Array(N * 3), t = new Float32Array(N * 2), ix = [];
  for (let r = 0; r < MAXR; r++) for (let s = 0; s < n; s++) {
    const k = (r * n + s) * 4, [x0, y0, u0] = prof[s], [x1, y1, u1] = prof[s + 1], l = Math.hypot(x1 - x0, y1 - y0);
    [[x0, y0, u0], [x1, y1, u1], [x1, y1, u1], [x0, y0, u0]].forEach(([x, y, u], c) => { p[(k + c) * 3] = x; p[(k + c) * 3 + 1] = y; no[(k + c) * 3] = -(y1 - y0) / l; no[(k + c) * 3 + 1] = (x1 - x0) / l; t[(k + c) * 2] = u; });
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setIndex(ix);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -410), 460); g.userData = { n, shared: 1 }; return g;
}
function setRows(g, gaps) {
  const n = g.userData.n, p = g.attributes.position.array, t = g.attributes.uv.array; let r = 0;
  const put = (a, b) => { if (a - b < .001 || r >= MAXR) return; for (let s = 0; s < n; s++) { const k = (r * n + s) * 4; p[k * 3 + 2] = p[k * 3 + 5] = a; p[k * 3 + 8] = p[k * 3 + 11] = b; t[k * 2 + 1] = t[k * 2 + 3] = V(a); t[k * 2 + 5] = t[k * 2 + 7] = V(b); } r++; };
  for (let i = 0; i < BASE.length - 1; i++) { let a = BASE[i]; const b = BASE[i + 1]; for (const [ga, gb] of gaps) { if (gb >= a || ga <= b) continue; put(a, Math.max(b, Math.min(a, ga))); a = Math.min(a, Math.max(b, gb)); } put(a, b); }
  g.setDrawRange(0, r * n * 6); g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
}
const PLANE = [[-.5, 0, 0], [.5, 0, 1]], KERB = [[0, -.02, 0], [0, .145, .4], [.035, .18, .5], [.24, .18, 1]];

/* ---------- set up: called right after main.js buildGround, with what that put into the scene ---------- */
// o: { scene, from (index of the ground's first child), mob, asphalt (the texture set), blocks, uneven, road (its material), walk }
export function init(o) {
  O = o; const { scene, mob, uneven } = o, still = set => { const m = {}; for (const k in set) { const t = set[k].clone(); if (set[k].image) t.needsUpdate = true; else set[k].userData.clones.push(t); m[k] = t; } return m; };
  M.side = uneven(new THREE.MeshStandardMaterial({ ...still(o.asphalt), normalScale: o.road.normalScale.clone() }), 0);
  M.pave = uneven(new THREE.MeshStandardMaterial({ ...still(o.blocks), color: o.walk.color }), 1);
  const gr = granite(), gs = gr.clone(); gs.needsUpdate = true; gr.repeat.set(1, 450);
  M.kerbRun = new THREE.MeshStandardMaterial({ map: gr, roughness: .85 }); M.kerb = new THREE.MeshStandardMaterial({ map: gs, roughness: .85 });
  M.solid = new THREE.MeshStandardMaterial({ map: sheet(), vertexColors: true, roughness: .75, side: THREE.DoubleSide });
  M.paint = new THREE.MeshStandardMaterial({ map: worn(), vertexColors: true, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  M.lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  // the ground's planes: the road whole, all else with holes
  const whole = runGeo(PLANE), cut = runGeo(PLANE), kerb = runGeo(KERB); setRows(whole, []); WHOLE = whole; RUN.push(cut, kerb);
  for (const m of scene.children.slice(o.from)) {
    if (!m.isMesh) continue; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, w = b.max.x - b.min.x, x = m.position.x; m.geometry.dispose(); m.position.z = 0;
    if (w < .3) { m.geometry = kerb; m.material = M.kerbRun; m.position.set(x > 0 ? XR : XL, 0, 0); m.scale.x = x > 0 ? 1 : -1; }   // the kerb: its face to the road
    else { m.geometry = m.material === o.road ? whole : cut; m.scale.x = w; }
  }
  // what is made of steel in the road is dull: it lay there like bright blue mirrors
  for (const [m, c] of [[CITY.C.manhole, 0xb9b4ac], [CITY.C.grate, 0x9a958c]]) { m.metalness = 0; m.roughness = .82; m.color.set(c); }
  W = new THREE.Group(); scene.add(W);
  for (const m of [CITY.C.manhole, CITY.C.grate, CITY.C.diamond, CITY.C.arrow, ...CITY.C.patches]) { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), d = new THREE.InstancedMesh(g, m, 64); g.userData.shared = 1; d.receiveShadow = true; d.renderOrder = 1; d.count = 0; d.visible = false; W.add(d); DECAL.set(m, { m: d, n: 0 }); }
}

/* ---------- every frame ---------- */
export function frame(dist) {
  if (!O || !on()) return;
  const lap = CO.LOOP, holes = roomHoles(dist, 60, 880), gaps = [...holes]; if (holes.length || holed) { setRows(WHOLE, holes.sort((a, b) => b[0] - a[0])); holed = holes.length > 0; }   // no road where a room is
  for (let k = Math.floor((dist - 60) / lap); k <= Math.floor((dist + 880) / lap); k++) for (const j of crossings()) { const z = dist - j.d - k * lap; if (z > FAR - GAP && z < NEAR + GAP) gaps.push([z + GAP - .03, z - GAP + .03]); }   // (3 cm over the piece's edge: no light through the joint)
  gaps.sort((a, b) => b[0] - a[0]); for (const g of RUN) setRows(g, gaps);
  M.kerbRun.map.offset.y = dist * .5 % 1;
  // what stands still wears the same wet look as what scrolls
  M.side.color.copy(O.road.color); M.side.roughness = O.road.roughness; M.side.envMapIntensity = O.road.envMapIntensity; M.pave.roughness = O.walk.roughness;
  if (W) W.position.z = dist - anchor;
  decals();
}

/* ---------- manholes, gratings, patches and lane marks: each was a draw of its own; now one a kind ---------- */
const DECAL = new Map(), dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), dv = new THREE.Vector3(), ds = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
const LIE = [];
function decals() {
  let n = 0; for (const o of LIE) if (o.parent) LIE[n++] = o; LIE.length = n;
  for (const d of DECAL.values()) d.n = 0;
  for (const o of LIE) {
    const d = DECAL.get(o.material); dv.copy(o.position); dv.z -= W.position.z;
    if (d.n < 64) d.m.setMatrixAt(d.n++, dm.compose(dv, dq.setFromAxisAngle(Y1, o.rotation.y), ds.set(o.userData.w, 1, o.userData.l)));
  }
  for (const d of DECAL.values()) { d.m.count = d.n; d.m.visible = d.n > 0; if (d.n) { d.m.instanceMatrix.needsUpdate = true; d.m.computeBoundingSphere(); } }
}

/* ---------- keeping the junctions free ---------- */
// everything main.js puts into the street passes here (place): what would stand in a side street is not drawn; its collider stays, so that the
// ride is what it was (nothing of it can be reached from the road; ghost: whoever goes on foot walks through)
export function keepOut(o, d) {
  if (!O || !on()) return; const u = o.userData;
  if (o.isMesh && DECAL.has(o.material)) { const p = o.geometry.parameters; if (p) { const k = o.material === CITY.C.manhole ? .76 : 1; u.w = p.width * k; u.l = p.height * k; o.visible = false; if (!junctionAt(d, o.material === CITY.C.manhole || CITY.C.patches.includes(o.material) ? 0 : 19)) LIE.push(o); } return; }
  if (u.road || u.real != null) return;
  const x = o.position.x, s = x > 4.4 ? 1 : x < -13.4 ? -1 : 0; if (!s) return;
  const out = s > 0 ? x - XR : XL - x, r = u.prop ? u.prop.r : u.tree || u.lamp ? .4 : 4.2, j = junctionAt(d, u.lamp ? 27 : (out < 4 ? GAP + .5 : out < 6.8 ? 12.6 : 10.8) + r); if (!j || out > (s > 0 ? j.j.r : j.j.l)) return;
  u.tree = u.lamp = u.prop = undefined; o.visible = false; u.ghost = 1;
}
// the plants of the verge (CITY.flora) of the stretch that begins at d0: none in the side street or on its pavements
export function tidy(F, d0) {
  const j = O && on() && junctionAt(d0 + 8, 30); if (!j) return F;
  const free = (x, z) => { const w = Math.abs(d0 - z - (d0 + 8 - j.off)), a = x > 0 ? x - XR : XL - x; return w > (a < 6.6 ? 15.6 : 10.6) || a > 90; };
  return { ...F, tuft: (x, y, z, ...a) => { if (free(x, z)) F.tuft(x, y, z, ...a); }, shrub: (x, z, ...a) => { if (free(x, z)) F.shrub(x, z, ...a); }, litter: (x, y, z, ...a) => { if (free(x, z)) F.litter(x, y, z, ...a); } };
}
// a real building (main.js REAL) that stands well inside a side street is left out: the street is wider here than on the map
export function hits(r) {
  const j = junctionAt(r.d, r.half + 12); if (!j) return false;
  const b = r.b, P = [], c = Math.cos(r.rot), sn = Math.sin(r.rot);
  if (b.length === 7) for (const [a, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * b[5] / 2, lz = z * b[6] / 2; P.push([r.x + lx * c + lz * sn, r.d - (-lx * sn + lz * c)]); }
  else for (let k = 0; k < b[5].length; k += 2) P.push([r.x + b[5][k], r.d - b[5][k + 1]]);
  const inside = (x, d) => { let q = false; for (let i = 0, m = P.length - 1; i < P.length; m = i++) if ((P[i][1] > d) !== (P[m][1] > d) && x < (P[m][0] - P[i][0]) * (d - P[i][1]) / (P[m][1] - P[i][1]) + P[i][0]) q = !q; return q; };
  let n = 0; const J = r.d - j.off, e = r.side > 0 ? XR + j.j.r : -XL + j.j.l; for (let w = -8; w <= 8; w += 1) for (let a = 5; a < e; a += 1) if (inside(r.side * a, J + w)) n++;
  return n > 14;
}
// near a junction there is no other crossing; a bus stop (half: how long it is, by half) moves clear of it; how high whoever walks along the pavement stands: they step down into the side street
export const noCrossing = d => O && on() && !!junctionAt(d, 44);
export function free(d, half) { const j = O && on() && junctionAt(d, GAP + half); return j ? d - j.off + (j.off < 0 ? -1 : 1) * (GAP + half) : d; }
export function walkY(x, d) {
  const j = junctionAt(d, 14); if (!j) return null;
  const a = x > 0 ? x - XR : XL - x, w = Math.abs(j.off); if (a < 0) return 0;
  const e = a < R ? HS + R - Math.sqrt(R * R - (R - a) * (R - a)) : HS;   // where the kerb runs there
  return Math.max(0, Math.min(1, (w - e - .1) / 1.2)) * TOP;
}

/* ---------- a junction ---------- */
const Y0 = .03, sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// the kerb's way round a corner, from the main road into the side street: points {u, w, nu, nw, h, l} (u: out from the kerb's face, w: from the
// middle of the side street; n: toward the pavement; h: the kerb's height, let down where people cross; l: metres along)
function corner(len) {
  const P = [], add = (u, w, nu, nw, h) => { const p = P[P.length - 1]; P.push({ u, w, nu, nw, h, l: p ? p.l + Math.hypot(u - p.u, w - p.w) : 0 }); }, hi = k => Y0 + (TOP - Y0) * sm(k);
  for (const w of [16, 15.75, 15.5, 15.2, 14, 13, 12.6, 12.3]) add(0, w, 1, 0, hi(w > 14 ? (w - 15.2) / .7 : (12.8 - w) / .8));
  for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2, u = R - R * Math.cos(a); add(u, HS + R - R * Math.sin(a), Math.cos(a), Math.sin(a), hi(a < .5 ? 1 : 1 - (a - .55) / .22)); }
  for (const u of [5.4, 5.8, 6.2]) add(u, HS, 0, 1, hi((u - 5.1) / 1)); for (let u = 14; u < len; u += 12) add(u, HS, 0, 1, TOP); add(len, HS, 0, 1, TOP); return P;
}
function junction(j) {
  const D = j.d, g = new THREE.Group(), A = new Geo(), B = new Geo(), K = new Geo(), L = new Geo(), S = new Geo(1), T = new Geo(1), Q = new Geo(1);
  const fa = (x, z) => [(x + 13.5) / ASPH, (D - z + PHASE) / ASPH], wear = (x, z) => [x / 2, z / 2], W0 = [.8, .8, .78], YE = [.78, .5, .07];
  const line = (x0, x1, z0, z1, col = W0) => T.flat([[x0, .017, z0], [x1, .017, z0], [x1, .017, z1], [x0, .017, z1]], wear, col);
  for (const s of [1, -1]) {
    const X = u => s > 0 ? XR + u : XL - u, len = s > 0 ? j.r : j.l, ub = BACK[s], fp = (x, z) => [(x - (s > 0 ? 4.62 : -20)) / PAVE, (D - z + PHASE) / PAVE];
    // the side street's asphalt, a little of it under the main road's edge
    const ya = u => -.004 * (R - u) / (R + .3); A.flat([[X(-.3), -.004, -HS], [X(R), 0, -HS], [X(R), 0, HS], [X(-.3), -.004, HS]], fa); for (let u = R; u < len; u += 13) { const v = Math.min(len, u + 13); A.flat([[X(u), 0, -HS], [X(v), 0, -HS], [X(v), 0, HS], [X(u), 0, HS]], fa); }
    for (const q of [1, -1]) {
      const C = corner(len), pt = (c, o, y) => [X(c.u + c.nu * o), y, q * (c.w + c.nw * o)];
      // between the rounded kerb and the two streets
      for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1]; if (a.u < R && a.w <= HS + R) A.flat([[X(-.3), -.004, q * a.w], [X(a.u), ya(a.u), q * a.w], [X(b.u), ya(b.u), q * b.w], [X(-.3), -.004, q * b.w]], fa); }
      A.flat([[X(-.3), -.004, q * HS], [X(-.3), -.004, q * 16], [X(0), ya(0), q * 16], [X(0), ya(0), q * 12]], fa);
      // kerb, the pavement falling to it, the pavement
      for (let i = 0; i < C.length - 1; i++) {
        const a = C[i], b = C[i + 1], N = [-s * a.nu, 0, -q * a.nw], ha = a.h + .02, hb = b.h + .02;
        K.poly([pt(a, 0, -.02), pt(b, 0, -.02), pt(b, 0, hb), pt(a, 0, ha)], N, [[.02, a.l / 2], [.02, b.l / 2], [.45, b.l / 2], [.45, a.l / 2]]);
        K.poly([pt(a, 0, ha), pt(b, 0, hb), pt(b, .22, hb), pt(a, .22, ha)], UP, [[.5, a.l / 2], [.5, b.l / 2], [1, b.l / 2], [1, a.l / 2]]);
        if (a.u < 6.1) B.flat([pt(a, .22, a.h), pt(b, .22, b.h), pt(b, 1.4, TOP), pt(a, 1.4, TOP)], fp); else B.flat([pt(a, .22, TOP), pt(b, .22, TOP), pt(b, 3.2, TOP), pt(a, 3.2, TOP)], fp);
        const c = [X(ub), TOP, q * 16]; if (a.u < R) B.flat([pt(a, 1.4, TOP), pt(b, 1.4, TOP), c], fp);
      }
      B.flat([[X(5), TOP, q * 8.4], [X(ub), TOP, q * 8.4], [X(ub), TOP, q * 16]], fp);
      // its back edge, the lawn behind
      K.poly([[X(ub), 0, q * 16], [X(ub), 0, q * 10.2], [X(ub), TOP + .02, q * 10.2], [X(ub), TOP + .02, q * 16]], [s, 0, 0], [[0, 0], [0, 3], [.4, 3], [.4, 0]]); K.poly([[X(ub), 0, q * 10.2], [X(len), 0, q * 10.2], [X(len), TOP + .02, q * 10.2], [X(ub), TOP + .02, q * 10.2]], [0, 0, q], [[0, 0], [0, 30], [.4, 30], [.4, 0]]);
      K.poly([[X(ub), TOP + .02, q * 10.05], [X(len), TOP + .02, q * 10.05], [X(len), TOP + .02, q * 10.2], [X(ub), TOP + .02, q * 10.2]], UP, [[.5, 0], [.5, 30], [1, 30], [1, 0]]);
      { const e = Math.max(len, LAWN[s]), fl = (x, z) => [(x - (s > 0 ? 10.8 : -60)) / 6, (D - z + PHASE) / 6]; for (let u = ub; u < e - .1; u += 14) { const v = Math.min(e, u + 14); L.flat([[X(u), .02, q * 10.2], [X(v), .02, q * 10.2], [X(v), .02, q * 16], [X(u), .02, q * 16]], fl); } }
      // guiding tiles: dots where people wait to cross, bars leading there
      const yo = (c, o) => c.h + (TOP - c.h) * Math.min(1, Math.max(0, (o - .22) / 1.18)) + .006, tile = (a, b, o0, o1, part) => { const [u0, v0, u1, v1] = SHEET[part]; S.poly([pt(a, o0, yo(a, o0)), pt(b, o0, yo(b, o0)), pt(b, o1, yo(b, o1)), pt(a, o1, yo(a, o1))], UP, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); };
      const on1 = (w, c = C.find(p => p.u === 0 && p.w <= w)) => ({ u: 0, w, nu: 1, nw: 0, h: c.h }); for (const o of [.3, .6]) for (let w = 12.8; w < 15.1; w += 1.2) tile(on1(w), on1(w + 1.2), o, o + .3, 'dots');
      const arc = a => { const u = R - R * Math.cos(a); return { u, w: HS + R - R * Math.sin(a), nu: Math.cos(a), nw: Math.sin(a), h: Y0 }; }; for (const o of [.3, .6]) for (let i = 0; i < 3; i++) tile(arc(.8 + i * .25), arc(.8 + i * .25 + .25), o, o + .3, 'dots');
      const xb = s > 0 ? 7.15 : -17.5, ua = Math.abs(xb - X(0)), wa = HS + R - Math.sqrt(4.1 * 4.1 - (R - ua) ** 2), [bu0, bv0, bu1, bv1] = SHEET.bars;
      for (let w = 20.2; w > wa + .1; w -= 1.2) { const e = Math.max(wa, w - 1.2), y = k => k < 9.6 ? TOP - .035 * (9.6 - k) + .008 : TOP + .008;   // (out to where the street's own strip begins, a hair above it)
        S.poly([[xb - .15, y(w), q * w], [xb - .15, y(e), q * e], [xb + .15, y(e), q * e], [xb + .15, y(w), q * w]], UP, [[bu0, bv0], [bu0 + (w - e) / 1.2, bv0], [bu0 + (w - e) / 1.2, bv1], [bu0, bv1]]); }
      S.poly([[X(.9), yo(on1(14), .9), q * 14.15], [X(ua - .15), TOP + .006, q * 14.15], [X(ua - .15), TOP + .006, q * 13.85], [X(.9), yo(on1(14), .9), q * 13.85]], UP, [[bu0, bv0], [bu1, bv0], [bu1, bv1], [bu0, bv1]]);
      // bollards on the rounded corner, a post with the button for the crossing, its signal
      for (const a of [.04, .3, .56, .8, 1.04, 1.28]) { const c = arc(a), [x, , z] = pt(c, .5, 0), y = a < .5 ? TOP : TOP - .06; S.post(x, z, y, .92, .075, .07, 8, [.3, .31, .32]); S.post(x, z, .74, .82, .08, .08, 8, [.72, .52, .08], false); }
      { const x = X(1.25), z = q * 12.05, y = TOP; S.post(x, z, y, 3.1, .055, .05, 7, [.33, .34, .35]); S.box(x - .09, x + .09, 1.12, 1.4, z - .13, z + .13, [.66, .47, .07], true); S.box(x - .19, x + .19, 2.3, 3.02, z - .12, z + .12, [.04, .045, .05], true);
        for (const [y0, col] of [[2.7, [1, .06, .09]], [2.36, [.012, .03, .022]]]) for (const e of [1, -1]) Q.poly([[x - .13, y0, z + e * .125], [x + .13, y0, z + e * .125], [x + .13, y0 + .26, z + e * .125], [x - .13, y0 + .26, z + e * .125]], [0, 0, e], [[0, 0], [1, 0], [1, 1], [0, 1]], col); }
      // a parasol against the sun where people wait (at two corners), power cabinets at the back of the pavement (at the other two)
      if (s * q > 0) {
        const x = X(2.3), z = q * 13.9, n = 8, rr = 1.55, G1 = [.045, .13, .085]; S.post(x, z, TOP, 3.2, .045, .04, 8, [.42, .43, .44]); S.post(x, z, TOP, TOP + .5, .16, .16, 8, [.36, .36, .35]);
        for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, p = k => [x + Math.cos(k) * rr, 2.72, z + Math.sin(k) * rr]; S.plain([p(a), p(b), [x, 3.34, z]], [Math.cos(m) * .37, .93, Math.sin(m) * .37], i % 2 ? G1 : G1.map(v => v * .88)); const f = k => { const h = p(k); return [h[0], 2.5, h[2]]; }; S.plain([p(a), p(b), f(b), f(a)], [Math.cos(m), 0, Math.sin(m)], G1.map(v => v * 1.15)); }
      } else cabinets(S, X(ub - .5), q * 14.2, 2, s);
    }
    // the side street's paint: stop line, two yellow lines, lanes; the crossing over it
    const t = s, z0 = s > 0 ? -HS + .3 : .2; line(X(6.3), X(6.7), z0, z0 + HS - .5); for (const z of [-.16, .16]) for (let u = 6.3; u < len; u += 14) line(X(u), X(Math.min(len, u + 14)), z - .07, z + .07, YE);
    for (const z of [-3.5, 3.5]) for (let u = 6.7 + (z * t < 0 ? 0 : 1); u < len - 5; u += z * t < 0 && u < 24 ? 20 : 8) line(X(u), X(u + (z * t < 0 && u < 24 ? 14 : 3)), z - .07, z + .07);
    for (let z = -6.3; z < 6.4; z += .9) line(X(1.35), X(4.85), z - .22, z + .22);
  }
  // over the main road: two crossings, two stop lines
  for (const q of [1, -1]) for (let x = -13.05; x < 4.2; x += .9) line(x, x + .45, q * 12.2, q * 15.6);
  line(-4.1, 4.2, 17.6, 18.05); line(-13.2, -5.05, -18.05, -17.6);
  // the signals' lamps: four masts (their poles are instances, see step). Green along the main road, red across it
  for (const [x, z, a, go] of MASTS) { const c = Math.cos(a), n = Math.sin(a), at = (lx, y, lz) => [x + lx * c + lz * n, y, z - lx * n + lz * c]; REACH.forEach((l, i) => { const lit = go ? i === 0 : i === 4, col = lit ? go ? [.14, 1, .6] : [1, .165, .227] : [.008, .009, .011]; for (let k = 0; k < 10; k += 1) { const p = b => at(.232, 6.463 + Math.sin(b) * .165, l + Math.cos(b) * .165), b0 = k / 10 * 6.2832, b1 = (k + 1) / 10 * 6.2832; Q.poly([p(b0), p(b1), at(.232, 6.463, l)], [c, 0, -n], [[0, 0], [1, 0], [0, 1]], col); } }); }
  for (const [G, m, sh] of [[A, M.side], [B, M.pave], [K, M.kerb], [L, CITY.C.mound], [S, M.solid], [Q, M.lamp]]) { const e = G.mesh(m, false, m !== M.lamp); g.add(e); }
  { const m = T.mesh(M.paint); m.renderOrder = 1; g.add(m); }
  Object.assign(g.userData, { own: 1, baked: 1, reuse: 1, road: 1, span: 24 }); return g;
}
const cabinets = (S, x, z, n, s) => { for (let i = 0; i < n; i++) { const w = i ? .34 : .48, zz = z + (i ? .95 : 0), h = i ? 1.18 : 1.42, c = i ? [.2, .235, .215] : [.235, .27, .245]; S.box(x - .26, x + .26, TOP, TOP + .1, zz - w - .04, zz + w + .04, [.4, .39, .37]); S.box(x - .22, x + .22, TOP + .1, TOP + h, zz - w, zz + w, c); S.box(x - .25, x + .25, TOP + h, TOP + h + .05, zz - w - .03, zz + w + .03, c.map(v => v * .85), true); const f = x - s * .222; S.plain([[f, .3, zz - .01], [f, .3, zz + .01], [f, TOP + h - .06, zz + .01], [f, TOP + h - .06, zz - .01]], [-s, 0, 0], [.05, .06, .055]); S.plain([[f, .95, zz + .08], [f, .95, zz + .2], [f, 1.12, zz + .2], [f, 1.12, zz + .08]], [-s, 0, 0], [.7, .52, .08]); } };
// the signal masts of a junction: [x, z, turn, along the main road]. The model's mirror image reaches its arm along +z, its lamps to +x
const MASTS = [[5.6, -11.2, -Math.PI / 2, 1], [-14.6, 11.2, Math.PI / 2, 1], [-15.5, -9.8, 0, 0], [6.5, 9.8, Math.PI, 0]], REACH = [3.769, 4.375, 4.982, 5.595, 6.202];

/* ---------- the blue signs over the road ---------- */
// up, right, left: [Korean, English] of where each way leads; no: the number of the provincial road to the right (a yellow plate with blue figures). A pole on the right pavement, its arm over the lanes
const EN = { '판교역': 'Pangyo Stn', '판교역로': 'Pangyoyeok-ro', '동판교로': 'Dongpangyo-ro', '서현로': 'Seohyeon-ro', '서현': 'Seohyeon', '분당': 'Bundang', '대왕판교로': 'Daewangpangyo-ro', '판교로': 'Pangyo-ro', '분당내곡로': 'Bundangnaegok-ro', '운중천': 'Unjungcheon', '백현동': 'Baekhyeon-dong', '백현동 카페거리': 'Baekhyeon Café St', '운중천 산책로': 'Unjungcheon Trail', '판교테크노밸리': 'Pangyo Techno Valley', '삼평동': 'Sampyeong-dong', '운중동': 'Unjung-dong', '탄천': 'Tancheon', '서울': 'Seoul', '성남시청': 'Seongnam City Hall' };
// (none where a rider comes flying off a ramp: js/lines.js flight, tests/unit/lines.test.mjs)
const SIGNS = [[1010, '백현동', '동판교로', '판교역'], [1290, '백현동 카페거리', '서현', null], [1535, '백현동 카페거리', null, '운중동'], [2425, '동판교로', '서현', '판교역로', 57], [2686, '운중천', '서현', '백현동'], [3056, '운중천', '분당', null], [3326, '운중천', '서현로', '판교역', 57], [3520, '운중천', '분당', '삼평동'], [3762, '대왕판교로', '탄천', '삼평동'], [3985, '운중천 산책로', '탄천', '판교역'], [5290, '판교로', '분당', '삼평동', 57], [5580, '판교역로', '서현', '운중동'], [5910, '판교역', '삼평동', '분당내곡로', 57], [6172, '판교역', '판교로', '서울'], [6480, '판교역', '서현', '성남시청']];
function signTex(up, right, left, no) {
  const W0 = O.mob ? 512 : 1024, H0 = W0 / 2, k = W0 / 1024, font = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const t = TX.canvasTex(W0, H0, g => {
    g.scale(k, k); g.fillStyle = '#1a4fa3'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#f4f6f8'; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, 996, 484, 26); g.stroke(); g.fillStyle = '#f4f6f8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = (ko, x, y, w, s) => { g.font = `800 ${s}px ${font}`; let q = Math.min(1, w / g.measureText(ko).width); g.font = `800 ${s * q}px ${font}`; g.fillText(ko, x, y); const e = EN[ko] || ''; g.font = `600 ${s * .5}px ${font}`; q = Math.min(1, w / Math.max(1, g.measureText(e).width)); g.font = `600 ${s * .5 * q}px ${font}`; g.fillText(e, x, y + s * .82); };
    const cx = 512, sides = right || left, base = 466, yb = 330;
    if (sides) {   // the ways as a drawing: straight on, and off to the sides
      g.lineWidth = 34; g.strokeStyle = '#f4f6f8'; g.beginPath(); g.moveTo(cx, base); g.lineTo(cx, 236); g.stroke(); tri(cx, 186, 0);
      g.lineWidth = 26; if (right) { g.beginPath(); g.moveTo(cx, yb); g.lineTo(cx + 96, yb); g.stroke(); tri(cx + 142, yb, 1); } if (left) { g.beginPath(); g.moveTo(cx, yb); g.lineTo(cx - 96, yb); g.stroke(); tri(cx - 142, yb, -1); }
      word(up, cx, 76, 860, 92); if (right) word(right, 838, yb - 30, 330, 80); if (left) word(left, 186, yb - 30, 330, 80);
      if (no) shield(838, yb - 128, no);
    } else { g.lineWidth = 40; g.beginPath(); g.moveTo(150, 420); g.lineTo(150, 190); g.stroke(); tri(150, 130, 0, 1.3); word(up, 590, 200, 720, 150); }
    function tri(x, y, d, s = 1) { g.save(); g.translate(x, y); g.rotate(d * Math.PI / 2); g.beginPath(); g.moveTo(0, -30 * s); g.lineTo(44 * s, 62 * s); g.lineTo(0, 46 * s); g.lineTo(-44 * s, 62 * s); g.closePath(); g.fill(); g.restore(); }
    function shield(x, y, n) { g.save(); g.fillStyle = '#f2c21a'; g.strokeStyle = '#143f86'; g.lineWidth = 7; g.beginPath(); g.roundRect(x - 62, y - 40, 124, 80, 12); g.fill(); g.stroke(); g.fillStyle = '#143f86'; g.font = `800 60px ${font}`; g.fillText(n, x, y + 3); g.restore(); }
  });
  return t;
}
let armG = null; const SG = {};
export function sign(up, right, left, no) {
  const key = [up, right, left, no].join(); if (SG[key] && !SG[key].parent) return SG[key];
  const w = 4.3, h = 2.15, cx = 1.15, y = 5.15, g = new THREE.Group();
  if (!armG) {
    const S = new Geo(1), st = [.42, .43, .44]; S.post(5.6, 0, .16, 7.35, .15, .11, 12, st); S.box(5.35, 5.85, .16, .24, -.25, .25, st);
    for (const yy of [5.75, 6.8]) S.box(-.75, 5.55, yy - .055, yy + .055, -.055, .055, st, true); for (const xx of [-.6, 1.15, 2.9]) S.box(xx - .04, xx + .04, y + .1, y + h - .1, .055, .1, st, true);
    S.box(cx - w / 2, cx + w / 2, y, y + h, .1, .13, [.3, .31, .32], true); armG = S.geo(); armG.userData.shared = 1;
  }
  const a = new THREE.Mesh(armG, M.solid); a.castShadow = true; g.add(a);
  const t = signTex(up, right, left, no), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .04 })); m.position.set(cx, y + h / 2, .155); g.add(m);
  Object.assign(g.userData, { own: 1, baked: 1, reuse: 1, road: 1 }); return SG[key] = g;
}
// the red-brown surface of the bus bay before a shelter (which stands at the group's middle)
let bayG = null;
export function bay() {
  if (!bayG) { const T = new Geo(1), c = [.21, .055, .038], w = (x, z) => [x / 2, z / 2]; for (let z = -14; z < 8; z += 11) T.flat([[1.72, .006, z], [4.24, .006, z], [4.24, .006, z + 11], [1.72, .006, z + 11]], w, c); bayG = T.geo(); bayG.userData.shared = 1; }
  const m = new THREE.Mesh(bayG, M.bay || (M.bay = Object.assign(M.paint.clone(), { polygonOffsetFactor: -1, roughness: .85 }))); m.receiveShadow = true; m.renderOrder = 0; m.userData.road = 1; return m;
}
export function pieces() {
  const once = f => { let p = null; return () => p || (p = f()); };
  return [...JUNCTIONS.map(j => ({ d: j.d - 20, make: once(() => ({ g: junction(j), d0: j.d, extra: sideTrees(j) })) })),
    ...SIGNS.map(([d, up, right, left, no]) => ({ d, make: once(() => { return { g: sign(up, right, left, no), d0: d }; }) }))];
}
// trees along the side streets, behind their pavements, and a street light before and after the junction on either side (the street's own stand
// anywhere: those near a junction are left out): only markers (CITY.drawBatched draws them), made anew each lap
function sideTrees(j) {
  const out = []; for (const s of [1, -1]) for (const q of [1, -1]) for (let u = 14 + q * 2; u < (s > 0 ? j.r : j.l) - 4; u += 13) out.push([s > 0 ? XR + u : XL - u, q * 11.7]);
  return { *[Symbol.iterator]() { let i = 0; for (const [x, z] of out) { const t = CITY.tree(x, 1 + (i++ * 7 % 5) * .05, undefined, true, false); t.userData.road = 1; yield [t, z]; } for (const [x, z, s] of [[5.05, -17.4, -1], [5.05, 17.4, -1], [-14.05, -17.4, 1], [-14.05, 17.4, 1]]) { const l = CITY.streetLight(x, s); l.userData.road = 1; yield [l, z]; } } };
}

/* ---------- the cells: 4 m of street each, as instances ---------- */
const CELL = 4, AHEAD = 300, BEHIND = 28; let anchor = 0, cells = [], next = 0, built = false, stamp = 0, notes = [], P = {}, CARS = null, RAILS = [];
const h01 = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// where a mission's customers wait at the kerb and its buses pull in: no rail there
const POSTS = [1050, 1110, 1300, 1360, 1550, 1610, 2400, 2450, 2510, 2640, 2700, 2760, 2880, 2950, 3000, 3010, 3120, 3200, 3360, 3550, 3600, 3700, 3840, 4080, 5100, 5700];
export function reset(dist) { cells = []; next = Math.floor((dist - BEHIND) / CELL); anchor = Math.floor(dist / 512) * 512; notes = []; LIE.length = 0; stamp++; }
// what main.js puts across or beside the way: k 'x' a crossing, 'b' a bus stop
export function note(k, d) { notes.push([k, d]); }
function inst(k, geo, mat, cap, o = {}) { geo.userData.shared = 1; const m = new THREE.InstancedMesh(geo, mat, cap); m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; m.count = 0; m.visible = false; m.name = 'road ' + k; if (o.order) m.renderOrder = o.order; if (o.depth) m.customDepthMaterial = o.depth; W.add(m); P[k] = { m, n: 0 }; return m; }
function build() {
  built = true; RAILS = layout(CO, JUNCTIONS).filter(f => f.k === 'rail' && f.made && f.kind === 'guard');
  { // the median: two kerbs and the earth between, low shrubs in it
    const S = new Geo(1), g = [.33, .325, .31], e = [.055, .043, .03], x0 = -4.96, x1 = -4.24; for (const [a, b] of [[x0, x0 + .13], [x1 - .13, x1]]) S.box(a, b, 0, .15, -2, 2, g); S.box(x0 + .13, x1 - .13, 0, .12, -2, 2, e);
    for (const x of [-4.99 - .07, -4.21 + .07]) S.plain([[x - .05, .017, -2], [x + .05, .017, -2], [x + .05, .017, 2], [x - .05, .017, 2]], UP, [.72, .46, .06]);
    inst('med', S.geo(), M.solid, 100);
    const pile = (n, sx, sy, keep) => { const p = [], no = [], t = [], c = [], ix = []; for (let i = 0; i < n; i++) { const src = CITY.crown(3 + i % 3), a = src.attributes, r = i * 2.4, z = -2 + 4 * (i + .5) / n, co = Math.cos(r), si = Math.sin(r), base = p.length / 3, q = src.index, vk = 1 / keep | 0; a.position.count; const map = new Map();
        for (let f = 0; f < q.count; f += 6) { if (f / 6 % vk) continue; for (let m = 0; m < 6; m++) { const v = q.getX(f + m); if (!map.has(v)) { map.set(v, p.length / 3); const x = a.position.getX(v), y = a.position.getY(v), w = a.position.getZ(v); p.push(-4.6 + (x * co + w * si) * sx, .1 + Math.max(.02, (y + 1.5) * sy), z + (-x * si + w * co) * (4 / n) * .27); no.push(a.normal.getX(v) * co + a.normal.getZ(v) * si, a.normal.getY(v), -a.normal.getX(v) * si + a.normal.getZ(v) * co); t.push(a.uv.getX(v), a.uv.getY(v)); c.push(a.color.getX(v), a.color.getY(v), a.color.getZ(v)); } ix.push(map.get(v)); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
    inst('bushN', pile(5, .165, .2, 1), CITY.C.hedge, 40); inst('bushF', pile(2, .18, .2, .5), CITY.C.hedge, 90);
  }
  { // a low dark rail: posts, two bars, thin uprights
    const c = [.048, .038, .033]; for (const k of ['rail', 'railF']) { const S = new Geo(1); for (const z of [-2, 0]) S.box(-.035, .035, 0, .84, z - .035, z + .035, c); for (const y of [.2, .74]) S.box(-.02, .02, y, y + .05, -2, 2, c); if (k === 'rail') for (let z = -1.75; z < 2; z += .25) if (z !== 0) S.box(-.009, .009, .22, .76, z - .009, z + .009, c);
      inst(k, S.geo(), M.solid, k === 'rail' ? 90 : 200); }
  }
  { const S = new Geo(1), b = SHEET.bars; for (let z = -2; z < 1.9; z += 1.3334) S.poly([[-.15, 0, z], [-.15, 0, z + 1.3334], [.15, 0, z + 1.3334], [.15, 0, z]], UP, [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]); inst('guide', S.geo(), M.solid, 180); }
  { const S = new Geo(1); cabinets(S, 0, 0, 2, 1); inst('cab', S.geo(), M.solid, 16); }
  { const s = CITY.PROPS.signal; if (s) { const g = (O.mob ? lighter(s.geo, .4, .008) : s.geo).clone(); g.scale(1, 1, -1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeBoundingSphere(); inst('mast', g, s.mat, 12, { cast: 1 }); }
    const S = new Geo(1), c = [.4, .41, .42]; S.post(0, 0, 0, 7, .14, .1, 7, c); S.box(-.05, .05, 6.55, 6.65, 0, 6.6, c, true); S.box(-.16, .2, 6.2, 6.72, 3.4, 6.5, [.03, .032, .035], true); inst('mastF', S.geo(), M.solid, 16); }
  cars();
}
// the cars that wait in the side streets and stand along them: each model with one paint is one mesh (body and wheels), its near and its far form
const SHAPES = []; const LOOKS = [['evsedan', 'white'], ['evsuv', 'grey'], ['citycar', 'silver'], ['bigsuv', 'black'], ['truck', 'white']];
function cars() {
  CARS = [];
  { const t = TX.canvasTex(64, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.max(0, 1 - Math.pow(Math.abs(x / w - .5) * 2, 5)) * Math.max(0, 1 - Math.pow(Math.abs(y / h - .5) * 2, 9)); im.data[(y * w + x) * 4 + 3] = 225 * a; } g.putImageData(im, 0, 0); });
    inst('under', new THREE.PlaneGeometry(2.25, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 140, { recv: false, order: 2 }); }
  LOOKS.forEach(([model, coat], k) => {
    const c = ACT.car({ model, coat }); c.updateMatrixWorld(true); const body = c.children[0]; if (!body || !body.isMesh || !body.geometry.index) return;
    const p = [], n = [], t = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
    c.traverse(m => { if (!m.isMesh || m.material !== body.material) return; const a = m.geometry.attributes, b = p.length / 3; nm.getNormalMatrix(m.matrixWorld); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); t.push(a.uv.getX(i), a.uv.getY(i)); } for (let i = 0; i < m.geometry.index.count; i++) ix.push(m.geometry.index.getX(i) + b); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix);
    const pair = tinted(g, body.material, O.mob ? [[.24, .012], [.08, .05]] : [[.5, .006], [.13, .05]]), mat = pair ? farMat(body.material) : body.material;
    const N = pair ? pair[0] : lighter(g, O.mob ? .22 : .5, O.mob ? .012 : .006), F = pair ? pair[1] : lighter(g, O.mob ? .07 : .12, .05), won = N !== g;
    SHAPES.push({ N, F, mat, len: c.userData.len });
    CARS.push({ len: c.userData.len }); inst('carN' + k, won ? N : thin(p, n, t, ix, O.mob ? .09 : .035, O.mob ? 7 : 20), mat, 12, { cast: 1 }); inst('carF' + k, won ? F : thin(p, n, t, ix, .26, 0), mat, 60);
  });
  { // a car far off in a parking lot: 1 m long (each is drawn as long as its model), its paint the instance's colour. Forty of these cost what one of the far cars above does
    const S = new Geo(1), W1 = [1, 1, 1], dark = [.03, .035, .042], hull = (y0, y1, a, b, w0, w1, c0, c1, col, top) => { const A = [[-w0, y0, a], [w0, y0, a], [w0, y0, b], [-w0, y0, b]], B = [[-w1, y1, c0], [w1, y1, c0], [w1, y1, c1], [-w1, y1, c1]]; for (const [i, j, n] of [[0, 1, [0, .3, -.95]], [1, 2, [.97, .25, 0]], [2, 3, [0, .3, .95]], [3, 0, [-.97, .25, 0]]]) S.plain([A[i], A[j], B[j], B[i]], n, col); if (top) S.plain(B, UP, top); };
    hull(.24, .8, -.5, .5, .9, .86, -.49, .49, W1, W1); hull(.8, 1.44, -.4, .27, .82, .62, -.29, .1, dark, W1);
    for (const x of [-.905, .905]) for (const z of [-.31, .31]) S.plain([[x, .02, z - .07], [x, .02, z + .07], [x, .62, z + .05], [x, .62, z - .05]], [Math.sign(x), 0, 0], dark);
    for (const x of [-.62, .62]) { S.plain([[x - .2, .6, -.503], [x + .2, .6, -.503], [x + .2, .74, -.5], [x - .2, .74, -.5]], [0, 0, -1], [.5, .04, .03]); }
    const m = inst('lot', S.geo(), Object.assign(M.solid.clone(), { roughness: .42 }), 200); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600).fill(1), 3); }
}
const PAINT = [[.62, .63, .63], [.62, .63, .63], [.035, .036, .04], [.035, .036, .04], [.2, .21, .22], [.4, .41, .42], [.05, .08, .17], [.3, .27, .22], [.24, .03, .035]];
function lotCar(x, d, t, len, k) { const p = P.lot; if (!p || p.n >= 200) return; const c = PAINT[Math.floor(h01(k) * PAINT.length)]; p.m.instanceColor.setXYZ(p.n, c[0], c[1], c[2]); p.m.instanceColor.needsUpdate = true; add('lot', x, .09, d, t, 1, len); }
// a lighter copy of a mesh: the points within one small cube (and facing one way) become one, triangles that close up fall away
function thin(p, n, t, ix, q, uq) {
  const key = new Map(), to = new Uint32Array(p.length / 3), P = [], N = [], T = [], I = [], side = (x, h) => x > h ? 1 : x < -h ? -1 : 0, h = uq ? .5 : .75;
  for (let i = 0; i < to.length; i++) { const a = i * 3, k = Math.round(p[a] / q) + ',' + Math.round(p[a + 1] / q) + ',' + Math.round(p[a + 2] / q) + ',' + side(n[a], h) + side(n[a + 1], h) + side(n[a + 2], h) + ',' + (uq ? Math.floor(t[i * 2] * uq) + ',' + Math.floor(t[i * 2 + 1] * uq) : ''); let j = key.get(k); if (j === undefined) { j = P.length / 3; key.set(k, j); P.push(p[a], p[a + 1], p[a + 2]); N.push(n[a], n[a + 1], n[a + 2]); T.push(t[i * 2], t[i * 2 + 1]); } to[i] = j; }
  for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
// the cars of a junction: [look, x, z, turn]
function carsAt(j, i) {
  const r = TX.rng(i * 97 + 13), out = []; for (let k = 0; k < 4; k++) r();
  const row = (s, z, u, n, yaw, len, gap) => { for (let k = 0; k < n; k++) { const c = Math.floor(r() * CARS.length), L = CARS[c].len; if (u + L > len - 2) return; out.push([c, s > 0 ? XR + u + L / 2 : XL - u - L / 2, z + (r() - .5) * .2, yaw]); u += L + gap + r() * gap; } };
  row(1, -1.75, 7.3 + r(), 1 + (r() < .6), Math.PI / 2, j.r, 1.4); row(1, -5.2, 7.5 + r() * 2, 1 + (r() < .4), Math.PI / 2, j.r, 1.6); row(-1, 1.75, 7.4 + r() * 2, 1 + (r() < .5), -Math.PI / 2, j.l, 1.5); if (r() < .6) row(-1, 5.2, 7.5 + r(), 1, -Math.PI / 2, j.l, 1.5);
  if (j.r > 60) row(1, 5.75, 34 + r() * 6, 2 + Math.floor(r() * 2), -Math.PI / 2, j.r, 1); if (j.l > 60) row(-1, -5.75, 32 + r() * 6, 2, Math.PI / 2, j.l, 1);
  return out;
}
// what a stretch of 4 m carries, m: its middle (metres along). bits: 1 median, 2 a rail on it, 4 rail at the right kerb, 8 at the left, 16 / 32 guiding strip right / left, 64 cabinets, 128 a tree on the median
// parked cars beside the way (js/backrow.js): [{ d, cars: [[look, x, d, turn]] }], drawn far among the cars of the side streets
let PARKED = []; export const lots = l => { PARKED = l; };
const nearTo = (list, d, r) => { for (const v of list) if (Math.abs(v - d) < r) return true; return false; };
function carry(m, i, dyn, dist) {
  const w = CO.wrap(m), road = d => { const s = CO.segAt(d); return s.kind === 'road' && !s.bR && !s.bL; }; let b = 0; if (!road(m) || CO.inPlaza(m, 40)) return 0;
  const J = junctionAt(m, GAP + 2.1); if (!J) b |= 48; const stop = notes.some(n => n[0] === 'b' && Math.abs(n[1] - m) < 5.2); if (stop) b &= ~16;
  if (!road(m - 26) || !road(m + 26)) return b;
  const across = J || junctionAt(m, 21) || notes.some(n => n[0] === 'x' && Math.abs(n[1] - m) < 6.6) || dyn.some(o => !o.dead && !o.path && (o.t === 'ped' || o.t === 'gorani') && Math.abs(dist - o.g.position.z - m) < 4.6);
  if (across) return b;
  let railL = false, railR = false; for (const f of RAILS) if (w > f.d - 5 && w < f.d + f.len + 5) f.off < 0 ? railL = true : railR = true;
  if (!railL) { b |= 1; const q = Math.floor(w / 52); if (h01(q) < .36) b |= 2; if (i % 2 === 0) b |= 128; }
  const sec = Math.floor(w / 36); if (!railR && h01(sec + 400) < .5 && !nearTo(POSTS, w, 14) && !notes.some(n => n[0] === 'b' && Math.abs(n[1] - m) < 11)) b |= 4; if (h01(sec + 900) < .55) b |= 8;
  if (h01(i * 3 + 77) < .045) b |= 64; return b;
}
const im = new THREE.Matrix4(), iq = new THREE.Quaternion(), iv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), it = new THREE.Vector3();
function add(k, x, y, d, ry = 0, sx = 1, sz = 1) { const p = P[k]; if (!p || p.n >= p.m.instanceMatrix.count) return; p.m.setMatrixAt(p.n++, im.compose(iv.set(x, y, anchor - d), iq.setFromAxisAngle(Y1, ry), it.set(sx, 1, sz))); }
// as the ride goes on (main.js fillScenery, seedWorld): the cells up to 300 m ahead are settled, once; the instances are laid out anew when one comes or goes
let seen = -1;
export function step(dist, dyn, place) {
  if (!O || !on()) return; if (!built) build();
  let fresh = false; while (next * CELL < dist + AHEAD) { const m = next * CELL + 2, b = carry(m, next, dyn, dist); cells.push([next, b]); if (b & 128) { const t = CITY.tree(-4.6, 1, (next % 3 + 3) % 3, false, false), u = t.userData.tree; u.sc = .5 + h01(next) * .08; u.sy = .54 + h01(next + 5) * .08; u.lm = 0; t.userData.road = 1; place(t, dist - m); } next++; fresh = true; }
  while (cells.length && (cells[0][0] + 1) * CELL < dist - BEHIND) { cells.shift(); fresh = true; }
  if (dist - anchor > 1024) { anchor += 1024; fresh = true; }
  const st = stamp * 1e6 + Math.floor(dist / 6); if (!fresh && st === seen) return; seen = st;
  while (notes.length && notes[0][1] < dist - 90) notes.shift();
  for (const k in P) P[k].n = 0;
  const near = O.mob ? 40 : 84;
  for (const [i, b] of cells) {
    const d = i * CELL + 2, a = d - dist; if (!b) continue;
    if (b & 1) { add('med', 0, 0, d); add(a < near ? 'bushN' : 'bushF', 0, 0, d, 0, 1, 1); } const rl = a < near + 16 ? 'rail' : 'railF'; if (b & 2) add(rl, -4.6, .12, d); if (b & 4) add(rl, 4.86, TOP - .02, d); if (b & 8) add(rl, -13.86, TOP - .02, d);
    if (b & 16) add('guide', 7.15, TOP + .006, d); if (b & 32) add('guide', -17.5, TOP + .006, d); if (b & 64) add('cab', 10.3, 0, d);
  }
  const lap = CO.LOOP; for (let k = Math.floor((dist - 60) / lap); k <= Math.floor((dist + 420) / lap); k++) JUNCTIONS.forEach((j, i) => {
    const d = j.d + k * lap, a = d - dist; if (a < -50 || a > 330 || CO.roomAt(j.d)) return;
    for (const [x, z, t] of MASTS) add(P.mast && a < (O.mob ? 75 : 130) ? 'mast' : 'mastF', x, TOP, d - z, t);
    for (const [c, x, z, t] of j.cars || (j.cars = carsAt(j, i))) { if (a > 150 && Math.abs(x) > 34 || x < 0 && z > 0 && OUT.has(j.d)) continue; add('under', x, .025, d - z, t, 1, CARS[c].len + .35); add((a < (O.mob ? 60 : 90) && Math.abs(x) < 45 ? 'carN' : 'carF') + c, x, 0, d - z, t); }
  });
  for (let k = Math.floor((dist - 60) / lap); k <= Math.floor((dist + 420) / lap); k++) for (const l of PARKED) { const a = l.d + k * lap - dist; if (!CO.roomAt(l.d, 12) && a > -40 && a < (O.mob ? 150 : 210)) if (CARS.length) for (const [q, x, d, t] of l.cars) { const c = q % CARS.length; const e = d + k * lap; add('under', x, .1, e, t, 1, CARS[c].len + .35); if (Math.hypot(x, e - dist) > (O.mob ? 44 : 120)) lotCar(x, e, t, CARS[c].len, d * 3 + x); else add('carF' + c, x, .09, e, t); } }
  for (const k in P) { const p = P[k]; p.m.count = p.n; p.m.visible = p.n > 0; if (p.n) { p.m.instanceMatrix.needsUpdate = true; p.m.computeBoundingSphere(); } }
}

/* ---------- the other carriageway ----------
   A steady stream of cars across the median, three lanes of it: the light cars of the side streets again, one draw a model, moved here every
   frame. Each lane keeps one speed, so nobody runs into anybody; the few cars that main.js itself puts there keep to it (flowV) and take a
   gap (flowTake). A stretch ends at a real side street: the cars turn off into it, and at its far end they come out of one. */
const FL = [-6, -9, -12], FV = [15.5, 14, 12.6], FS = 23, FARC = 8, AT = 3 + FARC, LAP = () => CO.LOOP;
const STRETCH = [[7478, 7788 + 470], [1140, 1645], [2568, 4103], [5064, 6794]], OUT = new Set([1645, 4103]);
let ft = 0, FP = null; const TAKEN = new Set(), FX = {};
export const flowV = l => FV[Math.max(0, FL.indexOf(l))];
const slotOf = (q, d) => Math.round((d + FV[q] * ft) / FS), jit = (q, k) => (h01(k * 3 + q * 101) - .5) * 9;
export function flowTake(l, d) { const q = FL.indexOf(l); if (q < 0) return; const k = slotOf(q, d); for (let i = -1; i <= 1; i++) if (Math.abs((k + i) * FS + jit(q, k + i) - FV[q] * ft - d) < 12) TAKEN.add(q + ':' + (k + i)); if (TAKEN.size > 60) for (const x of TAKEN) { TAKEN.delete(x); if (TAKEN.size < 40) break; } }
function flowBuild() {
  FP = []; const mk = (geo, mat, cap, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = !!o.recv; m.count = 0; m.visible = false; m.name = 'flow'; if (o.order) m.renderOrder = o.order; O.scene.add(m); return { m, n: 0 }; };
  for (const s of SHAPES) FP.push({ N: mk(s.N, s.mat, 12, { recv: 1 }), F: mk(s.F, s.mat, 30, { recv: 1 }), len: s.len });
  FX.shade = mk(P.under.m.geometry, P.under.m.material, 60, { order: 2 });
  const g = new THREE.PlaneGeometry(1, 1), one = [-.68, .68].map(x => g.clone().translate(x / 1.5, 0, 0)), lamp = one[0], P2 = [...one[0].attributes.position.array, ...one[1].attributes.position.array], U2 = [...g.attributes.uv.array, ...g.attributes.uv.array];
  const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); G2.setIndex([...g.index.array, ...[...g.index.array].map(i => i + 4)]); lamp.dispose(); G2.userData.shared = 1;
  const m = new THREE.MeshBasicMaterial({ map: CITY.C.glowTex, color: 0xfff0d2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); CITY.night.glows.push(m); FX.lamp = mk(G2, m, 60);
}
const fput = (p, x, y, z, ry, sx = 1, sy = 1, sz = 1) => { if (p.n >= p.m.instanceMatrix.count) return; p.m.setMatrixAt(p.n++, im.compose(iv.set(x, y, z), iq.setFromAxisAngle(Y1, ry), it.set(sx, sy, sz))); };
// how far along its stretch a place is, and the stretch's length (null between stretches)
// (where a room stands the stream turns off before it, and comes out of the street behind it)
let ROOMED = null;   // o below: a stretch may run on over the end of the lap, where the first room is
const stretches = () => { if (!CO.roomsOn()) return STRETCH; if (!ROOMED) { ROOMED = STRETCH; for (const q of ROOMS) for (const o of [0, LAP()]) ROOMED = ROOMED.flatMap(([a, b]) => q.d1 + o <= a || q.d0 + o >= b ? [[a, b]] : [[a, q.d0 + o + 6], [q.d1 + o - 6, b]].filter(([x, y]) => y - x > 60 && !noCars((x + 6) % LAP(), true))); } return ROOMED; };
function stretchAt(d) { const w = CO.wrap(d); for (const [a, b] of stretches()) { const r = ((w - a + 60) % LAP() + LAP()) % LAP() - 60; if (r < b - a + 60) return [r, b - a]; } return null; }
export function flow(dist, dt, busy, shade) {
  if (!O || !on()) { if (FP) for (const p of [...FP.flatMap(f => [f.N, f.F]), FX.shade, FX.lamp]) { p.n = p.m.count = 0; p.m.visible = false; } return; }   // off the loop (the river zone): the last picture's cars must not ride along on the lawn
  if (!built || !SHAPES.length) return; if (!FP) flowBuild(); ft += dt; const list = [...FP.flatMap(f => [f.N, f.F]), FX.shade, FX.lamp]; for (const p of list) p.n = 0;
  const far = O.mob ? 190 : 300, near = O.mob ? 42 : 80;
  if (!busy) for (let q = 0; q < 3; q++) { const V = FV[q]; for (let k = Math.floor((dist - 24 + V * ft) / FS); ; k++) {
    let d = k * FS + jit(q, k) - V * ft; if (d > dist + far) break; if (h01(k * 7 + q * 57 + 3) > .66 || TAKEN.has(q + ':' + k)) continue; const e = stretchAt(d); if (!e) continue;
    const [r, L] = e, low = AT - r, high = r - (L - AT); let x = FL[q], yaw = Math.PI, a = 0, rest = 0;
    if (low > 0) { const l = intoBend(low); a = Math.min(Math.PI / 2, l / FARC); rest = Math.max(0, l - FARC * Math.PI / 2); if (rest > 46) continue; x -= FARC * (1 - Math.cos(a)) + rest; d += low - FARC * Math.sin(a); yaw -= a; }
    else if (high > 0) { const l = intoBend(high); a = Math.min(Math.PI / 2, l / FARC); rest = Math.max(0, l - FARC * Math.PI / 2); if (rest > 46) continue; x -= FARC * (1 - Math.cos(a)) + rest; d += FARC * Math.sin(a) - high; yaw += a; }
    const i = Math.floor(h01(k * 11 + q * 23 + 5) * FP.length), f = FP[i], z = dist - d; if (z > 14) continue; const s = Math.min(1, (dist + far - d) / 12);
    fput(d - dist < near ? f.N : f.F, x, 0, z, yaw, s, s, s); if (d - dist < 90) fput(FX.shade, x, .03, z, yaw, 1, 1, f.len + .35); if (d - dist < 70 && shade) shade(x, 0, z, yaw, .92, f.len / 2, 1.5);
    if (FX.lamp.m.material.visible && !a) fput(FX.lamp, x, .72, z + f.len / 2 + .04, 0, 1.5, 1.5, 1);
  } }
  for (const p of list) { p.m.count = p.n; p.m.visible = p.n > 0; if (p.n) p.m.instanceMatrix.needsUpdate = true; }
}
export const flowCount = () => FP ? FP.reduce((s, f) => s + f.N.n + f.F.n, 0) : 0;
