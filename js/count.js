/* 킥라니 — the breath before riding: 3, 2, 1, go. A mission begins with it (after its card; on a retry at once), and a pause ends with it.
   While a card is up or a number shows, the world stands still; at 0 it sets off softly, at its full pace EASE seconds later, the mission's clock
   along with it. Pure (tests/unit/count.test.mjs): main.js multiplies its time by k and draws the numbers. */
export const BEAT = .75, QUICK = .45, EASE = .5;   // seconds a number stands: the first time, on a retry and after a pause
export class Count {
  constructor() { this.card = false; this.left = 0; this.beat = BEAT; this.said = 0; this.since = EASE; }
  get held() { return this.card || this.left > 0; }
  get n() { return this.left > 0 ? Math.ceil(this.left / this.beat - 1e-9) : 0; }   // the number on the screen, 0 for none
  get k() { return this.held ? 0 : Math.min(1, .15 + .85 * this.since / EASE); }   // how fast the world runs
  hold() { this.stop(); this.card = true; }   // until a hand says go
  go(beat = BEAT) { this.card = false; this.beat = beat; this.left = 3 * beat; this.said = 0; this.since = EASE; }
  stop() { this.card = false; this.left = 0; this.since = EASE; }
  // a frame of dt seconds: the number that has just come up (3, 2, 1, then 0 for go), else null
  tick(dt) {
    if (this.card) return null; if (!(this.left > 0)) { this.since = Math.min(EASE, this.since + dt); return null; }
    if (this.said) { this.left -= dt; if (this.left <= 1e-9) { this.left = 0; this.since = 0; this.said = 0; return 0; } }
    return this.n !== this.said ? this.said = this.n : null;
  }
}
