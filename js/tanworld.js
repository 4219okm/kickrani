// 킥라니 — zone 2, the 탄천 riverside trail (js/tancheon.js, from OpenStreetMap): the ground, the bank, the bridges overhead,
// the people and cyclists on the trail, and the zone's mission set pieces (bridge counter, the deer photo, stepping stones,
// golden cups among cherry petals). No cars here. main.js hands over what it owns through init(ctx).
import * as THREE from 'three';
import * as CITY from './city.js';
import * as ACT from './actors.js';
import * as CO from './course.js';
import * as TC from './tancheon.js';
import * as TR from './tanrules.js';
import * as TX from './tex.js';
import * as A from './audio.js';
import { sim } from './rng.js';

const W = TC.WATER;                         // the water's side of the rider (+1 right)
const U = (d, u) => CO.px(d) + W * u;       // a point u metres toward the water from the trail's centre
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const rnd = (a, b) => a + sim.rand() * (b - a), pick = a => a[Math.floor(sim.rand() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BANK = { top: 5.6, foot: -16, crest: -25 };   // the embankment (u, toward the land is -)
const DECK = { road: 7.2, foot: 6.3, rail: 7.6 };
let X = null, on = false, def = null, ground = null, st = null;
const CUR = { chunk: 0, tree: 0, bridge: 0, walk: 0 };
const M = {};
function mats() {
  if (M.bike) return;
  M.bike = new THREE.MeshStandardMaterial({ color: 0x5c5f63, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2 });
  M.line = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: .6, polygonOffset: true, polygonOffsetFactor: -3 });
  M.edgeL = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: .6, polygonOffset: true, polygonOffsetFactor: -3 });
  M.foot = new THREE.MeshStandardMaterial({ color: 0xc9b79a, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 });
  M.conc = new THREE.MeshStandardMaterial({ color: 0xc8c6c0, roughness: .8 });
  M.concD = new THREE.MeshStandardMaterial({ color: 0x9d9b95, roughness: .85 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x3f8c8a, roughness: .45, metalness: .5 });
  M.rail = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: .3, metalness: .8 });
  M.stone = new THREE.MeshStandardMaterial({ color: 0xa8a294, roughness: .9, flatShading: true });
  M.plank = new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: .85 });
  M.water = new THREE.MeshStandardMaterial({ color: 0x3d6272, roughness: .08, metalness: .25, envMapIntensity: 1.3 });
  M.mud = new THREE.MeshStandardMaterial({ color: 0x6f6a55, roughness: 1 });
  M.gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: .25, metalness: .9, emissive: 0x5a3a00, emissiveIntensity: .6 });
  M.glow = new THREE.SpriteMaterial({ map: TX.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 128), color: 0xffd23f, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  M.ringM = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  // cherry blossom: the street trees' leaf material in pink (city.js C.leaves), added once as a leaf colour of its own
  const L0 = CITY.C.leaves[0], pk = L0.clone(); pk.map = TX.foliage(11, 338, 26, 12); pk.color.set(0xffffff); pk.onBeforeCompile = L0.onBeforeCompile; pk.customProgramCacheKey = L0.customProgramCacheKey?.bind(L0);
  pk.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: pk.map, alphaTest: .5, side: THREE.DoubleSide });
  M.pinkI = CITY.C.leaves.push(pk) - 1;
}
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = (() => { const g = f(); g.userData.shared = 1; return g; })());
const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
// a strip that follows the trail between lateral offsets a..b (+ toward the water), at height y, from d0 to d1, local to anchor A
function band(A, d0, d1, a, b, y, step = 4) {
  const pos = [], uv = [], idx = []; let n = 0;
  for (let d = d0; ; d += step) {
    const dd = Math.min(d, d1), x = CO.px(dd), z = -(dd - A), xa = x + W * a, xb = x + W * b;
    pos.push(Math.min(xa, xb), y, z, Math.max(xa, xb), y, z); uv.push(0, dd / 4, 1, dd / 4);
    if (n) { const i = n * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); }
    n++; if (dd >= d1) break;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false, recv = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = recv; return o; };
const conf = () => TC.CONF.find(c => c[1] === '운중천');
const stonesOn = () => !!(def && def.tanStones);
const CONF_HALF = () => stonesOn() ? 34 : 8;   // how much of the trail the 운중천's mouth takes (wider on the stepping-stone mission)

/* ---------------- the fixed ground: floodplain, river, far bank, the embankment with its top path ---------------- */
function buildGround() {
  const gp = X.groundPlane, T = X.tex, n0 = X.scene.children.length;
  const lo = (a, b) => [Math.min(W * a, W * b), Math.max(W * a, W * b)];
  const p1 = gp(...lo(-16.5, 10.5), 0, T.grass, 6, { color: 0xa9bf8f }); X.uneven(p1.material, 2);
  const wl = lo(9.5, 92), w = new THREE.Mesh(new THREE.PlaneGeometry(wl[1] - wl[0], 900).rotateX(-Math.PI / 2), M.water); w.position.set((wl[0] + wl[1]) / 2, -.45, -410); w.receiveShadow = true; X.scene.add(w);
  const mud = lo(8.5, 11), md = new THREE.Mesh(new THREE.PlaneGeometry(mud[1] - mud[0], 900).rotateX(-Math.PI / 2), M.mud); md.position.set((mud[0] + mud[1]) / 2, -.2, -410); md.rotation.z = W * .08; X.scene.add(md);
  gp(...lo(91, 240), .25, T.grass, 6, { color: 0x9fb585 });
  // the embankment: grass rising from its foot to the crest, the path along its top, the flat beyond
  const run = BANK.foot - BANK.crest, len = Math.hypot(run, BANK.top), sl = gp(0, len, 0, T.grass, 6, { color: 0xa3bb88 });
  sl.position.x = W * (BANK.foot + BANK.crest) / 2; sl.position.y = BANK.top / 2; sl.rotation.z = -W * Math.atan2(BANK.top, run);
  gp(...lo(BANK.crest - .02, BANK.crest - 4), BANK.top, T.pavers, 2.2, { color: 0xc9b79a });
  gp(...lo(BANK.crest - 4, -120), BANK.top - .01, T.grass, 6, { color: 0xa9bf8f });
  ground = X.scene.children.slice(n0); for (const o of ground) o.visible = false;
}
function showGround(v) { if (!ground && v) buildGround(); if (ground) for (const o of ground) o.visible = v; X.pangyoGround(!v); }

/* ---------------- pieces along the trail ---------------- */
// one stretch of the trail: the bike path (two lanes, a yellow centre line, white edges), the footpath on the land side, and reeds
// along the water's edge. Where the 운중천 comes in, a low plank bridge (or, on T4, the stepping stones) instead
function chunk(d0, d1) {
  const A = d0, g = new THREE.Group(); g.userData.span = d1 - d0; g.userData.tan = 1;
  const c = conf(), cx = c ? c[0] : -1e9, h = CONF_HALF();
  const parts = cx > d0 - h && cx < d1 + h ? [[d0, Math.max(d0, cx - h)], [Math.min(d1, cx + h), d1]].filter(([a, b]) => b - a > .5) : [[d0, d1]];
  for (const [a, b] of parts) {
    g.add(mesh(band(A, a, b, -2.5, 2.5, .03), M.bike));
    g.add(mesh(band(A, a, b, -2.5, -2.36, .035), M.edgeL)); g.add(mesh(band(A, a, b, 2.36, 2.5, .035), M.edgeL));
    for (let d = Math.ceil(a / 6) * 6; d + 3 < b; d += 6) g.add(mesh(band(A, d, d + 3, -.06, .06, .037, 3), M.line));
    g.add(mesh(band(A, a, b, -5.9, -3.5, .04), M.foot));
  }
  const r = lcg(Math.floor(d0) * 31 + 7);
  for (let d = d0 + r() * 4; d < d1; d += 3 + r() * 4) {   // reeds along the water's edge
    if (Math.abs(d - cx) < h + 4) continue;
    const rd = CITY.reeds(0); rd.position.set(U(d, 9.2 + r() * 2.2), -.35, -(d - A)); rd.scale.setScalar(1.4 + r() * .8); g.add(rd);
  }
  return g;
}
// the 운중천 running in under the trail: its water across the floodplain, a low plank bridge for the trail, or the stones (T4)
function confPiece(cd) {
  const A = cd, g = new THREE.Group(), h = CONF_HALF(); g.userData.span = h + 4; g.userData.tan = 1;
  const lo = Math.min(W * BANK.foot, W * 10), hi = Math.max(W * BANK.foot, W * 10);
  const wt = mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), M.water, (lo + hi) / 2, -.4, 0, false); wt.scale.set(hi - lo, 1, h * 2 - 2); g.add(wt);   // (add() returns the group: the stretch goes on the water itself)
  for (const s of [-1, 1]) { const e = mesh(box(), M.stone, (lo + hi) / 2, -.2, s * (h - 1)); e.scale.set(hi - lo, .5, 1.2); g.add(e); }
  const cols = [];
  if (!stonesOn()) {   // the plank bridge: deck and rails
    const dk = mesh(box(), M.plank, CO.px(cd), .1, 0, true); dk.scale.set(5.4, .16, h * 2 + 1); g.add(dk);
    for (const s of [-1, 1]) { const rl = mesh(box(), M.rail, CO.px(cd) + s * 2.75, .7, 0, true); rl.scale.set(.08, .08, h * 2 + 1); g.add(rl);
      for (let z = -h; z <= h; z += 2.5) { const p = mesh(box(), M.rail, CO.px(cd) + s * 2.75, .4, z, true); p.scale.set(.07, .6, .07); g.add(p); } }
  } else {   // three gaps of open water between broad stepping stones: jump each one
    const gaps = [-22, 0, 22], L = 3;
    for (let z = -h + .5; z < h - .5; z += 1.1) {
      if (gaps.some(q => Math.abs(z - q) < L / 2 + .3)) continue;
      const st = mesh(geo('stone', () => new THREE.CylinderGeometry(.62, .7, .5, 7)), M.stone, CO.px(cd - z) + (((z * 7.3) % 1) - .5) * .4, -.12, z, true);
      st.scale.set(3.1, 1, 1); st.rotation.y = z * 1.7; g.add(st);
      const st2 = mesh(GEO.stone, M.stone, CO.px(cd - z) + 1.9 * ((z * 3.1 % 2) > 1 ? 1 : -1), -.15, z + .4, true); st2.scale.set(1.2, .9, 1); g.add(st2);
    }
    for (const q of gaps) cols.push({ x: CO.px(cd - q), z: q, hx: 3.1, hz: L / 2, h: .28, why: 'water' });
  }
  g.position.x = 0;
  return { g, cols };
}
// a bridge overhead: a deck across the whole river and floodplain, piers in the water and on the grass (never on the trail), its
// fascia toward the rider with the bridge's real name on a plate where it is public
function bridge(a, b, kind, name) {
  const g = new THREE.Group(), dep = b - a, yb = DECK[kind] || 7, th = kind === 'foot' ? .55 : 1.3, x0 = W * -44, x1 = W * 118, cx = (x0 + x1) / 2, wx = Math.abs(x1 - x0);
  g.userData.span = dep / 2 + 6; g.userData.tan = 1; g.userData.bridge = 1;
  const deck = mesh(box(), kind === 'foot' ? M.steel : M.conc, cx, yb + th / 2, 0, true); deck.scale.set(wx, th, dep); g.add(deck);
  const fas = mesh(box(), M.concD, cx, yb + th + .35, 0, true); fas.scale.set(wx, .7, Math.max(.3, dep - .2)); if (kind !== 'foot') g.add(fas);
  for (const s of [-1, 1]) {   // parapets / handrails on both edges
    const p = mesh(box(), kind === 'foot' ? M.rail : M.conc, cx, yb + th + (kind === 'foot' ? .55 : .5), s * (dep / 2 - .15), true); p.scale.set(wx, kind === 'foot' ? .08 : 1, .25); g.add(p);
    if (kind === 'foot') for (let u = -44; u < 118; u += 2.4) { const q = mesh(box(), M.rail, W * u, yb + th + .3, s * (dep / 2 - .15)); q.scale.set(.06, .6, .06); g.add(q); }
  }
  const rows = dep > 14 ? [-dep / 2 + 4, dep / 2 - 4] : [0], us = kind === 'foot' ? [-11, 34, 74] : [-11, 18, 40, 62, 86, 108];
  for (const z of rows) for (const u of us) {
    const p = mesh(geo('pier', () => new THREE.CylinderGeometry(.6, .7, 1, 16).translate(0, .5, 0)), M.conc, W * u, -.5, z, true); p.scale.set(kind === 'foot' ? .6 : 1, yb + .5, kind === 'foot' ? .6 : 1); g.add(p);
  }
  if (kind !== 'foot') for (const z of rows) { const cap = mesh(box(), M.concD, cx, yb - .3, z, true); cap.scale.set(wx, .6, 1.6); g.add(cap); }
  if (name) for (const u of [0, 38]) {
    const lb = CITY.labelMesh(name, 5.4, 1.1, '#1f4f7a', '#ffffff', null, true, '#ffffff'); lb.position.set(W * u, yb + th * .5 + (kind === 'foot' ? 0 : .2), dep / 2 + .05); g.add(lb);
  }
  return g;
}
// a cherry tree on the bank, pink in the cherry-blossom mission and green on the others
function bankTree(d, u, r) {
  const y = u <= BANK.crest ? BANK.top : u < BANK.foot ? BANK.top * (BANK.foot - u) / (BANK.foot - BANK.crest) : 0;
  const t = CITY.tree(U(d, u), .95 + r() * .3, 0, true, false); t.position.y = y - .15;
  if (def && def.tanCherry) t.userData.tree.lm = M.pinkI;
  return t;
}

/* ---------------- people on the trail ---------------- */
// on the footpath they stroll, on the bike path the cyclists ride their lane (right lane with the rider, left lane toward)
function walkerAt(z, off, dir) {
  const d = X.dist - z, g = ACT.person(pick(['park', 'casual', 'any', 'jog']), 'walk'); g.position.set(CO.px(d) + off, CO.py(d), z);
  const face = dir > 0 ? 0 : Math.PI; g.rotation.y = face;
  return X.addDyn({ g, t: 'pwalk', why: 'pwalk', v: -dir * rnd(1.1, 1.5), x: g.position.x, off, face, path: 1 });
}
function cyclistAt(z, off, v) {
  const d = X.dist - z, g = ACT.cyclist(pick(['casual', 'jog', 'office', 'any']), CITY.PROPS.pubbike);
  const face = v > 0 ? 0 : Math.PI; g.rotation.y = face; g.position.set(CO.px(d) + off, CO.py(d), z);
  return X.addDyn({ g, t: 'cyclist', why: 'cyclist', v, x: g.position.x, off, face, path: 1 });
}
function deerAt(d, u) {   // the photo deer (T3): grazing on the far side of the footpath, 10-20 m from the trail; never on the way
  const g = ACT.gorani(), z = X.dist - d; g.position.set(U(d, u), 0, z); g.rotation.y = W * u < 0 ? 0 : Math.PI; if (g.userData.mirror && W * u < 0) g.scale.z = -1;
  return X.addDyn({ g, t: 'deer', v: 0, x: g.position.x, d });
}
function cupAt(d, off, y = 1) {   // a golden cup (T5): -1 s when picked up
  const g = ACT.coffeeCup(); g.scale.setScalar(1.25);
  g.traverse(o => { if (o.isMesh) o.material = M.gold; });
  const halo = new THREE.Sprite(M.glow); halo.scale.setScalar(2.2); g.add(halo);
  const ring = new THREE.Mesh(geo('cupring', () => new THREE.RingGeometry(.42, .6, 32).rotateX(-Math.PI / 2)), M.ringM); ring.position.y = -y + .05; ring.renderOrder = 2; g.add(ring);
  g.userData.fx = { halo, ring, s: 2.2, rs: 1 };
  g.position.set(CO.px(d) + off, y, X.dist - d);
  return X.addDyn({ g, t: 'item', kind: 'gold', v: 0, x: g.position.x, y0: y, a: 0 });
}

/* ---------------- petals (T5): pink flakes drifting down around the rider ---------------- */
let petals = null; const PN = 420, pd = [];
function petalsOn(v) {
  if (v && !petals) {
    const tex = TX.canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffd3e4'; c.beginPath(); c.ellipse(32, 32, 26, 14, .5, 0, 7); c.fill(); c.fillStyle = '#ffb3cc'; c.beginPath(); c.ellipse(32, 32, 10, 5, .5, 0, 7); c.fill(); }, { repeat: 1 });
    const geo = new THREE.BufferGeometry(), p = new Float32Array(PN * 3); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    petals = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size: .16, transparent: true, depthWrite: false, alphaTest: .1 })); petals.frustumCulled = false; X.scene.add(petals);
    for (let i = 0; i < PN; i++) pd.push({ x: Math.random() * 40 - 20, y: Math.random() * 10, z: -Math.random() * 70 + 8, s: Math.random() * 6 });
  }
  if (petals) petals.visible = v;
}
function petalStep(dt, dz) {
  if (!petals || !petals.visible) return;
  const a = petals.geometry.attributes.position, P = X.P;
  for (let i = 0; i < PN; i++) {
    const q = pd[i]; q.s += dt; q.y -= dt * (.7 + (i % 5) * .12); q.z += dz * .98; q.x += Math.sin(q.s * 1.7 + i) * dt * .6;
    if (q.y < P.gy || q.z > 10) { q.y = P.gy + 4 + Math.random() * 7; q.z = -Math.random() * 70; q.x = P.x + Math.random() * 36 - 18; }
    a.setXYZ(i, q.x, q.y, q.z);
  }
  a.needsUpdate = true;
}

/* ---------------- the zone's life cycle ---------------- */
export function init(ctx) { X = ctx; }
export const active = () => on;
// called as a ride begins: on (with the mission, or null) for 탄천, off for 판교
export function enter(zone, mission) {
  const want = zone === 'tancheon';
  if (want) mats();
  if (want !== on) { on = want; CO.setCourse(want ? 'tancheon' : 'pangyo'); showGround(want); }
  def = want ? mission : null;
  st = want && mission ? { bridges: TR.bridgeRun(TC.BRIDGES, mission.d0, mission.d1), photos: 0, shots: 0, cups: 0, cupN: (mission.tanCups || []).length, slip: 0, flash: 0 } : null;
  petalsOn(!!(want && mission && mission.tanCherry));
}
export const info = () => st && { bridges: st.bridges.passed + '/' + st.bridges.total, photos: def.tanDeer ? st.photos + '/' + def.tanDeer.length : null, cups: st.cupN ? st.cups + '/' + st.cupN : null, flash: st.flash };
// the world from scratch around where the ride is (main.js has cleared what was there)
export function seed() {
  const dist = X.dist; CUR.chunk = Math.floor((dist - 120) / 80) * 80; CUR.tree = dist - 60; CUR.walk = 0;
  CUR.bridge = TC.BRIDGES.findIndex(b => b[1] > dist - 60); if (CUR.bridge < 0) CUR.bridge = TC.BRIDGES.length;
  CUR.conf = false; CUR.deer = 0; CUR.cup = 0; CUR.pel = 0;
  pieces(); for (let i = 0; i < 9; i++) { const z = -i * 30 - 12; spawnFolk(z); }
  // far blocks of flats on both sides, beyond the bank and the river
  const far = X.far; for (const f of far) { X.scene.remove(f); f.geometry.dispose(); } far.length = 0;
  for (let z = -900; z < 0; z += rnd(22, 48)) for (const s of [-1, 1]) { const t = CITY.farTower(s); t.position.x = s === W ? W * rnd(150, 230) : -W * rnd(48, 120); t.position.y += s === W ? 0 : BANK.top; t.position.z = z; X.scene.add(t); far.push(t); }
}
// everything that comes into range ahead (SP m), as the rider rides on
function pieces() {
  const dist = X.dist, ahead = dist - X.SP;
  while (CUR.chunk < ahead) { const d0 = CUR.chunk, d1 = d0 + 80; if (d1 > dist - 80) X.place(chunk(d0, d1), dist - d0); CUR.chunk = d1; }
  while (CUR.tree < ahead) {   // cherry trees in a row along the bank, with a lamp and a bench now and then by the footpath
    const d = CUR.tree, r = lcg(Math.floor(d) * 13 + 5);
    if (!nearBridge(d, 6) && !nearConf(d, CONF_HALF() + 6)) {
      X.place(bankTree(d, -19.5 - r() * 2, r), dist - d); if (r() < .7) X.place(bankTree(d + 4.5, -26.5 - r() * 2.5, r), dist - d - 4.5);
      if (r() < .18) { const b = CITY.furniture('bench', U(d, -6.6), -W); b.rotation.y = W > 0 ? -Math.PI / 2 : Math.PI / 2; X.place(b, dist - d); }
      else if (r() < .1) X.place(CITY.tree(U(d, 13 + r() * 6), 1.1, Math.floor(r() * 5), true, false), dist - d);
    }
    CUR.tree += 9 + r() * 3;
  }
  while (CUR.bridge < TC.BRIDGES.length && TC.BRIDGES[CUR.bridge][0] < ahead) {
    const [a, b, kind, name] = TC.BRIDGES[CUR.bridge++];
    if (b > dist - 70) X.place(bridge(a, b, kind, name), dist - (a + b) / 2);
  }
  const c = conf();
  if (c && !CUR.conf && c[0] - CONF_HALF() < ahead) { CUR.conf = true; if (c[0] + CONF_HALF() > dist - 60) { const { g, cols } = confPiece(c[0]); X.place(g, dist - c[0], cols.length ? cols : undefined); } }
  if (def) {
    const ds = def.tanDeer || [];
    while (CUR.deer < ds.length && ds[CUR.deer][0] < ahead) { const [d, u] = ds[CUR.deer++]; if (d > dist) deerAt(d, u); }
    const cs = def.tanCups || [];
    while (CUR.cup < cs.length && cs[CUR.cup][0] < ahead) { const [d, off, y] = cs[CUR.cup++]; if (d > dist) cupAt(d, off, y || 1); }
    const ps = def.tanPeloton || [];
    while (CUR.pel < ps.length && ps[CUR.pel] < ahead) {   // a bunch of cyclists riding together in the right lane, two abreast
      const d = ps[CUR.pel++]; if (d < dist) continue;
      for (let i = 0; i < 6; i++) cyclistAt(dist - d - Math.floor(i / 2) * 3.2, (i % 2 ? 1.75 : .75), def.tanPelotonV || 8.5);
    }
  }
}
const nearBridge = (d, m) => TC.BRIDGES.some(([a, b]) => d > a - m && d < b + m);
const nearConf = (d, m) => { const c = conf(); return c && Math.abs(d - c[0]) < m; };
// people: strollers on the footpath both ways, some on the bike path's edge; cyclists both ways in their lanes; a deer now and then
function spawnFolk(z = X.SP) {
  const d = X.dist - z; if (nearConf(d, CONF_HALF() + 4)) return;
  const r = sim.rand();
  if (r < .42) walkerAt(z, W * -(4 + sim.rand() * 1.4), sim.rand() < .5 ? 1 : -1);
  else if (r < .55) walkerAt(z, (sim.rand() < .5 ? 1 : -1) * rnd(1.6, 2.1), sim.rand() < .5 ? 1 : -1);   // walking on the bike path, at its edge
  else if (r < .78) cyclistAt(z, rnd(.9, 1.4), rnd(5, 7.5));
  else if (r < .97) cyclistAt(z, -rnd(.9, 1.4), -rnd(5, 7));
  else if (!def || !def.tanDeer) {   // a water deer that bolts across the trail from the reeds
    const g = ACT.gorani(), sd = W, cx = CO.px(d); g.position.set(cx + sd * 9, 0, z); g.rotation.y = sd > 0 ? Math.PI : 0; if (g.userData.mirror && sd < 0) g.scale.z = -1;
    X.addDyn({ g, t: 'gorani', v: 0, x: g.position.x, dir: -sd, go: 0, a: 0, off: rnd(-.25, .25), cx, by: 0 });
  }
}
export function fill(dz) {
  pieces();
  CUR.walk -= dz; if (CUR.walk <= 0) { spawnFolk(); CUR.walk = rnd(26, 46) * (def && def.tanFolk || 1); }
}
export function spawnItems() {   // a trail of coffee down one lane now and then
  const dd = X.dist - X.SP; if (nearConf(dd, CONF_HALF() + 10) || nearBridge(dd, 3)) return false;
  const o = pick([-1.2, 0, 1.2]);
  for (let i = 0; i < 6; i++) { const d = dd + i * 3; X.addItem('coffee', CO.px(d) + o, CO.py(d) + .9, X.SP - i * 3); }
  return false;
}
// each step of a ride here: bridges passed, slipstream behind a cyclist, the deer grazing, cyclists pedalling, the petals
export function step(dt, dz) {
  const dist = X.dist, P = X.P;
  for (const o of X.dyn) {
    if (o.t === 'cyclist' && !o.dead && Math.abs(o.g.position.z) < 160) o.g.userData.pedal?.(dt);
    if (o.t === 'deer') { o.g.userData.idle?.(o.idle = (o.idle || 0) + dt); }
    if (o.t === 'item' && o.kind === 'gold' && o.got && !o.counted) { o.counted = 1; if (st) { st.cups++; X.bonus(1); } A.SFX.best?.(); X.pop('황금 컵 -1초', '#ffd23f', 1.2); X.gotItem('coffee', o.g, '#ffd23f'); }
  }
  if (st) {
    for (const b of TR.bridgeStep(st.bridges, dist)) {
      const gain = TR.bridgeGain(st.bridges.streak); X.gauge = Math.min(1, X.gauge + gain);
      X.pop(`다리 ${st.bridges.passed}/${st.bridges.total} · 부스트 +${Math.round(gain * 100)}%`, '#7ff0ff', 1.1); A.SFX.coffee(); st.flash = 1;
    }
    st.flash = Math.max(0, st.flash - dt * 1.5);
    // slipstream: tucked in a few metres behind a cyclist going the same way, the gauge fills
    let slip = false;
    for (const o of X.dyn) if (o.t === 'cyclist' && o.v > 0 && !o.dead) { const z = o.g.position.z; if (z < -2.2 && z > -11 && Math.abs(o.g.position.x - P.x) < .9) { slip = true; break; } }
    if (slip) { X.gauge = Math.min(1, X.gauge + dt * .22); if (!st.slip) X.pop('슬립스트림', '#c8f25a', .9); st.slip = 1; } else st.slip = 0;
  }
  petalStep(dt, dz);
}
// T3's photo button: the deer counts when it is in the picture and some way off (tanrules photoOk). One photo per deer
const _v = new THREE.Vector3();
export function photo() {
  if (!st || !def || !def.tanDeer) return false;
  for (const o of X.dyn) {
    if (o.t !== 'deer' || o.shot) continue;
    const far = Math.hypot(o.g.position.x - X.P.x, o.g.position.z); _v.copy(o.g.position); _v.y += .8; _v.project(X.cam);
    if (TR.photoOk(_v, far)) { o.shot = 1; st.photos++; X.bonus(1.5); st.flash = 1; A.SFX.near(); X.pop(`찰칵! 고라니 인증 ${st.photos}/${def.tanDeer.length} · -1.5초`, '#ffffff', 1.25); X.flash(.5); return true; }
  }
  st.shots++; A.SFX.block?.(); X.pop('고라니가 화면에 없어요', '#cfd5df', .9); return false;
}
// the auto-drive's part here: takes the photo when the deer is well in the picture
export function auto() {
  if (!st || !def || !def.tanDeer) return;
  for (const o of X.dyn) {
    if (o.t !== 'deer' || o.shot) continue;
    const far = Math.hypot(o.g.position.x - X.P.x, o.g.position.z); _v.copy(o.g.position); _v.y += .8; _v.project(X.cam);
    if (far < 26 && TR.photoOk(_v, far) && Math.abs(_v.x) < .7) { photo(); return; }
  }
}
export function fell() { if (st) TR.bridgeFall(st.bridges); }
export const PEOPLE = ['pwalk', 'cyclist'];
