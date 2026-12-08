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
