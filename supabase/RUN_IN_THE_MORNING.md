# SQL to run in the Supabase SQL Editor

Run these in order, one per tab. Each block says what it does and which item it unblocks.

---

## 1. Goal weight columns on profiles (unblocks: "Goal weight as a profile setting")

```sql
alter table profiles
  add column goal_weight_min_kg numeric(5,2),
  add column goal_weight_max_kg numeric(5,2);
```

## 2. Set Flash's goal weight range

```sql
update profiles
set goal_weight_min_kg = 64, goal_weight_max_kg = 66
where id = 'bff03fd3-1687-487a-b9ce-ef26ba1c553c';
```

## 3. Replace panel_weight function (reads goal from profiles)

Copy the entire contents of `supabase/migrations/0026_goal_weight.sql` starting from the `create or replace function panel_weight` line (everything after the ALTER TABLE and backfill comment) and run it.

Or just run the whole file — the ALTER TABLE is idempotent if you already ran step 1.
