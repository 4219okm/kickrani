// 킥라니 — what stands beside the 탄천 trail at set distances (zone 2): a post every 500 m, a board that shows the way every 300 m, the box
// with the lifebuoy every 200 m. Each stands where its number says, so a length's are built once and shown again (js/tanworld.js places them).
import * as THREE from 'three';
import * as SS from './streamside.js';
import * as CO from './course.js';
import * as TC from './tancheon.js';
import * as RV from './riverside.js';
import { Kit, material, DIRS, POSTS, CELL } from './tansigns.js';

const W = TC.WATER, col = SS.col, STEEL = col(0x4d545b), WOOD = col(0x6b4a33), WHITE = [.72, .72, .7], ORANGE = col(0xc8461c);
const LAMPS = [16, 48, 80], ALL = new Map();
export const BOARD_U = -6.75, POST_U = 3.35, RING_U = 3.75;
// the places: [what, where along the trail, its number]. A board stands clear of the lamps, the benches and the bridges, a box clear of the stream's mouth
export const RINGS = Array.from({ length: Math.floor((TC.LEN - 100) / 200) + 1 }, (_, i) => 100 + 200 * i);
const mouth = TC.CONF.find(c => c[1] === '운중천')[0];
function clear(d, u) {
  const bad = q => { const k = Math.floor((q - RV.OFF) / RV.L), l = q - RV.OFF - k * RV.L; return Math.abs(q - mouth) < 47 || TC.BRIDGES.some(b => q > b[0] - 5 && q < b[1] + 3) || u < 0 && (LAMPS.some(a => Math.abs(l - a) < 2.5) || RV.spots(k).some(s => Math.abs(s[1] - u) < 1.6 && Math.abs(s[2] - l) < 2.4) || !RV.freeAt(u, q, .4)); };
  for (let i = 0; i < 40; i++) for (const e of [1, -1]) if (!bad(d + e * i * 2)) return d + e * i * 2; return d;
}
export const list = () => [...POSTS.map(d => ['km', d, d]), ...DIRS.map(d => ['dir', clear(d, BOARD_U), d]), ...RINGS.map(d => ['ring', clear(d, RING_U), d])].filter(q => q[1] < TC.LEN);
let L = null;
function draw(s, what, d, n, z) {
  const u = what === 'km' ? POST_U : what === 'dir' ? BOARD_U : RING_U, x = CO.px(d) + W * u, y = RV.groundAt(u, d) - .02;
  if (what === 'km') { s.box(x, y - .2, y + 1.62, z, .17, .05, STEEL); for (const f of [1, -1]) s.board(x, y + 1.17, z + f * .056, .32, .83, 'km' + n, f); }
  else if (what === 'dir') { for (const e of [-1, 1]) s.box(x + e * .86, y - .2, y + 2.75, z, .06, .06, WOOD); s.box(x, y + 1.42, y + 2.62, z, .8, .035, WOOD.map(v => v * .8)); s.box(x, y + 2.66, y + 2.75, z, 1.02, .12, WOOD, 1, 0, true); for (const f of [1, -1]) s.board(x, y + 2.02, z + f * .042, 1.56, 1, 'dir' + n, f); }   // the names are for those who go on; those who come see the same board from behind
  else { s.box(x, y - .2, y + .62, z, .05, .05, STEEL); s.box(x, y + .6, y + 1.62, z, .39, .13, ORANGE); s.box(x, y + 1.62, y + 1.68, z, .42, .17, WHITE, 1, 0, true); for (const f of [1, -1]) s.board(x, y + 1.11, z + f * .137, .74, .98, 'ring', f); s.tube([[x + .46, y - .1, z], [x + .46, y + 2.1, z]], .017, WHITE, 5); s.tube([[x + .46, y + 2.1, z], [x + .46, y + 2.3, z + .06], [x + .4, y + 2.3, z + .14]], .015, STEEL, 4); }   // … and the pole with a hook
}
// what stands in length k of the valley, or null
export function at(k, d0, mob) {
  if (ALL.has(k)) return ALL.get(k); L = L || list(); const s = new Kit(); for (const [what, d, n] of L) if (d >= d0 && d < d0 + RV.L) draw(s, what, d, n, d0 - d);
  if (!s.p.length) { ALL.set(k, null); return null; } const m = s.mesh(material(mob), false), g = new THREE.Group(); m.name = 'tanmarks'; m.geometry.userData.shared = 1; g.add(m); Object.assign(g.userData, { reuse: 1, baked: 1, tan: 1, span: RV.L }); ALL.set(k, g); return g;
}
