// 측정 도구들이 함께 쓰는 부분.
//  - 창 없는 크로미움을 띄운다(그래픽은 소프트웨어 렌더링이라 GPU가 없어도 된다).
//  - 서버를 띄우지 않는다. 브라우저가 http://kick.test/... 를 요청하면 저장소의 파일을 직접 읽어 준다.
//  - 게임을 개발 모드(#dev)로 연다. 그러면 window.__K(게임 내부를 들여다보는 통로)가 생긴다.
//  - 난수를 시드로 고정한다: 같은 번호면 같은 교통.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

// 잴 게임이 있는 폴더. 기본은 이 저장소의 맨 위. 다른 사본(예: 옛 커밋을 풀어 둔 폴더)을 재려면 ROOT=<폴더>
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '..', '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain' };

exports.ROOT = ROOT;

exports.launch = (extra = []) => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...extra] });

// from: 브라우저 또는 컨텍스트. 게임을 열고 시작 화면이 뜰 때까지 기다린 뒤 그 페이지를 돌려준다.
exports.open = async (from, viewport = { width: 640, height: 400 }) => {
  const p = await (from.newContext ? from.newPage({ viewport }) : from.newPage());
  p.on('pageerror', e => console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  await p.route('http://kick.test/**', r => {
    const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
    if (f.startsWith(ROOT + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    else r.fulfill({ status: 404, body: 'not found' });
  });
  await p.goto('http://kick.test/index.html?lang=ko#dev');
  await p.waitForFunction(() => !document.getElementById('startPanel').hidden, null, { timeout: 240000 });
  await p.evaluate(() => { window.__ql = 5; });   // 화질 단계를 고정한다 (자동 화질 조절이 측정 도중에 끼어들지 않게)
  return p;
};

// 페이지 안에서 실행되는 함수. 한 번 넣어 두면 window.__seed(번호)로 Math.random을 고정할 수 있다 (mulberry32).
// 3D 라이브러리(물체 ID 만들기)와 소리 코드도 Math.random을 부른다. 이들이 부른 것은 호출 위치로 알아보고 원래 난수로 돌려보낸다.
// 그러지 않으면 이들이 몇 번 불렀느냐에 따라 게임 논리가 받는 숫자가 밀려, 같은 시드인데 교통이 달라진다.
// window.__drought가 참이면 아이템 추첨이 받는 숫자를 0.5 이상으로 만든다. 배터리가 "우연히는" 절대 나오지 않는 세상이 된다(결함 주입).
exports.seeding = () => {
  Error.stackTraceLimit = 6;
  const orig = Math.random;
  window.__seed = s => {
    let a = s >>> 0;
    Math.random = () => {
      const st = new Error().stack;
      if (st.includes('generateUUID') || st.includes('audio.js')) return orig();
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      const v = ((t ^ t >>> 14) >>> 0) / 4294967296;
      return window.__drought && st.includes('spawnItems') ? .5 + v * .5 : v;
    };
  };
};

// 페이지 안에서 실행되는 함수. 시드를 고정하고 자동주행을 켠 새 판을 시작한다.
exports.begin = ([seed, weather]) => {
  __seed(seed); if (__K.seed) __K.seed(seed);   // the game's own seeded stream (js/rng.js); __seed still fixes the rest (Math.random)
  __K._xr = []; __K._ev = null; __K._bEnd = undefined;   // 지난 판의 걸음 기록과 횟수 세기를 비운다
  __K.start(); __K.setAuto(true); __K.set({ weather: weather || 'clear' });
};
