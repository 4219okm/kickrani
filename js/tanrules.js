/* The Tancheon zone's rules. Pure: no three.js, tested in Node.
   Bridges: every bridge the rider rides under on a mission counts once (the counter, 7/11) and fills the boost gauge, more the
   longer the streak of bridges without a fall. The photo (T3): the water deer counts when it is in the picture and some way off;
   coming close or jumping over it gives nothing (animals never score). */
export function bridgeRun(bridges, d0, d1) {
  const list = bridges.filter(([a, b]) => a >= d0 && b <= d1).map(([a, b]) => ({ a, b, done: false }));
  return { list, total: list.length, passed: 0, streak: 0 };
}
// the bridges passed since the last step (the rider is past a bridge's far side)
export function bridgeStep(s, dist) {
  const out = [];
  for (const b of s.list) if (!b.done && dist > b.b) { b.done = true; s.passed++; s.streak++; out.push(b); }
  return out;
}
export const bridgeGain = streak => Math.min(.5, .22 + .07 * Math.max(0, streak - 1));
export function bridgeFall(s) { s.streak = 0; }
// v: the deer's position projected to the screen (x, y -1..1, z < 1 in front of the camera); far: its distance from the rider (m)
export const PHOTO = { edge: .85, near: 8, far: 48 };   // far: a phone's lens is narrow, the deer on the bank comes into the picture some way ahead
export const photoOk = (v, far) => v.z < 1 && Math.abs(v.x) < PHOTO.edge && Math.abs(v.y) < PHOTO.edge && far >= PHOTO.near && far <= PHOTO.far;
// the bell asks a walker aside to off (m from the middle, water: +1 or -1, the river's side): not onto the strip of grass between the bike path
// and the red walk but over it, to the red walk, and not off that on its other side. Toward the river there is no walk: as it was asked
export const refuge = (off, water) => water * off < -2.3 ? water * Math.max(-5.5, Math.min(-4.2, water * off)) : off;
// the stepping stones of T4 (m along the trail, from the middle of the 운중천's mouth): half of the crossing, the middles of the three channels of
// open water that are jumped, how long each is, and how far before its edge a yellow line says so. A hop flies some 25 m at the speed ridden
// there: the channels once lay 22 m apart, and whoever jumped late came down in the next
export const STONES = { half: 42, gaps: [-38, 0, 38], L: 3, line: 8 };
