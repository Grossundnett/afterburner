import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Secret-key Supabase client for server-only cron routes that bypass RLS
 * (e.g. the race-scraper writing shared data).
 *
 * Uses SUPABASE_SECRET_KEY (the sb_secret_ key), NOT the legacy service_role
 * JWT. Only imported by cron routes protected by CRON_SECRET.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SECRET_KEY!;

  if (!url || !key) {
    throw new Error(
      "SUPABASE_SECRET_KEY or NEXT_PUBLIC_SUPABASE_URL is not set",
    );
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false },
  });
}
