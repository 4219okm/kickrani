/* (to be built) */
import { KIT } from '../promenade.js';
import { ROOMS } from '../roomplan.js';
const { G, W, HC, hex } = KIT, R = ROOMS.find(r => r.id === 'garage'), len = R.d1 - R.d0;
export const pieces = Array.from({ length: Math.ceil(len / 80) }, (_, i) => [i * 80, Math.min(len, i * 80 + 80), P => { const y = u => P.line(u)[1]; P.floor(P.a, P.b, -9, 9, u => y(u) + .02, G.GRAIN, hex('#8f8b84'), 3); for (const s of [-1, 1]) for (let u = P.a + 4; u < P.b; u += 12) P.box(P.H, s * 6, u, .3, .3, y(u), y(u) + 3, W.CONC, HC.conc); }]);
