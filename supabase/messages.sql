create extension if not exists "uuid-ossp";

create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  user_id text not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_user_id_idx on public.messages (user_id);
create index if not exists messages_created_at_idx on public.messages (created_at);

alter table public.messages enable row level security;

create policy "messages_read_all"
  on public.messages
  for select
  using (true);

create policy "messages_insert_all"
  on public.messages
  for insert
  with check (true);
