# Afterburner — Android App Plan (Sprint 2)

Last updated: 8 December 2026 · Status: **plan only, starts after Sprint 1**

**Both surfaces do both jobs, with different strengths:**
- **Phone app:** the main place to log (quick log, Health Connect, Zepp share), **and** a full view of progress: Panel cards, streak, races, Updates, AI coach. Flash will check progress on the phone often.
- **Website:** the big-screen view (full Panel, deep charts, race planning), **and** uploads/imports when easier on a laptop (Zepp export ZIP, CSV).
- Both read and write the same Supabase database under the same login, so anything done on one appears on the other straight away.

---

## 1. Framework: native Android (Kotlin + Jetpack Compose)

**Decided 8 Dec 2026.** Flash's priorities, in order: a solid, beautiful, smooth app; **battery-efficient**; UI freedom; **rock-solid Health Connect and app sync**; properly paired with the website. Sharing code with the website does **not** matter ("formulas can be written twice"). Android only (Play Store).

| Option | Health Connect sync | Battery / performance | UI freedom | Verdict |
|---|---|---|---|---|
| **Kotlin + Jetpack Compose** | ✅ **Google's own SDK.** New features land here first: background reads, the Changes API (incremental sync), history beyond 30 days | ✅ Best. No extra runtime; WorkManager batches background work the way Android wants | ✅ Compose: any layout, Canvas drawing for charts, glow, smooth animation | ✅ **Recommended** |
| Flutter | ⚠️ Via the `health` plugin, which lags new features. **Background sync still needs a Kotlin WorkManager worker anyway** | ✅ Very good (Impeller) | ✅ Excellent, pixel-level | Strong #2 |
| Expo (React Native) | ⚠️ Community library, tied to React Native versions (v6 needs a newer RN than Expo ships today). Background sync is the weak spot | ⚠️ Good, but there's a JS runtime on top | ✅ Good | Best only if code sharing mattered |
| Kotlin Multiplatform | ✅ Same as native | ✅ Same as native | ✅ Compose | Only adds value for iOS later |
| Capacitor / PWA wrapper | ❌ Weak or none | ⚠️ Browser-based | ⚠️ Web UI | Ruled out |

**Why native wins on *your* criteria:**
1. **Sync is the core feature, and native does it best.** Health Connect's background reads plus the **Changes API** let the app pull *only what's new since the last sync*, every hour, through WorkManager, without you opening the app. That's the most battery-friendly way Android allows. Cross-platform frameworks reach this through wrappers, or by writing this exact Kotlin anyway.
2. **Battery:** no JavaScript or Dart engine running. WorkManager bundles background jobs with other apps' work and respects Doze and battery saver.
3. **Smooth and flexible:** Jetpack Compose is Google's modern UI toolkit. The Panel v3 look (glow, Tron grid, light-trails, Cascadia Mono) is drawn directly with Compose Canvas.
4. **Widgets done right:** home-screen widgets via Jetpack Glance (streak, today's status).
5. **Longevity:** it's Google's own stack for Android, so you're never waiting on a third-party library to catch up.

**iPhone later, without starting over:** Kotlin Multiplatform can share the app's data, sync and logic layer with iOS, and Compose Multiplatform can share screens. Health Connect is Android-only (iPhone uses HealthKit), which is true for every framework. **Rule from day one:** keep the data/domain layer in plain Kotlin, with no Android imports, in its own module. Android-only parts (Health Connect, WorkManager, widgets) live in a separate layer. Then iOS means adding a layer, not rewriting. Building for iOS needs a Mac.

**The language question:** Claude Code writes the Kotlin, and you review it and test on your phone, the same workflow as the website. It's a new language for you to read, not one you write from scratch.

**The "formulas written twice" risk, solved anyway:** every important calculation (readiness, streaks, weekly totals, food memory) lives in **Supabase SQL functions** (RPCs), the same pattern as `get_dashboard`. The website and the app both just call them, so the numbers can never disagree, with no shared app code needed. Design tokens live in one `design/tokens.json` that both read.

## 2. Health Connect: the hub, and how it's kept secure

```
Zepp ─┐
Strava ─┼─▶ Health Connect (on your phone, behind your screen lock) ──read-only──▶ Afterburner app ──HTTPS + your login──▶ Supabase (RLS)
Others ─┘
```

**What Zepp sends to Health Connect:** steps, heart rate, SpO2, sleep (duration + stages), calories, and workouts on most setups. Enable it in Zepp → Profile → App settings → Health Connect.

### Security rules (non-negotiable for the app)
1. **Read-only, minimum data.** Ask only for what's used: exercise sessions, distance, sleep, weight, heart rate (resting/avg per workout). Never ask for write access. Never ask for anything "just in case".
2. **Health Connect itself is locked.** Android stores it on-device and requires a screen lock (PIN, pattern or password). If you deny a permission twice, Android blocks re-asking, so the app explains each permission before asking.
3. **Login tokens in the Android Keystore** (encrypted DataStore backed by Keystore), never in plain storage.
4. **No secret keys in the app.** Anyone can unpack an Android app, so it only ever holds the publishable Supabase key. All protection comes from RLS, which you already have on every table, plus your login.
5. **Offline queue is encrypted** on the phone, and cleared once synced.
6. **Optional app lock:** fingerprint/face to open Afterburner (AndroidX Biometric).
7. **Only summaries leave the phone.** Raw per-second heart-rate streams stay on the phone. The app uploads per-workout and per-night summaries. Less data stored means less to leak.
8. **AI sees summaries only, and only Afterburner's own data.** Never raw Health Connect records. The use is disclosed in the privacy policy. Confirm Google's Health Connect policy on AI use during the Play declaration.
9. **Your data, your control:** in-app **Export all** (CSV/JSON) and **Delete my account and data**. Play requires account deletion for apps with logins.
10. **Transport:** HTTPS only (Supabase default). No custom backend that could leak.

### Health Connect permissions the app asks for
- Read: exercise sessions, distance, sleep, weight, heart rate.
- **Background reads** (`READ_HEALTH_DATA_IN_BACKGROUND`), so sync happens hourly without opening the app.
- **History** (`READ_HEALTH_DATA_HISTORY`), asked once, to import data older than 30 days on first setup. Without it, Health Connect only returns the last 30 days before the first permission.

### Play Store gate for Health Connect (plan time for this)
- Declare each Health Connect data type and why, **in Play Console** (the old Google Form is retired from Sept 2026).
- **Approval takes up to 7 days, then another 5–7 business days** before access actually turns on. Start this the week Phase C begins, not at the end.

## 3. One repo or two? **One repo (monorepo).**

The website and the app *do* have different file structures, but that doesn't need two repos. Each gets its own folder with its own structure:

```
afterburner/
├─ src/ public/ …   ← the website, stays exactly where it is (no risky move)
├─ android/         ← the Kotlin/Compose app (Gradle project), its own structure
├─ design/
│  └─ tokens.json   ← colours, fonts, sizes: read by both web and app
├─ supabase/        ← one database, one set of migrations + SQL functions for both
├─ documentation/  spend_tab/
└─ STATUS_latest.md  PROGRESS.md  FEATURES_TO_ADD.md  AGENTS.md
```

**Why one repo:**
- **One database** means one `supabase/migrations`, and one set of SQL functions that both the site and the app call. Two repos would mean two copies drifting apart.
- **Shared design tokens** stay in one place, so the look matches on both.
- **Claude Code sees everything at once.** One `/next`, one `PROGRESS.md`, one `/afterburner_style`.
- **The website doesn't move.** Vercel keeps building the site as today and ignores `android/`. Android Studio opens only `android/`.

## 4. What the app does (v1)

| Feature | Detail |
|---|---|
| Quick log | Wake, sleep, weight, blocker, activity. Big buttons, about 10 seconds. Works offline, syncs later |
| **Progress views** | Panel v3 cards on the phone: HUD strip, streak grid, weight trend, running, cycling, sleep, readiness. Numbers come from the same Supabase SQL functions as the web |
| Health Connect sync | Workouts, sleep, weight, heart-rate summaries. Read-only. **Hourly background sync via WorkManager + the Changes API** (only new data), no need to open the app. Dedupes against manual entries (same sport, start within 10 min) |
| Zepp share | Zepp → Share → Afterburner. **Needs your Zepp export samples** |
| Races + Updates tab | Same as the website `/races` and `/updates`. No push notifications (off unless Flash asks) |
| AI coach | Same coach as the website, reading summaries |
| Export | All data or a date range as CSV/JSON, via the share sheet |
| Home widget (later) | Streak and today's status on the home screen |

**The website keeps:** the full Panel, race planning and **uploads**: a Zepp export ZIP, CSV imports, bulk edits.

The app follows `/afterburner_style`: same colours, glow, Cascadia Mono numbers and the brand mark as the icon. Charts are drawn with Compose Canvas.

## 5. Getting onto the Play Store

| Step | Detail |
|---|---|
| Developer account | Google Play Console, **$25 one-time**. Use your personal Google account |
| **Closed test (mandatory)** | Personal accounts created after 13 Nov 2023 must run a closed test with **at least 12 testers opted in for 14 days in a row** before production is allowed. Recruit about 15–20 friends, since some drop out |
| Health Connect declaration | In Play Console. Up to 7 days for approval, plus 5–7 business days to take effect |
| Privacy policy | Required, especially for health data. Host it on the website at `/privacy` |
| Data safety form | Declare what's collected (fitness, health) and that it isn't sold or shared |
| Account deletion | In-app plus a web link, required by Play |
| Build and sign | Android Studio / Gradle builds the `.aab`. Play App Signing manages the key |
| Store listing | Icon (the brand mark), screenshots from the Panel v3 style, short description |

**Shortcut while waiting:** you can install your own build on your phone from day 1 (USB from Android Studio, or the internal testing track). The 12-tester rule only blocks the *public* listing.

## 6. Phases

| Phase | What | Rough size |
|---|---|---|
| A | `android/` project, `design/tokens.json`, Kotlin/Compose shell, Google sign-in (Credential Manager → Supabase), secure storage, Panel v3 theme | 1–2 weekends |
| B | Quick log + encrypted offline queue + sync | 1 weekend |
| C | Health Connect: permissions, background reads, Changes API sync, dedupe. **File the Play declaration at the start of this phase** | 1–2 weekends |
| D | Progress views (Panel cards on phone) + Races + Updates tab | 1–2 weekends |
| E | Zepp share + export + delete-account | 1 weekend |
| F | Play Console, privacy page, closed test (14 days) → production | 2+ weeks (mostly waiting) |

---

## 7. Database: is there a free option that doesn't pause?

**What actually happens on Supabase free:** a project pauses only after about **7 days with no database activity**. Fixed 8 Dec 2026 with a daily write (`ping()`, migration 0019) from GitHub Actions, plus the weekly event cron as backup.

| Option | Free tier | Pauses? | What we'd lose or have to rebuild |
|---|---|---|---|
| **Supabase Free** (current) | 500 MB, auth, RLS, storage, edge functions | After ~7 days idle (now prevented) | Nothing |
| Supabase Pro | Same + daily backups | Never | $25/month |
| Neon (Postgres) | 100 compute-hours/month, 1 GB | Sleeps after 5 min, wakes in ~ms | Auth, storage, RLS rework |
| Turso (SQLite) | 5 GB | No | Not Postgres, so a full rewrite |
| Firebase Firestore | 1 GiB, 50k reads/day | No | NoSQL, so a full rewrite |

**Recommendation: stay on Supabase.** One gap: the free plan has **no backups**. The app's **Export all** feature doubles as your personal backup, so run it monthly.
