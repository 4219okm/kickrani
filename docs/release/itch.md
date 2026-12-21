# itch.io 올리기 (무료 공개판)

업로드는 계정이 필요해서 직접 하셔야 합니다. 파일과 문구는 여기 준비되어 있습니다.

## 1. 업로드 파일 만들기

```bash
bash tools/release/itch.sh     # -> dist/kickrani-web.zip
```

## 2. 새 프로젝트 설정 (itch.io → Dashboard → Create new project)

| 항목 | 값 |
|---|---|
| Title | 킥라니 (Kickrani) |
| Kind of project | HTML |
| Pricing | No payments 또는 Donate (원하는 만큼 후원) |
| Uploads | `kickrani-web.zip` 올리고 "This file will be played in the browser" 체크 |
| Viewport | 1280 × 720, "Fullscreen button" 켬, "Mobile friendly" 켬 |
| Genre | Racing |
| Tags | 3d, arcade, browser, korea, scooter, delivery, singleplayer, free |
| Comments | 켬 (의견 받는 곳) |
| Visibility | 처음에는 Draft로 열어 보고, 확인되면 Public |

## 3. 페이지 문구

**짧은 소개 (Short description)**
> 실제 판교 거리에서 공유 킥보드를 타고 달리며 하는 심부름 배달 게임 · Kick-scooter errands on the real streets of Pangyo, Korea

**본문 (한국어)**

킥라니는 실제 판교 지도로 만든 길 위에서 공유 킥보드를 타고 심부름을 하는 3D 게임입니다.

- 달리면서 손님에게 노트북과 커피를 건네세요. 링 한가운데로 지나가면 PERFECT입니다.
- 임무는 45~120초입니다. 시간으로 메달(동·은·금·개발자)을 받습니다.
- 판교역 구역 7개 임무, 탄천 산책로 5개 임무가 있습니다.
- 사람과 동물은 점수가 되지 않습니다. 부딪히면 내가 넘어집니다. 벨을 울리면 비켜 줍니다.
- 휴대폰과 PC 브라우저에서 설치 없이 바로 할 수 있습니다.

조작: ← → 조향, Space 점프, Shift 부스트, Q 벨 · 휴대폰은 좌우로 밀기, 탭 점프, 버튼

지도 데이터 © OpenStreetMap contributors (ODbL)

**Body (English)**

Kickrani is a 3D errand game on a shared kick scooter, on streets built from the real map of Pangyo, Korea.

- Hand laptops and coffee to customers without stopping. Ride through the middle of the ring for a PERFECT.
- Missions take 45 to 120 seconds; your time earns Bronze, Silver, Gold or the Developer medal.
- 7 missions around Pangyo Station, 5 along the Tancheon trail.
- People and animals are never points: hit one and you fall. Ring the bell and they step aside.
- Plays in the browser on phones and PCs, nothing to install.

Controls: ← → steer, Space jump, Shift boost, Q bell · on a phone: swipe, tap to jump, buttons

Map data © OpenStreetMap contributors (ODbL)

## 4. 스크린샷과 영상

- 표지(630 × 500 권장)와 스크린샷: `assets/img/og.jpg`, 게임 화면 촬영본
- 홍보 영상: `node tools/release/clip.cjs <out.mp4> <임무 id> [초] [건너뛸 초]` (예: `1-2 20 6`, `T1 20 8`)

## 5. 올린 뒤

페이지 주소를 알려 주시면 결과 화면의 "의견 남기기" 링크를 그 주소로 연결합니다 (`js/share.js`의 `FEEDBACK_URL`).

## 6. 반응 보는 법 (공개 뒤 한 달)

게임은 아무것도 서버로 보내지 않으므로, 숫자는 itch.io의 Analytics(조회, 플레이, 후원)와 댓글, GitHub 저장소의 방문 수(Insights → Traffic)로 봅니다.
