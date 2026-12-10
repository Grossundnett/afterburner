# Morning Summary — 10 Dec 2026

## What shipped overnight (all pushed to main)

| # | Item | Commit |
|---|------|--------|
| 1 | `android/` project (Gradle, Compose, theme, shell) | `4a831c9` |
| 2 | Google sign-in code (Credential Manager → Supabase IDToken) | `df9ea20` |
| 3 | Quick log (wake, sleep, weight, blocker, activity) | `84d04ea` |
| 4 | Encrypted offline queue + sync when back online | (earlier session) |
| 5 | Progress views from `get_panel` RPC | (earlier session) |
| 6 | Export all + Delete account (in-app + web) | (earlier session) |
| 7 | Optional fingerprint/face app lock | (earlier session) |
| 8 | `/privacy` page | (earlier session) |
| 9 | Races + Updates tab in the app | `51211f2` |
| 10 | Health Connect: permissions, reader, debug seeder | `8588228` |
| 11 | Hourly background sync (WorkManager + HC + dedupe) | `d8aa0dd` |

## Tested on emulator (10 Dec afternoon)

- **Google sign-in**: end-to-end working (one-tap picker → Supabase IDToken → authenticated home). Commits `16b095c` (dual credential options) + `39b899c` (status bar fix).
- **Progress**: real data from `get_panel` — streak, weight, sleep, running all rendering.
- **Races + Updates**: both tabs working, empty-state correct.
- **Health Connect**: rationale card + permissions flow working, denied-state handled.
- **Quick log**: logged a test entry (wake 07:00, weight 67 kg, run) for 2026-12-10 — **check on website, tell me to delete it**.
- **Status bar fix**: Races and Health Connect screens had tabs/content drawn behind the status bar; fixed with `statusBarsPadding()`.

## Waiting on you

### 1. Event finder — manual production test plan

The scrape-races cron runs weekly (Mondays 02:00 UTC). To test one manual run:

1. **Trigger:** In Vercel Dashboard → your project → Settings → Crons, find `/api/cron/scrape-races` and click "Trigger". Or use curl:
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" \
     https://afterburner.vercel.app/api/cron/scrape-races
   ```
2. **Watch:** Check the Vercel function logs for which sources were scraped, how many events per source, any Firecrawl errors, total credits used.
3. **Check /races:** Events should appear sorted by date with sport, name, city/state. "New" badge on fresh events. Filters work.
4. **Check in Supabase:**
   ```sql
   SELECT source, count(*), max(created_at) 
   FROM races 
   WHERE user_id = 'bff03fd3-1687-487a-b9ce-ef26ba1c553c'
   GROUP BY source
   ORDER BY max(created_at) DESC;
   ```
5. **Expected credits:** ~20 credits per run (one per source).

## Nothing unblocked is left

All buildable Sprint 2 items are done. Google sign-in is now also done. Remaining items are blocked on:
- **Play Console + internal testing + closed test + data safety form**: end of December per your plan
- **Zepp import**: on hold until you share a Zepp export ZIP
