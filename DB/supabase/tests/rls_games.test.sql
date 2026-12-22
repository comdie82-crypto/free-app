-- WU-05: RLS·권한·제약 확인 (pgTAP)
-- 실행: npx supabase --workdir DB test db
-- 역할과 JWT 클레임을 바꿔 가며 조회·쓰기를 시도한다. 전부 트랜잭션 안에서 하고 되돌린다.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(46);

-- ---------------------------------------------------------------
-- 준비: 사용자 A, B 와 각자의 판·질문 (postgres 권한으로 넣는다)
-- ---------------------------------------------------------------
insert into auth.users (id, aud, role, email, created_at, updated_at)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'a@test.local', now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'b@test.local', now(), now());

insert into public.games (id, user_id, scenario_id)
values
  ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 'cafe-after-hours'),
  ('22222222-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 'cafe-after-hours');

insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
values
  ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 1, 'A의 질문', 'yes', true),
  ('22222222-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 1, 'B의 질문', 'no', false),
  ('22222222-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 2, 'B의 두 번째 질문', 'irrelevant', false);

-- ---------------------------------------------------------------
-- 1. RLS 켜짐 (public 스키마의 모든 테이블)
-- ---------------------------------------------------------------
select ok(
  (select bool_and(c.relrowsecurity) from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')),
  'public 스키마의 모든 테이블에 RLS가 켜져 있다'
);
select ok((select relrowsecurity from pg_class where oid = 'public.games'::regclass), 'games RLS 켜짐');
select ok((select relrowsecurity from pg_class where oid = 'public.game_questions'::regclass), 'game_questions RLS 켜짐');

-- 쓰기 정책이 없다 (SELECT 정책만)
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and cmd <> 'SELECT'),
  0,
  'SELECT 외의 RLS 정책이 없다'
);

-- S-14: public 스키마에 SECURITY DEFINER 함수가 없다
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef),
  0,
  'public 스키마에 SECURITY DEFINER 함수가 없다'
);

-- ---------------------------------------------------------------
-- 2. 사용자 A (authenticated)
-- ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.games), 1, 'A: games 는 자기 행 1개만 보인다');
select is((select user_id from public.games), 'aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'A: 보이는 games 행의 주인은 A');
select is((select count(*)::int from public.game_questions), 1, 'A: game_questions 는 자기 행 1개만 보인다');
select is(
  (select count(*)::int from public.games where id = '22222222-0000-0000-0000-00000000000b'),
  0,
  'A: B의 판 id로 직접 조회해도 0행'
);

select throws_ok(
  $$insert into public.games (user_id, scenario_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'cafe-after-hours')$$,
  '42501', null, 'A: games INSERT 거부'
);
select throws_ok(
  $$update public.games set turn = 10, verdict = 'perfect', phase = 'done' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '42501', null, 'A: 자기 games 행 UPDATE(턴·판정 조작) 거부'
);
select throws_ok(
  $$update public.games set difficulty = 'easy' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '42501', null, 'WU-13: A: 자기 판의 난이도 UPDATE 거부'
);
select throws_ok(
  $$update public.games set strong_hints = '{1,2}' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '42501', null, 'WU-11 A: 자기 games 행 strong_hints 조작 거부'
);
select is(
  (select strong_hints from public.games where id = '11111111-0000-0000-0000-00000000000a'),
  '{}'::int[],
  'WU-11 A: 새 판의 strong_hints 기본값은 빈 배열'
);
select throws_ok(
  $$delete from public.games where id = '11111111-0000-0000-0000-00000000000a'$$,
  '42501', null, 'A: 자기 games 행 DELETE 거부'
);
select throws_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 2, 'x', 'yes', true)$$,
  '42501', null, 'A: game_questions INSERT 거부'
);
select throws_ok(
  $$update public.game_questions set answer = 'yes' where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'A: game_questions UPDATE 거부'
);
select throws_ok(
  $$delete from public.game_questions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'A: game_questions DELETE 거부'
);

-- ---------------------------------------------------------------
-- 3. 사용자 B (authenticated)
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}';

select is((select count(*)::int from public.games), 1, 'B: games 는 자기 행 1개만 보인다');
select is((select count(*)::int from public.game_questions), 2, 'B: game_questions 는 자기 행 2개만 보인다');
select is(
  (select count(*)::int from public.game_questions where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0,
  'B: A의 질문은 0행'
);

-- ---------------------------------------------------------------
-- 4. sub 없는 authenticated 토큰 → 아무것도 안 보임
-- ---------------------------------------------------------------
set local request.jwt.claims = '{"role":"authenticated"}';
select is((select count(*)::int from public.games), 0, 'sub 없는 토큰: games 0행');
select is((select count(*)::int from public.game_questions), 0, 'sub 없는 토큰: game_questions 0행');

-- ---------------------------------------------------------------
-- 5. anon → 읽기·쓰기 모두 거부
-- ---------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok($$select count(*) from public.games$$,          '42501', null, 'anon: games SELECT 거부');
select throws_ok($$select count(*) from public.game_questions$$, '42501', null, 'anon: game_questions SELECT 거부');
select throws_ok(
  $$insert into public.games (user_id, scenario_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'anon: games INSERT 거부'
);

-- ---------------------------------------------------------------
-- 6. service_role (백엔드) → 쓰기 가능, 제약은 지켜진다
-- ---------------------------------------------------------------
set local role service_role;
reset request.jwt.claims;

select lives_ok(
  $$update public.games set turn = turn + 1 where id = '11111111-0000-0000-0000-00000000000a' and turn = 0$$,
  'service_role: 턴 올리기 가능'
);
select throws_ok(
  $$insert into public.games (user_id, scenario_id) values ('aaaaaaaa-0000-0000-0000-000000000001', 'cafe-after-hours')$$,
  '23505', null, '같은 사용자·시나리오의 진행 중인 판은 1개만'
);
select throws_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 1, '중복 턴', 'no', false)$$,
  '23505', null, '(game_id, turn) 중복 거부'
);
select throws_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'bbbbbbbb-0000-0000-0000-000000000002', 3, '남의 판', 'no', false)$$,
  '23503', null, '질문의 user_id 가 판 주인과 다르면 거부'
);
select throws_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 3, repeat('가', 201), 'no', false)$$,
  '23514', null, '200자 넘는 질문 거부'
);
select throws_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 51, 'x', 'no', false)$$,
  '23514', null, '턴 51 질문 거부'
);
select throws_ok(
  $$update public.games set turn = 51 where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23514', null, 'games.turn 은 50을 넘을 수 없다'
);
select lives_ok(
  $$insert into public.game_questions (game_id, user_id, turn, question, answer, matched)
    values ('11111111-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', 20, '20턴 질문', 'no', false)$$,
  'WU-11: 턴 20 질문 저장 가능'
);
select lives_ok(
  $$update public.games set turn = 20, strong_hints = '{1,2}' where id = '11111111-0000-0000-0000-00000000000a'$$,
  'WU-11: service_role 은 turn 20·strong_hints 를 쓸 수 있다'
);
select throws_ok(
  $$update public.games set phase = 'done' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23514', null, '판정 없이 done 으로 바꿀 수 없다'
);

-- WU-13: 난이도
select is(
  (select difficulty from public.games where id = '22222222-0000-0000-0000-00000000000b'),
  'normal',
  'WU-13: 난이도를 정하지 않은 판(옛 코드)은 normal'
);
select lives_ok(
  $$insert into public.games (user_id, scenario_id, difficulty) values ('bbbbbbbb-0000-0000-0000-000000000002', 'other-scenario', 'hard')$$,
  'WU-13: service_role 은 hard 판을 만들 수 있다'
);
select throws_ok(
  $$insert into public.games (user_id, scenario_id, difficulty) values ('bbbbbbbb-0000-0000-0000-000000000002', 'third-scenario', 'expert')$$,
  '23514', null, 'WU-13: easy/normal/hard 밖의 난이도 거부'
);
select throws_ok(
  $$update public.games set difficulty = null where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23502', null, 'WU-13: 난이도는 null 일 수 없다'
);

-- WU-17: 변형·재수사·단계
select is(
  (select variant_id || '/' || mode || '/' || stage from (select coalesce(variant_id, 'null') as variant_id, mode, stage from public.games where id = '11111111-0000-0000-0000-00000000000a') g),
  'null/normal/1', 'WU-17: 값을 주지 않은 판(옛 판)은 variant_id null, mode normal, stage 1'
);
select lives_ok(
  $$insert into public.games (user_id, scenario_id, variant_id, mode, stage) values ('bbbbbbbb-0000-0000-0000-000000000002', 'variant-scenario', 'b', 'cold', 3)$$,
  'WU-17: 변형·재수사·단계를 저장할 수 있다'
);
select throws_ok(
  $$update public.games set mode = 'secret' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23514', null, 'WU-17: 모르는 mode는 거부'
);
select throws_ok(
  $$update public.games set stage = 4 where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23514', null, 'WU-17: 단계는 1~3'
);
select throws_ok(
  $$update public.games set variant_id = 'Bad Id' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '23514', null, 'WU-17: 변형 id 형식'
);
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$update public.games set stage = 3, variant_id = 'b' where id = '11111111-0000-0000-0000-00000000000a'$$,
  '42501', null, 'WU-17: 로그인 사용자는 자기 판의 단계·변형을 바꿀 수 없다'
);
reset role;

select * from finish();
rollback;
