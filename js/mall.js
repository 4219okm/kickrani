/* 킥라니 — inside and outside of the department store the ride goes through (js/course.js: mallPiece() lays it on the course).
   A white hall three storeys high under a glass vault: galleries with waving edges on both sides, escalators crossing over the way, a
   ribbon of petals hanging in the middle, planters with small trees, shoppers on every floor. The open shops on the ground floor are
   js/hero.js's; the shops upstairs, the street front and the wall of plants at the end are worked out per pixel on flat walls, so the
   whole store is a dozen draws. No name of any shop appears. Long parts are cut every 12 m at most (js/bend.js). */
import * as THREE from 'three';
import * as CITY from './city.js';
import * as HERO from './hero.js';
import * as PPL from './people.js';
import * as FC from './facade.js';

const { Build, hsh } = FC, TAU = Math.PI * 2;
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const F1 = 6.6, F2 = 12.4, TOP = 17.7, WL = 9.4, WR = 8.8;   // the floors upstairs, the ceiling, how far the shop fronts stand from the middle on the left and right
let M = null;

/* ---------- walls ---------- */
// kind 0: shop fronts of an upper floor, seen from the hall; 1: the outside, street windows below, folded white panels and strips of glass above; 2: the wall of plants
const STORE = `{
	vec2 q = vMU, w = fwidth( q ) + 1e-4; float L = vW.x, H = vW.y, sd = vW.z, kd = vW.w; vec3 N = normalize( vWN ), T = normalize( cross( N, vec3( 0., 1., 0. ) ) ), V = normalize( vWP - cameraPosition ), e = vec3( dot( V, T ), V.y, max( - dot( V, N ), .08 ) ), s = vec3( dot( uSun, T ), uSun.y, dot( uSun, N ) );
	vec3 nA = texture2D( tGNoise, vec2( q.x / 7. + sd, q.y / 60. ) ).rgb, wall = vec3( .74, .73, .70 ); float so = 1., inl = 1.; vec3 c = vec3( 0. ), rf = vec3( 0. ); float F = .08;   // inl: lit by the hall
	if ( kd > 1.5 ) {
		float cl = texture2D( tGNoise, q * .085 ).r * .55 + texture2D( tGNoise, q * .23 + .4 ).g * .45, sp = texture2D( tGNoise, q * .05 + .7 ).b, m = abs( q.x - L * .5 ), near = 9., tone = 0.; vec2 lq = q * 4.2, li = floor( lq );   // leaves: each its own spot, tone and droop
		for ( int a = 0; a < 9; a++ ) { vec2 k = li + vec2( mod( float( a ), 3. ) - 1., floor( float( a ) / 3. ) - 1. ); float r1 = hs( k ), r2 = hs( k + 31.7 ); vec2 p = lq - k - vec2( r1, r2 ); p = vec2( p.x + p.y * ( r1 - .5 ) * 1.6, p.y ); float d = length( p * vec2( 1.5, .8 ) ); if ( d < near ) { near = d; tone = r2; } }
		vec3 g = mix( vec3( .05, .12, .035 ), vec3( .22, .36, .09 ), smoothstep( .36, .64, cl ) * .6 + tone * .4 ); g = mix( g, vec3( .30, .42, .14 ), smoothstep( .54, .60, sp ) * .34 ); g *= mix( 1., .22 + 1.2 * smoothstep( .85, .2, near ), smoothstep( .5, .1, max( w.x, w.y ) * 4.2 ) * .9 );
		float in2 = aa( 6.3 - m, w.x ) * aa( q.y - .9, w.y ) * aa( H - 1.2 - q.y, w.y ), slot = aa( .09 - abs( m - 6.75 ), w.x ) + aa( .07 - abs( m - 8.1 ), w.x ); wall = mix( wall, g * .8 * ( .55 + .75 * tone ), in2 ); gGlow = vec3( 1., .93, .8 ) * slot * ( .7 + uNight ) * step( .9, q.y ) * step( q.y, H - 1.2 );
		so = 1.;
	} else if ( kd > .5 ) {
		inl = 0.; gGlow = vec3( 0. );
		if ( q.y < 6.3 ) {   // the street windows: 7 m of glass in bronze, a lit stage behind
			float n = max( floor( L / 7.2 + .5 ), 1. ), bw = L / n, bu = q.x / bw, bi = floor( bu ); vec2 p = vec2( ( bu - bi - .5 ) * bw, q.y - 2.95 ), hf = vec2( bw * .5 - .45, 2.35 ), g = p + .4 * e.xy / e.z; vec2 id = vec2( bi, sd * 31. );
			float hole = aa( hf.x - abs( p.x ), w.x ) * aa( hf.y - abs( p.y ), w.y ), gin = aa( hf.x - abs( g.x ), w.x ) * aa( hf.y - abs( g.y ), w.y ), fm = pt( g.x / ( hf.x * 2. ) * 3. + .5 + .012, .024, w.x / hf.x * 1.5 );
			vec3 st = vec3( .40, .38, .35 ) * mix( .9, 1.08, hs( floor( q / vec2( 1.2, .9 ) ) ) ) * ( .85 + .3 * nA.g ) * ( 1. - .3 * max( pt( q.x / 1.2, .012, w.x / 1.2 ), pt( q.y / .9, .016, w.y / .9 ) ) ); wall = mix( st, vec3( .10, .085, .07 ), hole ); so = 1. - hole * gin * ( 1. - fm );
			if ( so < .99 ) { vec3 bk = mix( vec3( .78, .74, .68 ), mix( vec3( .62, .44, .36 ), vec3( .30, .42, .46 ), hs( id + 2. ) ), step( .45, hs( id + 8. ) ) ); vec2 b = g + e.xy * 2.2 / e.z; b.y += hf.y;
				c = bk * ( .55 + .5 * smoothstep( 0., 4., b.y ) ) * step( abs( b.x ), hf.x + 1. ); if ( b.y > 4.7 ) c = vec3( 1.5, 1.35, 1.1 ) * step( abs( fract( b.x / 1.1 ) - .5 ), .22 ) + .12; if ( b.y < 0. ) c = vec3( .36, .33, .3 );
				c = mix( c, bk * bk * .7, step( abs( b.x - ( hs( id ) - .5 ) * 2.4 ), 1.1 ) * step( b.y, 3.6 ) );
				vec2 a = g + e.xy * 1.1 / e.z; a.y += hf.y; float k = floor( a.x / 1.25 ), h1 = hs( vec2( k, bi + sd * 7. ) ), x = ( fract( a.x / 1.25 ) - .5 ) * 1.25, y = a.y - .35; float bd = max( max( step( abs( x ), .17 + .05 * step( 1.2, y ) - .04 * smoothstep( .9, 1.15, y ) ) * step( .75, y ) * step( y, 1.45 ), step( abs( abs( x ) - .09 ), .06 ) * step( 0., y ) * step( y, .8 ) ), step( length( vec2( x, ( y - 1.66 ) * .8 ) ), .105 ) );
				vec3 cl = mix( mix( vec3( .10, .11, .14 ), vec3( .68, .62, .52 ), step( .4, fract( h1 * 7. ) ) ), vec3( .52, .16, .12 ), step( .82, fract( h1 * 7. ) ) ); cl = mix( cl, vec3( .72, .66, .60 ), step( 1.5, y ) ); c = mix( c, cl, bd * step( .42, h1 ) * step( abs( a.x ), hf.x ) ); c = mix( c, vec3( .5, .48, .45 ), step( a.y, .35 ) * step( abs( a.x ), hf.x ) );
				c *= .52 + uNight * .6; vec3 R = reflect( V, N ); F = .05 + .6 * pow( 1. - max( - dot( V, N ), 0. ), 5. ); rf = mirror( R, q.x, N, T, sd ) * .85; }
		} else if ( q.y > H - 1.6 ) { wall = vec3( .70, .69, .66 ) * ( .85 + .3 * nA.g ) * ( 1. - .6 * aa( .05 - abs( q.y - H + 1.55 ), w.y ) ); }
		else {
			float row = floor( ( q.y - 6.3 ) / 4.9 ), y = q.y - 6.3 - row * 4.9, pw = 1.8, pu = q.x / pw + .5 * mod( row, 2. ), pi = floor( pu ), x = ( pu - pi - .5 ) * pw, sg = sign( x ), cut = hs( vec2( floor( pi / 4. ), row + sd * 9. ) ), gl = step( cut, .3 );
			wall = vec3( .70, .69, .66 ) * ( .9 + .2 * nA.g ) * ( 1. + .42 * sg * clamp( s.x, -1., 1. ) * step( 0., s.z ) ) * ( 1. - .5 * max( pt( pu + .01, .02, w.x / pw ), aa( .05 - y, w.y ) ) ) * mix( 1., .84 + .16 * step( 0., sg ), .5 ); so = 1.;
			gGlow = vec3( 1., .85, .62 ) * uNight * .22 * ( 1. - gl ) * smoothstep( 2.6, 0., y );
			if ( gl > .5 ) { float mu = max( pt( pu + .02, .04, w.x / pw ), max( aa( .3 - y, w.y ), aa( y - 4.6, w.y ) ) ); so = mu; wall = vec3( .60, .60, .58 ); vec2 id = vec2( floor( pi / 4. ), row );
				c = inside( vec2( ( fract( pu / 4. ) ) * pw * 4., y ), e, vec3( pw * 4., 4.9, 7. ), id, 1., 0. ) * 1.1; vec2 be = ( vec2( hs( vec2( pi, row ) ), hs( vec2( row, pi ) ) ) - .5 ) * .03; vec3 n2 = normalize( N + T * be.x + vec3( 0., be.y, 0. ) ), R = reflect( V, n2 ); F = .3 + .7 * pow( 1. - max( - dot( V, n2 ), 0. ), 5. ); rf = mirror( R, q.x, N, T, sd ) * vec3( .74, .92, .96 ); }
		}
	} else {   // a shop front upstairs: glass between white posts, a coloured band over it, its goods on lit shelves
		float n = max( floor( L / 7. + .5 ), 1. ), bw = L / n, bu = q.x / bw, bi = floor( bu ); vec2 id = vec2( bi, sd * 31. ), g = vec2( ( bu - bi - .5 ) * bw, q.y ); float hw = bw * .5 - .32, hd = 3.7; float ho = hs( id ), h2 = hs( id + 5. );
		vec3 band = ho < .22 ? vec3( .10, .11, .12 ) : ho < .4 ? vec3( .42, .30, .20 ) : ho < .55 ? vec3( .20, .30, .27 ) : ho < .7 ? vec3( .58, .46, .44 ) : vec3( .72, .71, .68 );
		float hole = aa( hw - abs( g.x ), w.x ) * aa( hd - q.y, w.y ) * aa( q.y - .12, w.y ), mu = max( aa( .03 - abs( abs( g.x ) - 1.2 ), w.x ), aa( .03 - abs( q.y - 2.7 ), w.y ) * step( 1.2, abs( g.x ) ) );
		wall = mix( wall, band, aa( hw + .1 - abs( g.x ), w.x ) * step( hd, q.y ) * step( q.y, H - .35 ) ); wall *= 1. - .25 * smoothstep( H - .1, H, q.y ); so = 1. - hole * ( 1. - mu ); wall = mix( wall, vec3( .12 ), hole ); gGlow = vec3( 1., .9, .74 ) * aa( .035 - abs( q.y - hd - .05 ), w.y ) * aa( hw - abs( g.x ), w.x ) * .9;
		if ( so < .99 ) {
			vec3 rm = vec3( hw * 2., hd + .1, 5. ); vec2 tt = vec2( ( e.x > 0. ? hw - g.x : hw + g.x ) / max( abs( e.x ), 1e-3 ), ( e.y > 0. ? rm.y - q.y : q.y ) / max( abs( e.y ), 1e-3 ) ); float t = min( min( tt.x, tt.y ), rm.z / e.z ); vec3 h = vec3( g.x, q.y, 0. ) + e * t; vec3 base = mix( vec3( .80, .77, .72 ), band * .5 + .4, .5 );
			if ( t == tt.y ) c = e.y > 0. ? vec3( .7 ) + vec3( 1.4, 1.25, 1. ) * step( abs( fract( h.z / 1.6 ) - .5 ), .14 ) * step( abs( fract( h.x / 1.4 ) - .5 ), .32 ) : vec3( .46, .42, .37 );
			else { vec2 b = vec2( t == tt.x ? h.z : h.x, h.y ), cs = b * vec2( 2.6, 1.9 ), ci = floor( cs ); float gd = hs( ci + id * 3.1 ), sh = step( .3, b.y ) * step( b.y, 2.5 ); vec3 pal = .5 + .5 * cos( 6.283 * ( h2 + .13 * floor( gd * 4. ) + vec3( 0., .33, .67 ) ) ); pal = mix( vec3( dot( pal, vec3( .33 ) ) ), pal, .5 ) * .8 + .08;
				c = base * ( .75 + .25 * smoothstep( 0., 3., b.y ) ); vec2 f = fract( cs ); c = mix( c, pal, sh * step( .2, gd ) * step( .12, f.x ) * step( f.x, .88 ) * step( .1, f.y ) * step( f.y, .45 + .4 * fract( gd * 9. ) ) ); c *= 1. - .45 * sh * step( f.y, .08 ); }
			vec2 a = g + e.xy * .8 / e.z; float k = floor( a.x / 1.05 ), h1 = hs( vec2( k, bi + sd * 7. ) ), x = ( fract( a.x / 1.05 ) - .5 ) * 1.05, y = a.y; float bd = max( max( step( abs( x ), .2 ) * step( .75, y ) * step( y, 1.45 ), step( abs( abs( x ) - .09 ), .06 ) * step( 0., y ) * step( y, .8 ) ), step( length( vec2( x, ( y - 1.62 ) * .8 ) ), .11 ) ); c = mix( c, mix( vec3( .12, .13, .17 ), vec3( .62, .55, .46 ), fract( h1 * 13. ) ), bd * step( .62, h1 ) * step( 1.2, abs( a.x ) ) * step( abs( a.x ), hw ) );
			c *= vec3( 1.06, 1., .92 ) * 1.15; F = .05; rf = vec3( .5 ); }
	}
	gGl = 1. - so; diffuseColor.rgb = mix( wall, vec3( .012 ), gGl ); gGlow *= so; gGlow += wall * so * inl * ( .10 + uDay * .42 ) * vec3( 1., .985, .955 ) + ( c * ( 1. - F ) + rf * F ) * gGl;
}`;
// the white of the hall. Daylight thrown back and forth between white floors is stood in for by a glow that grows towards the glass roof;
// where uv.x is 100 or more: a soffit, uv.y metres in from its edge, with a line of light and small lamps
function hallWhite() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, emissive: 0xffffff, envMapIntensity: .9 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FC.uniforms); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU; varying float vHY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSU = uv; vHY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSU; varying float vHY; uniform float uDay, uNight;')
      .replace('#include <emissivemap_fragment>', `float sf = step( 100., vSU.x ), li = sf * smoothstep( .10, .06, abs( vSU.y - .5 ) ), dl = sf * smoothstep( .13, .09, length( vec2( ( fract( vSU.x / 2.4 ) - .5 ) * 2.4, vSU.y - 1.7 ) ) );
	totalEmissiveRadiance = diffuseColor.rgb * mix( vec3( 1., .985, .95 ), vec3( 1., .88, .7 ), uNight ) * ( ( uDay * .62 + .06 ) * mix( .42, 1., smoothstep( 0., 17., vHY ) ) + uNight * .2 ) + vec3( 1., .93, .8 ) * ( li + dl ) * 1.5;`);
  };
  m.customProgramCacheKey = () => 'hallwhite'; return m;
}
// the floor: polished stone, brightest under the vault, a dark inlay and a brass line along both sides of the way
function hallFloor(map, cx) {
  const m = new THREE.MeshStandardMaterial({ map, color: 0xe6e0d6, roughness: .24, metalness: 0, emissive: 0xffffff, envMapIntensity: .8 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, FC.uniforms); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFX;').replace('#include <begin_vertex>', `#include <begin_vertex>\n\tvFX = position.x - ( ${cx.toFixed(1)} );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFX; uniform float uDay, uNight;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n\t{ float m = abs( vFX ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .70, .66, .60 ), .5 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .13, .125, .12 ), smoothstep( .27, .24, abs( m - 5.45 ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .55, .40, .20 ), smoothstep( .05, .03, abs( m - 5.05 ) ) ); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * ( ( uDay * .5 + .04 ) * mix( .34, 1., smoothstep( 8.4, 3., abs( vFX ) ) ) + uNight * .14 );')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.a = 1.13;');   // polished: the film pass mirrors the hall in it (js/gfx.js)
  };
  m.customProgramCacheKey = () => 'hallfloor'; return m;
}
function mats(floor, cx) {
  if (M) return M;
  M = { floor: hallFloor(floor.map, cx), store: FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: 0, emissive: 0xffffff }), {}, '', STORE, 'store1'), white: hallWhite(), glass: new THREE.MeshStandardMaterial({ color: 0xbfd6da, roughness: .06, metalness: 0, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
    petal: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .25, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .0, envMapIntensity: 1.3 }), folk: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }) };
  return M;
}

// the same white, the same shop fronts and the same petals for the store as a room (js/rooms/mall.js): white(): uv.x of 100 or more is a soffit (hallWhite); fronts(list): one mesh of
// walls [[x, z], [x, z], foot, height, seed, kind, { L, H, u, v }: the whole wall it is a part of, and where in it], seen from the side they run along from right to left; petals(at, n, geo): at(i) puts one: { x, y, z, rx, ry, rz, s, c }
const OWN = {}, own = (k, f) => OWN[k] || (OWN[k] = f());
export const white = () => own('white', hallWhite), storeMat = () => own('store', () => FC.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: 0, emissive: 0xffffff }), {}, '', STORE, 'store1'));
export function fronts(list) { const b = new Build(); for (const [p, q, y, h, sd, kd, o = {}] of list) { const n = b.p.length, v = o.v || 0; b.wall(p, q, v, v + h, [o.L ?? Math.hypot(q[0] - p[0], q[1] - p[1]), o.H ?? h, sd, kd], o.u || 0); for (let i = n + 1; i < b.p.length; i += 3) b.p[i] += y - v; } return b.mesh(storeMat(), true, true); }
export function petals(n, at, mob) {
  const mat = own('petal', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .15, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .1, envMapIntensity: 1.3 }));
  const geo = new THREE.PlaneGeometry(1.05, .5, 3, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.abs(x) / .56, 2.2))), .26 * x * x + .7 * y * y); } geo.computeVertexNormals(); const m = new THREE.InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) { const o = at(i); m.setMatrixAt(i, _m.compose(_p.set(o.x, o.y, o.z), _q.setFromEuler(_e.set(o.rx, o.ry, o.rz)), _s.setScalar(o.s))); m.setColorAt(i, o.c); } _s.setScalar(1); m.castShadow = !mob; m.receiveShadow = false; m.computeBoundingSphere(); return m;
}

/* ---------- shoppers who stand still: posed once, thinned out to a few hundred triangles, all of a kind in one draw ---------- */
function still(kind, r, pose, t, cell) {
  const f = PPL.figure(kind, r, 0), mx = new THREE.AnimationMixer(f.root), a = mx.clipAction(PPL.clip(pose)); a.play(); a.time = t * a.getClip().duration; mx.update(0); f.root.scale.setScalar(f.tall); f.root.updateMatrixWorld(true); f.mesh.skeleton.update();
  const s = f.mesh.geometry, P = s.attributes.position, C = s.attributes.color, v = new THREE.Vector3(), at = new Map(), of = [], p = [], c = [], n = [], id = [];
  for (let i = 0; i < P.count; i++) { f.mesh.getVertexPosition(i, v).applyMatrix4(f.mesh.matrixWorld); const k = [v.x, v.y, v.z].map(q => Math.round(q / cell)).join() + '|' + [C.getX(i), C.getY(i), C.getZ(i)].map(q => Math.round(q * 12)).join(); let o = at.get(k); if (o === undefined) { at.set(k, o = n.length); n.push(0); p.push(0, 0, 0); c.push(C.getX(i), C.getY(i), C.getZ(i)); } n[o]++; p[o * 3] += v.x; p[o * 3 + 1] += v.y; p[o * 3 + 2] += v.z; of.push(o); }
  n.forEach((q, i) => { for (let k = 0; k < 3; k++) p[i * 3 + k] /= q; }); for (let i = 0; i < s.index.count; i += 3) { const [x, y, z] = [0, 1, 2].map(k => of[s.index.getX(i + k)]); if (x !== y && y !== z && x !== z) id.push(x, y, z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); f.mesh.skeleton.dispose(); mx.stopAllAction(); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color(), _e = new THREE.Euler();
function crowd(g, list, mob) {   // list: [x, y, z, turn, pose 0 standing 1 walking]
  if (!(PPL.kinds().casual > 0)) return; const K = [['casual', 0, 'idle', .1], ['casual', 1, 'idle', .6], ['office', 1, 'idle', .35], ['casual', 2, 'walk', .2], ['office', 0, 'walk', .7]], n = PPL.kinds();
  K.forEach(([kind, r, pose, t], k) => {
    const walk = pose === 'walk' ? 1 : 0, own = list.filter((q, i) => q[4] === walk && i % (walk ? 2 : 3) === (walk ? k - 3 : k)); if (!own.length) return; const geo = still(kind, r % n[kind], pose, t, mob ? .05 : .035), m = new THREE.InstancedMesh(geo, M.folk, own.length);
    own.forEach(([x, y, z, a], i) => { m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_up, a), _s.setScalar(.96 + hsh(i * 7 + k) * .08))); m.setColorAt(i, _c.setHSL(hsh(i + k * 9), .18, .72 + hsh(i * 3 + k) * .2)); }); m.castShadow = !mob; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m);
  });
}

/* ---------- the store ---------- */
// z(d): where metre d of the course lies in the piece; X0, X1: the street front and the back; ops: [from, to] of each door
export function fill(g, { b0, b1, z, X0, X1, CX, ops, floor, pave, mob }) {
  mats(floor, CX); const D1 = b1 - 11, wh = new Build(), wl = new Build(), gl = new Build(), fl = new Build(), L = b1 - b0, r = lcg(565), keep = m => { m.userData.keep = 1; g.add(m); return m; };
  const face = (b, n, pts, uv) => { const [p, q, s] = pts, ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = s[0] - p[0], by = s[1] - p[1], bz = s[2] - p[2], c = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2]; uv = uv || [[0, 0], [0, 0], [0, 0], [0, 0]]; if (c < 0) { pts = [...pts].reverse(); uv = [...uv].reverse(); } b.quad(...pts, n, uv.flat()); };
  // floor: pale polished stone, a dark inlay along both sides of the way
  const nz = Math.ceil(L / 10); for (let i = 0; i < nz; i++) { const a = b0 + L * i / nz, b = b0 + L * (i + 1) / nz; face(fl, [0, 1, 0], [[X1, .165, z(a)], [X0, .165, z(a)], [X0, .165, z(b)], [X1, .165, z(b)]], [[0, i / nz], [1, i / nz], [1, (i + 1) / nz], [0, (i + 1) / nz]]); }
  keep(fl.mesh(M.floor, false, true));
  const ap = new Build(); for (let i = 0; i < nz; i++) ap.rect(X0, -20.05, z(b0 + L * (i + 1) / nz), z(b0 + L * i / nz), .15, 2.2); keep(ap.mesh(pave, false, true));   // paving along the street front
  // the galleries: slabs with a waving edge, a white band along it, glass and a rail on top
  const X = (s, q) => CX + s * q, wallAt = s => s < 0 ? WL : WR, edge = (d, l) => (l ? 7.05 : 5.95) + .5 * Math.sin(d / 8.5 + l * 1.3) + .16 * Math.sin(d / 3.3), st = mob ? 6 : 4, ns = Math.ceil(L / st);
  for (const s of [-1, 1]) for (const [l, y] of [[0, F1], [1, F2]]) for (let i = 0; i < ns; i++) {
    const a = b0 + L * i / ns, b = b0 + L * (i + 1) / ns, ea = edge(a, l), eb = edge(b, l), W = wallAt(s) + (l ? 0 : 1.6), za = z(a), zb = z(b), n = [-s, 0, (eb - ea) / (b - a) * -1], ln = Math.hypot(...n); n[0] /= ln; n[2] /= ln;
    wh.tint('#f1efea'); face(wh, n, [[X(s, ea), y - .55, za], [X(s, eb), y - .55, zb], [X(s, eb), y + .3, zb], [X(s, ea), y + .3, za]]); face(wh, [0, -1, 0], [[X(s, ea), y - .55, za], [X(s, eb), y - .55, zb], [X(s, W), y - .55, zb], [X(s, W), y - .55, za]], [[100 + a, 0], [100 + b, 0], [100 + b, W - eb], [100 + a, W - ea]]);
    wh.tint('#b9b0a4'); face(wh, [0, 1, 0], [[X(s, ea), y + .3, za], [X(s, eb), y + .3, zb], [X(s, W), y + .3, zb], [X(s, W), y + .3, za]]);
    const ga = ea + .12, gb = eb + .12; face(gl, n, [[X(s, ga), y + .3, za], [X(s, gb), y + .3, zb], [X(s, gb), y + 1.38, zb], [X(s, ga), y + 1.38, za]]);
    wh.tint('#5b5f63'); for (const [nn, p, q] of [[[-s, 0, 0], [.09, 1.36], [.09, 1.43]], [[0, 1, 0], [.09, 1.43], [.17, 1.43]], [[0, -1, 0], [.09, 1.36], [.17, 1.36]]]) face(wh, nn, [[X(s, ea + p[0]), y + p[1], za], [X(s, eb + p[0]), y + p[1], zb], [X(s, eb + q[0]), y + q[1], zb], [X(s, ea + q[0]), y + q[1], za]]);
  }
  // shop fronts upstairs
  for (const [l, y, h] of [[0, F1 + .3, F2 - F1 - .85], [1, F2 + .3, TOP - F2 - .3]]) { const at = (x, d0, d1, sd) => { const o = wl.p.length; wl.wall([x, z(d0)], [x, z(d1)], 0, h, [L, h, sd, 0]); for (let i = o + 1; i < wl.p.length; i += 3) wl.p[i] += y; }; at(X(-1, WL), b1, b0, .13 + l * .31); at(X(1, WR), b0, b1, .57 + l * .23); }
  { const k = Math.floor((D1 - 6 - b0 - 1) / 12.5) + 1, d = b0 + 1 + k * 12.5; wl.wall([X(-1, WL), z(b1)], [X(-1, WL), z(d)], .1, F1 - .5, [b1 - d, F1 - .5, .83, 0]); }   // and one downstairs, behind the escalators
  // the wall of plants at the far end (and at the near one, for the look back), in from the outer wall
  const ends = (d, e, sd) => { const a = [e > 0 ? X(1, WR) : X(-1, WL), z(d)], b = [e > 0 ? X(-1, WL) : X(1, WR), z(d)]; wl.wall(a, b, 0, TOP, [WL + WR, TOP, sd, 2]); }; ends(b1 - .5, 1, .3); ends(b0 + .5, -1, .6);
  // the ceiling beside the vault, the roof over it, the vault's ribs and glass
  const RV = 8, rise = 2.7, vy = q => TOP + .2 + rise * (1 - q * q / RV / RV); wh.tint('#f4f2ee');
  for (const s of [-1, 1]) { const o = s > 0 ? X0 - CX - .1 : CX - X1 - .1, n = Math.ceil(L / 10); for (let i = 0; i < n; i++) { const a = b0 + L * i / n, b = b0 + L * (i + 1) / n, za = z(a), zb = z(b); wh.tint('#f4f2ee'); face(wh, [0, -1, 0], [[X(s, RV), TOP, za], [X(s, RV), TOP, zb], [X(s, o), TOP, zb], [X(s, o), TOP, za]], [[100 + a, 0], [100 + b, 0], [100 + b, o - RV], [100 + a, o - RV]]); face(wh, [-s, 0, 0], [[X(s, RV), TOP, za], [X(s, RV), TOP, zb], [X(s, RV), TOP + .7, zb], [X(s, RV), TOP + .7, za]]); wh.tint('#77756f'); face(wh, [0, 1, 0], [[X(s, RV), TOP + .7, za], [X(s, RV), TOP + .7, zb], [X(s, o), TOP + .7, zb], [X(s, o), TOP + .7, za]]); } }
  const na = mob ? 6 : 10, step = mob ? 6 : 4, ribs = Math.floor(L / step); wh.tint('#e9e9e6');
  for (let i = 0; i <= ribs; i++) { const d = b0 + .3 + (L - .6) * i / ribs, zc = z(d), hw = .09; for (let k = 0; k < na; k++) { const a = -RV + 2 * RV * k / na, b = -RV + 2 * RV * (k + 1) / na, ya = vy(a), yb = vy(b), l = Math.hypot(b - a, yb - ya), nx = -(yb - ya) / l, ny = (b - a) / l; face(wh, [-nx, -ny, 0], [[CX + a, ya, zc - hw], [CX + b, yb, zc - hw], [CX + b, yb, zc + hw], [CX + a, ya, zc + hw]]); for (const e of [-1, 1]) face(wh, [0, 0, e], [[CX + a, ya, zc + e * hw], [CX + b, yb, zc + e * hw], [CX + b + nx * .34, yb + ny * .34, zc + e * hw], [CX + a + nx * .34, ya + ny * .34, zc + e * hw]]); } }
  for (const q of [-5.4, -2.7, 0, 2.7, 5.4]) wh.bar(CX + q, vy(q) + .06, vy(q) + .2, z((b0 + b1) / 2), L / 2 - .2, .05, 0, 1);
  { const n = Math.ceil(L / 12), k2 = mob ? 4 : 6; for (let i = 0; i < n; i++) for (let k = 0; k < k2; k++) { const a = b0 + L * i / n, b = b0 + L * (i + 1) / n, p = -RV + 2 * RV * k / k2, q = -RV + 2 * RV * (k + 1) / k2, m = (p + q) / 2; face(gl, [m / RV * .6, .8, 0], [[CX + p, vy(p) + .36, z(a)], [CX + q, vy(q) + .36, z(a)], [CX + q, vy(q) + .36, z(b)], [CX + p, vy(p) + .36, z(b)]]); } }
  // white columns that stand through all the floors, planters with small trees between them; neither comes near the way
  const trees = [], col = (x, d) => { const n = mob ? 10 : 16; wh.tint('#efeeea'); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, R = .36; face(wh, [Math.cos(m), 0, Math.sin(m)], [[x + Math.cos(a) * R, .16, z(d) + Math.sin(a) * R], [x + Math.cos(b) * R, .16, z(d) + Math.sin(b) * R], [x + Math.cos(b) * R, TOP, z(d) + Math.sin(b) * R], [x + Math.cos(a) * R, TOP, z(d) + Math.sin(a) * R]]); } };
  const box = (x, y0, y1, d, hw, hd, c, y = 0) => wh.tint(c).box(x, y0, y1, z(d), hw, hd);
  for (let d = b0 + 46.5, i = 0; d < b1 - 42; d += 12.5, i++) for (const s of [-1, 1]) {
    const x = X(s, s < 0 ? 6.7 : 6.45); if (i % 2) { col(x, d); continue; }
    const hw = s < 0 ? .85 : .7; box(x, .16, .62, d, hw, 2.7, '#ece9e3'); box(x, .62, .68, d, hw - .14, 2.56, '#3a2f26'); box(x, .5, .6, d + 3.35, hw * .8, .62, '#9a6b45'); box(x, .16, .5, d + 3.35, hw * .5, .5, '#8d8f90');
    for (const o of [-1.6, .1, 1.7]) trees.push([x + (r() - .5) * .2, .66, z(d + o + (r() - .5) * .4), 2.3 + r() * 1.1, .36 + r() * .1]);
  }
  for (const [x, y, zz, h] of trees) { wh.tint('#6b5342'); wh.box(x, y, y + h, zz, .045, .045); }
  { const geo = CITY.crown(4), m = new THREE.InstancedMesh(geo, CITY.C.hedge, trees.length * 2); geo.userData.shared = 1; trees.forEach(([x, y, zz, h, k], i) => { m.setMatrixAt(i * 2, _m.compose(_p.set(x, y + h + .1, zz), _q.setFromAxisAngle(_up, i * 1.7), _s.set(k, k * 1.15, k))); m.setColorAt(i * 2, _c.setRGB(1.5, 1.85, 1.2)); m.setMatrixAt(i * 2 + 1, _m.compose(_p.set(x, y + .28, zz + .3), _q, _s.set(.26, .2, .3))); m.setColorAt(i * 2 + 1, _c.setRGB(1.3, 1.7, 1.1)); }); m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = CITY.C.hedge.userData.depth; m.computeBoundingSphere(); keep(m); }
  // escalators: two lanes between glass, from point to point
  const riders = [], esc = (P, Q, side) => {   // P low, Q high; side: the unit vector across it
    const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], lh = Math.hypot(dx, dz), ux = dx / lh, uz = dz / lh, sl = Math.hypot(lh, dy), up = [-ux * dy / sl, lh / sl, -uz * dy / sl], hw = 1.45, at = (t, o, h) => [P[0] + dx * t + side[0] * o, P[1] + dy * t + h, P[2] + dz * t + side[1] * o], n = 4;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; wh.tint('#eceae5'); face(wh, up.map(v => -v), [at(a, -hw, -.95), at(b, -hw, -.95), at(b, hw, -.95), at(a, hw, -.95)], [[100 + a * sl, -.5], [100 + b * sl, -.5], [100 + b * sl, 2.4], [100 + a * sl, 2.4]]); for (const e of [-1, 1]) { const nn = [side[0] * e, 0, side[1] * e]; wh.tint('#eceae5'); face(wh, nn, [at(a, hw * e, -.95), at(b, hw * e, -.95), at(b, hw * e, .1), at(a, hw * e, .1)]); }
      for (const o of [-hw + .06, 0, hw - .06]) { face(gl, [side[0], 0, side[1]], [at(a, o, .1), at(b, o, .1), at(b, o, 1), at(a, o, 1)]); wh.tint('#1d1f22'); for (const [nn, p, q, h0, h1] of [[up, -.05, .05, 1.06, 1.06], [[side[0], 0, side[1]], .05, .05, .98, 1.06], [[-side[0], 0, -side[1]], -.05, -.05, .98, 1.06]]) face(wh, nn, [at(a, o + p, h0), at(b, o + p, h0), at(b, o + q, h1), at(a, o + q, h1)].map((v, k) => v)); } }
    const ns2 = Math.round(dy / .24); for (const o of [-.72, .72]) for (let i = 0; i < ns2; i++) { const a = i / ns2, b = (i + 1) / ns2, y1 = P[1] + dy * b, p = (t, q, y) => { const v = at(t, o + q, 0); v[1] = y; return v; }; wh.tint(i % 2 ? '#4a4d50' : '#565a5e'); face(wh, [0, 1, 0], [p(a, -.5, y1), p(b, -.5, y1), p(b, .5, y1), p(a, .5, y1)]); wh.tint('#2b2d30'); face(wh, [-ux, 0, -uz], [p(a, -.5, y1 - dy / ns2), p(a, .5, y1 - dy / ns2), p(a, .5, y1), p(a, -.5, y1)]); }
    for (const [t, o] of [[.28, -.72], [.5, .72], [.62, -.72]]) { const v = at((Math.floor(t * ns2) + .5) / ns2, o, 0), y1 = P[1] + dy * (Math.floor(t * ns2) + 1) / ns2, dir = o < 0 ? 1 : -1; riders.push([v[0], y1, v[2], Math.atan2(ux * dir, uz * dir), 0]); }
  };
  for (const [d, e] of [[b0 + 98, 1], [b0 + 164, -1]]) esc([X(-e, edge(d, 0) - .05), F1 + .3, z(d)], [X(e, edge(d, 1) - .05), F2 + .3, z(d)], [0, 1]);
  // the landing across the far end, with the escalators up to it facing whoever rides in
  wh.tint('#f1efea').box(CX + (WR - WL) / 2, F1 - .55, F1 + .3, z((D1 + b1 - .5) / 2), (WL + WR) / 2, (b1 - .5 - D1) / 2, 1, 0, true); face(gl, [0, 0, 1], [[X(-1, 1.9), F1 + .3, z(D1) + .02], [X(1, 5.8), F1 + .3, z(D1) + .02], [X(1, 5.8), F1 + 1.38, z(D1) + .02], [X(-1, 1.9), F1 + 1.38, z(D1) + .02]]); wh.tint('#5b5f63').box(X(1, 1.95), F1 + 1.38, F1 + 1.45, z(D1), 3.9, .05);
  esc([X(-1, 3.6), .17, z(D1 - 11.6)], [X(-1, 3.6), F1 + .3, z(D1)], [1, 0]);
  // the ribbon of petals
  { const dm = (b0 + b1) / 2 + 3, N = mob ? 230 : 420, geo = new THREE.PlaneGeometry(1.05, .5, 3, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.abs(x) / .56, 2.2))), .26 * x * x + .7 * y * y); } geo.computeVertexNormals(); const m = new THREE.InstancedMesh(geo, M.petal, N), a = new THREE.Color('#f7f3ec'), b = new THREE.Color('#f0b04a'), c = new THREE.Color('#d9503a');
    for (let i = 0; i < N; i++) { const t = i / N, u = t * 2 - 1, wd = 3.1 * Math.pow(1 - u * u * .92, .6), ph = t * 9.5, k = (r() * 2 - 1), x = CX + Math.cos(ph) * wd * k + (r() - .5) * .5, y = 11.6 + 2.2 * Math.sin(t * 7.2) * (1 - Math.abs(u) * .4) + Math.sin(ph) * wd * k * .75, d = dm + u * 23 + (r() - .5) * .8; m.setMatrixAt(i, _m.compose(_p.set(x, y, z(d)), _q.setFromEuler(_e.set((r() - .5) * 1.1, r() * 6.28, ph + (r() - .5) * .9)), _s.setScalar(.8 + r() * .7))); _c.copy(a).lerp(t < .5 ? b : c, Math.min(1, Math.abs(k) * 1.15)); m.setColorAt(i, _c); if (i % 14 === 0) { wh.tint('#8c8f92'); wh.box(x, y, vy(x - CX) + .05, z(d), .012, .012); } }
    m.castShadow = !mob; m.computeBoundingSphere(); keep(m); }
  // the outside: the street front with its doors, both ends, the back
  const Hx = 19.4, out = (a, b, y0, y1, len, sd, u0 = 0) => wl.wall(a, b, y0, y1, [len, y1 > 8 ? Hx : 8, sd, 1], u0), cuts = [b1, ops[1][1], ops[1][0], ops[0][1], ops[0][0], b0];
  for (let i = 0; i < 5; i++) out([X0, z(cuts[i])], [X0, z(cuts[i + 1])], i % 2 ? 7.2 : 0, Hx, L, .21, b1 - cuts[i]);
  out([X0, z(b0)], [X1, z(b0)], 0, Hx, X0 - X1, .43); out([X1, z(b1)], [X0, z(b1)], 0, Hx, X0 - X1, .77); out([X1, z(b0)], [X1, z(b1)], 0, Hx, L, .91);
  wh.tint('#dddad3'); wh.bar(X0 + .05, Hx - .1, Hx + .25, z((b0 + b1) / 2), L / 2 + .2, .3, 0, 1); for (const d of [b0, b1]) wh.box((X0 + X1) / 2, Hx - .1, Hx + .25, z(d), (X0 - X1) / 2, .3);
  // the liner behind the street front, and the walls between the entrance halls and the shops beside them
  for (let i = 0; i < 5; i++) { const n = Math.ceil((cuts[i] - cuts[i + 1]) / 10), y0 = i % 2 ? 7.2 : .16; for (let k = 0; k < n; k++) { const a = cuts[i] + (cuts[i + 1] - cuts[i]) * k / n, b = cuts[i] + (cuts[i + 1] - cuts[i]) * (k + 1) / n; wh.tint('#e6e2da'); face(wh, [-1, 0, 0], [[X0 - .16, y0, z(a)], [X0 - .16, y0, z(b)], [X0 - .16, TOP, z(b)], [X0 - .16, TOP, z(a)]]); } }
  // who is about: at the rails, along the shops, by the planters
  const list = [], put = (s, q, d, l, turn, walk) => list.push([X(s, q), [.17, F1 + .3, F2 + .3][l], z(d), turn, walk]);
  for (let i = 0; i < (mob ? 14 : 22); i++) { const s = i % 2 ? 1 : -1, d = b0 + 40 + (L - 80) * ((i + .2 + r() * .6) / (mob ? 14 : 22)), l = i % 5 === 4 ? 2 : 1; r() < .55 ? put(s, edge(d, l - 1) + .5, d, l, -s * Math.PI / 2 + (r() - .5) * .7, 0) : put(s, 7.6 + r() * .7, d, l, r() < .5 ? 0 : Math.PI, 1); }
  for (const [s, d, a] of [[-1, 60, .4], [-1, 61.1, 3.4], [1, 84, 2], [1, 109.6, -.6], [1, 110.5, 2.4], [-1, 134, 1.2], [-1, 159.4, 2.9], [1, 184.6, -2]]) put(s, 7.55, b0 + d, 0, a, 0);
  crowd(g, [...list, ...riders], mob);
  // the open shops of the ground floor (js/hero.js), without signs; their fittings are drawn only close by
  const fit = [], kinds = HERO.BAY_TYPES; let si = 3; for (let d = b0 + 1; d + 12 <= b1; d += 12.5) { const c = d + 6, near = ops.some(([a, b]) => c > a - 7 && c < b + 7);
    for (const [x, ry, deep] of [[X(-1, WL), Math.PI / 2, true], [X(1, WR), -Math.PI / 2, false]]) {
      if (!deep && near || deep && c > D1 - 1) continue; const t = HERO.mallBay(kinds[si++ % kinds.length], deep);
      for (const k of ['flat', 'inner']) { const m = new THREE.Mesh(t.shell[k], k === 'flat' ? HERO.mats.flat : HERO.mats.innerMall); m.position.set(x, .17, z(c)); m.rotation.y = ry; m.receiveShadow = k === 'flat'; g.add(m); }
      const lod = new THREE.LOD(); lod.addLevel(new THREE.Mesh(t.detail.inner, HERO.mats.innerMall), 0); lod.addLevel(new THREE.Object3D(), 62); lod.position.set(x, .17, z(c)); lod.rotation.y = ry; g.add(lod); fit.push(lod); } }
  for (const [d, e] of [[ops[0][1] + 7, 1], [ops[1][0] - 7, -1]]) box((X(1, WR) + X0) / 2 + .1, .16, F1 - .5, d, (X0 - X(1, WR)) / 2 + .1, .12, '#e6e2da');
  keep(wh.mesh(M.white, true, true)); keep(wl.mesh(M.store, true, true)); const G = keep(gl.mesh(M.glass, false, false)); G.renderOrder = 3; return fit;
}
