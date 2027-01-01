# 새 사건 7개 장면 그림 프롬프트 (Gemini)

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

# 사건 현장이 아닌 장소 3개 (WU-18)

맨 위 공통 머리말 대신 아래 **평범한 장소용 머리말**을 쓴다. 이 머리말로는 지하철역 때와 달리 첫 장부터 그림체가 맞았다.
별 표시는 그림 오른쪽 아래(1344×756에서 가운데가 약 (1224, 636), 반지름 25)에 흰색이 약 25% 섞인 모양이라, 그만큼 되돌려 계산하면 밑그림이 살아난다.

## 평범한 장소용 머리말

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a mature detective graphic novel: confident clean black ink outlines around every object and person, fine pen cross-hatching in the shadows, muted hand-painted watercolor-like coloring with a few tones per surface. No 3D, no photographic texture, no blur, not cute, not anime. Clearly bright and easy to read, with only soft shadows. No readable text, no letters, no numbers, no logos, no watermark, no border.
```

## night-laundry — 0시 50분의 빨래방

```text
Scene: a small 24-hour self-service laundromat just after midnight, an ordinary quiet night, NOT a crime scene. Color mood: cool white fluorescent light, pale mint and cream walls, light grey tile floor, soft coral-pink accents; a big front window at the far back shows a dark blue street. The camera stands in a corner at eye level and looks diagonally across the room; the middle of the floor is open and empty. OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: along the LEFT wall a row of front-loading washing machines, one of them running with wet clothes visible behind its round glass door and a small glowing display; in the BACK LEFT, a standing payment kiosk with a glowing blank screen; on the BACK wall, a cork notice board with several blank papers pinned to it; along the RIGHT wall a row of large stacked tumble dryers, one of them lit inside with clothes tumbling; at RIGHT front, a low folding table with a blue plastic laundry basket full of clothes on it; at LEFT front on the floor, a pair of white sneakers standing side by side. PEOPLE, four, spread naturally: a student with headphones sitting on a bench near the back window reading, a middle-aged woman folding a towel at the far end of the right side, a man in a hooded jacket walking in through the glass door, an old man standing in the middle distance looking at a dryer. No blood, no body, no weapon.
```

바구니가 가장자리에 걸려 같은 채팅에서 한 번 고쳤다. **고친 그림을 쓴다.**

```text
Keep exactly the same picture: camera angle, room, machines, sneakers, art style, brightness and colors. Change only two things. 1) Move the folding table with the blue laundry basket to the left and slightly down, away from the picture edge, so the whole basket and the whole table are fully inside the picture with clear empty space on their right side; the basket must not cover the lit dryer. 2) The man at the door is an ordinary neighbor: no hood, short hair, open casual jacket, relaxed, carrying a small laundry bag. It is an ordinary quiet night. No readable text, no border. Not a photo.
```

## small-post-office — 부치지 못한 소포

첫 그림(나무 접수대와 놋쇠 사서함의 옛 우체국)은 우체국 느낌이 약해 버리고, 아래 글로 새 채팅에서 다시 그렸다(사용자 요청).

```text
Scene: the public hall of a busy neighborhood POST OFFICE in South Korea in the late morning, an ordinary weekday, NOT a crime scene. Anyone must recognize it as a post office at first glance. Post office look: a long white service counter with three separate clerk windows divided by clear glass partitions; a wide red band running along the wall above the counter with one large simple white envelope pictogram; behind the counter, tall shelves full of cardboard parcels of many sizes, letter sorting pigeonholes stuffed with envelopes, and a canvas mail sack on a wheeled cart; on one wall, a display of flat cardboard shipping boxes in rising sizes and framed postage stamps showing birds and flowers. Color mood: clean white and light grey walls, clear daylight, strong post-office red accents, pale wood, a little sky blue. The camera stands in a corner at eye level and looks diagonally across the hall; the middle of the floor is open and empty. SIX KEY OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: 1) on the near end of the counter at RIGHT, a brown paper parcel tied with string on a postal weighing scale; 2) further along the counter, well apart from it, a big hand date stamp with a wooden handle beside its red ink pad; 3) on the BACK wall, a grid of metal post office boxes with one little door standing open; 4) at BACK LEFT, a slim standing queue-ticket machine with a paper slip sticking out; 5) along the LEFT wall, a writing table with a blank form, a pen on a cord and a glue pot; 6) at LEFT front, a red street-style mailbox with a wide letter slot and a white envelope pictogram. PEOPLE, six, spread naturally: two postal clerks in navy uniform vests behind different windows, one of them weighing a letter; a customer holding a cardboard box at a far window; an old woman sitting on a waiting chair; a mother and a small child walking in the middle distance. No blood, no body, no weapon.
```

## hotel-lobby — 돌아오지 않은 열쇠

머리말의 `Clearly bright and easy to read, with only soft shadows.`를 `Easy to read, softly lit, not too dark.`로 바꿔 쓴다.

```text
Scene: the lobby of an old small-town hotel in the late evening, an ordinary evening, NOT a crime scene. Color mood: golden chandelier and wall-lamp light, burgundy carpet, dark walnut panels, ivory walls, a little deep green. The camera stands in a corner at eye level and looks diagonally across the room; the middle of the floor is open and empty. OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: at BACK LEFT a walnut reception desk; on the wall behind it, high and fully visible, a wooden key cabinet with many small pigeonholes and brass keys hanging in some of them; on the front end of the desk, a large open guest register book with a pen; along the RIGHT wall, a wooden coat stand with one single heavy dark navy winter coat hanging on it; at RIGHT front, a low round table with a folded newspaper on it beside a green armchair; at LEFT front, a brass luggage cart with one brown leather suitcase on it; at BACK RIGHT, a small side table with an old-fashioned black telephone. PEOPLE, five, spread naturally: a receptionist in a waistcoat standing at the far end of the desk, not in front of the key cabinet; an elderly couple chatting on a sofa in the back; a woman in a long coat walking toward a staircase; a bellboy walking in the middle distance. No blood, no body, no weapon.
```

## corner-store — 골목 끝 편의점 (이 글만 단독으로 넣는다)

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a mature detective graphic novel: confident clean black ink outlines around every object and person, fine pen cross-hatching in the shadows, muted hand-painted watercolor-like coloring with a few tones per surface. No 3D, no photographic texture, no blur, not cute, not anime. Clearly bright and easy to read, with only soft shadows. No readable text, no letters, no numbers, no logos, no watermark, no border. Scene: inside a small neighborhood CONVENIENCE STORE in South Korea late at night in winter, an ordinary quiet night, NOT a crime scene. Anyone must recognize it as a convenience store at first glance. Convenience store look: rows of snack shelves full of colorful plain packages, a wall of tall glass-door drink refrigerators glowing at the BACK, a checkout counter with a cash register, bright white ceiling lights, light tile floor, big front windows showing a dark blue street. The camera stands in a corner at eye level and looks diagonally across the store; the middle of the floor is open and empty. EIGHT KEY OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: 1) at RIGHT, the front end of the checkout counter with a blank white memo paper lying flat on it; 2) on the same counter, well apart from the memo, a small open cardboard box holding a few lost items; 3) at CENTER RIGHT, a small standing display stand with a blank white poster board on top and a slot of small paper slips; 4) at CENTER, a low chest freezer with sliding glass lids, one lid open, bags of ice cubes visible inside; 5) at LEFT, a narrow eating table along the front window with a cup of instant noodles and an open small blank notebook on it; 6) at LEFT front on the floor, two round-topped recycling bins side by side, one with empty clear water bottles sticking out; 7) on the wall beside the glass door, a notice board with two blank papers pinned to it; 8) near the glass door, an umbrella stand with one folded dark umbrella. PEOPLE, four, spread naturally: a young clerk in a plain vest arranging a shelf in the back, an office worker choosing a drink at the refrigerators, a student with a backpack looking at snacks in the middle distance, an old man walking in through the glass door. No blood, no body, no weapon.
```

첫 그림은 창밖에 눈이 내려 이야기(맑은 겨울밤)와 맞지 않았다. 같은 채팅에서 눈만 없애 달라고 해서 다시 받았다.

```text
Edit this image. Keep everything exactly the same (same style, same camera, same people, same objects in the same places) and change only the weather outside: remove all falling snow and all snow on the ground, trees and roofs, so the street outside the windows and the glass door is a clear, dry, dark blue winter night.
```

# 죽은 사람이 없는 사건 3개 (WU-21, 글만 단독으로 넣는다)

## dawn-bakery — 동네 빵집

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a mature detective graphic novel: confident clean black ink outlines around every object and person, fine pen cross-hatching in the shadows, muted hand-painted watercolor-like coloring with a few tones per surface. No 3D, no photographic texture, no blur, not cute, not anime. Clearly bright and easy to read, with only soft shadows. No readable text, no letters, no numbers, no logos, no watermark, no border. Scene: inside a small old neighborhood BAKERY in South Korea in the early morning, an ordinary day. Anyone must recognize it as a bakery at first glance. Bakery look: wooden shelves and baskets full of round loaves, long loaves and buns, trays of fresh bread on a tall rack, warm cream walls, flour dust, an open baking kitchen behind, soft golden morning light from a front window. The camera stands in a corner at eye level and looks diagonally across the room; the middle of the floor is open and empty. EIGHT KEY OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: 1) at RIGHT front, the end of a wooden sales counter with an old cash register whose money drawer is pulled open, and a short row of closed account books standing beside it; 2) at LEFT, a big old iron bread oven with its door wide open, showing a dark empty inside with grey ash; 3) at CENTER, a large wooden work table with a rolling pin, a bread knife and a big empty bare area on top; 4) at LEFT front on the floor, three plump plain white flour sacks standing side by side, tops sewn shut; 5) at CENTER RIGHT on a low stool table, an open plain cardboard bread box with one very large round loaf inside; 6) on the BACK wall, a big cork board with three large blank papers pinned to it; 7) on the wall to the right of the cork board, three plain beige aprons hanging on separate hooks side by side; 8) at BACK LEFT, a wooden bread display shelf with small blank price cards. PEOPLE, three, spread naturally in the back: a baker in a white cap carrying a tray, a young shop worker arranging buns on a shelf, an old woman customer choosing bread. Everything is calm and ordinary. No blood, no weapon.
```

## animal-clinic — 동네 동물병원

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a mature detective graphic novel: confident clean black ink outlines around every object and person, fine pen cross-hatching in the shadows, muted hand-painted watercolor-like coloring with a few tones per surface. No 3D, no photographic texture, no blur, not cute, not anime. Clearly bright and easy to read, with only soft shadows. No readable text, no letters, no numbers, no logos, no watermark, no border. Scene: the waiting room of a small neighborhood VETERINARY CLINIC in South Korea in the morning, an ordinary day. Anyone must recognize it as an animal clinic at first glance. Clinic look: clean white and pale mint walls, pets with their owners, a wall picture of a dog and a cat silhouette, shelves of plain pet food bags, a big window with daylight, light tile floor. The camera stands in a corner at eye level and looks diagonally across the room; the middle of the floor is open and empty. EIGHT KEY OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: 1) at RIGHT front, the end of a white reception counter with a large open blank record book lying flat on it and a small round wooden rubber stamp beside its ink pad; 2) at BACK CENTER, a wall of four stainless steel pet cages, the lower left cage empty with its barred door standing wide open and a folded blanket inside, a cat resting in another cage; 3) at LEFT front on the floor, a plastic pet carrier box with its little door open; 4) at LEFT, a big wicker laundry basket heaped with used towels and blankets; 5) on the LEFT wall, a row of hooks with dog collars and leashes hanging; 6) on the BACK wall left of the cages, a glowing white x-ray light box with one blank dark film clipped on it; 7) on the RIGHT wall behind the counter, a shelf with a few plain medicine bottles and a glass jar of dog biscuits; 8) on the BACK wall right of the cages, a notice board with three large blank papers pinned to it. PEOPLE, four, spread naturally: a vet in a white coat talking to an old man with a small dog at the far side, a nurse in mint scrubs walking in the back, a girl holding a cat on a waiting bench. Everything is calm and ordinary. No blood, no weapon.
```

## photo-studio — 오래된 사진관

```text
Create one wide 16:9 landscape image. It must clearly look like a hand-drawn comic illustration, NOT a photo and NOT a photo with a filter. Style: a panel from a mature detective graphic novel: confident clean black ink outlines around every object and person, fine pen cross-hatching in the shadows, muted hand-painted watercolor-like coloring with a few tones per surface. No 3D, no photographic texture, no blur, not cute, not anime. Clearly bright and easy to read, with only soft shadows. No readable text, no letters, no numbers, no logos, no watermark, no border. Scene: inside an old family PHOTO STUDIO in a small town in South Korea in the afternoon, an ordinary day. Anyone must recognize it as a photo studio at first glance. Studio look: a large grey painted backdrop with an ornate empty wooden chair in front of it, studio lamps with umbrellas, walls with many framed family portraits (simple faces), dark wood floor, warm beige and dusty teal walls. The camera stands in a corner at eye level and looks diagonally across the room; the middle of the floor is open and empty. EIGHT KEY OBJECTS, each large, clearly outlined, far apart from each other, fully inside the picture and not covered by any person: 1) at CENTER LEFT, a big old film camera on a wooden tripod, seen from behind, its back cover hanging open; 2) at RIGHT front, a wooden work desk with two large blank white photo papers lying flat on it, apart from each other, and a magnifying glass; 3) along the RIGHT wall, a cord with four blank white photo papers hanging from it by clothespins; 4) at CENTER RIGHT on a small side table, three large brown glass chemical bottles with blank white labels standing in a row, and a steel tray; 5) at LEFT front, one tall studio lamp on a stand bent down low over a small table, on which lies a small round open film can with a curl of dark film; 6) on the BACK wall, two large framed portraits with plain blank pictures inside; 7) on the wall near the glass door, a notice board with two large blank papers pinned to it; 8) near the door, a wooden coat rack with one plain light blue work vest hanging on it. PEOPLE, three, spread naturally in the back: an old photographer with glasses wiping a lens, a young assistant sweeping the floor, a middle-aged man walking in through the glass door. Everything is calm and ordinary. No blood, no weapon.
```
