/* 킥라니 — the coffee cups on the way, all of them in six draws (near, far, farthest, two lights, the rings) where each used to cost four of its own: a phone had a sixth of its draws
   in them. A cup in the street is only a marker (js/main.js addItem); how it turns, bobs and pulses is worked out there and stands in its group and its userData.fx.
   gather() is plain numbers (tests/unit/cups.test.mjs) */
export const CAP = 160;
// list: what stands in the street; c: the camera; at: the model's own place (a matrix, column by column); near: m within which the full model is drawn; s: the matrices to fill;
// see(x, y, z): does the lens see something there
export function gather(list, c, at, near, s, see = () => true) {
  const n = { near: 0, far: 0, last: 0, halo: 0, glow: 0, ring: 0 };
  const flat = (a, i, x, y, z, k) => { i *= 16; a.fill(0, i, i + 16); a[i] = a[i + 5] = a[i + 10] = k; a[i + 12] = x; a[i + 13] = y; a[i + 14] = z; a[i + 15] = 1; };
  for (const o of list) {
    if (o.t !== 'item' || o.kind !== 'coffee' || !o.g.visible) continue; const { position: p, userData: { fx: f } } = o.g; if (!see(p.x, p.y, p.z)) continue; if (n.halo === CAP) break;
    const k = o.g.scale.x, C = Math.cos(o.g.rotation.y) * k, S = Math.sin(o.g.rotation.y) * k, e = Math.hypot(p.x - c.x, p.z - c.z) / near, w = e > 2.5 ? 'last' : e > 1 ? 'far' : 'near', a = s[w], i = n[w]++ * 16;
    for (let q = 0; q < 4; q++) { const x = at[q * 4], y = at[q * 4 + 1], z = at[q * 4 + 2], l = q === 3 ? 1 : 0; a[i + q * 4] = C * x + S * z + p.x * l; a[i + q * 4 + 1] = y * k + p.y * l; a[i + q * 4 + 2] = -S * x + C * z + p.z * l; a[i + q * 4 + 3] = l; }
    flat(s.halo, n.halo++, p.x, p.y, p.z, f.h * k); flat(s.glow, n.glow++, p.x, p.y, p.z, 1.3 * k); if (f.on) flat(s.ring, n.ring++, p.x, p.y + f.low * k, p.z, f.r * k);
  }
  return n;
}
// a sprite's material for many at once: each turned to the lens at its own place, as large as its matrix says
function many(m) {
  const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('cups: ' + a); return s.replace(a, b); };
  m.onBeforeCompile = sh => { sh.vertexShader = swap(swap(sh.vertexShader, 'bendWay( modelMatrix[ 3 ].xyz )', 'bendWay( instanceMatrix[ 3 ].xyz )'),
    'vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );', 'vec2 scale = vec2( instanceMatrix[ 0 ].x );'); };
  m.customProgramCacheKey = () => 'cups'; return m;
}
export class Cups {
  // cup: { geo, mat, at } the model; far, last: its plainer shapes; halo, glow: the two sprites' materials; ringGeo, ring; near: m
  constructor(THREE, { cup, far, last, halo, glow, ringGeo, ring, near }) {
    this.g = new THREE.Group(); const M = new THREE.Matrix4(), F = new THREE.Frustum(), B = new THREE.Sphere(new THREE.Vector3(), 1.1); this.look = cam => { F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); return (x, y, z) => { B.center.set(x, y, z); return F.intersectsSphere(B); }; }; this.g.name = 'cups'; this.at = cup.at.elements; this.near = near; this.m = {}; const flat = new THREE.PlaneGeometry(1, 1); flat.userData.shared = 1;
    for (const [k, geo, mat] of [['near', cup.geo, cup.mat], ['far', far, cup.mat], ['last', last, cup.mat], ['ring', ringGeo, ring], ['halo', flat, many(halo)], ['glow', flat, many(glow)]]) {
      const m = this.m[k] = new THREE.InstancedMesh(geo, mat, CAP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.visible = false; m.center = new THREE.Vector2(.5, .5); m.name = k; this.g.add(m); }
    this.m.near.castShadow = true; this.m.ring.renderOrder = 2; this.s = Object.fromEntries(Object.entries(this.m).map(([k, m]) => [k, m.instanceMatrix.array]));
  }
  tick(list, cam) { const n = gather(list, cam.position, this.at, this.near, this.s, this.look(cam)); for (const k in n) { const m = this.m[k], a = m.instanceMatrix; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[k] * 16); a.needsUpdate = true; } } }
}
