import { createClient, getClaims } from "@/lib/supabase/server";
import { UpdateFilters } from "./update-filters";
import { MarkSeen } from "./mark-seen";

const KIND_LABELS: Record<string, string> = {
  new_race: "New event",
  earlybird_ending: "Early-bird ending soon",
  reg_closing: "Registration closing",
  race_week: "Race week",
};

const KIND_ORDER: Record<string, number> = {
  race_week: 0,
  reg_closing: 1,
  earlybird_ending: 2,
  new_race: 3,
};

function sportToDataAttr(sport: string): string {
  if (sport.startsWith("run") || sport === "trail-running") return "run";
  if (sport.includes("cycling") || sport === "mountain-biking") return "cycling";
  if (sport.includes("swim") || sport === "aquathlon") return "swim";
  return "run";
}

export default async function UpdatesPage({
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
  const includeP3 = params.p3 === "1";

  // Get user's last_seen_updates_at for highlighting
  const { data: profile } = await supabase
    .from("profiles")
    .select("last_seen_updates_at")
    .eq("id", userId)
    .maybeSingle();

  const lastSeen = profile?.last_seen_updates_at
    ? new Date(profile.last_seen_updates_at)
    : new Date(0);

  const { data: updates, error } = await supabase.rpc("get_updates", {
    p_unseen_only: false,
    p_include_p3: includeP3,
  });

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div
          className="card max-w-md text-center"
          style={{ "--accent": "var(--bad)" } as React.CSSProperties}
        >
          <p className="card-title">Could not load updates</p>
          <p className="mt-3 text-[13px] text-text-muted">{error.message}</p>
        </div>
      </main>
    );
  }

  const items = (updates ?? []).sort((a, b) => {
    const ka = KIND_ORDER[a.kind] ?? 9;
    const kb = KIND_ORDER[b.kind] ?? 9;
    if (ka !== kb) return ka - kb;
    return new Date(b.occurs_at).getTime() - new Date(a.occurs_at).getTime();
  });

  const unseenCount = items.filter(
    (u) => new Date(u.occurs_at) > lastSeen,
  ).length;

  return (
    <main className="flex flex-1 justify-center px-5 py-7 md:px-7">
      <div className="flex w-full max-w-[920px] flex-col gap-5">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="glow-text text-[26px] font-[650] tracking-[-0.01em] text-text">
              Updates
            </h1>
            <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-text-muted">
              {unseenCount > 0
                ? `${unseenCount} new since last visit`
                : "All caught up"}
            </p>
          </div>
        </div>

        <UpdateFilters />

        {items.length === 0 && (
          <div className="card text-center">
            <p className="card-title">No updates</p>
            <p className="mt-2 text-[13px] text-text-muted">
              {includeP3
                ? "Nothing to report yet. Updates appear as races are found and deadlines approach."
                : "No P1/P2 updates. Try including P3."}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {items.map((item, i) => {
            const isUnseen = new Date(item.occurs_at) > lastSeen;
            const dataSport = sportToDataAttr(item.sport);
            const raceDate = item.race_date
              ? formatDateShort(item.race_date)
              : "TBA";

            return (
              <div
                key={`${item.race_id}-${item.kind}-${i}`}
                className="card"
                data-sport={dataSport}
                style={
                  isUnseen
                    ? ({
                        "--accent": "var(--signal)",
                        borderColor: "color-mix(in srgb, var(--signal) 30%, var(--border))",
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-[6px] w-[6px] shrink-0 rounded-[1px]"
                        style={{
                          background: isUnseen ? "var(--signal)" : "var(--accent)",
                          boxShadow: isUnseen
                            ? "0 0 6px var(--signal)"
                            : "0 0 6px var(--accent)",
                        }}
                        aria-hidden="true"
                      />
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                        {KIND_LABELS[item.kind] ?? item.kind}
                      </p>
                      {isUnseen && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                          style={{
                            background: "color-mix(in srgb, var(--signal) 15%, transparent)",
                            color: "var(--signal)",
                          }}
                        >
                          New
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-[14px] font-medium leading-snug text-text">
                      {item.race_name}
                    </p>

                    <p className="mt-1 font-mono text-[12px] text-text-muted">
                      {raceDate}
                      {item.city && ` · ${item.city}`}
                      {" · "}
                      <span className="uppercase">{item.priority}</span>
                    </p>
                  </div>

                  {item.race_date && (
                    <div className="shrink-0 text-right">
                      <p className="glow-text font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] text-text">
                        {daysUntil(item.race_date)}
                      </p>
                      <p className="mt-0.5 text-[14px] text-text-muted">days</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <MarkSeen />
    </main>
  );
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr + "T00:00:00");
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
