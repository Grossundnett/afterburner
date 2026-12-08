-- Keep-alive heartbeat: a single-row table written by a daily cron.
-- A real write every day prevents Supabase from pausing the project.

create table heartbeat (
  id boolean primary key default true check (id),
  last_ping timestamptz not null default now()
);

alter table heartbeat enable row level security;
-- No policies, no grants: anon/authenticated cannot touch the table directly.

insert into heartbeat (id) values (true);

create or replace function ping()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  update heartbeat set last_ping = now() where id = true returning last_ping;
$$;

revoke execute on function ping() from public;
grant execute on function ping() to anon, authenticated;
