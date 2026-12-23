# 탈것과 거리 소품 모델 만들기

라이더가 타는 공유 킥보드, 길 위의 택시·빨간 광역버스·승용차 여섯 종·배달 오토바이, 거리 소품 일곱 가지(신호등, 가로등, 버스 정류장,
공공자전거, 쓰레기통, 소화전, 볼라드), 길을 막는 라바콘과 공사 펜스, 점프대, 길로 뛰어드는 고라니, 줍는 아이템 셋(커피, 배터리, 헬멧),
보도의 카페 테라스·배달 로봇·전기차 충전기·고양이·산책하는 강아지, 건물 안의 소파·카페 탁자 세트·에스프레소 머신·조형물은 3D 생성 도구 **Tripo**로 만든 모델이다.
내보낸 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다. 승용차·배달 오토바이·거리 소품·장애물·고라니·아이템은 `make.sh`가 모델마다 정해 둔 설정
(`cars/<이름>.env`, `street/<이름>.env`, `animals/<이름>.env`, `items/<이름>.env`, `lobby/<이름>.env`)을 읽어 한 번에 바꿔 넣는다.
모델 파일이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 탈것과 소품을 대신 쓴다(`js/actors.js`, `js/city.js`).
거리 소품은 아래 "거리 소품"에, 장애물·고라니·아이템은 "장애물·고라니·아이템"에, 보도의 것들은 "보도의 것들"에, 건물 안 가구는 "로비 가구"에 따로 적었다.

## 게임이 읽는 파일

| 모델 | 파일 | 삼각형 | 색·노멀 | 거칠기(·금속) | 쓰는 곳 |
|---|---|---|---|---|---|
| 킥보드 | `scooter.glb.txt`, `scooter_{diff,nor,rough}.jpg` | 1만 | 1024px | 512px (거칠기만) | 모두 |
| 택시 | `taxi.glb.txt`, `taxi_{diff,nor,orm}.jpg` | 1만 2천 | 1024px | 512px | 휴대폰 |
| 택시 (자세한 것) | `taxi_hd.glb.txt`, `taxi_hd_{diff,nor,orm}.jpg` | 4만 (몸체 3만 2천, 바퀴 2천씩) | 2048px | 1024px | 컴퓨터 |
| 버스 | `bus.glb.txt`, `bus_{diff,nor,orm}.jpg` | 1만 6천 | 1024px | 512px | 휴대폰 |
| 버스 (자세한 것) | `bus_hd.glb.txt`, `bus_hd_{diff,nor,orm}.jpg` | 4만 8천 (몸체 4만, 바퀴 2천씩) | 2048px | 1024px | 컴퓨터 |
| 승용차 여섯 종 | `<이름>.glb.txt`, `<이름>_{diff,nor,orm}.jpg` | 1만 3천~2만 4천 | 1024px | 512px | 휴대폰 |
| 승용차 (자세한 것) | `<이름>_hd.glb.txt`, `<이름>_hd_{diff,nor,orm}.jpg` | 4만~4만 2천 (바퀴 2천씩) | 2048px | 1024px | 컴퓨터 |
| 배달 오토바이 | `delivbike.glb.txt`, `delivbike_{diff,nor,rough}.jpg` | 1만 6천 (바퀴 둘 포함) | 1024px | 512px (거칠기만) | 모두 |

승용차의 `<이름>`: `evsuv`(전기 SUV), `evsedan`(전기 세단), `bigsuv`(대형 SUV), `citycar`(소형차), `truck`(1톤 트럭), `van`(승합차).

`.glb.txt`는 `assets/bin/`에, 그림은 `assets/tex/`에 들어간다. `.glb.txt`는 GLB를 base64 글자로 담은 것이다(호스팅이 바이너리를 막아서).
`_orm.jpg`는 초록 채널에 거칠기, 파랑 채널에 금속을 담는다. 빨강은 택시·버스는 255로 비워 두고, 승용차는 도장 자리를 담는다(아래 "승용차 색").

- 화면을 손가락으로 쓰는 기기(휴대폰·태블릿, `pointer: coarse`)는 가벼운 택시·버스·승용차를, 그 밖의 기기(컴퓨터)는 자세한 것을 읽는다(`js/main.js`의 `VEH`).
- 파일이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 킥보드·택시·버스·승용차·오토바이를 대신 쓴다.

### 왜 두 벌인가

생성된 원본은 택시 약 15만, 버스 약 14만 삼각형에 2048px 텍스처다. 휴대폰에 맞춰 1만 2천~1만 6천 개, 1024px로 줄이면 매끈해야 할 차체에
울퉁불퉁한 면과 거친 모서리가 생긴다(킥보드와 사람은 덜 티 난다). 그래서 컴퓨터에는 원본에 가까운 4만 개 남짓, 2048px 버전을 따로 둔다.

- 그리는 횟수(드로콜)는 두 벌이 같다. 실제 주행에서 한 장면(화면+그림자)에 택시 한 대가 코드로 만든 것 약 30번에서 모델 17번으로, 버스 한 대가 약 40번에서 18번으로 줄었다.
- 대신 삼각형과 텍스처 메모리가 는다. 텍스처가 쓰는 그래픽 메모리는 택시·버스 합쳐 자세한 버전 약 100MB, 가벼운 버전 약 25MB다.
  승용차 여섯 종을 더하면 자세한 버전이 약 300MB 더, 가벼운 버전이 약 75MB 더 쓴다(밉맵 포함).
- 1톤 트럭의 가벼운 버전은 몸체를 1만 9천 개 아래로 줄이지 못했다. 짐칸 문짝과 바닥 골이 많아, 줄이는 도구가 정해 둔 오차 한도(모델 크기의 2%)에 먼저 닿는다.

## 승용차 색

승용차 여섯 종은 모두 흰 도장으로 만들었다(글에서 흰색을 달라고 했다). 게임이 차마다 색을 골라 칠한다.

- 변환할 때 `TINT=1`이면 도장이 보이는 텍셀(밝고 색이 거의 없는 곳)을 찾아 `_orm.jpg` 빨강 채널에 255로 적는다. 바퀴, 전조등 둘레(`LAMPR`, 반지름 0.16m 공), `KEEP` 자리는 뺀다.
  도장 텍셀의 평균 색(선형)도 재서 모델 노드의 `extras.prop.white`에 적는다. 만든 폴더에 `<이름>_tint.png`(도장 자리 그림)도 남는다. 넣기 전에 이걸 본다.
- 게임(`js/actors.js`의 `paintMat`)은 도장 자리의 색에 `고른 색 ÷ white`를 곱한다. 흰 모델의 음영·반사·이음새는 그대로 남고 색만 바뀐다. 도장 자리의 거칠기와 금속도 색마다 정한 값으로 바꾼다(검정은 덜 매끈하게, 은색은 금속성 있게).
- 컴퓨터에서는 도장 위에 맑은 막(클리어코트)을 한 겹 더 얹는다. 막은 도장 자리에만 있다(`MeshPhysicalMaterial`의 `clearcoatMap`으로 같은 빨강 채널을 읽는다).
- 색 12가지는 `PAINTS`, 차종마다 색이 나오는 비율은 `COATS`, 차종이 나오는 비율은 `MODELS`에 있다. 전기 SUV 34%, 전기 세단 18%, 대형 SUV 14%, 소형차 13%, 1톤 트럭 11%, 승합차 10%.
  택시·버스·배달 오토바이는 따로 나온다.
- 같은 차종·같은 색은 재질 하나를 같이 쓴다. 셰이더 프로그램은 모든 차와 색이 하나를 같이 쓴다(`customProgramCacheKey`). 색은 재질마다 다른 값(uniform)이라, 색이 늘어도 셰이더를 새로 만들지 않는다.
- 번호판은 흰 바탕 자가용 번호판이다(택시는 노란 영업용). 번호는 무작위로 지어낸다.

모델을 새로 만들면 `_tint.png`와 여러 색으로 칠한 모습을 가까이서 보고 확인한다. 그동안 고친 것:

- 등·번호판 둘레를 너무 넓게 빼서(공 0.3m) 색칠한 차에 흰 테두리가 남았다. 등 둘레는 0.16m로 줄이고, 번호판 둘레는 빼지 않는다(게임이 번호판을 그 위에 얹는다).
- 1톤 트럭 앞유리에 비친 하얀 하늘이 도장으로 잡혀 붉은 얼룩이 됐다. `KEEP`으로 앞유리를 뺐다.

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

### 승용차·배달 오토바이

설정은 `cars/<이름>.env`에 있다. `make.sh`가 그 설정으로 가벼운 것(1만 2천, 오토바이는 1만 4천)과 자세한 것(4만, 2048px, 바퀴 2천씩)을 만들어 `assets/`에 넣는다.
오토바이는 한 벌만 만든다(화면에서 작다).

```bash
./make.sh evsuv <내보낸 전기 SUV.glb>
./make.sh evsedan <내보낸 전기 세단.glb>
./make.sh bigsuv <내보낸 대형 SUV.glb>
./make.sh citycar <내보낸 소형차.glb>
./make.sh truck <내보낸 1톤 트럭.glb>
./make.sh van <내보낸 승합차.glb>
./make.sh delivbike <내보낸 배달 오토바이.glb>
NOCOPY=1 ./make.sh van <모델.glb>    # assets/에 넣지 않고 만들기만 (확인용)
```

같은 모델과 같은 설정이면 똑같은 파일이 나온다(지금 들어 있는 승합차와 오토바이로 확인했다).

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
- `FLAT` — 돋을새김으로 만들어진 엠블럼을 둘레 판과 같은 높이로 누른다(`PAINT`로 칠하는 것과 같이 쓴다). 자리는 `PAINT`처럼 달걀 `x,y,z,rx,ry,rz`다.
  보통은 그 자리 면들의 평균 방향으로 누른다. 승합차 그릴처럼 살이 사방을 보는 곳에서는 평균 방향이 엉뚱해(위로 12cm 가까이 밀었다) 끝에 `:z`를 붙여 앞뒤 방향으로만 누른다.
- `TINT=1`, `KEEP`, `LAMPR` — 승용차 도장 자리를 표시한다(위 "승용차 색"). `KEEP`은 `PAINT`처럼 공이나 달걀이고 좌우 대칭으로 하나 더 생긴다.
- `WARC=50` — 타이어 윤곽 중 바로 아래에서 양쪽 50도 안만 써서 원을 맞춘다. 낮은 앞 범퍼가 앞바퀴 아래쪽 반원 안까지 내려와 바퀴가 크게 잡혔다.
- `WFIX=1` — 원을 맞추지 않고 `WHEELS` 값을 그대로 축과 반지름으로 쓴다. 타이어가 각진 다각형으로 만들어진 모델(1톤 트럭, 승합차)은 맞추기가 빗나간다. 가까이 찍은 그림에서 읽어 넣는다.
- `HD=1`, `TRIS` — `make.sh`가 읽는 값. 자세한 것도 만들지, 가벼운 것의 삼각형 수.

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

승용차 여섯 종과 배달 오토바이는 Tripo HD(v3.5), 모양 품질 detailed, 텍스처·PBR 켬, 조명 빼기 켬, 면 수 상한 30만(오토바이 20만)으로 만들었다.
글은 모두 같은 틀이다: 흰 도장, 실제 크기(m), 앞바퀴는 곧게, "실제 차종이 아닌 일반적인 디자인", 로고·엠블럼·글자·번호판 없이.

전기 SUV (`evsuv`):

```
A modern compact all-electric crossover SUV in plain glossy pearl-white paint. Smooth aerodynamic five-door body with a short sloping bonnet, a closed smooth front panel with no grille opening, slim clear LED headlights, a thin red LED tail light strip across the rear hatch, a dark tinted panoramic glass roof, flush door handles, black side mirrors and slim black wheel arch trim. Realistic proportions, about 4.7 metres long, 1.9 metres wide and 1.62 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows, black rubber tyres on simple dark-grey aerodynamic alloy wheels. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real car model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

전기 세단 (`evsedan`):

```
A modern all-electric fastback sedan in plain glossy pearl-white paint. Sleek low four-door body with a smooth rounded nose and no grille opening, a long glass roof sloping down to a short rear deck, slim clear LED headlights, a thin red LED tail light bar across the rear, flush door handles and black side mirrors. Realistic proportions, about 4.85 metres long, 1.88 metres wide and 1.45 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows, black rubber tyres on simple silver aerodynamic alloy wheels. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real car model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

대형 SUV (`bigsuv`):

```
A large modern three-row family SUV in plain glossy white paint. Tall upright body with a long flat bonnet, a wide dark mesh front grille, slim clear LED headlights, red LED tail lights wrapping around the rear corners, black roof rails, black side mirrors and black wheel arch trim. Realistic proportions, about 4.95 metres long, 1.95 metres wide and 1.78 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows, black rubber tyres on simple silver alloy wheels. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real car model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

소형차 (`citycar`):

```
A small boxy five-door city car: a tall compact hatchback with a short bonnet, an upright square rear and a high flat roof, in plain glossy white paint. Large rounded clear headlights, a small dark lower grille, vertical red tail lights on the rear corners and black side mirrors. Realistic proportions, about 3.6 metres long, 1.6 metres wide and 1.7 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows, black rubber tyres on simple silver alloy wheels. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real car model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

1톤 트럭 (`truck`):

```
A small cab-over one-tonne light pickup truck as used for deliveries in Korean cities, in plain white paint. A short flat-fronted two-door cab with the driver sitting above the front wheels, a black front bumper and rounded clear headlights, and behind the cab a long open flat cargo bed with low hinged silver aluminium side gates and a low tailgate, empty. Black rubber tyres on plain steel wheels, single wheels front and rear. Realistic proportions, about 5.1 metres long, 1.74 metres wide and 1.97 metres tall at the cab roof, standing level on four wheels with the front wheels pointing straight ahead. Dark tinted glass windows and black side mirrors on arms. Clean simple body panels, realistic game-ready vehicle model with a generic design that is not any real vehicle model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

승합차 (`van`):

```
A modern one-box passenger and delivery van in plain glossy white paint, with a short sloping nose, a tall body, a sliding side door, large dark tinted windows, slim clear LED headlights, tall vertical red tail lights at the rear corners and a big rear hatch. Realistic proportions, about 5.25 metres long, 1.99 metres wide and 1.99 metres tall, standing level on four wheels with the front wheels pointing straight ahead. Black rubber tyres on simple silver alloy wheels and black side mirrors. Clean smooth body panels, realistic game-ready vehicle model with a generic design that is not any real vehicle model. No logos, no badges, no emblems, no text, no letters, no numbers, no license plates, no stickers, no decals, no brand marks anywhere.
```

승용차 여섯 종에서 빼 달라고 한 것은 택시와 거의 같다: `logo, badge, emblem, text, letters, numbers, license plate, sticker, decal, brand mark, advertisement, person, driver, damaged, broken, open door, open trunk, base, platform, pedestal, ground, shadow, turned wheels`.
차종마다 더 뺀 것: 전기 SUV·소형차 `roof box, roof rack`, 전기 세단 `roof box, roof rack, spoiler`, 대형 SUV `roof box, spare wheel`, 승합차 `roof rack, ladder`,
1톤 트럭은 `open trunk` 대신 `cargo, boxes, load, tarp`.

배달 오토바이 (`delivbike`):

```
A 125cc delivery motor scooter as used by food delivery riders in Korean cities, standing perfectly upright and straight on its two wheels with no rider, as one clean product model. Step-through body in plain white with black panels, a black seat, a small clear front windscreen, a round headlight, a flat footboard, and a large square black insulated delivery box mounted on a rear rack behind the seat. Small black tyres on black wheels, the front wheel pointing straight ahead. Realistic proportions: about 1.9 metres long and 1.4 metres tall to the top of the windscreen. Clean plain surfaces, realistic game-ready look. No rider, no kickstand, no logos, no text, no letters, no numbers, no license plate, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `rider, person, logo, text, letters, numbers, license plate, sticker, brand mark, advertisement, kickstand, base, platform, pedestal, ground, shadow, bent, broken, turned front wheel, leaning, sidecar`

## 거리 소품

| 소품 | 파일 이름 | 삼각형 (가벼운 것 / 자세한 것) | 색·노멀 | 거칠기 |
|---|---|---|---|---|
| 신호등 (가로 5구 신호등이 달린 기둥) | `signal` | 4천 / 9천 | 512 / 1024px | 256 / 512px |
| 가로등 | `streetlight` | 2천 5백 / 6천 | 512 / 1024px | 256 / 512px |
| 버스 정류장 | `busstop` | 6천 / 1만 4천 | 1024 / 2048px | 512 / 1024px |
| 공공자전거 | `pubbike` | 1만 2천 8백 / 1만 2천 8백 | 512 / 1024px | 256 / 512px |
| 쓰레기통 (둘이 나란히) | `bins` | 2천 6백 / 4천 | 512 / 1024px | 256 / 512px (`_orm`: 거칠기와 금속) |
| 소화전 | `hydrant` | 3천 / 5천 | 512 / 1024px | 256 / 512px |
| 볼라드 (다섯이 한 줄로) | `bollard` | 700 / 1천 8백 | 512 / 1024px | 256 / 512px (`_orm`: 거칠기와 금속) |

파일은 탈것과 같은 꼴이다: `<이름>.glb.txt`와 `<이름>_{diff,nor,rough}.jpg`(가벼운 것, 휴대폰), `<이름>_hd.glb.txt`와 `<이름>_hd_{diff,nor,rough}.jpg`(자세한 것, 컴퓨터).
쓰레기통과 볼라드는 스테인리스라 금속이 있어 `_rough` 대신 `_orm`이다. 내려받는 양은 처음 여섯 가지 합쳐 가벼운 것 약 1.6MB, 자세한 것 약 3MB,
볼라드가 60kB / 170kB다(글자로 담은 GLB 포함).

```bash
./make.sh signal <내보낸 신호등.glb>
./make.sh streetlight <내보낸 가로등.glb>
./make.sh busstop <내보낸 정류장.glb>
./make.sh pubbike <내보낸 자전거.glb>
./make.sh bins <내보낸 쓰레기통.glb>
./make.sh hydrant <내보낸 소화전.glb>
./make.sh bollard <내보낸 볼라드.glb>
```

`make.sh`는 `street/<이름>.env`의 `TRIS`·`OPT`로 가벼운 것을, `HD=1`이면 `HDTRIS`·`HDOPT`로 자세한 것을 만든다(탈것의 자세한 것은 4만 개, 2048px로 정해져 있다).

### 게임에서

`js/city.js`의 `setProps`가 모델마다 기하 하나(정수로 줄여 담은 좌표를 소수로 풀고 노드의 행렬을 적용한 것)와 재질 하나를 만든다.

- 가로등·쓰레기통·소화전·공공자전거는 길가에 표시만 놓고 `drawBatched`가 같은 모델끼리 한 번에 그린다(인스턴스). 가로등은 모델의 팔이 +x로 뻗어서
  반대편 것은 x를 뒤집은 기하를 따로 만든다. 헤드 아랫면(높이 9.31m)에 게임의 렌즈 판을 얹어 밤에 빛나게 하고, 그 아래로 빛 번짐·빛 원뿔·바닥의 빛 웅덩이를 그린다.
- 쓰레기통은 투입구가 보도를 보게, 소화전은 큰 배출구가 차도를 보게 돌린다. 공공자전거는 넷이 0.72m 간격으로 앞바퀴를 보도 쪽으로 두고 선다(보도 포장 안에).
  멀면 그리지 않는다(자전거 95m, 휴대폰은 60m · 쓰레기통 85m · 소화전 70m). 휴대폰에서 자전거는 그림자를 만들지 않는다(넷이면 5만 개 넘는 삼각형).
- 신호등과 정류장은 횡단보도·정류장 묶음 안에 메시 하나로 들어간다. `bake`가 합치지 않게 `userData.keep`을 단다(신호등 하나는 거울상이라 합치면 면이 뒤집힌다).
  신호등은 팔이 -z로 뻗고 등이 +x를 보게 만들어져, 돌려서 차도 위로 뻗게 하고 가까운 쪽 것은 z를 뒤집는다. 다섯 등 렌즈마다 게임이 원판을 얹고, 오른쪽 끝을 초록으로 켠다.
- 정류장은 보도 높이(0.16m)에 놓는다. 앞 처마 보에 '판교역 정류장' 표지와 도착 안내판을, 끝 판에 포스터를, 지붕 아래에 밤에 켜지는 조명 띠를 얹는다.
  기다리는 사람은 지붕 아래 벤치 앞에 선다. 안쪽 보도 띠를 걷던 사람은 정류장 6.5m 앞에서 바깥 띠(유리 뒤)로 비켜 간다.
- 부딪힘 상자: 가로등 0.3m(받침), 신호등 0.34×0.3m(받침), 쓰레기통 0.28×0.54m, 소화전 0.2m, 자전거 거치대 0.9×1.42m, 정류장은 유리 벽·끝 판·열린 쪽 끝 기둥.
  모델이 없을 때 쓰는 코드 소품은 예전 상자를 쓴다.
- 볼라드는 길가의 볼라드 묶음(`bollards`)에서 다섯 개가 1.5m 간격으로 한 줄로 서고, 인스턴스로 한 번에 그린다(85m, 휴대폰은 60m보다 멀면 그리지 않는다).
  부딪힘 상자는 줄 전체에 하나다(코스에 있던 것 그대로).
- 하나라도 읽기에 실패하면 그것만 코드로 만든 예전 소품으로 그린다.

### 설정과 고친 것

- **신호등** — 모델에 기둥이 하나 더 있었다(헤드 아래). `DROP`으로 그 상자 안 삼각형(4만 6천 개)을 뺐다. 팔은 `STRETCH`로 늘려 헤드 끝이 기둥에서 7.17m에 오게 했다.
  뺀 기둥 위 끝이 헤드 아랫면에 구멍(약 0.19m)을 남겨, `PATCH`로 헤드 아랫면 색의 판을 대어 막았다. 글에는 등 넷을 달라고 했는데 다섯 개로 나왔다.
- **가로등** — 헤드 아랫면(LED 렌즈)의 밝은 면에 글자 같은 무늬가 있었다. `PAINT`의 상자(`box:`)로 아랫면 전체를 옆면의 짙은 회색으로 칠했다. 게임이 그 위에 렌즈 판을 얹는다.
- **버스 정류장** — 처음 것(v1)은 뒤 유리 한 장의 아래 모서리에 구멍이 뚫려 있었다(유리 판을 관통하는 구멍이라 열린 변은 없다). `PATCH`로 유리 가운데에 판을 대어 막았다.
  다시 만든 것(v2)은 유리가 아예 없어 쓰지 않았다.
- **쓰레기통** — 처음 것(v1)은 몸체가 거의 검었다. 다시 만든 것(v2)을 쓴다. 금속이라(금속 채널 평균 150/255) `ORM=1`로 `_orm`에 담고, 투입구 안쪽이 비어 있어 양면으로 그린다.
- **공공자전거** — 삼각형이 1만 2천 8백 개 아래로 줄지 않는다. 텍스처 이음새가 많아 줄이는 도구가 이음새를 넘어 접지 못한다(`LockBorder`를 빼거나 오차를 0.3까지 올려도 그대로).
  이음새를 넘어 접게 하면(`Permissive`) 6천 5백 개까지 줄지만 텍스처가 번져(회색 몸체에 초록 얼룩) 쓰지 않았다. 가벼운 것과 자세한 것은 텍스처 크기만 다르다.
  아래 대각선 관(다운튜브)의 초록 띠에 글자를 돋을새김으로 그려 넣어, 띠를 따라 공 아홉 개로 `PAINT`를 걸어 초록(`#4ef25b`)으로 칠하고 돋을새김을 지웠다.
- **소화전** — 거칠기가 거의 0(거울처럼 반짝임)으로 나와, 게임이 거칠기 그림 대신 0.42를 쓴다.
- **볼라드** — 스테인리스라(금속 채널 평균 249/255, 거칠기 평균 50/255) `ORM=1`로 `_orm`에 담는다. 다섯이 한 줄로 서서 삼각형을 적게 잡았다.

새로 생긴 설정(`build.mjs` 맨 위에도 있다):

- `DROP="x0,y0,z0,x1,y1,z1;..."` — 상자(m, 돌리고 키운 뒤, `STRETCH` 전) 안에 가운데가 든 삼각형을 뺀다. 모델에 있으면 안 되는 부분(신호등의 두 번째 기둥).
- `ORIGIN="x,z"` — 이 점(앞 단계를 거친 뒤)이 x 0, z 0에 오게 옮긴다. 기둥의 축을 원점에(신호등, 가로등).
- `ORM=1` — 차가 아닌 모델도 거칠기와 금속을 `_orm.jpg`에 담는다(빨강 255). 금속이 있는 소품(쓰레기통).
- `ERR=.02`, `FLAGS=LockBorder` — 줄이는 도구의 오차 한도(모델 크기의 비율)와 옵션(meshoptimizer의 `LockBorder`, `Permissive`, `Prune` 등).
- `PATCH="x0,y0,z0,x1,y1,z1@x,y,z;..."` — 모델에 뚫린 구멍을 막는다. 상자는 한 축으로 납작하다. 그 축의 가운데에 양쪽을 보는 판을 대고, `@` 점의 모델 색으로 칠한다.
- `PAINT`의 `#rrggbb` — 그 색으로 칠한다(다른 그림은 그대로, 노멀은 평평하게). 주변에 띠의 색이 없는 곳(글자가 가득한 띠).
- `PAINT`의 `box:x0,y0,z0,x1,y1,z1` — 공이나 달걀 대신 상자. 납작한 판(가로등 헤드 아랫면)은 달걀로 덮으면 모서리가 남거나 옆의 것까지 닿는다.

### 만든 글 (거리 소품)

모두 HD 모델(v3.5), 텍스처·PBR 켬, 그림자 빼기(delight) 켬. 2048px로 내보냈다.

신호등:

```
A Korean city traffic signal pole as one clean model standing perfectly upright: a straight dark grey steel pole about 7 metres tall on a small square base plate, with one long straight horizontal mast arm at the top reaching about 6 metres out to one side, and at the far end of the arm one long horizontal black traffic signal housing with four round lamps in a row and short black visors over each lamp, the lamps unlit and dark. Realistic proportions, clean powder-coated metal, game-ready street furniture. No signs, no logos, no text, no letters, no numbers, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `sign, street name sign, logo, text, letters, numbers, sticker, brand mark, advertisement, camera, person, ground, platform, pedestal, grass, bent, broken, vertical signal, two arms, curved arm, lit lamps`

가로등:

```
A modern Korean city street light as one clean model standing perfectly upright: a tall straight slim tapered dark grey steel pole about 9 metres tall on a small round base, with one long slim arm curving out at the top to one side about 2.5 metres, ending in a flat slim rectangular LED lamp head facing down. Clean powder-coated metal, realistic proportions, game-ready street furniture. No signs, no banners, no logos, no text, no letters, no numbers, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `sign, banner, flag, logo, text, letters, numbers, sticker, brand mark, advertisement, camera, person, ground, platform, pedestal, grass, bent pole, broken, two arms, double arm, lantern, globe lamp, ornate, vintage`

버스 정류장 (쓰는 것, v1):

```
A modern city bus stop shelter as found on Korean streets, as one clean product model standing on flat ground: a long thin flat canopy roof on four slim dark grey steel posts, clear glass panels along the back and at both ends, a long plain wooden bench inside along the back, and a blank dark rectangular screen panel fixed to one end post. About 5.5 metres long, 1.8 metres deep and 2.8 metres tall. Clean realistic materials: brushed dark grey metal, clear glass, warm wood. Game-ready street furniture. No advertisements, no posters, no maps, no logos, no text, no letters, no numbers, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `advertisement, poster, map, logo, text, letters, numbers, sticker, brand mark, person, bus, ground slab, platform, pedestal, grass, broken, damaged, curved roof`

버스 정류장 (쓰지 않은 것, v2):

```
A modern Korean city bus shelter as one clean model on a low concrete base slab: a slim dark grey steel frame about 5.5 metres long, 1.8 metres deep and 2.8 metres tall, a flat roof canopy, a back wall of five tall frosted glass panels that are complete and unbroken from the bottom rail to the top rail, a wooden bench along the back wall, open at the front, one narrow dark end panel at each end. Clean realistic materials, game-ready street furniture. No logos, no text, no letters, no numbers, no posters, no maps, no advertisements, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, poster, map, advertisement, sign, timetable, screen, person, broken glass, cracked glass, hole, missing panel, damaged, graffiti, grass, trees, ground plane`

공공자전거:

```
A public rental city bicycle as used in Korean cities, standing perfectly upright and straight on its two wheels with no rider, as one clean product model: a sturdy step-through aluminium frame in light grey with bright green accents, a front basket, full mudguards, a chain guard, a comfortable black saddle, upright handlebars with black grips, black tyres on grey rims, the front wheel pointing straight ahead. Realistic proportions, about 1.75 metres long and 1.1 metres tall. Clean plain surfaces, realistic game-ready look. No rider, no kickstand, no logos, no text, no letters, no numbers, no QR codes, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `rider, person, logo, text, letters, numbers, QR code, sticker, brand mark, advertisement, kickstand, base, platform, pedestal, ground, shadow, bent, broken, turned front wheel, leaning, motor, electric scooter`

쓰레기통 (쓰는 것, v2):

```
A pair of modern Korean outdoor street litter bins standing side by side as one clean model on flat ground, each a tall rectangular box about 1 metre tall, 0.5 metres wide and 0.4 metres deep, with a body of brushed silver stainless steel, a dark charcoal flat lid, and one rounded rectangular slot opening on the front of each bin showing a dark interior. Clean realistic materials, game-ready street furniture. No logos, no text, no letters, no numbers, no symbols, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, symbol, recycling symbol, sticker, brand mark, advertisement, rubbish, litter, bags, person, ground slab, platform, pedestal, grass, broken, damaged, wheelie bin, black body, see-through hole`

쓰레기통 (쓰지 않은 것, v1):

```
A Korean street litter bin station as one clean model standing on flat ground: a pair of modern rectangular outdoor waste bins side by side, one for general waste and one for recycling, each about 1 metre tall, 0.5 metres wide and 0.4 metres deep, in brushed stainless steel with dark grey powder-coated panels, a flat top and a round opening on the front of each. Clean realistic materials, game-ready street furniture. No logos, no text, no letters, no numbers, no symbols, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, symbol, recycling symbol, sticker, brand mark, advertisement, rubbish, litter, bags, person, ground slab, platform, pedestal, grass, broken, damaged, wheelie bin`

소화전:

```
A Korean street fire hydrant as one clean model standing upright: a short sturdy red cast-iron above-ground hydrant about 0.8 metres tall with a round domed cap, two side outlets with round caps, a pentagonal valve nut on top and a small round flange at its foot. Glossy red paint, slightly worn, realistic game-ready street furniture. No logos, no text, no letters, no numbers, no stickers, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, sticker, brand mark, advertisement, chain, hose, person, ground, platform, pedestal, grass, broken, cartoon, yellow hydrant`

볼라드 (면 6만 개 한도):

```
A single modern stainless steel street bollard: a simple smooth round post about 85 cm tall with a slightly domed top and one thin reflective white band near the top, standing upright on its own, brushed metal finish. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, base plate, platform, pedestal, ground, chain, rope, multiple posts, rust, dirt, sign, light, lamp, person`

## 장애물·고라니·아이템

| 모델 | 파일 이름 | 삼각형 (가벼운 것 / 자세한 것) | 색·노멀 | 거칠기 | 설정 |
|---|---|---|---|---|---|
| 라바콘 | `cone` | 1천 7백 / 3천 5백 | 512 / 1024px | 256 / 512px | `street/cone.env` |
| 공사 펜스 (1.45m 한 칸) | `barrier` | 2천 5백 / 6천 | 512 / 1024px | 256 / 512px | `street/barrier.env` |
| 점프대 (둘이 나란히) | `ramp` | 1천 5백 / 4천 | 512 / 1024px | 256 / 512px (`_orm`: 거칠기와 금속) | `street/ramp.env` |
| 고라니 (뼈대를 넣은 것) | `gorani` | 6천 / 1만 2천 | 512 / 1024px | 256 / 512px | `animals/gorani.env` |
| 커피 (부스트) | `coffee` | 6천 / 6천 | 512 / 1024px | 256 / 512px | `items/coffee.env` |
| 배터리 | `battery` | 2천 9백 / 6천 | 512 / 1024px | 256 / 512px | `items/battery.env` |
| 헬멧 (한 번 막아 줌) | `helmet` | 3천 3백 / 6천 | 512 / 1024px | 256 / 512px | `items/helmet.env` |

파일 꼴은 거리 소품과 같다. 점프대를 뺀 여섯 가지 합쳐 내려받는 양은 가벼운 것 약 1.3MB, 자세한 것 약 2.5MB이고, 점프대는 170kB / 420kB다.

```bash
./make.sh cone <내보낸 라바콘.glb>
./make.sh barrier <내보낸 펜스.glb>
./make.sh ramp <내보낸 점프대.glb>
./make.sh gorani <내보낸 고라니.glb>
./make.sh coffee <내보낸 커피.glb>      # battery, helmet도 같다
```

### 게임에서

`js/actors.js`가 읽는다. 하나라도 읽기에 실패하면 그것만 코드로 만든 예전 것으로 그린다.

- **라바콘·공사 펜스**(`obstacle`) — 기하와 재질을 모두 같이 쓰고, 밤에는 반사띠처럼 전조등 빛을 자기 색으로 되비친다.
  펜스는 1.45m 한 칸짜리 모델 넷을 이어 예전과 같은 5.8m를 만든다. 칸마다 기둥 위 경광등 자리에 게임이 주황 불빛을 얹어 함께 깜빡인다.
  '공사중' 표지는 코드로 만든 펜스에만 있다.
- **점프대**(`rampModel`) — 모델은 코스의 점프대(길이 3.2m, 너비 2.4m, 높이 0.55m)보다 좁고 높다. 그래서 둘을 나란히 놓고 하나씩 길이 3.2m,
  너비 1.2m, 높이 0.55m로 맞춘다(한 개를 2.4m로 늘리는 것보다 무늬가 덜 늘어난다). 경사면에 게임이 '점프!' 글씨를 얹는다. 뛰어오르는 판정은 예전 그대로다.
- **고라니**(`gorani`) — 몸과 목·머리·귀, 다리마다 뼈 둘. 게임이 이 뼈를 돌려 뛰는 동작(앞다리는 뻗었다 접고, 뒷다리는 밀고, 몸은 오르내린다)과
  서서 둘러보는 동작(숨, 고개, 이따금 귀)을 만든다. 동작 파일은 없다.
- **아이템**(`itemModel`) — 가운데를 원점에 두어 게임이 제자리에서 돌리고 띄운다. 그늘에서도 보이게 자기 색으로 조금 빛나고,
  배터리는 텍스처의 초록 부분(충전 표시등)만 더 밝게 빛난다. 둘레의 빛 번짐은 예전 것을 그대로 쓴다.

### 설정과 고친 것

- **고라니** — Tripo의 네발 자동 리깅은 뒷다리가 하나뿐인 뼈대를 줬다. 리깅·걷기 동작을 붙여 내보낸 파일을 받지만, 변환은 메시와 텍스처만 쓰고
  뼈대와 동작은 버린 뒤 `BONES`로 뼈대를 직접 넣는다(아래).
  모델은 x를 따라 서서(머리가 +x) 고개를 왼쪽으로 돌리고 있다. `TURN=90 HEIGHT=1.2 ORIGIN="0,0.088"`.
- **공사 펜스** — 모델의 판이 z를 따라 나와 `TURN=-90`으로 돌렸다. 줄무늬가 라이더 쪽(+z)을 본다.
- **커피** — 삼각형이 6천 개 아래로 줄지 않는다(골판지 홈을 따라 텍스처 이음새가 많다). 이음새를 넘어 접게 하면(`Permissive`) 텍스처가 찢어져 쓰지 않았다.
  가벼운 것과 자세한 것은 텍스처 크기만 다르다.
- **배터리·헬멧** — `HEIGHT`를 게임의 예전 크기(0.5m, 0.55m)에 맞췄다.
- **점프대** — 처음 것(v1)은 경사 꼭대기에 세로 벽판이 솟아 있어(올라가다 벽에 부딪히는 꼴) 쓰지 않았다. 벽 없이 꼭대기에서 끝나는 쐐기라고
  글에 못 박은 v2를 쓴다. 낮은 쪽이 +z(라이더 쪽)로 나와 돌리지 않는다. `ORM=1 LENGTH=3.2`.

새로 생긴 설정(`build.mjs` 맨 위에도 있다):

- `BONES="이름,부모,jx,jy,jz,tx,ty,tz,무리,굵기;..."` — 손으로 놓는 뼈대. 뼈마다 관절 자리(j)와 그 마디의 끝(t, m, 모델이 선 자리 기준),
  움직이는 부분(`body` 몸, `root` 제 몫 없음, 다리 `FL` `FR` `HL` `HR`: 앞·뒤, 왼쪽 = -z), 마디 둘레의 굵기(m)를 적는다. 부모가 `-`이면 뿌리다.
  모든 뼈는 세계 축과 나란히 쉬어서 게임이 평범한 축으로 돌린다.
- `LEG="b0,b1,l0,l1"` — 점마다 자기 다리의 뼈와 몸의 뼈에만 묶인다. 몸은 b0에서 b1m 높이로 가며 나타나고, 다리는 l0에서 l1m로 가며 사라진다.
- `SPLIT=-0.1` — 어느 다리인지는 몸의 네 쪽으로 정한다: x가 이 값보다 앞이면 앞다리, z가 0보다 작으면 왼쪽.
- `SMOOTH=3` — 묶은 뒤 가중치를 메시 위에서 고르게 펴는 횟수. 가장 큰 넷을 남긴다.

가중치는 각 부분 표면에 가까운 정도(1/(거리 - 굵기)⁴)로 정한다.

### 만든 글 (장애물·고라니·아이템)

모두 HD 모델(v3.5), 텍스처·PBR 켬, 그림자 빼기(delight) 켬. 2048px로 내보냈다. 면 한도는 라바콘 6만, 공사 펜스 10만, 점프대 8만, 고라니 15만, 아이템 4만 개.

라바콘:

```
A standard orange road traffic cone about 70 centimetres tall as one clean realistic model, standing upright: a smooth tapered orange PVC cone with two wide white retro-reflective bands around it and a square black rubber base with rounded corners, slightly scuffed and dusty from use, realistic materials, game-ready street prop. No text, no logos, no letters, no numbers, no stickers.
```

빼 달라고 한 것: `text, logo, letters, numbers, sticker, brand mark, ground, platform, pedestal, grass, broken, melted, bent, multiple cones, toppled, lying down`

공사 펜스:

```
A road works safety barrier as one clean realistic model standing upright, seen whole: two long straight horizontal plastic boards with bold diagonal red and white stripes, mounted one above the other on two black steel A-frame legs with flat feet, about 2 metres wide and 1.1 metres tall, a small round amber warning lamp on top of one leg, lightly scuffed and dusty from use, realistic materials, game-ready street prop. No text, no logos, no letters, no numbers, no stickers.
```

빼 달라고 한 것: `text, logo, letters, numbers, sticker, brand mark, sign, ground, platform, pedestal, grass, cones, fence mesh, chain link, broken, bent, curved boards, person, vehicle`

점프대 (쓰는 것, v2):

```
A low portable steel jump ramp for kick scooters standing on the ground, shaped as one simple solid wedge: a flat rectangular sloping top that rises in one straight line from a thin edge on the ground at the front to a straight top edge about knee high at the back, where it ends in a plain vertical back face exactly as high as that edge, with nothing standing up above the slope. Wide and long with a gentle slope. The top is grey diamond plate steel with a yellow and black hazard striped band painted across the high end of the slope, the sides are plain dark grey steel panels with a few bolts. Seen from the side it is a right triangle. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, back wall, backboard, backstop, vertical plate, raised lip, kicker lip, fence, barrier, stairs, steps, rails, handrail, curved ramp, half pipe, quarter pipe, skateboard, scooter, bicycle, person, wheels, platform, pedestal, grass, rust, dirt, multiple ramps`

점프대 (쓰지 않은 것, v1):

```
A sturdy portable steel jump ramp for kick scooters and bikes standing on the ground: one simple wedge, wide and long with a gentle slope, low at the front and about knee high at the back, its top made of grey diamond plate steel with a yellow and black hazard striped band along the high back edge and down its sides. Seen from the side it is a right triangle. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, stairs, steps, rails, handrail, curved ramp, half pipe, skateboard, scooter, bicycle, person, wheels, platform, pedestal, grass, rust, dirt, multiple ramps`

고라니:

```
A Korean water deer (Hydropotes inermis) as one realistic 3D game animal model, standing in a neutral pose on all four straight legs, legs slightly apart and not touching each other, head raised and looking straight forward, short tail down. A small slender deer with no antlers, a pair of long thin ivory tusks hanging down from the upper jaw, large rounded ears, big dark eyes, a black nose, and a coarse dense coat of warm brown and grey-brown fur with a paler belly and throat. Realistic anatomy and proportions, natural fur colours, clean shape, game-ready. No antlers, no horns, no collar, no text, no logos.
```

빼 달라고 한 것: `antlers, horns, collar, harness, saddle, text, logo, letters, base, platform, pedestal, ground, grass, rock, lying down, sitting, running pose, jumping pose, extra legs, missing legs, merged legs, cartoon, chibi, toy`

커피:

```
A takeaway paper coffee cup as one clean realistic 3D model standing upright: a plain cream white paper cup with a ribbed brown corrugated cardboard sleeve around its middle and a dark brown plastic sip lid on top, slightly glossy, realistic materials, game-ready pickup item. No text, no logos, no letters, no numbers, no stickers, no prints.
```

빼 달라고 한 것: `text, logo, letters, numbers, sticker, print, brand mark, coffee bean, straw, saucer, table, ground, platform, pedestal, multiple cups, crushed, lying down, steam, hand`

배터리:

```
A rechargeable electric scooter battery pack as one clean realistic 3D model standing upright: a chunky rounded rectangular black and dark grey casing with a carrying handle on top, a vivid lime green stripe of charge level lights on its front face, small silver metal terminals, sleek modern design, realistic materials, game-ready pickup item. No text, no logos, no letters, no numbers, no stickers.
```

빼 달라고 한 것: `text, logo, letters, numbers, sticker, brand mark, symbol, lightning bolt, cable, wire, plug, charger, ground, platform, pedestal, scooter, multiple batteries, broken`

헬멧:

```
A bright yellow urban bicycle helmet as one clean realistic 3D model, upright as worn, seen whole: a smooth glossy yellow shell with a few air vents on top, a black inner foam lining, black adjustable chin straps hanging down with a buckle, realistic materials, game-ready pickup item. No text, no logos, no letters, no numbers, no stickers.
```

빼 달라고 한 것: `text, logo, letters, numbers, sticker, brand mark, visor, goggles, head, face, mannequin, person, ground, platform, pedestal, motorcycle helmet, full face helmet, multiple helmets, broken`

## 보도의 것들 (카페 테라스·배달 로봇·충전기·고양이·강아지·세워 둔 킥보드)

| 모델 | 파일 이름 | 삼각형 (가벼운 것 / 자세한 것) | 색·노멀 | 거칠기 | 설정 |
|---|---|---|---|---|---|
| 카페 테라스 (탁자, 의자 둘, 파라솔) | `terrace` | 7천 3백 / 1만 6천 | 512 / 1024px | 256 / 512px (`_orm`: 거칠기와 금속) | `street/terrace.env` |
| 배달 로봇 | `robot` | 4천 4백 / 8천 | 512 / 1024px | 256 / 512px (`_orm`) | `street/robot.env` |
| 전기차 충전기 | `evcharger` | 3천 / 8천 | 512 / 1024px | 256 / 512px (`_orm`) | `street/evcharger.env` |
| 고양이 (앉은 것) | `cat` | 4천 6백 / 8천 | 512 / 1024px | 256 / 512px | `animals/cat.env` |
| 강아지 (뼈대를 넣은 것) | `dog` | 4천 2백 / 9천 9백 | 512 / 1024px | 256 / 512px | `animals/dog.env` |

파일 꼴은 거리 소품과 같다. 다섯 가지 합쳐 내려받는 양은 가벼운 것 약 1.2MB, 자세한 것 약 2.6MB다(글자로 담은 GLB 포함).
보도에 세워 둔 공유 킥보드는 새 모델이 아니다. 라이더가 타는 킥보드 모델(`scooter`)을 그대로 쓴다.

```bash
./make.sh terrace <내보낸 테라스.glb>      # robot, evcharger, cat, dog도 같다
```

### 게임에서

- **카페 테라스**(`js/city.js` `furniture('terrace')`) — 카페 거리에서 건물 앞(x 10.35)에 놓는다. 의자 둘이 보도를 따라 마주 보게 돌리고, 조금씩(±5°) 틀어 놓는다.
  멀면 그리지 않는다(95m, 휴대폰은 60m). 부딪힘 상자 0.55×1.05m. 파라솔이 탁자 위에 있어 뛰어넘을 수 없다('카페 테라스 충돌').
- **세워 둔 공유 킥보드**(`kicks`) — 보도 가장자리(오른쪽 x 10.2, 왼쪽 -19.3)에 둘(휴대폰)이나 둘~셋(컴퓨터)이 0.95m 간격으로 선다.
  앞을 차도 쪽으로 두되 하나씩 14~31° 틀고, 받침대에 기대 5~7° 기운다(`drawBatched` 항목의 다섯째 값). 휴대폰에서는 그림자를 만들지 않는다.
  부딪힘 상자는 줄 전체에 하나(높이 1.2m, 그보다 높이 뛰면 넘는다).
- **전기차 충전기**(`charger`) — 회사 건물 앞 등 보통 길가에 둘이 1.6m 간격으로, 화면이 보도를 보게 선다. 부딪힘 상자 0.3×1.1m, 높이 1.8m('전기차 충전기 충돌').
- **고양이**(`cat`) — 공원·카페 거리의 잔디 가장자리(오른쪽 x 10.75, 왼쪽 -19.95)에 14%로 앉아 길을 본다. 움직이지 않고, 누구의 길에도 없어 부딪힘이 없다.
- **배달 로봇**(`robot()`, `js/main.js` `robotAt`) — 회사·역·카페 거리에서 걷는 사람 대신 10%로 나온다. 사람보다 느리게(초속 0.9~1.2m) 걷는 띠를 따라 구르고,
  정류장 앞에서는 사람처럼 바깥 띠로 비킨다. 앞(센서 띠, 주황 등)이 가는 쪽을 본다. 부딪히면 '배달 로봇과 충돌'.
- **강아지**(`js/actors.js` `dog()`) — 걷는 사람의 일부(공원·하천 35%, 카페 거리 14%, 그 밖 7%)가 데리고 나온다. 사람보다 1.05m 앞에서, 건물 쪽으로 0.1m 비켜,
  같은 빠르기로 종종걸음 친다. 게임이 뼈를 돌려 걸음을 만든다: 대각선 다리끼리(앞 왼쪽과 뒤 오른쪽, 앞 오른쪽과 뒤 왼쪽) 함께 딛고, 몸이 살짝 오르내리고,
  꼬리를 흔들고, 고개를 천천히 돌린다. 동작 파일은 없다. 부딪히면 '산책하던 강아지'. 굴러 넘어지지 않고 놀라 펄쩍 뛰었다 내려앉는다.
- **목줄** — 빨간 선(점 12개). 짐이 없는 손(가방 든 사람은 오른손, 아니면 왼손)에서 목걸이까지 매 프레임 다시 놓고, 둘 사이가 가까울수록 더 처진다.
  사람이나 강아지가 부딪혔거나, 둘 중 하나가 사라졌거나, 150m보다 멀면 감춘다.
- **걷는 띠**(`walkBand`) — 사람(한쪽 0.22m), 로봇(0.3m), 건물 쪽으로 비킨 강아지가 아무것도 뚫지 않게 정했다: 오른쪽 6.15~6.9m와 8.05~8.45m, 왼쪽 -17.2~-15m.
  가로수(x 9.3, -18.2) 줄기는 굵기가 0.34m까지, 차도 쪽으로 0.24m까지 기울고, 횡단보도 신호등 기둥이 x 5.6(보행 신호등 5.8)에 선다.
  예전 띠(5.7~6.9m, 8.05~8.75m, -17.5~-15m)는 끝에서 걷던 사람이 가로수 줄기나 신호등 기둥을 스쳐 지나갔다(강아지가 생기며 눈에 띄었다).
  게임을 자동주행으로 돌리며 프레임마다 사람·강아지·로봇과 고정물의 부딪힘 상자(가로수는 그려진 줄기 굵기)를 견주어, 고친 뒤 두 판(약 3.3km, 사람 163명, 강아지 9마리, 로봇 14대)에서 겹친 적이 없음을 확인했다.

### 설정과 고친 것

- **카페 테라스** — `ORM=1 HEIGHT=2.45`. 6천 개를 정했지만 7천 3백 개에서 멈춘다.
- **배달 로봇** — `ORM=1 HEIGHT=0.9`. 앞이 +z로 나와 돌리지 않는다. 3천 개를 정했지만 4천 4백 개에서 멈춘다.
- **전기차 충전기** — `ORM=1 HEIGHT=1.75`. 화면에 작은 글자 줄 몇 개와 흰 막대가 그려져 있었다. 화면 판이 큰 삼각형 몇 개라 `PAINT`로 칠하면 판 둘레의
  초록 테와 몸통까지 함께 칠해져, 텍스처 위 사각형을 직접 칠하는 `UVPAINT`를 새로 만들어 검게 칠했다. 거칠기·금속 그림에도 글자 줄이 있어 둘레의 값으로 채운다.
- **고양이** — `HEIGHT=0.36`. 앉은 모습 그대로 쓴다. 3천 개를 정했지만 4천 6백 개에서 멈춘다.
- **강아지** — 원본이 몸통 축에서 36° 돌아 나와 `TURN=36`으로 바로 세웠다(점들의 주축을 재어 찾음). Tripo 리깅은 쓰지 않고 고라니처럼 `BONES`로 뼈 14개
  (뿌리, 엉덩이, 가슴, 목, 머리, 꼬리, 다리마다 둘)를 넣었다. 털을 따라 텍스처 이음새가 많아 `LockBorder`로는 1만 1천 개 아래로 줄지 않는다.
  가벼운 것은 `FLAGS=Permissive ERR=.04`로 4천 2백 개까지 줄였다(자세한 것과 나란히 찍어 보아 텍스처 번짐이 없다). 자세한 것은 `HDERR=.02`로 덜 줄인다.
- **화단** — 만들었지만 쓰지 않았다. 콘크리트 통에 검은 얼룩이 크게 번지고 회양목이 뾰족한 덩어리로 나왔다. 게임은 코드로 만든 화단을 그대로 쓴다.

새로 생긴 설정(`build.mjs` 맨 위에도 있다):

- `UVPAINT="u0,v0,u1,v1#rrggbb;..."` — 텍스처 위의 사각형(0~1, v는 위에서 아래로)을 그 색으로 칠한다. 노멀은 평평하게, 거칠기·금속은 사각형 바로 둘레 텍셀의 가운뎃값으로 채운다.
  표시가 있는 판을 덮는 큰 삼각형 몇 개가 그 둘레까지 덮어 `PAINT`를 쓸 수 없는 곳(충전기 화면의 글자 줄).
- `HDERR` — `make.sh`가 자세한 것에만 쓰는 오차 한도(없으면 `ERR`). 가벼운 것은 많이, 자세한 것은 덜 줄일 때(강아지).

### 만든 글 (보도의 것들)

모두 HD 모델(v3.5), 텍스처·PBR 켬, 그림자 빼기(delight) 켬. 2048px로 내보냈다. 면 한도는 테라스 10만, 화단·로봇·강아지 8만, 충전기·고양이 6만 개.

카페 테라스:

```
An outdoor cafe terrace set standing on the ground as one model: a small round bistro table with a light grey stone top and a dark metal pedestal base, two matching dark metal bistro chairs with woven rattan seats and backs facing each other across the table, and a large square cafe parasol of plain cream canvas fully open above the table on a straight wooden pole through the middle of the table. About 2.5 metres tall and 2.5 metres wide. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, menu, sign, cup, plate, food, person, platform, pedestal slab, ground, floor tiles, grass, closed parasol, folded umbrella, round parasol, fringe, multiple tables, sofa, cushions, broken`

배달 로봇:

```
A small six-wheeled autonomous sidewalk delivery robot standing on the ground: a compact rounded white box body about 70 cm long, 55 cm wide and 60 cm tall with a closed lid on top, a dark glossy sensor band across the front with a few small round camera lenses, a light grey bumper strip around the bottom, small orange indicator lights at the corners, six small black rubber wheels, three on each side, and a thin whip antenna with a small orange safety flag at the back. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, QR code, sticker, brand mark, watermark, screen, display, face, eyes, mouth, cartoon, toy, legs, arms, person, platform, pedestal, ground, grass, four wheels, tracks, broken`

전기차 충전기:

```
A modern electric vehicle charging station for a city kerbside as one clean model standing on the ground: a slim tall rounded white post about 1.6 metres tall on a small grey base, a dark glossy front panel near the top, a thin green status light strip down its front edge, and a thick black charging cable coiled on a side hook with the charging plug resting in a holster. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no letters, no numbers, no screens with text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, screen text, sticker, QR code, car, person, platform, pedestal slab, ground, grass, broken, multiple chargers, petrol pump, fuel nozzle`

고양이:

```
A domestic cat sitting upright on the ground, as one clean realistic model: an orange and white tabby with short fur, tail wrapped around its front paws, ears up, green eyes looking forward. About 30 cm tall. Realistic high quality game animal, clean smooth shapes, natural colours, soft even lighting. No text, no logos, no collar.
```

빼 달라고 한 것: `text, logo, collar, clothes, person, platform, pedestal, ground, grass, lying, standing, multiple cats, cartoon, chibi, big head, deformed`

강아지:

```
A small white Maltese dog standing on all four legs in a natural neutral pose, legs straight and slightly apart, head up looking forward, tail curled up over its back. Soft fluffy white fur trimmed short and neat, round dark eyes, a small black nose, a thin red collar. About 30 cm tall at the shoulder. Realistic high quality game animal, clean smooth shapes, natural colours, soft even lighting. No text, no logos, no tags, no clothes.
```

빼 달라고 한 것: `text, logo, tag, clothes, sweater, leash, person, platform, pedestal, ground, grass, sitting, lying, running, open mouth, tongue, multiple dogs, cartoon, chibi, big head, extra legs, deformed`

화단 (쓰지 않은 것):

```
A long rectangular precast concrete street planter standing on the ground: a smooth light grey concrete trough about 2.4 metres long, 0.8 metres wide and 0.6 metres tall with crisp straight edges, filled with dark soil and planted with a neat row of low rounded trimmed boxwood shrubs with small leaves. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, graffiti, flowers, tree, tall plants, palm, cactus, bench, seat, person, platform, pedestal, ground, grass lawn, pots, broken, cracked, moss, dirt stains`

## 로비 가구 (소파·카페 탁자 세트·에스프레소 머신·조형물)

| 모델 | 파일 이름 | 삼각형 (가벼운 것 / 자세한 것) | 색·노멀 | 거칠기 | 설정 |
|---|---|---|---|---|---|
| 라운지 소파 (3인용) | `sofa` | 4천 / 1만 | 512 / 1024px | 256 / 512px | `lobby/sofa.env` |
| 카페 탁자 세트 (둥근 탁자, 의자 둘) | `cafeset` | 5천 / 1만 2천 | 512 / 1024px | 256 / 512px | `lobby/cafeset.env` |
| 에스프레소 머신 (2그룹) | `espresso` | 4천 7백 / 1만 | 512 / 1024px | 256 / 512px (`_orm`: 거칠기와 금속) | `lobby/espresso.env` |
| 강철 리본 조형물 | `sculpture` | 5천 / 1만 2천 | 512 / 1024px | 256 / 512px (`_orm`) | `lobby/sculpture.env` |

파일 꼴은 거리 소품과 같다. 넷을 합쳐 내려받는 양은 가벼운 것 약 0.77MB, 자세한 것 약 1.9MB다(글자로 담은 GLB 포함).
게임이 시작된 뒤에 따로 받는다(`js/main.js` `LOBBY_N`). 시작 화면은 이것을 기다리지 않고, 다 받기 전에 들어간 건물은 코드로 그린 상자 가구를 쓴다.

```bash
./make.sh sofa <내보낸 소파.glb>      # cafeset, espresso, sculpture도 같다
```

### 게임에서

- **사무실 로비**(`js/lobby.js` `office`) — 소파 둘이 LED 벽을 바라본다(모델의 앞이 +x라 상자 소파보다 90° 더 돌린다).
  홀 가운데 조형물은 1.45배(2.3m)로 키워 낮은 받침대(1.2×0.45m) 위에 세우고 천천히 돈다(초당 0.22라디안).
- **카페**(`cafe`) — 탁자 다섯 자리에 탁자 세트를 놓는다. 의자가 z로 마주 보게 나와 90° 돌려, 의자가 탁자 양옆(x)에 오게 했다.
  에스프레소 머신은 벽을 따라 새로 둔 뒤쪽 조리대(6×0.9×0.7m) 위에 그룹헤드를 손님 쪽(+z)으로 두고, 바리스타 한 명이 비스듬히 마주 보고 선다.
  예전에는 앞 계산대 위에 상자로 그린 머신이 있었다.
- 부딪힘 상자는 모델을 놓은 자리의 바닥 모양(돌린 뒤의 상자)에 5cm를 더한 것이다. 조형물은 받침대가, 에스프레소 머신은 조리대가 막는다.
- 모델마다 지오메트리 하나와 재질 하나를 모든 방이 같이 쓴다. 방을 지을 때 다시 만들지 않고, 방을 허물 때 지우지 않는다(`shared`).

### 설정과 고친 것

- **소파** — `HEIGHT=0.82`. 앞이 +x로 나온다.
- **카페 탁자 세트** — `HEIGHT=0.88`. 금속 채널이 거의 비어(가장 큰 값 98, 평균 3.5) `_orm` 대신 거칠기만 쓴다.
- **에스프레소 머신** — `ORM=1 HEIGHT=0.55`. 옆판에 글자 하나가 든 작은 네모 엠블럼이 눌려 있어 `UVPAINT`로 둘레 색(#c1bab1)을 칠해 지웠다(노멀의 돋을새김도 평평하게).
  앞(그룹헤드)이 +x로 나온다. 너비 0.5m, 깊이 0.67m.
- **조형물** — `ORM=1 HEIGHT=1.6`. 금속 채널 평균 243으로 거울 같은 강철이다.
- **안내 데스크** — 만들었지만 쓰지 않았다. 흰 통 위에 참나무 판자 두 장을 얹은 낮은 화분처럼 나왔다. 글을 고쳐 다시 만들려 했지만 크레딧이 떨어져
  만들지 못했다(`insufficient_balance`). 게임은 코드로 그린 데스크를 그대로 쓴다.
- 화분은 만들지 않았다. 로비는 이미 Poly Haven의 화분 스캔(`potted_plant`, CC0)을 쓴다.

### 만든 글 (로비 가구)

모두 HD 모델(v3.5), 텍스처·PBR 켬, 그림자 빼기(delight) 켬. 2048px로 내보냈다. 면 한도는 소파·탁자 세트·데스크 8만, 에스프레소 머신·조형물 6만 개.

소파:

```
A modern three-seat lounge sofa for an office lobby, standing on the ground as one clean model: a low wide box-shaped frame upholstered in soft charcoal grey woven fabric, three plump seat cushions and three back cushions with neat seams, square armrests on both ends, and short slim light oak wooden legs. About 2.4 metres long, 0.9 metres deep and 0.8 metres tall. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, label, tag, pillows, throw blanket, person, platform, pedestal, rug, floor, ground, coffee table, lamp, sectional, L-shaped, recliner, leather, broken, stains`

카페 탁자 세트:

```
An indoor cafe table set standing on the ground as one model: a small round wooden cafe table about 75 centimetres tall with a warm oak top and a single dark metal pedestal base, and two matching simple wooden cafe chairs with curved backrests, placed on opposite sides of the table facing each other. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, menu, cup, plate, food, vase, flowers, person, platform, pedestal slab, rug, floor, ground, parasol, umbrella, multiple tables, sofa, cushions, broken`

에스프레소 머신:

```
A professional two-group espresso machine for a cafe counter as one clean model: a wide box-shaped body of brushed stainless steel with softly rounded edges, two group heads at the front each holding a portafilter with a black handle, a steam wand on each side, a few round black control knobs and plain round buttons, a drip tray grille at the bottom, and a row of small white ceramic cups resting upside down on the flat top. About 80 centimetres wide and 50 centimetres tall. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no letters, no numbers, no badges, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, badge, emblem, nameplate, watermark, screen, display, digital readout, pressure gauge, gauge numbers, coffee grinder, counter, table, person, platform, pedestal, ground, broken, rust, retro chrome dome`

조형물:

```
An abstract modern art sculpture for a corporate lobby as one clean model: a tall flowing loop of a single polished stainless steel ribbon that twists and folds over itself in smooth curves, with a mirror-like reflective metal finish, standing on a small square base. About 1.6 metres tall. Realistic high quality game asset, clean smooth shapes, soft even lighting. No logos, no text, no letters, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, watermark, plaque, human figure, animal, face, statue, bust, person, ground, floor, multiple pieces, broken, rust`

안내 데스크 (쓰지 않은 것):

```
A modern office lobby reception desk standing on the ground as one clean model: a long straight counter about 3.5 metres long and 1.1 metres tall, with a smooth seamless white front panel, a raised light oak wooden top ledge for visitors, a lower work surface behind it, and a thin warm white light strip running along the base of the front panel. Realistic high quality game asset, clean smooth shapes, natural colours, soft even lighting. No logos, no text, no letters, no brand marks anywhere.
```

빼 달라고 한 것: `logo, text, letters, numbers, brand mark, sign, signage, nameplate, watermark, computer, monitor, keyboard, phone, chair, person, plants, flowers, platform, pedestal, ground, floor, curved desk, round desk, broken`

## 길가 풀 카드 (Poly Haven)

길가·공원·언덕의 풀포기는 십자로 엇갈린 카드 두 장이다(`js/city.js` `flora`의 `tuft`). 카드 그림은 4×2칸 한 장으로, 칸마다
0 보통 덤불, 1 키 큰 덤불, 2 낮고 빽빽한 덤불, 3 마른 잎 섞인 덤불, 4 흰 꽃, 5 노란 꽃, 6 키 큰 마른 풀, 7 넓은 잎 잡초다.
이 그림을 Poly Haven의 [grass_medium_02](https://polyhaven.com/a/grass_medium_02)(CC0, 실제 풀을 스캔한 모델)로 그린 것이 `assets/tex/tufts_diff.jpg`(색, 1024×512),
`assets/tex/tufts_alpha.png`(잎 모양, 8비트 흑백)다. 두 파일을 읽지 못하면 게임은 코드로 그린 예전 그림(`js/tex.js` `tufts()`)을 쓴다.
Tripo는 쓰지 않았다. 풀잎은 얇고 수가 많아, 모델을 그대로 세우면(포기마다 삼각형 수천 개) 같은 양으로는 성기고 가늘게 보였다.

```
node grasscards.mjs <grass_medium_02.gltf> <alpha_1k.png> <dry_diff_1k.jpg> <만들 폴더>
```

- 받는 것: 1k glTF(`.gltf`, `.bin`, `textures/`의 diff)와 따로 받는 Alpha 1k png, dry_diff 1k jpg.
- 풀포기 수십 개를 칸마다 다른 크기·모양·마른 잎 비율의 덤불로 모아, 옆에서 9° 위로 본 모습을 직교 투영으로 찍는다(칸 하나를 1024²로 찍어 256²로 줄인다).
- 빛은 넣지 않고 색만 쓴다(뿌리 쪽과 뒤쪽 잎은 어둡게). 게임이 카드를 땅처럼 비춘다.
- 잎 밖은 가까운 잎 색으로 채운다(멀리서 밉맵이 섞일 때 가장자리가 검게 번지지 않게).
- 잡초 칸은 게임의 그림을 두 배 곱게 그려 그대로 쓴다(`tufts(2)`). 꽃 두 칸은 꽃만 그린 그림(`tufts(2, true)`)을 낮은 풀 덤불 위에 얹는다.

빽빽한 카드는 화면 공간 음영(AO)이 벽으로 여겨 덤불 둘레 땅을 까맣게 칠했다. 그래서 카드는 단단한 것들 다음 맨 마지막에 그리고(`renderOrder` 9),
첫 카드를 그리기 직전의 깊이를 떼어 음영에 쓴다(`js/gfx.js` `holdDepth`). 컴퓨터는 길가 풀을 휴대폰보다 빽빽하게 심는다(`js/main.js` `floraAt`, `knollAt`).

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
뒤에 `#rrggbb`를 붙이면 그 색으로 칠하고, 앞에 `box:`를 붙이면 공·달걀 대신 상자 `x0,y0,z0,x1,y1,z1`다(위 "거리 소품").
노멀 맵의 돋을새김도 평평하게 지운다.

지운 것:

- 택시: 앞 그릴의 엠블럼, 트렁크의 엠블럼(흰 뚜껑 아래 검은 띠에 걸쳐 있어 `@`로 검은 띠의 색을 정함)
- 버스: 앞면 가운데와 그 아래의 엠블럼 둘, 앞 행선지 판(검은 판) 왼쪽 끝의 작은 금색 표시
- 승용차 여섯 종 모두: 바퀴 가운데 휠 캡의 표시 넷
- 전기 SUV: 앞 가운데와 뒷문의 엠블럼(뒷문 것은 돋을새김이라 `FLAT`으로도 누름), 뒷문 양쪽의 작은 표시 둘
- 전기 세단: 앞과 트렁크의 엠블럼(둘 다 돋을새김). 앞 범퍼 아래 띠는 `KEEP`으로 도장에서 뺐다
- 대형 SUV: 뒷문의 엠블럼(돋을새김)
- 소형차: 뒷문에 글자처럼 보이는 돋을새김 셋, 옆면 앞쪽의 표시 둘(모두 돋을새김)
- 승합차: 앞 그릴 가운데의 엠블럼(돋을새김, `:z`로 누름, 그릴 살의 어두운 색으로 칠함)
- 1톤 트럭: 휠 캡 말고는 없었다

### 바퀴

- 킥보드 바퀴는 돌지 않는다. 몸체와 한 메시다. 생성 모델은 한 덩어리로 나와서 타이어가 맞닿은 부분(포크, 흙받이 지지대)과 붙어 있어, 바퀴만 잘라 돌리면 잘린 자리 틈으로 배경이 비쳤다.
  이 모델의 바퀴는 무늬 없는 검은 원이라 돌든 서 있든 똑같이 보인다. 휠 캡처럼 도는 게 보이는 무늬가 있는 모델을 쓰게 되면 그때 바퀴를 따로 떼는 방법을 다시 찾아야 한다.
- 택시·버스·승용차 바퀴는 휠 아치 안에 떨어져 서 있어 떼어 낼 수 있다(`CUT=1`). 파일 안에서 `wheel0`~`wheel3` 노드가 축 자리에 있고, 그 아래 `wheelK_mesh`가 바퀴 메시다. 게임이 이 노드를 속도에 맞춰 돌린다.
- 배달 오토바이 바퀴도 떼어 냈다(`wheel0` 앞, `wheel1` 뒤). 타이어와 림만 잘려 나오고 앞 포크와 흙받이는 몸체에 남는 것을 바퀴만 빨갛게 칠해 찍어 확인했다.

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

택시·버스·승용차:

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
| `white` | 승용차 도장의 평균 색(선형 RGB). 위 "승용차 색" |

게임(`js/actors.js`의 `modelVehicle`)은 이 값으로:

- 번호판 자리에 번호판(택시·버스는 노란 영업용, 승용차는 흰 자가용, 번호는 무작위)을, 표시등 상자 자리에 불이 들어오는 TAXI 표시등을 얹는다.
- 승용차는 `height`로 부딪힘 높이를 잰다(점프로 넘을 수 있는지). 길이와 너비는 택시와 같다.
- 버스 앞·뒤·옆에 노선 번호 LED를 얹고, 밤에는 창 띠를 안에서 밝힌다.
- 밤에 전조등·후미등 자리에 빛 번짐을 얹고, 택시는 차로를 바꿀 때 방향지시등을 깜빡인다.

배달 오토바이는 바퀴 자리만 파일에서 읽는다. 탄 사람의 엉덩이·발·손이 갈 자리(`js/actors.js` `modelBike`의 `seat`)는 모델을 옆·앞에서 찍은 그림에서 읽어 적었다.
짐상자 양옆과 뒤에 '배달' 글씨를 게임이 얹는다(모델의 짐상자는 무늬 없는 검은 상자다).

## 글자·상표 확인

게임 어디에도 실제 상호나 로고를 쓰지 않는다. 글에서 로고·글자·엠블럼·번호판을 빼 달라고 했고, 변환 뒤 텍스처를 원래 크기로 보고(2048px는 넷으로 나눠) 모델을 앞·뒤·옆에서 가까이 렌더링해서 확인했다.

- 엠블럼처럼 보이는 것은 위 `PAINT`로 지웠다. 남은 것은 등 안쪽 반사판, 통풍구 줄, 바퀴 볼트 같은 무늬뿐이다.
- 택시 앞 범퍼 아래 양쪽 모서리에 글자처럼 보이는 작은 줄무늬가 있는데, 읽히는 글자는 아니다.
- 번호판, TAXI 표시, 노선 번호, '배달' 글씨는 모델에 그려진 것이 아니라 게임이 그 위에 그린다. 번호와 노선은 지어낸 것이다.
- 승용차 여섯 종과 배달 오토바이도 텍스처를 원래 크기로(2048px는 넷으로 나눠) 모두 봤다. 남은 글자나 로고는 없다. 엠블럼 자리는 위 `PAINT`·`FLAT`으로 지웠다.
- 승용차는 실제 차종을 따라 하지 않는다. 글에 "실제 차종이 아닌 일반적인 디자인"이라고 적었고, 상표나 차종 이름은 글에도 게임에도 쓰지 않는다.
- 거리 소품 여섯 가지도 모든 텍스처(색·노멀·거칠기·금속)를 원래 크기로(2048px는 넷으로 나눠) 봤다. 글자 같은 무늬는 가로등 헤드 아랫면과 자전거 다운튜브의 초록 띠에 있어 칠해 지웠다.
  정류장 표지('판교역 정류장'), 도착 안내판(지어낸 노선 번호), 포스터는 게임이 그 위에 그린다. 포스터는 실제 상호가 없는 지어낸 것이다.

- 볼라드, 라바콘, 공사 펜스, 점프대, 고라니, 아이템 셋도 모든 텍스처를 원래 크기로 봤다. 글자나 로고는 없다. 노멀 그림에는 텍스처 이음새의 선만 있다.
- 카페 테라스, 배달 로봇, 전기차 충전기, 고양이, 강아지도 모든 텍스처를 원래 크기로 봤다. 충전기 화면의 글자 줄과 흰 막대는 `UVPAINT`로 칠해 지웠다.
  나머지에는 글자나 로고가 없다. 파라솔은 무늬 없는 크림색 천이고, 로봇에는 글자·QR 코드·스티커가 없다.
- 소파, 카페 탁자 세트, 에스프레소 머신, 조형물도 모든 텍스처를 원래 크기로 봤다. 에스프레소 머신 옆판의 작은 네모 엠블럼은 `UVPAINT`로 칠해 지웠다.
  컵 받침 격자와 단추는 무늬 없는 모양 그대로다. 나머지에는 글자나 로고가 없다.

도구는 글자를 찾아 주지 않는다. 모델을 새로 만들거나 텍스처 크기를 바꾸면(작은 무늬가 새로 보일 수 있다) 다시 확인해야 한다.

## 한계

- 킥보드 바퀴가 돌지 않는다(위 설명). 한 덩어리 메시라 핸들이 좌우로 꺾이지 않는다. 게임은 킥보드 전체를 기울여 방향을 튼다.
- 택시·버스·승용차 앞바퀴가 좌우로 꺾이지 않는다. 문이 열리지 않는다. 배달 오토바이 핸들도 꺾이지 않는다.
- 줄이면서 작은 부품(브레이크 레버, 거울, 와이퍼)이 뭉툭해졌다. 가벼운 버전은 가까이서 보면 차체 면이 조금 울퉁불퉁하다.
