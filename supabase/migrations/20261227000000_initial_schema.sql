-- Chessillion schema.
--
-- Trust model: browsers never write to these tables. Every mutation goes through the Next.js
-- server, which judges answers and calls the functions below with the service role. Row Level
-- Security is enabled everywhere, and signed-in players may only read their own rows.

create type public.rarity_tier as enum ('pawn', 'knight', 'bishop', 'rook', 'queen', 'king');

-- ------------------------------------------------------------------ tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 3 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id text primary key,
  type text not null check (type in ('text', 'move')),
  category text not null check (category in ('trivia', 'openings', 'knowledge', 'position', 'move')),
  prompt text not null,
  difficulty smallint not null check (difficulty between 1 and 5),
  validation_mode text not null
    check (validation_mode in ('TEXT', 'CONDITION', 'ANY_LEGAL_MOVE', 'LISTED_MOVES', 'QUALITY_FILTERED_MOVE')),
  metadata jsonb not null default '{}',
  status text not null default 'active' check (status in ('active', 'retired')),
  created_at timestamptz not null default now()
);

create table public.question_versions (
  id uuid primary key default gen_random_uuid(),
  question_id text not null references public.questions (id) on delete restrict,
  version_number integer not null check (version_number > 0),
  -- Everything about the question except its answers, exactly as published.
  immutable_question_snapshot jsonb not null,
  answers_digest text not null,
  created_at timestamptz not null default now(),
  unique (question_id, version_number)
);

create table public.accepted_answers (
  id bigint generated always as identity primary key,
  question_version_id uuid not null references public.question_versions (id) on delete restrict,
  position integer not null,
  canonical_answer text not null,
  -- Normalised text, or UCI for moves.
  normalized_answer text not null,
  aliases text[] not null default '{}',
  rarity_tier public.rarity_tier not null,
  frequency double precision check (frequency between 0 and 1),
  source_type text not null check (source_type in ('curated', 'database', 'players')),
  source_metadata jsonb not null default '{}',
  unique (question_version_id, normalized_answer),
  -- Editorial rarity must never be dressed up as a measured percentage.
  check ((source_type = 'curated') = (frequency is null))
);

create table public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date not null unique,
  challenge_number integer not null unique check (challenge_number > 0),
  status text not null default 'published' check (status in ('published', 'withdrawn')),
  scoring_version text not null,
  published_at timestamptz not null default now()
);

create table public.daily_challenge_questions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.daily_challenges (id) on delete restrict,
  question_version_id uuid not null references public.question_versions (id) on delete restrict,
  question_order smallint not null check (question_order between 0 and 4),
  unique (challenge_id, question_order),
  unique (challenge_id, question_version_id)
);
create index on public.daily_challenge_questions (question_version_id);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.daily_challenges (id) on delete restrict,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  current_question_index smallint not null default 0 check (current_question_index between 0 and 5),
  total_distance smallint not null default 0 check (total_distance between 0 and 500),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  -- One ranked session per player per challenge.
  unique (player_id, challenge_id),
  check ((status = 'completed') = (completed_at is not null)),
  check ((status = 'completed') = (current_question_index = 5))
);
create index game_sessions_leaderboard on public.game_sessions (challenge_id, total_distance desc) where status = 'completed';
create index game_sessions_recent on public.game_sessions (player_id, started_at desc);

create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  challenge_question_id uuid not null references public.daily_challenge_questions (id) on delete restrict,
  opened_at timestamptz not null,
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  submitted_answer text,
  canonical_answer text,
  is_correct boolean not null default false,
  rarity_tier public.rarity_tier,
  distance_awarded smallint not null default 0 check (distance_awarded between 0 and 100),
  response_status text not null default 'open' check (response_status in ('open', 'answered', 'timeout')),
  idempotency_key uuid unique,
  -- One scored attempt per question per session.
  unique (session_id, challenge_question_id),
  check (deadline_at > opened_at),
  check ((response_status = 'open') = (submitted_at is null)),
  check (is_correct = (rarity_tier is not null)),
  check (is_correct or distance_awarded = 0)
);
create index on public.question_attempts (challenge_question_id);

create table public.answer_reports (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles (id) on delete cascade,
  question_attempt_id uuid not null unique references public.question_attempts (id) on delete cascade,
  report_text text not null check (char_length(report_text) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create index on public.answer_reports (player_id);
create index on public.answer_reports (status, created_at);

-- Anonymous totals only; nothing here links back to a player. Collected for future player-based
-- rarity and never read while a challenge is being scored.
create table public.aggregate_answer_statistics (
  question_version_id uuid not null references public.question_versions (id) on delete cascade,
  canonical_answer text not null,
  response_count bigint not null default 0 check (response_count >= 0),
  reference_period date not null,
  updated_at timestamptz not null default now(),
  primary key (question_version_id, canonical_answer, reference_period)
);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);
create index on public.rate_limits (window_start);

-- ------------------------------------------------------------------ immutability

create function public.reject_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception '% is immutable once published', tg_table_name using errcode = 'restrict_violation';
end $$;

create trigger question_versions_immutable before update or delete on public.question_versions
  for each row execute function public.reject_change();
create trigger accepted_answers_immutable before update or delete on public.accepted_answers
  for each row execute function public.reject_change();
create trigger daily_challenge_questions_immutable before update or delete on public.daily_challenge_questions
  for each row execute function public.reject_change();

-- ------------------------------------------------------------------ publishing

-- Publishes a challenge. Does nothing if the date already has one, so a published challenge is
-- never replaced. Changed content automatically becomes a new question version.
create function public.publish_challenge(p_date date, p_number integer, p_scoring_version text, p_questions jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_challenge uuid;
  v_version uuid;
  v_question jsonb;
  v_snapshot jsonb;
  v_digest text;
  v_order integer := 0;
begin
  if jsonb_array_length(p_questions) <> 5 then
    raise exception 'a challenge needs exactly five questions';
  end if;
  -- Serialise publishers so two servers cannot create the same day or version at once.
  perform pg_advisory_xact_lock(hashtext('chessillion.publish'));
  select id into v_challenge from public.daily_challenges where challenge_date = p_date;
  if found then return v_challenge; end if;

  insert into public.daily_challenges (challenge_date, challenge_number, scoring_version)
  values (p_date, p_number, p_scoring_version) returning id into v_challenge;

  for v_question in select value from jsonb_array_elements(p_questions) with ordinality order by ordinality loop
    v_snapshot := v_question - 'answers' - 'version';
    v_digest := md5((v_question -> 'answers')::text);

    insert into public.questions (id, type, category, prompt, difficulty, validation_mode, metadata)
    values (
      v_question ->> 'id', v_question ->> 'kind', v_question ->> 'category', v_question ->> 'prompt',
      (v_question ->> 'difficulty')::smallint, coalesce(v_question #>> '{validation,mode}', 'TEXT'),
      jsonb_strip_nulls(jsonb_build_object('fen', v_question -> 'fen', 'dataset', v_question -> 'dataset')))
    on conflict (id) do update set
      prompt = excluded.prompt, difficulty = excluded.difficulty, validation_mode = excluded.validation_mode,
      metadata = excluded.metadata;

    select id into v_version from public.question_versions
    where question_id = v_question ->> 'id' and immutable_question_snapshot = v_snapshot and answers_digest = v_digest
    order by version_number desc limit 1;

    if not found then
      insert into public.question_versions (question_id, version_number, immutable_question_snapshot, answers_digest)
      select v_question ->> 'id', coalesce(max(version_number), 0) + 1, v_snapshot, v_digest
      from public.question_versions where question_id = v_question ->> 'id'
      returning id into v_version;

      insert into public.accepted_answers
        (question_version_id, position, canonical_answer, normalized_answer, aliases, rarity_tier, frequency, source_type, source_metadata)
      select v_version, a.ordinality, a.value ->> 'canonical', a.value ->> 'key',
        array(select jsonb_array_elements_text(a.value -> 'aliases')),
        (a.value ->> 'tier')::public.rarity_tier, (a.value ->> 'frequency')::double precision, a.value ->> 'source',
        jsonb_strip_nulls(jsonb_build_object('count', a.value -> 'count'))
      from jsonb_array_elements(v_question -> 'answers') with ordinality as a;
    end if;

    insert into public.daily_challenge_questions (challenge_id, question_version_id, question_order)
    values (v_challenge, v_version, v_order);
    v_order := v_order + 1;
  end loop;
  return v_challenge;
end $$;

-- A published challenge with its answer keys, for the server only.
create function public.get_challenge(p_date date default null, p_id uuid default null)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'date', c.challenge_date, 'number', c.challenge_number, 'scoringVersion', c.scoring_version,
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q.id,
        'question', v.immutable_question_snapshot || jsonb_build_object('version', v.version_number, 'answers', (
          select jsonb_agg(jsonb_build_object(
            'key', a.normalized_answer, 'canonical', a.canonical_answer, 'aliases', to_jsonb(a.aliases), 'tier', a.rarity_tier,
            'source', a.source_type, 'frequency', a.frequency, 'count', a.source_metadata -> 'count') order by a.position)
          from public.accepted_answers a where a.question_version_id = v.id))
      ) order by q.question_order)
      from public.daily_challenge_questions q join public.question_versions v on v.id = q.question_version_id
      where q.challenge_id = c.id))
  from public.daily_challenges c
  where c.status = 'published' and (c.challenge_date = p_date or c.id = p_id)
$$;

-- ------------------------------------------------------------------ gameplay

create function public.start_session(p_player uuid, p_challenge uuid, p_now timestamptz)
returns public.game_sessions language plpgsql set search_path = '' as $$
declare v_session public.game_sessions;
begin
  insert into public.game_sessions (player_id, challenge_id, started_at, updated_at)
  values (p_player, p_challenge, p_now, p_now)
  on conflict (player_id, challenge_id) do nothing;
  select * into strict v_session from public.game_sessions where player_id = p_player and challenge_id = p_challenge;
  return v_session;
end $$;

-- Opens the current question and fixes its deadline. Reopening returns the original deadline.
create function public.open_attempt(p_session uuid, p_index integer, p_now timestamptz, p_deadline timestamptz)
returns public.question_attempts language plpgsql set search_path = '' as $$
declare
  v_session public.game_sessions;
  v_attempt public.question_attempts;
  v_question uuid;
begin
  select * into v_session from public.game_sessions where id = p_session for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select id into v_question from public.daily_challenge_questions
  where challenge_id = v_session.challenge_id and question_order = p_index;

  select * into v_attempt from public.question_attempts where session_id = p_session and challenge_question_id = v_question;
  if found then return v_attempt; end if;
  if v_session.status <> 'in_progress' or v_session.current_question_index <> p_index then
    raise exception 'WRONG_QUESTION';
  end if;

  insert into public.question_attempts (session_id, challenge_question_id, opened_at, deadline_at)
  values (p_session, v_question, p_now, p_deadline) returning * into v_attempt;
  return v_attempt;
end $$;

-- Settles the open attempt and advances the session in one transaction. A second call, whatever it
-- contains, returns the settled attempt untouched, so no question can ever be scored twice.
create function public.finalize_attempt(
  p_session uuid, p_index integer, p_status text, p_submitted text, p_canonical text, p_correct boolean,
  p_tier public.rarity_tier, p_distance integer, p_key uuid, p_now timestamptz)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_session public.game_sessions;
  v_attempt public.question_attempts;
  v_question public.daily_challenge_questions;
  v_total integer;
begin
  select * into v_session from public.game_sessions where id = p_session for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select * into v_question from public.daily_challenge_questions
  where challenge_id = v_session.challenge_id and question_order = p_index;
  select * into v_attempt from public.question_attempts where session_id = p_session and challenge_question_id = v_question.id;
  if not found then raise exception 'QUESTION_NOT_OPEN'; end if;

  if v_attempt.response_status <> 'open' then
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'session', to_jsonb(v_session), 'duplicate', true);
  end if;

  update public.question_attempts set
    response_status = p_status, submitted_at = p_now,
    submitted_answer = coalesce(p_submitted, submitted_answer), canonical_answer = p_canonical,
    is_correct = p_correct, rarity_tier = p_tier, distance_awarded = p_distance, idempotency_key = p_key
  where id = v_attempt.id returning * into v_attempt;

  v_total := least(500, v_session.total_distance + p_distance);
  update public.game_sessions set
    total_distance = v_total,
    current_question_index = p_index + 1,
    status = case when p_index = 4 then 'completed' else 'in_progress' end,
    completed_at = case when p_index = 4 then p_now end,
    updated_at = p_now
  where id = p_session returning * into v_session;

  if p_correct then
    insert into public.aggregate_answer_statistics (question_version_id, canonical_answer, response_count, reference_period, updated_at)
    values (v_question.question_version_id, p_canonical, 1, date_trunc('month', p_now at time zone 'utc')::date, p_now)
    on conflict (question_version_id, canonical_answer, reference_period)
    do update set response_count = public.aggregate_answer_statistics.response_count + 1, updated_at = excluded.updated_at;
  end if;

  return jsonb_build_object('attempt', to_jsonb(v_attempt), 'session', to_jsonb(v_session), 'duplicate', false);
end $$;

-- A wrong guess leaves the question open. Only the latest is kept, so that it can be reported.
create function public.record_miss(p_session uuid, p_index integer, p_submitted text)
returns void language sql set search_path = '' as $$
  update public.question_attempts a set submitted_answer = p_submitted
  from public.daily_challenge_questions q
  where a.session_id = p_session and q.id = a.challenge_question_id and q.question_order = p_index
    and a.response_status = 'open'
$$;

create function public.report_answer(p_player uuid, p_attempt uuid, p_text text)
returns void language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.question_attempts a join public.game_sessions s on s.id = a.session_id
    where a.id = p_attempt and s.player_id = p_player and a.response_status <> 'open') then
    raise exception 'NOT_FOUND';
  end if;
  insert into public.answer_reports (player_id, question_attempt_id, report_text) values (p_player, p_attempt, p_text)
  on conflict (question_attempt_id) do update set report_text = excluded.report_text;
end $$;

-- ------------------------------------------------------------------ rankings, derived on demand

create function public.daily_leaderboard(p_challenge uuid, p_limit integer, p_offset integer, p_viewer uuid default null)
returns table (rank bigint, display_name text, distance smallint, is_you boolean, total bigint)
language sql stable set search_path = '' as $$
  select rank() over (order by s.total_distance desc), p.display_name, s.total_distance,
    s.player_id is not distinct from p_viewer, count(*) over ()
  from public.game_sessions s join public.profiles p on p.id = s.player_id
  where s.challenge_id = p_challenge and s.status = 'completed'
  order by s.total_distance desc, p.display_name, s.id
  limit p_limit offset p_offset
$$;

-- How many finished games ended on each score, for the distribution on the results page.
create function public.score_counts(p_challenge uuid)
returns table (score smallint, players bigint) language sql stable set search_path = '' as $$
  select total_distance, count(*) from public.game_sessions
  where challenge_id = p_challenge and status = 'completed' group by total_distance
$$;

create function public.overall_leaderboard(p_limit integer, p_offset integer, p_viewer uuid default null)
returns table (rank bigint, display_name text, total_distance bigint, games bigint, average double precision, best smallint, is_you boolean, total bigint)
language sql stable set search_path = '' as $$
  with totals as (
    select player_id, sum(total_distance) as distance, count(*) as games, max(total_distance) as best
    from public.game_sessions where status = 'completed' group by player_id)
  select rank() over (order by t.distance desc), p.display_name, t.distance, t.games, t.distance::double precision / t.games, t.best,
    t.player_id is not distinct from p_viewer, count(*) over ()
  from totals t join public.profiles p on p.id = t.player_id
  order by t.distance desc, p.display_name, t.player_id
  limit p_limit offset p_offset
$$;

create function public.player_history(p_player uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'games', coalesce((
      select jsonb_agg(jsonb_build_object('date', c.challenge_date, 'number', c.challenge_number, 'distance', s.total_distance) order by c.challenge_date)
      from public.game_sessions s join public.daily_challenges c on c.id = s.challenge_id
      where s.player_id = p_player and s.status = 'completed'), '[]'),
    'tiers', coalesce((
      select jsonb_agg(a.rarity_tier)
      from public.question_attempts a join public.game_sessions s on s.id = a.session_id
      where s.player_id = p_player and s.status = 'completed'), '[]'))
$$;

-- ------------------------------------------------------------------ rate limiting

-- Fixed-window counter shared by every server instance. Returns false once the limit is exceeded.
create function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_limit;
end $$;

-- ------------------------------------------------------------------ access control

do $$
declare t text;
begin
  foreach t in array array['profiles', 'questions', 'question_versions', 'accepted_answers', 'daily_challenges',
    'daily_challenge_questions', 'game_sessions', 'question_attempts', 'answer_reports', 'aggregate_answer_statistics', 'rate_limits']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Players may read their own data directly. There are deliberately no insert, update or delete
-- policies, and no policy at all on questions, versions, answers or statistics.
grant select on public.profiles, public.game_sessions, public.question_attempts, public.answer_reports to authenticated;
grant select on public.daily_challenges to anon, authenticated;

create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "read own sessions" on public.game_sessions for select to authenticated using (player_id = (select auth.uid()));
create policy "read own attempts" on public.question_attempts for select to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.player_id = (select auth.uid())));
create policy "read own reports" on public.answer_reports for select to authenticated using (player_id = (select auth.uid()));
-- A challenge begins at each player's own midnight, so first of all in the zone furthest ahead.
create policy "read past and present challenges" on public.daily_challenges for select to anon, authenticated
  using (status = 'published' and challenge_date <= (now() at time zone 'Pacific/Kiritimati')::date);
