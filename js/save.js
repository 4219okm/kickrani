/* Records kept on this device only (localStorage): each mission's best time and medal, and the best run's ghost.
   A store that throws (private browsing) or holds broken JSON is treated as empty; the game goes on, only nothing is kept. */
const KEY = 'kickrani-save1', GKEY = id => 'kickrani-ghost1-' + id;
const RANK = { bronze: 1, silver: 2, gold: 3, dev: 4 };
export function makeSave(store) {
  if (store === undefined) { try { store = globalThis.localStorage; } catch (e) { store = null; } }   // reading localStorage itself throws where site data is blocked
  const read = k => { try { const v = store && store.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const write = (k, v) => { try { store && store.setItem(k, JSON.stringify(v)); } catch (e) { } };
  let data = read(KEY); if (!data || typeof data !== 'object' || !data.m) data = { v: 1, m: {} };
  return {
    get(id) { const r = data.m[id]; return { best: r?.best ?? null, medal: r?.medal ?? null }; },
    done(id) { const r = data.m[id]; return !!r && (r.best != null || !!r.done); },   // finished once: with a time, or with most of its customers served (pass)
    pass(id) { (data.m[id] || (data.m[id] = { best: null, medal: null })).done = 1; write(KEY, data); },
    splits(id) { const s = data.m[id]?.s; return Array.isArray(s) ? s : []; },   // the score at each customer of the best run
    record(id, time, medal, splits = []) {
      const r = data.m[id] || (data.m[id] = { best: null, medal: null });
      const newBest = r.best == null || time < r.best;
      if (newBest) { r.best = time; r.s = splits.map(v => Math.round(v * 100) / 100); }
      if (medal && (RANK[medal] || 0) > (RANK[r.medal] || 0)) r.medal = medal;
      write(KEY, data); return { newBest };
    },
    ghost(id) { const g = read(GKEY(id)); return Array.isArray(g) ? g : null; },
    setGhost(id, samples) { write(GKEY(id), samples); }
  };
}
