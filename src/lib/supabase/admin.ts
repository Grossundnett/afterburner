import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Service-role Supabase client for server-only operations that bypass RLS
 * (e.g. the race-scraper cron writing shared data).
 *
 * Never import this in client code or Server Components — it uses the
 * service_role key, which must stay on the server.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  if (!url || !key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL is not set",
    );
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false },
  });
}
