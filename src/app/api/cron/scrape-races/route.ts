import "server-only";

import { NextResponse } from "next/server";
import FirecrawlApp from "@mendable/firecrawl-js";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  ALL_SOURCES,
  DISCOVERY_QUERIES,
  DISCOVERY_CREDITS,
  MONTHLY_CREDIT_LIMIT,
  inferSport,
  inferSportFromQuery,
  classifyPriority,
  isoWeekNumber,
  type RaceSource,
} from "@/lib/race-sources";

export const runtime = "nodejs";
export const maxDuration = 300;

interface ExtractedEvent {
  name: string;
  sport?: string;
  distance?: string;
  date?: string;
  date_end?: string;
  city?: string;
  state?: string;
  venue?: string;
  registration_url?: string;
  price?: string;
  deadline?: string;
  early_bird_deadline?: string;
}

const EXTRACTION_PROMPT = `Extract every endurance sports event listed on this page. For each event return:
- name: the event name
- sport: the sport type (triathlon, duathlon, aquathlon, open-water-swimming, cycling, gravel-cycling, mountain-biking, run, trail-running, hybrid, obstacle-racing, adventure-racing, other)
- distance: the race distance or category (e.g. "Olympic", "Sprint", "70.3", "5K", "10K", "Half Marathon", "200 km BRM")
- date: the event date in YYYY-MM-DD format (null if not announced)
- date_end: the end date if multi-day, in YYYY-MM-DD format (null if single day)
- city: the city name
- state: the Indian state
- venue: the specific venue if mentioned
- registration_url: the registration or sign-up link (absolute URL)
- price: the entry fee (free-text, include tiers if shown)
- deadline: registration deadline in YYYY-MM-DD format
- early_bird_deadline: early bird deadline in YYYY-MM-DD format

Return an array of event objects. If a field is not available, return null for it.`;

const EXTRACTION_SCHEMA = {
  type: "object" as const,
  properties: {
    events: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          name: { type: "string" as const },
          sport: { type: "string" as const, nullable: true },
          distance: { type: "string" as const, nullable: true },
          date: { type: "string" as const, nullable: true },
          date_end: { type: "string" as const, nullable: true },
          city: { type: "string" as const, nullable: true },
          state: { type: "string" as const, nullable: true },
          venue: { type: "string" as const, nullable: true },
          registration_url: { type: "string" as const, nullable: true },
          price: { type: "string" as const, nullable: true },
          deadline: { type: "string" as const, nullable: true },
          early_bird_deadline: { type: "string" as const, nullable: true },
        },
        required: ["name"],
      },
    },
  },
  required: ["events"],
};

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const firecrawl = new FirecrawlApp({
    apiKey: process.env.FIRECRAWL_API_KEY!,
  });
  const db = createAdminClient();

  await db.rpc("ping");

  const now = new Date();
  const week = isoWeekNumber(now);
  const isEvenWeek = week % 2 === 0;

  // Budget check: sum credits used this calendar month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const { data: monthRows } = await db
    .from("scrape_runs")
    .select("credits_used")
    .gte("ran_at", monthStart);

  const monthCredits = (monthRows ?? []).reduce(
    (sum, r) => sum + (r.credits_used ?? 0),
    0,
  );

  if (monthCredits >= MONTHLY_CREDIT_LIMIT) {
    return NextResponse.json({
      ok: true,
      skipped: "Monthly credit limit reached",
      monthCredits,
      limit: MONTHLY_CREDIT_LIMIT,
    });
  }

  const budgetLeft = MONTHLY_CREDIT_LIMIT - monthCredits;

  // Pick sources for this run
  const sources = ALL_SOURCES.filter((s) => {
    if (s.schedule === "weekly") return true;
    if (s.schedule === "biweekly") return isEvenWeek;
    return false;
  });

  let creditsUsed = 0;
  let pagesScraped = 0;
  let searchesRun = 0;
  let eventsFound = 0;
  let errorCount = 0;
  const skippedSources: string[] = [];
  const details: { source: string; url: string; found: number; error?: string }[] = [];

  // --- Phase 1: Scrape known sources (5 credits per page) ---
  for (const source of sources) {
    if (creditsUsed + source.credits > budgetLeft) {
      skippedSources.push(source.name);
      continue;
    }

    for (const url of source.urls) {
      if (creditsUsed + 5 > budgetLeft) {
        skippedSources.push(`${source.name}:partial`);
        break;
      }

      try {
        const events = await scrapeUrl(firecrawl, url, source);
        const count = await upsertEvents(db, events, source.name, url);
        creditsUsed += 5;
        pagesScraped++;
        eventsFound += count;
        details.push({ source: source.name, url, found: count });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errorCount++;
        details.push({ source: source.name, url, found: 0, error: msg });
      }
    }
  }

  // --- Phase 2: Discovery searches (2 credits per query, snippet-only) ---
  if (creditsUsed + DISCOVERY_CREDITS <= budgetLeft) {
    for (const query of DISCOVERY_QUERIES) {
      if (creditsUsed + 2 > budgetLeft) break;

      try {
        const results = await firecrawl.search(query, { limit: 5 });
        const items = (results?.web ?? []) as {
          title?: string;
          url?: string;
          description?: string;
        }[];
        creditsUsed += 2;
        searchesRun++;

        for (const item of items) {
          if (!item.title || !item.url) continue;

          const name = item.title.trim();
          const sport = inferSportFromQuery(query);
          const priority = classifyPriority(sport, name);

          const { data: existing } = await db
            .from("races")
            .select("id")
            .eq("name", name)
            .limit(1)
            .maybeSingle();

          if (existing) continue;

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
            eventsFound++;
          }
        }
      } catch {
        errorCount++;
      }
    }
  } else {
    skippedSources.push("discovery");
  }

  // Mark races as "gone" if none of their sources have been seen in 14 days
  await markGoneRaces(db);

  // Log this run
  await db.from("scrape_runs").insert({
    credits_used: creditsUsed,
    pages_scraped: pagesScraped,
    searches: searchesRun,
    events_found: eventsFound,
    errors: errorCount,
    skipped_sources: skippedSources,
    notes: isEvenWeek
      ? `Week ${week} (even — includes Tier B)`
      : `Week ${week} (odd — Tier A + discovery only)`,
  });

  return NextResponse.json({
    ok: true,
    week,
    isEvenWeek,
    creditsUsed,
    monthCredits: monthCredits + creditsUsed,
    pagesScraped,
    searchesRun,
    eventsFound,
    errors: errorCount,
    skippedSources,
    details,
  });
}

async function scrapeUrl(
  firecrawl: FirecrawlApp,
  url: string,
  source: RaceSource,
): Promise<ExtractedEvent[]> {
  const result = await firecrawl.scrape(url, {
    formats: [
      {
        type: "json",
        prompt: EXTRACTION_PROMPT,
        schema: EXTRACTION_SCHEMA,
      },
    ],
    timeout: 60000,
  });

  const json = result?.json as { events?: ExtractedEvent[] } | undefined;
  if (!json?.events || !Array.isArray(json.events)) return [];

  return json.events
    .filter((e) => e.name && e.name.trim().length > 0)
    .map((e) => ({
      ...e,
      name: e.name.trim(),
      sport: inferSport(url, e.sport ?? undefined),
    }));
}

async function upsertEvents(
  db: ReturnType<typeof createAdminClient>,
  events: ExtractedEvent[],
  sourceName: string,
  sourceUrl: string,
): Promise<number> {
  let count = 0;

  for (const event of events) {
    const sport = event.sport ?? "other";
    const priority = classifyPriority(sport, event.name);

    const { data: race, error: raceErr } = await db
      .from("races")
      .upsert(
        {
          name: event.name,
          sport: sport as never,
          distance: event.distance ?? null,
          date: event.date ?? null,
          date_end: event.date_end ?? null,
          city: event.city ?? null,
          state: event.state ?? null,
          venue: event.venue ?? null,
          registration_url: event.registration_url ?? null,
          price: event.price ?? null,
          deadline: event.deadline ?? null,
          early_bird_deadline: event.early_bird_deadline ?? null,
          priority: priority as never,
          gone: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "name,date,city", ignoreDuplicates: false },
      )
      .select("id")
      .single();

    if (raceErr || !race) continue;

    await db.from("race_sources").upsert(
      {
        race_id: race.id,
        source: sourceName,
        source_url: sourceUrl,
        registration_url: event.registration_url ?? null,
        last_seen: new Date().toISOString(),
      },
      { onConflict: "race_id,source", ignoreDuplicates: false },
    );

    count++;
  }

  return count;
}

async function markGoneRaces(db: ReturnType<typeof createAdminClient>) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);

  const { data: staleRaces } = await db
    .from("races")
    .select("id, race_sources!inner(last_seen)")
    .eq("gone", false);

  if (!staleRaces) return;

  for (const race of staleRaces) {
    const sources = race.race_sources as { last_seen: string }[];
    const allStale = sources.every(
      (s) => new Date(s.last_seen) < cutoff,
    );
    if (allStale) {
      await db.from("races").update({ gone: true }).eq("id", race.id);
    }
  }
}
