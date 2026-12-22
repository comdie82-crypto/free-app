# 문서 목록과 작업 인덱스

> 문서 상태: v1.8 (2026-12-22) — WU-18 사건 3개 추가 (이전 v1.7: WU-17 변형 풀·재수사, 추가 가이드 (이전 v1.6: 첫 화면은 [게임 시작]·[이어하기]만 (v1.5: 사건 랜덤 시작(첫 화면) (v1.4: WU-16 완료(추가 시나리오 그림), game.js 안내 문구 버그 수정 (v1.3: WU-15 완료(추가 시나리오 글·데이터) (v1.2: 추가 시나리오 WU-15·WU-16 (v1.1: WU-10 완료(최종 점검, MVP 완료) (v1.0: WU-14 완료(그림체 현장 그림·진행자) (v0.9: 난이도 선택 WU-13, 그림체·로그인 화면 WU-14 추가 (WU-13 → WU-14 → WU-10))
> 모든 세션은 이 파일부터 읽는다. 여기서 **지금 할 작업에 필요한 문서와 절만** 골라 읽는다.

## 1. 프로젝트 한 줄 요약

가입한 사용자가 현장 사진 한 장을 보고 진행자 캐릭터에게 최대 20번 질문해 `예/아니요/일부 맞음/무관함` 답과 자동 힌트로 단서를 모은 뒤 범인·동기·범행 방법·은폐·결정적 단서를 맞히는 **웹 '그림 추리 게임'** MVP.
프론트엔드 `front/`(HTML·JS), 백엔드 `back/`(Express), DB `DB/`(Supabase). 로컬에서 만든 뒤 Render + Supabase로 배포한다.

## 2. 세션 시작 순서 (모든 세션 공통)

1. 루트 `CLAUDE.md`
2. **이 파일** — 6장 진행 현황에서 지금 할 WU를 확인
3. 4장 작업 인덱스에서 그 WU 줄에 적힌 **문서와 절만** 읽기
4. 바로 앞 WU의 인수인계 메모 `docs/handoff/WU-xx.md`
5. 작업 시작. 끝나면 [3_WORK_UNITS.md](3_WORK_UNITS.md) 2.3절(세션 끝) 순서대로 마무리

## 3. 문서 목록

| # | 문서 | 담긴 내용 | 언제 읽나 |
|---|------|-----------|-----------|
| 1 | [1_PRD.md](1_PRD.md) | 무엇을 만드는가: 목표·성공 기준, 게임 규칙, 키워드 판정, 기본 시나리오 '마감 후 카페'와 그림 구성, 만들/안 만들 기능, 화면, 게임 상태, 보안 요구사항, 결정 사항 | 기능·규칙·시나리오를 다룰 때 |
| 2 | [2_TECH_SPEC.md](2_TECH_SPEC.md) | 어떻게 만드는가: 구성도, 스택, 폴더 구조, 실행 환경, 로그인 흐름, DB·RLS, API, 게임 엔진, 시나리오 JSON 형식, 보안 구현, 환경 변수, 배포 도구, 결정 사항 | 코드를 쓰거나 고칠 때 |
| 3 | [3_WORK_UNITS.md](3_WORK_UNITS.md) | 어떤 순서로 만드는가: 작업 규칙, 인수인계 양식, WU-01~WU-14 각각의 목표·범위·완료 기준·테스트 | 모든 작업 세션 (자기 WU 절만) |
| 4 | [4_FINAL_CHECKLIST.md](4_FINAL_CHECKLIST.md) | 다 됐는가: 정상 동작, 비정상 사용 대응, 보안 40개, 배포·설정, 실사용 전 할 일, 코드·문서 | WU-10, 또는 보안 기준을 확인할 때 |
| 5 | README.md (이 파일) | 문서 목록, 작업 인덱스, 진행 현황 | 모든 세션 맨 처음 |
| - | [guide-add-case.md](guide-add-case.md) | 새 사건·새 변형을 넣을 때 어디에 어떤 필드를 쓰는지 | 사건·변형을 추가할 때 |
| - | [art-prompts.md](art-prompts.md) | 새 사건 7개 장면 그림을 그릴 때 쓴 글(Gemini) | 장면 그림을 새로 그리거나 고칠 때 |
| - | `handoff/WU-xx.md` | 각 WU가 끝날 때 쓴 인수인계 메모 | 다음 WU 시작할 때 |

## 4. 작업 인덱스 — WU별로 읽을 것

| WU | 작업 | 읽을 문서·절 | 이전 메모 |
|----|------|--------------|-----------|
| WU-01 | 백엔드 뼈대 + 게임 엔진 | WORK_UNITS WU-01 · PRD 4.2~4.4 · TECH_SPEC 3, 8, 9 | 없음 |
| WU-02 | 기본 시나리오 JSON + 로더 | WORK_UNITS WU-02 · PRD 4.5~4.7 · TECH_SPEC 9 | WU-01 |
| WU-03 | 시나리오 그림 (SVG) | WORK_UNITS WU-03 · PRD 4.7~4.8 | 없음 |
| WU-04 | 프론트엔드 화면 (목업 API) | WORK_UNITS WU-04 · PRD 4.1~4.2, 6 · TECH_SPEC 3, 5.1, 7 · CHECKLIST 2.1~2.3 (화면에서 막아야 할 비정상 사용) | WU-03 |
| WU-05 | 로컬 Supabase (Auth, 테이블, RLS) | WORK_UNITS WU-05 · TECH_SPEC 4, 5.2, 6 · CHECKLIST 3.2 | 없음 (Docker 설치 확인) |
| WU-06 | 백엔드 API | WORK_UNITS WU-06 · TECH_SPEC 6.3, 7, 10, 11 · CHECKLIST 2.5, 3.1~3.4 | WU-02, WU-05 |
| WU-07 | 프론트 ↔ 백엔드·로그인 연결 | WORK_UNITS WU-07 · TECH_SPEC 5, 11 · PRD 2.3 · CHECKLIST 2.1~2.2 | WU-04, WU-06 |
| WU-08 | Supabase 클라우드 이식 | WORK_UNITS WU-08 · TECH_SPEC 12, 13 · CHECKLIST 3.2, 3.6 | WU-07 |
| WU-09 | Render 배포 | WORK_UNITS WU-09 · TECH_SPEC 4, 11, 12 · CHECKLIST 3.3, 3.5, 4 | WU-08 |
| WU-11 | 게임 규칙 개편 (백엔드·DB·시나리오) | WORK_UNITS WU-11 · PRD 4.2, 4.6~4.7, 4.9, 7 · TECH_SPEC 6~9, 13 | WU-09 |
| WU-12 | 게임 화면 개편 (프론트엔드) | WORK_UNITS WU-12 · PRD 4.7, 4.9 · TECH_SPEC 7, 9 · CHECKLIST 1, 3.4~3.5 | WU-11 |
| WU-13 | 난이도 선택 (이지·노멀·하드) | WORK_UNITS WU-13 · PRD 4.2, 4.7, 4.9, 4.10 · TECH_SPEC 6~9, 13(D6) | WU-11, WU-12 |
| WU-14 | 그림체 현장 그림·진행자·게임 사이트풍 로그인 화면 | WORK_UNITS WU-14 · PRD 4.6~4.8 · TECH_SPEC 9 · CHECKLIST 3.5 | WU-13 |
| WU-10 | 최종 점검 (WU-14 뒤에 진행) | CHECKLIST 전체 · PRD 2.3 | WU-14 (WU-09·WU-12도 참고) |
| WU-15 | 추가 시나리오 2개 (글·데이터) | WORK_UNITS WU-15 · PRD 4.5~4.7, 4.10, 4.11 · TECH_SPEC 9 | WU-10 |
| WU-16 | 추가 시나리오 그림 (Gemini) | WORK_UNITS WU-16, WU-14 · PRD 4.6, 4.8, 4.11 | WU-15 (WU-14도 참고) |
| WU-17 | 변형 풀·새 사건 4개·연속 줌·진행도·재수사 | WORK_UNITS WU-17 · PRD 4.12~4.14 · TECH_SPEC 6.1, 7, 8, 9.1 · guide-add-case.md | WU-16 |
| WU-18 | 사건 현장이 아닌 장소 사건 3개(빨래방·우체국·호텔 로비) | WORK_UNITS WU-18 · guide-add-case.md · art-prompts.md | WU-17 |

- 표에 없는 절은 **필요할 때만** 찾아 읽는다. 문서 전체를 처음부터 끝까지 읽지 않는다.

## 5. 상황별 인덱스 — WU 밖의 일을 할 때

| 이런 일을 할 때 | 읽을 것 |
|----------------|---------|
| 게임 규칙을 바꾸거나 확인 | PRD 4.2~4.4, 4.10(난이도) · TECH_SPEC 8 |
| 새 사건·새 변형 추가 | [guide-add-case.md](guide-add-case.md) · PRD 4.5~4.6, 4.12 |
| 그림 교체 | PRD 4.6 (그림 기준), 4.8 · TECH_SPEC 9 (`image` 경로) |
| API를 고치거나 추가 | TECH_SPEC 7, 10 · CHECKLIST 2.5, 3 |
| DB 테이블·RLS 변경 | TECH_SPEC 6 · CHECKLIST 3.2 (마이그레이션 파일로만 변경) |
| 로그인·비밀번호 정책 | PRD 8.1 · TECH_SPEC 5 |
| 보안 문제 발견·검토 | PRD 8 · TECH_SPEC 10 · CHECKLIST 3 |
| 환경 변수·키 | TECH_SPEC 11 · CHECKLIST 3.3 |
| 배포·Render·Supabase 작업 | TECH_SPEC 4, 12 (MCP 우선, 안 되면 CLI) |
| 범위 판단 (만들까 말까) | PRD 5 · PRD 9 결정 사항 |
| 실사용 준비 | PRD 8.2 · CHECKLIST 5 |

## 6. 진행 현황

각 WU 세션은 시작할 때 `진행 중`, 끝날 때 `완료`로 **자기 WU 줄만** 고친다 (동시에 도는 세션과 겹치지 않게). 상태: `대기` · `진행 중` · `완료` · `막힘`

| WU | 상태 | 인수인계 메모 | 커밋 | 비고 |
|----|------|---------------|------|------|
| 계획 문서 | 완료 | - | - | docs/ 5개 + 루트 CLAUDE.md |
| WU-01 | 완료 | [handoff/WU-01.md](handoff/WU-01.md) | `git log --grep "WU-01"` | 엔진 4개 + 테스트 37개 통과 |
| WU-02 | 완료 | [handoff/WU-02.md](handoff/WU-02.md) | `git log --grep "WU-02"` | 시나리오 id cafe-after-hours, 테스트 148개 통과 |
| WU-03 | 완료 | [WU-03.md](handoff/WU-03.md) | `git log --grep "WU-03"` | 그림 viewBox 0 0 1600 900 |
| WU-04 | 완료 | [handoff/WU-04.md](handoff/WU-04.md) | `git log --grep "WU-04"` | 목업은 `?mock=1`, 그림 확대 보기 추가 |
| WU-05 | 완료 | [handoff/WU-05.md](handoff/WU-05.md) | `git log --grep "WU-05"` | RLS 테스트 31개 통과. 설정 파일은 `config.jsonc`(CLI 3.7) |
| WU-06 | 완료 | [handoff/WU-06.md](handoff/WU-06.md) | `git log --grep "WU-06"` | 스모크 88개 통과. 포트 3000, API phase는 `accusing`(DB는 `final`) |
| WU-07 | 완료 | [handoff/WU-07.md](handoff/WU-07.md) | `git log --grep "WU-07"` | supabase-js 2.120.1(CDN+SRI), 로컬 S1~S7 확인 |
| WU-08 | 완료 | [handoff/WU-08.md](handoff/WU-08.md) | `git log --grep "WU-08"` | ref `kulfcjzsbniqtwsbhafv`(서울), advisor security 0, 클라우드 스모크 88개 통과 |
| WU-09 | 완료 | [handoff/WU-09.md](handoff/WU-09.md) | `git log --grep "WU-09"` | 프론트 `https://free-app-web.onrender.com`, 백엔드 `https://free-app-api.onrender.com`(Free). S1~S7은 API 점검, 로그인 화면 플레이는 WU-10 |
| WU-11 | 완료 | [handoff/WU-11.md](handoff/WU-11.md) | `git log --grep "WU-11"` | 단위 192·RLS 35·스모크 116 통과. 강한 힌트 API, 클라우드 마이그레이션 적용(advisor Auth 경고 1건은 메모 참고). 아직 push 안 함 |
| WU-12 | 완료 | [handoff/WU-12.md](handoff/WU-12.md) | `git log --grep "WU-12"` | 목업·로컬 백엔드로 데스크톱·375px 한 판, 콘솔 오류 0. ⑩ 배포 헤더는 push 때 적용·확인(메모 참고) |
| WU-13 | 완료 | [handoff/WU-13.md](handoff/WU-13.md) | `git log --grep "WU-13"` | 단위 246·RLS 40·스모크 144 통과. 세부 값은 Claude 제안(PRD 4.10). 클라우드 마이그레이션 적용, 아직 push 안 함 |
| WU-14 | 완료 | [handoff/WU-14.md](handoff/WU-14.md) | `git log --grep "WU-14"` | 현장 그림 그림체 일러스트(좌표 7곳 다시 잡음)·진행자 하린 새 그림·로그인 화면. 단위 246 통과. 아직 push 안 함 |
| WU-10 | 완료 | [handoff/WU-10.md](handoff/WU-10.md) | `git log --grep "WU-10"` | 배포 대상 점검 스크립트 134개 통과, 체크리스트 1~4·6장 모두 ✅(보안 40/40, S-38 무료 플랜 예외 1건 사용자 결정). **MVP 완료** |
| WU-15 | 완료 | [handoff/WU-15.md](handoff/WU-15.md) | `git log --grep "WU-15"` | 미술관·야간 열차 JSON(사용자 확인), 근접 사진 12·임시 배치도 2. 단위 362·추가 스모크 52·기존 스모크 144 통과. 아직 push 안 함 |
| WU-16 | 완료 | [handoff/WU-16.md](handoff/WU-16.md) | `git log --grep "WU-16"` | Gemini 그림 2장(미술관 1안·열차 2안, 표시 제거)·근접 사진 좌표 12곳. 단위 362·추가 스모크 52 통과, 12곳 클릭·375px 확인. push·배포 `5f70d71` live, 배포 사이트에서 랜덤 시작·이어하기 확인 |
| WU-17 | 완료 | [handoff/WU-17.md](handoff/WU-17.md) | `git log --grep "WU-17"` | 사건 7개·변형 17개. 단위 424·RLS 46·스모크 144+52 통과, 375px·데스크톱 확인. 클라우드 마이그레이션 적용, `98350fd` 배포 live. 로그인 뒤 한 판은 배포 사이트에서 아직 확인 안 함 |
| WU-18 | 완료 | [handoff/WU-18.md](handoff/WU-18.md) | `git log --grep "WU-18"` | 사건 10개·변형 23개. 그림 사용자 확인. 단위 449·스모크 144+52 통과, 1440×900·375px 확인. 아직 push 안 함 |

### 사용자가 해야 할 일
| 할 일 | 필요한 WU | 상태 |
|-------|-----------|------|
| WSL2 + Docker Desktop 설치 | WU-05 | 대기 (오후 5시 55분 이후 예정) |
| 쓰기 가능한 Render API 키 발급, 예전 키 삭제 | WU-09 | 대기 (오후 5시 55분 이후 예정) |

## 7. 문서 관리 규칙

- 계획과 다르게 구현해야 하면 **먼저 사용자에게 묻고**, 결정되면 해당 문서를 고친 뒤 작업한다.
- 문서를 고치면 맨 위 "문서 상태" 줄의 버전과 날짜를 올리고, 아래 8장 변경 기록에 한 줄 남긴다.
- 문서와 인수인계 메모에 비밀 키·토큰 값을 절대 쓰지 않는다. 이름만 쓴다.

## 8. 변경 기록

| 날짜 | 문서 | 내용 |
|------|------|------|
| 2026-12-22 | PRD·TECH_SPEC·WORK_UNITS·가이드·art-prompts | 사용자 요청 WU-18: 사건 현장이 아닌 장소를 보여 주는 사건 3개(24시 빨래방·우체국·호텔 로비, 변형 2개씩) 추가. 우체국 그림은 우체국 느낌이 약하다는 의견에 따라 다시 그림 |
| 2026-12-22 | PRD·가이드·(시나리오·프론트) | 사용자 요청: 최종 추리 질문을 모든 사건 공통의 단순한 문장으로 바꿈(예: "범인은 왜 죽였나요?". 피해자 이름은 1번에만, 용의자 말 인용 없음). 진행자 하린의 대사를 차분한 '-습니다' 말투로 바꿈 |
| 2026-12-22 | PRD·TECH_SPEC·art-prompts | 사용자 요청: 새 사건 4개의 장면 그림을 기존 3개와 같은 그림체(Gemini)로 바꾸고, 사건 '폭풍 속 등대'를 '막차를 기다리는 역'으로 교체. 장면이 사건 현장이 아니어도 되고 과정을 유추하는 장소여도 됨 |
| 2026-12-22 | (프론트)·CHECKLIST | 사용자 요청: 무료 백엔드가 잠든 뒤 첫 접속이 CORS 오류로 실패하던 문제 수정(`front/js/wake.js`). 깨우는 동안 안내하고 자동으로 다시 요청. 질문·강한 힌트·최종 추리는 두 번 처리되지 않게 다시 눌러 달라고 안내 |
| 2026-12-22 | PRD·(프론트) | 사용자 결정: 첫 화면에서 사건 파일(카드)을 지움. 어떤 사건인지는 시작한 뒤에만 알 수 있고, 진행률·마스터·최고 기록은 결과 화면에서만 보여 줌 |
| 2026-12-22 | PRD·TECH_SPEC·WORK_UNITS·CHECKLIST·가이드 | 사용자 요청 WU-17: 변형 풀(실시간 AI 생성 안 씀), 새 사건 4개, 최종 질문 5개(5 완벽·3~4 부분), 1~4배 연속 줌, 단계 상승, 수집률·마스터·재수사. 첫 화면에 사건 카드를 다시 두어 2026-12-21 '사건을 고르지 않음' 결정을 바꿈. `games`에 `variant_id`·`mode`·`stage` 추가 |
| 2026-12-21 | (프론트) | 사용자 요청: 첫 화면에서 하린 말풍선 오른쪽에 [게임 시작]·[이어하기]를 위아래로(두 버튼 높이 합 = 말풍선 높이), 아래에 '이렇게 풀어요'(살펴보기·질문 20번·힌트·최종 추리 4단계)와 무작위 출제 안내 |
| 2026-12-21 | (프론트) | 사용자 요청: 첫 화면에 진행자 하린 소개(로그인 화면 문구)를 다시 넣고, [게임 시작]·[이어하기]를 한 틀 안에 나란히. [게임 시작]을 누르면 그 줄 대신 '난이도를 고르세요'(틀 밖)와 이지·노멀·하드만 묶은 틀을 보여 주고 [이어하기]는 숨김, [← 돌아가기]로 되돌아감 |
| 2026-12-21 | PRD·TECH_SPEC·(프론트·백엔드) | 사용자 결정: 첫 화면에서 사건 제목·기록 칸·안내 문장을 빼고 [게임 시작]·[이어하기]만. [이어하기]는 하나이고 여러 판이면 마지막에 한 판으로(목록 API에 `inProgressUpdatedAt` 추가, DB 변경 없음). PRD v1.7, TECH_SPEC v0.7 |
| 2026-12-21 | PRD·(프론트) | 사용자 결정: 사건을 목록에서 고르지 않고 [게임 시작] → 난이도 선택 → **사건 랜덤**. 안 푼(완벽 해결 못한) 사건 우선, 진행 중인 판은 [이어하기] 따로, 첫 화면에는 사건별 기록만 작게 (PRD v1.6: 흐름, 4.10, G-01, 6장, 9장). `front/index.html`·`js/index.js`·`css/lobby.css`, 게임 화면 돌아가기 문구 '첫 화면으로'. 서버·API 변경 없음 |
| 2026-12-21 | (프론트) | 사용자 요청으로 `front/js/game.js` 버그 수정: `SLOW_TEXT`를 쓰기 전에 선언하도록 상단으로 옮김. 게임 불러오기가 3초를 넘으면(콜드 스타트) ReferenceError가 나고 X-29 안내 문구가 안 뜨던 문제. WU-16 확인 중 발견 |
| 2026-12-21 | PRD·WORK_UNITS | WU-15 사용자 결정: 두 사건 줄거리·단서 확정(PRD 4.11 확정 세부), 근접 사진은 하위 폴더 대신 `closeups/<사건 id>-<이름>.svg`(로더 그대로), 그림 전에는 장면 설명을 넣은 임시 `<id>-draft.svg` |
| 2026-12-21 | PRD·WORK_UNITS·CHECKLIST·README | 사용자 요청으로 추가 시나리오 2개(미술관·야간 열차) 결정: 규칙·그림체는 카페와 같게. PRD 4.11, WU-15·WU-16, N-27 추가. TECH_SPEC은 형식 변경 없음 |
| 2026-12-18 | 1~4 | 계획 문서 초안 작성 (PRD v0.6, TECH_SPEC v0.2, WORK_UNITS v0.2, CHECKLIST v0.3) |
| 2026-12-18 | README | 작성. 읽는 범위는 인덱스의 절만, 변경 기록은 이 표에 남기기로 결정 |
| 2026-12-18 | CLAUDE.md | 루트에 작성. 모든 세션이 docs/README.md부터 읽고 작업하도록 규칙화 |
| 2026-12-18 | PRD·TECH_SPEC | 시나리오 그림을 SVG에서 Gemini 실사형 이미지(`cafe-after-hours.png`)로 변경. 장면 설명에 영수증·메모 글자와 작은 단서 보완 |
| 2026-12-18 | TECH_SPEC·WORK_UNITS·CHECKLIST | Supabase 설정 파일 `config.toml` → `config.jsonc` (CLI 3.7 `init` 기본 형식, 항목은 같음). 사용자 확인 후 반영 |
| 2026-12-18 | PRD·TECH_SPEC·WORK_UNITS·CHECKLIST | 사용자 요청으로 게임 화면 개편 결정: 질문 20번(힌트 5·10·14·17턴), 강한 힌트(질문 2번 차감, 2개), 여성 형사 캐릭터 윤서하 경위, 전체 화면 사진·부드러운 줌·근접 사진(미끼 포함), Web Audio 배경음·효과음. WU-11·WU-12를 WU-10 앞에 추가 |
| 2026-12-18 | PRD·TECH_SPEC·WORK_UNITS·CHECKLIST·시나리오 | 사용자 요청으로 질문 받는 캐릭터를 형사 윤서하 경위 → 카지노 딜러 느낌의 진행자 NPC '하린'(`assets/characters/host-harin.png`)으로 변경. 이미지는 Gemini로 생성해 사용자가 확인 |
| 2026-12-18 | PRD | WU-12: 캐릭터 이미지를 Gemini 표시가 있는 아래쪽을 잘라 640×846으로 줄임(4.7 캐릭터 표의 크기 설명만 수정) |
| 2026-12-18 | PRD·WORK_UNITS·CHECKLIST | 사용자 요청으로 게임 화면 소리에서 배경음(비 오는 밤)을 빼고 효과음만 둠 (PRD 4.9·G-16, WU-12 ⑥, N-24) |
| 2026-12-18 | PRD | 사용자 요청으로 근접 사진 위치 표시(확대 시 빛남)를 없애고, 확대한 뒤 아무 곳이나 눌러 살펴보는 방식으로 변경 (PRD 4.9) |
| 2026-12-18 | (시나리오) | 사용자 요청으로 질문 판정을 AI 대신 키워드 규칙 보강으로 개선: 사건에 없는 이야기(애인·바람·치정·공범 등)는 아니요, 관계자·아는 사람은 예, 서지안+이준호 묶음은 일부 맞음 (`back/scenarios/cafe-after-hours.json`, 테스트 질문 28개 추가) |
| 2026-12-18 | PRD | 사용자 요청으로 힌트 4개·강한 힌트 2개를 막연한 문구에서 구체적인 단서(대걸레·영수증·컵·우산·녹화기·탬퍼)를 가리키는 문구로 변경 (PRD 4.6 힌트 표 v1.1, `back/scenarios/cafe-after-hours.json`) |
| 2026-12-19 | PRD·TECH_SPEC·WORK_UNITS·CHECKLIST | 사용자 결정으로 난이도 선택(이지·노멀·하드) 추가: 질문 횟수는 같고 힌트·단서에 차이(**사용자 방향 + 세부 값은 Claude 제안**, PRD 4.10). `games.difficulty` 새 마이그레이션, 시나리오 `difficulties`. WU-13 추가, 사용자 요청으로 실사풍 현장 사진·게임 사이트풍 로그인 화면 WU-14 추가. 순서 WU-13 → WU-14 → WU-10 |
| 2026-12-19 | PRD·WORK_UNITS | WU-14 사용자 결정: 현장 그림을 '실사풍'이 아닌 그림체 일러스트로(사진 첨부 변환이 사진과 거의 같아 장면 설명으로 새로 그림, 근접 사진 좌표 재조정), 진행자 하린도 밝은 세미 리얼 그림체로 새로 그림(카드 없음), 로그인 화면에서 진행자 사진 제외 |
| 2026-12-20 | CHECKLIST | WU-10 사용자 결정: S-38에서 무료 플랜에서 켤 수 없는 `auth_leaked_password_protection` 1건은 사유와 함께 허용(E-02). 점검 결과·최종 판정 기록 |
