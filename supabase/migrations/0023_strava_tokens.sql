-- Strava OAuth tokens for activity sync.

create table strava_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  athlete_id bigint not null unique,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table strava_tokens enable row level security;

create policy "Users read own tokens"
  on strava_tokens for select
  using (auth.uid() = user_id);

create policy "Users insert own tokens"
  on strava_tokens for insert
  with check (auth.uid() = user_id);

create policy "Users update own tokens"
  on strava_tokens for update
  using (auth.uid() = user_id);

create policy "Users delete own tokens"
  on strava_tokens for delete
  using (auth.uid() = user_id);
