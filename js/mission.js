/* A mission run's rules: the clock, the hand-off grades, falls, the time that decides the medal. Pure: no three.js, tested in Node.
   The medal goes by time: a PERFECT hand-off takes 0.5 s off, a banked chain 0.1 s a step (CHAIN_MAX in a run at the most), a fall adds
   3 s, a missed customer 5 s. There is none unless every customer is served (and, where a deer grazes, photographed once). */
export const MISS = 5, CHAIN = .1, CHAIN_MAX = 3;
export const GRADE = { PERFECT: .25, GOOD: .6, SLOPPY: 1.0 };
export function judge(dx) {
  const a = Math.abs(dx);
  return a <= GRADE.PERFECT ? 'PERFECT' : a <= GRADE.GOOD ? 'GOOD' : a <= GRADE.SLOPPY ? 'SLOPPY' : 'MISS';
}
export function createRun(def) {
  return { def, t: 0, bonus: 0, penalty: 0, state: 'run', grades: { PERFECT: 0, GOOD: 0, SLOPPY: 0, MISS: 0 }, chain: 0, bestChain: 0, falls: 0, cups: 0, tricks: 0, photos: 0, chainOff: 0,
    clock: def.clock ? def.clock.start : null, next: 0 };
}
export function tick(run, dt) {
  if (run.state !== 'run') return;
  run.t += dt;
  if (run.clock != null) { run.clock -= dt; if (run.clock <= 0) { run.clock = 0; run.state = 'fail'; } }
}
export function handoff(run, grade) {
  run.grades[grade]++;
  if (grade === 'PERFECT') { run.bonus += .5; run.chain++; }
  else if (grade === 'GOOD') run.chain++;
  else { run.chain = 0; if (grade === 'MISS') run.penalty += MISS; }
  run.bestChain = Math.max(run.bestChain, run.chain);
  const c = run.def.clock;
  if (c && run.clock != null) run.clock += grade === 'PERFECT' ? c.perfect : grade === 'GOOD' ? c.good : 0;
  if (grade !== 'MISS') run.next++;
}
// a golden cup: 1 s off. A trick (an air jump) inside a golden-cup ring: 2 s off instead of the cup's 1 (spec 7.1)
export function cup(run) { run.bonus += 1; run.cups++; }
export function trick(run) { run.bonus += 2; run.cups++; run.tricks++; }
export function bank(run, n) { if (n > 1) run.chainOff = Math.min(CHAIN_MAX, run.chainOff + CHAIN * n); }
export function photo(run) { run.bonus += 1.5; run.photos++; }
// a missed customer (hs[i]) walks on STOP m and waits there, 120 m clear of the others, who keep their places: the list again, in the order of
// the way; null when that would be past the end (d1)
export const STOP = 300;
export function waitOn(hs, i, d1) {
  const rest = hs.slice(i + 1); let D = hs[i] + STOP; for (let k = 0; k < rest.length + 1; k++) { const near = rest.find(q => Math.abs(q - D) < 120); if (near === undefined) break; D = near + 120; }
  return D > d1 - 60 ? null : [...hs.slice(0, i), ...[...rest, D].sort((a, b) => a - b)];
}
export function fall(run) { run.penalty += 3; run.falls++; run.chain = 0; }
export const score = run => Math.max(0, run.t - run.bonus - run.chainOff + run.penalty);
export function medalFor(time, m) {
  return time <= m.dev ? 'dev' : time <= m.gold ? 'gold' : time <= m.silver ? 'silver' : time <= m.bronze ? 'bronze' : null;
}
const served = run => run.grades.PERFECT + run.grades.GOOD + run.grades.SLOPPY, customers = def => (def.shuttle ? def.shuttle.windows : def.handoffs || []).length;
// failed: 'clock' (a clock ran out), 'cups' (the end reached with fewer golden cups than the mission needs), 'served' (a customer left out),
// 'photo' (no picture of the deer): no medal, no record
export function finish(run) {
  const c = run.def.cups, failed = run.state === 'fail' ? 'clock' : c && c.need && run.cups < c.need ? 'cups' : served(run) < customers(run.def) ? 'served' : run.def.tanDeer && !run.photos ? 'photo' : undefined;
  run.state = 'done';
  const time = Math.round(score(run) * 100) / 100;
  const res = { time, medal: failed ? null : medalFor(time, run.def.medals), grades: { ...run.grades }, bestChain: run.bestChain, falls: run.falls, cups: run.cups, tricks: run.tricks };
  if (failed) res.failed = failed;
  if (c && c.badge) res.badge = !failed && run.cups >= c.badge;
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
