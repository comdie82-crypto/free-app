-- WU-05: 게임 테이블(games, game_questions)과 RLS
-- 근거: docs/2_TECH_SPEC.md 6장
-- 원칙
--   - 쓰기는 백엔드가 비밀 키(service_role)로만 한다. RLS를 건너뛰므로 백엔드가 user_id 조건을 직접 붙인다.
--   - authenticated 는 자기 행 SELECT 만. INSERT/UPDATE/DELETE 권한·정책 없음.
--   - anon 은 아무 권한도 없다.

-- ---------------------------------------------------------------
-- updated_at 자동 갱신 (SECURITY INVOKER, search_path 고정)
-- ---------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------
-- games — 한 판
-- ---------------------------------------------------------------
create table public.games (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  scenario_id    text not null check (char_length(scenario_id) between 1 and 100),
  phase          text not null default 'asking' check (phase in ('asking', 'final', 'done')),
  turn           int  not null default 0 check (turn between 0 and 10),
  revealed_hints int[] not null default '{}',
  final_input    jsonb,
  item_results   jsonb,
  verdict        text check (verdict in ('perfect', 'partial', 'unsolved')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  finished_at    timestamptz,
  -- game_questions 의 (game_id, user_id) 복합 FK 대상
  unique (id, user_id),
  -- 끝난 판만 판정이 있다
  check ((phase = 'done') = (verdict is not null))
);

comment on table public.games is '한 판. 쓰기는 백엔드(service_role)만.';

-- 사용자·시나리오마다 진행 중인 판은 1개만 (이어하기 기준)
create unique index games_one_active_per_user_scenario
  on public.games (user_id, scenario_id)
  where phase <> 'done';

create index games_user_id_idx on public.games (user_id);

create trigger games_set_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- game_questions — 질문 기록
-- ---------------------------------------------------------------
create table public.game_questions (
  id         bigint generated always as identity primary key,
  game_id    uuid not null,
  user_id    uuid not null,
  turn       int  not null check (turn between 1 and 10),
  question   text not null check (char_length(question) between 1 and 200),
  answer     text not null check (answer in ('yes', 'no', 'partial', 'irrelevant')),
  matched    boolean not null,
  created_at timestamptz not null default now(),
  unique (game_id, turn),
  -- 질문의 user_id 는 반드시 그 판의 주인과 같다
  foreign key (game_id, user_id) references public.games (id, user_id) on delete cascade
);

comment on table public.game_questions is '질문 기록. 쓰기는 백엔드(service_role)만.';

create index game_questions_user_id_idx on public.game_questions (user_id);

-- ---------------------------------------------------------------
-- 권한: 기본 노출 설정과 관계없이 명시적으로 정한다
-- ---------------------------------------------------------------
revoke all on table public.games          from public, anon, authenticated;
revoke all on table public.game_questions from public, anon, authenticated;
revoke all on sequence public.game_questions_id_seq from public, anon, authenticated;

grant select on table public.games          to authenticated;
grant select on table public.game_questions to authenticated;

grant all on table public.games          to service_role;
grant all on table public.game_questions to service_role;
grant usage, select on sequence public.game_questions_id_seq to service_role;

-- ---------------------------------------------------------------
-- RLS: 자기 행만 SELECT. 쓰기 정책 없음.
-- ---------------------------------------------------------------
alter table public.games          enable row level security;
alter table public.game_questions enable row level security;

create policy "games_select_own"
  on public.games
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "game_questions_select_own"
  on public.game_questions
  for select
  to authenticated
  using (user_id = (select auth.uid()));
