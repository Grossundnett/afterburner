-- Updates tab: add last_seen_updates_at to profiles, plus an RPC that
-- returns in-app update items for the authenticated user.

alter table profiles
  add column last_seen_updates_at timestamptz not null default '1970-01-01T00:00:00Z';

-- Returns update items for the calling user.
-- Each row: race_id, race_name, sport, priority, kind, occurs_at, race_date, city.
-- "Unseen" means occurs_at > last_seen_updates_at AND occurs_at <= now().
-- p_unseen_only: if true, only return unseen items.
-- p_include_p3: if true, include P3 priority items.
create or replace function get_updates(
  p_unseen_only boolean default false,
  p_include_p3  boolean default false
)
returns table (
  race_id    uuid,
  race_name  text,
  sport      race_sport,
  priority   race_priority,
  kind       text,
  occurs_at  timestamptz,
  race_date  date,
  city       text
)
language sql stable security invoker set search_path = public
as $$
  with last_seen as (
    select last_seen_updates_at as ts
    from profiles
    where id = auth.uid()
  ),
  followed_ids as (
    select race_id from user_races where user_id = auth.uid()
  ),
  raw_updates as (
    -- New P1/P2 race (or P3 if included)
    select
      r.id as race_id,
      r.name as race_name,
      r.sport,
      r.priority,
      'new_race' as kind,
      r.created_at as occurs_at,
      r.date::date as race_date,
      r.city
    from races r
    where r.gone = false
      and (r.priority in ('p1','p2') or (p_include_p3 and r.priority = 'p3'))

    union all

    -- Early-bird ending in ≤3 days (followed/targeted races only)
    select
      r.id,
      r.name,
      r.sport,
      r.priority,
      'earlybird_ending' as kind,
      (r.early_bird_deadline::date - interval '3 days') as occurs_at,
      r.date::date,
      r.city
    from races r
    join followed_ids f on f.race_id = r.id
    where r.early_bird_deadline is not null
      and r.gone = false

    union all

    -- Registration closing in ≤7 days (followed/targeted races only)
    select
      r.id,
      r.name,
      r.sport,
      r.priority,
      'reg_closing' as kind,
      (r.deadline::date - interval '7 days') as occurs_at,
      r.date::date,
      r.city
    from races r
    join followed_ids f on f.race_id = r.id
    where r.deadline is not null
      and r.gone = false

    union all

    -- Race week (followed/targeted races only)
    select
      r.id,
      r.name,
      r.sport,
      r.priority,
      'race_week' as kind,
      (r.date::date - interval '7 days') as occurs_at,
      r.date::date,
      r.city
    from races r
    join followed_ids f on f.race_id = r.id
    where r.date is not null
      and r.gone = false
  )
  select
    u.race_id,
    u.race_name,
    u.sport,
    u.priority,
    u.kind,
    u.occurs_at,
    u.race_date,
    u.city
  from raw_updates u, last_seen ls
  where u.occurs_at <= now()
    and (not p_unseen_only or u.occurs_at > ls.ts)
  order by u.occurs_at desc
  limit 200;
$$;
