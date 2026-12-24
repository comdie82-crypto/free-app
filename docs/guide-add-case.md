# 새 사건·새 변형 추가 가이드

코드는 고치지 않는다. **JSON 한 파일**과 그림만 넣으면 무작위 출제, 진행률, 변형 순환, 난이도 3종, 재수사에 자동으로 들어간다.

| 하고 싶은 일 | 어디에 |
|--------------|--------|
| 새 변형 | `back/scenarios/<사건 id>.json`의 `variants` 배열에 하나 추가 |
| 새 사건 | `back/scenarios/<새 id>.json` 새 파일 + `front/assets/scenarios/<새 id>.webp`(또는 png) 장면 그림 |

순서: JSON 쓰기 → `cd back` → `npm run art`(근접 사진 카드 그림 생성) → 글자 그림(2.1) → `npm test`(검사). 서버도 켜질 때 같은 검사를 하고, 틀리면 이유를 적고 시작하지 않는다.

## 1. 새 변형: `variants`에 넣을 필드

장면 그림과 `closeups`(볼 수 있는 자리)는 사건이 함께 쓰고, **그 자리에 무엇이 있는지**(`cards`)와 진실만 바꾼다.

| 필드 | 내용 |
|------|------|
| `id` | 사건 안에서 겹치지 않는 영문 소문자·숫자. **한 번 배포한 id는 바꾸지 않는다**(진행 기록이 이 id로 저장됨) |
| `culprit` | 범인. `people`의 `id` |
| `motive` `method` `cover` `proof` | 동기·범행 방법·은폐·결정적 단서. `answer`(모범 답안)와 `any`(하나라도 있으면 정답인 낱말). 묶음마다 하나씩 필요하면 `any` 대신 `all: [[…],[…]]`(proof 제외) |
| `answers` | 질문 답 낱말 `yes` / `partial` / `no`, 필요하면 `combos`. 범인·용의자 이름, 살인·사고는 자동으로 처리된다 |
| `hints` 4개, `hardHints` 2개, `strongHints` 3개, `hardStrongHint` 1개 | 난이도별 힌트. 범인 이름은 쓰지 않는다. 여는 턴은 자동 |
| `hardCloseups` | 하드에서 보이는 근접 사진 id |
| `cards` | 근접 사진 id별 카드. `kind`: `paper` 문서 · `note` 쪽지 · `screen` 화면 · `object` 물건(`icon` 필요). `lines` 앞의 `!`는 강조 |
| `truth`, `clues`, `decoys` | 전체 진실, 단서·미끼 해설(`closeup`으로 근접 사진과 연결) |
| (선택) `people` `intro` `sceneText` `image` `finalQuestions` | 이 변형만 다르게 할 때 |

- 낱말은 띄어쓰기 없이 쓴다("희귀본을 훔쳐" → `희귀본을훔쳐`). 짧은 낱말은 다른 말 속에 걸릴 수 있다(예: `약을`은 "계**약을**"에도 걸림).
- `icon` 종류는 `back/scripts/card-art.mjs`의 `ICONS`에 있다.
- 새 변형의 정답이 다른 변형에서도 통하면 검사에서 거부된다.

예시 (`old-bookshop.json`의 `variants`에 그대로 넣어도 검사를 통과한다):

<!-- example:variant -->
```json
{
  "id": "c",
  "culprit": "sori",
  "motive": { "answer": "밀린 월급을 받지 못해 화가 났다", "any": ["월급", "급여", "임금"] },
  "method": { "answer": "차에 수면제를 타서 마시게 했다", "any": ["수면제", "차에", "차에타"] },
  "cover": { "answer": "잠든 윤석호 옆에 사다리를 끌어다 놓았다", "any": ["끌어다", "사다리를옮", "사다리를놓", "사다리를가져"] },
  "proof": { "answer": "찻잔 바닥의 흰 가루", "any": ["가루", "찻잔"] },
  "answers": { "yes": ["차를", "찻잔"], "partial": ["떨어", "사다리"], "no": ["시계", "희귀본", "건물"] },
  "hints": ["사다리에서 떨어진 자국이 없습니다.", "벽시계는 사건과 관계없습니다.", "장부에 여러 달째 비어 있는 칸이 있습니다.", "찻잔 바닥을 자세히 보세요."],
  "hardHints": ["마신 것을 의심해 보세요.", "주지 않은 것이 있습니다."],
  "strongHints": ["범인은 매일 이 가게에 나오던 사람입니다.", "피해자는 떨어지기 전에 이미 잠들어 있었습니다.", "결정적 단서는 찻잔 바닥의 흰 가루입니다."],
  "hardStrongHint": "가게 문을 여닫던 손을 떠올려 보세요.",
  "hardCloseups": ["ledger", "clock"],
  "cards": {
    "ledger": { "kind": "paper", "title": "월급 장부", "lines": ["9월  지급", "!10월  미지급", "!11월  미지급"] },
    "phone": { "kind": "screen", "title": "통화 기록", "lines": ["18:10  도매상, 4분"] },
    "cup": { "kind": "object", "icon": "cups", "title": "찻잔 두 개", "lines": ["!한쪽 바닥에 흰 가루가 남아 있다"] },
    "clock": { "kind": "object", "icon": "clock", "title": "벽시계", "lines": ["시각이 맞는다"] },
    "ladder": { "kind": "object", "icon": "ladder", "title": "넘어진 사다리", "lines": ["!바닥에 끌린 자국이 있다"] },
    "case": { "kind": "object", "icon": "book", "title": "진열장의 희귀본", "lines": ["자물쇠가 잠겨 있다"] }
  },
  "truth": "여러 달 월급을 받지 못한 한소리는 …",
  "clues": [{ "name": "흰 가루", "explanation": "수면제 가루다.", "closeup": "cup" }],
  "decoys": [{ "name": "벽시계", "explanation": "사건과 관계없다.", "closeup": "clock" }]
}
```

## 2. 새 사건: 파일 위쪽에 넣을 필드

`back/scenarios/old-bookshop.json`을 복사해 바꾸는 것이 가장 빠르다.

| 필드 | 내용 |
|------|------|
| `id` | 파일 이름과 같게 |
| `title`, `summary` | 게임 화면 제목, 한 줄 요약(필수. 지금은 화면에 보이지 않음) |
| `intro`, `sceneText`, `image` | 시작 설명, 그림을 글로 설명한 문장, 그림 경로 |
| `maxTurns` | 20 |
| `finalQuestions` | 최종 질문 5개: `culprit` `motive` `method` `cover` `contradiction`. 모든 사건이 같은 문장을 쓴다(1번의 이름과 4번의 위장 상황만 다름). 단순하고 헷갈리지 않게 쓴다. 피해자 이름은 `culprit`에만 넣고, 용의자의 말을 인용하거나 답을 짐작하게 하는 내용은 넣지 않는다. 모든 변형의 답에 어울려야 한다 |
| `people` | 용의자 2명 이상. `id`, `name`, `aliases`(부르는 말) |
| `closeups` | 확대해서 볼 자리 5~8곳. `id`, `label`, `rect`(그림 크기에 대한 %, 왼쪽 위 x·y와 너비·높이) |
| `variants` | 위 1장의 변형 2개 이상 |

- 장면 그림에는 `closeups`의 물건이 **모든 변형에서 말이 되게** 평범한 모습으로 보여야 한다. 자세한 차이는 카드가 보여 준다.
- 카페·미술관·열차는 예전 형식(위쪽에 `answerRules`가 있음)이라 그 내용이 첫 변형 `base`가 된다. 이 세 사건도 새 변형은 똑같이 `variants`에 넣는다.

### 2.1 사진에 글자·흔적 그려 넣기

게임은 사진을 그대로 확대해 글자를 읽는 방식이다(PRD 4.15). 새 사건이나 새 변형은 카드와 함께 이 그림도 만든다.

1. JSON의 `image` 아래에 `"detail": true`를 넣는다.
2. 새 장면이면 `python back/scripts/scene-hd.py <사건 id>`로 선명한 사진을 만든다. 사진에 읽을 수 없는 낙서 글자가 있으면 그 자리를 스크립트의 `ERASE`에 적는다.
3. `back/scripts/detail-cases.mjs`에 변형마다 `closeups` 자리별로 글자와 흔적을 그린다. 배경 물건의 글자는 `everywhere`에 넣는다. 단서에만 글자가 있으면 티가 나므로 미끼·배경에도 넣는다.
4. `cd back && npm run detail` → `npm test`.
5. 화면 확인: 목업 화면 주소에 `&case=<사건>&v=<변형>`을 붙이면 그 그림이 보인다.

### 2.2 단서를 짤 때 (PRD 4.6 '맞춰서 푸는 단서 기준')

1. 진실을 먼저 쓰고, 범인이 한 일마다 **물건에 남는 변화**를 하나씩 정한다.
2. 단서 하나씩만 읽어 본다. 하나로 범인이나 방법을 바로 알 수 있으면 둘로 나눈다.
3. 용의자마다 "왜 의심스러운가"와 "무엇을 보면 아닌가"를 적어 본다. 둘 다 사진에 있어야 한다.
4. 사진에 원래 보이는 모습(예: 기울었는데 멀쩡한 화분)과 어긋나지 않는지 본다.
5. 하드에서 보이는 두 곳(`hardCloseups`)은 서로 맞춰 볼 수 있는 단서로 고른다.
6. 낱말이 다른 말 속에 걸리지 않는지 본다(예: `물을`은 "식**물을**"에도 걸림). 예상 질문 표를 테스트로 둔다(`back/test/greenhouse-questions.test.js`).

## 3. 자동 검사가 보는 것

필수 필드와 형식, 모범 답안 = 완벽 해결, 다른 변형의 답으로는 완벽 해결이 안 됨, 범인만 "예"·다른 용의자는 "아니요", 동기·방법·은폐를 물었을 때 "아니요"나 "무관함"이 나오지 않음, 힌트에 범인 이름 없음, 카드·그림 파일이 있음.

줄거리가 자연스러운지, 그림과 맞는지는 검사할 수 없으니 한 판 직접 해 본다.

테스트의 사건·변형 개수(`back/test/variants.test.js`의 10개·23개)는 추가한 만큼 고친다.

## 로컬에서 바로 해 보기

`cd back && npm run preview`를 실행하고 `http://localhost:5180/play?case=<사건>&v=<변형>&d=<easy|normal|hard>`를 연다. 로그인과 Supabase 없이 진짜 개요·답·힌트가 나온다. 사건 JSON을 고치면 서버를 다시 켠다.

**힌트와 그림 대조**: 힌트가 가리키는 곳은 사진을 확대했을 때 그 말 그대로 보여야 한다. '안쪽', '뒷면', '구석'처럼 사진에서 볼 수 없거나 실제 자리와 다른 말은 쓰지 않는다. 사건을 만들거나 고친 뒤에는 변형마다 힌트를 한 줄씩 읽으며 확대한 그림과 맞춰 본다(자동 검사 없음).

**힌트와 답 대조**: 힌트를 읽은 사람이 할 만한 질문을 변형마다 8개 이상 `back/test/fixtures/hint-questions.txt`에 적는다. '답하기 어려움'이 나오면 `answers`에 규칙을 넣는다.
