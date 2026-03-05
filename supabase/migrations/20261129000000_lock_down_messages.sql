-- SECURITY FIX: the original policies let any client holding the public anon
-- key read and insert every row of public.messages (`using (true)`).
-- Eva chat history now lives on the user's device; the server keeps none.
-- This migration removes public access and restricts any remaining rows to
-- their owner. Existing rows are NOT deleted automatically — review and purge
-- them deliberately (see docs/SECURITY.md).

drop policy if exists "messages_read_all" on public.messages;
drop policy if exists "messages_insert_all" on public.messages;

alter table public.messages enable row level security;
alter table public.messages force row level security;

revoke all on public.messages from anon;

create policy "messages_owner_select"
  on public.messages for select
  to authenticated
  using (auth.uid()::text = user_id);

create policy "messages_owner_delete"
  on public.messages for delete
  to authenticated
  using (auth.uid()::text = user_id);

-- No insert/update policies: the app no longer writes chat to the server.
