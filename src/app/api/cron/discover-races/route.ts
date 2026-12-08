import { NextResponse } from "next/server";
import FirecrawlApp from "@mendable/firecrawl-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { classifyPriority } from "@/lib/race-sources";

export const runtime = "nodejs";
export const maxDuration = 300;

const SEARCH_QUERIES = [
  "triathlon Karnataka 2027",
  "triathlon Bengaluru 2027",
  "duathlon India 2027",
  "aquathlon India 2027",
  "cycling event Bengaluru 2027",
  "open water swimming India 2027",
  "IRONMAN India 2027",
  "BRM brevet Bangalore 2027",
  "running event Bengaluru 2027",
  "trail running Karnataka 2027",
];

interface SearchResult {
  title?: string;
  url?: string;
  description?: string;
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only run on Mondays
  if (new Date().getUTCDay() !== 1) {
    return NextResponse.json({ ok: true, skipped: "Not Monday" });
  }

  const firecrawl = new FirecrawlApp({
    apiKey: process.env.FIRECRAWL_API_KEY!,
  });
  const db = createAdminClient();

  await db.rpc("ping");

  const discovered: { query: string; name: string; url: string }[] = [];

  for (const query of SEARCH_QUERIES) {
    try {
      const results = await firecrawl.search(query, { limit: 5 });
      const items = (results?.web ?? []) as SearchResult[];

      for (const item of items) {
        if (!item.title || !item.url) continue;

        const name = item.title.trim();
        const sport = inferSportFromQuery(query);
        const priority = classifyPriority(sport, name);

        // Check if this race already exists
        const { data: existing } = await db
          .from("races")
          .select("id")
          .eq("name", name)
          .limit(1)
          .maybeSingle();

        if (existing) continue;

        // Insert as unverified
        const { data: race } = await db
          .from("races")
          .insert({
            name,
            sport: sport as never,
            priority: priority as never,
            registration_url: item.url,
            verified: false,
            gone: false,
          })
          .select("id")
          .single();

        if (race) {
          await db.from("race_sources").insert({
            race_id: race.id,
            source: "discovery",
            source_url: item.url,
          });
          discovered.push({ query, name, url: item.url });
        }
      }
    } catch {
      // Search failures are non-fatal; the main scraper covers essentials
    }
  }

  return NextResponse.json({
    ok: true,
    discovered: discovered.length,
    events: discovered,
  });
}

function inferSportFromQuery(query: string): string {
  const lower = query.toLowerCase();
  if (lower.includes("triathlon") || lower.includes("ironman")) return "triathlon";
  if (lower.includes("duathlon")) return "duathlon";
  if (lower.includes("aquathlon")) return "aquathlon";
  if (lower.includes("open water") || lower.includes("swimming")) return "open-water-swimming";
  if (lower.includes("cycling") || lower.includes("brm") || lower.includes("brevet")) return "cycling";
  if (lower.includes("trail")) return "trail-running";
  if (lower.includes("running") || lower.includes("run")) return "run";
  return "other";
}
