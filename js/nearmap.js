/* 킥라니 — the little map on a phone: the way ahead only, a few hundred metres with their corners, the places on them and the customer, as seen from
   the rider (who looks up). The whole loop is too much for so small a corner: it is on the big screens and in the pause panel (js/main.js MAP).
   Plain numbers but for draw() (tests/unit/nearmap.test.mjs). */
export const AHEAD = 380, STEP = 8, CLOSE = 230, PAD = 9;   // CLOSE: a way that winds fills the corner with no less than this many metres
export class NearMap {
  constructor() { this.k = 0; this.d = -1e9; }
  // the way from d on, laid into w x h: it shrinks and shifts by itself so that all of it is in there, evenly. way: js/bend.js Way
  look(way, d, w, h, dt) {
    const p = []; let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (let s = 0; s <= AHEAD; s += STEP) { const o = way.off(d, s), x = o[0], y = o[2]; p.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = Math.min((w - 2 * PAD) / Math.max(1, x1 - x0), (h - 2 * PAD) / Math.max(1, y1 - y0), (h - 2 * PAD) / CLOSE), far = this.w !== w || this.h !== h || Math.abs(d - this.d) > 60, e = far ? 1 : 1 - Math.exp(-dt * 7);
    this.k += (k - this.k) * e; this.x = (far ? 0 : this.x) + ((x0 + x1) / 2 - (far ? 0 : this.x)) * e; this.y = (far ? 0 : this.y) + ((y0 + y1) / 2 - (far ? 0 : this.y)) * e; this.d = d; this.w = w; this.h = h; this.p = p;
    this.k = Math.min(this.k, (w - 4) / Math.max(1, x1 - x0), (h - 4) / Math.max(1, y1 - y0)); const hx = (w / 2 - 2) / this.k, hy = (h / 2 - 2) / this.k;   // behind in a sharp corner: never out of the box
    this.x = Math.min(x0 + hx, Math.max(x1 - hx, this.x)); this.y = Math.min(y0 + hy, Math.max(y1 - hy, this.y));
    return p.map(q => this.put(q));
  }
  put([x, y]) { return [this.w / 2 + (x - this.x) * this.k, this.h / 2 - (y - this.y) * this.k]; }
  // where the way is s metres on
  at(s) { const i = Math.max(0, Math.min(this.p.length - 1.001, s / STEP)), j = Math.floor(i), f = i - j, a = this.p[j], b = this.p[j + 1]; return this.put([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  // r: { x, y, w, h }; places: [{ s, name }] ahead, s metres on, the next one named; ring: metres to the customer (or null)
  draw(hx, r, { way, d, dt, T, places, ring, text }) {
    const p = this.look(way, d, r.w, r.h, dt); hx.save(); hx.translate(r.x, r.y); hx.lineCap = 'round'; hx.lineJoin = 'round';
    for (const [w, c] of [[6.5, 'rgba(8,12,24,.55)'], [2.6, '#fff']]) { hx.lineWidth = w; hx.strokeStyle = c; hx.beginPath(); for (const q of p) hx.lineTo(...q); hx.stroke(); }
    for (const o of places) { const [x, y] = this.at(o.s); hx.beginPath(); hx.arc(x, y, 4.2, 0, 7); hx.fillStyle = '#17357e'; hx.fill(); hx.lineWidth = 2; hx.strokeStyle = '#fff'; hx.stroke(); }
    if (ring != null && ring > 0 && ring < AHEAD) { const [x, y] = this.at(ring); hx.beginPath(); hx.arc(x, y, 4.6 + Math.sin(T * 6) * .6, 0, 7); hx.fillStyle = '#c8f25a'; hx.fill(); hx.lineWidth = 1.6; hx.strokeStyle = 'rgba(8,12,24,.8)'; hx.stroke(); }
    const [x, y] = this.at(0); hx.beginPath(); hx.moveTo(x, y - 8); hx.lineTo(x + 6, y + 6); hx.lineTo(x, y + 2.6); hx.lineTo(x - 6, y + 6); hx.closePath(); hx.lineWidth = 3; hx.strokeStyle = 'rgba(8,12,24,.7)'; hx.stroke(); hx.fillStyle = '#c8f25a'; hx.fill();
    hx.restore(); if (places[0]) text(places[0].name, r.x + r.w, r.y + r.h + 13, 13, '#fff', 'right', 700, undefined, 128);
  }
}
