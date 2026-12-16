# 탈것 모델 만들기 (킥보드·택시·버스·승용차·배달 오토바이)

라이더가 타는 공유 킥보드, 길 위의 택시·빨간 광역버스·승용차 여섯 종·배달 오토바이는 3D 생성 도구 **Tripo**로 만든 모델이다.
내보낸 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다. 승용차와 배달 오토바이는 `make.sh`가 모델마다 정해 둔 설정(`cars/<이름>.env`)을 읽어 한 번에 바꿔 넣는다.
모델 파일이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 탈것을 대신 쓴다(`js/actors.js`).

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

- 변환할 때 `TINT=1`이면 도장이 보이는 텍셀(밝고 색이 거의 없는 곳)을 찾아 `_orm.jpg` 빨강 채널에 255로 적는다. 바퀴, 등 둘레(`LAMPR`, 반지름 0.16m 공), `KEEP` 자리는 뺀다.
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

도구는 글자를 찾아 주지 않는다. 모델을 새로 만들거나 텍스처 크기를 바꾸면(작은 무늬가 새로 보일 수 있다) 다시 확인해야 한다.

## 한계

- 킥보드 바퀴가 돌지 않는다(위 설명). 한 덩어리 메시라 핸들이 좌우로 꺾이지 않는다. 게임은 킥보드 전체를 기울여 방향을 튼다.
- 택시·버스·승용차 앞바퀴가 좌우로 꺾이지 않는다. 문이 열리지 않는다. 배달 오토바이 핸들도 꺾이지 않는다.
- 줄이면서 작은 부품(브레이크 레버, 거울, 와이퍼)이 뭉툭해졌다. 가벼운 버전은 가까이서 보면 차체 면이 조금 울퉁불퉁하다.
