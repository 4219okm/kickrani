/* Missions as events on the ride: the 판교 loop's zone 1 missions come up one after another while the player rides on.
   Which event comes next and where it starts (pure, tested in Node), and the ride's event controller (createRide), which main.js
   drives and hands the game through ctx: it never imports three.js or touches the page by itself.
   An event: a short banner about NOTICE m before the mission's d0, the mission's own rules from d0 to d1 (the ride's battery, chain and
   points go on, a crash is a fall), then a strip at the bottom with the time, the medal and "R again" for STRIP s while the ride goes on.
   On a ride's first lap the cafe street (KEEP) is left to the coffee run: no event starts in it or runs through it.
   An event is a present on the way: every ride meets a short one on its first road, after about a minute (OPENERS), each gives some
   battery as it begins (HELP), and its medals pay well (PRIZE). */
export const KEEP = [1700, 2300], NOTICE = 150, GAP = 150, STRIP = 4, MAX_TRIM = 100, HELP = 20, REST = { ride: 400, pangyo: 1100, rooms: 120 };   // REST: metres to the next one's banner, after the opener and after any other
const TIER = { bronze: 1, silver: 2, gold: 3, dev: 4 };

// the retry flag: true while an event runs again from the strip's R (no banner, no intro, no cutscene). Other modules read it
export let isRetry = false;
export function setRetry(v) { isRetry = !!v; }

// the first event of a ride, on 백현동 판교역로 before the cafe street: some 20 seconds each, another one each ride (n: the player's how-manieth ride)
export const OPENERS = [
  { id: 'E1', zone: 'ride', seed: 3101, name: { ko: '점심 배달', en: 'Lunch Run' }, d0: 900, d1: 1560, handoffs: [1040, 1250, 1450], stop: 160, bay: 1, traffic: .9, clock: null,
    medals: { dev: 13, gold: 16, silver: 22.5, bronze: 28 } },
  { id: 'E2', zone: 'ride', seed: 3102, name: { ko: '컵 줍기', en: 'Cup Hunt' }, d0: 900, d1: 1560, handoffs: [], cups: { at: [[1020, -3], [1110, 0], [1230, 3], [1350, 0], [1470, -3]] }, traffic: .9, clock: null,
    medals: { dev: 12.4, gold: 15.5, silver: 20, bronze: 26.5 } },
  { id: 'E3', zone: 'ride', seed: 3103, name: { ko: '버스 넘기', en: 'Over the Bus' }, d0: 900, d1: 1520, handoffs: [], ramps: [1060, 1300], traffic: .7, clock: null,
    medals: { dev: 12.4, gold: 14.6, silver: 18.7, bronze: 23 } }
];
export const opener = n => OPENERS[(Math.max(1, n) - 1) % OPENERS.length];
// where an event has its own pieces: its customers, buses, ramps (and the bus behind each), cups
export const places = m => [...m.handoffs, ...(m.stopBuses || []), ...(m.ramps || []).flatMap(d => [d, d + 22]), ...(m.cups ? m.cups.at.map(c => c[0]) : [])];
// would something of the street's own, set out at d (a ramp with its flight, a rail of up to 58 m), be in the way of one of them?
export const busy = (m, d) => !!m && places(m).some(p => d > p - 90 && d < p + 40);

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
export function plan(list, rec, dist, loop, seen, first) {   // seen: the ids that have come already on this ride; first: the ride's opener
  const ahead = p => p && p.at >= dist + GAP;
  if (first && dist < loop && !seen?.has(first.id)) { const p = place(first, 0, loop); if (ahead(p)) return p; }
  const ms = order(list, rec).filter(m => !seen?.has(m.id)); if (!ms.length) return null;
  let lap = Math.max(0, Math.floor(dist / loop));   // a ride starts before 0 (판교역 exit 1): still its first lap
  if (lap === 0) for (const m of ms) { const p = place(m, 0, loop); if (ahead(p)) return p; }
  for (lap = Math.max(1, lap); ; lap++) { const p = place(ms[0], lap, loop); if (ahead(p)) return p; }
}
// what a medal pays on the ride, given the best one paid for this event before on the same ride: only what is more, battery once
export const PRIZE = { bronze: 3000, silver: 6000, gold: 12000, dev: 15000 };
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
// what was missing for the medal above, in two or three words: cups before a fall, a fall before seconds
const NEXT = { dev: ['개발자까지', 'developer'], gold: ['금까지', 'gold'], silver: ['은까지', 'silver'] };
export function toNext(q, en) {
  if (!q || !q.next) return ''; const what = q.cups ? en ? `${q.cups} more` : `${q.cups}개` : q.clean ? en ? 'no falls' : '안 넘어지기' : en ? `${Math.max(.1, q.secs).toFixed(1)} s faster` : `${Math.max(.1, q.secs).toFixed(1)}초`;
  return en ? ` · ${what} for ${NEXT[q.next][1]}` : ` · ${NEXT[q.next][0]} ${what}`;
}
// the result strip's line, short enough for a phone: the prize, or else that it is a best
export function stripText(m, res, lang) {
  const en = lang === 'en', k = en ? 1 : 0, nm = m.name[lang] || m.name.ko;
  if (res.failed) return `${nm} · ${en ? 'Failed' : '실패'} · ${(FAIL[res.failed] || FAIL.clock)[k]}`;
  if (res.of) return `${nm} · ${en ? `cups ${res.cups}/${res.of}` : `컵 ${res.cups}/${res.of}`} · ${MED[res.medal][k]}${toNext(res.lack, en)}${res.pay ? ` · +${res.pay.toLocaleString('en-US')}` : ''}`;   // a cup run
  const q = res.part, t = q ? en ? `${q.got} of ${q.of} ${q.what === 'cups' ? 'golden cups' : 'customers'}` : `${q.what === 'cups' ? '황금 컵' : '손님'} ${q.got}/${q.of}` : en ? `${res.time.toFixed(1)} s` : `${res.time.toFixed(1)}초`;   // part: finished, not all of them served
  return `${nm} · ${t} · ${res.medal ? MED[res.medal][k] : en ? 'No medal yet' : '메달은 다음에'}${res.pay ? ` · +${res.pay.toLocaleString('en-US')}` : res.newBest ? en ? ' · New best' : ' · 최고 기록' : ''}`;
}

// the end panel's line of a ride that ended inside an event
export const endLine = (m, lang) => `${m.name[lang] || m.name.ko} · ${lang === 'en' ? 'ended on the way' : '배달 중에 끝났어요'}`;

/* The ride's events. ctx: plan(dist) -> the next one from there on, where the course has runs of its own (js/roomruns.js), else nothing; list, opener() -> the first one of this ride (or nothing), help(v): battery as an event begins, rec(id) -> {best, medal}, loop, dist (getter), road(d) -> the road's name there, lang,
   prepare(def): the banner is up (clear the road ahead, the event's own traffic), begin(def, retry): the clock starts
   (retry: the rider is put back at the start first), resume(): the event is over, the ride's own traffic again, pay({pts, batt}): a medal's pay,
   el: { banner, strip, text, again } (the page's elements). def is the mission moved to where it is ridden (shift). */
export function createRide(ctx) {
  let on = false, first = null, rest = -1e9, next = null, phase = 'idle', cur = null, last = null, bannerT = 0, stripT = 0, seen = new Set(), paid = {};   // seen: which events came on this ride; paid: the best medal paid for each
  const show = (e, v) => { if (e && e.hidden === v) e.hidden = !v; };
  function hideAll() { bannerT = stripT = 0; show(ctx.el.banner, false); show(ctx.el.strip, false); }
  function reset(v = true) { on = v; rest = -1e9; first = v && ctx.opener ? ctx.opener() : null; next = null; phase = 'idle'; cur = last = null; seen = new Set(); paid = {}; setRetry(false); hideAll(); }
  function step(dt) {
    if (!on) return;
    const d = ctx.dist;
    if (stripT > 0 && (stripT -= dt) <= 0) show(ctx.el.strip, false);
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0 && phase !== 'notice') show(ctx.el.banner, false); }
    if (phase === 'idle') {
      if (next && d > next.d0 + 30) next = null;   // gone by already (never while riding: only when put elsewhere)
      if (!next) next = ctx.plan?.(Math.max(d, rest)) || plan(ctx.list, ctx.rec, Math.max(d, rest), ctx.loop, seen, first);
      if (next && d >= next.at) {
        cur = shift(next.def, next.off, next.trim); seen.add(cur.id); phase = 'notice'; setRetry(false);
        ctx.el.banner.textContent = notice(next.def, ctx.road(cur.rooms ? places(cur)[0] : cur.d0), ctx.lang); show(ctx.el.banner, true); bannerT = 3.5;
        ctx.prepare(cur);
      }
    }
    if (phase === 'notice' && d >= cur.d0) { phase = 'run'; if (bannerT <= 0) show(ctx.el.banner, false); ctx.begin(cur, false); ctx.help?.(HELP); }
  }
  function done(res) {
    if (!on || !cur) return;
    last = cur; rest = ctx.dist + (cur.rooms ? REST.rooms : REST[cur.zone] || 0); cur = null; next = null; phase = 'idle'; bannerT = 0; show(ctx.el.banner, false);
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
