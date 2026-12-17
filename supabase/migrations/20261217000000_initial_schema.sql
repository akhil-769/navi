-- NaVi initial schema
-- Every table is private to its owner through Row Level Security (RLS).
-- Deleting a user from auth.users removes all of their rows (ON DELETE CASCADE).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per user, created when onboarding (with consent) finishes
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  age smallint not null check (age between 18 and 120),
  profession text not null
    check (profession in ('student', 'working_professional', 'homemaker', 'other')),
  qualification text check (char_length(qualification) <= 100),
  designation text check (char_length(designation) <= 100),
  interests text[] not null default '{}' check (cardinality(interests) <= 20),
  consent_at timestamptz not null,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- conversations + messages (AI companion)
-- ---------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- lets messages prove they belong to a conversation owned by the same user
  unique (id, user_id)
);

create index conversations_user_updated_idx on public.conversations (user_id, updated_at desc);

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now(),
  -- a message's user must own its conversation
  foreign key (conversation_id, user_id)
    references public.conversations (id, user_id) on delete cascade
);

create index messages_conversation_created_idx on public.messages (conversation_id, created_at);
-- used by the companion-chat function for per-user rate limiting
create index messages_user_created_idx on public.messages (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- mood_entries: one primary check-in per user per local day
-- ---------------------------------------------------------------------------

create table public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood_score smallint not null check (mood_score between 1 and 5),
  note text check (char_length(note) <= 1000),
  entry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create index mood_entries_user_date_idx on public.mood_entries (user_id, entry_date desc);

create trigger mood_entries_set_updated_at
  before update on public.mood_entries
  for each row execute function public.set_updated_at();

-- The app sends the phone's local date. Time zones mean that can be one day either
-- side of the server's UTC date; anything further away is rejected so check-ins
-- cannot be back-filled or future-dated.
create or replace function public.check_mood_entry_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.entry_date < (now() at time zone 'utc')::date - 1
     or new.entry_date > (now() at time zone 'utc')::date + 1 then
    raise exception 'Mood check-ins can only be recorded for today.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger mood_entries_check_date
  before insert or update of entry_date on public.mood_entries
  for each row execute function public.check_mood_entry_date();

-- ---------------------------------------------------------------------------
-- daily_activities: the day's suggestions and whether each was completed
-- ---------------------------------------------------------------------------

create table public.daily_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_date date not null,
  template_id text not null check (char_length(template_id) between 1 and 50),
  activity_text text not null check (char_length(activity_text) between 1 and 200),
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, activity_date, template_id)
);

create index daily_activities_user_date_idx on public.daily_activities (user_id, activity_date desc);

-- ---------------------------------------------------------------------------
-- notification_preferences: one row per user
-- ---------------------------------------------------------------------------

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  enabled boolean not null default false,
  reminder_time time not null default '20:00',
  updated_at timestamptz not null default now()
);

create trigger notification_preferences_set_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- (select auth.uid()) is wrapped in a sub-select so Postgres evaluates it once per query.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.mood_entries enable row level security;
alter table public.daily_activities enable row level security;
alter table public.notification_preferences enable row level security;

-- profiles
create policy "Users read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Users create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- conversations
create policy "Users read own conversations" on public.conversations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create own conversations" on public.conversations
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users rename own conversations" on public.conversations
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own conversations" on public.conversations
  for delete to authenticated using ((select auth.uid()) = user_id);

-- messages: users can read and delete their own messages. New messages are written only
-- by the companion-chat Edge Function (service role), so the app cannot forge AI replies.
create policy "Users read own messages" on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users delete own messages" on public.messages
  for delete to authenticated using ((select auth.uid()) = user_id);

-- mood_entries
create policy "Users read own mood entries" on public.mood_entries
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create own mood entries" on public.mood_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own mood entries" on public.mood_entries
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own mood entries" on public.mood_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

-- daily_activities
create policy "Users read own activities" on public.daily_activities
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create own activities" on public.daily_activities
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own activities" on public.daily_activities
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- notification_preferences
create policy "Users read own notification preferences" on public.notification_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create own notification preferences" on public.notification_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own notification preferences" on public.notification_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Table privileges: signed-out visitors (anon) get nothing; signed-in users get only
-- what the policies above allow. Supabase is moving to opt-in grants, so be explicit.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.conversations, public.messages, public.mood_entries,
  public.daily_activities, public.notification_preferences from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, delete on public.messages to authenticated;
grant select, insert, update, delete on public.mood_entries to authenticated;
grant select, insert, update on public.daily_activities to authenticated;
grant select, insert, update on public.notification_preferences to authenticated;

grant all on public.profiles, public.conversations, public.messages, public.mood_entries,
  public.daily_activities, public.notification_preferences to service_role;

revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.check_mood_entry_date() from public, anon, authenticated;
