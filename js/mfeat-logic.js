/* The pure parts of the zone 1 set pieces (js/mfeat.js): a bus pulling in to its stop and out again, where the shuttle's ring hangs.
   No three.js, tested in Node. */
export const BUS = { BRAKE: 1.6, WAIT: 4, CRUISE: 9, ACC: 1.2 };
/* one step of a bus serving a stop at course distance stopD. s: { D (where its middle is), v, phase, wait }.
   drive: in its lane; within 70 m it signals to the kerb ('in'), then brakes so it stands still at the stop;
   wait: the doors open for BUS.WAIT s; then it signals back out ('out') and pulls away. Returns the event of this step, if any */
export function stopBus(s, stopD, dt) {
  const left = stopD - s.D;
  if (s.phase === 'drive') {
    if (left < 70) { s.phase = 'in'; return 'in'; }
    return null;
  }
  if (s.phase === 'in') {
    const vmax = Math.sqrt(2 * BUS.BRAKE * Math.max(0, left));
    s.v = Math.min(s.v, vmax); if (left < .4 || s.v < .25 && left < 1.5) { s.v = 0; s.phase = 'wait'; s.wait = 0; }
    return null;
  }
  if (s.phase === 'wait') { s.wait += dt; if (s.wait >= BUS.WAIT) { s.phase = 'out'; return 'out'; } return null; }
  if (s.phase === 'out') s.v = Math.min(BUS.CRUISE, s.v + BUS.ACC * dt);
  return null;
}
// the shuttle's ring: beside its left side (the side the rider overtakes on), at its window. busX: its middle, w: its width
export const ringBeside = (busX, w) => busX - w / 2 - .95;
