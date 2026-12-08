# Afterburner — Features to Add

Last updated: 9 December 2026

Progress is ticked in `PROGRESS.md`. Nothing in Sprint 1 or later gets built until Flash says go.

---

## Sprint 0 — Panel v3 visual upgrade ✅ shipped 8 Dec 2026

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
- **Diagnosed 8 Dec 2026.** The keep-alive (anonymous read of `days`, Mon + Thu) succeeded until 19 Nov, yet the project **paused anyway** around 19–23 Nov. Every run after that failed. The project was restored on 8 Dec. An empty read twice a week does not count as activity.
- **Fix:**
  - Migration `0019_heartbeat`: a one-row `heartbeat` table and a `security definer` function `ping()` that updates its timestamp. `anon` gets execute on the function only, never access to the table.
  - The workflow runs **daily** and calls `rest/v1/rpc/ping` (POST). A real write every day.
  - The weekly event cron (#2) also calls `ping()` as a backup. The daily GitHub ping is the main keep-alive.
- Every page shows a clear "database unreachable" state instead of empty cards.

### 2. Event finder: every endurance event, not just two sites
Researched 8 Dec 2026. Sources are scraped in tiers. The aggregators give breadth, and the organiser sites catch announcements early.

**Tier A: aggregators (all sports)**
| Source | Covers |
|---|---|
| `racesindia.com/sport/<sport>` | **The best single source.** 13 sport pages: triathlon, duathlon, aquathlon, open-water-swimming, cycling, gravel-cycling, mountain-biking, run, trail-running, hybrid, obstacle-racing, adventure-racing, other. Includes "next edition not announced yet" races. Found Udupi 113, Dharwad, Mangaluru, Bergman Mysuru/Bengaluru, IRONMAN 70.3 Chennai/Amdavad, Tigerman, Kollidam, Den Den Swim (Mangaluru) |
| `zenmountain.in` | Karnataka endurance platform: Udupi, Dharwad Triathlon, Tour of Nilgiris, HCL Cyclothon |
| `indiarunning.com` | Running, many Bengaluru events, registration deadlines and prices |
| `eventzalley.com` | Bengaluru runs and walkathons |

**Tier B: organisers and series (catch dates early)**
- Triathlon: `bergmantri.com`, Tigerman, NEB Sports (`nebsports.in`, Udupi 113 and Bengaluru Marathon), IRONMAN India races (70.3 Goa, Chennai, Amdavad).
- Cycling: `audaxindia.in` (BRM brevets, Bangalore Randonneurs), `hclcyclothon.com`, Tour of Nilgiris, Tour of Karnataka, L'Etape Mysuru.
- Open water: OWSA India (`openwaterswimsindia.com`), OWAAF (Karnataka, Goa and Kerala routes).
- Running majors: Procam (TCS World 10K Bengaluru), Wipro Bengaluru Marathon.

**Tier C: discovery (weekly)**
- A web search for new events, e.g. "triathlon Karnataka 2027" or "duathlon Bengaluru".
- New finds go into a **"Found, unverified"** list for you to approve. Nothing appears as a confirmed race unless it comes from a Tier A or B source.

**Schedule (decided 8 Dec 2026). Events are announced weekly, so daily scraping is wasted credits:**
- **Weekly** (Monday): Tier A aggregators for P1/P2 sports, plus Tier C discovery (search snippets only, no page scrapes).
- **Every 2 weeks:** Tier B organiser sites (the aggregators already cover most of them), and P3 sports (hybrid, obstacle, adventure, other).
- **Firecrawl budget:** the free plan gives 1,000 credits/month, refreshed monthly. A JSON-extraction scrape costs 5 credits/page, and a search costs 2 credits per 10 results. This schedule uses about **650 credits/month**, leaving headroom for Flash's own Firecrawl use in chats. The cron logs credits used per run and **stops before 900/month**.
- **Look-ahead:** each run collects events 1–3 months out, so `/races` and `/updates` always show the next quarter.

**How:**
- Weekly Vercel cron (see schedule above).
- Firecrawl API with structured JSON extraction (name, sport, distances, date, city, venue, registration URL, price, deadline, early-bird deadline, source). One extractor works on every site, so there's no fragile per-site parser.
- Key: `FIRECRAWL_API_KEY` in Vercel.
- Dedupe across sources on (normalised name, date, city). Keep every source URL, and prefer the organiser's registration link.
- Store in a `races` table plus `race_sources`. A race a source stops listing is marked "gone", never deleted.
- A broken source shows "last updated X days ago" on `/races`. Link out only. Never copy organiser images.

**Priority (what alerts first)**
- **P1:** triathlon, duathlon, aquathlon, IRONMAN / 70.3, open-water swimming, cycling (road, brevets, cyclothons, gravel).
- **P2:** running (10K to ultra, trail).
- **P3:** hybrid, obstacle, adventure, other (shown, no alerts unless asked).

**Geography:**
- Default: Karnataka plus neighbouring states (Kerala, Tamil Nadu, Goa, Andhra, Telangana), and Pune/Maharashtra for triathlons.
- **Any IRONMAN or 70.3 in India always alerts.** Filters are editable on `/races`.

### 3. Events page (`/races`) + alerts
- Sorted by date, filterable by sport, distance, region and priority. Shows days away, registration deadline, early-bird deadline and price. "New" badge on events found since your last visit.
- **"Sign up"** links out to the official page. Afterburner never takes payments.
- **"Target this race"** sets your goal race. It powers the HUD Target race card, readiness (#5) and the AI coach (#6). **"Interested"** follows a race without targeting it.
- **Updates tab, no notifications (decided 8 Dec 2026).** Flash does **not** want push or pop-up notifications. Everything shows in an in-app **Updates** tab (`/updates`), on the web now and in the app later, with a count badge on the nav item.
  - What appears:
    - A new P1/P2 event in your region.
    - Registration open for a followed or targeted race.
    - Early-bird ends in 3 days.
    - Registration closes in 7 days.
    - Race week for the targeted race.
  - Computed **when the page loads**, from `races`, your follows and a `last_seen_updates_at` timestamp, all under your own logged-in session. So there's no push service, no VAPID keys, no cron for alerts and no secret DB key for this feature.
  - Opening the tab marks the updates as seen. Filters per priority (P3 is off by default).
  - App (Sprint 2): the same Updates tab. Push stays **off**, unless Flash asks for it later.

### 4. Strava link: SHELVED (decided 9 Dec 2026)
Strava's API Policy (effective 1 June 2026) makes it a bad fit:
- The developer must hold a Strava subscription.
- Strava data may be **cached for 7 days at most** (§6.2), but Afterburner keeps history forever.
- **No AI use at all, including summaries placed into an AI context window** (§5.3).

**Instead:** Strava writes GPS activities (time, distance, calories) into **Health Connect**, and Zepp writes there too. The Android app (Sprint 2) reads Health Connect, so no Strava API, no 7-day limit and no AI restriction. If any Strava code was already built: keep it **disconnected**, never connect it, and don't store any Strava API data.

### 5. Readiness score (0–100) for the targeted race
- **Computed in SQL** (`get_readiness(p_today date)` — security invoker, RLS applies). Same function called by web and future Android app.
- Race legs (`swim_m`, `bike_m`, `run_m` on `races`) auto-filled by a trigger from the distance text for standard formats (super sprint, sprint, olympic, 70.3, full). Manual entry only when unknown.
- **Formula v1** (per discipline with leg distance D, sports: swim→swim, bike→cycling/gravel/mtb, run→run/trail):
  - **Long session (40%):** longest single session in last 6 weeks ÷ min(D, cap). Caps: swim 3 km, bike 150 km, run 30 km.
  - **Weekly volume (35%):** total distance in last 4 weeks ÷ 4 ÷ target, where target = min(k × D, vol\_cap). k: swim 3, bike 2.5, run 3. Caps: swim 8 km, bike 250 km, run 50 km.
  - **Consistency (25%):** weeks out of last 6 with ≥2 sessions of that discipline ÷ 6.
  - Each sub-score clamped 0–1, discipline score = round(100 × weighted sum).
  - **Overall** = round(0.5 × lowest discipline + 0.5 × avg of disciplines). The weakest leg drags it down.
- **Verdict:** target at race day = 70. On-track line = max(0, 70 − 5 × weeks\_left). Good if score ≥ line; warn if within 15 of line; bad otherwise.
- Verdict sentence names the weakest discipline and the gap: "Swim holds you back: longest 400 m of 750 m".
- Shows the score and per-discipline percentages in sport colours on the Panel HUD Target race card.

### 6. AI race-prep coach: ⏸ ON HOLD, moved to the "Checkpoint: AI Coach" below
Not built in Sprint 1. Decided 9 Dec 2026. See the checkpoint section before Sprint 3.

### 7. Zepp → Afterburner without typing: ⏸ ON HOLD (9 Dec 2026) until Flash shares a Zepp export ZIP
- **Now (web):** an upload page for Zepp's export ZIP (CSV), plus a PWA share target if Zepp's Share produces a file. Imported rows get `source = 'zepp'`.
- **Sprint 2 (app):** Zepp → Health Connect → Afterburner, automatic hourly background sync. This becomes the main path.
- ~~Zepp → Strava → Afterburner~~ was dropped with the Strava API (see #4).
- **Flash to share:** sample Zepp exports when we reach this feature.

## Sprint 2 — Android app (green-lit 9 Dec 2026)
**Native Kotlin + Jetpack Compose**, decided 8 Dec 2026. The full spec is in `documentation/APP_PLAN.md`: framework choice, Health Connect background sync, the 10 security rules, the repo layout (`android/` folder, website doesn't move) and the Play Store steps. The checklist is in `PROGRESS.md`.
- The app is for logging **and** viewing progress. The website is the big-screen view and the place for uploads. Same database, same login.
- No push notifications. The Updates tab works the same as on the web.
- **Strava API is shelved** (see Sprint 1 §4). Strava activities reach Afterburner through **Health Connect** in the app instead. The Strava code from commit `948a330` stays in the repo but **switched off**: its routes return 404 unless `STRAVA_ENABLED=true`, which is never set.

## ⏸ Checkpoint: AI Coach (return here before Sprint 3, do not build until Flash says so)
**Status: on hold since 9 Dec 2026.** `/next` must not build anything here. Flash will come back to this and decide before the calorie tracker sprint.

### Decisions Flash still has to make
1. **Coach structure:** what data the coach stores, what it can access, and how it builds the best plan (and improves it over time instead of starting from scratch each time).
2. **Pairing with calorie tracking:** how the coach uses food data (Sprint 3) to give the best nutrition advice alongside training.
3. **Which AI service** to use.

### Notes from the 9 Dec discussion (input for the decision, not decided)
- **AI service options:**
  - Vercel AI Gateway: free tier with $5/month credit; Claude or Gemini on paid terms (no training).
  - Groq free plan: about 1,000 requests a day on open models; doesn't train on data.
  - Anthropic API: small signup credit.
  - Ruled out: the Gemini API free tier (Google uses prompts to improve products, so not for health data), and OpenRouter `:free` (depends on the host). The Gemini Pro and Claude Pro subscriptions don't include API access.
  - Expected use is about 20 calls a month, roughly $1–2 even on paid models.
- **Memory draft:**
  - `training_plans` (versioned) and `plan_sessions` (one row per planned session).
  - `plan_adherence`: a SQL view of planned vs done.
  - `coach_memory`: durable facts, visible and editable by Flash.
  - `coach_sessions`: a summary of each call, its decisions, model and tokens.
- **Each call reads:** profile, memory facts, current plan, adherence, readiness trend, weeks to race and the last 3 session summaries. It adjusts the next 1–2 weeks; it doesn't regenerate everything.
- **Safety in code:** the AI's output is validated before saving. Volume rises at most 10% a week, every 4th week is a deload, there's a taper before race day, and nothing is scheduled after race day.
- **Strava rule:** anything derived from Strava data never reaches the AI. Manual, Zepp and Health Connect data are fine.
- **Rate limit** is stored in the database, not in memory.

## Sprint 3 — Calorie & protein tracker (one of the final sprints)
Built into Afterburner, not a separate app. It comes after the phone app (Sprint 2), because food is logged on the phone, 3–5 times a day.

**Why it belongs here:** the goal is recomposition (64–66 kg, waist −6–7 cm). Weight is already tracked, and food is the missing input that explains the weight line.

1. **Track two numbers, not twenty:** calories and protein. Daily targets are set once from weight and goal, and can be edited.
2. **Indian food first:**
   - **IFCT 2017** (Indian Food Composition Tables, NIN) as the base food list, so dal, roti, idli, dosa, rice and paneer work out of the box.
   - **Open Food Facts** for packaged foods by barcode (phone camera).
   - **My foods:** save your own dishes and portions, such as mess thali or home dal + 2 roti.
3. **Fast logging is the whole feature:**
   - Recent and favourite meals are one tap.
   - "Same as yesterday's breakfast".
   - Portion presets: katori, roti, plate, glass.
   - Under 10 seconds per meal, or it won't get used.
4. **Photo log (optional):** snap a plate, and Claude suggests items and portions for you to confirm. It's an estimate you correct, never logged silently.
5. **Calories burned** come from Health Connect activities already in the app. Shown as context only, not "you earned X more food".
6. **Panel card (v3 style):**
   - Hero: 7-day average calories vs target. Verdict: protein hit on N of 7 days.
   - Weight trend overlaid, so intake vs trend is visible.
   - Weekly averages lead, single days don't.
7. **Food memory (your eating patterns):**
   - Most-eaten foods, top meals per time of day, usual portions and weekly frequency, all computed from `food_logs`.
   - The quick-log screen ranks foods by what you actually eat at that hour, so breakfast shows your usual breakfast first.
   - A Panel or `/food` view shows the top 10 foods, how much protein each contributes, and the biggest calorie sources this week.
8. **AI nutrition coach (Claude):**
   - Reads the weekly summary: averages vs targets, protein days, most-eaten foods, weight trend, training load.
   - Answers what's working, the one change with the biggest effect (e.g. "swap 2 of your 5 weekly maggi dinners for dal-rice: +60 g protein/week"), and fueling around long rides and runs.
   - It's shared with Sprint 1's race coach, so it's one AI with full context. It uses only Afterburner's own data, never Strava data.
   - The numbers are computed in SQL/code, and the AI only explains them. Cap the calls.
9. **Data:** new tables `foods`, `food_logs`, `nutrition_targets`, plus a `food_stats` view or RPC for the food memory, with RLS in the same migration.

**Decide before building:** IFCT licence terms for app use, and whether photo logging is worth the Claude API cost.

## Backlog (carried over from the old PHASE2.md, unscheduled)
- **Gym sets/reps model:** the `plans`/`sets` design in ARCHITECTURE.md §6. Notes are used for now.
- **Achievement ladder + weekly streaks with pause tokens:** ARCHITECTURE.md §7, §10.
- **Google Calendar/Tasks sync:** schedule a session, it closes when logged. ARCHITECTURE.md §8.
- **AI read of blockers and notes:** recurring obstacles. Needs about 3 months of blocker data. Could share the Sprint 1 AI plumbing.

## Open questions
2. Event radius: default is Karnataka + neighbours (+ any IRONMAN in India). Change it?
3. Monthly cap on Claude API spend?
