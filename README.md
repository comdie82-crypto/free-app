# free-app — 그림 추리 게임

현장 그림 한 장을 보고 진행자 '하린'에게 최대 20번 질문해 단서를 모은 뒤, 범인·범행 방식·결정적 모순을 맞히는 웹 추리 게임입니다.
진행자는 `예 / 아니요 / 일부 맞음 / 무관함`으로만 답하고, 정해진 턴마다 힌트가 열립니다. 질문 2번을 쓰면 강한 힌트도 들을 수 있습니다. 난이도는 이지·노멀·하드 세 가지입니다.

## 배포 주소

| 구분 | 주소 |
|------|------|
| 게임 (프론트엔드) | https://free-app-web.onrender.com |
| API (백엔드) | https://free-app-api.onrender.com (`/api/health`) |

- 이메일과 비밀번호(8자 이상, 영문 대문자·소문자·숫자 포함)로 가입하면 바로 플레이할 수 있습니다.
- 백엔드는 무료 요금제라 15분 동안 쓰지 않으면 잠듭니다. 처음 접속하면 30~60초쯤 걸릴 수 있습니다.

## 구성

| 폴더 | 내용 |
|------|------|
| `front/` | HTML·CSS·JavaScript 화면 (로그인, 사건 목록, 게임). Render Static Site |
| `back/` | Express API, 게임 엔진(질문 판정·힌트·최종 판정), 시나리오 JSON. Render Web Service |
| `DB/` | Supabase 설정(`config.jsonc`)과 마이그레이션 SQL (Auth, `games`·`game_questions`, RLS) |
| `docs/` | 계획 문서(PRD, 기술 명세, 작업 단위, 최종 체크리스트)와 인수인계 메모 |

정답이 들어 있는 시나리오 파일은 백엔드에만 있고, 게임 규칙(턴·힌트·판정)은 모두 백엔드가 판단합니다.

## 로컬에서 실행하기

필요한 것: Node.js 22, Docker Desktop(로컬 Supabase용), Python(정적 서버용)

```bash
# 1. 로컬 Supabase 켜기 (DB·Auth)
npx supabase --workdir DB start

# 2. 백엔드 (back/.env.example을 back/.env로 복사해 값 채우기)
cd back
npm install
npm start            # http://localhost:3000

# 3. 프론트엔드 (다른 터미널, 저장소 루트에서)
python -m http.server 5173 --bind 127.0.0.1 --directory front
# 브라우저에서 http://localhost:5173/login.html
```

- 백엔드 없이 화면만 보려면 주소 끝에 `?mock=1`을 붙입니다 (목업 모드).
- 비밀 키(`SUPABASE_SECRET_KEY`)는 `back/.env`에만 두고 커밋하지 않습니다.

## 테스트

```bash
cd back
npm test                       # 게임 엔진·시나리오 단위 테스트
npm run test:api               # 로컬 Supabase 대상 API 스모크 테스트
node test/final-check.mjs      # 배포 주소 대상 최종 점검 (API·보안)
```

최종 점검 결과는 [docs/4_FINAL_CHECKLIST.md](docs/4_FINAL_CHECKLIST.md)에 있습니다.
