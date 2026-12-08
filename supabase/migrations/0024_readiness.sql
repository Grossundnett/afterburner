-- Readiness score: race leg distances + get_readiness() RPC.

-- 1. Add leg columns to races
alter table races add column swim_m integer;
alter table races add column bike_m integer;
alter table races add column run_m integer;

-- 2. Distance parser (pure text → metres)
create or replace function parse_distance_m(raw text)
returns integer language plpgsql immutable as $$
declare
  v text := lower(trim(coalesce(raw, '')));
  n numeric;
begin
  if v = '' then return null; end if;
  if v ~ 'full.?marathon|^marathon$' then return 42200; end if;
  if v ~ 'half.?marathon' then return 21100; end if;

  -- "NNk" or "NN k" (kilometres)
  if v ~ '^\d+\.?\d*\s*k$' then
    n := regexp_replace(v, '[^0-9.]', '', 'g')::numeric;
    return round(n * 1000);
  end if;

  -- "NN km" anywhere in the string
  if v ~ '\d+\.?\d*\s*km' then
    n := (regexp_match(v, '(\d+\.?\d*)\s*km'))[1]::numeric;
    return round(n * 1000);
  end if;

  -- "NNm" or "NN m" (metres)
  if v ~ '^\d+\.?\d*\s*m$' then
    n := regexp_replace(v, '[^0-9.]', '', 'g')::numeric;
    return round(n);
  end if;

  -- Bare number: >=100 → metres, <100 → km
  if v ~ '^\d+\.?\d*$' then
    n := v::numeric;
    if n >= 100 then return round(n); else return round(n * 1000); end if;
  end if;

  return null;
end;
$$;

-- 3. Auto-fill trigger: set leg distances from sport + distance text
create or replace function auto_fill_race_legs()
returns trigger language plpgsql as $$
declare
  v_dist text;
begin
  -- Never overwrite legs that are already set
  if new.swim_m is not null or new.bike_m is not null or new.run_m is not null then
    return new;
  end if;

  v_dist := lower(coalesce(new.distance, ''));

  case
    when new.sport::text = 'triathlon' then
      if v_dist ~ 'super.?sprint' then
        new.swim_m := 400; new.bike_m := 10000; new.run_m := 2500;
      elsif v_dist ~ 'sprint' then
        new.swim_m := 750; new.bike_m := 20000; new.run_m := 5000;
      elsif v_dist ~ 'olympic|standard|5150' then
        new.swim_m := 1500; new.bike_m := 40000; new.run_m := 10000;
      elsif v_dist ~ '70\.3|middle|half' then
        new.swim_m := 1900; new.bike_m := 90000; new.run_m := 21100;
      elsif v_dist ~ 'full|140\.6|ironman' then
        new.swim_m := 3800; new.bike_m := 180000; new.run_m := 42200;
      end if;

    when new.sport::text = 'duathlon' then
      if v_dist ~ 'sprint' then
        new.run_m := 7500; new.bike_m := 20000;
      elsif v_dist ~ 'standard|olympic' then
        new.run_m := 15000; new.bike_m := 40000;
      end if;

    when new.sport::text = 'aquathlon' then
      if v_dist ~ 'sprint' then
        new.swim_m := 400; new.run_m := 2500;
      elsif v_dist ~ 'standard|olympic' then
        new.swim_m := 1000; new.run_m := 5000;
      end if;

    when new.sport::text in ('run', 'trail-running') then
      new.run_m := parse_distance_m(new.distance);

    when new.sport::text in ('cycling', 'gravel-cycling', 'mountain-biking') then
      new.bike_m := parse_distance_m(new.distance);

    when new.sport::text = 'open-water-swimming' then
      new.swim_m := parse_distance_m(new.distance);

    else null;
  end case;

  return new;
end;
$$;

create trigger trg_auto_fill_race_legs
  before insert or update on races
  for each row execute function auto_fill_race_legs();

-- 4. Backfill existing races
update races set updated_at = now();

-- 5. Readiness score RPC
-- Returns JSON: { has_target, race_name, race_date, needs_distances,
--   overall, weeks_left, verdict, verdict_text, disciplines: { swim, bike, run } }
-- Each discipline: { score, longest_m, leg_m, weekly_vol_m }
create or replace function get_readiness(p_today date)
returns json language plpgsql stable security invoker set search_path = public
as $$
declare
  v_race    record;
  v_wl      int;        -- weeks left
  v_6w      date;       -- six weeks ago
  v_4w      date;       -- four weeks ago
  v_names   text[]   := '{}';
  v_scores  int[]    := '{}';
  v_details jsonb[]  := '{}';
  v_leg     int;
  v_sp      text[];     -- sport filter
  v_cap     int;
  v_vk      numeric;    -- volume multiplier k
  v_vc      int;        -- volume cap
  v_long    numeric;
  v_tot4    numeric;
  v_con     int;
  v_ls      numeric;
  v_vs      numeric;
  v_cs      numeric;
  v_ds      int;
  v_overall int;
  v_mn      int;
  v_sm      int;
  v_wi      int;        -- weakest index
  v_verd    text;
  v_vtxt    text;
  v_tgt     int;
  v_dobj    jsonb;
begin
  select r.* into v_race
  from user_races ur join races r on r.id = ur.race_id
  where ur.user_id = auth.uid() and ur.status = 'target'
  limit 1;

  if not found then
    return '{"has_target":false}'::json;
  end if;

  if v_race.swim_m is null and v_race.bike_m is null and v_race.run_m is null then
    return json_build_object(
      'has_target', true, 'race_name', v_race.name,
      'race_date', v_race.date, 'needs_distances', true);
  end if;

  v_wl := case when v_race.date is not null
    then greatest(0, (v_race.date::date - p_today) / 7) else null end;
  v_6w := p_today - 42;
  v_4w := p_today - 28;

  for i in 1..3 loop
    case i
      when 1 then v_leg:=v_race.swim_m; v_sp:='{swim}';
                   v_cap:=3000;  v_vk:=3;   v_vc:=8000;
      when 2 then v_leg:=v_race.bike_m; v_sp:='{cycling,gravel-cycling,mountain-biking}';
                   v_cap:=150000; v_vk:=2.5; v_vc:=250000;
      when 3 then v_leg:=v_race.run_m; v_sp:='{run,trail-running}';
                   v_cap:=30000; v_vk:=3;   v_vc:=50000;
    end case;

    if v_leg is null then continue; end if;

    -- Longest session in last 6 weeks
    select coalesce(max(a.distance_m), 0) into v_long
    from activities a
    where a.user_id = auth.uid()
      and a.sport = any(v_sp)
      and a.date::date >= v_6w and a.date::date <= p_today
      and a.distance_m is not null;

    -- Total distance in last 4 weeks (divide by 4 for weekly avg)
    select coalesce(sum(a.distance_m), 0) into v_tot4
    from activities a
    where a.user_id = auth.uid()
      and a.sport = any(v_sp)
      and a.date::date >= v_4w and a.date::date <= p_today
      and a.distance_m is not null;

    -- Weeks (of last 6) with ≥2 sessions
    select count(*) into v_con from (
      select 1 from activities a
      where a.user_id = auth.uid()
        and a.sport = any(v_sp)
        and a.date::date >= v_6w and a.date::date <= p_today
      group by date_trunc('week', a.date::date)
      having count(*) >= 2
    ) w;

    -- Sub-scores clamped 0–1
    v_ls := least(1.0, v_long / greatest(1, least(v_leg, v_cap))::numeric);
    v_vs := least(1.0, (v_tot4 / 4.0) / greatest(1, least(v_vk * v_leg, v_vc))::numeric);
    v_cs := least(1.0, v_con / 6.0);

    v_ds := round(100 * (0.40 * v_ls + 0.35 * v_vs + 0.25 * v_cs));

    v_names  := v_names  || (case i when 1 then 'swim' when 2 then 'bike' else 'run' end);
    v_scores := v_scores || v_ds;
    v_details := v_details || jsonb_build_object(
      'score', v_ds, 'longest_m', round(v_long)::int,
      'leg_m', v_leg, 'weekly_vol_m', round(v_tot4 / 4.0)::int);
  end loop;

  if array_length(v_scores, 1) is null then
    return json_build_object(
      'has_target', true, 'race_name', v_race.name,
      'race_date', v_race.date, 'needs_distances', true);
  end if;

  -- Overall = 0.5 × min + 0.5 × avg
  v_mn := v_scores[1]; v_sm := 0; v_wi := 1;
  for i in 1..array_length(v_scores, 1) loop
    v_sm := v_sm + v_scores[i];
    if v_scores[i] < v_mn then v_mn := v_scores[i]; v_wi := i; end if;
  end loop;

  v_overall := round(0.5 * v_mn + 0.5 * (v_sm::numeric / array_length(v_scores, 1)));

  -- Verdict: on-track line = max(0, 70 − 5 × weeks_left)
  if v_wl is not null then
    v_tgt := greatest(0, 70 - 5 * v_wl);
    if    v_overall >= v_tgt      then v_verd := 'good';
    elsif v_overall >= v_tgt - 15 then v_verd := 'warn';
    else                               v_verd := 'bad';
    end if;
  else
    if    v_overall >= 70 then v_verd := 'good';
    elsif v_overall >= 50 then v_verd := 'warn';
    else                       v_verd := 'bad';
    end if;
  end if;

  -- Verdict text: "Swim holds you back: longest 700 m of 750 m"
  v_vtxt := initcap(v_names[v_wi]) || ' holds you back: longest '
    || case when (v_details[v_wi]->>'longest_m')::int >= 1000
         then round((v_details[v_wi]->>'longest_m')::numeric / 1000, 1) || ' km'
         else (v_details[v_wi]->>'longest_m') || ' m' end
    || ' of '
    || case when (v_details[v_wi]->>'leg_m')::int >= 1000
         then round((v_details[v_wi]->>'leg_m')::numeric / 1000, 1) || ' km'
         else (v_details[v_wi]->>'leg_m') || ' m' end;

  -- Build disciplines object
  v_dobj := '{}'::jsonb;
  for i in 1..array_length(v_names, 1) loop
    v_dobj := v_dobj || jsonb_build_object(v_names[i], v_details[i]);
  end loop;

  return json_build_object(
    'has_target', true,
    'race_name', v_race.name,
    'race_date', v_race.date,
    'needs_distances', false,
    'overall', v_overall,
    'weeks_left', v_wl,
    'verdict', v_verd,
    'verdict_text', v_vtxt,
    'disciplines', v_dobj);
end;
$$;
