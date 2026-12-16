# 킥보드 모델 만들기

라이더가 타는 공유 킥보드는 3D 생성 도구 **Tripo**로 만든 모델이다. 내보낸 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다.
길 위의 다른 탈것(차, 버스, 배달 오토바이)은 지금도 코드로 만든다(`js/actors.js`).

게임이 읽는 결과물은 네 파일이다.

| 파일 | 내용 |
|---|---|
| `assets/bin/scooter.glb.txt` | 메시 하나(삼각형 1만 개)와 치수. GLB를 base64 글자로 담은 것 |
| `assets/tex/scooter_diff.jpg` | 색 (1024px) |
| `assets/tex/scooter_nor.jpg` | 노멀 (1024px) |
| `assets/tex/scooter_rough.jpg` | 거칠기 (512px) |

이 파일들이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 킥보드를 대신 쓴다.

## 만드는 순서

1. **생성** — Tripo에서 글로 모델을 만든다(HD, 텍스처·PBR 켬). 사람 없이 킥보드만, 똑바로 선 모습으로.
2. **내보내기** — GLB로 받는다. 원본 GLB는 저장소에 넣지 않는다. Tripo 보관함에 남아 있다.
3. **변환** — 아래 명령으로 게임 형식으로 바꾼다.

```bash
cd tools/props && npm install
TURN=90 HEIGHT=1.25 KIND=scooter WHEELS="-0.475,0.155,0.155;0.46,0.155,0.155" \
  node build.mjs <내보낸 모델.glb> out scooter 10000
cp out/scooter.glb.txt ../../assets/bin/ && cp out/scooter_*.jpg ../../assets/tex/
```

- `TURN` — 모델 앞이 -z를 보도록 세로축으로 돌리는 각(도). 지금 모델은 앞이 +x라서 90.
- `HEIGHT` — 모델 전체 높이(m). 핸들 높이가 약 1.2m가 되도록 1.25.
- `WHEELS` — 바퀴 축의 대략적인 자리 `z,y,반지름`을 `;`로 잇는다(돌리고 키운 뒤 기준). 도구가 타이어 윤곽에 원을 맞춰 정확한 축과 반지름을 찾는다.
- 마지막 숫자 — 남길 삼각형 수.

### 지금 모델을 만든 글

```
A modern shared electric kick scooter, the dockless rental kind seen on city streets, standing perfectly upright and straight on its two wheels with no rider, as one clean product model. Long flat rectangular standing deck with black anti-slip grip tape on top and a lime-green aluminium body, small solid black rubber wheels at the front and rear, a black rear fender over the rear wheel with a small red tail light, a tall straight lime-green steering stem rising from the front wheel fork and leaning slightly back towards the rider, a straight black T-shaped handlebar with black rubber grips, two small brake levers and a small rectangular display in the middle, and a round white headlight on the front of the stem. Matte lime green and black colour scheme with a few grey metal details. Realistic proportions: handlebar about 1.2 metres high, deck about 1 metre long, front wheel pointing straight ahead. Clean plain surfaces, realistic game-ready look. No rider, no kickstand, no basket, no seat, no phone holder, no logos, no text, no QR codes, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `rider, person, logo, text, letters, numbers, QR code, sticker, brand mark, license plate, basket, seat, saddle, bicycle, motorcycle, three wheels, kickstand, base, platform, pedestal, ground, shadow, bent, broken, turned front wheel, leaning`

## 변환이 하는 일

1. **세우기** — 앞이 -z를 보게 돌리고, 바닥에 세우고, 좌우·앞뒤 가운데를 원점에 맞추고, `HEIGHT`로 키운다.
2. **바퀴 찾기** — 바퀴마다 축 아래쪽 타이어 윤곽의 가장 바깥 점들에 최소제곱으로 원을 맞춰 축과 반지름을 찾는다.
3. **줄이기** — 삼각형을 1만 개로 줄인다(원본은 약 14만 5천 개). 좌표는 정수로 줄여 담는다(`KHR_mesh_quantization`).
4. **치수 재기** (`KIND=scooter`) — 모델에 광선을 쏘아 라이더의 발·손이 갈 자리와 등·화면 자리를 잰다. 등은 광선이 닿은 곳의 텍스처 색(흰색 = 전조등, 빨강 = 후미등)으로 찾는다.
5. **텍스처** — 크기를 줄여 jpg로 쓴다. 거칠기는 묶음 텍스처의 초록 채널만 뽑는다. 금속 채널은 쓰지 않는다(게임은 금속 없이 그린다).

### 바퀴는 돌지 않는다

바퀴도 몸체와 한 메시다. 생성 모델은 한 덩어리로 나와서 타이어가 맞닿은 부분(포크, 흙받이 지지대)과 붙어 있다.
바퀴만 잘라 내어 돌려 보면 잘린 자리에 틈이 생겨 바퀴가 돌 때 배경이 비쳐 보였다. 이 모델의 바퀴는 무늬 없는 검은 원이라 돌든 서 있든 똑같이 보이므로, 자르지 않고 둔다.
바퀴에 휠 캡처럼 도는 게 보이는 무늬가 있는 모델을 쓰게 되면 그때 바퀴를 따로 떼는 방법을 다시 찾아야 한다.

## 게임이 읽는 치수

`scooter` 노드의 `extras.prop`에 들어간다. 단위는 미터. 킥보드 기준 좌표로, 앞이 -z, 바닥이 y 0이다.

| 값 | 뜻 |
|---|---|
| `height`, `box` | 전체 높이와 상자 |
| `wheels` | 바퀴마다 `[축 z, 축 높이, 반지름]` |
| `deck` | 발판 `[높이, 앞 끝 z, 뒤 끝 z]`. 같은 높이로 평평한 구간 |
| `bar` | 손잡이 `[높이, z]` |
| `grip`, `gripR` | 손이 쥐는 자리의 가운데(좌우로 얼마나 밖), 손잡이 고무의 반지름 |
| `head`, `tail` | 전조등·후미등 `[높이, 가장 바깥 z, 너비, 높이]` |
| `screen` | 계기판 윗면 `[높이, z, 너비, 깊이]` |

게임(`js/actors.js`의 `modelScooter`)은 이 값으로:

- 앞발 발목은 발판 앞 끝에서 0.15m 뒤, 뒷발 발목은 뒤 끝에서 0.09m 앞(흙받이에 발뒤꿈치가 닿지 않게)에 놓는다. 발바닥 높이는 발판 높이 + 8mm.
- 손은 `bar`·`grip` 자리를 쥔다.
- 전조등·후미등 자리에 빛나는 면과 번짐을 얹고, 밤 전조등 빛(스포트라이트)도 전조등 앞에서 쏜다.
- 계기판 윗면에 빛나는 작은 화면을 얹는다.

## 글자·상표 확인

게임 어디에도 실제 상호나 로고를 쓰지 않는다. 글에서 로고·글자·QR 코드를 빼 달라고 했고, 변환 뒤 발판·손잡이·계기판·기둥·흙받이·옆면을 가까이 렌더링해서 글자나 로고처럼 보이는 것이 없음을 눈으로 확인했다.
도구는 글자를 찾아 주지 않는다. 모델을 새로 만들면 다시 확인해야 한다(지울 것이 있으면 `tools/character/build.mjs`의 `ERASE`처럼 텍스처를 칠한다).

## 한계

- 바퀴가 돌지 않는다(위 설명).
- 한 덩어리 메시라 핸들이 좌우로 꺾이지 않는다. 게임은 킥보드 전체를 기울여 방향을 튼다.
- 브레이크 레버·화면 버튼 같은 작은 부품은 삼각형을 줄이면서 뭉툭해졌다.
