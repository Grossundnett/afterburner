-- Add goal weight range to profiles.
-- Flash's target is 64–66 kg; replaces the hard-coded 60 kg in panel_weight.

alter table profiles
  add column goal_weight_min_kg numeric(5,2),
  add column goal_weight_max_kg numeric(5,2);

-- Backfill Flash's range (run in SQL Editor with literal id).
-- Handled in RUN_IN_THE_MORNING.md.

--------------------------------------------------------------------------------
-- Recreate panel_weight to read goal from profiles instead of hardcoding 60.
-- The midpoint of the range drives projection; both bounds are returned so the
-- chart can draw a goal band.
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
  v_goal_min numeric;
  v_goal_max numeric;
  v_goal    numeric;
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
  -- Read goal from profiles
  select p.goal_weight_min_kg, p.goal_weight_max_kg
  into v_goal_min, v_goal_max
  from profiles p
  where p.id = auth.uid();

  -- Midpoint for projection; fall back to 60 if not set
  if v_goal_min is not null and v_goal_max is not null then
    v_goal := (v_goal_min + v_goal_max) / 2.0;
  elsif v_goal_min is not null then
    v_goal := v_goal_min;
  elsif v_goal_max is not null then
    v_goal := v_goal_max;
  else
    v_goal := 60;
  end if;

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

  -- "At goal" if within the range (or within 0.2 of the midpoint if no range)
  if v_goal_min is not null and v_goal_max is not null then
    v_at_goal := v_latest >= v_goal_min and v_latest <= v_goal_max;
    -- Distance to nearest bound
    if v_latest < v_goal_min then
      v_distance_to_goal := v_goal_min - v_latest;
    elsif v_latest > v_goal_max then
      v_distance_to_goal := v_goal_max - v_latest;
    else
      v_distance_to_goal := 0;
    end if;
  else
    v_distance_to_goal := v_goal - v_latest;
    v_at_goal := abs(v_distance_to_goal) < 0.2;
  end if;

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
    'goal_min_kg', v_goal_min,
    'goal_max_kg', v_goal_max,
    'rate_per_day', round(v_rate, 4),
    'enough_trend_data', v_enough_trend,
    'at_goal', v_at_goal,
    'moving_toward', v_moving_toward,
    'days_to_goal', case when v_days_to_goal is not null then round(v_days_to_goal) else null end,
    'projected_date', v_projected_date
  );
end;
$$;
