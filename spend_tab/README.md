# Spend tab — FROZEN (26 Oct 2026)

Spending is tracked in the Wallet app (BudgetBakers) now. Don't build on `/spend`.

What's in this folder:
- `Spend_Research.md` — the research brief that was the source of truth for `/spend`
- `SPRINT_NOTES.md` — decision log and hand calculations from the spend sprints

What stays where it is (moving it would break the app):
- Code: `src/app/(protected)/spend/` — Next.js uses folder paths as URLs
- Database: migrations `0003`, `0006`–`0018` in `supabase/migrations/` — schema history, never delete
