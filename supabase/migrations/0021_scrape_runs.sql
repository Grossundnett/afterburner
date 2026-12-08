-- Credit tracking for the Firecrawl race scraper.

create table scrape_runs (
  id uuid primary key default gen_random_uuid(),
  ran_at timestamptz not null default now(),
  credits_used integer not null default 0,
  pages_scraped integer not null default 0,
  searches integer not null default 0,
  events_found integer not null default 0,
  errors integer not null default 0,
  skipped_sources text[] not null default '{}',
  notes text
);

alter table scrape_runs enable row level security;
-- No policies: only the admin client writes, no user reads needed.
