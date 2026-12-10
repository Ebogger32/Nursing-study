-- Nursing study cards: one-time database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- It is safe to run again; it won't delete anyone's cards.
--
-- What it does: makes one table where each person gets ONE private row holding
-- all their classes, cards and quizzes. Row-level security makes sure a signed-in
-- person can only ever read or change their own row. Visitors who aren't signed
-- in get no access at all.

create table if not exists public.study_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint study_state_size check (octet_length(data::text) < 20000000)
);

comment on table public.study_state is 'One private row per user: all of their study cards, folders, tags and quizzes.';

-- Turn on row-level security (your project may already do this automatically).
alter table public.study_state enable row level security;

-- Each person can see, add, change and delete only their own row.
drop policy if exists "Users read their own study data"   on public.study_state;
drop policy if exists "Users add their own study data"    on public.study_state;
drop policy if exists "Users change their own study data" on public.study_state;
drop policy if exists "Users delete their own study data" on public.study_state;

create policy "Users read their own study data" on public.study_state
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Users add their own study data" on public.study_state
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users change their own study data" on public.study_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Users delete their own study data" on public.study_state
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Your project doesn't grant table access automatically, so grant it here:
-- signed-in users get access (still limited to their own row by the policies above),
-- and logged-out visitors get nothing.
revoke all on table public.study_state from anon;
revoke all on table public.study_state from public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.study_state to authenticated;

-- Quick check: this should list 4 policies.
select policyname, cmd from pg_policies where tablename = 'study_state' order by policyname;
