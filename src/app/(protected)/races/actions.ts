"use server";

import { revalidatePath } from "next/cache";
import { createClient, getClaims } from "@/lib/supabase/server";

async function requireUser() {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");
  return userId;
}

export async function targetRace(raceId: string) {
  const userId = await requireUser();
  const supabase = await createClient();

  // Remove any existing target (only one target at a time)
  await supabase
    .from("user_races")
    .delete()
    .eq("user_id", userId)
    .eq("status", "target");

  // Set this race as the target
  await supabase.from("user_races").upsert(
    { user_id: userId, race_id: raceId, status: "target" },
    { onConflict: "user_id,race_id" },
  );

  revalidatePath("/races");
  revalidatePath("/");
}

export async function followRace(raceId: string) {
  const userId = await requireUser();
  const supabase = await createClient();

  await supabase.from("user_races").upsert(
    { user_id: userId, race_id: raceId, status: "interested" },
    { onConflict: "user_id,race_id" },
  );

  revalidatePath("/races");
}

export async function unfollowRace(raceId: string) {
  const userId = await requireUser();
  const supabase = await createClient();

  await supabase
    .from("user_races")
    .delete()
    .eq("user_id", userId)
    .eq("race_id", raceId);

  revalidatePath("/races");
  revalidatePath("/");
}

export async function setRaceLegs(
  raceId: string,
  swimM: number | null,
  bikeM: number | null,
  runM: number | null,
) {
  await requireUser();
  const supabase = await createClient();

  await supabase
    .from("races")
    .update({ swim_m: swimM, bike_m: bikeM, run_m: runM })
    .eq("id", raceId);

  revalidatePath("/races");
  revalidatePath("/");
}
