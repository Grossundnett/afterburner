"use server";

import { redirect } from "next/navigation";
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

export async function exportAllData(): Promise<string> {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");

  const supabase = await createClient();

  async function fetchTable(table: string, idCol: string) {
    const { data, error } = await supabase
      .from(table as "days")
      .select("*")
      .eq(idCol as "user_id", userId!);
    if (error) throw new Error(`Export failed on ${table}: ${error.message}`);
    return data ?? [];
  }

  const result: Record<string, unknown[]> = {
    days: await fetchTable("days", "user_id"),
    activities: await fetchTable("activities", "user_id"),
    body_metrics: await fetchTable("body_metrics", "user_id"),
    naps: await fetchTable("naps", "user_id"),
    sports: await fetchTable("sports", "user_id"),
    profiles: await fetchTable("profiles", "id"),
  };

  return JSON.stringify(result, null, 2);
}

export async function deleteAccount() {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");

  const supabase = await createClient();

  async function deleteFrom(table: string, idCol: string) {
    await supabase
      .from(table as "days")
      .delete()
      .eq(idCol as "user_id", userId!);
  }

  await deleteFrom("naps", "user_id");
  await deleteFrom("activities", "user_id");
  await deleteFrom("body_metrics", "user_id");
  await deleteFrom("days", "user_id");
  await deleteFrom("sports", "user_id");
  await deleteFrom("strava_tokens", "user_id");
  await deleteFrom("profiles", "id");

  await supabase.auth.signOut();
  redirect("/login");
}
