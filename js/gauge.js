/* 킥라니 — the battery at the top right: the ride's life. How full it is as a battery drawn as one, and under it how far it still reaches at
   the least, like an electric car's: that is what a glance has to tell. What was lost stands red in it for a moment, then runs out.
   Plain numbers but for draw() (tests/unit/gauge.test.mjs). */
import { drain, GENTLE } from './orders.js';
export const BOX = { w: 64, h: 44, top: 10 };   // how much room it takes, from the top edge and from the right one (14 px in)
const HOLD = .55, RUN = 24;   // s the lost part stands before it runs out, and how fast it does (% a second)
export const LOW = 20;
// metres a battery of b % lasts, `ridden` metres into the ride: the drain grows by the metre (js/orders.js), so it is less than b / drain
export function range(b, ridden = 0, ride) { if (ride <= GENTLE.k.length && ridden < GENTLE.to + GENTLE.over) { let m = 0; for (; b > 0 && m < 9000; m += 20) b -= 20 * drain(ridden + m + 10, ride); return m; }   // (a first ride's drain changes on the way: added up)
  const a = drain(ridden), g = drain(ridden + 1) - a; return b <= 0 ? 0 : (Math.sqrt(a * a + 2 * g * b) - a) / g; }
export const far = m => m >= 995 ? (m / 1000).toFixed(1) + 'km' : Math.round(m / 10) * 10 + 'm';
// what is to be said about it, once each time it comes to that: 1 it is low, 2 the next fall would be the last (next: what that costs). A fall may take it there in one step
export class Warn {
  constructor() { this.said = 0; }
  step(b, next) { const k = b <= next ? 2 : b < LOW ? 1 : 0, was = this.said; this.said = k; return k > was ? k : 0; }
}
export class Gauge {
  constructor() { this.reset(); }
  reset() { this.s = 100; this.t = 0; }
  // b: the battery now. s: what is drawn, the lost part included
  tick(b, dt) { if (b >= this.s) { this.s = b; this.t = 0; return; } if (this.s - b < 1.5 && !this.t) { this.s = b; return; } this.t += dt; if (this.t > HOLD) { this.s = Math.max(b, this.s - RUN * dt); if (this.s === b) this.t = 0; } }
  // toward: metres to the next customer, if there is one: red as well if it does not reach that far
  low(b, ridden, toward = 0, ride) { return b < LOW || toward > 0 && range(b, ridden, ride) < toward; }
  draw(hx, W, { b, ridden, ride, toward, T, text, rr }) {
    const w = 46, h = 19, x = W - 14 - w - 4, y = BOX.top + 1, low = this.low(b, ridden, toward, ride), on = low && Math.sin(T * 10) > 0, c = low ? '#ff5a6e' : b < 45 ? '#ffd23f' : '#c8f25a', iw = w - 7;
    hx.fillStyle = 'rgba(8,12,24,.5)'; rr(x, y, w, h, 5); hx.fill();
    if (this.s > b) { hx.fillStyle = '#ff5a6e'; rr(x + 3.5, y + 3.5, Math.max(3, iw * this.s / 100), h - 7, 2.5); hx.fill(); }
    hx.fillStyle = on ? '#fff' : c; rr(x + 3.5, y + 3.5, Math.max(3, iw * b / 100), h - 7, 2.5); hx.fill();
    hx.lineWidth = 2; hx.strokeStyle = '#fff'; rr(x + 1, y + 1, w - 2, h - 2, 4.5); hx.stroke(); hx.fillStyle = '#fff'; rr(x + w + .5, y + h / 2 - 4, 3, 8, 1.2); hx.fill();
    text(far(range(b, ridden, ride)), W - 14, y + h + 20, 17, low ? '#ff8a6a' : '#fff', 'right', 900);
  }
}
