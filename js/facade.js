/* 킥라니 — the fronts of 판교: the glass offices of the Techno Valley and the white apartment towers.
   A front is a flat wall whose panes, frames, rooms and mirror picture are worked out per pixel (one shader for every office, one for
   every apartment block; the families differ in numbers only), and the relief that stands out of it (fins, floor bands, canopy, crown) is
   one mesh with its colours in the vertices. So a whole block is two draws. Outlines and heights are the map's (js/pangyo.js, js/station.js).
   No name or sign of any real company appears.
   Walls are cut every 12 m along their length, so that they follow the road when it bends (js/bend.js). */
import * as THREE from 'three';
import { GROUND, noiseTex } from './gfx.js';
import * as KIT from './squarekit.js';

export const hsh = i => ((Math.imul(i + 11, 2654435761)) >>> 0) / 4294967296;
const STEP = 12;

/* ---------- a mesh put together from flat pieces ---------- */
export class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; this.c = []; this.k = null; }
  tint(hex) { const c = new THREE.Color(hex); this.k = [c.r, c.g, c.b]; return this; }   // the colour (in the vertices) of what is added from here on
  quad(a, b, c, d, n, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {   // a b c d counter-clockwise seen from the side n points to
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.n.push(...n, ...n, ...n, ...n); this.t.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    if (this.k) for (let i = 0; i < 4; i++) this.c.push(...this.k);
  }
  // a box standing at (x, y0..y1, z), hw to each side along its own x and hd along its z, turned by the unit vector (ux, uz) of its x
  box(x, y0, y1, z, hw, hd, ux = 1, uz = 0, bottom = false) {
    const P = (a, y, b) => [x + ux * a * hw - uz * b * hd, y, z + uz * a * hw + ux * b * hd], v = y1 - y0;
    this.quad(P(-1, y0, 1), P(1, y0, 1), P(1, y1, 1), P(-1, y1, 1), [-uz, 0, ux], [0, 0, hw * 2, 0, hw * 2, v, 0, v]);
    this.quad(P(1, y0, -1), P(-1, y0, -1), P(-1, y1, -1), P(1, y1, -1), [uz, 0, -ux], [0, 0, hw * 2, 0, hw * 2, v, 0, v]);
    this.quad(P(1, y0, 1), P(1, y0, -1), P(1, y1, -1), P(1, y1, 1), [ux, 0, uz], [0, 0, hd * 2, 0, hd * 2, v, 0, v]);
    this.quad(P(-1, y0, -1), P(-1, y0, 1), P(-1, y1, 1), P(-1, y1, -1), [-ux, 0, -uz], [0, 0, hd * 2, 0, hd * 2, v, 0, v]);
    this.quad(P(-1, y1, 1), P(1, y1, 1), P(1, y1, -1), P(-1, y1, -1), [0, 1, 0], [0, 0, hw * 2, 0, hw * 2, hd * 2, 0, hd * 2]);
    if (bottom) this.quad(P(-1, y0, -1), P(1, y0, -1), P(1, y0, 1), P(-1, y0, 1), [0, -1, 0]);
  }
  // the same, long along its x: in lengths of at most 12 m, without the faces between them
  bar(x, y0, y1, z, hw, hd, ux = 1, uz = 0, bottom = true) {
    const n = Math.max(1, Math.ceil(hw * 2 / STEP)), v = y1 - y0, P = (a, y, b) => [x + ux * a - uz * b * hd, y, z + uz * a + ux * b * hd];
    for (let i = 0; i < n; i++) {
      const a = -hw + hw * 2 * i / n, b = -hw + hw * 2 * (i + 1) / n;
      this.quad(P(a, y0, 1), P(b, y0, 1), P(b, y1, 1), P(a, y1, 1), [-uz, 0, ux], [a, 0, b, 0, b, v, a, v]);
      this.quad(P(b, y0, -1), P(a, y0, -1), P(a, y1, -1), P(b, y1, -1), [uz, 0, -ux], [b, 0, a, 0, a, v, b, v]);
      this.quad(P(a, y1, 1), P(b, y1, 1), P(b, y1, -1), P(a, y1, -1), [0, 1, 0], [a, 0, b, 0, b, hd * 2, a, hd * 2]);
      if (bottom) this.quad(P(a, y0, -1), P(b, y0, -1), P(b, y0, 1), P(a, y0, 1), [0, -1, 0]);
    }
    this.quad(P(hw, y0, 1), P(hw, y0, -1), P(hw, y1, -1), P(hw, y1, 1), [ux, 0, uz]); this.quad(P(-hw, y0, -1), P(-hw, y0, 1), P(-hw, y1, 1), P(-hw, y1, -1), [-ux, 0, -uz]);
  }
  rect(x0, x1, z0, z1, y, tile = 1) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / tile, -z1 / tile, x1 / tile, -z1 / tile, x1 / tile, -z0 / tile, x0 / tile, -z0 / tile]); }
  add(geo) { const k = this.p.length / 3, a = geo.attributes; for (const v of a.position.array) this.p.push(v); for (const v of a.normal.array) this.n.push(v); for (const v of a.uv.array) this.t.push(v); for (const v of geo.index.array) this.i.push(v + k); if (this.k) for (let i = 0; i < a.position.count; i++) this.c.push(...this.k); geo.dispose(); }
  mesh(mat, cast = false, recv = true) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i);
    if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.w) g.setAttribute('aw', new THREE.Float32BufferAttribute(this.w, 4));
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; return m;
  }
  // a piece of wall from a to b (seen from outside b is on the left) between y0 and y1; aw says which wall it is: length, height, a number of its own, kind
  wall(a, b, y0, y1, aw, u0 = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / STEP)), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; this.w = this.w || [];
    for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, X = t => a[0] + (b[0] - a[0]) * t, Z = t => a[1] + (b[1] - a[1]) * t, s = u0 + L * p, e = u0 + L * q;
      this.quad([X(q), y0, Z(q)], [X(p), y0, Z(p)], [X(p), y1, Z(p)], [X(q), y1, Z(q)], [nx, 0, nz], [e, y0, s, y0, s, y1, e, y1]); for (let c = 0; c < 4; c++) this.w.push(...aw); }
  }
}
const area = o => { let a = 0; for (let i = 0; i < o.length; i++) { const [x0, z0] = o[i], [x1, z1] = o[(i + 1) % o.length]; a += x0 * z1 - x1 * z0; } return a; };
// the outline as points wound so that (dz, -dx) points out of it
export const ring = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return area(o) > 0 ? o : o.reverse(); };
const cut = o => { const r = []; o.forEach((a, i) => { const b = o[(i + 1) % o.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP)); for (let k = 0; k < n; k++) r.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }); return r; };
export function flat(o, y, b) {   // the roof over an outline
  o = cut(o); const tri = THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(p[0], p[1])), []), k = b.p.length / 3;
  for (const [x, z] of o) { b.p.push(x, y, z); b.n.push(0, 1, 0); b.t.push(x / 4, z / 4); if (b.k) b.c.push(...b.k); }
  for (const [p, q, r] of tri) { const [ax, az] = o[p], [bx, bz] = o[q], [cx, cz] = o[r]; (bx - ax) * (cz - az) - (cx - ax) * (bz - az) > 0 ? b.i.push(k + p, k + r, k + q) : b.i.push(k + p, k + q, k + r); }
}

/* ---------- what glass does ---------- */
// the light the glass answers to, set each frame (light, js/plaza.js): day 0..1, night 0..1, the sky at the horizon and overhead, the sun
export const uniforms = { uDay: { value: 1 }, uNight: { value: 0 }, uHaze: { value: new THREE.Color(.7, .76, .84) }, uZen: { value: new THREE.Color(.2, .36, .7) }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
export const VERT_PARS = '#include <common>\nattribute vec4 aw; varying vec4 vW; varying vec3 vWP, vWN; varying vec2 vMU;';
export const VERT_MAIN = '#include <begin_vertex>\n\tvMU = uv; vW = aw; vWP = ( modelMatrix * vec4( position, 1. ) ).xyz; vWN = mat3( modelMatrix ) * normal;';
export const GLSL = `
varying vec4 vW; varying vec3 vWP, vWN; varying vec2 vMU; uniform float uDay, uNight; uniform vec3 uHaze, uZen, uSun; uniform sampler2D tGNoise;
float hs( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) + .07 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float aa( float d, float w ) { return clamp( d / w + .5, 0., 1. ); }
// how much of a pixel fw wide a row of bars (one a unit, d of it wide) covers: lines that fade to an even tone instead of crawling
float pt( float x, float d, float fw ) { fw = max( fw, 1e-4 ); float a = x - .5 * fw, b = x + .5 * fw; return clamp( ( ( floor( b ) * d + min( fract( b ), d ) ) - ( floor( a ) * d + min( fract( a ), d ) ) ) / fw, 0., 1. ); }
// what lies on the glass: the sky with its clouds, and the houses across the way with their floors and the trees at their feet, as far off
// as they are, so that they slide along the front as one rides by. u: metres along the wall, sd: the wall's own number
vec3 mirror( vec3 R, float u, vec3 N, vec3 T, float sd ) {
	vec3 sk = mix( uHaze * .96, uZen * .9 + uHaze * .08, smoothstep( - .02, .6, R.y ) );
	vec2 cp = R.xz / ( max( R.y, 0. ) + .26 ) * .085; float cl = texture2D( tGNoise, cp ).r * .6 + texture2D( tGNoise, cp * 3.1 + .3 ).g * .4;
	sk = mix( sk, uHaze * 1.2 + vec3( .2, .18, .15 ) * uDay, smoothstep( .47, .66, cl ) * smoothstep( .0, .18, R.y ) * .9 );
	float ou = dot( R, N ), t = 46. / max( ou, .05 ), y = vWP.y + R.y * t, al = u + dot( R, T ) * t + sd * 613., c = floor( al / 34. ), hc = hs( vec2( c, 3.7 ) ), f = fract( al / 34. );
	float hh = hc < .2 ? 0. : ( 16. + 44. * fract( hc * 7.31 ) ) * step( .05, f ) * step( f, .93 ), blur = 1. + t * .008;
	vec3 wl = mix( vec3( .30, .38, .43 ), mix( vec3( .56, .54, .50 ), vec3( .22, .25, .29 ), step( .5, fract( hc * 31. ) ) ), step( .45, fract( hc * 13.7 ) ) );
	wl *= uHaze * .62 + vec3( .62, .55, .46 ) * uDay * max( - dot( uSun, N ), 0. ); float fd = clamp( 1.5 - t / 170., 0., 1. ); wl *= mix( .8, mix( .55, 1.06, smoothstep( .36, .46, fract( y / 4.1 ) ) ), fd );
	wl += vec3( 1., .78, .5 ) * uNight * .55 * fd * step( .58, hs( floor( vec2( al / 3.1, y / 4.1 ) ) ) ) * step( .4, fract( y / 4.1 ) );
	sk = mix( sk, mix( wl, uHaze, 1. - exp( - t * .0016 ) ), smoothstep( hh + blur, hh - blur, y ) );
	float tr = 5.5 + 5. * texture2D( tGNoise, vec2( al / 90., .2 ) ).g; sk = mix( sk, vec3( .05, .085, .035 ) * ( .25 + uDay ), smoothstep( tr + blur, tr - blur, y ) * .92 );
	return mix( sk, uHaze * vec3( .36, .35, .33 ), smoothstep( .8, - .8, y ) );
}
// a room behind the glass. p: where the eye meets the pane, in metres of the room's front; rd: the look into it (x along, y up, z in)
vec3 inside( vec2 p, vec3 rd, vec3 z, vec2 id, float on, float lob ) {
	vec2 tt = abs( vec2( ( rd.x > 0. ? z.x - p.x : - p.x ) / ( abs( rd.x ) < 1e-3 ? 1e-3 : rd.x ), ( rd.y > 0. ? z.y - p.y : - p.y ) / ( abs( rd.y ) < 1e-3 ? 1e-3 : rd.y ) ) );
	float t = min( min( tt.x, tt.y ), z.z / rd.z ), r2 = hs( id + 17.3 ), lamp = 0.; vec3 h = vec3( p, 0. ) + rd * t;
	vec3 c = mix( mix( vec3( .52, .5, .47 ), vec3( .3, .35, .42 ), step( .6, r2 ) ), r2 < .36 ? vec3( .58, .575, .56 ) : r2 < .72 ? vec3( .17, .18, .19 ) : vec3( .36, .33, .29 ), lob );   // a lobby of white stone, of dark slate, of warm stone
	if ( t == tt.y ) {
		if ( rd.y > 0. ) { c = vec3( .74 ); lamp = lob > .5 ? smoothstep( .46, .3, length( fract( h.xz / vec2( 1.9, 2.2 ) ) - .5 ) * 1.9 ) : step( abs( fract( h.z / 2.4 ) - .5 ), .13 ) * step( abs( fract( h.x / 1.6 ) - .5 ), .4 ); }
		else c = mix( vec3( .15, .16, .17 ), vec3( .42, .39, .35 ), lob );
	} else if ( lob > .5 ) {   // stone at the back, a timber screen before part of it, a long desk; lit from above
		if ( t != tt.x ) { float scr = step( abs( h.x - 5. - 5. * r2 ), 2.6 ) * step( h.y, 4.4 ); c = mix( c * ( 1. - .2 * step( .97, fract( h.x / 1.5 ) ) ), vec3( .34, .22, .13 ) * ( .6 + .5 * step( .4, fract( h.x * 3. ) ) ), scr ); c = mix( c, vec3( .72, .70, .66 ), step( abs( h.x - 10.5 ), 1.8 ) * step( h.y, 1.1 ) ); }
		c *= .30 + .26 * smoothstep( 0., 6., h.y ) + 1.25 * smoothstep( 1.1, .1, abs( fract( h.x / 2.6 ) - .5 ) * 2.6 / ( .35 + max( 6.6 - h.y, 0. ) * .3 ) ) * smoothstep( .5, 6., h.y );
	}
	else if ( h.y < 1.2 ) c *= .3 + .35 * hs( floor( vec2( h.x * 2.2, h.z * 1.6 ) ) + id );
	float day = uDay * ( .4 * exp( - h.z * .34 ) + .03 ), art = mix( .3 + .12 * lob, 1., uNight ) * on * ( .4 + .6 * exp( - h.z * .07 ) );
	return c * ( day * vec3( .92, .97, 1.05 ) + art * mix( mix( vec3( 1., .94, .84 ), vec3( .88, .96, 1.05 ), step( .5, r2 ) ), vec3( 1.04, .90, .72 ), lob ) ) + lamp * on * mix( .8, 1.9, uNight ) * mix( vec3( 1., .97, .9 ), vec3( 1., .84, .6 ), lob );
}`;

/* ---------- the offices ---------- */
// what is drawn at a point of an office front. uS: storey, height of the lobby, reflection straight on, how unevenly the panes sit
// uM: pane, mullion, spandrel, kind of front (0 curtain wall, 1 with white and clear strips, 2 perforated metal, 3 deep frames, 4 a chequer of white panels in folded glass: the two towers at exit 1)
const OFFICE = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z, kd = vW.w, md = uM.w;
	vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .045 ) ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, N ) );
	float bs = uS.y, nf = max( floor( ( H - bs - 1.4 ) / uS.x + .5 ), 1. ), fh = ( H - bs - 1.4 ) / nf, lob = step( q.y, bs ), cap = step( H - 1.4, q.y );
	float v = ( q.y - bs ) / fh, fi = floor( v ), y = ( v - fi ) * fh, np = max( floor( L / uM.x + .5 ), 1. ), pw = L / np, pu = q.x / pw, pi = floor( pu ), x = ( pu - pi - .5 ) * pw;
	vec3 nA = texture2D( tGNoise, vec2( q.x / 7. + sd * 7., q.y / 95. ) ).rgb;
	float so = 0., sp = 0., cl = 1., fold = 0., whi = 0.; vec3 wall = uCm, sh = vec3( 1. ); vec2 gp = vec2( x, y ), id = vec2( pi, fi * 2. );   // so: covered by something solid; sp: glass with a wall behind it; cl: clear glass
	float ends = step( .5, kd ) * step( kd, 1.5 ), door = step( 1.5, kd ), up = ( 1. - lob ) * ( 1. - cap ) * ( 1. - door );
	if ( up > .5 && ends > .5 ) {   // the end wall: dark slats, a strip of windows up the stair, louvres at the plant floors
		float mid = abs( q.x - L * .5 ), win = step( mid, 1.6 ) * step( .7, y ) * step( y, fh - .55 ), plant = step( abs( fi - floor( nf * .55 ) ), .5 );
		float sl = q.y / .42, fs = w.y / .42, dk = 1. - pt( sl, .3, fs ) * .62; float jt = pt( q.x / 3.7, .02, w.x / 3.7 );
		wall = uCe * ( .8 + .35 * nA.g ) * dk * ( 1. - jt * .5 ); wall = mix( wall, uCe * .42 * ( 1. - .5 * pt( q.y / .16, .5, w.y / .16 ) ), plant * step( mid, L * .5 - 1.2 ) );
		float unit = step( .6, hs( vec2( fi, sd * 31. ) ) ) * step( abs( mid - 2.9 ), .62 ) * step( .9, y ) * step( y, 2.1 ); wall = mix( wall, vec3( .55 ) * ( 1. - .55 * pt( q.y / .13, .5, w.y / .13 ) ), unit );
		so = 1. - win * ( 1. - step( abs( mid ), .04 ) ); sp = 0.;
	} else if ( up > .5 && md > 1.5 && md < 2.5 ) {   // a box of folded metal, pierced in a running bond; the light falls through on glass
		vec2 cs = vec2( 1.24, .66 ), cq = q / cs; float row = floor( cq.y ); cq.x += .5 * mod( row, 2. ); vec2 cp = ( fract( cq ) - .5 ) * cs, hw = vec2( .42, .19 ), g = cp + .3 * e.xy / e.z, fw = w / cs; float far = smoothstep( .16, .5, max( fw.x, fw.y ) );
		float hole = aa( hw.x - abs( cp.x ), w.x ) * aa( hw.y - abs( cp.y ), w.y ), in2 = aa( hw.x - abs( g.x ), w.x ) * aa( hw.y - abs( g.y ), w.y ), lit = 1.; if ( s.z > .02 ) { vec2 o = cp - .12 * s.xy / s.z; lit = 1. - .35 * ( 1. - step( .02, hw.y + .14 - abs( o.y ) ) ); }
		vec3 metal = uCw * ( .88 + .24 * nA.g ) * ( .94 + .12 * hs( vec2( floor( cq.x ), row ) ) ) * ( 1. - .25 * pt( q.y / fh, .02, w.y / fh ) ), jamb = uCw * mix( .5, .95, step( 0., - g.y ) );
		wall = mix( mix( metal, jamb, hole ), uCw * .72, far ); so = mix( 1. - hole * in2, .82, far ); cl = .2; gp = vec2( x, y );
		float sx = abs( q.x - L * ( .3 + .4 * fract( sd * 5. ) ) ), slot = step( sx, 1.7 ) * step( 14., L ); so = mix( so, max( step( 1.45, sx ), pt( pu, uM.y / pw, w.x / pw ) ), slot ); wall = mix( wall, vec3( .7, .69, .66 ), slot ); cl = max( cl, slot );
	} else if ( up > .5 && md > 2.5 && md < 3.5 ) {   // a frame of pale stone two panes wide, the glass set deep in it: jambs, and the shadow the frame throws
		float nb = max( floor( L / ( uM.x * 2. ) + .5 ), 1. ), bw = L / nb, bu = q.x / bw, bi = floor( bu ); vec2 p = vec2( ( bu - bi - .5 ) * bw, y ); vec3 W = vec3( bw * .5 - .42, .5, fh - .42 ); float R = .62; vec2 g = p + R * e.xy / e.z;
		float hole = aa( W.x - abs( p.x ), w.x ) * aa( p.y - W.y, w.y ) * aa( W.z - p.y, w.y ), gin = aa( W.x - abs( g.x ), w.x ) * aa( g.y - W.y, w.y ) * aa( W.z - g.y, w.y ), lit = 1.;
		if ( s.z > .02 ) { vec2 o = g + R * s.xy / s.z; lit = aa( W.x - abs( o.x ), w.x + .04 ) * aa( W.z - o.y, w.y + .04 ); }
		vec3 stn = uCw * ( .86 + .26 * nA.g ) * ( 1. - .22 * pt( q.y / fh, .012, w.y / fh ) ); wall = mix( stn, uCw * mix( .42, .8, step( g.y, W.y ) ), hole ); float mu = pt( g.x / ( bw * .5 ) + .02, .04, w.x / bw * 2. ) * hole; wall = mix( wall, uCm * .6, mu * gin );
		so = 1. - hole * gin * ( 1. - mu ); sh = vec3( mix( .72, 1., lit ) ); gp = vec2( ( fract( bu * 2. ) - .5 ) * bw * .5, g.y ); id = vec2( bi * 2. + step( 0., g.x ), fi * 2. );
	} else if ( up > .5 ) {   // glass from corner to corner: mullions, the line of each floor, and between the storeys glass over the slab
		sp = aa( uM.z - y, w.y ); float mu = pt( pu + uM.y * .5 / pw, uM.y / pw, w.x / pw ), hz = max( pt( v + .035 / fh, .07 / fh, w.y / fh ), pt( v - ( uM.z - .035 ) / fh, .07 / fh, w.y / fh ) ); id.y += step( uM.z, y );
		so = max( mu, hz ); wall = uCm;
		if ( md > .5 && md < 1.5 ) { float k = hs( vec2( pi + floor( sd * 91. ), floor( fi / 2. ) + floor( hs( vec2( pi, 7. ) ) * 2. ) ) ); float pale = step( k, .34 ), frost = step( .34, k ) * step( k, .5 ); wall = mix( wall, vec3( .74, .76, .76 ) * ( .9 + .14 * nA.g ), pale * ( 1. - mu ) ); so = max( so, pale ); sp = max( sp, frost * .7 ); }
		if ( md > 3.5 ) {   // in every second bay of a floor, the others on the next, a white panel over a pane that leans out toward its foot; between them panes that lean back, with the bars of their opening lights. Runs of plain glass here and there, and at the corners
			float ev = 1. - mod( pi + fi, 2. ), run = hs( vec2( floor( ( pi + floor( hs( vec2( fi, sd * 17. ) ) * 9. ) ) / 7. ), fi + floor( sd * 43. ) ) ), edge = step( 2.5, min( pi, np - 1. - pi ) ), on = ev * edge * step( .13, run ), far = smoothstep( .35, 1.1, max( w.x / pw, w.y / uM.z ) );
			float pan = on * sp * ( 1. - mu ) * step( .05, y ); pan = mix( pan, .5 * .87 * edge * pt( v, uM.z / fh, w.y / fh ), far ); wall = mix( wall, vec3( .86, .87, .86 ) * ( .92 + .14 * nA.g ), step( .02, pan ) ); so = max( so * ( 1. - far * .6 ), pan ); whi = pan; sp *= 1. - on; fold = ( ev > .5 ? - .15 : .04 ) * ( 1. - sp ) * ( 1. - far );
			float bar = ( 1. - ev ) * ( 1. - sp ) * max( aa( .035 - abs( y - uM.z - .5 ), w.y ), aa( .035 - abs( y - fh + .62 ), w.y ) ) * ( 1. - far ); wall = mix( wall, vec3( .03 ), bar * step( so, .5 ) ); so = max( so, bar ); sh *= 1. - .45 * ev * on * smoothstep( .5, 0., y - uM.z ) * step( uM.z, y ); }
	} else if ( cap > .5 ) { so = 1.; wall = uCm * ( .8 + .3 * nA.g ) * ( 1. - .5 * step( q.y, H - 1.26 ) * step( H - 1.34, q.y ) ); }
	else if ( lob > .5 ) {   // the lobby: two storeys of clear glass between stone, one bar across at the height of the doors
		float bw = L / max( floor( L / 7.5 + .5 ), 1. ), bx = q.x / bw, dx = ( .5 - abs( fract( bx ) - .5 ) ) * bw, pier = aa( .42 - dx, w.x ) * step( 5., L ), hd = aa( q.y - bs + .75, w.y ), ft = aa( .18 - q.y, w.y );
		float mu = pt( q.x / bw * 4. + .0125, .025, w.x / bw * 4. ), tb = aa( .05 - abs( q.y - 3.2 ), w.y ); so = max( max( pier, max( hd, ft ) ), max( mu, tb ) );
		vec2 sj = fract( vec2( q.x / 1.2, q.y / .8 ) ); vec3 stn = uCw * mix( .9, 1.06, hs( floor( vec2( q.x / 1.2, q.y / .8 ) ) ) ) * ( 1. - .28 * max( pt( q.x / 1.2, .012, w.x / 1.2 ), pt( q.y / .8, .016, w.y / .8 ) ) ); wall = mix( uCm * .45, stn, max( pier, max( hd, ft ) ) );
		gp = vec2( ( fract( bx ) - .5 ) * bw, q.y ); id = vec2( floor( bx ), 91. );
	}
	wall *= sh * mix( 1., .72, smoothstep( 2.2, 0., q.y ) * .5 );
	gGl = 1. - so; gGlow = vec3( 0. ); diffuseColor.rgb = mix( wall, vec3( .012 ), gGl );
	if ( gGl > .004 ) {
		float big = max( lob, door ), pick = hs( id + floor( sd * 53. ) ), vis = 1. - sp;
		vec3 rm = big > .5 ? vec3( 15., bs - .2, 12. ) : vec3( pw * 3., fh, 7.5 ); vec2 rp = big > .5 ? vec2( mod( q.x, 15. ), q.y ) : vec2( ( mod( pi, 3. ) + .5 ) * pw + gp.x, gp.y ), rid = big > .5 ? vec2( floor( sd * 97. ), 5. ) : vec2( floor( pi / 3. ), fi ) + floor( sd * 71. );
		float on = max( big, step( mix( .55, .34, uNight ), hs( rid + 5.1 ) ) ); vec3 c = inside( rp, e, rm, rid, on, big );
		if ( big > .5 ) {   // plants standing behind the glass, and what people are about in there
			vec2 a = rp + e.xy * 1.3 / e.z; float g1 = hs( vec2( floor( a.x / 3.1 ), sd * 13. ) ), px = ( fract( a.x / 3.1 ) - .5 ) * 3.1 + ( g1 - .5 ), tall = 2. + 1.5 * fract( g1 * 9. ), ns = texture2D( tGNoise, a * .55 ).g - .5, n4 = texture2D( tGNoise, a * 1.7 ).r;
			float lf = step( .5, g1 ) * max( smoothstep( .05, -.05, length( vec2( px, ( a.y - tall ) * .85 ) ) - 1. - ns * 1.7 - ( n4 - .5 ) * .9 ), step( abs( px ), .05 ) * step( a.y, tall ) );   // small trees in pots
			lf = max( lf, step( .55, hs( vec2( floor( a.x / 7.5 ), sd * 5. ) ) ) * smoothstep( .05, -.05, a.y - .95 - ns * 1.1 - ( n4 - .5 ) * .5 ) );   // and low beds along the glass
			c = mix( c, mix( vec3( .02, .045, .015 ), vec3( .10, .19, .05 ), smoothstep( .3, .75, n4 ) ) * ( uDay * .8 + .4 ), lf ); c = mix( c, vec3( .5, .49, .46 ) * ( uDay * .45 + .3 ), step( .5, g1 ) * step( abs( px ), .32 ) * step( a.y, .5 ) );
			vec2 b = rp + e.xy * 5. / e.z; float g2 = hs( vec2( floor( b.x / 1.7 ), sd * 7. + 3. ) ), bx2 = ( fract( b.x / 1.7 ) - .5 ) * 1.7, body = step( .74, g2 ) * smoothstep( .24, .2, abs( bx2 ) + step( 1.45, b.y ) * .1 ) * step( b.y, 1.72 ) * step( 0., b.y ); c = mix( c, mix( vec3( .07, .08, .1 ), vec3( .3, .28, .25 ), fract( g2 * 17. ) ) * ( .3 + uDay * .25 ), body * ( 1. - lf ) );
		} else {
			float dr = pick < .4 ? 0. : pick < .66 ? .2 : pick < .86 ? .45 : .92, bl = step( mix( fh, uM.z, dr ), gp.y ); if ( md > 1.5 && md < 2.5 ) bl = 0.;   // a blind, some way down
			c = mix( c, mix( vec3( .66, .66, .63 ), vec3( .5, .53, .55 ), step( .5, fract( pick * 9. ) ) ) * ( uDay * .42 + on * uNight * .42 ) * ( .88 + .12 * step( .5, fract( gp.y * 7. ) ) ), bl );
			float far = smoothstep( .3, .9, max( w.x / pw, w.y / fh * 2. ) ); c = mix( c, vec3( .17, .18, .19 ) * uDay + vec3( .52, .46, .36 ) * uNight, far * .8 );
		}
		c = mix( c, uCs * ( .1 + uDay * .75 ) + vec3( .02 ) * uNight, sp * ( 1. - big ) );
		// each pane is set a hair differently and bellies a little; now and then one stands open
		vec2 be = ( vec2( hs( id + 3.1 ), hs( id + 9.7 ) ) - .5 ) * uS.w + vec2( gp.x / pw, ( gp.y - fh * .5 ) / fh ) * .02; float op = step( .982, hs( id + 41. ) ) * vis * ( 1. - big ) * step( md, 1.5 ); be.y -= op * .2; be.y += fold;
		vec3 n2 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), R = reflect( V, n2 ); float F = mix( uS.z, .13, big ); F += ( 1. - F ) * pow( 1. - max( - dot( V, n2 ), 0. ), 5. );
		vec3 rt = uCr * mix( vec3( .90, 1.03, 1. ), vec3( 1.08, .98, 1.04 ), fract( sd * 7.7 ) ), rf = mirror( R, q.x, N, T, sd ) * mix( rt, vec3( 1. ), big ); float hot = max( dot( R, uSun ), 0. );
		rf += vec3( 1., .9, .72 ) * uDay * ( pow( hot, 1800. ) * 9. + pow( hot, 60. ) * .22 );
		gGlow = ( mix( c * mix( uCt, vec3( .95, .97, .95 ), big ), c, sp ) * ( 1. - F ) + rf * F ) * ( 1. - op * .25 ) * gGl;
	}
	gGlow += uHaze * vec3( .30, .31, .32 ) * whi * ( .35 + .65 * uDay );   // the white panels lean back toward the sky and stay bright in the shade
}`;
let S = null;
const hx = c => new THREE.Color(c), v3 = a => new THREE.Vector3(...a);
function officeMat({ pane = 1.5, mull = .07, span = 1.1, mode = 0, floor = 4.1, base = 7.2, f0 = .36, tilt = .034, glass, refl, slab, metal, stone, end }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, metalness: .08, envMapIntensity: .8, emissive: 0xffffff });
  const u = { uS: { value: new THREE.Vector4(floor, base, f0, tilt) }, uM: { value: new THREE.Vector4(pane, mull, span, mode) }, uCt: { value: v3(glass) }, uCr: { value: v3(refl) }, uCs: { value: v3(slab) }, uCm: { value: hx(metal) }, uCw: { value: hx(stone) }, uCe: { value: hx(end) } };
  return patch(m, u, 'uniform vec4 uS, uM; uniform vec3 uCt, uCr, uCs, uCm, uCw, uCe;', OFFICE, 'office1');
}
function patch(m, u, pars, code, key) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, u, { tGNoise: GROUND.noise });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT_MAIN);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL + '\n' + pars + '\nfloat gGl; vec3 gGlow;').replace('#include <map_fragment>', code)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, .9, gGl );').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = gGlow;');
  };
  m.customProgramCacheKey = () => key; return m;
}
export { patch };
// the families. relief: what stands out of the front (fin: every so many metres, out, wide; band: height and depth at each floor; blade: a thin one); ends: the short walls are slatted
const FAM = {
  teal: { glass: [.55, .80, .82], refl: [.60, .92, .96], slab: [.03, .115, .135], metal: '#9fb2b6', stone: '#cfcbc2', end: '#857b70', ends: 1, trim: '#c3ccce' },
  navy: { glass: [.42, .56, .72], refl: [.50, .70, .92], slab: [.018, .035, .07], metal: '#5d6873', stone: '#a9a7a2', end: '#3f444a', pane: 1.5, span: .7, f0: .3, ends: 0, fin: [3, .42, .09], trim: '#aeb7bf' },
  band: { glass: [.66, .82, .86], refl: [.68, .88, .96], slab: [.10, .16, .18], metal: '#dfe3e4', stone: '#e2e0da', end: '#d2d0ca', pane: 1.8, span: 1.05, f0: .3, ends: 1, band: [1.15, .55], trim: '#eceeed' },
  code: { glass: [.60, .84, .88], refl: [.66, .94, .98], slab: [.32, .46, .50], metal: '#b9c4c6', stone: '#d6d3cb', end: '#7a736b', pane: 1.2, span: .35, mode: 1, ends: 1, trim: '#d6dcdd' },
  box: { glass: [.5, .62, .68], refl: [.6, .8, .9], slab: [.05, .07, .08], metal: '#7a6d5e', stone: '#a98a68', end: '#8b7156', pane: 1.5, mode: 2, floor: 4.4, ends: 0, trim: '#b9997a', base: 8.2 },
  grid: { glass: [.52, .70, .82], refl: [.56, .80, .95], slab: [.03, .05, .06], metal: '#39424a', stone: '#d8d5cd', end: '#b9b4aa', pane: 2.1, mode: 3, floor: 4.2, ends: 0, trim: '#dedbd3' },
  sky: { glass: [.72, .90, .96], refl: [.74, .97, 1.06], slab: [.12, .24, .30], metal: '#dbe3e6', stone: '#c9c7c0', end: '#8f9aa1', pane: 2.4, span: .55, f0: .42, tilt: .045, ends: 1, blade: [.42, .09], trim: '#d5dcdf' },
  check: { glass: [.34, .50, .60], refl: [.40, .62, .84], slab: [.012, .03, .05], metal: '#a9b2b7', stone: '#55595c', end: '#3f444a', pane: 1.95, mull: .09, span: 1.3, mode: 4, floor: 4.1, base: 9.4, f0: .34, tilt: .05, ends: 0, trim: '#e4e5e2' }
};
export const FAMILIES = Object.keys(FAM), COMMON = 7;   // the first seven are the town's; the last is worn by the two towers at exit 1 alone
export function init(mob) {
  if (S) return; if (!GROUND.noise.value) GROUND.noise.value = noiseTex();
  S = { mob, trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .22, envMapIntensity: .9 }), fam: {}, flat: PAINT.map(flatMat) };
  for (const k of FAMILIES) S.fam[k] = officeMat(FAM[k]);
}
export const materials = () => S ? [...Object.values(S.fam), S.trim, ...S.flat] : [];
export const trimMat = () => S.trim;

const shrink = (o, k, ox, oz) => o.map(([x, z]) => [ox + (x - ox) * k, oz + (z - oz) * k]);
const boxOf = o => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }; };
const lens = o => o.map((a, i) => { const b = o[(i + 1) % o.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
const group = () => { const g = new THREE.Group(); g.userData.own = 1; g.userData.baked = 1; g.userData.span = 0; return g; };
// one storey block of an office, from y0 to y1, with the relief of its family
function shell(o, y0, y1, F, wl, tr, rich, seed, road) {
  const Ls = lens(o), long = Math.max(...Ls), base = F.base || 7.2, fl = F.floor || 4.1, H = y1, nf = Math.max(Math.floor((H - base - 1.4) / fl + .5), 1), fh = (H - base - 1.4) / nf;
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length], L = Ls[i]; if (L < .05) return;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, end = F.ends && L > 7 && L < long * .8 && !(road && nx * road[0] + nz * road[1] > .6) ? 1 : 0, at = (t, out) => [a[0] + ux * t + nx * out, a[1] + uz * t + nz * out];
    wl.wall(a, b, y0, y1, [L, H, hsh(seed * 31 + i), end]);
    tr.tint(F.trim); const bar = (y, h, out) => { const [x, z] = at(L / 2, out / 2); tr.bar(x, y, y + h, z, L / 2 + (L > 2 ? out / 2 : 0), out / 2, ux, uz); };
    bar(H - 1.5, 1.7, F.band ? .6 : .34);
    if (!rich) return;
    for (let k = y0 ? Math.max(0, Math.ceil((y0 - base) / fh + .2)) : 0; k < nf; k++) { const y = base + k * fh; if (F.band) bar(y - F.band[0] * .35, F.band[0], F.band[1]); else if (F.blade && !end) bar(y + .9, F.blade[1], F.blade[0]); else if (!k) bar(y - .12, .3, .3); }
    if (F.fin && L > 2) { const n = Math.max(1, Math.round(L / F.fin[0])); for (let k = 0; k <= n; k++) { const [x, z] = at(L * k / n, F.fin[1] / 2); tr.box(x, Math.max(y0, base), H, z, F.fin[2] / 2, F.fin[1] / 2, ux, uz); } }
    if (F.mode === 3 && L > 5) { const nb = Math.max(1, Math.floor(L / 4.2 + .5)); for (let k = 0; k <= nb; k += 2) { const [x, z] = at(L * k / nb, .14); tr.box(x, Math.max(y0, base), H, z, .4, .14, ux, uz); } }
  });
}
const core = o => { const b = boxOf(o); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.cx + i * b.w * .27, b.cz + j * b.d * .27]); };   // where the plant room stands
function crown(o, h, tr, seed) {   // plant rooms behind louvres on the roof
  const b = boxOf(o), hw = b.w * .27, hd = b.d * .27; tr.tint('#8d9296'); for (let y = 0; y < 3.6; y += .9) tr.box(b.cx, h + y, h + y + .5, b.cz, hw, hd); tr.tint('#5b6064').box(b.cx, h, h + 3.7, b.cz, hw - .3, hd - .3);
  tr.tint('#c4c8ca').box(b.cx + b.w * (.16 - .3 * hsh(seed)), h + 3.7, h + 5.6, b.cz, Math.min(3, hw * .4), Math.min(3, hd * .4));
}
// the way in: a frame of stone round a warm lobby, a glass roof over it, a revolving door. out: how far it may reach toward the street
function entrance(a, b, F, wl, tr, out, seed) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, c = L / 2, at = (t, d) => [a[0] + ux * t + nx * d, a[1] + uz * t + nz * d], B = (t, d, y0, y1, hw, hd) => { const [x, z] = at(t, d); tr.box(x, y0, y1, z, hw, hd, ux, uz, true); }, w = Math.min(5.4, L / 2 - 1), top = (F.base || 7.2) - .5;
  tr.tint(F.stone); for (const e of [-1, 1]) B(c + e * w, .3, 0, top, .45, .45); B(c, .3, top - .9, top, w + .45, .45);
  tr.tint('#eef0f0'); B(c, .5 + out * .5, 3.75, 3.95, w - .5, out * .5 + .1); { tr.tint('#9b8f7c'); const m = Math.max(2, Math.round((w - .5) / .3)); for (let i = 0; i <= m; i++) B(c - w + .55 + (w - .55) * 2 * i / m, .5 + out * .5, 3.68, 3.76, .045, out * .5 + .05); tr.tint('#fffdf4'); for (const e of [-.6, -.2, .2, .6]) B(c + e * (w - .5), .5 + out * .55, 3.655, 3.7, .16, .16); } tr.tint('#7d858b'); B(c, .5 + out * .5, 3.95, 4.05, w - .4, out * .5 + .2); for (const e of [-1, 1]) B(c + e * (w - 1.2), out * .5 + .4, 4.05, 4.4, .05, out * .5);
  tr.tint('#30353a'); const R = 1.35, n = 10, P = i => { const q = i / n * 6.28319; return at(c + Math.cos(q) * R, .55 + Math.sin(q) * R); };
  for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1); if (i % 5) wl.wall(p, q, .05, 2.5, [30, 60, hsh(seed + 5), 2], i * .84); tr.box((p[0] + q[0]) / 2, 2.5, 3, (p[1] + q[1]) / 2, .46, .06, (q[0] - p[0]) / .84, (q[1] - p[1]) / .84, true); if (i % 5 < 2) tr.box(p[0], 0, 2.5, p[1], .05, .05); }
  { const [x, z] = at(c, .55); tr.tint('#8f979d'); tr.box(x, 0, 2.5, z, .05, .05); for (const [i, j] of [[.8, .6], [.6, -.8]]) { for (const [y0, y1] of [[.03, .2], [1.02, 1.07], [2.38, 2.5]]) tr.box(x, y0, y1, z, 1.25, .025, i, j); for (const e of [-1.23, 1.23]) tr.box(x + i * e, 0, 2.5, z + j * e, .03, .03, i, j); } }   // the leaves: glass, so only their frames are seen
}
/* an office. f: its outline; h: height; seed: a number of its own; fam: its family (FAMILIES). o.rich: near enough to need its relief; o.road: the
   direction (x, z) toward the street, for the door; o.out: how far the canopy may reach; o.split: a broad foot and the tower standing back on it */
export function office(f, h, seed, fam, { rich = true, road = null, out = 2.4, split = null, ends = true } = {}) {
  const F = ends ? FAM[fam] : { ...FAM[fam], ends: 0 }, o = ring(f), wl = new Build(), tr = new Build(), g = group();
  if (split) { const pod = (F.base || 7.2) + 1.4 + (F.floor || 4.1) * 3, up = shrink(o, .74, split, 0); shell(o, 0, pod, F, wl, tr, rich, seed, road); tr.tint('#a8a59d'); flat(o, pod, tr); KIT.roof(tr, o, pod, seed, { hole: shrink(o, .78, split, 0) }); shell(up, pod, h, F, wl, tr, rich, seed + 1, road); tr.tint('#8f8d88'); flat(up, h, tr); if (seed % 2) { crown(up, h, tr, seed); KIT.roof(tr, up, h, seed + 7, { hole: core(up) }); } else KIT.roof(tr, up, h, seed + 7, { pad: 3.4 }); }
  else { shell(o, 0, h, F, wl, tr, rich, seed, road); tr.tint('#8f8d88'); flat(o, h, tr); crown(o, h, tr, seed); }
  if (rich && road) {
    let best = -1, bs = .45; const Ls = lens(o); o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = Ls[i]; if (L < 11) return; const k = ((b[1] - a[1]) * road[0] - (b[0] - a[0]) * road[1]) / L + Math.min(L, 60) * .004; if (k > bs) { bs = k; best = i; } });
    if (best >= 0) entrance(o[best], o[(best + 1) % o.length], F, wl, tr, out, seed);
  }
  g.userData.fam = fam; g.add(wl.mesh(S.fam[fam], true, true), tr.mesh(S.trim, false, true)); return g;
}
/* which family each office of a list wears: never the one of the last two on its side nor the last across the way. list: [{ i, d, side }] in riding order */
export function dress(list) {
  const last = { '1': [], '-1': [] }, bag = ['teal', 'sky', 'teal', 'navy', 'band', 'teal', 'code', 'grid', 'sky', 'box', 'navy', 'teal'], out = new Map();
  list.forEach((r, n) => { let k = Math.floor(hsh(r.i * 7 + 3) * bag.length), t = 0; const no = new Set([...last[r.side].slice(-2), ...last[-r.side].slice(-2)]); while (no.has(bag[k % bag.length]) && t++ < 12) k++; const f = bag[k % bag.length]; last[r.side].push(f); out.set(r.i, f); }); return out;
}

/* ---------- the apartment towers ---------- */
// wall, end wall, second colour (paint bands, top storeys), glass
const PAINT = [
  { a: '#efeee9', b: '#4b3d35', c: '#8a7768', g: [.50, .66, .60] }, { a: '#eceeed', b: '#4a4f53', c: '#9aa3a6', g: [.46, .64, .62] }, { a: '#f1efe8', b: '#6f5d4f', c: '#b7a48f', g: [.52, .66, .58] },
  { a: '#e9ecec', b: '#38424b', c: '#6d8794', g: [.46, .62, .66] }, { a: '#f0f0ec', b: '#5a5550', c: '#7d8f7c', g: [.50, .68, .60] }, { a: '#ebe8e1', b: '#5b3f35', c: '#a5a7a5', g: [.48, .64, .60] }];
// kind 0: a front of flats, 1: an end wall, 2: the low shops at the foot
const FLATS = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z, kd = vW.w;
	vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .08 ) ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, N ) );
	vec3 nA = texture2D( tGNoise, vec2( q.x / 6.5 + sd * 7., q.y / 90. ) ).rgb, nB = texture2D( tGNoise, q / 41. + sd ).rgb;
	float end = step( .5, kd ), bs = 3.4, fh = 2.85, foot = step( q.y, bs ), nf = floor( ( H - bs - .9 ) / fh ), v = ( q.y - bs ) / fh, fi = floor( v ), y = ( v - fi ) * fh, up = ( 1. - foot ) * step( fi, nf - 1. );
	float n = max( floor( ( L - .9 ) / 3.9 ), 1. ), bw = ( L - .9 ) / n, bu = ( q.x - .45 ) / bw, bi = clamp( floor( bu ), 0., n - 1. ), x = ( bu - bi - .5 ) * bw, bm = abs( bi - ( n - 1. ) * .5 );   // the bays lie in mirror order about the middle, as the flats do
	float live = step( mod( floor( bm ) + floor( sd * 7. ) , 3. ), 1.4 ), into = up * step( 0., bu ) * step( bu, n );
	vec3 W = live > .5 ? vec3( bw * .5 - .28, .16, 2.42 ) : vec3( .92, .92, 2.3 ); float ox = live > .5 ? 0. : - .5, R = .24;
	if ( end > .5 ) { W = vec3( .55, 1., 2.1 ); ox = 0.; x = q.x - L * .5; into = up * step( .3, fract( sd * 3.3 ) ); }
	if ( foot > .5 ) { W = vec3( bw * .5 - .3, .15, 2.7 ); ox = 0.; into = 1. - end; y = q.y; R = .5; }
	vec2 p = vec2( x - ox, y ), g = p + R * e.xy / e.z; float hole = aa( W.x - abs( p.x ), w.x ) * aa( p.y - W.y, w.y ) * aa( W.z - p.y, w.y ) * into, gin = aa( W.x - abs( g.x ), w.x ) * aa( g.y - W.y, w.y ) * aa( W.z - g.y, w.y ), lit = 1.;
	if ( s.z > .02 ) { vec2 o = g + R * s.xy / s.z; lit = aa( W.x - abs( o.x ), w.x + .03 ) * aa( W.z - o.y, w.y + .03 ); }
	// the wall: white, a pier in the second colour now and then, a shadow line at each floor, the air-conditioner's louvres beside the bedroom window
	vec3 wall = uCa; float bid = floor( bu + .5 ), pier = ( 1. - end ) * step( mod( abs( bid - n * .5 ) + floor( sd * 5. ), 3. ), .6 ) * aa( .3 - abs( bu - bid ) * bw, w.x ); wall = mix( wall, uCc, pier );
	wall = mix( wall, uCc, ( 1. - end ) * step( nf - 2., fi ) * step( .4, fract( sd * 9. ) ) * .9 );
	if ( end < .5 ) { float lv = ( 1. - live ) * up * aa( .42 - abs( x - 1.05 ), w.x ) * aa( y - .35, w.y ) * aa( 2.45 - y, w.y ); wall = mix( wall, vec3( .42, .44, .44 ) * ( 1. - .55 * pt( q.y / .15, .45, w.y / .15 ) ), lv ); wall *= 1. - .3 * aa( .035 - y, w.y ) * up; }
	else {   // the blind end: dark, a white strip or two up it, a painted belt every few storeys, small windows with the units under them
		float md = abs( q.x - L * .5 ), k = fract( sd * 3.3 ); wall = uCb; float st = k < .5 ? aa( 1.5 - md, w.x ) : aa( .55 - abs( md - L * .27 ), w.x ); wall = mix( wall, uCa, st * step( fi, nf - 3. ) );
		wall = mix( wall, uCc, aa( .9 - abs( mod( q.y + sd * 9., 17.1 ) - 8. ), w.y ) * ( 1. - st ) * .85 ); wall = mix( wall, uCa * .92, step( nf - 2., fi ) );
		float u1 = up * step( .42, hs( vec2( fi, sd * 31. ) ) ) * step( .3, k ) * aa( .42 - abs( md - 1.35 ), w.x ) * aa( y - .5, w.y ) * aa( 1.12 - y, w.y ); vec2 fc = vec2( md - 1.28, y - .81 ); wall = mix( wall, vec3( .68, .69, .68 ) * ( 1. - .6 * smoothstep( .25, .22, length( fc ) ) * ( .5 + .5 * step( .5, fract( length( fc ) * 14. ) ) ) ), u1 );
		wall *= 1. - .16 * pt( q.y / fh + .01, .02, w.y / fh );
	}
	{ vec2 bk = vec2( q.x / 1.1, q.y / .55 ); vec3 st = uCb * .55 + .22; st *= ( .88 + .24 * hs( floor( bk ) ) ) * ( 1. - .3 * max( pt( bk.x, .014, w.x / 1.1 ), pt( bk.y, .026, w.y / .55 ) ) ); wall = mix( wall, st, max( foot, step( q.y, bs + fh * 2. ) * end ) ); }
	wall *= mix( vec3( 1. ), vec3( .74, .72, .68 ), clamp( smoothstep( .45, .9, nA.g ) * .4 + smoothstep( .5, .85, nB.r ) * .25 + smoothstep( 1.4, 0., q.y ) * .3, 0., 1. ) );
	vec3 fr = vec3( .80, .82, .81 ) * mix( .5, 1., lit ), rev = mix( uCa, uCb, foot ) * ( .5 + .35 * step( g.y, W.y ) );
	float fm = 1. - aa( W.x - .055 - abs( g.x ), w.x ) * aa( g.y - W.y - .055, w.y ) * aa( W.z - .055 - g.y, w.y ), sash = W.x > 1.2 ? min( abs( g.x ), abs( abs( g.x ) - W.x * .5 ) ) : abs( g.x ); fm = max( fm, aa( .026 - sash, w.x ) );
	float rail = live * ( 1. - end ) * ( 1. - foot ); fm = max( fm, rail * aa( .04 - abs( g.y - 1.08 ), w.y ) );
	gGl = hole * gin * ( 1. - fm ); gGlow = vec3( 0. ); diffuseColor.rgb = mix( mix( wall, mix( rev, fr, gin ), hole ), vec3( .015 ), gGl );
	if ( gGl > .01 ) {
		vec2 id = vec2( bi, fi ) + floor( sd * 53. ); float r1 = hs( id ), on = step( mix( .75, .52, uNight ), hs( id + 5.1 ) ), th = hs( id + 12.7 );
		vec3 c = inside( vec2( g.x + bw * .5, g.y ), e, vec3( bw, fh, 5. ), id, max( on, foot ), foot ), home = mix( vec3( 1. ), th < .62 ? vec3( 1.2, .8, .46 ) : th < .86 ? vec3( 1., .93, .78 ) : vec3( .6, .72, .95 ), uNight * ( 1. - foot ) ) * mix( 1., .55 + .5 * hs( id + 3.3 ), uNight );   // by night every home has a light of its own: most of them warm, a few white, here and there a screen's blue
		float cw = r1 < .3 ? 2. : 1. - ( r1 - .25 ) * 1.1, cur = smoothstep( W.x * cw - .02, W.x * cw + .02, abs( g.x ) ) * ( 1. - foot );
		c = mix( c, mix( vec3( .80, .77, .70 ), vec3( .62, .66, .67 ), hs( id + 2. ) ) * ( uDay * .46 * mix( .6, 1., lit ) + on * uNight * .55 ) * vec3( 1., .96, .88 ) * ( .8 + .2 * sin( g.x * 30. ) ), cur ) * home;
		vec2 be = ( vec2( hs( id + step( 0., g.x ) ), hs( id + 9.7 + step( 0., g.x ) ) ) - .5 ) * .035; vec3 n2 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), Rr = reflect( V, n2 ); float F = .2 + .8 * pow( 1. - max( - dot( V, n2 ), 0. ), 5. );
		vec3 low = rail * step( g.y, 1.08 ) * uCg * ( .13 * uDay + .01 );   // the lower lights are milky green
		gGlow = ( mix( c * mix( uCg, vec3( .8 ), uNight * .7 ), low, rail * step( g.y, 1.08 ) * .7 ) * ( 1. - F ) + mirror( Rr, q.x, N, T, sd ) * mix( uCg, vec3( 1. ), .55 ) * F ) * gGl;
	}
}`;
function flatMat({ a, b, c, g }) {
  return patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .86, metalness: 0, envMapIntensity: .85, emissive: 0xffffff }), { uCa: { value: hx(a) }, uCb: { value: hx(b) }, uCc: { value: hx(c) }, uCg: { value: v3(g) } }, 'uniform vec3 uCa, uCb, uCc, uCg;', FLATS, 'flats1');
}
// the part of an outline between two planes across its length (axis 0: x, 1: z); only where the outline is one piece there
function slice(o, ax, lo, hi) {
  const clip = (p, s, c) => { const r = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[ax] - c) * s, db = (b[ax] - c) * s; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return r; };
  return clip(clip(o, 1, lo), -1, hi);
}
const crossings = (o, ax, c) => o.reduce((n, a, i) => { const b = o[(i + 1) % o.length]; return n + ((a[ax] > c) !== (b[ax] > c) ? 1 : 0); }, 0);
// corners cut back (a notch) or rounded, inside the outline; only where two walls long enough meet at about a right angle and point outward
function corners(o, r, round) {
  const res = [], n = o.length; o.forEach((b, i) => { const a = o[(i + n - 1) % n], c = o[(i + 1) % n], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]); if (la < r * 3.2 || lc < r * 3.2) return res.push(b);
    const ux = (b[0] - a[0]) / la, uz = (b[1] - a[1]) / la, vx = (c[0] - b[0]) / lc, vz = (c[1] - b[1]) / lc, cr = ux * vz - uz * vx; if (cr < .8) return res.push(b);
    const p = [b[0] - ux * r, b[1] - uz * r], q = [b[0] + vx * r, b[1] + vz * r]; if (!round) return res.push(p, [p[0] + vx * r, p[1] + vz * r], q); for (let k = 0; k <= 4; k++) { const t = k / 4, m = (x, y, z) => (1 - t) * (1 - t) * x + 2 * t * (1 - t) * y + t * t * z; res.push([m(p[0], b[0], q[0]), m(p[1], b[1], q[1])]); } }); return res;
}
/* an apartment tower. v: which of the paints (0..5); front: near the street. Its top steps down along its length; the long walls carry the flats,
   the short ones are the dark ends. Returns the group and where the block's number goes: { a, b, H } the end wall to put it on */
export function flats(f, h, seed, v, front) {
  const o0 = ring(f), b0 = boxOf(o0), ax = b0.w > b0.d ? 0 : 1, len = ax ? b0.d : b0.w, lo = ax ? b0.z0 : b0.x0, wl = new Build(), tr = new Build(), g = group(), P = PAINT[v], k = hsh(seed * 5 + 1), fl = 2.85, parts = [], ends = [];
  // cut across into two to four parts of different heights, where the outline allows it
  const n = h < 28 || len < 13 ? 1 : len < 22 ? 2 : len < 50 ? 3 : 4, cuts = [lo - 1]; for (let i = 1; i < n; i++) { const c = lo + len * (i / n + (k - .5) * .08); if (crossings(o0, ax, c) === 2) cuts.push(c); } cuts.push(lo + len + 1);
  const m = cuts.length - 1, up = k < .5; for (let i = 0; i < m; i++) { const r = m < 3 ? (up ? i : m - 1 - i) : k < .3 ? i : k < .6 ? m - 1 - i : Math.abs(i - Math.floor(m / 2)); parts.push([m > 1 ? slice(o0, ax, cuts[i], cuts[i + 1]) : o0, h - r * fl * (h > 45 ? 3 : 2)]); }
  const style = Math.floor(k * 3), Ls0 = lens(o0), long = Math.max(...Ls0);
  parts.forEach(([p, H], pi) => {
    const o = front && style ? corners(p, style === 1 ? 1.1 : 1.6, style === 2) : p, Ls = lens(o); let cur = 0;
    o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = Ls[i]; if (L < .05) return; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, cutw = m > 1 && Math.abs((ax ? nz : nx)) > .99 && cuts.slice(1, -1).some(c => Math.abs(a[ax] - c) < .01);
      const short = cutw || L < 7.5 || L < long * .52 && L < 17.5 && Math.abs(ax ? nz : nx) > .6; wl.wall(a, b, 0, H, [L, H, hsh(seed * 31 + pi * 7 + i), short ? 1 : 0]); if (!cutw && L > 7) ends.push({ a, b, L, H, nx, nz, short });
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; tr.tint(P.a).bar((a[0] + b[0]) / 2 + nx * .1, H - .3, H + .85, (a[1] + b[1]) / 2 + nz * .1, L / 2 + .1, .16, ux, uz);
      if (front && !short && L > 12) { const nb = Math.max(1, Math.floor((L - .9) / 3.9)), bw = (L - .9) / nb; for (let c = 0; c <= nb; c++) { const q = Math.abs(c - nb / 2) + Math.floor(hsh(seed * 31 + pi * 7 + i) * 5); if (q % 3 > .6) continue; const t = .45 + c * bw, x = a[0] + ux * t + nx * .17, z = a[1] + uz * t + nz * .17; tr.tint(P.c).box(x, 3.4, H, z, .3, .17, ux, uz); } } });
    tr.tint('#7f8a80'); flat(o, H + .02, tr); const b = boxOf(o); if (Math.min(b.w, b.d) > 5) { const hw = Math.min(3.2, b.w * .24), hd = Math.min(3.2, b.d * .24); tr.tint(P.a).box(b.cx, H, H + 3.6, b.cz, hw, hd); tr.tint(P.b).box(b.cx, H + 3.6, H + 4.1, b.cz, hw + .5, hd + .5, 1, 0, true); }
  });
  g.add(wl.mesh(S.flat[v], true, true), tr.mesh(S.trim, false, true)); return { g, ends };
}
// which paint each tower wears (never one of the three nearest before it) and its number, one of a kind: list [{ i, d, x }]
export function plan(list) {
  const done = [], out = new Map(); let n = 0;
  for (const r of [...list].sort((a, b) => a.d - b.d || a.x - b.x)) {
    const no = String((1 + Math.floor(n / 28)) * 100 + 1 + n % 28), near = done.map(q => [Math.hypot(q.d - r.d, q.x - r.x), q.v]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]); let v = Math.floor(hsh(r.i * 13 + 1) * 6); while (near.includes(v)) v = (v + 1) % 6;
    done.push({ d: r.d, x: r.x, v }); out.set(r.i, { v, no }); n++;
  } return out;
}
