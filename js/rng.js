/* Seeded random numbers for the game's logic (what spawns where), so a seed always gives the same traffic.
   What only decorates the picture (sparks, spray, camera shake) and the sound keep Math.random: they run per frame, and if they
   drew from this stream a different frame rate would shift every spawn after them. Pure: no three.js, tested in Node. */
export function makeRng(seed) {   // mulberry32
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let next = makeRng(Date.now());
export const sim = { rand: () => next(), seed(n) { next = makeRng(n); } };
// a 32-bit seed from several numbers (a mission's seed and a checkpoint, say); order matters
export function hashSeed(...parts) {
  let h = 0x811c9dc5;
  for (const p of parts) { h = Math.imul(h ^ (p >>> 0), 0x01000193); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; }
  return h >>> 0;
}
