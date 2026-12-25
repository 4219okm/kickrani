/* What there is to do on the station square before the first street: two long granite ledges at the left of the way to slide along, and between
   them jets of water that leap over the way from both sides. Free ride only (room: 1). s: metres past exit 1 (js/course.js S), x to the right.
   The middle and the right of the way stay empty: that is where a first ride is led along (js/firstride.js). */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as TX from './tex.js';
import { uniforms as U } from './facade.js';
import { railTop } from './lines.js';

export const LEDGES = [{ s: 136, len: 24, x: -2.7 }, { s: 208, len: 30, x: -2.6 }], H = .5, JETS = { s0: 167, s1: 193, x: 5.2, up: 4.9, n: 12 };
const Y = CO.SLAB, W = .3;
let LIST = null;
// the ledges near the rider, as rails (js/lines.js)
export function ledges(dist) {
  if (!CO.roomsOn()) return []; LIST ??= LEDGES.map(l => ({ k: 'rail', kind: 'stone', name: '화강암 턱', d: CO.wrap(CO.S(l.s)), len: l.len, off: l.x, h: H, made: 1 }));
  const w = CO.wrap(dist), lap = dist - w, out = []; for (const q of LIST) if (q.d < w + 30 && q.d + q.len > w - 5) out.push({ ...q, d: q.d + lap }); return out;
}
const group = span => { const g = new THREE.Group(); Object.assign(g.userData, { own: 1, baked: 1, span, reuse: 1 }); return g; };
class Quads { constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  add(q, col, uv = [0, 0, 1, 0, 1, 1, 0, 1]) { const a = q[0], b = q[1], d = q[3], e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, k = this.p.length / 3; for (const v of q) { this.p.push(...v); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...col); } this.t.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.t, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; } }
let M = null;
function mats(uneven) {
  const grain = TX.canvasTex(128, 128, (g, w, h) => { const r = TX.rng(71); g.fillStyle = '#d9d5cc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < .3 ? 'rgba(70,66,62,.5)' : v < .6 ? 'rgba(250,248,242,.6)' : 'rgba(150,142,132,.5)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); } }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const stone = new THREE.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .74 }), steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .85, envMapIntensity: 1.2 });
  const wet = new THREE.MeshStandardMaterial({ color: 0x4a4640, transparent: true, depthWrite: false, roughness: .16, metalness: 0, envMapIntensity: 1.1, vertexColors: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, alphaMap: TX.canvasTex(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, '#9a9a9a'); q.addColorStop(.6, '#6a6a6a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, w); }) });
  // water in flight: clear strands that break up into drops the further they have come; lit by its nozzles after dark
  const jet = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), fog: false,
    vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 p = modelViewMatrix * vec4( position, 1. ); vF = clamp( ( - p.z - 90. ) / 60., 0., 1. ); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; varying float vF; uniform float uT, uDay; uniform vec3 uHaze;
float h1( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float n1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1., 0. ) ), f.x ), mix( h1( i + vec2( 0., 1. ) ), h1( i + 1. ), f.x ), f.y ); }
void main() { float s = floor( vU.x * .5 ), x = fract( vU.x * .5 ) * 2., t = vU.y, e = 1. - abs( x - 1. );
	float a = n1( vec2( x * 2.2 + s * 7., t * 26. - uT * 26. ) ), b = n1( vec2( x * 5. + s * 3., t * 70. - uT * 60. ) ), br = smoothstep( .1, .75, t );
	float d = smoothstep( 0., .9, e ) * mix( .5 + .5 * a, smoothstep( .42 + .12 * br, .8, a * .6 + b * .5 ), .3 + .7 * br );
	vec3 day = mix( uHaze * vec3( .72, .84, .94 ), vec3( .95, .98, 1. ), .15 + .75 * b * b ) * ( .72 + .5 * a ), nig = mix( vec3( 1., .74, .42 ), vec3( .5, .72, 1. ), t ) * ( .5 + .9 * a ) * ( 1. - .5 * t );
	gl_FragColor = vec4( mix( nig, day, clamp( uDay, 0., 1. ) ), d * ( 1. - vF ) * ( .5 - .08 * br ) );
	#include <colorspace_fragment>
}` });
  Object.assign(jet.uniforms, { uT: CITY.C.wind, uDay: U.uDay, uHaze: U.uHaze }); return M = { stone, steel, wet, jet };
}
// a ledge: blocks of granite, the front one and the last sloping up from the ground, edges of steel worn bright, a line of light in its foot
function ledge(st, me, l, z) {
  const us = []; for (let u = 0; u < l.len; u += u < 2.2 || u > l.len - 2.4 ? .55 : 1.2) us.push(u); us.push(l.len); const top = u => Y + Math.max(.015, railTop({ h: H, len: l.len, made: 1 }, u)), a = l.x - W, b = l.x + W, e = .05;
  for (let i = 0; i < us.length - 1; i++) { const u = us[i], v = us[i + 1], j = .02, y0 = top(u), y1 = top(v), Z = z(l.s + u), V = z(l.s + v), k = .4 + (i * 7 % 5) * .025, c = [k, k * .97, k * .95], d = c.map(q => q * .86), uv = (w, h0, h1) => [0, h0, 0, h1, (v - u) * .8, h1, (v - u) * .8, h0];
    st.add([[a + e, y0, Z], [b - e, y0, Z], [b - e, y1, V], [a + e, y1, V]], c, [0, 0, .5, 0, .5, (v - u) * .8, 0, (v - u) * .8]);
    st.add([[b, Y, Z], [b, Y, V], [b, y1 - e, V], [b, y0 - e, Z]], d, [0, 0, (v - u) * .8, 0, (v - u) * .8, .5, 0, .5]); st.add([[a, Y, V], [a, Y, Z], [a, y0 - e, Z], [a, y1 - e, V]], d, [0, 0, (v - u) * .8, 0, (v - u) * .8, .5, 0, .5]);
    if (y0 > Y + .2 && i % 2) for (const [x, s] of [[a, -1], [b, 1]]) { const q = x + s * .004, A = [q, Y, Z + j / 2], B = [q, Y, Z - j / 2], C = [q, y0 - e, Z - j / 2], D = [q, y0 - e, Z + j / 2]; st.add(s > 0 ? [A, B, C, D] : [B, A, D, C], [.22, .21, .2], [0, 0, .01, 0, .01, .01, 0, .01]); }
    for (const [x, s] of [[a, 1], [b, -1]]) { const x1 = x + s * e, A = [x, y0 + .006, Z], B = [x1, y0 + .006, Z], C = [x1, y1 + .006, V], D = [x, y1 + .006, V], g = [.78, .77, .74]; me.add(s > 0 ? [A, B, C, D] : [B, A, D, C], g); const E = [x - s * .004, y0 - e, Z], F = [x - s * .004, y1 - e, V], G2 = [x - s * .004, y1 + .006, V], H2 = [x - s * .004, y0 + .006, Z]; me.add(s > 0 ? [F, E, H2, G2] : [E, F, G2, H2], g); } }
}
export function pieces({ uneven } = {}) {
  let made = null; const s0 = LEDGES[0].s, len = LEDGES[1].s + LEDGES[1].len - s0;
  return [{ d: CO.S(s0), room: 1, make() {
    if (made) return { g: made, d0: CO.S(s0) }; const { stone, steel, wet, jet } = mats(uneven), g = made = group(len), z = s => s0 - s, st = new Quads(), me = new Quads(), wa = new Quads(), gr = new Quads(), { x: X, up, n } = JETS;
    for (const l of LEDGES) ledge(st, me, l, z);
    for (const l of LEDGES) for (let k = 0; k < 3; k++) { const s = l.s - 5.4 + k * 1.5, a = .36, t = .34, y = Y + .014; for (const e of [-1, 1]) { const P0 = [l.x, y, z(s + .5)], P1 = [l.x + e * a, y, z(s)], P2 = [l.x + e * a, y, z(s + t)], P3 = [l.x, y, z(s + .5 + t)]; gr.add(e > 0 ? [P0, P1, P2, P3] : [P1, P0, P3, P2], [1.05, .78, .2]); } }
    // the jets: from a slot in the paving at one side to the slot at the other, by turns
    for (const e of [-1, 1]) { const a = e * X - .16, b = e * X + .16; gr.add([[a, Y + .012, z(JETS.s0 - 1.4)], [b, Y + .012, z(JETS.s0 - 1.4)], [b, Y + .012, z(JETS.s1 + 1.4)], [a, Y + .012, z(JETS.s1 + 1.4)]], [.1, .1, .1]); for (let s = JETS.s0 - 1.3; s < JETS.s1 + 1.3; s += .3) gr.add([[a, Y + .02, z(s)], [b, Y + .02, z(s)], [b, Y + .02, z(s + .15)], [a, Y + .02, z(s + .15)]], [.5, .5, .5]); }
    for (let i = 0; i < n; i++) { const s = JETS.s0 + (JETS.s1 - JETS.s0) * i / (n - 1), e = i % 2 ? 1 : -1, m = 26, at = t => [e * X * (1 - 2 * t), Y + .03 + up * 4 * t * (1 - t), z(s)], w = t => .035 + .1 * t * t;
      for (const pl of [0, 1]) for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, A = at(t0), B = at(t1), w0 = w(t0), w1 = w(t1), nrm = t => { const dx = -2 * e * X, dy = up * 4 * (1 - 2 * t), l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }, [nx, ny] = nrm(t0), [mx, my] = nrm(t1), o = i * 4 + pl * 2, uv = [o, t0, o + 2 - 1e-3, t0, o + 2 - 1e-3, t1, o, t1];
        if (pl) wa.add([[A[0], A[1], A[2] + w0], [A[0], A[1], A[2] - w0], [B[0], B[1], B[2] - w1], [B[0], B[1], B[2] + w1]], [1, 1, 1], uv); else wa.add([[A[0] - nx * w0, A[1] - ny * w0, A[2]], [A[0] + nx * w0, A[1] + ny * w0, A[2]], [B[0] + mx * w1, B[1] + my * w1, B[2]], [B[0] - mx * w1, B[1] - my * w1, B[2]]], [1, 1, 1], uv); }
    }
    const mesh = (q, m, o = {}) => { const k = new THREE.Mesh(q.geo(), m); k.castShadow = !!o.cast; k.receiveShadow = !!o.recv; if (o.order) k.renderOrder = o.order; g.add(k); return k; };
    mesh(st, stone, { cast: 1, recv: 1 }); mesh(me, steel, { recv: 1 }); mesh(gr, stone, { recv: 1 }); mesh(wa, jet, { order: 3 });
    { const q = new Quads(); for (const e of [-1, 1]) q.add([[e * X - 1.3, Y + .016, z(JETS.s0 - 2)], [e * X + 1.3, Y + .016, z(JETS.s0 - 2)], [e * X + 1.3, Y + .016, z(JETS.s1 + 2)], [e * X - 1.3, Y + .016, z(JETS.s1 + 2)]], [1, 1, 1]); mesh(q, wet, { recv: 1, order: 1 }); }
    return { g, d0: CO.S(s0) };
  } }];
}
