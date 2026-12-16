/* The picture-quality step to draw at, chosen from how the frames arrive. main.js holds the steps themselves, best first.
   Every 2 s of riding it looks at that stretch's frames:
   - more than a quarter of them late (each slower than 1/45 s): one step down. A lone stall while something new is being set
     up is a frame or two, so it no longer costs a step, as it could when the average decided;
   - three looks running with at most one frame in eight late: one step up. Before, going up took an average above 58 frames a
     second, which a phone's browser, held to 60, seldom shows: a phone that went down once stayed down for the whole ride;
   - a step given up within 20 s of going up to it is left alone for 2 minutes, then 4, then 8...: no flipping back and forth.
   Its clock is riding time: it is only fed while riding. */
const LOOK = 2, LATE = 1 / 45, DOWN = .25, UP = .125, RUN = 3, HOLD = 20, REST = 120;
export class Governor {
  constructor(n, level = 0) {
    this.n = n; this.level = level; this.t = 0; this.frames = 0; this.late = 0; this.run = 0; this.clock = 0;
    this.upAt = -Infinity; this.until = new Array(n).fill(-Infinity); this.fails = new Array(n).fill(0);
  }
  // dt: this frame's real length in seconds. Returns the step to change to, or -1 to stay.
  frame(dt) {
    this.clock += dt; this.t += dt; this.frames++; if (dt > LATE) this.late++;
    if (this.t < LOOK) return -1;
    const share = this.late / this.frames; this.t = this.frames = this.late = 0;
    if (share > DOWN) {
      this.run = 0; if (this.level >= this.n - 1) return -1;
      if (this.clock - this.upAt < HOLD) this.until[this.level] = this.clock + REST * 2 ** this.fails[this.level]++;
      return this.level += 1;
    }
    if (share > UP || this.level === 0) { this.run = 0; return -1; }
    if (++this.run < RUN || this.clock < this.until[this.level - 1]) return -1;
    this.run = 0; this.upAt = this.clock; return this.level -= 1;
  }
  // the step was set from outside (fixed for a measurement): carry on from there with a fresh look
  set(l) { this.level = l; this.t = this.frames = this.late = this.run = 0; }
}
