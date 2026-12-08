import { NextResponse } from "next/server";
import { getClaims } from "@/lib/supabase/server";
import { authorizeUrl, stravaConfigured, stravaEnabled } from "@/lib/strava";

export async function GET() {
  if (!stravaEnabled()) {
    return new NextResponse(null, { status: 404 });
  }

  const { data: claims } = await getClaims();
  if (!claims?.claims.sub) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  if (!stravaConfigured()) {
    return NextResponse.json(
      { error: "Strava integration is not configured" },
      { status: 503 },
    );
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

  const redirectUri = `${origin}/api/strava/callback`;
  return NextResponse.redirect(authorizeUrl(redirectUri));
}
