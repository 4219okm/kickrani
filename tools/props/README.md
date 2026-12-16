# 탈것 모델 만들기 (킥보드·택시·버스)

라이더가 타는 공유 킥보드, 길 위의 택시와 빨간 광역버스는 3D 생성 도구 **Tripo**로 만든 모델이다. 내보낸 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다.
나머지 탈것(보통 승용차, 배달 오토바이)은 지금도 코드로 만든다(`js/actors.js`).

## 게임이 읽는 파일

| 모델 | 파일 | 삼각형 | 색·노멀 | 거칠기(·금속) | 쓰는 곳 |
|---|---|---|---|---|---|
| 킥보드 | `scooter.glb.txt`, `scooter_{diff,nor,rough}.jpg` | 1만 | 1024px | 512px (거칠기만) | 모두 |
| 택시 | `taxi.glb.txt`, `taxi_{diff,nor,orm}.jpg` | 1만 2천 | 1024px | 512px | 휴대폰 |
| 택시 (자세한 것) | `taxi_hd.glb.txt`, `taxi_hd_{diff,nor,orm}.jpg` | 4만 (몸체 3만 2천, 바퀴 2천씩) | 2048px | 1024px | 컴퓨터 |
| 버스 | `bus.glb.txt`, `bus_{diff,nor,orm}.jpg` | 1만 6천 | 1024px | 512px | 휴대폰 |
| 버스 (자세한 것) | `bus_hd.glb.txt`, `bus_hd_{diff,nor,orm}.jpg` | 4만 8천 (몸체 4만, 바퀴 2천씩) | 2048px | 1024px | 컴퓨터 |

`.glb.txt`는 `assets/bin/`에, 그림은 `assets/tex/`에 들어간다. `.glb.txt`는 GLB를 base64 글자로 담은 것이다(호스팅이 바이너리를 막아서).
`_orm.jpg`는 초록 채널에 거칠기, 파랑 채널에 금속을 담는다(빨강은 255로 비워 둔다).

- 화면을 손가락으로 쓰는 기기(휴대폰·태블릿, `pointer: coarse`)는 가벼운 택시·버스를, 그 밖의 기기(컴퓨터)는 자세한 것을 읽는다(`js/main.js`의 `VEH`).
- 파일이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 킥보드·택시·버스를 대신 쓴다.

### 왜 두 벌인가

생성된 원본은 택시 약 15만, 버스 약 14만 삼각형에 2048px 텍스처다. 휴대폰에 맞춰 1만 2천~1만 6천 개, 1024px로 줄이면 매끈해야 할 차체에
울퉁불퉁한 면과 거친 모서리가 생긴다(킥보드와 사람은 덜 티 난다). 그래서 컴퓨터에는 원본에 가까운 4만 개 남짓, 2048px 버전을 따로 둔다.

- 그리는 횟수(드로콜)는 두 벌이 같다. 실제 주행에서 한 장면(화면+그림자)에 택시 한 대가 코드로 만든 것 약 30번에서 모델 17번으로, 버스 한 대가 약 40번에서 18번으로 줄었다.
- 대신 삼각형과 텍스처 메모리가 는다. 텍스처가 쓰는 그래픽 메모리는 택시·버스 합쳐 자세한 버전 약 100MB, 가벼운 버전 약 25MB다.

## 만드는 순서

1. **생성** — Tripo에서 글로 모델을 만든다(HD, 텍스처·PBR 켬). 사람 없이 그 물건만, 똑바로 선 모습으로. 쓴 글은 아래 "만든 글"에 있다.
2. **내보내기** — GLB로 받는다. 원본 GLB는 저장소에 넣지 않는다. Tripo 보관함에 남아 있다.
3. **변환** — 아래 명령으로 게임 형식으로 바꾼다.
4. **확인** — 텍스처를 원래 크기로(2048px는 넷으로 나눠) 보고, 게임 안에서 낮과 밤에 가까이 본다(아래 "글자·상표 확인").

```bash
cd tools/props && npm install
```

### 킥보드

```bash
TURN=90 HEIGHT=1.25 KIND=scooter WHEELS="-0.475,0.155,0.155;0.46,0.155,0.155" \
  node build.mjs <내보낸 킥보드.glb> out scooter 10000
cp out/scooter.glb.txt ../../assets/bin/ && cp out/scooter_*.jpg ../../assets/tex/
```

- `TURN` — 모델 앞이 -z를 보도록 세로축으로 돌리는 각(도). 이 모델은 앞이 +x라서 90.
- `HEIGHT` — 모델 전체 높이(m). 핸들 높이가 약 1.2m가 되도록 1.25.
- `WHEELS` — 바퀴 축의 대략적인 자리 `z,y,반지름`을 `;`로 잇는다(돌리고 키운 뒤 기준). 도구가 타이어 윤곽에 원을 맞춰 정확한 축과 반지름을 찾는다.
- 마지막 숫자 — 남길 삼각형 수.

### 택시

한 번 정한 설정으로 두 번 돌린다(가벼운 것, 자세한 것). 괄호는 설정이 다음 명령(버스)으로 넘어가지 않게 한다.

```bash
( export TURN=180 LENGTH=4.85 KIND=car CUT=1 SIGN=1 ROOF=1.545 \
    WHEELS="-1.49,0.33,0.33;1.39,0.33,0.33" HEAD="0.673,0.736" TAIL="0.569,0.931" BLINK="0.73,0.931" \
    PLATE="0,0.896,0.48,0.125" FPLATE="0,0.479,0.46,0.12" \
    PAINT="0.007,0.676,-2.377,0.09;0,1.0365,2.3455,0.085,0.07,0.07@0.16,1.0365,2.34"
  node build.mjs <내보낸 택시.glb> out taxi 12000
  OPT="base=2048,normal=2048,rough=1024" WHEELTRIS=2000 node build.mjs <내보낸 택시.glb> out_hd taxi 40000 )
cp out/taxi.glb.txt ../../assets/bin/ && cp out/taxi_*.jpg ../../assets/tex/
cp out_hd/taxi.glb.txt ../../assets/bin/taxi_hd.glb.txt
for m in diff nor orm; do cp out_hd/taxi_$m.jpg ../../assets/tex/taxi_hd_$m.jpg; done
```

### 버스

```bash
( export TURN=90 HEIGHT=3.4 STRETCH="-4.2,-3.25;-1.8,1.6;3.05,4.9" TOLEN=12 XS=0.81 KIND=bus CUT=1 \
    WHEELS="-3.34,0.5,0.5;2.83,0.5,0.5" HEAD="0.88,0.854" TAIL="1.10,1.2,0.16,0.42" \
    PLATE="0,1.208,0.46,0.15" FPLATE="-0.02,0.575,0.44,0.13" \
    LED="0.063,2.80,1.2,0.22" RLED="0,2.75,1.0,0.24" SLED="-3.21,2.75,1.2,0.26" GLOW="1.9,2.88,-5.3,5.45" \
    PAINT="-0.024,1.266,-5.888,0.12;0.024,0.888,-5.954,0.1;-0.854,2.857,-5.769,0.06"
  node build.mjs <내보낸 버스.glb> out bus 16000
  OPT="base=2048,normal=2048,rough=1024" WHEELTRIS=2000 node build.mjs <내보낸 버스.glb> out_hd bus 48000 )
cp out/bus.glb.txt ../../assets/bin/ && cp out/bus_*.jpg ../../assets/tex/
cp out_hd/bus.glb.txt ../../assets/bin/bus_hd.glb.txt
for m in diff nor orm; do cp out_hd/bus_$m.jpg ../../assets/tex/bus_hd_$m.jpg; done
```

자세한 버전도 이름 인자는 `taxi`·`bus` 그대로 둔다. 게임은 파일 안의 그 이름(노드)을 찾는다. 파일 이름만 `_hd`로 바꿔 넣는다.

설정의 뜻(자세한 것은 `build.mjs` 맨 위 설명):

- `LENGTH=4.85` — 높이 대신 길이(m)로 키운다(택시).
- `STRETCH`, `TOLEN`, `XS` — 버스는 높이 3.4m에 맞추니 길이가 9.6m로 나왔다. 바퀴는 둥근 그대로 두고 창 구간 세 곳(z -4.2~-3.25, -1.8~1.6, 3.05~4.9)만 늘려
  12m로 맞추고(`TOLEN`), 폭은 0.81배로 줄여 몸체 너비를 2.54m로 맞춘다(`XS`).
- `CUT=1` — 바퀴마다 축에 회전축을 둔 따로 된 메시로 떼어 낸다. 게임이 속도에 맞춰 돌린다.
- `WHEELTRIS=2000` — 떼어 낸 바퀴 하나가 남길 삼각형 수. 안 주면 원래 비율대로 나눠 바퀴가 삼각형의 3분의 1을 가져간다(화면에서는 작은데).
- `SIGN=1 ROOF=1.545` — 지붕 위(높이 1.545m 위) 표시등 상자의 자리와 크기를 잰다. 게임이 그 자리에 불이 들어오는 TAXI 표시등을 얹는다.
- `HEAD`, `TAIL`, `BLINK` — 오른쪽 전조등·후미등·방향지시등의 `x,y`(왼쪽은 대칭). 버스의 `TAIL`처럼 크기 `w,h`를 붙이면 게임이 후미등 면을 직접 그린다(모델의 뒷등이 차체 색으로 나와서).
- `PLATE`, `FPLATE` — 뒤·앞 번호판 자리 `x,y,너비,높이`. `LED`, `RLED` — 버스 앞·뒤 노선 표시. `SLED` — 오른쪽 옆(문 쪽) 노선 표시 `z,y,너비,높이`.
- `GLOW` — 버스 창 띠 `y0,y1,z0,z1`. 밤에 안에서 불이 켜진 것처럼 밝힌다.
- `PAINT` — 모델이 그려 넣은 표시(엠블럼)를 칠해 지운다(아래).

자리 값은 변환된 모델을 앞·뒤·옆에서 찍은 그림에서 읽은 것이다. 도구가 그 자리에 광선을 쏘아 표면을 찾고, 광선이 닿은 곳의 색을 로그에 찍는다(엉뚱한 곳에 닿았는지 확인용).

### 만든 글

킥보드:

```
A modern shared electric kick scooter, the dockless rental kind seen on city streets, standing perfectly upright and straight on its two wheels with no rider, as one clean product model. Long flat rectangular standing deck with black anti-slip grip tape on top and a lime-green aluminium body, small solid black rubber wheels at the front and rear, a black rear fender over the rear wheel with a small red tail light, a tall straight lime-green steering stem rising from the front wheel fork and leaning slightly back towards the rider, a straight black T-shaped handlebar with black rubber grips, two small brake levers and a small rectangular display in the middle, and a round white headlight on the front of the stem. Matte lime green and black colour scheme with a few grey metal details. Realistic proportions: handlebar about 1.2 metres high, deck about 1 metre long, front wheel pointing straight ahead. Clean plain surfaces, realistic game-ready look. No rider, no kickstand, no basket, no seat, no phone holder, no logos, no text, no QR codes, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `rider, person, logo, text, letters, numbers, QR code, sticker, brand mark, license plate, basket, seat, saddle, bicycle, motorcycle, three wheels, kickstand, base, platform, pedestal, ground, shadow, bent, broken, turned front wheel, leaning`

택시:

```
A Korean city taxi: a modern mid-size four-door sedan in plain off-white paint with a small blank yellow taxi sign box standing on the middle of the roof. Realistic proportions, about 4.9 metres long, 1.85 metres wide and 1.5 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows, black rubber tyres on simple silver five-spoke alloy wheels, slim clear headlights, red tail lights across the rear, a black front grille and side mirrors. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real car model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

빼 달라고 한 것: `logo, badge, emblem, text, letters, numbers, license plate, sticker, decal, brand mark, advertisement, person, driver, damaged, broken, open door, open trunk, base, platform, pedestal, ground, shadow, turned wheels, police car, ambulance`

버스:

```
A Korean red express city bus: a modern single-deck low-floor bus about 12 metres long, 2.5 metres wide and 3.4 metres tall, painted glossy red with a black window band. Large dark tinted side windows along both sides, a big flat windshield at the front with a plain black panel above it for a destination sign, two passenger doors on the right side, black rubber tyres on silver wheel rims with two wheels at the front and two at the rear, clear headlights low on the front, red tail lights on the rear corners and side mirrors at the front. Clean smooth body panels, realistic game-ready vehicle model standing level with the front wheels pointing straight ahead, with a generic design that is not any real bus model. No logos, no badges, no text, no letters, no numbers, no route numbers, no license plates, no advertisements, no stickers, no decals, no brand marks anywhere.
```

빼 달라고 한 것: `logo, badge, emblem, text, letters, numbers, route number, license plate, advertisement, sticker, decal, brand mark, double-decker, articulated bus, person, driver, passengers, damaged, broken, open door, base, platform, pedestal, ground, shadow, school bus, yellow bus`

세 모델 모두 Tripo HD(v3.5), 텍스처·PBR 켬, 조명 빼기(delight) 켬, 면 수 상한 15만으로 만들었다.

## 변환이 하는 일

1. **세우기** — 앞이 -z를 보게 돌리고, 바닥에 세우고, 좌우·앞뒤 가운데를 원점에 맞추고, `HEIGHT`(또는 `LENGTH`)로 키운다. `STRETCH`가 있으면 그 구간만 늘린다.
2. **바퀴 찾기** — 바퀴마다 축 아래쪽 타이어 윤곽의 가장 바깥 점들에 최소제곱으로 원을 맞춰 축과 반지름을 찾는다. 차와 버스는 양쪽에서 따로 찾는다.
3. **바퀴 떼기** (`CUT=1`) — 타이어 접지면에서 시작해, 맞닿은 변을 따라 타이어 두께와 원 안을 벗어나지 않는 삼각형을 모아 바퀴 하나로 뗀다. 잘린 자리는 안쪽이라 보이지 않는다.
4. **줄이기** — 몸체와 바퀴를 따로 줄인다(잘린 변은 그대로 둬서 맞닿은 채로 남는다). 좌표는 정수로 줄여 담는다(`KHR_mesh_quantization`).
5. **치수 재기** — 킥보드(`KIND=scooter`): 모델에 광선을 쏘아 라이더의 발·손이 갈 자리와 등·화면 자리를 잰다. 등은 광선이 닿은 곳의 텍스처 색(흰색 = 전조등, 빨강 = 후미등)으로 찾는다.
   차·버스(`KIND=car|bus`): 설정에 적은 자리에 광선을 쏘아 등·번호판·표시의 표면 자리와 방향을 잰다.
6. **칠하기** (`PAINT`) — 아래.
7. **텍스처** — 크기를 줄여 jpg로 쓴다. 킥보드는 거칠기만(묶음 텍스처의 초록 채널) 쓴다. 차·버스는 거칠기와 금속을 한 그림(`_orm`)에 담는다.

### PAINT: 모델이 그려 넣은 표시 지우기

글로 빼 달라고 해도 생성 모델은 엠블럼 같은 표시를 그려 넣곤 한다. 항목 하나가 공 `x,y,z,r` 또는 달걀 `x,y,z,rx,ry,rz`(m, 변환된 모델 기준)다.
가운데가 그 안에 든 삼각형의 텍셀은 바로 바깥 가장 가까운 곳의 색으로 칠해진다(검은 띠 위 엠블럼은 검게, 도장 위 것은 도장 색으로). 두 색에 걸친 표시는 뒤에 `@x,y,z`를 붙여 그 점의 색 하나로 칠한다.
노멀 맵의 돋을새김도 평평하게 지운다.

지운 것:

- 택시: 앞 그릴의 엠블럼, 트렁크의 엠블럼(흰 뚜껑 아래 검은 띠에 걸쳐 있어 `@`로 검은 띠의 색을 정함)
- 버스: 앞면 가운데와 그 아래의 엠블럼 둘, 앞 행선지 판(검은 판) 왼쪽 끝의 작은 금색 표시

### 바퀴

- 킥보드 바퀴는 돌지 않는다. 몸체와 한 메시다. 생성 모델은 한 덩어리로 나와서 타이어가 맞닿은 부분(포크, 흙받이 지지대)과 붙어 있어, 바퀴만 잘라 돌리면 잘린 자리 틈으로 배경이 비쳤다.
  이 모델의 바퀴는 무늬 없는 검은 원이라 돌든 서 있든 똑같이 보인다. 휠 캡처럼 도는 게 보이는 무늬가 있는 모델을 쓰게 되면 그때 바퀴를 따로 떼는 방법을 다시 찾아야 한다.
- 택시·버스 바퀴는 휠 아치 안에 떨어져 서 있어 떼어 낼 수 있다(`CUT=1`). 파일 안에서 `wheel0`~`wheel3` 노드가 축 자리에 있고, 그 아래 `wheelK_mesh`가 바퀴 메시다. 게임이 이 노드를 속도에 맞춰 돌린다.

## 게임이 읽는 치수

모델 노드(`scooter`, `taxi`, `bus`)의 `extras.prop`에 들어간다. 단위는 미터. 모델 기준 좌표로, 앞이 -z, 바닥이 y 0이다.

킥보드:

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

택시·버스:

| 값 | 뜻 |
|---|---|
| `length`, `width`, `height`, `box` | 길이, 거울까지 넣은 너비, 높이, 상자 |
| `body` | 거울을 뺀 몸체 너비. 게임은 이것과 `length`로 부딪힘과 차간 거리를 잰다 |
| `wheels` | 바퀴마다 `[x, 축 z, 축 높이, 반지름]` |
| `cut` | 바퀴를 떼어 냈는지 |
| `head`, `tail`, `blink` | 오른쪽 등 `[x, y, z, 너비, 높이]`(왼쪽은 대칭). 너비가 0이면 모델의 등 위에 빛만 얹는다 |
| `plate`, `fplate`, `led`, `rled` | `[x, y, z, 너비, 높이, ny, nz]`. `(0, ny, nz)`는 그 자리 표면이 보는 방향 |
| `sled` | 오른쪽 옆 노선 표시 `[x, y, z, 너비, 높이]` |
| `glow` | 창 띠 `[y0, y1, z0, z1, 오른쪽 x, 왼쪽 x]` |
| `sign` | 택시 표시등 상자 `[x, y, z(가운데), 너비, 높이, 깊이]` |

게임(`js/actors.js`의 `modelVehicle`)은 이 값으로:

- 번호판 자리에 노란 영업용 번호판(무작위 번호)을, 표시등 상자 자리에 불이 들어오는 TAXI 표시등을 얹는다.
- 버스 앞·뒤·옆에 노선 번호 LED를 얹고, 밤에는 창 띠를 안에서 밝힌다.
- 밤에 전조등·후미등 자리에 빛 번짐을 얹고, 택시는 차로를 바꿀 때 방향지시등을 깜빡인다.

## 글자·상표 확인

게임 어디에도 실제 상호나 로고를 쓰지 않는다. 글에서 로고·글자·엠블럼·번호판을 빼 달라고 했고, 변환 뒤 텍스처를 원래 크기로 보고(2048px는 넷으로 나눠) 모델을 앞·뒤·옆에서 가까이 렌더링해서 확인했다.

- 엠블럼처럼 보이는 것은 위 `PAINT`로 지웠다. 남은 것은 등 안쪽 반사판, 통풍구 줄, 바퀴 볼트 같은 무늬뿐이다.
- 택시 앞 범퍼 아래 양쪽 모서리에 글자처럼 보이는 작은 줄무늬가 있는데, 읽히는 글자는 아니다.
- 번호판, TAXI 표시, 노선 번호는 모델에 그려진 것이 아니라 게임이 그 위에 그린다. 번호와 노선은 지어낸 것이다.

도구는 글자를 찾아 주지 않는다. 모델을 새로 만들거나 텍스처 크기를 바꾸면(작은 무늬가 새로 보일 수 있다) 다시 확인해야 한다.

## 한계

- 킥보드 바퀴가 돌지 않는다(위 설명). 한 덩어리 메시라 핸들이 좌우로 꺾이지 않는다. 게임은 킥보드 전체를 기울여 방향을 튼다.
- 택시·버스 앞바퀴가 좌우로 꺾이지 않는다. 문이 열리지 않는다.
- 줄이면서 작은 부품(브레이크 레버, 거울, 와이퍼)이 뭉툭해졌다. 가벼운 버전은 가까이서 보면 차체 면이 조금 울퉁불퉁하다.
