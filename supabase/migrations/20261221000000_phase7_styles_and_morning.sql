-- NaVi Phase 7: five support styles and an optional morning reminder.
-- Safe to run more than once (the setup script re-applies it on existing projects).

-- 1. Support styles: friend / supporter / guide become five clearer styles.
--    Existing choices move to the closest new style so nobody loses their preference.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%companion_style%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;

update public.profiles set companion_style = case companion_style
  when 'friend' then 'companion'
  when 'supporter' then 'motivator'
  when 'guide' then 'listener'
  else companion_style end
where companion_style in ('friend', 'supporter', 'guide');

alter table public.profiles alter column companion_style set default 'listener';
alter table public.profiles add constraint profiles_companion_style_check
  check (companion_style in ('listener', 'motivator', 'companion', 'coach', 'mindfulness'));

comment on column public.profiles.companion_style is
  'How the companion supports the user: listener, motivator, companion, coach or mindfulness.';

-- 2. Reminders: the existing reminder becomes the evening check-in; add an optional morning nudge.
--    The table's existing Row Level Security and grants already cover the new columns.
alter table public.notification_preferences
  add column if not exists morning_enabled boolean not null default false,
  add column if not exists morning_time time not null default '08:00';

comment on column public.notification_preferences.enabled is 'Evening check-in reminder on/off.';
comment on column public.notification_preferences.reminder_time is 'Evening check-in time.';
comment on column public.notification_preferences.morning_enabled is 'Morning "today''s small step" reminder on/off.';
