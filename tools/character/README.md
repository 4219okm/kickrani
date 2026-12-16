# 주인공 캐릭터 만들기

주인공(킥보드 타는 판교 개발자)은 3D 생성 도구 **Tripo**로 만든 모델이다. 생성·리깅한 모델을 이 폴더의 `build.mjs`로 게임 형식으로 바꿔 넣는다.
행인은 지금도 코드로 만든다(`js/people.js`).

게임이 읽는 결과물은 네 파일이다.

| 파일 | 내용 |
|---|---|
| `assets/bin/hero.glb.txt` | 뼈대 25개 + 스킨드 메시(삼각형 2만 개). GLB를 base64 글자로 담은 것 |
| `assets/tex/hero_diff.jpg` | 색 (1536px) |
| `assets/tex/hero_nor.jpg` | 노멀 (1024px) |
| `assets/tex/hero_rough.jpg` | 거칠기 (512px) |

이 파일들이 없거나 읽기에 실패하면 게임은 코드로 만든 예전 라이더를 대신 쓴다.

## 만드는 순서

1. **생성** — Tripo에서 글로 모델을 만든다(HD, 텍스처·PBR 켬). 자세는 팔을 옆으로 뻗은 T자, 탈것 없이 사람만.
2. **리깅** — Tripo의 자동 리깅을 Mixamo 규격으로 돌린다. 뼈 이름이 게임 뼈대와 같아진다.
3. **내보내기** — 리깅된 모델을 GLB로 받는다. 원본 GLB는 저장소에 넣지 않는다(`assets/char/`는 `.gitignore`). Tripo 보관함에 남아 있다.
4. **변환** — 아래 명령으로 게임 형식으로 바꾼다.

```bash
cd tools/character && npm install
ERASE="dark:-0.03:0.125:1.17:1.232:-0.32:-0.15;flat@disc:0.088:1.38:0.026:-0.32:-0.15;odd:-0.215:-0.145:1.215:1.305:-0.01:0.1" \
  node build.mjs <리깅된 모델.glb> ../../assets/bin/rig.glb.txt out hero 20000
cp out/hero.glb.txt ../../assets/bin/ && cp out/hero_*.jpg ../../assets/tex/
```

`ERASE` 값은 지금 모델 전용이다(아래 "글자·상표 지우기"). 모델을 새로 만들면 다시 정해야 한다.

### 지금 모델을 만든 글

```
A very handsome young Korean man in his late twenties, full body 3D game character standing upright in a T-pose with arms straight out to the sides and legs slightly apart, facing forward. Tall, lean, athletic build with realistic adult proportions about eight heads tall, long legs, broad shoulders, small head. Handsome face like a Korean drama lead actor: slim oval face, sharp defined jawline, straight nose, bright almond-shaped eyes with clear eyelids, neat dark eyebrows, clear smooth skin, gentle confident smile. Stylish short black hair with a side-swept fringe showing under the front of the helmet and neatly trimmed sides. He wears a sleek lime-green urban bicycle helmet with a thin black chin strap, a lime-green zip-up hoodie over a white t-shirt, a blue lanyard around the neck holding a plain blank white ID card, slim dark navy jeans with rolled cuffs, clean white sneakers, and a charcoal grey backpack with lime-green trim. Appealing semi-realistic stylized look of a high quality modern game hero, clean smooth shapes, vivid colors, soft even lighting. No glasses, no logos, no text, no brand marks anywhere.
```

빼 달라고 한 것: `glasses, sunglasses, goggles, logo, text, letters, numbers, brand mark, watermark, scooter, bicycle, vehicle, base, platform, pedestal, weapon, child, chibi, big head, short legs, cartoon dot eyes, beard, mustache, hat, cap, mask, extra limbs, extra fingers, floating parts, ugly, deformed face, asymmetrical eyes`

## 변환이 하는 일

Tripo가 준 모델은 뼈 이름만 같고 나머지는 게임 뼈대와 다르다. 뼈마다 축 방향이 다르고, 다리를 벌리고 서 있고, 손바닥이 앞을 본다.
게임의 걷기 동작과 킥보드 자세(IK)는 "모든 뼈가 쉬는 자세에서 세계 축과 나란하다"는 전제로 만들어져 있어서 그대로는 쓸 수 없다. 그래서:

1. **세우기** — 모델을 +z를 보게 돌리고 바닥에 세운 뒤, 다리를 폈을 때 골반 높이가 게임 뼈대와 같아지도록 키운다.
2. **뼈대 새로 놓기** — 게임이 쓰는 뼈 25개만 남기고, 모델의 뼈 길이를 게임 뼈대의 쉬는 방향대로 놓는다.
3. **다시 묶기** — 각 뼈를 모델의 실제 팔다리 방향에 맞춘 상태로 메시에 묶는다. 그러면 쉬는 자세에서 메시가 게임 뼈대의 자세(다리 모으고, 발끝 앞으로, 손바닥 아래로)로 펴진다. 게임의 동작과 자세 계산은 손대지 않아도 된다.
4. **손** — 손가락을 가볍게 쥔 모양으로 말아 굳히고 손 뼈 하나에 붙인다(게임에는 손가락 뼈가 없다). 발끝도 발가락 뼈에 붙인다.
5. **줄이기** — 삼각형을 2만 개로 줄인다(원본은 약 29만 개). 좌표는 정수로 줄여 담는다(`KHR_mesh_quantization`).
6. **텍스처** — 크기를 줄여 jpg로 쓴다. 거칠기는 묶음 텍스처의 초록 채널만 뽑는다.

## 게임이 읽는 치수

`Armature` 노드의 `extras.figure`에 들어간다. 단위는 미터, 쉬는 자세 기준.

| 값 | 뜻 |
|---|---|
| `height` | 키. 게임은 이 값으로 라이더 키(1.7m)에 맞춰 줄인다 |
| `hip`, `ankle` | 골반·발목 높이 |
| `leg` | 허벅지 + 정강이 길이. 킥보드 위에서 무릎이 굽는 정도를 맞춘다 |
| `arm` | 아래팔 + 손 |
| `grip` | 핸들이 쥔 손의 어디에 오는지: 가운뎃손가락 뿌리 관절에서 손목 쪽으로 얼마, 손바닥 쪽으로 얼마, 손이 아래로 기우는 각(rad) |

`grip`은 눈으로 맞춘 값이다. `GRIP="뒤,아래,기울기"`로 바꿀 수 있다. 손목이 아니라 손가락 관절을 기준으로 삼는 이유: 자동 리깅이 왼손목과 오른손목을 서로 다른 자리에 놓기 때문이다.

## 글자·상표 지우기

게임 어디에도 실제 상호나 로고를 쓰지 않는다. 글에서 로고·글자를 빼 달라고 해도, 생성된 모델에 글자처럼 보이는 꼬리표나 무늬가 붙어 나올 수 있다.
지금 모델에서는 가방의 꼬리표와 둥근 배지, 후드 옆구리의 작은 라벨이 그랬고, `ERASE`로 주변 색으로 덮었다.

- `ERASE`는 상자 여러 개를 `;`로 잇는다. 좌표는 변환 뒤 모델 기준 미터(x 왼쪽·오른쪽, y 높이, z 앞뒤)다. 상자 안에 중심이 있는 삼각형을 텍스처에서 찾아 칠한다.
  - `dark:x0:x1:y0:y1:z0:z1` — 어두운 바탕 위의 밝은 획을 바탕색으로
  - `odd:...` — 바탕과 색이 다른 부분을 바탕색으로
  - `flat:...` — 상자 전체를 바탕색으로. `flat@disc:cx:cy:r:z0:z1`은 둥근 영역
- 어디에 있는지 찾을 때는 `MAP="x0:x1:y0:y1:z0:z1:step"`을 주면 그 상자 안의 밝은 부분을 글자 그림으로 찍어 준다.
- 지운 뒤에는 앞·뒤·옆에서 가까이 렌더링해서 글자나 로고처럼 보이는 것이 남지 않았는지 눈으로 확인한다.

## 한계

- 손가락·얼굴 표정은 움직이지 않는다(뼈가 없다).
- 삼각형을 줄이면서 얼굴과 손의 잔주름은 노멀 텍스처에만 남는다.
- 생성 모델이라 좌우가 완전히 대칭은 아니다(손목 위치, 소매 길이 등).
