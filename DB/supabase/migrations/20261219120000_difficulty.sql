-- WU-13: 난이도 선택 (이지·노멀·하드)
-- 근거: docs/2_TECH_SPEC.md 6.1, 13(D6) · docs/1_PRD.md R15, 4.10
-- 바뀌는 것
--   - games.difficulty text 추가 (easy / normal / hard, 기본 normal)
--     난이도별 규칙 값(힌트 턴·강한 힌트·근접 사진)은 시나리오 JSON에 있고, 판에는 고른 난이도만 저장한다.
-- 옛 백엔드 코드와 호환: 기본값 있는 컬럼 추가뿐이다. 난이도를 모르는 옛 코드가 만든 판과 기존 판은 normal.
-- 권한·RLS 정책은 그대로다 (authenticated 는 자기 행 SELECT 만, 쓰기는 백엔드 service_role 만).

alter table public.games
  add column difficulty text not null default 'normal'
    constraint games_difficulty_check check (difficulty in ('easy', 'normal', 'hard'));

comment on column public.games.difficulty is '판의 난이도 (easy/normal/hard). 새 판을 만들 때만 정하고 바꾸지 않는다.';
