/* 킥라니 — the one line of words over the road. Many things want to say something at the same moment (a car coming, a ring ahead, a new place, points):
   never more than one of them stands there. What matters most goes first: a lesson's word, a danger, a fall, the ring just ahead, a job's news, the
   place just reached, points, and when nothing has happened the customer still far off or what comes on the way. A word that has begun is not cut
   short but for a danger; one that has waited too long is dropped, since it is about something past. Pure (tests/unit/msgline.test.mjs); main.js draws
   what it says. */
export const RANK = { tip: 9, warn: 8, fall: 7, ring: 6, news: 5, place: 4, points: 3, cue: 2, far: 1 };
// of what is said once: how long it stands at the least, how long in all, and how long it may wait for its turn (seconds)
export const LIFE = { fall: [.9, 1.5, .5], news: [1.2, 2.6, 4], place: [1.2, 2.2, 4], points: [.45, 1.1, .7] };
export const NEAR = 60;   // metres to a ring from which on it has the line
export class MsgLine {
  constructor() { this.clear(); }
  clear() { this.q = []; this.now = null; }
  drop(kind) { this.q = this.q.filter(m => m.kind !== kind); if (this.now && this.now.kind === kind) this.now = null; }
  has(kind) { return !!(this.now && this.now.kind === kind || this.q.some(m => m.kind === kind)); }
  // something to be said once: { t: its words, show: seconds in all, ... }. The same words again while they stand only start over; of points the newest counts
  push(kind, o) {
    if (this.now && this.now.kind === kind && this.now.t === o.t) { this.now.age = Math.min(this.now.age, .15); return; }
    if (kind !== 'news') this.q = this.q.filter(m => m.kind !== kind); if (kind === 'fall') this.drop('points');
    const [least, show, wait] = LIFE[kind]; this.q.push({ kind, least, show, wait, age: 0, late: 0, ...o });
  }
  // dt: real seconds since the last look; states: what stands as long as it is so ([{ kind, ... }], for warn, tip, ring, cue, far); held: the line is taken by
  // something else (an event's banner). What stands there now, or null; age: for how long already
  tick(dt, states = [], held = false) {
    for (const m of this.q) m.late += dt; this.q = this.q.filter(m => m.late <= m.wait);
    if (held) { this.now = null; return null; }
    const best = (a, b) => !a || b && RANK[b.kind] > RANK[a.kind] ? b : a, s = states.filter(Boolean).reduce(best, null), n = this.now; if (n) { n.age += dt; if (n.age >= n.show) this.now = null; }
    const q = this.q.reduce(best, null), c = this.now, urgent = k => k === 'warn' || k === 'tip' || k === 'fall';
    if (c) {   // what stands there goes on, unless its least time is over and something as important or more waits, or it cannot wait
      const o = best(s, q); if (o && (c.age >= c.least ? RANK[o.kind] >= RANK[c.kind] : urgent(o.kind) && RANK[o.kind] > RANK[c.kind])) {
        this.now = null; if (c.age < c.least && c.kind !== 'points') this.q.push({ ...c, age: 0, late: Math.max(0, c.wait - 2) }); } }   // cut short: once more, if its turn comes soon
    if (this.now) return this.now;
    const o = this.q.reduce(best, null); if (o && (!s || RANK[o.kind] > RANK[s.kind])) { this.q.splice(this.q.indexOf(o), 1); return this.now = o; }
    return s;
  }
}
// words set in rows of at most `max` wide: as big as `size`, smaller down to `least` to stay on one row, else in two; width(t, size) measures them
export function rows(t, max, size, least, width) {
  for (let s = size; s >= least; s -= 1) if (width(t, s) <= max) return { size: s, rows: [t] };
  const w = t.split(' '), all = [], line = l => l.join(' '); let c = [];
  for (const x of w) { if (c.length && width(line([...c, x]), least) > max) { all.push(line(c)); c = []; } c.push(x); } all.push(line(c));
  if (all.length === 2) {   // two rows of about the same length
    let k = 1, bestW = Infinity; for (let i = 1; i < w.length; i++) { const m = Math.max(width(line(w.slice(0, i)), least), width(line(w.slice(i)), least)); if (m < bestW) { bestW = m; k = i; } } return { size: least, rows: [line(w.slice(0, k)), line(w.slice(k))] }; }
  return { size: least, rows: all };
}
