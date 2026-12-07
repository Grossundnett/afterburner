# Afterburner

A personal multi-sport training tracker: running, cycling, swimming, gym, body metrics, and a discipline layer built around one habit, waking at 07:00. Live at [afterburner-two.vercel.app](https://afterburner-two.vercel.app).

**Stack:** Next.js 16 (App Router, Server Components) · TypeScript · Tailwind · Supabase (Postgres, Auth, RLS) · Vercel (`bom1`, next to the Mumbai database)

## What's interesting about it

- **Multi-tenant by design.** Every table carries `user_id`, and row-level security enforces isolation in the database rather than in app code. This has been proven across two accounts (`scripts/rls-check.mjs`).
- **Charts with zero client JavaScript.** Every chart is hand-rolled inline SVG rendered on the server. No chart library, because on the page opened most often that would have cost about 100 kB of JS.
- **Honest data.** Missing days are shown as gaps, a card with no data says so, and every headline number comes with a plain-language verdict.
- **One dark base, many accents.** Each sport rebinds a single `--accent` variable. The design language lives in `.claude/commands/afterburner_style.md`.

## Running it locally

```bash
cp .env.example .env.local   # fill in the Supabase URL + publishable key
npm install
npm run dev
```

Migrations live in `supabase/migrations/` and are applied by hand in the Supabase SQL Editor, in order.

## Docs

`STATUS_latest.md` (where things stand) · `PROGRESS.md` (history and sprint tracker) · `FEATURES_TO_ADD.md` (plan) · `documentation/ARCHITECTURE.md` (data model) · `documentation/RESEARCH.md` (performance and data-viz research) · `documentation/APP_PLAN.md` (Android app plan) · `spend_tab/` (frozen spend docs) · `AGENTS.md` (rules for coding agents)
