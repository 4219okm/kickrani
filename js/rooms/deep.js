/* 킥라니 — below ground: what the car park, the underpass and the station's passage share (js/rooms/garage.js, under.js, metro.js).
   Down there no sun decides what is seen but the lamps, and those hang still. So their light is worked out once, when a piece is built, for
   every corner of every face (lamps, bounce, dark corners), and kept with the shape. What is drawn is then plain colour: no lights to
   reckon on a phone, and the light can be as rich as it likes. On top of that the shader adds what moves with the rider: the headlight, the lamps
   gliding over lacquer, lamps that wake as somebody comes, the shade under the wheels.
   A polished or wet floor is glass a little: the room is built once more upside down beneath it and shows through, the flatter one looks
   the more (js/bend.js bends both alike, so it holds round corners).

   const S = new Space({ id, art, floor, lamps... }) one per room; S.dig(P, d => {...}) builds a piece:
     d.S  what is always there (walls, ceiling, columns, cars): the cafe street's wall layers (KIT.W), tones, the room's own picture (ART)
     d.N  the same, only close by (small things)      d.F  the floor (KIT.G layers)      d.X  light laid over it (additive)
   Kinds of face, added to the layer: 0 lit by the lamps, GLOSS lacquer and steel (lamps glide over it), LIT shines by itself in its own colour,
   TUBE a lamp (eight times its colour); on a floor GLOSS is smooth stone in slabs; ART: a part of the room's picture (uv from S.pic(name)), + LIT / GLOSS as before */
import * as THREE from 'three';
import * as BEND from '../bend.js';
import { KIT } from '../promenade.js';
export const LIT = 32, TUBE = 64, GLOSS = 96, ART = 128;
const { G, W, GT, WT, hex, mul } = KIT, MAX = 4, lerpC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));   // MAX: the brightest light a corner can be given
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));

/* ---------- a kit that notes for every corner how wet it is (or what else its kind wants) and whether the floor shows it ---------- */
class Kit extends KIT.Kit {
  constructor(tiles, dc) { super(tiles); this.dc = dc; this.w = []; this.m = []; this.o = null; this.wet = 0; this.mir = 1; this.s = null; }
  vert(x, y, z, nx, ny, nz, c, u, v, l) { super.vert(x, y, z, nx, ny, nz, c, u, v, l); this.w.push(this.wet); this.m.push(this.mir); }
  // a profile drawn along the way from u0 to u1: pts [[x, y], ...], seen from its left side as one looks along: a floor from left to right, the
  // right wall upward, a ceiling from right to left. o.X, o.Y: what is added by u; step: metres between rows; round: the corners are smoothed;
  // col: one colour, or one for each stretch, or (stretch, row) -> colour
  run(u0, u1, pts, L, col, o = {}) {
    const step = o.step || 2, n = Math.max(1, Math.round((u1 - u0) / step)), m = pts.length - 1, X = o.X || (() => 0), Y = o.Y || (() => 0), floor = this.T === GT, N = [];
    for (let j = 0; j < m; j++) { const dx = pts[j + 1][0] - pts[j][0], dy = pts[j + 1][1] - pts[j][1], q = Math.hypot(dx, dy) || 1; N.push([-dy / q, dx / q, q]); }
    let arc = o.v0 || 0; const C = j => Array.isArray(L) ? L[j] : L;
    for (let j = 0; j < m; j++) {
      const a = pts[j], b = pts[j + 1], q = N[j], na = o.round && j ? [(q[0] + N[j - 1][0]) / 2, (q[1] + N[j - 1][1]) / 2] : q, nb = o.round && j < m - 1 ? [(q[0] + N[j + 1][0]) / 2, (q[1] + N[j + 1][1]) / 2] : q, l = C(j), t = this.T[l % 32], f = Array.isArray(col) && Array.isArray(col[0]) ? () => col[j] : typeof col === 'function' ? r => col(j, r) : () => col;
      for (let i = 0; i < n; i++) { const p = lerp(u0, u1, i / n), r = lerp(u0, u1, (i + 1) / n), k = this.p.length / 3, c = f(i);
        for (const [e, u, nn, s] of [[a, p, na, 0], [b, p, nb, 1], [b, r, nb, 1], [a, r, na, 0]]) { const x = e[0] + X(u), v = arc + s * q[2]; floor ? this.vert(x, e[1] + Y(u), this.dc - u, nn[0], nn[1], 0, c, x / t, -u / t, l) : this.vert(x, e[1] + Y(u), this.dc - u, nn[0], nn[1], 0, c, u / t, -v / t, l); }
        this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      arc += q[2]; }
  }
  // a box standing on the way's own measures: middle x, u; half sizes; with its upright sides cut every so many metres, so that light falls off on them
  post(x, u, hx, hz, ys, L, col, f = 'FRL') { const z = this.dc - u; for (let i = 0; i < ys.length - 1; i++) this.box(x - hx, x + hx, ys[i], ys[i + 1], z - hz, z + hz, Array.isArray(L) ? L[i] : L, Array.isArray(col[0]) ? col[i] : col, f); }
  // a part of the picture on a face: corners as quad has them (seen: left bottom, right bottom, right top, left top)
  pic(a, b, c, d, r, col = [1, 1, 1], kind = 0) { this.quad(a, b, c, d, ART + kind, col, [r[0], r[3], r[2], r[3], r[2], r[1], r[0], r[1]]); }
  // the same on a wall along the way (s: 1 it is on the right), standing across the way (0), or lying on the floor and read by who rides
  wallPic(s, x, u0, u1, y0, y1, r, col, kind) { const z0 = this.dc - u0, z1 = this.dc - u1; s > 0 ? this.pic([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], r, col, kind) : this.pic([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], r, col, kind); }
  signPic(x0, x1, y0, y1, u, r, col, kind) { const z = this.dc - u; this.pic([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], r, col, kind); }
  floorPic(x0, x1, u0, u1, y, r, col, kind) { const Y = typeof y === 'function' ? y : () => y; this.pic([x0, Y(u0), this.dc - u0], [x1, Y(u0), this.dc - u0], [x1, Y(u1), this.dc - u1], [x0, Y(u1), this.dc - u1], r, col, kind); }
}

/* ---------- the light a corner gets ---------- */
// from a tube between two points (its radiance the same all along), after the well-known sum over a line; b === a: a bulb
function shine(l, x, y, u, nx, ny, nz) {
  const ax = l.a[0] - x, ay = l.a[1] - y, az = u - l.a[2];   // z runs against u
  if (!l.len) { const q = ax * ax + ay * ay + az * az, r = Math.sqrt(q), c = (ax * nx + ay * ny + az * nz) / r; if (c <= 0 || r > l.r) return 0; return c / (q + .06) * (l.up === undefined ? 1 : l.up + (1 - l.up) * smooth(ay / r * 1.4 + .3)) * fade(r, l.r); }
  const tx = l.t[0], ty = l.t[1], tz = l.t[2], s0 = ax * tx + ay * ty + az * tz, s1 = s0 + l.len, dx = ax - tx * s0, dy = ay - ty * s0, dz = az - tz * s0, h = Math.max(.1, Math.hypot(dx, dy, dz)), near = Math.max(s0 > 0 ? s0 : s1 < 0 ? -s1 : 0, 0), r = Math.hypot(h, near); if (r > l.r) return 0;
  const h0 = Math.hypot(h, s0), h1 = Math.hypot(h, s1), i0 = s0 / h0, i1 = s1 / h1, c0 = h / h0, c1 = h / h1, F1 = (Math.atan2(s1, h) - Math.atan2(s0, h) + i1 * c1 - i0 * c0) / 2, F2 = (i1 * i1 - i0 * i0) / 2, e = (nx * dx + ny * dy + nz * dz) / h * F1 + (nx * tx + ny * ty + nz * tz) * F2;
  return e <= 0 ? 0 : e / h * (l.up === undefined ? 1 : l.up + (1 - l.up) * smooth(dy / h * 1.4 + .3)) * fade(r, l.r);
}
const fade = (r, m) => { const q = r / m; return (1 - q * q) ** 2; };

export class Space {
  /* o: id; ground(u): the floor's height; amb(x, yr, u, nx, ny, nz, out): light that comes from everywhere; dark: [[x, u, hx, hu, k], ...] what throws a soft shade on the floor;
        rows: up to 3 [x, half width, metres from one lamp to the next, share of it that shines, where the first begins] of lamps lacquer shows, at height rowH over the floor, how bright (rowK). rowCut: the first row (in the colour rowCol) shines up to there, the others from there on
        art: { size, list: [[name, x, y, w, h, draw(g, w, h)], ...] } the room's picture on a sheet of 1024; head: how strong the headlight; sense: [from, to, how dark asleep] lamps that wake */
  constructor(o) { Object.assign(this, { rows: [], rowH: 2.5, rowK: 5, head: 0, sense: [0, 0, 1], reach: 11, cell: 7, ...o }); this.lamps = []; this.dark = []; this.rects = {}; this.u = 0; this.U = { uArt: { value: null }, uHead: { value: new THREE.Vector4(0, 1, 0, 0) }, uHv: { value: new THREE.Vector3(0, -.1, -1) }, uEye: { value: new THREE.Vector3() }, uT: { value: 0 }, uU: { value: 0 }, uDay: { value: new THREE.Color(1, 1, 1) }, uSen: { value: new THREE.Vector4(...this.sense, this.cell) }, uRow: { value: [0, 1, 2].map(i => new THREE.Vector4(...(this.rows[i] || [0, 0, 1, 0]))) }, uRowS: { value: new THREE.Vector4(this.rowH, this.rowK, (this.rows[0] || [])[4] || 0, this.rowCut || 0) }, uRowA: { value: new THREE.Color(...(this.rowCol || [.96, 1, 1])) } }; if (o.art) for (const [n, x, y, w, h] of o.art.list) this.rects[n] = [(x + .5) / 1024, (y + .5) / 1024, (x + w - .5) / 1024, (y + h - .5) / 1024]; }
  pic(n) { const r = this.rects[n]; if (!r) throw new Error('no picture ' + n); return r; }
  // a lamp from a to b ([x, y, u] with y from the street), c: its light, r: how far it reaches, up: how much of it goes upward (undefined: all round)
  lamp(a, b, c, r, up) { const l = { a, b: b || a, c, r: r || this.reach, up, len: 0, t: [0, 0, 0] }; if (b) { const d = [b[0] - a[0], b[1] - a[1], a[2] - b[2]]; l.len = Math.hypot(...d); l.t = d.map(v => v / l.len); } this.lamps.push(l); return l; }

  mats() {
    if (this.M) return this.M; const f = k => { const o = { uniforms: {}, vertexShader: '', fragmentShader: '' }; k.onBeforeCompile(o); return o.uniforms; }, w = f(KIT.M.wall), g = f(KIT.M.ground), U = this.U;
    if (this.art) { const n = this.art.size || 1024, c = document.createElement('canvas'), s = n / 1024; c.width = c.height = n; const q = c.getContext('2d'); q.fillStyle = '#888'; q.fillRect(0, 0, n, n); for (const [, x, y, a, b, draw] of this.art.list) { q.save(); q.scale(s, s); q.beginPath(); q.rect(x, y, a, b); q.clip(); q.translate(x, y); draw(q, a, b); q.restore(); }
      const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; U.uArt.value = t; }
    const make = (kind, src, o) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...o }), n = src.uAvg.value.length; m.name = 'deep ' + this.id + ' ' + kind; m.userData.deep = 1;
      m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, { tA: src.tA, uAvg: src.uAvg });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tx; attribute vec4 lit; varying vec3 vTx, vCP, vN; varying vec4 vLit;').replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvTx = tx; vLit = vec4( lit.rgb * lit.rgb * ${MAX.toFixed(1)}, lit.a ); vCP = ( modelMatrix * vec4( position, 1. ) ).xyz; vN = normal;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision mediump sampler2DArray; varying vec3 vTx, vCP, vN; varying vec4 vLit; uniform sampler2DArray tA; uniform sampler2D uArt; uniform vec3 uAvg[ ${n} ]; uniform vec4 uHead, uSen, uRow[ 3 ], uRowS; uniform vec3 uHv, uEye, uDay, uRowA; uniform float uT, uU;
float h2( vec2 p ){ p = fract( p * vec2( 127.1, 311.7 ) ); p += dot( p, p.yx + 19.19 ); return fract( p.x * p.y ); }
float vn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + 1. ), f.x ), f.y ); }
// the lamps that have not woken yet: from uSen.x to uSen.y metres into the room they glow at uSen.z until somebody is near
float awake( float u ){ if ( u < uSen.x || u > uSen.y ) return 1.; float c = u / uSen.w, i = floor( c ), f = smoothstep( .35, .65, fract( c ) ), a = smoothstep( 46., 41., i * uSen.w - uU ), b = smoothstep( 46., 41., ( i + 1. ) * uSen.w - uU ); return mix( uSen.z, 1., mix( a, b, f ) ); }
float lampAt( vec2 p, float b ){ float s = 0.; for ( int i = 0; i < 3; i ++ ) { vec4 r = uRow[ i ]; if ( r.w <= 0. || uRowS.w > 0. && ( i == 0 ) != ( p.y < uRowS.w ) ) continue; float q = abs( fract( ( p.y - uRowS.z ) / r.z - r.w * .5 + .5 ) - .5 ) * r.z, e = b * 3.; s += smoothstep( r.y + b, r.y - b * .5, abs( p.x - r.x ) ) * smoothstep( r.w * r.z * .5 + e, r.w * r.z * .5 - e * .5, q ); } return s; }`)
          .replace('#include <color_fragment>', `#include <color_fragment>
	float tk = floor( vTx.z + .5 ), kd = floor( tk / 32. ), ly = tk - kd * 32., u0 = uU - vCP.z; vec3 al = diffuseColor.rgb, hd = vCP - uHead.xyz; float aw = awake( u0 );
	if ( kd > 3.5 ) { al *= texture2D( uArt, vTx.xy ).rgb; kd -= 4.; } else al *= texture( tA, vec3( vTx.xy, ly ) ).rgb * uAvg[ int( ly ) ];
	{ float hl = length( hd ), sp = pow( smoothstep( .66, 1., dot( hd, uHv ) / hl ), 2.2 ) * smoothstep( 1., 7., hl ), hc = max( 0., .18 - .82 * dot( hd, vN ) / hl ); vec3 li = vLit.rgb * aw + uDay * ( 1. - vColor.a ) + vec3( 1., .95, .85 ) * ( uHead.w * sp * hc / ( 1. + hl * hl * .012 ) * smoothstep( 0., 2., -hd.z ) );
	diffuseColor.rgb = kd > .5 && kd < 2.5 ? al * ( kd > 1.5 ? 8. * aw : 1. ) : al * li; }
${kind === 'floor' ? `	if ( kd > 2.5 ) { vec2 s = vec2( vCP.x + .6, u0 ) / 1.2, g = abs( fract( s ) - .5 ); float far = smoothstep( 34., 12., length( hd ) ); diffuseColor.rgb = vLit.rgb * mix( diffuseColor.rgb / max( vLit.rgb, vec3( .02 ) ), vColor.rgb * uAvg[ int( ly ) ], .8 ) * ( .86 + .28 * h2( floor( s ) ) ) * ( 1. - .42 * far * smoothstep( .485, .496, max( g.x, g.y ) ) ); }   // GLOSS on a floor: smooth slabs of 1.2 m
	{ float n1 = vn( vec2( vCP.x, u0 ) * .55 ), n2 = vn( vec2( vCP.x, u0 ) * 2.7 + 7. ); vec3 rv = normalize( vFogRay ); float F = .035 + .965 * pow( 1. - clamp( - rv.y, 0., 1. ), 4.6 );
	float gl = vLit.w < .5 ? vLit.w * 2. * ( .72 + .4 * n1 ) : mix( .22 + .3 * n1, 1., smoothstep( .47, .56, n1 * .7 + n2 * .3 + ( vLit.w - .75 ) * 1.6 ) );   // up to .5: evenly polished; above: puddles on a duller floor
	if ( vLit.w >= .5 ) diffuseColor.rgb *= 1. - .45 * smoothstep( .4, .56, n1 * .7 + n2 * .3 + ( vLit.w - .75 ) * 1.6 );
	vec2 q = vCP.xz - uHead.xz - vec2( 0., .35 ); float up = clamp( 1. - ( uHead.y - vCP.y - .9 ) * .55, 0., 1. ); diffuseColor.rgb *= 1. - .72 * up * exp( - q.x * q.x * 9. - q.y * q.y * 2.6 );
	diffuseColor.a = 1. - clamp( F * gl, 0., .92 ); }` : `	if ( kd > 2.5 ) { vec3 v = normalize( vCP - uEye ), r = reflect( v, normalize( vN ) ); float fc = abs( dot( v, normalize( vN ) ) ), F = ( .05 + .4 * pow( 1. - fc, 4. ) ) * smoothstep( .02, .3, fc ), yr = vLit.w * 3.;
		if ( r.y > .03 ) { float t = ( uRowS.x - yr ) / r.y; diffuseColor.rgb += ( uRowS.w > 0. && u0 > uRowS.w ? vec3( .96, 1., 1. ) : uRowA ) * F * uRowS.y * aw * lampAt( vec2( vCP.x + r.x * t, u0 - r.z * t ), .05 + t * .03 ) * smoothstep( 14., 7., t ); } diffuseColor.rgb += vLit.rgb * F * .25; }`}`);
      }; const key = 'deep' + kind + n; m.customProgramCacheKey = () => key;
      m.onBeforeRender = (r, sc, cam) => this.now(sc, cam); return m; };
    this.M = { wall: make('wall', w, {}), floor: make('floor', g, { transparent: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), shut: new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }) };
    return this.M;
  }
  // what moves with the rider, taken from their headlight as it stands in the scene
  now(sc, cam) {
    if (!sc.isScene) return; const t = performance.now(), q = sc.userData; if (t === this.was) return; this.was = t; const U = this.U, k = q.day ?? 1; U.uT.value = t / 1000 % 4096; U.uU.value = this.u; U.uDay.value.setRGB(...(this.dayAt ? this.dayAt(this.u, k) : lerpC([.05, .06, .1], this.dayCol || [2.6, 2.5, 2.3], k))); U.uEye.value.copy(cam.position); if (!this.hl || this.hl.parent !== sc) this.hl = sc.children.find(o => o.isSpotLight); const l = this.hl; if (!l) return;
    U.uHead.value.set(l.position.x, l.position.y, l.position.z, this.head); U.uHv.value.set((l.target.position.x - l.position.x) * .4, -1.1, l.target.position.z - l.position.z).normalize();
  }

  // a glow that hangs in an opening (corners as quad has them, brightest in the middle), and is gone as the rider comes to u0: from 'from' to 'to' metres before it
  veil(P, x0, x1, y0, y1, u, col, from = 40, to = 10) {
    const g = new THREE.BufferGeometry(), p = [], c = [], I = [], n = 6, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { p.push(lerp(x0, x1, i / n), lerp(y0, y1, j / m), 0); const k = .55 + .45 * Math.sin(Math.PI * i / n) * Math.sin(Math.PI * (.25 + .6 * j / m)); c.push(col[0] * k, col[1] * k, col[2] * k); if (i < n && j < m) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.renderOrder = 4; P.stand(o, 0, 0, u); P.tick(v => { const k = clamp((u - v - to) / (from - to), 0, 1); o.material.opacity = k; o.visible = k > .01; }); return o;
  }
  // something that moves, or stands by itself: its light goes by where its faces look. fn(kit): built round (0, 0, 0)
  loose(fn, li = (nx, ny) => .2 + .34 * Math.max(0, ny)) {
    const M = this.mats(), k = new Kit(WT, 0); fn(k); const n = k.p.length / 3; k.s = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const d = Math.floor(k.x[i * 3 + 2] / 32) % 4, v = d === 1 || d === 2 ? 255 : Math.min(255, Math.sqrt(li(k.n[i * 3], k.n[i * 3 + 1], k.n[i * 3 + 2], k.p[i * 3 + 1]) / MAX) * 255); k.s[i * 4] = k.s[i * 4 + 1] = k.s[i * 4 + 2] = v; k.s[i * 4 + 3] = clamp(k.p[i * 3 + 1] / 3, 0, 1) * 255; }
    const g = this.shape(k); g.userData.shared = 1; return new THREE.Mesh(g, M.wall);
  }
  /* ---------- a piece ---------- */
  dig(P, build) {
    const M = this.mats(), dc = P.dc, d = { P, S: new Kit(WT, dc), N: new Kit(WT, dc), F: new Kit(GT, dc), X: new Kit(Array(32).fill(1), dc), a: P.a, b: P.b, r: P.r, y: this.ground };
    d.S.shift = d.N.shift = d.F.shift = dc % 48; build(d); P.tick(u => { this.u = u; });
    const put = (g, m, order) => { const o = new THREE.Mesh(BEND.split(g, P.max), m); if (order) o.renderOrder = order; o.geometry.computeBoundingSphere(); return o; }, hw = u => P.line(u)[2];
    this.cull(d.S, hw); this.cull(d.N, hw); for (const k of [d.S, d.N, d.F]) this.bake(k); this.mirror(d.S);
    if (d.S.i.length) P.stand(put(this.shape(d.S), M.wall), 0, 0, dc); if (d.F.i.length) { const f = P.stand(put(this.shape(d.F), M.floor, -6), 0, 0, dc);
      // where the shade in corners is reckoned from the depth (gfx.js, not on a phone), the floor shuts off what is mirrored beneath it: else the mirrored ceiling's corners darken the floor
      if (this.shiny && !P.mob) P.stand(Object.assign(new THREE.Mesh(f.geometry, M.shut), { renderOrder: 8 }), 0, 0, dc); }
    if (d.N.i.length) { const l = new THREE.LOD(); l.addLevel(put(this.shape(d.N), M.wall), 0); l.addLevel(new THREE.Object3D(), P.mob ? 92 : 130); P.stand(l, 0, 0, dc); }
    if (d.X.i.length) P.stand(put(this.shape(d.X), M.glow, 3), 0, 0, dc);
  }
  // faces nobody riding there can ever see the front of are left out: a car's far side, a duct's back
  cull(k, hw) {
    const I = k.i, p = k.p, out = []; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, big = nx * nx + ny * ny + nz * nz > 1e-13, x = (p[a] + p[b] + p[c]) / 3, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3, u = k.dc - z, w = hw(u) + .4, g = this.ground(u); let see = false;
      if (big) for (const e of [-w, w]) { for (const h of [.7, 3.4]) { for (const q of [-1.5, 5, 70]) if (nx * (e - x) + ny * (g + h - y) + nz * q > 0) { see = true; break; } if (see) break; } if (see) break; }
      if (see) out.push(I[i], I[i + 1], I[i + 2]); }
    k.i = out;
  }
  bake(k) {
    const n = k.p.length / 3, out = k.s = new Uint8Array(n * 4), O = this.day ? k.o = new Uint8Array(n) : null, cells = new Map(), A = [0, 0, 0], q = v => Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / MAX) * 255)), C = 3, F = k.T === GT;
    const at = c => { let l = cells.get(c); if (!l) { const u0 = c * C, u1 = u0 + C; cells.set(c, l = this.lamps.filter(o => Math.min(o.a[2], o.b[2]) - o.r < u1 && Math.max(o.a[2], o.b[2]) + o.r > u0)); } return l; };
    const D = F ? this.dark.filter(o => o[1] + o[3] > k.dc - 60 && o[1] - o[3] < k.dc + 60) : [];
    for (let i = 0; i < n; i++) {
      const x = k.p[i * 3], y = k.p[i * 3 + 1], u = k.dc - k.p[i * 3 + 2], nx = k.n[i * 3], ny = k.n[i * 3 + 1], nz = k.n[i * 3 + 2], kind = Math.floor(k.x[i * 3 + 2] / 32) % 4, g = this.ground(u), yr = y - g; if (kind === 1 || kind === 2) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 255; out[i * 4 + 3] = clamp(k.w[i], 0, 1) * 255; continue; }
      if (O) O[i] = clamp(this.day(x, yr, u, nx, ny, nz), 0, 1) * 255;
      A[0] = A[1] = A[2] = 0; this.amb(x, yr, u, nx, ny, nz, A); let r = A[0], e = A[1], b = A[2];
      for (const l of at(Math.floor(u / C))) { const s = shine(l, x, y, u, nx, ny, nz); if (s) { r += l.c[0] * s; e += l.c[1] * s; b += l.c[2] * s; } }
      let s = 1; for (const o of D) { const a = Math.max(0, Math.abs(x - o[0]) - o[2]), c = Math.max(0, Math.abs(u - o[1]) - o[3]), t = a * a + c * c; if (t < 1) s = Math.min(s, 1 - o[4] * (1 - Math.sqrt(t))); }
      out[i * 4] = q(r * s); out[i * 4 + 1] = q(e * s); out[i * 4 + 2] = q(b * s); out[i * 4 + 3] = Math.round(clamp(kind === 3 && !F ? yr / 3 : k.w[i], 0, 1) * 255);
    }
  }
  // what stands over a polished floor, once more beneath it
  mirror(k) {
    if (!this.shiny) return; const I = k.i, map = new Map(), out = [], s = k.s, more = [], mo = [], put = v => { let j = map.get(v); if (j !== undefined) return j; j = k.p.length / 3; map.set(v, j); const u = k.dc - k.p[v * 3 + 2], g = this.ground(u); k.p.push(k.p[v * 3], 2 * g - k.p[v * 3 + 1], k.p[v * 3 + 2]); k.n.push(k.n[v * 3], -k.n[v * 3 + 1], k.n[v * 3 + 2]); k.c.push(k.c[v * 3], k.c[v * 3 + 1], k.c[v * 3 + 2]); let l = k.x[v * 3 + 2]; const kd = Math.floor(l / 32); if (kd === 3 || kd === 7) l -= 96; k.x.push(k.x[v * 3], k.x[v * 3 + 1], l); more.push(s[v * 4], s[v * 4 + 1], s[v * 4 + 2], s[v * 4 + 3]); if (k.o) mo.push(k.o[v]); return j; };
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (!k.m[a]) continue; const u = k.dc - k.p[a * 3 + 2]; if (!this.shiny(u)) continue; if (Math.max(k.p[a * 3 + 1], k.p[b * 3 + 1], k.p[c * 3 + 1]) < this.ground(u) + .02) continue; out.push(put(a), put(c), put(b)); }
    for (const v of out) I.push(v); const t = new Uint8Array(s.length + more.length); t.set(s); t.set(more, s.length); k.s = t; if (k.o) { const q = new Uint8Array(k.o.length + mo.length); q.set(k.o); q.set(mo, k.o.length); k.o = q; }
  }
  shape(k) {
    // only the corners that are still used
    const map = new Map(), use = [], I = k.i.map(v => { let j = map.get(v); if (j === undefined) { j = use.length; map.set(v, j); use.push(v); } return j; }), n = use.length, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), x = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4);
    use.forEach((v, i) => { for (let j = 0; j < 3; j++) { p[i * 3 + j] = k.p[v * 3 + j]; x[i * 3 + j] = k.x[v * 3 + j]; N[i * 4 + j] = Math.round(k.n[v * 3 + j] * 127); C[i * 4 + j] = clamp(Math.round(k.c[v * 3 + j] * 255), 0, 255); } C[i * 4 + 3] = k.o ? 255 - k.o[v] : 255; if (k.s) for (let j = 0; j < 4; j++) S[i * 4 + j] = k.s[v * 4 + j]; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('tx', new THREE.BufferAttribute(x, 3)); if (k.s) g.setAttribute('lit', new THREE.BufferAttribute(S, 4, true)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); return g;
  }
}

/* ---------- letters and signs for the rooms' pictures ---------- */
export const say = (g, t, x, y, size, col, o = {}) => { g.fillStyle = col; g.textAlign = o.at || 'center'; g.textBaseline = 'middle'; let s = size; const f = () => { g.font = `${o.w || 800} ${s}px "Noto Sans KR",sans-serif`; }; f(); while (o.max && g.measureText(t).width > o.max && s > 6) { s -= 1; f(); } g.fillText(t, x, y + s * .04); };
export const sheet = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
export const area = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
// an arrow, its middle at x, y, s long, turned by a (0: up)
export const arrow = (g, x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); area(g, c, [[0, -s / 2], [s * .36, -s * .1], [s * .13, -s * .1], [s * .13, s / 2], [-s * .13, s / 2], [-s * .13, -s * .1], [-s * .36, -s * .1]]); g.restore(); };
// somebody running through a door: the way out in an emergency, as it hangs in every building
export const runner = (g, x, y, s, c, back) => { const line = (w, ls) => { g.lineWidth = w; for (const l of ls) { g.beginPath(); l.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); } }; g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = c; g.fillRect(-46, -48, 92, 96); g.fillStyle = back; g.beginPath(); g.arc(8, -34, 10, 0, 7); g.fill(); g.strokeStyle = back; g.lineCap = g.lineJoin = 'round'; line(11, [[[4, -18], [-4, 8]], [[-4, 8], [14, 20], [8, 42]], [[-4, 8], [-18, 26], [-38, 26]]]); line(8, [[[4, -18], [-20, -10], [-28, 8]], [[4, -18], [22, -6], [34, -12]]]); g.restore(); };
