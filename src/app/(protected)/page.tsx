import { BlockersChart } from "@/components/blockers-chart";
import { ContributionGrid } from "@/components/contribution-grid";
import { RunningChart } from "@/components/running-chart";
import { SleepWake } from "@/components/sleep-wake";
import { WeekComparison } from "@/components/week-comparison";
import { WeightTrend } from "@/components/weight-trend";
import { addDays, formatDate, todayIn } from "@/lib/dates";
import { createClient, getClaims } from "@/lib/supabase/server";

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

  // Single RPC replaces all per-table queries + readiness.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: panelRaw, error: dbError } = await (supabase.rpc as any)(
    "get_panel",
    { p_today: today },
  );

  if (dbError || !panelRaw) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="card max-w-md text-center" style={{ "--accent": "var(--bad)" } as React.CSSProperties}>
          <p className="card-title">Database unreachable</p>
          <p className="mt-3 text-[13px] text-text-muted">
            Supabase returned an error. The project may be paused — check the
            Supabase dashboard and restore it if needed.
          </p>
          <p className="mt-2 font-mono text-[11px] leading-relaxed text-text-muted/60">
            {dbError?.message ?? "No data returned"}
          </p>
        </div>
      </main>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const panel = panelRaw as any;

  const from = addDays(today, -90);

  // Derive ContributionGrid props from the grid array.
  const minutesByDate = new Map<string, number>();
  const activeDates = new Set<string>();
  const loggedDates = new Set<string>();
  const blockedDates = new Set<string>();
  for (const g of panel.grid) {
    if (g.state === "trained") activeDates.add(g.date);
    if (g.state !== "not_logged") loggedDates.add(g.date);
    if (g.state === "blocked") blockedDates.add(g.date);
    if (g.minutes > 0) minutesByDate.set(g.date, g.minutes);
  }

  // Reconstruct blocker days for BlockersChart (component counts from raw rows).
  const blockerDays = (panel.blockers.counts ?? []).flatMap(
    (c: { code: string; count: number }) =>
      Array.from({ length: c.count }, () => ({ blocker_code: c.code })),
  );

  const weightPoints = (panel.weight.points ?? []).map(
    (p: { date: string; value: number }) => ({ date: p.date, value: p.value }),
  );

  const { streaks, week_comparison, target_race, readiness } = panel;

  const curStreak: number = streaks.current_streak;
  const longStreak: number = streaks.longest_streak;

  const thisWeekKm: number = week_comparison.this_week.total_km;
  const lastWeekKm: number = week_comparison.last_week.total_km;
  const kmDiff = thisWeekKm - lastWeekKm;

  const targetedRace = target_race.has_target ? target_race : null;
  const targetDaysAway =
    targetedRace?.date
      ? Math.ceil(
          (new Date(targetedRace.date).getTime() -
            new Date(today).getTime()) /
            (1000 * 60 * 60 * 24),
        )
      : null;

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
          <BlockersChart days={blockerDays} />
          <RunningChart data={panel.running} today={today} />
        </div>

        {/* 3. Weight trend — full width */}
        <WeightTrend
          points={weightPoints}
          today={today}
          goal={{
            goal_kg: panel.weight.goal_kg ?? 60,
            goal_min_kg: panel.weight.goal_min_kg ?? null,
            goal_max_kg: panel.weight.goal_max_kg ?? null,
          }}
        />

        {/* 4. This week vs last + Sleep & wake, side by side */}
        <div className="grid grid-cols-1 gap-5 min-[900px]:grid-cols-2">
          <WeekComparison
            thisWeek={week_comparison.this_week}
            lastWeek={week_comparison.last_week}
          />
          <SleepWake nights={panel.sleep.nights ?? []} today={today} />
        </div>
      </div>
    </main>
  );
}
