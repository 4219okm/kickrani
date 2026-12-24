/* 킥라니 — a player's very first ride. Its street is made by hand and the same on every day, so that what is taught (js/hudkit.js Lesson) comes
   where it works: a ramp across the whole way and nothing where it lands; cups leading over to the green ring; then the boardwalk, straight and
   empty, for a boost. After that one thing at a time, up to the footbridge; from there on the street is like any other day's.
   Later rides only keep their first seconds clear. Plain numbers (tests/unit/firstride.test.mjs); main.js sets it all out.
   m: metres from the start at exit 1, u: metres from the middle of the way (right positive) */
import { RAMPS, arcY, flightTime } from './ride.js';
export const SEED = 1124, PACE = 20, RAMP = 92, RING = 268, SAFE = 505, MILD = 1160, QUIET = 2390;   // PACE: m/s up to the ramp, so that its word can be read. QUIET: the metre of the course before which no event, no surprise and no word about another rider comes
const smooth = t => t * t * (3 - 2 * t), T = flightTime(RAMPS.wide), row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// what is set out: cup (y: its height over the way), ramp (m: its lip), walk (someone on foot, going the rider's way), cone (three in a line)
export const THINGS = [
  { k: 'ramp', m: RAMP, u: 0 },
  ...row(8, i => { const t = T * (i + 1) / 9; return { k: 'cup', m: RAMP + PACE * t, u: 0, y: 1 + arcY(RAMPS.wide, t) }; }),
  ...row(13, i => ({ k: 'cup', m: 150 + i * 9, u: 2.6 * smooth(i / 12), y: .9 })),   // over to the ring
  ...row(14, i => ({ k: 'cup', m: 306 + i * 13, u: 0, y: .9 })),   // along the boardwalk
  { k: 'cone', m: 536, u: 1.4 }, { k: 'walk', m: 598, u: -1.5 },   // then the loading yard and the container market (650 to 1020), which have rows of their own (js/rooms/dock.js, market.js)
  { k: 'cone', m: 1090, u: 1.2 }, { k: 'cone', m: 1152, u: -.8 }   // out of the market there are 70 clear metres first: one who comes out of it late has nothing at the wheels
].sort((a, b) => a.m - b.m);
// the places on the way there (the loading dock, the market) keep the same rule up to MILD: what lies about in them is thinned out until each thing stands alone, SPACE metres after
// the one before it. What belongs to the building stays, and so do the cups that show the way. last, d: metres; k: its kind (js/main.js roomRows)
export const SPACE = 60, BUILT = new Set(['cups', 'ramp', 'own', 'car', 'bollard', 'turnstile', 'flap', 'arm', 'decor']);
export const alone = (last, d, k) => BUILT.has(k) || d - last >= SPACE;
// which of the free places (0 left, 1 middle, 2 right) a ring takes before the first delivery: the right one, to be steered to; missed before: where the
// rider is by now. u: how far from the middle they ride, hw: half the way's width
export const ringPlace = (free, missed, u, hw) => missed ? free.reduce((a, k) => Math.abs((k - 1) * hw * .75 - u) < Math.abs((a - 1) * hw * .75 - u) ? k : a) : Math.max(...free);
// would a rider starting now come up with this within the first CLEAR seconds? z: metres ahead, v: its own speed along the way (below 0: towards them)
export const CLEAR = 6, soon = ({ z, v }) => z > -2 && z < CLEAR * Math.max(1, 26 - v);
