-- NaVi Phase 12: a humour setting, a daily joke and a weekly reflection written from the week.
-- Safe to run more than once.

-- 1. How the companion jokes with this person. "dark" is dry, sarcastic humour about everyday
--    life only: the server never allows jokes about death, suicide, illness, trauma or identity.
alter table public.profiles add column if not exists humor_style text not null default 'witty';
alter table public.profiles drop constraint if exists profiles_humor_style_check;
alter table public.profiles add constraint profiles_humor_style_check
  check (humor_style in ('gentle', 'witty', 'dark'));
comment on column public.profiles.humor_style is 'gentle, witty or dark (dry and sarcastic, never about sensitive topics).';

-- 2. Joke of the day: written by the server (one per local day), readable only by its owner.
create table if not exists public.daily_jokes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  joke_date date not null,
  content text not null check (char_length(content) between 1 and 600),
  created_at timestamptz not null default now(),
  unique (user_id, joke_date)
);

-- 3. Weekly reflection: a few warm sentences about the person's week, from their check-ins and
--    (only when memory is on) their chats. Written by the server, at most one per week.
create table if not exists public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  content text not null check (char_length(content) between 1 and 1500),
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

alter table public.daily_jokes enable row level security;
alter table public.weekly_reflections enable row level security;

drop policy if exists "Users read own jokes" on public.daily_jokes;
drop policy if exists "Users read own reflections" on public.weekly_reflections;
create policy "Users read own jokes" on public.daily_jokes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users read own reflections" on public.weekly_reflections
  for select to authenticated using ((select auth.uid()) = user_id);

-- Only the server (service role) writes these, so the app cannot fake them.
revoke all on public.daily_jokes, public.weekly_reflections from anon, authenticated;
grant select on public.daily_jokes, public.weekly_reflections to authenticated;
grant all on public.daily_jokes, public.weekly_reflections to service_role;
