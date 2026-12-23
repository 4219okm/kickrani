/* What is written high on the big offices: a number or a letter of the building, or what is done in it, and nothing that could be anybody's
   name. Neighbours on one side of the road that stand close together are one site and share a way of counting (A동 B동, 연구동 A 연구동 B,
   1관 2관). All words are one sheet and one material; a building's own are one small mesh, on the wall to the road and on the one that
   looks at whoever comes riding up. */
import * as THREE from 'three';
import * as CITY from './city.js';
import { ring } from './facade.js';

const WAYS = [n => 'ABCD'[n] + '동', n => '연구동 ' + 'ABCD'[n], n => n + 1 + '관', n => '업무동 ' + (n + 1)], WORDS = WAYS.flatMap(w => [0, 1, 2, 3].map(w));
export const HOUSE = '본관';
const OF = new Map(); let M = null, WIDE = null;
const hsh = i => ((Math.imul(i + 17, 2654435761)) >>> 0) / 4294967296;
/* which building is called what. list: [{ i, d, half, side }] of the offices, in any order */
export function count(list) {
  OF.clear(); let way = 0;
  for (const side of [1, -1]) { let end = -1e9, n = 0; for (const r of list.filter(r => r.side === side).sort((a, b) => a.d - b.d)) { if (OF.has(r.i)) continue; if (r.d - r.half > end + 70 || n > 3) { n = 0; way = (way + 1 + Math.floor(hsh(r.i) * 2)) % WAYS.length; } OF.set(r.i, WAYS[way](n++)); end = r.d + r.half; } }
  return OF;
}
export const of = i => OF.get(i) || HOUSE;
function sheet(mob) {
  const W = mob ? 512 : 1024, c = document.createElement('canvas'), g = c.getContext('2d'), w = W / 2, h = W / 8; c.width = c.height = W; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 ${h * .78}px "Noto Sans KR",sans-serif`;
  WIDE = WORDS.map((t, i) => { const l = Math.min(w * .96, g.measureText(t).width); g.fillText(t, i % 2 * w + w * .01, (i >> 1) * h + h * .54, w * .96); return (l + w * .02) / h; }); g.fillRect(w * .8, h * 4, w * .16, h);   // and a plain field beside the shortest word, for the board behind letters on a pale front
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  M = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .1, alphaTest: .45, vertexColors: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 });
  M.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor;'); }; M.customProgramCacheKey = () => 'names'; CITY.night.signs.push(M);
}
/* the word on a building. g: its group, f: its outline there, h: how high; road: the direction (x, z) to the road and rider: to whoever comes
   riding up, both as the building sees them. On a pale front (PALE) the letters stand on a dark board */
const PALE = { band: 1, grid: 1, code: 1 };
export function put(g, f, h, word, { road, rider, mob = false }) {
  const k = WORDS.indexOf(word); if (k < 0 || h < 17) return; if (!M) sheet(mob);
  const o = ring(f), P = [], N = [], U = [], C = [], I = [], pale = PALE[g.userData.fam], H0 = Math.min(3.1, 1.15 + h * .035), u0 = k % 2 / 2, v1 = 1 - (k >> 1) / 8, y1 = h - 1.9;
  for (const [dir, seat] of [[road, .5], [rider, 1]]) {
    let best = null, w = H0 * WIDE[k] * .6, bs = 0; o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < w + 1.2) return; const n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = n[0] * dir[0] + n[1] * dir[1]; if (q > .75 && q * Math.min(L, 40) > bs) { bs = q * Math.min(L, 40); best = [a, b, L, n]; } });
    if (!best) continue; const [a, b, L, n] = best, W = seat < 1 ? L - 1.2 : Math.max(w, L / 2 - 4.6), H = Math.min(H0, W / WIDE[k]), y0 = y1 - H;   // beside the strip of windows an end wall has in its middle
    w = H * WIDE[k]; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    // seen from outside b is on the left: the word runs from b to a. seat: how far toward the road's end of the wall it hangs
    const toRoad = ux * road[0] + uz * road[1], m = seat < 1 ? L / 2 : toRoad > 0 ? L - w / 2 - .9 : w / 2 + .9, at = (t, y, o) => [a[0] + ux * t + n[0] * o, y, a[1] + uz * t + n[1] * o],
      add = (g, o, c, u, v0, u1, v1) => { const q = P.length / 3; P.push(...at(m + w / 2 + g, y0 - g, o), ...at(m - w / 2 - g, y0 - g, o), ...at(m - w / 2 - g, y1 + g, o), ...at(m + w / 2 + g, y1 + g, o)); for (let i = 0; i < 4; i++) { N.push(n[0], 0, n[1]); C.push(c, c, c * 1.02); } U.push(u, v0, u1, v0, u1, v1, u, v1); I.push(q, q + 1, q + 2, q, q + 2, q + 3); }, du = WIDE[k] / 8, e = .002;
    if (pale) add(.35, .72, .035, .42, 1 - 5 / 8 + .03, .46, 1 - 4 / 8 - .03); add(0, .78, .92, u0 + e, v1 - .125 + e, u0 + du, v1 - e);
  }
  if (!P.length) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
  g.add(new THREE.Mesh(geo, M));
}
