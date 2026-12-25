// Web Audio: synthwave soundtrack, motor whine, wind, rain, and event effects. No sound files.
let ac = null, master, mg, mf, sg, rev, nb;
export let musicOn = true, sfxOn = true;
try { const v = JSON.parse(localStorage.getItem('kickrani-sound') || '{}'); musicOn = v.m !== false; sfxOn = v.s !== false; } catch (e) { }

function impulse(sec, decay) {
  const len = ac.sampleRate * sec, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
  return b;
}
export function ainit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = .9; master.connect(comp);
    rev = ac.createConvolver(); rev.buffer = impulse(2.2, 3); const rg = ac.createGain(); rg.gain.value = .22; rev.connect(rg); rg.connect(master);
    mg = ac.createGain(); mg.gain.value = musicOn ? .5 : 0; mf = ac.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 19000; mg.connect(mf); mf.connect(master);
    sg = ac.createGain(); sg.gain.value = sfxOn ? 1 : 0; sg.connect(master);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loops();
  } catch (e) { ac = null; }
}
const now = () => ac.currentTime;
export function tone(f, d, type = 'square', v = .05, slide = 0, at = 0, out, send = 0) {
  if (!ac) return; const t = at > 10 ? Math.max(now(), at) : now() + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(out || sg); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(rev); }
  o.start(t); o.stop(t + d + .05);
}
export function noise(d, v = .1, fq = 1000, ft = 'bandpass', at = 0, out, q = 1, sweep = 0, send = 0) {
  if (!ac) return; const t = at > 10 ? Math.max(now(), at) : now() + at;
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = nb; f.type = ft; f.frequency.setValueAtTime(fq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, fq + sweep), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  src.connect(f); f.connect(g); g.connect(out || sg); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(rev); }
  src.start(t, Math.random() * 1.5); src.stop(t + d + .05);
}
// a place between the ears: -1 left .. 1 right
function panned(x) { if (!ac || !ac.createStereoPanner) return undefined; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(sg); return p; }
const seqTo = (fs, d, v, gap, p) => fs.forEach((f, i) => tone(f, d, 'triangle', v, 0, i * gap, p, .6));
const seq = (fs, d, type, v, gap) => fs.forEach((f, i) => tone(f, d, type, v, 0, i * gap, undefined, .3));

// continuous loops: motor, wind, tyre rumble, rain
let motor, motor2, motorG, motorF, windG, windF, rumbleG, rumbleF, rainG, scrubG, scrubF, jointG, jointL, jointD, echoG, humG, humF, humK = null;
function loopNoise(type, fq, q) { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = fq; f.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sg); s.start(); return [g, f]; }
function loops() {
  motor = ac.createOscillator(); motor.type = 'sawtooth'; motor2 = ac.createOscillator(); motor2.type = 'sine';
  motorF = ac.createBiquadFilter(); motorF.type = 'bandpass'; motorF.Q.value = 3; motorG = ac.createGain(); motorG.gain.value = 0;
  motor.connect(motorF); motor2.connect(motorF); motorF.connect(motorG); motorG.connect(sg); motor.start(); motor2.start();
  [windG, windF] = loopNoise('bandpass', 600, .7);
  [rumbleG, rumbleF] = loopNoise('bandpass', 260, .6);
  [scrubG, scrubF] = loopNoise('bandpass', 950, 2.2);   // the tyre dragged sideways
  // paving joints and deck boards under the wheels: noise opened and shut once a joint
  [jointG] = loopNoise('bandpass', 420, 1.4); jointL = ac.createOscillator(); jointL.type = 'sawtooth'; jointD = ac.createGain(); jointD.gain.value = 0; jointL.connect(jointD); jointD.connect(jointG.gain); jointL.start();
  [rainG] = loopNoise('highpass', 2500, .5);
  [humG, humF] = loopNoise('bandpass', 400, 1); echoG = ac.createGain(); echoG.gain.value = 0; sg.connect(echoG); echoG.connect(rev);   // the air of a place
}
// o: hard (0..1, how hard the tyre is dragged sideways), joint (metres between the joints of what is ridden on, 0: asphalt), wood, slow (slow motion).
// Phone speakers give nothing below some 250 Hz: everything that matters has its body above that
export function drive(speed, boost, air, rain, on, o = {}) {
  if (!ac || !motor) return; const t = now(), k = on ? 1 : 0, shut = o.shut || 0;   // shut (0..1): between walls, under a roof: the wheels are close, the wind and the music far
  const f = (90 + speed * 8 + boost * 130) * (air ? 1.34 : 1);   // off the ground the wheel runs away
  motor.frequency.setTargetAtTime(f, t, air ? .16 : .08); motor2.frequency.setTargetAtTime(f * 2.01, t, .08); motorF.frequency.setTargetAtTime(f * 3, t, .1);
  motorG.gain.setTargetAtTime(k * (.045 + boost * .035 + (air ? .02 : 0)) * (1 + .6 * shut), t, .1);
  const w = Math.min(1, speed / 35), W = Math.min(1, speed / 55);   // the tyres are at their loudest early, the wind goes on growing up to 200 km/h
  windG.gain.setTargetAtTime(k * (.035 + Math.pow(W, 1.7) * .52 + boost * .1 + (air ? .1 : 0)) * (1 - .6 * shut), t, .12); windF.frequency.setTargetAtTime((400 + W * 2300 + boost * 500) * (1 - .4 * shut), t, .2);
  rumbleG.gain.setTargetAtTime(k * (air ? 0 : .1 + w * .2) * (1 + .7 * shut), t, .04); rumbleF.frequency.setTargetAtTime(220 + w * 160, t, .1);
  const hard = air || !on ? 0 : Math.max(0, Math.min(1, o.hard || 0)); scrubG.gain.setTargetAtTime(hard * hard * .34, t, .04); scrubF.frequency.setTargetAtTime(760 + hard * 520, t, .06);
  const j = on && !air && o.joint ? 1 : 0; jointL.frequency.setTargetAtTime(Math.min(60, speed / (o.joint || 1)), t, .05); jointD.gain.setTargetAtTime(j * (o.wood ? .16 : .07), t, .06); jointG.gain.setTargetAtTime(0, t, .06);
  mf.frequency.setTargetAtTime(o.slow ? 620 : 19000 * .085 ** shut, t, o.slow ? .04 : .16);
  rainG.gain.setTargetAtTime(rain * .09 * (1 - shut), t, shut ? .1 : .8);
}

// the air of a place (js/roomair.js): its echo, the noise that is always there
const HUM = { sizzle: ['highpass', 5200, .5], fan: ['bandpass', 330, 1.6], gust: ['bandpass', 560, .9], water: ['highpass', 1900, .4], road: ['bandpass', 300, .8], engine: ['bandpass', 280, 2.4], leaves: ['bandpass', 3300, .5], crowd: ['bandpass', 640, 1.1] };
export function air(a, on) {
  if (!ac || !echoG) return; const t = now(), h = on && a.hum; echoG.gain.setTargetAtTime(on ? a.echo * 1.5 : 0, t, .12);
  if (h && humK !== h[0]) { humK = h[0]; const [ty, f, q] = HUM[humK]; humF.type = ty; humF.frequency.setTargetAtTime(f, t, .05); humF.Q.setTargetAtTime(q, t, .05); }
  const w = !h ? 0 : humK === 'gust' || humK === 'leaves' ? .7 + .5 * Math.sin(t * 1.7) * Math.sin(t * .6 + 1) : humK === 'engine' ? .8 + .3 * Math.sin(t * 9) : 1; humG.gain.setTargetAtTime(h ? h[1] * w : 0, t, .18);
}
let GR = null;   // the grind's running sound
let PIANO = 0;
export const SFX = {
  start() { seq([440, 554, 659, 880], .14, 'sawtooth', .04, .08); noise(.6, .12, 600, 'bandpass', .25, undefined, 1, 3000); },
  jump() { noise(.18, .12, 900, 'bandpass', 0, undefined, 1, 2000); tone(180, .15, 'sine', .1, 120); },
  jump2() { noise(.22, .12, 1500, 'bandpass', 0, undefined, 1, 3000); tone(260, .18, 'sine', .08, 200); },
  // v: how hard, 0..1: the deck's knock, the springs, at the hard end the whole scooter rattling
  land(v = .3) { noise(.1 + v * .1, .28 + v * .4, 420, 'bandpass', 0, undefined, .9, -180); tone(150 + v * 40, .14 + v * .1, 'triangle', .16 + v * .2, -70); noise(.05, .08 + v * .12, 2600); if (v > .5) for (let i = 0; i < 3; i++) noise(.05, .1 * v, 1500 + i * 500, 'bandpass', .05 + i * .045, undefined, 3); },
  coffee() { tone(1175, .08, 'triangle', .06, 0, 0, undefined, .3); tone(1568, .16, 'triangle', .06, 0, .06, undefined, .3); },
  batt() { seq([523, 659, 784, 1047, 1319], .1, 'triangle', .06, .04); noise(.3, .05, 5000, 'highpass'); },
  helmet() { tone(330, .3, 'triangle', .08, 330, 0, undefined, .3); tone(660, .35, 'sine', .05, 0, .12, undefined, .3); },
  block() { noise(.3, .3, 1800); tone(900, .3, 'triangle', .08, -500); },
  crash() { noise(.9, .6, 480, 'lowpass', 0, undefined, 1, -300, .4); noise(.25, .5, 620, 'bandpass', 0, undefined, .8, -300); noise(.4, .3, 3000, 'bandpass', 0, undefined, 1, -2000); tone(160, .6, 'sawtooth', .12, -120); for (let i = 0; i < 6; i++) noise(.08, .15, 4000 + Math.random() * 3000, 'bandpass', .05 + i * .07); },
  zone() { seq([659, 880, 1109, 1319], .25, 'triangle', .05, .09); },
  warn() { for (let i = 0; i < 3; i++) { tone(1250, .07, 'square', .03, 0, i * .16); tone(940, .07, 'square', .03, 0, i * .16 + .08); } },
  gorani() { tone(760, .25, 'sawtooth', .04, -320, .4); tone(700, .22, 'sawtooth', .035, -300, .7); },
  horn(at = 0) { tone(370, .35, 'square', .04, 0, at); tone(466, .35, 'square', .03, 0, at); },
  pass(v = 1, side = 0) { const p = panned(side * .75); noise(.5, .18 * v, 300, 'bandpass', 0, p, 1.2, 2200); noise(.45, .12 * v, 2500, 'bandpass', .1, p, 1, -2000); },
  // a car being caught up with, d seconds before it is beside the rider: it swells and rises, then near() or pass() lets it fall away
  swell(d, side = 0, v = 1, big = false) { if (!ac) return; const t = now(), p = panned(side * .55); for (const [f0, f1, q, a] of big ? [[210, 420, 1.2, .5], [900, 1700, 1, .16]] : [[380, 800, 1.3, .34], [1300, 2400, 1, .14]]) { const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = nb; src.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.002, t); g.gain.exponentialRampToValueAtTime(a * v, t + d); g.gain.exponentialRampToValueAtTime(.0001, t + d + .22); src.connect(f); f.connect(g); g.connect(p || sg); src.start(t, Math.random()); src.stop(t + d + .25); } },
  // a pole, a tree, a parked thing flicking by the ear
  flick(v = 1, side = 0) { noise(.16, .16 * v, 900, 'bandpass', 0, panned(side * .9), 1.3, -620); },
  heart(v = 1) { tone(62, .16, 'sine', .34 * v, -22); tone(54, .2, 'sine', .24 * v, -20, .13); noise(.07, .12 * v, 300, 'bandpass'); noise(.07, .08 * v, 270, 'bandpass', .13); },
  // out of the sky: the wind swells all the way down and drops away as the street is reached
  dive(s) { if (!ac) return; const t = now(), src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = nb; src.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(1700, t + s * .74); f.frequency.exponentialRampToValueAtTime(420, t + s);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42, t + s * .7); g.gain.exponentialRampToValueAtTime(.0001, t + s + .3); src.connect(f); f.connect(g); g.connect(sg); src.start(t); src.stop(t + s + .4); tone(48, s, 'sine', .12, 40); },
  near(tier = 1, side = 0) { const p = panned(side * .8); noise(tier > 1 ? .5 : .35, tier > 1 ? .46 : .3, 2500, 'bandpass', 0, p, 1.3, -2000); if (tier > 1) noise(.3, .22, 160, 'lowpass', 0, p); tone(1760, .12, 'triangle', .05, 0, .05, undefined, .4); tone(2349, .16, 'triangle', .05, 0, .12, undefined, .4); },
  boost() { noise(1.2, .3, 320, 'bandpass', 0, undefined, 1, 4200, .3); noise(.12, .4, 500, 'bandpass', 0, undefined, .8, -200); tone(110, 1, 'sawtooth', .06, 330); tone(220, 1, 'sawtooth', .04, 660); },
  ramp() { noise(.3, .2, 300, 'lowpass'); tone(90, .3, 'square', .06, 200); },
  // tricks and rails: air cut by a turn, wheels on steel, the chain going up its scale
  whoosh(v = 1, side = 0) { const p = panned(side * .5); noise(.42 * v, .3, 420, 'bandpass', 0, p, .9, 2600, .12); },
  // hands and feet back on the scooter: a slap on rubber, a click of the deck
  slap(v = 1) { noise(.05, .34 * v, 1250, 'bandpass', 0, undefined, 1.1, -500, .1); noise(.07, .2 * v, 520, 'bandpass', .02, undefined, .9, -160); tone(290, .07, 'triangle', .07 * v, -110, .015); },
  scuff() { noise(.13, .2, 1500, 'bandpass', 0, undefined, .8, -700); },
  turned(n = 1) { tone(620 + n * 90, .07, 'triangle', .07, 160, 0, undefined, .3); },
  railOn() { noise(.12, .35, 2600, 'bandpass', 0, undefined, 2, -900); tone(1480, .22, 'triangle', .09, -260, 0, undefined, .4); tone(2230, .16, 'sine', .05, -200, .01, undefined, .4); },
  grind(k = 0, v = 24) {   // 0: off, 1: steel, 2: wood, 3: along a kerb or a railing, 4: along a line or a verge, 5: a wheel sliding over the ground; sounds on while it is called
    if (!ac) return; const t = now();
    if (!GR) { const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); src.buffer = nb; src.loop = true; f.type = 'bandpass'; f.Q.value = 3.2; g.gain.value = 0; o.type = 'sawtooth'; og.gain.value = 0; src.connect(f); f.connect(g); o.connect(og); g.connect(sg); og.connect(sg); src.start(); o.start(); GR = { f, g, o, og }; }
    const on = k ? 1 : 0, w = k === 2 || k === 4; GR.g.gain.setTargetAtTime([0, .24, .3, .2, .22, .26][k], t, on ? .02 : .05); GR.f.frequency.setTargetAtTime([1700, 1700, 420, 820, 240, 980][k] + v * (w ? 9 : k === 3 ? 26 : k === 5 ? 18 : 42), t, .05); GR.o.frequency.setTargetAtTime((k > 2 ? 34 : 60) + v * (k > 2 ? 1.7 : 3.4), t, .05); GR.og.gain.setTargetAtTime([0, .03, .012, .02, .022, .006][k], t, .04);
  },
  charge(l) { tone([0, 330, 440, 587][l], .12, 'sine', .06 + l * .015, 60, 0, undefined, .3); noise(.12, .05 * l, 3200, 'highpass'); },
  carve(l) { noise(.35 + l * .1, .1 + l * .06, 700, 'bandpass', 0, undefined, 1, 2400); tone(180, .25 + l * .06, 'sawtooth', .03 + l * .012, 240 + l * 80); },
  chain(n) { const S = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = 523.25 * 2 ** (S[Math.min(S.length, Math.max(1, n)) - 1] / 12); tone(f, .16, 'triangle', .085, 0, 0, undefined, .35); tone(f * 2, .12, 'sine', .04, 0, .02, undefined, .35); },
  clean(n) { noise(.18, .34, 380, 'bandpass', 0, undefined, .9, -140); tone(164, .2, 'triangle', .22, -60); seq([784, 988, 1175, 1568].slice(0, 2 + Math.min(2, n)), .16, 'triangle', .07, .05); },
  wobble() { noise(.4, .3, 900, 'bandpass', 0, undefined, 1, -500); tone(300, .35, 'sawtooth', .06, -180); },
  bank(n) { seq([659, 784, 988, 1319, 1568].slice(0, 2 + Math.min(3, n >> 1)), .18, 'triangle', .05, .06); },
  sling() { noise(.7, .28, 260, 'bandpass', 0, undefined, 1, 3400, .1); tone(140, .5, 'sine', .1, 260); },
  roof() { noise(.16, .5, 460, 'bandpass', 0, undefined, .8, -160); tone(240, .2, 'square', .07, -90); tone(520, .18, 'triangle', .07, 380, .03, undefined, .3); },
  // metal along metal, on the side of the car
  scrape(side = 0) { const p = panned(side * .7); noise(.38, .5, 1900, 'bandpass', 0, p, 1.8, -900); noise(.16, .5, 480, 'bandpass', 0, p, .8, -200); tone(820, .2, 'sawtooth', .05, -420, 0, p); },
  low() { tone(880, .08, 'square', .03); tone(660, .12, 'square', .03, 0, .1); },
  thunder() { noise(3, .5, 120, 'lowpass', 0, undefined, .7, -60, .6); noise(1.2, .3, 400, 'lowpass', .1, undefined, 1, -300); },
  // the small sounds of a place, off to one side
  small(k, side = 0) {
    if (!ac) return; const p = panned(side * .8), r = Math.random(), n = (c, f) => { for (let i = 0; i < c; i++) f(i); };
    if (k === 'bird') n(2 + Math.floor(r * 3), i => tone(2500 + r * 1500, .07, 'sine', .03, i % 2 ? -600 : 900, i * .1, p, .2));
    else if (k === 'dish') { tone(2100 + r * 500, .09, 'triangle', .035, 0, 0, p, .3); tone(2700 + r * 400, .12, 'triangle', .025, 0, .07, p, .3); }
    else if (k === 'bell') n(2, i => tone(2093, .28, 'triangle', .035, 0, i * .16, p, .4));
    else if (k === 'ball') n(3, i => noise(.06, .14 - i * .035, 330, 'bandpass', i * .34, p, 1.2, -120));
    else if (k === 'squeal') noise(.55, .07, 1500 + r * 300, 'bandpass', 0, p, 9, 420, .7);
    else if (k === 'drip') tone(1400 + r * 800, .05, 'sine', .05, -500, 0, p, .9);
    else if (k === 'dog') n(2, i => { tone(430, .09, 'sawtooth', .04, -170, i * .24, p, .3); noise(.07, .07, 900, 'bandpass', i * .24, p); });
    else if (k === 'flap') n(3, i => noise(.07, .1, 620 + r * 300, 'bandpass', i * .11, p, .8, -200));
    else if (k === 'duck') n(2, i => tone(470, .1, 'sawtooth', .025, -130, i * .17, p));
    else if (k === 'joint') n(2, i => noise(.09, .26, 360, 'bandpass', i * .13, p, 1.1, -120, .6));
    else if (k === 'clank') { tone(810 + r * 240, .22, 'square', .022, -60, 0, p, .5); tone(1370 + r * 300, .16, 'triangle', .04, -40, .01, p, .5); noise(.05, .1, 2600, 'bandpass', 0, p); }
    else if (k === 'beep') n(3, i => tone(1050, .2, 'square', .014, 0, i * .46, p));
    else if (k === 'step') n(2, i => noise(.03, .06, 2100, 'bandpass', i * .27, p, 2, 0, .5));
    else if (k === 'scops') n(3, i => tone([1130, 1210, 960][i] + r * 60, i ? .16 : .1, 'sine', .035, -40, [0, .2, .44][i], p, .5));   // the small owl of the hills by night
    else if (k === 'chime') seqTo([784, 659, 988], .32, .03, .24, p);
    else if (k === 'piano') seqTo([[262, 392, 523, 659], [220, 330, 523, 659], [175, 262, 440, 523], [196, 294, 392, 587]][PIANO++ % 4], .55, .034, .14, p);   // four chords, one after another, as long as one rides by
    else if (k === 'gate') n(1 + Math.floor(r * 2), i => tone(1760, .06, 'square', .016, 0, i * .18, p, .4));
  },
  // into another place: the air closes round the ears; out into the open: it opens
  shutIn() { noise(.5, .3, 1500, 'bandpass', 0, undefined, .8, -1200, .6); tone(120, .5, 'sine', .14, -50, 0, undefined, .5); },
  openUp() { noise(.7, .3, 420, 'bandpass', 0, undefined, .7, 3600, .2); seq([659, 988], .3, 'triangle', .035, .09); },
  over() { seq([523, 440, 349, 262], .3, 'triangle', .07, .2); },
  best() { seq([523, 659, 784, 1047, 1319, 1568], .14, 'triangle', .05, .07); }
};

// Soundtrack: synthwave in A minor, 8 bars per section, tempo follows speed
let mPlay = false, mNext = 0, mStep = 0;
const PROG = [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]]; // Am F C G (semitones from C)
const ROOTS = [-3, -7, 0, -5];
const ARP = [0, 1, 2, 1, 2, 0, 1, 2];
const LEAD = [ // 32 eighths per pass, -99 = rest
  12, -99, 12, 14, 16, -99, 14, 12, 9, -99, 9, -99, 12, 11, 9, 7,
  7, -99, 7, 9, 12, -99, 11, 12, 14, -99, 12, 11, 7, -99, -99, -99];
const hz = n => 440 * 2 ** ((n - 9) / 12);
export function musicStart() { if (!ac) return; mPlay = true; mStep = 0; mNext = now() + .1; mg.gain.cancelScheduledValues(now()); mg.gain.setValueAtTime(musicOn ? .5 : 0, now()); }
export function musicStop() {
  if (!ac || !mPlay) return; mPlay = false; mg.gain.cancelScheduledValues(now()); mg.gain.setValueAtTime(mg.gain.value, now()); mg.gain.linearRampToValueAtTime(0, now() + .4);
  setTimeout(() => { if (!mPlay && ac) mg.gain.setValueAtTime(musicOn ? .5 : 0, now()); }, 500);
}
export function musicTick(speed, intensity, night) {
  if (!mPlay || !ac) return;
  const bpm = 118 + Math.max(0, Math.min(1, (speed - 16) / 16)) * 22, st = 60 / bpm / 2;
  if (mNext < now() - .2) mNext = now() + .05;
  while (mNext < now() + .2) {
    const i = mStep % 64, bar = Math.floor(i / 8) % 4, b = i % 8, t = mNext, sec = Math.floor(mStep / 64) % 4;
    const ch = PROG[bar];
    // kick / snare / hats
    if (b % 4 === 0) tone(140, .22, 'sine', .55, -100, t, mg);
    if (sec > 0 && b % 4 === 2 && intensity > .5) tone(140, .14, 'sine', .25, -90, t, mg);
    if (b === 2 || b === 6) { noise(.2, .28, 1800, 'bandpass', t, mg, .8, -600, .35); tone(190, .1, 'triangle', .12, -60, t, mg); }
    noise(.04, b % 2 ? .05 : .09, 8000, 'highpass', t, mg);
    if (b % 2 === 1 && intensity > .3) noise(.12, .035, 9000, 'highpass', t, mg);
    // bass: pulsing saw eighths
    const bn = ROOTS[bar] - 24;
    tone(hz(bn + (b % 2 ? 12 : 0)), st * .9, 'sawtooth', .085, 0, t, mg);
    tone(hz(bn), st * .9, 'square', .05, 0, t, mg);
    // pad on bar start
    if (b === 0) for (const n of ch) { tone(hz(n), st * 8, 'sawtooth', .022, 0, t, mg, .5); tone(hz(n) * 1.005, st * 8, 'sawtooth', .02, 0, t, mg, .5); }
    // arpeggio
    if (sec !== 0 || intensity > .6) tone(hz(ch[ARP[b]] + 12 + (night ? 0 : 12)), st * .7, 'square', .022, 0, t, mg, .45);
    // lead melody in later sections
    if (sec >= 2) { const n = LEAD[i % 32]; if (n > -50) tone(hz(n + (sec === 3 ? 12 : 0)), st * 1.6, 'sawtooth', .03, 0, t, mg, .6); }
    mNext += st; mStep++;
  }
}

export function bindSoundButtons($, L = s => s) {
  const upd = () => {
    try { localStorage.setItem('kickrani-sound', JSON.stringify({ m: musicOn, s: sfxOn })); } catch (e) { }
    $('bm').setAttribute('aria-pressed', musicOn); $('bm').textContent = L(musicOn ? '음악 켬' : '음악 끔');
    $('bs').setAttribute('aria-pressed', sfxOn); $('bs').textContent = L(sfxOn ? '효과음 켬' : '효과음 끔');
    if (ac) { mg.gain.cancelScheduledValues(now()); mg.gain.setValueAtTime(musicOn ? .5 : 0, now()); sg.gain.setValueAtTime(sfxOn ? 1 : 0, now()); }
  };
  $('bm').onclick = e => { ainit(); musicOn = !musicOn; upd(); e.currentTarget.blur(); };
  $('bs').onclick = e => { ainit(); sfxOn = !sfxOn; upd(); e.currentTarget.blur(); };
  upd();
  return () => { ainit(); musicOn = !musicOn; upd(); };
}
export function suspend(s) { if (!ac) return; s ? ac.suspend() : ac.resume(); }
