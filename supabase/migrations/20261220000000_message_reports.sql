-- NaVi: users can report an AI reply that was harmful, unhelpful or wrong.
-- Reports are reviewed by the app owner in the Supabase dashboard (Table Editor → message_reports).
-- A report is removed together with its message, so deleting a conversation or the account
-- still removes everything.

create table public.message_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message_id uuid not null references public.messages (id) on delete cascade,
  reason text not null check (reason in ('harmful', 'unhelpful', 'inaccurate', 'other')),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (user_id, message_id)
);

create index message_reports_created_at_idx on public.message_reports (created_at desc);

alter table public.message_reports enable row level security;

-- Users can only report AI replies in their own conversations, and only see their own reports.
create policy "Users read own reports" on public.message_reports
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users report replies in own conversations" on public.message_reports
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.messages m
      where m.id = message_id and m.user_id = (select auth.uid()) and m.role = 'assistant'
    )
  );

revoke all on public.message_reports from anon, authenticated;
grant select, insert on public.message_reports to authenticated;
grant all on public.message_reports to service_role;
