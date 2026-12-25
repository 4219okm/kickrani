// 킥라니 — engine: renderer, post-processing, world streaming, traffic, riding physics, HUD.
import * as THREE from 'three';
import { SIGNFONTS } from './signfont.js';
import { Warn, Gauge, BOX as GBOX } from './gauge.js';
import { Places } from './found.js';
import { MsgLine, NEAR } from './msgline.js'; import { lineView } from './lineview.js'; import { NearMap, AHEAD } from './nearmap.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as A from './audio.js';
import * as TX from './tex.js';
import * as CITY from './city.js';
import * as HERO from './hero.js';
import * as ACT from './actors.js';
import * as CO from './course.js';
import { isPerson, launchable, nearMissCounts } from './rules.js';
import { Goals, dayKey } from './goals.js';
import { nearTier, threaded, danger, Spring, Glide, Unwind, steerPush, steerFor, scrape, pulledOut, cutIn, warnDue, crosses, earned } from './feel.js';
import { makeFlow } from './flow.js';
import * as STREET from './street.js';
import { makeCumulus } from './cumulus.js';
import { sim, hashSeed, makeRng } from './rng.js';
import * as MS from './mission.js';
import { MISSIONS } from './missions.js';
import { makeSave } from './save.js';
import { packSamples, sampleAt, STEP as GSTEP } from './ghost.js';
import * as HO from './handoff.js';
import { createFeatures } from './mfeat.js';
import { makeBadges } from './badges.js';
import * as PG from './pangyo.js';
import * as LM from './landmark.js';
import * as LB from './lobby.js';
import * as GFX from './gfx.js';
import * as SKY from './sky.js';
import { makeSkyFx } from './skyfx.js';
import { makeSkyPhoto } from './skyphoto.js';
import { makeSkyCity, PLACES } from './skycity.js';
import { Governor } from './qual.js';
import { L, LANG, setLang, applyDom, learn } from './i18n.js';
import { Slide, Push, Corners, cornerOf, outward, cornerSteer, glance, within } from './slide.js'; import { Saddle, tuckAt } from './saddle.js'; import { Scatter, isLight } from './scatter.js'; import * as RR from './roomruns.js'; import * as RA from './roomair.js'; import { Rival, meets as rivalMeets } from './rival.js'; import { make as raceLine } from './raceline.js'; import { standable, hourAt } from './roomplan.js';
import * as TW from './tanworld.js';
import * as TC from './tancheon.js';
import * as BELL from './bell.js';
import * as SEE from './roomsight.js'; import * as TIGHT from './tightline.js'; import * as BERRY from './berry.js'; import { Flock } from './flock.js'; import { SHOW } from './roomshows.js';
import { Orders, PICK, drain, thrift, settle, low as lowAt, Falls, gentle, SIPS, CLEAN, PAY, grade, inWay, hides, atRing, meetAt, keepOff } from './orders.js';
import { createRings } from './rings.js';
import { lapAt, lapInfo, lapPts, Records, dayNumber } from './laps.js';
import { Moves, railCatch, carveLevel, FLOW as FL } from './moves.js';
import { createLines, railTop } from './lines.js';
import { thin, tinted, tintable, farMat } from './thin.js';
import * as CROWD from './crowd.js';
import * as SHADE from './shade.js';
import * as ROAD from './roads.js';
import * as EV from './events.js';
import * as SH from './share.js';
import { createCoffeeRun } from './coffeerun.js';
import * as PZ from './plaza.js';
import * as PR from './promenade.js';
import * as RM from './rooms.js'; import { ofShow } from './surprise.js'; import * as SQ from './squareplay.js';
import { cornersOf, noCars, ROOMS, wayOut, roomsTill } from './roomplan.js';
import { thing, teach } from './rooms/things.js';
import * as BR from './backrow.js';
import * as NM from './names.js';
import { WAY } from './station.js';
import * as VALLEY from './streamway.js';
import * as STREAM from './streamside.js';
import { makeWheelFx } from './wheelfx.js'; import { Cups } from './cups.js';
import { LOOKS, Locker, needText } from './looks.js';
import { wear } from './people.js';
import * as BEND from './bend.js'; import * as CARRY from './carry.js';
import * as HK from './hudkit.js'; import { AirTap } from './airtap.js';
import { ACTS, HALL, hallRow, createActs } from './acts.js';
import * as FR from './firstride.js';
import { Count, BEAT, QUICK } from './count.js';
import { picture, townMap, wayPoint, loopWay } from './places.js';
import { drawGesture } from './gesture.js';
import { AirMoves, MOVES as BODY, CH as BODY_CH, called } from './airmoves.js';
import { get as fetched, images } from './again.js';
import { trickFits, flick, KERB, kerbHold, kerbBack, kerbDrag, RAMPS, rampY, rampRise, flightTime, arcY, giveWay, airPitch, shove, shoveAt, SHOVE, FALL as FALLT, FALL_LEN, fallNew, fallStep, fallOver, fallPose, flyPose, touchdown, clearOf, guardStep, SCRAPE, scrapeHold, bedSlope, headroom, underTop, EyeLead, leanRoom, gather, GATHER } from './ride.js';
BEND.install(THREE);

GFX.patchShaders();   // haze and shadow range: before any material compiles
const $ = id => document.getElementById(id);
// the game's logic draws from the seeded stream (js/rng.js): a seed gives the same traffic. Picture-only effects draw from fx*,
// which use Math.random: they run per frame, and on the seeded stream a different frame rate would shift every spawn after them
const rnd = (a, b) => a + sim.rand() * (b - a);
const pick = a => a[Math.floor(sim.rand() * a.length)];
const fxRnd = (a, b) => a + Math.random() * (b - a);
const fxPick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const box = $('box'), hud = $('hud'), hx = hud.getContext('2d');
const MOB = matchMedia('(pointer:coarse)').matches;
applyDom();
const toggleMusic = A.bindSoundButtons($, L);
$('langBtn').textContent = LANG === 'ko' ? 'English' : '한국어'; $('langBtn').addEventListener('click', () => setLang(LANG === 'ko' ? 'en' : 'ko'));

/* ================= zones, time of day, weather ================= */
const ZONES = CO.ZONES;
const LOOP = CO.LOOP;
// where the drawn way bends and climbs (js/bend.js): the roads; the square, the footbridge, the store and the stream trail have bends of their own
// The corners are 판교's own, where the map has them (rad, left negative): from 판교역로 round to the cafe street, on to 동판교로, round the
// 테크노밸리 and back to the station, and out of the square past the pond to the offices; between them the roads sway
const TURNS = [[1320, 1760, -Math.PI], [2400, 2660, 1.25], [2780, 3090, -1.25], [3930, 4195, -Math.PI / 2], [4885, 5125, Math.PI / 2], [5265, 5485, -Math.PI / 2], [5600, 5830, -Math.PI / 2], [CO.S(-460), CO.S(-50), -Math.PI], [CO.S(440), CO.S(815), -Math.PI]];
const ROADS = new BEND.Way([[860, 1380], [3080, 3960], [5840, CO.S(-440)]], LOOP, { turns: TURNS, at0: Math.PI, turn: .3, wave: 420, grade: .04 });
// the same way with the rooms in it (js/roomplan.js): their square corners
const ROOMWAY = new BEND.Way([], LOOP, { turns: cornersOf(TURNS), at0: Math.PI }); learn(RM.EN);
// the 탄천 runs as it does on the map: its real bearing by the metre, smoothed, with a slight sway where it is straight
const TANWAY = new BEND.Way([], 6400, { head: TW.bearing, climb: d => .007 * Math.sin(d / 97) + .004 * Math.sin(d / 41 + 1) });
const bends = () => AIR.k ? null : CO.COURSE === 'pangyo' ? CO.roomsOn() ? ROOMWAY : ROADS : TANWAY;
// the list starts where the ride does (판교역 exit 1), its distances counted from there
const wayAt = z => { if (CO.COURSE !== 'pangyo') return z.at; const v = (z.at + CO.INTRO) % LOOP; return v > LOOP - 200 ? 0 : v; };
const renderRoute = () => { $('route').innerHTML = ZONES.map((z, i) => [wayAt(z), i, z]).sort((a, b) => a[0] - b[0]).map(([d, i, z]) => `<li id="z${i}"><b>${L(z.name)}</b>${(d / 1000).toFixed(1)}km</li>`).join(''); }; renderRoute();
const zoneIdx = d => { const m = ((d % LOOP) + LOOP) % LOOP; let k = 0; ZONES.forEach((z, i) => { if (m >= z.at) k = i; }); return k; };
const kindAt = d => ZONES[zoneIdx(d)].kind;

// day cycle keyed to distance: mid-morning on the square where the ride starts, night on the way back, dawn at the end of the loop.
// DAY_T: which hour (t) it is at which distance; the way back to the square and the square itself lie past 1, in the next morning
// envI scales the light of the live sky probe (1 = as the sky is). When the sun is low the street lies in shade: expo opens up,
// and hemiI and envI rise to stand in for the light that sunlit walls throw into it
// The road runs toward -z and az 0 is straight down it: the sun rises ahead on the right, passes overhead and sets ahead on
// the left, so the low sun stands in view at the end of the street (long shadows, glare, shafts through the trees).
// The sun stands ahead and to one side for most of the day (right in the morning, left from noon on), never behind: what the rider
// sees is lit from the side and from behind, with the long shadows of trees and towers lying toward the lens.
const DAY = [ // t, sunElevDeg, sunAz, sunCol, sunI, hemiI, fog, envI, expo
  [0, 13, 40, '#ffcf96', 3.4, .3, '#b9b8ba', 1.05, .84],
  [.16, 30, 56, '#fff0d6', 5.2, .3, '#a9bfda', 1, .7],
  [.34, 37, 54, '#fff6e6', 5.6, .3, '#a4bddc', 1, .7],
  [.46, 30, -40, '#ffeccc', 5.2, .3, '#a8bcd2', 1, .7],
  [.56, 16, -17, '#ffc98a', 4.4, .36, '#a9a8a6', 1.25, .76],
  [.64, 4, -13, '#ff9350', 2.8, .38, '#a87e78', 1.45, .98],
  [.70, -5, -13, '#8a6aa0', .3, .2, '#4a3a55', 1.3, 1.45],
  [.78, -20, -20, '#9fb6ff', .5, .04, '#121a2c', 1, 1.35],
  [.92, -20, 34, '#9fb6ff', .5, .04, '#121a2c', 1, 1.35],
  [.97, -3, 40, '#c08a90', .5, .4, '#7a6470', 1.6, 1.5],
  [1, 13, 40, '#ffcf96', 3.4, .3, '#b9b8ba', 1.05, .84]
];
const tmpC1 = new THREE.Color(), tmpC2 = new THREE.Color();
let skyP = null;   // the mission's fixed sky (js/sky.js), or null: the classic ride's day that turns over one lap
// morning in the square, noon by the cafe street, a long low sun over 테크노밸리, dusk on 판교로, and the night on the way back
const DAY_T = [[0, .16], [900, .2], [2400, .32], [4200, .42], [4850, .46], [5380, .505], [5690, .565], [5890, .62], [6060, .7], [6190, .78], [6470, .92], [6660, .97], [CO.S(-150), 1.02], [CO.S(0), 1.09], [CO.S(506), 1.125], [LOOP, 1.16]];
function dayT(d) {
  const m = ((d % LOOP) + LOOP) % LOOP; let i = 0; while (i < DAY_T.length - 2 && DAY_T[i + 1][0] <= m) i++;
  const a = DAY_T[i], b = DAY_T[i + 1]; return (a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0])) % 1;
}
const _hr = [0, 0];
function dayState(d) {
  if (skyP) return SKY.skyState(skyP, bends() ? bends().slow(d) * 57.2958 : SKY.headingAt(d, CO.COURSE));
  const h = CO.roomsOn() && window.__tod === undefined ? hourAt(d, LOOP, _hr) : null;   // the rooms have hours of their own
  let t = h ? h[0] % 1 : window.__tod ?? dayT(d); // __tod: dev override of the time of day
  if (AIR.k) t = lerp(t, .27, smooth(clamp((AIR.h - 40) / 620, 0, 1)));   // from the sky the town lies in full daylight; down among the buildings the ride's own hour has come
  let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= t) i++;
  const a = DAY[i], b = DAY[i + 1], f = smooth((t - a[0]) / (b[0] - a[0]));
  const col = (x, y) => tmpC1.set(x).lerp(tmpC2.set(y), f).getHex();
  return { t, el: lerp(a[1], b[1], f), az: h ? h[1] : lerp(a[2], b[2], f), sunCol: col(a[3], b[3]), sunI: lerp(a[4], b[4], f), hemiI: lerp(a[5], b[5], f), fog: col(a[6], b[6]), envI: lerp(a[7], b[7], f), expo: lerp(a[8], b[8], f) };
}
const CLK = [[0, 7.5], [.38, 12.5], [.55, 17], [.64, 19], [.70, 20.3], [.78, 23], [.92, 28.5], [.97, 30.3], [1, 31.5]];
const clockText = t => { let i = 0; while (i < CLK.length - 2 && CLK[i + 1][0] <= t) i++; const a = CLK[i], b = CLK[i + 1]; const hrs = lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])) % 24; const h = Math.floor(hrs), m = Math.floor((hrs % 1) * 60); return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };

/* ================= renderer & post ================= */
const R = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance', stencil: false });
GFX.ownAlpha(R.getContext()); R.info.autoReset = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const BASEPR = Math.min(devicePixelRatio || 1, MOB ? 1.5 : 1.75);
R.setPixelRatio(BASEPR);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(64, 16 / 9, .15, 2200);
scene.fog = new THREE.Fog(0xc9d6e2, 80, 520);
const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a4238, .55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); scene.add(sun); scene.add(sun.target);
sun.castShadow = true; sun.shadow.getFrustum().straight = 1; sun.shadow.mapSize.set(MOB ? 1024 : 2048, MOB ? 1024 : 2048); sun.shadow.radius = 3;
const SHQ = { ahead: MOB ? 85 : 130 };   // how far down the road the sun's shadows reach; the map is laid along the way (GFX.fitShadow)
const headLight = new THREE.SpotLight(0xfff1d6, 0, 55, .42, .7, 1.4); scene.add(headLight); scene.add(headLight.target);

const sky = GFX.makeSky(); sky.scale.setScalar(1800); scene.add(sky);
const SU = sky.material.uniforms; SU.mieCoefficient.value = .004; SU.mieDirectionalG.value = .82;
const sunDir = new THREE.Vector3(), SKYP = makeSkyPhoto(R, SU);
const stars = (() => {
  const g = new THREE.BufferGeometry(), p = [], c = [];
  for (let i = 0; i < 260; i++) { const a = fxRnd(0, 6.28), e = Math.asin(fxRnd(.27, 1)), r = 1500, k = Math.pow(Math.random(), 3) * .85 + .15, w = fxRnd(-.12, .12); p.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); c.push(k * (1 + w), k, k * (1 - w)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const s = new THREE.Points(g, new THREE.PointsMaterial({ map: TX.glow('255,255,255', 32, 1.6), vertexColors: true, size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  s.renderOrder = -2; s.material.defines = { NO_BEND: '' }; scene.add(s); return s;
})();
const moon = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new THREE.MeshBasicMaterial({ map: TX.moon(), color: 0xfff8e8, fog: false, transparent: true, opacity: 0, toneMapped: false }));
moon.material.defines = { NO_BEND: '' }; scene.add(moon);

// scene -> (occlusion, light shafts, bloom) -> one film pass to the screen: see gfx.js
const POST = new GFX.Post(R, MOB), bloom = POST.bloom, FX = { uniforms: POST.U };
const PROBE = new GFX.Probe(R, SU, MOB ? 128 : 256);
let viewScene = scene;   // what the frame shows: the street, or a lobby

/* ================= assets ================= */
const manager = new THREE.LoadingManager();
let loadFrac = 0;
manager.onProgress = (u, l, t) => { loadFrac = l / t; binProgress(); };
images(THREE.ImageLoader);   // a picture that does not come is asked for again (js/again.js), here and in every module
const gltfL = new GLTFLoader(manager), texL = new THREE.TextureLoader(manager), hdrL = new RGBELoader(manager);
const TL = n => { const t = texL.load('assets/tex/' + n, tt => { for (const c of tt.userData.clones) c.needsUpdate = true; }); t.userData.clones = []; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; };
const AS = {};
// the textures of the two modelled things (laid out for a glTF mesh: v runs down)
const modelTex = n => { const t = { map: TL(n + '_diff.jpg'), roughnessMap: TL(n + '_rough.jpg'), normalMap: TL(n + '_nor.jpg') }; for (const k in t) t[k].flipY = false; t.map.colorSpace = THREE.SRGBColorSpace; return t; };
const heroTex = modelTex('hero'), scooterTex = modelTex('scooter');
// a vehicle's: its roughness (green) and its metal (blue) in one map
const vehTex = n => { const t = { map: TL(n + '_diff.jpg'), ormMap: TL(n + '_orm.jpg'), normalMap: TL(n + '_nor.jpg') }; for (const k in t) t[k].flipY = false; t.map.colorSpace = THREE.SRGBColorSpace; return t; };
// on a computer the vehicles come in their detailed versions (three times the triangles, textures twice as wide);
// a phone keeps the light ones
const VEH = n => MOB ? n : n + '_hd';
// the street props made the same way (city.js setProps); each one missing is drawn up in code as before
const PROP_N = ['signal', 'streetlight', 'busstop', 'pubbike', 'bins', 'hydrant', 'bollard', 'terrace', 'robot', 'evcharger', 'cat'], PROP_ORM = new Set(['bins', 'bollard', 'terrace', 'robot', 'evcharger']);   // the steel ones keep their metal
// binary assets ship as base64 text (the host serves only text/image types); decoded and parsed in memory
// the obstacles and the water deer modelled the same way; the people modelled like the rider (people.js FOLK_SET)
const OBST_N = ['cone', 'barrier'], OBST_ORM = new Set();
// the pickups too (actors.js coffeeCup, battery, helmetItem)
const ITEM_N = ['coffee', 'battery', 'helmet'];
let binDone = 0; const BIN_N = 12 + ACT.CARS.length + PROP_N.length + OBST_N.length + ITEM_N.length + 2 + ACT.FOLK_N.length;
// the bar: what is fetched fills its first SHARE, the street and its shaders set up afterwards the rest (loadSet, 0..1): full means ready
const SHARE = .7; let loadTop = 0; const loadBar = f => { loadTop = Math.max(loadTop, f); $('lbar').style.width = (loadTop * 100).toFixed(1) + '%'; $('ltxt').textContent = L(`판교를 불러오고 있어요 ${Math.floor(loadTop * 100)}%`); };
const binProgress = () => loadBar(SHARE * (binDone + loadFrac * 9) / (BIN_N + 9)), loadSet = f => loadBar(SHARE + (1 - SHARE) * f), shown1 = () => new Promise(r => setTimeout(r));   // shown1: lets the page draw the bar
async function bin(name, late) {
  const r = await fetched('assets/bin/' + name + '.txt', { as: q => q.text() }); if (typeof r !== 'string') throw new Error(name + ' ' + r.status);
  const s = atob(r.trim()), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  if (!late) { binDone++; binProgress(); } return u.buffer;
}
// late: fetched once the game is up, outside the loading bar
const gltfBin = (name, late) => bin(name, late).then(b => gltfL.parseAsync(b, ''));
// the lobbies' furniture (tools/props lobby/*.env), fetched after the start so the start waits for none of it: a room entered
// before it is here keeps the boxes drawn in code (lobby.js). The steel ones keep their metal
const LOBBY_N = ['sofa', 'cafeset', 'espresso', 'sculpture'], LOBBY_ORM = new Set(['espresso', 'sculpture']);
const loads = [
  gltfBin('rig.glb').then(g => AS.rig = g),
  // the rider's model; if it cannot be had the rider is drawn up in code like the people on the pavement
  gltfBin('hero.glb').then(g => AS.hero = { gltf: g, ...heroTex }, e => console.warn('hero', e)),
  // the scooter's model; without it the scooter is drawn up in code
  gltfBin('scooter.glb').then(g => AS.scooter = { gltf: g, ...scooterTex }, e => console.warn('scooter', e)),
  // the taxi's and the bus's models; without them both are drawn up in code
  gltfBin(VEH('taxi') + '.glb').then(g => AS.taxi = { gltf: g, ...vehTex(VEH('taxi')), hd: !MOB }, e => console.warn('taxi', e)),
  gltfBin(VEH('bus') + '.glb').then(g => AS.bus = { gltf: g, ...vehTex(VEH('bus')), hd: !MOB }, e => console.warn('bus', e)),
  // the private cars, in plain white paint: the game paints each one (actors.js); without them they are drawn up in code
  ...ACT.CARS.map(n => gltfBin(VEH(n) + '.glb').then(g => (AS.cars = AS.cars || {})[n] = { gltf: g, ...vehTex(VEH(n)), hd: !MOB }, e => console.warn(n, e))),
  // the delivery bike's model (one version for both); without it the bike is drawn up in code
  gltfBin('delivbike.glb').then(g => AS.dbike = { gltf: g, ...modelTex('delivbike'), hd: !MOB }, e => console.warn('delivbike', e)),
  // the bins are steel: their maps are a vehicle's (roughness and metal in one)
  ...PROP_N.map(n => gltfBin(VEH(n) + '.glb').then(g => (AS.props = AS.props || {})[n] = { scene: g.scene, tex: PROP_ORM.has(n) ? vehTex(VEH(n)) : modelTex(VEH(n)) }, e => console.warn(n, e))),
  // each one missing is drawn up in code as before (actors.js)
  ...OBST_N.map(n => gltfBin(VEH(n) + '.glb').then(g => (AS.obst = AS.obst || {})[n] = { scene: g.scene, tex: OBST_ORM.has(n) ? vehTex(VEH(n)) : modelTex(VEH(n)) }, e => console.warn(n, e))),
  ...ITEM_N.map(n => gltfBin(VEH(n) + '.glb').then(g => (AS.items = AS.items || {})[n] = { scene: g.scene, tex: modelTex(VEH(n)) }, e => console.warn(n, e))),
  gltfBin(VEH('gorani') + '.glb').then(g => AS.gorani = { scene: g.scene, tex: modelTex(VEH('gorani')) }, e => console.warn('gorani', e)),
  // the little dog some walkers take out on a lead (actors.js dog); without it they walk alone
  gltfBin(VEH('dog') + '.glb').then(g => AS.dog = { scene: g.scene, tex: modelTex(VEH('dog')) }, e => console.warn('dog', e)),
  // the grass cards' sheet drawn from real grass (city.js setTufts); without it they keep the one drawn in code
  Promise.all(['tufts_diff.jpg', 'tufts_alpha.png'].map(n => texL.loadAsync('assets/tex/' + n))).then(([m, a]) => { for (const t of [m, a]) t.anisotropy = R.capabilities.getMaxAnisotropy(); AS.tufts = [m, a]; }, e => console.warn('tufts', e)),
  // the street's trees, from a scanned one (js/trees.js); without them they are drawn up in code
  Promise.all([fetched('assets/tree/zelkova.json.txt', { as: r => r.json() }), ...['leaf.jpg', 'alpha.png', 'nor.jpg', 'bark.jpg', 'twig.jpg'].map(n => texL.loadAsync('assets/tree/zelkova_' + n))]).then(a => { AS.trees = a; }, e => console.warn('trees', e)),
  ...ACT.FOLK_N.map(n => gltfBin(VEH(n) + '.glb').then(g => (AS.folk = AS.folk || {})[n] = { gltf: g, ...modelTex(VEH(n)) }, e => console.warn(n, e))),
  gltfBin('concrete_road_barrier.glb').then(g => AS.jersey = g.scene),
  ...['planter_box', 'potted_plant'].map(n => gltfBin(n + '.glb').then(g => (AS.scan = AS.scan || {})[n] = g)),
  bin('canary_wharf_1k.hdr').then(b => {
    const d = hdrL.parse(b), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
    t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; AS.hdr = t;
  })
];
const asphalt = { map: TL('clean_asphalt_diff.jpg'), normalMap: TL('clean_asphalt_nor.jpg'), roughnessMap: TL('clean_asphalt_rough.jpg') };
const pavers = { map: TL('interlocking_concrete_pavers_diff.jpg'), normalMap: TL('interlocking_concrete_pavers_nor.jpg'), roughnessMap: TL('interlocking_concrete_pavers_rough.jpg') };
const blocks = ROAD.blocks(MOB);   // the pavements' pale grey blocks
const grass = { map: TL('grass_004_diff.jpg'), normalMap: TL('grass_004_nor.jpg') };   // a mown lawn
const brick = { map: TL('brick_wall_001_diff.jpg'), normalMap: TL('brick_wall_001_nor.jpg'), roughnessMap: TL('brick_wall_001_rough.jpg') };
const front = [TL('front_day.jpg'), TL('front_night.jpg')];   // the windows of the square's towers by day and by night: the user's own pictures
const cafeTex = { grain: { map: TL('granite_tile_03_diff.jpg') }, stucco: { map: TL('white_stucco_02_diff.jpg') } };   // for the cafe street's paving and walls (js/promenade.js)
const planks = { map: TL('brown_planks_03_diff.jpg'), normalMap: TL('brown_planks_03_nor.jpg'), roughnessMap: TL('brown_planks_03_rough.jpg') };
for (const s of [asphalt, pavers, grass, brick, planks]) s.map.colorSpace = THREE.SRGBColorSpace;
for (const t of front) t.colorSpace = THREE.SRGBColorSpace;

/* ================= static ground with scrolling textures ================= */
const PLANE_N = 224, PLANE_L = 896, PLANE_Z = -PLANE_L / 2 + 40;
const scrollers = []; // {tex, perMeter}
function groundPlane(x0, x1, y, set, tileM, extra = {}) {
  const w = x1 - x0, mats = {};
  for (const k in set) { const t = set[k].clone(); if (set[k].image) t.needsUpdate = true; else set[k].userData.clones.push(t); t.repeat.set(w / tileM, PLANE_L / tileM); mats[k] = t; scrollers.push({ t, per: 1 / tileM }); }
  const m = new THREE.MeshStandardMaterial({ ...mats, ...extra });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, PLANE_L, Math.max(1, Math.round(w / 9)), PLANE_N).rotateX(-Math.PI / 2), m);
  p.position.set((x0 + x1) / 2, y, PLANE_Z); p.receiveShadow = true; scene.add(p); return p;
}
let roadMat, marksMat, bikeMat, walkMat;
function buildGround() {
  const road = groundPlane(TX.ROAD_L, TX.ROAD_L + TX.ROAD_W, 0, asphalt, 6, { color: 0x9a9a9a, normalScale: new THREE.Vector2(.8, .8) });
  roadMat = road.material; roadMat.color.setScalar(1.5);
  const grime = TX.roadGrime(); grime.repeat.set(1, PLANE_L / 24); scrollers.push({ t: grime, per: 1 / 24 });
  roadMat.aoMap = grime; roadMat.aoMapIntensity = 1;
  const mk = TX.roadMarkings(); mk.repeat.set(1, PLANE_L / TX.MARK_TILE); scrollers.push({ t: mk, per: 1 / TX.MARK_TILE });
  marksMat = new THREE.MeshStandardMaterial({ map: mk, transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(TX.ROAD_W, PLANE_L, 1, PLANE_N).rotateX(-Math.PI / 2), marksMat); mp.position.set(TX.ROAD_L + TX.ROAD_W / 2, .012, PLANE_Z); mp.receiveShadow = true; mp.renderOrder = 1; scene.add(mp);
  walkMat = groundPlane(4.62, 10.8, .16, blocks, 2.4).material;
  bikeMat = groundPlane(4.95, 6.45, .165, blocks, 2.4, { color: 0xb4513c }).material;
  GFX.uneven(roadMat, 3); GFX.uneven(walkMat, 1); GFX.uneven(bikeMat, 1);
  GFX.uneven(groundPlane(-20, -13.62, .16, blocks, 2.4).material, 1);
  STREAM.cut(GFX.uneven(groundPlane(10.8, 70, .02, grass, 6, { color: 0xdce4d2 }).material, 2));   // open where the stream's valley lies
  GFX.uneven(groundPlane(-60, -20, .02, grass, 6, { color: 0xdce4d2 }).material, 2);
  // the park's knolls wear the lawn: the same textures (their own copies, since the lawn's scroll and a knoll's stay put) and tone
  { const m = {}; for (const k in grass) { const t = grass[k].clone(); if (grass[k].image) t.needsUpdate = true; else grass[k].userData.clones.push(t); m[k] = t; }
    CITY.C.mound = GFX.uneven(new THREE.MeshStandardMaterial({ ...m, color: 0xdce4d2 }), 2); }
  for (const x of [4.6, -13.6]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.24, .18, PLANE_L, 1, 1, PLANE_N), CITY.C.concrete); c.position.set(x, .09, PLANE_Z); c.receiveShadow = true; c.castShadow = false; scene.add(c); }
  // bike lane marking on the red lane: yellow dashes down the middle, as where both directions share it
  const bl = TX.canvasTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(222,172,42,.9)'; g.fillRect(w / 2 - 3, 0, 6, h * .5); }, { repeat: 1 });
  bl.repeat.set(1, PLANE_L / 6); scrollers.push({ t: bl, per: 1 / 6 });
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, PLANE_L, 1, PLANE_N).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bl, transparent: true, depthWrite: false, roughness: .6 }));
  bp.position.set(5.7, .172, PLANE_Z); bp.receiveShadow = true; scene.add(bp);
}

/* ================= world streaming ================= */
let scenery = [], dyn = [], SKYFX = null;
const SP = -340; // spawn distance
// bake: merge all static meshes of a scenery group by material (+shadow flags) -> a handful of draw calls per object
const _bm = new THREE.Matrix4(), _bi = new THREE.Matrix4();
// one group of a geometry drawn with a material per group (a box with its own material on top), as a geometry of its own
function groupGeo(src, gr) {
  const I = src.index, A = Object.entries(src.attributes), map = new Map(), idx = [], out = A.map(() => []);
  for (let j = gr.start, e = Math.min(gr.start + gr.count, I ? I.count : A[0][1].count); j < e; j++) {
    const v = I ? I.getX(j) : j; let w = map.get(v);
    if (w === undefined) { w = map.size; map.set(v, w); A.forEach(([, a], n) => { for (let c = 0; c < a.itemSize; c++) out[n].push(a.getComponent(v, c)); }); }
    idx.push(w);
  }
  const g = new THREE.BufferGeometry(); A.forEach(([k, a], n) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[n], a.itemSize))); g.setIndex(idx); return g;
}
function bake(o, ex) {
  if (!o.isGroup || o.userData.baked) return o;
  const skip = c => { for (let p = c; p && p !== o; p = p.parent) if (ex && ex.has(p)) return true; return false; };
  o.updateMatrixWorld(true); _bi.copy(o.matrixWorld).invert();
  const buckets = new Map(), drop = [];
  o.traverse(c => {
    if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || c.userData.keep || skip(c)) return;   // keep: a model drawn as it is (one big mesh, maybe mirrored)
    // a material per group: three.js draws every group on its own (a box: six draws, shadow pass included), so each group is
    // taken apart and joins the bucket of its material
    const multi = Array.isArray(c.material), mats = multi ? c.material : [c.material];
    if (mats.some(m => m.transparent && c.renderOrder) || multi && !c.geometry.groups.length) return;
    const parts = multi ? c.geometry.groups.map(gr => [groupGeo(c.geometry, gr), c.material[gr.materialIndex]]) : [[c.geometry.clone(), c.material]];
    for (const [g, mat] of parts) {
      g.userData = {};   // clone() shares userData with the source: a cached 'shared' flag would keep this copy alive
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && mat.vertexColors)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.index) { const n = g.attributes.position.count, idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); }
      g.morphAttributes = {}; g.clearGroups();
      g.applyMatrix4(_bm.multiplyMatrices(_bi, c.matrixWorld));
      const key = mat.uuid + (c.castShadow ? 'c' : '') + (c.receiveShadow ? 'r' : '') + c.renderOrder;
      if (!buckets.has(key)) buckets.set(key, { m: c, mat, gs: [] });
      buckets.get(key).gs.push(g);
    }
    drop.push(c);
  });
  if (drop.length < 3) { for (const b of buckets.values()) for (const g of b.gs) g.dispose(); return o; }
  for (const c of drop) c.parent.remove(c);
  for (const { m, mat, gs } of buckets.values()) {
    const g = gs.length === 1 ? gs[0] : mergeGeometries(gs, false);
    if (!g) continue;
    g.userData.own = 1;   // made for this object only: freed with it
    if (gs.length > 1) for (const x of gs) x.dispose();
    const mm = new THREE.Mesh(g, mat); mm.castShadow = m.castShadow; mm.receiveShadow = m.receiveShadow; mm.renderOrder = m.renderOrder;   // (grass drawn before the road took the occlusion and the smear of speed from everything drawn after it: gfx.js holdDepth)
    if (m.customDepthMaterial) mm.customDepthMaterial = m.customDepthMaterial;
    o.add(mm);
  }
  o.userData.baked = 1; if (!ex) o.userData.own = 1;
  return o;
}
/* ---------- warming: what is set up 340 m ahead is made ready for the GPU before it comes into view ----------
   A texture is sent to the GPU the first time it is drawn, a material's shader built the first time it is drawn: on a phone each
   costs 10-300 ms, and the first few hundred metres brought ~170 textures (some 1024x1024, six in one frame) and 16 shaders, so the
   ride stuttered from the start. Now each new object's textures are queued and sent a few each frame (a 3 ms budget), and a new
   material's shader is started at once with compileAsync (built in parallel where the browser can), while the object is still far off. */
const warmTex = [], seenTex = new WeakSet(), seenMat = new WeakSet();
let warmNew = false;
const BLIND = location.hash === '#dev' && !!window.__blind;   // dev: the game runs but the street is not drawn (tests of the rules, which look at no picture)
function warm(o) {
  if (BLIND) return;
  o.traverse(c => {
    const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : null; if (!ms) return;
    for (const m of ms) {
      if (seenMat.has(m)) continue; seenMat.add(m); warmNew = true;
      for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !seenTex.has(t)) { seenTex.add(t); warmTex.push(t); } }
    }
  });
}
// shaders are built for where they will draw: the street is drawn into the post-processing target (gfx.js), not the screen,
// and the program differs between the two (colour space, tone mapping)
// COMPILING: those still being built. three asks each of their materials whether it is ready, so none may be disposed of till then
const COMPILING = new Set();
function compileFor(sc) { if (BLIND) return Promise.resolve(); const prev = R.getRenderTarget(); R.setRenderTarget(POST.sceneRT); const p = R.compileAsync(sc, cam, scene).catch(() => { }); R.setRenderTarget(prev); COMPILING.add(p); p.then(() => COMPILING.delete(p)); return p; }
// All the shaders begun so far, finished one after another while the loading bar goes from a to b. Without this the first picture waits for every one of them at a stroke, and the
// title stands there and answers nothing. A browser that builds them beside the page says when each is ready: those not ready after `most` ms are left to it
const wait = ms => new Promise(r => setTimeout(r, ms));
async function built(a, b, most = 9000) {
  const L = R.info.programs.slice(), t0 = performance.now(); let t = t0;
  for (let i = 0; i < L.length; i++) { while (!L[i].isReady() && performance.now() - t0 < most) { loadSet(lerp(a, b, i / L.length)); await wait(16); t = performance.now(); } if (!L[i].isReady()) return;
    L[i].getUniforms(); if (performance.now() - t > 30) { loadSet(lerp(a, b, i / L.length)); await shown1(); t = performance.now(); } }
}
let batchN = 0;
function warmTick() {
  if (CITY.batchLayer.children.length !== batchN) { batchN = CITY.batchLayer.children.length; warm(CITY.batchLayer); }
  if (warmNew) { warmNew = false; compileFor(scene); }
  const t0 = performance.now();
  while (warmTex.length && performance.now() - t0 < 3) { const t = warmTex.shift(); if (t.image || t.isDataTexture) R.initTexture(t); }
}
// long things get vertices along the way, so that they bend with it (a shared geometry is cut once and kept)
const _az = [0, 0, 1];
function along(o) { o.updateMatrixWorld(true); o.traverse(c => { if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || c.userData.cut) return; c.userData.cut = 1; const e = c.matrixWorld.elements, g = c.geometry; _az[0] = e[2]; _az[1] = e[6]; _az[2] = e[10];
  const k = Math.round(_az[0] * 8) + '/' + Math.round(_az[2] * 8), sh = g.userData.shared; let n = sh && g.userData.cut && g.userData.cut[k]; if (!n) { n = BEND.split(g, 16, _az); if (sh) (g.userData.cut || (g.userData.cut = {}))[k] = n; if (n !== g) { if (sh) n.userData.shared = 1; else { n.userData.own = g.userData.own; g.dispose(); } } } c.geometry = n; }); }
// a player's first ride (js/firstride.js): early(d): is d on the part of its street that is made by hand, or on its first m metres
let first = false, firstK = 0; const early = (d, m = FR.MILD) => first && d - rideFrom < m;
const onPath = (o, d, cols) => !!cols && cols.some(c => c.hx < 3 && Math.abs(o.position.x + (c.x || 0) - CO.px(d)) < c.hx + CO.phw(d) + .3);
// a room's tunnel, corner, ramp or leap is on or right ahead: no time for a lesson
const tight = d => { if (!CO.roomAt(d, 40)) return false; for (let k = 0; k <= 40; k += 2) if (CO.roomAt(d + k) && !standable(d + k)) return true; return false; };   // (every 2 m: some strips are 6 m long, and looked for every 8 m they came and went)
// what it has, set out as it comes over the horizon
function firstStep() {
  for (; first && firstK < FR.THINGS.length && rideFrom + FR.THINGS[firstK].m < dist - SP; firstK++) {
    const { k, m, u, y } = FR.THINGS[firstK], d = rideFrom + m, x = CO.px(d) + u, z = dist - d, gy = CO.py(d); if (z > 5) continue;
    if (k === 'cup') addItem('coffee', x, gy + y, z);
    else if (k === 'ramp') { const g = ACT.ramp('wide'); g.position.set(x, gy, z); addDyn({ g, t: 'ramp', v: 0, x, line: 1, r: RAMPS.wide, sl: 0, big: 1 }); }
    else if (k === 'cone') for (let i = 0; i < 3; i++) { const g = ACT.cone(); g.position.set(x + (i - 1) * .3, gy, z - i * 2.2); addDyn({ g, t: 'cone', v: 0, x: g.position.x }); }
    else if (AS.rig) { const g = ACT.person('office', 'walk'); g.position.set(x, gy, z); g.rotation.y = Math.PI; addDyn({ g, t: 'pwalk', why: 'pwalk', v: 1.3, x, off: u, face: Math.PI, path: 1 }); }
  }
}
function place(o, z, cols) { if (RM.shut(o, dist - z) || !o.userData.prom && PR.shut(o, dist - z) || early(dist - z, 700) && onPath(o, dist - z, cols || o.userData.cols)) return o; if (o.isLOD) { for (const l of o.levels) bake(l.object); o.userData.own = 1; } bake(o); if (CO.COURSE === 'pangyo') along(o); o.position.z = z; if (cols) o.userData.cols = cols; ROAD.keepOut(o, dist - z); scene.add(o); scenery.push(o); warm(o); return o; }
// static colliders (local to the object): hx/hz half extents, h = height (jumpable if low), why = crash reason
const COL = {
  tree: [{ hx: .3, hz: .3, h: 99, why: 'tree' }], lamp: [{ hx: .3, hz: .3, h: 99, why: 'pole' }],
  sign: [{ hx: .1, hz: .1, h: 99, why: 'pole' }], hydrant: [{ hx: .18, hz: .18, h: .9, why: 'hydrant' }], bollards: [{ hx: .14, hz: 3.1, h: .85, why: 'bollard' }],
  bin: [{ hx: .34, hz: .4, h: 1.0, why: 'bins' }, { hx: .34, hz: .34, h: 1, why: 'bins', z: .7 }], bench: [{ hx: .3, hz: .95, h: .95, why: 'bench' }],
  planter: [{ hx: .55, hz: 1.25, h: 1.1, why: 'planter' }], bikes: [{ hx: .35, hz: 1.55, h: 1.1, why: 'rack' }]
};
// keep street furniture off where the course crosses a sidewalk (curb cuts, bridge ramps, mall entrance)
function clearOfSets(d, r = 45) { for (let k = -r; k <= r; k += 10) { const s = CO.segAt(d + k); if (s.bridge || s.cross || s.kind === 'door') return false; } return true; }
function sideFree(s, z) { return !CO.blocked(s, dist - z); }
function dispose(o) { scene.remove(o); if (o.userData.reuse) return; if (o.userData.knoll) { const i = knolls.indexOf(o); if (i >= 0) knolls.splice(i, 1); } if (o.userData.own) o.traverse(c => { if (c.isMesh && c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); }); }
const side = { '-1': 0, '1': 0 }; let propNext = 0, lampFlip = 0, decoNext = 0, farNext = 0, treeNext = 0;
const SHOPMIX = ['cafe', 'cafe', 'cafe', 'bakery', 'bakery', 'books', 'flowers', 'store', 'ramen', 'ramen'], lastShop = { '-1': '', '1': '' };
function sceneryAt(s, z) {
  const d = dist - z, k = kindAt(d);
  if (!CO.lotFree(s, d, d + 24)) return 12;
  if (k === 'station' || k === 'tech') { // the real buildings come from the map (spawnReal); street trees and hedges fill the open lots
    if (realBusy(s, d, d + 16)) return 8;
    for (let i = 0; i < 3; i++) { const x = s * rnd(LOTX[s] + .5, LOTX[s] + 16), tr = CITY.tree(x, rnd(1.1, 1.5), undefined, Math.abs(x) > 20, false), tz = z - i * 5 - rnd(0, 2); if (!LM.free(x, dist - tz) || !BR.free(x, dist - tz)) continue; const t = place(tr, tz); t.userData.lawn = 1; t.position.y = footY(x, tz); }
    if (sim.rand() < .3 && sideFree(s, z - 8) && LM.free(s > 0 ? 11.6 : -19.6, d + 8) && LM.free(s > 0 ? 12.6 : -21.6, d + 4) && LM.free(s > 0 ? 12.6 : -21.6, d + 12)) place(CITY.hedge(s > 0 ? 11.6 : -19.6, 8), z - 8, [{ hx: .7, hz: 4, h: 1.3, why: 'planter' }]);
    return 16;
  }
  if (k === 'park') {
    for (let i = 0; i < 4; i++) {
      const tz = z - rnd(0, 12), td = dist - tz;
      let x = -(21 + (rnd(12, 34) - 12) * 1.36);   // left: on the lawn behind the pavement
      if (s > 0) { // trees around the winding park path, never on it
        const c = VALLEY.was(CO.wrap(td)); x = rnd(12, 62); let n = 0;   // the dice go by the old way's line; what stands in the valley js/streamside.js sets out
        while ((Math.abs(x - c) < 4.6 || CO.segAt(td).park && x < c && x < 13) && n++ < 8) x = rnd(12, 62);
        if (Math.abs(x - c) < 4.6) continue;
      }
      const sz = rnd(1.1, 1.7); if (s > 0 ? VALLEY.inValley(CO.wrap(td)) : i % 2) continue;   // the wood is thinned: the flats and the sky show
      const t = place(CITY.tree(x, sz, undefined, s < 0 || Math.abs(x - CO.px(td)) > 20, false), tz);
      t.userData.lawn = 1; t.position.y = footY(x, tz);
    }
    if (sim.rand() < .3) for (let i = 0; i < 4; i++) sim.rand();   // knolls stood here: their four throws are still made
    return rnd(7, 11);
  }
  if (k === 'stream') {
    if (s < 0) { place(CITY.water(-30, 26), z - 13); place(CITY.reeds(-22.5), z - 6); place(CITY.reeds(-37.5), z - 18); if (sim.rand() < .35) knollAt(-1, z - 13, 44); return 26; }
    place(CITY.tree(rnd(13, 20), 1.3), z); if (sim.rand() < .5) { const w = rnd(10, 14), dd = rnd(10, 14); place(CITY.building({ side: s, w, h: rnd(12, 22), d: dd, mat: CITY.FAC[6] }), z - 4 - dd / 2); return dd + 5; } return rnd(6, 10);
  }
  if (k === 'cafe') { // a row of shop houses, never two of a kind side by side
    let type = pick(SHOPMIX); for (let n = 0; n < 4 && type === lastShop[s]; n++) type = pick(SHOPMIX); lastShop[s] = type;
    const { g, d: dd, name, enter } = HERO.shopHouse(s, type); place(g, z - dd / 2);
    if (enter) g.userData.lobby = { side: s, d: dd, name, kind: 'cafe' };
    return dd + rnd(.4, 1.6);
  }
  return 12;
}
/* ---------- the park's rises ----------
   A knoll is low, grassed, and stands back: clear of the way (9.5 m from its middle), of both pavements, of the pond
   and of any real building behind it. Trees and verge plants where it rises stand on it. */
const knolls = [];
function groundY(x, z) { let y = 0; for (const o of knolls) { const h = CITY.knollH(o.userData.knoll, x - o.position.x, z - o.position.z); if (h > y) y = h; } return y; }
const footY = (x, z) => { const y = groundY(x, z); return y > .25 ? y - .2 : 0; };   // a trunk is set a little into a slope
// The dice are rolled as they always were (four throws), wherever the knoll ends up and even when there is no room for it.
function knollAt(s, z, inner = 27) {
  const a = rnd(55, 80), b = rnd(25, 40), c = rnd(10, 22), e = rnd(20, 30), d = dist - z, dw = CO.wrap(d), rz = 22 + (e - 20) * 1.4;
  let rx = 11 + (b - 25) * .4, near = inner;
  if (s > 0) {
    let m = 0; for (let q = -rz - 6; q <= rz + 6; q += 3) m = Math.max(m, CO.px(d + q));
    near = Math.max(26, m + 9.5);
  }
  let far = s > 0 ? 80 : 62;
  for (let q = Math.floor((dw - rz) / FQ); q <= Math.floor((dw + rz) / FQ); q++) for (const r of RB[s].get(q) || []) if (Math.abs(dw - r.d) < r.half + rz + 2) far = Math.min(far, r.near - 3);
  rx = Math.min(rx, (far - near) / 2); if (rx < 7) return;
  const kn = { rx, rz, h: rx * .26 * (.8 + (c - 10) / 40), p: [a, a * 1.7, b, c] }, o = place(CITY.knoll(kn, s * (near + rx)), z);
  knolls.push(o);
  for (const t of scenery) if (t.userData.lawn && Math.abs(t.position.z - z) < rz && Math.abs(t.position.x - o.position.x) < rx) t.position.y = footY(t.position.x, t.position.z);
  // long grass, flowers and shrubs take to a slope nobody mows (placed from where the knoll is, not by the dice)
  const r = lcg(Math.floor(dw) * 31 + (s > 0 ? 7 : 3)), F = CITY.flora(), X = o.position.x;
  const on = (lx, lz) => CITY.knollH(kn, lx, lz);
  for (let i = 0, n = MOB ? 110 : 160; i < n; i++) {
    const ang = r() * 6.283, q = .25 + r() * .7, lx = Math.cos(ang) * rx * q, lz = Math.sin(ang) * rz * q, y = on(lx, lz), v = .78 + r() * .36, t = r(), cell = r() < .1 ? 6 : r() < .16 ? 4 + Math.floor(r() * 2) : Math.floor(r() * 4), big = cell === 6 ? 1.7 : 1;
    if (y > .12) F.tuft(X + lx, y, lz, (.6 + r() * .6) * big * .8, (.34 + r() * .44) * big, cell, verdure(cell, v, t, r()), r() * 3.14, (r() - .5) * .2);
  }
  for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) { const ang = r() * 6.283, q = .2 + r() * .6, lx = Math.cos(ang) * rx * q, lz = Math.sin(ang) * rz * q, sc = .22 + r() * .24; F.shrub(X + lx, lz, sc, i % 3, on(lx, lz) - .1); }
  const g = F.done(); if (g) { g.userData.span = rz; place(g, z); }
}
function streetProps(z) {
  if (CO.inPlaza(dist - z, 26)) return;
  const k = kindAt(dist - z);
  // furniture on the right walk (between lamp and trees) and the left walk
  const r = sim.rand();
  if (k !== 'stream' || r < .3) {
    const t = pick(k === 'cafe' ? ['terrace', 'bench', 'terrace', 'bin', 'planter', 'kicks', 'bikes', 'sign', 'terrace'] : k === 'park' ? ['bench', 'bench', 'bin', 'sign'] : ['bin', 'bollards', 'planter', 'bikes', 'kicks', 'sign', 'hydrant', 'bench', 'kicks', 'charger']);
    const x = t === 'sign' || t === 'hydrant' || t === 'bollards' ? 7.5 : t === 'terrace' ? 10.35 : 10.2;
    if (sideFree(1, z - 9)) { const f = CITY.furniture(t, x, 1); place(f, z - 9, f.userData.cols || COL[t]); }   // a modelled piece brings its own colliders
    if (sim.rand() < .6 && sideFree(-1, z - 2)) { const t2 = pick(['bin', 'bench', 'planter', 'sign', 'hydrant', 'kicks']), f = CITY.furniture(t2, t2 === 'sign' || t2 === 'hydrant' ? -14.3 : -19.3, -1); place(f, z - 2, f.userData.cols || COL[t2]); }
  }
  // now and then a cat at the edge of the lawn by the park and the cafes, beyond where anyone walks
  if ((k === 'park' || k === 'cafe') && sim.rand() < .14) { const s = sim.rand() < .6 ? 1 : -1; if (sideFree(s, z - 14)) place(CITY.furniture('cat', s > 0 ? 10.75 : -19.95, s), z - 14); }
  // road surface details
  if (sim.rand() < .5) place(CITY.decal(CITY.C.manhole, pick([-3, 0, 3, -6, -9]) + rnd(-.6, .6), .9, .9), z - rnd(0, 15));
  if (sim.rand() < .35) { const d = CITY.decal(pick(CITY.C.patches), rnd(-12, 3.5), pick([1.8, 2.6, 3.4]), pick([2, 3, 4])); d.rotation.y = rnd(0, 3); place(d, z - rnd(0, 15)); }
  { const gr = CITY.decal(CITY.C.grate, 4.15, .5, .9); gr.position.y = .02; place(gr, z - 6); }
  lampFlip ^= 1;
  if (lampFlip) { if (sideFree(1, z)) place(CITY.streetLight(5.05, -1), z, COL.lamp); if (sideFree(-1, z - 15)) place(CITY.streetLight(-14.05, 1), z - 15, COL.lamp); }
  if (k !== 'stream' || sim.rand() < .4) { if (sideFree(1, z - 4) && CO.lotFree(1, dist - z + 4 - 7, dist - z + 4 + 7)) place(CITY.tree(9.3, rnd(.9, 1.1)), z - 4, COL.tree); if (sideFree(-1, z - 10)) place(CITY.tree(-18.2, rnd(.9, 1.1)), z - 10, COL.tree); }
}
const XCOL = [{ x: 5.6, z: -4, hx: .34, hz: .3, h: 99, why: 'pole' }, { x: 5.4, z: 3.2, hx: .2, hz: .2, h: 99, why: 'pole' }, { x: -14.4, z: -4, hx: .34, hz: .3, h: 99, why: 'pole' }, { x: -14.2, z: 3.2, hx: .2, hz: .2, h: 99, why: 'pole' }];
function roadDeco(z) {
  const d = dist - z, k = kindAt(d);
  if (linesOn() && LN.covers(d, 14)) { decoNext = 30; return; }   // no crossing through a guard rail
  if (k === 'park' || k === 'stream' || CO.inPlaza(d, 110) || !clearOfSets(d, 60) || CO.blocked(1, d) || CO.blocked(-1, d)) { decoNext = k === 'park' || k === 'stream' ? rnd(220, 300) : 40; return; }
  if (ROAD.noCrossing(d)) place(new THREE.Group(), z, XCOL); else { place(CITY.crossing(), z, XCOL); ROAD.note('x', d); }
  for (const x of [-3, 0, 3]) place(CITY.decal(CITY.C.diamond, x, 1.4, 3.4), z + 30);
  for (const x of [-3, 0, 3]) place(CITY.decal(CITY.C.arrow, x, 1.4, 3.4), z + 14);
  if (sim.rand() < .6 && !CO.riding(1, d - 45) && !CO.riding(1, d - 15) && !CO.riding(1, d - 75)) {
    const db = ROAD.free(d - 45, 9), zb = dist - db; ROAD.note('b', db);
    for (let i = scenery.length - 1; i >= 0; i--) { const o = scenery[i]; if (o.userData.cols && o.position.x > 4.8 && o.position.x < 9.9 && Math.abs(o.position.z - zb) < 5.5) { dispose(o); scenery.splice(i, 1); } }
    place(CITY.busStop(), zb); place(ROAD.bay(), zb); spawnWaiting(zb);
  }
  if (sim.rand() < .55) spawnCrosser(z);
  decoNext = rnd(200, 280);
}
// set pieces along the course (bridge, department store, park path, crossing), spawned as they come into range
const PIECES = []; let MALL_G = null;   // the department store of the loop without rooms (js/rooms/mall.js stands there else): built for the first ride that has it, placed again each lap
const hall = () => MALL_G || (MALL_G = CO.mallPiece(), MALL_G.g.userData.reuse = 1, warm(MALL_G.g), compileFor(MALL_G.g), MALL_G);
{
  PIECES.push({ d: CO.SEGS.find(s => s.bridge).d0 - 2, make: CO.bridge });
  PIECES.push({ d: CO.MALL.b0 - 24, plain: 1, make: hall });
  STREAM.init({ mob: MOB, uneven: GFX.uneven, tex: { lawn: TL('grass_004_diff.jpg'), lawnN: TL('grass_004_nor.jpg'), pebble: TL('ganges_river_pebbles_diff.jpg'), rock: TL('mossy_rock_diff.jpg') } }); PIECES.push(...STREAM.pieces());   // 운중천 산책로
  PIECES.push({ d: 130, make: () => ({ g: CITY.station(), d0: 130 }) });   // a 판교역 exit on the west sidewalk
  const cr = CO.SEGS.find(s => s.cross), dc = cr.d0 + 34; PIECES.push({ d: dc, make: () => ({ g: CITY.crossing(), d0: dc, cols: XCOL }) });
  PIECES.push({ d: CO.CAFE_AT - 6, make: () => { const { g, d } = HERO.cafeHouse(1, '카페'); g.userData.lobby = { side: 1, d, name: '카페', kind: 'cafe' }; return { g, d0: CO.CAFE_AT }; } });
  PIECES.push(...PZ.init({ mob: MOB, tex: { asphalt, grass, planks, pavers }, uneven: GFX.uneven }));   // the square, the pond park and the offices the ride starts among
  PIECES.push(...ROAD.pieces());   // the junctions, the blue signs
  PIECES.push(...PR.init({ mob: MOB }), ...RM.init({ mob: MOB }), ...SQ.pieces());   // the cafe street, the rooms of the free ride
  STREET.init(MOB);
  PIECES.sort((a, b) => a.d - b.d);
}
let pieceK = 0, pieceLoop = 0;
function spawnPieces(back = 0) {
  for (let n = 0; n < 60; n++) {
    const p = PIECES[pieceK], abs = p.d + pieceLoop * LOOP;
    if (abs > dist - SP + 40) break;
    if (CO.roomsOn() ? p.plain : p.room) { if (++pieceK >= PIECES.length) { pieceK = 0; pieceLoop++; } continue; }
    const o = p.make(); const g = o.g;
    if (abs + (g.userData.span || 0) + 30 >= dist - back) {
      if (!g.userData.baked) { const keep = new Set(g.userData.keep || []); bake(g, keep.size ? keep : null); g.userData.own = 1; if (g.userData.reuse) g.userData.baked = 1; }
      const z = -(o.d0 + pieceLoop * LOOP - dist); place(g, z, o.cols);
      if (o.extra) for (const [t, dz] of o.extra) place(t, z + dz);
      if (o.who) spawnSquare(o);
    }
    if (++pieceK >= PIECES.length) { pieceK = 0; pieceLoop++; }
  }
}
/* ---------- the real buildings of Pangyo (js/pangyo.js, made from OpenStreetMap by tools/map/build.py) ----------
   Each one stands at its real distance along the loop, at its real setback and angle; only the road width is the game's.
   half = how far it reaches along the course from its centre, near = its game distance from the road centre. */
const LOTX = { '1': 13, '-1': 22 };
// The way back to the square runs down the same 판교역로 as the loop's first stretch, past the same buildings (keep: they stay for a
// look back from the square, where the ride starts)
const REAL = [...PG.BUILDINGS, ...PG.BUILDINGS.filter(b => b[0] < 430).map(b => Object.assign([b[0] + PG.LEN, ...b.slice(1)], { keep: 640 }))].map((b, i) => {
  const [d, x, rot, h, t] = b, side = x > 0 ? 1 : -1;
  let half, near;
  if (b.length === 7) { const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); half = b[6] / 2 * c + b[5] / 2 * sn; near = Math.abs(x) - (b[5] / 2 * c + b[6] / 2 * sn); }
  else { const p = b[5]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); } half = Math.max(-z0, z1); near = side > 0 ? x + x0 : -(x + x1); }
  return { i: i % PG.BUILDINGS.length, d, x, rot, h, t, side, half, near, b, keep: b.keep || 0 };
}).filter(r => {   // set pieces and the procedural shop rows own the front lots there
  if (!CO.lotFree(r.side, r.d - r.half, r.d + r.half)) return false;
  const k = kindAt(r.d);
  if (k === 'cafe' && r.near < LOTX[r.side] + 25) return false;
  if (k === 'park' && r.near < LOTX[r.side] + 30) return false;
  return true;
}).sort((a, b) => (a.d - a.half) - (b.d - b.half));
PIECES.push(...BR.init({ mob: MOB, real: REAL.filter(r => !ROAD.hits(r)) })); PIECES.sort((a, b) => a.d - b.d); ROAD.lots(BR.cars());   // the back row, where the map knows no building near the road
// which 20 m stretches of each side already have a real building near the street (trees fill the rest)
const BUSY = { '1': new Set(), '-1': new Set() };
for (const r of REAL) if (r.near < LOTX[r.side] + 14) for (let q = Math.floor((r.d - r.half) / 20); q <= Math.floor((r.d + r.half) / 20); q++) BUSY[r.side].add(q);
const realBusy = (side, d0, d1) => { for (let q = Math.floor(CO.wrap(d0) / 20), e = q + Math.ceil((d1 - d0) / 20); q <= e; q++) if (BUSY[side].has(q % Math.ceil(LOOP / 20))) return true; return false; };
const hsh = i => ((i * 2654435761) >>> 0) / 4294967296;
function makeReal(r, lp) {
  if (ROAD.hits(r) || RM.near(r.d - r.half, r.d + r.half)) return;
  const b = r.b;
  const back = PR.back(r); if (back === null) return;
  const g = STREET.make(r, r.near < LOTX[r.side] + 24); g.position.x = r.x;
  if (b.length === 7) {
    const front = r.near < LOTX[r.side] + 4 && r.rot === 0, lbl = front && r.t === 'o' && hsh(r.i + 7) < .55 ? NM.of(r.i) : null;
    g.rotation.y = r.rot;
    if (lbl) { const w = Math.min(Math.round(b[6] * 1.2) / 2, 9), m = CITY.labelMesh(lbl, w, w / 6, '#1d232e', '#ffffff', null, true); m.position.set(-r.side * (b[5] / 2 + .62), 5.4, 0); m.rotation.y = -r.side * Math.PI / 2; g.add(m); }   // over the way in
    if (front && (r.t === 'o' || r.t === 'r')) g.userData.lobby = { side: r.side, d: b[6], name: NM.of(r.i), kind: 'office' };
  }
  if (r.t === 'o' && (r.near < LOTX[r.side] + 24 || r.h > 40) && hsh(r.i + 21) < .8) { const q = r.rot || 0, c = Math.cos(q), n = Math.sin(q); NM.put(g, b.length === 7 ? [-b[5] / 2, -b[6] / 2, b[5] / 2, -b[6] / 2, b[5] / 2, b[6] / 2, -b[5] / 2, b[6] / 2] : b[5], r.h, NM.of(r.i), { road: [-r.side * c, -r.side * n], rider: [-n, c], mob: MOB }); }   // its number, high on the wall (js/names.js)
  g.userData.span = r.half + r.keep; g.userData.real = r.i;
  place(g, -(r.d + lp * LOOP - dist) + back);
}
NM.count(REAL.filter(r => r.t === 'o' && r.d < PG.LEN)); let realK = 0, realLoop = 0;
// ---- verge plants: long grass, weeds in flower, shrubs, leaves on the pavement. Looks only (nothing here can be hit).
// Every plant's place comes from where its stretch is, not from the game's dice: the same stretch always grows the
// same plants, and gameplay randomness is untouched.
const FSP = -170, FQ = 16; let floraQ = 0;
const RB = { '1': new Map(), '-1': new Map() };   // real buildings by 16 m stretch of their side
for (const r of REAL) for (let q = Math.floor((r.d - r.half) / FQ); q <= Math.floor((r.d + r.half) / FQ); q++) { const m = RB[r.side]; m.has(q) ? m.get(q).push(r) : m.set(q, [r]); }
for (const r of [...LM.lots(), ...BR.hard()]) for (let q = Math.floor((r.d - r.half) / FQ); q <= Math.floor((r.d + r.half) / FQ); q++) { const m = RB[r.side]; m.has(q) ? m.get(q).push(r) : m.set(q, [r]); }   // the forecourts and shops at the towers' feet are no lawn either
const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
// the scanned blades are olive, nearly straw in full sun: grass of a watered lawn in June is green, what goes to seed is paler. Flowers and broad leaves keep their own colours
const verdure = (cell, v, t, b) => cell < 4 ? [v * (.4 + t * .12), v * .9, v * (.28 + b * .1)] : cell === 6 ? [v * (.62 + t * .12), v * .98, v * (.42 + b * .1)] : [v * (.92 + t * .16), v, v * (.8 + b * .2)];
function floraAt(q) {
  const d0 = q * FQ, dw = CO.wrap(d0), qw = Math.floor(dw / FQ), k = kindAt(d0 + FQ / 2); if (RM.near(d0, d0 + FQ)) return;
  for (const s of [-1, 1]) {
    if (PR.near(d0 + FQ / 2, FQ / 2) || !CO.lotFree(s, d0, d0 + FQ) || !clearOfSets(d0 + FQ / 2, 20) || CO.blocked(s, d0) || CO.blocked(s, d0 + FQ) || k === 'stream' && s < 0 || s > 0 && VALLEY.inValley(dw + FQ / 2, FQ / 2)) continue;
    const r = lcg((qw * 2 + (s > 0 ? 1 : 0)) * 7919 + 101), F = ROAD.tidy(CITY.flora(), d0); r(); r();
    const edge = s > 0 ? 10.8 : 20, reach = k === 'cafe' ? 1.7 : 17, real = RB[s].get(qw) || [];
    // is this spot open ground? (ax: how far out from x = 0, dz: metres into the stretch)
    const open = (ax, dz) => {
      if (ax > edge + reach || dz < 0 || dz > FQ) return false;
      for (const b of real) if (Math.abs(dw + dz - b.d) < b.half + .4 && ax > b.near - .5) return false;
      return !(k === 'park' && s > 0 && Math.abs(ax - CO.px(d0 + dz)) < 4.2);
    };
    const gy = (ax, dz) => knolls.length ? groundY(s * ax, dist - d0 - dz) : 0;   // on a knoll, plants stand on it
    const put = (ax, dz, w, h, cell, y = .02) => { const v = .72 + r() * .4, t = r(), b = r(), rot = r() * 3.14, lean = (r() - .5) * .16; if (open(ax, dz)) F.tuft(s * ax, y + gy(ax, dz), -dz, w, h, cell, verdure(cell, v, t, b), rot, lean); };
    // (a computer grows the verge thicker: its cards cost little, and the grass on them is real blades, fine but thin)
    for (let i = 0, n = MOB ? 13 : 18; i < n; i++) put(edge + .08 + r() * r() * .9, r() * FQ, .34 + r() * .3, .2 + r() * .3, r() < .25 ? 7 : Math.floor(r() * 4));   // weeds along the edge of the pavement
    for (let i = 0, n = MOB ? 44 : 72; i < n; i++) put(edge + .3 + Math.pow(r(), 1.7) * reach, r() * FQ, .4 + r() * .42, .15 + r() * .27, Math.floor(r() * 4));       // grass gone long, thinning away from the street
    for (let p = 0; p < 2; p++) {   // patches in flower
      const cx = edge + .8 + r() * Math.min(reach, 9), cz = r() * FQ, cell = r() < .6 ? 4 : 5, n = 5 + Math.floor(r() * 6), on = r() < .7;
      for (let i = 0; i < n; i++) { const ax = cx + (r() - .5) * 2.4, dz = cz + (r() - .5) * 2.4, w = .5 + r() * .3, h = .42 + r() * .3; if (on) put(ax, dz, w, h, cell); }
    }
    if (r() < .4) { const cx = edge + 1.5 + r() * Math.min(reach, 8), cz = r() * FQ, n = 6 + Math.floor(r() * 7); for (let i = 0; i < n; i++) put(cx + (r() - .5) * 1.8, cz + (r() - .5) * 1.8, .6 + r() * .4, .7 + r() * .5, 6); }   // a stand of tall grass going to seed
    if (reach > 4 && r() < .4) {   // shrubs
      const n = 1 + Math.floor(r() * 3), cx = edge + 2 + r() * 9, cz = r() * FQ;
      for (let i = 0; i < n; i++) { const ax = cx + (r() - .5) * 2.6, dz = cz + (r() - .5) * 2.6, sc = .2 + r() * .2; if (open(ax - 1, dz) && open(ax + 1, dz)) F.shrub(s * ax, -dz, sc, i % 3, gy(ax, dz)); }
    }
    for (const b of real) {   // planting along the front of a building that stands square to the street; its middle, where the door is, stays clear
      if (b.b.length !== 7 || b.rot !== 0 || b.near < edge + 1.2 || b.near > edge + 17) continue;
      for (let dz = .6 + r(); dz < FQ; dz += 1.3 + r() * 1.2) { const off = Math.abs(dw + dz - b.d), sc = .2 + r() * .13, kk = Math.floor(r() * 3), skip = r() < .3; if (off < b.half - .6 && off > 3.2 && !skip) F.shrub(s * (b.near - .75), -dz, sc, kk); }
    }
    if (r() < .35) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) F.tuft(s > 0 ? 4.47 : -13.47, .01, -r() * FQ, .26 + r() * .16, .14 + r() * .16, r() < .4 ? 7 : Math.floor(r() * 4), [.52, .78, .4], r() * 3.14, 0);   // in the gutter
    if (r() < .3) for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) F.tuft(s * (edge - .12 - r() * .3), .16, -r() * FQ, .26 + r() * .16, .14 + r() * .18, Math.floor(r() * 4), [.46, .8, .36], r() * 3.14, 0);   // in the cracks at the back of the pavement
    if (r() < .3) F.litter(s > 0 ? 7 + r() * 3.4 : -14.2 - r() * 5.2, .172, -r() * FQ, 2.2 + r() * 1.6, r() * 3.14);   // leaves blown into a drift
    const g = F.done(); if (g) place(g, dist - d0);
  }
}
function spawnReal(back = 0) {
  for (let n = 0; n < 60; n++) {
    const r = REAL[realK], a = realLoop * LOOP;
    if (r.d - r.half + a > dist - SP) break;
    if (r.d + r.half + r.keep + a >= dist - back) makeReal(r, realLoop);
    if (++realK >= REAL.length) { realK = 0; realLoop++; }
  }
}
// the people about the square and the cars waiting at its crossings (js/plaza.js: s, x, who stands and who walks)
function spawnSquare(o) {
  for (const w of o.who) {
    const z = -(CO.S(w.s) + pieceLoop * LOOP - dist); if (!AS.rig || z < SP - 60 || z > 40) continue;
    const g = ACT.person(w.r < .55 ? 'office' : 'any', w.walk ? 'walk' : 'idle'); g.position.set(w.x, w.y ?? CO.SLAB, z); g.rotation.y = w.walk ? (w.dir > 0 ? 0 : Math.PI) : w.turn ?? w.r * 6.28;
    addDyn({ g, t: w.walk ? 'walker' : 'decor', v: w.walk ? -w.dir * (1.2 + w.r * .4) : 0, x: w.x });
  }
  for (const c of o.cars) { const g = ACT.car({}); g.rotation.y = c.yaw; g.position.set(c.x, CO.SLAB - .03, -(CO.S(c.s) + pieceLoop * LOOP - dist)); addDyn({ g, t: 'decor', v: 0, x: c.x }); }
}
function fillScenery(dz) {
  if (TW.active()) { TW.fill(dz); return; }
  for (const s of [-1, 1]) { side[s] -= dz; while (side[s] <= 0) side[s] += sceneryAt(s, SP + side[s]); }
  propNext -= dz; while (propNext <= 0) { streetProps(SP + propNext); propNext += 17; }
  decoNext -= dz; if (decoNext <= 0) roadDeco(SP);
  spawnPieces(); spawnReal(); if (linesOn()) LN.step();
  while (floraQ * FQ < dist - FSP) floraAt(floraQ++);
  ROAD.step(dist, dyn, place);
  const dd = dist - SP, sg = CO.segAt(dd);
  { const k = kindAt(dd); const dens = k === 'cafe' ? .09 : k === 'station' || k === 'tech' ? .06 : k === 'park' ? .04 : .015; if (sim.rand() < dz * dens) spawnWalker(SP + rnd(0, 20)); }
  // shoppers browsing along the shopfronts inside the department store
  if (sg.indoor && sim.rand() < dz * .12) spawnShopper(SP + rnd(0, 10));
}
function seedWorld() {
  for (const o of scenery) dispose(o); for (const o of dyn) dropDyn(o); SCAT?.clear(); scenery = []; dyn = []; lampFlip = 0; lastShop[-1] = lastShop[1] = ''; ROAD.reset(dist);
  if (TW.active()) { TW.seed(); return; }   // zone 2: the 탄천 trail (tanworld.js)
  for (const s of [-1, 1]) { let p = SP; while (p < 30) p += sceneryAt(s, p); side[s] = 0; }
  for (let p = SP; p < 30; p += 17) streetProps(p); propNext = 0;
  pieceLoop = Math.floor((dist - 1000) / LOOP); pieceK = 0;
  while (PIECES[pieceK].d + pieceLoop * LOOP < dist - 1000) { if (++pieceK >= PIECES.length) { pieceK = 0; pieceLoop++; } }
  spawnPieces(400); if (LN) { LN.reset(dist); if (linesOn()) LN.step(); }
  realLoop = Math.floor((dist - 1100) / LOOP); realK = 0;
  while (REAL[realK].d + REAL[realK].half + REAL[realK].keep + realLoop * LOOP < dist - 120) { if (++realK >= REAL.length) { realK = 0; realLoop++; } }
  spawnReal(120);
  floraQ = Math.floor((dist - 40) / FQ); while (floraQ * FQ < dist - FSP) floraAt(floraQ++);
  if (CO.wrap(dist) < 60) { // the start: just over the 운중천 bridge on 판교역로, heading for the station
    place(CITY.busStop(), -8); place(ROAD.bay(), -8); ROAD.note('b', dist + 8); spawnWaiting(-8);
    place(ROAD.sign('판교역', '분당', '서울', 57), -95, [{ x: 5.4, hx: .25, hz: .25, h: 99, why: 'pole' }]);
  }
  decoNext = 230;
  for (let z = -900; z < 0; z += rnd(25, 60));   // towers stood here once (now js/skycity.js): the dice are still thrown, so the traffic of every seed, which the medals were set by, stays what it was
  for (let i = 0; i < 6; i++) { spawnTraffic(true, -i * 45 - (CO.wrap(dist) < 60 ? 90 : 30)); }
  for (let i = 0; i < 16; i++) spawnWalker(-i * 18 - 6);
  ROAD.step(dist, dyn, place);
}

/* ================= dynamic actors ================= */
// type: car | bus | taxi | bike | gorani | ped | cone | fence | jersey | ramp | item | walker | oncoming | waiting
// ---- TEMP(dev): auto-drive. Toggle with T or the 자동 button. Remove this block, the autoDrive() line in step() and #autoBtn before release.
// How it steers: the next 3 seconds are laid out as a grid (time step x sideways position measured from the centre of the course).
// Every obstacle is marked where it will be at the moment the rider reaches it, and the cheapest sideways route through the rest is taken.
let auto = false, autoOverT = 0, autoX = null, autoId = 0, autoN = 0;
function setAuto(v) { auto = v; const b = $('autoBtn'); if (b) { b.setAttribute('aria-pressed', v); b.textContent = L(v ? '자동 켬' : '자동 끔'); } }
const AD = { DT: .075, K: 40, CELL: .115, S: new Float32Array(41), V: new Float32Array(41), CX: new Float32Array(41), HWK: new Float32Array(41), GY: new Float32Array(41), Y: new Float32Array(41), U: new Float32Array(41),
  R: new Uint8Array(41), C: new Float32Array(41 * 128), G: new Float32Array(41 * 128), NX: new Uint8Array(41 * 128), J: [] };
const jumpY = t => t <= 0 || t >= .76 ? 0 : 7.6 * t - 10 * t * t;   // height above the ground t seconds after a jump
function autoDrive(cx, hw, vLat, dt) {
  const { DT, K, CELL, S, V, CX, HWK, GY, Y, U, R, C, G, NX, J } = AD, rooms = !!CO.roomAt(dist); autoN++;
  // 1. the rider's own next 3 s: distance covered, speed (boost ending, slow sections), where the course centre and edges will be, height while in the air,
  //    and how many sideways cells per time step the scooter can really hold there (narrow sections steer slower, so does rain)
  const rq = RD.ramp, grav = rq ? rq.r.G : GRAV(), t0 = rq ? -rq.z / Math.max(3, speed) : 0, y0 = rq ? rq.r.h : P.y, v0 = rq ? rq.r.up : P.vy, fly = P.air || !!rq, landT = fly ? t0 + (v0 + Math.sqrt(v0 * v0 + 2 * grav * Math.max(0, y0))) / grav : 0;   // in the air, or about to be: up a ramp
  let v = speed, s = 0, W = hw;
  for (let k = 0; k <= K; k++) {
    const t = k * DT, d = dist + s;
    S[k] = s; V[k] = v; CX[k] = CO.px(d); HWK[k] = CO.phw(d); GY[k] = CO.py(d); Y[k] = !fly ? 0 : t < t0 ? rq.y : Math.max(0, y0 + v0 * (t - t0) - grav / 2 * (t - t0) * (t - t0) + (rooms ? P.gy - GY[k] : 0));
    W = Math.max(W, HWK[k]); R[k] = Math.max(1, Math.floor(clamp(2.2 + HWK[k] * .9, 3.6, 5.8) * (wet > .5 ? .7 : .85) * DT / CELL + .05));
    const tg = cruise(d, v) + (boost > t ? 14 : 0); v += (tg - v) * Math.min(1, DT * (tg > v ? 1.6 : tg === cornerPace(d) ? 5 : .9)); s += v * DT;
  }
  const land = landT;
  const half = Math.min(63, Math.ceil(W / CELL)), M = 2 * half + 1;
  const safe = boost - .3, free = RD.prot > 0 ? 0 : P.inv - .1, nose = wet > .5 ? 5 : 3;   // until then: boost smashes through / still untouchable; time steps of early clearance
  const tEmpty = batt / (drain(RS.m, tut.rides) * Math.max(speed, 10));   // seconds of battery left: a pick-up further away than that will never be reached
  // 2. what it costs to be in each cell: off the course, in or next to an obstacle, minus what a pick-up is worth
  for (let k = 0; k <= K; k++) { const lim = HWK[k] - .14, row = k * M; for (let i = 0; i < M; i++) { const a = Math.abs((i - half) * CELL); C[row + i] = a > lim ? 3000 : a > lim - .4 ? (a - lim + .4) * 1.5 : 0; } }
  // cells lo..hi (metres from the course centre) at time step k: add the cost; up to 1 m either side: a little, so it keeps its distance when it can,
  // and a lot in the last 35 cm, so a gap it barely fits through is only taken when there is nothing better
  const mark = (k, lo, hi, add, prox) => {
    const row = k * M, a = Math.ceil(lo / CELL + half), b = Math.floor(hi / CELL + half), np = prox ? Math.ceil(1 / CELL) : 0;
    for (let i = Math.max(0, a - np); i <= Math.min(M - 1, b + np); i++) {
      if (i >= a && i <= b) { C[row + i] += add; continue; }
      const u = (i - half) * CELL, g = i < a ? lo - u : u - hi, n = 1 - g / .35;
      if (g < 1) C[row + i] += prox * (1 - g) + (n > 0 ? 12 * n * n : 0);
    }
  };
  J.length = 0;
  if (run && hand && !hand.judged) { // a mission's ring: right through the middle of it
    const z0 = hand.ring.position.z, hv = hand.v || 0; let kb = 0, zb = 1e9; for (let k = 0; k <= K; k++) { const z = Math.abs(z0 + S[k] - hv * k * DT); if (z < zb) { zb = z; kb = k; } }
    if (zb < 2 + V[kb] * DT) mark(kb, hand.x - CX[kb] - .15, hand.x - CX[kb] + .15, -40, 0);
  }
  if (run) MFX.auto(mark, S, K, DT, CX, hand);   // golden cups; on zone 1's later missions, the lane leading to the ring
  // one obstacle. z0: where it is now along the course (negative = ahead), vz: its own speed, hz/hx: half length/width,
  // xAt: its sideways world position (a number, or a function of the time from now); off: given instead when it walks along the course at that offset;
  // y0/h: bottom and height, rel: the height is measured from the rider's ground, ground: only solid at street level (trees, poles, benches)
  const put = (ref, kind, z0, vz, hz, hx, xAt, off, y0, h, rel, ground) => {
    const zc = hz + .75 + Math.abs(z0) * .02, hxh = hx + .34;   // contact length and width, with a margin (longer the further away it still is)
    let k0 = -1, k1 = -1, kz = z0 >= 0 ? -z0 / Math.max(1, speed - vz) / DT : K + 1, zp = z0;
    for (let k = 0; k <= K; k++) {
      const z = z0 + S[k] - vz * k * DT; if (k && zp < 0 && z >= 0) kz = k - 1 - zp / (z - zp); zp = z;
      if (Math.abs(z) <= zc + Math.abs(V[k] - vz) * DT * .5) { if (k0 < 0) k0 = k; k1 = k; }
    }
    if (k0 < 0) return;
    // can it be jumped? the jump has to carry the rider over its whole length
    const km = clamp(Math.round(kz), 0, K), top = rel ? h : y0 + h - GY[km], kj = P.air ? 0 : clamp(Math.round(kz - .38 / DT), 0, km), climb = rooms ? Math.max(0, GY[km] - GY[kj] - (P.air ? 0 : clamp(kj ? (GY[kj] - GY[kj - 1]) / DT : RD.gv || 0, -3, 6)) * (km - kj) * DT) : 0, need = top + .12 + climb, tMid = kz * DT, half2 = (hz + .75) / Math.max(1, V[km] - vz), tIn = tMid - half2, tOut = tMid + half2;
    // 1: one jump. 2: already in the air, jump again. 3: two jumps from the ground, the second at the top of the first (clears cars and people)
    let jmp = 0, tj = 0;
    if (!P.walk && top <= 2.05) {
      if (top <= 1.22) { tj = Math.max(0, tMid - .38, land); if (jumpY(tIn - tj) >= need && jumpY(tOut - tj) >= need) jmp = 1; }
      if (!jmp && P.air && P.jumps < 2) { tj = Math.max(0, tMid - .34); const ya = P.y + P.vy * tj - grav / 2 * tj * tj, y2 = t => t < 0 ? 0 : ya + 6.8 * t - 10 * t * t; if (tj < land && y2(tIn - tj) >= need && y2(tOut - tj) >= need) jmp = 2; }
      if (!jmp && !P.air && !rq) { tj = Math.max(0, tMid - .72); const y3 = t => t < .38 ? jumpY(t) : 1.444 + 6.8 * (t - .38) - 10 * (t - .38) * (t - .38); if (y3(tIn - tj) >= need && y3(tOut - tj) >= need) jmp = 3; }
    }
    const jc = jmp === 1 ? 6 : 40;   // a plain hop is cheap; a double jump is a last resort
    const rows = []; let cls = 0, dbg = 0, kf = -1, lf = 0, hf = 0;
    for (let k = k0; k <= k1; k++) {
      const t = k * DT; if (t < free) continue;
      if (ground && !(Math.abs(GY[k] - .16) < .5 || GY[k] < .1)) continue;
      const tp = rel ? h : y0 + h - GY[k], bt = rel ? (ground ? -99 : 0) : y0 - GY[k];
      if (Y[k] >= tp + .06 || Y[k] + 1.7 <= bt) continue;
      // sideways position (from the course centre) over the part of this time step in which it is really alongside:
      // on the slanted stretches (bridge deck, crossing, doors) the course centre moves sideways fast, so the moment matters
      const z = z0 + S[k] - vz * t, r = V[k] - vz, d0 = r > .5 ? clamp((-zc - z) / r, -DT / 2, DT / 2) : -DT / 2, d1 = r > .5 ? clamp((zc - z) / r, -DT / 2, DT / 2) : DT / 2;
      const at = d => (off === null ? (typeof xAt === 'function' ? xAt(t + d) : xAt) : CO.px(dist - z0 + vz * (t + d)) + off) - CO.px(dist + S[k] + V[k] * d);
      const ua = at(d0), ub = at(d1), lo = Math.min(ua, ub) - hxh, hi = Math.max(ua, ub) + hxh;
      if (!cls) dbg = (ua + ub) / 2; cls = t < (launchable(kind) && kind !== 'water' ? safe : -1) ? 1 : jmp ? 2 : 3;   // boost carries it through things, never through people
      mark(k, lo, hi, cls === 1 ? 25 : cls === 2 ? jc : 1000 - 5 * k, cls === 1 ? 0 : 2); if (cls === 2) rows.push(k, lo, hi);
      if (cls !== 1 && kf < 0) { kf = k; lf = lo; hf = hi; }
    }
    // be out of its way a moment before it arrives, not at the last instant (steering takes time to bite, longer in the rain).
    // These rows only cost; the jump itself is decided by the rows in which it is really alongside, so cutting across in front of it is not a jump
    for (let n = 1; n <= nose && kf - n >= 0; n++) if ((kf - n) * DT >= free) mark(kf - n, lf, hf, cls === 2 ? jc : 60, 0);
    if (rows.length) J.push({ tj, air: jmp === 2, rows });
    if (autoX && cls) autoX.o.push([ref._id || (ref._id = ++autoId), kind, k0, k1, +dbg.toFixed(2), +hx.toFixed(2), cls, +kz.toFixed(1)]);
  };
  for (const o of dyn) {
    if (o.t === 'ramp' && o.r) for (let k = 1; k <= K; k++) { const u = o.g.position.z + S[k] + o.r.len; if (u > 1 && u < o.r.len + .5 && Y[k] < 1) mark(k, o.x - CX[k] - o.r.hit - .2, o.x - CX[k] + o.r.hit + .2, 10, 0); }   // its sides are solid: round it, or up it from the front
    if (o.dead || o.hid || o.t === 'decor' || o.t === 'ramp') continue;
    const g = o.g, z0 = g.position.z; if (z0 > 14 || z0 < -(S[K] + 70)) continue;
    if (o.t === 'item') { // worth steering to: coffee a little, a battery more the emptier the scooter is
      if (o.got) continue;
      let kb = 0, zb = 1e9; for (let k = 0; k <= K; k++) { const z = Math.abs(z0 + S[k]); if (z < zb) { zb = z; kb = k; } }
      if (zb > 1.1 + V[kb] * DT * .5 || Math.abs(o.y0 - (GY[kb] + Y[kb] + 1)) > 1.05 || kb * DT > tEmpty) continue;
      let worth = o.kind === 'batt' ? 4 + Math.max(0, 75 - batt) * .5 + Math.max(0, 30 - batt) * 2 : o.kind === 'helmet' ? (P.shield ? 0 : 8) : o.kind === 'gold' ? 9 : o.kind === 'berry' ? 0 : .6;
      // the only battery that what is left in the scooter can still reach: missing it may end the run, so it is worth squeezing for (never worth a hit)
      if (o.kind === 'batt' && batt < 40 && !dyn.some(q => q !== o && q.t === 'item' && q.kind === 'batt' && !q.got && q.g.position.z < z0 - 1 && -q.g.position.z < speed * tEmpty * .8)) worth = Math.max(worth, 10 * (40 - batt));
      mark(kb, o.x - CX[kb] - .6, o.x - CX[kb] + .6, -worth * (1 - .3 * kb / K), 0);   // the nearer one first: a far one may still be there later
      if (autoX && o.kind !== 'coffee') autoX.o.push([o._id || (o._id = ++autoId), o.kind, kb, kb, +(o.x - CX[kb]).toFixed(2), .6, 0, kb]); continue;
    }
    const D = DIM[o.t]; if (!D) continue;
    const veh = g.userData.len && (o.t === 'car' || o.t === 'taxi' || o.t === 'bus' || o.t === 'oncoming'), vz = o.v || 0, x0 = g.position.x;
    let xAt = x0, slack = 0;
    if (o.t === 'ped' || o.t === 'gorani') { // steps out when the rider gets close, then keeps crossing
      const ped = o.t === 'ped', sv = ped ? o.walk : 7.5, A = ped ? Math.abs(x0) / 1.6 * .55 + .2 : Math.abs(x0 - (o.cx || 0)) / 7.5 + o.off + .25, B = ped ? 6 : 0;
      let tg = o.go ? 0 : 1e9; if (!o.go) for (let k = 0; k <= K; k++) if (z0 + S[k] > -V[k] * A - B) { tg = k * DT; break; }
      xAt = t => t <= tg ? x0 : x0 + o.dir * sv * (t - tg); slack = .25;
    } else if (o.lc === 1) { // taxi with its blinker on: waits, then slides over to the next lane
      const wait = Math.max(0, .9 - o.blinkT), sg = Math.sign(o.tx - x0), far = Math.abs(o.tx - x0);
      xAt = t => x0 + sg * Math.min(far, 2.6 * Math.max(0, t - wait)); slack = .15;
    }
    // someone stepping aside for the bell takes up the whole way from where they stand to where they were asked to stand
    let off = o.path ? o.off : null;
    if (o.path && o.offT != null) { slack += Math.abs(o.offT - o.off) / 2; off = (o.off + o.offT) / 2; }
    else if (!o.path && o.bell && typeof xAt === 'number' && o.x != null && Math.abs(o.x - x0) > .05) { slack += Math.abs(o.x - x0) / 2; xAt = (o.x + x0) / 2; }
    put(o, o.t, z0, vz, veh ? g.userData.len / 2 : D[1], (veh ? g.userData.w / 2 : D[0]) + slack, xAt, off, g.position.y, tall(o), !!o.path, false);
  }
  for (const o of scenery) {
    const cs = o.userData.cols, long = o.userData.tan && o.userData.span || 0; if (!cs || o.userData.ghost || o.position.z - long > 14 || o.position.z + long < -(S[K] + 12)) continue;   // long: the stepping stones reach that far to both sides of their middle
    for (const c of cs) put(c, c.why, o.position.z + (c.z || 0), 0, c.hz - .1, c.hx, o.position.x + (c.x || 0), null, c.fl || 0, c.h, c.fl === undefined, c.fl === undefined);   // fl: it stands on a floor of its own, that high (js/rooms.js)
  }
  // 3. the cheapest sideways route, worked out from the far end back to now (moving sideways costs a little, more the later it is left)
  for (let i = 0; i < M; i++) G[K * M + i] = C[K * M + i];
  for (let k = K - 1; k >= 0; k--) {
    const row = k * M, nxt = row + M, mv = CELL * .5 * (1 + k * .03), r = R[k];
    for (let i = 0; i < M; i++) {
      let b = G[nxt + i], bj = i;
      for (let j = Math.max(0, i - r); j <= Math.min(M - 1, i + r); j++) { const g = G[nxt + j] + Math.abs(j - i) * mv; if (g < b - 1e-6) { b = g; bj = j; } }
      G[row + i] = C[row + i] + b; NX[row + i] = bj;
    }
  }
  const u0 = P.x - cx, i0 = clamp(Math.round(u0 / CELL) + half, 0, M - 1); let i = i0, worst = 0; U[0] = (i0 - half) * CELL;
  for (let k = 0; k < K; k++) { i = NX[k * M + i]; U[k + 1] = (i - half) * CELL; worst = Math.max(worst, C[(k + 1) * M + i]); }
  // 4. act on it: jump if the route goes over something low, use the boost on a clear stretch of road, steer to the next cell
  let tj = 9, air = false;
  for (const j of J) { // only when the route really passes through cells that were charged for it (the same rounding as in mark)
    let on = false; for (let n = 0; n < j.rows.length && !on; n += 3) { const c = U[j.rows[n]] / CELL + half; on = c > Math.ceil(j.rows[n + 1] / CELL + half) - .5 && c < Math.floor(j.rows[n + 2] / CELL + half) + .5; }
    if (on && j.tj < tj) { tj = j.tj; air = j.air; }
  }
  if (tj <= dt * .5 && !P.walk && !rq && (air ? P.air && P.jumps < 2 : !P.air)) jump();
  if (gauge >= 1 && boost <= 0 && !P.air && (worst >= 700 || batt > 50 && worst < 100 && CO.vmaxAhead(dist, (speed + 14) * 6.5) >= 99) && (run || !dyn.some(o => isPerson(o.t) && !o.hid && o.g.position.z < 0 && o.g.position.z > -90 && Math.abs(o.g.position.x - P.x) < 2.6))) useBoost();   // also as a way out when nothing else is left, but never towards people, nor in the air, where it would carry them past the place they jumped for
  if (autoX) { autoX.u0 = +u0.toFixed(2); autoX.cost = Math.round(G[i0]); autoX.worst = Math.round(worst); autoX.tj = +tj.toFixed(2); autoX.cell = R[0]; autoX.path = Array.from(U.subarray(0, K + 1)).filter((_, k) => k % 4 === 0).map(x => +x.toFixed(2)); }
  // steer at the pace of the planned route (its first step), easing the rider onto the centre of its cell meanwhile.
  // Sideways speed follows the stick with a lag (longer in the rain): ask for as much more as cancels it, so the rider is where the plan expects
  const want = (U[1] - U[0]) / DT + (U[0] - u0) * 6;
  return clamp(P.vx + (want - P.vx) / autoLag(dt), -vLat, vLat);
}
const WSOLID = { cone: 1, fence: 1, jersey: 1, kiosk: 1, planter: 1, waiting: 1 };
// how high a moving thing reaches: a private car and a bus as high as their models
const tall = o => { const u = o.g.userData; return u.kind === 'bus' ? u.h || 3.4 : o.t === 'bus' ? 3.4 : u.h || DIM[o.t][2]; };
const DIM = { car: [.95, 2.4, 1.5], bus: [1.3, 6, 3.6], taxi: [.95, 2.4, 1.5], bike: [.4, 1, 1.7], gorani: [.65, .3, 1.3], ped: [.3, .3, 1.8], cone: [.25, .25, .8], fence: [2.85, .15, 1.2], jersey: [2.4, .35, .85], walker: [.3, .3, 1.8], waiting: [.3, .3, 1.8], pwalk: [.3, .3, 1.8], kiosk: [.75, .5, 2.4], planter: [.75, .75, 2.0], oncoming: [.95, 2.4, 1.5], robot: [.3, .38, .9], dog: [.12, .25, .42], cyclist: [.35, 1, 1.75] };
function bakeVehicle(g) {
  const u = g.userData, ex = new Set();
  for (const k of ['wheels', 'blink', 'head', 'tailF']) if (Array.isArray(u[k])) u[k].forEach(x => ex.add(x));
  if (u.wheels) for (const w of u.wheels) { bake(w); w.userData.own = 0; }
  if (u.beam) ex.add(u.beam); if (u.rider) ex.add(u.rider);
  return bake(g, ex);
}
// who is out and about, by neighbourhood
const folk = d => ({ station: 'any', tech: 'office', park: 'park', stream: 'park', cafe: 'casual' })[kindAt(d)] || 'any';
// a moving thing that leaves: take it out of the scene and free what was made for it alone (its merged meshes); shared parts stay
const dropDyn = o => { o.gone = 1; scene.remove(o.g); o.g.userData.free?.(); o.g.traverse(c => { if (c.geometry && c.geometry.userData.own) c.geometry.dispose(); }); };
/* what moves wears a lighter copy of its larger meshes in the distance (js/thin.js), a quarter of the triangles and further off an eighth.
   The copies are made one mesh a frame, from the title on; how near counts as near goes by size */
const THINJ = [], THINNED = new WeakMap(), NEARK = MOB ? 13 : 32;   // a mesh's shape -> { by its picture: [the shapes near, far, farthest] }
function thinDyn(o) {
  const l = [], car = o.g.userData.len > 2.4; o.g.traverse(m => { const g = m.geometry, mat = m.material; if (!m.isMesh || !g.index || g.index.count < 1500 || g.userData.own) return;
    const t = car && tintable(mat), k = t ? mat.map.uuid : '', of = THINNED.get(g) || THINNED.set(g, {}).get(g); if (!of[k]) { of[k] = { f: null, t }; THINJ.push([g, mat, of[k]]); } l.push([m, g, mat, of[k], t ? farMat(mat) : mat]); });
  if (l.length) { o.thin = l; o.lod = 0; o.near = NEARK * (o.g.userData.len ? 2.6 : o.t === 'item' ? .8 : 1.15); }
}
// the sun's shadow of whoever moves, laid on the ground where the shadow map leaves them out (js/shade.js): on a phone everybody, else the far traffic and the crowd
function sunShades(look) {
  const sh = QUAL[QL][1], day = (1 - look.nightK) * clamp(sunDir.y * 7, 0, 1) * (1 - weatherK.cloud * .85) * (P.indoor ? 0 : 1);
  SHADE.begin(_v.copy(sunDir).setY(Math.max(.22, sunDir.y)).normalize(), AIR.high || cine ? 0 : .8 * day); if (sh === 1 || sh === 2 && (mode !== 'play' || CR.busy)) return;
  if (rider && !P.walk && mode !== 'lobby') SHADE.limbs(rider.limbs(), rider.root.position.x, P.gy, rider.root.position.z, FX.uniforms.wetK.value < .01);
  for (const o of dyn) { const g = o.g, u = g.userData, z = g.position.z; if (o.dead || !g.visible || z > 9 || z < -62) continue; if (u.len > 2.4) SHADE.put(g.position.x, g.position.y, z, g.rotation.y, (u.w || 1.9) / 2, u.len / 2, u.len > 6 ? 3.1 : u.len > 5 ? 2 : 1.5, 0, u.len > 5 ? 1 : 0); else if (z > -40 && (o.t === 'walker' || o.t === 'decor' || o.t === 'bike' || o.t === 'delivery')) SHADE.put(g.position.x, g.position.y, z, g.rotation.y, .2, o.t === 'bike' || o.t === 'delivery' ? .8 : .12, 1.68, 0, 2); }
}
// the people out of the rider's reach (js/crowd.js): where they may stand, and how late it is
const squareAt = d => { const q = CO.wrap(d) - CO.S(0); return q < -CO.LOOP / 2 ? q + CO.LOOP : q; };   // metres along the square and the park behind it
const CROWDENV = { on: true, night: 0, at: 1e9, from: 0, cols: [], shade: SHADE.put, kind: d => kindAt(d), foot: PR.foot, promY: (x, d) => PR.groundAt(x, d), floor: d => PZ.floorAt(squareAt(d)) ?? CO.py(d), greens: BR.greens, room: RM.folk,
  clear(x, d, r) {
    if (Math.abs(d - this.at) > 6 || this.from !== dist) { this.at = d; this.from = dist; this.cols = []; for (const o of scenery) { const cs = o.userData.cols, D = dist - o.position.z; if (cs && Math.abs(D - d) < 66) for (const c of cs) this.cols.push([o.position.x + (c.x || 0), D - (c.z || 0), c.hx, c.hz]); } }   // what stands about there, looked up once for all who are set out there
    for (const c of this.cols) if (Math.abs(c[0] - x) < c[2] + r && Math.abs(c[1] - d) < c[3] + r) return false;
    if (Math.abs(x - CO.px(d)) < CO.phw(d) + .35 + r) return false;   // the riders' way, wherever it turns
    if (CO.inCafe(CO.wrap(d), 4)) return PR.clear(x, d, r); if (Math.abs(CO.wrap(d) - 131) < 7 + r && Math.abs(x - 9.6) < 2.5 + r) return false;   // (the way down to the trains there)
    if (!CO.inPlaza(d)) return true; const at = squareAt(d); return !PZ.wet(x, at) && LM.clear(x, at, 1.2) && !PZ.streetAt(at) && !PZ.inBed(x, at, r + .1) && !PZ.inRound(x, at, r + .1) && !PZ.inTower(x, at, r + 1);
  } };
function thinTick() {
  if (THINJ.length) { const [g, mat, r] = THINJ.shift(), b = r.t && tinted(g, mat, [[.25, .012], [.11, .04]]); r.t = !!b; r.f = b ? [g, ...b] : [g, thin(g, .25, .015), thin(g, .11, .04)]; }
  for (const o of dyn) { if (!o.thin || o.faded) continue; const p = o.g.position, d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z) / o.near, k = d > (o.lod === 2 ? 2.4 : 2.6) ? 2 : d > (o.lod ? .92 : 1) ? 1 : 0; if (k === o.lod) continue;
    let all = true; for (const [m, , mat, r, fm] of o.thin) { if (!r.f) { all = false; continue; } m.geometry = r.f[k]; m.material = k && r.t ? fm : mat; } if (all) o.lod = k; }
}
function addDyn(o) { if (o.g.userData.len || o.g.userData.kind === 'bike') bakeVehicle(o.g); if (o.g.userData.len > 2.4 && o.g.userData.wheels && !o.g.userData.chassis) CARRY.chassis(o.g, new THREE.Group()); PR.adopt(o, dist - o.g.position.z); scene.add(o.g); dyn.push(o); thinDyn(o); warm(o.g); if (spawnLog) spawnLog.push([o.t, Math.round((o.lx ?? o.g.position.x) * 10), Math.round(dist)]); return o; }
const LANES = [-3, 0, 3];
function curbRightAhead(d) { for (let k = -60; k <= 420; k += 15) { const sg = CO.segAt(d + k); if (sg.kind === 'curb' && sg.bR) return true; } return false; }
function spawnTraffic(ours, z = SP, lane) {
  if (TW.active() || CR.busy) return null;
  if (CO.inPlaza(dist - z, 24) || ours && (CO.inPlaza(dist - z + 170) || RM.foot(dist - z)) || CO.roomAt(dist - z, 24) || CO.roomsOn() && noCars(CO.wrap(dist - z), !ours)) return null;   // no road there, or it ends just ahead
  // ours: same direction in our lanes (obstacles you overtake); else oncoming scenery traffic
  if (ours) {
    const calm = early(dist - z), bu = calm ? 9 : sim.rand() / .14, isBus = bu < 1, isTaxi = !isBus && !calm && sim.rand() < .25;
    const g = isBus ? ACT.bus(null, ACT.busKind(bu)) : ACT.car({ taxi: isTaxi, color: isTaxi ? 0xe8e4dc : undefined });
    let l = lane ?? pick(LANES);
    if (lane === undefined && !spotFree(l, z - 10, z + 10, 1.2)) { l = LANES.find(x => spotFree(x, z - 10, z + 10, 1.2)); if (l === undefined) return null; }
    // a bus in the right lane before a curb onto (or off) the right sidewalk is a trap: the path narrows into its lane and it is too tall to jump
    if (isBus && l === LANES[LANES.length - 1] && curbRightAhead(dist - z)) { const o = LANES.find(x => x !== l && spotFree(x, z - 10, z + 10, 1.2)); if (o === undefined) return null; l = o; }
    g.position.set(l, 0, z);
    return addDyn({ g, t: isBus ? 'bus' : isTaxi ? 'taxi' : 'car', v: isBus ? rnd(7, 10) : rnd(9, 15), x: l, tx: l, lc: calm ? 2 : 0 });
  }
  const bu = sim.rand() / .2, isBus = bu < 1;
  if (CO.crossNear(dist)) return null;
  const g = isBus ? ACT.bus(null, ACT.busKind(bu)) : ACT.car({});
  g.rotation.y = Math.PI; const l = pick([-6, -9, -12]); g.position.set(l, 0, z);
  rnd(12, 19); ROAD.flowTake(l, dist - z); return addDyn({ g, t: 'oncoming', v: -ROAD.flowV(l), x: l });
}
// the road ends at the station square and at the pond park: cars going there turn off to their right into the street across (js/plaza.js)
function leaveRoad(o, dt) {
  const g = o.g, on = o.t === 'oncoming', w = CO.wrap(dist - g.position.z); let left = 1e9; for (const at of [CO.S(PZ.TURN_S[on ? 1 : 0]), ...RM.ends(on)]) { let l = on ? w - at : at - w; if (l < -LOOP / 2) l += LOOP; if (l > -30 && l < left) left = l; }   // or in front of a room, and behind it
  if (o.off === undefined) { const b = g.userData.blink; if (left < 60 && left > -8 && b && b[1]) b[1].visible = Math.floor(T * 3) % 2 === 0; if (left > 7 && left < 60) o.v = (on ? -1 : 1) * CARRY.before(Math.abs(o.v), 6, left - 7); if (left > 7 || left < -30) return; o.off = o.ow = 0; o.v0 = 6; }   // on the brakes for the corner
  const to = Math.PI / 2 - o.off; o.ow = Math.min(.95, o.ow + 3.2 * dt, Math.sqrt(6.4 * to) + .03); o.off = Math.min(Math.PI / 2, o.off + dt * o.ow); const s = on ? -1 : 1;
  g.rotation.y = (on ? Math.PI : 0) - o.off; o.v = s * o.v0 * Math.cos(o.off); g.position.x += s * o.v0 * Math.sin(o.off) * dt; o.x = o.tx = g.position.x;
  if (Math.abs(g.position.x) > 62) g.position.y = -30;   // out of sight: let go of it
}
function spawnWalker(z) {
  if (!AS.rig) return;
  const s = sim.rand() < .5 ? 1 : -1, d = dist - z, k = kindAt(d);
  if (CO.inPlaza(d, 30) || CO.roomAt(d, 40) || CO.blocked(s, d) || CO.blocked(s, d - 25) || CO.blocked(s, d + 25) || early(d) && CO.riding(s, d)) return;
  if (CO.riding(s, d) && sim.rand() < .45) return;
  const x = walkBand(s), dir = sim.rand() < .5 ? 1 : -1;
  // now and then a delivery robot in the office streets instead; and some walkers take a dog out
  if ((k === 'tech' || k === 'station' || k === 'cafe') && sim.rand() < .1 && robotAt(x, z, dir)) return;
  walker(x, z, dir, folk(d), sim.rand() < (k === 'park' || k === 'stream' ? .35 : k === 'cafe' ? .14 : .07));
}
// a person walking the pavement (dir 1: toward the rider); with a dog on a lead, it trots a step ahead of them on their line,
// a touch toward the buildings
function walker(x, z, dir, kind = 'any', withDog = false) {
  const g = ACT.person(kind, 'walk'); g.position.set(x, .16, z); g.rotation.y = dir > 0 ? 0 : Math.PI;
  const w = addDyn({ g, t: 'walker', v: -dir * rnd(1.2, 1.6), x });
  const dg = withDog && ACT.dog();
  if (dg) { const side = x > 0 ? .1 : -.1; dg.position.set(x + side, .16, z + dir * 1.05); dg.rotation.y = g.rotation.y; leash(addDyn({ g: dg, t: 'dog', v: w.v, x: x + side, lead: w, side }), w); }
  return w;
}
// the delivery robot: rolls along the walk at a slow walking pace, its front (+z on the model) the way it goes
function robotAt(x, z, dir) {
  const g = CITY.robot(); if (!g) return null;
  g.position.set(x, .16, z); g.rotation.y = dir > 0 ? 0 : Math.PI;
  return addDyn({ g, t: 'robot', v: -dir * rnd(.9, 1.2), x });
}
// the lead from the walker's hand (the one without a bag) to the dog's collar: a slack line, laid again each frame (layLeash)
const LEASH_M = new THREE.LineBasicMaterial({ color: 0xb3212b }), _lh = new THREE.Vector3(), _lp = new THREE.Vector3();
function leash(o, w) {
  const f = w.g.userData.fig; o.hand = f && f.b && (f.carry ? f.b.RightHand : f.b.LeftHand) || null; if (!o.hand) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3)); geo.userData.own = 1;
  const l = new THREE.Line(geo, LEASH_M); l.frustumCulled = false; o.g.add(l); o.leash = l;
}
function layLeash(o) {
  const g = o.g, C = g.userData.collar, a = o.leash.geometry.attributes.position;
  o.hand.getWorldPosition(_lh); g.updateMatrixWorld(); g.worldToLocal(_lh); _lh.y -= .05;   // in the fist, a little below the wrist
  const sag = Math.max(.04, (1.35 - _lh.distanceTo(C)) * .45);
  for (let i = 0; i < 12; i++) { const t = i / 11; _lp.lerpVectors(_lh, C, t); _lp.y = Math.max(.03, _lp.y - sag * Math.sin(Math.PI * t)); a.setXYZ(i, _lp.x, _lp.y, _lp.z); }
  a.needsUpdate = true;
}
function spawnShopper(z) {
  if (!AS.rig) return;
  const g = ACT.person('casual', pick(['idle', 'idle', 'walk'])); const x = pick([-42.2, -26.4]) + rnd(-.5, .5);
  g.position.set(x, .16, z); g.rotation.y = (x < -34 ? -1 : 1) * Math.PI / 2 + rnd(-.6, .6);
  addDyn({ g, t: 'decor', v: 0, x });
}
// obstacles on the course when it leaves the road: walkers, joggers, shoppers, kiosks, delivery bikes on the sidewalk
let sz = SP;   // where the spawners put things: the far end, or nearer while a ride's opening is laid out (prefill)
const inRing = (d, v) => ringNear(meetAt(dist, d, Math.max(20, speed), v));   // whoever moves is where the rider meets them, not where they were set out
const deerFoot = (x, z, y) => { const d = CO.wrap(dist - z); return TW.active() ? TW.footing(x, dist - z) : CO.segAt(d).way ? VALLEY.footing(x, d) + .07 : y; };   // it comes down the stream's bank and through the shallows
const ALONE = 95; let manAt = -1e9;   // m: nobody likes to run into somebody, so on foot ways too people stand in the way one at a time (in the rooms: js/roomsets.js PEOPLE)
function spawnPathObstacle(dd) {
  const s = CO.segAt(dd), cx = CO.wasX(dd), hw = CO.wasHw(dd), y = CO.py(dd);
  if (ringNear(dd) || CO.roomAt(dd, 14)) return;   // (a room has rows of its own: roomRows)
  if (s.bridge && sim.rand() < .6 || s.kind === 'curb' || s.cross || s.kind === 'door') return;
  if (s.indoor) return;   // the department store has its rows (hallRows)
  const off = () => s.onR ? walkBand(1) - cx : s.onL ? walkBand(-1) - cx : rnd(-hw + .45, hw - .45);
  if (s.pl && CO.wrap(dd) < CO.S(run ? 100 : 40) && CO.wrap(dd) > CO.S(-20)) return;   // the first stretch out of the exit is clear
  const pool = s.pl ? s.deck ? ['pwalk', 'jogger', 'pwalk'] : ['pwalk', 'pwalk', 'jogger', 'pbike'] : s.cafe ? ['pwalk', 'robot', 'pbike', 'pwalk', 'cone', 'robot', 'jogger'] : s.park ? ['jogger', 'jogger', 'pwalk', 'gorani', 'cone', 'jogger'] : s.bridge ? ['pwalk'] : ['pwalk', 'pwalk', 'pbike', 'cone', 'pwalk'];
  let t = pick(pool); if ((t === 'pwalk' || t === 'jogger') && Math.abs(dd - manAt) < ALONE) t = pick(s.park ? ['cone', 'gorani'] : ['cone', 'robot', 'pbike']);
  if ((t === 'pwalk' || t === 'jogger') && AS.rig) {
    const jog = t === 'jogger', o = off(), toward = sim.rand() < .6;
    const g = ACT.person(jog ? 'jog' : folk(dd), jog ? 'run' : 'walk'); g.position.set(cx + o, y, sz);
    const face = toward ? 0 : Math.PI, v = (toward ? -1 : 1) * (jog ? rnd(2.6, 3.4) : rnd(1.1, 1.5)); g.rotation.y = face; if (inRing(dd, v)) return; manAt = dd;
    addDyn({ g, t: 'pwalk', why: jog && !s.pl ? 'jogger' : 'pwalk', v, x: cx + o, off: o, face, path: 1 });
    return;
  }
  if (t === 'pbike') { const o = off(), g = ACT.deliveryBike(), v = -rnd(4, 6); g.rotation.y = Math.PI; g.position.set(cx + o, y, sz); if (!inRing(dd, v)) addDyn({ g, t: 'bike', why: 'pbike', v, x: cx + o, off: o, face: Math.PI, path: 1, warned: 0, wtxt: '인도 위 배달 오토바이!' }); return; }
  if (t === 'robot') { const g = CITY.robot(); if (!g) return; const o = off(), dir = sim.rand() < .5 ? 1 : -1, face = dir > 0 ? 0 : Math.PI, v = -dir * rnd(.9, 1.2); g.position.set(cx + o, y, sz); g.rotation.y = face; if (!inRing(dd, v)) addDyn({ g, t: 'robot', v, x: cx + o, off: o, face, path: 1 }); return; }   // a delivery robot in the middle of the car-free street
  if (t === 'cone' && !spotFree(cx, sz - 10, sz + 6, hw)) return;
  if (t === 'cone') { const o = off(); for (let i = 0; i < 3; i++) { const d = dd + i * 2.2, g = ACT.cone(); const x = CO.wasX(d) + o + rnd(-.4, .4); g.position.set(x, CO.py(d), sz - i * 2.2); addDyn({ g, t: 'cone', v: 0, x }); } return; }
  if (t === 'gorani') { const g = ACT.gorani(); const sd = sim.rand() < .5 ? 1 : -1; g.position.set(cx + sd * 9, y, sz); g.rotation.y = sd > 0 ? Math.PI : 0; if (g.userData.mirror && sd < 0) g.scale.z = -1; addDyn({ g, t: 'gorani', v: 0, x: g.position.x, dir: -sd, go: 0, a: 0, off: rnd(-.25, .25), cx, by: y }); g.position.y = deerFoot(g.position.x, sz, y); }
}
// the hall of the old department store, on rides without the places (js/rooms/mall.js has rows of its own): rows of stands and people between them, a slalom with the clear line marked by its cups
let hallLast = 1;
function hallRows(dz) {
  const b = dist - SP; for (const h of HALL) {
    const D = h + Math.floor(b / LOOP) * LOOP; if (D > b || D <= b - dz || TW.active() || ringNear(D) || CO.roomAt(D)) continue; const r = hallRow(hallLast, sim.rand), z = SP + b - D, X = l => CO.px(D) + (l - 1) * 2.9, y = CO.py(D); hallLast = r.clear;
    for (const [l, k] of r.put) { const x = X(l) + rnd(-.25, .25);
      if (k === 'shopper') { if (!AS.rig) continue; const g = ACT.person('casual', 'idle'); g.position.set(x, y, z); g.rotation.y = rnd(-3.1, 3.1); addDyn({ g, t: 'pwalk', why: 'shopper', v: 0, x }); }
      else { const g = k === 'kiosk' ? CO.kiosk() : CO.mallPlanter(); bake(g); g.position.set(x, y, z); g.rotation.y = rnd(-.3, .3); addDyn({ g, t: k, v: 0, x }); } }
    for (let i = -1; i < 2; i++) addItem('coffee', X(r.clear), y + .9, z + i * 3);
  }
}
// what stands and moves in the rooms of the free ride (js/rooms/<id>.js rows): [d, kind, off, opts]
let roomSeed = 1, loneAt = -1e9;
function roomRows(a, b) { if (!CO.roomsOn()) return; for (const [d, k, off, o] of RM.rows(a, b, roomSeed, first)) { if (first && d < FR.QUIET && ofShow(k, o)) continue; /* a first ride has enough that is new: a room's surprise from the next one on */ if (early(d)) { if (!FR.alone(loneAt, d, k)) continue; if (!FR.BUILT.has(k)) loneAt = d; } const n = dyn.length; roomThing(d, k, off, o || {}); if (o && o.told && dyn.length > n) { const q = dyn[dyn.length - 1]; if (typeof o.told === 'string') q.wtxt = o.told; else if (o.by) q.wtxt = ''; /* one of a bunch: the first one's word is enough */ } } }
const SHOWC = { CO, thing: (k, n) => thing(k, n), rnd: Math.random, now: () => dist, speed: () => speed, lead: a => a / Math.max(8, speed), gain: v => gain(v), side: (t, c) => pop(t, c, 1.1), slow(k) { speed *= k; shake = Math.max(shake, .22); }, shake(v) { shake = Math.max(shake, v); }, tone: A.tone, SFX: A.SFX, burst: (...a) => burst(...a) };   // what a room's surprise may do (js/roomshows.js)
function roomThing(d, k, off, o) {
  const x = CO.px(d) + off, y = CO.py(d) + (o.y || 0), z = dist - d;
  if (k === 'cups') { const n = o.n || 4, need = needBatt(); for (let i = 0; i < n; i++) { const q = d + (i - (n - 1) / 2) * (o.gap || 2.6), h = o.hop ? Math.sin((i + .5) / n * Math.PI) * 1.1 : 0; addItem(need && i === (n >> 1) ? 'batt' : 'coffee', CO.px(q) + off, CO.py(q) + (o.y || 0) + .9 + h, dist - q); } return; }
  if (ringNear(d)) return;
  if (k === 'berry') { const set = { n: 0 }; for (let i = 0; i < o.n; i++) { const q = d + (i - (o.n - 1) / 2) * TIGHT.GAP, g = BERRY.make(itemGlow.coffee.map, .95, i === 0 && { geo: beamGeo, map: itemBeam.batt.map }); g.position.set(CO.px(q) + off, CO.py(q) + .95, dist - q); addDyn({ room: 1, g, t: 'item', kind: k, v: 0, x: g.position.x, y0: g.position.y, a: i * .8, set }); } return; }   // the tight line (js/tightline.js)
  // who moves on the way sets out so as to be met where their row lies (js/roomsight.js), where they are seen in time
  const from = v => { const D = v ? SEE.startAt(d, v, d - dist, SEE.pace(CO.roomAt(d))) : d; return [CO.px(D) + off, CO.py(D) + (o.y || 0), dist - D]; };
  if (k === 'walk') { if (!AS.rig) return; const f = o.to || 1, jog = o.jog, g = ACT.person(jog ? 'jog' : o.who || 'any', o.stand ? 'idle' : jog ? 'run' : 'walk'), face = o.face ?? (f > 0 ? 0 : Math.PI), v = o.stand ? 0 : -f * (jog ? 3 : 1.25); g.position.set(...from(v)); g.rotation.y = face; addDyn({ room: 1, g, t: 'pwalk', why: jog ? 'jogger' : 'pwalk', v, meet: v && d, x: g.position.x, off, face, path: 1 }); return; }
  if (k === 'pbike') { const g = ACT.deliveryBike(), v = -(o.v || 5); g.rotation.y = Math.PI; g.position.set(...from(v)); addDyn({ room: 1, g, t: 'bike', why: 'pbike', v, meet: d, x: g.position.x, off, face: Math.PI, path: 1, warned: 0, wtxt: '배달 오토바이!' }); return; }
  if (k === 'robot') { const g = CITY.robot(); if (g) { g.position.set(...from(-1)); addDyn({ room: 1, g, t: 'robot', v: -1, meet: d, x: g.position.x, off, face: 0, path: 1 }); } return; }
  if (k === 'cone') { const g = ACT.cone(); g.position.set(x, y, z); addDyn({ room: 1, g, t: 'cone', v: 0, x }); return; }
  if (k === 'ramp') { const r = RAMPS[o.kind || 'line'], g = ACT.ramp(o.kind || 'line'); g.position.set(x, y, z); addDyn({ room: 1, g, t: 'ramp', v: 0, x, r, sl: 0 }); return; }
  if (k === 'own') { const q = o.make({ ACT, CITY, THREE, dist, d, x, y, z, P, ...SHOWC, mid: CO.px(d) }); if (q) { q.g.position.set(...from(q.path && q.v)); addDyn({ room: 1, v: 0, x: q.g.position.x, meet: q.path && q.v ? d : 0, ...q }); } return; }   // whatever a room makes itself: { g, t, mv(o, ahead, dt) }
  if (k === 'car') { const g = ACT.car(o.model ? { model: o.model } : {}), u = g.userData; g.position.set(x, y, z); g.rotation.y = o.yaw || 0; const q = addDyn({ room: 1, g, t: 'car', v: o.v || 0, x, tx: x, lc: 2, still: 1 }); if (o.across) [u.len, u.w] = [u.w, u.len]; if (o.mv) q.mv = o.mv; return; }
  const g = thing(k, Math.floor(h01(d) * 97)); g.position.set(x, y, z); g.rotation.y = o.turn ?? (h01(d + 3) - .5) * .5; addDyn({ room: 1, g, t: k, v: 0, x, hx: DIM[k][0] });
}
const h01 = d => { const q = Math.sin(d * 12.9898) * 43758.5453; return q - Math.floor(q); };
function spawnWaiting(z) {
  if (!AS.rig) return;
  for (let i = 0; i < 1 + Math.floor(sim.rand() * 3); i++) {
    const g = ACT.person(folk(dist - z), 'idle');
    g.position.set(rnd(6.05, 6.5), .16, z + rnd(-2, 2)); g.rotation.y = -Math.PI / 2 + rnd(-.5, .5);   // under the shelter's roof, in front of its bench
    addDyn({ g, t: 'waiting', v: 0, x: g.position.x });
  }
}
function spawnCrosser(z) {
  if (!AS.rig) return;
  const g = ACT.person(folk(dist - z), 'idle'); const s = sim.rand() < .5 ? 1 : -1;
  g.position.set(s > 0 ? 7 : -15, .16, z + rnd(-2, 2)); g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  addDyn({ g, t: 'ped', v: 0, x: g.position.x, dir: -s, walk: 1.5, go: 0 });
}
// is the spot free of other things? cls: which kinds block ('static' obstacles, 'item's, 'all')
const STATIC_T = new Set(['cone', 'fence', 'jersey', 'ramp', 'kiosk', 'planter']);
function spotFree(x, z0, z1, rx, cls = 'all') {
  for (const o of dyn) {
    const st = STATIC_T.has(o.t), it = o.t === 'item';
    if (cls === 'static' && !st || cls === 'item' && !it || cls === 'solid' && it || o.t === 'oncoming' || o.t === 'decor') continue;
    const z = o.g.position.z, back = o.r ? o.r.len : 0, hz = o.g.userData.len ? o.g.userData.len / 2 + 2 : 1.2, hx = o.r ? o.r.half : o.t === 'fence' || o.t === 'jersey' ? 1.5 : o.g.userData.w ? o.g.userData.w / 2 : .4;
    if (z + back > z0 - hz && z < z1 + hz && Math.abs((o.lx ?? o.g.position.x) - x) < rx + hx) return false;
  }
  return true;
}
// free bands on the sidewalks between lamp posts, signs, trees and benches, for a body .22 to each side (a robot's .3, a dog a
// step to the building side): clear of the crossings' signal poles (x 5.6, the walk light 5.8), the signs, hydrants and bollards
// (7.5), and the street trees' trunks as drawn (9.3 and -18.2: up to .34 round, leaning up to .24 toward the road)
const walkBand = s => s > 0 ? pick([rnd(6.15, 6.9), rnd(8.05, 8.45)]) : rnd(-17.2, -15);
// the first metres of a free ride are laid out at once, so that something comes from the third second on
function prefill() { let k = 0; for (sz = -70; sz > SP; sz -= rnd(26, 38)) k++ % 3 === 1 ? spawnObstacle() : spawnItems(); sz = SP; }
// the first seconds of a ride are the rider's own: what would be met in them stands or drives elsewhere
const MEET = new Set(['pwalk', 'walker', 'dog', 'robot', 'bike', 'cone', 'fence', 'jersey', 'ped', 'gorani', 'car', 'taxi', 'bus', 'kiosk', 'planter', 'cyclist', 'jogger']);
function clearSoon() { for (let i = dyn.length - 1; i >= 0; i--) { const o = dyn[i], z = -o.g.position.z; if (MEET.has(o.t) && FR.soon({ z, v: o.v || 0 }) && (o.t === 'gorani' || o.t === 'ped' || Math.abs(o.g.position.x - CO.px(dist + z)) < CO.phw(dist + z) + 1)) { dropDyn(o); dyn.splice(i, 1); } } }
const ringNear = d => atRing(d, [hand && !hand.judged ? hand.D : Infinity, ...(run ? run.hs.slice(run.next) : RIDE.cur ? RIDE.cur.handoffs : [])]);   // nothing that stands still, crosses or comes at the rider right at a ring
function spawnObstacle() {
  if (TW.active() || CR.busy || early(dist - sz) || AC.busy(dist - sz)) return;   // no cars, cones or fences on the trail: its people come with the scenery (tanworld.js); and none in a surprise's way
  if (!CO.onRoad(dist - sz) || CO.roomAt(dist - sz, 14)) { spawnPathObstacle(dist - sz); return; }
  const kd = kindAt(dist), k = kd === 'plaza' || kd === 'room' ? 'tech' : kd;   // riding on the square with the horizon already on 판교역로
  const pool = {
    station: ['car', 'car', 'car', 'taxi', 'bus', 'cone', 'fence', 'ped', 'jersey'],
    tech: ['car', 'car', 'car', 'taxi', 'taxi', 'bus', 'bike', 'fence', 'ped', 'jersey', 'cone'],
    park: ['car', 'car', 'ped', 'gorani', 'cone', 'jersey', 'bike'],
    stream: ['gorani', 'gorani', 'car', 'car', 'cone', 'jersey'],
    cafe: ['car', 'taxi', 'taxi', 'bike', 'cone', 'ped', 'fence', 'bus']
  }[k];
  let t = pick(pool);
  if (dist < 150 && ['bike', 'gorani', 'fence', 'jersey'].includes(t) || ringNear(dist - sz) && ['cone', 'fence', 'jersey', 'ped', 'gorani'].includes(t) || t === 'bike' && ringNear(meetAt(dist, dist - sz, speed, -10))) t = 'car';
  let l = pick(LANES);
  if (!spotFree(l, sz - 8, sz + 8, 1.2)) { l = LANES.find(x => spotFree(x, sz - 8, sz + 8, 1.2)); if (l === undefined) return; }
  if (t === 'car' || t === 'taxi' || t === 'bus') { const o = spawnTraffic(true, sz, l); if (o && t === 'taxi' && o.t !== 'bus') { o.t = 'taxi'; } return; }
  if (t === 'bike') { bikeAt(sz, l); return; }
  if (t === 'gorani') { deerAt(sz, sim.rand() < .5 ? 1 : -1); return; }
  if (t === 'ped') { spawnCrosser(sz); dyn[dyn.length - 1].jay = 1; return; }
  if (t === 'cone') {
    const ls = LANES.filter(x => spotFree(x, sz - 8, sz + 3, 1)).sort(() => sim.rand() - .5).slice(0, dist > 600 && sim.rand() < .5 ? 2 : 1);
    for (const ln of ls) for (let i = 0; i < 3; i++) { const g = ACT.cone(); g.position.set(ln + rnd(-.6, .6), 0, sz - i * 2.2); addDyn({ g, t: 'cone', v: 0, x: g.position.x }); }
    return;
  }
  if ((t === 'fence' || t === 'jersey') && !spotFree(0, sz - 8, sz + 8, 4.5)) return;
  if (t === 'fence') { const x = pick([-1.5, 1.5]); const g = ACT.barrierFence(); g.position.set(x, 0, sz); addDyn({ g, t: 'fence', v: 0, x }); return; }
  if (t === 'jersey' && AS.jersey) { const x = pick([-1.5, 1.5]); const g = ACT.jersey(AS.jersey); g.position.set(x, 0, sz); addDyn({ g, t: 'jersey', v: 0, x }); return; }
}
// a gate: two cars side by side in lanes a and a + 1, the cups between them. Through the middle, or round
function gateAt(z, a) {
  const l0 = LANES[a], l1 = LANES[a + 1]; let o = null; for (const l of [l0, l1]) { const g = ACT.car({}); g.position.set(l, 0, z); o = addDyn({ g, t: 'car', v: 11, x: l, tx: l, lc: 2, cups: 1, gate: 1 }); }
  for (let i = 0; i < 5; i++) { addItem('coffee', (l0 + l1) / 2, .9, z + 5 - i * 1.6); const c = dyn[dyn.length - 1]; c.v = 11; c.hot = 1; } return o;
}
const bikeAt = (z, l) => { const g = ACT.deliveryBike(); g.rotation.y = Math.PI; g.position.set(l, 0, z); return addDyn({ g, t: 'bike', v: -rnd(8, 12), x: l, warned: 0 }); };
// a water deer beside the road, on the right (s 1) or the left. The modelled one looks to its left: mirrored when it comes from the left, so that it always looks at the rider
function deerAt(z, s) { const g = ACT.gorani(); g.position.set(s > 0 ? 12 : -16, 0, z); g.rotation.y = s > 0 ? Math.PI : 0; if (g.userData.mirror && s < 0) g.scale.z = -1; return addDyn({ g, t: 'gorani', v: 0, x: g.position.x, dir: -s, go: 0, a: 0, off: rnd(-.25, .25) }); }
const needBatt = () => (!run || run.ev) && batt < lowAt(RS.m) && !dyn.some(o => o.t === 'item' && o.kind === 'batt' && !o.got && o.g.position.z < 0);
// returns true when a battery was due but there was no room for it here, so the caller tries again a little further on
function spawnItems() {
  if (CR.busy || early(dist - sz, FR.SAFE)) return false;
  if (TW.active()) return TW.spawnItems();
  const dd = dist - sz; if (CO.roomAt(dd, 14)) return needBatt();
  // getting low with no battery on its way: the next pick-up is a battery, so a run never ends just because none happened to turn up
  // (lowAt: enough to get to it, up to where the ride is meant to end; js/orders.js)
  const need = needBatt();
  if (!CO.onRoad(dd)) { // coffee trail following the course (on the bridge, through the mall, along the park path)
    const s = CO.segAt(dd), hw = CO.wasHw(dd); let o = pick([-hw * .5, 0, hw * .5]);
    if (s.kind === 'curb' || s.kind === 'door' || s.indoor) return need;   // (the hall's cups: hallRows)
    if (s.onR) o = pick([6.3, 8.4]) - CO.wasX(dd); if (s.onL) o = pick([-17.2, -15.4]) - CO.px(dd);
    if (!spotFree(CO.wasX(dd) + o, sz - 18, sz + 3, .8, 'static')) return need;
    if (need) { addItem('batt', CO.wasX(dd) + o, CO.py(dd) + 1, sz); return; }
    for (let i = 0; i < 6; i++) { const d = dd + i * 3; addItem('coffee', CO.wasX(d) + o, CO.py(d) + .9, sz - i * 3); }
    return;
  }
  if ((!run || run.ev) && !need && sim.rand() < .42) {   // cups beside a car, going along with it: only to be had by passing it close
    const car = dyn.find(o => o.t === 'car' && !o.dead && !o.cups && !o.lc && o.v > 0 && LANES.includes(o.x) && o.g.position.z < Math.min(-90, sz + 260) && o.g.position.z > sz - 40);
    if (car) { const sd = car.x > 0 ? -1 : car.x < 0 ? 1 : sim.rand() < .5 ? 1 : -1, x = car.x + sd * (car.g.userData.w / 2 + .72); car.cups = 1;
      for (let i = 0; i < 5; i++) { addItem('coffee', x, .9, car.g.position.z + 3 - i * 1.6); const c = dyn[dyn.length - 1]; c.v = car.v; c.hot = 1; c.by = car; c.dx = x - car.x; } return false; }
  }
  if ((!run || run.ev) && !need && dist - rideFrom > 900 && sim.rand() < .2) {
    const a = sim.rand() < .5 ? 0 : 1; if (spotFree(LANES[a], sz - 14, sz + 14, 1.2) && spotFree(LANES[a + 1], sz - 14, sz + 14, 1.2)) { gateAt(sz, a); nextOurs = Math.max(nextOurs, 40); return false; }
  }
  const r = sim.rand(); let l = pick(LANES);
  if (!need && r < (run && !run.ev ? .12 : .2) && dist > 200 && !ringNear(dist - sz) && !EV_BUSY(dist - sz) && spotFree(l, sz - 30, sz + 6, 1.4)) { // ramp with an arc of coffee in the air
    const r = RAMPS.line, g = ACT.ramp('line'); l = l ? l / 2 : 1.5; g.position.set(l, 0, sz); addDyn({ g, t: 'ramp', v: 0, x: l, r, sl: 0 });   // between two lanes: the cars pass it on either side
    for (let i = 1; i < 8; i++) { const t = flightTime(r) * i / 8; addItem('coffee', l, 1 + arcY(r, t), sz - 27 * t); }
    return;
  }
  l = pick([-1.5, 1.5]); if (!spotFree(l, sz - 18, sz + 3, .9, 'static')) { l = -l; if (!spotFree(l, sz - 18, sz + 3, .9, 'static')) return need; }
  const t = need ? 'batt' : r < (run ? .2 : .26) && !P.shield ? 'helmet' : r < (run ? .32 : .28) ? 'batt' : 'coffee';
  if (t === 'coffee') { const arc = sim.rand() < .3; for (let i = 0; i < 6; i++) addItem('coffee', l, arc ? .9 + Math.sin(i / 5 * Math.PI) * 1.6 : .9, sz - i * 3); return; }
  if (t === 'batt' && run && !run.ev) { addItem('coffee', l, .9, sz); return; }   // a mission runs on no battery: a cup in its place, and the dice fall as they did
  addItem(t, l, 1, sz);
}
const ITEM_COL = { coffee: 0xffc45a, batt: 0x7dff5a, helmet: 0x5ad8ff };
const itemGlow = {}, itemBeam = {}, itemRing = {};
const beamGeo = new THREE.PlaneGeometry(.5, 3.6), ringGeo = new THREE.RingGeometry(.42, .6, 32).rotateX(-Math.PI / 2);
{ const dot = TX.glow('255,255,255', 128, 2.6);
  const bt = TX.canvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  for (const k in ITEM_COL) {
    itemGlow[k] = new THREE.SpriteMaterial({ map: dot, color: ITEM_COL[k], transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    itemBeam[k] = new THREE.MeshBasicMaterial({ map: bt, color: ITEM_COL[k], transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    itemRing[k] = new THREE.MeshBasicMaterial({ color: ITEM_COL[k], transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  } }
// the cups are drawn all together (js/cups.js): made with the first of them, null where their model is missing
let CUPS; const cups = () => { if (CUPS !== undefined) return CUPS; const cup = ACT.cupModel(); CUPS = cup ? new Cups(THREE, { cup, far: thin(cup.geo, .25, .015), last: thin(cup.geo, .11, .04), halo: itemGlow.coffee.clone(), glow: cup.glow.clone(), ringGeo, ring: itemRing.coffee, near: NEARK * .8 }) : null; if (CUPS) { scene.add(CUPS.g); warm(CUPS.g); } return CUPS; };
function addItem(type, x, y, z) {
  if (type === 'coffee' && cups()) { const g = new THREE.Group(); g.userData.fx = { s: 1.5, rs: .8, h: 1.5, r: .8, on: true, low: -y + CO.py(dist - z) + .05 }; g.position.set(x, y, z); addDyn({ g, t: 'item', kind: type, v: 0, x, y0: y, a: sim.rand() * 6 }); return; }
  const g = type === 'coffee' ? ACT.coffeeCup() : type === 'batt' ? ACT.battery() : ACT.helmetItem();
  // light effect so pick-ups never read as obstacles: halo, light pillar and a pulsing ring on the ground
  const col = ITEM_COL[type], big = type !== 'coffee';
  const halo = new THREE.Sprite(itemGlow[type]); halo.scale.setScalar(big ? 2.6 : 1.5); g.add(halo);
  if (big) { const beam = new THREE.Mesh(beamGeo, itemBeam[type]); beam.position.y = 1.6; g.add(beam); const b2 = beam.clone(); b2.rotation.y = Math.PI / 2; g.add(b2); }
  const ring = new THREE.Mesh(ringGeo, itemRing[type]); ring.position.y = -y + CO.py(dist - z) + .05; ring.scale.setScalar(big ? 1.5 : .8); ring.renderOrder = 2; g.add(ring);
  g.userData.fx = { halo, ring, s: big ? 2.6 : 1.5, rs: big ? 1.5 : .8 };
  g.position.set(x, y, z); addDyn({ g, t: 'item', kind: type, v: 0, x, y0: y, a: sim.rand() * 6 });
}

/* ================= particles: speed lines, rain, sparks ================= */
const SL_N = 140;
const speedLines = new THREE.InstancedMesh(new THREE.PlaneGeometry(.035, 6), new THREE.MeshBasicMaterial({ map: TX.speedLine(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), SL_N);
speedLines.frustumCulled = false; scene.add(speedLines);
const slData = []; for (let i = 0; i < SL_N; i++) slData.push({ x: rnd(-14, 14), y: rnd(.3, 8), z: rnd(-90, 10) });
const RN = MOB ? 900 : 2200;
const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(.03, 1.2), new THREE.MeshBasicMaterial({ map: TX.rainStreak(), transparent: true, depthWrite: false, opacity: 0, fog: false, color: 0xdfe9f5 }), RN);
rain.frustumCulled = false; scene.add(rain);
const rnData = []; for (let i = 0; i < RN; i++) rnData.push({ x: rnd(-25, 25), y: rnd(0, 22), z: rnd(-60, 12), v: rnd(14, 18) });
const sparkGeo = new THREE.BufferGeometry(); const SPK = 420; const spkPos = new Float32Array(SPK * 3), spkVel = new Float32Array(SPK * 3), spkLife = new Float32Array(SPK);
const spkCol = new Float32Array(SPK * 3).fill(1); sparkGeo.setAttribute('position', new THREE.BufferAttribute(spkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(spkCol, 3));
const softDot = TX.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64);
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ map: softDot, vertexColors: true, size: .055, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
sparks.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min( gl_PointSize, scale * .008 );\n\t#include <logdepthbuf_vertex>'); };   // glowing grains, however near the lens
sparks.frustumCulled = false; scene.add(sparks); let spkI = 0;
// the ring of dust a hard landing drives out over the ground: soft on both sides
const dustRing = new THREE.Mesh(new THREE.RingGeometry(.35, 1, 40, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcfc6b6, transparent: true, opacity: 0, depthWrite: false, vertexColors: true, side: THREE.DoubleSide })); dustRing.visible = false; dustRing.renderOrder = 3; scene.add(dustRing);
{ const q = dustRing.geometry.attributes.position, c = new Float32Array(q.count * 4); for (let i = 0; i < q.count; i++) c.set([1, 1, 1, Math.abs(Math.hypot(q.getX(i), q.getZ(i)) - .675) < .05 ? 1 : 0], i * 4); dustRing.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
const _sc = new THREE.Color();
function burst(x, y, z, n, spread, col, run = 0) {   // run: m/s they fly on along the way, or at speed they are gone behind the camera before they are seen
  _sc.set(col || 0xffc070);
  for (let i = 0; i < n; i++) { const k = spkI++ % SPK; spkCol[k * 3] = _sc.r; spkCol[k * 3 + 1] = _sc.g; spkCol[k * 3 + 2] = _sc.b; spkPos[k * 3] = x; spkPos[k * 3 + 1] = y; spkPos[k * 3 + 2] = z; spkVel[k * 3] = fxRnd(-1, 1) * spread; spkVel[k * 3 + 1] = fxRnd(.5, 2) * spread; spkVel[k * 3 + 2] = fxRnd(0, 2) * spread - run * fxRnd(.6, 1); spkLife[k] = fxRnd(.3, .7); }
}
const spray = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: softDot, color: 0xdfe6ee, size: .05, transparent: true, opacity: .3, depthWrite: false }));
const SPR = 300, sprPos = new Float32Array(SPR * 3), sprVel = new Float32Array(SPR * 3), sprLife = new Float32Array(SPR); let sprI = 0;
spray.geometry.setAttribute('position', new THREE.BufferAttribute(sprPos, 3)); spray.frustumCulled = false; scene.add(spray);

/* ================= game state ================= */
let rideFrom = CO.START;   // where this ride began: the distance on screen counts from there
let mode = 'load', dist = 0, speed = 24, batt = 100, coffee = 0, score = 0, T = 0, zi = -1;
let stop = 0, ringAt = null;   // stop: a blink of near standstill as something hits hard; ringAt: the dust ring of a hard landing
let boost = 0, gauge = 0, combo = 0, slow = 0, shake = 0, flash = 0, hitFx = 0, warnT = 0, warnTxt = '', warnS = 0, pops = [];   // warnS: the side it comes from (-1 left, 1 right)
// a pick-up shows round the edge of the screen and as its icon flying to its gauge, never as words across the road
let fly = [], edge = 0, edgeC = '#fff', tags = [];
const GA = new Gauge(), BWARN = new Warn(); let battC = '#c8f25a'; const pulse = { batt: 0, helmet: 0, coffee: 0 }, hudT = { batt: [0, 0], helmet: [0, 0], coffee: [0, 0] }, _vf = new THREE.Vector3();
const hudLog = location.hash === '#dev' ? [] : null;   // dev only: where the notices were drawn
function gotItem(k, g, c) {
  if (k === 'coffee' && fly.reduce((n, f) => n + (f.k === k), 0) > 2) { pulse.coffee = 1; return; }   // three cups on their way at once are enough to look at
  const v = g.getWorldPosition(_vf), w = BEND.put(v.x, v.y, v.z); v.set(w.x, w.y, w.z).project(cam);
  fly.push({ k, x: (v.x * .5 + .5) * HW, y: (-v.y * .5 + .5) * HH, t: 0 }); edge = k === 'coffee' ? Math.max(edge, .3) : 1; edgeC = c;
}
let fullNoted = false;   // the "boost ready" line has been shown for this fill of the gauge
let weather = 'clear', wet = 0, rainAmt = 0, cloudAmt = .2, weatherNext = 900, thunderT = 0;
let nextObs = 0, nextItem = 0, nextOncoming = 0, nextOurs = 0;
const P = { x: 0, vx: 0, y: 0, vy: 0, air: false, jumps: 0, lean: 0, shield: false, inv: 0, steer: 0, brake: 0, cx: 0, ax: 0, vxWas: 0, ex: 0, sv: 0, sa: 0, gy: 0, yaw: 0, indoor: false, walk: false };
let rider = null, lobbyNear = null, lobbyBusy = false;
// tricks, rails, carving, the chain and the flow (js/moves.js), and what there is to ride them on (js/lines.js).
// air: seconds since the wheels left the ground; rail: the one being ridden; kick: m/s a carve, a clean landing or a slipstream has thrown in
const MV = new Moves(); let LN = null;
const SL = new Slide(), PUSH = new Push(), CN = new Corners(cornersOf(TURNS), LOOP);   // round a square corner: the back wheel out, on purpose; and the pace each can be taken at
const SAD = new Saddle();   // the rider's body, alive on the scooter
// what the body does besides: hands and feet let go, body and scooter part and come together (js/airmoves.js). Pictures only: nothing of the ride asks it, chance is
// never the ride's own. BM: the last trick shown, whether this flight has had its accent, what is waiting to be shown and since when; rival: the other rider's
const AM = new AirMoves({ rnd: () => fxRnd(0, 1), calm: matchMedia('(prefers-reduced-motion: reduce)').matches }), BM = { trick: '', done: 0, due: null, at: 0, quiet: 0, v: 0, acc: 0, want: 0, looked: 0, arm: 9 };
const RVM = new AirMoves({ rnd: () => fxRnd(0, 1), calm: AM.calm }); let rvAir = false;
// the air of the place ridden through (js/roomair.js): its echo and its small sounds, and how shut in it is (0..1), said back for the wind and the music
const SMALLS = new RA.Beat(), AIRC = { v: [0, 0, 0], shut: 0 };
function airNow(dt) {
  const on = mode === 'play' && !AIR.k, r = on && CO.roomsOn() ? CO.roomAt(dist) : null, a = RA.at(r, r && RM.roofAt(dist + 2) < 30 ? 0 : 1), shut = a.shut; A.air(a, on);
  if (on && (shut > .4) !== (AIRC.shut > .4)) shut > .4 ? A.SFX.shutIn() : A.SFX.openUp(); AIRC.shut = shut;
  const k = on ? SMALLS.step(dt, r && r.id) : null; if (k) A.SFX.small(k, Math.random() < .5 ? -1 : 1); return shut;
}
// another rider on the way through the rooms (js/rival.js): shows the way for a while, then can be passed
const RV = new Rival(), RVC = [['#b8452c', '#20242c'], ['#2f56a0', '#f2c230'], ['#d49a22', '#e9ecef'], ['#3d7d50', '#ff7a66'], ['#6d4fb8', '#58b8f0']]; let rvR = null, rvL = null, rvWon = 0, rvN = 0, rvSaid = false, rvAt = -1e9, rvBox = []; const rvF = { g: null, faded: null };
const RVE = { get d() { return dist; }, get x() { return P.x - P.cx; }, get y() { return P.gy + P.y; }, get v() { return speed; }, get hw() { return CO.phw(RV.d); }, floor: d => CO.py(d), gap: d => RM.leap(d), curve: d => bends() ? bends().curve(d) : 0,
  // what stands or moves in the next 24 m before it, by distance and place across
  scan(d) {
    rvBox.length = 0; for (const o of dyn) { if (o.dead || o.t === 'item' || o.t === 'decor' || o.t === 'ramp') continue; const q = dist - o.g.position.z; if (q > d - 1 && q < d + 26) rvBox.push([q, o.g.position.x - CO.px(q), (o.g.userData.len || 1) / 2 + .9, (o.g.userData.w || .8) / 2 + .62]); }
    for (const o of scenery) { const cs = o.userData.cols; if (cs && !o.userData.ghost && Math.abs(o.position.z - (dist - d)) < 90) for (const c of cs) { const q = dist - o.position.z - (c.z || 0); if (q + c.hz > d - 1 && q - c.hz < d + 24) rvBox.push([q, o.position.x + (c.x || 0) - CO.px(q), c.hz + .5, c.hx + .5]); } }
  },
  bad(d, x) { let n = 0; for (const b of rvBox) if (Math.abs(b[0] - d) < b[2] && Math.abs(b[1] - x) < b[3]) n++; return n; } };
function rivalStep(dt) {
  if (!CO.roomsOn() || !AS.rig) return RV.off(); if (!RV.on) { const m = rivalMeets(dist, LOOP); if (m && m.at !== rvAt) { rvAt = m.at; RV.begin(m.at, m.end, rvN++, m.k); if (rvR) rvR.wear?.(...RVC[RV.n % RVC.length]); } return; }
  const e = RV.step(dt, RVE); if (!e) return;
  if (e === 'met' && !first && !rvSaid) { rvSaid = true; tell('체크무늬 줄까지 경주!', 3); } if (e === 'passed') { fill(.1); A.SFX.sling(); camPunch = Math.max(camPunch, .5); } if (e === 'back') A.SFX.pass(1, Math.sign(RV.x - P.x + P.cx) || 1);
  if (e === 'won') { gain(6000); fill(.5); charge(3); A.SFX.best(); camPunch = 1; due('fist'); pop('내가 먼저! +6,000', '#ffd23f', 1.2); rvWon++; } if (e === 'lost') { RVM.play('fist'); A.SFX.pass(1.2); pop('라이벌이 먼저!', '#ffb09a', 1.1); }
  if (e === 'knock' && !P.fall) { const s = Math.sign(P.x - P.cx - RV.x) || 1; P.vx += s * 3; RD.wob = Math.max(RD.wob, .5); shake = Math.max(shake, .2); A.SFX.block(); }
}
// it answers the player's leaps with moves of its own, never the one they have just done
function rivalMoves(dt) {
  if (window.__nomoves) { RVM.rest(); return RVM.out; } let t = 0; if (RV.air) { const q = RM.leap(RV.d); for (t = .04; t < 2.4; t += .04) if (RV.vy < 20 * t && RV.y + RV.vy * t - 10 * t * t <= CO.py(RV.d + RV.v * t)) break; if (q) t = Math.max(t, q.left / Math.max(10, RV.v)); }
  if (RV.air && !rvAir) RVM.begin('rival', { left: t, not: AM.now || AM.last.second }); rvAir = RV.air; return RVM.step(dt, t, { high: RV.air ? RV.y - CO.py(RV.d) : 9 });
}
// overtaken, it is between the lens and the rider for a moment: thinned out as far as it is in the way, all but gone where it would fill the picture
function rivalFade(x, z) {
  const c = cam.position, t = (z - viewZ) / Math.max(1, c.z - viewZ), off = Math.abs(x - lerp(P.x, c.x, clamp(t, 0, 1))), near = smooth(clamp((t - .4) / .35, 0, 1));
  fadeCar(rvF, t < .1 || mode !== 'play' ? 1 : 1 - smooth(clamp((t - .1) / .25, 0, 1)) * (.68 + .22 * near) * Math.max(near, 1 - smooth(clamp((off - .8) / .7, 0, 1))));
}
function rivalShow(dt) {
  if (rvL || RV.on) { const z = dist - RV.line + viewZ, on = z < 12 && z > -260; if (on && !rvL) { rvL = raceLine(CO.phw(RV.line)); scene.add(rvL); warm(rvL); } if (rvL) { rvL.visible = on; if (on) { rvL.position.set(CO.px(RV.line), CO.py(RV.line), z); rvL.rotation.y = -Math.atan(CO.slopeX(RV.line)); } } }   // the line they race to
  if (!RV.on) { if (rvR) rvR.root.visible = rvR.blob.visible = false; return; } if (!rvR) { rvR = ACT.Rider.another(); rvR.wear?.(...RVC[RV.n % RVC.length]); scene.add(rvR.root, rvR.blob); rvR.root.rotation.order = 'YXZ'; warm(rvR.root); rvF.g = rvR.root; fadeCar(rvF, .5); compileFor(rvR.root); fadeCar(rvF, 1); /* the see-through one as well: it stands in no picture yet, so it is made here */ }
  const r = rvR.root, z = dist + viewZ - RV.d, g = CO.py(RV.d); r.visible = z < 7 && z > -330; rvR.blob.visible = r.visible; if (!r.visible) return;
  const bk = RM.bankAt(RV.d, RV.x); r.position.set(CO.px(RV.d) + RV.x, RV.y + bk[0], z); RV.pit = (RV.pit || 0) + ((RV.air ? clamp(RV.vy * .02, -.2, .25) : Math.atan(bedSlope(CO.py, RV.d))) - (RV.pit || 0)) * Math.min(1, dt * 14); r.rotation.set(RV.pit, RV.yaw - Math.atan(CO.slopeX(RV.d + 2)), RV.lean + Math.atan(bk[1]) * .9);
  rivalFade(r.position.x, z); rvR.blob.position.set(r.position.x, g + bk[0] + .022, z); rvR.blob.rotation.set(0, RV.yaw, Math.atan(bk[1]) * .9); rvR.blob.scale.set(.8, 1, 1.9); if (z > -90) rvR.pose(dt, { am: rivalMoves(dt), wheels: !RV.air, lean: RV.lean, airborne: RV.air, boost: false, crouch: clamp((RV.v - 12) / 46, 0, .3) * (1 - .45 * Math.abs(RV.slide)) + (RV.air ? .12 : 0), push: clamp(RV.vx / 7, -1, 1), slide: RV.slide, low: tuckAt(RV.v) * (1 - Math.abs(RV.slide)), sway: Math.sin(T * 1.3 + 2) * .016 });
}
const RD = { air: 0, big: 0, rail: null, kick: 0, draft: 0, wob: 0, railT: 0, bankT: 0, bank: null, spk: 0, sent: 0 };
// the ride so far: metres ridden (a retried event counts them again), metres since the last boost, falls and when the last one was, the lap
const RS = { m: 0, eco: 0, dry: 0, falls: 0, lap: 1, clean: 0, sips: 0 }, FC = new Falls();
// a retried event earns no points and no battery: only a better medal pays (js/events.js prize), and its road costs what any road costs
const again = () => run && run.again, gain = v => { if (!again()) score += v; }, charge = v => { if (again()) return; batt = Math.min(100, batt + v); if (!run || run.ev) { pulse.batt = 1; battC = GAIN_C; } }, GAIN_C = '#c8f25a', LOSS_C = '#ff5a6e', lose = v => { batt = Math.max(Math.min(1, batt), batt - v); pulse.batt = 1; battC = LOSS_C; fly.push({ k: 'batt', v: -v, x: HW / 2, y: HH * .62, t: 0 }); };   // battC: what the gauge flashes in, lime for more and red for less; (no gauge on a mission)
const FILL = .4, fill = v => { if (!(boost > 0)) gauge = Math.min(1, gauge + v * FILL); };   // the boost gauge: nothing while boosting
const linesOn = () => LN && (roomRide || (!run || run.ev) && !zoneRide) && !TW.active() && !CR.busy;   // an event has them too; zoneRide: a mission's street is laid out before its run begins
const GRAV = () => P.air && RD.big ? 15 : 20;
const landIn = () => { const g = GRAV(), h = Math.max(0, P.y); return (P.vy + Math.sqrt(Math.max(0, P.vy * P.vy + 2 * g * h))) / g; };   // seconds until the wheels are down
// a trick asked for by a key or a flick; not begun when the ground is too near for it
function trick(k) {
  if (mode !== 'play' || !P.air || P.walk || !trickFits(MV.T[k].t, MV.now ? (1 - MV.u) * MV.T[MV.now].t : 0, landIn())) return false;
  if (!MV.trick(k)) return false; A.SFX.whoosh(k === 'flip' ? 1.3 : 1, k === 'spinL' ? -1 : k === 'spinR' ? 1 : 0); return true;
}
// seconds until the wheels are down, over ground that rises and falls and over a gap
function airLeft() {
  if (!P.air || RD.rail) return 0; if (!CO.roomAt(dist)) return landIn(); const g = GRAV(), y = P.gy + P.y, q = RM.leap(dist); let t = .04;
  for (; t < 2.4; t += .04) if (P.vy < g * t && y + P.vy * t - g / 2 * t * t <= CO.py(dist + speed * t)) break; return q ? Math.max(t, q.left / Math.max(10, speed)) : t;
}
// what stands or moves in the rider's way between a and b seconds from now, no more than w m to the side of them
function inTheWay(a, b, w) {
  const z0 = speed * a - 2, me = P.x - P.cx, hit = (z, v, x, hz, hx) => { const q = -z + v * a; return q + hz > z0 && q - hz < speed * b && Math.abs(x - CO.px(dist - z) - me) < hx + w; };   // along the way, wherever it swings
  for (const o of dyn) { if (o.dead || o.hid || o.t === 'item' || o.t === 'decor' || o.t === 'ramp') continue; const p = o.g.position, D = DIM[o.t], u = o.g.userData; if (hit(p.z, o.v || 0, p.x, (u.len || D && D[1] * 2 || 1) / 2, (u.w || D && D[0] * 2 || .8) / 2)) return true; }
  for (const o of scenery) { const cs = o.userData.cols; if (cs && !o.userData.ghost && o.position.z < 14 && o.position.z > -speed * b - 90) for (const c of cs) if (hit(o.position.z + (c.z || 0), 0, o.position.x + (c.x || 0), c.hz, c.hx)) return true; } return false;
}
// big air enough to send the scooter ahead and go after it, and a clear second to come down into: no corner, nothing to avoid, no rail and no roof on the way
// Returns what is against it, or ''
function noSend() {
  const t = airLeft(), d = dist + speed * t; if (!(RD.big || RD.far) || t < .83) return 'short';
  if (CO.roomsOn() ? CN.next(d, speed * .9) : Math.abs(sideG(d)) > 6) return 'corner'; if (CO.roomsOn() && headroom(RM.roofAt, CO.py, dist) < P.y + 2.6) return 'roof';
  for (const r of LN.near()) if (r.d + r.len > dist && r.d < d + 4 && Math.abs(CO.px(r.d) + r.off - P.x) < 2) return 'rail'; return inTheWay(t - .1, t + 1, .9) ? 'way' : '';
}
const withPts = (t, p) => run && !run.ev ? t : `${t} +${p}`;   // points say nothing on a mission: there it is seconds
function moveEvent(e) {
  if (e.k === 'charge') { A.SFX.charge(e.level); if (e.level > 1) try { navigator.vibrate?.(8); } catch (x) { } }
  else if (e.k === 'carve') { RD.kick = Math.max(RD.kick, e.kick); fill(.03 * e.level); A.SFX.carve(e.level); A.SFX.chain(MV.n); burst(P.x, P.gy + .08, .5, 14 * e.level, 1.6, CARVE_COL[e.level]); FEEL.z.kick(.5 * e.level * CALM); if (e.level > 1) pop(withPts(MV.last, e.pts), '#7ff0ff', 1.1); }
  else if (e.k === 'turned') A.SFX.turned(MV.done.length);
  else if (e.k === 'bank') { gain(e.pts); e.sec = run ? MS.bank(run, e.n) : 0; goal('chain', e.n); RD.bank = e; RD.bankT = 1.5; if (e.n > 2) A.SFX.bank(Math.min(8, e.n)); }
}
// a corner slid round: a push out of it, and its points in the chain
function slidOut(e) {
  RD.kick = Math.max(RD.kick, e.kick); fill(.04 * e.level); const pts = MV.add('slide', e.level > 1 ? '코너 슬라이드!' : '코너 슬라이드', e.pts); A.SFX.carve(e.level + 1); A.SFX.chain(MV.n); FEEL.z.kick(.8 * e.level * CALM);
  burst(P.x, P.gy + .08, .5, 16 * e.level, 1.8, CARVE_COL[e.level]); if (e.level > 1) { pop(withPts(MV.last, pts), '#7ff0ff', 1.15); try { navigator.vibrate?.(14); } catch (x) { } }
}
function slideFx(dt) {   // rubber on the ground: its sound, its dust
  const on = SL.on > .35 && SL.drag > 0; if (on !== !!RD.skid) { RD.skid = on; if (!on && !RD.rail && !RD.kerbOn) A.SFX.grind(0); } if (!on) return;
  if (!RD.rail && !RD.kerbOn) A.SFX.grind(5, speed); RD.spk -= dt; if (RD.spk <= 0) { RD.spk = .028; burst(P.x - SL.dir * .34, P.gy + .07, .46, 5, 1.5, 0xd9d2c4, speed * .7); }
}
const OR = new Orders();
const EV_BUSY = d => EV.busy(RIDE.cur, d) || !RIDE.cur && RIDE.next && EV.busy(RIDE.next.def, d - RIDE.next.off);   // where nothing of the lines may be put: an event's own pieces
const CARVE_COL = [0xffc070, 0x66c8ff, 0xffa030, 0xff5ad0];
function landed(vy) {
  const leapt = RD.big || RD.far, flown = AM.landed(), e = MV.land(RD.air, s => called(s, flown)), hard = Math.min(1, -vy / 14), t = e.k === 'land' && !P.walk && touchdown(vy, P.vx, RD.air, RD.big || RD.far); RD.air = 0; RD.big = RD.far = RD.sent = 0; RD.landT = .4;
  if (e.k === 'wobble') { RD.wob = 1; RD.kick = 0; speed *= .72; A.SFX.wobble(); shake = Math.max(shake, .5); FEEL.r.kick(.35 * CALM); if (e.lost) pop('착지 실패 · 연속 끊김', '#ff8a6a', 1.1); burst(P.x, P.gy + .1, .3, 30, 1.8); }
  else if (e.k === 'clean') { goal('flip', e.n); RD.kick = Math.max(RD.kick, 4 + e.n * 1.5); fill(.16 + .08 * e.n); A.SFX.clean(e.n); A.SFX.chain(MV.n); pop(withPts(e.name, e.pts), '#ffd23f', 1.35); FEEL.z.kick(1 * CALM); burst(P.x, P.gy + .1, .3, 34, 2.2, 0xffe2a0); }
  if (t && t.kick) { RD.kick = Math.max(RD.kick, t.kick); fill(.05); A.SFX.clean(1); FEEL.z.kick(.8 * CALM); }   // set down straight after a big leap: it pushes on
  else if (t) { speed *= t.keep; RD.wob = Math.max(RD.wob, t.wob); RD.kick = 0; A.SFX.wobble(); shake = Math.max(shake, .2); FEEL.r.kick(-Math.sign(P.vx) * .08 * CALM); }
  if (hard > .6) { if (leapt && e.k !== 'wobble' && BM.arm > 12) { due('shake', .4); BM.arm = 0; } burst(P.x, P.gy + .08, .2, 26, 2.4, 0xe8dcc4); try { navigator.vibrate?.(18); } catch (x) { } }
}
// the rails near the rider: caught from the air, or ridden onto over their sloped ends; held to the end, a jump, or a hard steer away
function railStep(dt, dz) {
  const h = P.gy + P.y;
  if (RD.rail) {
    const r = RD.rail, u = dist - r.d, away = Math.abs(P.vx) > 3.2 && Math.sign(P.vx) === -Math.sign(r.off) ? RD.railT += dt : RD.railT = 0;
    const x = CO.px(dist) + r.off; if (u > r.len - .6 || away > .16) { railOff(away > .16 ? 4.2 : 5.6); return; }
    RD.railE *= Math.exp(-dt * 12); P.y = CO.py(dist) + railTop(r, u) - P.gy + RD.railE; P.vy = 0; P.air = true; P.jumps = 0; RD.air = 0; P.x += (x - P.x) * Math.min(1, dt * 14);
    RD.spk -= dt; if (RD.spk <= 0) { RD.spk = .03; burst(P.x, P.gy + P.y + .03, .42, 3, 1.5, r.kind === 'log' ? 0xd8b080 : 0xffc060); }
    A.SFX.grind(r.kind === 'log' ? 2 : 1, speed); FEEL.r.kick(fxRnd(-.02, .02) * CALM); return;
  }
  for (const r of LN.near()) {
    const u = dist - r.d; if (u < -.2 || u > r.len - 3) continue; const x = CO.px(dist) + r.off, top = CO.py(dist) + railTop(r, u);
    const front = r.made && u < 2.4 && !P.air && Math.abs(P.x - x) < .75, over = P.air && RD.air > .1 && railCatch({ x, y: top }, P.x, h, P.vy, 1.05);
    if (front || over) { if (MV.now) landed(P.vy); RD.rail = r; RD.railT = 0; RD.railE = h - top; MV.grindOn(r.name); P.vy = 0; P.air = true; A.SFX.railOn(); shake = Math.max(shake, .16); burst(P.x, h + .05, .3, 16, 2, 0xffd890); try { navigator.vibrate?.(12); } catch (x) { } return; }
  }
}
// the ramps near the rider: a mission's own and the street's. z: how far past its lip, x: its axis there, sl: how far that swings a metre
const _rq = [];
function rampsNear(dz) { _rq.length = 0; for (const o of dyn) if (o.r) { const z = o.g.position.z + dz; if (z > -14 && z < 12) _rq.push({ o, r: o.r, z, x: o.x, sl: o.sl || 0 }); } MFX.ramps(_rq, dist); return _rq; }
// wheels on a ramp climb it, and leave it at the lip; its sides are as solid as they look
function rampStep(dt, dz) {
  const was = RD.ramp; RD.ramp = null; if (RD.rail) return;
  for (const q of rampsNear(dz)) {
    const { r, z } = q, u = r.len + z, x = q.x + q.sl * z, dx = P.x - x, on = was && was.o === q.o; if (u <= 0 || (z > 0 && !on)) continue;
    if (z > 0) { if (Math.abs(dx) < r.hit + .3) { P.y = r.h; leap({ ...q, z: 0 }, 1); return; } continue; }
    if (Math.abs(dx) >= r.hit) continue; const y = rampY(r, u); q.y = y;
    if (P.air ? P.y <= y && (P.y > y - .6 || P.vy < 0) : on || y < .4) { RD.ramp = q; if (!P.air) { P.y = y; P.vy = 0; } return; }   // out of the air: the landing itself is stepIn's
    if (P.y < y - .1) { const s = Math.sign(dx) || 1; P.x = x + s * r.hit; if (P.vx * s < 0) P.vx = 0; }
  }
  if (was && !P.air && P.y > .05) { P.air = true; P.jumps = 1; P.vy = 0; RD.air = 0; RD.big = 0; }   // over its side
}
/* ---------- what the body shows (js/airmoves.js) ---------- */
// how much higher than the ride has them the body may go: less from a fifth of a second before a low ceiling, so that it is down when it comes
function overhead() {
  if (!CO.roomAt(dist)) return 9; const g = P.air && !RD.rail ? GRAV() : 0, y = P.gy + P.y; let m = headroom(RM.roofAt, CO.py, dist) - P.y;
  for (let t = .04; t < .21; t += .04) { const d = dist + speed * t, top = RM.roofAt(d); if (top !== undefined) m = Math.min(m, CO.py(d) + top - (y + P.vy * t * (g ? 1 : 0) - g / 2 * t * t) + t * 2.4); } return m - 1.75;
}
const steady = lean => Math.abs(P.lean) < lean && Math.abs(P.sv) < 4.2 && !(SL.on > .1), show = pool => { const o = { left: airLeft() }; return window.__nomoves ? null : AM.begin(pool, o) || AM.begin('tweak', o); };
const due = (k, after = .1) => { BM.due = k; BM.at = -after; };   // to be shown as soon as the wheels are down and the hands are free; forgotten after a second and a half
function bodyMoves(dt) {
  if (mode === 'pause') return AM.out; if (mode !== 'play' || window.__nomoves) { AM.rest(); return AM.out; }
  const left = airLeft(), on = !P.air && !P.walk && !RD.rail && !RD.ramp, m = AM.now && BODY[AM.now], tag = MV.now ? MV.now + MV.done.length : ''; BM.quiet = AM.busy ? 0 : BM.quiet + dt; BM.arm += dt; BM.acc += (clamp((speed - BM.v) / Math.max(dt, .001), -20, 20) - BM.acc) * Math.min(1, dt * 6); BM.v = speed;
  if (tag !== BM.trick) { BM.trick = tag; const k = { send: RD.sent ? ['third'] : ['send', 'third'], grab: ['third'] }[MV.now]; if (k) { if (AM.now !== 'send') AM.after(k, { left, side: k.length > 1 ? airSide : 0 }); } else if (MV.now) AM.gather(); }   // to the side the camera has gone to, where the gap between the two is seen
  if (P.air && !RD.rail) { if (m && !m.air && AM.now !== 'mount') AM.gather(); else if (!m && !BM.done && !MV.now && RD.air > .22 && RD.air + left > 1.05) { BM.done = 1; show('leap'); } }
  else {
    BM.done = 0; if (m && !m.air && AM.now !== 'mount' && !(on && steady(.3))) AM.gather();
    if (AIR.k) BM.at = Math.min(BM.at, -.5); if (BM.due) { BM.at += dt; if (BM.at > 1.5) BM.due = null; else if (BM.at > 0 && on && !AM.busy && steady(.24)) { AM.play(BM.due, { n: 2 }); BM.due = null; } }
    else if (on && !AM.busy && steady(.2)) {
      const foe = RV.on && (RV.phase === 'behind' || RV.phase === 'up') && RV.d - dist < -1.2 && RV.d - dist > -9;
      if (!foe) BM.looked = 0; else if (!BM.looked && BM.quiet > .5 && !inTheWay(0, 1.2, .8)) { BM.looked = 1; AM.play('glance', { side: Math.sign(P.x - P.cx - RV.x) || 1 }); }
      if (!AM.busy && !(boost > 0) && BM.acc > 1.6 && speed < Math.min(30, BM.want - 5) && BM.quiet > 2.5) AM.play('kick', { n: speed < 14 ? 3 : 2 });
      if (!AM.busy && BM.quiet > 6 && speed > 18 && CO.phw(dist) > 1.6 && !CN.next(dist, speed * 2.6) && !inTheWay(0, 2.4, 1)) AM.begin('clear');
    }
  }
  const o = AM.step(dt, left, { room: overhead(), high: P.air ? P.y : 9 });
  if (AM.cue) A.SFX.scuff(); if (AM.caught) { const k = BODY[AM.caught], big = k && k.air || AM.caught === 'mount'; A.SFX.slap(big ? 1 : .4); if (big) { SAD.knees.kick(.02); FEEL.y.kick(-.06 * CALM); } }
  return o;
}
// off a ramp. k: how far up it (1 the lip)
function leap(q, k) {
  const { o, r } = q, v = clamp(speed / 17, .3, 1); if (P.fall) { RD.ramp = null; P.vy = 1; return; } RD.ramp = null; P.vy = (k < 1 ? Math.max(7.6, r.up * (.55 + .45 * k)) : r.up) * v; P.air = true; P.jumps = 1; RD.air = 0; RD.big = r.G === 15 && k > .5 ? 1 : 0; RD.lip = 1; RD.rail = null; if (P.walk) { P.vy = 1; return; } A.SFX.ramp(); o.used = 1;
  if (o.line) { MV.add('ramp', o.big ? '대점프' : '점프', o.big ? 60 : 30); FEEL.y.kick(-.4 * CALM); shake = Math.max(shake, .2); burst(P.x, P.gy + P.y + .1, .4, 24, 2, 0xffe0a0); if (o.big) try { navigator.vibrate?.([14, 20, 24]); } catch (x) { } } else { pop('점프대!', '#ffd23f'); gain(30); }
}
function railOff(vy) {
  const e = MV.grindOff(), r = RD.rail; RD.rail = null; RD.air = 0; A.SFX.grind(0); P.vy = vy; P.air = true; P.jumps = 1; P.y += .02; P.vx = -Math.sign(r.off) * 1.6;
  if (e) { goal('grind', e.m); fill(.05 + e.m * .004); RD.kick = Math.max(RD.kick, 2 + e.m * .06); A.SFX.chain(MV.n); pop(`${e.name} 그라인드 ${Math.round(e.m)}m +${e.pts}`, '#ffd23f', 1.2); }
}
// tucked in close behind a vehicle its wake draws the rider along; pulled out from behind it after long enough, it slings them past
function draftStep(dt) {
  let v = null; if (!P.air && speed > 12) for (const o of dyn) { const z = -o.g.position.z, u = o.g.userData; if ((o.t === 'car' || o.t === 'taxi' || o.t === 'bus') && !o.dead && !o.hid && z > 2 && z < 15 + u.len / 2 && Math.abs(o.g.position.x - P.x) < 1.05) { v = o; break; } }
  if (v) { RD.draft = Math.min(1.2, RD.draft + dt * (v.t === 'bus' ? 1.5 : 1.1)); fill(dt * .05); RD.dv = v; }
  else if (RD.draft > 0) { const o = RD.dv; if (RD.draft > .55 && o && !o.passed && !o.dead && pulledOut({ z: -o.g.position.z, dx: Math.abs(o.g.position.x - P.x), vx: P.vx, half: o.g.userData.len / 2 })) { const p = MV.add('draft', '뒤따라 달리기', 80); RD.kick = Math.max(RD.kick, 5.5); A.SFX.sling(); A.SFX.chain(MV.n); FEEL.z.kick(.8 * CALM); pop(`뒤따라 달리기 +${p}`, '#9affd0', 1.15); } RD.draft = 0; RD.dv = null; }
}
const camPos = new THREE.Vector3(0, 2, 5), camLook = new THREE.Vector3();

/* ================= input ================= */
const keys = {};
addEventListener('keydown', e => {
  if (!$('result').hidden) { if (!e.repeat && resultKey(e.code)) e.preventDefault(); return; }
  if (!$('card').hidden) { if (e.code === 'Escape') cardBack(); else if (['Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) cardGo(); } return; }
  if (!$('missions').hidden) { if (e.code === 'Escape') $('mBack').click(); return; }
  if (!$('looks').hidden) { if (e.code === 'Escape') $('lookBack').click(); return; }
  if (!$('zones').hidden) { if (e.code === 'Escape') $('zBack').click(); return; }
  if (diving()) { if (!e.repeat) airSkip(); e.preventDefault(); return; }
  if (CR.busy && mode === 'play') { e.preventDefault(); if (!e.repeat) CR.skip(); return; }   // the coffee run: any key skips its cinematic
  if (e.code === 'KeyM') { toggleMusic(); return; }
  if (e.code === 'KeyT' && !e.repeat) { setAuto(!auto); return; } // TEMP(dev)
  if (mode === 'lobby') { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyE' || e.code === 'Escape') exitLobby(); keys[e.code] = 1; return; }
  if (e.code === 'KeyP' && !e.repeat && (mode === 'play' || userPause)) { setPause(!userPause); return; }
  if (userPause) { if (e.code === 'Escape') setPause(false); return; }
  if (e.code === 'KeyE' && mode === 'play') { enterLobby(); return; }
  keys[e.code] = 1;
  if (mode === 'play') {
    if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) P.walk ? setWalk(false) : jump(); }
    if (P.air && !P.walk && !e.repeat && !RD.rail) { const k = { ArrowLeft: 'spinL', KeyA: 'spinL', ArrowRight: 'spinR', KeyD: 'spinR', ArrowDown: 'flip', KeyS: 'flip' }[e.code]; if (k) trick(k); }
    else if (['ArrowDown', 'KeyS'].includes(e.code) && !e.repeat && !(RD.landT > 0)) setWalk(!P.walk);   // just landed: it was meant for a flip
    if (['ShiftLeft', 'ShiftRight', 'KeyB'].includes(e.code)) { e.preventDefault(); useBoost(); }
    if (e.code === 'KeyQ' && !e.repeat) ringBell();
    if (e.code === 'KeyR' && !e.repeat) RIDE.retry();   // the event's strip: once more from its start
    if (e.code === 'KeyC' && !e.repeat) TW.photo();
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD', 'KeyS'].includes(e.code)) e.preventDefault();
  } else if (e.code === 'Space' && document.activeElement === document.body && (mode === 'title' || mode === 'over')) { e.preventDefault(); if (!e.repeat && !run) start(); }   // a mission's end waits for its result screen
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });   // a key held while the window loses focus never sends its key-up
const boostEl = $('boostBtn'), bellEl = $('bellBtn'), photoEl = $('photoBtn'), pauseEl = $('pauseBtn'), BELLED = new Set(['pwalk', 'walker', 'waiting', 'jogger', 'shopper', 'ped', 'cyclist', 'dog']); let bellN0 = 0;
let touch = null, glide = null;
hud.addEventListener('pointerdown', e => { e.preventDefault(); if (diving()) return airSkip(); if (CR.busy) { CR.skip(); return; } if (mode === 'over') { overSkip(); return; }
  if (touch && touch.id !== e.pointerId && mode === 'play') { P.walk ? setWalk(false) : jump(); return; }   // a second finger down: a jump at once, the first one goes on steering
  hud.setPointerCapture(e.pointerId); touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), px: glide ? glide.x : P.x - P.cx, moved: 0 }; });   // (one set down while the last swipe is still being ridden goes on from where that one leads)
hud.addEventListener('pointermove', e => {
  if (!touch || touch.id !== e.pointerId) return;
  if (mode === 'lobby') { LB.joy.x = clamp((e.clientX - touch.x) / 70, -1, 1); LB.joy.y = clamp(-(e.clientY - touch.y) / 70, -1, 1); return; }
  if (mode !== 'play') return;
  if (touch.fell) { if (P.down > 0) return; touch.fell = 0; touch.x = e.clientX; touch.y = e.clientY; touch.px = P.x - P.cx; touch.jumped = touch.boosted = 1; }   // after a fall the finger steers from where the rider got up
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y, nowT = performance.now();
  touch.far = Math.max(touch.far || 0, Math.abs(dx), Math.abs(dy)); if (touch.far > 16) touch.moved = 1;
  // in the air a quick flick turns the rider (left, right: spin, down: flip, up: another jump, then a grab); the finger may stay down
  if (P.air && !RD.rail && !P.walk) {
    const q = touch.q || (touch.q = []); q.push([nowT, e.clientX, e.clientY, touch.steerX ?? touch.px]); while (q.length > 1 && nowT - q[0][0] > 130) q.shift(); if (nowT < (touch.rest || 0)) { touch.x = e.clientX; touch.y = e.clientY; touch.px = touch.steerX ?? touch.px; touch.q = []; return; }   // (the last of a flick)
    const fl = nowT > (touch.rest || 0) && flick(q);
    if (fl) { const to = q[0][3]; touch.rest = nowT + 230; touch.q = []; touch.moved = touch.jumped = touch.boosted = 1; fl === 'up' ? jump() : trick({ left: 'spinL', right: 'spinR', down: 'flip' }[fl]); touch.x = e.clientX; touch.y = e.clientY; touch.px = touch.steerX = to; return; }   // it goes on to where it was being steered before the flick
  } else if (touch.q) { touch.q = null; touch.x = e.clientX; touch.y = e.clientY; touch.px = touch.steerX ?? P.x - P.cx; touch.jumped = touch.boosted = 1; }
  { const k = 10 / box.clientWidth, lim = CO.phw(dist) + .12, raw = touch.px + dx * k; touch.steerX = clamp(raw, -lim, lim); if (raw !== touch.steerX) touch.x += (raw - touch.steerX) / k; touch.mt = nowT; }
  if (dy < -50 && !touch.jumped) { jump(); touch.jumped = 1; touch.moved = 1; }
  if (dy < 20 && dy > -20 && !P.air && touch.jumped && nowT - touch.t > 200) touch.jumped = 0;   // back at its height: the next swipe up jumps again without lifting the finger
  if (Math.abs(dy) > 40 && !(dy > 2 * Math.abs(dx)) || nowT - touch.t > 350) touch.boosted = 1;   // only one plain quick pull down, from where the finger was set, gets the rider off: steering that sags does not
  if (dy > 110 && !touch.boosted && !P.air && !(RD.landT > 0)) { setWalk(!P.walk); touch.boosted = 1; touch.moved = 1; }
});
const SLIP = 24, lift = (e, tap) => { if (!touch || touch.id !== e.pointerId) return; LB.joy.x = LB.joy.y = 0; const ms = performance.now() - touch.t, slip = touch.moved && touch.far <= SLIP && ms < 180 && !touch.jumped && !touch.fell; if (slip) touch.steerX = touch.px;   // a thumb that rolls a little as it taps still taps, and steers nowhere
  if (tap && mode !== 'lobby' && (slip || !touch.moved && ms < 350)) P.walk ? setWalk(false) : jump(); if (touch.steerX !== undefined && mode === 'play' && !P.walk) glide = { x: touch.steerX, t: .6 }; touch = null; };   // the rest of the way is still ridden, however long the finger lay there
hud.addEventListener('pointerup', e => lift(e, true));
hud.addEventListener('pointercancel', e => lift(e, false));   // the browser took the touch over: let go of the steering, no tap action
// the boost: a finger that lies still on its button fires it, at the latest after PRESS s; one that slides away steers, as anywhere else on the glass, and fires nothing
const PRESS = .09; let press = null; const fire = () => { press = null; useBoost(); };
boostEl.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: 0 }; try { boostEl.setPointerCapture(e.pointerId); } catch (_) { } });
boostEl.addEventListener('pointermove', e => { if (touch || !press || press.id !== e.pointerId || mode !== 'play' || Math.hypot(e.clientX - press.x, e.clientY - press.y) < 12) return;
  touch = { id: e.pointerId, x: press.x, y: press.y, t: performance.now(), px: glide ? glide.x : P.x - P.cx, moved: 1 }; press = null; try { hud.setPointerCapture(e.pointerId); } catch (_) { } });
boostEl.addEventListener('pointerup', e => { if (press && press.id === e.pointerId) fire(); }); boostEl.addEventListener('pointercancel', () => { press = null; });
$('bellBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ringBell(); });
$('photoBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TW.photo(); });
$('fsBtn').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await box.requestFullscreen(); } catch (e) { } };
$('lobbyBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mode === 'lobby' ? exitLobby() : enterLobby(); });
$('go').onclick = () => { if (!run) start(); }; $('again').onclick = () => { if (!run) start(); }; $('overHome').onclick = () => { if (!run) home('go'); }; $('overMissions').onclick = () => { if (!run) { document.body.classList.remove('over'); openZones(); } };   // a focused start button must not end a mission's result
let userPause = false;
// what a tap does, on the pause panel: on the ground, in the air, in big air
$('tapHelp').innerHTML = [[MOB ? '톡' : '스페이스', '점프'], [MOB ? '공중에서 톡' : '공중에서 스페이스', '한 번 더 뛰며 묘기'], [MOB ? '크게 날 때 톡' : '크게 날 때 스페이스', '킥보드 먼저 보내기'], [MOB ? '옆으로 휙' : '공중에서 ← →', '공중 돌기'], [MOB ? '아래로 휙' : '↓', '내려서 걷기']].map(([k, t]) => `<li><b>${L(k)}</b><span>${L(t)}</span></li>`).join('');
// 3, 2, 1, go (js/count.js): the picture stands still, no step is ridden and the mission's clock waits; heldV: the speed it sets off with again
const CT = new Count(), countEl = $('count'); let heldV = null, countT = 0;
function hold(beat) { if (heldV === null) { heldV = speed; speed = 0; } beat ? CT.go(beat) : CT.hold(); }
function letGo() { CT.stop(); countEl.hidden = true; if (heldV !== null) { speed = heldV; heldV = null; } }
function countTick(rdt) {
  if (CT.card) camIntro = 0; countT -= rdt; if (!CT.held && countT <= 0 && !countEl.hidden) countEl.hidden = true;
  const n = CT.tick(rdt); if (n === null) return; if (!n) letGo();
  countEl.textContent = n || L('출발!'); countEl.hidden = false; countEl.className = ''; void countEl.offsetWidth; countEl.className = n ? 'hit' : 'off'; countT = .6; A.tone(n ? 660 : 1320, n ? .12 : .4, 'square', .05);
  if (!n) { CT.since = 0; FEEL.z.kick(1.2 * CALM); }
}
function setPause(on) {
  if (CT.card) return;   // a card is up: nothing runs that could be paused
  if (on && mode === 'play') { userPause = true; mode = 'pause'; A.suspend(1); $('pauseOv').hidden = false; document.body.classList.add('paused'); pauseMap(); $('resume').focus(); $('perfLine').hidden = location.hash !== '#dev';
    // how the game is running here: the quality step (the top one the best), the frame rate, the size it draws at, its draw calls
    const c = R.domElement; $('perfLine').textContent = L(`화질 ${QUAL.length - QL}/${QUAL.length} · 초당 ${PF.fps ? Math.round(PF.fps) : '-'}프레임 · 해상도 ${c.width}×${c.height} · 드로콜 ${R.info.render.calls.toLocaleString('en-US')}회`); }
  else if (!on && userPause) { userPause = false; $('pauseOv').hidden = true; document.body.classList.remove('paused'); A.suspend(0); if (mode === 'pause') { mode = 'play'; last = performance.now(); if (!P.walk) hold(QUICK); } }
}
$('autoBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setAuto(!auto); }); if (/[?&]auto\b/.test(location.search)) setAuto(true); // TEMP(dev)
$('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setPause(!userPause); });
$('resume').addEventListener('click', () => setPause(false));
// the other two ways on from a pause: the same thing from its start, or out of it (a mission: back to its list). A free ride's record is kept
$('restart').onclick = () => { const m = run && !run.ev; closeRide(); setPause(false); if (m) { retryBusy = false; retryMission(); } else start(); };
$('quit').onclick = () => { const m = run && !run.ev && run.def.zone; if (!m) return quitRide(); setPause(false); toTitle(); openList(m); };
function closeRide() { if (run && !run.ev) return; run = null; REC.add(Math.floor(score)); goal2(); mode = 'pause'; }
if (!box.requestFullscreen) $('fsBtn').hidden = true;   // an iPhone's browser has none
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.suspend(1); if (mode === 'play') setPause(true); } else if (!userPause) A.suspend(0); });

function jump() {
  if (mode !== 'play' || P.fall || CT.held) return; if (!auto) tut.tap = true;
  if (RD.rail) { railOff(8.4); A.SFX.jump(); return; }
  if (RD.ramp && !P.walk) { leap(RD.ramp, clamp((RD.ramp.r.len + RD.ramp.z) / RD.ramp.r.len, 0, 1)); return; }   // on a ramp: off it here, the higher up the higher
  if (!P.air) { P.vy = 7.6 + clamp(RD.gv || 0, -3, 6); SAD.jumped(); P.air = true; P.jumps = 1; RD.air = 0; RD.big = 0; RD.lip = 0; A.SFX.jump(); goal('jump'); show(steady(.55) ? 'hop' : 'tweak'); }
  else if (P.jumps < 2 && !(RD.big && P.vy > 2)) { P.vy = Math.max(P.vy, 6.8); P.jumps = 2; RD.lip = 0; A.SFX.jump2(); if (!MV.now) { RD.sent = !!RD.far && !noSend(); if (!RD.sent || window.__nomoves || !AM.play('send', { left: airLeft(), side: airSide })) show('second'); } }   // over a gap with a clear way down after it the scooter goes on ahead
  else if (!(!MV.now && (RD.sent || !noSend()) && trick('send')) && !trick('grab')) RD.soon = .12;   // too near the ground for anything: it is kept until the wheels are down
}
// get off and push the scooter by hand (down key), get back on (down again / jump)
function setWalk(on) {
  if (mode !== 'play' || CT.held || on === P.walk || on && P.air || on && run || on && P.fall) return;
  if (!on) P.inv = Math.max(P.inv, 1.4);
  P.walk = on; A.SFX.land(); shake = Math.max(shake, .12); on || window.__nomoves ? AM.rest() : AM.play('mount', { side: 1 });
  if (on) boost = 0;   // while on foot the line at the top says how to ride again (drawHud)
  else { P.vy = 3.2; P.air = true; P.jumps = 1; pop('다시 탑승!', '#ffd23f', .9); }
}
// walk in through the doors of the building next to you (and back out to the street)
const fade = (on, ms = 380) => new Promise(r => { const f = $('fade'); f.style.transition = `opacity ${ms}ms`; f.style.opacity = on ? 1 : 0; setTimeout(r, ms); });
async function enterLobby() {
  if (mode !== 'play' || !lobbyNear || lobbyBusy || !rider || run) return;
  const L = lobbyNear; lobbyBusy = true; mode = 'pause'; $('lobbyBtn').hidden = true; await fade(1);
  LB.enter(L, rider); viewScene = LB.scene; mode = 'lobby'; lobbyBusy = false;
  pops = [];   // the street's lines stay outside
  pop(L.kind === 'cafe' ? `${L.name} 입장` : `${L.name} 로비 입장`, '#c8f25a'); await fade(0, 500);
}
async function exitLobby() {
  if (lobbyBusy) return; lobbyBusy = true; mode = 'pause'; await fade(1);
  LB.leave(scene); viewScene = scene; cam.fov = 70; cam.updateProjectionMatrix(); camPos.set(P.x, P.gy + CAM_H, CAM_B);
  mode = 'play'; last = performance.now(); lobbyBusy = false; pops = []; pop('다시 거리로 · ↓ 킥보드 타기', '#ffd23f'); await fade(0, 500);
}
// the bell (Q, the bell button): bell.js. Its chain goes to the mission's chain; on the classic ride it is only counted
let bellT = 0, bellN = 0;
function ringBell() {
  if (mode !== 'play' || bellT > 0 || P.walk) return;
  bellT = .6; const r = BELL.ring(dyn, P.x);
  A.tone(2093, .5, 'sine', .05, 0, 0, undefined, .3); A.tone(2637, .42, 'sine', .035, 0, .04, undefined, .3); A.tone(2093, .35, 'sine', .03, 0, .16, undefined, .3);
  if (r.n) { bellEl.classList.remove('ok'); void bellEl.offsetWidth; bellEl.classList.add('ok'); }   // somebody stepped aside: a tick on the bell, no words
}
function bellChain() { bellN++; if (run) { run.chain++; run.bestChain = Math.max(run.bestChain, run.chain); } }
// (too early: said on the button itself; near a ring the line of words is taken)
function useBoost() { if (P.fall || CT.held) return; if (mode === 'play' && gauge < 1 && !(boost > 0) && !P.walk) { boostEl.classList.remove('no'); void boostEl.offsetWidth; boostEl.dataset.no = L('커피를 더 모아요'); boostEl.classList.add('no'); clearTimeout(boostEl.t0); boostEl.t0 = setTimeout(() => boostEl.classList.remove('no'), 1300); A.SFX.low(); return; } if (mode !== 'play' || gauge < 1 || boost > 0 || P.walk) return; boost = 4.5; RS.dry = 0; RD.sq = 1; FEEL.z.kick(-.5 * CALM); gauge = 0; A.SFX.boost(); flash = .25; pop('카페인 부스트!', '#ffd23f', 1.3); }
// what is said for a moment on the one line over the road (js/msgline.js). pops: the last two, for the lobby, where there is no such line
const ML = new MsgLine();
function pop(t, c = '#fff', s = 1, kind = 'points') { t = L(t); if (mode !== 'lobby') ML.push(kind, { t, c, s }); const o = pops.find(p => p.t === t); if (o) { o.l = 1.2; return; } pops.push({ t, c, s, l: 1.2, t0: T }); if (pops.length > 2) pops.shift(); }
// the day's three goals (js/goals.js): only the free ride counts towards them; and the best rides of today and of all time (js/laps.js).
// lastRide: what the end panel can show of the ride just ended
const GL = new Goals((() => { try { return localStorage; } catch (e) { return null; } })(), dayKey(new Date())); let goalKm = 0, lastRide = null, seeded = false;
const REC = new Records((() => { try { return localStorage; } catch (e) { return null; } })(), dayKey(new Date()));
// what free rides add up to opens colours for the hoodie, the helmet and the wheels' light, one after another (js/looks.js)
const WR = new Locker((() => { try { return localStorage; } catch (e) { return null; } })()); let fresh = [], dressing = 0;
const PARTS = { hood: ['후드티', 'Hoodie'], helm: ['헬멧', 'Helmet'], light: ['바퀴 불빛', 'Wheel light'] }, lookName = (p, i) => LANG === 'en' ? `${LOOKS[p][i][1]} ${PARTS[p][1].toLowerCase()}` : `${LOOKS[p][i][0]} ${PARTS[p][0]}`;
function dress() { for (const p of ['hood', 'helm']) wear(p, LOOKS[p][WR.on[p]][2]); WFX?.tint(LOOKS.light[WR.on.light][2]); }
const swatch = c => c === 'rainbow' ? 'conic-gradient(#ff5a5a,#ffd23f,#7dff5a,#3fc8ff,#a06bff,#ff5a5a)' : c || '#c9ccd2';
// the page of colours: a row for each part: what is worn, the nearest one still closed with its price; the closed ones quiet, a small lock on them
const have = n => { const f = Math.floor(WR.life[n[0]] * 10) / 10; return `${Math.min(f, n[1]).toLocaleString('en-US')}/${n[1].toLocaleString('en-US')}`; };
function lookRows() {
  const box = $('lookRows'); box.textContent = ''; const en = LANG === 'en';
  for (const p in LOOKS) { const h = document.createElement('p'), r = document.createElement('div'), nm = document.createElement('b'), pr = document.createElement('span'); h.className = 'gHead'; nm.textContent = `${PARTS[p][en ? 1 : 0]} · ${LOOKS[p][WR.on[p]][en ? 1 : 0]}`; r.className = 'sw';
    { const i = LOOKS[p].findIndex((l, i) => !WR.open(p, i)); if (i > 0) pr.textContent = `${LOOKS[p][i][en ? 1 : 0]}: ${needText(LOOKS[p][i][3], en)}`; } h.append(nm, pr);
    LOOKS[p].forEach((l, i) => { const b = document.createElement('button'), open = WR.open(p, i); b.style.setProperty('--c', swatch(l[2])); b.className = (WR.on[p] === i ? 'on ' : '') + (open ? '' : 'shut'); b.setAttribute('aria-pressed', WR.on[p] === i); b.setAttribute('aria-label', lookName(p, i) + (open ? '' : ' · ' + needText(l[3], en)));
      b.onclick = () => { if (WR.wear(p, i)) { dress(); A.ainit(); A.SFX.coffee(); lookRows(); $('lookNote').textContent = lookName(p, i); } else $('lookNote').textContent = `${lookName(p, i)} · ${needText(l[3], en)} (${have(l[3])})`; }; r.append(b); });
    box.append(h, r); }
}
function openLooks() { if (AIR.k) airDone(); fresh = []; dressing = 1; mode = 'title'; $('start').hidden = $('over').hidden = true; document.body.classList.add('menu'); document.body.classList.remove('over'); lookRows(); $('lookNote').textContent = ''; $('looks').hidden = false; $('lookBack').focus(); camSet(); }
// the camera where it belongs at once, no flight there from wherever the ride has left it
function camSet() { updateCamera(0, 9); camLagX = camVX = shake = 0; }
function lookNext(el) { const n = WR.next(); el.textContent = n ? L('다음에 열릴 색') + ': ' + lookName(n[0], n[1]) + ' · ' + needText(LOOKS[n[0]][n[1]][3], LANG === 'en') : ''; }
// the end of a ride: what it opened, else what is next
function lookNews() { const f = fresh, el = $('lookNew'); WR.save(); el.classList.toggle('got', f.length > 0); if (f.length) el.textContent = L('새 색이 열렸어요') + ': ' + f.map(([p, i]) => lookName(p, i)).join(', '); else lookNext(el); el.style.setProperty('--c', f.length ? swatch(LOOKS[f[0][0]][f[0][1]][2]) : swatch(WR.next() && LOOKS[WR.next()[0]][WR.next()[1]][2])); el.hidden = !el.textContent; }
function goal(kind, v = 1) {
  if (run && (!run.ev || run.again) || mode !== 'play' || auto) return;
  for (const o of WR.add(kind, v)) { fresh.push(o); pop(L('새 색') + ` · ${lookName(...o)}`, '#ffd23f', 1.1); A.SFX.zone(); }
  const also = kind === 'flip' ? GL.add('trick', v) : kind === 'grind' ? GL.add('trick') : [];   // a turn in the air, a slide on a rail: each a trick
  goalMet([...GL.add(kind, v), ...also]);
}
function goalMet(list) {
  for (const g of list) { gain(1000); gauge = 1; charge(12); A.SFX.best(); flash = .15; pop(`목표 달성! ${GL.text(g, LANG === 'en')}`, '#c8f25a', 1.2); if (GL.done === 3) setTimeout(() => pop(GL.streak > 1 ? `오늘의 목표 모두 달성 · ${GL.streak}일 연속` : '오늘의 목표 모두 달성', '#ffd23f', 1.3), 1300); }
}
function goalTick(dt) { goalKm += speed * dt / 1000; if (goalKm > .05) { goal('km', goalKm); goalKm = 0; goal('score', Math.floor(score)); goal('dry', RS.dry / 1000); } }
// the goals as a list on the page: the first screen and the end of a ride
function goalList(ul) {
  ul.textContent = ''; GL.list.forEach((g, i) => { const li = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'), u = document.createElement('i'); li.className = GL.met(i) ? 'met' : ''; b.textContent = GL.text(g, LANG === 'en'); n.textContent = GL.met(i) ? '✓' : GL.left(i); u.style.width = Math.min(100, 100 * GL.have[i] / g.n) + '%'; li.append(u, b, n); ul.append(li); });
}
// the first rides' short prompts, one at a time, each gone once it is done (js/hudkit.js Lesson)
const tut = { rides: 0, x: 0, tap: false, served: false }, LES = new HK.Lesson(), AT = new AirTap({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }); try { tut.rides = +localStorage.getItem('kickrani-rides') || 0; tut.served = tut.rides > 0; } catch (e) { }
function tutNew() { sideWord = null; ML.clear(); goalKm = 0; scS = 0; if (zoneRide) { LES.end(); return; }   // a mission teaches nothing and counts as no ride
  tut.x = P.x - P.cx; tut.tap = false; tut.rides++; LES.begin(tut.rides); ridesKeep(); }
// a first ride counts once a customer has been served: given up before that, the next one is the first again
function ridesKeep() { try { localStorage.setItem('kickrani-rides', tut.rides > 1 || tut.served ? tut.rides : 0); } catch (e) { } }
const TIPS = { jump: MOB ? '톡 치면 점프해요' : '스페이스를 누르면 점프해요', steer: MOB ? '손가락을 좌우로 밀어 보세요' : '← → 로 방향을 바꿔 보세요', boost: MOB ? '부스트를 눌러 보세요' : 'Shift를 누르면 부스트!', ok: '좋아요!' };
function tutStep(dt) {
  if (OR.done > 0 && !tut.served && !run) { tut.served = true; ridesKeep(); }
  const big = P.air && !RD.rail && !P.walk && !!(RD.big || RD.far); AT.step(big, tut.tap); if (run) tut.tap = false;   // big air: off a big ramp, or over a gap between two places
  if (run || auto || TW.active() || CR.busy || AIR.k && AIR.t < DIVE_GO) return;
  if (big && RD.air < .2 && !AT.here) { if (AT.due && !early(dist)) { if (LES.ramp('tap')) AT.ask(); } else if (RD.big) LES.ramp(); }   // the tap first; the flick once that is known. Not in the very first places
  if (camIntro < (first ? .8 : CAM_IN)) return;
  // steered: by a hand of their own, a metre and more. The words wait while the rider is in the air, and for the steering until the ramp is behind them
  const own = touch && touch.steerX !== undefined || glide || P.steer; if (!own) tut.x = P.x - P.cx;   // a quick swipe too: it carries on after the finger is lifted
  if (LES.tip === 'boost' && !(boost > 0)) { gauge = 1; fullNoted = true; }
  LES.tick(dt, { jumped: tut.tap, steered: own && Math.abs(P.x - P.cx - tut.x) > 1.1, ring: !!hand && !hand.judged && dist > hand.D - 130, done: OR.done > 0, boosted: boost > 0, gauge: !run && OR.done > 0, wait: P.air || LES.step === 1 && early(dist, FR.RAMP + 1) || tight(dist) }); tut.tap = false;
}
// a line or two in the message place at the top for a few seconds: a mission's task
const warn = (t, side, l = 1.6) => { warnT = l; warnTxt = t; warnS = side; };
const tell = (t, l = 4.5) => ML.push('news', { t: L(t), show: l });
// a word beside the rider's wheels, on the side where it happened
let sideWord = null; const popSide = (t, c, side) => { sideWord = { t: L(t), c, side, l: .8 }; };

function start(d0) {
  if (mode === 'load') return; letGo(); if (!zoneNext) airOwed = false;
  const dive = AIR.k && AIR.t < 0 && typeof d0 !== 'number' && !zoneNext && !TW.active(); if (!dive) airDone();
  if (typeof d0 !== 'number') d0 = CO.START;   // a button's click event is no start distance: the ride starts at 판교역 exit 1
  rideFrom = d0;
  CR.newRide(mode);   // started again from the game-over screen: a retry, the coffee run goes by without its cinematic
  run = null; skyP = null; dropHand(); MFX.end(); if (ghost) scene.remove(ghost); if (todSet) { window.__tod = undefined; todSet = false; }
  { const was = CO.COURSE; TW.enter(zoneNext ? zoneNext.zone : 'pangyo', zoneNext); zoneRide = !!zoneNext; roomRide = !!(zoneNext && zoneNext.rooms); zoneNext = null; if (CO.COURSE !== was) renderRoute(); }   // which corridor: the 판교 loop or the 탄천 trail
  endFall(); RD.prot = 0;
  if (cine) { rider.root.add(rider.model); rider.body.rest(); rider.fd = 0; cineG.removeFromParent(); rider.root.rotation.set(0, 0, 0); cine = null; }
  fly.length = 0; edge = 0;
  // the street of the day: the same for everyone who rides on this date (a mission has its own)
  // a player's first one has a street of its own (js/firstride.js)
  if (tut.rides === 1 && !tut.served) tut.rides = 0;
  const on = goOn; goOn = null; const free = (d0 === CO.START || d0 === on) && !zoneRide && !TW.active(); first = free && !seeded && tut.rides < 1; firstK = 0; loneAt = -1e9;
  if (CO.setRooms(free || roomRide || !zoneRide && !TW.active() && !!window.__rooms)) renderRoute();   // the free ride goes through rooms (js/roomplan.js); a mission rides the loop as it is, one of the places' own (js/roomruns.js) goes through them
  if (!zoneRide && !TW.active() && !seeded) sim.seed(first ? FR.SEED : hashSeed(dayNumber(dayKey(new Date())), 1)); seeded = false;
  if (!CO.roomsOn() && CO.COURSE === 'pangyo') hall();
  Object.assign(RS, { m: 0, eco: 0, dry: 0, falls: 0, lap: 1, clean: 0, sips: 0 }); FC.reset(); BWARN.said = 0; GL.newRide();
  dist = d0; speed = first ? FR.PACE : 24; batt = 100; coffee = 0; score = 0; T = 0; zi = -1; boost = 0; gauge = first ? 0 : tut.rides < 1 ? 1 : .4; combo = 0; slow = 0; pops = []; warnT = 0; FEEL.last = null; FEEL.go = FEEL.dan = FEEL.was = 0;
  MV.flow = 0; MV.reset(); SL.reset(); RV.off(); rvAt = -1e9; Object.assign(RD, { air: 0, big: 0, rail: null, kick: 0, draft: 0, wob: 0, bankT: 0, bank: null, fellT: -99, ramp: null, lip: 0, kerb: 0, kv: 0, ey: 0 }); A.SFX.grind(0);
  weather = 'clear'; weatherNext = 1300 - Math.min(0, d0); Object.assign(P, { x: 0, vx: 0, y: 0, vy: 0, down: 0, air: false, jumps: 0, lean: 0, ax: 0, ex: 0, sv: 0, sa: 0, shield: false, inv: 2.5, cx: CO.px(d0), gy: CO.py(d0), bk: 0, bs: 0, yaw: 0, indoor: false, walk: false, steer: 0 }); P.x = P.cx; camGY = P.gy;
  manAt = -1e9; seedWorld(); nextObs = 120; nextItem = 60; nextOncoming = 0; nextOurs = 60; { const s = zoneRide ? 1 : Math.floor(sim.rand() * 4294967296); OR.reset(d0, s); AC.reset(s ^ 0x5bd1e995); roomSeed = s % 9973 + 1; hurry = 0; warnT = 0; } freePending = null; roomRows(dist + 30, dist - SP);
  tutNew(); { const k = dayKey(new Date()); if (k !== GL.key) GL.open(k); if (k !== REC.key) REC.open(k); }
  if (free) { nextObs = nextItem = 20; if (first) { OR.next = d0 + FR.RING; firstStep(); } else { prefill(); clearSoon(); } }
  mode = 'play'; acc = 0; glide = null; camIntro = on === null ? 0 : CAM_IN; camLagX = 0; camVX = 0; for (const k of ['start', 'over', 'result', 'missions', 'card']) $(k).hidden = true; document.body.classList.remove('menu', 'over', 'carded'); clearTimeout(overTimer); last = performance.now();
  A.ainit(); A.SFX.start(); A.musicStart(); AM.rest(); Object.assign(BM, { trick: '', done: 0, quiet: 0, v: speed, acc: 0, looked: 0 }); due('kick', .15);
  if (dive) { AIR.t = 0; AIR.e = 0; document.body.classList.add('diving'); A.SFX.dive?.(DIVE); }
  RIDE.reset(!TW.active());   // the ride on the 판교 loop: its events (js/events.js); a mission's start turns them off again
}
const REASON = {
  car: ['승용차 추돌', '판교역로 출근길 정체를 얕봤어요.'], taxi: ['택시 끼어들기', '깜빡이 켜는 순간 이미 늦었다.'], bus: ['광역버스와 충돌', '빨간 버스는 양보하지 않는다.'],
  bus_city: ['시내버스와 충돌', '정류장마다 서는 버스, 미리 옆으로 비켜 가세요.'], bus_seat: ['좌석버스와 충돌', '버스 뒤에 바짝 붙으면 피할 틈이 없어요.'], bus_village: ['마을버스와 충돌', '작아도 버스는 버스다.'],
  bike: ['배달 오토바이 역주행', '점심시간 판교의 배달 전쟁.'], gorani: ['고라니 출몰!', '옆에서 뛰어든 고라니와 정면충돌. 진짜 킥라니가 되었다.'],
  ped: ['무단횡단 직장인', '폰 보며 건너던 개발자를 못 봤어요.'], cone: ['라바콘 직격', '공사 중인 판교 도로.'], fence: ['공사 펜스 충돌', '점프했어야 했는데.'], jersey: ['방호벽 충돌', '콘크리트는 이길 수 없다.'],
  batt: ['배터리가 다 떨어졌어요', '오늘은 걸어서 출근합니다.'],
  tree: ['가로수 충돌', '인도 위 가로수는 피해서 달리세요.'], pole: ['기둥 정면충돌', '가로등·신호등 기둥은 움직이지 않는다.'], furn: ['시설물 충돌', '벤치·볼라드도 점프로 넘을 수 있어요.'],
  pwalk: ['보행자와 충돌', '인도는 사람이 먼저예요.'], walker: ['보행자와 충돌', '인도는 사람이 먼저예요.'], waiting: ['버스 기다리던 시민과 충돌', '정류장 앞은 천천히.'],
  shopper: ['쇼핑객과 충돌', '백화점 1층을 킥보드로 질주한 대가.'], jogger: ['조깅하는 시민과 충돌', '화랑공원 산책로는 보행자 우선.'], pbike: ['인도 위 배달 오토바이', '인도에서 마주친 배달 오토바이.'],
  kiosk: ['매장 키오스크 충돌', '쇼핑 대신 키오스크를 들이받았다.'], planter: ['대형 화분 충돌', '백화점 조경을 박살냈다.'], oncoming: ['맞은편 차량과 정면충돌', '횡단보도는 신호를 지켜서.'],
  robot: ['배달 로봇과 충돌', '인도의 배달 로봇은 천천히 간다. 옆으로 앞질러 가세요.'], terrace: ['카페 테라스 충돌', '파라솔 아래 테이블은 넘을 수 없어요.'],
  cyclist: ['자전거와 충돌', '탄천 자전거길은 벨을 울리고 넉넉히 비켜 가세요.'], water: ['물에 빠짐', '징검다리 사이는 점프로 건너요.'],
  dog: ['산책하던 강아지', '목줄 맨 강아지 앞에서 급정거. 인도에서는 천천히.'], charger: ['전기차 충전기 충돌', '건물 앞 충전기는 피해서 달리세요.']
};
for (const k of ['bench', 'hydrant', 'bollard', 'rack', 'kicks', 'shelter']) REASON[k] = REASON.furn; REASON.wall = ['벽에 충돌', '모퉁이는 미리 안쪽으로 붙어 도세요.'];
teach({ DIM, REASON, CAUSE: HK.CAUSE, solid: [STATIC_T, WSOLID, MEET] });
let lastHit = null;
const hitLog = [];   // dev only (#dev): each hit on a moving thing, {t, launched, fell}
const spawnLog = location.hash === '#dev' ? [] : null;   // dev only: each moving thing as it is set out, [t, x*10, dist]
// the crash as the player sees it: the rider is thrown forward over the bars in one somersault, the first part in slow motion;
// the scooter skids on and tips over. Purely for show: it runs after the ride has ended, on its own clock
let cine = null; const cineG = new THREE.Group(), _hip = new THREE.Vector3();
function crashCine() {
  if (!rider) return;
  rider.root.updateMatrixWorld(true); rider.b.Hips.getWorldPosition(_hip);
  cineG.position.copy(_hip); cineG.rotation.set(0, 0, 0); rider.root.parent.add(cineG); cineG.attach(rider.model);
  // thrown up and past what they ran into, not through it: over to the side with more room, higher where it is tall
  const h = lastHit && lastHit.o, hx0 = h && h.g ? h.g.position.x : h && h.at ? h.at.position.x + (h.col.x || 0) : null, away = hx0 == null ? 0 : Math.sign(P.x - hx0) || 1, side = away || (P.vx > .5 ? 1 : P.vx < -.5 ? -1 : fxRnd(0, 1) < .5 ? -1 : 1);
  const w = h && h.g && h.g.userData.len ? h.g.userData.w / 2 + .9 - Math.abs(P.x - hx0) : 0;
  // into someone on foot: no somersault over them. The rider tips over to the free side and lies down beside them, the scooter stops
  if (lastHit && BELLED.has(lastHit.r)) { cine = { t: 0, real: 0, rot: 0, soft: 1, side, vx: side * 2.4, vy: 2.2, vz: -.6, sv: -.8, hy: _hip.y - P.gy }; return; }
  cine = { t: 0, real: 0, rot: 0, side, vx: away ? away * Math.max(2.2, w * 2.4) : clamp(P.vx * .3, -3, 3), vy: Math.max(7.5, P.vy + 5), vz: -Math.min(13, 4 + speed * .22), sv: -Math.min(10, speed * .35), hy: _hip.y - P.gy };
}
// how fast the crash plays against real time: slow for the flight, back to normal for the landing
const cineK = real => real < .8 ? .3 : real < 1.4 ? lerp(.3, 1, (real - .8) / .6) : 1;
function updateCrash(rdt) {
  if (!cine) return rdt;
  const c = cine, g = cineG, dt = rdt * cineK(c.real); c.real += rdt; c.t += dt;
  const p = clamp(c.t / 1.05, 0, 1), floor = P.gy + lerp(Math.min(.95, c.hy), .2, smooth(p));
  c.vy -= 20 * dt; g.position.x += c.vx * dt; g.position.y += c.vy * dt; g.position.z += c.vz * dt;
  if (g.position.y <= floor) { g.position.y = floor; c.vy = c.vy < -3 ? -c.vy * .22 : 0; const f = 1 - Math.min(1, 3.5 * dt); c.vx *= f; c.vz *= f; }
  c.rot = c.soft ? -.25 * smooth(p) : -2.5 * Math.PI * (1 - Math.pow(1 - p, 2.2));   // forward over the head, once, and down flat on the front
  g.rotation.set(c.rot, 0, c.soft ? -c.side * 1.42 * smooth(clamp(c.t / .62, 0, 1)) : c.side * .3 * p);
  if (rider.dim.grip) rider.free(dt, flyPose(c.t / 1.05, c.side, c.soft), !c.free, P.gy); c.free = 1;   // stretched out over the bars, drawn up for the turn, open again for the ground
  // The lowest joint (less the flesh around it) sets how high the body lies
  g.updateMatrixWorld(true); let low = Infinity;
  for (const n in rider.b) { const y = rider.b[n].getWorldPosition(_v).y - (n.startsWith('Head') ? .1 : .05); if (y < low) low = y; }
  if (low < P.gy) { g.position.y += P.gy - low; if (c.vy < 0) c.vy = 0; }
  const r = rider.root; r.position.z += c.sv * dt; c.sv *= 1 - Math.min(1, 2.2 * dt);
  r.position.y += (P.gy - r.position.y) * Math.min(1, dt * 8); r.rotation.x *= 1 - Math.min(1, dt * 6);
  r.rotation.z += ((c.soft ? -c.side : c.side) * 1.45 - r.rotation.z) * Math.min(1, dt * 5);   // (beside someone on foot: away from their legs too)
  return dt;
}
function crash(r, o, last_) {   // last_: the end of the ride, whatever the battery holds
  lastHit = { r, o };
  if (!window.__god) { MV.hit(); RD.rail = null; RD.kick = RD.draft = 0; A.SFX.grind(0); }
  $('lobbyBtn').hidden = true;
  if (window.__god) { window.__hits = (window.__hits || []); window.__hits.push(r + '@' + Math.round(dist)); P.inv = .6; return; }
  const evSays = run && run.ev ? EV.endLine(run.def, LANG) : RIDE.canRetry ? $('evText').textContent : '';   // a ride that ends in an event, or right after one, says so
  if (r === 'batt' && run) { MFX.end(); run = null; }   // the battery gave out in an event ridden again: that ends the ride like anywhere else
  if (run && run.state === 'run') { if (inStep) run.fallPending = run.fallPending || r; else doFall(); return; }   // on a mission a crash is a fall
  // the free ride: a fall costs battery and the chain, the ride goes on; it ends when that was the last of the battery
  if (!run && r !== 'batt' && !last_ && !TW.active() && batt > fallNow() + 1) { if (inStep) freePending = r; else freeFall(); return; }
  endFall(); RD.prot = 0; dropHand(); RIDE.off(); mode = 'over'; shake = 1; hitFx = 1; flash = .4; A.musicStop(); r === 'batt' ? A.tone(440, .9, 'sawtooth', .06, -380) : A.SFX.crash(); A.SFX.over();
  burst(P.x, P.gy + 1, -.5, 80, 3, 0xffd080);
  const m = Math.floor(dist - rideFrom), s = Math.floor(score), had = REC.all > 0, nw = REC.add(s);
  lastRide = { score: s, m, lap: RS.lap, falls: RS.falls, today: REC.today, all: REC.all, newToday: nw.today, newAll: nw.all };
  if (nw.today) setTimeout(() => A.SFX.best(), 1300);
  const RR = r === 'bus' && o && o.g && REASON['bus_' + o.g.userData.bus] || REASON[r] || REASON.car;
  if (r === 'batt') for (const o of dyn) { const g = o.g, u = g.userData; if (!u.len || Math.abs(g.position.z) > u.len / 2 + .9) continue; const e = u.w / 2 + .75 - Math.abs(g.position.x - P.x); if (e > 0) g.position.x += e * (g.position.x < P.x ? -1 : 1); }   // rolled out beside a car while nothing could hurt: beside it, not in it
  const flat = r === 'batt' || !last_ && !TW.active();   // out of battery, or a fall that took the last of it: that is what ended the ride, and the page says so
  $('why').textContent = L(flat ? REASON.batt[0] : RR[0]); $('why2').textContent = evSays || L(RR[r !== 'batt' && flat ? 0 : 1]);
  overFigures(m, s, nw, had);
  if (r !== 'batt') crashCine();
  document.body.classList.add('over'); goal2(); overT = performance.now(); clearTimeout(overTimer); overTimer = setTimeout(overShow, r === 'batt' ? 900 : 1250);
}
// the end panel's figures: the points large, how far, today's best (once something keeps it), the best ever, the ride's best moment
function overFigures(m, s, nw, had) {
  const n = v => v.toLocaleString('en-US'), nb = nw.all; $('res').textContent = L(`${n(s)}점`); $('best').textContent = L(nb && had ? '최고 기록 갱신!' : nb ? '첫 기록!' : nw.today ? '오늘 최고 기록!' : `최고 기록까지 ${n(Math.max(1, REC.all - s))}점`);
  nextWorth(); const u = dist - CO.START, on = CO.roomsOn(), q = PL.next(u); placeStrip('Over', on ? PL.last(u) : -1); $('toNext').textContent = on ? L(`다음 장소까지 ${q.left < 995 ? Math.max(10, Math.round(q.left / 10) * 10) + 'm' : (q.left / 1000).toFixed(1) + 'km'}`) : '';
}
// the end panel: soon after the crash, at once on a tap
let overT = 0, overTimer = 0;
function overShow() { clearTimeout(overTimer); if (mode !== 'over' || run || !$('over').hidden) return; $('over').hidden = false; $('again').focus({ preventScroll: true }); }
function overSkip() { if (performance.now() - overT > 350) overShow(); }
function goal2() { if (dist - rideFrom > 300) fresh.push(...WR.add('ride')); mode = 'play'; goal('km', goalKm); goal('score', Math.floor(score)); goalKm = 0; mode = 'over'; GL.save(); goalList($('goalsOver')); $('gStreak').textContent = GL.streak > 1 && GL.last ? L(`${GL.streak}일 연속`) : ''; if (GL.done === 3) for (const o of WR.add('streak', GL.streak)) fresh.push(o); lookNews(); }
// the end page's second button: the next thing worth doing, by its name: the first mission not finished yet, else the first one without a gold medal
let worthId = null;
// the places of the ride (js/found.js). A ride that got past the first of them can be taken up again at the last one it reached, with a full battery and by
// the same rules; it counts as a ride of its own. That button stands where the mission's would. goOn: the metre the next start takes for a free ride's
const PL = new Places(ROOMS, CO.START, LOOP, (() => { try { return localStorage; } catch (e) { return null; } })()); let goOn = null, goRoom = null;
// how many are found and the line of them all, on the first page and on a ride's last one
function placeStrip(where, here) { const n = `${PL.found.size}/${PL.list.length}`; $('places' + where).textContent = where === 'Over' ? L(`찾은 장소 ${n}`) : n; PL.strip($('strip' + where), here, L(`찾은 장소 ${n}`)); }
$('overOn').onclick = () => { if (mode !== 'over' || !goRoom) return; ride(goRoom.d0); };
// off from there at once: no swoop round the rider, whose camera would stand in the walls of the place before
function ride(d) { goOn = d; start(d); camSet(); }
function nextWorth() {
  goRoom = CO.roomsOn() ? PL.from(dist - CO.START) : null; $('overOn').hidden = !goRoom; if (goRoom) $('overOn').textContent = L(`${goRoom.name}부터 이어서`);
  const open = (CO.roomsOn() ? RR.RUNS : MISSIONS).filter(canPlay), n = open.find(m => SV.get(m.id).best == null) || open.find(m => !['gold', 'dev'].includes(SV.get(m.id).medal)); worthId = n ? n.id : null;
  $('overNext').hidden = !n || !!goRoom; if (n) $('overNext').textContent = nextName(n);
}
const nextName = m => LANG === 'en' ? `Next: ${m.name.en}` : `다음: ${m.name.ko}`;
$('overNext').onclick = () => { if (!run && worthId) openMission(worthId); };
// given up from the pause: the end page all the same, with what the ride was worth
function quitRide() {
  setPause(false); letGo(); MFX.end(); run = null; endFall(); RD.prot = 0; dropHand(); RIDE.off(); mode = 'over'; A.musicStop(); A.SFX.zone();
  const m = Math.floor(dist - rideFrom), s = Math.floor(score), had = REC.all > 0, nw = REC.add(s); lastRide = { score: s, m, lap: RS.lap, falls: RS.falls, today: REC.today, all: REC.all, newToday: nw.today, newAll: nw.all };
  $('why').textContent = L('수고했어요!'); $('why2').textContent = ''; overFigures(m, s, nw, had); document.body.classList.add('over'); goal2(); overT = performance.now(); overShow();
}
// back to the first screen from the end of a ride: the square at exit 1 again
function toTitle() {
  const owed = airOwed; start(CO.START); airOwed = owed; tut.rides--; ridesKeep(); A.musicStop(); RIDE.off(); dropHand(); mode = 'title'; LES.end(); titlePanel(); $('start').hidden = false; $('go').focus(); if (owed) airOpen(); camSet();
}
// from the pages back to the first screen: whatever was ridden (a mission and its hour, its ghost, its place on the way) is left behind for good
function home(focus) {
  for (const k of ['over', 'result', 'missions', 'zones', 'looks']) $(k).hidden = true; document.body.classList.remove('menu', 'over');
  if (run || mode !== 'title' || dist !== CO.START) toTitle(); else { titlePanel(); if (airOwed && !AIR.k) airOpen(); $('start').hidden = false; } $(focus).focus();
}
function titlePanel() { const k = dayKey(new Date()); if (k !== GL.key) GL.open(k); placeStrip('Start', -1); }

/* ================= simulation ================= */
const _v = new THREE.Vector3();
// share of the gap between the wanted and the current sideways speed that closes in one step (slower in the rain, and softer under a player's hand)
// Steering has weight: what is asked for is a sideways speed, and the scooter gets there through a push that builds up and dies
// away (critically damped), as something does that has to be leaned over first. STEER: how quick (1/s), less in the rain
const steerW = () => wet > .5 ? 10 : 15;
function steerTo(vx, dt) {
  if (P.vx !== P.vxWas) P.ax = 0;   // stopped by a kerb, a fall, a new start: the push is gone with it
  [P.vx, P.ax] = steerPush(P.vx, P.ax, vx, steerW(), dt); P.vxWas = P.vx;
  P.ex *= Math.exp(-8 * dt); P.sv = P.vx; P.sa = P.ax;   // drawn where it is
}
// off a car's side: the push away from it, spread over an eighth of a second, and then beside it, not into it a second time, until there has been
// air between the two and nobody steers back at it (to: the sideways speed asked for), or it is behind
function scrapeStep(to, dt, fell) {
  const c = RD.scr; if (!c) return; const o = c.o, g = o.g, q = Math.abs(P.x - g.position.x) - g.userData.w / 2 - .28; c.t += dt;
  if (fell || P.walk || o.dead || o.gone || c.t > SCRAPE.t && (P.air || q > SCRAPE.clear && to * c.s > -.5 || Math.abs(g.position.z) > g.userData.len / 2 + .7)) { RD.scr = null; return; }
  if (c.t <= SCRAPE.t + dt) { const a = (c.s * SCRAPE.push - c.v) / SCRAPE.t; P.vx = c.v + a * Math.min(c.t, SCRAPE.t); P.ax = P.sa = a * .6; P.sv = P.vx; P.vxWas = P.vx; return; }
  const v = scrapeHold(q, P.vx * c.s) * c.s; if (v !== P.vx) { P.vx = P.vxWas = v; P.ax = 0; }
}
// the edge of the way pushes back over the last metre (js/ride.js) and is only touched by someone who wants to: come at it fast and the
// scooter wobbles, lean on it and it grinds the speed away, with sparks at a kerb or a railing and dust at a line or a verge. want: the speed asked for
function kerbStep(dt, cx, hw, want, sg, wall) {
  const u = P.x - cx, s = u < 0 ? -1 : 1, room = hw - Math.abs(u), out = P.vx * s, v = kerbHold(out, room); RD.kerb = Math.max(0, (RD.kerb || 0) - dt);
  if (v < out) { RD.kv = Math.max(RD.kv || 0, out); P.vx = v * s; P.sa = 0; } else if (room > .6) RD.kv = 0;
  if (room < 0) P.x -= s * Math.min(-room, 9 * dt);
  if (!(room < KERB.touch && want * s > 1) || P.air || P.down > 0) { if (RD.kerbOn) { RD.kerbOn = 0; A.SFX.grind(0); } return; }
  const hard = wall || s > 0 && !sg.park && !sg.trail, col = hard ? 0xffc060 : 0xcfc4b0, y = P.gy + (wall ? .55 : .1), wide = RD.cnr === -s; if (RD.cnr) SL.wide = true;   // wide: carried out against the outer side of a corner
  if (wide && !RD.kerbOn) speed *= KERB.bump;
  if (RD.kv > KERB.hard || wide && !RD.kerbOn && speed > 14) { RD.wob = Math.max(RD.wob, .2); shake = Math.max(shake, .12); FEEL.r.kick(-s * .1 * CALM); wall ? A.SFX.block() : A.SFX.land(.4); burst(P.x + s * .3, y, 0, 24, 1.7, col, speed * .85); try { navigator.vibrate?.(12); } catch (x) { } }
  RD.kv = 0; RD.kerb = .05; speed = Math.max(Math.min(speed, 8), kerbDrag(speed, dt, wide)); RD.kerbOn = 1; A.SFX.grind(hard ? 3 : 4, speed);
  RD.spk -= dt; if (RD.spk <= 0) { RD.spk = .03; burst(P.x + s * .28, y, .35, hard ? 12 : 5, hard ? 1.3 : .9, col, speed * .85); }
}
// TEMP(dev) the auto-drive picks its way a cell at a time and has to be exact, so its steering answers at once, in small steps that
// showed as jerks. It rides like that, but is drawn following itself in one line, off by a hand's breadth or so (P.ex) in a quick swerve
const autoLag = dt => Math.min(1, dt * (wet > .5 ? 8 : 20));
function autoTo(vx, dt) {
  P.vx += (vx - P.vx) * autoLag(dt); P.ax = 0; P.vxWas = P.vx;
  const w = 15; P.sa = -w * w * P.ex + 2 * w * (P.vx * .5 - P.sv); P.sv += P.sa * dt; P.ex = clamp(P.ex + (P.sv - P.vx) * dt, -.3, .3);
}
// cruising speed at distance d: the base pace grows with distance; off-road sections ease it instead of braking hard
// (their cap grows with the base speed, is read far enough ahead to start slowing early, and is approached gently)
// how hard the way ahead turns under the rider, m/s² (right positive): the drawn bends of the roads and the course's own swings
const sideG = d => { const k = CO.segAt(d).kind; return speed * speed * ((bends() ? bends().curve(d) : 0) + (k === 'road' || k === 'park' || k === 'trail' || k === 'walk' ? clamp((CO.slopeX(d + 5) - CO.slopeX(d - 5)) / 10, -.012, .012) : 0)); };
const cornerPace = d => CO.roomsOn() ? CN.pace(d) : 99;
function cruise(d, v) {
  const base = Math.min(Math.max(clamp(24 + d * .003, 24, 42), TW.active() ? 30.5 : 0), run && run.def.vmax || 99, early(d, FR.RAMP) ? FR.PACE : 99), cap = CO.vmaxAhead(d, Math.max(60, v * 3.5));   // the trail is wide and has no cars: never below 110 km/h
  return cap >= 99 ? base : Math.min(base, cornerPace(d), cap + 2 + (base - 24) * (CO.segAt(d).mall || CO.segAt(d + 60).mall ? .3 : cap < 21 ? .45 : .7));
}
/* ---------- missions: a ride with a start, an end and customers to hand laptops to (js/missions.js) ----------
   run is the mission being ridden (null on the classic ride). A crash is a fall, not the end: 60 m back, +3 s. No battery, no walking, no lobbies */
let run = null, runId = null, retryBusy = false, starts = 0, hand = null, todSet = false, inStep = false, zoneNext = null, zoneRide = false, roomRide = false, freePending = null;   // zoneRide: a mission from the list; roomRide: one that goes through the rooms
const LIST = [...RR.RUNS, ...MISSIONS], defOf = id => LIST.find(m => m.id === id);   // what the pages of missions show
let ghost = null, ghostData = null, ghostRec = [];   // the best run riding along, and this run's track (every 0.1 s)
// zone 1's set pieces (js/mfeat.js): stop buses, ramps over a bus, golden cups, the shuttle and its moving ring, the rush clock
const MFX = createFeatures({ scene, CO, P, addDyn, warm, burst, pop, sfx: A.SFX, clearX: (D, x) => RM.clearX(D, x, roomSeed), get dist() { return dist; }, get T() { return T; }, get dyn() { return dyn; }, spotFree, slowmo() { slow = .25; camPunch = 1; },
  free(k, r, trick) {   // the same pieces as a surprise on the free ride: points, battery and boost
    if (k === 'hoop') { gain(trick ? 3000 : 1500); charge(6); A.SFX.near(); pop(trick ? '묘기! +3,000' : '버스 넘기 +1,500', '#ffc83a', 1.3); slow = .25; camPunch = 1; return; }
    const all = r.cups === r.def.cups.at.length, v = 300 * r.def.free; gain(all ? v + 2000 : v); charge(3); fill(.25); A.SFX.coffee(); if (all) { gauge = 1; A.SFX.best(); } pop(all ? `황금 컵 모두! +${(v + 2000).toLocaleString('en-US')}` : `황금 컵 ${r.cups}/${r.def.cups.at.length} +${v}`, '#ffc83a', all ? 1.3 : 1.05); } });
// the coffee run on 카페거리 (js/coffeerun.js): it holds the ride's step while it runs; the cinematic draws its own shots
const CR = createCoffeeRun({ P, scene, cam, LB, LOOP, sfx: A.SFX, pop, get mode() { return mode; }, get run() { return run; }, get auto() { return auto; }, get dist() { return dist; }, get T() { return T; },
  get speed() { return speed; }, set speed(v) { speed = v; }, set gauge(v) { gauge = v; }, get scenery() { return scenery; }, get rider() { return rider; }, zone2: () => TW.active(),
  jump: jumpTo, clearDyn() { for (const o of dyn) dropDyn(o); dyn.length = 0; }, drop(o) { const i = scenery.indexOf(o); if (i >= 0) { dispose(o); scenery.splice(i, 1); } },
  view(s) { viewScene = s; }, cine(on) { document.body.classList.toggle('cine', on); if (on) $('lobbyBtn').hidden = true; },
  fade(v) { const f = $('fade'); f.style.transition = 'none'; f.style.opacity = v; }, eventRetry: () => EV.isRetry });
function jumpTo(d) { dist = d; P.bk = 0; seedWorld(); P.cx = P.x = CO.px(dist); P.gy = camGY = CO.py(dist); }
function startMission(id) {
  const def = defOf(id); if (!def || mode === 'load') return;
  sim.seed(def.seed); zoneNext = def; start(def.d0); RIDE.off(); if (!retryBusy) tell((def.brief[LANG] || def.brief.ko).replace(MOB ? / ?\([QC]\)/g : /$^/, ''), 5);
  beginRun(def); if (def.rooms) { for (let i = dyn.length - 1; i >= 0; i--) { const o = dyn[i]; if (o.room && atRing(dist - o.g.position.z, run.hs)) { dropDyn(o); dyn.splice(i, 1); } } return; }   // the places have hours and weather of their own; nothing of theirs stands at a ring
  window.__tod = def.tod; todSet = true; weather = def.weather; weatherK.rain = weather === 'rain' ? 1 : 0; wet = weatherK.rain;
  if (def.sky) setSky(def.sky);
}
// the mission's run itself: its rules, its set pieces, its ghost (a mission from the list, or an event on the ride)
function beginRun(def) {
  run = MS.createRun(def); run.hs = def.handoffs.slice(); run.end = def.d1; run.last = TW.active() ? 4860 : def.rooms ? def.d1 < EV.KEEP[0] ? EV.KEEP[0] - 40 : def.d1 + 500 : Infinity; run.was = SV.splits(def.id); run.had = SV.get(def.id).medal; run.gap = null; run.rand = makeRng(def.seed); OR.last = -1; runId = def.id; starts++; MFX.begin(def, run);
  ghostRec = []; ghostData = SV.ghost(def.id);
  // the best run's track is still saved and read (ghostData), but no see-through rider is drawn: players took it for someone else
  if (ghost) { ghost.visible = false; if (ghostData) scene.add(ghost); else scene.remove(ghost); }
}
/* ---------- the ride's events (js/events.js): zone 1's missions come up on the loop while riding; after one, the ride goes on ---------- */
let evSalt = 0, evN = 0;
const RIDE = EV.createRide({ plan: d => CO.roomsOn() ? RR.next(first ? Math.max(d, FR.QUIET) : d, LOOP, tut.rides) : null, list: MISSIONS, rec: id => SV.get(id), loop: LOOP, opener: () => EV.opener(tut.rides), help(v) { charge(v); fly.push({ k: 'batt', v, x: HW / 2, y: HH * .42, t: 0 }); A.SFX.batt(); }, get dist() { return dist; }, lang: LANG,
  road: d => L(ZONES[zoneIdx(d)].name),
  el: { banner: $('evBanner'), strip: $('evStrip'), text: $('evText'), again: $('evAgain') },
  prepare(def) {   // the banner is up: the road just ahead cleared, the traffic from the event's own seed (the ride's stream is kept for after)
    evSalt = Math.floor(sim.rand() * 4294967296); sim.seed(def.seed); ML.drop('place');
    for (let i = dyn.length - 1; i >= 0; i--) { const o = dyn[i], z = o.g.position.z; if (z > (def.rooms ? SP - 10 : -260) && z < -12 && !(o.room && !atRing(dist - z, def.handoffs)) && !((o.line || o.t === 'item') && !EV_BUSY(dist - z))) { dropDyn(o); dyn.splice(i, 1); } }   // its ramps and cups stay, and what the rooms hold
  },
  begin(def, retry) {
    endFall(); RD.prot = 0;
    if (retry) {   // back at the start in a blink: no banner, no swoop, the event's traffic as on its first try
      dist = def.d0; sim.seed(def.seed); speed = 24; boost = 0; MV.flow = 0; MV.reset(); RD.rail = RD.ramp = null; RD.kick = RD.air = RD.big = RD.lip = 0; combo = 0; ML.clear(); warnT = 0;
      Object.assign(P, { x: CO.px(dist), cx: CO.px(dist), vx: 0, ax: 0, ex: 0, sv: 0, sa: 0, y: 0, vy: 0, air: false, jumps: 0, lean: 0, gy: CO.py(dist), bk: 0, bs: 0, yaw: 0, inv: 1.5, steer: 0, walk: false }); camGY = P.gy;
      dropHand(); seedWorld(); nextObs = 120; nextItem = 60; nextOncoming = 0; nextOurs = 60; camIntro = CAM_IN;
      const f = $('fade'); f.style.transition = 'none'; f.style.opacity = 1; requestAnimationFrame(() => { f.style.transition = 'opacity 150ms'; f.style.opacity = 0; });
    }
    if (P.walk) setWalk(false);
    AC.stop(); hurry = 0; beginRun(def); run.ev = true; run.again = retry; run.cap = batt; run.off = def.off; run.stop = def.stop; run.t = def.trim / 24;   // (run.last, beginRun) the first lap's cafe street is the coffee run's. A start trimmed on lap 1 (the cafe street) costs the time it would have taken
  },
  pay(p) { score += p.pts; if (p.batt) charge(p.batt); },   // a medal's pay (the run is over by now)
  resume() { sim.seed(EV.isRetry ? hashSeed(evSalt, ++evN, 7) : hashSeed(evSalt, ++evN)); weatherNext = Math.max(weatherNext, 300); }
});
/* ---------- the ride's surprises (js/acts.js): between the events something of its own every few hundred metres ---------- */
let hurry = 0;   // the next customer is in a hurry: how many times that has come
const AC = createActs({ CO, MFX, LANES, SP, get dist() { return dist; }, get speed() { return speed; }, get falls() { return RS.falls; }, rand: n => Math.floor(sim.rand() * n),
  free: (a, b) => RIDE.phase === 'idle' && !(RIDE.next && b > RIDE.next.at) && !hurry && !(!CR.done && CO.wrap(a) < EV.KEEP[1] && CO.wrap(a) + b - a > EV.KEEP[0]),
  bike: bikeAt, gate: gateAt, deer: deerAt, rush(n) { hurry = n; }, tell: a => tell(LANG === 'en' ? a.en : a.ko, 2.4), good: () => A.SFX.zone(), bad: () => A.SFX.warn(),
  safe(n) { gain(1000 * n); fill(.2); A.SFX.coffee(); pop(`무사 통과! +${(1000 * n).toLocaleString('en-US')}`, '#c8f25a', 1.15); },
  past() { RD.kick = Math.max(RD.kick, 5); A.SFX.coffee(); pop('무사 통과!', '#c8f25a', 1.15); } });   // people and animals are never worth points: a push onward and a good word
$('evAgain').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (mode === 'play') RIDE.retry(); }); if (MOB) $('evAgain').textContent = L('다시');   // a phone has the button, no key
// a fixed sky from js/sky.js: its weather from the first frame, no fading in
function setSky(id) {
  skyP = SKY.PRESETS[id] || null; if (!skyP) return;
  weather = skyP.weather; weatherK.rain = skyP.rain; weatherK.cloud = skyP.overcast; rainAmt = skyP.rain; wet = skyP.wet ?? (skyP.rain > .3 ? 1 : 0); probeT = 0;
}
function retryMission() {
  if (!runId || retryBusy) return;   // pressed again before the new ride got going: one ride only
  retryBusy = true; startMission(runId); camIntro = CAM_IN; hold(QUICK);   // a retry skips the card and the opening swoop: 3, 2, 1 and off
}
// a mission from the list, or the next one: its card first (showCard), the picture standing still behind it; then 3, 2, 1 while the camera comes round
function openMission(id) { const def = defOf(id); if (!def || mode === 'load') return; retryBusy = false; startMission(id); ML.drop('news'); hold(); document.body.classList.add('menu', 'carded'); showCard(def); }
function cardGo() { if (!CT.card) return; A.ainit(); $('card').hidden = true; document.body.classList.remove('menu', 'carded'); camIntro = CAM_IN - 3 * BEAT; hold(BEAT); }
function cardBack() { if (!CT.card) return; const z = run ? run.def.zone : listZone; toTitle(); openList(z); }
function showCard(def) {
  const m = def.medals, r = SV.get(def.id), up = TIER[r.medal ? TIER.indexOf(r.medal) + 1 : 0]; $('cId').textContent = def.id === 'boss' ? L('보스') : def.id; $('cName').textContent = def.name[LANG] || def.name.ko; $('cLine').textContent = (def.brief[LANG] || def.brief.ko).replace(MOB ? / ?\([QC]\)/g : /$^/, '');
  $('cMed').textContent = ''; for (const k of ['bronze', 'silver', 'gold']) { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'); i.className = 'med ' + k; b.textContent = secs(m[k]); li.className = k === up ? 'aim' : ''; li.setAttribute('aria-label', L(MED[k])); li.append(i, b); $('cMed').append(li); }
  $('cBest').textContent = r.best != null ? L(`내 기록 ${r.best.toFixed(1)}초`) : ''; $('card').hidden = false; $('cGo').focus({ preventScroll: true });
}
$('cGo').onclick = cardGo; $('cBack').onclick = cardBack;
// on the free ride a crash is a fall as on a mission, paid for in battery
// a little battery, for a spell without a fall or for some cups of a newcomer: said by a small figure beside the gauge
function drip(v) { charge(v); if (hudT.batt[0]) tags.push({ t: `+${v}`, x: hudT.batt[0] - GBOX.w / 2 - 6, y: 27, b: 1, l: 1, c: GAIN_C }); }
const fallNow = () => FC.next(T, tut.rides, RS.m);
function freeFall() { freePending = null; if (P.walk) setWalk(false); doFall(); }
// the free ride's customers (js/orders.js): the next one ahead, its ring, the hand-off
const orderOk = D => { const s = CO.segAt(D); return !(CO.roomsOn() && !standable(D)) && !s.bridge && !s.cross && !s.mall && s.kind !== 'curb' && s.kind !== 'door' && !s.deck && [102, 306].every(x => Math.abs(CO.wrap(D) - CO.S(x)) > 26) && !(LN && LN.covers && LN.covers(D, 14)) && !(run && !run.hs.length && EV_BUSY(D)) && !AC.busy(D); };
const RG = createRings({ CO, scene, DIM, warm, spotFree, get dist() { return dist; }, get speed() { return speed; }, get dyn() { return dyn; }, get scenery() { return scenery; } });
// a customer ahead of an order: at distance D in a place that is clear; sometimes two rings, a safe one at the kerb and one beside a moving car
function nextHand() {
  if (OR.pair && !hurry && dist > OR.next - 330) {
    const q = RG.car(170, 330, speed, orderOk); if (q) { OR.next = q.D; OR.last = 2; const h = RG.put(q.D, 2, 'safe'); h.car = RG.beside(q); return h; }
    if (dist < OR.next - 190) return null; OR.pair = false;   // no car for it in time: one ring as ever
  }
  const D = OR.plan(dist, 320, D => orderOk(D) && RG.free(D, 1).length > 0); return D === null ? null : RG.put(D, first && !OR.done ? OR.last = FR.ringPlace(RG.free(D, 1), OR.missed, P.x - P.cx, CO.phw(D)) : OR.place(RG.free(D, 1)), hurry ? 'rush' : undefined);
}
// cars that would stand in the ring's lane just when the rider gets there, or before it as they come up to it, move over in time, blinking; one with no
// room beside it drives on faster, or waits for the rider to pass it. (In a mission only those near the ring do: its traffic is what its medals were timed in)
const ownRide = () => !run || run.ev, seeRing = (o, v = o.v) => hides({ d: dist - o.g.position.z, D: hand.D, gap: hand.D - dist, v: Math.max(20, speed), cv: v || 0 });
function clearLane(h, dt) {
  if (h.judged || !CO.onRoad(h.D)) return; const own = ownRide();
  for (const o of dyn) { if (o.dead || o.lc === 1 || o.cups && !own || o.gate || o.mf || h.car && o === h.car.o || !(o.t === 'car' || o.t === 'taxi' || o.t === 'bus') || Math.abs(o.x - h.x) > 1.9) continue; const oz = o.g.position.z, oD = dist - oz, hid = own && seeRing(o);
    if (oD > h.D - 110 && oD < h.D + 15 && oD > dist + 12 || hid && oD > dist + 12) { const l = LANES.find(q => Math.abs(q - o.x) <= 3.1 && Math.abs(q - h.x) > 1.9 && spotFree(q, oz - 7, oz + 7, 1.2, 'solid')); if (l !== undefined && (-oz - o.g.userData.len / 2) / Math.max(1, speed - o.v) > 1.7) { o.tx = l; o.lc = 1; o.blinkT = 0; } else if (o.v > 0 && inWay({ d: oD, D: h.D, gap: h.D - dist, v: speed, cv: o.v })) o.v = Math.min(17, o.v + 4 * dt); else if (hid && o.v > 6 && spotFree(o.x, oz + 7, oz + 20, .8, 'solid')) o.v -= 3 * dt; } }
}
// people, robots and riders on the way itself change their pace a little so as not to stand in the ring just then (their own pace: vw), and nothing steps out into it
const FOOT = new Set(['pwalk', 'robot', 'bike']), shutAt = z => !!hand && !hand.judged && ownRide() && Math.abs(dist - z - hand.D) < 6;
function clearFoot(h) {
  const own = ownRide() && !h.judged; for (const o of dyn) { if (!o.path || o.dead || !FOOT.has(o.t) || !o.v) continue; const d = dist - o.g.position.z; if (o.vw === undefined) { if (!own || Math.abs(d - h.D) > 60) continue; o.vw = o.v; }
    o.v = own && Math.abs(o.g.position.x - h.x) < 1.8 ? keepOff({ d, v: o.vw, D: h.D, from: dist, speed: Math.max(20, speed) }) : o.vw; }
}
// handed over: the battery, the chain banked, a push (kind: 'safe' or 'car' where there were two rings)
function deliver(gr, x, D, kind) {
  const e = OR.hand(gr, D, OR.gap(), kind), good = gr !== 'MISS'; if (!good) return;
  goal('order'); if (gr === 'PERFECT') { goal('perfect', e.run); due('fist', .25); }
  MV.last = gr === 'PERFECT' ? '완벽한 전달' : '전달'; const b = MV.deliver(gr, e.pts, e.n); moveEvent(b); { const v = Math.round(run ? e.batt * 1.3 : e.batt); charge(v); if (v > 4 && ownRide() && !again()) fly.push({ k: 'batt', v, x: (x - P.x) * 40 + HW / 2, y: HH * .6, t: 0 }); } fill(.1); RD.kick = Math.max(RD.kick, e.kick);
  A.SFX.chain(Math.max(2, b.n)); if (gr === 'PERFECT') { slow = .25; camPunch = 1; A.SFX.near(); burst(x, P.gy + 1, 0, 30, 2, kind === 'car' ? 0xffb02e : 0x9dff3a); } else A.SFX.coffee();
  const pts = b.pts.toLocaleString('en-US'); if (!run || run.ev) RD.bankT = 0;   // the line below says what the chain brought: not twice
  if (run && run.ev && gr === 'PERFECT' && !hand.free) pop(`완벽 -0.5초 · +${pts}`, '#9dff3a', 1.35);
  else if (!run || run.ev) pop(b.n > 3 ? gr === 'PERFECT' ? `완벽한 전달! 연속 ×${b.n} +${pts}` : `전달! 연속 ×${b.n} +${pts}` : gr === 'PERFECT' ? (e.run > 1 ? `완벽 ${e.run}연속! +${pts}` : `완벽한 전달! +${pts}`) : gr === 'GOOD' || kind ? `전달 +${pts}` : `전달 +${pts} · 가운데면 더 많이`, gr === 'PERFECT' ? '#9dff3a' : '#7ff0ff', gr === 'PERFECT' ? 1.35 : 1.1);
}
function orderStep(dt) {
  if (freePending) freeFall();
  if (TW.active() || CR.busy) { if (hand && !run) dropHand(); return; }
  if (hand && !hand.free) return;   // a mission's own rings: missionStep
  if (!hand) { if (run && !(run.ev && !run.hs.length) || RIDE.phase === 'notice') return; hand = nextHand(); if (!hand) return; hand.free = true; if (hurry && !hand.car) { hand.rush = (hand.D - dist) / (cruise(dist, speed) + 4 + 2 * hurry); hurry = 0; tell(LANG === 'en' ? ACTS.rush.en : ACTS.rush.ko, 2); A.SFX.zone(); } }   // an event with no customers has the ride's
  const z = dist - hand.D, c = hand.car; hand.ring.position.z = hand.post.position.z = z; hand.ring.userData.pulse(T); hand.post.userData.customer.userData.mixer?.update(dt);
  clearLane(hand, dt); clearFoot(hand); let miss = false; if (hand.rush > 0) hand.rush -= dt;
  if (c && !c.judged) { RG.follow(c); c.ring.userData.pulse(T); if (c.gone || z > 200) { c.judged = true; miss = hand.judged; } else if (c.z >= 0) { c.judged = true; const gr = handGrade(P.x - c.x, 'car'); if (gr !== 'MISS') { hand.judged = true; deliver(gr, c.x, Math.max(dist, hand.D), 'car'); } else miss = hand.judged; } }
  if (!hand.judged && z >= 0) { hand.judged = true; const gr = handGrade(P.x - hand.x, hand.kind); if (gr !== 'MISS') { if (c) c.judged = true; if (hand.rush > 0) pop('제때 도착! 두 배', '#ffc83a', 1.15); deliver(gr, hand.x, hand.D, hand.rush > 0 ? 'car' : hand.kind); } else miss = !c || c.judged; }
  if (miss) { deliver('MISS', 0, Math.max(dist - 60, hand.D)); if (!LES.early) { A.SFX.low(); pop('손님을 지나쳤어요', '#ff8a6a', 1.05); } }
  hand.ring.visible = !hand.judged; if (c) c.ring.visible = !c.judged; if (z > 20 && hand.judged && (!c || c.judged)) dropHand();
}
const handGrade = (dx, kind) => { const g = grade(dx, kind); return P.fall && g !== 'MISS' ? 'SLOPPY' : g; };   // rolling through on one's back is no perfect hand-off
function dropHand() { if (hand) { scene.remove(hand.ring, hand.post); if (hand.car) scene.remove(hand.car.ring); hand = null; } }
// a mission's ring: at the kerb where its street is laid out for that (bay, shuttle), else on the left or the right in turn: never in the
// middle, where a rider who does nothing would ride through it
function setHand(D) {
  const d = run.def, f = d.bay || d.shuttle ? [2] : d.rooms ? RG.led(D) : RG.free(D).filter(k => k !== 1); hand = RG.put(D, f.length ? OR.place(f, run.rand) : 2);
  if (d.bay || d.shuttle) { hand.x = CO.px(D) + CO.phw(D) - .8; hand.ring.position.x = hand.x; }
}
// what stands or drives near the rider, as js/ride.js wants it for a fall: x, z, half width, half length, speed along the way. Water is no wall: one falls into it and comes out beyond
const _bx = [];
// is the rider on the street's own level, and can what stands there (c) be run into from where they are: a thing of a room has a floor of its own
const street = () => Math.abs(P.gy - .16) < .5 || P.gy < .1, meets = (c, st) => c.fl === undefined ? st && P.y <= c.h : P.gy + P.y <= c.fl + c.h && P.gy + P.y + 1.6 >= c.fl;
function boxesNear(dz = 0) {
  _bx.length = 0; const add = (x, z, hx, hz, v) => { if (z > -26 && z < 14) _bx.push({ x, z, hx, hz, v }); };
  for (const o of dyn) {
    const g = o.g, u = g.userData, D = DIM[o.t]; if (o.dead || o.hid) continue; if (o.r && (!RD.ramp || RD.ramp.o !== o)) { add(o.x, g.position.z + dz + o.r.len / 2, o.r.half, o.r.len / 2 - .4, 0); continue; }
    if (D && g.position.y < P.gy + P.y + 1.4) add(g.position.x, g.position.z + dz, u.len ? u.w / 2 : D[0], u.len ? u.len / 2 : D[1], o.v || 0);
  }
  { const st = street(); for (const o of scenery) { const cs = o.userData.cols; if (cs && !o.userData.ghost && o.position.z > -40 && o.position.z < 30) for (const c of cs) if (meets(c, st) && c.why !== 'water') add(o.position.x + (c.x || 0), o.position.z + dz + (c.z || 0), c.hx, c.hz, 0); } }
  return _bx;
}
// In a room the rider's height is their own, not the way's: over an edge or a crest taken fast the ground falls away under them and they fly.
// (Elsewhere P.y is measured from the way and goes up and down with it.) RD.gv: how fast the ground under them rises
function roomFloor(was, dt) {
  const v = (P.gy - was) / dt, up = RD.gv || 0; RD.gv = v;
  if (P.walk || RD.rail || P.fall) return;
  // over a gap: everybody is carried across, at any pace, whether they rode off the edge or had jumped before it
  const q = RM.leap(dist); if (q) {
    if (P.air) P.y += was - P.gy; else P.y = was - P.gy;
    const t = (q.left + 1.2) / Math.max(10, speed), need = Math.min(15, (.15 - P.y) / t + GRAV() * t / 2);
    if (RD.gap !== q.id) { RD.gap = q.id; RD.big = RD.sent = 0; RD.far = 1; slow = Math.max(slow, q.slow); camPunch = Math.max(camPunch, .7); A.SFX.whoosh(1.3); if (!P.air) { P.air = true; RD.air = 0; RD.lip = 0; A.SFX.jump(); } P.jumps = 0; P.vy = Math.max(P.vy, need, q.lift); }
    else if (P.air && q.left > 1 && P.vy < need) P.vy = need; return;
  }
  if (RD.gap) { const pts = MV.add('leap', '건너뛰기!', 150); A.SFX.chain(MV.n); pop(withPts(MV.last, pts), '#7ff0ff', 1.15); } RD.gap = 0; if (P.air) { P.y += was - P.gy; return; }
  if (up - v > Math.max(1.2, 1.1 * GRAV() / Math.max(8, speed))) { P.air = true; P.jumps = 0; P.vy = Math.min(up, 9); P.y = was + P.vy * dt - P.gy; RD.air = 0; RD.big = 0; RD.lip = 0; }
}
// someone who has been bumped into steps out of the way, a stumble over about half a second: never thrown, never in one leap
function stepAside(o) { if (o.step) return; const s = Math.sign(o.g.position.x - P.x) || 1; o.step = { t: 0, d: s * Math.max(.7, DIM[o.t][0] + .95 - Math.abs(o.g.position.x - P.x)) }; o.passed = 1; }
// over to where it wants to be across the way (o.x), at a walk: up to 1.4 m/s in a third of a second, and out of it again
function sidle(o, dt) { const e = o.x - o.g.position.x; if (!e) { o.sw = 0; return; } const w = Math.sign(e) * Math.min(1.4, Math.sqrt(2 * 3 * Math.abs(e))), v = (o.sw || 0) + clamp(w - (o.sw || 0), -4.5 * dt, 4.5 * dt); o.sw = v; if (Math.abs(e) < .012 || Math.abs(e) <= Math.abs(v * dt)) { o.g.position.x = o.x; o.sw = 0; } else o.g.position.x += v * dt; }
function asideStep(o, dt) {
  const s = o.step, a = smooth(clamp(s.t / .5, 0, 1)); s.t += dt; const u = clamp(s.t / .5, 0, 1), d = (smooth(u) - a) * s.d, g = o.g;
  if (o.path) o.off += d; else { g.position.x += d; if (typeof o.x === 'number') o.x += d; }
  g.rotation.z = -Math.sign(s.d) * .24 * Math.sin(u * Math.PI); if (u >= 1) { g.rotation.z = 0; o.step = null; }
}
let SCAT = null, FLOCK = null; const scatter = (o, v, side, up) => { if (!SCAT) return; o.dead = o.flown = 1; SCAT.toss(o, DIM[o.t], v, side, up); }, bedAt = z => { const d = dist - z; return CO.roomAt(d) ? CO.py(d) : .16; };
function doFall() {
  // the rider is thrown off where it happened (js/ride.js fallStep): on past what they hit or back off it, never through it, and never taken
  // back to the middle of the way; then up, on the scooter again and off from there, with two seconds in which nothing hurts
  const cost = !TW.active() && (!run || run.ev) ? fallNow() : 0; if (cost) { lose(FC.add(T, tut.rides, RS.m)); RS.falls++; RS.clean = 0; }   // before anything else: what it costs
  if (run) MS.fall(run); TW.fell(); RD.fellT = T;
  const h = lastHit && lastHit.o, o = h && h.g ? h : null, ox = o ? o.g.position.x : h && h.at ? h.at.position.x + (h.col.x || 0) : null;
  const side = ox != null && Math.abs(P.x - ox) > .02 ? Math.sign(P.x - ox) : Math.abs(P.vx) > .5 ? Math.sign(P.vx) : (P.x > P.cx ? 1 : -1) * (CO.phw(dist) - Math.abs(P.x - P.cx) > 1.6 ? 1 : -1);   // nothing to be thrown off: outward where there is room, not to the middle
  if (touch) { touch.fell = 1; touch.steerX = undefined; }
  RD.wet = h && h.col && h.col.why === 'water' ? h.col : null; P.fall = fallNew(speed, P.x, side, P.lean); P.clear = undefined; boost = 0; combo = 0; if (RD.rail) { RD.rail = null; A.SFX.grind(0); } RD.lip = RD.kerb = 0;
  Object.assign(P, { vx: 0, vy: Math.min(P.vy, 0), ax: 0, ex: 0, sv: 0, sa: 0, steer: 0, hold: 0, air: false, jumps: 0, inv: FALL_LEN + FALLT.guard, down: FALL_LEN }); RD.prot = FALLT.guard; RD.falls = (RD.falls || 0) + 1;
  if (o) o.passed = 1;   // slid past what they ran into: no close call
  sideWord = null; pops.length = 0; RD.bankT = 0;   // and no good word left standing beside the fall
  if (o && isLight(o.t)) scatter(o, speed, side);   // light things go flying, the rider slides on through where they stood
  camCarry.on = speed; stop = FALLT.stop; shake = .6; hitFx = .6; A.SFX.crash(); pop(HK.fallLine(lastHit && lastHit.r, !!run), null, 1, 'fall'); try { navigator.vibrate?.([40, 30, 60]); } catch (e) { }
}
function endFall() { if (!P.fall) return; P.fall = null; P.clear = undefined; P.down = 0; A.SFX.grind(0); rider && rider.upright(); }
// a step of the fall: the metres it goes on (or back)
function fallTick(dt) {
  const s = P.fall, cx = CO.px(dist), hw = Math.max(.6, CO.phw(dist) - .35), lo = cx - hw, hi = cx + hw, B = boxesNear(); s.x = P.x; let dz = fallStep(s, dt, B, lo, hi); P.x = s.x;
  const w = s.t - FALLT.roll;
  if (w > 0) {   // up again: a step to the side where something stands in the way, and off
    if (P.clear === undefined) P.clear = { a: P.x, d: clamp(clearOf(P.x, B, lo, hi) - P.x, -2.6, 2.6), u: 0 };
    const u = smooth(clamp(w / (FALLT.lie + FALLT.up * .8), 0, 1)); P.x += (u - P.clear.u) * P.clear.d; P.clear.u = u;
    let go = FALLT.go * smooth(clamp((w - FALLT.lie - FALLT.up * .5) / (FALLT.up * .5), 0, 1)); if (go > 0) { [P.x, go] = guardStep(P.x, go, dt, B, lo, hi); dz += go * dt; } speed = go;
  } else speed = Math.max(0, s.v);
  if (s.t < FALLT.roll && Math.abs(s.v) > 1) { RD.spk -= dt; if (RD.spk <= 0) { RD.spk = .025; const q = fallPose(s).sc; burst(P.x + q.x, P.gy + .08, q.z, 12, 1.8, RD.wet ? 0xd8ecf5 : 0xffc060, Math.max(0, s.v) * .7); } A.SFX.grind(3, Math.abs(s.v)); RD.fallS = 1; } else if (RD.fallS) { RD.fallS = 0; A.SFX.grind(0); }
  P.down = Math.max(0, FALL_LEN - s.t); if (fallOver(s)) { endFall(); if (!window.__nomoves) AM.play('mount', { side: -s.side }); } return dz;
}
function finishMission() {
  A.SFX.grind(0); RD.kerbOn = 0;
  const res = run.res = MS.finish(run), id = runId, ev = run.ev; dropHand(); if (!ev) { mode = 'over'; A.musicStop(); }
  res.first = SV.get(id).best == null;
  if (res.part) SV.pass(id);   // most of them served: finished, and the next one opens, but no time and no medal
  const { newBest } = res.failed || res.part ? { newBest: false } : SV.record(id, res.time, res.medal, run.splits); res.newBest = newBest; if (newBest || res.medal) A.SFX.best(); else if (res.failed) A.SFX.over(); else if (res.part) A.SFX.zone();
  if (res.badge) BD.set(id);
  res.goals = res.failed ? [] : GL.add('mission'); if (ev) goalMet(res.goals);   // a mission finished, from the list or met on the ride
  if (newBest) SV.setGhost(id, packSamples(ghostRec));
  if (ghost) ghost.visible = false;
  if (ev) { MFX.end(); run = null; RIDE.done(res); return; }   // an event: the strip at the bottom, and the ride goes on
  setTimeout(() => { if (mode === 'over' && run && run.res === res) showResult(res); }, 900);
}
/* ---------- the screens around a mission: the list, the result ---------- */
const SV = makeSave(), MED = { dev: '개발자 메달', gold: '금메달', silver: '은메달', bronze: '동메달' }, TIER = ['bronze', 'silver', 'gold', 'dev'];
const MEDC = { bronze: '#d08a4a', silver: '#d7dde6', gold: '#ffd23f', dev: '#9dff3a' }, secs = t => LANG === 'en' ? `${t.toFixed(1)} s` : `${t.toFixed(1)}초`;
const ZONE_NAME = { ride: '골목·테라스 코스', pangyo: LANG === 'en' ? 'Pangyo' : '판교역', tancheon: '탄천' };
// the zone screen (spec 7.7): the two zones on one map, the real 판교 loop and the real 탄천 stretch where they lie; each opens its missions
let listZone = 'ride';
// where a mission starts on the map (js/places.js): metres east and north of exit 1. The trail's own drawing is laid from the map's origin, 7 m west and 88 m south of it
const trail = (() => { const b = TC.MAP.box, k = Math.max(b[2] - b[0], b[3] - b[1]); return TC.MAP.p.map(([u, v]) => [b[0] + u * k + 7, b[3] - v * k - 88]); })(), pinAt = m => m.zone !== 'tancheon' ? wayPoint(m.d0) : trail[Math.round(clamp(m.d0 / TC.LEN, 0, 1) * (trail.length - 1))];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
function renderZones() {
  const box = $('zMap'), map = el('div', 'map'), of = z => LIST.filter(m => m.zone === z); box.textContent = '';
  const cards = el('div', 'zcards', ...[['ride', 'zRide', 'R3'], ['pangyo', 'zPangyo', '1-2'], ['tancheon', 'zTancheon', 'T1']].map(([z, id, art]) => {
    const got = of(z).filter(m => SV.get(m.id).medal).length, b = el('button', '', el('span', 'pic', picture(art, 72)), el('span', 'tx', el('b', 'nm', L(ZONE_NAME[z])), el('small', 'sub', `${L('메달')} ${got}/${of(z).length}`), el('span', 'dots', ...of(z).map(m => el('i', SV.get(m.id).medal || ''))))); b.id = id; b.onclick = () => openList(z); return b; }));
  box.append(map, cards, el('p', 'mapc', L('지도 데이터 © OpenStreetMap contributors (ODbL)')));
  const draw = () => { const w = map.clientWidth, h = map.clientHeight; if (!w || !h) return; const c = townMap(w, h, Math.min(3, devicePixelRatio || 1), { ways: { pangyo: loopWay(), tancheon: trail }, pins: LIST.map(m => [m.zone, ...pinAt(m), !!SV.get(m.id).medal]), names: [...PLACES.filter(p => MAPN[p[0]]).map(([t, x, n]) => [L(t), x, n, MAPN[t]]), [L('동판교로'), 497, -240, 1], [ZONE_NAME.pangyo, -14, 10, -1, 'zone'], [L(ZONE_NAME.tancheon), 560, 640, 1, 'zone']] });
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', L('구역 지도')); c.onclick = e => { const r = c.getBoundingClientRect(); const z = c.at(e.clientX - r.left, e.clientY - r.top); openList(z === 'pangyo' ? 'ride' : z); }; map.replaceChildren(c); };
  mapSee.disconnect(); mapSee.observe(map); mapSee.draw = draw;
}
// the places named on the map and the side their name stands on
const MAPN = { '화랑공원': -1, '판교테크노밸리': -1, '운중천': 1, '낙생대공원': -1, '백현동 카페거리': 1 }, mapSee = new ResizeObserver(() => mapSee.draw());
function openZones() { renderZones(); document.body.classList.add('menu'); for (const k of ['start', 'over', 'result', 'missions']) $(k).hidden = true; $('zones').hidden = false; $({ tancheon: 'zTancheon', pangyo: 'zPangyo' }[listZone] || 'zRide').focus(); }
// a mission opens once the one before it in its zone is done; the dev page (#dev) opens them all
const BD = makeBadges(); let devOpen = location.hash === '#dev';
const canPlay = m => { if (m.rooms) return true; const zl = MISSIONS.filter(q => q.zone === m.zone); return MS.isUnlocked(zl, zl.indexOf(m), SV.done, devOpen); };
const eul = t => ((t.charCodeAt(t.length - 1) - 0xAC00) % 28 ? '을' : '를');   // the ending a Korean word takes
function renderList() {
  const box = $('mList'), all = LIST.filter(m => m.zone === listZone), nameOf = m => m.name[LANG] || m.name.ko; box.textContent = ''; $('mTitle').textContent = L(ZONE_NAME[listZone] || listZone); $('mGot').textContent = `${L('메달')} ${all.filter(m => SV.get(m.id).medal).length}/${all.length}`;
  all.forEach((m, i) => {
    const r = SV.get(m.id), open = canPlay(m), up = TIER[r.medal ? TIER.indexOf(r.medal) + 1 : 0], tag = m.id === 'boss' ? L('보스') : m.id, sub = el('small', 'sub');
    // the picture of its place with its number; its name; the best time and the next medal's; the medal won. A closed one says when touched what opens it
    // the first of the closed says so by itself
    const was = all[i - 1], how = was && (LANG === 'en' ? `Finish ${was.name.en} first` : `${was.name.ko}${eul(was.name.ko)} 끝내면 열려요`);
    sub.textContent = !open ? canPlay(was) ? how : '' : [r.best != null && L(`내 기록 ${r.best.toFixed(1)}초`), up && `${L(MED[up])} ${secs(m.medals[up])}`].filter(Boolean).join(' · ');
    const b = el('button', 'mrow' + (open ? '' : ' lock'), el('span', 'pic', picture(m.id, 72), el('b', 'id', tag), ...(open ? [] : [el('i', 'lockI')])), el('span', 'tx', el('b', 'nm', nameOf(m)), sub)); b.dataset.best = r.best ?? '';
    if (BD.has(m.id)) { const s = el('span', 'badge', '★'); s.title = L('황금 컵 배지'); b.append(s); } if (open) b.append(el('span', 'med' + (r.medal ? ' ' + r.medal : '')));
    if (!open) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', `${nameOf(m)} · ${L('잠김')}`); }
    b.onclick = () => { if (canPlay(m)) return openMission(m.id); sub.textContent = how; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); A.ainit(); A.SFX.low(); };
    box.append(b);
  });
}
function openList(z) { if (typeof z === 'string') listZone = z; renderList(); document.body.classList.add('menu'); for (const k of ['start', 'over', 'result', 'zones', 'card']) $(k).hidden = true; $('missions').hidden = false; $('missions').scrollTop = 0; { const open = [...$('mList').querySelectorAll('button:not([aria-disabled])')]; (open.find(b => !b.dataset.best) || open[0])?.focus({ preventScroll: true }); } }
const nextOf = id => { const i = LIST.findIndex(m => m.id === id), n = LIST[i + 1]; return n && n.zone === LIST[i].zone && canPlay(n) ? n : null; };   // the next open one in the same zone
function showResult(res) {
  const def = run.def, end = HK.medalLines(res, def.medals), en = LANG === 'en', el = (t, c) => { const e = document.createElement('span'); e.textContent = t; if (c) e.className = c; return e; };
  $('rTitle').textContent = L(res.failed === 'clock' ? '시간 초과!' : res.failed === 'cups' ? '황금 컵이 모자라요' : res.failed === 'served' ? '손님을 놓쳤어요' : res.failed === 'photo' ? '고라니 사진이 없어요' : '배달 완료!'); $('result').classList.toggle('fail', !!res.failed);
  $('rTime').textContent = secs(res.time);
  const how = [end.medal && L(MED[end.medal]), L(end.head)].filter(Boolean).join(' · '), gap = end.next && (en ? `${end.next[1].toFixed(1)} s off ${L(MED[end.next[0]]).toLowerCase()}` : `${MED[end.next[0]]}까지 ${end.next[1].toFixed(1)}초`);
  $('rMedal').textContent = ''; if (res.failed) $('rMedal').append(el(L('다시 도전하세요'))); else if (res.part) $('rMedal').append(el(L(res.part.what === 'cups' ? `황금 컵 ${res.part.got}/${res.part.of} · 다 모으면 메달` : `손님 ${res.part.got}/${res.part.of} · 모두 전달하면 메달`))); else $('rMedal').append(...(end.medal ? [el('', 'med ' + end.medal)] : []), el(how && !end.medal ? `${how} ${gap}` : how || gap));
  $('rNext').textContent = res.failed || !end.medal ? '' : gap || L('가장 높은 메달이에요');
  const g = res.grades, had = def.handoffs.length || def.shuttle; $('rGrades').textContent = ''; $('rGrades').append(...[...(had ? [['완벽', g.PERFECT], ['좋음', g.GOOD], ['겨우', g.SLOPPY], ['놓침', g.MISS]] : []), ['넘어짐', res.falls], ...(def.cups ? [['황금 컵', `${res.cups}/${def.cups.at.length}`]] : def.ramps ? [['묘기', res.tricks]] : [])].map(([t, v]) => el(`${L(t)} ${v}`)), ...(res.badge ? [el(`★ ${L('배지 획득')}`)] : []));
  { const n = nextOf(runId); $('rNextMission').hidden = !n; if (n) $('rNextMission').textContent = nextName(n); } $('rGoal').textContent = (res.goals || []).map(g => `${L('오늘의 목표')}: ${GL.text(g, en)} ✓`).join(' ');
  $('rShare').textContent = L('공유하기');
  if (MOB) { $('rAgain').textContent = L('다시'); $('rList').textContent = L('목록'); }   // a phone has buttons, no keys
  $('over').hidden = true; $('result').hidden = false; document.body.classList.add('menu'); $('rAgain').focus();
}
function resultKey(code) {   // Enter / R again, N the next mission, Esc the list; the result screen closes on the first, so a mashed key starts one ride
  if (code === 'Enter' || code === 'KeyR') { $('result').hidden = true; retryMission(); return true; }
  if (code === 'KeyN') { const n = nextOf(runId); if (n) openMission(n.id); return true; }
  if (code === 'Escape') { openList(run ? run.def.zone : listZone); return true; }
  return false;
}
$('missionsBtn').onclick = openZones; $('looksBtn').onclick = $('overLooks').onclick = () => { if (mode === 'over') toTitle(); openLooks(); };
$('lookBack').onclick = () => { dressing = 0; WR.save(); home('looksBtn'); };
$('mBack').onclick = () => { $('missions').hidden = true; openZones(); };
$('zBack').onclick = () => home('missionsBtn');
// share the result: the system share sheet on a phone, else the clipboard. The game sends nothing itself.
if (SH.FEEDBACK_URL) { $('rFeedback').href = SH.FEEDBACK_URL; $('rFeedback').hidden = false; }
$('rShare').onclick = async () => {
  const b = $('rShare'), r = run && run.res; if (!r) return;
  const text = SH.shareText({ name: run.def.name[LANG === 'en' ? 'en' : 'ko'], time: r.time, medal: r.medal, lang: LANG });
  try { if (navigator.share) { await navigator.share({ text }); return; } await navigator.clipboard.writeText(text); b.textContent = L('복사했어요'); }
  catch (e) { if (e && e.name !== 'AbortError') b.textContent = L('공유하지 못했어요'); }
};
$('rAgain').onclick = () => resultKey('KeyR'); $('rNextMission').onclick = () => resultKey('KeyN'); $('rList').onclick = () => resultKey('Escape');
// once a step on a mission: the clock, a fall from the step before, the ring ahead and its hand-off, the end
function missionStep(dt) {
  if (run.fallPending) { run.fallPending = null; doFall(); }
  if (run.t > .2) retryBusy = false;
  MS.tick(run, dt); { const l = MS.lost(run, dist); if (l) MS.giveUp(run, l); } if (run.state === 'fail') { finishMission(); return true; }   // a clock ran out (1-5), or it can no longer be won
  MFX.step(dt);
  const gOff = run.off || 0;   // an event on a later lap: the ghost keeps the mission's own distances
  if (run.t >= ghostRec.length * GSTEP) ghostRec.push({ t: run.t, d: dist - gOff, x: P.x, y: P.gy + P.y });
  if (ghost && ghostData) { const g = sampleAt(ghostData, run.t); ghost.visible = !!g && Math.abs(dist - gOff - g.d) < 150;
    if (g) ghost.position.set(g.x, g.y, dist - gOff - g.d); }
  if (!hand && run.next < run.hs.length && run.hs[run.next] <= dist + (run.def.rooms ? 325 : 400)) setHand(run.hs[run.next]); // (in the rooms: once what stands there is out, 340 m ahead)
  if (hand && !hand.free) {
    if (!run.def.bay && !run.def.shuttle) { clearLane(hand, dt); if (run.ev || run.def.rooms) clearFoot(hand); }
    if (run.def.shuttle) MFX.track(hand);   // the boss: the ring moves with the shuttle's window
    const z = dist - hand.D; hand.ring.position.z = hand.post.position.z = z; hand.ring.userData.pulse(T); hand.post.userData.customer.userData.mixer?.update(dt);
    if (!hand.judged && z >= 0) {
      hand.judged = true; const gr = handGrade(P.x - hand.x); MS.handoff(run, gr); deliver(gr, hand.x, hand.D);
      if (gr !== 'MISS') { if (!run.ev) pop(gr === 'PERFECT' ? '완벽 -0.5초' : gr === 'GOOD' ? '좋음' : '겨우', gr === 'PERFECT' ? '#9dff3a' : gr === 'GOOD' ? '#7ff0ff' : '#ffd23f', gr === 'PERFECT' ? 1.25 : 1.1); }
      else { A.SFX.low(); if (!MFX.miss()) {   // the boss's shuttle handles its own miss
        const w = run.state === 'run' && MS.waitOn(run.hs, run.next, run.end, { ok: D => TW.active() || orderOk(D) && (run.def.bay ? CO.onRoad(D) : RG.free(D).length > 0), last: run.last, stop: run.stop }); if (w) { run.hs = w.hs; run.end = w.end; pop('놓쳤어요 · 다음 정류장에서 기다려요', '#ff7a8a'); }
        else MS.giveUp(run); } }   // nowhere left to wait, or missed too often: it ends here, saying so
    }
    hand.ring.visible = !hand.judged || z < 0;   // ridden through: its pillar would sweep through the camera (the shuttle's ring is ahead again after a miss)
    if (z > 20) dropHand();
  }
  if (run.gap && (run.gap.t -= dt) <= 0) run.gap = null;
  if (MS.splitAt(run, dist) > run.splits.length) { const s = MS.score(run), b = run.was[run.splits.length]; run.splits.push(s); if (b !== undefined) run.gap = { v: s - b, t: 2.6 }; }   // against the best run, at each customer
  if (run.state === 'fail' || run.next >= run.hs.length && dist >= run.end) { finishMission(); return true; }
}
// once round: a moment of its own, and something new on the road from here on (js/laps.js)
function lapDone() {
  const n = RS.lap, p = lapPts(n), i = lapInfo(++RS.lap), t = p.toLocaleString('en-US'); score += p; A.SFX.best(); flash = .3; camPunch = 1; tell(LANG === 'en' ? `${n > 1 ? n + ' laps' : 'One lap'}! +${t} · ${i.en}` : `${['한', '두', '세', '네', '다섯', '여섯'][n - 1] || n} 바퀴! +${t} · ${i.ko}`, 3.5);
  if (i.weather) { weather = i.weather; weatherNext = 2600; if (weather === 'rain') thunderT = rnd(8, 14); }
}
function step(dt) {
  inStep = true; try { stepIn(dt); } finally { inStep = false; }
}
function stepIn(dt) {
  T += dt; if (press && (press.t += dt) >= PRESS) fire(); if (slow > 0) slow = Math.max(0, slow - dt / .45);   // slow motion lasts its length in real time
  if (run && missionStep(dt)) return;
  if (CR.step(dt)) { endFall(); return; }   // the coffee run holds the ride
  RIDE.step(dt); orderStep(dt); rivalStep(dt);
  const capK = cruise(run && run.off ? dist - run.off : dist, speed);   // an event on a later lap keeps its mission's pace
  P.block = Math.max(0, (P.block || 0) - dt); if (P.walk && P.block > 0) speed = 0;
  RD.kick = Math.max(0, RD.kick - dt * (RD.kick > 4 ? 5 : 3.2)); RD.wob = Math.max(0, RD.wob - dt * 1.6); RD.bankT = Math.max(0, RD.bankT - dt); RD.landT = Math.max(0, (RD.landT || 0) - dt);
  const free = CO.vmaxAhead(dist, 30) >= 99, fl = MV.flow * (free ? 15 : 5) * (run ? .5 : 1);   // flow is speed: up to 54 km/h more on an open road, half that on a mission
  const bent = cornerPace(dist) * (1 + .1 * MV.flow + (boost > 0 ? .2 : 0)), target = P.walk ? (P.block > 0 ? 0 : 1.7) : Math.min(bent, capK + fl + RD.kick * (free ? 1 : .6) * (run ? .5 : 1) + (boost > 0 ? 14 : 0));   // bent: braked down to a corner's own pace, whatever pushes
  BM.want = target; const fell = !!P.fall, slid = fell ? fallTick(dt) : 0;   // thrown off: js/ride.js has the speed until they ride again
  if (!fell) speed += gather((RD.kerb > 0 ? Math.min(target, speed) : target) - speed, target > speed ? (speed < 6 ? 4 : boost > 0 ? 4.6 : RD.kick > 0 ? 3.4 : 1.6) : P.walk ? 2.6 : target === bent ? 5 : .9, dt, run || speed < 6 ? undefined : boost > 0 ? GATHER.boost : GATHER.ride);   // a mission's times stay as they were set
  RD.guard = null; if (RD.prot > 0 && !fell) { RD.prot = Math.max(0, RD.prot - dt); if (!P.walk && !(boost > 0)) { const c = CO.px(dist), w = CO.phw(dist), q = guardStep(P.x, speed, dt, boxesNear(), c - w, c + w, .16); speed = q[1]; if (q[2] !== P.x) RD.guard = q[2]; } }   // round what is in the way: steered there, below
  boost = Math.max(0, boost - dt);
  const dz = fell ? slid : speed * dt; dist += dz; gain(Math.max(0, dz) * (1 + MV.flow)); RS.dry += Math.max(0, dz);
  if (dz > 0 && !P.walk && (!run || run.ev) && !TW.active()) { RS.eco = settle(RS.eco, MV.flow, dt); batt -= dz * drain(RS.m, tut.rides) * thrift(RS.eco); RS.m += dz; if (ownRide() && !P.fall && (RS.clean += dt) >= CLEAN.s) { RS.clean -= CLEAN.s; if (batt > 0) drip(CLEAN.batt); } }
  if (!P.fall && !TW.active() && (!run || run.ev)) { const w = BWARN.step(batt, fallNow()); if (w) { A.SFX.low(); pop(w > 1 ? '또 넘어지면 끝!' : '배터리 부족', '#ff8a97', 1, 'news'); } }   // up again after a fall as well
  if (batt <= 0 && window.__god) batt = 100;   // (dev: rides on for ever)
  if (batt > 5 && run) run.dry = 0;
  if (batt <= 0) { batt = 0;   // in an event the job is still ridden to its end: a customer or its medal may bring the ride back to life
    if (run && run.ev && !run.again) { if (!run.dry) { run.dry = 1; tell('배터리 끝 · 이 배달까지만!', 3); } }
    else { if (MV.pot) moveEvent(MV.bank()); crash('batt'); return; } }   // an empty battery still banks the chain
  if (!run && !TW.active() && lapAt(dist, rideFrom, LOOP) > RS.lap) lapDone();
  if (!run && !zoneRide && !TW.active()) { if (!first || dist > FR.QUIET) AC.step(dist - rideFrom); if (MFX.def) MFX.step(dt); }
  // zone & weather
  const z = zoneIdx(dist);
  if (z !== zi) { if (zi >= 0) { if (ZONES[z].gantry && CO.onRoad(dist - SP) && clearOfSets(dist - SP) && !CO.riding(1, dist - SP)) { let gz = SP; while (LN.flight(dist - gz)) gz -= 8; place(ROAD.sign(ZONES[z].name), gz, [{ x: 5.4, hx: .25, hz: .25, h: 99, why: 'pole' }]); } A.SFX.zone(); } zi = z; { const r = ZONES[z].room, nw = r && !run && PL.reach(r); if (r || !ZONES.some(q => q.room && (q.at - dist % LOOP + LOOP) % LOOP < 70)) ML.push('place', { t: L(ZONES[z].name), no: nw ? `${PL.found.size}/${PL.list.length}` : '' });   // (a street one leaves again at once is not announced)
    if (nw) A.SFX.best(); } ZONES.forEach((_, i) => $('z' + i).classList.toggle('on', i === z)); }
  warnT = Math.max(0, warnT - dt);
  weatherNext -= dz;
  if (weatherNext <= 0 && !run) { weather = RS.lap < 2 ? 'clear' : pick(RS.lap < 3 ? ['clear', 'clear', 'cloudy', 'cloudy', 'rain'] : ['clear', 'clear', 'cloudy', 'rain', 'rain']); weatherNext = rnd(1200, 2000); if (weather === 'rain') { pop('비가 내리기 시작해요', '#bfe3ff'); thunderT = rnd(8, 14); } }
  // steering within the course: carry the rider along the path's lateral shifts, clamp to its width
  const cx = CO.px(dist), hw = CO.phw(dist);
  P.x += cx - P.cx; P.cx = cx; { const bk = P.bk || 0, was = P.gy - bk; P.gy = CO.py(dist); if (CO.roomAt(dist)) roomFloor(was, dt); else RD.gv = 0;
    const b = RM.bankAt(dist, P.x - cx); P.bk = b[0]; P.bs = b[1]; P.gy += P.bk; if (P.air) P.y += bk - P.bk; }   // up the side of a pipe (js/rooms/under.js)
  const sg = CO.segAt(dist); P.indoor = !!sg.indoor || (!!sg.mall && P.x < CO.MALL_FRONT - .3);
  let input = fell ? 0 : (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  // eased steering: input ramps in (a tap is a small nudge, holding builds up), releases quickly,
  // and the top lateral speed is scaled to the width of the path so narrow sections stay controllable
  P.hold = input !== 0 && input === P.steer ? (P.hold || 0) + dt : 0; P.steer = input;
  const hk = Math.min(1, P.hold / .5), ramp = .34 + .66 * hk * hk * (3 - 2 * hk);
  const vAuto = P.walk ? 2.6 : clamp(2.2 + hw * .9, 3.6, 5.8), vLat = P.walk ? 2.6 : vAuto + Math.max(0, hw - 3) * 2.6;   // the auto-drive plans with the narrow one
  P.bend = sideG(dist);
  let targetVx = input * vLat * ramp, self = false;
  if (touch && touch.steerX !== undefined) targetVx = steerFor(touch.steerX - (P.x - cx), vLat, P.vx);
  if (glide) { glide.t -= dt; if (touch && touch.steerX !== undefined || input || fell || glide.t <= 0 || Math.abs(glide.x - (P.x - cx)) < .06 && Math.abs(P.vx) < .3) glide = null; else targetVx = steerFor(glide.x - (P.x - cx), vLat, P.vx); }
  if (auto && !fell && !input && !(touch && touch.steerX !== undefined)) { if (P.walk) setWalk(false); targetVx = autoDrive(cx, hw, vAuto, dt); self = true; } // TEMP(dev)
  if (!self && !P.walk) targetVx *= clamp(speed / 8, .2, 1);   // hardly rolling, hardly steering
  // a bend carries the rider outward: it has to be ridden; a square corner is slid round, pushed into it on purpose, or ridden wide (js/slide.js)
  { const kb = bends() && CO.roomsOn() ? bends().curve(dist) : 0, on = !P.air && !P.walk && !fell && !RD.rail, dir = RD.cnr = on ? cornerOf(kb) : 0, to = touch && touch.steerX !== undefined ? touch.steerX : glide ? glide.x : undefined, mild = first ? .3 : 1;
    const e = SL.step(dt, { k: kb, push: PUSH.step(dt, { dir: cornerOf(kb), key: input, held: P.hold, x: to, hw }), v: speed, ground: on, self });
    if (!self && !P.walk && !P.air && !fell) targetVx = (dir ? cornerSteer({ want: targetVx, dir, g: P.bend, on: SL.on, u: P.x - cx, vx: P.vx, hw, to, mild }) : targetVx - outward(P.bend, false) * mild) - (P.bs || 0) * 2.2;
    speed -= SL.drag * dt; if (e) { slidOut(e); P.hold = 0; } slideFx(dt); }
  if (!self && !P.walk && !fell) { const u = P.x - cx, s = u < 0 ? -1 : 1; if (input !== s && !(touch && touch.steerX !== undefined && touch.steerX * s > hw)) targetVx -= s * kerbBack(hw - Math.abs(u)); }   // let go at the kerb, it lets the wheel off again
  if (RD.guard !== null && !P.walk) { const v = steerFor(RD.guard - P.x, 5.5, P.vx), s = Math.sign(v); targetVx = s * Math.max(targetVx * s, Math.abs(v)); }
  self && RD.guard === null ? autoTo(targetVx, dt) : steerTo(targetVx, dt);
  scrapeStep(targetVx, dt, fell);
  P.x += P.vx * dt;
  if (P.walk && sg.kind === 'road' && (P.x > 5.25 || P.x < -14.35)) P.gy = .16; // on foot up on the kerb
  const wall = sg.bridge || sg.indoor || sg.wall;
  let lo = cx - hw, hi = cx + hw;
  if (P.walk && ['road', 'walk', 'curb', 'cross'].includes(sg.kind) && !sg.deck) { lo = Math.min(lo, -19.4); hi = Math.max(hi, 10.2); if (sg.cafe) [lo, hi] = PR.foot(dist); }
  if (fell) P.x = clamp(P.x, Math.min(P.x + 9 * dt, lo), Math.max(P.x - 9 * dt, hi));
  else if (!P.walk) kerbStep(dt, cx, hw, targetVx, sg, wall);
  else if (P.x > hi) { if (P.vx > 1) { shake = .15; } P.vx = Math.min(P.vx, 0); P.x = Math.max(hi, P.x - 9 * dt); }
  else if (P.x < lo) { if (P.vx < -1) { shake = .15; } P.vx = Math.max(P.vx, 0); P.x = Math.min(lo, P.x + 9 * dt); }
  // it tips over with the push (so before it has got anywhere), holds the lean while it goes aside and comes upright as it straightens
  { const over = sideG(dist + speed * .1); let to = P.walk ? 0 : clamp(clamp(-P.sv * .056 - P.sa * .0105, -.56, .56) - (RD.bl = (RD.bl || 0) + (Math.atan(over / 9.8) * .8 * (1 - .65 * clamp(-P.sv * Math.sign(over) / 1.8, 0, 1)) * (Math.abs(over) > 18 ? .62 + .38 * SL.on : 1) - (RD.bl || 0)) * Math.min(1, dt * 10)) * (RD.gr = clamp((RD.gr ?? 1) + (P.air ? -dt : dt) / .3, 0, 1)), -.7, .7); const w = 15.5; if (RD.rail) to *= .3; if (wall) to = leanRoom(to, P.x - lo, hi - P.x); P.lv = (P.lv || 0) + (w * w * (to - P.lean) - 2 * .6 * w * (P.lv || 0)) * dt; P.lean = clamp(P.lean + P.lv * dt, -.78, .78); }
  // tricks, carving, the chain
  for (const e of MV.step(dt, { lat: self || P.walk || P.down > 0 || RD.cnr ? 0 : P.vx / vLat * 1.15, ground: !P.air, grind: RD.rail ? dz : 0 })) moveEvent(e);
  if (LN && !TW.active()) railStep(dt, dz);
  if (!self && !P.walk && !P.indoor) draftStep(dt);
  // vertical (P.y is the height above the course surface)
  if (P.air) RD.air += dt;
  if (!RD.rail) { P.vy -= GRAV() * dt; P.y += P.vy * dt; }
  if (P.y > 0) { const top = headroom(RM.roofAt, CO.py, dist); if (P.y > top - 1.75) { P.y = underTop(P.y, P.y - Math.max(0, P.vy) * dt, Math.max(0, top - 1.75), dt); if (P.vy > 0) P.vy = 0; } }
  rampStep(dt, dz);
  if (P.y <= (RD.ramp ? RD.ramp.y : 0) && !RD.rail && !(P.air && P.vy > 0 && CO.roomAt(dist) && P.vy > (RD.gv || 0) && !RD.ramp)) { if (P.air) { if (RD.gv && !RD.ramp) P.vy -= RD.gv; landed(P.vy); SAD.landed(-P.vy); { const h = clamp((-P.vy - 3) / 11, 0, 1); A.SFX.land(h); RD.sq = Math.max(RD.sq || 0, .25 + h * .75); shake = Math.max(shake, .08 + h * .42); FEEL.y.kick(-(.1 + h * .62) * CALM); FEEL.r.kick((P.lean * .2 + (h > .6 ? fxRnd(-.05, .05) : 0)) * CALM); if (h > .45) { stop = .03 + h * .05; ringAt = { x: P.x, k: h, t: 0, d: dist }; burst(P.x, P.gy + .1, .2, Math.round(30 * h), 2.6, 0xd8d0c0); } } burst(P.x, P.gy + .1, .3, 16, 1.2, 0xd8d0c0); } P.y = RD.ramp ? RD.ramp.y : 0; P.vy = 0; P.air = false; P.jumps = 0; RD.lip = 0; if (RD.soon > 0) { RD.soon = 0; jump(); } }
  RD.soon = Math.max(0, (RD.soon || 0) - dt); P.inv = Math.max(0, P.inv - dt);
  // ground scroll
  for (const s of scrollers) s.t.offset.y = dist * s.per % 1;   // by the metre: what stands still (js/roads.js) meets it
  GFX.GROUND.scroll.value = (GFX.GROUND.scroll.value + dz) % 96;
  for (const o of scenery) o.position.z += dz;
  for (let i = scenery.length - 1; i >= 0; i--) if (scenery[i].position.z - (scenery[i].userData.span || 0) > 60) { dispose(scenery[i]); scenery.splice(i, 1); }
  fillScenery(dz);
  for (const o of scenery) if (o.userData.tick) o.userData.tick(dist);
  // on foot, street furniture and standing obstacles are solid: slide around the side, stop at the front
  if (P.walk) {
    const solid = (ox, oz, hx, hz) => { const dx = P.x - ox, pX = hx + .36 - Math.abs(dx), pZ = hz + .4 - Math.abs(oz); if (pX <= 0 || pZ <= 0) return;
      if (pX < pZ || oz > 0) { P.x += Math.sign(dx || 1) * Math.min(pX, 6 * dt + .02); P.vx = 0; } else P.block = .12; };
    for (const o of scenery) { const cs = o.userData.cols; if (!cs || o.userData.ghost || o.position.z < -9 || o.position.z > 9) continue; for (const c of cs) solid(o.position.x + (c.x || 0), o.position.z + (c.z || 0), c.hx, c.hz); }
    for (const o of dyn) if (!o.dead && WSOLID[o.t] && Math.abs(o.g.position.z) < 9) solid(o.g.position.x, o.g.position.z, DIM[o.t][0], DIM[o.t][1]);
  }
  // static colliders: trees, lamp posts, signal poles, benches, bollards
  // (still blinking after a fall, the next stretch of open water is water all the same)
  const dry = P.inv <= 0, st = street(); if ((dry || RD.prot > 0 && !P.fall && !P.walk) && (st || CO.roomsOn())) {
    for (const o of scenery) {
      const cs = o.userData.cols; if (!cs || o.userData.ghost || !o.userData.tan && Math.abs(o.position.z) > 9) continue;   // (the stepping stones are one long piece, its three channels up to 38 m from its middle: each is looked at for itself)
      for (const c of cs) {
        if (!dry && (c.why !== 'water' || c === RD.wet)) continue;
        if (Math.abs(o.position.z + (c.z || 0)) > c.hz + .45 || Math.abs(o.position.x + (c.x || 0) - P.x) > c.hx + .28 || !meets(c, st)) continue;
        if ((P.shield || boost > 0) && c.why !== 'water') { if (!(boost > 0)) P.shield = false; P.inv = .8; A.SFX.block(); shake = .5; flash = .2; burst(P.x, P.gy + 1, -.4, 30, 2.5); pop(boost > 0 ? '부스트 돌파!' : '헬멧 방어!', '#ffd23f'); break; }
        if (P.walk) { speed = Math.min(speed, .3); P.inv = .3; break; }
        crash(c.why, { col: c, at: o }); return;
      }
    }
  }
  // spawning
  if (first) firstStep();
  nextObs -= dz; if (nextObs <= 0) { spawnObstacle(); nextObs = rnd(36, 60) * clamp(1.25 - dist / 8000, .62, 1.25) / (run ? MFX.traffic() : lapInfo(RS.lap).traffic) * (CO.onRoad(dist - SP) ? 1 : Math.max(1, speed / 25) * (CO.inCafe(dist - SP) ? .75 : 1)); } hallRows(dz); roomRows(dist - SP - dz, dist - SP);   // the cafe street has no cars: more on foot and on wheels there. Off the road the way is narrow: the faster the ride, the wider things stand, so that there is as long between them
  nextItem -= dz; if (nextItem <= 0) nextItem = spawnItems() ? 14 : rnd(55, 95);
  nextOncoming -= dt; if (nextOncoming <= 0) { spawnTraffic(false, SP); nextOncoming = rnd(2.4, 5); }   // the rest of the stream is drawn (ROAD.flow)
  // dynamic actors
  { const cars = dyn.filter(o => (o.t === 'car' || o.t === 'taxi' || o.t === 'bus') && !o.dead);
    for (const a of cars) for (const b of cars) { if (a === b || Math.abs(a.g.position.x - b.g.position.x) > 1.6) continue; const gap = a.g.position.z - b.g.position.z - (a.g.userData.len + b.g.userData.len) / 2; if (gap > 0 && gap < 30 && a.v > b.v) a.v = CARRY.follow(a.v, b.v, gap, dt); } }
  const stopZ = []; for (const o of scenery) if (o.userData.stop) stopZ.push(o.position.z);   // the bus shelters, which stand on the inner walk band
  for (let i = dyn.length - 1; i >= 0; i--) {
    const o = dyn[i], g = o.g;
    const prevZ = g.position.z; if (o.meet && o.vw === undefined && !o.dead && !o.step) o.v = SEE.meetPace({ d: dist - prevZ, v: o.v1 ??= o.v, was: o.v, D: o.meet, from: dist, speed });   // met where their row lies
    g.position.z += dz - o.v * dt;
    if (o.mv && !o.dead) o.mv(o, -g.position.z, dt);
    if (o.path && !o.dead) { const d = dist - g.position.z; g.position.x = CO.px(d) + o.off; g.position.y = CO.py(d) + (o.hop ? o.hop(d) : 0); g.rotation.y = o.face - Math.atan(CO.slopeX(d)); o.x = g.position.x; }
    if (g.userData.mixer) { const vis = g.position.z > -170 && !o.hid && !o.fold; g.visible = vis; }   // their steps, a car's wheels, a dog's trot: by the picture (js/carry.js)
    if ((o.t === 'taxi' || o.t === 'car' && !run && !o.cups && (lapInfo(RS.lap).swerve || AC.cut)) && !o.lc && cutIn(-g.position.z, g.userData.len / 2, speed - o.v) && sim.rand() < dt * 2) { // a lane change, blinking first: early enough to be read
      const opts = LANES.filter(l => Math.abs(l - o.x) === 3 && spotFree(l, g.position.z - 9, g.position.z + 9, 1.2) && !(hand && !hand.judged && ownRide() && Math.abs(l - hand.x) < 1.9 && seeRing(o)));   // never in before a ring
      if (opts.length) { o.tx = pick(opts); o.lc = 1; o.blinkT = 0; if (!o.hid) A.tone(880, .05, 'square', .015); } else o.lc = 2;
    }
    if (!o.dead && !o.still && PR.isCar(o)) PR.turnOff(o, dist - g.position.z, -g.position.z, P.x);
    if (o.lane && !o.dead) PR.stroll(o, dist - g.position.z);
    if ((o.t === 'car' || o.t === 'taxi' || o.t === 'bus' || o.t === 'oncoming') && !o.dead && !o.still && CO.COURSE === 'pangyo') leaveRoad(o, dt);
    if (o.lc === 1 && !o.off) {
      o.blinkT += dt; const on = Math.floor(o.blinkT * 3) % 2 === 0;
      for (const b of g.userData.blink) b.visible = false; const bi = o.tx > o.x ? 1 : 0; if (g.userData.blink[bi]) g.userData.blink[bi].visible = on;
      if (o.blinkT > CARRY.LANE.from) { o.x1 ??= g.position.x; g.position.x = lerp(o.x1, o.tx, CARRY.laneAt(o.blinkT)); if (o.blinkT >= CARRY.LANE.from + CARRY.LANE.t) { g.position.x = o.tx; o.x = o.tx; o.lc = 2; o.x1 = undefined; for (const b of g.userData.blink) b.visible = false; } } else o.x1 = undefined;
    }
    if ((o.t === 'car' || o.t === 'taxi' || o.t === 'bus') && !o.dead && !o.mf && g.position.z > 0 && g.position.z < 30) {   // someone down on the road, or only just up: those behind brake and wait
      const gap = g.position.z - g.userData.len / 2 - 1.6, held = (fell || RD.prot > 0 || o.v0) && Math.abs(g.position.x - P.x) < g.userData.w / 2 + .9 && gap < 16; if (held && gap > -1.2) { const v = Math.max(speed * .9, Math.sqrt(16 * Math.max(0, gap))); if (v < o.v) { o.v0 = o.v0 || o.v; o.v = v; } else if (o.v0) o.v = Math.min(o.v0, v, o.v + 5 * dt); } else if (o.v0) { o.v += 4 * dt; if (o.v >= o.v0) { o.v = o.v0; o.v0 = 0; } } }
    if ((!run || run.ev) && (o.t === 'car' || o.t === 'taxi' || o.t === 'bus') && !o.dead && !o.off && !o.mf && o.lc !== 1 && g.position.z < 20) {   // a ramp between the lanes: a little further over while they pass it
      let to = o.x; const hl = g.userData.len / 2, w = g.userData.w / 2; for (const q of dyn) if (q.t === 'ramp' && q.r) { const z = q.g.position.z - g.position.z;
        // it would pass that ramp before the rider's eyes, over on the yellow line: a little faster it is by while that is still far off, a little slower the rider is there first
        { const D = -q.g.position.z, past = -z + hl + 1, to2 = -z - q.r.len - hl - 6, gz = g.position.z; if (z < 0 && D > 40 && speed > 12 && to2 > 0 && Math.abs(o.x - q.x) < 1.8 && past / o.v > (D - 130) / speed && to2 / o.v < D / speed) {
          if (D > 140 && past * speed / (D - 130) < 17) { if (spotFree(o.x, gz - hl - 15, gz - hl - 2.5, .8, 'solid')) o.v = Math.min(17, o.v + 6 * dt); } else if (o.v > 6 && spotFree(o.x, gz + hl + 2.5, gz + hl + 15, .8, 'solid')) o.v -= 4 * dt; } }
        if (z + q.r.len > -hl - 1 - o.v * .6 && z < hl + 1) { to += giveWay(o.x, q.x); break; } }
      if (to === o.x) to = clamp(to, w - 4.3, 4 - w);   // a bus fills its lane and more: it keeps off the yellow lines, over to the middle a little
      if (Math.abs(g.position.x - to) < .8) { const e = to - g.position.x, w = clamp(e * 4, -1.4, 1.4); o.sw = (o.sw || 0) + clamp(w - (o.sw || 0), -5 * dt, 5 * dt); g.position.x += Math.abs(e) < .004 && Math.abs(o.sw) < .03 ? e : o.sw * dt; } else o.sw = 0; }
    if (o.t === 'bike') {
      if (!o.warned && !o.hid && warnDue(-g.position.z, speed - o.v)) { o.warned = 1; A.SFX.warn(); A.SFX.horn(.4); warn(o.wtxt || '배달 오토바이 역주행!', Math.abs(g.position.x - P.x) < .8 ? 0 : Math.sign(g.position.x - P.x)); }
      if (g.userData.poseRider && !g.userData.posed && !(o.box && o.box.rotation.y)) { g.userData.poseRider(); g.userData.posed = 1; }   // once: they sit still on it, whatever way it leans
    }
    else if (o.wtxt && !o.warned && !o.dead && warnDue(-g.position.z, speed - o.v)) { o.warned = 1; A.SFX.warn(); const wx = o.wx ?? g.position.x; warn(o.wtxt, Math.abs(wx - P.x) < .8 ? 0 : Math.sign(wx - P.x)); }   // what a room says of a thing no eye finds in time (rows' told)
    if (o.t === 'gorani') {
      const legs = g.userData.legs; if (o.by !== undefined) g.position.y = o.by = deerFoot(g.position.x, g.position.z, o.by);
      if (!o.go && g.position.z > -speed * (Math.abs(g.position.x - (o.cx || 0)) / 7.5 + o.off + .25) && !shutAt(g.position.z)) { o.go = 1; A.SFX.warn(); A.SFX.gorani(); warn('고라니 출몰!', -o.dir); }
      if (o.go) { o.a += dt * 11; const t = o.a / 11; g.position.x += o.dir * 7.5 * (CARRY.setOff(t, .12) - CARRY.setOff(t - dt, .12)); g.position.y = (o.by || 0) + Math.abs(Math.sin(o.a * .9)) * .45;
        if (!g.userData.run) { legs.forEach((l, k) => l.rotation.z = Math.sin(o.a * 1.8 + k * 1.3) * .7); g.userData.head.rotation.z = Math.sin(o.a) * .1; } }
      else o.idle = (o.idle || 0) + dt;
      o.x = g.position.x;
    }
    if (o.t === 'ped') {
      if (!o.go && g.position.z > -speed * (Math.abs(g.position.x) / 1.6 * .55 + .2) - 6 && !shutAt(g.position.z)) o.go = 1;
      if (o.go) { const t = o.gt = (o.gt || 0) + dt; g.position.x += o.dir * o.walk * (CARRY.setOff(t, .22) - CARRY.setOff(t - dt, .22)); }
      o.x = g.position.x;
      if (o.go && !o.honk && !o.hid && !o.dead && warnDue(-g.position.z, speed) && crosses(o.x, o.dir * o.walk, -g.position.z, speed, P.cx - CO.phw(dist), P.cx + CO.phw(dist))) { o.honk = 1; A.SFX.warn(); warn('무단횡단 주의!', -o.dir, 1.4); }
    }
    if (o.t === 'dog') {   // a step ahead of its walker, on the same line; trots at their pace, on the lead while both are up
      const w = o.lead; if (w && !w.gone && !w.dead) o.x = w.x + o.side;
      if (!o.dead) sidle(o, dt);
      if (o.leash) { const on = !!(w && !w.gone && !w.dead && !o.dead && Math.abs(g.position.z) < 150); o.leash.visible = on; }
    }
    if (o.t === 'walker' || o.t === 'robot') {   // on the inner band ahead of a shelter: over to the outer band (behind its glass) before reaching it
      if (o.x > 5 && o.x < 7.8 && stopZ.some(z => Math.abs(z - g.position.z) < 6.5)) o.x = 8.15 + ((g.position.z * 1.7) % .3 + .3) % .3;   // no dice: a seed keeps its street
      sidle(o, dt);
      { const wy = ROAD.walkY(g.position.x, dist - g.position.z); if (wy != null) g.position.y = CARRY.kerb(g.position.y, wy, dt); }   // down into a side street and up again
    }
    if (o.step) asideStep(o, dt);
    if (o.t === 'item') {
      if (o.by && !o.by.dead && !o.by.off) { o.v = o.by.v; o.x = g.position.x = o.by.g.position.x + o.dx; }   // the cups of a car go where it goes
      o.a += dt * 3; g.rotation.y += dt * 2.4; g.position.y = o.y0 + Math.sin(o.a) * .12;
      { const f = g.userData.fx, pu = .5 + .5 * Math.sin(o.a * 1.7); if (f.halo) { f.halo.scale.setScalar(f.s * (.85 + pu * .3)); f.ring.scale.setScalar(f.rs * (.8 + pu * .5)); } else { f.h = f.s * (.85 + pu * .3); f.r = f.rs * (.8 + pu * .5); }
        const c = cam.position, q = mode === 'play' && g.position.z > 0 ? clamp((Math.hypot(g.position.x - c.x, g.position.y - c.y, g.position.z - c.z) - .35) / 2.4, 0, 1) : 1; g.scale.setScalar(q || 1e-3); f.halo ? f.ring.visible = q > .98 : f.on = q > .98; }   // one that was missed gets no bigger in the picture as it comes to the lens: it never stands before the rider
      if (!o.got && Math.abs(g.position.z) < 1.1 && Math.abs(o.x - P.x) < (o.set ? TIGHT.TAKE : .9) && Math.abs(g.position.y - (P.gy + P.y + 1)) < 1.2) {
        o.got = 1; g.visible = false;
        if (o.kind === 'coffee') { coffee++; if (o.hot) { fill(.05); MV.flow = Math.min(1, MV.flow + .01); } gain(10 * (1 + MV.flow)); if (P.air) MV.left = Math.max(MV.left, 1.6); fill(.06); A.SFX.coffee(); gotItem('coffee', g, '#ffb24a'); if (gentle(tut.rides, RS.m) && ownRide() && ++RS.sips % SIPS.n === 0) drip(SIPS.batt); }
        if (o.kind === 'berry') { const w = TIGHT.PAY, all = ++o.set.n === TIGHT.N; coffee++; gain(w.pts * (1 + MV.flow) + (all ? w.all : 0)); charge(w.batt + (all ? w.allBatt : 0)); fill(w.fill); A.SFX.coffee(); gotItem('coffee', g, BERRY.CSS); if (all) { A.SFX.batt(); A.SFX.chain(4); pop(`딸기 라떼 3잔! +${w.all}`, BERRY.CSS, 1.15); pulse.batt = 1; } }
        if (o.kind === 'batt') { batt = Math.min(again() ? run.cap : 100, batt + PICK); A.SFX.batt(); gotItem('batt', g, '#c8f25a'); burst(o.x, 1, 0, 20, 1.5, 0xb6ff40); }
        if (o.kind === 'helmet') { P.shield = true; A.SFX.helmet(); gotItem('helmet', g, '#ffd23f'); }
      }
    }
    // collisions & near misses with things on our carriageway
    const D = DIM[o.t];
    if (D && !o.dead && !o.hid && mode === 'play') {
      const oz = g.position.z, ox = g.position.x;
      const veh = g.userData.len && (o.t === 'car' || o.t === 'taxi' || o.t === 'bus' || o.t === 'oncoming');
      const hz = veh ? g.userData.len / 2 : D[1];
      const hxw = veh ? g.userData.w / 2 : D[0];
      const y0 = g.position.y, y1 = y0 + tall(o);
      const dx = Math.abs(ox - P.x), pa = P.gy + P.y;
      const ram = veh && boost > 0 && !P.fall && !(P.air && pa > y1 - .95) ? Math.min(2.2, Math.max(0, speed - o.v) * .045) : 0;   // flat out it starts to give as the rider gets there, not a picture later
      if (Math.abs(oz) < hz + .55 + (oz < 0 ? ram : 0) && dx < hxw + .28 && pa < y1 && pa + 1.7 > y0) {
        if (veh && P.air && pa > y1 - (P.vy < 0 ? .85 : .55)) {   // come down on its roof, or nearly up on it: off it again, higher
          RD.ey = pa - y1; P.y = y1 - P.gy; if (MV.now) landed(P.vy); P.vy = 9.2; P.jumps = 1; RD.air = 0; RD.big = 0; goal('roof'); const p = MV.add('roof', '지붕 점프', 200); fill(.12); A.SFX.roof(); A.SFX.chain(MV.n); shake = Math.max(shake, .3); o.dip = 1; burst(P.x, y1, .2, 20, 2, 0xfff0d0); pop(withPts('지붕 점프', p), '#ffd23f', 1.3); o.passed = 1; }
        else if (RD.scr && RD.scr.o === o && !(boost > 0)) { }   // still along the side it was scraped on: once is enough
        else if (P.inv > 0 && !((RD.prot > 0 || veh) && !P.fall && boost > 0 && launchable(o.t))) {   // the next car in the row is shoved too, not ridden through
          if (isPerson(o.t) && (P.fall || RD.prot > 0)) stepAside(o); }
        else if (veh && !P.shield && !(boost > 0) && (scrape(dx, hxw + .28, oz, hz) || hxw + .28 - dx < .26 && Math.abs(oz) < hz + .6)) {   // along its side: the rider bounces off it, slower, and rides on. A mission takes a second for it, the ride some battery
          const s = Math.sign(P.x - ox) || 1; RD.scr = { o, s, t: 0, v: P.vx }; speed *= .8; P.inv = .5; o.passed = 1; if (run) MS.scrape(run); else lose(4); MV.hit(); RD.kick = 0; shake = Math.max(shake, .45); hitFx = .35; stop = .05; FEEL.r.kick(-s * .3 * CALM); A.SFX.scrape(-s); pop(run ? '긁힘 +1초' : '긁힘', '#ff8a6a'); burst(P.x - s * .25, P.gy + .7, 0, 46, 3.4, 0xffc060);
        }
        else if (veh && (P.shield || boost > 0) && launchable(o.t)) {   // a car gives way: shoved aside and turned, on its wheels
          if (!(boost > 0)) P.shield = false; P.inv = .8; o.dead = 1; o.lc = 2; o.shove = { ...shove(ox, P.x, g.userData.w, g.userData.len), x0: ox, y0: g.rotation.y }; P.vx = -o.shove.side * 2.4; P.ax = 0; speed *= .86; camCarry.on = 0; FEEL.z.kick(-.9 * CALM);
          A.SFX.block(); shake = Math.max(shake, .4); pop(boost > 0 ? '부스트 돌파!' : '헬멧 방어!', '#ffd23f'); hitLog.push({ t: o.t, launched: true, fell: false });
        }
        else if ((P.shield || boost > 0) && launchable(o.t)) {
          P.shield = boost > 0 ? P.shield : false; P.inv = .8; if (isLight(o.t)) scatter(o, speed * 1.15, Math.sign(P.x - ox) || 1, 1.5); else { o.dead = 1; o.dvy = boost > 0 ? 9 : 6; o.dvx = (ox - P.x || 1) * 4; } A.SFX.block(); shake = .5; flash = .2; burst(ox, y0 + 1, oz, 40, 3);
          pop(boost > 0 ? '부스트 돌파!' : '헬멧 방어!', '#ffd23f'); hitLog.push({ t: o.t, launched: true, fell: false });
        } else if (P.walk && !veh && o.t !== 'bike') { speed = Math.min(speed, .3); P.inv = .4; }
        else {
          // a person or an animal: never sent flying, boost or helmet or not. They step back out of the way; the rider falls
          if (isPerson(o.t)) stepAside(o);
          hitLog.push({ t: o.t, launched: false, fell: true }); crash(o.why || o.t, o); return;
        }
      }
      // about to be passed close by: its tyres and engine swell up at that side before it is beside the rider
      if (veh && !o.heard && !o.passed && oz < 0 && speed - (o.v || 0) > 6) { const tt = (-oz - hz) / (speed - (o.v || 0)); if (tt < .55 && dx - hxw < 2.6 && !(dx < hxw)) { o.heard = 1; A.SFX.swell(Math.max(.12, tt), Math.sign(ox - P.x) || 1, clamp(1.25 - (dx - hxw) / 2.6, .25, 1), o.t === 'bus'); } }
      // passed it?
      if (prevZ < 0 && oz >= 0 && !o.passed) {
        o.passed = 1;
        const gap = dx - hxw - .28;
        if (o.bell && BELL.passed(o, gap)) bellChain();   // a warned person passed with room to spare: manners, never points
        if (gap < 1.0 && gap > -0.01 && pa < y1 + .6 && pa + 1.7 > y0 && nearMissCounts(o.t) && !P.fall && earned(T, RD.fellT)) {
          const side = Math.sign(ox - P.x) || 1, tier = nearTier(gap) || 1, between = threaded(FEEL.last, T, side); FEEL.last = { t: T, side };
          const pts = MV.add(between ? 'between' : tier > 1 ? 'near2' : 'near', between ? '틈새 돌파' : tier > 1 ? '초근접' : '아슬아슬', 60 * (between ? 3 : tier)); A.SFX.chain(MV.n); fill(.14);
          slow = between || tier > 1 ? .5 : .24; camPunch = 1; A.SFX.near(between ? 2 : tier, side); if (between || tier > 1) pop(withPts(between ? '틈새 돌파!' : '초근접!', pts), between ? '#ffd23f' : '#ffb27a', 1.1); else if (ownRide()) popSide(`+${pts}`, '#fff', side); goal('near'); shake = Math.max(shake, tier > 1 ? .3 : .16); brush(side, between ? 1.9 : tier > 1 ? 1.7 : .9); RD.kick = Math.max(RD.kick, between || tier > 1 ? 3 : 2);
        } else if (o.t === 'car' || o.t === 'taxi' || o.t === 'bus') { const side = Math.sign(ox - P.x) || 1; A.SFX.pass(clamp(1.6 - dx / 4, .2, 1), side); if (gap < 2.6 && gap > 0) brush(side, (o.t === 'bus' ? .55 : .25) * (1.4 - gap * .4)); }
      }
    }
    if (o.shove) { const s = o.shove; s.t += dt; const e = shoveAt(s); g.position.x = s.x0 + e.x; g.rotation.y = s.y0 + e.yaw; g.rotation.z = -s.side * .07 * Math.sin(clamp(s.t / .42, 0, 1) * Math.PI); o.v *= Math.exp(-dt * 1.3); o.x = g.position.x;   // rolls out, tilting a little on its springs
      if (!s.hit && Math.abs(g.position.z) < g.userData.len / 2 + .8) { s.hit = 1; stop = .05; shake = Math.max(shake, .55); flash = Math.max(flash, .12); FEEL.r.kick(s.side * .06 * CALM); burst(P.x + s.side * .3, P.gy + .8, -.6, 46, 3.2, 0xffc060); }
      if (s.t < .5 && fxRnd(0, 1) < .5) burst(g.position.x - s.side * g.userData.w / 2, P.gy + .1, g.position.z + g.userData.len / 2, 2, 1.2, 0xb8b2a8); }
    else if (o.flown) { }   // js/scatter.js has it
    else if (o.dead) { g.position.y += o.dvy * dt; o.dvy -= 22 * dt; g.position.x += o.dvx * dt; if (o.t === 'dog') { if (o.dvy > 3) o.dvy = 3; if (g.position.y < .16) { g.position.y = .16; o.dvy = 0; o.dvx *= .9; } } else { g.rotation.x += dt * 5; g.rotation.z += dt * 3; if (o.roll && g.position.y < .16 && o.dvy < 0) { g.position.y = .16; o.dvy *= -.4; o.dvx *= .6; o.v *= .55; g.rotation.x += (Math.round(g.rotation.x / Math.PI + .5) * Math.PI - Math.PI / 2 - g.rotation.x) * .5; } } }
    if (o.t === 'oncoming' && !o.hid && prevZ < -2 && g.position.z >= -2 && Math.abs(o.x - P.x) < 12) A.SFX.pass(.5, Math.sign(g.position.x - P.x));
    if (g.position.z > 40 || g.position.z < SP - 200 || g.position.y < -20) { dropDyn(o); dyn.splice(i, 1); }
  }
  SCAT?.step(dt, dz, bedAt); BELL.ease(dyn, dt); bellT = Math.max(0, bellT - dt);
  if (auto && bellT <= 0 && dyn.some(o => BELL.HEARS.has(o.t) && !o.bell && !o.dead && o.g.position.z < -18 && o.g.position.z > -46 && Math.abs(o.g.position.x - P.x) < 3.2)) ringBell();   // TEMP(dev): the auto-drive rings too
  if (TW.active()) { TW.step(dt, dz); if (auto) TW.auto(); }
  // spawn same-direction traffic from far ahead to keep the road busy
  nextOurs -= dz; if (nextOurs <= 0) { spawnTraffic(true, SP); nextOurs = rnd(45, 90) / (run ? MFX.traffic() : lapInfo(RS.lap).traffic) * (early(dist - SP) ? 1.6 : 1); }
  // a building entrance in front of you while walking on the sidewalk
  lobbyNear = null;
  if (P.walk && !P.indoor && (P.x > 8.8 || P.x < -18)) {
    const sd = P.x > 0 ? 1 : -1;
    for (const o of scenery) { const L = o.userData.lobby; if (L && L.side === sd && Math.abs(o.position.z) < L.d / 2 - .8) { lobbyNear = L; break; } }
  }
  $('lobbyBtn').classList.remove('in'); $('lobbyBtn').hidden = !lobbyNear; if (lobbyNear) $('lobbyBtn').textContent = L((MOB ? '' : 'E · ') + lobbyNear.name + (lobbyNear.kind === 'cafe' ? ' 들어가기' : ' 로비 들어가기'));
  combo = MV.n; goalTick(dt); tutStep(dt); if (sideWord && (sideWord.l -= dt) <= 0) sideWord = null;
  // the gauge has just filled (coffee or near misses): say so once, until the boost is spent
  if (gauge >= 1 && !fullNoted) { fullNoted = true; if (tut.rides < 4) pop(MOB ? '부스트 준비!' : '부스트 준비! · Shift', '#ffd23f'); } else if (gauge < 1) fullNoted = false;
  for (const p of pops) p.l -= dt; pops = pops.filter(p => p.l > 0);
}

/* ================= visuals each frame ================= */
// wet-road light reflections: long additive streaks under every head/tail light, stretched toward the viewer
const M_REFL = { w: null, r: null };
{ const t = TX.streak(); M_REFL.w = new THREE.MeshBasicMaterial({ map: t, color: 0xfff0d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: true });
  M_REFL.r = M_REFL.w.clone(); M_REFL.r.color.set(0xff2a30); }
const reflGeo = new THREE.PlaneGeometry(.42, 2.8).rotateX(-Math.PI / 2).translate(0, 0, 1.4);
function addReflections(g) {
  const u = g.userData; u.refl = [];
  const add = (f, mat) => {
    const m = new THREE.Mesh(reflGeo, mat); m.position.set(f.position.x, .03, f.position.z); m.renderOrder = 2;
    // streak always points toward the camera (+z in world): flip for objects rotated to face us
    if (Math.abs(g.rotation.y) > 1.5) m.rotation.y = Math.PI;
    g.add(m); u.refl.push(m);
  };
  if (Array.isArray(u.head)) for (const f of u.head) add(f, M_REFL.w);
  if (u.tailF) for (const f of u.tailF) add(f, M_REFL.r);
}
let envTex = null, weatherK = { rain: 0, cloud: .15 }, indoorK = 0, probeT = 0;
// the light of the rooms (js/rooms.js mood): dimK how much of the day is shut out where the rider is, eyeK how far their eyes have got used to it. The eyes come
// after: dark at first on the way in, and out again into a day that is all white for a moment
let dimK = 0, eyeK = 0, MOOD = null, glossK = 0;   // glossK: how much a room's polished floor or wet stone mirrors what stands on it (mood.gloss; the film pass draws it: js/gfx.js wetK)
const _c3 = new THREE.Color(), AMBK = .5, RAYK = .14;   // AMBK: mean sky radiance as a share of the horizon colour
// the store's ceiling lights. They are never hidden, only dimmed to nothing outdoors: three.js builds every material's shader for a
// given number of lights, so showing a light when the store came into view rebuilt the shader of everything on screen at once (a
// stall of seconds on a phone, on the first lap and partly on the second, until every variant was cached)
const _near = [{}, {}], NOL = [];
// where a piece of the street has its lamps, from its own place: a lamp post's head, a stretch of the trail's slim ones
const lightsOf = o => o.userData.lights || (o.userData.lights = o.userData.lamp ? [[o.userData.lamp.dir * 3, 8.6, 0]] : o.children.length ? (() => { let f = NOL; o.traverse(c => { if (c !== o && c.userData.lights) f = c.userData.lights; }); return f; })() : NOL);
const inLights = [0, 1].map(() => { const l = new THREE.PointLight(0xfff0dc, 0, 60, 1.4); scene.add(l); return l; });
const _up = new THREE.Vector3(0, 1, 0);
// daylight against shade: how strong the sun, what the sky gives, the exposure. A street in the sun is lit by the sun: with the ambient
// light this high before, no shadow showed on the ground and everything looked printed on card
// three.js lights every material with the scene's environment at one strength and passes over the material's own envMapIntensity. Here glass
// that asks for more of it gets it (and what asks for none, none); the duller ones were painted without and stay as they are
const ENVB = { v: 1 };
THREE.MeshStandardMaterial.prototype.onBeforeRender = function (r, sc) { if (sc === scene) { const k = this.envMapIntensity; sc.environmentIntensity = ENVB.v * (k > 1 || k === 0 ? k : 1); } };
let townK = 0;
const LK = { sun: 1.8, hemi: 1.3, env: 1.3, expo: .93, lift: .5 };
function updateLook(dt, rdt) {
  const ds = dayState(dist), sp = ds.sky;
  // weather blend
  const wantRain = sp ? sp.rain : weather === 'rain' ? 1 : 0, wantCloud = sp ? sp.overcast : weather === 'clear' ? .12 : weather === 'cloudy' ? .7 : 1;
  weatherK.rain += (wantRain - weatherK.rain) * Math.min(1, rdt * .25);
  weatherK.cloud += (wantCloud - weatherK.cloud) * Math.min(1, rdt * .25);
  rainAmt = weatherK.rain; wet += ((rainAmt > .3 ? 1 : 0) - wet) * Math.min(1, rdt * (rainAmt > .3 ? .2 : .05)); if (sp) wet = sp.wet ?? (rainAmt > .3 ? 1 : 0);
  const cl = weatherK.cloud, nightK = clamp((-ds.el + 2) / 14, 0, 1);
  // sun / sky
  const el = THREE.MathUtils.degToRad(ds.el), az = THREE.MathUtils.degToRad(ds.az);
  if (ds.dir) sunDir.fromArray(ds.dir); else sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
  // on a bend the rider turns and the sky stays: the sun and the picture round it swing the other way
  const turn = bends() ? bends().skyTurn(dist) : 0; if (turn) sunDir.applyAxisAngle(_up, turn);
  SU.sunPosition.value.copy(sunDir);
  const lowSun = ds.el < 15 ? clamp(1 - ds.el / 15, 0, 1) : 0;
  SU.turbidity.value = lerp(sp ? sp.turb : lerp(1, 1.6, lowSun), 14, cl); SU.rayleigh.value = (sp ? sp.ray : lerp(3, 2.6, lowSun)) * lerp(1, .5, cl);
  SU.gain.value = lerp(lerp(.45, .52, clamp((ds.el - 20) / 25, 0, 1)), .35, cl); SU.sat.value = lerp(lerp(1.35, 1.6, clamp((ds.el - 12) / 25, 0, 1)), .75, cl); SU.alpha.value = POST.raysOn ? 0 : 1; SU.disc.value = clamp(1 - cl * 1.15, 0, 1);
  SU.zen.value.setRGB(.13, .35, .92).lerp(tmpC2.setRGB(.42, .5, .72), clamp(1 - ds.el / 25, 0, 1)).lerp(tmpC2.setRGB(.8, .82, .86), cl);   // softer overhead when the sun is low
  // after sunset: twilight blue with an afterglow where the sun went, then the city's own glow on the horizon
  { const tw = clamp(1 - Math.abs(ds.el + 3) / 8, 0, 1), ag = clamp(1 - Math.abs(ds.el + 1) / 7, 0, 1), ng = smooth(clamp((-ds.el - 6) / 8, 0, 1)), k = 1 - cl * .6;
    SU.glow.value.setRGB((.1 * tw + .03 * ng) * k, (.16 * tw + .045 * ng) * k, (.34 * tw + .09 * ng) * k); SU.aft.value.setRGB(.9 * ag * k, .38 * ag * k, .12 * ag * k); }
  sky.position.copy(cam.position);
  stars.position.copy(cam.position); stars.material.opacity = (sp ? clamp((nightK - .4) / .5, 0, 1) * (sp.stars ?? 1) : nightK) * (1 - smooth(clamp((cl - .15) / .45, 0, 1)));   // no star shows through a closed sky
  moon.position.copy(cam.position).add(_v.set(-.16, .5, -1).normalize().multiplyScalar(1400)); moon.lookAt(cam.position); moon.material.opacity = sp ? 0 : nightK * (1 - smooth(clamp((cl - .2) / .5, 0, 1)));
  const fogCol = tmpC1.setHex(ds.fog).lerp(tmpC2.set(nightK > .5 ? '#1a2030' : '#8f99a3'), cl * .6);
  scene.fog.color.copy(fogCol); scene.fog.near = sp ? sp.fog[0] : lerp(100, 30, rainAmt); scene.fog.far = sp ? sp.fog[1] : lerp(680, 330, rainAmt); GFX.HAZE.h[3] = .5 * cl * (1 - nightK);
  if (AIR.k) { const a = smooth(clamp((AIR.h - 30) / 500, 0, 1)); scene.fog.near = lerp(scene.fog.near, 1500, a); scene.fog.far = lerp(scene.fog.far, 21000, a); fogCol.lerp(tmpC2.set(0x8fb8ea), a * .75); scene.fog.color.copy(fogCol); }   // the air between here and the hills is blue
  // the sun's light fades out as it sets; only then does the light turn round and come back from the moon's side
  const sunVis = nightK > .6 ? smooth(clamp((nightK - .6) / .3, 0, 1)) : 1 - smooth(clamp((nightK - .25) / .35, 0, 1));
  sun.color.setHex(ds.sunCol); sun.intensity = ds.sunI * lerp(1, .25, cl) * sunVis;
  const dayK = (1 - nightK) * (1 - indoorK) * (AIR.k ? 1 - smooth(clamp((AIR.h - 30) / 400, 0, 1)) : 1); sun.intensity *= lerp(1, LK.sun, dayK); FX.uniforms.liftK.value = lerp(1, LK.lift, dayK);
  const ld = (nightK > .6 ? _v.set(.35, .8, -.3) : _v.copy(sunDir).setY(Math.max(.22, sunDir.y))).normalize();
  { const size = GFX.fitShadow(sun, ld, P.x, P.gy, SHQ.ahead), sh = sun.shadow, tx = size / sh.mapSize.x; sh.bias = -.1 / (sh.camera.far - sh.camera.near); sh.normalBias = Math.max(.04, tx * 1.1); }
  // haze: warm and bright toward the sun, by the hour
  { const hz = GFX.HAZE, k = clamp(sunDir.y * 5 + .35, 0, 1) * (1 - cl * .85) * (1 - nightK);
    hz.sun[0] = sunDir.x; hz.sun[1] = sunDir.y; hz.sun[2] = sunDir.z; hz.sun[3] = k * .7;
    tmpC2.setHex(ds.sunCol).multiplyScalar(lerp(.42, .12, clamp(ds.el / 40, 0, 1))); hz.glow[0] = tmpC2.r; hz.glow[1] = tmpC2.g; hz.glow[2] = tmpC2.b; }
  indoorK += ((P.indoor && !CO.roomAt(dist) ? 1 : 0) - indoorK) * Math.min(1, rdt * 3);
  if (indoorK > .01) { scene.fog.color.lerp(tmpC2.set(0x6f665c), indoorK); scene.fog.near = lerp(scene.fog.near, 140, indoorK); scene.fog.far = lerp(scene.fog.far, 900, indoorK); }
  const md = CO.roomsOn() && !AIR.k ? RM.moodAt(dist + 3) : null; if (md) MOOD = md; glossK += ((md && md.gloss || 0) - glossK) * Math.min(1, rdt * 6); dimK = md ? lerp(dimK, md.k, Math.min(1, rdt * 14)) : Math.max(0, dimK - rdt * 7); eyeK += ((md ? md.k : 0) - eyeK) * Math.min(1, rdt * (md && md.k > eyeK ? 2.6 : 1.9));
  hemi.intensity = ds.hemiI * lerp(1, 1.15, cl); hemi.color.copy(fogCol).lerp(tmpC2.set(0xffffff), .4);
  scene.environmentIntensity = ds.envI * (1 - indoorK * .35); hemi.intensity *= (1 - indoorK * .3) * lerp(1, LK.hemi, dayK * (1 - cl * .6)); scene.environmentIntensity *= lerp(1, LK.env, dayK * (1 - cl * .6)); ENVB.v = scene.environmentIntensity;
  R.toneMappingExposure = lerp(ds.expo * lerp(1, 1.12, cl), Math.min(ds.expo * lerp(1, 1.12, cl), 1), cl * (1 - nightK)) * (1 - indoorK * .4) * lerp(1, LK.expo, dayK); R.toneMappingExposure = lerp(R.toneMappingExposure, .5, indoorK);
  // the rooms out of doors by night (from the second lap on): the town's own light, so that what is in the way is seen as early as by day
  townK += (((!md || !md.k) && nightK > .3 && !AIR.k && CO.roomAt(dist + 3) ? nightK : 0) - townK) * Math.min(1, rdt * 2.2); if (townK > .01) { hemi.intensity += .95 * townK; hemi.color.lerp(tmpC2.set(0x9fb4e6), .6 * townK); scene.environmentIntensity *= 1 + .6 * townK; ENVB.v = scene.environmentIntensity; R.toneMappingExposure *= 1 + .12 * townK; }
  scene.userData.day = 1 - nightK;   // for the rooms below ground (js/rooms/deep.js)
  if (dimK > .004 || eyeK > .004) {
    const m = MOOD, day = 1 - .85 * nightK; sun.intensity *= 1 - dimK; hemi.intensity = lerp(hemi.intensity, m.abs ? m.hemi : hemi.intensity * (m.hemi ?? .3), dimK); scene.environmentIntensity *= lerp(1, m.env ?? .22, dimK); ENVB.v = scene.environmentIntensity;
    hemi.color.lerp(tmpC2.set(m.tint ?? 0xdfe6ea), dimK * .7); R.toneMappingExposure = lerp(R.toneMappingExposure, m.abs ? m.expo : R.toneMappingExposure * (m.expo ?? 2), eyeK);   // abs: it has lamps of its own and looks the same at every hour
    // what is outside is seen as a glare at the way out (m.out: metres to it); where that is out of sight the far end lies in the dark
    if (m.out !== undefined) { scene.fog.color.lerp(tmpC2.set(m.glare ?? 0xfff4de).multiplyScalar(lerp(.12, 1.1, day)), dimK); scene.fog.near = lerp(scene.fog.near, Math.max(3, m.out), dimK); scene.fog.far = lerp(scene.fog.far, Math.max(3, m.out) + (m.reach ?? 60), dimK); }
    else { scene.fog.color.lerp(tmpC2.set(m.fog ?? 0x14171a), dimK); scene.fog.near = lerp(scene.fog.near, m.near ?? 30, dimK); scene.fog.far = lerp(scene.fog.far, m.far ?? 170, dimK); }
  }
  if (SHOW.dim < 1) { R.toneMappingExposure *= SHOW.dim; SHOW.lamp = 1 - SHOW.dim; SHOW.dim = Math.min(1, SHOW.dim + rdt * 2); } else SHOW.lamp = 0;   // the lamps flicker or go out for a moment (a room's surprise)
  if (AIR.k) R.toneMappingExposure *= 1 + .42 * smooth(clamp((AIR.h - 30) / 500, 0, 1));   // the whole town in the sun, not the street's shade
  // night lighting
  const lampOn = clamp((nightK - .05) * 2 + cl * .25 * (ds.el < 25 ? 1 : 0), 0, 1);
  // two lamps that light what is near the rider: the ceiling's indoors, after dark the two street lamps they are passing, so the light comes over them and goes
  if (dimK > .02 && MOOD.lamp) {   // the ceiling's lamps, every gap metres: the next one, and the one before or after it, whichever is nearer
    const L = MOOD.lamp, G = L.gap || 12, q = dist / G, b = Math.floor(q), f = q - b;
    inLights.forEach((l, i) => { const n = i ? f < .5 ? b : b + 2 : b + 1, w = i ? Math.abs(1 - 2 * f) : 1; l.color.set(L.col ?? 0xeaf2ff); l.distance = L.far || 26; l.intensity = dimK * w * (L.k || 14); l.position.set(CO.px(n * G) + (L.x || 0), CO.py(n * G) + (L.y || 2.7), dist - n * G + viewZ); });
  }
  else if (indoorK > .02) for (const [i, l] of inLights.entries()) { l.color.setHex(0xfff0dc); l.distance = 60; l.intensity = indoorK * 26; l.position.set(CO.px(dist + 6 + i * 24), 10, -6 - i * 24); }
  else {
    let n = 0; const Q = _near; Q[0].z = Q[1].z = 99;
    if (lampOn > .02 && !AIR.k) for (const o of scenery) { const L = lightsOf(o); for (const l of L) { const z = o.position.z + viewZ + l[2]; if (Math.abs(z) > 34 || Math.abs(z) >= Math.abs(Q[1].z)) continue; const q = Q[1]; q.x = o.position.x + l[0]; q.y = o.position.y + l[1]; q.z = z; q.k = l[1] > 6 ? 46 : 13; if (Math.abs(q.z) < Math.abs(Q[0].z)) { Q[1] = Q[0]; Q[0] = q; } } }
    for (const l of inLights) { const q = Q[n++]; l.intensity = q.z < 99 ? lampOn * q.k * smooth(clamp((34 - Math.abs(q.z)) / 16, 0, 1)) : 0; if (q.z < 99) { l.color.setHex(0xffd2a0); l.distance = 26; l.position.set(q.x, q.y, q.z); } }
  }
  // ambient light and reflections: a probe of this very sky, redone a few times a second as the hour and weather move
  probeT -= rdt;
  if (probeT <= 0 || !scene.environment) {
    probeT = .35;
    // what the sky gives a wall or the ground: half the horizon's colour, half a blue of the same brightness (the horizon is only this warm toward the sun)
    const fl = fogCol.r * .2126 + fogCol.g * .7152 + fogCol.b * .0722, ak = AMBK * .5;
    const amb = tmpC2.setRGB((fogCol.r + fl * .8) * ak, (fogCol.g + fl * .92) * ak, (fogCol.b + fl * 1.1) * ak), sc = _c3.copy(sun.color).multiplyScalar(nightK > .6 ? 0 : sun.intensity);
    PROBE.set(sunDir, sc, amb, fogCol, wet, lampOn); scene.environment = PROBE.update();
  }
  for (const m of CITY.night.mats) {
    if (m.userData.lamp) m.emissiveIntensity = lampOn * 4;
    else if (m.userData.lobby) m.emissiveIntensity = .22 + lampOn * .75;
    else if (m.userData.reflect) m.emissiveIntensity = lampOn * .6;
    else m.emissiveIntensity = .03 + lampOn * .85;
  }
  for (const m of CITY.night.glows) { m.opacity = lampOn * .5; m.visible = lampOn > .01; }
  for (const m of CITY.night.pools) { m.opacity = lampOn * .2; m.visible = lampOn > .01; }
  for (const m of CITY.night.cones) { m.uniforms.k.value = lampOn * (.07 + rainAmt * .2); m.visible = lampOn > .01; }
  for (const [m, a, b] of CITY.night.petals) m.color.lerpColors(a, b, nightK);
  for (const m of CITY.night.signs) m.emissiveIntensity = (.22 + lampOn * .62) * (1 - indoorK * .6);
  for (const m of CITY.night.inner) m.color.setScalar(lerp(.5, 1.12, lampOn)); // shop interiors: dim behind the glass by day, lit after dark
  HERO.mats.innerMall.color.setScalar(lerp(lerp(.8, 1.1, lampOn), 1.5, indoorK));
  headLight.intensity = (lampOn * (60 + 45 * townK) + SHOW.lamp * 260 + rainAmt * 10) * (1 - wet * .55);
  for (const k in itemGlow) itemGlow[k].opacity = lerp(.8, .5, lampOn);
  bloom.strength = lerp(.07, .3, lampOn) + rainAmt * .06 + (boost > 0 ? .08 : 0);
  bloom.threshold = lerp(1.7, .95, lampOn);
  bloom.strength *= 1 - indoorK * .75; bloom.threshold = lerp(bloom.threshold, 1, indoorK);
  // wet road
  GFX.GROUND.wet.value = wet;
  roadMat.envMapIntensity = lerp(1, 1.5, wet);   // darker and smoother: every ground material does that by itself (GFX.uneven)
  // flares on vehicles at night
  const lightsOn = lampOn > .05 || rainAmt > .3, reflK = wet * Math.max(lampOn, rainAmt * .7);
  M_REFL.w.opacity = reflK * .26; M_REFL.r.opacity = reflK * .24; HO.dusk(lampOn);
  for (const o of dyn) {
    const u = o.g.userData;
    if (Array.isArray(u.head)) for (const f of u.head) { f.visible = lightsOn; f.material.opacity = Math.max(lampOn, rainAmt * .6); }
    if (u.tailF) for (const f of u.tailF) f.visible = lightsOn || !!u.lit;
    if (reflK > .02 && !u.refl && (u.tailF || Array.isArray(u.head))) addReflections(o.g);
    if (u.refl) for (const m of u.refl) m.visible = reflK > .02;
  }
  if (rider) { if (!rider.refl) { rider.refl = new THREE.Mesh(reflGeo, M_REFL.r); rider.refl.position.set(0, .03, rider.sc.tail[1] + .04); rider.refl.scale.set(.6, 1, .5); rider.scooter.add(rider.refl); } rider.refl.visible = reflK > .02; rider.scooter.userData.headFlare.visible = lampOn > .05; rider.scooter.userData.tailFlare.visible = lampOn > .05 || rainAmt > .3; }
  PZ.light(clamp((ds.el + 4) / 16, 0, 1) * lerp(1, .62, cl), lampOn, fogCol, tmpC2.copy(SU.zen.value).multiplyScalar(.8), sunDir);
  // the photographed sky, once its pictures are here: the drawn clouds stay for fog only
  const photo = SKYP.update(ds.el, sp ? ds.az < 180 : ds.t < .4 || ds.t > .85, cl, nightK, fogCol, (1 - .22 * smooth(clamp((22 - ds.el) / 10, 0, 1)) * (1 - nightK)) / R.toneMappingExposure ** .6, sp && sp.pic);   // a low sun's sky held back a little: the street under it is what counts
  // the hills on the horizon, the two cloud layers and the preset's moon (js/skyfx.js); the classic ride's clouds follow its weather
  if (CITYSKY) CITYSKY.update({ deep: RM.deep(dist), d: dist, at: viewZ, head: bends() ? bends().heading(dist) : undefined, sky: AIR.k, high: AIR.high !== false, night: lampOn, fogFar: scene.fog.far, dt: rdt, marks: AIR.t < 0 ? 1 : clamp(1 - AIR.t / 1.6, 0, 1), show: !TW.active() && indoorK < .9, cam: cam.position, eye: AIR.t < 0 ? cam : null, beside: innerWidth > 700, sunCol: AIR.k ? tmpC2.copy(sun.color).lerp(_c3.set(0xffffff), .5) : null });
  SKYFX.update(cam, dist, bends() ? bends().heading(dist) * 57.2958 : SKY.headingAt(dist, CO.COURSE), sunDir, { fog: fogCol, sunCol: ds.sunCol, el: ds.el, nightK, cl, low: photo || !SKYP.failed ? 0 : sp ? sp.low : lerp(.22, .9, cl), high: photo || !SKYP.failed ? 0 : sp ? sp.high : .3 * (1 - cl), fogFar: scene.fog.far, moon: sp ? ds.moon : null, dt: rdt });
  // thunder in heavy rain
  if (rainAmt > .8 && mode === 'play') { thunderT -= rdt; if (thunderT <= 0) { thunderT = fxRnd(9, 20); flash = .3; A.SFX.thunder(); } }
  return { lampOn, nightK };
}

function updateParticles(dt) {
  if (ringAt) { ringAt.t += dt; const u = ringAt.t / .5, r = 1 + 4.6 * (1 - (1 - Math.min(1, u)) ** 2) * ringAt.k; dustRing.visible = u < 1; dustRing.position.set(ringAt.x, P.gy + .06, dist - ringAt.d + viewZ); dustRing.scale.set(r, 1, r); dustRing.material.opacity = .3 * ringAt.k * (1 - Math.min(1, u)); if (u >= 1) ringAt = null; }
  // speed lines
  const sl = clamp((speed - 26) / 14, 0, 1) * .5 + (boost > 0 ? .6 : 0);
  speedLines.material.opacity = sl;
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < SL_N; i++) {
    const d = slData[i]; d.z += (speed * 2.4) * dt; if (d.z > 12) { d.z = fxRnd(-100, -60); d.x = P.x + fxRnd(-14, 14); d.y = P.gy + fxRnd(.3, 8); if (Math.abs(d.x - P.x) < 2.2 && d.y - P.gy < 2.6) d.x += 4 * Math.sign(d.x - P.x || 1); }
    if (d.z > -8 && Math.hypot(d.x - cam.position.x, d.y - cam.position.y) < 1.8) d.x += 3.6 * Math.sign(d.x - cam.position.x || 1);   // right before the lens a streak would be a pale blot over the road
    mtx.makeRotationX(-Math.PI / 2); mtx.setPosition(d.x, d.y, d.z); speedLines.setMatrixAt(i, mtx);
  }
  speedLines.instanceMatrix.needsUpdate = true; speedLines.visible = sl > .01;
  // rain: streaks fall and slant toward the camera with speed
  const inK = Math.max(indoorK, MOOD && MOOD.dry !== 0 ? dimK : 0); rain.visible = rainAmt > .02 && inK < .9; rain.material.opacity = rainAmt * .75 * (1 - inK);
  if (rain.visible) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(speed * .6, 16), 0, 0));
    const s = new THREE.Vector3(1, 1 + speed * .02, 1);
    for (let i = 0; i < RN; i++) {
      const d = rnData[i]; d.y -= d.v * dt; d.z += speed * .6 * dt;
      if (d.y < P.gy - 8 || d.z > 14) { d.y = P.gy + fxRnd(8, 22); d.z = fxRnd(-60, 8); d.x = P.x + fxRnd(-22, 22); }
      mtx.compose(_v.set(d.x, d.y, d.z), q, s); rain.setMatrixAt(i, mtx);
    }
    rain.instanceMatrix.needsUpdate = true;
  }
  // sparks
  for (let i = 0; i < SPK; i++) { if (spkLife[i] <= 0) { spkPos[i * 3 + 1] = -99; continue; } spkLife[i] -= dt; spkVel[i * 3 + 1] -= 9 * dt; spkPos[i * 3] += spkVel[i * 3] * dt; spkPos[i * 3 + 1] += spkVel[i * 3 + 1] * dt; spkPos[i * 3 + 2] += (spkVel[i * 3 + 2] + (mode === 'play' ? speed : 0)) * dt; }
  sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true;
  // wheel spray on wet road, and through the water of a room (a landing in it throws up more)
  const pool = mode === 'play' && !P.indoor ? RM.wetAt(dist) : 0; if (pool && RD.flew && !P.air) burst(P.x, P.gy + .05, -.4, 46, 3, 0xcfe4e6, speed * .55); RD.flew = P.air;
  if ((wet > .4 || pool) && mode === 'play' && !P.air && !P.indoor) for (let k = 0; k < (pool ? 9 : 4); k++) { const i = sprI++ % SPR; sprPos[i * 3] = P.x + fxRnd(-.1, .1); sprPos[i * 3 + 1] = P.gy + .15; sprPos[i * 3 + 2] = .7; sprVel[i * 3] = fxRnd(-1, 1); sprVel[i * 3 + 1] = fxRnd(1, 2.5); sprVel[i * 3 + 2] = fxRnd(3, 7); sprLife[i] = fxRnd(.3, .6); }
  for (let i = 0; i < SPR; i++) { if (sprLife[i] <= 0) { sprPos[i * 3 + 1] = -99; continue; } sprLife[i] -= dt; sprVel[i * 3 + 1] -= 9 * dt; sprPos[i * 3] += sprVel[i * 3] * dt; sprPos[i * 3 + 1] += sprVel[i * 3 + 1] * dt; sprPos[i * 3 + 2] += sprVel[i * 3 + 2] * dt; }
  spray.geometry.attributes.position.needsUpdate = true; spray.visible = wet > .3 || pool > 0;
}

// the wheels' light, dust, sparks and marks (js/wheelfx.js). The street moves in whole steps, so what lies on it goes by the step's distance (dist + viewZ)
let WFX = null, wfxD = 0, FLOW = null;
function initWheels() {
  const [f, b] = [-.478, .445]; WFX = makeWheelFx(scene, { dot: softDot, front: f, rear: b, r: .135 }); for (const m of WFX.parts) rider.scooter.add(m); dress();
}
function wheelFx(dt, look) {
  if (!WFX) return;
  const D = dist + viewZ, dz = D - wfxD; wfxD = D; if (Math.abs(dz) > 8) WFX.clear();
  const sg = CO.segAt(dist), day = 1 - look.nightK * .86, ground = sg.deck ? [.56, .47, .38] : sg.trail && !TW.active() ? [.66, .57, .43] : sg.pl || sg.cafe ? [.74, .73, .71] : [.58, .57, .55];
  WFX.tick({ x: P.x + Math.sin(P.yaw) * .445, z: viewZ + Math.cos(P.yaw) * .445, y: CO.py(dist - .4), dz: Math.abs(dz) > 8 ? 0 : dz, dt, on: mode === 'play' && !P.walk && !CR.busy && speed > 2, air: P.air || !!RD.ramp, boost: boost > 0, speed, wet, night: look.nightK,
    hard: smooth(clamp((Math.abs(P.lean) - .19) / .2, 0, 1)) * clamp(speed / 24, 0, 1), side: Math.sign(P.vx), ground: ground.map(v => v * day), loose: P.indoor ? 0 : sg.trail && !TW.active() ? .9 : .3 });
}
// the rider's shade lies on the road under them, however high they are: small and faint up there, it shows where they will come down
function groundShade(r, am) {
  const b = rider.blob, y = RD.ramp ? 0 : Math.max(0, r.position.y - P.gy), on = mode !== 'lobby' && r.parent === scene && !AIR.high; b.visible = on; if (!on) return;
  if (b.parent !== scene) scene.add(b); const k = 1 / (1 + y * .16); { const q = RD.ramp, up = q ? Math.max(0, r.position.y - P.gy) : 0; b.position.set(r.position.x, P.gy + .045 + up + (q ? .02 : 0), r.position.z); b.rotation.set(q ? Math.atan(rampRise(q.r, q.r.len + q.z)) : 0, r.rotation.y, P.br || 0, 'YXZ'); } b.scale.set(.8 * lerp(1.25, 1, k) * (y > .2 ? 1.2 : 1), 1, 1.9 * lerp(.62, 1, k)); b.material.opacity = b.material.userData.o * lerp(.45, 1, k); b.material.color.setRGB(FX.uniforms.wetK.value < .01 ? 1 : 0, lerp(1, .42, clamp(y * 1.6, 0, 1)), 0);
  if (am && am.on) { const c = Math.cos(r.rotation.y), n = Math.sin(r.rotation.y); b.position.x += am.sx * c + am.sz * n; b.position.z += am.sz * c - am.sx * n; }   // under the scooter, wherever it has gone
}
// the fall as it looks: the body over and over, the scooter off on its side (js/ride.js fallPose, js/actors.js Rider.pose and settleOn)
const FALLS = BODY_CH;
function fallVisual(dt, r) {
  const s = P.fall, t = Math.max(0, s.t - FIXED + Math.min(FIXED, acc)), full = !window.__nomoves; r.visible = true; r.rotation.order = 'YXZ'; rider.upright(); BM.due = null; BM.quiet = 9;
  if (!s.from) { const turn = a => a - Math.round(a / Math.PI / 2) * Math.PI * 2; s.from = [turn(r.rotation.x - (RD.bed || 0)), turn(r.rotation.y - P.yaw), r.rotation.z]; }   // as they were drawn last: gone within .15 s
  const k = 1 - smooth(clamp(t / .15, 0, 1)), [fx, fy, fz] = s.from, p = fallPose({ ...s, t }), am = p.am, gy = P.gy + P.y; for (const c of FALLS) am[c] = am[c] || 0; if (k > 0) { AM.gather(); const o = AM.step(dt, 0); if (o.on) for (const c of FALLS) am[c] += (o[c] - am[c]) * k; }   // out of whatever the hands and feet were doing
  { const e = smooth(clamp((t - FALL_LEN + .16) / .16, 0, 1)); if (e > 0) { const o = full ? AM.ready('mount', 1, -s.side) : AM.out; for (const c of FALLS) am[c] += (o[c] + (c === 'pit' ? p.turn : 0) - am[c]) * e; } }   // up again beside the scooter, where the way on to it begins
  P.yaw += (-Math.atan(CO.slopeX(dist + 2)) - P.yaw) * Math.min(1, dt * 14); RD.bed = Math.atan(bedSlope(CO.py, dist)); r.rotation.set(RD.bed + fx * k, P.yaw + fy * k, fz * k); r.position.set(P.x, gy, viewZ);
  const low = gy - Math.tan(RD.bed) * am.pz;   // the ground where they lie, up or down the slope from the scooter
  rider.pose(dt, { lean: fz * k, airborne: false, boost: false, crouch: .12, push: 0, tuck: 0, rail: 0, low: (SAD.out.low || 0) * k, skim: (RD.skim || 0) * k, am, gy: low }); rider.settleOn(low, am.dn * (1 - smooth(clamp((t - FALL_LEN + .16) / .16, 0, 1)))); groundShade(r, am); RD.pit = 0; RD.sq = 0;
  headLight.position.set(P.x + p.sc.x, P.gy + .4, viewZ + p.sc.z); headLight.target.position.set(P.x + Math.sin(p.sc.yaw) * -6, P.gy, viewZ - 9);
}
// the rider's own light while nothing can hurt them (k 0 … 1): added at the edges of the body, so that shape and colours stay
const GLOW = { value: 0 }; let glowOn = null;
function glowRider(r, k) {
  if (glowOn !== r) { glowOn = r; const seen = new Set(); r.traverse(o => { for (const m of [].concat(o.isMesh && o.material || [])) if (!seen.has(m) && m.isMeshStandardMaterial) { seen.add(m); const f = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = function (sh, R) { f.call(this, sh, R); sh.uniforms.uGlow = GLOW; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <opaque_fragment>', 'outgoingLight += vec3( .75, 1., .5 ) * uGlow * ( .05 + 1.2 * pow( 1. - clamp( dot( normalize( vViewPosition ), normal ), 0., 1. ), 2.2 ) );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => k0 + 'glow'; m.needsUpdate = true; } }); }
  GLOW.value = k;
}
// does the ground end, or a ramp begin to throw, within the next quarter of a second? They sink for it
const soonUp = () => { if (P.air) return false; if (RD.ramp) return RD.ramp.z > -speed * .25; if (!CO.roomAt(dist)) return false; const d = dist + speed * .25; return !!RM.leap(d) || CO.py(d) < P.gy + bedSlope(CO.py, dist) * speed * .25 - .5; };
const tipped = a => { const s = Math.abs(a); return s < .55 ? a : Math.sign(a) * (.55 + .25 * Math.tanh((s - .55) / .25)); };
// how the rider is turned beyond where the way goes: cut: into a carve, or across a rail; yaw, pitch: a trick; shake: how hard the scooter wobbles, in its own time (ph), so that it starts from upright
const TURN = { cut: new Glide(11), yaw: new Unwind(), pitch: new Unwind(), shake: new Glide(22), ph: 0 };
function turned(dt) {
  const w = TURN.shake.to(RD.wob || 0, dt); TURN.ph = w < .004 && !RD.wob ? 0 : TURN.ph + dt * 15;
  return { cut: TURN.cut.to(RD.rail ? Math.sign(RD.rail.off) * .32 : P.air ? 0 : -MV.side * clamp(MV.carve * .9, 0, 1) * .2, dt), yaw: TURN.yaw.step(MV.yaw, !!MV.now, dt), pitch: TURN.pitch.step(MV.pitch, !!MV.now, dt), rx: Math.sin(TURN.ph * 1.3) * .05 * w, rz: Math.sin(TURN.ph) * .2 * w };
}
function updatePlayerVisual(dt, look, rdt = dt) {
  wheelFx(dt, look);
  if (!rider || cine) return;   // the crash moves the rider itself
  const r = rider.root; if (P.fall) { TURN.yaw.rest(); TURN.pitch.rest(); TURN.cut.set(0); TURN.shake.set(0); return fallVisual(dt, r); }
  r.visible = true; glowRider(r, RD.prot > 0 && mode === 'play' && !P.walk ? Math.min(1, RD.prot * 2) * (.55 - .45 * Math.cos(RD.prot * 15)) : 0);   // nothing hurts yet: a light breathes over the rider
  RD.ey = (RD.ey || 0) * Math.exp(-dt * 26); r.position.set(P.x, P.gy + P.y + Math.min(0, RD.ey), viewZ); r.rotation.order = 'YXZ';
  const yawT = -Math.atan(CO.slopeX(dist + 2)) - (P.walk ? 0 : Math.atan2(P.vx, Math.max(speed, 14)) * .8); P.yaw += (yawT - P.yaw) * Math.min(1, dt * 14);   // it points where it is going
  const pitch = RD.bed = (RD.bed || 0) + ((P.air && !RD.rail && CO.roomAt(dist) ? 0 : Math.atan(bedSlope(CO.py, dist))) - (RD.bed || 0)) * (1 - Math.exp(-dt * 16)), rise = RD.ramp ? Math.atan(rampRise(RD.ramp.r, RD.ramp.r.len + RD.ramp.z)) : 0;
  { const to = P.air && !RD.rail ? RD.lip ? airPitch(P.vy) : .02 + clamp(P.vy * .024, -.2, .3) : rise - Math.min(.04, (speed - 16) * .002); RD.pit = (RD.pit || 0) + (to - (RD.pit || 0)) * (1 - Math.exp(-dt * 25)); }   // up the slope of a ramp, off its lip, nose down to land
  P.br = (P.br || 0) + (Math.atan(P.bs || 0) * .9 - (P.br || 0)) * Math.min(1, dt * 14); const tilt = tipped(P.lean + P.br), over = tilt - P.br;   // their own lean and the bank under them together: never more than .8
  const tn = turned(dt); r.rotation.set(RD.pit + pitch + tn.rx, P.yaw - SL.yaw + tn.yaw + tn.cut, tilt + tn.rz + (RD.rail ? Math.sin(T * 9) * .05 : 0));
  RD.sq = Math.max(0, (RD.sq || 0) - dt * 3.4); const am = bodyMoves(dt), turning = MV.now && MV.now !== 'grab' && MV.now !== 'send'; groundShade(r, am);
  if (tn.pitch) { const c = .95, a = tn.pitch; r.rotation.x += a; r.position.y += c * (1 - Math.cos(a)); r.position.z -= c * Math.sin(a); }   // over their own middle, not over the wheels
  // carving: the wheels throw light, the longer the brighter
  { const l = carveLevel(MV.carve); if (l && mode === 'play' && !P.air) burst(P.x + MV.side * .12, P.gy + .05, viewZ + .5, l, .9 + l * .35, CARVE_COL[l]); }
  if (mode === 'play' && !P.walk) SAD.step(dt, { v: speed, rise: P.air ? 0 : (RD.gv || 0), vy: P.vy, air: P.air && !RD.rail, soon: soonUp() ? 1 : 0, busy: Math.max(SL.on, MV.now ? 1 : 0, RD.rail ? 1 : 0), real: stop > 0 ? Math.max(dt, rdt) : dt }); else SAD.rest();
  for (const w of rider.scooter.userData.wheels) w.rotation.x -= (mode === 'play' ? speed : 0) * dt / .13;
  const ready = mode === 'play' && CT.held && run && !(run.t > 0) && !P.air;   // before the off everything stands still but they: a foot on the road, breathing
  if (P.walk && !P.air) { if (rider.walkPose(dt, speed, true)) A.SFX.scuff(); }
  else rider.pose(ready ? rdt : dt, { wait: ready ? 1 : 0, lean: P.lean, over, tip: tilt, airborne: P.air, boost: boost > 0, crouch: clamp((speed - 14) / 46, 0, .3) * (1 - .45 * SL.on) + (turning ? .16 : 0) + (RD.rail ? .1 : 0) + Math.min(.12, Math.abs(P.lean) * .2), push: clamp(P.sv / 7, -1, 1), tuck: turning ? 1 : 0, squash: RD.sq || 0, rail: RD.rail ? Math.sign(RD.rail.off) : 0, slide: SL.dir * SL.on, ...SAD.out, am, wheels: !P.air, skim: RD.skim = window.__nomoves ? 0 : smooth(clamp((SL.on - .6) / .4, 0, 1)) * clamp((-SL.dir * over - .28) / .16, 0, 1) });
  headLight.position.set(P.x + (am.on ? am.sx : 0), P.gy + rider.sc.head[0] + .02 + P.y, rider.sc.head[1] - .08 + viewZ + (am.on ? am.sz : 0)); headLight.target.position.set(CO.px(dist + 22) + (P.x - P.cx) + P.vx * .3 + BEND.bendX(-22 + viewZ), CO.py(dist + 22) + BEND.bendY(-22 + viewZ), -22 + viewZ);
  rider.scooter.userData.screen.visible = true;
}

/* the opening: the title looks down on the whole of 판교 (js/skycity.js); starting the ride falls out of the sky to the rider at exit 1.
   k: 1 up there, 0 once down (for good); t: seconds into the fall, -1 before it. The ride waits until the last moments of the fall */
let airOwed = false;   // the fall out of the sky has not been seen in this visit: other pages looked at first do not cost it
const AIR = { k: 0, t: -1, h: 0, from: [0, 0, 0], shown: false }, DIVE = 5.6, DIVE_GO = 4.9;
const diving = () => AIR.t >= 0 && AIR.t < DIVE;
let CITYSKY = null;
function airOpen() { airOwed = true;   // before the title shows: the city as it looks from the air, with its shadows as the sun stands
  if (!CITYSKY || TW.active()) return; updateLook(0, 0); CITYSKY.buildAir(sunDir); AIR.k = 1; AIR.t = -1;
  CITYSKY.root.traverse(o => o.layers.enable(1)); for (const o of [sky, stars, moon, SKYFX.clouds, hemi, sun, sun.target, headLight, ...inLights]) o.layers.enable(1);   // all the lights, lit or not: a shader is made for a number of lights, and with fewer up here every one would be made a second time
}
const veilEl = $('veil');
function airDone() { if (!AIR.k) return; AIR.k = 0; AIR.high = false; AIR.veil = 0; veilEl.style.opacity = 0; AIR.t = -1; AIR.h = 0; cam.layers.enableAll(); cam.near = .15; cam.far = 2200; SKYFX.clouds.scale.setScalar(1); SKYFX.hills.visible = true; { const free = CITYSKY.dropAir(); if (free) Promise.all(COMPILING).then(free); } document.body.classList.remove('diving'); }
const airSkip = () => { if (diving() && AIR.t < DIVE_GO - .5) AIR.t = DIVE_GO - .5; };
// where the camera hangs over the city on the title: round the station, slowly, seen from the south-east (east = +x, north = -z)
function airTitle(want, look) {
  const w = clamp((cam.aspect - .8) / .8, 0, 1), a = lerp(1.02, 1.12, w) + Math.sin(T * .045) * .16, r = lerp(1720, 1500, w), h = lerp(1080, 760, w) + Math.sin(T * .07) * 26;
  want.set(Math.sin(a) * r, h, Math.cos(a) * r); look.set(lerp(-230, -300, w), 0, lerp(-60, 330, w));   // on a wide screen the panel covers the left: the station lies to the right of the middle
  return lerp(66, 46, w);
}
function airCam(rdt, want, look, fovT) {   // want, look: the riding camera's, where the fall ends
  const A = _a1, B = _a2; let fov = airTitle(A, B), roll = 0;
  if (AIR.t >= 0) {
    AIR.t = window.__airT ?? AIR.t + rdt; const u = clamp(AIR.t / DIVE, 0, 1), e = lerp(smooth(u), u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, .45), q = smooth(clamp(u * 1.25, 0, 1));
    // round the rider, by distance on a log scale (the ground comes up as fast at every height), over the top and down behind them
    const dx = A.x - P.x, dz = A.z, r0 = Math.hypot(dx, A.y, dz), a0 = Math.atan2(dx, dz), e0 = Math.asin(A.y / r0), wx = want.x - P.x, wy = want.y - P.gy, wz = want.z, r1 = Math.hypot(wx, wy, wz), a1 = Math.atan2(wx, wz), e1 = Math.asin(wy / r1);
    const r = Math.exp(lerp(Math.log(r0), Math.log(r1), e)), az = lerp(a0, a1, q), el = lerp(lerp(e0, 1.12, smooth(clamp(u / .5, 0, 1))), e1, smooth(clamp((u - .5) / .46, 0, 1)));
    A.set(P.x + Math.sin(az) * Math.cos(el) * r, P.gy + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
    const c = smooth(clamp(u / .42, 0, 1)), l = smooth(clamp((u - .72) / .28, 0, 1)); B.multiplyScalar(1 - c); B.x += P.x * c; B.y += (P.gy + 1) * c; B.lerp(look, l);
    fov = lerp(lerp(fov, cam.aspect < 1 ? 88 : 74, Math.sin(Math.min(1, u * 1.4) * Math.PI / 2)), fovT, l); roll = Math.sin(u * Math.PI) * .22 * Math.sign(a0 || 1);
    AIR.v = Math.abs(e - (AIR.e || 0)) / Math.max(rdt, .001); AIR.e = e; if (AIR.t >= DIVE) { airDone(); camIntro = CAM_IN; }
  }
  cam.fov = fov; cam.position.copy(A); if (AIR.t >= 0) { const sh = .004 * Math.min(1, AIR.v) * A.y / 60; cam.position.x += Math.sin(T * 37) * sh; cam.position.y += Math.sin(T * 43) * sh; }
  cam.lookAt(B); cam.rotateZ(roll); camPos.copy(A); AIR.h = A.y; if (!AIR.k) return;
  const high = A.y > 165; cam.near = clamp(A.y * .04, .15, 12); cam.far = 24000; cam.updateProjectionMatrix();
  if (AIR.t >= 0) { AIR.veil = high !== AIR.high && AIR.high !== undefined ? 1 : Math.max(0, (AIR.veil || 0) - rdt / .4); veilEl.style.opacity = Math.max(smooth(AIR.veil), smooth(clamp(1 - Math.abs(Math.log(A.y / 165)) / .5, 0, 1))).toFixed(3); }   // through a wisp of cloud where the far picture gives way to the near one
  if (high) cam.layers.set(1); else cam.layers.enableAll(); AIR.high = high; SKYFX.clouds.scale.setScalar(10); SKYFX.hills.visible = false;
}
const _a1 = new THREE.Vector3(), _a2 = new THREE.Vector3();

// chase camera at eye level: low behind the rider, looking along the road, so the backs of the cars and the people ahead
// are seen as a rider sees them. Intro swoop, spring-lagged lateral follow with yaw into turns, boost pull-back,
// near-miss punch-in, jump crane, crash orbit and a speed-scaled handheld drift
const CAM_IN = 2.6;   // seconds the opening swoop takes
const CAM_H = 2.17, CAM_B = 4;   // metres above the road and behind the rider: just over the helmet (1.7 m), so what is straight ahead shows above it
// Low as it is, the camera could end up inside something tall the rider has just squeezed past (a bus, a kiosk, a shelter):
// the nearest x beside whatever stands across (x, z) and reaches up to y. The room it keeps grows over the last 6 m before the
// thing comes level (the camera is wedged aside, not thrown), and it stays on the side it is on
// (y: over .4 m of height it grows too, so that a camera coming down with a rider who falls is not thrown aside at one height)
function camAside(x, y, z) {
  const out = (ox, oz, hx, hz, top) => { const r = (hx + .55) * clamp((hz + 6.7 - Math.abs(oz - z)) / 6, 0, 1) * clamp((top - y + .2) / .4, 0, 1); if (Math.abs(ox - x) < r) x = ox + (x >= ox ? r : -r); };
  // sizes as the hit test has them: a private car is as tall as its model (most pass under the camera, a van does not)
  for (const o of dyn) { const D = DIM[o.t], g = o.g, u = g.userData; if (D && !o.dead) out(g.position.x, g.position.z, Math.max(D[0], (u.w || 0) / 2), u.len ? u.len / 2 : D[1], g.position.y + tall(o)); }
  for (const o of scenery) { const cs = o.userData.cols; if (cs && !o.userData.ghost && Math.abs(o.position.z - z) < 16) for (const c of cs) out(o.position.x + (c.x || 0), o.position.z + (c.z || 0), c.hx, c.hz, o.position.y + c.h); }
  return x;
}
// how high the camera must be at (x, z) to go over the ramps there and not through their boards: up from beside and before them, in one slope
function camOver(x, z) {
  let y = -9; for (const q of rampsNear(0)) { const dx = Math.abs(x - q.x - q.sl * q.z) - q.r.half, u = z - q.z; if (dx > 1.5 || u < -8 || u > q.r.len + 5) continue; y = Math.max(y, P.gy + (q.r.h * clamp(1.5 - u / q.r.len, 0, 1) + .82 + Math.min(0, u) * .1) * clamp((1.5 - dx) / 1.1, 0, 1)); }   // past the lip it comes down gently
  return y;
}
// what throws the camera about (js/feel.js): springs for a sway aside, a dip, a push back, a roll; dan: how near the worst thing ahead is to
// being hit, eased; last: the pass before this one; go: the kick of a boost just begun
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;
const FEEL = { x: new Spring(1.9, .38), y: new Spring(2.3, .42), z: new Spring(1.1, .75), r: new Spring(1.7, .36), dan: 0, last: null, beat: 0, go: 0, was: 0, flickT: 0 };
// something went by close on this side (-1 left, 1 right): the air it pushes sways the camera away and rocks it back
function brush(side, k) { FEEL.x.kick(-side * .14 * k * CALM); FEEL.r.kick(side * .045 * k * CALM); FEEL.y.kick(-.05 * k * CALM); if (k > .5 && A.sfxOn) try { navigator.vibrate?.(k > .9 ? [16, 24, 30] : 14); } catch (e) { } }
const _thr = [];
function feelTick(rdt) {
  const on = mode === 'play' && !P.walk && !CR.busy && !AIR.k && !P.indoor; _thr.length = 0;
  if (on) {
    for (const o of dyn) { const D = DIM[o.t], z = -o.g.position.z; if (!D || o.dead || z < .5 || z > 55) continue; const u = o.g.userData; _thr.push({ z: z - (u.len ? u.len / 2 : D[1]) - .5, v: speed - (o.v || 0), gap: Math.abs(o.g.position.x - P.x) - (u.w ? u.w / 2 : D[0]) - .28 }); }
    // what stands still by the way: the danger of what is in line, the flick of what goes past the ear
    for (const o of scenery) { const cs = o.userData.cols; if (!cs || o.userData.ghost || o.position.z < -34 || o.position.z > 3) continue; for (let i = 0; i < cs.length; i++) { const c = cs[i], z = -(o.position.z + (c.z || 0)), dx = o.position.x + (c.x || 0) - P.x, gap = Math.abs(dx) - c.hx - .28;
      if (gap < 1 && z > .4 && c.h > P.y) _thr.push({ z, v: speed, gap: gap + .35 });
      if (z < 0 && z > -speed * .06 && c.h > 1.6 && gap < 3.2 && !((o.userData.flick >> i) & 1) && FEEL.flickT <= 0) { o.userData.flick |= 1 << i; FEEL.flickT = .09; A.SFX.flick(clamp(1.1 - gap * .3, .1, 1) * clamp((speed - 14) / 22, 0, 1), Math.sign(dx)); } } }
  }
  FEEL.flickT -= rdt; const d = on ? danger(_thr) : 0; FEEL.dan += (d - FEEL.dan) * Math.min(1, rdt * (d > FEEL.dan ? 9 : 3));
  FEEL.beat -= rdt; if (FEEL.dan > .5 && FEEL.beat <= 0) { FEEL.beat = lerp(.62, .36, FEEL.dan); A.SFX.heart(FEEL.dan * .8); }
  const b = boost > 0 && mode === 'play'; if (b && !FEEL.was) { FEEL.go = 1; FEEL.z.kick(1.5 * CALM); FEEL.y.kick(-.3 * CALM); shake = Math.max(shake, .3); } else if (!b && FEEL.was) FEEL.z.kick(-.7 * CALM); FEEL.was = b;
  FEEL.go = Math.max(0, FEEL.go - rdt * 1.5); for (const k of ['x', 'y', 'z', 'r']) FEEL[k].step(rdt);
  if (mode !== 'play') { for (const k of ['x', 'y', 'z', 'r']) FEEL[k].rest(); FEEL.dan = 0; }
}
// what stops the rider dead does not stop the picture dead: the camera runs on towards them by what was lost, and draws back
const camCarry = { on: 0, v: 0, x: 0 };
let airK = 0, railK = 0, slideK = 0, airSide = 1, railS = 1, fallK = 0, fallSide = 1;
// a car the camera is about to run into (shoved aside by a boost, or squeezed past) thins out of the picture over its last 2.5 m: drawn with
// see-through copies of its materials while it is that near, with its own again after. One only ridden past stays solid until it all but touches the lens
const FADES = new Map(), faded = new Set();
function fadeMat(m) { let c = FADES.get(m); if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.transparent = true; c.userData = { ...m.userData, o: m.opacity }; FADES.set(m, c); warm({ traverse: f => f({ material: c }) }); } return c; }
function fadeCar(o, k) {
  if (k >= 1) { if (o.faded) { for (const [m, mt] of o.faded) m.material = mt; o.faded = null; faded.delete(o); } return; }
  if (!o.faded) { o.faded = []; o.g.traverse(m => { if (m.isMesh && m.material) { o.faded.push([m, m.material]); m.material = Array.isArray(m.material) ? m.material.map(fadeMat) : fadeMat(m.material); } }); faded.add(o); }
  for (const [m] of o.faded) for (const c of [].concat(m.material)) c.opacity = c.userData.o * k;
}
function nearFade() {
  const c = cam.position; for (const o of faded) if (o.gone) { fadeCar(o, 1); }
  for (const o of dyn) { const g = o.g, u = g.userData;
    if (!u.len && (fallK > .02 || o.faded) && (isPerson(o.t) || WSOLID[o.t] && DIM[o.t][2] > .5)) {   // the camera is down with the rider: whoever was bumped, or what was run into, neither fills it nor stands before the rider
      const X = g.position.x, Z = g.position.z, w = isPerson(o.t) ? .3 : DIM[o.t][0], d = Math.hypot(Math.max(0, Math.abs(X - c.x) - w), Math.max(0, Math.abs(Z - c.z) - .3)), t = Z / c.z, off = t > .12 && t < 1 ? Math.abs(X - lerp(P.x, c.x, t)) + .3 - w : 9;
      fadeCar(o, 1 - fallK * (1 - Math.min(clamp((d - .7) / 1.5, 0, 1), clamp((off - .3) / .6, .12, 1)))); continue; }
    if (!u.len || Math.abs(g.position.z - c.z) > 16) { if (o.faded) fadeCar(o, 1); continue; }
    const a = g.rotation.y, dx = g.position.x - c.x, dz = g.position.z - c.z, lx = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - u.w / 2, lz = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - u.len / 2, up = c.y - g.position.y - tall(o);
    const d = Math.hypot(Math.max(0, lx) * (o.shove ? 1 : 4), Math.max(0, lz), Math.max(0, up) * 1.6); let f = dz > u.len / 2 ? 1 : d > 2.5 ? 1 : clamp((d - .7) / 1.8, 0, 1);
    if (g.position.z + u.len / 2 > .4 && dz < u.len / 2) f = Math.min(f, clamp(sightGap(o, c, P.x, 0) / .2, .3, 1));   // just passed, and now between the lens and the rider
    fadeCar(o, f); }
}
// the picture at the end (a mission's result, the end of a ride): the camera goes round the rider, and those who stopped behind them stand in its
// way. A car at the lens or between it and the rider thins out
function sightGap(o, c, rx, rz) {   // how far a car stands clear of the line from the lens to the rider
  const g = o.g, u = g.userData, C = Math.cos(g.rotation.y), S = Math.sin(g.rotation.y); let d = 9;
  for (let i = 0; i < 9; i++) { const t = i * .1, dx = g.position.x - lerp(c.x, rx, t), dz = g.position.z - lerp(c.z, rz, t), up = lerp(c.y, P.gy + 1, t) - g.position.y - tall(o); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(dx * C - dz * S) - u.w / 2), Math.max(0, Math.abs(dx * S + dz * C) - u.len / 2), Math.max(0, up))); }
  return d;
}
// from which side the end is seen: the way round on which the fewest posts, trees and walls come between the lens and the rider
let endA = .5;
function endSide() {
  const rx = cine ? cineG.position.x : P.x, rz = cine ? cineG.position.z : 0, L = []; let best = .5, low = 1e9;
  for (const o of scenery) { const cs = o.userData.cols; if (cs) for (const c of cs) { const x = o.position.x + (c.x || 0) - rx, z = o.position.z + (c.z || 0) - rz; if (Math.abs(x) < 9 + c.hx && Math.abs(z) < 9 + c.hz && c.h > .9 && c.why !== 'water') L.push([x, z, c.hx, c.hz]); } }
  for (const a0 of [.5, -.5, .85, -.85, 1.25, -1.25, 2.1, -2.1]) {
    let n = Math.abs(a0) * .3; for (let i = 0; i < 5; i++) { const a = a0 * (1 + i * .3), r = 5 + Math.min(1, i * .5); for (const [x, z, hx, hz] of L) for (let t = .15; t <= 1; t += .17) if (Math.abs(Math.sin(a) * r * t - x) < hx + .35 && Math.abs(Math.cos(a) * r * t - z) < hz + .35) { n += 1 + t; break; } }
    if (n < low - .01) { low = n; best = a0; }
  }
  return best;
}
function endFade() {
  const c = cam.position, rx = cine ? cineG.position.x : P.x, rz = cine ? cineG.position.z : 0;
  for (const o of dyn) { const g = o.g, u = g.userData; if (!u.len) continue; if (Math.abs(g.position.z - rz) > 16 && Math.abs(g.position.z - c.z) > 16) { if (o.faded) fadeCar(o, 1); continue; } fadeCar(o, clamp((sightGap(o, c, rx, rz) - .3) / 1.2, 0, 1)); }
}
const EYE = new EyeLead(), FLO = new EyeLead(); let eyeD = 0;   // how high the way lies where the camera looks
let camSide = 1, camStep = 0, camFree = 0; const _body = new THREE.Vector3(), ease = (dt, r) => 1 - Math.exp(-dt * r);   // the camera's step to one side
let cornK = 0, camEven = 13;   // near a square corner; and over how far its turning is evened out
let camIntro = 9, camPunch = 0, camCrashT = -1, camYaw = 0, camLagX = 0, camVX = 0, camRoll = 0, camGY = 0, camHum = 0, camOff = 0, camHold = 0, camHoldV = 0, camLead = 0, holdWas = 0;
function updateCamera(dt, rdt) {
  if (window.__camO) { const o = window.__camO; cam.fov = o.fov || 50; cam.updateProjectionMatrix(); cam.position.set(...o.p); cam.lookAt(...o.l); return; }
  const k = (r) => Math.min(1, rdt * r);
  const fl = FLO.step(P.gy, dist - eyeD, rdt), up0 = Math.max(0, P.gy + P.y - fl);   // the ground as the camera has it: off a ledge it falls away in a third of a second, not in one picture; up0: the rider's height over it
  camIntro += rdt; camPunch = Math.max(0, camPunch - rdt * 2.2);
  const sp = clamp((speed - 17) / 27, 0, 1), bo = boost > 0 ? Math.min(1, boost * 2, (4.5 - boost) * 5 + .3) : 0, tall = cam.aspect < 1;
  // the lens opens with the pace and shuts again slowly: at a stroll the street is near and heavy, flat out it flies apart
  const sw = clamp((speed - 17) / 35, 0, 1);   // the lens goes on opening long after the camera has settled
  let fovT = (tall ? lerp(68, 88, sw) : lerp(56, 70, sw)) + bo * 6 + (FEEL.go * FEEL.go * 9 - camPunch * 6 - FEEL.dan * 4) * CALM;
  // lateral spring: camera trails the rider when steering so the rider swings across the frame
  // the camera trails along the course (behind on the path), looking at the path ahead: turns into doors, up ramps
  const u = P.x - P.cx;
  camVX += ((u - camLagX) * 30 - camVX * 11) * rdt; camLagX += camVX * rdt;
  // it rides beside the rider rather than behind: a step to the side the way turns to next, going over slowly; in the corner itself it is behind them again
  { const n = CO.roomsOn() ? CN.next(dist) : 0, b = n || (Math.abs(P.bend) > 2.5 ? Math.sign(P.bend) : 0); if (b) camSide = b; const o = ease(rdt, 1.3); camStep += (camSide * (CO.phw(dist) < 3 ? .5 : .8) * (P.walk ? 0 : 1) - camStep) * o; camFree += ((cornK > .5 || P.walk || P.fall ? 0 : 1) - camFree) * ease(rdt, 2.6); }
  airK += ((P.air && !RD.rail && (RD.big || RD.gap || up0 > 2.6) ? 1 : 0) - airK) * k(P.air ? 3.2 : 4.5); railK += ((RD.rail ? 1 : 0) - railK) * k(4);
  fovT += AIRC.v[2] + airK * (tall ? 2 : 5) * CALM + MV.flow * 5 * CALM + clamp(RD.kick / 8, 0, 1) * 6 * CALM;
  { const a = CO.roomsOn() ? RA.at(CO.roomAt(dist)) : RA.OPEN, f = k(2.6); for (let i = 0; i < 3; i++) AIRC.v[i] += (a.cam[i] - AIRC.v[i]) * f; }   // each place has its own way of being looked at
  slideK += (SL.on - slideK) * k(7); const near = 1 - .15 * airK * (tall ? 1 : .6), back = (CAM_B + sp * (tall ? .5 - .85 * sw : .5) + bo * .15 - camPunch * .5 + airK * (tall ? .2 : .6) + Math.min(1.6, up0 * .42) + railK * .5 - slideK * .55 + AIRC.v[0]) * near;   // near: in big air it comes closer: the moves are to be seen
  const bx = CO.px(dist - back), ax = CO.px(dist + 26 + sp * 4), by = CO.py(dist - back), ay = EYE.step(CO.py(dist + 24), dist - eyeD, rdt); eyeD = dist;
  camGY += ((fl * .55 + by * .45) - camGY) * k(5);
  // in a jump the camera goes up with the rider (over the bus the ramp clears); it never sinks into a slope behind
  // and on a climb it leads by what the easing would trail (or it ends up down at the wheels, looking at the rider's back)
  const climb = clamp(bedSlope(CO.py, dist) * speed * .37, -1.6, 1.6);
  const want = _v.set(bx + camLagX * .85 - P.lean * (.4 + slideK * .4), Math.max(by + 1.3 - slideK * .3 + Math.min(0, AIRC.v[1]) * .5, camGY + CAM_H + AIRC.v[1] - (sp * .5 + bo * .1 + slideK * .42) * CALM + climb + up0 * .27), back);   // the faster, the lower: the road comes up under the lens
  // into a long bend the eye goes with the way ahead; round a square corner it turns evenly, in before the corner and out after it (js/slide.js glance)
  const ew = CO.roomsOn() && bends() ? CN.even(dist) : 0; if (ew) camEven = ew; cornK += ((ew ? 1 : 0) - cornK) * k(6); const reach = 26 + sp * 4, gl = cornK > .01 && bends() ? glance(d => bends().heading(d), dist, camEven, .12) : 0;
  const far = BEND.put(0, 0, viewZ - reach), look = camLook.set(ax + u * .85 + P.vx * .1 + lerp(far.x * .85, Math.tan(gl) * reach, cornK), camGY * .3 + ay * .7 + 1.05 + up0 * .46 + far.y * .7, lerp(far.z - viewZ, -reach, cornK));
  { const a = camStep * camFree * (1 - Math.max(airK, railK)); want.x += a; look.x -= a * 2.4; }
  if (airK > .01 || railK > .01) {   // up there the rider stands against the sky; along a rail the camera swings out over the side the rail is not on
    if (airK < .2) airSide = P.x - P.cx > .3 ? -1 : 1; want.x += airSide * 1.9 * airK; if (RD.rail) railS = -Math.sign(RD.rail.off); want.x += railS * 1.5 * railK; want.y -= .55 * railK; look.x += (P.x - look.x) * .35 * Math.max(airK, railK); }
  // where the way swings aside (into a door) the camera comes round with the rider: never further to the side of them than a good half of what the lens shows there
  { const m = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * (back + .2) * .5; want.x = P.x + clamp(want.x - P.x, -m, m); }
  if (RD.big && airK > .01) look.y -= 3.6 * airK * CALM * smooth(clamp(1 - Math.abs(P.vy) / 9, 0, 1));   // at the top of a big jump the street comes into view below
  // however high the jump, the rider stays below the words over the road's end: the camera goes up with them by what is missing
  const lift = AM.out.on && mode === 'play' ? Math.max(0, AM.out.py) : 0;   // what a move adds to the jump
  if (P.y > .5) { const th = Math.atan2(look.y - want.y, want.z - look.z), top = Math.tan(th + Math.atan((tall ? .5 : .3) * Math.tan(cam.fov * Math.PI / 360))), up = P.gy + P.y + 1.8 + lift - want.y - top * (back + .2); if (up > 0) { want.y += up; look.y += up; } }
  // down with a rider who falls: near the road, tipped to the side they went
  const down = P.fall && mode === 'play' ? fallPose(P.fall).cam : 0; if (down > 0) fallSide = P.fall.side; fallK = down;
  if (fallK > 0) { want.y = lerp(want.y, P.gy + P.y + 1.2, fallK); want.z = lerp(want.z, 4.1, fallK); want.x = lerp(want.x, P.x - fallSide * .5, fallK * .6); look.y = lerp(look.y, P.gy + .2, fallK); look.x = lerp(look.x, P.x, fallK * .4); }
  if (mode === 'play') { want.y = Math.max(want.y, camOver(camPos.x, want.z + viewZ)); const m = (3 + speed * .1) * rdt; camOff += clamp(camAside(want.x, want.y, want.z + viewZ) - want.x - camOff, -m, m); want.x += camOff; }   // wedged aside at 3 m/s or a little more, never thrown
  if (mode === 'play' && camIntro < CAM_IN) { // the run opens on the rider's face: from the front quarter, round the side, into the chase position
    const t = smooth(clamp(camIntro / CAM_IN, 0, 1)), a = (1 - t) * 2.3, r = lerp(2.8, 5, t), lt = smooth(clamp((t - .4) / .6, 0, 1));   // eyes stay on the rider until the camera is round the side
    want.set(lerp(P.x + Math.sin(a) * r, want.x, t), lerp(P.gy + 1.3, want.y, t), lerp(Math.cos(a) * r, want.z, t));
    look.set(lerp(P.x, look.x, lt), lerp(P.gy + 1.1, look.y, lt), lerp(0, look.z, lt)); fovT = lerp(50, fovT, t);
  }
  if (AIR.k) { const go = mode === 'play' ? 1 : 0; if (!go || AIR.t < 0) { airCam(rdt, want, look, 72); return; } camIntro = CAM_IN; }
  if (mode === 'title') {   // (after a ride) the square from in front of the rider: exit 1, the ring walkway and the towers behind them. The panel lies on the left of a wide screen, so the picture's things stand to the right of it
    const w = clamp((cam.aspect - .8) / .8, 0, 1), a = Math.sin(T * .16) * .5; want.set(P.x + lerp(.4, 1.6, w) + a * lerp(.5, 1, w), P.gy + lerp(1.4, 1.5, w), lerp(-7.4, -7.6, w)); look.set(want.x + lerp(6.2, 7.6, w) - a * .6, want.y + lerp(.8, 4.7, w), want.z + 22); fovT = lerp(76, 77, w);
    if (dressing) { const b = 2.5 + Math.sin(T * .4) * .75, r = 3.1; want.set(P.x + Math.sin(b) * r, P.gy + 1.35, Math.cos(b) * r); look.set(P.x - w * 1.1 * Math.cos(b), P.gy + lerp(.05, .95, w), w * 1.1 * Math.sin(b)); fovT = 50; }   // choosing colours: close to the rider, who stands above the panel (beside it on a wide screen)
  }
  if (mode === 'over') { // slow orbit around the crash
    if (camCrashT < 0) { camCrashT = 0; endA = endSide(); } camCrashT += rdt; const a = endA * (1 + camCrashT * .3), r = 4.6 + Math.min(1.4, camCrashT * .7);
    // follows the rider through the air, and keeps them in the upper half of the picture: the result panel sits in the lower half
    const fx = cine ? cineG.position.x : P.x, fz = cine ? cineG.position.z : 0, fy = (cine ? Math.max(P.gy + .5, cineG.position.y) : P.gy + .8) - (cam.aspect < 1 ? 1.3 : .8);
    want.set(fx + Math.sin(a) * r, P.gy + 1.9 + Math.min(1.2, camCrashT * .5), fz + Math.cos(a) * r); look.set(fx, fy, cine ? cineG.position.z : 0); fovT = 58;
  } else camCrashT = -1;
  // narrow (portrait) screens keep the same horizontal view as a 3:2 screen, up to a limit: on a tall phone a wider lens makes
  // the rider and the cars ahead small and far away (the limit opens a little with speed and the boost, so they are felt there too)
  const ridden = mode === 'play' && !AIR.k && camIntro >= CAM_IN;
  const fovF = ridden && tall ? Math.min(108, fovT) : cam.aspect < 1.5 && mode !== 'over' ? Math.min(90 + (fovT - 72) * .45, 2 * Math.atan(Math.tan(fovT * Math.PI / 360) * 1.5 / cam.aspect) * 180 / Math.PI) : fovT;
  cam.fov += (fovF - cam.fov) * k(mode === 'play' && camIntro < CAM_IN ? 20 : ridden ? (fovF > cam.fov ? 6.5 : 1.8) : 3.5); cam.updateProjectionMatrix();
  if (AIR.k) { airCam(rdt, want, look, fovF); return; }
  const snap = mode === 'play' && camIntro < CAM_IN;
  camPos.x += (want.x - camPos.x) * (snap ? 1 : k(9)); camPos.y += (want.y - camPos.y) * (snap ? 1 : k(P.fall ? 16 : P.air ? 7 : 11)); camPos.z += (want.z - camPos.z) * (snap ? 1 : k(bo > 0 ? 2.5 : 4));
  if (mode === 'play' && !snap) { const m = (3 + speed * .1) * rdt; camPos.x += clamp(camAside(camPos.x, camPos.y, camPos.z + viewZ) - camPos.x, -m, m); }
  if (mode === 'play' && CO.roomsOn()) { const d = dist - camPos.z; camPos.y = underTop(camPos.y, camPos.y, CO.py(d) + headroom(RM.roofAt, CO.py, d) - .35, rdt); }
  // handheld drift + road vibration + impact shake
  const play = mode === 'play';
  const vib = (play && !P.air ? .001 + speed * .00005 + sp * sp * .001 + bo * .002 : 0) * CALM, sh = shake * shake * .3, dr = play ? .03 + sp * .03 : .02;   // close to the road a little goes a long way
  const dx = Math.sin(T * .7) * dr + Math.sin(T * 1.9) * dr * .4, dy = Math.sin(T * 1.1 + 1) * dr * .6;
  camHum += rdt; const hx = Math.sin(camHum * 41) * .6 + Math.sin(camHum * 27 + 1) * .4, hy = Math.sin(camHum * 47 + 2) * .6 + Math.sin(camHum * 33) * .4;   // the road's hum: quick, but a swing, not noise
  cam.position.set(camPos.x + dx + hx * vib + (Math.sin(camHum * 61) + Math.sin(camHum * 43 + 1)) * .6 * sh, camPos.y + dy + hy * vib + (Math.sin(camHum * 67 + 2) + Math.sin(camHum * 51)) * .6 * sh, camPos.z);
  cam.lookAt(look); cam.position.z += viewZ;
  // yaw into the turn and roll with the lean (banking like a bike cam)
  camYaw += (-P.vx * .011 - camYaw) * k(4); camRoll += ((play ? clamp((P.lean * .34 - P.vx * .003) * lerp(1, 1.25, sp), -.23, .23) * CALM : 0) - camRoll) * k(6.5);
  if (camCarry.on && P.fall) { camCarry.v = clamp((camCarry.on - speed) * .75, 0, 17); camCarry.on = 0; } camCarry.x += camCarry.v * dt; camCarry.v *= Math.exp(-dt * 8); camCarry.x *= Math.exp(-dt * 1.6); if (play) cam.position.z -= Math.min(2.1, camCarry.x);
  if (play) { cam.position.x += clamp(FEEL.x.x, -.35, .35); cam.position.y = Math.max(cam.position.y + FEEL.y.x, P.gy + .8); cam.position.z += FEEL.z.x; }
  let hold = 0;   // however far the way swings aside, the rider never nears the edge of the picture: the camera turns after them
  if (play && camIntro >= CAM_IN) { const to = Math.atan2(look.x - cam.position.x, cam.position.z - viewZ - look.z) - camYaw, r = Math.atan2(P.x - P.lean * .5 * slideK - cam.position.x, cam.position.z - viewZ), m = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect * ((cam.aspect < 1 ? .5 : .6) + cornK * .17)); hold = Math.max(0, r - to - m) + Math.min(0, r - to + m); }
  { const w = 22, t = Math.min(rdt, .03); if (rdt > 0) { camLead += ((hold - holdWas) / rdt - camLead) * k(14); holdWas = hold; }
    if (play) { camHoldV += clamp(w * w * (hold + clamp(camLead * .1, -.2, .2) - camHold) - 2 * w * camHoldV, -20, 20) * t; camHold += camHoldV * t; } else camHold = camHoldV = camLead = holdWas = 0; }   // it sets in and lets go like a hand on the camera: its turning gathers and dies away, it does not stop dead
  cam.rotateY(camYaw - camHold); cam.rotateZ(camRoll + (play ? FEEL.r.x : 0) + fallK * fallSide * .157 * CALM);
  // and whatever comes together, the rider's body stays within the picture: what would carry it out turns the camera with it
  if (play && camIntro >= CAM_IN) { cam.updateMatrixWorld(); const w = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, at = (x, y) => Math.atan(_body.set(x, y, viewZ).project(cam).x * w), a = at(P.x - Math.sin(P.lean) * 1.1, P.gy + P.y + 1.1), b = at(P.x, P.gy + P.y + 1), da = within(a, Math.atan(w * .58)) - a, db = within(b, Math.atan(w * .7)) - b;
    if (_body.z < 1) cam.rotateY(Math.abs(db) > Math.abs(da) ? db : da);   // the body, and leaning far in a corner the wheels under it
    cam.updateMatrixWorld(); const top = P.gy + P.y + 1.75, h = Math.tan(cam.fov * Math.PI / 360); if (rider && !P.walk) { rider.b.HeadTop_End.getWorldPosition(_body); _body.y = Math.min(_body.y, top + lift + .4); } else _body.set(P.x, top, viewZ);   // where it was drawn last, unless they have been put somewhere else since
    const y = Math.atan(_body.project(cam).y * h), m = Math.atan(h * .6), k = m * .75; if (_body.z < 1 && y > k && !P.fall) cam.rotateX(y - k - (m - k) * Math.tanh((y - k) / (m - k))); }   // nor does the head ever run into the words up there
  if (play) nearFade(); else if (mode === 'over') endFade();
  shake = Math.max(0, shake - rdt * 1.6);
}

/* ================= HUD ================= */
function rr(x, y, w, h, r) { hx.beginPath(); hx.roundRect ? hx.roundRect(x, y, w, h, r) : hx.rect(x, y, w, h); }
// small pictograms drawn as vectors on a 24-unit grid
function icon(k, x, y, s) {
  hx.save(); hx.translate(x, y); hx.scale(s / 24, s / 24); hx.lineJoin = hx.lineCap = 'round'; hx.lineWidth = 2; hx.strokeStyle = '#fff';
  if (k === 'batt') {
    rr(6.5, 5.5, 11, 15.5, 2.5); hx.stroke(); hx.fillStyle = '#fff'; rr(9.5, 2.5, 5, 3, 1); hx.fill();
    hx.fillStyle = '#b7e23a'; hx.beginPath(); hx.moveTo(13, 8.5); hx.lineTo(9.2, 14); hx.lineTo(11.6, 14); hx.lineTo(10.8, 18.5); hx.lineTo(14.8, 12.6); hx.lineTo(12.3, 12.6); hx.closePath(); hx.fill();
  } else if (k === 'coffee') {
    hx.beginPath(); hx.moveTo(7, 9.5); hx.lineTo(8.6, 21); hx.lineTo(15.4, 21); hx.lineTo(17, 9.5); hx.closePath(); hx.fillStyle = 'rgba(120,72,40,.9)'; hx.fill(); hx.stroke();
    hx.beginPath(); hx.moveTo(5.5, 9.5); hx.lineTo(18.5, 9.5); hx.moveTo(7, 9.5); hx.quadraticCurveTo(12, 3.5, 17, 9.5); hx.stroke();
    hx.strokeStyle = '#ffd23f'; hx.beginPath(); hx.moveTo(12.5, 12.5); hx.lineTo(15.8, 1.8); hx.stroke();
  } else if (k === 'laptop') {
    hx.lineWidth = 2.4; rr(4.5, 4.5, 15, 11, 1.8); hx.fillStyle = '#2b3a55'; hx.fill(); hx.stroke(); hx.beginPath(); hx.moveTo(2, 19); hx.lineTo(22, 19); hx.stroke();
    hx.strokeStyle = '#7ff0ff'; hx.lineWidth = 1.7; hx.beginPath(); hx.moveTo(8, 8.5); hx.lineTo(13, 8.5); hx.moveTo(8, 11.5); hx.lineTo(16, 11.5); hx.stroke();
  } else {
    hx.beginPath(); hx.moveTo(3.5, 15.5); hx.bezierCurveTo(3.5, 2.5, 20.5, 2.5, 20.5, 15.5); hx.closePath(); hx.fillStyle = '#b7e23a'; hx.fill(); hx.stroke();
    hx.beginPath(); hx.moveTo(2.5, 15.5); hx.lineTo(22.5, 15.5); hx.moveTo(7.5, 15.5); hx.lineTo(9.5, 20.5); hx.lineTo(14, 20.5); hx.stroke();
    hx.strokeStyle = 'rgba(22,33,10,.7)'; hx.lineWidth = 1.5; hx.beginPath(); hx.moveTo(9, 8.5); hx.lineTo(9, 11.5); hx.moveTo(12, 7.5); hx.lineTo(12, 11.5); hx.moveTo(15, 8.5); hx.lineTo(15, 11.5); hx.stroke();
  }
  hx.restore();
}
const hudText = location.hash === '#dev' ? [] : null;   // dev only: the HUD's words in the last frame
function txt(s, x, y, size, col, align = 'left', wt = 900, font = '"Noto Sans KR",sans-serif', mw) { hudText?.push(L(s)); hx.font = `${wt} ${size}px ${font}`; hx.fillStyle = col; hx.textAlign = align; hx.fillText(L(s), x, y, mw); }
let HW = 800, HH = 450;
const OUTL = 'rgba(8,12,24,.8)', BHS = '"Black Han Sans",sans-serif';
// words over the moving street: an outline in dark navy keeps them readable on sky, road and headlights alike (a blurred shadow does not, and costs more)
function otx(s, x, y, size, col, align = 'left', wt = 900, font = '"Noto Sans KR",sans-serif', mw) { s = L(s); hudText?.push(s); hx.font = `${wt} ${size}px ${font}`; hx.textAlign = align; hx.lineJoin = 'round'; hx.lineWidth = Math.max(4, size * .2); hx.strokeStyle = 'rgba(8,12,24,.2)'; hx.strokeText(s, x, y, mw); hx.lineWidth = Math.max(2, size * .085); hx.strokeStyle = 'rgba(8,12,24,.55)'; hx.strokeText(s, x, y, mw); hx.fillStyle = col; hx.fillText(s, x, y, mw); }
/* ---------- minimap: the whole course as a route diagram in the top-right corner ----------
   The real shape of the loop through Pangyo, from the map data. Colour = what you ride on (grey road, yellow sidewalk, green park, violet mall),
   white dots = the zones, ring = the next zone, bar = the start, lime = this lap so far. */
const MAP = (() => {
  // the real loop from the map (js/pangyo.js), north up, scaled into the box without stretching
  const pts = PG.MAP.p.map(p => [p[0], p[1]]), AW = PG.MAP.w, AH = PG.MAP.h;
  pts.push(pts[0]); const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const STEP = 10, N = Math.round(LOOP / STEP), U = new Float32Array(N + 1), V = new Float32Array(N + 1);
  // the loop, then the way back to the square and from its exit 1 round to the loop's beginning (js/station.js, in metres)
  const M0 = Math.max(490 + 150, 980 + 1200), uv = p => [(p[0] + 150) / M0, (980 - p[1]) / M0], K0 = Math.round(PG.LEN / STEP), K1 = Math.round(CO.S(0) / STEP);
  lay(pts, cum, 0, K0); for (const [w, a, b] of [[WAY.back, K0, K1], [WAY.intro, K1, N]]) { const p = w.map(uv), c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); lay(p, c, a, b); }
  function lay(pts, cum, a, b) { const tot = cum[cum.length - 1]; for (let k = a, j = 0; k <= b; k++) { const L0 = tot * (k - a) / (b - a); while (j < cum.length - 2 && cum[j + 1] < L0) j++; const f = (L0 - cum[j]) / (cum[j + 1] - cum[j] || 1); U[k] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f; V[k] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f; } }
  const col = k => { const s = CO.segAt(k * STEP + 1), r = CO.roomAt(k * STEP + 1); return r ? r.col : s.park ? '#2e9b57' : s.mall ? '#c9a2ff' : s.kind === 'road' ? 'rgba(255,255,255,.42)' : '#f4c96b'; };
  let layer = null, key = '';
  return {
    box() { if (HW < 560) return { x: HW - 80, y: 58, w: 72, h: 104, mini: 1 }; if (MOB) return { x: HW - 100, y: 60, w: 86, h: 124, mini: 1 }; const w = Math.round(clamp(Math.min(HW, HH * 1.4) * .17, 110, 150)), h = Math.round(clamp(Math.min(HH * .27, HW * .42), 110, 210)) + 30; return { x: HW - w - 14, y: 70, w, h }; },
    draw(r) {
      const dpr = Math.min(2, devicePixelRatio || 1), pad = 10, iw = r.w - pad * 2, ih = r.h - pad - 30, sc = Math.min(iw / AW, ih / AH), ox = pad + (iw - AW * sc) / 2, oy = pad + (ih - AH * sc) / 2, at = k => [ox + U[k] * sc, oy + V[k] * sc];
      const kk = r.w + 'x' + r.h + '@' + dpr + CO.roomsOn(); if (key !== kk) {   // the parts that never change are drawn once per size
        key = kk; layer = document.createElement('canvas'); layer.width = Math.round(r.w * dpr); layer.height = Math.round(r.h * dpr);
        const g = layer.getContext('2d'); g.scale(dpr, dpr);
        { g.fillStyle = 'rgba(10,12,18,.5)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, r.w, r.h, 12) : g.rect(0, 0, r.w, r.h); g.fill(); }
        g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = r.w < 140 ? 3 : 4;
        for (let k = 0; k < N;) { const c = col(k); g.beginPath(); g.moveTo(...at(k)); let j = k; while (j < N && col(j) === c) g.lineTo(...at(++j)); g.strokeStyle = c; g.stroke(); k = j; }
        { const [x0, y0] = at(K1), [x1, y1] = at(K1 + 1), [x2, y2] = at(K1 - 1), tx = x1 - x2, ty = y1 - y2, l = Math.hypot(tx, ty) || 1, nx = -ty / l * 6, ny = tx / l * 6;   // start line across the route
          g.beginPath(); g.moveTo(x0 - nx, y0 - ny); g.lineTo(x0 + nx, y0 + ny); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.lineCap = 'butt'; g.stroke(); }
      }
      hx.drawImage(layer, r.x, r.y, r.w, r.h);
      const m = CO.wrap(dist), k = Math.min(N, Math.floor(m / STEP)), o = (x, y) => [r.x + x, r.y + y];
      hx.save(); hx.lineCap = 'round'; hx.lineJoin = 'round'; hx.lineWidth = r.w < 140 ? 3 : 4; hx.strokeStyle = '#a6d608';
      hx.beginPath(); { let i = K1; hx.moveTo(...o(...at(i))); if (k < K1) { while (++i <= N) hx.lineTo(...o(...at(i))); i = -1; } while (++i <= k) hx.lineTo(...o(...at(i))); } hx.stroke();
      for (const z of ZONES) { const [x, y] = o(...at(Math.round(z.at / STEP))); hx.beginPath(); hx.arc(x, y, 2.6, 0, 7); hx.fillStyle = '#fff'; hx.fill(); hx.lineWidth = 1.2; hx.strokeStyle = '#0c0e13'; hx.stroke(); }
      const nz = (zoneIdx(dist) + 1) % ZONES.length, za = ZONES[nz].at, left = Math.round(((za - m) % LOOP + LOOP) % LOOP || LOOP);
      { const [x, y] = o(...at(Math.round(za / STEP))); hx.beginPath(); hx.arc(x, y, 5, 0, 7); hx.lineWidth = 1.5; hx.strokeStyle = '#fff'; hx.stroke(); }
      const [x, y] = o(...at(k)), pu = 6.5 + Math.sin(T * 6) * 1.5;
      hx.beginPath(); hx.arc(x, y, pu + 2, 0, 7); hx.fillStyle = 'rgba(166,214,8,.35)'; hx.fill();
      hx.beginPath(); hx.arc(x, y, 4.5, 0, 7); hx.fillStyle = '#c8f25a'; hx.fill(); hx.lineWidth = 2; hx.strokeStyle = '#fff'; hx.stroke();
      const ty = r.y + r.h - 11, big = r.w >= 150, d = left >= 1000 ? (left / 1000).toFixed(1) + 'km' : left + 'm';
      hx.font = `700 ${big ? 12 : 11}px "Noto Sans KR",sans-serif`; const dw = hx.measureText(d).width, nx = big ? '다음 ' + ZONES[nz].name : ZONES[nz].name, up = hx.measureText(L(nx)).width > r.w - pad * 2 - dw - 6;   // a long name has the row to itself
      txt(d, r.x + r.w - pad, up ? ty - 15 : ty, big ? 12 : 11, '#c8f25a', 'right', 700);
      txt(up ? ZONES[nz].name : nx, r.x + pad, ty, big ? 12 : 11, '#fff', 'left', 700, undefined, r.w - pad * 2 - (up ? 0 : dw + 6));
      const lap = RS.lap; if (lap > 1) txt(lap + '바퀴째', r.x + r.w - 8, r.y + 14, 10, '#cfd5df', 'right', 700);
      hx.restore();
    }
  };
})();
// a phone's corner: only the way just ahead (js/nearmap.js), with the places on it and the customer
const NEARM = new NearMap(), aheadBy = z => ((z.at - CO.wrap(dist)) % LOOP + LOOP) % LOOP;
function nearHud(r, dt) { if (!bends()) return; const places = CO.COURSE === 'pangyo' ? ZONES.map(z => ({ s: aheadBy(z), name: z.name })).filter(o => o.s > 0 && o.s < AHEAD).sort((a, b) => a.s - b.s) : []; NEARM.draw(hx, r, { way: bends(), d: dist, dt, T, places, ring: hand && !hand.judged && !hand.gone ? hand.D - dist : null, text: otx }); }
// the whole loop on the pause panel: drawn on the figures' own canvas, which is hidden there, and taken over
function pauseMap() { const c = $('pauseMap'), q = hud.width / HW, w = 150, h = 190; if (c.hidden = CO.COURSE !== 'pangyo' || TW.active()) return; hx.clearRect(0, 0, HW, HH); MAP.draw({ x: 0, y: 0, w, h }); c.width = Math.round(w * q); c.height = Math.round(h * q); c.getContext('2d').drawImage(hud, 0, 0, c.width, c.height, 0, 0, c.width, c.height); hx.clearRect(0, 0, HW, HH); }
// zone 2's corner: the bridges ridden under (the boost chain), the deer photos, the golden cups
function tanHud(r) {
  const I = TW.info(); if (!I) return;
  const lines = [['다리', I.bridges], I.photos && ['고라니 사진', I.photos], I.cups && ['황금 컵', I.cups]].filter(Boolean), h = 22 + lines.length * 24;
  hx.save(); hx.fillStyle = `rgba(10,12,18,${.58 + I.flash * .25})`; rr(r.x, r.y, r.w, h, 12); hx.fill();
  if (I.flash > 0) { hx.strokeStyle = `rgba(127,240,255,${I.flash})`; hx.lineWidth = 2; rr(r.x, r.y, r.w, h, 12); hx.stroke(); }
  lines.forEach(([k, v], i) => { const y = r.y + 28 + i * 24; txt(k, r.x + 12, y, 12, '#cfd5df', 'left', 700); txt(v, r.x + r.w - 12, y, i ? 16 : 20, i ? '#fff' : '#7ff0ff', 'right', 900); });
  hx.restore();
}
// the chain: what it holds and its multiplier over the road's end, with the time left to add to it; then what it was banked for
let chN = 0, chP = 0, chS = 0, scP = 0, scS = 0;
const boostAt = () => { const b = boostEl; return b.offsetWidth ? [b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2] : [HW - 60, HH - 60]; };
// top left beside the points: the chain's multiplier, the time left to go on with it and what it will bring; then what it was banked for. x: where the points end
function chainHud(sm, x) {
  if (mode !== 'play') return;
  if (MV.n !== chN) { if (MV.n > chN) chP = 1; chN = MV.n; } chP = Math.max(0, chP - 1 / 60 * 5); chS += (MV.pot - chS) * .25; if (!MV.n) chS = 0;
  const s0 = sm ? 26 : 32, y = 37, own = !run || run.ev;
  if (MV.n > 1) {
    const u = clamp(MV.left / FL.window, 0, 1), hot = MV.n >= 5 ? '#ffd23f' : MV.n >= 3 ? '#c8f25a' : '#fff', s = s0 * (1 + chP * .2); otx(`×${MV.n}`, x, y, s, hot, 'left', 400, BHS); const w = Math.max(34, hx.measureText(`×${MV.n}`).width);
    hx.fillStyle = 'rgba(8,12,24,.5)'; rr(x, y + 5, w, 4, 2); hx.fill(); hx.fillStyle = u < .3 && P.y <= 0 ? '#ff5a6e' : hot; rr(x, y + 5, Math.max(3, w * (P.air ? 1 : u)), 4, 2); hx.fill();
    if (own && MV.pot > 0) otx('+' + Math.round(chS).toLocaleString('en-US'), run ? x + w + 7 : x, run ? y : sm ? 60 : 62, 14, '#fff', 'left', 700);   // (in an event the second line says how many cups or customers)
    hudLog?.push({ k: 'chain', x0: x, x1: x + w, y0: y - s * .78, y1: y + 9, y });
  } else if (RD.bankT > 0 && RD.bank && RD.bank.n > 1) { const q = clamp(RD.bankT * 2, 0, 1); hx.globalAlpha = q; otx(!own ? RD.bank.sec > .04 ? `-${RD.bank.sec.toFixed(1)}초` : '' : `+${RD.bank.pts.toLocaleString('en-US')}`, x, y - (1 - q) * 8, sm ? 20 : 26, '#c8f25a', 'left', 400, BHS); if (own) otx(`${Math.round(RD.bank.pts / RD.bank.n).toLocaleString('en-US')} ×${RD.bank.n}`, x, sm ? 60 : 62, 14, '#fff', 'left', 700); hx.globalAlpha = 1; }   // how it came to that: what was gathered, times the chain
}
// tucked in behind a car a circle fills under the rider; full, the arrows beside it say to pull out
function draftHud() {
  if (RD.draft <= .15) return; const q = clamp(RD.draft / .55, 0, 1), y = HH * .8, x = clamp((_v.set(P.x, P.gy + .1, viewZ).project(cam).x * .5 + .5) * HW, 50, HW - 50), full = q >= 1; hx.save(); hx.strokeStyle = full ? '#9affd0' : 'rgba(255,255,255,.6)'; hx.lineWidth = 4; hx.beginPath(); hx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); hx.stroke();
  if (full) for (const s of [-1, 1]) { const a = x + s * (30 + 4 * Math.sin(T * 12)); hx.fillStyle = '#9affd0'; hx.beginPath(); hx.moveTo(a + 11 * s, y); hx.lineTo(a, y - 9); hx.lineTo(a, y + 9); hx.closePath(); hx.fill(); }
  hx.restore();
}
const lineAt = lineView({ hx, rr, icon, note: t => hudText?.push(t) }); let hudWas = 0;
function drawHud(look) {
  hx.clearRect(0, 0, HW, HH); if (hudText) hudText.length = 0;
  if (CR.hud(hx, HW, HH, L, MOB)) return;   // the coffee run's cinematic: letterbox bars, no HUD
  if (mode === 'title' || mode === 'load' || diving() && AIR.t < DIVE_GO) return;
  if (mode === 'lobby') {
    const I = LB.info(), tx = 66; hx.save(); hx.shadowColor = 'rgba(0,0,0,.5)'; hx.shadowBlur = 8;
    txt(I.name, tx, 40, HW < 560 ? 22 : 28, '#fff', 'left', 400, '"Black Han Sans",sans-serif');
    txt(I.kind === 'cafe' ? '카페 구경 중 · 킥보드는 손으로 끌고' : '로비 구경 중 · 킥보드는 손으로 끌고', tx, 62, 13, '#e6e9ef', 'left', 700);
    { const t = L(MOB ? '화면을 끌어 걷기 · 입구로 나가면 다시 거리로' : '↑↓ 걷기 · ←→ 방향 · 입구로 나가면 거리로 · E 바로 나가기'); hx.font = '700 13px "Noto Sans KR",sans-serif';
      const w = hx.measureText(t).width, e = HW - 18, up = HW < 560;
      hx.fillStyle = '#fff'; hx.textAlign = 'center'; hx.fillText(t, w > e - 18 ? (18 + e) / 2 : clamp(HW / 2, 18 + w / 2, e - w / 2), HH - (up ? 64 : 22), e - 18); }
    hx.restore(); pops.forEach((p, i) => { hx.globalAlpha = clamp(p.l * 1.5, 0, 1); txt(p.t, HW / 2, HH * .3 - i * 28, 20, p.c, 'center', 900, undefined, HW - 24); hx.globalAlpha = 1; });
    for (const p of pops) p.l -= 1 / 60; pops = pops.filter(p => p.l > 0); return;
  }
  if (mode === 'over') return;
  const sm = HW < 560, tx = 66, mid = HW / 2;
  // along the top edge: how far round (a mission: from its start to its end), the places on the way as gaps
  { const len = run ? run.end - run.def.d0 : LOOP, u = run ? clamp((dist - run.def.d0) / len, 0, 1) : ((dist - (TW.active() ? rideFrom : CO.START)) % len + len) % len / len;
    hx.fillStyle = 'rgba(8,12,24,.45)'; hx.fillRect(0, 0, HW, 5); hx.fillStyle = '#c8f25a'; hx.fillRect(0, 0, HW * u, 5); hx.fillStyle = OUTL;
    if (run) for (const h of run.hs) hx.fillRect(HW * (h - run.def.d0) / len - 1.5, 0, 3, 5); else if (!TW.active()) for (const z of ZONES) hx.fillRect(HW * wayAt(z) / LOOP - 1, 0, 2, 5); }
  // top left, beside the pause button: the points, big, with a bump when a lot comes in; the way ridden under them
  if (run) {   // a mission: the time that decides the medal; the medal still within reach with the seconds it lasts, the customers served (or the way left); against the best run
    otx(secs(MS.score(run)), tx, 37, sm ? 26 : 32, '#fff', 'left', 400, BHS); chainHud(sm, tx + hx.measureText(secs(MS.score(run))).width + 14);
    const y = sm ? 58 : 60, g = MS.target(run, dist, run.had); let x = tx;
    if (g) { hx.beginPath(); hx.arc(x + 7, y - 5, 7.5, 0, 7); hx.fillStyle = OUTL; hx.fill(); hx.beginPath(); hx.arc(x + 7, y - 5, 5.5, 0, 7); hx.fillStyle = MEDC[g.medal]; hx.fill(); const t = g.left === null ? '' : secs(g.left).replace(g.left < 10 ? '' : /\.\d/, ''); otx(t, x += 19, y, 14, t && g.left < 5 ? '#ff8a6a' : '#fff', 'left', 900); x += hx.measureText(t).width + 9; hudLog?.push({ k: 'medal', medal: g.medal, left: g.left, y }); }
    otx(run.def.cups?.medal ? `컵 ${run.cups}/${run.def.cups.at.length}` : run.hs.length ? `손님 ${run.next}/${run.hs.length}` : `${Math.max(0, Math.round(run.end - dist))}m`, x, y, 14, '#fff', 'left', 700);
    if (run.gap) { hx.globalAlpha = clamp(run.gap.t * 3, 0, 1); otx(`최고보다 ${run.gap.v < 0 ? '-' : '+'}${Math.abs(run.gap.v).toFixed(1)}초`, tx, y + 20, 14, run.gap.v <= 0 ? '#c8f25a' : '#ff8a6a', 'left', 900); hx.globalAlpha = 1; hudLog?.push({ k: 'gap', v: run.gap.v, y: y + 20 }); }
  } else {
    if (score > scS + 50) scP = Math.min(1, scP + .6); scS += (score - scS) * .3; if (score < scS) scS = score; scP = Math.max(0, scP - 1 / 60 * 4);
    otx(Math.floor(scS + .5).toLocaleString(), tx, 37, (sm ? 26 : 32) * (1 + scP * .22), scP > .1 ? '#c8f25a' : '#fff', 'left', 400, BHS); { hx.font = `400 ${sm ? 26 : 32}px ${BHS}`; chainHud(sm, tx + Math.max(62, hx.measureText(Math.floor(scS + .5).toLocaleString()).width * 1.2 + 10)); }
  }
  // top right: the battery (a mission has none), a helmet beside it while one is worn
  const bx = HW - GBOX.w - 14;
  if (!run || run.ev) { GA.tick(batt, 1 / 60); GA.draw(hx, HW, { b: batt, ridden: RS.m, ride: tut.rides, toward: hand && !hand.judged ? hand.D - dist : 0, T, text: otx, rr }); }   // an event is part of the ride: its battery runs on
  hudT.batt = [bx + GBOX.w / 2, GBOX.top + GBOX.h / 2]; hudT.helmet = [bx - 20, 27]; if (P.shield) icon('helmet', bx - 36, 11, 30);
  // bottom left: the speed, a plain number
  if ($('evStrip').hidden) { const bo = boost > 0, y = HH - (sm ? 26 : 30); otx(String(Math.round(speed * 3.6)), 18, y, sm ? 38 : 50, bo ? '#ffd23f' : '#fff', 'left', 400, BHS); const w = hx.measureText(String(Math.round(speed * 3.6))).width; otx('km/h', 18 + w + 6, y, 14, '#fff', 'left', 700); }
  hudT.coffee = boostAt();
  if (mode === 'pause') return;   // the pause screen stands alone: no messages behind it
  // the one line of words over the road (js/msgline.js): what matters most of all that would speak now
  const now = performance.now(), hdt = clamp((now - hudWas) / 1000, 0, .1), sq = HH < 500 && HW > HH, evUp = !$('evBanner').hidden, free = mode === 'play', tip = !run && LES.tip; hudWas = now;
  const cup = run && !run.hs.length && (run.def.cups?.at || run.def.tanCups || []).find(c => c[0] > dist + 2), order = hand && !hand.judged && !hand.gone ? hand : cup && cup[0] < dist + 330 ? { D: cup[0], x: CO.px(cup[0]) + cup[1], gold: 1 } : null, hint = CO.hintAt(dist);   // golden cups are shown the same way
  const say = [];
  if (LES.airtap) say.push({ kind: 'tip', look: 'ok', t: L(MOB ? '공중에서 톡!' : '공중에서 스페이스!') }); else if (LES.flick) say.push({ kind: 'tip', look: 'ok', t: L(MOB ? '옆으로 휙 그으면 돌아요' : '← → 를 누르면 돌아요') }); else if (tip && tip !== 'ring') say.push({ kind: 'tip', look: tip === 'ok' ? 'ok' : 'tip', t: L(TIPS[tip]) });
  if (P.walk) say.push({ kind: 'tip', look: 'walk', t: L(MOB ? '걷는 중이에요. 톡 치면 다시 타요' : '걷는 중이에요. ↓를 누르면 다시 타요') });
  if (warnT > 0) say.push({ kind: 'warn', t: L(warnTxt), side: warnS });
  if (order && dist < order.D) {
    const m = Math.round(order.D - dist), sx = order.x - P.x, rush = order.rush > 0, first = tip === 'ring' && m < 140;
    say.push({ kind: first ? 'tip' : m < NEAR ? 'ring' : 'far', icon: run && !hand?.free && run.def.cargo || 'coffee', on: Math.abs(sx) < 1, side: Math.sign(sx), gold: order.gold || rush, t: first && m < 75 ? L(`가운데 = 배터리 +${PAY.PERFECT.batt}`) : (first ? L('초록 고리로!') + ' ' : '') + `${m}m` + (rush ? ` · ${secs(order.rush)}` : '') });
  } else if (hint && hint.m >= 10 && hint.m < 70) say.push({ kind: 'far', t: L(`${hint.m}m 앞 · ${hint.txt}`) });
  if (RD.draft >= .55) say.push({ kind: 'cue', t: L('지금 옆으로!') });
  const evOn = evUp && !(warnT > 0); $('evBanner').style.visibility = evUp && !evOn ? 'hidden' : '';   // a danger takes the place of an event's banner too
  const line = free ? ML.tick(hdt, say, evOn) : null, my = !$('mClock').hidden ? 60 : sm ? 80 : 14; let wide = evOn && sm;
  if (line) { const b = lineAt(line, { mid, y: my, max: HW - (sm ? 164 : sq ? 460 : 560), full: Math.min(HW - 32, 440), T, sm }); wide ||= sm && b[2] > HW - 80; hudLog?.push({ k: 'line', kind: line.kind, t: line.t, x0: b[0], x1: b[2], y0: b[1], y1: b[3], y: b[1] + 18, size: b[4], rows: b[5] }); }
  { const mapR = MAP.box(); if (!wide) TW.active() ? tanHud(mapR.mini ? { x: HW - 124, y: 60, w: 110, h: 100 } : mapR) : mapR.mini ? nearHud(mapR, hdt) : MAP.draw(mapR); }   // something long goes right across a phone's top: the little map makes room for it
  draftHud();
  // the prompt's finger (or keys) beside the rider; under them when they are up in the air
  if (free && (LES.flick || LES.airtap)) drawGesture(hx, LES.airtap ? 'jump' : 'flick', LES.flick || LES.airtap, mid, HH * (HH < 500 ? .84 : .8), MOB); else if (free && (tip === 'steer' || tip === 'jump')) drawGesture(hx, tip, LES.t, HW < HH ? HW * .24 : HW * .3, HH * (HH < 500 ? .6 : .63), MOB);
  else if (free && tip === 'boost') { const [x, y] = boostAt(); drawGesture(hx, 'boost', LES.t, x, y - boostEl.offsetHeight / 2, MOB); }
  // a car passed by a hand: its points beside the wheels, on that side, under everything that lies ahead: whoever steps onto the road there is never behind them
  if (sideWord) { const w = sideWord, a = .8 - w.l, g = sm ? 1.3 : 1.6, fs = sm ? 21 : 26, k = a < .12 ? lerp(g, 1, a / .12) : 1; if (!w.w) { hx.font = `900 ${fs}px "Noto Sans KR",sans-serif`; w.w = hx.measureText(w.t).width + 6; }
    _v.set(P.x + w.side * .75, P.gy + .1, viewZ).project(cam); const f = HK.fitSide((_v.x * .5 + .5) * HW, w.w, w.side, HW, k), W = w.w * f.k * k, l = w.side > 0 ? f.x : f.x - W, y = HK.liftOff(Math.min((.5 - _v.y * .5) * HH + fs * f.k * (1.25 - a * .4), HH - 84), fs * f.k * k * .95, l, l + W, [boostEl, bellEl, photoEl].filter(e => e.offsetWidth).map(e => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight]));
    hx.globalAlpha = clamp(w.l * 5, 0, 1); otx(w.t, f.x, y, fs * f.k * k, w.c, w.side > 0 ? 'left' : 'right'); hx.globalAlpha = 1; hudLog?.push({ k: 'side', x0: l, x1: l + W, y0: y - fs * f.k * k * .95, y1: y, y }); }
  if (hudLog && hudLog.length > 200) hudLog.splice(0, 100);
  // pick-ups: a glow round the edge of the screen, the icon flying to its gauge, a ring where it lands
  if (edge > 0) {
    const g = hx.createRadialGradient(HW / 2, HH / 2, Math.min(HW, HH) * .38, HW / 2, HH / 2, Math.hypot(HW, HH) * .56);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, edgeC); hx.globalAlpha = edge * .45; hx.fillStyle = g; hx.fillRect(0, 0, HW, HH); hx.globalAlpha = 1;
    edge = Math.max(0, edge - 1 / 60 * 2.4);
  }
  for (const f of fly) {
    const cup = f.k === 'coffee'; f.t += 1 / 60; const u = smooth(clamp(f.v < 0 ? (f.t - .3) / .5 : f.t / .5, 0, 1)), [tx2, ty2] = hudT[f.k], z = cup ? lerp(20, 16, u) : lerp(34, 18, u);
    if (cup && !f.off) { const l = Math.hypot(tx2 - f.x, ty2 - f.y) || 1, a = Math.min(l, HH * .11); f.off = 1; f.x += (tx2 - f.x) / l * a; f.y += (ty2 - f.y) / l * a; }   // a cup goes straight there, from beside the rider: never over their back
    if (f.v < 0) otx(String(f.v), lerp(f.x, tx2, u), lerp(f.y, ty2, u) - Math.sin(u * Math.PI) * 30 + 10, lerp(sm ? 40 : 52, 22, u), LOSS_C, 'center', 400, BHS);   // what a fall costs: a red figure that goes the same way
    else icon(f.k, lerp(f.x, tx2, u) - z / 2, lerp(f.y, ty2, u) - (cup ? 0 : Math.sin(u * Math.PI) * 50) - z / 2, z);
    if (f.t >= (f.v < 0 ? .8 : .5)) { f.done = 1; pulse[f.k] = 1; if (f.k === 'batt') battC = f.v < 0 ? LOSS_C : GAIN_C, tags.push({ t: f.v < 0 ? String(f.v) : `+${f.v || PICK}`, x: tx2 - GBOX.w / 2 - 6, y: 27, b: 1, l: 1, c: battC }); }
  }
  if (fly.length) fly = fly.filter(f => !f.done);
  if (run && !run.ev) pulse.batt = 0;   // no gauge on a mission: no ring round where it would be
  for (const k in pulse) if (pulse[k] > 0) {
    const [x, y] = hudT[k], q = pulse[k]; hx.globalAlpha = q; hx.strokeStyle = k === 'batt' ? battC : '#ffd23f'; hx.lineWidth = 3;
    { const d = (1 - q) * 9; if (k === 'batt') rr(x - GBOX.w / 2 - 5 - d, y - GBOX.h / 2 - 4 - d, GBOX.w + 10 + 2 * d, GBOX.h + 8 + 2 * d, 9 + d); else { hx.beginPath(); hx.arc(x, y, (k === 'coffee' ? 38 : 14) + d, 0, 7); } }   // round the gauge, never over its figure
    hx.stroke(); hx.globalAlpha = 1; pulse[k] = Math.max(0, q - 1 / 60 * 2.5);
  }
  for (const t of tags) { hx.globalAlpha = clamp(t.l * 2, 0, 1); txt(t.t, t.x - (t.b && P.shield ? 36 : 0), t.y - (1 - t.l) * 6, 17, t.c, 'right', 900); hx.globalAlpha = 1; t.l -= 1 / 60; }
  if (tags.length) tags = tags.filter(t => t.l > 0);
}

/* ================= quality / resize / loop ================= */
let QL = 0;
// the frame rate as the player sees it (frame times not clamped), over the last two seconds of riding: for the pause screen
const PF = { t: 0, n: 0, fps: 0 };
// [pixel ratio, sun shadows, bloom, ambient occlusion, light shafts]; occlusion needs the depth buffer as a texture: not on phones.
// The effects go first and the sharpness last: a blurred picture is what looks worst on a phone's fine screen, and the shadows'
// pass, its draw calls, costs a phone more than its pixels do
const QUAL = [[BASEPR, 1, 1, 1, 1], [BASEPR, 1, 1, 0, 0], [BASEPR, 2, 1, 0, 0], [Math.min(BASEPR, 1.25), 2, 1, 0, 0], [1, 0, 0, 0, 0], [.75, 0, 0, 0, 0]];
// the sun's shadows in the phone's middle steps: the street stands still in its own frame, so its shadows are drawn every third frame
// only and moved along with it in between; what moves by itself is left out (it has its soft shade under it)
const SHL = { n: 0, d: 1e9, m: new THREE.Matrix4(), t: new THREE.Matrix4(), hid: [] };
{ const draw = R.shadowMap.render; R.shadowMap.render = function (lights, sc, c) {
    const lite = QUAL[QL][1] === 2 && mode === 'play' && !CR.busy, h = SHL.hid; h.length = 0;
    if (lite) { for (const o of dyn) if (o.g.visible) h.push(o.g); if (rider) h.push(rider.root); if (hand) h.push(hand.ring); if (CUPS) h.push(CUPS.g); for (const g of h) g.visible = false; CITY.plainShadows(true); }
    const i = R.info.render, t0 = i.triangles, c0 = i.calls;
    try { draw.call(this, lights, sc, c); } finally { for (const g of h) g.visible = true; if (lite) CITY.plainShadows(false); if (i.calls > c0) { SHL.tris = i.triangles - t0; SHL.calls = i.calls - c0; } } }; }
function shadowTick() {
  if (QUAL[QL][1] !== 2) return; const s = sun.shadow, D = dist + viewZ, dz = D - SHL.d;
  if (SHL.fresh) { SHL.m.copy(s.matrix); SHL.fresh = false; }
  if (++SHL.n % 3 === 0 || Math.abs(dz) > 4 || mode !== 'play') { s.needsUpdate = true; SHL.fresh = true; SHL.d = D; } else s.matrix.copy(SHL.m).multiply(SHL.t.makeTranslation(0, 0, -dz));
}
// which step, from how the frames arrive (js/qual.js). A phone starts without the sun's shadows and goes up once its frames allow:
// starting at the top, its first seconds of every ride stuttered while the steps came down
const QG = new Governor(QUAL.length, MOB ? 2 : 0);
function setQ(l) {
  QL = l; const [pr, sh, bl, ao, ry] = QUAL[l]; R.setPixelRatio(pr); POST.bloomOn = !!bl; POST.aoOn = !!ao; POST.raysOn = !!ry;
  // shadows off: the sun keeps casting as far as the shaders know (turning castShadow off rebuilds every material's shader, a
  // stall of seconds on a phone each time the quality crosses this step); its shadow map is just no longer drawn, nor applied, and
  // its matrix sends every point off the map so no pixel samples it (the next shadow pass, once on again, sets the matrix anew)
  sun.shadow.autoUpdate = sh === 1; sun.shadow.intensity = sh ? 1 : 0; SHL.d = 1e9; SHL.fresh = false;
  if (!sh) sun.shadow.matrix.set(0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 2, 0, 0, 0, 1);
  SHQ.ahead = sh === 2 ? 60 : MOB ? 85 : l === 0 ? 150 : 130;
  resize();
}
function quality(rdt) {
  if (window.__ql != null) { if (QL !== window.__ql) { setQ(window.__ql); QG.set(QL); } return; }
  if (mode !== 'play') return;
  const l = QG.frame(rdt); if (l >= 0) setQ(l);
}
function resize() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  R.setSize(w, h, false); POST.setSize(w, h, R.getPixelRatio()); PR.pixel(1 / (h * R.getPixelRatio()));
  cam.aspect = w / h; cam.updateProjectionMatrix();
  const dpr = Math.min(2, devicePixelRatio || 1); hud.width = Math.round(w * dpr); hud.height = Math.round(h * dpr); hx.setTransform(dpr, 0, 0, dpr, 0, 0); HW = w; HH = h;
}
new ResizeObserver(resize).observe(box);
// The game runs in fixed steps of 1/60 s whatever the frame rate, so a seed gives the same ride on a 30, 60 or 144 Hz screen.
// Each frame's real time (slowed during slow motion) goes into an accumulator; at most 8 steps a frame, the rest of a long stall is dropped
const FIXED = 1 / 60; let acc = 0;
// What is drawn lies between the last two steps, as far on as the time left in the accumulator says. Without it a frame shows no
// step, one or two, by turns, and the ride goes in jerks on any screen that is not exactly 60 Hz (or a phone that drops a frame).
// The street is not moved for it: the rider and the camera hang back by what is missing (viewZ), and so do the things that move by themselves.
const SHOWN = ['x', 'cx', 'y', 'gy', 'lean', 'vx'], WAS = { n: 0, dist: 0 }, movers = [], boxes = []; let viewZ = 0, shownZ = 0, shownT = 0, shownDt = 0, overK = 1;
const RSHOWN = ['d', 'x', 'y', 'yaw', 'lean', 'slide', 'v', 'vx'], RWAS = { n: -1 }, RNOW = {};   // the rival's (js/rival.js)
const shown = k => k === 'x' ? P.x + P.ex : k === 'vx' ? P.sv : P[k];
function remember() {
  WAS.n++; for (const k of SHOWN) WAS[k] = shown(k); WAS.dist = dist; WAS.on = SL.dir * SL.on; WAS.yaw = MV.yaw; WAS.pitch = MV.pitch;
  for (const o of dyn) { const g = o.g, q = g.position, r = g.rotation, w = o.old || (o.old = new Float64Array(9)); o.was = WAS.n; w[0] = q.x; w[1] = q.y; w[2] = q.z; w[3] = r.x; w[4] = r.y; w[5] = r.z; const x = o.box; if (x) { w[6] = x.position.x; w[7] = x.position.z; w[8] = x.rotation.y; } }   // (box: the turn into a side street that js/promenade.js lays over it)
  if (hand) { const q = hand.ring.position; hand.was = WAS.n; hand.wx = q.x; hand.wy = q.y; hand.wz = q.z; }
  if (RV.on) { RWAS.n = WAS.n; for (const k of RSHOWN) RWAS[k] = RV[k]; }
}
// a turn between two steps; a jump (a thing set down anew) is not gone through
const mid = (was, is, b) => { const e = was - is; return Math.abs(e) < 1 ? is + e * b : is; };
function between(draw) {
  const live = (mode === 'play' || mode === 'pause') && !CR.busy, now = { dist, T }, at = {}, dz = dist - WAS.dist; let b = 0;
  if (live) {
    for (const k of SHOWN) { now[k] = P[k]; at[k] = shown(k); }
    // nothing to go between if the last step was a jump to another place
    b = WAS.n && dz > -.3 && dz < 2 && Math.abs(at.x - WAS.x) < 1.2 && Math.abs(at.y - WAS.y) < 1 ? clamp(1 - acc / FIXED, 0, 1) : 0;
    for (const k of SHOWN) P[k] = b ? at[k] + (WAS[k] - at[k]) * b : at[k];
  }
  // the slide and the turns of a move with them
  const sl = SL.on, my = MV.yaw, mp = MV.pitch, round = (a, w) => { const d = w - a, e = d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return Math.abs(e) < 1.2 ? a + e * b : a; };   // a turn right round ends at nothing: the short way between the two
  if (b) { if (WAS.on * SL.dir >= 0) SL.on += (Math.abs(WAS.on) - sl) * b; MV.yaw = round(my, WAS.yaw); MV.pitch = round(mp, WAS.pitch); }
  viewZ = shownZ = b ? dz * b : 0; dist -= viewZ; T -= b * FIXED; movers.length = boxes.length = 0;
  // the ride's own time between this picture and the last: what is moved by the picture (the crowd, the other carriageway, everybody's steps) goes by it, and slows down when the ride does
  shownDt = mode === 'pause' ? 0 : clamp(T - shownT, 0, .1) * (mode === 'over' ? overK : 1); shownT = T; CITY.C.wind.value = T; CITY.C.way.value = (dist + viewZ) % 6283.185;
  const rv = b && RV.on && RWAS.n === WAS.n && Math.abs(RV.d - RWAS.d) < 2 && Math.abs(RV.y - RWAS.y) < 1.2; if (rv) for (const k of RSHOWN) { RNOW[k] = RV[k]; RV[k] += (RWAS[k] - RV[k]) * b; }
  if (!CR.busy) for (const o of dyn) {
    const g = o.g, q = g.position, r = g.rotation, w = o.old; movers.push(g, q.x, q.y, q.z, r.x, r.y, r.z);
    if (b && o.was === WAS.n && Math.abs(w[2] + dz - q.z) <= 2 && Math.abs(w[0] - q.x) <= 1.2) { q.x += (w[0] - q.x) * b; q.y += (w[1] - q.y) * b; q.z += (w[2] + dz - q.z) * b; r.set(mid(w[3], r.x, b), mid(w[4], r.y, b), mid(w[5], r.z, b));
      const x = o.box; if (x && (x.position.x || w[6])) { const p = x.position, y = x.rotation.y; boxes.push(x, p.x, p.z, y); if (Math.abs(p.x - w[6]) < 2 && Math.abs(p.z - w[7]) < 2) { p.x += (w[6] - p.x) * b; p.z += (w[7] - p.z) * b; x.rotation.y = mid(w[8], y, b); } } }
    CARRY.carry(o, dist + viewZ, shownDt, b * FIXED);
  }
  if (!CR.busy) for (const o of dyn) if (o.leash && o.leash.visible) layLeash(o);   // from the hand and to the collar as they are in this picture
  const hq = b && hand && hand.was === WAS.n && Math.abs(hand.wz + dz - hand.ring.position.z) < 2 ? hand.ring.position : null, hx0 = hq && hq.x, hy0 = hq && hq.y, hz0 = hq && hq.z; if (hq) { hq.x += (hand.wx - hq.x) * b; hq.y += (hand.wy - hq.y) * b; hq.z += (hand.wz + dz - hq.z) * b; }
  try { draw(); } finally {
    dist = now.dist; T = now.T; viewZ = 0; if (b) { SL.on = sl; MV.yaw = my; MV.pitch = mp; } if (live) for (const k of SHOWN) P[k] = now[k]; if (rv) for (const k of RSHOWN) RV[k] = RNOW[k]; if (hq) hq.set(hx0, hy0, hz0);
    for (let i = 0; i < movers.length; i += 7) { const g = movers[i]; if (live) g.position.set(movers[i + 1], movers[i + 2], movers[i + 3]); g.rotation.set(movers[i + 4], movers[i + 5], movers[i + 6]); }
    for (let i = 0; i < boxes.length; i += 4) { const x = boxes[i]; x.position.x = boxes[i + 1]; x.position.z = boxes[i + 2]; x.rotation.y = boxes[i + 3]; }
  }
}
function advance(dt) {
  acc += dt; let n = 0;
  while (acc >= FIXED && mode === 'play' && n < 8) { remember(); step(FIXED); acc -= FIXED; n++; }
  if (n === 8) acc = 0;
}
let last = performance.now();

function loop(now) {
  requestAnimationFrame(loop); if (mode === 'load') { last = now; return; }   // nothing is drawn behind the loading cover: each picture there would hold up what is being made ready
  { const off = mode !== 'play' || P.walk || CR.busy; if (boostEl.hidden !== off) boostEl.hidden = off; if (pauseEl.hidden !== (mode !== 'play' && mode !== 'pause')) pauseEl.hidden = !pauseEl.hidden;
    // the boost button is its own gauge: a ring that fills with coffee, bright once it is full, running down while it lasts
    if (!off) { const g = Math.round((boost > 0 ? boost / 4.5 : gauge) * 100), c = boost > 0 ? 'on' : gauge >= 1 ? 'full' : ''; if (g !== boostEl.g) { boostEl.g = g; boostEl.style.setProperty('--g', g + '%'); } if (c !== boostEl.c) { boostEl.c = c; boostEl.classList.toggle('on', c === 'on'); boostEl.classList.toggle('full', c === 'full'); } }
    if (bellN0-- <= 0) { bellN0 = 12; let near = false; if (!off) for (const o of dyn) { const z = o.g.position.z; if (z < -4 && z > -60 && BELLED.has(o.t)) { near = true; break; } } if (bellEl.hidden === near) bellEl.hidden = !near; }   // the bell only while there is someone ahead to hear it
    const ph = off || !(run && run.def.tanDeer); if (photoEl.hidden !== ph) photoEl.hidden = ph; }
  const rdt = Math.max(0, Math.min(.1, (now - last) / 1000)); if (mode === 'play') countTick(rdt);
  if (mode === 'play') { PF.t += Math.min(1000, now - last); PF.n++; if (PF.t >= 2000) { PF.fps = PF.n * 1000 / PF.t; PF.t = PF.n = 0; } }
  last = now; quality(rdt);
  if (mode === 'play') LES.real(rdt, P.air && !RD.rail, LES.airtap ? AT.did : !!MV.now || MV.done.length > 0);
  const dt = rdt * Math.min(LES.slow, mode === 'play' && RD.big && P.air && !RD.rail && P.y > 3 && CALM > .5 ? lerp(.66, 1, clamp(Math.abs(P.vy) / 3, 0, 1)) : 1, stop > 0 ? .12 : slow > 0 ? .38 + .62 * clamp(1 - slow / .2, 0, 1) : 1) * CT.k; stop = Math.max(0, stop - rdt);   // out of slow motion over its last moment, not at a stroke
  if (mode === 'play' && !CT.held && !(AIR.k && AIR.t < DIVE_GO)) { const t0 = performance.now(); advance(dt);
    if (window.__K && performance.now() - t0 > 30) (window.__hitch = window.__hitch || []).push([Math.round(dist), Math.round(performance.now() - t0)]); }
  else T += rdt;
  if (mode === 'lobby' || CR.inside) {
    BEND.set(null);
    if (CR.inside) CR.frame(rdt);   // the coffee run's shot at the counter
    else { if (LB.update(rdt, keys, cam, T) === 'exit') exitLobby();
    $('lobbyBtn').hidden = false; $('lobbyBtn').textContent = L('나가기'); $('lobbyBtn').classList.add('in'); }
    FX.uniforms.amt.value = 0; FX.uniforms.ca.value = 0; FX.uniforms.lens.value = 0; FX.uniforms.sunI.value = 0; FX.uniforms.wet.value = 0; FX.uniforms.vig.value = .3;
    flash = Math.max(0, flash - rdt * 2.5); FX.uniforms.flash.value = flash; FX.uniforms.time.value = T; FX.uniforms.warm.value = .2; FX.uniforms.night.value = 0;
    R.toneMappingExposure = .58; bloom.strength = .1; bloom.threshold = 1; POST.U.raysCol.value.setScalar(0);
    A.drive(0, 0, false, 0, false); A.musicTick(0, 0, false);
  R.info.reset(); POST.render(viewScene, cam); drawHud({ nightK: 0 }); return;
  }
  if (auto && mode === 'over' && !run) { autoOverT += rdt; if (autoOverT > 3) { autoOverT = 0; start(); } } else autoOverT = 0; // TEMP(dev)
  if (++roomsMade % (mode !== 'play' ? 3 : 40) === 0 && (mode !== 'play' || CO.roomsOn())) { const q = RM.prepare(); if (q) compileFor(q.g || q); }   // the rooms of the free ride, a piece at a time while nobody is riding; what a quick start has left over, now and then before one gets there
  between(() => drawFrame(dt, rdt));
}
let roomsMade = 0;
// what the film shows of the speed: the smear of what goes by (gfx.js), the boost's split colours, the specks in the air
const _foe = new THREE.Vector3(), _fl = new THREE.Color();
function speedFilm(look, rdt) {
  const U = FX.uniforms, on = mode === 'play' && !CR.busy && !AIR.k && !cine && !window.__camO, sx = CO.slopeX(dist), sy = CO.slopeY(dist), v = on ? speed * (slow > 0 ? .4 : 1) : 0, open = (P.walk ? 0 : clamp((speed - 9) / 16, 0, 1)) * (boost > 0 ? 1 / 60 : 1 / 104) * CALM;
  U.mb.value.set(v * open, Math.max(.6, cam.position.y - CO.py(dist)), boost > 0 ? .2 : .15); U.ca.value = boost > 0 ? .35 + FEEL.go * .5 : 0; U.amt.value = 0; U.foe.value.set(.5, .56);
  if (AIR.k && AIR.t >= 0) { U.amt.value = clamp((AIR.v || 0) * .85, 0, .9) * CALM; U.foe.value.set(.5, .5); }
  if (U.mb.value.x > .001) {
    _foe.set(cam.position.x + sx * 400, cam.position.y + sy * 400, cam.position.z - 400).project(cam); U.foe.value.set(_foe.x * .5 + .5, _foe.y * .5 + .5);
  }
  U.lift.value = lerp(.55, .35, look.nightK) * (1 + indoorK * .4) * (1 - .6 * smooth(clamp(AIR.k ? (AIR.h - 30) / 300 : 0, 0, 1)));
  if (FLOW) { const sg = CO.segAt(dist); FLOW.update({ d: dist + viewZ, x: P.cx, y: P.gy, sx, sy, t: T, pull: Math.min(1.6, v * (boost > 0 ? 1 / 34 : 1 / 48)), leaf: sg.park || sg.trail ? 1 : sg.pl ? .35 : .6, k: on && !P.indoor ? clamp((speed - 6) / 14, 0, 1) * lerp(1, .35, look.nightK) * (1 - rainAmt) : 0, light: _fl.copy(sun.color).multiplyScalar(sun.intensity * .16).add(tmpC2.copy(scene.fog.color).multiplyScalar(.45)) }); }
}
// rooms turn square corners, so the way may come back past itself: what stands along its far part is not shown while it would stand on or beside the near part
let foldAt = 1e9; const _fb = new THREE.Box3(), _fw = [], _we = new THREE.Vector2(), _wl = new THREE.Vector2(), _wr = new THREE.Vector2();
const footOf = (o, z) => { _fb.setFromObject(o); return _fb.isEmpty() ? [0, 0, 0, 0] : [_fb.min.x, _fb.max.x, _fb.min.z - z, _fb.max.z - z]; };
// does it stand wholly behind the walls round a room's way out (js/roomplan.js wayOut)? 10 m are left at both sides, and the eye is taken some metres further on than it is, so that nothing comes up late
function beyond(u, z, way, o) {
  const [a, b, c, d] = u.room ? [-45, 45, -u.span, u.span] : u.foot || (u.foot = footOf(o, z)); if (z + d > -way.ahead) return false; if (way.shut) return true;
  const n = Math.ceil((b - a) / 16) || 1, m = Math.ceil((d - c) / 16) || 1, off = (e, x, y) => ((e.x - _we.x) * (y - _we.y) - (e.y - _we.y) * (x - _we.x)) / e.distanceTo(_we);   // metres right of the line of sight past a jamb
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = BEND.put(a + (b - a) * i / n, 0, z + c + (d - c) * j / m); if (off(_wr, p.x, p.z) < 10 && off(_wl, p.x, p.z) > -10) return false; } return true;
}
function unfold() {
  const on = !!bends() && CO.roomsOn() && !!CO.roomAt(dist, 60); if (on && Math.abs(dist - foldAt) < 3) return; foldAt = dist; _fw.length = 0; if (on) for (let s = -24; s < 300; s += 9) { const p = BEND.put(0, 0, -s); _fw.push(p.x, p.z); }
  const rm = on && CO.roomAt(dist), way = rm && wayOut(rm, RM.into(rm, dist)); if (way) { const x = CO.px(dist + way.ahead); for (const [o, a, z] of [[_we, P.x, -3], [_wl, x - way.w, -way.ahead], [_wr, x + way.w, -way.ahead]]) { const q = BEND.put(a, 0, z); o.x = q.x; o.y = q.z; } }
  const till = rm ? roomsTill(rm, RM.into(rm, dist)) : 1e9;
  for (const o of scenery) { const z = o.position.z, u = o.userData;
    if (u.room && z < -till && CO.roomAt(dist - z) !== rm) { o.visible = false; u.folded = 1; continue; }
    if (way && z < -way.ahead && !(u.room && (!u.span || CO.roomAt(dist - z) === rm)) && beyond(u, z, way, o)) { o.visible = false; u.folded = 1; continue; }
    if (u.room || !on || z > -100) { if (u.folded) { o.visible = true; u.folded = 0; } continue; }
    if (!u.foot) u.foot = footOf(o, z); const [a, b, c, d] = u.foot, n = Math.ceil((b - a) / 16) || 1, m = Math.ceil((d - c) / 16) || 1; let hit = 0;
    for (let i = 0; i <= n && !hit; i++) for (let j = 0; j <= m && !hit; j++) { const w = z + c + (d - c) * j / m, p = BEND.put(a + (b - a) * i / n, 0, w), x = p.x, y = p.z; for (let k = 0; k < _fw.length && k * 4.5 - 24 < -w - 90; k += 2) if ((_fw[k] - x) ** 2 + (_fw[k + 1] - y) ** 2 < 400) { hit = 1; break; } }
    if (hit) { o.visible = false; u.folded = 1; } else if (u.folded) { o.visible = true; u.folded = 0; } }
  // what is met on the way likewise
  for (const o of dyn) { const g = o.g, z = g.position.z, x = g.position.x, off = z < -till || way && z < -way.ahead - 4 && beyond({ foot: [x - 1.5, x + 1.5, -3, 3] }, z, way, g);
    if (off) { if (g.visible) { g.visible = false; o.fold = 1; } } else if (o.fold) { g.visible = true; o.fold = 0; } }
}
function drawFrame(dt, rdt) {
  const odt = mode === 'over' ? updateCrash(rdt) : rdt; if (mode === 'over') { shownDt = odt; overK = rdt > 0 ? odt / rdt : 1; } else overK = 1;   // the crash plays in slow motion: everything moving in it on that clock
  if (mode === 'over') { for (const o of dyn) { if (o.dead && !o.shove) { o.g.position.y += o.dvy * odt; o.dvy -= 22 * odt; } } }
  BEND.set(bends(), dist, viewZ); unfold();
  const look = updateLook(dt, rdt); shadowTick();
  updateParticles(mode === 'play' ? dt : mode === 'over' && cine ? odt * .6 : rdt * .2);
  updatePlayerVisual(mode === 'play' ? dt : rdt, look, rdt); rivalShow(mode === 'play' ? dt : 0);
  feelTick(mode === 'play' ? rdt : odt); updateCamera(dt, odt);
  CR.frame(rdt);   // the coffee run's shots on the street take the rider and the camera
  STREAM.tick(dist + viewZ, T, shownDt, sun, mode === 'play');
  speedFilm(look, rdt);
  FX.uniforms.time.value = T; flash = Math.max(0, flash - rdt * 2.5); FX.uniforms.flash.value = flash;
  hitFx = Math.max(0, hitFx - rdt * .8); FX.uniforms.hit.value = hitFx; FX.uniforms.wet.value = rainAmt; FX.uniforms.wetK.value = TW.active() ? wet * .6 : AIR.k ? 0 : Math.max(wet * (1 - indoorK) * (1 - .5 * look.nightK), indoorK, glossK); FX.uniforms.camW.value.setFromMatrix4(cam.matrixWorld); FX.uniforms.camH.value = Math.max(.5, cam.position.y - P.gy); FX.uniforms.gN.value.set(0, 1, CO.slopeY(dist + 12)).normalize(); FX.uniforms.lens.value = rainAmt * clamp(1.2 - speed / 45, .35, 1) * (1 - indoorK);
  FX.uniforms.vig.value = (.18 + (boost > 0 ? .08 : 0)) * (cam.aspect < 1 ? .7 : 1); FX.uniforms.dread.value = FEEL.dan * (.82 + .18 * Math.sin(T * 9)) * CALM;
  { const sv = _v.copy(cam.position).addScaledVector(sunDir, 1000).project(cam); FX.uniforms.sunUV.value.set(sv.x * .5 + .5, sv.y * .5 + .5); FX.uniforms.aspect.value = cam.aspect;
    FX.uniforms.skyA.value = SU.alpha.value; FX.uniforms.sunI.value = sv.z < 1 && sunDir.y > -.02 ? clamp(sunDir.y * 6 + .3, 0, 1) * (1 - weatherK.cloud * .9) : 0;
    // light shafts: strongest with a low sun in view; none under cloud, indoors or after dark
    const off = Math.max(Math.abs(sv.x), Math.abs(sv.y)), vis = sv.z < 1 ? clamp(1.9 - off, 0, 1) : 0;
    POST.U.raysCol.value.copy(sun.color).multiplyScalar(vis * clamp(sunDir.y * 8 + .2, 0, 1) * (1 - weatherK.cloud * .95) * (1 - indoorK) * lerp(1.5, .6, clamp(sunDir.y / .6, 0, 1)) * RAYK); }
  { const ds = dayState(dist); FX.uniforms.warm.value = clamp(1 - Math.abs(ds.el - 6) / 16, 0, 1) * (1 - .9 * clamp(weatherK.cloud * 1.2, 0, 1)); FX.uniforms.night.value = look.nightK; }   // no gold in the air under cloud or in mist: it turned them into yellow dust
  if (rider) rider.scooter.userData.screen.material.map && 0;
  { const sg = CO.segAt(dist), wood = !!(sg.deck || sg.bridge); A.drive(mode === 'play' ? speed : 0, boost > 0 ? 1 : 0, P.air, rainAmt, mode === 'play', { hard: P.walk || P.down > 0 ? 0 : (Math.abs(P.sa) - 9) / 22, joint: wood ? .9 : sg.kind === 'road' || sg.kind === 'trail' ? 0 : 1.2, wood, slow: slow > 0 && mode === 'play', shut: airNow(rdt) }); }
  A.musicTick(speed, mode === 'play' ? clamp((speed - 16) / 12, 0, 1) + (boost > 0 ? .5 : 0) : 0, look.nightK > .5);
  warmTick();
  TW.frame(shownDt, T, sun); thinTick(); sunShades(look); ROAD.flow(dist + viewZ, shownDt, TW.active(), SHADE.put); CROWDENV.on = !TW.active(); CROWDENV.night = look.nightK; CROWDENV.stage = CR.stage; CROWD.tick(dist + viewZ, T, shownDt, CROWDENV); TW.folk(T, shownDt); SHADE.end(); ROAD.frame(dist + viewZ); CITY.drawBatched(scenery, cam, QUAL[QL][1] ? sun : null); if (CUPS && !BLIND) { CUPS.m.halo.material.opacity = itemGlow.coffee.opacity; CUPS.tick(dyn, cam); }
  if (FLOCK) { const s = TW.active() || AIR.k ? (FLOCK.mesh.visible = false, null) : FLOCK.frame(shownDt, dist, speed, viewZ); if (s !== null && mode === 'play') { A.SFX.small('flap', -.6); A.SFX.small('flap', .6); } }   // the pigeons go up
  if (BLIND) { drawHud(look); return; }
  R.info.reset(); POST.render(viewScene, cam);
  drawHud(look);
}

/* ================= boot ================= */
await SIGNFONTS;   // the first sign is painted below; the models and pictures are on their way meanwhile
CITY.initCity(R.capabilities.getMaxAnisotropy());
CITY.C.tuft.onBeforeRender = function (r, sc) { POST.holdDepth(r); THREE.MeshStandardMaterial.prototype.onBeforeRender.call(this, r, sc); };   // the occlusion is drawn from the depth before the grass cards (gfx.js)
HERO.initHero({ brick, planks }); HERO.prewarm();
ACT.initActors(AS); CARRY.init({ rotWorld: ACT.rotWorld, up: new THREE.Vector3(0, 1, 0) });
const n0G = scene.children.length; buildGround(); ROAD.init({ scene, from: n0G, mob: MOB, asphalt, blocks, uneven: GFX.uneven, road: roadMat, walk: walkMat }); const pgGround = scene.children.slice(n0G);   // the 판교 street's ground: hidden on the trail
CO.initCourse({ pavers: blocks });
SKYFX = makeSkyFx(scene, GFX.GROUND.noise.value || GFX.noiseTex(), makeCumulus(R, MOB ? 1536 : 2048, MOB ? 256 : 320, MOB ? 64 : 32));
FLOW = makeFlow(scene, MOB ? 170 : 320);
LN = createLines({ junctions: ROAD.JUNCTIONS, CO, THREE, place, addDyn, addItem, ACT, SP, spotFree, get dist() { return dist; }, open: d => !(EV_BUSY(d) || AC.busy(d) || early(d, FR.SAFE) || CO.roomAt(d, 62)), more: () => [...RM.rails(dist), ...SQ.ledges(dist)],
  mat: { steel: new THREE.MeshStandardMaterial({ color: 0xb9bec3, roughness: .52, metalness: .55, envMapIntensity: .7 }), beam: new THREE.MeshStandardMaterial({ color: 0xaab0b5, roughness: .5, metalness: .7, side: THREE.DoubleSide }), wood: new THREE.MeshStandardMaterial({ map: TX.bark(), color: 0xd8b48c, roughness: .85 }), eye: new THREE.MeshStandardMaterial({ color: 0xffa726, emissive: 0xff8a00, emissiveIntensity: .5, roughness: .4 }) } });
CITYSKY = makeSkyCity({ scene, cut: STREAM.cut, mob: MOB, noise: GFX.GROUND.noise.value || GFX.noiseTex(), front, label: L, square: PZ.fromAir });
TW.init({ scene, cam, P, SP, groundPlane, uneven: GFX.uneven, tex: { grass, pavers, asphalt }, place, addDyn, addItem, pop, gotItem,
  pangyoGround: v => { for (const o of pgGround) o.visible = v; },
  get dist() { return dist; }, get viewDist() { return dist + viewZ; }, get dyn() { return dyn; }, mob: MOB, nearRing: (d, v) => ringNear(meetAt(dist, d, Math.max(24, speed), v)),
  get gauge() { return gauge; }, set gauge(v) { gauge = v; }, bonus: t => { if (run) run.bonus += t; }, photo: () => { if (run) MS.photo(run); }, flash: v => { flash = Math.max(flash, v); } });
scene.add(CITY.batchLayer);   // the street's trees and lights, drawn in batches (CITY.drawBatched)
setQ(QG.level);
requestAnimationFrame(loop);
Promise.all(loads).then(async () => {
  AS.hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(R); envTex = pm.fromEquirectangular(AS.hdr).texture; AS.hdr.dispose(); pm.dispose();   // the lobbies' ambient light; the street uses the sky probe
  LB.init(envTex, { pavers }, A);
  Promise.all(LOBBY_N.map(n => gltfBin(VEH(n) + '.glb', true).then(g => [n, { scene: g.scene, tex: LOBBY_ORM.has(n) ? vehTex(VEH(n)) : modelTex(VEH(n)) }], e => console.warn(n, e))))
    .then(r => LB.setModels(Object.fromEntries(r.filter(Boolean))));
  ACT.initPeople();
  CITY.setModels({ planterBox: AS.scan.planter_box, potted: AS.scan.potted_plant });
  // the shared scooters parked along the walk are the rider's own model (its one mesh), drawn many at once with the furniture
  CITY.setProps({ ...AS.props, ...AS.scooter && { kick: { scene: AS.scooter.gltf.scene, tex: { map: AS.scooter.map, normalMap: AS.scooter.normalMap, roughnessMap: AS.scooter.roughnessMap } } } }, MOB);
  if (AS.tufts) CITY.setTufts(...AS.tufts);
  if (AS.trees) CITY.setTrees(...AS.trees);
  PR.build({ tex: { grass, planks, asphalt, brick, ...cafeTex }, uneven: GFX.uneven });
  CROWD.init({ scene, mob: MOB }); SHADE.init(scene);
  rider = new ACT.Rider(); scene.add(rider.root); GFX.stamp(rider.root); glowRider(rider.root, 0);
  { const u = rider.scooter.userData, ex = new Set([...u.wheels, u.tailFlare, u.headFlare, u.screen]); for (const w of u.wheels) bake(w); bake(rider.scooter, ex); initWheels(); }
  seedWorld();
  // the first lap's cast, one of each, set up now behind the loading bar so their shaders and textures are ready before the ride
  const cast = new THREE.Group(); cast.position.set(0, -200, -2000);
  const FARG = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aFar', 4]]) FARG.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n));
  const each = [() => ACT.car({ taxi: true }), ...Object.keys(ACT.BUSES).map(k => () => ACT.bus(null, k)), () => ACT.deliveryBike(), () => ACT.dog(), () => ACT.gorani(), () => ACT.cone(), () => ACT.barrierFence(), () => ACT.ramp(),
    () => ACT.coffeeCup(), () => BERRY.make(itemGlow.coffee.map), () => ACT.battery(), () => ACT.helmetItem(), ...ACT.CARS.flatMap(() => [() => ACT.car({}), () => ACT.car({})]), ...ACT.FOLK_N.map(k => () => ACT.person(k, 'walk'))];
  for (const f of each) { try { const g = f(), o = { g }; cast.add(g); thinDyn(o); for (const q of o.thin || []) if (q[3].t) cast.add(new THREE.Mesh(FARG, q[4])); } catch (e) { } }   // what they wear far off is made ready too
  for (const M of Object.values(CITY.PROPS)) if (M && M.mat) cast.add(new THREE.InstancedMesh(M.geo, M.mat, 1));   // the street furniture as it is drawn: many at a time
  { const g = thing('crates', 0); g.traverse(q => { if (q.material) q.material = fadeMat(q.material); }); cast.add(g); }   // what a fall is seen through
  cast.add(STREAM.warm());
  scene.add(cast);
  // and the first 1.6 km of street, a stretch at a time: the trees, lamps and furniture are drawn in batches made the first time a
  // kind comes into view (city.js), each a shader of its own; set up here, they are ready when the ride gets there
  const jobs = []; updateLook(0, 0);   // the sky's light first: a shader made while there is none to reflect is another one than is drawn with
  for (const d of [CO.START, CO.START + 420, 0, 400, 800, 1200, 1600]) {
    dist = d; seedWorld(); CITY.drawBatched(scenery, cam, null); warm(scene); jobs.push(compileFor(scene)); dist = CO.START; loadSet(.08 * jobs.length); await shown1();
  }
  dist = CO.START; seedWorld(); P.x = P.cx = CO.px(dist); P.gy = camGY = CO.py(dist); CITY.drawBatched(scenery, cam, null); warm(scene); warmNew = false;
  { const was = AIR.k; for (const k of [was, 0]) { AIR.k = k; const ds = dayState(CO.START); jobs.push(SKYP.warm(ds.el, ds.az < 180)); } AIR.k = was; }   // the sky's own pictures too: no plain sky for the first moments
  for (const t of warmTex.splice(0)) if (t.image || t.isDataTexture) R.initTexture(t);
  scene.remove(cast); cast.remove(STREAM.warm());
  SCAT = new Scatter(THREE, scene); warm(SCAT.mesh); FLOCK = new Flock({ px: CO.px, py: CO.py, loop: LOOP }); FLOCK.mesh.receiveShadow = true; scene.add(FLOCK.mesh); warm(FLOCK.mesh); for (let i = 0, q; i < 12 && (q = RM.prepare()); i++) { compileFor(q.g || q); if (i % 4 === 3) await shown1(); }   // the first rooms; the others are made while the title is up (roomsMade)
  if (!/[?&]noair\b/.test(location.search)) airOpen(); warm(scene); jobs.push(compileFor(scene));
  await built(.6, .95); await Promise.race([Promise.all(jobs), wait(2000)]).catch(() => { });
  mode = 'title'; if (!BLIND) for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(() => setTimeout(r))); loadSet(1);   // its first picture is drawn behind the cover too
  $('loading').hidden = true; $('startPanel').hidden = false; titlePanel(); $('start').classList.add('ready'); $('go').focus();
}).catch(err => { $('ltxt').textContent = L('판교를 불러오지 못했어요. 새로고침해 주세요. (' + err.message + ')'); console.error(err); });
// debug hook (dev only: open with #dev)
if (location.hash === '#dev') window.__K = { get shownZ() { return shownZ; }, AM, BM, noSend, RV, CROWD, LK, SHL, POST, PROBE, GFX, SU, sun, hemi, LB, addItem, crash: (r, o) => crash(r, o, true), hitBy: crash, OR, get batt() { return batt; }, setBatt(v) { batt = v; }, get hand() { return hand; }, pop, popSide, HERO, AS, ACT, THREE, get scenery() { return scenery; }, get dynList() { return dyn; }, enter(kind) { lobbyNear = { kind, name: kind === 'cafe' ? '카페' : 'AI 연구소', side: 1, d: 20 }; enterLobby(); }, get rival() { return rvR; }, get rider() { return rider; }, FEEL, settle() { camIntro = CAM_IN - .001; }, P, scene, CO, PZ, cam, R, get st() { return { zone: ZONES[zoneIdx(dist)].name, lobby: lobbyNear && lobbyNear.name, walk: P.walk, seg: CO.segAt(dist).kind, x: +P.x.toFixed(2), gy: +P.gy.toFixed(2), indoor: P.indoor, mode, dist, speed, weather, dyn: dyn.length, scenery: scenery.length, QL, calls: R.info.render.calls, tris: R.info.render.triangles }; }, set(o) { if ('dist' in o) { dist = o.dist; seedWorld(); P.cx = P.x = CO.px(dist); P.gy = camGY = CO.py(dist); zi = -1; } if ('weather' in o) { weather = o.weather; weatherK.rain = o.weather === 'rain' ? 1 : 0; weatherK.cloud = o.weather === 'rain' ? 1 : .12; wet = weatherK.rain; } if ('speed' in o) speed = o.speed; if ('boost' in o) boost = o.boost; if ('gauge' in o) gauge = o.gauge; if ('mode' in o) mode = o.mode; if ('warn' in o) { warnT = 60; warnTxt = o.warn; } }, seedWorld, start(d0) { airDone(); start(d0); }, setAuto, walker, robotAt, spawnTraffic, hitLog, spawnLog, seed(n) { sim.seed(n); seeded = true; },
  fx(n) { for (let i = 0; i < n; i++) burst(P.x, 1, -2, 20, 2); for (let i = 0; i < n; i++) updateParticles(1 / 60); },
  loopStep(ms) { if (mode === 'play') advance(ms / 1000); }, crashStep(dt) { updateCrash(dt); }, camStep(dt) { updateCamera(dt, dt); }, startMission, openMission, retryMission, CT, setSky, SKY, get sky() { return skyP; }, get SKYFX() { return SKYFX; }, get CS() { return CITYSKY; }, AIR, airOpen, airDone, get run() { return run; }, RIDE, EV, get isRetry() { return EV.isRetry; }, get starts() { return starts; }, get ghost() { return ghost; }, get hand() { return hand; }, get batt() { return batt; }, get cine() { return cine && { t: cine.t, rot: cine.rot, y: cineG.position.y, z: cineG.position.z }; },
  ringBell, get bellN() { return bellN; }, photo: () => TW.photo(), RS, REC, RG, get lastRide() { return lastRide; }, lapDone, get tz() { return TW.info(); }, get course() { return CO.COURSE; },
  goal, WR, openLooks, LES, AT, AC, HALL, get actLog() { return AC.log; }, get sideWord() { return sideWord; }, get warning() { return warnT > 0 ? { t: warnTxt, s: warnS } : null; }, spawnTraffic, bikeAt, deerAt,
  MV, RD, get LN() { return LN; }, trick, jump, hud: hudLog, hudText, get fly() { return fly; }, get wheels() { return WFX && WFX.info; }, get edge() { return edge; }, get combo() { return combo; }, get score() { return score; },
  get lastHit() { return lastHit; }, RV, get mood() { return [dimK, eyeK, MOOD]; }, RM, get speed() { return speed; }, get dist() { return dist; }, get coffee() { return coffee; },
  clearAhead() { for (let i = dyn.length - 1; i >= 0; i--) { const z = dyn[i].g.position.z; if (z > -120 && z < 15) { dropDyn(dyn[i]); dyn.splice(i, 1); } } nextObs = nextItem = 999; nextOurs = 999; nextOncoming = 99; }, layLeash, get auto() { return auto; }, get touch() { return touch; }, keys, get autoN() { return autoN; }, get boost() { return boost; }, get gauge() { return gauge; }, setGauge(v) { gauge = v; }, get pops() { return pops; }, get QL() { return QL; },
  // run the game logic for a while without drawing; returns how it ended, with the last second of the rider's track and what was around
  sim(sec, dt = 1 / 60) {
    if (mode === 'play') { airDone(); if (CT.held) cardGo(), letGo(); }   // ridden from here, not watched
    const n = Math.round(sec / dt), xr = this._xr || (this._xr = []); let i = 0;
    const ev = this._ev || (this._ev = { boosts: 0, smash: 0, boostT: 0, near: 0, jumps: 0 });
    for (; i < n && mode === 'play'; i++) { const b = boost, inv0 = P.inv, cb0 = combo, air0 = P.air; if (!freePending && !(run && run.fallPending)) lastHit = null; autoX = { o: [] }; step(dt); if (b > 0 && boost <= 0) this._bEnd = T;
      if (boost > b) ev.boosts++; if (boost > 0) ev.boostT += dt; if (b > 0 && P.inv > inv0 + .3) ev.smash++; if (combo > cb0) ev.near++; if (!air0 && P.air) ev.jumps++;
      xr.push({ T: +T.toFixed(3), x: +(P.x - P.cx).toFixed(2), vx: +P.vx.toFixed(2), y: +P.y.toFixed(2), sp: +speed.toFixed(1), bo: +boost.toFixed(2), inv: +P.inv.toFixed(2), hw: +CO.phw(dist).toFixed(2), ...autoX }); if (xr.length > 120) xr.shift(); autoX = null; }
    const r = { t: +(i * dt).toFixed(2), mode, dist: Math.round(dist), T: +T.toFixed(2), sinceBoost: +(T - (this._bEnd ?? -99)).toFixed(2), seg: CO.segAt(dist).kind, ev: { ...ev, boostT: +ev.boostT.toFixed(1) }, batt: Math.round(batt), zone: ZONES[Math.max(0, zi)].name, wet: +wet.toFixed(2), speed: +speed.toFixed(1), base: +Math.min(42, 24 + dist * .003).toFixed(1) };
    if (mode === 'over' && lastHit) { const h = lastHit, o = h.o; r.why = h.r; r.xr = xr.slice(); r.hitId = !o ? 0 : o.col ? o.col._id || 0 : o._id || 0;
      r.hit = !o ? null : o.col ? { col: 1, x: +(o.at.position.x + (o.col.x || 0) - P.cx).toFixed(2), z: +(o.at.position.z + (o.col.z || 0)).toFixed(2), hx: o.col.hx, hz: o.col.hz, h: o.col.h, oz: +o.at.position.z.toFixed(2) }
        : { t: o.t, x: +(o.g.position.x - P.cx).toFixed(2), z: +o.g.position.z.toFixed(2), v: +(o.v || 0).toFixed(1), lc: o.lc || 0, go: o.go || 0, tx: o.tx, dir: o.dir, path: o.path || 0, off: o.off, y: +o.g.position.y.toFixed(2) };
      r.near = dyn.filter(q => !q.dead && DIM[q.t] && q.g.position.z > -70 && q.g.position.z < 12).map(q => [q.t, +(q.g.position.x - P.cx).toFixed(1), +q.g.position.z.toFixed(1), +(q.v || 0).toFixed(1), q.lc || 0, q.go || 0]); }
    return r; } };
// dev only: zone 1's set pieces, the badges, the mission locks (#dev opens every mission; setDevOpen(false) shows the locks)
if (window.__K) Object.assign(window.__K, { tut, MFX, BD, CROWDENV, renderList, setDevOpen(v) { devOpen = v; }, setZone() { zi = 0; } }), Object.assign(window.__K, { ML });   // setZone(): as if a place were just being reached
if (window.__K) Object.assign(window.__K, { PL, GA, GL, L, tell, MAP, NEARM, openLooks, unwarn() { warnT = 0; }, goOnFrom(d) { airDone(); ride(d); } }), Object.defineProperty(window.__K, 'rideFrom', { get: () => rideFrom });
if (window.__K) window.__K.coffeeRun = CR.dev;   // dev: the coffee run's state, force(d), resetSeen(), setRetry(v)
