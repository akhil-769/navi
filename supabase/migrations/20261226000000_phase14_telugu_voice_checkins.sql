-- Phase 14: Telugu-first personality settings, inside jokes, and consented voice mood check-ins.
-- Safe to run more than once.

-- 1. How the companion talks to this person (all adjustable in Profile, all optional).
alter table public.profiles add column if not exists script_pref text not null default 'auto';
alter table public.profiles add column if not exists slang_level text not null default 'light';
alter table public.profiles add column if not exists mild_swearing boolean not null default false;
alter table public.profiles add column if not exists roasting boolean not null default true;
-- Voice check-in suggestions need the person's explicit consent; off until they switch it on.
alter table public.profiles add column if not exists voice_cues_enabled boolean not null default false;

alter table public.profiles drop constraint if exists profiles_script_pref_check;
alter table public.profiles add constraint profiles_script_pref_check
  check (script_pref in ('auto', 'telugu', 'tenglish', 'english'));
alter table public.profiles drop constraint if exists profiles_slang_level_check;
alter table public.profiles add constraint profiles_slang_level_check
  check (slang_level in ('none', 'light', 'full'));

comment on column public.profiles.script_pref is 'Reply script: auto (follow the user), telugu (Telugu script), tenglish (Telugu in Latin letters) or english.';
comment on column public.profiles.slang_level is 'Regional slang: none, light or full.';
comment on column public.profiles.mild_swearing is 'Mild, non-targeted swear words allowed when the mood fits. Off by default.';
comment on column public.profiles.roasting is 'Playful, kind roasting welcome.';
comment on column public.profiles.voice_cues_enabled is 'The person agreed to simple voice-pattern cues (speed, volume, pauses) being used to suggest a check-in. No audio is kept.';

-- 2. Inside jokes can be remembered (only when memory is on, like every other memory).
alter table public.memories drop constraint if exists memories_kind_check;
alter table public.memories add constraint memories_kind_check
  check (kind in ('hobby', 'work', 'goal', 'stress', 'preference', 'other', 'joke'));

-- 3. Voice mood check-ins, saved only when the person chooses to save one.
create table if not exists public.voice_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood text not null check (mood in ('good', 'okay', 'low', 'stressed', 'tired', 'unsaid')),
  note text check (note is null or char_length(note) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists voice_checkins_user_created on public.voice_checkins (user_id, created_at desc);

alter table public.voice_checkins enable row level security;
drop policy if exists "Users read own check-ins" on public.voice_checkins;
drop policy if exists "Users add own check-ins" on public.voice_checkins;
drop policy if exists "Users delete own check-ins" on public.voice_checkins;
create policy "Users read own check-ins" on public.voice_checkins
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own check-ins" on public.voice_checkins
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete own check-ins" on public.voice_checkins
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.voice_checkins from anon, authenticated;
grant select, delete on public.voice_checkins to authenticated;
-- Only the mood and note can be written; the owner and time are set by the database.
grant insert (mood, note) on public.voice_checkins to authenticated;
grant all on public.voice_checkins to service_role;
