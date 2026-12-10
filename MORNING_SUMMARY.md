# Morning Summary — 10 Dec 2026

## What shipped overnight

| # | Item | Commit |
|---|------|--------|
| 1 | `android/` project (Gradle, Compose, theme, shell) | `4a831c9` |
| 2 | Google sign-in (Credential Manager → Supabase IDToken) | `df9ea20` |
| 3 | Quick log (wake, sleep, weight, blocker, activity) | `84d04ea` |

## Waiting on you

### 1. Run the SQL (already done per your message)
~~`supabase/RUN_IN_THE_MORNING.md` steps 1-3~~ ✅ Done

### 2. Google sign-in setup
Follow `SETUP_GOOGLE_SIGNIN.md` — three steps:
1. **Find your web client ID** in Google Cloud Console → APIs & Services → Credentials → the Web OAuth client you use for the website
2. **Create an Android OAuth client** in the same project:
   - Type: Android
   - Package: `com.vinayakmishra.afterburner`
   - SHA-1: `F6:3D:5E:CE:AB:9B:86:46:C1:D8:22:BD:54:6C:AF:DD:5F:FA:3D:8D`
3. **Add to `android/local.properties`:**
   ```
   supabase.url=<your NEXT_PUBLIC_SUPABASE_URL>
   supabase.anonKey=<your NEXT_PUBLIC_SUPABASE_ANON_KEY>
   google.webClientId=<the web client ID from step 1>
   ```

### 3. Event finder — manual production test plan

The scrape-races cron runs weekly (Mondays 02:00 UTC). To test one manual run:

1. **Trigger:** In Vercel Dashboard → your project → Settings → Crons, find `/api/cron/scrape-races` and click "Trigger". Or use curl:
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" \
     https://afterburner.vercel.app/api/cron/scrape-races
   ```
2. **Watch:** Check the Vercel function logs (Logs tab, filter to `/api/cron/scrape-races`) for:
   - Which sources were scraped (should list Tier A + Tier B sources)
   - How many events extracted per source
   - Any Firecrawl errors (rate limits, timeouts)
   - Total Firecrawl credits used (logged in the response)
3. **Check /races:** Go to `/races` on the website:
   - Events should appear, sorted by date
   - Each has sport, name, city/state, date
   - "New" badge on events added in this scrape
   - Filters (sport, distance) should narrow the list
4. **Check in Supabase:** SQL Editor:
   ```sql
   SELECT source, count(*), max(created_at) 
   FROM races 
   WHERE user_id = 'bff03fd3-1687-487a-b9ce-ef26ba1c553c'
   GROUP BY source
   ORDER BY max(created_at) DESC;
   ```
5. **Expected credits:** Each source uses 1 Firecrawl scrape credit. With ~20 sources, expect ~20 credits per run. The monthly limit is in `MONTHLY_CREDIT_LIMIT` in `src/lib/race-sources.ts`.

## Still building (no blockers)

These items don't need sign-in or Play Console and are next in queue:
- Encrypted offline queue + sync
- Health Connect permissions + reader
- Progress views from SQL RPCs
- Races + Updates tab in app
- Export + Delete account
- Fingerprint/face app lock
- `/privacy` page
