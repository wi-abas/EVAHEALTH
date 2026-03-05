-- Per-user daily request counter for the eva-chat edge function.
-- Stores only a user id, a date and a count — no health data.

create table if not exists public.eva_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  count integer not null default 0,
  primary key (user_id, day)
);

alter table public.eva_usage enable row level security;
alter table public.eva_usage force row level security;
revoke all on public.eva_usage from anon, authenticated;
-- No policies: only the service role (edge function) can access this table.

create or replace function public.eva_usage_increment(p_user_id uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.eva_usage (user_id, day, count)
  values (p_user_id, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = public.eva_usage.count + 1
  returning count;
$$;

revoke all on function public.eva_usage_increment(uuid) from public, anon, authenticated;
grant execute on function public.eva_usage_increment(uuid) to service_role;

-- Data minimisation: keep 30 days of counters at most.
create or replace function public.eva_usage_prune()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.eva_usage where day < (now() at time zone 'utc')::date - 30;
$$;
revoke all on function public.eva_usage_prune() from public, anon, authenticated;
