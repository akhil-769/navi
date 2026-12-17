-- NaVi: the user names their AI companion and chooses how it talks.
-- Both live on the user's own profile row, so the existing Row Level Security policies
-- (users can only read and update their own profile) already protect them.

alter table public.profiles
  add column companion_name text not null default 'NaVi'
    check (char_length(btrim(companion_name)) between 1 and 30 and companion_name !~ '[\r\n\t]'),
  add column companion_style text not null default 'friend'
    check (companion_style in ('friend', 'supporter', 'guide'));

comment on column public.profiles.companion_name is 'Name the user chose for their AI companion (default NaVi).';
comment on column public.profiles.companion_style is 'How the companion talks: friend, supporter or guide.';
