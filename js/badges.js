/* The badges earned on missions (1-4: all five golden cups), kept on this device only (localStorage) and shown on the list.
   A store that throws or holds broken JSON is treated as empty: the badge still shows for this visit. Pure: no three.js. */
const KEY = 'kickrani-badge1';
export function makeBadges(store) {
  if (store === undefined) { try { store = globalThis.localStorage; } catch (e) { store = null; } }   // reading localStorage itself throws where site data is blocked
  let set = [];
  try { const v = store && store.getItem(KEY), a = v ? JSON.parse(v) : []; if (Array.isArray(a)) set = a; } catch (e) { }
  return {
    has: id => set.includes(id),
    set(id) { if (!set.includes(id)) set.push(id); try { store && store.setItem(KEY, JSON.stringify(set)); } catch (e) { } }
  };
}
