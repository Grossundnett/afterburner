"use server";

import { createClient, getClaims } from "@/lib/supabase/server";

export async function markUpdatesSeen() {
  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not authenticated");

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ last_seen_updates_at: new Date().toISOString() })
    .eq("id", userId);
}
