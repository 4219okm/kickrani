// 킥라니 — zone 2, the 탄천 riverside trail (js/tancheon.js, from OpenStreetMap): what stands along the way (the valley itself is in
// riverside.js), the people and cyclists on the trail, and the zone's mission set pieces (bridge counter, the deer photo, stepping stones,
// golden cups among cherry petals). No cars here. main.js hands over what it owns through init(ctx).
import * as THREE from 'three';
import * as BEND from './bend.js';
import * as CITY from './city.js';
import * as ACT from './actors.js';
import * as CO from './course.js';
import * as TC from './tancheon.js';
import * as TR from './tanrules.js';
import * as TX from './tex.js';
import * as RV from './riverside.js';
import * as FOLK from './tanfolk.js';
import * as MARKS from './tanmarks.js';
import { stones, spraying } from './tanplaces.js';
import * as A from './audio.js';
import { sim } from './rng.js';

const W = TC.WATER;                         // the water's side of the rider (+1 right)
const U = (d, u) => CO.px(d) + W * u;       // a point u metres toward the water from the trail's centre
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const rnd = (a, b) => a + sim.rand() * (b - a), pick = a => a[Math.floor(sim.rand() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let X = null, on = false, birds = false, def = null, st = null;
const CUR = { tile: 0, home: 0, tree: 0, bridge: 0, walk: 0 };
const M = {};
function mats() {
  if (M.stone) return;
  M.gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: .25, metalness: .9, emissive: 0x5a3a00, emissiveIntensity: .6 });
  M.glow = new THREE.SpriteMaterial({ map: TX.glow('255,255,255', 128, 2.6), color: 0xffd23f, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  M.ringM = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
}
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = (() => { const g = f(); g.userData.shared = 1; return g; })());
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false, recv = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = recv; return o; };
const conf = () => TC.CONF.find(c => c[1] === '운중천');
const stonesOn = () => !!(def && def.tanStones);
const EARLY = { T2: .75, T3: .5, T5: .5 };   // how many are out beside the red walk in the mornings (1: a fine evening)
const HOMES = 420;   // flats are seen from further than the trail
const DICE_HALF = () => stonesOn() ? 34 : 8;   // where nobody sets out from: as wide as it always was, or every ride of T4 would throw other dice and meet other people
const CONF_HALF = () => stonesOn() ? TR.STONES.half : 8;   // how much of the trail the 운중천's mouth takes (wider on the stepping-stone mission)

/* ---------------- pieces along the trail ---------------- */
// the stepping stones over the 운중천's mouth (T4) with three gaps of open water between them, to be jumped; else a plank bridge
function confPiece(cd) {
  const g = new THREE.Group(), h = CONF_HALF(), cols = []; g.userData.span = h + 4; g.userData.tan = 1;
  if (!stonesOn()) g.add(RV.planks(h), RV.planks(h, -4.7, 1.32));
  else {   // blocks of granite 1.1 m wide a step apart, their tops where the wheels run; beside the row two more like it, a half step on, since the rider may leave the middle
    const { gaps, L, line } = TR.STONES, l = [], yellow = z => gaps.some(q => Math.abs(z - q - L / 2 - line) < 1.05);   // (ahead is -z: a line lies on the near side, +z)
    for (const [u, z0] of [[0, 0], [-1.62, .55], [1.62, .55]]) for (let z = -h + .5 + z0; z < h - .3; z += 1.1) if (gaps.every(q => Math.abs(z - q) >= L / 2 + .3)) l.push([CO.px(cd - z) + u, 0, z, 0, u ? .97 : 1.03, yellow(z)]);
    g.add(stones(l, X.mob, !X.mob));
    for (const q of gaps) cols.push({ x: CO.px(cd - q), z: q, hx: 3.1, hz: L / 2, h: .28, why: 'water' });
  }
  return { g, cols };
}
// a tree on the bank: in blossom in the cherry mission, green on the others
function bankTree(d, u, r, size = 1) {
  if (u < -15) u -= RV.backAt(d);   // where the embankment stands back, so do its trees
  const t = CITY.tree(U(d, u), (.95 + r() * .3) * size, 0, true, false); t.position.y = RV.groundAt(u, d) - .15;
  if (def && def.tanCherry) t.userData.tree.lm = RV.blossom();
  return t;
}

/* ---------------- people on the trail ---------------- */
function refuge(off) { return stonesOn() && nearConf(X.dist - this.g.position.z, CONF_HALF() + 1) ? Math.max(-1.62, Math.min(1.62, off)) : TR.refuge(off, W); }   // asked aside by the bell: to the red walk; on the stepping stones to one of the outer rows
// the red walk ends at the stepping stones' water: whoever comes to it there turns round
function turnAtWater(o) {
  const c = conf()[0], z = o.g.position.z, side = X.dist - z < c ? -1 : 1, in_ = CONF_HALF() + 1.2 - Math.abs(X.dist - z - c); if (in_ <= 0) return;
  if (o.v * side < 0) { o.v = -o.v; o.face += Math.PI; } if (in_ > .5) o.g.position.z = X.dist - c - side * (CONF_HALF() + 1.2);
}
// on the footpath they stroll, on the bike path the cyclists ride their lane (right lane with the rider, left lane toward)
function walkerAt(z, off, dir) {
  const d = X.dist - z, g = ACT.person(pick(['park', 'casual', 'any', 'jog']), 'walk'); g.position.set(CO.px(d) + off, CO.py(d), z);
  const face = dir > 0 ? 0 : Math.PI; g.rotation.y = face;
  return X.addDyn({ g, t: 'pwalk', why: 'pwalk', v: -dir * rnd(1.1, 1.5), x: g.position.x, off, face, path: 1, refuge });
}
// over the open water between the stepping stones a cyclist hops as the rider does (they rolled across it)
const hop = d => { const c = conf()[0]; for (const q of TR.STONES.gaps) { const u = (d - c - q) / (TR.STONES.L / 2 + 1.9); if (u > -1 && u < 1) return .7 * (1 - u * u); } return 0; };
function cyclistAt(z, off, v) {
  const d = X.dist - z, g = ACT.cyclist(pick(['casual', 'jog', 'office', 'any']), CITY.PROPS.pubbike);
  const face = v > 0 ? 0 : Math.PI; g.rotation.y = face; g.position.set(CO.px(d) + off, CO.py(d), z);
  return X.addDyn({ g, t: 'cyclist', why: 'cyclist', v, x: g.position.x, off, face, path: 1, hop: stonesOn() ? hop : null });
}
function deerAt(d, u) {   // the photo deer (T3): grazing on the far side of the footpath, 10-20 m from the trail; never on the way
  const g = ACT.gorani(), z = X.dist - d; g.position.set(U(d, u), RV.groundAt(u, d), z); g.rotation.y = W * u < 0 ? 0 : Math.PI; if (g.userData.mirror && W * u < 0) g.scale.z = -1;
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
export function init(ctx) { X = ctx; RV.init(ctx); }
export const footing = (x, d) => RV.groundAt(W * (x - CO.px(d)), d);   // the ground under a point of the valley (the water deer comes up the bank)
export const active = () => on;
// called as a ride begins: on (with the mission, or null) for 탄천, off for 판교
export function enter(zone, mission) {
  const want = zone === 'tancheon';
  if (want) mats();
  if (want !== on) { on = want; CO.setCourse(want ? 'tancheon' : 'pangyo'); X.pangyoGround(!want); }
  def = want ? mission : null;
  if (want) { RV.setMouth(CONF_HALF()); RV.warm(CONF_HALF(), mission ? mission.d0 : 0, mission ? mission.d1 : TC.LEN); if (!birds) { RV.birds(X.scene); birds = true; } RV.reset(); FOLK.init({ scene: X.scene, mob: X.mob }); const early = mission && EARLY[mission.id]; spraying(!early || early > .6); FOLK.reset({ n: early || 1, salt: mission ? +mission.id.slice(1) : 0, kids: !early || early > .6, gap: d => stonesOn() && nearConf(d, CONF_HALF() + 3) }); } else FOLK.hide(); RV.show(want);
  st = want && mission ? { bridges: TR.bridgeRun(TC.BRIDGES, mission.d0, mission.d1), photos: 0, shots: 0, cups: 0, cupN: (mission.tanCups || []).length, slip: 0, flash: 0 } : null;
  petalsOn(!!(want && mission && mission.tanCherry));
}
export const info = () => st && { bridges: st.bridges.passed + '/' + st.bridges.total, photos: def.tanDeer ? st.photos + '/' + def.tanDeer.length : null, cups: st.cupN ? st.cups + '/' + st.cupN : null, flash: st.flash };
// the world from scratch around where the ride is (main.js has cleared what was there)
export function seed() {
  const dist = X.dist; CUR.tile = CUR.home = Math.floor((dist - 60 - RV.OFF) / RV.L); CUR.tree = dist - 60; CUR.walk = 0;
  CUR.bridge = TC.BRIDGES.findIndex(b => b[1] > dist - 60); if (CUR.bridge < 0) CUR.bridge = TC.BRIDGES.length;
  CUR.conf = false; CUR.deer = 0; CUR.cup = 0; CUR.pel = 0;
  pieces(); for (let i = 0; i < 9; i++) { const z = -i * 30 - 12; spawnFolk(z); }
  for (let z = -900; z < 0; z += rnd(22, 48)) { rnd(0, 1); rnd(0, 1); }   // (the dice the far blocks used to take: a mission's people come as they always did)
}
// everything that comes into range ahead (SP m), as the rider rides on
function pieces() {
  const dist = X.dist, ahead = dist - X.SP;
  for (; RV.OFF + CUR.tile * RV.L < ahead; CUR.tile++) { const d0 = RV.OFF + CUR.tile * RV.L; if (d0 + RV.L > dist - 60) { X.place(RV.valley(CUR.tile, d0, CUR.tile === RV.mouthK ? CONF_HALF() : 0), dist - d0); const m = MARKS.at(CUR.tile, d0, X.mob); if (m && !m.parent) X.place(m, dist - d0); } }
  for (; RV.OFF + CUR.home * RV.L < ahead + HOMES; CUR.home++) { const d0 = RV.OFF + CUR.home * RV.L; if (d0 + RV.L > dist - 60) X.place(RV.houses(CUR.home, d0), dist - d0); }
  while (CUR.tree < ahead) {   // trees: a row beyond the walk on the embankment, some on its slope, a row across the river, and groves by the footpath that shade the trail
    const d = CUR.tree, r = lcg(Math.floor(d) * 13 + 5);
    if (!nearBridge(d, 6) && !nearConf(d, CONF_HALF() + 6)) {
      if (r() < .8) X.place(bankTree(d, -29.8 - r() * 1.5, r, 1.1), dist - d); if (r() < .34) { const u = -19.5 - r() * 2.5; if (RV.freeAt(u, d + 4.5, 1)) X.place(bankTree(d + 4.5, u, r), dist - d - 4.5); }
      if (Math.sin(d / 61) > -.1 && !(def && def.tanDeer || []).some(q => Math.abs(q[0] - d) < 16)) { const u = -8.1 - r() * 1.1; if (RV.freeAt(u, d + 2, 1.2)) X.place(bankTree(d + 2, u, r, .92), dist - d - 2); }
      if (r() < .8) X.place(bankTree(d + 6, 62 + r() * 5, r, 1.15), dist - d - 6);   // and along the far bank
    }
    CUR.tree += 9 + r() * 3;
  }
  while (CUR.bridge < TC.BRIDGES.length && TC.BRIDGES[CUR.bridge][0] < ahead) {
    const [a, b, kind, name] = TC.BRIDGES[CUR.bridge++];
    if (b > dist - 70) X.place(RV.bridge(a, b, kind, name), dist - (a + b) / 2);
  }
  const c = conf();
  if (c && !CUR.conf && c[0] - CONF_HALF() < ahead) { CUR.conf = true; if (c[0] + CONF_HALF() > dist - 60) { const { g, cols } = confPiece(c[0]); X.place(g, dist - c[0], cols.length ? cols : undefined); } }
  if (def) {
    const ds = def.tanDeer || [];
    while (CUR.deer < ds.length && ds[CUR.deer][0] < ahead) { const [d, u] = ds[CUR.deer++]; if (d > dist) deerAt(d, u); }
    const cs = def.tanCups || [];
    while (CUR.cup < cs.length && cs[CUR.cup][0] < ahead) { const [d, off, y] = cs[CUR.cup++]; if (d > dist) cupAt(d, off, y || 1); }
    const ps = def.tanPeloton || [];
    while (CUR.pel < ps.length && ps[CUR.pel] < ahead) {   // a bunch of cyclists riding together, two abreast from the middle of the way to its right edge: past them on the left, never straight on
      const d = ps[CUR.pel++]; if (d < dist) continue;
      for (let i = 0; i < 6; i++) cyclistAt(dist - d - Math.floor(i / 2) * 3.2, (i % 2 ? 1.6 : .5), def.tanPelotonV || 8.5);
    }
  }
}
const nearBridge = (d, m) => TC.BRIDGES.some(([a, b]) => d > a - m && d < b + m);
const nearConf = (d, m) => { const c = conf(); return c && Math.abs(d - c[0]) < m; };
// people: strollers on the footpath both ways, some on the bike path's edge; cyclists both ways in their lanes; a deer now and then
function spawnFolk(z = X.SP) {
  const d = X.dist - z; if (nearConf(d, DICE_HALF() + 4)) return;
  let r = sim.rand(); if (r >= .22 && [1.3, -1.3, r < .42 ? 1.3 : r < .7 ? 6.2 : -6].some(v => X.nearRing?.(d, v))) r = 0;   // nobody on the bike path just where a customer's ring is ridden through: on the footpath instead
  if (r < .22) walkerAt(z, W * -(4 + sim.rand() * 1.4), sim.rand() < .5 ? 1 : -1);
  else if (r < .42) walkerAt(z, (sim.rand() < .5 ? 1 : -1) * rnd(1, 2), sim.rand() < .5 ? 1 : -1);   // walking on the bike path, at its edge
  else if (r < .7) cyclistAt(z, rnd(.6, 1.4), rnd(5, 7.5));
  else if (r < .97) cyclistAt(z, -rnd(.6, 1.4), -rnd(5, 7));
  else if (!def || !def.tanDeer) {   // a water deer that bolts across the trail from the reeds
    const g = ACT.gorani(), sd = W, cx = CO.px(d); g.position.set(cx + sd * 9, RV.groundAt(9, d), z); g.rotation.y = sd > 0 ? Math.PI : 0; if (g.userData.mirror && sd < 0) g.scale.z = -1;
    X.addDyn({ g, t: 'gorani', v: 0, x: g.position.x, dir: -sd, go: 0, a: 0, off: rnd(-.25, .25), cx, by: 0 });
  }
}
export function fill(dz) {
  pieces();
  CUR.walk -= dz; if (CUR.walk <= 0) { spawnFolk(); CUR.walk = rnd(22, 40) / (def && def.tanFolk || 1); }
}
export function spawnItems() {   // a trail of coffee down one lane now and then
  const dd = X.dist - X.SP; if (nearConf(dd, DICE_HALF() + 10) || nearBridge(dd, 3)) return false;
  const o = pick([-1.2, 0, 1.2]);
  for (let i = 0; i < 6; i++) { const d = dd + i * 3; X.addItem('coffee', CO.px(d) + o, CO.py(d) + .9, X.SP - i * 3); }
  return false;
}
// each step of a ride here: bridges passed, slipstream behind a cyclist, the deer grazing, cyclists pedalling, the petals
export function step(dt, dz) {
  const dist = X.dist, P = X.P;
  for (const o of X.dyn) {
    if (o.t === 'cyclist' && !o.dead && Math.abs(o.g.position.z) < 160) o.g.userData.pedal?.(dt);
    if (o.t === 'pwalk' && !o.dead && W * o.off < -2.6 && stonesOn()) turnAtWater(o);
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
    if (slip) { X.gauge = Math.min(1, X.gauge + dt * .22); if (!st.slip) X.pop('뒤따라 달리기', '#c8f25a', .9); st.slip = 1; } else st.slip = 0;
  }
  petalStep(dt, dz);
}
export function frame(dt, t, sun) { if (on) RV.tick(X.viewDist, t, dt, sun); }   // the birds and the water, by the picture
// those who are only there to be seen (js/tanfolk.js), by the picture; between the first and the last of the shades laid on the ground
export function folk(t, dt) { if (on) FOLK.tick(X.viewDist, t, dt, X.dyn); }
export const folkList = () => FOLK.list(X.dist);
// T3's photo button: the deer counts when it is in the picture and some way off (tanrules photoOk). One photo per deer
const _v = new THREE.Vector3(), seen = p => { const w = BEND.put(p.x, p.y + .8, p.z); return _v.set(w.x, w.y, w.z); };
export function photo() {
  if (!st || !def || !def.tanDeer) return false;
  for (const o of X.dyn) {
    if (o.t !== 'deer' || o.shot) continue;
    const far = Math.hypot(o.g.position.x - X.P.x, o.g.position.z); seen(o.g.position).project(X.cam);
    if (TR.photoOk(_v, far)) { o.shot = 1; st.photos++; X.photo(); st.flash = 1; A.SFX.near(); X.pop(`찰칵! 고라니 인증 ${st.photos}/${def.tanDeer.length} · -1.5초`, '#ffffff', 1.25); X.flash(.5); return true; }
  }
  st.shots++; A.SFX.block?.(); X.pop('고라니가 화면에 없어요', '#cfd5df', .9); return false;
}
// the auto-drive's part here: takes the photo when the deer is well in the picture
export function auto() {
  if (!st || !def || !def.tanDeer) return;
  for (const o of X.dyn) {
    if (o.t !== 'deer' || o.shot) continue;
    const far = Math.hypot(o.g.position.x - X.P.x, o.g.position.z); seen(o.g.position).project(X.cam);
    if (far < 26 && TR.photoOk(_v, far) && Math.abs(_v.x) < .7) { photo(); return; }
  }
}
export function fell() { if (st) TR.bridgeFall(st.bridges); }
export const PEOPLE = ['pwalk', 'cyclist'];
export { bearing } from './riverside.js';
