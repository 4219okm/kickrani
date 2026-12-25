/* 킥라니 — what one recognises 판교 by. The walkway that rings the square at 판교역: a fat silver tube in diamond-shaped panels with a band of
   blue glass running round it, carried by round glass towers, and an arm of it that leaves the ring beside exit 1, runs along the way and
   swings over it to the offices on the other side. Further on: glass bridges from office to office over the road, forecourts of brick with
   pines and basins, the low shops with their round windows at the foot of the apartment towers.
   Places on the square are in s, metres past exit 1 (js/course.js), x to the right of the way. */
import * as THREE from 'three';
import * as CO from './course.js';
import * as CITY from './city.js';
import * as FC from './facade.js';

const { Build } = FC, Y = CO.SLAB, TAU = Math.PI * 2;
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const group = span => { const g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1; g.userData.span = span; return g; };
let M = null, MOB = false;

/* ---------- materials ---------- */
// folded metal in diamonds, 1.6 m long and 1.2 m high, each lying a hair differently: a picture and a normal map of 6.4 x 4.8 m
function diamonds() {
  const W = 512, H = 384, hs = (a, b) => { const v = Math.sin(((a % 8 + 8) % 8) * 12.9898 + ((b % 8 + 8) % 8) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); return [c, g, g.createImageData(W, H)]; };
  const [c1, g1, d1] = make(), [c2, g2, d2] = make(), hAt = (px, py) => { const a = px / W * 4, b = py / H * 4, p = a + b, q = a - b, fp = p - Math.floor(p), fq = q - Math.floor(q), e = Math.min(fp, 1 - fp, fq, 1 - fq); return { e, ip: Math.floor(p), iq: Math.floor(q), fp, fq, h: Math.min(1, e / .05) * .9 + (fp * (1 - fp) + fq * (1 - fq)) * .8 }; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = hAt(x, y), k = (y * W + x) * 4, r1 = hs(o.ip, o.iq), r2 = hs(o.ip + 3, o.iq + 5), dx = hAt(x + 1, y).h - hAt(x - 1, y).h, dy = hAt(x, y + 1).h - hAt(x, y - 1).h, j = Math.min(1, Math.max(0, (o.e - .008) / .016));
    const v = (214 + r1 * 30) * (.5 + .5 * j); d1.data[k] = v; d1.data[k + 1] = v * 1.005; d1.data[k + 2] = v * 1.015; d1.data[k + 3] = 255;
    const nx = -dx * 1.5 + (r1 - .5) * .13, ny = dy * 1.5 + (r2 - .5) * .13, l = Math.hypot(nx, ny, 1); d2.data[k] = (nx / l * .5 + .5) * 255; d2.data[k + 1] = (ny / l * .5 + .5) * 255; d2.data[k + 2] = (1 / l * .5 + .5) * 255; d2.data[k + 3] = 255;
  }
  g1.putImageData(d1, 0, 0); g2.putImageData(d2, 0, 0); const t = c => { const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; return q; }, map = t(c1), nor = t(c2); map.colorSpace = THREE.SRGBColorSpace; return [map, nor];
}
// the glass band of the gallery (kind 0), its round towers (1) and bridges (2): one sees in, and through to the glass on the far side
const GALLERY = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float len = vW.x, H = vW.y, sd = vW.z, kd = vW.w;
	vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .06 ) ); float drum = step( .5, kd ) * step( kd, 1.5 ), tw = step( 1.5, kd );
	float pw = drum > .5 ? 1.309 : 1.7, ph = drum > .5 ? 1.5 : H, mu = pt( q.x / pw + .03, .06, w.x / pw ), hz = drum > .5 ? pt( q.y / ph + .025, .05, w.y / ph ) : max( aa( .09 - q.y, w.y ), aa( .09 - H + q.y, w.y ) );
	if ( tw > .5 ) hz = max( hz, pt( q.y / 4.2 + .06, .12, w.y / 4.2 ) );
	float so = max( mu, hz ); vec3 c, sky = mix( uHaze, uZen, smoothstep( -.05, .6, V.y ) ), warm = mix( vec3( .9, .95, 1. ), vec3( 1., .86, .66 ), uNight ); float lamp = uDay * .18 + uNight * .95;
	if ( drum > .5 ) {   // round: the lift shaft in its middle, a white floor at every storey
		vec2 o = N.xz * 5., d = V.xz; float ll = max( length( d ), .02 ); d /= ll; float b = dot( o, d ), k = b * b - ( 25. - 3.2 ), tt = ( k > 0. && b < 0. ? - b - sqrt( k ) : max( - 2. * b, .05 ) ) / ll; float hit = k > 0. && b < 0. ? 1. : 0.;
		float st = 4.5, f = q.y / st, ty = ( V.y > 0. ? ( floor( f ) + 1. ) * st - .35 - q.y : floor( f ) * st - q.y ) / ( abs( V.y ) < 1e-3 ? 1e-3 : V.y ); if ( ty < 0. ) ty = .01;
		if ( ty < tt ) { vec2 hp = o + V.xz * ty; c = V.y > 0. ? vec3( .72 ) * ( uDay * .34 + lamp * .8 ) * warm + step( abs( length( hp ) - 3.6 ), .12 ) * lamp * 1.4 * warm : vec3( .5, .49, .46 ) * ( uDay * .5 + lamp * .4 ); }
		else { vec2 hp = o + V.xz * tt; float y = q.y + V.y * tt, an = atan( hp.y, hp.x ); if ( hit > .5 ) c = mix( vec3( .60, .62, .62 ), vec3( .16, .18, .2 ), step( abs( fract( an * .955 ) - .5 ), .22 ) * step( mod( y, st ), 2.3 ) ) * ( uDay * .42 + lamp * .7 ) * warm;
			else c = mix( sky * vec3( .62, .72, .70 ) + lamp * .1, vec3( .22, .24, .25 ) * ( uDay * .6 + lamp * .4 ), max( step( abs( fract( an * 3.82 ) - .5 ), .05 ), step( abs( fract( y / ph ) - .5 ), .04 ) ) ); }
	} else {   // a long room 7 m deep, windows on both sides, a strip of light along its ceiling
		float D = tw > .5 ? 4.6 : 7.2, top = tw > .5 ? 4.2 : H + .35, yy = tw > .5 ? mod( q.y, 4.2 ) : q.y + .35, ty = ( V.y > 0. ? top - yy : yy ) / max( abs( V.y ), 1e-3 ), tz = D / e.z, t = min( ty, tz ); vec3 h = vec3( q.x, yy, 0. ) + e * t;
		if ( ty < tz ) c = V.y > 0. ? vec3( .76 ) * ( uDay * .3 + lamp * .7 ) * warm + warm * lamp * 2. * step( abs( h.z - D * .5 ), .16 ) : vec3( .36, .37, .38 ) * ( uDay * .5 + lamp * .5 );
		else c = mix( mix( sky, uHaze * .4, smoothstep( .06, -.04, V.y ) ) * vec3( .50, .66, .74 ) + lamp * .12 * warm, vec3( .2 ) * ( uDay * .5 + lamp * .4 ), max( step( abs( fract( h.x / 1.7 ) - .5 ), .035 ), step( h.y, .4 ) ) );
		vec2 b = vec2( q.x + e.x * D * .45 / e.z, yy + e.y * D * .45 / e.z ); float g = hs( vec2( floor( b.x / 1.5 ), sd * 9. ) ), body = step( .7, g ) * step( abs( ( fract( b.x / 1.5 ) - .5 ) * 1.5 ), .2 ) * step( b.y, 1.7 ) * step( 0., b.y ); c = mix( c, mix( vec3( .06, .07, .09 ), vec3( .32, .28, .25 ), fract( g * 19. ) ) * ( uDay * .5 + lamp * .6 ), body );
	}
	vec2 id = vec2( floor( q.x / pw ), floor( q.y / ph ) ), be = ( vec2( hs( id + sd * 31. ), hs( id + 9.7 ) ) - .5 ) * .03 + vec2( fract( q.x / pw ) - .5, 0. ) * .02; vec3 n2 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), R = reflect( V, n2 ); float F0 = drum > .5 ? .13 : .22, F = F0 + ( 1. - F0 ) * pow( 1. - max( - dot( V, n2 ), 0. ), 5. );
	vec3 rf = mirror( R, q.x, N, T, sd ), tint = drum > .5 ? vec3( .80, .93, .90 ) : vec3( .34, .52, .60 ); float hot = max( dot( R, uSun ), 0. ); rf = rf * ( drum > .5 ? vec3( .9, 1., .98 ) : vec3( .52, .76, .86 ) ) + vec3( 1., .92, .78 ) * uDay * pow( hot, 1400. ) * 8.;
	gGl = 1. - so; diffuseColor.rgb = mix( vec3( .62, .65, .67 ), vec3( .01 ), gGl ); gGlow = ( c * tint * ( 1. - F ) + rf * F ) * gGl;
}`;
// white undersides and stone: a line of light and small lamps along the soffit (uv.x > 0: metres along, uv.y: across, only where the colour's blue says so)
function litWhite() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, envMapIntensity: 1.1, emissive: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FC.uniforms); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSU = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU; uniform float uDay, uNight;')
      .replace('#include <emissivemap_fragment>', `float sf = step( 100., vSU.x ), li = sf * smoothstep( .16, .10, abs( abs( vSU.y ) - 1.7 ) ), dl = sf * smoothstep( .2, .15, length( vec2( ( fract( vSU.x / 3.4 ) - .5 ) * 3.4, vSU.y ) ) );
	diffuseColor.rgb *= 1. - .22 * sf * step( abs( fract( vSU.x / 1.7 ) - .5 ), .008 ); totalEmissiveRadiance = diffuseColor.rgb * sf * ( uDay * .10 + uNight * .16 ) + vec3( 1., .88, .7 ) * ( li * ( uDay * .55 + uNight * 2.2 ) + dl * ( uDay * .5 + uNight * 2.6 ) );`);
  };
  m.customProgramCacheKey = () => 'litwhite'; return m;
}
export function init({ mob, water, pave }) {
  MOB = mob; const [map, normalMap] = diamonds();
  M = { skin: new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(.8, .8), color: 0xe4e7e9, roughness: .42, metalness: .12, envMapIntensity: 1.35 }), white: litWhite(), water, brick: pave,
    round: FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, emissive: 0xffffff }), {}, '', ROUND, 'round1'),
    glass: FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, metalness: .4, emissive: 0xffffff }), {}, '', GALLERY, 'gallery1') };
}

// the same metal, white and glass for the ring that is ridden (js/rooms/bridge.js); drum: one of its round towers
export const mats = () => M;
/* ---------- the tube ---------- */
// its section, half of it: how far out, how high above the soffit. The belly and the top are metal, the glass sits a hand's breadth back between them
const BELLY = [[2.5, 0], [3.05, .1], [3.5, .42], [3.8, .95], [3.92, 1.6], [3.92, 1.78]], TOP = [[3.92, 4.52], [3.86, 5.0], [3.6, 5.62], [3.1, 6.16], [2.35, 6.56], [1.3, 6.8], [0, 6.88]], GL = 3.78;
export const TUBE = { r: 3.92, h: 6.88 };
// smooth quads between two stations of a path. A, B: { x, z, nx, nz } (n: to its right), u: metres along; side: 1 right, -1 left
function strip(b, sec, A, B, ua, ub, y, side, v0 = 0) {
  const nor = sec.map((p, i) => { const a = sec[Math.max(0, i - 1)], c = sec[Math.min(sec.length - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; }); let v = v0; const o = b.p.length / 3;
  sec.forEach((p, i) => { if (i) v += Math.hypot(p[0] - sec[i - 1][0], p[1] - sec[i - 1][1]); for (const [S, u] of [[A, ua], [B, ub]]) { b.p.push(S.x + S.nx * p[0] * side, y + p[1], S.z + S.nz * p[0] * side); b.n.push(S.nx * nor[i][0] * side, nor[i][1], S.nz * nor[i][0] * side); b.t.push(u / 6.4, v / 4.8); if (b.k) b.c.push(...b.k); } });
  for (let i = 0; i < sec.length - 1; i++) { const k = o + i * 2; side > 0 ? b.i.push(k, k + 1, k + 3, k, k + 3, k + 2) : b.i.push(k, k + 3, k + 1, k, k + 2, k + 3); }
}
/* a tube along a path. at(t), t 0..1: [x, z]; y: its soffit; the ends of an open one run into the houses */
function tube(at, n, y, sk, wh, gl, closed, seed) {
  const P = []; for (let i = 0; i <= n; i++) P.push(at(i / n)); const st = P.map((p, i) => { const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], c = P[closed ? (i + 1) % n : Math.min(n, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); return { x: p[0], z: p[1], nx: -dz / l, nz: dx / l }; });
  let u = 0; for (let i = 0; i < n; i++) {
    const A = st[i], B = st[i + 1], ub = u + Math.hypot(B.x - A.x, B.z - A.z), pt = (S, o, h) => [S.x + S.nx * o, y + h, S.z + S.nz * o];
    for (const e of [-1, 1]) {
      strip(sk, BELLY, A, B, u, ub, y, e); strip(sk, TOP, A, B, u, ub, y, e, 6.6);
      const n3 = [(A.nx + B.nx) / 2 * e, 0, (A.nz + B.nz) / 2 * e], uv = e > 0 ? [u, 0, ub, 0, ub, 2.74, u, 2.74] : [ub, 0, u, 0, u, 2.74, ub, 2.74], q = e > 0 ? [pt(A, GL, 1.78), pt(B, GL, 1.78), pt(B, GL, 4.52), pt(A, GL, 4.52)] : [pt(B, -GL, 1.78), pt(A, -GL, 1.78), pt(A, -GL, 4.52), pt(B, -GL, 4.52)];
      gl.quad(...q, n3, uv); gl.w = gl.w || []; for (let c = 0; c < 4; c++) gl.w.push(100, 2.74, FC.hsh(seed + (e > 0 ? 1 : 2)), 0);
      wh.tint('#e9ebec'); for (const [h, up] of [[1.78, 1], [4.52, -1]]) { const a = pt(A, GL * e, h), b = pt(B, GL * e, h), c = pt(B, 3.92 * e, h), d = pt(A, 3.92 * e, h); wh.quad(...(e * up > 0 ? [a, b, c, d] : [d, c, b, a]), [0, up, 0], [0, 0, 0, 0, 0, 0, 0, 0]); }
    }
    wh.tint('#f3f4f3').quad(pt(A, -2.5, 0), pt(B, -2.5, 0), pt(B, 2.5, 0), pt(A, 2.5, 0), [0, -1, 0], [100 + u, -2.5, 100 + ub, -2.5, 100 + ub, 2.5, 100 + u, 2.5]); u = ub;
  }
}
// a round glass tower the tube rests on, 10 m across: stone foot, a white collar under the tube, a flat white lid above it
export function drum(x, z, y0, y1, gl, wh, seed) {
  const n = 24, R = 5, p = i => [x + Math.cos(i / n * TAU) * R, z + Math.sin(i / n * TAU) * R]; for (let i = 0; i < n; i++) gl.wall(p(i), p(i + 1), y0, y1, [31.4, y1, FC.hsh(seed), 1], i * 1.309);
  const disc = (r, a, b, c) => { wh.tint(c); const g = new THREE.CylinderGeometry(r, r, b - a, MOB ? 20 : 32).translate(x, (a + b) / 2, z); wh.add(g); }; const from = wh.t.length; disc(5.5, y0 - .02, y0 + .42, '#a9a498'); disc(5.3, y1, y1 + .55, '#eceeee'); disc(2.2, y1 + .55, y1 + 1.9, '#c9cdd0'); disc(5.16, 8.7, 9.25, '#e4e7e8'); wh.t.fill(0, from);
}
const RS = -66, SOF = 9.4;   // the ring's middle, and the height of the soffit over the road's level
const RX = 41, RZ = 32, CX = -1;
// the arm: out of the ring by the offices on the left, along the way, over it at about S(47), into the offices on the right. [x, s]
const ARM = [[-37.6, -50.5], [-31.5, -38], [-26.5, -22], [-23.6, -4], [-20.8, 12], [-15.4, 27], [-5, 39], [8, 46.5], [22, 50.5], [36, 51.5]];
const DRUMS = [[16, 49], [-22.4, 4], [28.4, -43], [-31, -89], [22, -93.5]];
const curve = new THREE.CatmullRomCurve3(ARM.map(([x, s]) => new THREE.Vector3(x, 0, -s)), false, 'centripetal');
const LINE = curve.getSpacedPoints(80).map(p => [p.x, -p.z]);
// is this spot on the square (x, s) at least m metres clear of the arm and the glass towers? (what is planted or stands about asks)
export const basinAt = (x, s, m) => Math.hypot(DRUMS[0][0] - x, DRUMS[0][1] - s) < 8.5 + m;   // the pool about the first glass tower (basin)
export const clear = (x, s, m) => !LINE.some(p => Math.hypot(p[0] - x, p[1] - s) < m + TUBE.r) && !DRUMS.some(p => Math.hypot(p[0] - x, p[1] - s) < m + 5.5);
export function ringPiece() {
  const g = group(260), sk = new Build(), wh = new Build(), gl = new Build(), at = s => -(s - RS);
  tube(t => [CX + Math.cos(t * TAU) * RX, Math.sin(t * TAU) * RZ], MOB ? 84 : 128, SOF, sk, wh, gl, true, 3);
  const pt3 = new THREE.Vector3(); tube(t => { curve.getPointAt(t, pt3); return [pt3.x, pt3.z + RS]; }, MOB ? 44 : 68, SOF, sk, wh, gl, false, 8);
  DRUMS.forEach(([x, s], i) => drum(x, at(s), Y, SOF + 8.1, gl, wh, i));
  const W = new Build(); for (const [x, s] of DRUMS.slice(0, 1)) basin(x, at(s), 5.6, 8.4, W, wh);
  g.add(sk.mesh(M.skin, true), wh.mesh(M.white, true), gl.mesh(M.glass, false, true)); if (W.p.length) g.add(W.mesh(M.water, false, true)); for (const m of g.children) m.layers.enable(1);   // seen from the sky too (js/main.js, airCam)
  return { g, d0: CO.S(RS) };
}
// the shadow of ring and arm on the painted ground (js/skycity.js; x east, y along the way), off: how far a metre of height throws it
export function shade(g, dx, dy) {
  const h = 13; g.lineWidth = TUBE.r * 2; g.lineCap = 'butt'; g.beginPath(); g.ellipse(CX + dx * h, RS + dy * h, RX, RZ, 0, 0, TAU); g.stroke(); g.beginPath(); LINE.forEach(([x, s], i) => g[i ? 'lineTo' : 'moveTo'](x + dx * h, s + dy * h)); g.stroke();
}
// a round basin about a glass tower
function basin(x, z, r0, r1, W, wh) {
  const n = 28, p = (i, r) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r], from = wh.t.length; wh.tint('#8f8b82');
  for (let i = 0; i < n; i++) { const [ax, az] = p(i, r0), [bx, bz] = p(i + 1, r0), [cx, cz] = p(i + 1, r1), [dx, dz] = p(i, r1), y = Y + .3; W.quad([dx, y, dz], [ax, y, az], [bx, y, bz], [cx, y, cz], [0, 1, 0]);
    const mx = (cx + dx) / 2, mz = (cz + dz) / 2, L = Math.hypot(cx - dx, cz - dz); wh.box(mx, Y, Y + .42, mz, L / 2 + .02, .2, (cx - dx) / L, (cz - dz) / L); }
  wh.t.fill(0, from);
}

/* ---------- glass bridges from office to office over the road ---------- */
// d: metres along the course; x0, x1: the fronts they join (js/pangyo.js); y: the soffit; kind: a glass box, one of two storeys behind white crossed bars, a silver tube like the ring's
const SPANS = [{ d: 5562, x0: -22.1, x1: 13.2, y: 12.4, kind: 0 }, { d: 5848, x0: -22.4, x1: 17.2, y: 15.2, kind: 1 }, { d: 6008, x0: -24.8, x1: 13.1, y: 13.6, kind: 2 }];
function spanPiece({ x0, x1, y, kind, d }) {
  const g = group(8), wh = new Build(), gl = new Build(), sk = new Build(), mid = (x0 + x1) / 2, hw = (x1 - x0) / 2, hd = 2.5, flush = () => { const n = wh.t.length; return () => wh.t.fill(0, n); };
  if (kind === 2) { tube(t => [x0 - .4 + t * (x1 - x0 + .8), Math.sin(t * Math.PI) * -1.6], 14, y, sk, wh, gl, false, d); g.add(sk.mesh(M.skin, true)); }
  else {
    const H = kind ? 8.4 : 4.2, n = Math.ceil(hw * 2 / 6), done = flush();
    for (const e of [1, -1]) { const a = [e > 0 ? x1 : x0, e * hd], b = [e > 0 ? x0 : x1, e * hd]; gl.wall(a, b, 0, H, [hw * 2, H, FC.hsh(d + e), 2]); }
    for (let i = 1; i < gl.p.length; i += 3) gl.p[i] += y + .6;
    wh.tint('#e8ebec').bar(mid, y + .6 + H, y + 1.3 + H, 0, hw, hd + .25); wh.tint('#b9c0c4').bar(mid, y + .12, y + .6, 0, hw, hd + .3); if (kind) wh.tint('#eef0f0').bar(mid, y + 4.55, y + 5.05, 0, hw, hd + .14);
    if (kind) for (const e of [1, -1]) for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, z = e * (hd + .3); for (const [p, q] of [[a, b], [b, a]]) { const y0 = y + .6, y1 = y + .6 + H, L = Math.hypot(q - p, y1 - y0), nx = -(y1 - y0) / L * .15, ny = (q - p) / L * .15; const Q = [[p - nx, y0 - ny, z], [q - nx, y1 - ny, z], [q + nx, y1 + ny, z], [p + nx, y0 + ny, z]], cw = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]); wh.tint('#f4f5f5').quad(...(cw * e > 0 ? Q : Q.reverse()), [0, 0, e]); } }
    done(); wh.tint('#f3f4f3').quad([x0, y + .06, -hd], [x1, y + .06, -hd], [x1, y + .06, hd], [x0, y + .06, hd], [0, -1, 0], [100, -2.5, 100 + hw * 2, -2.5, 100 + hw * 2, 2.5, 100, 2.5]);
  }
  g.add(wh.mesh(M.white, true), gl.mesh(M.glass, true, false)); return { g, d0: d };
}

/* ---------- a white arch footbridge high over 분당내곡로: the sign of that leg ---------- */
const ARCHES = [{ d: 5056, x0: -23.6, x1: 14, y: 8.8 }];
function archPiece({ d, x0, x1, y }) {
  const g = group(24), wh = new Build(), gl = new Build(), mid = (x0 + x1) / 2, hw = (x1 - x0) / 2, hd = 2.1, N = MOB ? 18 : 28, S = MOB ? 6 : 8;
  const face = (n, pts) => { const [p, q, s] = pts, ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = s[0] - p[0], by = s[1] - p[1], bz = s[2] - p[2]; wh.quad(...((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] < 0 ? [...pts].reverse() : pts), n, [0, 0, 0, 0, 0, 0, 0, 0]); };
  wh.tint('#eff1f1').bar(mid, y + .02, y + .75, 0, hw + 1.6, hd); wh.tint('#cfd3d4'); for (const e of [-1, 1]) { wh.bar(mid, y + 1.78, y + 1.86, e * (hd - .1), hw + 1.6, .05); wh.bar(mid, y + 1.3, y + 1.33, e * (hd - .1), hw + 1.6, .02); for (let x = x0; x <= x1; x += 1.9) wh.box(x, y + .75, y + 1.8, e * (hd - .1), .035, .035); }
  // two ribs that lean together over the middle, with hangers down to the deck
  const rib = (t, e) => { const u = t * 2 - 1; return [mid + u * (hw + .4), y + .3 + 9.4 * (1 - u * u), e * (hd + .25 - 1.75 * (1 - u * u))]; }; wh.tint('#f6f7f7');
  for (const e of [-1, 1]) { for (let i = 0; i < N; i++) { const A = rib(i / N, e), B = rib((i + 1) / N, e), R = q => .42 + .16 * Math.abs(q * 2 - 1), fr = t => { const p = rib(Math.max(0, t - .01), e), q = rib(Math.min(1, t + .01), e), T = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), U = new THREE.Vector3(0, 0, 1).cross(T).normalize(); return [U, T.clone().cross(U)]; }, FA = fr(i / N), FB = fr((i + 1) / N);
      for (let j = 0; j < S; j++) { const a = j / S * TAU, b = (j + 1) / S * TAU, m = (a + b) / 2, P = (C, F, r, w) => [0, 1, 2].map(k => C[k] + (F[0].getComponent(k) * Math.cos(w) + F[1].getComponent(k) * Math.sin(w)) * r), n = [0, 1, 2].map(k => FA[0].getComponent(k) * Math.cos(m) + FA[1].getComponent(k) * Math.sin(m)); face(n, [P(A, FA, R(i / N), a), P(B, FB, R((i + 1) / N), a), P(B, FB, R((i + 1) / N), b), P(A, FA, R(i / N), b)]); } }
    for (let i = 2; i < 15; i++) { const [x, h, z] = rib(i / 16, e), dz = e * hd - z, L = Math.hypot(h - y - .7, dz); face([0, 0, e], [[x - .03, y + .7, z + dz], [x + .03, y + .7, z + dz], [x + .03, h, z], [x - .03, h, z]]); face([0, 0, -e], [[x - .03, y + .7, z + dz], [x + .03, y + .7, z + dz], [x + .03, h, z], [x - .03, h, z]]); } }
  // a glass lift and a flight of stairs at each end
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const c = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [x + s * 1.6 + a * 1.35, b * 1.35]), o = FC.ring(c.flat()); o.forEach((a, i) => gl.wall(a, o[(i + 1) % 4], .1, y + 4.2, [2.7, y + 4.2, FC.hsh(d + i), 2])); wh.tint('#e9ecec'); for (const [a, b] of c) wh.box(a, .1, y + 4.3, b, .12, .12); wh.box(x + s * 1.6, y + 4.2, y + 4.6, 0, 1.7, 1.7, 1, 0, true);
    const n = 28, run = 15.5, z0 = -hd, xa = x - .9, xb = x + .9, h = y + .75; for (let i = 0; i < n; i++) { const za = z0 - run * i / n, zb = z0 - run * (i + 1) / n, ya = h - (h - .16) * i / n, yb = h - (h - .16) * (i + 1) / n; wh.tint('#8f9290'); face([0, 1, 0], [[xa, yb, za], [xb, yb, za], [xb, yb, zb], [xa, yb, zb]]); wh.tint('#6d706f'); face([0, 0, -1], [[xa, yb, za], [xb, yb, za], [xb, ya, za], [xa, ya, za]]); if (i % 4 === 0) { const zc = z0 - run * (i + 4) / n, yc = h - (h - .16) * (i + 4) / n, lo = v => Math.max(.1, v - .55); wh.tint('#eceeee'); for (const q of [xa, xb]) for (const e of [-1, 1]) face([e, 0, 0], [[q + e * .05, lo(ya), za], [q + e * .05, lo(yc), zc], [q + e * .05, yc + .25, zc], [q + e * .05, ya + .25, za]]); face([0, -1, 0], [[xa, lo(ya), za], [xb, lo(ya), za], [xb, lo(yc), zc], [xa, lo(yc), zc]]); wh.tint('#cfd3d4'); for (const q of [xa, xb]) for (const e of [-1, 1]) face([e, 0, 0], [[q + e * .03, ya + .98, za], [q + e * .03, yc + .98, zc], [q + e * .03, yc + 1.06, zc], [q + e * .03, ya + 1.06, za]]); } }
  }
  wh.t.fill(0); wh.tint('#f3f4f3').quad([x0 - 1, y, -hd], [x1 + 1, y, -hd], [x1 + 1, y, hd], [x0 - 1, y, hd], [0, -1, 0], [100, -2.1, 102 + hw * 2, -2.1, 102 + hw * 2, 2.1, 100, 2.1]);
  g.add(wh.mesh(M.white, true), gl.mesh(M.glass, false, true)); return { g, d0: d };
}

/* ---------- forecourts: brick with grey bands, pines, basins, steps ---------- */
// side, d0..d1, near..far: metres out from the road's middle; deep: the front stands well back, so the court steps up to it
const COURTS = [{ side: -1, d0: 5322, d1: 5380, near: 20.1, far: 24.7 }, { side: -1, d0: 5470, d1: 5534, near: 20.1, far: 34.3, deep: 1 }, { side: 1, d0: 5834, d1: 5876, near: 10.9, far: 17 }, { side: 1, d0: 5912, d1: 5954, near: 10.9, far: 15 }, { side: 1, d0: 6109, d1: 6184, near: 10.9, far: 17.1 }];
const PINES = [];
function pine(k) {   // a red pine as they stand before offices here: a bare leaning trunk, flat clouds of needles at the top of it
  if (PINES[k]) return PINES[k]; const r = lcg(k * 77 + 5), H = 6 + r() * 1.8, a = r() * TAU, lean = .5 + r() * .7, pts = [0, .25, .5, .75, 1].map((t, i) => new THREE.Vector3(Math.cos(a) * lean * t * (1 + .5 * Math.sin(t * 5)) + (i % 2 ? .16 : -.1), H * t, Math.sin(a) * lean * t)), c = new THREE.CatmullRomCurve3(pts), wood = new Build(), puffs = [];
  const limb = (cv, n, r0, r1) => { const g = new THREE.TubeGeometry(cv, n, 1, MOB ? 5 : 7), p = g.attributes.position, m = MOB ? 6 : 8; for (let i = 0; i <= n; i++) { const q = cv.getPointAt(i / n), w = r0 + (r1 - r0) * i / n; for (let j = 0; j < m; j++) { const o = i * m + j; p.setXYZ(o, q.x + (p.getX(o) - q.x) * w, q.y + (p.getY(o) - q.y) * w, q.z + (p.getZ(o) - q.z) * w); } } wood.add(g); };
  wood.tint('#8a5a40'); limb(c, 8, .19, .08); for (let i = 0; i < 7; i++) { const t = i < 2 ? .98 : .55 + .07 * i, p = c.getPoint(t), an = a + i * 2.4, R = i < 2 ? .3 : 1.5 - t * .5 + r() * .5, e = p.clone().add(new THREE.Vector3(Math.cos(an) * R, .45 + r() * .3, Math.sin(an) * R)); if (i > 1) limb(new THREE.QuadraticBezierCurve3(p, p.clone().lerp(e, .5).setY(p.y + .05), e), 3, .06, .03); puffs.push([e.x, e.y + .15, e.z, .30 + r() * .14, r() * 6]); }
  return PINES[k] = { wood, puffs };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
function plantPines(list, tr) {   // list: [x, y, z, k, scale]; their wood goes into the court's own mesh, all the needles into one draw
  let n = 0; for (const q of list) n += pine(q[3] % 5).puffs.length; const geo = CITY.crown(4), m = new THREE.InstancedMesh(geo, CITY.C.hedge, n); geo.userData.shared = 1; let i = 0;
  for (const [x, y, z, k, s] of list) { const { wood, puffs } = pine(k % 5), o = tr.p.length / 3; for (let v = 0; v < wood.p.length; v += 3) { tr.p.push(x + wood.p[v] * s, y + wood.p[v + 1] * s, z + wood.p[v + 2] * s); tr.n.push(wood.n[v], wood.n[v + 1], wood.n[v + 2]); tr.c.push(wood.c[v], wood.c[v + 1], wood.c[v + 2]); tr.t.push(0, 0); } for (const v of wood.i) tr.i.push(v + o);
    for (const p of puffs) { m.setMatrixAt(i, _m.compose(_p.set(x + p[0] * s, y + p[1] * s, z + p[2] * s), _q.setFromAxisAngle(_up, p[4]), _s.set(p[3] * s, p[3] * s * .42, p[3] * s))); m.setColorAt(i++, _c.setRGB(.46 + p[3] * .3, .66, .5)); } }
  m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = CITY.C.hedge.userData.depth; m.computeBoundingSphere(); return m;
}
function courtPiece({ side, d0, d1, near, far, deep }) {
  const g = group(d1 - d0), pv = new Build(), tr = new Build(), W = new Build(), L = d1 - d0, X = a => side * a, y = .17, r = lcg(d0), pines = [], rect = (a, b, z0, z1, h, tile) => { const x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b)), n = Math.ceil((z1 - z0) / 10); for (let i = 0; i < n; i++) pv.rect(x0, x1, z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n, h, tile); };
  pv.tint('#ffffff'); rect(near, deep ? far - 7 : far, -L, 0, y, 2.4); pv.tint('#6f6d6c'); for (let z = -3; z > -L; z -= 9) rect(near, deep ? far - 7 : far, z - .45, z + .45, y + .006, 2.4); rect(near, near + .5, -L, 0, y + .004, 2.4);
  if (deep) { tr.tint('#b9b3a8'); for (let i = 0; i < 3; i++) tr.bar(X(far - 7 + .2 + i * .36), 0, y + .11 * (i + 1), -L / 2, L / 2 - .5, .2 + (i === 2 ? 0 : .02), 0, -1); pv.tint('#ddd8d0'); rect(far - 6.1, far, -L + .5, -.5, y + .33, 2.4); tr.tint('#a9a399').bar(X(far - 6.05), 0, y + .325, -L / 2, L / 2 - .5, .1, 0, -1); }
  // a long basin in its rim, pines in beds of low green between them, benches: kept clear of the middle, where the door is
  const bx = deep ? near + 3.6 : (near + far) / 2 + .2, bw = deep ? 1.7 : Math.min(1.15, (far - near) * .22);
  const basinAt = (za, zb) => { tr.tint('#8b867d'); const zc = (za + zb) / 2, hl = (zb - za) / 2; for (const e of [-1, 1]) { tr.box(X(bx) + e * bw, 0, y + .42, zc, .14, hl + .14); tr.box(X(bx), 0, y + .42, zc + e * hl, bw, .14); } W.quad([X(bx) - bw, y + .32, zb], [X(bx) + bw, y + .32, zb], [X(bx) + bw, y + .32, za], [X(bx) - bw, y + .32, za], [0, 1, 0]); };
  const bed = z => { tr.tint('#a7a196').box(X(bx), 0, y + .38, z, bw + .1, 2.1); tr.tint('#4a5a34').box(X(bx), y + .38, y + .44, z, bw - .08, 1.92); for (const e of [-1, 1]) pines.push([X(bx) + (r() - .5) * .5, y + .4, z + e * (.9 + r() * .4), Math.floor(r() * 5), .82 + r() * .3]); };
  const seat = z => { tr.tint('#7a5136').box(X(bx), y + .4, y + .47, z, .28, 1.1); tr.tint('#4b4e52'); for (const e of [-1, 1]) tr.box(X(bx), y, y + .4, z + e * .8, .22, .05); };
  for (let z = -4; z > -L + 4; z -= 15) { const m = Math.abs(z - 4 + L / 2) < 7 && !deep; if (!m) bed(z); if (z - 9.4 > -L && Math.abs(z - 6.5 + L / 2) > 6) (Math.round(z / 15) % 2 ? basinAt(z - 11.2, z - 3.4) : (seat(z - 5), seat(z - 8.4))); }
  if (deep) for (let z = -10; z > -L + 6; z -= 15) pines.push([X(far - 9.2), y, z, Math.floor(r() * 5), 1 + r() * .2]);
  g.add(pv.mesh(M.brick, false, true)); if (W.p.length) g.add(W.mesh(M.water, false, true)); if (pines.length) g.add(plantPines(pines, tr)); g.add(tr.mesh(FC.trimMat(), true, true)); return { g, d0 };
}

/* ---------- the low shops at the foot of the towers: glass below, a row of great round-cornered windows in pale frames above ---------- */
const SHOPS = [{ side: -1, d0: 900, d1: 968, near: 21.6, far: 33.6, no: 0 }, { side: -1, d0: 2612, d1: 2684, near: 21.6, far: 36, no: 1 }, { side: -1, d0: 3244, d1: 3308, near: 21.6, far: 34, no: 2 }, { side: -1, d0: 3434, d1: 3536, near: 21.4, far: 30.6, no: 3 }];
const ROUND = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z; vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .08 ) ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, N ) );
	vec3 nA = texture2D( tGNoise, vec2( q.x / 7. + sd, q.y / 60. ) ).rgb; float foot = step( q.y, 4.4 ), n = max( floor( ( L - 1. ) / 7.4 + .5 ), 1. ), bw = ( L - 1. ) / n, bu = ( q.x - .5 ) / bw, bi = floor( bu ); vec2 p = vec2( ( bu - bi - .5 ) * bw, q.y - mix( 8., 1.95, foot ) ), hf = mix( vec2( bw * .5 - .62, 2.75 ), vec2( bw * .5 - .34, 1.75 ), foot ); float R = mix( .75, .45, foot ), rr = mix( 1.15, .08, foot ), wide = max( w.x, w.y );
	#define SD( a ) ( length( max( abs( a ) - hf + rr, 0. ) ) + min( max( abs( ( a ).x ) - hf.x + rr, abs( ( a ).y ) - hf.y + rr ), 0. ) - rr )
	float wob = ( 1. - foot ) * .13 * sin( p.y * 2.6 + bi ), d0 = SD( p + vec2( sign( p.x ) * wob, 0. ) ); vec2 g = p + R * e.xy / e.z; float d1 = SD( g ), lit = 1.; if ( s.z > .02 ) { vec2 o = g + R * s.xy / s.z; lit = aa( - SD( o ), wide + .06 ); }
	float into = step( 0., bu ) * step( bu, n ) * step( q.y, 11.4 ), hole = aa( - d0, wide ) * into, gin = aa( - d1, wide ), rim = aa( .42 - d0, wide ) * ( 1. - hole ) * ( 1. - foot ) * into;
	vec3 st = mix( vec3( .50, .48, .44 ), vec3( .56, .55, .52 ), hs( floor( q / vec2( 1.4, .7 ) ) ) ) * ( .85 + .3 * nA.g ) * ( 1. - .3 * max( pt( q.x / 1.4, .012, w.x / 1.4 ), pt( q.y / .7, .02, w.y / .7 ) ) ), wall = mix( st, vec3( .74, .72, .66 ), rim ); wall = mix( wall, vec3( .30, .28, .26 ), aa( .18 - abs( q.y - 4.75 ), w.y ) );
	vec3 rev = mix( vec3( .70, .68, .62 ), vec3( .25 ), foot ) * mix( .5, .9, step( g.y, 0. ) ); vec2 cw = vec2( mix( 1.05, 1.9, foot ), mix( 1.7, 9., foot ) ), gq = ( g + vec2( 0., .3 ) ) / cw; float fm = max( pt( gq.x + .03, .06, w.x / cw.x ), pt( gq.y + .02, .04, w.y / cw.y ) );
	gGl = hole * gin * ( 1. - fm ); gGlow = vec3( 0. ); diffuseColor.rgb = mix( mix( wall, mix( rev, vec3( .16, .15, .14 ), gin ), hole ), vec3( .015 ), gGl );
	if ( gGl > .01 ) { vec2 id = vec2( bi, foot * 7. ) + floor( sd * 71. ); vec3 rm = vec3( bw, hf.y * 2., 8. ); vec3 c = inside( vec2( g.x + bw * .5, g.y + hf.y ), e, rm, id, 1., 0. ), k = mix( vec3( 1.25, .98, .68 ), vec3( 1.1, 1., .86 ), hs( id + 3. ) );
		if ( foot > .5 ) { vec2 b = vec2( g.x, g.y + hf.y ) + e.xy * 1.6 / e.z, c2 = floor( b * vec2( 2.2, 1.7 ) ); float gd = hs( c2 + id ); c = mix( c, mix( vec3( .55, .42, .3 ), mix( vec3( .8, .75, .62 ), vec3( .25, .32, .26 ), hs( c2 + 5. ) ), gd ) * ( uDay * .28 + .22 + uNight * .5 ), step( b.y, 1.5 ) * step( .3, gd ) ); }
		vec2 be = ( vec2( hs( floor( gq ) + id ), hs( floor( gq ) + id + 9.7 ) ) - .5 ) * .03; vec3 n2 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), Rr = reflect( V, n2 ); float F = mix( .22, .07, foot ); F += ( 1. - F ) * pow( 1. - max( - dot( V, n2 ), 0. ), 5. );
		gGlow = ( c * k * 1.25 * ( 1. - F ) + mirror( Rr, q.x, N, T, sd ) * F ) * gGl; }
}`;
export const signs = { quads: null, mat: null };   // the shops' boards, lent by js/street.js: quads(build, at, i, y0, h, t, w, n) lays board i at t metres along
function shopPiece({ side, d0, d1, near, far, no }) {
  const g = group(d1 - d0), L = d1 - d0, H = 12.6, wl = new Build(), tr = new Build(), sg = new Build(), x = side * near, xb = side * far, pts = side < 0 ? [[xb, 0], [xb, -L], [x, -L], [x, 0]] : [[x, 0], [x, -L], [xb, -L], [xb, 0]], o = FC.ring(pts.flat());
  o.forEach((a, i) => { const b = o[(i + 1) % 4], W = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / W, nz = -(b[0] - a[0]) / W; if (nx * side > .5) return; wl.wall(a, b, 0, H, [W, H, FC.hsh(no * 9 + i), 0]); const ux = (b[0] - a[0]) / W, uz = (b[1] - a[1]) / W;
    tr.tint('#c9c4b8').bar((a[0] + b[0]) / 2 + nx * .2, H - .35, H + .7, (a[1] + b[1]) / 2 + nz * .2, W / 2 + .3, .3, ux, uz); tr.tint('#4a443e').bar((a[0] + b[0]) / 2 + nx * .7, 3.95, 4.1, (a[1] + b[1]) / 2 + nz * .7, W / 2 - .4, .75, ux, uz);
    if (signs.quads && nx * side < -.5) { const n = Math.max(1, Math.floor((W - 1) / 7.4 + .5)), bw = (W - 1) / n; for (let c = 0; c < n; c++) { const w = 3.2 + FC.hsh(no * 31 + c) * 1.6; signs.quads(sg, (t, q) => [a[0] + ux * t + nx * q, a[1] + uz * t + nz * q], no * 17 + c * 5, 4.28, .82, .5 + (c + .5) * bw, w, [nx, 0, nz]); } } });
  tr.tint('#8b897f'); FC.flat(o, H, tr); const cx = (x + xb) / 2; tr.tint('#b9b4a8').box(cx, H, H + 2.6, -L * .3, 3, 4); tr.tint('#9aa0a2').box(cx, H, H + 1.6, -L * .62, 2, 5);
  const pv = new Build(); pv.tint('#e2dcd4'); const n = Math.ceil(L / 10), a = Math.min(x, side * 20.05), b = Math.max(x, side * 20.05); for (let i = 0; i < n; i++) pv.rect(a, b, -L * (i + 1) / n, -L * i / n, .17, 2.4);
  g.add(wl.mesh(M.round, true, true), tr.mesh(FC.trimMat(), false, true), pv.mesh(M.brick, false, true)); if (sg.p.length) g.add(sg.mesh(signs.mat, false, false)); return { g, d0 };
}

/* ---------- what the game asks for ---------- */
const LOTS = [...COURTS, ...SHOPS, ...ARCHES.flatMap(q => [{ side: -1, d0: q.d - 3, d1: q.d + 18, near: 21.4, far: 27.5 }, { side: 1, d0: q.d - 3, d1: q.d + 18, near: 12, far: 18 }])];
// is this place (x from the road's middle, d along the course) clear of the courts and shops? (trees, hedges and wild plants ask)
export const free = (x, d) => { const w = CO.wrap(d); return !LOTS.some(l => x * l.side > l.near - 1.6 && x * l.side < l.far + 1.6 && w > l.d0 - 1.6 && w < l.d1 + 1.6); };
export const lots = () => LOTS.map(l => ({ side: l.side, d: (l.d0 + l.d1) / 2, half: (l.d1 - l.d0) / 2, near: l.near, b: [], rot: 1 }));
export const pieces = () => [...ARCHES.map(q => ({ d: q.d - 4, make: () => archPiece(q) })), ...SPANS.map(q => ({ d: q.d - 4, make: () => spanPiece(q) })), ...COURTS.map(q => ({ d: q.d0, make: () => courtPiece(q) })), ...SHOPS.map(q => ({ d: q.d0, make: () => shopPiece(q) }))];
