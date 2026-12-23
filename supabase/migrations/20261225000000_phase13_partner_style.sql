-- Phase 13: a sixth companion style, "partner": a warm, caring, platonic partner-in-life.
-- Safe to run more than once.
alter table public.profiles drop constraint if exists profiles_companion_style_check;
alter table public.profiles add constraint profiles_companion_style_check
  check (companion_style in ('listener', 'motivator', 'companion', 'coach', 'mindfulness', 'partner'));

comment on column public.profiles.companion_style is
  'How the companion supports the user: listener, motivator, companion, coach, mindfulness or partner (caring, never romantic).';
