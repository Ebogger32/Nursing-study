-- Engineering study cards: one-time database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
--
-- It ONLY creates a new table for the Engineering side. It does not touch the
-- existing study_state table, so every Nursing card, folder and quiz stays exactly as it is.
-- It is safe to run more than once.
--
-- Until this has been run, Engineering cards are still saved, but only on the device
-- you made them on. After it has been run they are sent to your account automatically.

create table if not exists public.engineering_state (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint engineering_state_size check (octet_length(data::text) < 20000000)
);

comment on table public.engineering_state is 'One private row per user: all of their Engineering (FE exam) cards and quizzes. Separate from study_state (Nursing).';

alter table public.engineering_state enable row level security;

drop policy if exists "Users read their own engineering data"   on public.engineering_state;
drop policy if exists "Users add their own engineering data"    on public.engineering_state;
drop policy if exists "Users change their own engineering data" on public.engineering_state;
drop policy if exists "Users delete their own engineering data" on public.engineering_state;

create policy "Users read their own engineering data" on public.engineering_state
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Users add their own engineering data" on public.engineering_state
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users change their own engineering data" on public.engineering_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Users delete their own engineering data" on public.engineering_state
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on table public.engineering_state from anon;
revoke all on table public.engineering_state from public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.engineering_state to authenticated;

-- Quick check: this should list 4 policies.
select policyname, cmd from pg_policies where tablename = 'engineering_state' order by policyname;
