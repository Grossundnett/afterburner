"use server";

import { revalidatePath } from "next/cache";
import { createClient, getClaims } from "@/lib/supabase/server";

export async function disconnectStrava() {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");

  const supabase = await createClient();
  await supabase.from("strava_tokens").delete().eq("user_id", userId);
  revalidatePath("/settings");
}

export async function updateGoalWeight(formData: FormData) {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");

  const rawMin = formData.get("goal_min")?.toString().trim();
  const rawMax = formData.get("goal_max")?.toString().trim();

  const minKg = rawMin ? parseFloat(rawMin) : null;
  const maxKg = rawMax ? parseFloat(rawMax) : null;

  if (minKg !== null && (isNaN(minKg) || minKg <= 0 || minKg > 300)) {
    throw new Error("Invalid minimum weight");
  }
  if (maxKg !== null && (isNaN(maxKg) || maxKg <= 0 || maxKg > 300)) {
    throw new Error("Invalid maximum weight");
  }
  if (minKg !== null && maxKg !== null && minKg > maxKg) {
    throw new Error("Minimum must be ≤ maximum");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      goal_weight_min_kg: minKg,
      goal_weight_max_kg: maxKg,
    })
    .eq("id", userId);

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/settings");
}
