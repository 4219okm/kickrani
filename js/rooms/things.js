/* What stands in the rider's way in the rooms: each thing once or a few times over, of the cafe street's layered material, one draw apiece.
   dim: half its width, half its depth, its height; say: what the fall is put down to; why: the two lines at the end of a ride */
import * as THREE from 'three';
import { KIT } from '../promenade.js';
import * as TX from '../tex.js';
const { W, HC, hex, mul, SIGN } = KIT;
const CR = ['#3d6f9e', '#a8483c', '#4f7a4a', '#c08a34', '#8a8f92'].map(v => hex(v)), any = (r, a) => a[Math.floor(r() * a.length)];
const drum = (K, x, z, r0, h, c, n = 10, y = 0) => { K.rod([x, y, z], [x, y + h, z], r0, W.PLAIN, c, n); K.disc(x, y + h, z, r0, W.PLAIN, mul(c, 1.15), n); };
export const THINGS = {
  crates: { dim: [.62, .45, 1.2], n: 3, say: '상자 더미에 부딪힘', why: ['상자 더미 충돌', '골목에 쌓인 상자는 옆으로 피해 가세요.'], en: ['Hit a stack of crates', 'Hit a stack of crates', 'Ride round the crates piled up in the lane.'], make(K, r) {
    for (const [x, m] of [[-.32, 2 + Math.floor(r() * 3)], [.32, 1 + Math.floor(r() * 4)]]) for (let i = 0; i < m; i++) { const c = mul(any(r, CR), .8 + r() * .3), y = i * .29, a = (r() - .5) * .06, z = (r() - .5) * .08; K.box(x - .29 + a, x + .29 + a, y + .01, y + .285, z - .2, z + .2, W.PLAIN, c, 'FBRLT'); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) K.quad(...(s > 0 ? [[x - .22 + q * .16 + a, y + .07, z + .203], [x - .1 + q * .16 + a, y + .07, z + .203], [x - .1 + q * .16 + a, y + .21, z + .203], [x - .22 + q * .16 + a, y + .21, z + .203]] : [[x - .1 + q * .16 + a, y + .07, z - .203], [x - .22 + q * .16 + a, y + .07, z - .203], [x - .22 + q * .16 + a, y + .21, z - .203], [x - .1 + q * .16 + a, y + .21, z - .203]]), W.PLAIN, mul(c, .4)); } } },
  board: { dim: [.36, .3, 1.05], n: 4, say: '입간판에 부딪힘', why: ['입간판 충돌', '가게 앞 입간판은 뛰어넘을 수 있어요.'], en: ['Hit a shop sign', 'Hit a shop sign', 'A sign on the pavement can be jumped.'], make(K, r, k) {
    for (const s of [-1, 1]) { const z0 = s * .3, z1 = s * .04, P = [[-.34, 0, z0], [.34, 0, z0], [.34, 1.05, z1], [-.34, 1.05, z1]]; if (s < 0) P.reverse(); K.quad(...P, W.PLAIN, HC.woodDark); const q = [.12, .93].map(y => z0 + (z1 - z0) * y / 1.05 + s * .012), i = (k * 7 + 2) % 16, u = i % 4 / 4, v = Math.floor(i / 4) / 4, uv = [u + .004, v + .246, u + .246, v + .246, u + .246, v + .004, u + .004, v + .004];
      s > 0 ? K.quad([-.28, .3, q[0] + .0], [.28, .3, q[0]], [.28, .95, q[1]], [-.28, .95, q[1]], SIGN + W.BLADE, [1, 1, 1], uv) : K.quad([.28, .3, q[0]], [-.28, .3, q[0]], [-.28, .95, q[1]], [.28, .95, q[1]], SIGN + W.BLADE, [1, 1, 1], uv); } } },
  table: { dim: [.8, .6, .78], n: 3, say: '노천 탁자에 부딪힘', why: ['노천 탁자 충돌', '탁자는 뛰어넘거나 옆으로 비켜 가세요.'], en: ['Hit a table', 'Hit a table outside', 'Jump the table or go round it.'], make(K, r) {
    drum(K, 0, 0, .3, .7, hex('#84898b')); K.disc(0, .72, 0, .42, W.PLAIN, hex('#bfc2c2'), 14); K.rod([0, .69, 0], [0, .72, 0], .42, W.PLAIN, hex('#8f9393'), 14); const c = any(r, [hex('#b0483a'), hex('#3f6b8c'), hex('#d0a13c')]);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4 + r() * .4, x = Math.cos(a) * .66, z = Math.sin(a) * .5; drum(K, x, z, .15, .44, c, 8); } for (let i = 0; i < 3; i++) { const a = r() * 6.28; drum(K, Math.cos(a) * .2, Math.sin(a) * .2, .035, .16, any(r, [hex('#3f6b4a'), hex('#c9c4b4')]), 6, .72); } } },
  bins: { dim: [.62, .36, 1.1], n: 2, say: '분리수거함에 부딪힘', why: ['분리수거함 충돌', '분리수거는 좋지만 몸으로 하지는 마세요.'], en: ['Hit the bins', 'Hit the recycling bins', 'Recycling is good. Not with your body, though.'], make(K, r) { for (const [x, c] of [[-.32, any(r, [hex('#3f5f4a'), hex('#3a5570')])], [.32, any(r, [hex('#77603c'), hex('#4a4f54')])]]) { K.box(x - .27, x + .27, .06, .98, -.3, .3, W.PLAIN, c, 'FBRL'); K.box(x - .3, x + .3, .98, 1.08, -.33, .33, W.PLAIN, mul(c, .8), 'FBRLTD'); K.box(x - .18, x + .18, .6, .78, .3, .305, W.PLAIN, hex('#d9d6cc'), 'F'); K.box(x - .25, x + .25, .9, .95, .3, .36, W.PLAIN, mul(c, .6), 'FTD'); } } },
  kegs: { dim: [.5, .4, .95], n: 2, say: '통 더미에 부딪힘', why: ['통 더미 충돌', '가게 뒷문 앞에는 늘 뭔가 쌓여 있어요.'], en: ['Hit a pile of kegs', 'Hit a pile of kegs', 'There is always something stacked at the back doors.'], make(K, r) { const c = [hex('#8e979b'), hex('#7c868b')]; drum(K, -.25, .06, .23, .5, c[0], 12); drum(K, .25, -.04, .23, .5, c[1], 12); drum(K, .02, 0, .23, .5, c[0], 12, .5); for (const [x, z, y] of [[-.25, .06, 0], [.25, -.04, 0], [.02, 0, .5]]) for (const q of [.1, .38]) K.rod([x, y + q, z], [x, y + q + .03, z], .245, W.PLAIN, hex('#6a7276'), 12); } },
  pallet: { dim: [1.0, .5, .34], n: 2, say: '나무 깔판에 걸림', why: ['나무 깔판에 걸림', '낮은 깔판은 살짝 뛰면 넘어갑니다.'], en: ['Caught on a pallet', 'Caught on a pallet', 'A low pallet takes only a small jump.'], make(K, r) { for (let j = 0; j < 2; j++) { const y = j * .16, a = (r() - .5) * .06; for (const x of [-.95, 0, .95]) K.box(x - .05 + a, x + .05 + a, y, y + .1, -.45, .45, W.WOOD, HC.woodDark, 'FBRL'); for (let i = 0; i < 6; i++) K.box(-1 + a, 1 + a, y + .1, y + .13, -.46 + i * .16, -.34 + i * .16, W.WOOD, mul(HC.wood, .8 + r() * .35), 'FBRLT'); } } }
};
const MADE = new Map();
// one of them, variant k; its shape is kept
export function thing(id, k) {
  const T = THINGS[id], v = k % T.n, key = id + v; if (!MADE.has(key)) { const K = new KIT.Kit(KIT.WT); T.make(K, TX.rng(900 + v * 17 + id.length * 131), v); const m = K.mesh(KIT.M.wall, true); m.geometry.userData.shared = 1; MADE.set(key, m); }
  const g = new THREE.Group(); g.add(MADE.get(key).clone()); g.userData.baked = 1; return g;
}
// into the tables of js/main.js and js/hudkit.js
export function teach({ DIM, REASON, CAUSE, solid }) { for (const k in THINGS) { DIM[k] = THINGS[k].dim; REASON[k] = THINGS[k].why; CAUSE[k] = THINGS[k].say; for (const s of solid) s.add ? s.add(k) : s[k] = 1; } }
