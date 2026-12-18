-- WU-11: 질문 20번 개편과 강한 힌트
-- 근거: docs/2_TECH_SPEC.md 6.1, 13(D5) · docs/1_PRD.md R2, R13
-- 바뀌는 것
--   - games.turn 상한 10 → 50 (실제 상한은 시나리오 maxTurns로 백엔드가 지킨다. 지금 시나리오는 20)
--   - game_questions.turn 상한 10 → 50 (강한 힌트로 넘긴 턴은 기록이 없어 번호가 건너뛸 수 있다)
--   - games.strong_hints int[] 추가 (열린 강한 힌트 번호)
-- 옛 백엔드 코드와 호환: 제약 완화와 기본값 있는 컬럼 추가뿐이다. 권한·RLS 정책은 그대로다
-- (authenticated 는 테이블 단위 SELECT 이므로 새 컬럼도 자기 행만 보인다).

alter table public.games
  drop constraint games_turn_check,
  add constraint games_turn_check check (turn between 0 and 50),
  add column strong_hints int[] not null default '{}';

comment on column public.games.strong_hints is '열린 강한 힌트 번호. 강한 힌트 1개 = turn + strongHintCost.';

alter table public.game_questions
  drop constraint game_questions_turn_check,
  add constraint game_questions_turn_check check (turn between 1 and 50);
