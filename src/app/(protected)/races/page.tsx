import { createClient, getClaims } from "@/lib/supabase/server";
import { formatDate, todayIn } from "@/lib/dates";
import type { Database } from "@/lib/database.types";
import { RaceFilters } from "./race-filters";
import { RaceActions } from "./race-actions";
import { RaceLegsForm } from "./race-legs-form";

export default async function RacesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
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

  // Filters
  const sportFilter = typeof params.sport === "string" ? params.sport : null;
  const regionFilter = typeof params.region === "string" ? params.region : null;
  const showUnverified = params.unverified === "1";

  // Fetch races
  let query = supabase
    .from("races")
    .select("*, race_sources(*)")
    .eq("gone", false)
    .order("date", { ascending: true, nullsFirst: false });

  if (!showUnverified) {
    query = query.eq("verified", true);
  }
  if (sportFilter) {
    query = query.eq("sport", sportFilter as Database["public"]["Enums"]["race_sport"]);
  }
  if (regionFilter) {
    query = query.eq("state", regionFilter);
  }

  const { data: races, error } = await query;

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div
          className="card max-w-md text-center"
          style={{ "--accent": "var(--bad)" } as React.CSSProperties}
        >
          <p className="card-title">Could not load events</p>
          <p className="mt-3 text-[13px] text-text-muted">{error.message}</p>
        </div>
      </main>
    );
  }

  // Fetch user's race selections
  const { data: userRaces } = await supabase
    .from("user_races")
    .select("race_id, status")
    .eq("user_id", userId);

  const userRaceMap = new Map(
    (userRaces ?? []).map((ur) => [ur.race_id, ur.status]),
  );

  // Separate targeted race
  const targetedRaceId = [...userRaceMap.entries()].find(
    ([, status]) => status === "target",
  )?.[0];

  // Find latest source update for the "last updated" indicator
  const allSources = (races ?? []).flatMap(
    (r) => (r.race_sources as { last_seen: string }[]) ?? [],
  );
  const latestSeen = allSources.reduce<string | null>((latest, s) => {
    if (!latest || s.last_seen > latest) return s.last_seen;
    return latest;
  }, null);

  const daysAgo = latestSeen
    ? Math.floor(
        (new Date().getTime() - new Date(latestSeen).getTime()) /
          (1000 * 60 * 60 * 24),
      )
    : null;

  // Collect unique sports and states for filter options
  const sportOptions = [...new Set((races ?? []).map((r) => r.sport))].sort();
  const stateOptions = [
    ...new Set((races ?? []).map((r) => r.state).filter(Boolean)),
  ].sort();

  return (
    <main className="flex flex-1 justify-center px-5 py-7 md:px-7">
      <div className="flex w-full max-w-[920px] flex-col gap-5">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="glow-text text-[26px] font-[650] tracking-[-0.01em] text-text">
              Events
            </h1>
            <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-text-muted">
              {races?.length ?? 0} upcoming
              {daysAgo !== null && (
                <span>
                  {" "}
                  · updated{" "}
                  {daysAgo === 0
                    ? "today"
                    : daysAgo === 1
                      ? "yesterday"
                      : `${daysAgo} days ago`}
                </span>
              )}
            </p>
          </div>
        </div>

        <RaceFilters
          sportOptions={sportOptions}
          stateOptions={stateOptions as string[]}
          currentSport={sportFilter}
          currentRegion={regionFilter}
          showUnverified={showUnverified}
        />

        {(!races || races.length === 0) && (
          <div className="card text-center">
            <p className="card-title">No events found</p>
            <p className="mt-2 text-[13px] text-text-muted">
              {sportFilter || regionFilter
                ? "Try widening the filters."
                : "The scraper hasn't found events yet. Check back after the daily cron runs."}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {(races ?? []).map((race) => {
            const daysAway = race.date
              ? Math.ceil(
                  (new Date(race.date).getTime() - new Date(today).getTime()) /
                    (1000 * 60 * 60 * 24),
                )
              : null;
            const userStatus = userRaceMap.get(race.id);
            const isTarget = race.id === targetedRaceId;
            const dataSport = sportToDataAttr(race.sport);
            const isNew =
              new Date(race.created_at).getTime() >
              new Date().getTime() - 7 * 24 * 60 * 60 * 1000;

            return (
              <div
                key={race.id}
                className="card"
                data-sport={dataSport}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="card-title">{race.sport.replace(/-/g, " ")}</p>
                      {isNew && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                          style={{
                            background:
                              "color-mix(in srgb, var(--signal) 20%, transparent)",
                            color: "var(--signal)",
                          }}
                        >
                          New
                        </span>
                      )}
                      {!race.verified && (
                        <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase text-text-muted" style={{ background: "var(--surface-2)" }}>
                          Unverified
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[15px] font-semibold text-text">
                      {race.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-muted">
                      {race.distance && <span>{race.distance}</span>}
                      {race.city && (
                        <span>
                          {race.city}
                          {race.state ? `, ${race.state}` : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {race.date ? (
                      <>
                        <p className="font-mono text-[13px] text-text-muted">
                          {formatDate(race.date, "row")}
                        </p>
                        {daysAway !== null && daysAway >= 0 && (
                          <p className="glow-text font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
                            {daysAway}
                            <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> days</span>
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="font-mono text-[12px] text-text-muted">
                        Date TBA
                      </p>
                    )}
                  </div>
                </div>

                {/* Deadline row */}
                {(race.deadline || race.early_bird_deadline || race.price) && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-[12px] text-text-muted">
                    {race.early_bird_deadline && (
                      <span>
                        Early bird:{" "}
                        <span className="font-mono">
                          {formatDate(race.early_bird_deadline, "row")}
                        </span>
                      </span>
                    )}
                    {race.deadline && (
                      <span>
                        Deadline:{" "}
                        <span className="font-mono">
                          {formatDate(race.deadline, "row")}
                        </span>
                      </span>
                    )}
                    {race.price && <span>{race.price}</span>}
                  </div>
                )}

                {/* Actions */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {race.registration_url && (
                    <a
                      href={race.registration_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border border-border px-3 py-1.5 text-[12px] font-medium text-text-muted transition-colors hover:border-text-muted hover:text-text"
                    >
                      Sign up ↗
                    </a>
                  )}
                  <RaceActions
                    raceId={race.id}
                    currentStatus={userStatus ?? null}
                    isTarget={isTarget}
                  />
                </div>

                {isTarget && (
                  <RaceLegsForm
                    raceId={race.id}
                    swimM={race.swim_m}
                    bikeM={race.bike_m}
                    runM={race.run_m}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

function sportToDataAttr(sport: string): string {
  const map: Record<string, string> = {
    run: "run",
    "trail-running": "run",
    cycling: "cycling",
    "gravel-cycling": "cycling",
    "mountain-biking": "cycling",
    "open-water-swimming": "swim",
    triathlon: "body",
    duathlon: "body",
    aquathlon: "swim",
    hybrid: "gym",
    "obstacle-racing": "gym",
    "adventure-racing": "gym",
  };
  return map[sport] ?? "body";
}
