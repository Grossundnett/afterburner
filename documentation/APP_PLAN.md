# Afterburner — Android App Plan (Sprint 2)

Last updated: 7 December 2026 · Status: **plan only, starts after Sprint 1**

**Split of jobs:** the **phone app is for capturing data** (logging, imports, reminders, exports). The **website is for looking at it** (the Panel, charts, races, AI coach). Both read and write the same Supabase database, so anything logged on one appears on the other straight away.

---

## 1. Recommendation: build it with Expo (React Native)

| Option | What it is | Verdict |
|---|---|---|
| **Expo (React Native)** | A real Android app written in TypeScript/React, which you already know | ✅ **Recommended.** It's the only option that does everything you asked for well. |
| TWA / PWABuilder | The website wrapped as a Play Store app | ❌ Fast to ship, but it can't read Health Connect, so Zepp data still needs manual steps. It feels like the website. |
| Capacitor | The website inside a native shell, plus plugins | ⚠️ Possible, but our Next.js Server Components can't be bundled into the app. It would load the live site and feel like a browser. |
| Kotlin (native Android) | Google's own language | ❌ A new language for one app. Too slow for a solo project. |

Why Expo wins for your four goals:

1. **Easier logging:** a native quick-log screen that works offline and syncs when you're back online.
2. **Notifications:** proper Android notifications, both scheduled on the phone and sent from the server.
3. **Linking other apps:** **Health Connect**. This is Android's shared fitness store. Zepp, Strava, Google Fit and others can write workouts, sleep and weight into it, and Afterburner reads them. One integration covers many apps.
4. **Smooth exporting:** generate CSV/JSON and hand it to the Android share sheet (Drive, WhatsApp, email).

## 2. How the app links to the website

```
Zepp / Strava / other apps ──▶ Health Connect ──▶ Afterburner app ──┐
Zepp "Share" ─────────────────────────────────▶ Afterburner app ──┤
Manual quick-log ─────────────────────────────▶ Afterburner app ──┼──▶ Supabase (same tables, same RLS)
                                                                   │          │
                                          Afterburner website ◀────┘          ▼
                                          (Panel, races, AI coach)     Edge Function / Vercel cron
                                                                       ──▶ push notifications
```

- **The same Google login** on both. Supabase Auth works in Expo, so you're the same user everywhere.
- **The same tables and RLS.** No new backend, and no API layer to build for basic reads and writes.
- **Shared logic** (units, dates, readiness score) moves into a small shared folder that both projects import. That way the phone and the website never disagree on a number.
- **Repo layout:** a monorepo with `apps/web` (today's Next.js app) and `apps/mobile` (Expo). Moving the website into `apps/web` is its own small step, done first.

## 3. What the app does (v1)

| Feature | Detail |
|---|---|
| Quick log | Wake, sleep, weight, blocker, activity. Big buttons, about 10 seconds. Works offline, syncs later |
| Health Connect import | Reads workouts (with distance, duration, heart rate), sleep and weight. Asks permission once. Dedupes against manual entries (same sport, start within 10 min) |
| Zepp share | Zepp → Share → Afterburner fills in the log. **Needs your Zepp export samples** |
| Notifications | 07:00 wake check-in · nightly "not logged today" at 21:30 · streak at risk · race countdown (Sprint 1 races) · weekly summary on Sunday |
| Export | All data or a date range as CSV/JSON, via the share sheet |
| Home widget (later) | Streak and today's status on the home screen |

The app follows `/afterburner_style`: same colours, glow, Cascadia Mono numbers and the brand mark as the icon.

## 4. Getting onto the Play Store

| Step | Detail |
|---|---|
| Developer account | Google Play Console, **$25 one-time**. Use your personal Google account |
| **Closed test (mandatory)** | Personal accounts created after 13 Nov 2023 must run a closed test with **at least 12 testers opted in for 14 days in a row** before production is allowed. Recruit about 15–20 friends, since some drop out |
| Privacy policy | Required, especially for health data. Host it on the website at `/privacy` |
| Data safety form | Declare what's collected (fitness, health) and that it isn't sold or shared |
| Health Connect declaration | Play reviews apps that read Health Connect. You declare each data type and why. Ask only for what you use |
| Build and sign | Expo's EAS Build produces the `.aab` file Google needs. The free tier is enough |
| Store listing | Icon (the brand mark), screenshots from the Panel v3 style, short description |

**Shortcut while waiting:** you can install your own build on your phone from day 1 through the internal testing track. The 12-tester rule only blocks the *public* listing.

## 5. Phases

| Phase | What | Rough size |
|---|---|---|
| A | Monorepo move, Expo app shell, Google login, Panel v3 styling | 1 weekend |
| B | Quick log + offline queue + sync | 1 weekend |
| C | Health Connect import + dedupe | 1–2 weekends |
| D | Notifications (local + server push) | 1 weekend |
| E | Zepp share + CSV/JSON export | 1 weekend |
| F | Play Console setup, privacy page, closed test (14 days) → production | 2+ weeks (mostly waiting) |

**Check before starting:** if Sprint 1's Zepp → Strava → Afterburner sync already removes the typing, the app's main value becomes notifications and Health Connect. That's still worth it, but plan accordingly.

---

## 6. Database: is there a free option that doesn't pause?

**What actually happens on Supabase free:** a project pauses only after about **7 days with no database activity**. It's not a weekly shutdown. The keep-alive workflow is supposed to prevent it, and it's currently broken (see `STATUS_latest.md`, issue 1).

| Option | Free tier | Pauses? | What we'd lose or have to rebuild |
|---|---|---|---|
| **Supabase Free** (current) | 500 MB, auth, RLS, storage, edge functions | After ~7 days idle (fixable with a working keep-alive) | Nothing |
| Supabase Pro | Same + much more | Never | $25/month |
| **Neon** (Postgres) | 100 compute-hours/month, 1 GB per project, no card needed | Sleeps after 5 min idle and **wakes in a few hundred ms** on the next query. It's never stuck paused. Over the hour quota, it's suspended until next month | Auth (needs Clerk/Auth.js), file storage, edge functions. RLS policies tied to `auth.uid()` need rework |
| **Turso** (SQLite) | 5 GB, 500M row reads/month | No | It's SQLite, not Postgres. All 18 migrations and the RPCs would need rewriting, plus auth |
| Firebase Firestore | Generous free tier | No | Everything. It's NoSQL, so it's a full rewrite |

**Recommendation: stay on Supabase.**

- Fix the keep-alive with a **daily Vercel cron**, which Sprint 1 adds anyway for the race scraper. Once you log daily, and the app makes that easy, the project never sits idle for 7 days.
- Moving would cost weeks: auth, RLS, 18 migrations and the RPCs.
- If you ever outgrow free, Supabase Pro at $25/month is cheaper than the rebuild.
- **Neon is the best fallback** if you ever have to leave, since it's still Postgres. It only covers the database, though.
