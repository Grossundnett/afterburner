# Afterburner — Features to Add

Last updated: 7 December 2026

Progress is ticked in `PROGRESS.md`. Nothing in Sprint 1 or later gets built until Flash says go.

---

## Sprint 0 — Panel v3 visual upgrade (approved, do first)

Make the live app look exactly like `documentation/design/panel_v3_mockup.html`. All rules and values are in `/afterburner_style`.

1. **Colour fixes:**
   - Run accent becomes lime `#A3E635`, because it clashed with `--signal`.
   - `manifest.ts` colours become `#05070A`.
   - "Log today" is ember on mobile too.
2. **Fonts:** Segoe UI / system stack for text, and self-hosted **Cascadia Mono** (OFL licence) for every number, so the phone matches the laptop.
3. **Tron grid backdrop:** a fixed 40px grid that fades out down the page.
4. **Cards:**
   - A 1px accent light-trail on the top edge.
   - Uppercase titles with a glowing accent square.
   - Glowing mono hero numbers, with plain muted units next to them.
5. **Chart glow:** lines get a drop-shadow, only the latest bar is lit, and the top grid cells glow.
6. **HUD strip** at the top of the Panel: Streak and This week. Leave room for Target race (Sprint 1).
7. **Brand mark:** the nozzle + flame SVG in the sidebar and on login, plus PWA icons at 192, 512 and maskable.

## Sprint 1 — Race prep (web, waiting for green light)

Build order is top to bottom.

### 1. Fix the Supabase "random disconnect"
- A keep-alive **already exists**: `.github/workflows/keep-alive.yml`, an anonymous select on `days`, Mon + Thu 06:00 UTC. It isn't working, and we need to find out why before writing anything new.
- **Evidence to get:** GitHub → Actions → "Keep Supabase awake" → latest run.
  - 401 means the `SUPABASE_ANON_KEY` secret is wrong.
  - 5xx means the project is paused.
  - No runs at all means the schedule is off.
- If GitHub's scheduler can't be trusted, move the ping into the daily Vercel cron in #2, which then does both jobs.
- Every page shows a clear "database unreachable" state instead of empty cards.

### 2. Race finder: triathlons, duathlons, Bergman, around Bengaluru
- **Sources:** `bergmantri.com` (Bergman Bengaluru, Pune and others) and `nextlap.in` (Indian race calendar). Add more only if these miss events.
- A daily Vercel cron scrapes into a new `races` table: name, type, distance, date, city, venue, registration URL, price, deadline, source, last_seen.
- Dedupe on (name, date). A race the source stops listing is marked "gone".
- Default filter is Bengaluru, next 12 months. Nearby cities are behind a toggle.
- A broken scrape shows "last updated X days ago" and never silently serves stale data.

### 3. Upcoming events page (`/races`)
- Sorted by date. Shows type, distance, date, days away, deadline and price.
- **"Sign up"** links out to the official page. Afterburner never takes payments.
- **"Target this race"** sets your goal race. It powers the HUD Target race card, readiness (#5) and the AI coach (#6).

### 4. Strava link (built now, switched on later)
- OAuth "Connect Strava" plus a webhook that pulls new activities into `/log`.
- **The Strava API doesn't need Premium.** A personal app with 1 athlete is allowed.
- **⚠️ Strava's API agreement prohibits using its data with AI.** Strava data feeds charts and readiness only. It is never sent to Claude.
- Dedupe against manual logs: same sport, start within 10 minutes.

### 5. Readiness score (0–100) for the targeted race
- **Computed in code, not by AI.**
- Inputs per discipline (swim/bike/run, last 4–6 weeks):
  - Weekly volume vs what the race needs
  - Longest session vs the race-leg distance
  - Consistency
  - Weeks left
- Shows the score and the weakest discipline, e.g. "Swim is holding you back: longest swim 400 m, race needs 750 m".

### 6. AI race-prep coach (Claude only, not Grok)
- Sends: readiness breakdown, 6 weeks of training summaries, race details.
- Returns: what's on track, what's behind, and whether the date is realistic.
- **"Make me a training plan"** builds a weekly plan up to race day. It's stored in `training_plan` and shown on the Panel as "this week's target".
- The Claude API is billed separately from Claude Pro. Cap calls per day.

### 7. Zepp → Afterburner without typing
- **A (recommended):** Zepp → Settings → link Strava. Workouts flow in through #4 with zero taps.
- **B:** a PWA share target. Zepp → Share → Afterburner. Works on Android without the Play Store.
- **C:** an upload page for Zepp's export ZIP (CSV).
- **Flash to share:** sample Zepp exports when we reach this feature.

## Sprint 2 — Phone app (later)
Full plan, including Play Store steps and database options: `documentation/APP_PLAN.md`.
- Android app on the Play Store. Share Zepp workouts straight in. Website stays as the visualisation dashboard.
- **Decide after Sprint 1.** If the PWA share target (7B) works, the Play Store app may not be needed.

## Backlog (carried over from the old PHASE2.md, unscheduled)
- **Gym sets/reps model:** the `plans`/`sets` design in ARCHITECTURE.md §6. Notes are used for now.
- **Achievement ladder + weekly streaks with pause tokens:** ARCHITECTURE.md §7, §10.
- **Google Calendar/Tasks sync:** schedule a session, it closes when logged. ARCHITECTURE.md §8.
- **AI read of blockers and notes:** recurring obstacles. Needs about 3 months of blocker data. Could share the Sprint 1 AI plumbing.

## Open questions
1. Strava + AI: keep Strava data out of the AI context? (Recommended: yes.)
2. Race radius: Bengaluru only, or nearby cities too?
3. Monthly cap on Claude API spend?
