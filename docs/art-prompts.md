# 새 사건 4개 장면 그림 프롬프트 (Gemini)

미술관·야간 열차 그림(WU-16)과 같은 그림체로 다시 그리기 위한 글이다. **공통 머리말 + 장면** 순서로 이어 붙여 하나씩 새 채팅에 넣는다.
받은 그림은 `front/assets/scenarios/<사건 id>`로 넣고, 물건 위치가 달라지므로 `back/scenarios/<사건 id>.json`의 `closeups.rect`를 새로 맞춘다.
단서의 자세한 차이(글자, 나사, 얼룩)는 변형마다 달라서 그림에 그리지 않는다. 근접 사진 카드가 보여 준다.

## 공통 머리말

```text
Create one wide 16:9 landscape image. Style: hand-drawn detective graphic-novel illustration, confident dark ink line art with painterly digital coloring, mature noir mystery illustration (not childish, not flat vector art, not a photo, not 3D). Realistic proportions and true perspective, rich surface detail, cross-hatched shadows. Deep navy blue night light with warm amber lamp glow, moody shadows. No text, no letters, no logos, no watermark. No blood, not gory. Every object listed below must be clearly visible, separated from the others, not overlapping, and none of them at the very edge of the picture.
```

## old-bookshop — 문 닫은 헌책방

```text
Scene: inside an old secondhand bookshop after closing, one lamp lit, viewed from the entrance at eye level. LEFT: a wooden desk with an open ledger book, an old black rotary telephone, and two teacups on saucers, side by side with space between them, under a warm desk lamp. BACK: tall crowded wooden bookshelves up to the ceiling, with a round wall clock hanging between two shelves. CENTER FLOOR: a long wooden ladder lying fallen on the floorboards, with a few scattered books around it; behind the desk only the trousered legs and shoes of a fallen man are visible (no face). RIGHT: an antique glass display case with one rare old open book on dark red velvet inside. A narrow window shows a dark blue rainy alley.
```

## last-subway — 지하철역 대합실 (이 글만 단독으로 넣는다)

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a noir detective graphic novel: bold, clean black ink outlines of even thickness around every object and every person, simplified shapes, smooth flat gouache color fills with only two or three tones per surface, a few neat hatching strokes in the shadows. Large calm areas of plain color on walls and floor. No photographic texture, no grime, no grain, no noise, no haze, no depth-of-field blur, no realistic reflections (only a few simple painted light shapes on the floor), no 3D. Mature, not cute, not anime. Limited palette: deep navy blue and slate blue shadows, dark teal walls, warm brown wood, warm amber lamp light. No readable text, no letters, no numbers, no logos, no watermark. Scene: the hall of a subway station at night, outside the ticket gates, viewed at eye level from a slight distance. BACKGROUND: a row of ticket gates, and a wide staircase up to the rainy dark blue street; five ordinary passers-by in coats walking home, two with umbrellas, drawn with the same ink outlines, seen from behind or the side, not blocking any object. Three hanging amber lamps with simple cone-shaped light. OBJECTS, large, clearly outlined, separated from each other, none cut off by the picture edge: at left, a bank of slate-blue coin lockers with one door open; next to it a standing transit card machine with a softly glowing screen; in the middle, a brown wooden bench with a black long umbrella leaning against its side; right of the bench, a round metal trash bin; hanging from the ceiling, an electronic information board with plain glowing amber bars; on the floor in the front center, an employee ID card on a blue lanyard. No blood, no body, no weapon.
```

첫 그림이 나오면 크게 열어 아래 수정 글을 한 번 더 넣는다 (밝고 단순한 그림을 다른 사건과 같은 어두운 펜선 그림으로 맞춘다).

```text
Keep exactly the same composition, objects, people and clean black ink outlines. Only change the shading: make it a darker, moodier night scene. Add fine pen cross-hatching in the shadows, on the walls, lockers and floor, and hand-painted watercolor-like shading with more tones. Deepen the walls to dark navy teal, darken the floor to a muted slate grey-brown, darken the corners and ceiling to near-black navy, and make the amber lamp light warmer with a soft glow on the floor. It must stay a hand-drawn ink comic illustration, not a photo. Remove the white border and the frame line so the picture fills the whole image.
```

사용자 요청(역은 밝게, 계단 없음, 의자는 벽 쪽)에 따라 같은 채팅에서 두 번 더 고쳤다. **마지막 그림을 쓴다.**

1. 밝게: `Remove the staircase and the outdoor view completely (plain indoor hall instead). Make the station clearly brighter: lighter teal wall tiles, lighter warm grey floor, only soft shadows, warm amber accents. Same ink comic style. Not a photo.`
2. 새 구도:

```text
Draw a completely NEW picture of the same station hall with a different composition and camera angle. Keep only the art style, brightness and colors of this picture. The camera stands in a corner of the hall and looks diagonally across it. RIGHT: a long bank of slate-blue coin lockers along the right wall, one door open and empty inside. LEFT: a wooden bench with its back flat against the left wall, a black folded long umbrella leaning on its end; further along, separate from it, a round metal trash bin, then a standing transit card machine with a glowing screen. BACK CENTER: a row of ticket gates; above, an electronic information board with plain glowing amber bars. CENTER: open empty floor with five passers-by in coats, one carrying a closed umbrella. FRONT: a dropped employee ID card on a blue lanyard. No bench in the middle, no stairs, no exit, no outdoor view. Not a photo. No readable text, no border.
```

3. 사람 배치 (사건 현장이 아닌 평범한 저녁 풍경):

```text
Keep this picture's camera angle, room, objects, art style, brightness and colors. Change only the people. This is NOT a crime scene: an ordinary evening in a normal subway station. Spread seven people naturally over the hall: a woman in a mustard coat sitting on the LEFT end of the bench looking at her phone (the umbrella stays on the right end); a man putting a bag into his own locker at the LEFT part of the locker bank, not covering the open empty locker on the right; an office worker with a backpack walking in the middle distance; a couple walking toward the gates; one person passing through a gate; an older man looking up at the information board. All six objects stay fully visible in exactly the same positions and sizes. Not a photo. No readable text, no border.
```

## last-encore — 마지막 앙코르

```text
Scene: a backstage dressing room of a concert hall late at night, viewed at eye level. CENTER: a dressing table with a large mirror framed by glowing round light bulbs; a pianist in a black concert suit is slumped forward on the table as if asleep, seen from behind, face hidden. On the table, clearly apart from the person, an open box of chocolates. One small yellow paper note is taped to the upper right part of the mirror. LEFT: a large flower basket with a card on the floor, and a rack of stage costumes behind it. RIGHT: a black music stand holding sheet music. FAR RIGHT: a clipboard with a paper list hanging on the wall next to a wooden door. FLOOR, front right: a long red silk scarf lying on the carpet. Dark muted navy-teal walls, blue-grey carpet, deep navy shadows; the scarf is the only strong red.
```

## rooftop-greenhouse — 옥상 온실의 밤

```text
Scene: a glass greenhouse on a city rooftop at night, moonlight through the glass panes, blurred city lights outside, viewed at eye level. LEFT: a control panel with a small green screen and switches mounted on an iron pillar. LEFT-CENTER: a single rare blue orchid in a white pot standing on a stone pedestal. CENTER FLOOR, front: a heavy cast-iron watering can standing on wet stone tiles. CENTER: a tall wooden plant shelf toppled over at an angle, broken clay pots and soil around it; behind it only the legs and shoes of a fallen man are visible (no face). RIGHT-CENTER: a black electric cable hanging from a ceiling lamp down to the floor and coiled on the tiles. RIGHT: a wooden workbench with an open research notebook under a warm amber work lamp. Many lush plants in the background.
```
