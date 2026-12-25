// 킥라니 — 하늘에서 본 판교. The whole of real 판교 (js/skymap.js, from OpenStreetMap) in the game's own metres: 2,700 buildings with their
// real outlines and heights, every road, stream, wood and park where it is. The title screen looks down on it, the camera dives through it
// to exit 1, and during the ride the same city stands behind the street as the far skyline, turned and placed as the rider moves along
// the real route. One draw for the buildings; ground, trees, cars and mountains only while the camera is up in the air.
import * as THREE from 'three';
import * as SM from './skymap.js';
import { PEAKS } from './sky.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => t * t * (3 - 2 * t);
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const [X0, X1, N0, N1] = SM.BOX, W = X1 - X0, H = N1 - N0;
const unpack = (a, o, n) => { const p = [a[o] / 2, a[o + 1] / 2]; for (let i = 1; i < n; i++) p.push(p[i * 2 - 2] + a[o + i * 2] / 2, p[i * 2 - 1] + a[o + i * 2 + 1] / 2); return p; };   // x, n, x, n, ...
export const PLACES = [['판교역', 0, 0, 62], ['봇들저류지공원', 0, 452, 34], ['화랑공원', -569, 269, 40], ['판교테크노밸리', -420, 900, 74], ['운중천', -1130, -160, 34], ['낙생대공원', -420, -936, 60], ['백현동 카페거리', 5, -1080, 44], ['탄천', 800, 760, 34]];

/* ---------------- where the ride is on the map ---------------- */
const WAY = SM.WAY, WN = WAY.length / 2, ST = SM.WAY_STEP;
const at = d => { const f = d / ST, i = Math.floor(f), t = f - i, a = ((i % WN) + WN) % WN * 2, b = (((i + 1) % WN) + WN) % WN * 2; return [(WAY[a] + (WAY[b] - WAY[a]) * t) / 2, (WAY[a + 1] + (WAY[b + 1] - WAY[a + 1]) * t) / 2]; };
// [x, n, heading (rad, clockwise from north)] at a distance along the lap; the heading is read over 90 m, so a corner is a sweep
export function poseAt(d, out = []) { const p = at(d), a = at(d - 45), b = at(d + 45); out[0] = p[0]; out[1] = p[1]; out[2] = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }

/* ---------------- facades ---------------- */
const PARS = `varying vec4 vF; varying vec4 vC; varying float vLit;
uniform sampler2D tDay, tNight, tN; uniform float uNight, uCap, uT, uShade; varying vec2 vP;
// how much of the footprint of a pixel (fw wide) a pulse train (period 1, on for d) fills: windows that fade to an even tone instead of crawling
float pt( float x, float d, float fw ){ fw = max( fw, 1e-4 ); float a = x - .5 * fw, b = x + .5 * fw; return clamp( ( ( floor( b ) * d + min( fract( b ), d ) ) - ( floor( a ) * d + min( fract( a ), d ) ) ) / fw, 0., 1. ); }
float h1( vec2 p ){ return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }`;
// vF: metres along the wall, height above ground, length of this wall (0: roof), height of the building; vC: kind, random, random, what an office by the square wears (0: any house of the town, else 1 + its place in js/facade.js FAMILIES)
const FACADE = `{
  float u = vF.x, v = vF.y, len = vF.z, top = vF.w, kd = vC.x, r1 = vC.y, r2 = vC.z; vec2 fw = max( fwidth( vF.xy ), vec2( 1e-3 ) ); vec3 c; float gl = 0., lit = 0.;
  if ( len < .5 ) {   // roofs: grey concrete, the green waterproof paint of low 판교 roofs, dark tiles
    float gn = texture2D( tDay, vF.xy / 90. ).g;
    c = kd < .5 ? mix( vec3( .36, .37, .38 ), vec3( .5, .49, .47 ), r1 ) : kd < 1.5 ? mix( vec3( .4, .41, .42 ), vec3( .62, .61, .58 ), r1 ) : r1 < .38 ? vec3( .16, .33, .22 ) : r1 < .62 ? vec3( .34, .2, .15 ) : r1 < .8 ? vec3( .2, .21, .24 ) : vec3( .52, .51, .48 );
    if ( kd > 3.5 && kd < 4.5 ) c = vec3( .7, .73, .74 );
    c *= .82 + .36 * gn;
    if ( len < -.5 ) {   // what stands on it, painted: a walk along the parapet, joints, rows of cooling units, a field of solar panels, a helipad on the biggest
      vec2 q = vF.xy, H = vec2( - len, top ), e = H - abs( q ); float fq = max( fw.x, fw.y ), nearK = 1. - smoothstep( .8, 2.6, fq ), big = step( 8., min( H.x, H.y ) ), office = max( step( .5, kd ) * step( kd, 1.5 ), step( .5, vC.w ) );
      c *= 1. - .16 * nearK * max( pt( q.x / 6., .03, fw.x / 6. ), pt( q.y / 6., .03, fw.y / 6. ) );
      float ed = min( e.x, e.y ); c = mix( c, vec3( .72, .72, .7 ), nearK * .8 * smoothstep( 1.1, .7, ed ) * step( 0., ed ) ); c *= 1. - .3 * nearK * smoothstep( .6, 1.2, ed ) * smoothstep( 2.4, 1.2, ed );
      float pad = big * office * step( .52, r2 ) * step( 13., min( H.x, H.y ) ), rr = length( q ), k = big * nearK * step( 3., ed ) * ( 1. - pad * step( rr, 11. ) );
      vec2 a = q / vec2( 3.6, 2.8 ), ai = floor( a ), af = fract( a ); float side = step( .5, fract( r1 * 7.3 ) ) * 2. - 1., cool = k * step( .3, h1( ai + r1 * 31. ) ) * step( 0., q.x * side ) * step( abs( q.y ), H.y * .55 ) * mix( .55, 1., office );
      cool *= step( h1( floor( ai / 3. ) + r2 * 11. ), .62 ); float bx = step( .12, af.x ) * step( af.x, .8 ) * step( .14, af.y ) * step( af.y, .72 ), sh = step( .2, af.x ) * step( af.x, .95 ) * step( .02, af.y ) * step( af.y, .72 );
      c = mix( c, c * .45, cool * sh ); c = mix( c, vec3( .8, .81, .8 ), cool * bx ); c = mix( c, vec3( .3, .32, .33 ), cool * smoothstep( .2, .14, length( ( af - vec2( .46, .43 ) ) * vec2( 1., .8 ) ) ) );
      vec2 b = q / vec2( 7.4, 3.2 ), bf = fract( b ); float sol = k * step( .3, fract( r2 * 5.7 ) ) * step( q.x * side, -1.5 ) * step( .06, bf.x ) * step( bf.x, .94 ) * step( .2, bf.y ) * step( bf.y, .82 );
      c = mix( c, vec3( .13, .19, .33 ) * ( .85 + .4 * pt( q.x / 1.2, .06, fw.x / 1.2 ) ) + .05, sol );
      if ( pad > .5 && nearK > 0. ) { float ring = smoothstep( .35, .1, abs( rr - 7.2 ) ), hh = max( step( abs( abs( q.x ) - 1.7 ), .42 ) * step( abs( q.y ), 2.9 ), step( abs( q.y ), .42 ) * step( abs( q.x ), 1.7 ) ); c = mix( c, vec3( .32, .44, .37 ), nearK * step( rr, 8.6 ) ); c = mix( c, vec3( .88, .88, .84 ), nearK * max( ring, hh ) ); }
    }
  } else if ( vC.w > .5 ) {   // teal, navy, white floor bands, white and clear strips, pierced metal, stone frames, pale blue
    float k = vC.w - 1.; vec3 g = k < .5 ? vec3( .31, .47, .49 ) : k < 1.5 ? vec3( .27, .34, .43 ) : k < 2.5 ? vec3( .46, .55, .59 ) : k < 3.5 ? vec3( .48, .59, .62 ) : k < 4.5 ? vec3( .54, .46, .38 ) : k < 5.5 ? vec3( .34, .41, .47 ) : k < 6.5 ? vec3( .45, .56, .61 ) : vec3( .24, .33, .42 );
    float fl = v / 4.1, hz = pt( fl, .28, fw.y / 4.1 ), band = step( 1.5, k ) * step( k, 2.5 ), frame = step( 4.5, k ) * step( k, 5.5 ), strip = step( 2.5, k ) * step( k, 3.5 ), metal = step( 3.5, k ) * step( k, 4.5 ); vec2 id = floor( vec2( u / 3., fl ) ); float chq = step( 6.5, k );
    c = g * ( .78 + .5 * h1( id + r1 * 53. ) ); c = mix( c, mix( g * .62, vec3( .86, .86, .84 ), max( band, frame ) ), hz * ( 1. - metal ) ); c = mix( c, vec3( .84, .85, .84 ), max( strip * step( h1( id + 9. ), .36 ), frame * pt( u / 4.2, .26, fw.x / 4.2 ) ) ); c = mix( c, vec3( .88, .89, .88 ), chq * pt( u / 3.9 + .5 * mod( floor( fl ), 2. ), .5, fw.x / 3.9 ) * pt( fl, .34, fw.y / 4.1 ) );   // the chequer of white panels on the two at exit 1
    gl = .7 * ( 1. - metal ) * ( 1. - hz * max( band, frame ) ); lit = ( 1. - hz ) * step( .5, h1( id + r1 * 31. ) ) * .6 * ( 1. - metal * .6 );
    if ( v < 7. ) { c = mix( vec3( .66, .63, .58 ), c, .4 ); lit = max( lit, .5 * pt( u / 7.5, .85, fw.x / 7.5 ) ); }
  } else if ( kd < .5 ) {   // flats: pale walls, glazed balconies floor on floor on the long sides, a painted band on the blind ends
    vec3 wall = r1 < .4 ? vec3( .72, .69, .63 ) : r1 < .7 ? vec3( .66, .66, .66 ) : vec3( .74, .66, .55 ), acc = r2 < .34 ? vec3( .4, .33, .28 ) : r2 < .67 ? vec3( .3, .36, .44 ) : vec3( .5, .48, .45 );
    float fl = v / 2.9, ff = fw.y / 2.9, longW = smoothstep( 13., 17., len );
    float strip = pt( fl - .3, .56, ff ), bay = pt( u / 3.6, .86, fw.x / 3.6 ), col = pt( u / 14.4, .88, fw.x / 14.4 );
    gl = mix( strip * pt( u / 4.5 - .3, .28, fw.x / 4.5 ) * .8, strip * bay * col, longW );
    c = mix( wall, acc, max( ( 1. - longW ) * smoothstep( .3, .34, fract( u / len ) ) * smoothstep( .7, .66, fract( u / len ) ) * .8, max( step( v, 6.5 ), step( top - 3.2, v ) ) * .75 ) );
    vec2 id = floor( vec2( u / 3.6, fl ) ); lit = gl * step( .52, h1( id + r1 * 71. ) ) * .75;
    c = mix( c, vec3( .11, .14, .17 ) * ( .8 + .7 * h1( id ) ), gl );
  } else if ( kd < 1.5 || kd > 4.5 && top > 16. ) {
    if ( r2 < .62 ) {   // glass offices: the same picture the square's towers wear
      vec2 uv = vec2( u / 16.8 + floor( r1 * 8. ) / 8., v / 16.8 ); vec3 p = texture2D( tDay, uv ).rgb; c = sqrt( p ) * mix( vec3( .72, .84, .94 ), vec3( .98, .9, .78 ), r1 ); gl = .6; lit = 0.;
      vLitCol += texture2D( tNight, uv ).rgb;
    } else {   // stone or panel fronts with ribbon windows
      vec3 wall = r1 < .35 ? vec3( .7, .68, .63 ) : r1 < .6 ? vec3( .34, .35, .37 ) : r1 < .8 ? vec3( .55, .42, .32 ) : vec3( .76, .76, .75 );
      float fl = v / 4.1; gl = pt( fl - .28, .58, fw.y / 4.1 ) * pt( u / 1.6, .9, fw.x / 1.6 ); vec2 id = floor( vec2( u / 3.2, fl ) );
      lit = gl * step( .45, h1( id + r1 * 31. ) ) * .8; c = mix( wall, vec3( .1, .15, .19 ) * ( .8 + .6 * h1( id ) ), gl );
    }
    if ( v < 4.6 ) { c = mix( vec3( .3, .27, .23 ), c, .35 ); lit = max( lit, .5 * pt( u / 5., .8, fw.x / 5. ) ); }
  } else {   // houses, schools, the rest
    vec3 wall = r1 < .25 ? vec3( .5, .28, .2 ) : r1 < .5 ? vec3( .7, .66, .58 ) : r1 < .75 ? vec3( .62, .62, .62 ) : vec3( .76, .73, .68 );
    float per = kd < 2.5 ? 3. : 3.8, fl = v / per; gl = pt( fl - .32, .42, fw.y / per ) * pt( u / 3.4 - .25, .46, fw.x / 3.4 ); vec2 id = floor( vec2( u / 3.4, fl ) );
    lit = gl * step( .5, h1( id + r1 * 17. ) ) * .7; c = mix( wall, vec3( .12, .15, .18 ), gl );
    if ( kd > 3.5 && kd < 4.5 ) { c = vec3( .7, .74, .74 ); gl = .3; lit = 0.; }
  }
  if ( len > .5 ) c *= mix( .72, 1., smoothstep( 0., 9., v ) );   // darker toward the foot, where the neighbours close off the sky
  diffuseColor.rgb = c * c * 1.3 * ( 1. - uShade * smoothstep( .54, .66, texture2D( tN, vP / 3400. + uT * .0016 ).r ) ); glz = gl; litK = lit;
}`;

function buildings(U, only) {
  const pos = [], nor = [], f = [], cc = [], ce = [], idx = [], r = lcg(77), B = SM.BLD; let k = 0, wr = 0;
  const V = (x, y, z, nx, ny, nz, u, v, l, h, kd, r1, r2, cx, cz) => { pos.push(x, y, z); nor.push(nx, ny, nz); f.push(u, v, l, h); cc.push(kd, r1, r2, wr); ce.push(cx, cz); return k++; };
  const one = (p, h, kd, base, extra, wear = 0) => {
    wr = wear; const n = p.length / 2; let cx = 0, cn = 0; for (let i = 0; i < n; i++) { cx += p[i * 2] / n; cn += p[i * 2 + 1] / n; }
    const r1 = r(), r2 = r(), y0 = base - 2, y1 = base + h;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2], an = p[i * 2 + 1], bx = p[j * 2], bn = p[j * 2 + 1], l = Math.hypot(bx - ax, bn - an); if (l < .3) continue;
      const nx = (bn - an) / l, nz = (bx - ax) / l;   // counter-clockwise on the map (x east, n north); z = -n
      const a = V(ax, y0, -an, nx, 0, nz, 0, -2, Math.max(l, .6), h, kd, r1, r2, cx, -cn); V(bx, y0, -bn, nx, 0, nz, l, -2, Math.max(l, .6), h, kd, r1, r2, cx, -cn);
      V(bx, y1, -bn, nx, 0, nz, l, h, Math.max(l, .6), h, kd, r1, r2, cx, -cn); V(ax, y1, -an, nx, 0, nz, 0, h, Math.max(l, .6), h, kd, r1, r2, cx, -cn); idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
    const pts = []; for (let i = 0; i < n; i++) pts.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
    // a roof is measured from its middle along the building's longest wall, and told how far it reaches: what stands on it is drawn by that
    let ex = 1, en = 0, el = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dn = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dn); if (l > el) { el = l; ex = dx / l; en = dn / l; } }
    let hu = 0, hv = 0; for (const q of pts) { hu = Math.max(hu, Math.abs((q.x - cx) * ex + (q.y - cn) * en)); hv = Math.max(hv, Math.abs((q.y - cn) * ex - (q.x - cx) * en)); }
    const o = k; for (const q of pts) V(q.x, y1, -q.y, 0, 1, 0, (q.x - cx) * ex + (q.y - cn) * en, (q.y - cn) * ex - (q.x - cx) * en, -Math.max(1, hu), hv, kd, r1, r2, cx, -cn);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) idx.push(o + t[0], o + t[1], o + t[2]);
    // the plant and lift rooms on the roof: a few boxes well inside the outline
    if (extra) {
      let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } A /= 2; if (A < 260 || h < 14) return;
      const m = kd < .5 ? 2 : Math.min(4, 1 + Math.floor(A / 900));
      for (let q = 0; q < m; q++) { const e = Math.floor(r() * n), t = .3 + r() * .4, ex = p[e * 2] + (p[((e + 1) % n) * 2] - p[e * 2]) * t, en = p[e * 2 + 1] + (p[((e + 1) % n) * 2 + 1] - p[e * 2 + 1]) * t, s = .45 + r() * .25, x = ex + (cx - ex) * s, z = en + (cn - en) * s, w = 1.8 + r() * 3.4, d = 1.8 + r() * 3.4, hh = 2 + r() * 2.4;
        const b = [x - w, z - d, x + w, z - d, x + w, z + d, x - w, z + d]; let inside = true; for (let i = 0; i < 4; i++) if (!pin(b[i * 2], b[i * 2 + 1], p)) inside = false; if (inside) box(b, y1, hh, cx, cn, r1); }
    }
  };
  const box = (b, y, h, cx, cn, r1) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = Math.hypot(b[j * 2] - b[i * 2], b[j * 2 + 1] - b[i * 2 + 1]), nx = (b[j * 2 + 1] - b[i * 2 + 1]) / l, nz = (b[j * 2] - b[i * 2]) / l;
      const a = V(b[i * 2], y, -b[i * 2 + 1], nx, 0, nz, 0, 0, 0, 9, 1, r1, .9, cx, -cn); V(b[j * 2], y, -b[j * 2 + 1], nx, 0, nz, 0, 0, 0, 9, 1, r1, .9, cx, -cn); V(b[j * 2], y + h, -b[j * 2 + 1], nx, 0, nz, 0, 0, 0, 9, 1, r1, .9, cx, -cn); V(b[i * 2], y + h, -b[i * 2 + 1], nx, 0, nz, 0, 0, 0, 9, 1, r1, .9, cx, -cn); idx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
    const o = k; for (let i = 0; i < 4; i++) V(b[i * 2], y + h, -b[i * 2 + 1], 0, 1, 0, b[i * 2], b[i * 2 + 1], 0, 9, 1, r1, .9, cx, -cn); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  only(one, r);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(nor.map(v => Math.round(v * 127)), 3, true)); g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cc, 4)); g.setAttribute('aO', new THREE.Float32BufferAttribute(ce, 2)); g.setIndex(idx);
  return g;
}
const pin = (x, y, p) => { let c = false; for (let i = 0, j = p.length / 2 - 1, n = p.length / 2; i < n; j = i++) { const a = p[i * 2 + 1], b = p[j * 2 + 1]; if ((a > y) !== (b > y) && x < (p[j * 2] - p[i * 2]) * (y - a) / (b - a) + p[i * 2]) c = !c; } return c; };
const eachB = cb => { const B = SM.BLD; for (let i = 0; i < B.length;) { const n = B[i + 2]; cb(B[i] & 7, B[i] >> 3, B[i + 1], unpack(B, i + 3, n)); i += 3 + n * 2; } };

function facadeMat(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; attribute vec4 aF; attribute vec4 aC; attribute vec2 aO; varying vec4 vF; varying vec4 vC; varying float vLit; uniform float uRide;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
	vF = aF; vC = aC; vLit = 0.; vP = position.xz;
	// on the ride the street builds its own houses: whatever of the map stands on it, or beside it as far as those reach, sinks away
	if ( uRide > .001 ) { vec4 o = modelMatrix * vec4( aO.x, 0., aO.y, 1. ); float ax = abs( o.x ), ah = - o.z, dd = length( o.xz );
		float keep = max( smoothstep( 118., 165., ax ), smoothstep( 330., 420., ah ) * smoothstep( 34., 58., ax ) ) * ( 1. - smoothstep( 1700., 2050., dd ) ) * step( - 60., ah + ax * .4 );
		transformed.y = mix( transformed.y, transformed.y * keep - ( 1. - keep ) * 8., uRide ); if ( keep < .01 ) transformed = vec3( aO.x, - 20., aO.y ); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', 'float glz = 0., litK = 0.; vec3 vLitCol = vec3( 0. );\n' + FACADE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( .85, .16, glz );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += ( vec3( 1., .74, .42 ) * litK * .9 + vLitCol * vLitCol * 2.2 ) * uNight;')
      .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('float hazeThin', 'fogFactor = min( fogFactor, 1. - exp( - vFogDepth * uCap ) );\n\tfloat hazeThin'));
  };
  m.customProgramCacheKey = () => 'skycity1';
  return m;
}

/* ---------------- the ground, painted like a photo from the air ---------------- */
const LANDC = ['#2c4a52', '#33472a', '#56703a', '#5f8250', '#6a6b6c', '#5d6f45', '#77786f', '#75724a', '#8a7a5c', '#7c7f5e', '#56793a', '#9c968a'];
const ROADW = [30, 26, 19, 9.5, 5, 3, 4], ROADC = ['#4b4d51', '#4e5054', '#525458', '#5b5d60', '#74757a', '#8f6a58', '#3d6570'];
function paint(px, box, sunXZ, slope, square) {
  const [ax, bx, an, bn] = box, w = Math.round((bx - ax) * px), h = Math.round((bn - an) * px), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), T = q => q.setTransform(px, 0, 0, -px, -ax * px, bn * px), path = (q, p, close = true) => { q.beginPath(); q.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); if (close) q.closePath(); };
  T(g); g.fillStyle = '#5b6b44'; g.fillRect(ax, an, bx - ax, bn - an);
  for (const l of SM.LAND) { g.fillStyle = LANDC[l[0]]; path(g, unpack(l, 1, (l.length - 1) / 2)); g.fill(); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  const lines = SM.LINES.map(l => ({ k: l[0], w: Math.max(l[1] / 2, l[2] ? ROADW[l[0]] * .5 : ROADW[l[0]] * .72), p: unpack(l, 4, l[3]) }));
  for (const l of lines) if (l.k < 4) { path(g, l.p, false); g.strokeStyle = '#a5a49e'; g.lineWidth = l.w + 7; g.stroke(); }   // pavements
  for (const l of lines) { path(g, l.p, false); g.strokeStyle = ROADC[l.k]; g.lineWidth = l.w; g.stroke(); }
  // lane lines: white dashes between lanes, a yellow line down the middle
  g.lineCap = 'butt';
  for (const l of lines) if (l.k < 3 || l.k === 3 && px > 1.5) { path(g, l.p, false); g.setLineDash([]); g.strokeStyle = 'rgba(236,232,220,.5)'; g.lineWidth = l.w - 1.2; g.globalCompositeOperation = 'source-over';
    if (px > .8) { g.strokeStyle = 'rgba(230,190,70,.75)'; g.lineWidth = .5; g.stroke(); g.setLineDash([5, 7]); g.strokeStyle = 'rgba(240,240,236,.6)'; for (const o of l.w > 14 ? [-.25, .25] : []) { off(g, l.p, l.w * o); g.lineWidth = .4; g.stroke(); } g.setLineDash([]); } }
  square.ground(g);
  // shadows of the buildings, laid out away from the sun, then a soft dark foot round each
  const s = document.createElement('canvas'), q = s.getContext('2d'); s.width = w; s.height = h; T(q); q.fillStyle = '#000';
  square.shade(q, sunXZ[0] * slope, sunXZ[1] * slope);
  eachB((k, t, hh, p) => { if (t && square.slab(k)) return; const dx = sunXZ[0] * hh * slope, dn = sunXZ[1] * hh * slope, n = p.length / 2, m = p.map((v, i) => v + (i % 2 ? dn : dx)); path(q, p); q.fill(); path(q, m); q.fill();
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; path(q, [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1], m[j * 2], m[j * 2 + 1], m[i * 2], m[i * 2 + 1]]); q.fill(); } });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .52; g.filter = `blur(${Math.max(.6, px * .9)}px)`; g.drawImage(s, 0, 0); g.filter = 'none'; g.globalAlpha = 1; s.width = 1;
  T(g); g.globalAlpha = .5; square.ground(g); g.globalAlpha = 1;   // the shade on the square is thinned: on the ride itself shadows reach only some way from the rider
  eachB((k, t, hh, p) => { if (t && square.slab(k)) return; path(g, p); g.strokeStyle = 'rgba(20,22,24,.28)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#55585a'; g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function off(g, p, o) { g.beginPath(); const n = p.length / 2; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p[b * 2] - p[a * 2], dn = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dn) || 1; g[i ? 'lineTo' : 'moveTo'](p[i * 2] - dn / l * o, p[i * 2 + 1] + dx / l * o); } }

/* ---------------- everything ---------------- */
// square: what js/plaza.js lends of the station square, so that the town from the air shows the place the ride starts in (own, slab, wear, ground, shade)
export function makeSkyCity({ scene, mob, noise, front, label, square, cut = m => m }) {
  const U = { tDay: { value: front[0] }, tNight: { value: front[1] }, uNight: { value: 0 }, uCap: { value: 1 / 2600 }, uRide: { value: 0 }, uT: { value: 0 }, tN: { value: noise }, uShade: { value: .34 } }, T = U.uT;
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; scene.add(root);
  /* the lie of the land: woods stand on hills (their mask, blurred), everything the ride passes is level */
  const GX = 111, GN = 139, HT = new Float32Array(GX * GN), M = 4, mw = Math.ceil(W / M), mh = Math.ceil(H / M), mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
  const mg = mc.getContext('2d', { willReadFrequently: true }); mg.setTransform(1 / M, 0, 0, -1 / M, -X0 / M, N1 / M);
  const fill = (p, col) => { mg.fillStyle = col; mg.beginPath(); mg.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) mg.lineTo(p[i], p[i + 1]); mg.closePath(); mg.fill(); };
  mg.fillStyle = '#000'; mg.fillRect(X0, N0, W, H);
  for (const l of SM.LAND) if (l[0] === 1) fill(unpack(l, 1, (l.length - 1) / 2), '#f00');
  { const d = mg.getImageData(0, 0, mw, mh).data, sat = new Float64Array((mw + 1) * (mh + 1)); for (let y = 0; y < mh; y++) { let s = 0; for (let x = 0; x < mw; x++) { s += d[(y * mw + x) * 4] / 255; sat[(y + 1) * (mw + 1) + x + 1] = sat[y * (mw + 1) + x + 1] + s; } }
    const box = (x, y, r) => { const a = clamp(x - r, 0, mw), b = clamp(x + r, 0, mw), c = clamp(y - r, 0, mh), e = clamp(y + r, 0, mh); return Math.max(0, sat[e * (mw + 1) + b] - sat[c * (mw + 1) + b] - sat[e * (mw + 1) + a] + sat[c * (mw + 1) + a]) / (2 * r) ** 2; };
    for (let j = 0; j < GN; j++) for (let i = 0; i < GX; i++) {
      const x = X0 + W * i / (GX - 1), n = N1 - H * j / (GN - 1), mx = Math.round((x - X0) / M), my = Math.round((N1 - n) / M); let v = Math.pow(box(mx, my, 28), 1.6) * 34 + Math.pow(box(mx, my, 62), 1.8) * 46, near = 1e9;
      for (let k = 0; k < WN; k += 4) near = Math.min(near, (WAY[k * 2] / 2 - x) ** 2 + (WAY[k * 2 + 1] / 2 - n) ** 2); HT[j * GX + i] = v * smooth(clamp((Math.sqrt(near) - 90) / 220, 0, 1)); } }
  const hAt = (x, n) => { const u = clamp((x - X0) / W, 0, .9999) * (GX - 1), v = clamp((N1 - n) / H, 0, .9999) * (GN - 1), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * GX + i; return (HT[q] * (1 - a) + HT[q + 1] * a) * (1 - b) + (HT[q + GX] * (1 - a) + HT[q + GX + 1] * a) * b; };

  /* buildings: the map's own, a draw for every 600 m square of town, so what lies behind the camera or out of sight costs nothing */
  const far = m => { m.defines = { ...m.defines, NO_BEND: '' }; return m; };   // the city stands as the map has it: it does not follow the street's bends (js/bend.js)
  const bm = far(facadeMat(U)), cells = new Map(); eachB((k, t, h, p) => { if (t) return; const q = Math.floor(p[0] / 600) + ',' + Math.floor(p[1] / 600); cells.has(q) ? cells.get(q).push([p, h, k]) : cells.set(q, [[p, h, k]]); });
  const blocks = [...cells.values()].map(c => { const g = buildings(U, one => { for (const [p, h, k] of c) one(p, h, k, hAt(p[0], p[1]), true); }); g.computeBoundingSphere(); const m = new THREE.Mesh(g, bm); root.add(m); return m; });
  // the towers round the square are the game's own once the camera is down among them; from high up plain ones stand in
  // (the four on the square itself and its ring are the game's own from the air too: js/plaza.js, js/landmark.js)
  const stand = new THREE.Mesh(buildings(U, one => eachB((k, t, h, p) => { if (t && !square.own(p)) one(p, h, k, 0, true, square.wear(p)); })), bm); stand.frustumCulled = false; root.add(stand);
  // the ground beyond the street on the ride: the same map, painted small
  const lay = (y, st = 1) => { const g = new THREE.PlaneGeometry(W, H, (GX - 1) / st, (GN - 1) / st).rotateX(-Math.PI / 2), row = (GX - 1) / st + 1, p = g.attributes.position, col = new Float32Array(p.count * 4); g.translate((X0 + X1) / 2, 0, -(N0 + N1) / 2);
    for (let i = 0; i < p.count; i++) p.setY(i, HT[Math.floor(i / row) * st * GX + i % row * st] + y); g.computeVertexNormals(); for (let i = 0; i < p.count; i++) col.set([1, 1, 1, clamp(Math.min(p.getX(i) - X0, X1 - p.getX(i), -p.getZ(i) - N0, N1 + p.getZ(i)) / 260, 0, 1)], i * 4); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); return g; };
  const detail = m => { m.onBeforeCompile = s => { s.uniforms.tN = U.tN; s.uniforms.uCap = U.uCap; s.uniforms.uT = U.uT; s.uniforms.uShade = U.uShade; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform sampler2D tN; uniform float uCap, uT, uShade;').replace('#include <map_fragment>', `#include <map_fragment>
	{ float a = texture2D( tN, vP / 620. ).r, b = texture2D( tN, vP / 90. ).g, c = texture2D( tN, vP / 17. ).g; diffuseColor.rgb *= ( .6 + .34 * a + .3 * b + .16 * c ) * ( 1. - uShade * smoothstep( .54, .66, texture2D( tN, vP / 3400. + uT * .0016 ).r ) ); float gr = clamp( ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) * 14., 0., 1. ); diffuseColor.rgb *= mix( 1., .45 + 1.1 * texture2D( tN, vP / 48. ).b * ( .5 + texture2D( tN, vP / 9. ).g ), gr ); }`)
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('float hazeThin', 'fogFactor = min( fogFactor, 1. - exp( - vFogDepth * uCap ) );\n\tfloat hazeThin')); }; m.customProgramCacheKey = () => 'skyground'; return m; };
  const base = new THREE.Mesh(lay(-.6, 2), far(cut(detail(new THREE.MeshStandardMaterial({ map: paint(.16, SM.BOX, [0, 0], 0, square), roughness: 1, vertexColors: true }))))); base.frustumCulled = false; root.add(base);

  /* what is there only from the air */
  const air = new THREE.Group(); root.add(air); let built = false, parts = null;
  function buildAir(sunDir) {
    if (built) return; built = true; const r = lcg(5), L = Math.hypot(sunDir.x, sunDir.z) || 1, sx = [-sunDir.x / L, sunDir.z / L], slope = Math.min(1.9, L / Math.max(.12, sunDir.y));
    const land = new THREE.Mesh(lay(-.35), detail(new THREE.MeshStandardMaterial({ map: paint(mob ? .58 : .95, SM.BOX, sx, slope, square), roughness: 1, vertexColors: true, transparent: true }))); land.renderOrder = -4;
    // closer up round the station
    const ib = [-330, 330, -330, 330], ig = new THREE.PlaneGeometry(660, 660).rotateX(-Math.PI / 2), near = new THREE.Mesh(ig, detail(new THREE.MeshStandardMaterial({ map: paint(mob ? 1.55 : 3.1, ib, sx, slope, square), roughness: 1 }))); near.position.y = -.2; near.renderOrder = -3;
    // the country round it: flat town land to the east and south, then the real ridges (js/sky.js) in their bearings
    const RN = 44, AN = 300, fp = [], fi = [], fc = [], cx = -550, cn = 520, h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
    const ridge = (x, y) => { let v = 0, a = .5, w = 1; for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(vn(x, y) * 2 - 1); v += n * n * a * w; w = clamp(n * n * 1.4, 0, 1); x = x * 2.03 + 17; y = y * 2.03 + 5; a *= .5; } return v; };
    // each peak of js/sky.js stands where it is, as a massif with spurs running off it; low wooded hills between the towns
    const farH = (az, km) => { const t = az * Math.PI / 180, x = Math.sin(t) * km, y = Math.cos(t) * km, r = ridge(x * .42 + 9, y * .42 + 4); let h = 0;
      for (const [b, k, top, wd] of PEAKS) { const q = b * Math.PI / 180, dx = x - Math.sin(q) * k * .8, dy = y - Math.cos(q) * k * .8, s = .75 + wd * .11, d = (dx * dx + dy * dy) / (s * s); h = Math.max(h, (top - 60) * Math.exp(-d * .8) * (.42 + .95 * r)); }
      const X = cx + x * 1000, N = cn + y * 1000, out = Math.hypot(Math.max(X0 - X, X - X1, 0), Math.max(N0 - N, N - N1, 0)); return Math.max(h, (r - .34) * 330 * smooth(clamp((km - 2.2) / 2.4, 0, 1))) * smooth(clamp((out - 60) / 900, 0, 1)) - 4; };
    for (let i = 0; i <= RN; i++) for (let a = 0; a <= AN; a++) { const km = 1.2 + 15 * Math.pow(i / RN, 1.7), az = a * 360 / AN, t = az * Math.PI / 180, h = farH(az, km); fp.push(cx + Math.sin(t) * km * 1000, h - 1.5, -(cn + Math.cos(t) * km * 1000));
      const k = clamp((h - 14) / 40, 0, 1), v = vn(az * .9, km * 6); fc.push((.115 + .09 * v) * (1 - k) + .034 * k, (.145 + .07 * v) * (1 - k) + .066 * k, (.098 + .06 * v) * (1 - k) + .026 * k); if (i < RN && a < AN) { const q = i * (AN + 1) + a; fi.push(q, q + 1, q + AN + 1, q + 1, q + AN + 2, q + AN + 1); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setIndex(fi); fg.computeVertexNormals(); if (fg.attributes.normal.getY(200) < 0) { const q = fg.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } fg.computeVertexNormals(); }
    const farM = detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), farL = new THREE.Mesh(fg, farM); farL.renderOrder = -5;
    // the towns beyond the map: estates of flats in rows and quarters of low houses, each on its own bearing, lost in the haze
    const town = new THREE.Mesh(buildings(U, (one, q) => { for (let i = 0; i < (mob ? 58 : 130); i++) {
      const az = q() * 360, km = 1.7 + q() * q() * 6, t = az * Math.PI / 180, x0 = cx + Math.sin(t) * km * 1000, n0 = cn + Math.cos(t) * km * 1000, a = Math.floor(q() * 6) * .26, c = Math.cos(a), s = Math.sin(a), flats = q() < .62, nx = flats ? 3 + Math.floor(q() * 2) : 4, nn = flats ? 3 + Math.floor(q() * 3) : 4;
      const gx = flats ? 72 + q() * 14 : 40, gn = flats ? 48 + q() * 10 : 34, top = flats ? 42 + q() * 34 : 10 + q() * 10;
      for (let j = 0; j < nx; j++) for (let k = 0; k < nn; k++) { if (q() < .1) continue; const u0 = (j - nx / 2) * gx, v0 = (k - nn / 2) * gn, x = x0 + u0 * c - v0 * s, n = n0 + u0 * s + v0 * c; if (x > X0 - 40 && x < X1 + 40 && n > N0 - 40 && n < N1 + 40) continue;
        const kx = (x - cx) / 1000, kn = (n - cn) / 1000, az1 = Math.atan2(kx, kn) * 180 / Math.PI, km1 = Math.hypot(kx, kn), gh = farH(az1, km1); if (gh > 24) continue;
        const d = flats ? 26 + q() * 5 : 9 + q() * 7, w = flats ? 6.5 : 7 + q() * 4, P = (u, v) => [x + u * c - v * s, n + u * s + v * c]; one([...P(-d, -w), ...P(d, -w), ...P(d, w), ...P(-d, w)], top * (.86 + q() * .28), flats ? 0 : 1, gh - 4, false); } } }), bm);
    // water that mirrors the sky
    const wp = [], wi = []; for (const l of SM.LAND) if (l[0] === 0) { const p = unpack(l, 1, (l.length - 1) / 2), pts = []; for (let i = 0; i < p.length; i += 2) pts.push(new THREE.Vector2(p[i], p[i + 1])); const o = wp.length / 3; for (const q of pts) wp.push(q.x, -.1, -q.y); try { for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) wi.push(o + t[0], o + t[1], o + t[2]); } catch (e) { } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(wp.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); wg.setIndex(wi);
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x1d4148, roughness: .12, metalness: .1, envMapIntensity: 1.5, side: THREE.DoubleSide }));
    // trees: thick in the woods, scattered in the parks, among the flats and along the big roads
    mg.fillStyle = '#000'; mg.fillRect(X0, N0, W, H); const DEN = { 1: '#ff0000', 2: '#700000', 5: '#780000', 9: '#400000', 10: '#480000', 7: '#0c0000' };
    for (const l of SM.LAND) fill(unpack(l, 1, (l.length - 1) / 2), DEN[l[0]] || '#000');
    mg.lineCap = 'round'; for (const l of SM.LINES) if (l[0] < 5) { const p = unpack(l, 4, l[3]), w = Math.max(l[1] / 2, ROADW[l[0]] * .72); mg.beginPath(); mg.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) mg.lineTo(p[i], p[i + 1]); if (l[0] < 3) { mg.strokeStyle = '#a00000'; mg.lineWidth = w + 14; mg.stroke(); } mg.strokeStyle = '#000'; mg.lineWidth = w + 3; mg.stroke(); }
    eachB((k, t, h, p) => { fill(p, '#000'); mg.strokeStyle = '#000'; mg.lineWidth = 7; mg.stroke(); });
    const md = mg.getImageData(0, 0, mw, mh).data, TN = mob ? 9500 : 26000, mtx = new THREE.Matrix4(), col = new THREE.Color(), tg = new THREE.IcosahedronGeometry(1, 0); tg.computeVertexNormals(); { const p = tg.attributes.position, q = tg.attributes.normal; for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i), p.getY(i) + .25, p.getZ(i)); }
    const trees = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 1 }), TN); let tn = 0;
    for (let i = 0; i < TN * 60 && tn < TN; i++) { const x = X0 + r() * W, n = N0 + r() * H, v = md[(Math.min(mh - 1, Math.floor((N1 - n) / M)) * mw + Math.min(mw - 1, Math.floor((x - X0) / M))) * 4] / 255; if (r() * 1.3 > v || Math.abs(x) < 60 && n > -160 && n < 520) continue; const s = 3 + r() * 2.6, y = hAt(x, n); mtx.makeScale(s, s * (.9 + r() * .35), s); mtx.setPosition(x, y + s * .75, -n); trees.setMatrixAt(tn, mtx); const g = .6 + r() * .55; trees.setColorAt(tn++, col.setRGB((.075 + r() * .045) * g, (.115 + r() * .025) * g, .04 * g)); }
    trees.count = tn; trees.frustumCulled = false;
    // cars on the big roads
    const CN = mob ? 160 : 380, ways = SM.LINES.filter(l => l[0] < 3 && l[3] > 1).map(l => { const p = unpack(l, 4, l[3]), s = [0]; for (let i = 1; i < l[3]; i++) s.push(s[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1])); return { p, s, L: s[s.length - 1], w: Math.max(l[1] / 2, ROADW[l[0]] * .5), one: l[2] }; }).filter(w => w.L > 60), sum = ways.reduce((a, w) => a + w.L, 0);
    const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 1.5, 4.6), new THREE.MeshStandardMaterial({ roughness: .35, metalness: .3 }), CN), run = []; cars.frustumCulled = false;
    for (let i = 0; i < CN; i++) { let k = r() * sum, w = ways[0]; for (const q of ways) { if ((k -= q.L) < 0) { w = q; break; } } const back = !w.one && r() < .5, bus = r() < .06; run.push({ w, s: r() * w.L, v: 9 + r() * 9, dir: back ? -1 : 1, o: (.18 + r() * .22) * w.w, l: bus ? 2.3 : 1 }); cars.setColorAt(i, bus ? col.set(r() < .5 ? 0xc8322b : 0x2f7d4a) : col.setHex([0xe9e9e6, 0xe9e9e6, 0x15171a, 0x15171a, 0x8c9096, 0x5b6068, 0x27405f, 0x7a1f1f][Math.floor(r() * 8)])); }
    // the way of the ride, a line of light along the real streets
    const rp = [], ro = [], rs = [], ri = []; for (let i = 0; i <= WN; i++) { const p = at(i * ST), a = at(i * ST - 12), b = at(i * ST + 12), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nn = (b[0] - a[0]) / l; for (const s of [-1, 1]) { rp.push(p[0], 7, -p[1]); ro.push(nx * s, 0, -nn * s); rs.push(i * ST, s); } if (i < WN) { const q = i * 2; ri.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('off', new THREE.Float32BufferAttribute(ro, 3)); rg.setAttribute('s', new THREE.Float32BufferAttribute(rs, 2)); rg.setIndex(ri);
    const route = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: { t: T, k: { value: 1 }, w: { value: 7 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 off; attribute vec2 s; uniform float w; varying vec2 vS; void main(){ vS = s; gl_Position = projectionMatrix * modelViewMatrix * vec4( position + off * w, 1. ); }',
      fragmentShader: 'uniform float t, k; varying vec2 vS; void main(){ float e = 1. - abs( vS.y ), p = pow( fract( vS.x / 420. - t * .32 ), 5. ); gl_FragColor = vec4( vec3( .5, .95, .06 ) * ( smoothstep( 0., .8, e ) * .32 + smoothstep( .6, 1., e ) * ( .3 + p * 3.4 ) ) * k, 1. ); }' })); route.frustumCulled = false; route.renderOrder = 6;
    // the station: rings spreading on the square
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: T, k: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: 'uniform float t, k; varying vec2 vUv; void main(){ float r = length( vUv - .5 ) * 2., a = 0.; for ( int i = 0; i < 2; i ++ ) { float f = fract( t * .4 + float( i ) * .5 ); a += smoothstep( .05, .0, abs( r - f ) ) * ( 1. - f ); } gl_FragColor = vec4( vec3( .7, 1., .2 ) * a * k, 1. ); }' })); ring.position.y = 9; ring.renderOrder = 7;
    // names on the map
    const names = PLACES.map(([s, x, n, h], i) => { const t = tag(label(s), !i), o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false, toneMapped: false })), k = (i ? .062 : .084) * (mob ? .62 : 1); o.scale.set(k * t.image.width / t.image.height, k, 1); o.center.set(.5, 0); o.position.set(x, h + hAt(x, n), -n); o.renderOrder = 9; return o; });
    const pt = [0, 1, 2].map(k => puffTex(k)), puffs = [], PN = mob ? 16 : 30; for (let i = 0; i < PN; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt[i % 3], transparent: true, depthWrite: false, opacity: .9, fog: false })), a = r() * 6.28, d = 700 + r() * 2900, w = 420 + r() * 760; m.position.set(cx * .4 + Math.sin(a) * d, 520 + r() * 330, -cn * .4 + Math.cos(a) * d); m.scale.set(w, w * (.42 + r() * .16), 1); m.material.rotation = (r() - .5) * .3; m.userData = { x0: m.position.x, o: .55 + r() * .4 }; m.renderOrder = 8; puffs.push(m); }
    // the one the camera falls through
    { const m = puffs[0]; m.position.set(150, 470, 60); m.scale.set(620, 300, 1); m.userData.x0 = 150; m.userData.o = 1; m.userData.key = 1; }
    air.add(...puffs, farL, land, near, town, water, trees, cars, route, ring, ...names); parts = { puffs, land, near, farL, town, trees, cars, run, route, ring, names };
  }
  function tag(s, big) { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '700 44px "Noto Sans KR",sans-serif'; g.font = F; const w = Math.ceil(g.measureText(s).width) + 56; c.width = w; c.height = 128; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = big ? '#b8e60a' : 'rgba(12,18,26,.72)'; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, 72, 36) : g.rect(2, 2, w - 4, 72); g.fill(); g.fillStyle = big ? '#12200a' : '#fff'; g.fillText(s, w / 2, 40); g.fillStyle = big ? '#b8e60a' : 'rgba(255,255,255,.75)'; g.fillRect(w / 2 - 1.5, 74, 3, 54);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function puffTex(k) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = lcg(31 + k * 7); g.globalCompositeOperation = 'source-over';
    const bl = []; for (let i = 0; i < 46; i++) { const x = .5 + (r() + r() + r() - 1.5) * .5, q = 1 - Math.abs(x - .5) * 1.9; const w = (.05 + r() * .13) * Math.max(.3, q); bl.push([clamp(x, w + .02, .98 - w), .66 - r() * .34 * q, w]); }   // whole inside the picture: a cloud cut off at its edge shows a straight side
    bl.sort((a, b) => a[1] - b[1]); for (const [x, y, w] of bl) { const s = g.createRadialGradient(x * n - w * n * .25, y * n - w * n * .35, 0, x * n, y * n, w * n), t = clamp((y - .3) / .4, 0, 1), v = q => Math.round(q); s.addColorStop(0, `rgba(${v(255 - t * 26)},${v(255 - t * 20)},${v(255 - t * 10)},.42)`); s.addColorStop(.6, `rgba(${v(240 - t * 34)},${v(243 - t * 28)},${v(250 - t * 18)},.2)`); s.addColorStop(1, 'rgba(225,232,244,0)'); g.fillStyle = s; g.fillRect(0, 0, n, n); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const pose = [], m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3();
  let carT = 0;
  return {
    root, U, buildAir, hAt, get parts() { return parts; }, get ready() { return built; },
    // the painted ground and the rest of the view from the air leave the scene once the ride is under way; what comes back lets go of their memory
    dropAir() { if (!parts) return null; const gone = []; air.traverse(o => { if (o.isMesh || o.isSprite) gone.push(o); }); air.clear(); parts = null; built = false;
      return () => { for (const o of gone) { if (!o.isSprite) o.geometry.dispose(); if (o.material !== bm) { o.material.map?.dispose(); o.material.dispose(); } } }; },
    // eye: the camera on the first screen, where the names are read; beside: its text covers the left half of a wide screen, no names under it
    // d: distance on the lap; sky: 0 on the ride .. 1 up in the air; far: the haze's far end; k: how much of the marks (route, names) shows
    // at: where the rider stands in the picture (z)
    update({ deep, d, at = 0, head, sky, high, night, fogFar, dt, marks, show, cam, sunCol, beside, eye }) {
      root.visible = show; if (!show) return;
      poseAt(d, pose); if (head !== undefined) pose[2] = head; const c = Math.cos(pose[2]), s = Math.sin(pose[2]); root.rotation.y = pose[2];
      // the map point under the rider comes to the origin: x' = x cos + z sin, z' = -x sin + z cos, with z = -n
      root.position.set(-(pose[0] * c - pose[1] * s), 0, at - (-pose[0] * s - pose[1] * c));
      for (const m of blocks) { const q = m.geometry.boundingSphere, x = q.center.x * c + q.center.z * s + root.position.x, z = -q.center.x * s + q.center.z * c + root.position.z; m.visible = sky > 0 || z < q.radius && x * x + z * z < (2050 + q.radius) ** 2; }
      stand.visible = sky > 0 && high; base.visible = !sky && !deep; U.uRide.value = sky > 0 ? 0 : 1; U.uNight.value = night; U.uCap.value = sky > 0 ? 1 / 7000 : 680 / Math.max(80, fogFar) / 2100;
      air.visible = sky > 0; if (!parts || sky <= 0) return;
      T.value += dt; parts.route.material.uniforms.k.value = parts.ring.material.uniforms.k.value = marks; parts.route.visible = parts.ring.visible = marks > .01; for (const o of parts.names) {   // a name slides along its place's pin to stay whole on a narrow screen; its place out of sight, it goes
        const x = eye ? o.getWorldPosition(v).project(eye).x : 0, w = eye ? o.scale.x * eye.projectionMatrix.elements[0] : 1, k = marks * (eye ? smooth(clamp((1.02 - Math.abs(x)) / .1, 0, 1)) : 1) * (beside ? smooth(clamp(x / .14 + .1, 0, 1)) : 1); o.material.opacity = k; o.visible = k > .01; if (eye) o.center.x = clamp(.5, 1 - (.97 - x) / w, (x + .97) / w);
      }
      for (const m of parts.puffs) { m.position.x = m.userData.x0 + (T.value * 5) % 900 * (m.userData.key ? 0 : 1); const q = m.position.distanceTo(cam); m.material.opacity = m.userData.o * smooth(clamp((q - 25) / (m.userData.key ? 60 : 420), 0, 1)) * clamp(cam.y / 160, 0, 1); m.visible = m.material.opacity > .01; if (sunCol) m.material.color.copy(sunCol); }
      if ((carT += dt) > (mob ? .05 : .02)) { const R = parts.run; for (let i = 0; i < R.length; i++) { const a = R[i], w = a.w; a.s = (a.s + a.v * a.dir * carT + w.L) % w.L; let k = 1; while (k < w.s.length - 1 && w.s[k] < a.s) k++; const p = w.p, t = (a.s - w.s[k - 1]) / (w.s[k] - w.s[k - 1] || 1), dx = p[k * 2] - p[k * 2 - 2], dn = p[k * 2 + 1] - p[k * 2 - 1], l = Math.hypot(dx, dn) || 1, e = a.dir * (w.one ? a.o - w.w * .3 : a.o);
        const x = p[k * 2 - 2] + dx * t + dn / l * e, n = p[k * 2 - 1] + dn * t - dx / l * e; q4.setFromAxisAngle(up, Math.atan2(-dx * a.dir, dn * a.dir)); m4.compose(v.set(x, .9 + hAt(x, n), -n), q4, one.set(a.l > 1 ? 1.25 : 1, a.l > 1 ? 2 : 1, a.l)); parts.cars.setMatrixAt(i, m4); } parts.cars.instanceMatrix.needsUpdate = true; carT = 0; }
    }
  };
}
