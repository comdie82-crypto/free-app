# CLAUDE.md — 그림 추리 게임 (Aiffel_Agent4th_MQ1)

## 0. 작업 전에 반드시 할 일

**이 프로젝트의 모든 세션은 코드·설정·문서를 건드리기 전에 '작업 전 계획 문서'를 먼저 읽는다.** 질문에 답만 하는 경우에도 프로젝트 내용이 걸리면 먼저 읽는다.

1. [`docs/README.md`](docs/README.md)를 읽는다. 문서 목록, 작업 인덱스, 진행 현황이 있다.
2. README의 **진행 현황**에서 이번에 할 작업(WU)을 확인한다. 사용자가 다른 작업을 지시하면 README의 **상황별 인덱스**를 본다.
3. README의 **작업 인덱스**에 적힌 문서와 절만 읽는다. 문서 전체를 처음부터 끝까지 읽지 않는다.
4. 바로 앞 WU의 인수인계 메모 `docs/handoff/WU-xx.md`를 읽는다.
5. 읽은 뒤 이번 세션에서 할 일을 한두 줄로 사용자에게 말하고 시작한다.

계획 문서: [1_PRD.md](docs/1_PRD.md) · [2_TECH_SPEC.md](docs/2_TECH_SPEC.md) · [3_WORK_UNITS.md](docs/3_WORK_UNITS.md) · [4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md) · [README.md](docs/README.md)

## 1. 작업 규칙

- **한 세션 = 한 WU.** 그 WU의 작업 범위 밖 파일은 고치지 않는다. 범위 밖 문제는 인수인계 메모의 "다음에 할 일"에 적는다.
- **계획과 다르게 해야 하면 먼저 사용자에게 묻는다.** 결정되면 해당 계획 문서를 고치고 `docs/README.md` 변경 기록에 한 줄 남긴다.
- **WU가 끝나면** [3_WORK_UNITS.md](docs/3_WORK_UNITS.md) 2.3절 순서를 따른다: 완료 기준 확인 → 인수인계 메모 작성 → README 진행 현황에서 **자기 WU 줄만** 수정 → 커밋.
- **git**: 테스트를 통과하면 커밋만 한다. **push는 사용자가 요청할 때만** 한다. 커밋 작성자 이메일은 GitHub noreply 주소(이 저장소 설정)를 그대로 쓴다.
- **폴더**: 프론트엔드 `front/`, 백엔드 `back/`, DB `DB/` (Supabase CLI는 `npx supabase --workdir DB ...`).
- **Render·Supabase 작업은 MCP를 먼저 쓰고**, MCP로 안 되는 것만 CLI로 한다.

## 2. 절대 지킬 보안 원칙

- 비밀 키(`SUPABASE_SECRET_KEY`, service_role), 접속 토큰, Render API 키의 **값**을 코드·문서·인수인계 메모·커밋·채팅에 쓰지 않는다. 이름만 쓴다. 비밀 값은 `back/.env`(git 제외)와 Render 백엔드 환경 변수에만 둔다.
- 프론트엔드(`front/`)에는 **공개 키만** 둔다.
- 비밀 키나 토큰이 한 번이라도 노출되었으면 작업을 멈추고 사용자에게 알려 **재발급**하게 한다.
- 시나리오 JSON(`back/scenarios/`)은 정답이 들어 있으므로 브라우저로 내려보내지 않는다. 게임 규칙 판단(턴, 힌트, 판정)은 백엔드만 한다.
- 모든 테이블에 RLS를 켠다. DB 변경은 `DB/supabase/migrations/`의 SQL 파일로만 한다.
- 사용자 입력은 화면에 `textContent`로만 넣는다.

## 3. 기타

- 답변은 한국어로 한다.
- 결제·비용이 생기는 작업(Supabase 프로젝트 생성 등)은 먼저 비용을 확인하고 사용자 동의를 받는다.
