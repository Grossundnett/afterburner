-- get_panel: single RPC that returns every number and data series the Panel
-- page needs. Helpers are split out so each is debuggable on its own.
-- Security invoker: RLS applies through the caller's session.

--------------------------------------------------------------------------------
-- 1. panel_streaks(p_today, p_window)
--    Returns current_streak, longest_streak from activities.
--------------------------------------------------------------------------------
create or replace function panel_streaks(p_today date, p_window int default 91)
returns jsonb language sql stable security invoker set search_path = public
as $$
  with dates as (
    select p_today - generate_series(0, p_window - 1) as d
  ),
  active as (
    select distinct date::date as d
    from activities
    where user_id = auth.uid()
      and date::date >= p_today - (p_window - 1)
      and date::date <= p_today
  ),
  tagged as (
    select d.d,
           case when a.d is not null then 1 else 0 end as is_active
    from dates d
    left join active a on a.d = d.d
    order by d.d desc
  ),
  -- current streak: consecutive active days from today backwards
  cur as (
    select count(*) as streak from (
      select d, is_active,
             sum(case when is_active = 0 then 1 else 0 end)
               over (order by d desc rows unbounded preceding) as grp
      from tagged
    ) x where grp = 0 and is_active = 1
  ),
  -- longest streak: scan oldest to newest
  runs as (
    select d, is_active,
           sum(case when is_active = 0 then 1 else 0 end)
             over (order by d asc rows unbounded preceding) as grp
    from tagged
  ),
  longest as (
    select coalesce(max(cnt), 0) as streak from (
      select grp, count(*) as cnt from runs where is_active = 1 group by grp
    ) g
  )
  select jsonb_build_object(
    'current_streak', (select streak from cur),
    'longest_streak', (select streak from longest)
  );
$$;

--------------------------------------------------------------------------------
-- 2. panel_week_comparison(p_today)
--    This week vs last: sessions, km_run, avg_wake, avg_sleep_duration.
--------------------------------------------------------------------------------
create or replace function panel_week_comparison(p_today date)
returns jsonb language plpgsql stable security invoker set search_path = public
as $$
declare
  v_dow       int;
  v_this_mon  date;
  v_last_mon  date;
  v_last_sun  date;
  v_tz        text;
  v_this      jsonb;
  v_last      jsonb;
begin
  -- Monday of this ISO week
  v_dow := extract(isodow from p_today)::int;  -- 1=Mon..7=Sun
  v_this_mon := p_today - (v_dow - 1);
  v_last_mon := v_this_mon - 7;
  v_last_sun := v_this_mon - 1;

  -- Get user timezone for sleep duration calc
  select coalesce(p.timezone, 'Asia/Kolkata') into v_tz
  from profiles p where p.id = auth.uid();

  -- Helper: compute stats for a date range
  -- This week
  with acts as (
    select distinct date::date as d from activities
    where user_id = auth.uid() and date::date >= v_this_mon and date::date <= p_today
  ),
  km as (
    select coalesce(sum(distance_m), 0) / 1000.0 as km_run
    from activities
    where user_id = auth.uid() and sport = 'run'
      and distance_m is not null
      and date::date >= v_this_mon and date::date <= p_today
  ),
  km_all as (
    select coalesce(sum(distance_m), 0) / 1000.0 as total_km
    from activities
    where user_id = auth.uid()
      and distance_m is not null
      and date::date >= v_this_mon and date::date <= p_today
  ),
  wake as (
    select avg(extract(epoch from wake_time) / 3600.0) as avg_wake_h
    from days
    where user_id = auth.uid() and wake_time is not null
      and date >= v_this_mon and date <= p_today
  ),
  slp as (
    select avg(
      case
        when extract(hour from wake_time) + extract(minute from wake_time)/60.0
             + 24
             - (case when extract(hour from sleep_time) < 12
                     then extract(hour from sleep_time) + extract(minute from sleep_time)/60.0 + 24
                     else extract(hour from sleep_time) + extract(minute from sleep_time)/60.0
                end)
           between 0 and 16
        then extract(hour from wake_time) + extract(minute from wake_time)/60.0
             + 24
             - (case when extract(hour from sleep_time) < 12
                     then extract(hour from sleep_time) + extract(minute from sleep_time)/60.0 + 24
                     else extract(hour from sleep_time) + extract(minute from sleep_time)/60.0
                end)
        else null
      end
    ) as avg_dur_h
    from days
    where user_id = auth.uid()
      and wake_time is not null and sleep_time is not null
      and date >= v_this_mon and date <= p_today
  )
  select jsonb_build_object(
    'sessions', (select count(*) from acts),
    'km_run', round((select km_run from km)::numeric, 1),
    'total_km', round((select total_km from km_all)::numeric, 1),
    'avg_wake_h', round((select avg_wake_h from wake)::numeric, 2),
    'avg_sleep_duration_h', round((select avg_dur_h from slp)::numeric, 2)
  ) into v_this;

  -- Last week
  with acts as (
    select distinct date::date as d from activities
    where user_id = auth.uid() and date::date >= v_last_mon and date::date <= v_last_sun
  ),
  km as (
    select coalesce(sum(distance_m), 0) / 1000.0 as km_run
    from activities
    where user_id = auth.uid() and sport = 'run'
      and distance_m is not null
      and date::date >= v_last_mon and date::date <= v_last_sun
  ),
  km_all as (
    select coalesce(sum(distance_m), 0) / 1000.0 as total_km
    from activities
    where user_id = auth.uid()
      and distance_m is not null
      and date::date >= v_last_mon and date::date <= v_last_sun
  ),
  wake as (
    select avg(extract(epoch from wake_time) / 3600.0) as avg_wake_h
    from days
    where user_id = auth.uid() and wake_time is not null
      and date >= v_last_mon and date <= v_last_sun
  ),
  slp as (
    select avg(
      case
        when extract(hour from wake_time) + extract(minute from wake_time)/60.0
             + 24
             - (case when extract(hour from sleep_time) < 12
                     then extract(hour from sleep_time) + extract(minute from sleep_time)/60.0 + 24
                     else extract(hour from sleep_time) + extract(minute from sleep_time)/60.0
                end)
           between 0 and 16
        then extract(hour from wake_time) + extract(minute from wake_time)/60.0
             + 24
             - (case when extract(hour from sleep_time) < 12
                     then extract(hour from sleep_time) + extract(minute from sleep_time)/60.0 + 24
                     else extract(hour from sleep_time) + extract(minute from sleep_time)/60.0
                end)
        else null
      end
    ) as avg_dur_h
    from days
    where user_id = auth.uid()
      and wake_time is not null and sleep_time is not null
      and date >= v_last_mon and date <= v_last_sun
  )
  select jsonb_build_object(
    'sessions', (select count(*) from acts),
    'km_run', round((select km_run from km)::numeric, 1),
    'total_km', round((select total_km from km_all)::numeric, 1),
    'avg_wake_h', round((select avg_wake_h from wake)::numeric, 2),
    'avg_sleep_duration_h', round((select avg_dur_h from slp)::numeric, 2)
  ) into v_last;

  return jsonb_build_object('this_week', v_this, 'last_week', v_last);
end;
$$;

--------------------------------------------------------------------------------
-- 3. panel_weight(p_today, p_window)
--    Weight series + 7-day moving average + goal projection inputs.
--------------------------------------------------------------------------------
create or replace function panel_weight(p_today date, p_window int default 91)
returns jsonb language plpgsql stable security invoker set search_path = public
as $$
declare
  v_points  jsonb;
  v_ma      jsonb;
  v_latest  numeric;
  v_earliest numeric;
  v_latest_date date;
  v_earliest_date date;
  v_change  numeric;
  v_goal    numeric := 60;
  v_min_trend_days int := 14;
  v_rate    numeric;
  v_trend_start date;
  v_trend_first_val numeric;
  v_trend_span int;
  v_distance_to_goal numeric;
  v_at_goal boolean;
  v_moving_toward boolean;
  v_days_to_goal numeric;
  v_projected_date date;
  v_enough_trend boolean;
  v_low     numeric;
  v_high    numeric;
begin
  -- Raw weight points
  select jsonb_agg(jsonb_build_object('date', bm.date, 'value', bm.weight_kg) order by bm.date)
  into v_points
  from body_metrics bm
  where bm.user_id = auth.uid()
    and bm.weight_kg is not null
    and bm.date >= p_today - (p_window - 1)
    and bm.date <= p_today;

  if v_points is null or jsonb_array_length(v_points) = 0 then
    return jsonb_build_object('has_data', false);
  end if;

  -- Latest and earliest
  v_latest := (v_points->-1->>'value')::numeric;
  v_earliest := (v_points->0->>'value')::numeric;
  v_latest_date := (v_points->-1->>'date')::date;
  v_earliest_date := (v_points->0->>'date')::date;
  v_change := v_latest - v_earliest;

  -- Min/max
  select min(weight_kg), max(weight_kg) into v_low, v_high
  from body_metrics
  where user_id = auth.uid()
    and weight_kg is not null
    and date >= p_today - (p_window - 1)
    and date <= p_today;

  -- 7-day moving average
  with pts as (
    select date, weight_kg as value
    from body_metrics
    where user_id = auth.uid()
      and weight_kg is not null
      and date >= p_today - (p_window - 1)
      and date <= p_today
    order by date
  ),
  ma as (
    select p.date,
           round(avg(p2.value)::numeric, 2) as value
    from pts p
    join pts p2 on p2.date between p.date - 6 and p.date
    group by p.date
    order by p.date
  )
  select jsonb_agg(jsonb_build_object('date', ma.date, 'value', ma.value) order by ma.date)
  into v_ma from ma;

  -- Trend rate from MA over trailing MIN_TREND_DAYS
  v_trend_start := v_latest_date - (v_min_trend_days - 1);
  select (ma_row->>'value')::numeric into v_trend_first_val
  from jsonb_array_elements(v_ma) as ma_row
  where (ma_row->>'date')::date >= v_trend_start
  order by (ma_row->>'date')::date asc
  limit 1;

  if v_trend_first_val is not null then
    v_trend_span := v_latest_date - (
      select (ma_row->>'date')::date
      from jsonb_array_elements(v_ma) as ma_row
      where (ma_row->>'date')::date >= v_trend_start
      order by (ma_row->>'date')::date asc
      limit 1
    );
  else
    v_trend_span := 0;
  end if;

  v_enough_trend := v_trend_span >= v_min_trend_days;

  if v_trend_span > 0 and v_trend_first_val is not null then
    v_rate := (v_latest - v_trend_first_val) / v_trend_span;
  else
    v_rate := 0;
  end if;

  v_distance_to_goal := v_goal - v_latest;
  v_at_goal := abs(v_distance_to_goal) < 0.2;
  v_moving_toward := v_distance_to_goal = 0
                     or sign(v_rate) = sign(v_distance_to_goal);

  if not v_at_goal and v_moving_toward and v_rate <> 0 then
    v_days_to_goal := v_distance_to_goal / v_rate;
  else
    v_days_to_goal := null;
  end if;

  if v_days_to_goal is not null and v_days_to_goal > 0 and v_days_to_goal <= 180 then
    v_projected_date := v_latest_date + round(v_days_to_goal)::int;
  else
    v_projected_date := null;
  end if;

  return jsonb_build_object(
    'has_data', true,
    'points', v_points,
    'moving_average', coalesce(v_ma, '[]'::jsonb),
    'latest', v_latest,
    'latest_date', v_latest_date,
    'earliest', v_earliest,
    'earliest_date', v_earliest_date,
    'change', round(v_change, 1),
    'low', v_low,
    'high', v_high,
    'goal_kg', v_goal,
    'rate_per_day', round(v_rate, 4),
    'enough_trend_data', v_enough_trend,
    'at_goal', v_at_goal,
    'moving_toward', v_moving_toward,
    'days_to_goal', case when v_days_to_goal is not null then round(v_days_to_goal) else null end,
    'projected_date', v_projected_date
  );
end;
$$;

--------------------------------------------------------------------------------
-- 4. panel_sleep(p_today, p_window)
--    Per-night sleep/wake/duration + averages. Handles after-midnight bedtimes.
--------------------------------------------------------------------------------
create or replace function panel_sleep(p_today date, p_window int default 91)
returns jsonb language plpgsql stable security invoker set search_path = public
as $$
declare
  v_nights  jsonb;
  v_avg_dur numeric;
  v_avg_wake numeric;
  v_target_dur numeric := 7;
begin
  with raw as (
    select d.date,
           extract(hour from d.wake_time) + extract(minute from d.wake_time)/60.0 as wake_h,
           case when extract(hour from d.sleep_time) < 12
                then extract(hour from d.sleep_time) + extract(minute from d.sleep_time)/60.0 + 24
                else extract(hour from d.sleep_time) + extract(minute from d.sleep_time)/60.0
           end as sleep_h
    from days d
    where d.user_id = auth.uid()
      and d.wake_time is not null
      and d.sleep_time is not null
      and d.date >= p_today - (p_window - 1)
      and d.date <= p_today
  ),
  nights as (
    select date,
           sleep_h,
           wake_h + 24 as wake_h_shifted,
           (wake_h + 24) - sleep_h as duration_h
    from raw
    where (wake_h + 24) - sleep_h between 0 and 16
  )
  select
    jsonb_agg(
      jsonb_build_object(
        'date', n.date,
        'sleep_h', round(n.sleep_h::numeric, 2),
        'wake_h', round((n.wake_h_shifted - 24)::numeric, 2),
        'duration_h', round(n.duration_h::numeric, 2)
      ) order by n.date
    ),
    round(avg(n.duration_h)::numeric, 2),
    round(avg(n.wake_h_shifted - 24)::numeric, 2)
  into v_nights, v_avg_dur, v_avg_wake
  from nights n;

  if v_nights is null then
    return jsonb_build_object('has_data', false);
  end if;

  return jsonb_build_object(
    'has_data', true,
    'nights', v_nights,
    'avg_duration_h', v_avg_dur,
    'avg_wake_h', v_avg_wake,
    'target_duration_h', v_target_dur
  );
end;
$$;

--------------------------------------------------------------------------------
-- 5. panel_blockers(p_today, p_window)
--    Counts per blocker code.
--------------------------------------------------------------------------------
create or replace function panel_blockers(p_today date, p_window int default 91)
returns jsonb language sql stable security invoker set search_path = public
as $$
  with counts as (
    select blocker_code, count(*) as cnt
    from days
    where user_id = auth.uid()
      and blocker_code is not null
      and date >= p_today - (p_window - 1)
      and date <= p_today
    group by blocker_code
    order by cnt desc
  ),
  total as (
    select coalesce(sum(cnt), 0) as blocked_days from counts
  )
  select case when (select blocked_days from total) = 0
    then jsonb_build_object('has_data', false)
    else jsonb_build_object(
      'has_data', true,
      'blocked_days', (select blocked_days from total),
      'counts', (select jsonb_agg(jsonb_build_object('code', blocker_code, 'count', cnt) order by cnt desc) from counts)
    )
  end;
$$;

--------------------------------------------------------------------------------
-- 6. panel_running(p_today, p_window)
--    Pace series, distance bars, best 5K, HM goal bar, 4-week baseline.
--------------------------------------------------------------------------------
create or replace function panel_running(p_today date, p_window int default 91)
returns jsonb language plpgsql stable security invoker set search_path = public
as $$
declare
  v_pace_points  jsonb;
  v_dist_points  jsonb;
  v_best5k       jsonb;
  v_best_hm      jsonb;
  v_first_hm     jsonb;
  v_hm_goal_s    int := 5400; -- 1:30:00
  v_recent_avg   numeric;
  v_prior_avg    numeric;
  v_baseline_days int := 28;
begin
  -- Pace points
  select jsonb_agg(jsonb_build_object('date', a.date, 'value', a.avg_pace_s_per_km) order by a.date)
  into v_pace_points
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.avg_pace_s_per_km is not null
    and a.date >= p_today - (p_window - 1) and a.date <= p_today;

  -- Distance points
  select jsonb_agg(jsonb_build_object('date', a.date, 'value', round(a.distance_m / 1000.0, 1)) order by a.date)
  into v_dist_points
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.distance_m is not null
    and a.date >= p_today - (p_window - 1) and a.date <= p_today;

  if v_pace_points is null and v_dist_points is null then
    return jsonb_build_object('has_data', false);
  end if;

  -- Best 5K: run ≥5000m with lowest pace
  select jsonb_build_object(
    'pace', a.avg_pace_s_per_km,
    'date', a.date,
    'distance_m', a.distance_m
  ) into v_best5k
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.distance_m >= 5000
    and a.avg_pace_s_per_km is not null
    and a.date >= p_today - (p_window - 1) and a.date <= p_today
  order by a.avg_pace_s_per_km asc
  limit 1;

  -- Best HM: run ≥21000m with shortest duration
  select jsonb_build_object(
    'duration_s', a.duration_s,
    'date', a.date,
    'distance_m', a.distance_m
  ) into v_best_hm
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.distance_m >= 21000
    and a.duration_s is not null
    and a.date >= p_today - (p_window - 1) and a.date <= p_today
  order by a.duration_s asc
  limit 1;

  -- First HM (oldest by date, for the floor)
  select jsonb_build_object(
    'duration_s', a.duration_s,
    'date', a.date
  ) into v_first_hm
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.distance_m >= 21000
    and a.duration_s is not null
    and a.date >= p_today - (p_window - 1) and a.date <= p_today
  order by a.date asc
  limit 1;

  -- 4-week baseline comparison (recent vs prior)
  select avg(a.avg_pace_s_per_km) into v_recent_avg
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.avg_pace_s_per_km is not null
    and a.date >= p_today - (v_baseline_days - 1) and a.date <= p_today;

  select avg(a.avg_pace_s_per_km) into v_prior_avg
  from activities a
  where a.user_id = auth.uid() and a.sport = 'run'
    and a.avg_pace_s_per_km is not null
    and a.date >= p_today - (v_baseline_days * 2 - 1)
    and a.date < p_today - (v_baseline_days - 1);

  return jsonb_build_object(
    'has_data', true,
    'pace_points', coalesce(v_pace_points, '[]'::jsonb),
    'dist_points', coalesce(v_dist_points, '[]'::jsonb),
    'best_5k', v_best5k,
    'best_hm', v_best_hm,
    'first_hm', v_first_hm,
    'hm_goal_s', v_hm_goal_s,
    'recent_avg_pace', round(v_recent_avg::numeric, 1),
    'prior_avg_pace', round(v_prior_avg::numeric, 1)
  );
end;
$$;

--------------------------------------------------------------------------------
-- 7. panel_grid(p_today, p_window)
--    One row per day: state (not_logged/rest/blocked/trained) + minutes.
--------------------------------------------------------------------------------
create or replace function panel_grid(p_today date, p_window int default 91)
returns jsonb language sql stable security invoker set search_path = public
as $$
  with cal as (
    select (p_today - generate_series(0, p_window - 1))::date as d
  ),
  day_minutes as (
    select a.date::date as d, sum(a.duration_s) / 60 as minutes
    from activities a
    where a.user_id = auth.uid()
      and a.date::date >= p_today - (p_window - 1)
      and a.date::date <= p_today
      and a.duration_s is not null
    group by a.date::date
  ),
  day_active as (
    select distinct a.date::date as d
    from activities a
    where a.user_id = auth.uid()
      and a.date::date >= p_today - (p_window - 1)
      and a.date::date <= p_today
  ),
  day_rows as (
    select d.date as d, d.blocker_code
    from days d
    where d.user_id = auth.uid()
      and d.date >= p_today - (p_window - 1)
      and d.date <= p_today
  ),
  combined as (
    select
      c.d as date,
      coalesce(dm.minutes, 0) as minutes,
      case
        when da.d is not null then 'trained'
        when dr.blocker_code is not null then 'blocked'
        when dr.d is not null then 'rest'
        else 'not_logged'
      end as state
    from cal c
    left join day_minutes dm on dm.d = c.d
    left join day_active da on da.d = c.d
    left join day_rows dr on dr.d = c.d
  )
  select jsonb_agg(
    jsonb_build_object('date', combined.date, 'state', combined.state, 'minutes', combined.minutes)
    order by combined.date
  )
  from combined;
$$;

--------------------------------------------------------------------------------
-- 8. get_panel(p_today) — the main RPC
--    Assembles all helpers + target race + readiness into one response.
--------------------------------------------------------------------------------
create or replace function get_panel(p_today date)
returns jsonb language plpgsql stable security invoker set search_path = public
as $$
declare
  v_result jsonb;
  v_race   jsonb;
  v_race_row record;
  v_days_away int;
  v_readiness json;
begin
  -- Target race
  select r.name, r.sport, r.distance, r.date
  into v_race_row
  from user_races ur
  join races r on r.id = ur.race_id
  where ur.user_id = auth.uid() and ur.status = 'target'
  limit 1;

  if found then
    v_days_away := case when v_race_row.date is not null
      then greatest(0, v_race_row.date::date - p_today) else null end;
    v_race := jsonb_build_object(
      'has_target', true,
      'name', v_race_row.name,
      'sport', v_race_row.sport,
      'distance', v_race_row.distance,
      'date', v_race_row.date,
      'days_away', v_days_away
    );
  else
    v_race := '{"has_target":false}'::jsonb;
  end if;

  -- Readiness (reuse existing function, schema-qualified)
  v_readiness := public.get_readiness(p_today);

  v_result := jsonb_build_object(
    'streaks', panel_streaks(p_today),
    'week_comparison', panel_week_comparison(p_today),
    'weight', panel_weight(p_today),
    'sleep', panel_sleep(p_today),
    'blockers', panel_blockers(p_today),
    'running', panel_running(p_today),
    'grid', panel_grid(p_today),
    'target_race', v_race,
    'readiness', v_readiness::jsonb
  );

  return v_result;
end;
$$;
