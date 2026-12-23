/* (to be built) */
import { KIT } from '../promenade.js';
import { ROOMS } from '../roomplan.js';
const { G, W, HC, hex } = KIT, R = ROOMS.find(r => r.id === 'garage'), len = R.d1 - R.d0;
export const pieces = Array.from({ length: Math.ceil(len / 80) }, (_, i) => [i * 80, Math.min(len, i * 80 + 80), P => { const y = u => P.line(u)[1]; P.floor(P.a, P.b, -9, 9, u => y(u) + .02, G.GRAIN, hex('#8f8b84'), 3); for (const s of [-1, 1]) for (let u = P.a + 4; u < P.b; u += 12) P.box(P.H, s * 6, u, .3, .3, y(u), y(u) + 3, W.CONC, HC.conc); const a = Math.max(P.a, 40), b = Math.min(P.b, 250); if (b > a) { P.roof(a, b, -9, 9, u => y(u) + 2.9, W.CONC, HC.conc, 3); for (const s of [-1, 1]) P.wall(a, b, s * 9, u => y(u), u => y(u) + 2.9, s, W.CONC, HC.conc, P.H, 3); } }]);
export const roof = u => u > 40 && u < 250 ? 2.9 : undefined;
export const mood = u => u > 34 && u < 262 ? { k: 1, expo: 2.1, env: .2, hemi: .3, lamp: { gap: 11, y: 2.6, k: 16 }, ...(u > 196 ? { out: 262 - u } : { fog: 0x14171a, near: 24, far: 130 }) } : null;
