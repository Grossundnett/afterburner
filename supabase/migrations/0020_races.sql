-- Event finder: races table (shared, no user_id) and race_sources
-- for multi-source deduplication, plus user_races for targeting/following.

-- Sport/type enum for events
create type race_sport as enum (
  'triathlon', 'duathlon', 'aquathlon',
  'open-water-swimming', 'cycling', 'gravel-cycling', 'mountain-biking',
  'run', 'trail-running',
  'hybrid', 'obstacle-racing', 'adventure-racing', 'other'
);

-- Priority tier for alerting
create type race_priority as enum ('p1', 'p2', 'p3');

create table races (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sport race_sport not null,
  distance text,              -- e.g. "Olympic", "70.3", "5K", "200 km BRM"
  date date,                  -- null if "next edition not announced yet"
  date_end date,              -- multi-day events
  city text,
  state text,                 -- Indian state / region
  venue text,
  registration_url text,
  price text,                 -- free-text, may include tiers
  deadline date,              -- registration closes
  early_bird_deadline date,
  priority race_priority not null default 'p3',
  gone boolean not null default false,
  verified boolean not null default true,  -- false = Tier C discovery, needs approval
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, date, city)
);

alter table races enable row level security;

create policy "Anyone signed in can read races"
  on races for select to authenticated
  using (true);

-- race_sources: which site reported this race, and when it was last seen.
create table race_sources (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references races(id) on delete cascade,
  source text not null,         -- e.g. 'racesindia', 'bergmantri', 'nextlap'
  source_url text,              -- the page this race was found on
  registration_url text,        -- source-specific reg link (organiser preferred)
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (race_id, source)
);

alter table race_sources enable row level security;

create policy "Anyone signed in can read race_sources"
  on race_sources for select to authenticated
  using (true);

-- user_races: per-user targeting and interest
create table user_races (
  user_id uuid not null references auth.users(id) on delete cascade,
  race_id uuid not null references races(id) on delete cascade,
  status text not null check (status in ('target', 'interested')),
  created_at timestamptz not null default now(),
  primary key (user_id, race_id)
);

alter table user_races enable row level security;

create policy "Users read own race selections"
  on user_races for select to authenticated
  using (user_id = auth.uid());

create policy "Users insert own race selections"
  on user_races for insert to authenticated
  with check (user_id = auth.uid());

create policy "Users update own race selections"
  on user_races for update to authenticated
  using (user_id = auth.uid());

create policy "Users delete own race selections"
  on user_races for delete to authenticated
  using (user_id = auth.uid());

-- Second heartbeat: the cron calls ping() too
select ping();
