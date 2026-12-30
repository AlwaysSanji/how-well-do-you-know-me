-- =============================================================================
-- Supabase Schema for "How Well Do You Know Me?"
-- Enforces strict privacy: creator answers are NEVER exposed to friends
-- before they submit their own answers. Submissions are immutable.
-- =============================================================================

create extension if not exists pgcrypto;

-- Quizzes table
create table if not exists public.quizzes (
  id text primary key,
  creator_name text not null check (char_length(creator_name) between 1 and 40),
  creator_token_hash text not null,
  answers jsonb not null,
  total_questions integer not null check (total_questions > 0),
  created_at timestamptz not null default now()
);

-- Friend submissions table (append-only / immutable)
create table if not exists public.submissions (
  id text primary key,
  quiz_id text not null references public.quizzes(id) on delete cascade,
  friend_name text not null check (char_length(friend_name) between 1 and 40),
  mode text not null default 'classic' check (mode in ('classic', 'guess')),
  answers jsonb not null,
  predictions jsonb,
  matching_count integer not null,
  different_count integer not null,
  correct_predictions integer,
  wrong_predictions integer,
  total_questions integer not null,
  compatibility integer not null check (compatibility between 0 and 100),
  knowledge_score integer check (knowledge_score is null or knowledge_score between 0 and 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_submissions_quiz_rank
  on public.submissions (quiz_id, compatibility desc, knowledge_score desc nulls last, matching_count desc, created_at asc);

-- Enable Row Level Security (block direct reads of answers!)
alter table public.quizzes enable row level security;
alter table public.submissions enable row level security;

-- No direct SELECT/UPDATE/DELETE policies on quizzes or submissions.
-- All access goes through SECURITY DEFINER RPC functions below.

-- 1. Create a quiz
create or replace function public.create_quiz(
  p_id text,
  p_creator_name text,
  p_creator_token text,
  p_answers jsonb,
  p_total_questions integer
)
returns jsonb
language plpgsql
security definer
as $$
begin
  insert into public.quizzes (id, creator_name, creator_token_hash, answers, total_questions)
  values (
    p_id,
    trim(p_creator_name),
    encode(digest(p_creator_token, 'sha256'), 'hex'),
    p_answers,
    p_total_questions
  );

  return jsonb_build_object(
    'id', p_id,
    'creatorName', trim(p_creator_name),
    'totalQuestions', p_total_questions,
    'createdAt', now()
  );
end;
$$;

-- 2. Get public quiz info (NEVER exposes creator answers)
create or replace function public.get_quiz_public(p_quiz_id text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_quiz record;
  v_count integer;
begin
  select id, creator_name, total_questions, created_at
    into v_quiz
    from public.quizzes
   where id = p_quiz_id;

  if not found then
    return null;
  end if;

  select count(*) into v_count from public.submissions where quiz_id = p_quiz_id;

  return jsonb_build_object(
    'id', v_quiz.id,
    'creatorName', v_quiz.creator_name,
    'totalQuestions', v_quiz.total_questions,
    'submissionsCount', v_count,
    'createdAt', v_quiz.created_at
  );
end;
$$;

-- 3. Submit friend answers (& optional predictions) & compute scores server-side
create or replace function public.submit_quiz_attempt(
  p_submission_id text,
  p_quiz_id text,
  p_friend_name text,
  p_answers jsonb,
  p_predictions jsonb default null,
  p_mode text default 'classic'
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_quiz record;
  v_key text;
  v_matches integer := 0;
  v_correct integer := 0;
  v_total integer;
  v_diff integer;
  v_wrong integer := null;
  v_pct integer;
  v_knowledge integer := null;
  v_mode text := case when p_predictions is not null or p_mode = 'guess' then 'guess' else 'classic' end;
  v_created timestamptz := now();
begin
  select id, creator_name, answers, total_questions
    into v_quiz
    from public.quizzes
   where id = p_quiz_id;

  if not found then
    raise exception 'Quiz not found';
  end if;

  v_total := v_quiz.total_questions;

  for v_key in select jsonb_object_keys(v_quiz.answers)
  loop
    if (v_quiz.answers ->> v_key) = (p_answers ->> v_key) then
      v_matches := v_matches + 1;
    end if;
    if v_mode = 'guess' and (v_quiz.answers ->> v_key) = (p_predictions ->> v_key) then
      v_correct := v_correct + 1;
    end if;
  end loop;

  v_diff := v_total - v_matches;
  v_pct := round((v_matches::numeric / v_total::numeric) * 100);

  if v_mode = 'guess' then
    v_wrong := v_total - v_correct;
    v_knowledge := round((v_correct::numeric / v_total::numeric) * 100);
  end if;

  insert into public.submissions (
    id, quiz_id, friend_name, mode, answers, predictions,
    matching_count, different_count, correct_predictions, wrong_predictions,
    total_questions, compatibility, knowledge_score, created_at
  )
  values (
    p_submission_id, p_quiz_id, trim(p_friend_name), v_mode, p_answers, p_predictions,
    v_matches, v_diff, case when v_mode = 'guess' then v_correct else null end, v_wrong,
    v_total, v_pct, v_knowledge, v_created
  );

  return jsonb_build_object(
    'submissionId', p_submission_id,
    'quizId', p_quiz_id,
    'mode', v_mode,
    'creatorName', v_quiz.creator_name,
    'friendName', trim(p_friend_name),
    'matchingCount', v_matches,
    'differentCount', v_diff,
    'correctPredictions', case when v_mode = 'guess' then v_correct else null end,
    'wrongPredictions', v_wrong,
    'totalQuestions', v_total,
    'compatibility', v_pct,
    'knowledgeScore', v_knowledge,
    'createdAt', v_created,
    'creatorAnswers', v_quiz.answers,
    'friendAnswers', p_answers,
    'friendPredictions', p_predictions
  );
end;
$$;

-- 4. Get quiz leaderboard (never exposes answers)
create or replace function public.get_quiz_leaderboard(p_quiz_id text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_quiz record;
  v_entries jsonb;
begin
  select id, creator_name, total_questions, created_at
    into v_quiz
    from public.quizzes
   where id = p_quiz_id;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(item), '[]'::jsonb)
    into v_entries
    from (
      select jsonb_build_object(
        'rank', row_number() over (order by compatibility desc, matching_count desc, created_at asc),
        'submissionId', id,
        'friendName', friend_name,
        'matchingCount', matching_count,
        'differentCount', different_count,
        'totalQuestions', total_questions,
        'compatibility', compatibility,
        'createdAt', created_at
      ) as item
      from public.submissions
      where quiz_id = p_quiz_id
      order by compatibility desc, matching_count desc, created_at asc
    ) ranked;

  return jsonb_build_object(
    'quizId', v_quiz.id,
    'creatorName', v_quiz.creator_name,
    'totalQuestions', v_quiz.total_questions,
    'createdAt', v_quiz.created_at,
    'entries', v_entries
  );
end;
$$;

-- 5. Delete quiz (creator token required)
create or replace function public.delete_quiz_by_token(
  p_quiz_id text,
  p_creator_token text
)
returns boolean
language plpgsql
security definer
as $$
declare
  v_hash text := encode(digest(p_creator_token, 'sha256'), 'hex');
  v_deleted integer;
begin
  delete from public.quizzes
   where id = p_quiz_id
     and creator_token_hash = v_hash;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- Grant execute permissions to anon & authenticated roles
grant execute on function public.create_quiz to anon, authenticated;
grant execute on function public.get_quiz_public to anon, authenticated;
grant execute on function public.submit_quiz_attempt to anon, authenticated;
grant execute on function public.get_quiz_leaderboard to anon, authenticated;
grant execute on function public.delete_quiz_by_token to anon, authenticated;
