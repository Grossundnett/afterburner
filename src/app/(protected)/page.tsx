import { BlockersChart } from "@/components/blockers-chart";
import { ContributionGrid } from "@/components/contribution-grid";
import { RunningChart } from "@/components/running-chart";
import { SleepWake } from "@/components/sleep-wake";
import { WeekComparison } from "@/components/week-comparison";
import { WeightTrend } from "@/components/weight-trend";
import { addDays, formatDate, todayIn, weekStart } from "@/lib/dates";
import { createClient, getClaims } from "@/lib/supabase/server";

// Must match the contribution grid's 7x13 cell count (91 days) — a mismatch
// here means the grid's oldest column has no data to show even when the user
// logged something that day.
const WINDOW_DAYS = 91;

export default async function Panel() {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;

  if (!userId) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p className="text-[13px] text-text-muted">Not signed in.</p>
      </main>
    );
  }

  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();

  const today = todayIn(profile?.timezone ?? "UTC");
  const from = addDays(today, -(WINDOW_DAYS - 1));

  const [metricsRes, activitiesRes, daysRes] = await Promise.all([
    supabase
      .from("body_metrics")
      .select("date, weight_kg")
      .eq("user_id", userId)
      .not("weight_kg", "is", null)
      .gte("date", from)
      .lte("date", today)
      .order("date", { ascending: true }),
    supabase
      .from("activities")
      .select("date, duration_s, sport, distance_m, avg_pace_s_per_km")
      .eq("user_id", userId)
      .gte("date", from)
      .lte("date", today)
      .order("date", { ascending: true }),
    supabase
      .from("days")
      .select("date, wake_time, sleep_time, blocker_code")
      .eq("user_id", userId)
      .gte("date", from)
      .lte("date", today)
      .order("date", { ascending: true }),
  ]);

  const dbError = metricsRes.error || activitiesRes.error || daysRes.error;
  if (dbError) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="card max-w-md text-center" style={{ "--accent": "var(--bad)" } as React.CSSProperties}>
          <p className="card-title">Database unreachable</p>
          <p className="mt-3 text-[13px] text-text-muted">
            Supabase returned an error. The project may be paused — check the
            Supabase dashboard and restore it if needed.
          </p>
          <p className="mt-2 font-mono text-[11px] leading-relaxed text-text-muted/60">
            {dbError.message}
          </p>
        </div>
      </main>
    );
  }

  const metrics = metricsRes.data;
  const activities = activitiesRes.data;
  const days = daysRes.data;

  // Targeted race + readiness for the HUD card
  const { data: targetedUserRace } = await supabase
    .from("user_races")
    .select("race_id")
    .eq("user_id", userId)
    .eq("status", "target")
    .maybeSingle();

  const targetedRace = targetedUserRace
    ? (
        await supabase
          .from("races")
          .select("name, sport, distance, date")
          .eq("id", targetedUserRace.race_id)
          .single()
      ).data
    : null;

  const targetDaysAway =
    targetedRace?.date
      ? Math.ceil(
          (new Date(targetedRace.date).getTime() -
            new Date(today).getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : null;

  const { data: readinessRaw } = await supabase.rpc("get_readiness", {
    p_today: today,
  });
  const readiness = readinessRaw as {
    has_target: boolean;
    race_name?: string;
    race_date?: string;
    needs_distances?: boolean;
    overall?: number;
    weeks_left?: number | null;
    verdict?: string;
    verdict_text?: string;
    disciplines?: Record<
      string,
      { score: number; longest_m: number; leg_m: number; weekly_vol_m: number }
    >;
  } | null;

  const minutesByDate = new Map<string, number>();
  // Separate from minutesByDate: duration is optional on an activity (a gym
  // entry can be just a sport, no time typed), so "was something logged" and
  // "how many minutes" are different questions. The streak answers the first
  // one — it must not go to zero just because duration was left blank.
  const activeDates = new Set<string>();
  for (const a of activities ?? []) {
    activeDates.add(a.date);
    if (a.duration_s !== null) {
      const prev = minutesByDate.get(a.date) ?? 0;
      minutesByDate.set(a.date, prev + Math.round(a.duration_s / 60));
    }
  }

  // A `days` row exists whenever the log form was saved for that date, even
  // with every field blank — the closest signal this schema has to "visited
  // and logged" vs "nothing recorded at all" for the grid's honest-gaps split.
  const loggedDates = new Set((days ?? []).map((d) => d.date));
  const blockedDates = new Set(
    (days ?? []).flatMap((d) => (d.blocker_code ? [d.date] : [])),
  );

  const thisMonday = weekStart(today);
  const lastMonday = addDays(thisMonday, -7);
  const lastSunday = addDays(thisMonday, -1);

  const thisDays = (days ?? []).filter(
    (d) => d.date >= thisMonday && d.date <= today,
  );
  const lastDays = (days ?? []).filter(
    (d) => d.date >= lastMonday && d.date <= lastSunday,
  );
  const thisActivities = (activities ?? []).filter(
    (a) => a.date >= thisMonday && a.date <= today,
  );
  const lastActivities = (activities ?? []).filter(
    (a) => a.date >= lastMonday && a.date <= lastSunday,
  );

  const weightPoints = (metrics ?? []).flatMap((row) =>
    row.weight_kg === null ? [] : [{ date: row.date, value: row.weight_kg }],
  );

  // HUD: streak (computed from activeDates, newest-first date list)
  const sortedDatesDesc: string[] = [];
  for (let i = 0; i < WINDOW_DAYS; i++) sortedDatesDesc.push(addDays(today, -i));

  let curStreak = 0;
  for (const d of sortedDatesDesc) {
    if (activeDates.has(d)) curStreak++;
    else if (curStreak > 0) break;
  }
  let longStreak = 0;
  let run = 0;
  for (const d of [...sortedDatesDesc].reverse()) {
    if (activeDates.has(d)) { run++; if (run > longStreak) longStreak = run; }
    else run = 0;
  }

  // HUD: this week km (all sports with distance)
  const thisWeekKm =
    thisActivities
      .filter((a) => a.distance_m !== null)
      .reduce((s, a) => s + (a.distance_m ?? 0), 0) / 1000;
  const lastWeekKm =
    lastActivities
      .filter((a) => a.distance_m !== null)
      .reduce((s, a) => s + (a.distance_m ?? 0), 0) / 1000;
  const kmDiff = thisWeekKm - lastWeekKm;

  return (
    <main className="flex flex-1 justify-center px-5 py-7 md:px-7">
      <div className="flex w-full max-w-[920px] flex-col gap-5">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="glow-text text-[26px] font-[650] tracking-[-0.01em] text-text">
              Panel
            </h1>
            <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-text-muted">
              {formatDate(from, "row")} — {formatDate(today, "row")}
            </p>
          </div>
          <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-text-muted">
            Wake target 07:00
          </p>
        </div>

        {/* HUD strip: Target race (placeholder), Streak, This week */}
        <div className="grid grid-cols-1 gap-5 min-[640px]:grid-cols-[1.3fr_1fr_1fr]">
          <div className="card" style={{ "--accent": "var(--signal)" } as React.CSSProperties}>
            <p className="card-title">Target race</p>
            {targetedRace ? (
              <>
                <p className="glow-text mt-2 text-[15px] font-semibold text-text">
                  {targetedRace.name}
                </p>
                <p className="mt-1 text-[13px] text-text-muted">
                  {targetedRace.distance}
                  {targetedRace.date && (
                    <span>
                      {" "}· {formatDate(targetedRace.date, "row")}
                    </span>
                  )}
                </p>
                {targetDaysAway !== null && targetDaysAway >= 0 && (
                  <p className="glow-text mt-2 font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
                    {targetDaysAway}
                    <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> days away</span>
                  </p>
                )}

                {/* Readiness score */}
                {readiness?.has_target && !readiness.needs_distances && readiness.overall != null && (
                  <>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="font-mono text-[13px] text-text-muted">readiness</span>
                      <span
                        className="font-mono text-[18px] font-semibold"
                        style={{ color: `var(--${readiness.verdict ?? "warn"})` }}
                      >
                        {readiness.overall}/100
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div
                      className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full"
                      style={{ background: "var(--surface-2)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, readiness.overall)}%`,
                          background: `linear-gradient(90deg, color-mix(in srgb, var(--signal) 50%, transparent), var(--signal))`,
                          boxShadow: "0 0 8px color-mix(in srgb, var(--signal) 50%, transparent)",
                        }}
                      />
                    </div>

                    {/* Per-discipline breakdown */}
                    {readiness.disciplines && (
                      <p className="mt-2 font-mono text-[12px] tracking-wide">
                        {readiness.disciplines.swim != null && (
                          <span style={{ color: "var(--sport-swim, #4ECDC4)" }}>
                            SWIM {readiness.disciplines.swim.score}%
                          </span>
                        )}
                        {readiness.disciplines.swim != null && readiness.disciplines.bike != null && (
                          <span className="text-text-muted">{"  "}</span>
                        )}
                        {readiness.disciplines.bike != null && (
                          <span style={{ color: "var(--sport-cycling, #2DB1FF)" }}>
                            BIKE {readiness.disciplines.bike.score}%
                          </span>
                        )}
                        {(readiness.disciplines.swim != null || readiness.disciplines.bike != null) &&
                          readiness.disciplines.run != null && (
                          <span className="text-text-muted">{"  "}</span>
                        )}
                        {readiness.disciplines.run != null && (
                          <span style={{ color: "var(--sport-run, #A3E635)" }}>
                            RUN {readiness.disciplines.run.score}%
                          </span>
                        )}
                      </p>
                    )}

                    {/* Verdict */}
                    {readiness.verdict_text && (
                      <p className="mt-1 flex items-center gap-1.5 text-[13px] text-text-muted">
                        <span
                          aria-hidden="true"
                          className="inline-block h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: `var(--${readiness.verdict ?? "warn"})` }}
                        />
                        {readiness.verdict_text}
                      </p>
                    )}
                  </>
                )}

                {readiness?.has_target && readiness.needs_distances && (
                  <p className="mt-2 text-[13px] text-text-muted">
                    Set race distances to see readiness score.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2 text-[13px] text-text-muted">
                No race targeted yet.
              </p>
            )}
          </div>

          {/* Streak */}
          <div className="card">
            <p className="card-title">Streak</p>
            <p className="glow-text mt-2 font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
              {curStreak}
              <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> days</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-text-muted">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: curStreak > 0 ? "var(--good)" : "var(--warn)" }}
              />
              Longest {longStreak}
            </p>
          </div>

          {/* This week */}
          <div className="card" data-sport="run">
            <p className="card-title">This week</p>
            <p className="glow-text mt-2 font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
              {thisWeekKm.toFixed(1)}
              <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> km</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-text-muted">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: kmDiff >= 0 ? "var(--good)" : "var(--warn)" }}
              />
              {kmDiff >= 0 ? "+" : ""}{kmDiff.toFixed(1)} on last week
            </p>
          </div>
        </div>

        {/* 1. Activity grid — full width */}
        <ContributionGrid
          today={today}
          minutesByDate={minutesByDate}
          activeDates={activeDates}
          loggedDates={loggedDates}
          blockedDates={blockedDates}
        />

        {/* 2. What stops you + Running, side by side */}
        <div className="grid grid-cols-1 gap-5 min-[900px]:grid-cols-2">
          <BlockersChart days={days ?? []} />
          <RunningChart activities={activities ?? []} today={today} />
        </div>

        {/* 3. Weight trend — full width */}
        <WeightTrend points={weightPoints} today={today} />

        {/* 4. This week vs last + Sleep & wake, side by side */}
        <div className="grid grid-cols-1 gap-5 min-[900px]:grid-cols-2">
          <WeekComparison
            thisDays={thisDays}
            lastDays={lastDays}
            thisActivities={thisActivities}
            lastActivities={lastActivities}
          />
          <SleepWake days={days ?? []} today={today} />
        </div>
      </div>
    </main>
  );
}
