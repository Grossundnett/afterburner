import "server-only";

const STRAVA_API = "https://www.strava.com/api/v3";
const STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token";

export interface StravaTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: { id: number };
}

export interface StravaActivity {
  id: number;
  name: string;
  type: string;
  sport_type: string;
  start_date: string;
  elapsed_time: number;
  moving_time: number;
  distance: number;
  average_speed: number;
  description: string | null;
}

export function stravaEnabled(): boolean {
  return process.env.STRAVA_ENABLED === "true";
}

export function stravaConfigured(): boolean {
  return !!(
    process.env.STRAVA_CLIENT_ID &&
    process.env.STRAVA_CLIENT_SECRET
  );
}

export function authorizeUrl(redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    approval_prompt: "auto",
    scope: "read,activity:read_all",
  });
  return `https://www.strava.com/oauth/authorize?${params}`;
}

export async function exchangeCode(code: string): Promise<StravaTokens> {
  const res = await fetch(STRAVA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Strava token exchange failed: ${res.status} ${text}`);
  }
  return res.json();
}

export async function refreshTokens(
  refreshToken: string,
): Promise<Omit<StravaTokens, "athlete">> {
  const res = await fetch(STRAVA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Strava token refresh failed: ${res.status} ${text}`);
  }
  return res.json();
}

export async function getActivity(
  accessToken: string,
  activityId: number,
): Promise<StravaActivity> {
  const res = await fetch(`${STRAVA_API}/activities/${activityId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Strava getActivity failed: ${res.status}`);
  }
  return res.json();
}

const SPORT_MAP: Record<string, string> = {
  Run: "run",
  Trail_Run: "trail-running",
  TrailRun: "trail-running",
  Ride: "cycling",
  MountainBikeRide: "mountain-biking",
  GravelRide: "gravel-cycling",
  Swim: "swim",
  Walk: "other",
  Hike: "other",
  Workout: "gym",
  WeightTraining: "gym",
  Yoga: "yoga",
  VirtualRide: "cycling",
  VirtualRun: "run",
};

export function mapSport(stravaType: string, sportType?: string): string {
  return SPORT_MAP[sportType ?? ""] ?? SPORT_MAP[stravaType] ?? "other";
}

export function mapActivity(
  sa: StravaActivity,
  userId: string,
): {
  user_id: string;
  sport: string;
  date: string;
  duration_s: number | null;
  distance_m: number | null;
  avg_pace_s_per_km: number | null;
  notes: string | null;
  source: string;
  external_id: string;
} {
  const sport = mapSport(sa.type, sa.sport_type);
  const date = sa.start_date.slice(0, 10);
  const durationS = sa.moving_time || sa.elapsed_time || null;
  const distanceM = sa.distance > 0 ? Math.round(sa.distance) : null;

  let avgPace: number | null = null;
  if (distanceM && distanceM > 0 && durationS && durationS > 0) {
    avgPace = Math.round((durationS / distanceM) * 1000);
  }

  return {
    user_id: userId,
    sport,
    date,
    duration_s: durationS,
    distance_m: distanceM,
    avg_pace_s_per_km: avgPace,
    notes: sa.name ?? null,
    source: "strava",
    external_id: String(sa.id),
  };
}
