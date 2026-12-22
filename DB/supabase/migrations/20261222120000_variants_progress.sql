-- WU-17: 변형 풀·단계 상승·콜드케이스 재수사
-- 근거: docs/1_PRD.md 4.12~4.14 · docs/2_TECH_SPEC.md 6.1
-- 바뀌는 것
--   - games.variant_id  판에서 쓰는 변형. null = 변형이 생기기 전의 판 → 사건의 첫 변형으로 본다
--   - games.mode        normal / cold(콜드케이스 재수사)
--   - games.stage       난이도 안의 단계 1~3 (새 판을 만들 때 정하고 바꾸지 않는다)
-- 옛 데이터·옛 백엔드와 호환: null 허용 또는 기본값 있는 컬럼 추가뿐이다. 기존 행은 고치지 않는다.
-- 권한·RLS 정책은 그대로다 (authenticated 는 자기 행 SELECT 만, 쓰기는 백엔드 service_role 만).

alter table public.games
  add column variant_id text
    constraint games_variant_id_check check (variant_id is null or variant_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column mode text not null default 'normal'
    constraint games_mode_check check (mode in ('normal', 'cold')),
  add column stage smallint not null default 1
    constraint games_stage_check check (stage between 1 and 3);

comment on column public.games.variant_id is '사건 변형 id. null이면 첫 변형 (WU-17 이전 판).';
comment on column public.games.mode is 'normal / cold(콜드케이스 재수사: 질문 12번, 힌트 1개)';
comment on column public.games.stage is '난이도 안의 단계 1~3. 완벽 해결할수록 힌트가 늦게 열린다.';
