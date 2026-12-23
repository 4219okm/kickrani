/* The bell (Q, or the bell button), in every mode: people and cyclists ahead within reach hear it and step 1.2 m aside, away from
   the rider. Passing one of them afterwards more than 1 m clear is chain +1, at most +5 for one ring. It is manners, not points:
   people never score. Pure: no three.js, tested in Node. An object here is a moving thing of the game: { t, g.position, x, path, off } */
export const REACH = 50, NEAR = 2, STEP = 1.2, CLEAR = 1.0, CAP = 5, PACE = 1.0;
export const HEARS = new Set(['walker', 'pwalk', 'cyclist', 'waiting', 'ped']);
// ring once: who is warned, by whom ({ n, left }); each warned person gets a target to step to (x, or offT for those who walk along the path)
export function ring(list, riderX) {
  const r = { n: 0, left: CAP };
  for (const o of list) {
    if (!HEARS.has(o.t) || o.dead || o.bell) continue;
    const z = o.g.position.z; if (z > -NEAR || z < -REACH) continue;
    const s = (o.path ? o.g.position.x : o.x) >= riderX ? 1 : -1;
    if (o.path) { const to = o.off + s * STEP; o.offT = o.refuge ? o.refuge(to) : to; } else o.x += s * STEP;   // refuge: where on this way one may stand (js/tanworld.js)
    o.bell = r; r.n++;
  }
  return r;
}
// each step: those who walk along the path move toward where they were asked to stand, at a walking pace
export function ease(list, dt) {
  for (const o of list) {
    if (o.offT == null || o.dead) continue;
    const d = o.offT - o.off, m = PACE * dt;
    if (Math.abs(d) <= m) { o.off = o.offT; o.offT = null; } else o.off += Math.sign(d) * m;
  }
}
// the rider has just gone by o with this much room (m, body to body): the chain it earns (0 or 1)
export function passed(o, gap) {
  const r = o.bell; if (!r || gap <= CLEAR || r.left <= 0) return 0;
  r.left--; return 1;
}
