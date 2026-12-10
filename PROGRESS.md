# Afterburner — Progress

The current state is in `STATUS_latest.md`. The plan is in `FEATURES_TO_ADD.md`.

## Sprint tracker

**Green-lit sprint:** Sprint 2

### Sprint 0 — Panel v3 visual upgrade ✅ 8 Dec 2026
Reference: `documentation/design/panel_v3_mockup.html` · rules: `/afterburner_style`

- [x] Run colour → lime `#A3E635` (fixes the clash with `--signal`)
- [x] `manifest.ts` colours → `#05070A`
- [x] "Log today" in ember on mobile too, and the Panel `<h1>` glows
- [x] Fonts: Segoe UI / system stack for text, self-hosted Cascadia Mono for numbers
- [x] Tron grid backdrop
- [x] Card light-trail, card titles with a glowing square, hero numbers glowing in mono
- [x] Chart glow: lines glow, and only the latest bar is lit
- [x] HUD strip: Streak + This week (with space left for Target race)
- [x] Brand mark, plus PWA icons at 192, 512 and maskable
- [x] Desktop and 360px check, build passes, pushed

### Sprint 1 — Race prep ✅ 9 Dec 2026 (⏸ items carried forward)
- [x] Supabase keep-alive diagnosed and fixed
- [x] Event finder: Tier A aggregators (RacesIndia ×13 sports, Zen Mountain, IndiaRunning, Eventzalley), daily cron, dedupe
- [x] Event finder: Tier B organisers (Bergman, Tigerman, NEB, IRONMAN, Audax/BRM, HCL Cyclothon, OWSA…) + Tier C discovery queue
- [x] `/races` page: filters, "Target this race", "Interested", New badges
- [x] Updates tab (`/updates`): in-app event updates with nav badge, no push notifications
- [x] Strava link (built, switched on later)
- [x] Readiness score
- ⏸ AI race-prep coach: ON HOLD, see "Checkpoint: AI Coach" below (not a task for /next)
- ⏸ Zepp → Afterburner import: ON HOLD until Flash shares a Zepp export ZIP (not a task for /next)

### Sprint 2 — Android app (Kotlin + Jetpack Compose) ⬜ green-lit 9 Dec 2026
Spec: `documentation/APP_PLAN.md`. Style: `/afterburner_style`. Items marked 👤 are Flash's own tasks: `/next` stops and gives step-by-step instructions. **Development happens on the emulator. Flash's phone only gets the app through the Play Store internal testing track, never APK side-loading.**
- [x] Panel numbers as SQL: move the Panel's maths (streaks, week vs last week, weight average, sleep, running) into a `get_panel` RPC. The website switches to it with **no visual change**, so the app can reuse it
- [x] Goal weight as a profile setting (64–66 kg): migration 0026 run 10 Dec 2026 and verified (profiles shows 64.00 / 66.00). Settings page editor; Panel reads the goal from `get_panel`
- [x] `android/` project: Gradle, Kotlin + Compose, `:core` module (pure Kotlin, no Android imports) + `:app` module, `design/tokens.json` → Compose theme, Cascadia Mono, brand-mark icon. Runs on the emulator
- [ ] ⏳ WAITING ON FLASH: Google sign-in — code is built (Credential Manager → Supabase IDToken, AuthViewModel, SignInScreen, HomeScreen). Follow `SETUP_GOOGLE_SIGNIN.md`: create an Android OAuth client in Google Cloud Console (debug SHA-1 `F6:3D:5E:CE:AB:9B:86:46:C1:D8:22:BD:54:6C:AF:DD:5F:FA:3D:8D`), then add supabase.url, supabase.anonKey, google.webClientId to `android/local.properties`
- [ ] 👤 Play Console account ($25, identity check can take a few days) + **internal testing track**: Flash installs the app on his phone from the Play Store, never by side-loading APK files. File the Health Connect declaration here too (approval takes ~2–3 weeks) — **Flash will create it at the end of December 2026.** Until then, everything is built and tested on the emulator; skip this item and the internal-testing item
- [ ] Release build uploaded to internal testing and installed on Flash's phone from the Play Store
- [x] Quick log: wake, sleep, weight, blocker, activity → same tables as the website
- [x] Encrypted offline queue + sync when back online
- [x] Health Connect: permissions screen (explain before asking), first import incl. history
- [x] Hourly background sync: WorkManager + Health Connect reader + dedupe vs manual entries
- [x] Progress views: HUD strip, streak grid, weight, running, cycling, sleep, readiness, all from SQL RPCs
- [x] Races + Updates tab in the app
- [x] Export all (CSV/JSON) + Delete my account and data (in-app + web link)
- [x] Optional fingerprint/face app lock
- [x] Website `/privacy` page (done). 👤 Play data safety form + store listing wait for Play Console
- [ ] 👤 Closed test: 12+ testers for 14 days → apply for production
- ⏸ Zepp share into the app: waits for Zepp export samples

### ⏸ Checkpoint: AI Coach (before Sprint 3), on hold, Flash decides later
Not a task list for `/next`. Decisions pending (details in FEATURES_TO_ADD.md → "Checkpoint: AI Coach"):
1. Coach structure: what it stores, what it reads, how it builds and improves the plan
2. How it pairs with calorie tracking for nutrition advice
3. Which AI service

### Sprint 3 — Calorie & protein tracker ⬜ later
- [ ] Targets (calories + protein) and the `foods` / `food_logs` / `nutrition_targets` tables
- [ ] IFCT 2017 food list + My foods + portion presets
- [ ] Quick log: recent, favourites, same-as-yesterday (app + web)
- [ ] Barcode lookup (Open Food Facts)
- [ ] Food memory: most-eaten foods, usual portions, time-of-day ranking (`food_stats`)
- [ ] Panel nutrition card (7-day average, protein days, weight overlay) + top-10 foods view
- ⏸ AI nutrition coach: depends on the AI Coach checkpoint
- ⏸ Photo log via AI (optional): depends on the AI Coach checkpoint

---

## Timeline

| Date | Milestone |
|---|---|
| 11 Sep 2026 | Repo created. Architecture, build guide, agent rules, design tokens |
| 15–18 Sep | Supabase wired up. Google OAuth verified in production. Keep-alive workflow |
| 19–20 Sep | Schema + RLS (proven across two accounts). `/log` day form and activities |
| 24 Sep | `/days` list view |
| 29 Sep | First month of real use leads to the Phase 2 backlog. P0 fixes: Save day keeps the typed activity, gym/yoga hide distance, user-extensible sports, day stepping |
| 30 Sep–2 Oct | **Panel**: weight trend, contribution grid + streaks, week vs last week, sleep & wake, blockers, running, two-column desktop. Verdict colours, bullet charts, floating sleep bars, goal projection |
| 6–7 Oct | Persistent nav, pending/success states on buttons, editable activities, half-marathon goal bar, naps, ride → cycling |
| 1–14 Oct | `/spend` v1 → six-category model, `get_dashboard` RPC, plan page, CSV import (migrations 0003, 0006–0015) |
| 22–23 Oct | Spend sprint: sinking fund, Monday transfer, emotion tags, 48h waitlist, night mode, Sunday review, PWA quick-add (0016–0017). Tron: Ares theme preview |
| 26 Oct | Theme rolled out (crimson / ember / per-sport accents, glow). Migration 0018. **`/spend` frozen**, spending moved to the Wallet app |
| 26 Oct–7 Dec | Using the app, no code changes |
| 7 Dec | Sprint 1 planned (`FEATURES_TO_ADD.md`). Panel v3 mockup approved. Style captured in `/afterburner_style`. Docs cleaned up |
| 8 Dec | **Sprint 0 complete.** Panel v3 visual upgrade: lime run accent, Cascadia Mono, Tron grid, card light-trails, glowing hero numbers, chart glow, HUD strip, brand mark + PWA icons |

## Decisions that shaped the app

- **Charts are hand-rolled SVG Server Components** with no chart library, which keeps the phone page light.
- **One dark base, accents rebind per sport.** The app reads as one thing.
- **Honest data.** Gaps are shown, empty cards say so, and every number gets a verdict.
- **`/spend` was frozen, not deleted.** It stays a portfolio piece, but there's no daily upkeep.
- **Gym templates were dropped.** Notes are faster than dropdowns.
- **Health Connect / Google Fit were dropped** because the data is on-device only. Zepp comes back in Sprint 1 via Strava sync or file import.
