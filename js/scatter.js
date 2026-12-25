/* 킥라니 — light things a falling rider (or a boost) runs into fly off ahead and come to lie: a stack of crates bursts into its crates, a sign goes over and
   slides. Never a person, never an animal (js/rules.js). Plain numbers first (tests/unit/scatter.test.mjs), then the boxes of three.js, one draw for all */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
// n: how many pieces it bursts into (none: it goes as it is), of what half size (m) and which colours; w: how heavy, 1 a crate: the lighter the further
const CRATE = ['#3d6f9e', '#a8483c', '#4f7a4a', '#c08a34'], CARD = ['#b98d5e', '#a67c4e', '#c79f6e', '#8f6f4a'];
export const LIGHT = {
  crates: { n: 6, s: [.28, .14, .2], c: CRATE }, parcels: { n: 6, s: [.21, .15, .17], c: CARD }, boxes: { n: 4, s: [.22, .17, .2], c: ['#2f6f9a', '#c2473a', '#9a6b43', '#e4e0d4'] },
  cone: { w: .85 }, board: {}, bistro: { w: 1.5 }, stool: { w: .9 }, pouf: { w: 1.2 }, bins: { w: 1.4 }, case: {}, slip: { w: .85 }, wetsign: { w: .85 }, horse: { w: 1.1 }, hurdle: { w: .9 }, pebarrel: { w: 1.2 }, sacks: { w: 1.3 }, trays: { w: 1.6 }, cart: { w: 1.7 }, trolley: { w: 1.6 }, barrow: { w: 1.6 }, sweeper: { w: 1.8 }, lounger: { w: 1.5 }
};
export const isLight = t => !!LIGHT[t];
// the pieces of a thing hit at v m/s. dim: half its width, half its depth, its height; side: which way the rider goes off it (it goes the other); up: how hard it is
// sent up; R: a random number 0..1. A piece: its middle (x across, y over the ground, z behind), its speeds, how it is turned (rx, ry, rz) and turns, s its half sizes
export function pieces(t, dim, v, side = 1, up = 1, R = Math.random) {
  const L = LIGHT[t], w = L.w || 1, go = clamp(v, 8, 34) / Math.max(1, w), l = [];
  if (!L.n) { l.push({ x: 0, y: dim[2] / 2, z: 0, vx: -side * (1 + R() * 1.6) / w, vy: (2.6 + R()) * up / Math.sqrt(w), vz: -go * .55, rx: 0, ry: 0, rz: 0, wx: -(3 + R() * 2.5) / w, wy: (R() - .5) * 5 / w, wz: side * (R() * 2) / w, s: [dim[0], dim[2] / 2, dim[1]], whole: 1 }); return l; }
  for (let i = 0; i < L.n; i++) { const h = (i + .5) / L.n, a = R() - .5; l.push({ x: (i % 2 ? 1 : -1) * dim[0] * .5, y: Math.max(L.s[1], h * dim[2]), z: 0, vx: a * 5.5 - side * 1.1, vy: (1.4 + h * 3.2 + R()) * up, vz: -go * (.5 + R() * .25), rx: 0, ry: (R() - .5) * .3, rz: 0, wx: -(3 + R() * 7), wy: (R() - .5) * 8, wz: (R() - .5) * 8, s: L.s, c: L.c[i % L.c.length] }); }
  return l;
}
const lie = (b, k) => { const a = b[k], q = Math.round(a / (TAU / 4)) * TAU / 4; return q - a; };
// how high the middle of a piece lies when it rests as it is turned
export const rest = b => { const [x, y, z] = b.s, cx = Math.abs(Math.cos(b.rx)), sx = Math.abs(Math.sin(b.rx)), cz = Math.abs(Math.cos(b.rz)), sz = Math.abs(Math.sin(b.rz)); return y * cx * cz + z * sx + x * cx * sz; };
// one step. Over the ground: it flies and turns; on it: it bounces, slides out and falls onto the nearest of its sides. Still: 1 when nothing moves any more
export function stepPiece(b, dt) {
  if (b.still) return; b.vy -= 20 * dt; const air = Math.exp(-dt * 1.3); b.vx *= air; b.vz *= air; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt; const h = rest(b); if (b.y > h) return;
  b.y = h; if (b.vy < 0) b.vy = b.vy < -1.6 ? -b.vy * .32 : 0; const f = Math.exp(-dt * 3.4), n = Math.hypot(b.vx, b.vz), cut = Math.max(0, n - 15 * dt) / (n || 1); b.vx *= cut; b.vz *= cut; b.wy *= f;
  for (const [a, w] of [['rx', 'wx'], ['rz', 'wz']]) { const d = lie(b, a); b[w] += (d * 90 - b[w] * 11) * dt; }
  if (n < .15 && Math.abs(b.wx) + Math.abs(b.wz) < .12 && Math.abs(lie(b, 'rx')) + Math.abs(lie(b, 'rz')) < .03) b.still = 1;
}
// a side of a crate or a carton: a darker rim and a slot (or a strip of tape) across it
function sides(THREE) {
  const n = 32, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const rim = Math.min(x, y, n - 1 - x, n - 1 - y) < 2, slot = y > 18 && y < 23 && x > 6 && x < 25, v = rim ? 150 : slot ? 105 : 236 + (x * 7 + y * 13) % 18; d.set([v, v, v, 255], (y * n + x) * 4); }
  const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// what lies about: all boxes in one draw, the things that went whole in their own
export class Scatter {
  constructor(THREE, scene, cap = 40) {
    this.l = []; const m = this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ roughness: .82, map: sides(THREE) }), cap); this.cap = cap;
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
    this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.S = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.C = new THREE.Color();
  }
  // o: the thing (js/main.js dyn: g, t), at its place; its own group is moved where it stays whole
  toss(o, dim, v, side, up) {
    const g = o.g, P = pieces(o.t, dim, v, side, up); if (!P[0].whole) g.visible = false; let n = this.l.reduce((s, q) => s + (q.whole ? 0 : 1), 0);
    for (const b of P) { b.x += g.position.x; b.z += g.position.z; b.y0 = g.position.y; if (b.whole) { b.g = g; b.o = o; b.ry = g.rotation.y; } else if (++n > this.cap) break; this.l.push(b); }
  }
  clear() { this.l.length = 0; this.mesh.count = 0; this.mesh.visible = false; }
  // dz: metres ridden on; ground(z): how high the way lies there
  step(dt, dz, ground) {
    if (!this.l.length) return;
    for (const b of this.l) { b.z += dz; const fl = ground(b.z); if (b.y0 - fl > .2) { b.y += b.y0 - fl; b.still = 0; } b.y0 = fl; stepPiece(b, dt); }   // over a ledge it falls on
    this.l = this.l.filter(b => b.z < 30 && !(b.o && b.o.gone)); this.show();
  }
  show() {
    const { M, q, e, v, mesh } = this; let n = 0;
    for (const b of this.l) { q.setFromEuler(e.set(b.rx, b.ry, b.rz, 'YXZ')); if (b.whole) { v.set(0, -b.s[1], 0).applyQuaternion(q); b.g.rotation.set(b.rx, b.ry, b.rz, 'YXZ'); b.g.position.set(b.x + v.x, b.y0 + b.y + v.y, b.z + v.z); continue; }
      M.compose(v.set(b.x, b.y0 + b.y, b.z), q, this.S.set(...b.s)); mesh.setMatrixAt(n, M); mesh.setColorAt(n++, this.C.set(b.c)); }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  }
}
