# 계획 1: 임무 기반과 사람 안전 규칙

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사람과 동물이 절대 점수가 되거나 날아가지 않게 하고, 같은 시드면 같은 교통이 나오는 임무 하나(1-1 노트북 배달)를 메달, 다시 도전, 결과 화면, 저장, 고스트까지 끝에서 끝으로 돌아가게 만듭니다.

**Architecture:** 판정과 규칙처럼 three.js가 필요 없는 부분은 작은 순수 모듈(`js/rules.js`, `js/rng.js`, `js/mission.js`, `js/save.js`, `js/missions.js`)로 떼어 Node 내장 테스트로 검사합니다. `js/main.js`는 이 모듈을 불러 쓰기만 합니다. 게임 안 동작은 기존 측정 도구(`docs/autodrive/tools/kick.js`, 창 없는 크로미움)와 개발용 통로 `window.__K`로 검사합니다.

**Tech Stack:** three.js 0.170 (importmap, 빌드 없음), ES 모듈, Node 내장 테스트(`node --test`), Playwright(이미 설치된 크로미움).

**Spec:** `docs/superpowers/specs/2026-12-17-free-release-design.md`

**전체 계획 순서 (이 문서는 1번):**
1. 임무 기반과 사람 안전 규칙 ← 이 문서
2. 판교의 하늘 (프리셋, 실제 해·달, SRTM 지평선, 구름 두 층)
3. 판교역 구역 임무 (1-2~1-6, 9시 셔틀 보스, 벨, 황금 컵, 경사대 점프 보너스)
4. 탄천 구역 (지도 추출, 강변 모습, T1~T5, 선택 보스)
5. 휴대폰 성능과 공개 준비 (이름 허용 목록, 상호명 검사, itch.io zip, 공유 영상)

## Global Constraints

- three.js 0.170, importmap, 빌드 단계 없음. 새 모듈은 `js/` 아래 ES 모듈입니다. 순수 모듈은 `three`를 불러오지 않습니다(Node에서 테스트하기 위해).
- 의존성 추가 금지. 저장소 맨 위 `package.json`은 테스트 스크립트만 둡니다(`dependencies` 없음).
- 지도 데이터 표기 "지도 데이터 © OpenStreetMap contributors (ODbL)"를 첫 화면에 유지합니다.
- 게임 안 글자에 실제 상호명을 쓰지 않습니다. 모든 새 글자는 `L()`(js/i18n.js)과 `data-en`을 거쳐 한국어·영어로 나옵니다.
- 사람 취급 종류: `ped`, `walker`, `waiting`, `pwalk`, `bike`(운전자가 보이는 배달 오토바이), `gorani`, `dog`, 그리고 앞으로 생길 자전거 타는 사람. 날려 보내도 되는 종류: `car`, `taxi`, `bus`, `oncoming`, `cone`, `fence`, `jersey`, `kiosk`, `planter`, `robot`.
- 메달은 시간만으로 정합니다. 시간 보정: PERFECT 건네기 -0.5초, 넘어짐 +3초.
- 건네기 판정: PERFECT 0.25m 이내, GOOD 0.6m, SLOPPY 1.0m, 그 밖은 MISS.
- 임무 중 배터리 방전 끄기, 걷기(↓)와 로비(E) 끄기. 클래식은 지금 그대로.
- 다시 도전 1초 안.
- 서버로 아무것도 보내지 않습니다. 저장은 localStorage만 씁니다.
- 커밋은 `git -c user.name=4219okm -c user.email=4219okm@users.noreply.github.com commit`과 저장소의 정해진 꼬리말을 씁니다. 게임 파일을 바꾼 커밋 뒤에는 푸시하고 게임 아티팩트를 갱신합니다.

## Review Focus

1. **부스트 중 사람에게 부딪힘**: 날아가지 않고, 점수와 콤보가 오르지 않으며, 라이더가 넘어집니다 → 태스크 2의 `boostIntoWalker` 테스트.
2. **화면 효과가 난수를 먹음**: 화면 효과(파티클, 카메라 흔들림)가 많이 돌아도 교통이 달라지지 않습니다 → 태스크 3의 `fxDoesNotShiftTraffic` 테스트.
3. **localStorage가 막힌 브라우저(사생활 보호 모드)**: 게임은 그대로 돌고 저장만 안 됩니다 → 태스크 5의 `saveSurvivesThrowingStorage` 테스트.
4. **임무 중 연속 넘어짐**: 시작점보다 앞으로 되돌아가지 않고, 시간이 넘어질 때마다 3초씩 늘어납니다 → 태스크 6의 `fallTwiceNearStart` 테스트.
5. **결과 화면에서 키를 연타**: '다시'를 여러 번 눌러도 주행이 하나만 시작됩니다 → 태스크 7의 `retryMashStartsOneRun` 테스트.

---

### Task 1: 테스트 뼈대

**Files:**
- Create: `package.json`
- Create: `tests/unit/smoke.test.mjs`
- Create: `tests/e2e/lib.cjs`
- Create: `tests/e2e/smoke.e2e.cjs`

**Interfaces:**
- Produces: `npm test`는 `node --test tests/unit/`를 돌립니다. `npm run e2e`는 `node --test tests/e2e/`를 돌립니다.
- Produces: `tests/e2e/lib.cjs`는 `withGame(fn, {viewport})`를 내보냅니다. 이 함수는 `docs/autodrive/tools/kick.js`의 `launch`, `open`, `seeding`으로 게임을 `#dev`로 열고 `fn(page)`를 부른 뒤 브라우저를 닫습니다.

- [ ] **Step 1: `package.json` 만들기**: `{"name":"kickrani","private":true,"type":"commonjs","scripts":{"test":"node --test tests/unit/","e2e":"node --test --test-concurrency=1 tests/e2e/"}}`
- [ ] **Step 2: 스모크 테스트 쓰기**
  - `tests/unit/smoke.test.mjs`: `1+1===2`를 확인합니다.
  - `tests/e2e/smoke.e2e.cjs`: `withGame`으로 열어 `__K.st.mode === 'title'`인지 확인합니다.
- [ ] **Step 3: 실행**: `npm test && npm run e2e`. 기대: 둘 다 통과(e2e는 첫 로딩에 수십 초 걸릴 수 있음).
- [ ] **Step 4: 커밋**: `git add package.json tests && git commit -m "테스트 뼈대"`

### Task 2: 사람 안전 규칙

**Files:**
- Create: `js/rules.js`
- Create: `tests/unit/rules.test.mjs`
- Create: `tests/e2e/safety.e2e.cjs`
- Modify: `js/main.js` (DIM 충돌·니어미스 부분 1170~1190행 근처, 시설물 충돌 1094행, `autoDrive`의 `safe` 판정 554·601행, `REASON` 표)

**Interfaces:**
- Produces: `js/rules.js`
  - `export const PERSON: Set<string>`
  - `export const isPerson = (t: string) => boolean`
  - `export const launchable = (t: string) => boolean`. 사람이 아니고 DIM에 있으면 참입니다.
  - `export const nearMissCounts = (t: string) => boolean`. 사람이 아니면 참입니다.
- Produces: `window.__K.hitLog`. 개발 모드에서만 생기는 배열로, 부딪힐 때마다 `{t, launched: boolean, fell: boolean}`를 쌓습니다.

- [ ] **Step 1: 단위 테스트 쓰기 (`rules.test.mjs`)**
  - `PERSON`의 각 종류에 대해 `launchable(t)===false`이고 `nearMissCounts(t)===false`입니다.
  - `['car','taxi','bus','oncoming','cone','fence','jersey','kiosk','planter','robot']`은 모두 `launchable===true`이고 `nearMissCounts===true`입니다.
- [ ] **Step 2: 실행해서 실패 확인**: `npm test`. 기대: `Cannot find module '../../js/rules.js'`
- [ ] **Step 3: `js/rules.js` 구현**
- [ ] **Step 4: 실행해서 통과 확인**: `npm test`
- [ ] **Step 5: e2e 테스트 쓰기 (`safety.e2e.cjs`)**: 각 경우 `__K.start()` 뒤 라이더 바로 앞(z=-3, x=P.x)에 대상을 놓습니다. 사람은 `__K.walker(...)`, 차는 `spawnTraffic`을 개발 통로에 추가해서 씁니다. 그 뒤 `__K.set({boost:3})`, `__K.sim(1)`을 돌립니다.
  - `boostIntoWalker`
    - `hitLog[0]`이 `{t:'walker', launched:false, fell:true}`입니다.
    - 콤보와 점수 증가분이 0입니다.
    - 대상의 y가 0.5 미만입니다.
  - `boostIntoCar`: `hitLog[0].launched===true`이고, `mode==='play'`가 유지됩니다(부스트 돌파 유지).
  - `skimWalker`: 부스트 없이 보행자 옆 0.5m를 지나도 `combo`가 오르지 않습니다.
  - `skimCar`: 차 옆 0.5m를 지나면 `combo`가 1 오릅니다.
- [ ] **Step 6: 실행해서 실패 확인**: `npm run e2e -- --test-name-pattern=boost`
- [ ] **Step 7: `main.js` 고치기**
  - 부스트나 헬멧 상태의 충돌 분기는 `launchable(o.t)`일 때만 `o.dead`와 날림을 적용합니다.
  - 사람에게 부딪히면 `crash(o.why || o.t, o)`를 부릅니다(클래식에서는 끝, 임무에서는 태스크 6의 넘어짐). 상대는 라이더 반대쪽으로 1m 옮기고, `o.passed=1`로 둡니다.
  - 니어미스 분기는 `nearMissCounts(o.t)`일 때만 콤보를 줍니다.
  - `autoDrive`에서 `cls = t < safe ? 1 : ...`의 `safe`는 `launchable(o.t)`인 물체에만 적용합니다.
  - 도움말 글("부스트 중엔 장애물을 부수고 지나가요")에 "사람은 예외"를 더합니다(한국어와 `data-en`).
- [ ] **Step 8: 실행해서 통과 확인**: `npm test && npm run e2e`
- [ ] **Step 9: 회귀 확인**
  - 자동주행 40판 회귀(`docs/autodrive/tools/par.sh`)를 돌립니다. 완주율이 지금 기준(`docs/autodrive/data.json`의 최근 값)에서 5%p 넘게 떨어지지 않아야 합니다.
  - 떨어지면 원인을 적고, 사람 회피 비용을 조정합니다.
- [ ] **Step 10: 커밋, 푸시, 게임 아티팩트 갱신**

### Task 3: 시드 난수와 고정 스텝

**Files:**
- Create: `js/rng.js`
- Create: `tests/unit/rng.test.mjs`
- Create: `tests/e2e/determinism.e2e.cjs`
- Modify: `js/main.js`, `js/city.js`, `js/course.js`, `js/actors.js`, `js/people.js`, `js/hero.js`, `js/lobby.js` (`Math.random` 호출을 분류해 바꿈)

**Interfaces:**
- Produces: `js/rng.js`
  - `export function makeRng(seed: number): () => number`. mulberry32 방식이고, 결과는 [0,1) 범위입니다.
  - `export const sim = { rand(): number, seed(n: number): void }`. 게임 논리 전용 스트림입니다. 처음 상태는 `seed(Date.now())`입니다.
  - `export const hashSeed = (...parts: number[]) => number`. 32비트 정수를 돌려줍니다.
- Produces: `main.js`의 `rnd`, `pick`은 `sim.rand()`를 씁니다. 화면 효과용으로 `fxRnd(a,b)`를 새로 두고 `Math.random`을 씁니다.
- Produces: `window.__K.spawnLog`. 개발 모드 전용 배열로, `addDyn` 때마다 `[t, Math.round(x*10), Math.round(dist)]`를 쌓습니다.

**분류 규칙:**
- `step()`, `seedWorld()`, `fillScenery()`, `spawn*()`, `place()` 경로와 그 아래에서 부르는 city/course/actors/people 함수는 `sim.rand`를 씁니다.
- `burst()`, `updateParticles`, `updateLook`, `updatePlayerVisual`, `updateCamera`, `drawHud`, `audio.js`, `tex.js`(시작 때 한 번만 도는 텍스처 생성)는 `Math.random`으로 둡니다.
- 판단이 어려우면 `sim.rand`로 둡니다. 그래도 화면 효과가 난수를 먹는 경우는 아래 테스트가 잡아냅니다.

- [ ] **Step 1: 단위 테스트 쓰기 (`rng.test.mjs`)**
  - `makeRng(7)`을 두 번 만들면 1000개가 같습니다.
  - 모든 값이 0 이상 1 미만입니다.
  - `hashSeed(1,2) !== hashSeed(2,1)`입니다.
  - `sim.seed(5)` 뒤 값 3개가 `makeRng(5)` 3개와 같습니다.
- [ ] **Step 2: 실패 확인, `js/rng.js` 구현, 통과 확인**: `npm test`
- [ ] **Step 3: e2e 테스트 쓰기 (`determinism.e2e.cjs`)**: 시나리오 하나는 `__K.seed(1234)` → `__K.start()` → `__K.sim(60, 1/60)` → `spawnLog` 복사입니다.
  - `sameSeedSameTraffic`: 같은 시나리오를 두 번 돌리면 `spawnLog`가 같습니다.
  - `fxDoesNotShiftTraffic`: 두 번째 실행에서 `sim` 전에 개발 통로로 `burst` 200번과 `updateParticles` 100번을 부릅니다. 그래도 `spawnLog`가 같습니다.
  - `frameRateIndependent`: 실제 루프를 30fps와 144fps 흉내(아래 Step 5의 `__K.loopStep(ms)`)로 각각 60초 돌립니다. 두 `spawnLog`의 처음 1500m 구간이 같습니다.
- [ ] **Step 4: 실패 확인**: `npm run e2e -- --test-name-pattern=Seed`
- [ ] **Step 5: 구현**
  - 분류 규칙대로 `Math.random`을 바꿉니다.
  - `__K.seed(n)`(→ `sim.seed`)와 `spawnLog`를 추가합니다.
  - `loop()`의 시뮬레이션을 고정 스텝 누산기로 바꿉니다. `const FIXED = 1/60`이고, 남은 시간은 다음 프레임으로 넘기며, 한 프레임에 최대 8스텝입니다. 슬로모션(`slow`)은 누산기에 넣는 시간을 0.45배로 합니다.
  - `__K.loopStep(ms)`는 그리기 없이 누산기 경로만 한 번 돌립니다.
  - 기존 측정 도구의 호출 위치 필터(`kick.js`의 `seeding`)는 그대로 둡니다. 이제 필요 없지만 옛 측정과 비교하려고 남깁니다.
- [ ] **Step 6: 통과 확인**: `npm test && npm run e2e`
- [ ] **Step 7: 회귀 확인**: 자동주행 40판 회귀를 돌립니다. 기준은 태스크 2와 같습니다.
- [ ] **Step 8: 커밋, 푸시, 게임 아티팩트 갱신**

### Task 4: 임무 판정 핵심과 임무 정의

**Files:**
- Create: `js/mission.js`
- Create: `js/missions.js`
- Create: `tests/unit/mission.test.mjs`

**Interfaces:**
- Produces: `js/mission.js` (순수)
  - `export const GRADE = { PERFECT: .25, GOOD: .6, SLOPPY: 1.0 }`
  - `export function judge(dx: number): 'PERFECT'|'GOOD'|'SLOPPY'|'MISS'`. `|dx|` 기준이고, 경계값은 포함합니다(0.25는 PERFECT).
  - `export function createRun(def): Run`. `Run`은 `{ def, t: 0, bonus: 0, penalty: 0, state: 'run', grades: {PERFECT:0,GOOD:0,SLOPPY:0,MISS:0}, chain: 0, bestChain: 0, falls: 0, clock: def.clock ? def.clock.start : null, next: 0 }`입니다.
  - `export function tick(run, dt): void`. `t`가 늘어납니다. 시계가 있으면 줄고, 0 이하가 되면 `state='fail'`입니다.
  - `export function handoff(run, grade): void`
    - 등급을 셉니다.
    - PERFECT면 `bonus += .5`, `chain++`입니다.
    - GOOD이면 `chain++`입니다.
    - SLOPPY나 MISS면 `chain=0`입니다.
    - 시계가 있으면 PERFECT에 `clock.perfect`, GOOD에 `clock.good`를 더합니다.
    - MISS가 아니면 `next++`입니다.
  - `export function fall(run): void`. `penalty += 3`, `falls++`, `chain=0`입니다.
  - `export const score = run => Math.max(0, run.t - run.bonus + run.penalty)`
  - `export function medalFor(time, medals): 'dev'|'gold'|'silver'|'bronze'|null`. `time <= medals.dev`면 dev이고, 이하 같은 방식입니다.
  - `export function finish(run): { time, medal, grades, bestChain, falls }`. `state='done'`이 됩니다.
- Produces: `js/missions.js`
  - `export const MISSIONS: MissionDef[]`
  - `export const byId = id => MissionDef`
  - `MissionDef`의 모양: `{ id, zone: 'pangyo'|'tancheon', name: {ko, en}, brief: {ko, en}, d0, d1, seed, tod: number /* 0~1, dayState의 t */, weather: 'clear'|'rain', traffic: number /* 1 = 기본 */, handoffs: number[] /* 말뚝 거리 d */, clock: null|{start, perfect, good}, medals: {dev, gold, silver, bronze} }`
  - 이 계획에서는 `1-1`만 넣습니다. 거리 값은 태스크 6에서 실제 코스를 보고 정합니다. 메달 값은 태스크 8에서 봇 기록으로 정합니다. 그 전까지는 `{dev: 50, gold: 55, silver: 65, bronze: 80}`을 임시 값으로 둡니다.

- [ ] **Step 1: 단위 테스트 쓰기 (`mission.test.mjs`)**
  - `judge`: 0.25는 PERFECT, 0.2501은 GOOD, 0.6은 GOOD, 1.0은 SLOPPY, 1.01은 MISS, -0.1은 PERFECT입니다.
  - `perfectSubtractsHalfSecond`: t=40에서 PERFECT 2번이면 `score === 39`입니다.
  - `fallAddsThree`: t=40에서 넘어짐 1번이면 `score === 43`입니다.
  - `missResetsChain`: PERFECT, GOOD, MISS 순서면 `chain === 0`이고 `bestChain === 2`입니다.
  - `clockFails`: `clock: {start: 30, perfect: 5, good: 3}`에서 `tick(30.01)`이면 `state === 'fail'`입니다.
  - `clockAdds`: 같은 시계에서 PERFECT 뒤 `tick(30.01)`이면 아직 `'run'`입니다.
  - `medalFor`: `(49, m)`은 dev, `(55, m)`은 gold, `(81, m)`은 null입니다.
  - `missionDefsValid`: 모든 `MISSIONS`에서 `d0 < handoffs[i] < d1`이고, `handoffs`가 오름차순이며, 메달이 `dev < gold < silver < bronze`이고, 이름에 ko와 en이 모두 있습니다.
- [ ] **Step 2: 실패 확인 → 구현 → 통과 확인**: `npm test`
- [ ] **Step 3: 커밋** (게임 동작은 아직 바뀌지 않으므로 아티팩트 갱신은 없습니다)

### Task 5: 저장

**Files:**
- Create: `js/save.js`
- Create: `tests/unit/save.test.mjs`

**Interfaces:**
- Produces: `js/save.js` (순수. 저장소 객체를 주입받습니다. 기본값은 `globalThis.localStorage`)
  - `export function makeSave(store = globalThis.localStorage)`가 다음을 돌려줍니다.
  - `get(id): {best: number|null, medal: string|null}`
  - `record(id, time, medal): {newBest: boolean}`. 더 빠를 때만 바꿉니다. 메달은 더 높은 것만 남깁니다.
  - `ghost(id): number[]|null`
  - `setGhost(id, samples: number[]): void`
  - 저장 키: `kickrani-save1`(메달과 기록을 담은 JSON 하나), `kickrani-ghost1-<id>`(고스트)
  - 저장소에서 예외가 나거나 JSON이 깨져 있으면 조용히 빈 상태로 돌아갑니다.

- [ ] **Step 1: 단위 테스트 쓰기 (`save.test.mjs`)**: 가짜 저장소로 Map 기반 `{getItem, setItem}`을 씁니다.
  - `recordKeepsBest`: 60을 기록하고 70을 기록해도 `best === 60`입니다.
  - `medalNeverDowngrades`: gold 뒤 silver를 기록해도 gold가 남습니다.
  - `saveSurvivesThrowingStorage`: `getItem`과 `setItem`이 모두 예외를 던져도 `get('1-1')`이 `{best: null, medal: null}`이고, `record`가 예외 없이 `{newBest: true}`를 돌려줍니다.
  - `corruptJson`: `kickrani-save1`에 `'{'`가 들어 있어도 빈 상태로 돌아갑니다.
- [ ] **Step 2: 실패 확인 → 구현 → 통과 확인 → 커밋**

### Task 6: 임무 주행 (판교역 1-1 노트북 배달)

**Files:**
- Create: `js/handoff.js` (링, 손님, 말뚝의 3D 물체. `three`를 씁니다)
- Create: `tests/e2e/mission.e2e.cjs`
- Modify: `js/main.js` (임무 모드, 넘어짐 다시 시작, 시간대 고정, 배터리·걷기·로비 끄기)
- Modify: `js/missions.js` (1-1의 `d0`, `d1`, `handoffs` 실제 값)

**Interfaces:**
- Consumes: 태스크 2의 `rules.js`, 태스크 3의 `sim`과 `hashSeed`, 태스크 4의 `mission.js`와 `byId`
- Produces: `js/handoff.js`
  - `export function makePost(side: 1|-1): THREE.Group`. 연석 말뚝과 손님입니다. 손님은 `ACT.person(..., 'idle')`이고 `userData.cols` 충돌체가 아닙니다.
  - `export function makeRing(): THREE.Group`. 지름 1.6m의 고리와 높이 6m의 빛기둥이고, `userData.pulse(t)`가 있습니다.
- Produces: `main.js`
  - `mode`에 `'mission'`을 추가하지 않습니다. 대신 `let run = null`을 두고, `run`이 있으면 임무 중으로 봅니다.
  - `startMission(id: string): void`
    - `sim.seed(def.seed)`를 부릅니다.
    - `__K.set({dist})`와 같은 경로로 `dist = def.d0`로 보내고, `seedWorld`를 부릅니다.
    - `window.__tod = def.tod`로 시간대를 고정합니다. 계획 2에서 하늘 프리셋으로 바뀝니다.
    - 날씨를 고정하고, `run = createRun(def)`를 만들고, `start()`의 나머지 초기화를 합니다.
  - `retryMission(): void`. 같은 `id`로 `startMission`을 부릅니다. 이미 시작 중이면 무시합니다(연타 방지 플래그).
  - 건네기: 다음 말뚝 거리 `def.handoffs[run.next]`가 `dist + 400` 안에 들어오면 링과 말뚝을 놓습니다.
    - 링 중심 x는 오른쪽 연석 차로 가장자리 `CO.px(d) + CO.phw(d) - 0.8`입니다.
    - 링 z가 0을 지나는 순간 `judge(P.x - ringX)`로 판정합니다.
    - PERFECT는 기존 `slow`(0.25초), `camPunch`, `A.SFX.near()`, `pop('PERFECT!')`를 씁니다.
    - MISS면 손님이 `handoffs[run.next] += 300`으로 앞 말뚝으로 옮깁니다. 이 값은 시드와 상관없는 고정 값입니다.
  - 끝: 모든 건네기를 마치고 `dist >= def.d1`이면 `finish(run)` 뒤 태스크 7의 결과 화면을 엽니다.
  - 넘어짐: `crash()`는 `run`이 있으면 끝내지 않습니다.
    - `fall(run)`을 부르고, 150ms 페이드합니다.
    - `dist = Math.max(def.d0, dist - 60)`으로 되돌리고, `sim.seed(hashSeed(def.seed, Math.floor((dist - def.d0) / 100)))`로 다시 시드합니다.
    - `seedWorld()`를 부르고, 무적 1.5초를 줍니다.
  - 임무 중에는 배터리가 줄지 않고, `setWalk(true)`와 `enterLobby()`는 무시됩니다.
  - 개발 통로: `__K.startMission`, `__K.run`(getter), `__K.retryMission`, `__K.starts`(getter, `startMission`이 실제로 주행을 시작한 횟수)

- [ ] **Step 1: 1-1 길 구간 정하기**
  - 판교역로 구간에서 차로가 곧고 연석 차로가 있는 약 1.8km를 고릅니다(`CO.ZONES`, `CO.SEGS`의 `kind==='curb'` 참고).
  - 말뚝 3개는 서로 400m 이상 떨어뜨립니다.
  - 값을 `missions.js`에 넣습니다.
- [ ] **Step 2: e2e 테스트 쓰기 (`mission.e2e.cjs`)**
  - `missionRunsToEnd`: `__K.setAuto(true)` → `__K.startMission('1-1')` → `__K.sim(150)` 뒤 `run.state === 'done'`이고, 등급 합계가 3 이상입니다.
  - `missionDeterministic`: 같은 임무를 두 번 돌리면 첫 60초의 `spawnLog`가 같습니다.
  - `noBatteryDrainInMission`: 120초 뒤에도 `batt === 100`입니다.
  - `fallRestarts`: 임무 중 `__K.crash('car')`를 부르면 `mode === 'play'`가 유지되고, `run.falls === 1`이며, `dist`가 약 60m 줄어듭니다.
  - `fallTwiceNearStart`: `d0 + 20`에서 두 번 넘어지면 `dist === d0`이고 `penalty === 6`입니다.
  - `retryUnderOneSecond`: `retryMission()` 호출부터 `mode === 'play'`까지의 `performance.now()` 차이가 1000ms 미만입니다. 창 없는 소프트웨어 렌더링 기준이며, 그리기 없이 잽니다.
  - `classicUnchanged`: `__K.start()`(클래식)에서 `__K.crash('car')`를 부르면 `mode === 'over'`입니다.
- [ ] **Step 3: 실패 확인**: `npm run e2e -- --test-name-pattern=mission`
- [ ] **Step 4: `js/handoff.js`와 `main.js` 구현**
- [ ] **Step 5: 통과 확인**: `npm test && npm run e2e`
- [ ] **Step 6: 화면 확인**: 링이 3초 전부터 보이는지와 PERFECT 순간을 1280×720 장면으로 찍어 직접 봅니다. 휴대폰 흉내(iPhone 프로필)로도 찍습니다.
- [ ] **Step 7: 커밋, 푸시, 게임 아티팩트 갱신**

### Task 7: 첫 화면, 임무 목록, 결과 화면

**Files:**
- Modify: `index.html` (`#start`에 '임무' 버튼과 `#missions` 목록, `#result` 패널)
- Modify: `js/main.js` (화면 연결과 키 처리)
- Create: `tests/e2e/screens.e2e.cjs`

**Interfaces:**
- Consumes: 태스크 4의 `MISSIONS`와 `medalFor`, 태스크 5의 `makeSave`, 태스크 6의 `startMission`과 `retryMission`
- Produces: DOM id
  - `#missionsBtn`: 첫 화면의 "임무" 버튼. 기존 `#go`는 "클래식"이 됩니다.
  - `#missions`: 구역별 목록. 각 줄에 이름, 최고 기록, 메달 아이콘이 있습니다.
  - `#result`: `#rTime`, `#rMedal`, `#rNext`('금메달까지 2.3초'), `#rGrades`, `#rAgain`, `#rNextMission`, `#rList`
- 결과 화면 키
  - Enter나 R: 다시
  - N: 다음 임무
  - Esc: 목록
  - 휴대폰은 버튼만 씁니다.

- [ ] **Step 1: e2e 테스트 쓰기 (`screens.e2e.cjs`)**
  - `listShowsMission`: 첫 화면에서 `#missionsBtn`을 누르면 `#missions`에 '노트북 배달'이 보입니다. `?lang=en`이면 영어 이름이 보입니다.
  - `resultAfterFinish`: 자동주행으로 1-1을 끝내면 `#result`가 보이고, `#rTime`이 `/^\d+\.\d s$|^\d+\.\d초$/` 모양입니다.
  - `retryMashStartsOneRun`: 결과 화면에서 `R`을 5번 연타하면 `startMission` 호출 횟수(`__K.starts`)가 1 늘어납니다.
  - `bestPersists`: 끝낸 뒤 새로고침하면 목록에 최고 기록이 보입니다.
- [ ] **Step 2: 실패 확인 → 구현 → 통과 확인**
- [ ] **Step 3: 화면 확인**: 1280×720과 휴대폰 흉내에서 목록과 결과 화면을 찍어 겹침과 넘침이 없는지 봅니다. 기존 첫 화면의 ODbL 표기가 남아 있는지도 봅니다.
- [ ] **Step 4: 커밋, 푸시, 게임 아티팩트 갱신**

### Task 8: 고스트와 메달 기준 시간

**Files:**
- Create: `js/ghost.js`
- Create: `tests/unit/ghost.test.mjs`
- Create: `tools/medals.cjs` (봇으로 임무를 여러 번 달려 메달 값을 제안하는 도구)
- Modify: `js/main.js`, `js/missions.js` (1-1 메달 값)

**Interfaces:**
- Produces: `js/ghost.js`
  - 순수 함수: `export function packSamples(samples: {t, d, x, y}[]): number[]`. 0.1초 간격이고, d와 x와 y는 10배 한 뒤 정수로 저장합니다.
  - 순수 함수: `export function sampleAt(packed: number[], t: number): {d, x, y}|null`. 선형 보간입니다.
  - three 의존: `export function makeGhost(riderModel): THREE.Object3D`. 반투명(투명도 0.35) 복제본입니다.
- Produces: 임무 중 0.1초마다 기록하고, 최고 기록을 세우면 `save.setGhost`를 부릅니다. 다음 주행에서 `sampleAt(T)`로 고스트를 놓습니다.
- Produces: `tools/medals.cjs <id> [runs=10]`. 봇 주행 시간의 중앙값 `b`로 `{dev: b*0.97, gold: b*1.05, silver: b*1.2, bronze: b*1.4}`를 소수 첫째 자리까지 반올림해 출력합니다. 봇이 PERFECT를 못 받으면 그 만큼 느리게 나오므로, 개발자 메달은 사람이 넘을 수 있는 값입니다.

- [ ] **Step 1: 단위 테스트 쓰기 (`ghost.test.mjs`)**
  - `roundTrip`: 0~10초를 0.1초 간격으로 기록하면 `sampleAt(5.05)`의 d가 앞뒤 값의 중간과 0.1 이내로 같습니다.
  - `pastEnd`: 기록 길이보다 큰 t는 null입니다.
  - `sizeLimit`: 120초 기록을 `JSON.stringify` 하면 32KB 미만입니다.
- [ ] **Step 2: 실패 확인 → 구현 → 통과 확인**
- [ ] **Step 3: e2e 확인 추가 (`mission.e2e.cjs`)**: `ghostAppearsOnSecondRun`. 1-1을 두 번 끝내면 두 번째 주행 시작 2초 뒤 고스트 물체가 `visible`이고, 그 z가 라이더 근처(±40m)입니다.
- [ ] **Step 4: 메달 값 정하기**: `node tools/medals.cjs 1-1 10`을 돌려 나온 값을 `missions.js`에 넣고, `npm test`(`missionDefsValid`)로 확인합니다.
- [ ] **Step 5: 전체 확인**
  - `npm test && npm run e2e`
  - 자동주행 40판 회귀
  - 30분 연속 주행 메모리 검사(`docs/autodrive/tools/mem.js`)로 메모리가 원래대로 돌아오는지 봅니다.
- [ ] **Step 6: 커밋, 푸시, 게임 아티팩트 갱신**
