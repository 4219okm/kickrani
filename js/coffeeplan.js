/* 킥라니 — the coffee run's plan (no three.js, tested in Node): when it happens, whether it plays as a cinematic or goes by
   in a quick fade, and the cinematic's shots in time. js/coffeerun.js plays it.
   The cinematic plays once per device ("seen" is kept in localStorage); after that, on a retry after a crash, or for the
   auto-drive it goes by in a 0.6 s fade: the coffee in hand, the gauge full, back on the road past the cafe. */

export const KEY = 'kickrani-coffee1';
export const STREET = [1780, 2233];        // 백현동 카페거리 on the 판교 loop (js/pangyo.js LEGS)
export const ON = [STREET[0] + 70, STREET[1] - 60];   // up on its sidewalk, clear of the kerbs at either end

// the device's "seen" flag. A store that throws (blocked site data) still remembers for this session
export function makeSeen(store) {
  if (store === undefined) { try { store = globalThis.localStorage; } catch (e) { store = null; } }   // reading localStorage itself can throw
  let mem = null;
  return {
    get() { if (mem !== null) return mem; try { return !!(store && store.getItem(KEY) === '1'); } catch (e) { return false; } },
    set() { mem = true; try { store && store.setItem(KEY, '1'); } catch (e) { } },
    reset() { mem = false; try { store && (store.removeItem ? store.removeItem(KEY) : store.setItem(KEY, '0')); } catch (e) { } }
  };
}
// a ride started again from the game-over screen, or the ride events' retry (window.__eventRetry === true)
export const isRetry = ({ prevMode, flag }) => prevMode === 'over' || flag === true;
export const decide = ({ seen, retry, auto }) => seen || retry || auto ? 'quick' : 'cine';
export const eligible = o => o.mode === 'play' && !o.run && !o.zone2 && !o.walk && !o.air && !o.done && o.d < o.loop && o.d >= ON[0] && o.d <= ON[1];

// the shots: arriving at the door (brake, off, walkin), at the counter (counter, hand, leave), out and away (out, mount, ride)
export function timeline(tb) {
  const D = [['brake', tb], ['off', .45], ['walkin', 1.25], ['counter', 1.6], ['hand', 1.35], ['leave', 1.25], ['out', 1.1], ['mount', .5], ['ride', .95]];
  let t = 0; const list = D.map(([k, d]) => { const p = { k, t0: t, t1: t + d }; t += d; return p; });
  return { list, total: t, by: Object.fromEntries(list.map(p => [p.k, p])) };
}
export function at(tl, t) {
  for (let i = 0; i < tl.list.length; i++) { const p = tl.list[i]; if (t < p.t1) return { k: p.k, i, u: Math.max(0, (t - p.t0) / (p.t1 - p.t0)), t: t - p.t0 }; }
  return { k: 'end', i: tl.list.length, u: 1, t: 0 };
}
export const inside = (tl, t) => t >= tl.by.counter.t0 && t < tl.by.out.t0;
const F = .3;
// black over each cut between the street and the cafe, and out to black at the end (the ride takes over under it)
export function cineFade(tl, t) {
  const B = tl.by, up = (t1, w) => t > t1 - w && t <= t1 ? (t - (t1 - w)) / w : 0, down = (t0, w) => t >= t0 && t < t0 + w ? 1 - (t - t0) / w : 0;
  return Math.min(1, Math.max(up(B.walkin.t1, F), down(B.counter.t0, F), up(B.leave.t1, F), down(B.out.t0, F), up(tl.total, .35), t >= tl.total ? 1 : 0));
}
export const QUICK = .6, QUICK_JUMP = .3;
export const quickFade = t => t <= 0 || t >= QUICK ? 0 : t < .25 ? t / .25 : t < .35 ? 1 : 1 - (t - .35) / .25;
export const brake = u => 1 - (1 - u) * (1 - u);          // the share of the way to the door covered: an even deceleration
export const brakeTime = (d, v) => 2 * d / Math.max(1, v);
