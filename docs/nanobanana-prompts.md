# 나노바나나 이미지 요청 프롬프트

킥라니에 넣으면 좋은 이미지와, 그대로 붙여넣어 쓸 수 있는 프롬프트입니다.

## 공통 규칙

- 모든 프롬프트 끝에 아래 **공통 스타일 문구**를 붙이면 그림체가 통일됩니다.
- 실제 브랜드 로고, 실존 인물 얼굴, 실제 상호는 넣지 않습니다. (프롬프트에 이미 "no real brand logos"가 들어 있습니다.)
- 글자는 AI가 자주 틀리므로, 한글 문구가 필요한 이미지는 **글자 없이** 받고 게임 코드에서 글자를 얹는 쪽이 안전합니다.
- 받은 파일은 `assets/img/` 에 아래 표의 파일명으로 넣어 주시면 바로 연결할 수 있습니다.

**공통 스타일 문구**

```
Stylized semi-realistic 3D game art, clean shapes, soft global illumination,
warm morning sunlight, slightly saturated colors, crimson red (#D81E4A) and
lime yellow (#D6F23A) accent colors, modern Korean tech district (Pangyo),
no real brand logos, no watermark, no text.
```

## 요청 목록

| # | 용도 | 파일명 | 비율 · 크기 |
|---|------|--------|-------------|
| 1 | 타이틀 화면 키아트 | `title.jpg` | 16:9 · 1920×1080 |
| 2 | 공유용 썸네일 (링크 미리보기) | `og.jpg` | 1.91:1 · 1200×630 |
| 3 | 앱 아이콘 / 파비콘 | `icon.png` | 1:1 · 1024×1024 |
| 4 | 로딩 화면 | `loading.jpg` | 16:9 · 1920×1080 |
| 5 | 게임오버 화면 | `gameover.jpg` | 16:9 · 1920×1080 |
| 6 | 백화점 광고판 4종 | `ad_1.jpg` ~ `ad_4.jpg` | 9:16 · 720×1280 |
| 7 | 가게 간판 배경 6종 | `shop_1.jpg` ~ `shop_6.jpg` | 3:1 · 1536×512 |
| 8 | 로비 미디어월 영상용 그림 | `ledwall.jpg` | 4:1 · 2048×512 |
| 9 | 버스 옆면 광고 | `busad.jpg` | 4:1 · 2048×512 |
| 10 | 아이템 아이콘 3종 | `item_coffee.png` 등 | 1:1 · 512×512 (투명 배경) |
| 11 | 구역 카드 10종 | `zone_01.jpg` ~ `zone_10.jpg` | 16:9 · 1280×720 |
| 12 | 먼 배경 스카이라인 | `skyline.png` | 4:1 · 4096×1024 (투명 하늘) |
| 13 | 이어 붙는 바닥 텍스처 | `tex_*.jpg` | 1:1 · 1024×1024 |
| 14 | 캐릭터 설정화 | `rider_sheet.jpg` | 16:9 · 1920×1080 |

---

### 1. 타이틀 화면 키아트 — `title.jpg`

```
Dynamic low-angle hero shot of a young office worker in a yellow hoodie and
yellow helmet riding a shared electric kick scooter at high speed down a wide
six-lane boulevard, glass office towers on both sides, a red city bus and
taxis blurred behind, coffee cup in a cup holder, motion blur streaks, morning
rush hour, lens flare from the low sun between buildings, sense of speed and
comedy, empty space in the upper third for a game logo.
```

### 2. 공유용 썸네일 — `og.jpg`

```
Wide banner composition: the same yellow-hoodie scooter rider seen from behind
in the lower left, weaving between a red bus and a white taxi, a pedestrian
overpass and glass department store ahead, bright sky, strong perspective lines
leading to the center, empty clean area on the right half for a title.
```

### 3. 앱 아이콘 — `icon.png`

```
App icon, rounded square, crimson red background with a subtle radial glow,
a single lime-yellow electric kick scooter seen from a three-quarter front
angle, leaning into a turn, small speed lines behind it, bold simple shapes,
thick clean silhouette readable at 48 pixels, centered, no text.
```

### 4. 로딩 화면 — `loading.jpg`

```
Quiet early-morning scene outside a modern subway station entrance with a
glass canopy, a row of parked lime-yellow shared kick scooters on the sidewalk,
one scooter in front with its headlight on, empty wide road, soft fog, pastel
sunrise sky, calm mood before the rush, large empty sky area in the top half.
```

### 5. 게임오버 화면 — `gameover.jpg`

```
Comedic aftermath: a lime-yellow kick scooter lying on its side on a brick
sidewalk, a spilled iced coffee cup next to it, a yellow helmet rolling away,
an orange traffic cone knocked over, a pigeon looking at the mess, slightly
desaturated colors, soft evening light, shallow depth of field, nobody hurt,
lighthearted tone.
```

### 6. 백화점 광고판 4종 — `ad_1.jpg` ~ `ad_4.jpg`

세로형 광고판입니다. 한 장씩 따로 요청하세요.

```
Vertical retail advertising poster for a fictional brand, minimal luxury
layout, single product centered on a solid color backdrop with soft studio
lighting, large empty area at the top. Product: [아래 중 하나].
```

- `a pair of white running sneakers` (배경: 민트)
- `a glass bottle of perfume with gold cap` (배경: 연분홍)
- `an iced coffee in a clear cup with condensation` (배경: 크림)
- `a wireless headphone, matte black` (배경: 진남색)

### 7. 가게 간판 배경 6종 — `shop_1.jpg` ~ `shop_6.jpg`

글자는 게임에서 얹으므로 **빈 간판**으로 받습니다.

```
Front-facing flat view of a Korean street-level shopfront, perfectly straight
orthographic framing, blank signboard band across the top with no letters,
large glass window showing a warm lit interior, awning, potted plants by the
door, evening interior glow. Shop type: [아래 중 하나].
```

- `specialty coffee cafe, wood and brick`
- `bakery with bread shelves`
- `convenience store, bright white lighting`
- `Korean fried chicken restaurant, red accents`
- `flower shop with buckets of flowers outside`
- `bookstore with tall shelves`

### 8. 로비 미디어월 — `ledwall.jpg`

```
Ultra-wide abstract digital art for a corporate lobby LED wall: flowing
ribbons of light and glowing particles forming gentle waves, deep navy
background, crimson and lime accent streaks, seamless left-to-right so it can
scroll in a loop, no text, no logos, high contrast, smooth gradients.
```

### 9. 버스 옆면 광고 — `busad.jpg`

```
Ultra-wide horizontal advertisement panel for the side of a city bus,
fictional energy drink, a tilted can with splashing liquid on the left third,
bold diagonal color blocks in lime and black, large clean empty area on the
right two-thirds, flat graphic style, no text, no real brand.
```

### 10. 아이템 아이콘 3종 — `item_coffee.png`, `item_battery.png`, `item_helmet.png`

화면 위 표시(HUD)와 획득 효과에 씁니다.

```
Single game pickup icon on a transparent background, glossy 3D render, soft
outer glow, slight top-down three-quarter angle, thick clean silhouette,
centered with padding. Object: [아래 중 하나].
```

- `iced americano in a clear takeout cup with a straw, warm golden glow`
- `green battery cell with a lightning bolt symbol, bright green glow`
- `yellow safety helmet with a cyan energy shield bubble around it, cyan glow`

### 11. 구역 카드 10종 — `zone_01.jpg` ~ `zone_10.jpg`

새 구역에 들어설 때 잠깐 보여 줄 그림입니다. 공통 틀에 장소 설명만 바꿉니다.

```
Cinematic establishing shot, wide angle, eye level from the middle of the
path, no people in the foreground, strong depth. Location: [아래 중 하나].
```

1. `modern subway station plaza with glass canopy entrance and bus stops`
2. `wide brick sidewalk lined with street trees beside a six-lane road`
3. `steel and glass pedestrian overpass crossing a boulevard`
4. `bright department store atrium with skylight, balconies and shopfronts`
5. `large zebra crossing with traffic lights between glass towers`
6. `tech campus street with tall glass office buildings and company plazas`
7. `city park with a winding red clay path, pond and green hills`
8. `riverside walking path along a small stream with reeds and footbridges`
9. `low-rise cafe street with terraces, string lights and brick buildings`
10. `new development district with cranes, construction fences and fresh asphalt`

### 12. 먼 배경 스카이라인 — `skyline.png`

```
Ultra-wide panoramic city skyline silhouette layer for a game background,
mid-rise and high-rise glass office buildings of varied heights, low green
mountains behind them, hazy atmospheric perspective, flat horizon line at the
bottom edge, transparent sky, seamless tiling left to right.
```

### 13. 이어 붙는 바닥 텍스처 — `tex_*.jpg`

```
Seamless tileable texture, top-down orthographic view, even flat lighting with
no shadows and no perspective, photorealistic surface detail. Surface:
[아래 중 하나].
```

- `tex_paver.jpg` — `grey and terracotta interlocking sidewalk paving blocks`
- `tex_asphalt.jpg` — `worn dark asphalt with fine cracks and patches`
- `tex_marble.jpg` — `polished beige marble floor tiles with thin joints`
- `tex_clay.jpg` — `red clay running track surface`
- `tex_deck.jpg` — `weathered wooden deck planks`

### 14. 캐릭터 설정화 — `rider_sheet.jpg`

3D 모델을 손볼 때 참고할 설정화입니다.

```
Character turnaround sheet on a plain light grey background: a young Korean
office worker, yellow hoodie, navy slacks, white sneakers, yellow helmet,
small backpack, employee lanyard, standing next to a lime-yellow electric kick
scooter. Front view, side view, back view and a three-quarter riding pose,
consistent proportions, clean stylized 3D look.
```

---

## 요청할 때 팁

- 한 번에 한 장씩 요청하고, 마음에 드는 첫 장을 올린 뒤 "이 그림체 그대로"라고 덧붙이면 나머지가 같은 느낌으로 나옵니다.
- 비율이 안 맞게 나오면 "aspect ratio 16:9" 처럼 비율을 프롬프트 맨 앞에 적어 주세요.
- 텍스처(13번)는 "seamless tileable"이 지켜졌는지 2×2로 이어 붙여 확인해 주세요.
