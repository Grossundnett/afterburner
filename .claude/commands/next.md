---
description: Build the next unchecked task in the green-lit sprint from PROGRESS.md, then stop
argument-hint: [optional: "all" to keep going through the whole sprint]
---

# /next — do the next task

1. Read `STATUS_latest.md`, `PROGRESS.md`, `FEATURES_TO_ADD.md` and `AGENTS.md`. For any UI work, also read `.claude/commands/afterburner_style.md` and `documentation/design/panel_v3_mockup.html`.
2. Find the **Green-lit sprint** line in `PROGRESS.md`. If it says "none", or names a sprint with no unchecked items, STOP and tell me in one line. Never start a sprint that isn't green-lit.
3. Take the **first unchecked item** (`- [ ]`) in that sprint. Lines marked ⏸ are on hold: skip them, never build them, and never build anything from a "Checkpoint" section. The spec is its section in `FEATURES_TO_ADD.md`. Build only that item.
4. **Stop and wait for me** (don't guess) when:
   - The item touches the schema, auth, RLS or a new module. Sketch it in 3–4 lines first and wait for OK.
   - A migration is needed. Write `supabase/migrations/00NN_name.sql`, then give me the exact steps to run it by hand in the Supabase SQL Editor (one query per tab, literal user id, never `auth.uid()`), and wait for "ran".
   - It needs a secret, an account, an API key or a paid service. Tell me exactly where to get it and which env var to set in Vercel, and wait.
   - It needs data only I have (e.g. Zepp export samples).
   - The spec is ambiguous. Ask one question with your recommended answer.
5. Finish the item:
   - `npm run build` passes.
   - For UI, run the `/afterburner_style` audit on what you changed.
   - Tick the box in `PROGRESS.md` and commit (one concern per commit, then `git push`).
   - When a sprint's last box is ticked: mark the sprint ✅ with the date, add a Timeline row, update `STATUS_latest.md`, set **Green-lit sprint** back to `none`, commit and push.
6. Reply in at most 5 lines: what shipped, what I need to do (if anything), and the next item's name.

If the argument is `all`, repeat steps 3–5 for every item in the sprint, still stopping at every point in step 4.
