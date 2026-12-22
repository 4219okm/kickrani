/* 킥라니 — what makes the ride felt: how close a pass was, how soon something in the way will be here, and the springs that
   throw the camera about. The rules are plain numbers (tests/unit/feel.test.mjs); main.js feeds them and draws what they say. */

// gap: metres left between the rider and what they pass. 0: wide (or a hit), 1: near, 2: very near
export const nearTier = gap => gap <= -.01 || gap >= 1 ? 0 : gap < .45 ? 2 : 1;

// between two of them: last is the pass before this one ({t, side: -1 left / 1 right}), now the time of this one
export const threaded = (last, now, side) => !!last && last.side !== side && now - last.t < .7;

// 0..1, how near the worst of these is to being hit. things: {z: metres ahead, v: closing speed m/s, gap: metres clear of it as we
// go now (below 0: dead ahead)}. It goes by the time left, which is what a rider feels: 1.6 s starts it, a quarter of a second is all of it
export function danger(things) {
  let m = 0;
  for (const o of things) {
    if (o.z <= 0 || o.v <= .5) continue;
    const near = (1.6 - o.z / o.v) / 1.35, side = 1 - Math.max(0, Math.min(1, (o.gap - .1) / 1.3));
    if (near > 0 && side > 0) m = Math.max(m, Math.min(1, near) * side);
  }
  return m;
}

// a damped spring about 0: f Hz, damping ratio z. Stepped in short steps, so a slow frame moves it as far as several quick ones
export class Spring {
  constructor(f, z) { this.w = f * Math.PI * 2; this.z = z; this.x = 0; this.v = 0; }
  kick(v) { this.v += v * this.w; }   // v: about how far it will swing
  step(dt) {
    dt = Math.min(dt, .1); const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (-this.w * this.w * this.x - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
  rest() { this.x = this.v = 0; }
}
