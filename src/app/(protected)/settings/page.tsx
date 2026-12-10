import { createClient, getClaims } from "@/lib/supabase/server";
import { stravaConfigured, stravaEnabled } from "@/lib/strava";
import { DataCard } from "./data-card";
import { GoalWeightCard } from "./goal-weight-card";
import { StravaCard } from "./strava-card";

export default async function SettingsPage({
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
  const enabled = stravaEnabled();

  const { data: profile } = await supabase
    .from("profiles")
    .select("goal_weight_min_kg, goal_weight_max_kg")
    .eq("id", userId)
    .maybeSingle();

  const stravaToken = enabled
    ? (
        await supabase
          .from("strava_tokens")
          .select("athlete_id")
          .eq("user_id", userId)
          .maybeSingle()
      ).data
    : null;

  const statusMsg = typeof params.strava === "string" ? params.strava : null;

  return (
    <main className="flex flex-1 justify-center px-5 py-7 md:px-7">
      <div className="flex w-full max-w-[920px] flex-col gap-5">
        <div>
          <h1 className="glow-text text-[26px] font-[650] tracking-[-0.01em] text-text">
            Settings
          </h1>
          <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-text-muted">
            Profile & integrations
          </p>
        </div>

        <GoalWeightCard
          currentMin={profile?.goal_weight_min_kg ?? null}
          currentMax={profile?.goal_weight_max_kg ?? null}
        />

        {enabled && (
          <StravaCard
            connected={!!stravaToken}
            configured={stravaConfigured()}
            athleteId={stravaToken?.athlete_id ?? null}
            statusMsg={statusMsg}
          />
        )}

        <DataCard />
      </div>
    </main>
  );
}
