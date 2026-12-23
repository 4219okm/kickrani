/* Missions as events on the ride: the 판교 loop's zone 1 missions come up one after another while the player rides on.
   Which event comes next and where it starts (pure, tested in Node), and the ride's event controller (createRide), which main.js
   drives and hands the game through ctx: it never imports three.js or touches the page by itself.
   An event: a short banner about NOTICE m before the mission's d0, the mission's own rules from d0 to d1 (the ride's battery, chain and
   points go on, a crash is a fall), then a strip at the bottom with the time, the medal and "R again" for STRIP s while the ride goes on.
   On a ride's first lap the cafe street (KEEP) is left to the coffee run: no event starts in it or runs through it. */
export const KEEP = [1700, 2300], NOTICE = 150, GAP = 150, STRIP = 4, MAX_TRIM = 100;
const TIER = { bronze: 1, silver: 2, gold: 3, dev: 4 };

// the retry flag: true while an event runs again from the strip's R (no banner, no intro, no cutscene). Other modules read it
export let isRetry = false;
export function setRetry(v) { isRetry = !!v; }

// the events in the order they are offered: zone 1's missions not done yet, in unlock order; once all are done,
// the ones with no medal first, then the lowest medal (the list's order within a tier)
export function order(list, rec) {
  const z = list.filter(m => m.zone === 'pangyo'), open = z.filter(m => rec(m.id).best == null);
  if (open.length) return open;
  return z.map((m, i) => ({ m, i, k: TIER[rec(m.id).medal] || 0 })).sort((a, b) => a.k - b.k || a.i - b.i).map(e => e.m);
}
// where mission m would be ridden on a lap: at = where the banner comes up, d0 = where the clock starts (both along the ride),
// trim = metres cut off the mission's start. On the first lap a start just inside the cafe street moves to its end (at most
// MAX_TRIM m); a mission that runs through it does not fit there. null when it does not fit
function place(m, lap, loop) {
  const off = lap * loop; let d0 = m.d0, at = m.d0 - NOTICE, trim = 0;
  if (lap === 0) {
    if (m.d0 >= KEEP[0] && m.d0 < KEEP[1]) { if (KEEP[1] - m.d0 > MAX_TRIM) return null; trim = KEEP[1] - m.d0; d0 = at = KEEP[1]; }
    else if (m.d0 >= KEEP[1]) at = Math.max(at, KEEP[1]);
    if (at < KEEP[1] && m.d1 > KEEP[0]) return null;
  }
  return { def: m, lap, at: at + off, d0: d0 + off, d1: m.d1 + off, off, trim };
}
// the next event from distance dist along the ride: on the first lap the first one in order that fits ahead of the rider;
// after that, the first in order, on this lap if its banner is still ahead, else on the next
export function plan(list, rec, dist, loop, seen) {   // seen: the ids that have come already on this ride
  const ms = order(list, rec).filter(m => !seen?.has(m.id)); if (!ms.length) return null;
  const ahead = p => p && p.at >= dist + GAP;
  let lap = Math.max(0, Math.floor(dist / loop));   // a ride starts before 0 (판교역 exit 1): still its first lap
  if (lap === 0) for (const m of ms) { const p = place(m, 0, loop); if (ahead(p)) return p; }
  for (lap = Math.max(1, lap); ; lap++) { const p = place(ms[0], lap, loop); if (ahead(p)) return p; }
}
// what a medal pays on the ride, given the best one paid for this event before on the same ride: only what is more, battery once
export const PRIZE = { bronze: 1000, silver: 2000, gold: 4000, dev: 4000 };
export const prize = (medal, had) => ({ pts: Math.max(0, (PRIZE[medal] || 0) - (PRIZE[had] || 0)), batt: medal && !had ? 20 : 0 });
// a copy of mission m with every distance along the course moved by off, its start trimmed by trim metres
export function shift(m, off, trim = 0) {
  const s = { ...m, off, trim, d0: m.d0 + off + trim, d1: m.d1 + off, handoffs: m.handoffs.map(d => d + off) };
  if (m.stopBuses) s.stopBuses = m.stopBuses.map(d => d + off);
  if (m.ramps) s.ramps = m.ramps.map(d => d + off);
  if (m.cups) s.cups = { ...m.cups, at: m.cups.at.map(([d, x]) => [d + off, x]) };
  if (m.shuttle) s.shuttle = { ...m.shuttle, d: m.shuttle.d + off };
  return s;
}
// the banner's line: the job, the road, what to do there
export function notice(m, road, lang) {
  const en = lang === 'en', n = m.handoffs.length, nm = m.name[lang] || m.name.ko;
  const what = n ? (en ? `${n} customer${n > 1 ? 's' : ''} on ${road}` : `${road} 손님 ${n}명`)
    : m.cups ? (en ? `${m.cups.at.length} golden cups on ${road}` : `${road} 황금 컵 ${m.cups.at.length}개`)
    : m.shuttle ? (en ? `catch it on ${road}` : `${road} 셔틀 따라잡기`) : road;
  return `${en ? 'New order' : '배달 요청'} · ${nm} — ${what}`;
}
const MED = { dev: ['개발자 메달', 'Developer medal'], gold: ['금메달', 'Gold'], silver: ['은메달', 'Silver'], bronze: ['동메달', 'Bronze'] };
const FAIL = { clock: ['시간 초과', 'out of time'], cups: ['황금 컵이 모자라요', 'too few golden cups'], served: ['손님을 놓쳤어요', 'missed a customer'], photo: ['고라니 사진이 없어요', 'no photo of the deer'] };
// the result strip's line, short enough for a phone: the prize, or else that it is a best
export function stripText(m, res, lang) {
  const en = lang === 'en', k = en ? 1 : 0, nm = m.name[lang] || m.name.ko;
  if (res.failed) return `${nm} · ${en ? 'Failed' : '실패'} · ${(FAIL[res.failed] || FAIL.clock)[k]}`;
  const t = en ? `${res.time.toFixed(1)} s` : `${res.time.toFixed(1)}초`;
  return `${nm} · ${t} · ${res.medal ? MED[res.medal][k] : en ? 'No medal yet' : '메달은 다음에'}${res.pay ? ` · +${res.pay.toLocaleString('en-US')}` : res.newBest ? en ? ' · New best' : ' · 최고 기록' : ''}`;
}

/* The ride's events. ctx: list, rec(id) -> {best, medal}, loop, dist (getter), road(d) -> the road's name there, lang,
   prepare(def): the banner is up (clear the road ahead, the event's own traffic), begin(def, retry): the clock starts
   (retry: the rider is put back at the start first), resume(): the event is over, the ride's own traffic again, pay({pts, batt}): a medal's pay,
   el: { banner, strip, text, again } (the page's elements). def is the mission moved to where it is ridden (shift). */
export function createRide(ctx) {
  let on = false, next = null, phase = 'idle', cur = null, last = null, bannerT = 0, stripT = 0, seen = new Set(), paid = {};   // seen: which events came on this ride; paid: the best medal paid for each
  const show = (e, v) => { if (e && e.hidden === v) e.hidden = !v; };
  function hideAll() { bannerT = stripT = 0; show(ctx.el.banner, false); show(ctx.el.strip, false); }
  function reset(v = true) { on = v; next = null; phase = 'idle'; cur = last = null; seen = new Set(); paid = {}; setRetry(false); hideAll(); }
  function step(dt) {
    if (!on) return;
    const d = ctx.dist;
    if (stripT > 0 && (stripT -= dt) <= 0) show(ctx.el.strip, false);
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0 && phase !== 'notice') show(ctx.el.banner, false); }
    if (phase === 'idle') {
      if (!next) next = plan(ctx.list, ctx.rec, d, ctx.loop, seen);
      if (next && d >= next.at) {
        cur = shift(next.def, next.off, next.trim); seen.add(cur.id); phase = 'notice'; setRetry(false);
        ctx.el.banner.textContent = notice(next.def, ctx.road(cur.d0), ctx.lang); show(ctx.el.banner, true); bannerT = 3.5;
        ctx.prepare(cur);
      }
    }
    if (phase === 'notice' && d >= cur.d0) { phase = 'run'; if (bannerT <= 0) show(ctx.el.banner, false); ctx.begin(cur, false); }
  }
  function done(res) {
    if (!on || !cur) return;
    last = cur; cur = null; next = null; phase = 'idle'; bannerT = 0; show(ctx.el.banner, false);
    const p = prize(res.medal, paid[last.id]); if (p.pts || p.batt) { paid[last.id] = res.medal; res.pay = p.pts; ctx.pay(p); }
    ctx.el.text.textContent = stripText(last, res, ctx.lang); ctx.el.strip.classList.toggle('fail', !!res.failed);
    show(ctx.el.strip, true); stripT = STRIP; ctx.resume();
  }
  // R on the strip: the same event again from its start, at once
  function retry() {
    if (!on || !last || stripT <= 0 || phase !== 'idle') return false;
    hideAll(); setRetry(true); cur = last; phase = 'run'; next = null; ctx.begin(cur, true); return true;
  }
  return { reset, step, done, retry, off: () => reset(false), get on() { return on; }, get next() { return next; }, get phase() { return phase; },
    get cur() { return cur; }, get canRetry() { return on && !!last && stripT > 0 && phase === 'idle'; } };
}
