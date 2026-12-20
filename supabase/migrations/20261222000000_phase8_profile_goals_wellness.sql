-- NaVi Phase 8: a fuller (but always optional) profile, personal goals and a daily wellness check.
-- Safe to run more than once (the setup script re-applies it on existing projects).
-- Every new column lives on a table that already has Row Level Security and grants,
-- so users can still only read and change their own rows.

-- ---------------------------------------------------------------------------
-- 1. Profiles
-- ---------------------------------------------------------------------------

-- Eight occupations instead of four.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%profession%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.profiles add constraint profiles_profession_check check (profession in (
  'student', 'working_professional', 'homemaker', 'entrepreneur',
  'freelancer', 'job_seeker', 'retired', 'other'));

alter table public.profiles
  add column if not exists full_name text,
  add column if not exists gender text,
  add column if not exists city text,
  add column if not exists country text,
  add column if not exists preferred_language text not null default 'English',
  -- Answers to the optional questions for the chosen occupation, e.g. {"year": "2nd year"}.
  add column if not exists occupation_details jsonb not null default '{}'::jsonb,
  add column if not exists goals text[] not null default '{}';

-- Checks are dropped and re-added so this file can run again safely.
alter table public.profiles
  drop constraint if exists profiles_full_name_check,
  drop constraint if exists profiles_gender_check,
  drop constraint if exists profiles_city_check,
  drop constraint if exists profiles_country_check,
  drop constraint if exists profiles_preferred_language_check,
  drop constraint if exists profiles_occupation_details_check,
  drop constraint if exists profiles_goals_check;

alter table public.profiles
  add constraint profiles_full_name_check
    check (full_name is null or (char_length(btrim(full_name)) between 1 and 80 and full_name !~ '[\r\n\t]')),
  add constraint profiles_gender_check
    check (gender is null or gender in ('woman', 'man', 'non_binary', 'prefer_not_say')),
  add constraint profiles_city_check
    check (city is null or (char_length(btrim(city)) between 1 and 60 and city !~ '[\r\n\t]')),
  add constraint profiles_country_check
    check (country is null or (char_length(btrim(country)) between 1 and 60 and country !~ '[\r\n\t]')),
  add constraint profiles_preferred_language_check
    check (preferred_language in ('English', 'Hindi', 'Hinglish', 'Bengali', 'Gujarati', 'Kannada',
      'Malayalam', 'Marathi', 'Punjabi', 'Tamil', 'Telugu', 'Urdu')),
  add constraint profiles_occupation_details_check
    check (jsonb_typeof(occupation_details) = 'object' and octet_length(occupation_details::text) <= 4000),
  add constraint profiles_goals_check
    check (cardinality(goals) <= 8 and goals <@ array['confidence', 'stress', 'routine', 'focus',
      'communication', 'positivity', 'sleep', 'overthinking']::text[]);

-- Carry the old single "qualification" / "designation" answers into the new details.
update public.profiles
set occupation_details = occupation_details || jsonb_build_object('degree', qualification)
where profession = 'student' and qualification is not null and not occupation_details ? 'degree';
update public.profiles
set occupation_details = occupation_details || jsonb_build_object('title', designation)
where profession = 'working_professional' and designation is not null and not occupation_details ? 'title';

comment on column public.profiles.name is 'What the companion calls the user (their preferred name).';
comment on column public.profiles.occupation_details is 'Optional answers about the user''s occupation. Every field is optional.';
comment on column public.profiles.goals is 'Personal goals the user chose, e.g. stress, sleep, focus.';

-- ---------------------------------------------------------------------------
-- 2. Daily wellness check (stored with the day's mood check-in)
-- ---------------------------------------------------------------------------

alter table public.mood_entries
  add column if not exists energy smallint,
  add column if not exists sleep_quality smallint,
  add column if not exists stress smallint,
  add column if not exists yesterday_steps text,
  add column if not exists reflection_question text,
  add column if not exists reflection_answer text;

alter table public.mood_entries
  drop constraint if exists mood_entries_energy_check,
  drop constraint if exists mood_entries_sleep_quality_check,
  drop constraint if exists mood_entries_stress_check,
  drop constraint if exists mood_entries_yesterday_steps_check,
  drop constraint if exists mood_entries_reflection_question_check,
  drop constraint if exists mood_entries_reflection_answer_check;

alter table public.mood_entries
  add constraint mood_entries_energy_check check (energy is null or energy between 1 and 3),
  add constraint mood_entries_sleep_quality_check check (sleep_quality is null or sleep_quality between 1 and 3),
  add constraint mood_entries_stress_check check (stress is null or stress between 1 and 3),
  add constraint mood_entries_yesterday_steps_check
    check (yesterday_steps is null or yesterday_steps in ('yes', 'some', 'not_yet')),
  add constraint mood_entries_reflection_question_check
    check (reflection_question is null or char_length(reflection_question) <= 200),
  add constraint mood_entries_reflection_answer_check
    check (reflection_answer is null or char_length(reflection_answer) <= 500);

comment on column public.mood_entries.energy is '1 = low, 2 = okay, 3 = good (optional).';
comment on column public.mood_entries.sleep_quality is '1 = poorly, 2 = okay, 3 = well (optional).';
comment on column public.mood_entries.stress is '1 = calm, 2 = a little, 3 = a lot (optional).';
