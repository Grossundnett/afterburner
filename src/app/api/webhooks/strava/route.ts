import "server-only";

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  refreshTokens,
  getActivity,
  mapActivity,
  stravaEnabled,
} from "@/lib/strava";

export const runtime = "nodejs";

// Strava subscription verification (one-time, during webhook setup)
export async function GET(request: Request) {
  if (!stravaEnabled()) {
    return new NextResponse(null, { status: 404 });
  }
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (
    mode === "subscribe" &&
    token === process.env.STRAVA_VERIFY_TOKEN &&
    challenge
  ) {
    return NextResponse.json({ "hub.challenge": challenge });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// Strava event webhook
export async function POST(request: Request) {
  if (!stravaEnabled()) {
    return new NextResponse(null, { status: 404 });
  }

  const body = await request.json();

  // Only process activity create/update events
  if (
    body.object_type !== "activity" ||
    !["create", "update"].includes(body.aspect_type)
  ) {
    return NextResponse.json({ ok: true });
  }

  const athleteId: number = body.owner_id;
  const activityId: number = body.object_id;

  const db = createAdminClient();

  // Look up user by athlete_id
  const { data: tokenRow } = await db
    .from("strava_tokens")
    .select("user_id, access_token, refresh_token, expires_at")
    .eq("athlete_id", athleteId)
    .single();

  if (!tokenRow) {
    return NextResponse.json({ ok: true, skipped: "unknown athlete" });
  }

  // Refresh token if expired
  let accessToken = tokenRow.access_token;
  if (new Date(tokenRow.expires_at) <= new Date()) {
    try {
      const refreshed = await refreshTokens(tokenRow.refresh_token);
      accessToken = refreshed.access_token;
      await db
        .from("strava_tokens")
        .update({
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token,
          expires_at: new Date(refreshed.expires_at * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", tokenRow.user_id);
    } catch (err) {
      console.error("Strava token refresh failed:", err);
      return NextResponse.json(
        { error: "Token refresh failed" },
        { status: 500 },
      );
    }
  }

  try {
    const stravaActivity = await getActivity(accessToken, activityId);
    const mapped = mapActivity(stravaActivity, tokenRow.user_id);

    // Dedupe: check for existing activity with same external_id
    const { data: existing } = await db
      .from("activities")
      .select("id")
      .eq("external_id", mapped.external_id)
      .eq("user_id", tokenRow.user_id)
      .maybeSingle();

    if (existing) {
      // Update existing
      await db
        .from("activities")
        .update({
          sport: mapped.sport,
          date: mapped.date,
          duration_s: mapped.duration_s,
          distance_m: mapped.distance_m,
          avg_pace_s_per_km: mapped.avg_pace_s_per_km,
          notes: mapped.notes,
        })
        .eq("id", existing.id);

      return NextResponse.json({ ok: true, action: "updated", id: existing.id });
    }

    // Dedupe: check for manual log with same sport + start within 10 min
    const startTime = new Date(stravaActivity.start_date);
    const windowStart = new Date(startTime.getTime() - 10 * 60 * 1000);
    const windowEnd = new Date(startTime.getTime() + 10 * 60 * 1000);

    const { data: manualDupe } = await db
      .from("activities")
      .select("id")
      .eq("user_id", tokenRow.user_id)
      .eq("sport", mapped.sport)
      .eq("date", mapped.date)
      .is("external_id", null)
      .gte("created_at", windowStart.toISOString())
      .lte("created_at", windowEnd.toISOString())
      .maybeSingle();

    if (manualDupe) {
      // Link the manual entry to Strava instead of creating a dupe
      await db
        .from("activities")
        .update({
          external_id: mapped.external_id,
          source: "strava",
          duration_s: mapped.duration_s,
          distance_m: mapped.distance_m,
          avg_pace_s_per_km: mapped.avg_pace_s_per_km,
        })
        .eq("id", manualDupe.id);

      return NextResponse.json({ ok: true, action: "linked", id: manualDupe.id });
    }

    // Insert new activity
    const { data: inserted } = await db
      .from("activities")
      .insert(mapped)
      .select("id")
      .single();

    return NextResponse.json({
      ok: true,
      action: "created",
      id: inserted?.id,
    });
  } catch (err) {
    console.error("Strava webhook processing error:", err);
    return NextResponse.json(
      { error: "Processing failed" },
      { status: 500 },
    );
  }
}
