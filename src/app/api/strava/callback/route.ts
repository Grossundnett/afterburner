import { NextResponse } from "next/server";
import { createClient, getClaims } from "@/lib/supabase/server";
import { exchangeCode, stravaEnabled } from "@/lib/strava";

export async function GET(request: Request) {
  if (!stravaEnabled()) {
    return new NextResponse(null, { status: 404 });
  }
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  const origin = url.origin;

  if (error || !code) {
    return NextResponse.redirect(
      `${origin}/settings?strava=error&reason=${error ?? "no_code"}`,
    );
  }

  const { data: claims } = await getClaims();
  const userId = claims?.claims.sub;
  if (!userId) {
    return NextResponse.redirect(`${origin}/settings?strava=error&reason=not_authenticated`);
  }

  try {
    const tokens = await exchangeCode(code);
    const supabase = await createClient();

    await supabase.from("strava_tokens").upsert(
      {
        user_id: userId,
        athlete_id: tokens.athlete.id,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: new Date(tokens.expires_at * 1000).toISOString(),
        scope: "read,activity:read_all",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    return NextResponse.redirect(`${origin}/settings?strava=connected`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    console.error("Strava callback error:", msg);
    return NextResponse.redirect(`${origin}/settings?strava=error&reason=token_exchange`);
  }
}
