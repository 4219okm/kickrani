/* 킥라니 — what makes each place of the course (js/roomplan.js) feel like another one besides its looks: how much it echoes, how shut in it sounds (the music
   and the wind go dull, and open up again at the way out), the air that is always there, the small sounds now and then, and where the camera rides.
   Pure (tests/unit/roomair.test.mjs); js/audio.js makes the sounds, js/main.js moves the camera */
// echo 0..1, shut 0..1 (under its roof), hum: [kind of the running noise, gain], cam: [metres further back, higher, degrees wider], now: [small sound, seconds between, ...]
export const OPEN = { echo: 0, shut: 0, hum: null, cam: [0, 0, 0], now: null };
export const AIR = {
  bridge: { echo: .08, shut: 0, hum: ['engine', .035], cam: [.2, .25, 4], now: ['bird', 2.6, 'joint', 3.4] },
  mall: { echo: .45, shut: .5, hum: ['crowd', .05], cam: [.05, .05, 4], now: ['chime', 6, 'step', 1.7] },
  market: { echo: .5, shut: .6, hum: ['sizzle', .04], cam: [-.2, -.1, 3], now: ['dish', 1.8, 'bell', 5] },
  alley: { echo: .16, shut: 0, hum: ['sizzle', .035], cam: [-.35, -.2, 2], now: ['dish', 2.6, 'bell', 5] },
  estate: { echo: .06, shut: 0, hum: null, cam: [.35, .2, 0], now: ['bird', 2.4, 'ball', 4] },
  garage: { echo: .85, shut: .85, hum: ['fan', .06], cam: [-.7, -.42, 5], now: ['squeal', 3.6, 'drip', 1.7] },
  hill: { echo: .12, shut: 0, hum: null, cam: [-.2, -.36, 1], now: ['bird', 2, 'dog', 6] },
  roofs: { echo: 0, shut: 0, hum: ['gust', .1], cam: [.1, -.02, 4], now: ['flap', 2.2] },
  park: { echo: 0, shut: 0, hum: ['water', .03], cam: [.3, -.15, 1], now: ['bird', 1.4, 'duck', 5] },
  under: { echo: .95, shut: .8, hum: ['road', .08], cam: [-.75, -.42, 6], now: ['drip', 1.1, 'joint', 1.9] },
  site: { echo: .1, shut: 0, hum: ['engine', .05], cam: [.35, .1, 1], now: ['clank', 1.5, 'beep', 3.2] },
  stream: { echo: .36, shut: .55, hum: ['water', .06], cam: [-.1, -.1, 3], now: ['bird', 1.6, 'duck', 3.4] },
  weir: { echo: .06, shut: 0, hum: ['water', .13], cam: [.15, -.2, 3], now: ['bird', 2.2] },
  campus: { echo: .3, shut: .25, hum: ['fan', .025], cam: [0, -.25, 2], now: ['step', .9] },
  sky: { echo: 0, shut: 0, hum: ['gust', .08], cam: [.55, .55, 5], now: ['bird', 3] },
  sunken: { echo: .35, shut: 0, hum: ['water', .09], cam: [.45, .4, 0], now: ['dish', 2, 'step', 1.4] },
  grove: { echo: 0, shut: 0, hum: ['leaves', .05], cam: [-.5, -.42, 4], now: ['bird', .9, 'peck', 4] },
  metro: { echo: .7, shut: .7, hum: ['crowd', .07], cam: [-.45, -.32, 3], now: ['chime', 5, 'gate', 1.6] },
  dock: { echo: .62, shut: .75, hum: ['engine', .045], cam: [-.55, -.3, 4], now: ['beep', 1.5, 'clank', 2.6] },
  link: { echo: .42, shut: .55, hum: ['crowd', .045], cam: [-.6, -.34, 5], now: ['piano', 1.15, 'step', 2.2] }
};
// the air at a place: r: the room (or nothing), out 0..1: how much of its roof is behind (1: the open sky above)
export function at(r, out = 0) { const a = r && AIR[r.id]; if (!a) return OPEN; if (!(a.shut > 0)) return a; const k = Math.max(0, Math.min(1, out)); return { ...a, shut: a.shut * (1 - k), echo: a.echo * (1 - k) + .12 * k }; }
// when the small sounds of a place come
export class Beat {
  constructor(rand = Math.random) { this.rand = rand; this.id = null; this.t = {}; this.rest = 0; }
  step(dt, id) {
    this.rest -= dt; const l = id && AIR[id] && AIR[id].now; if (!l) { this.id = null; return null; }
    if (this.id !== id) { this.id = id; this.t = {}; for (let i = 0; i < l.length; i += 2) this.t[l[i]] = l[i + 1] * (.2 + .5 * this.rand()); }
    let say = null; for (let i = 0; i < l.length; i += 2) { const k = l[i]; this.t[k] -= dt; if (!say && this.rest <= 0 && this.t[k] <= 0) { say = k; this.t[k] = l[i + 1] * (.6 + .8 * this.rand()); this.rest = .4; } } return say;
  }
}
