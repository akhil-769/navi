-- NaVi Phase 9: small things the companion remembers, which the user can see, edit and delete.
-- Only everyday things are kept (hobbies, work or studies, goals, everyday stressors, how they
-- like to be spoken to). Health, trauma and other sensitive topics are never stored: the server
-- filters them out before saving. Safe to run more than once.

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('hobby', 'work', 'goal', 'stress', 'preference', 'other')),
  content text not null check (char_length(btrim(content)) between 2 and 150 and content !~ '[\r\n\t]'),
  -- 'chat' = noticed by the companion during a conversation; 'user' = added by the user.
  source text not null default 'user' check (source in ('user', 'chat')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists memories_user_content_key on public.memories (user_id, lower(btrim(content)));
create index if not exists memories_user_created_idx on public.memories (user_id, created_at desc);

drop trigger if exists memories_set_updated_at on public.memories;
create trigger memories_set_updated_at
  before update on public.memories
  for each row execute function public.set_updated_at();

-- Keep the list small and readable.
create or replace function public.check_memory_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.memories where user_id = new.user_id) >= 100 then
    raise exception 'You can keep up to 100 memories. Please remove a few first.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists memories_limit on public.memories;
create trigger memories_limit before insert on public.memories
  for each row execute function public.check_memory_limit();
revoke execute on function public.check_memory_limit() from public, anon, authenticated;

alter table public.memories enable row level security;

drop policy if exists "Users read own memories" on public.memories;
drop policy if exists "Users add own memories" on public.memories;
drop policy if exists "Users edit own memories" on public.memories;
drop policy if exists "Users delete own memories" on public.memories;
create policy "Users read own memories" on public.memories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own memories" on public.memories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users edit own memories" on public.memories
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own memories" on public.memories
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Users may only write the kind and the text; the id, owner, source and dates are set by the database.
revoke all on public.memories from anon, authenticated;
grant select, delete on public.memories to authenticated;
grant insert (kind, content), update (kind, content) on public.memories to authenticated;
grant all on public.memories to service_role;

-- The user can switch memory off. The companion then neither remembers nor uses memories.
alter table public.profiles add column if not exists memory_enabled boolean not null default true;

comment on table public.memories is 'Small, everyday things the companion remembers. Visible to and deletable by the user.';
