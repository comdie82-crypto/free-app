# 2. 기술명세서 (TECH SPEC)

> 문서 상태: v1.1 (2027-01-01) — 맛보기 API·손님 저장소(5.3) (이전 v1.0: 사진 그대로 확대(9.2): `imageHd`·`detail` 추가 (이전 v0.9: 사건 10개·변형 23개(WU-18, 형식·API 변경 없음), 근접 사진 물건 그림 11종 추가 (이전 v0.8: 변형 풀(9.1)·games 컬럼 3개·최종 추리 5항목·진행도 API (이전 v0.7: 목록 API에 `inProgressUpdatedAt`(첫 화면 [이어하기]가 마지막에 한 판으로) (v0.6: 난이도: `games.difficulty`, API `difficulty`, 시나리오 `difficulties`, D6 (v0.5: 질문 받는 캐릭터를 진행자 하린(`host-harin.png`)으로 변경 (v0.4: 질문 20번, 강한 힌트 API·`strong_hints` 컬럼, 캐릭터·근접 사진 필드, D5))))
> 이전 문서: [1_PRD.md](1_PRD.md) · 다음 문서: [3_WORK_UNITS.md](3_WORK_UNITS.md)

## 1. 전체 구성

```
 브라우저
   │  ① 가입·로그인 (supabase-js, 공개 키)
   ├──────────────────────────────▶ Supabase Auth
   │                                     │ 액세스 토큰(JWT) 발급
   │  ② 게임 API 호출 (Authorization: Bearer <토큰>)
   ▼                                     ▼
 front/ (HTML·CSS·JS)  ──────▶  back/ (Node.js + Express)
                                  │ 토큰 검증 → 게임 규칙 판단
                                  │ 시나리오 JSON 읽기 (back/scenarios)
                                  ▼
                           DB/ (Supabase Postgres, RLS)
```

- **프론트엔드**는 로그인만 Supabase와 직접 하고, 게임 데이터는 **모두 백엔드 API**로 주고받는다.
- **백엔드**만 게임 규칙을 판단하고 DB에 쓴다. 정답이 든 시나리오 JSON은 백엔드에만 있다.
- **DB**는 모든 테이블에 RLS를 켠다. 사용자는 자기 데이터만 읽을 수 있고, 쓰기 정책은 두지 않는다.

## 2. 기술 스택

| 영역 | 기술 | 비고 |
|------|------|------|
| 프론트엔드 | HTML, CSS, JavaScript (ES 모듈) | 프레임워크·빌드 도구 없음 |
| 로그인 라이브러리 | `@supabase/supabase-js` v2 | 버전을 고정해 CDN에서 불러옴 |
| 백엔드 | Node.js 26, Express 5 | |
| 백엔드 보안 | `helmet`(보안 헤더·CSP), `cors` | |
| DB·로그인 | Supabase (Postgres 17, Auth) | |
| DB 관리 | Supabase CLI (`DB/` 폴더), Supabase MCP | 마이그레이션 SQL로 관리 |
| 테스트 | `node:test` (Node 내장) | 게임 엔진 단위 테스트 |
| 배포 | Render (프론트엔드·백엔드), Supabase 클라우드 (DB·로그인) | 무료 요금제 |

## 3. 폴더 구조

```
/
├─ CLAUDE.md
├─ docs/                       계획 문서
├─ front/                      프론트엔드 (정적 파일)
│  ├─ index.html               시나리오 목록
│  ├─ login.html               로그인·가입
│  ├─ game.html                게임·최종 추리·결과
│  ├─ css/style.css
│  ├─ js/
│  │  ├─ config.js             Supabase 주소·공개 키·API 주소 (공개 값만)
│  │  ├─ auth.js               supabase-js 로그인·세션·로그인 필요 페이지 가드
│  │  ├─ api.js                백엔드 호출 (토큰 자동 첨부)
│  │  └─ game.js               게임 화면
│  └─ assets/scenarios/        시나리오 그림 (PNG·SVG 등)
├─ back/                       백엔드
│  ├─ package.json
│  ├─ .env.example             환경 변수 이름만 (값 없음)
│  ├─ src/
│  │  ├─ server.js             Express 시작, 보안 미들웨어
│  │  ├─ config.js             환경 변수 읽기·검사
│  │  ├─ auth.js               토큰 검증 미들웨어
│  │  ├─ db.js                 Supabase 클라이언트 (비밀 키, 서버 전용)
│  │  ├─ routes/               API 라우트
│  │  ├─ engine/               게임 엔진 (순수 함수)
│  │  │  ├─ normalize.js
│  │  │  ├─ judgeQuestion.js
│  │  │  ├─ hints.js
│  │  │  └─ judgeFinal.js
│  │  └─ scenarios.js          시나리오 JSON 불러오기·검사
│  ├─ scenarios/               시나리오 JSON (정답 포함, 공개 금지)
│  │  └─ cafe-after-hours.json
│  └─ test/                    엔진 단위 테스트
└─ DB/                         DB (Supabase CLI 작업 폴더)
   └─ supabase/
      ├─ config.jsonc          로컬 설정 + Auth 설정(비밀번호 정책 등)
      └─ migrations/           테이블·RLS SQL
```

- Supabase CLI는 `npx supabase --workdir DB <명령>`으로 `DB/` 폴더를 작업 폴더로 쓴다.

## 4. 실행 환경

| 구분 | 로컬 단계 | 배포 단계 |
|------|-----------|-----------|
| 프론트엔드 | 정적 파일 서버 `http://localhost:5173` | Render Static Site (HTTPS) |
| 백엔드 | `node back/src/server.js` → `http://localhost:3000` | Render Web Service (HTTPS) |
| DB·로그인 | Supabase 로컬 스택 (Docker, `http://127.0.0.1:54321`) | Supabase 클라우드 프로젝트 (서울 리전) |
| 비밀 값 | `back/.env` (git 제외) | Render 환경 변수 |

**이식을 쉽게 하는 원칙**
- 코드에 주소나 키를 적지 않는다. 모두 환경 변수나 `front/js/config.js`에서 읽는다.
- DB 변경은 `DB/supabase/migrations/`의 SQL 파일로만 한다. 로컬에서 쓴 SQL을 클라우드에 그대로 적용한다.
- Auth 설정(비밀번호 정책, 이메일 확인 끔, 돌아올 주소)은 `DB/supabase/config.jsonc`에 적어 로컬과 클라우드를 같게 맞춘다.

## 5. 로그인 (Supabase Auth)

### 5.1 흐름
1. `login.html`에서 `supabase.auth.signUp()` / `signInWithPassword()`를 부른다.
2. supabase-js가 세션(액세스 토큰·갱신 토큰)을 브라우저에 보관하고 자동 갱신한다.
3. 로그인이 필요한 페이지는 시작할 때 세션을 확인하고, 없으면 `login.html`로 보낸다.
4. `api.js`가 모든 백엔드 요청에 `Authorization: Bearer <액세스 토큰>`을 붙인다.
5. 백엔드 `auth.js`가 `supabase.auth.getUser(token)`으로 토큰을 검증하고 `req.user.id`를 정한다. 실패하면 401.

### 5.2 Auth 설정 (`config.jsonc` → 로컬·클라우드 동일)

Supabase CLI 3.7부터 `supabase init`은 `config.toml` 대신 `config.jsonc`(JSON + 주석)를 만든다. 항목 이름과 의미는 같다.

| 설정 | 값 | 근거 |
|------|-----|------|
| `auth.minimum_password_length` | `8` | SEC-02 |
| `auth.password_requirements` | `"lower_upper_letters_digits"` | SEC-02 |
| `auth.email.enable_confirmations` | `false` | MVP 결정 (실사용 전 켬) |
| `auth.site_url` | 프론트엔드 주소 | SEC-10 |
| `auth.additional_redirect_urls` | 로컬·배포 프론트엔드 주소 | SEC-10 |
| HaveIBeenPwned 검사 | 끔 | MVP 결정 |
| CAPTCHA | 끔 | MVP 결정 |

### 5.3 맛보기 (로그인 없이 한 판, PRD 4.16)

- `back/src/guest.js`: 사건·변형·난이도는 `TRIAL`에 정해 둔다. 저장소는 `db.js`와 같은 모양의 메모리 저장소라 `gamesRouter`를 그대로 쓴다. Supabase에는 쓰지 않는다.
- `POST /api/guest` → `{ token, gameId, scenarioId }`. 화면은 이것을 `localStorage`의 `guestGame`에 두고, 그 판의 요청에만 `Authorization: Guest <표>`를 붙인다. 손님 표로는 `/api/games/:id…`만 되고 목록과 새 판은 401.
- 한도: 판 1,000개(넘으면 오래된 것부터 비움), 보관 24시간, 한 IP에서 한 시간에 200판(넘으면 429).
- 로그인 뒤 새 판을 시작할 때 화면이 `afterGuest`(몇 번째 판인지)를 함께 보내고 서버는 로그에만 남긴다. 게임 규칙에는 쓰지 않는다.

## 6. DB 설계

### 6.1 테이블

**`games`** — 한 판
| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | `uuid` PK, 기본값 `gen_random_uuid()` | |
| `user_id` | `uuid` NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | 판의 주인 |
| `scenario_id` | `text` NOT NULL | 시나리오 JSON 파일 이름 |
| `phase` | `text` NOT NULL, `asking` / `final` / `done` | 진행 단계 |
| `turn` | `int` NOT NULL 기본 0, 0~50 | 쓴 질문 기회 수 (질문 1, 강한 힌트 2). 상한은 시나리오 `maxTurns`로 백엔드가 지킨다 |
| `strong_hints` | `int[]` NOT NULL 기본 `{}` | 열린 강한 힌트 번호 (2026-12-18 추가, 새 마이그레이션) |
| `difficulty` | `text` NOT NULL 기본 `'normal'`, `easy` / `normal` / `hard` | 판의 난이도 (2026-12-19 추가, 새 마이그레이션). 새 판을 만들 때만 쓰고 바꾸지 않는다. 기본값 덕분에 난이도를 모르는 옛 코드·옛 판은 노멀 |
| `revealed_hints` | `int[]` NOT NULL 기본 `{}` | 열린 힌트 번호 |
| `variant_id` | `text`, null 가능 | 변형 id (2026-12-22). null이면 첫 변형(옛 판) |
| `mode` | `text` NOT NULL 기본 `'normal'`, `normal` / `cold` | 재수사 여부 (2026-12-22) |
| `stage` | `smallint` NOT NULL 기본 1, 1~3 | 판을 시작할 때의 단계 (2026-12-22) |
| `final_input` | `jsonb` | 최종 추리 5항목 입력 (옛 판은 3항목) |
| `item_results` | `jsonb` | 항목별 충족 여부 |
| `verdict` | `text`, `perfect` / `partial` / `unsolved` | 최종 판정 |
| `created_at`, `updated_at`, `finished_at` | `timestamptz` | |

- 사용자·시나리오마다 진행 중인 판(`phase <> 'done'`)은 **1개만** (부분 유니크 인덱스). 이어하기의 기준이 된다.

**`game_questions`** — 질문 기록
| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | `bigint` PK identity | |
| `game_id` | `uuid` NOT NULL, FK → `games(id)` ON DELETE CASCADE | |
| `user_id` | `uuid` NOT NULL | RLS 검사를 단순하게 하려고 함께 저장 |
| `turn` | `int` NOT NULL, 1~50 | `(game_id, turn)` 유니크. 강한 힌트로 넘긴 턴은 기록이 없어 번호가 건너뛸 수 있다 |
| `question` | `text` NOT NULL, 200자 이하 | |
| `answer` | `text` NOT NULL, `yes` / `no` / `partial` / `irrelevant` | |
| `matched` | `boolean` NOT NULL | 키워드에 걸렸는지 (D-03 보강용) |
| `created_at` | `timestamptz` | |

### 6.2 RLS
| 테이블 | RLS | 정책 |
|--------|-----|------|
| `games` | 켬 | `authenticated`는 `user_id = (select auth.uid())`인 행만 SELECT. INSERT/UPDATE/DELETE 정책 없음 |
| `game_questions` | 켬 | 위와 같음 |

- 쓰기는 백엔드가 **비밀 키**로만 한다. 비밀 키는 RLS를 건너뛰므로, 백엔드는 모든 쿼리에 `user_id = req.user.id` 조건을 직접 붙인다.
- `anon` 역할에는 아무 권한도 주지 않는다.
- 사용자가 공개 키로 DB에 직접 써서 턴이나 판정을 조작하는 일을 막기 위해 쓰기 정책을 두지 않는다.

### 6.3 동시 요청 처리
- 질문 처리 시 `UPDATE games SET turn = turn + 1 ... WHERE id = $1 AND user_id = $2 AND phase = 'asking' AND turn = $3`처럼 **현재 턴을 조건으로** 올린다. 바뀐 행이 없으면 409. 질문을 두 번 빨리 보내도 턴이 건너뛰지 않는다.
- `(game_id, turn)` 유니크 제약이 한 번 더 막는다.
- 답이 `irrelevant`(못 알아들음)이면 DB에 쓰지 않고 지금 상태를 그대로 돌려준다. 턴·힌트·기록이 바뀌지 않는다 (R2, WU-24).

## 7. 백엔드 API

모든 `/api/*`(health와 맛보기 5.3 제외)는 로그인 필요. 응답은 JSON.

| 메서드 | 경로 | 설명 | 주요 응답 |
|--------|------|------|-----------|
| GET | `/api/health` | 상태 확인 (로그인 불필요) | `{ ok: true }` |
| POST | `/api/guest` | 로그인 없이 맛보기 한 판 시작 (5.3) | `{ token, gameId, scenarioId }` |
| GET | `/api/scenarios` | 시나리오 목록 + 내 진행 중 판·최고 판정·난이도 요약 | `[{ id, title, inProgressGameId, inProgressDifficulty, inProgressUpdatedAt, bestVerdict, bestVerdicts: { easy, normal, hard }, difficulties: [{ id, label, hintCount, strongHintCount, strongHintCost, closeupCount, closeupSpots }] }]` |
| POST | `/api/games` | `{ scenarioId, difficulty }` 진행 중 판이 있으면 그 판(난이도는 무시), 없으면 고른 난이도로 새 판. `difficulty`가 없으면 `normal`(옛 화면 호환), `easy`/`normal`/`hard`가 아니면 400 | 공개 상태 |
| GET | `/api/games/:id` | 판 상태 | 공개 상태 (끝난 판이면 결과 포함) |
| POST | `/api/games/:id/questions` | `{ question }` 질문 1개 처리 | `{ answer, newHint, state }` |
| POST | `/api/games/:id/strong-hints` | 본문 없음. 강한 힌트 1개를 열고 `turn`을 2 올린다 (R13) | `{ strongHint, newHints, state }` |
| POST | `/api/games/:id/finalize` | 질문을 끝내고 최종 추리 단계로 | 공개 상태 |
| POST | `/api/games/:id/accusation` | `{ culprit, motive, method, cover, contradiction }` 최종 추리 | 결과 |

**공개 상태** (게임 중 브라우저로 보내는 것)
```json
{
  "id": "…", "phase": "asking", "difficulty": "normal", "turn": 3, "maxTurns": 20, "remaining": 17, "hintsTotal": 4, "hintTurns": [5, 10, 14, 17],
  "scenario": { "title": "…", "intro": "…", "image": "assets/scenarios/cafe-after-hours.png",
                "imageHd": "assets/scenarios/hd/cafe-after-hours.webp", "detail": "assets/scenarios/details/cafe-after-hours-base.svg", "sceneText": "…",
                "character": { "name": "진행자 하린", "image": "assets/characters/host-harin.png" },
                "closeupSpots": false,
                "closeups": [{ "id": "receipt", "label": "영수증", "rect": { "x": 61.5, "y": 46, "w": 4, "h": 13 }, "image": "assets/scenarios/closeups/receipt.svg" }] },
  "history": [{ "turn": 1, "question": "…", "answer": "no" }],
  "hints": [{ "no": 1, "text": "…" }],
  "strongHints": [{ "no": 1, "text": "…" }],
  "strongHintsLeft": 1, "strongHintCost": 2
}
```
- 2026-12-22 추가: 공개 상태에 `mode`, `stage`, `finalQuestions`(`{ key, label, question }` 5개), 끝난 판에는 `progress`. 목록에는 사건마다 `summary`, `progress`(해결한 변형 수·전체 수·마스터·최고 기록·재수사), `recommended`(`normal`/`cold`/null), `inProgressMode`, `difficulties[].stage`. 새 판 요청은 `mode: 'cold'`를 받고(모든 변형을 해결하지 않았으면 400), 변형과 단계는 **서버가 정한다**. 변형 id는 응답에 넣지 않는다.
- **결과** (`phase = done`일 때만): `verdict`, `itemResults`, `truth`, `clueExplanations`, `decoyExplanations`.
- 답 종류·판정 키워드·잠긴 힌트 문장은 어떤 응답에도 넣지 않는다.
- 난이도(2026-12-19): `hints`·`strongHints`·`strongHintsLeft`·`strongHintCost`·`hintsTotal`·`hintTurns`·`scenario.closeups`·`scenario.closeupSpots`는 **그 판 난이도의 값**이다. 다른 난이도의 문구, 그 난이도에 없는 근접 사진은 넣지 않는다. `hintsTotal`은 자동 힌트 개수, `hintTurns`는 각 힌트가 열리는 턴(문장 없음, 수첩 칸과 안내용 공개 규칙).

**오류 응답**
| 코드 | 경우 |
|------|------|
| 400 | 입력 검증 실패 (빈 값, 200자 초과, 모르는 시나리오) |
| 401 | 토큰 없음·만료·위조 |
| 404 | 판이 없거나 **내 판이 아님** (남의 판이 있는지도 알려 주지 않음) |
| 409 | 단계가 맞지 않음 (20턴 소진 뒤 질문, 강한 힌트를 다 썼거나 남은 질문이 비용(난이도별 1·2·3번) 미만, 최종 추리 두 번 등) |
| 429 | 같은 곳에서 맛보기를 너무 많이 시작함 |
| 500 | 서버 오류 (내부 정보·스택은 응답에 넣지 않음) |

## 8. 게임 엔진 (`back/src/engine/`)

DB와 상관없는 **순수 함수**로 만들어 단위 테스트한다.

| 함수 | 입력 → 출력 | 규칙 |
|------|-------------|------|
| `normalize(text)` | 문자열 → 문자열 | 공백·문장부호 제거, 영문 소문자 |
| `judgeQuestion(scenario, question)` | → `{ answer, matched }` | ① 조합 규칙(사람 이름이 든 규칙 → 누가 했는지 → 물건 규칙) → ② `no` → `partial` → `yes` 순서 키워드(사람·물건 이름 `weak`만 걸리고 모르는 말이 남으면 `irrelevant`) → ③ 없으면 `irrelevant` → ④ 부정형 질문(`isNegative`)이면 `yes`와 `no`를 뒤집음(걸린 낱말에 이미 부정이 들어 있으면 그대로) |
| `hintsToReveal(scenario, turn)` | → 힌트 번호 목록 | 시나리오의 `hints[].afterTurn`이 `turn` 이하인 것 (강한 힌트로 턴을 넘겨도 같은 규칙) |
| `canUseStrongHint(scenario, game)` | → `boolean` | `phase = asking`, 남은 강한 힌트 ≥ 1, `maxTurns - turn` ≥ `strongHintCost` |
| `levelScenario(scenario, difficulty)` | → 난이도를 적용한 시나리오 | `difficulties[difficulty]`에 있는 값(`hints`, `strongHints`, `strongHintCost`, `closeups` id 목록, `closeupSpots`)으로 바꾼 사본. 없는 값은 위쪽(노멀) 값. 위 함수들은 이 사본을 받으므로 난이도를 몰라도 된다. 로더가 시작할 때 세 난이도를 미리 만들어 검사한다 |
| `judgeFinal(scenario, input)` | → `{ items, verdict }` | 항목별 `any`/`allGroups` 조건, 충족 5 = `perfect`, 3~4 = `partial`, 2 이하 = `unsolved` |
| `variants.js` | `compileVariant`, `pickVariant`, `checkVariantLogic` | 간단 양식 → 엔진 형식, 변형 고르기, 단서·정답 일치 검사 (9.1) |
| `progress.js` | `gameScenario`, `stageFor`, `scenarioProgress`, `recommendScenario` | 판에 맞는 변형+난이도+단계(또는 재수사) 적용, 수집률·추천. 판 기록(`games`)만으로 계산하므로 따로 저장하지 않는다 |

## 9. 시나리오 JSON 형식 (`back/scenarios/*.json`)

```json
{
  "id": "cafe-after-hours",
  "title": "마감 후 카페",
  "intro": "…",
  "image": "assets/scenarios/cafe-after-hours.png",
  "sceneText": "그림을 글로 묘사한 장면 설명",
  "maxTurns": 20,
  "options": { "hintPenalty": { "enabled": false, "points": 0 }, "timeLimit": { "enabled": false, "seconds": 0 } },
  "answerRules": {
    "combos": [{ "all": [["사고", "미끄러"], ["꾸미", "위장", "조작"]], "answer": "yes" }],
    "no": ["사고", "미끄러", "자살", "강도"],
    "partial": ["물", "머리"],
    "yes": ["살인", "타살", "동업자", "탬퍼"]
  },
  "hints": [{ "no": 1, "afterTurn": 5, "text": "…" }],
  "strongHints": [{ "no": 1, "text": "…" }],
  "strongHintCost": 2,
  "character": { "name": "진행자 하린", "image": "assets/characters/host-harin.png" },
  "closeups": [{ "id": "receipt", "label": "영수증", "rect": { "x": 61.5, "y": 46, "w": 4, "h": 13 }, "image": "assets/scenarios/closeups/receipt.svg" }],
  "difficulties": {
    "easy":   { "label": "이지", "hints": [{ "no": 1, "afterTurn": 3, "text": "…" }], "strongHints": [{ "no": 3, "text": "…" }], "strongHintCost": 1, "closeupSpots": true },
    "normal": { "label": "노멀" },
    "hard":   { "label": "하드", "hints": [{ "no": 1, "afterTurn": 10, "text": "…" }], "strongHints": [{ "no": 1, "text": "…" }], "strongHintCost": 3, "closeups": ["receipt", "memo"] }
  },
  "final": {
    "culprit": { "type": "any", "keywords": ["서지안", "동업자"] },
    "method": { "type": "allGroups", "groups": [["탬퍼", "둔기"], ["위장", "사고처럼"]] },
    "contradiction": { "type": "any", "keywords": ["영수증", "립스틱"] }
  },
  "truth": "…",
  "clues": [{ "name": "영수증", "explanation": "…" }],
  "decoys": [{ "name": "쏟아진 원두", "explanation": "…" }]
}
```
- 서버가 켜질 때 모든 시나리오 파일의 형식을 검사한다. 틀리면 서버를 시작하지 않는다.
- `back/scenarios/`는 정적 파일로 제공하지 않는다.
- `strongHints`의 문장은 열린 것만 응답에 넣는다. `character`, `closeups`는 그림에 보이는 것만 담으므로 처음부터 공개 상태에 넣는다. `closeups.rect`는 사진 크기에 대한 백분율(%)이다.
- `difficulties`(2026-12-19): `easy`·`normal`·`hard` 세 개가 모두 있어야 한다. 각각 `label`(필수)과 바꿀 값만 적는다: `hints`(전체 목록), `strongHints`(전체 목록), `strongHintCost`, `closeups`(위 `closeups`의 id 목록, 순서대로 그 난이도에서 쓸 것), `closeupSpots`(확대 시 근접 사진 위치를 은은히 보일지, 기본 false). 적지 않은 값은 위쪽 값(= 노멀). 바꾼 결과도 위 규칙(힌트 턴 ≤ maxTurns, 번호 중복 금지, 비용 1~maxTurns)으로 검사한다.
- 캐릭터 대사(4종 답마다 2~3문장)는 화면 코드(`front/`)에 둔다. 답의 뜻은 백엔드가 준 코드(`yes`/`no`/`partial`/`irrelevant`)로만 정한다.

### 9.1 변형 풀 (2026-12-22)

- 위쪽은 사건이 함께 쓰는 값(`summary`, `finalQuestions`, `people`, `closeups` 자리 등), `variants[]`는 간단 양식이다. 필드 표와 예시는 [guide-add-case.md](guide-add-case.md).
- 위쪽에 `answerRules`가 있는 파일(카페·미술관·열차)은 그 내용이 첫 변형 `base`다. 위 9장 예시가 이 형식이며 `final`에 `motive`, `cover`가 더해졌다.
- 근접 사진 카드는 `npm run art`가 `cards`로 `front/assets/scenarios/closeups/<사건>-<변형>-<자리>.svg`를 만든다. JSON과 그림이 다르면 테스트가 실패한다.
- 새 장면 4개도 Gemini 그림이다(1344×756 WebP). 그릴 때 쓴 글은 [art-prompts.md](art-prompts.md).

### 9.2 사진 그대로 확대 (2026-12-23)

- 시나리오 JSON의 `"detail": true`면 서버(`sceneDetail()`, `back/src/routes/publicState.js`)가 `scenario.imageHd`(선명한 사진)와 `scenario.detail`(글자 그림) 경로를 준다. 없으면 둘 다 `null`이고 화면은 근접 사진 방식으로 보인다.
- `imageHd`: 1344×756 사진을 3배로 키워 다듬은 webp. `python back/scripts/scene-hd.py [사건 id…]`(Pillow 필요)로 만든다. 원래 사진의 읽을 수 없는 낙서 글자는 이때 지운다. AI 생성 표시는 지우지 않는다.
- `detail`: 사진 좌표(1344×756)의 투명 SVG. `npm run detail`이 `back/scripts/detail-cases.mjs`(카페는 `detail-cafe.mjs`)로 `details/<사건>-<변형>.svg`와 하드용 `-hard.svg`를 만든다. `-hard`에는 배경 글자와 하드 `closeups` 자리의 글자만 들어 있다. CSP 때문에 `style` 속성은 쓰지 않는다.
  - 그림체: `paint-page.js`가 창 없는 브라우저(`paint-browser.mjs`, Edge·Chrome) 안에서 도형을 펜 선·수채화·손글씨 그림(webp)으로 바꿔 SVG에 `<image href="data:…">`로 넣는다. 그 자리의 빛 색을 입힌다. 글은 그림으로만 들어가고 `<text>`는 남지 않는다. `data-art="자리:지문"`으로 원본과 그림이 맞는지 테스트한다.
- 화면(`front/js/scene.js`)은 사진 크기를 실제로 키워 그리고, 글자 SVG의 `viewBox`를 보이는 부분에 맞춰 바꾸므로 확대해도 글자가 또렷하다. SVG를 못 받으면 근접 사진 방식으로 돌아간다.

## 10. 보안 구현

| PRD ID | 구현 |
|--------|------|
| SEC-01 | Supabase Auth만 사용. 백엔드는 비밀번호를 받지 않는다 |
| SEC-02 | `config.jsonc` Auth 설정 (5.2) + 가입 화면에 규칙 안내 |
| SEC-03 | `auth.js` 미들웨어가 `/api/*` 전체에 적용. 손님 표가 있는 요청만 그 앞의 `guest.js`가 손님 저장소로 처리 |
| SEC-04 | 비밀 키는 `back/.env`·Render 환경 변수에만. `front/js/config.js`에는 공개 키만. 커밋 전 `sb_secret_`, `service_role`, `rnd_` 문자열 검색 |
| SEC-05 | 6.2 RLS. 배포 뒤 계정 2개로 확인 |
| SEC-06 | 시나리오 JSON은 `back/`에만. 응답 형태를 7장대로 고정 |
| SEC-07 | 6.3 조건부 갱신, 단계 검사, 턴·힌트는 서버 값만 사용 |
| SEC-08 | `express.json({ limit: '10kb' })`, 필드별 타입·길이 검사 |
| SEC-09 | 프론트는 `textContent`로만 출력 (`innerHTML`에 사용자 입력 금지). `helmet` CSP |
| SEC-10 | `cors({ origin: ALLOWED_ORIGINS })`, Render HTTPS, Supabase Site URL·허용 목록 |
| SEC-11 | Supabase MCP `get_advisors` (security, performance) |

## 11. 환경 변수

| 이름 | 위치 | 공개 여부 | 설명 |
|------|------|-----------|------|
| `SUPABASE_URL` | back, front | 공개 | Supabase 주소 |
| `SUPABASE_PUBLISHABLE_KEY` | front | 공개 | 공개 키 (anon) |
| `SUPABASE_SECRET_KEY` | back | **비밀** | 비밀 키 (service_role). 백엔드 전용 |
| `ALLOWED_ORIGINS` | back | 공개 | CORS 허용 프론트엔드 주소 (쉼표 구분) |
| `PORT` | back | 공개 | Render가 정해 줌 |
| `API_BASE_URL` | front | 공개 | 백엔드 주소 |

- 프론트엔드 값은 `front/js/config.js`에 들어간다. 배포 때는 Render 빌드 명령이 환경 변수로 이 파일을 만든다.

## 12. 배포 절차와 도구 (MCP 우선)

| 작업 | 도구 | 이유 |
|------|------|------|
| Supabase 프로젝트 확인·생성 | MCP `list_projects` / `create_project` | |
| 마이그레이션 적용 | MCP `apply_migration` (`DB/supabase/migrations/` 파일 내용) | |
| 테이블·RLS 확인 | MCP `list_tables`, `execute_sql` | |
| 공개 키·주소 확인 | MCP `get_publishable_keys`, `get_project_url` | |
| Auth 설정 반영 (비밀번호 정책, 이메일 확인, 주소) | CLI `supabase config push` | MCP에 Auth 설정 도구가 없음 |
| 비밀 키 확인 | CLI `supabase projects api-keys` 또는 대시보드 | MCP가 비밀 키를 주지 않음 |
| 보안 점검 | MCP `get_advisors` | |
| Render 서비스 생성 | MCP `create_static_site`, `create_web_service` | 쓰기 가능한 키로 교체 후 (13장 D4) |
| Render 환경 변수 | MCP `update_environment_variables` | 쓰기 권한 필요 |
| 배포 확인·로그 | MCP `list_deploys`, `list_logs` | |

## 13. 결정 사항

| # | 질문 | 결정 | 따라오는 일 |
|---|------|------|-------------|
| D1 | 로컬 단계 DB·로그인 | WSL2 + Docker Desktop 설치 후 Supabase 로컬 스택(`npx supabase --workdir DB start`) | 설치·재부팅은 사용자가 관리자 권한으로 진행. 로컬 주소: API `http://127.0.0.1:54321`, Studio `http://127.0.0.1:54323` |
| D2 | Render 배포 형태 | 서비스 2개: `front/` Static Site + `back/` Web Service | CORS에 프론트 주소 등록, 프론트 `API_BASE_URL`에 백엔드 주소 |
| D3 | 배포용 Supabase 프로젝트 | 서울 리전(`ap-northeast-2`)에 새 프로젝트 생성 | MCP `create_project` 전에 비용(무료) 확인. 기존 프랑크푸르트 프로젝트는 건드리지 않음 |
| D4 | Render API 키 | 쓰기 가능한 키를 사용자가 새로 발급해 `RENDER_API_KEY` 교체 | 기존 읽기 전용 키는 교체 후 폐기. 배포는 MCP로 진행 |
| D5 | 게임 화면 개편 (2026-12-18) | 질문 20번, 강한 힌트 API, `strong_hints` 컬럼·턴 상한 변경은 **새 마이그레이션 파일**로. 소리는 Web Audio로 생성 | 로컬 `db reset`으로 확인 후 클라우드는 MCP `apply_migration`. 프론트 CSP에 Web Audio·새 이미지 경로가 막히지 않는지 확인 |
| D6 | 난이도 (2026-12-19) | `games.difficulty` 컬럼은 **새 마이그레이션 파일**로 추가(기본 `normal`, 검사 제약). 규칙 값은 시나리오 JSON `difficulties`, 판단은 백엔드 | 로컬 `db reset` 확인 후 클라우드 MCP `apply_migration`(이력 버전을 파일 이름과 맞춤). 컬럼 추가·기본값이라 배포된 옛 코드와 호환 |
