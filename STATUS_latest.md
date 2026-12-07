# Afterburner — Status

Last updated: 8 December 2026

**Where we are:** the fitness side is built and in daily use, now with the Panel v3 visual upgrade (Sprint 0 complete). `/spend` has been frozen since 26 Oct. Next is **Sprint 1** (race prep). See `FEATURES_TO_ADD.md` for the plan and `PROGRESS.md` for the history.

Live: `afterburner-two.vercel.app` · repo `Grossundnett/afterburner` (private)
Supabase ref `ijnemkslclmpjhewydkk`, Mumbai (ap-south-1) · Vercel region `bom1` (never change it, because it halved load time)
My user id `bff03fd3-1687-487a-b9ce-ef26ba1c553c` · test account `d88c6d72-ab28-4b61-a241-46173f772060`

---

## 1. Open issues

| # | Issue | Next action |
|---|---|---|
| 1 | **Supabase keeps disconnecting.** A keep-alive already exists (`.github/workflows/keep-alive.yml`, Mon + Thu 06:00 UTC). It is either failing or not running. | GitHub → repo → **Actions** → "Keep Supabase awake" → open the latest run. A red run shows the HTTP code: 401 means the key secret is wrong, 5xx means the project is paused. No runs at all means the schedule is off. Fix based on that one result. |
| ~~2~~ | ~~Run colour clashes with goal colour.~~ | **Fixed** Sprint 0: run is now lime `#A3E635`. |
| ~~3~~ | ~~PWA colours are stale.~~ | **Fixed** Sprint 0: manifest uses `#05070A`. |
| ~~4~~ | ~~No real app icon.~~ | **Fixed** Sprint 0: brand mark SVG + PWA icons (192/512/maskable), favicon, apple-touch-icon. |
| ~~5~~ | ~~"Log today" doesn't match across screens.~~ | **Fixed** Sprint 0: ember on both desktop and mobile. |

---

## 2. What's live (fitness)

- Google login. Row-level security has been proven across two accounts.
- **`/log`**:
  - Day fields: wake/sleep (24h), weight, blocker code + note, notes.
  - Activities: distance, mm:ss duration and pace. Activities are editable.
  - Sports are user-extensible. Naps are recorded. Prev/next day stepping.
- **`/days`**: a 30-day window, paged, with gaps visible.
- **Panel (`/`)**:
  - Contribution grid with four honest states and streaks.
  - Weight trend with moving average and goal projection.
  - Week vs last week as bullet charts.
  - Sleep floating bars against 07:00.
  - "What stops you" blocker chart.
  - Running pace (inverted) with the half-marathon goal bar.
- Persistent nav: sidebar on desktop, bottom bar on mobile.
- Keep-alive GitHub Action (status unknown, see issue 1).

## 3. Frozen: `/spend`

Frozen 26 Oct 2026. Spending is tracked in the Wallet app (BudgetBakers) instead. The routes redirect to `/` and the nav link is hidden. Code, tables and migrations 0003–0018 are kept. Docs moved to `spend_tab/`. Do not build on it.

## 4. Design

- **Style source of truth:** the `/afterburner_style` command (`.claude/commands/afterburner_style.md`).
- **Visual reference:** `documentation/design/panel_v3_mockup.html`. Approved 7 Dec 2026: "precisely like this".
- `globals.css` now matches the v3 mockup: Tron grid backdrop, card light-trails, `.card` / `.card-title` classes, sport-specific `--accent` via `data-sport`. Fonts: Segoe UI for text, self-hosted Cascadia Mono for numbers. Brand mark in sidebar + login + PWA icons.

## 5. Migrations

0001–0018 have all been run by hand in the Supabase SQL Editor and are all live. They stay in `supabase/migrations/` as the schema history. **Never delete them.** They're how the database gets rebuilt from scratch. The next new migration is `0019`.

## 6. Working agreement

1. **Sketch before building** anything that touches the schema, auth or a new module. Skip the sketch for changes under ~20 lines.
2. **One concern per commit. Always push.** Vercel deploys from GitHub.
3. **Migrations are run by hand** in the SQL Editor, then committed.
4. **Never use `auth.uid()` in SQL Editor queries.** Use the literal user id.
5. **One diagnostic query per SQL Editor tab.** The editor shows only the last result.
6. **Acceptance numbers are computed independently** of the code under test.
7. **Every save surfaces its errors.** No silent failures.
8. **Every picker is pure client state.** Only Save hits the network.
9. **All UI follows `/afterburner_style`.**

## 7. Recurring bug classes

- A control the server render depends on must not live inside the form that submits it.
- `toISOString()` is UTC. IST entries from 00:00 to 05:30 land on the wrong day, so build date strings from local parts.
- Indian comma grouping (`1,00,505`) turns into NaN unless it goes through `parseMoney`.
- `toLocaleTimeString` defaults to h11, so force `hourCycle: "h12"`.
- A card with no data says so. It never vanishes.
- Zero means null for measurements, but `reps = 0` is data.
- Never declare a component inside another component's render body.
- A rejected input must say so. It must never silently do nothing.
- Gate rapid-tap controls on a `mounted` flag (hydration).

## 8. Training goals the app supports

- 168 cm, ~66 kg, recomposition.
- Six-month targets: waist −6–7 cm, weight 64–66 kg, 12 dips, 15 pull-ups, 5K sub-20.
- Half marathon 2:10 → sub-1:40 by Sept 2027.
- **Wake target 07:00, the keystone habit.**
- New: Giant Roam 3 bought Dec 2026. Goal is triathlons, building toward Ironman.

## 9. Docs map

| File | What it is |
|---|---|
| `STATUS_latest.md` | This file. Where things stand right now |
| `PROGRESS.md` | Timeline of what shipped, plus the sprint tracker |
| `FEATURES_TO_ADD.md` | Sprint plan and backlog |
| `AGENTS.md` | Rules for Claude Code (`CLAUDE.md` imports it) |
| `documentation/ARCHITECTURE.md` | Data model and system design |
| `documentation/RESEARCH.md` | Performance and data-viz research |
| `.claude/commands/afterburner_style.md` | Design language (`/afterburner_style`) |
| `documentation/design/panel_v3_mockup.html` | Approved visual reference |
| `documentation/APP_PLAN.md` | Android app plan (Sprint 2) + database options |
| `spend_tab/` | Frozen spend docs (`Spend_Research.md`, `SPRINT_NOTES.md`) |
