/* A mission run's rules: the clock, the hand-off grades, falls, the time that decides the medal. Pure: no three.js, tested in Node.
   The medal goes by time: a PERFECT hand-off takes 0.5 s off, a banked chain 0.1 s a step (CHAIN_MAX in a run at the most), a fall adds
   3 s, a touch along a car's side 1 s, a missed customer 5 s. There is none unless every customer is served (and, where a deer grazes,
   photographed once). */
export const MISS = 5, SCRAPE = 1, CHAIN = .1, CHAIN_MAX = 3;
export const GRADE = { PERFECT: .25, GOOD: .6, SLOPPY: 1.0 };
export function judge(dx) {
  const a = Math.abs(dx);
  return a <= GRADE.PERFECT ? 'PERFECT' : a <= GRADE.GOOD ? 'GOOD' : a <= GRADE.SLOPPY ? 'SLOPPY' : 'MISS';
}
export function createRun(def) {
  return { def, t: 0, bonus: 0, penalty: 0, state: 'run', grades: { PERFECT: 0, GOOD: 0, SLOPPY: 0, MISS: 0 }, chain: 0, bestChain: 0, falls: 0, scrapes: 0, cups: 0, tricks: 0, photos: 0, chainOff: 0,
    clock: def.clock ? def.clock.start : null, next: 0, missed: 0, end: def.d1, splits: [] };   // missed: customers missed one after another
}
export function tick(run, dt) {
  if (run.state !== 'run') return;
  run.t += dt;
  if (run.clock != null) { run.clock -= dt; if (run.clock <= 0) { run.clock = 0; run.state = 'fail'; run.why = 'clock'; } }
}
export function handoff(run, grade) {
  run.grades[grade]++;
  if (grade === 'PERFECT') { run.bonus += .5; run.chain++; }
  else if (grade === 'GOOD') run.chain++;
  else { run.chain = 0; if (grade === 'MISS') run.penalty += MISS; }
  run.bestChain = Math.max(run.bestChain, run.chain);
  const c = run.def.clock;
  if (c && run.clock != null) run.clock += grade === 'PERFECT' ? c.perfect : grade === 'GOOD' ? c.good : 0;
  if (grade !== 'MISS') { run.next++; run.missed = 0; } else if (++run.missed >= WAITS) giveUp(run);
}
// a golden cup: 1 s off. A trick (an air jump) inside a golden-cup ring: 2 s off instead of the cup's 1 (spec 7.1)
export function cup(run) { run.bonus += 1; run.cups++; }
export function trick(run) { run.bonus += 2; run.cups++; run.tricks++; }
export function bank(run, n) { const was = run.chainOff; if (n > 1) run.chainOff = Math.min(CHAIN_MAX, was + CHAIN * n); return run.chainOff - was; }   // the seconds it takes off
export function photo(run) { run.bonus += 1.5; run.photos++; }
// nobody waits any longer: the run is over then and there, not at its end
export const WAITS = 4;
export function giveUp(run, why = 'served') { if (run.state === 'run') { run.state = 'fail'; run.why = why; } }
// can the run still be won from distance d on? If not, why: fewer golden cups ahead than are still missing, or the last deer gone by with no picture
export function lost(run, d) {
  const c = run.def.cups, q = run.def.tanDeer;
  return c && c.need && run.cups + c.at.filter(p => p[0] > d - 4).length < c.need ? 'cups' : q && !run.photos && d > q[q.length - 1][0] + 8 ? 'photo' : null;
}
// a missed customer (hs[i]) walks on STOP m and waits there, 120 m clear of the others, who keep their places, and only where ok(D) says that one
// can stand. Past the end of the run (end) they wait as well: the end moves TAIL m behind them. Returns {hs: the list again, in the order of the
// way, end}, or null when the way itself is over first (last)
export const STOP = 300, TAIL = 100;
export function waitOn(hs, i, end, { ok = () => true, last = Infinity, stop = STOP } = {}) {
  const rest = hs.slice(i + 1), near = D => rest.find(q => Math.abs(q - D) < 120); let D = hs[i] + stop;
  for (let k = 0; k < 60; k++) { const q = near(D); if (q !== undefined) D = q + 120; else if (!ok(D)) D += 20; else break; }
  if (D > last || !ok(D) || near(D) !== undefined) return null;
  return { hs: [...hs.slice(0, i), ...[...rest, D].sort((a, b) => a - b)], end: D > end - 60 ? D + TAIL : end };
}
export function scrape(run) { run.penalty += SCRAPE; run.scrapes++; }
export function fall(run) { run.penalty += 3; run.falls++; run.chain = 0; }
export const score = run => Math.max(0, run.t - run.bonus - run.chainOff + run.penalty);
export function medalFor(time, m) {
  return time <= m.dev ? 'dev' : time <= m.gold ? 'gold' : time <= m.silver ? 'silver' : time <= m.bronze ? 'bronze' : null;
}
// a cup run (def.cups.medal): both the cups and the time count, and the lower of the two is the medal. All the cups and no fall: the developer's; one missing: gold; two: silver;
// bronze is for riding it to the end. next: the medal above, cups / secs / clean: what was missing for it (so many cups, so many seconds, a ride without a fall)
const LACK = { dev: 0, gold: 1, silver: 2 };
export function cupMedal(time, m, got, of, falls) {
  const ok = k => got >= of - LACK[k] && time <= m[k] && !(k === 'dev' && falls), up = ['silver', 'gold', 'dev']; let medal = 'bronze'; for (const k of up) if (ok(k)) medal = k; else break;
  const next = up[up.indexOf(medal) + 1]; if (!next) return { medal };
  return { medal, next, cups: Math.max(0, of - LACK[next] - got), secs: Math.max(0, Math.round((time - m[next]) * 10) / 10), clean: next === 'dev' && falls ? 1 : 0 };
}
// on the way, at distance d: the best medal still within reach and the seconds until it is gone. had: the medal held already; the developer one
// is spoken of only to who has gold; left: null: it is there whatever the clock says (a cup run's bronze). Within reach: what is left of the way at RUSH m/s, and half a second for each customer to come
const RUSH = 46, UP = ['dev', 'gold', 'silver', 'bronze'];
export function target(run, d, had) {
  const s = score(run), need = Math.max(0, run.end - d) / RUSH - .5 * Math.max(0, customers(run.def) - served(run));
  const c = run.def.cups?.medal && run.def.cups.at, can = c && run.cups + c.filter(p => p[0] > d - 1).length;   // the cups it can still be, all in all
  for (const m of had === 'gold' || had === 'dev' ? UP : UP.slice(1)) { if (c) { if (m === 'bronze') return { medal: m, left: null }; if (can < c.length - LACK[m] || m === 'dev' && run.falls) continue; } const left = run.def.medals[m] - s; if (left > 0 && left >= need) return { medal: m, left: Math.round(left * 100) / 100 }; }
  return null;
}
// how many marks of the way are behind the rider: the customers served, or else the quarters (the score at each is kept with the best run)
export const splitAt = (run, d) => customers(run.def) ? served(run) : Math.max(0, Math.min(3, Math.floor(4 * (d - run.def.d0) / (run.end - run.def.d0))));
const served = run => run.grades.PERFECT + run.grades.GOOD + run.grades.SLOPPY, customers = def => (def.shuttle ? def.shuttle.windows : def.handoffs || []).length;
// two thirds of the customers served (or of the golden cups a mission asks for) is a mission finished, though without a medal or a time: the next one opens
export const PART = 2 / 3;
const part = run => { const c = run.def.cups, n = customers(run.def), p = n ? { what: 'served', got: served(run), of: n } : c && c.need ? { what: 'cups', got: Math.min(run.cups, c.need), of: c.need } : null; return p && p.got < p.of && p.got >= p.of * PART - 1e-9 ? p : null; };
// failed: 'clock' (a clock ran out), 'cups' (the end reached with fewer golden cups than the mission needs), 'served' (a customer left out, or gone),
// 'photo' (no picture of the deer): no medal, no record. part {what, got, of}: not all, but enough to be finished with it
export function finish(run) {
  const c = run.def.cups, lack = run.state === 'fail' ? run.why || 'clock' : c && c.need && run.cups < c.need ? 'cups' : served(run) < customers(run.def) ? 'served' : run.def.tanDeer && !run.photos ? 'photo' : undefined;
  const some = lack && part(run), failed = some ? undefined : lack; run.state = 'done';
  const time = Math.round(score(run) * 100) / 100;
  const res = { time, medal: lack ? null : medalFor(time, run.def.medals), grades: { ...run.grades }, bestChain: run.bestChain, falls: run.falls, scrapes: run.scrapes, cups: run.cups, tricks: run.tricks };
  if (c && c.medal && !lack) { const q = cupMedal(time, run.def.medals, run.cups, c.at.length, run.falls); res.medal = q.medal; res.of = c.at.length; res.next = q.next; res.lack = q; }
  if (failed) res.failed = failed; if (some) res.part = some;
  if (c && c.badge) res.badge = !lack && run.cups >= c.badge;
  return res;
}
/* Medal times from an auto-drive ride of time b that missed a PERFECT on `short` hand-offs. The developer medal is that ride with every
   ring a PERFECT (rounded up, so it can be reached); gold, silver, bronze leave more room. */
export function medalTimes(b, short) {
  const r1 = v => Math.round(v * 10) / 10;
  return { dev: Math.ceil((b - .5 * short) * 10 - 1e-9) / 10, gold: r1(b * 1.05), silver: r1(b * 1.2), bronze: r1(b * 1.4) };
}
// the list's locks: the first mission of a zone is open, each other one opens once the one before it is done; dev opens all
export const isUnlocked = (list, i, done, dev = false) => dev || i === 0 || !!done(list[i - 1].id);
