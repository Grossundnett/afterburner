import {
  areaPath,
  buildScale,
  linePath,
  splitOnGaps,
  type SeriesPoint,
} from "@/lib/chart";
import { formatDate } from "@/lib/dates";
import { Verdict, type Status } from "./verdict";

const WIDTH = 320;
const LINE_H = 100;
const BAR_H = 40;
const MAX_GAP_DAYS = 7;

export type RunningData = {
  has_data: boolean;
  pace_points?: SeriesPoint[];
  dist_points?: SeriesPoint[];
  best_5k?: { date: string; pace: number; distance_m: number } | null;
  best_hm?: { date: string; duration_s: number; distance_m: number } | null;
  first_hm?: { date: string; duration_s: number; distance_m: number } | null;
  hm_goal_s?: number;
  recent_avg_pace?: number | null;
  prior_avg_pace?: number | null;
};

function fmtPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function fmtTime(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h === 0) return `${m}:${String(sec).padStart(2, "0")}`;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function RunningChart({ data, today }: { data: RunningData; today: string }) {
  if (!data.has_data) {
    return (
      <section className="card" data-sport="run">
        <p className="card-title">Running</p>
        <p className="mt-2 text-[13px] text-text-muted">
          No runs in the last 90 days.
        </p>
      </section>
    );
  }

  const pacePoints = data.pace_points ?? [];
  const distPoints = data.dist_points ?? [];
  const best5K = data.best_5k ?? null;

  const bestHM = data.best_hm ?? null;
  const firstHM = data.first_hm ?? null;
  const HM_GOAL_S = data.hm_goal_s ?? 5400;
  const hmFloorS = firstHM?.duration_s ?? null;
  const hmRange = hmFloorS !== null ? hmFloorS - HM_GOAL_S : 1;
  const hmProgress =
    bestHM && hmFloorS !== null && hmRange > 0
      ? Math.max(0, Math.min(1, (hmFloorS - bestHM.duration_s) / hmRange))
      : 0;
  const hmFillW = Math.round(hmProgress * WIDTH);
  const hmRemaining = bestHM ? bestHM.duration_s - HM_GOAL_S : null;

  const recentAvg = data.recent_avg_pace ?? null;
  const priorAvg = data.prior_avg_pace ?? null;

  let status: Status = "neutral";
  let sentence = "Not enough recent runs to compare a pace trend.";
  if (recentAvg !== null && priorAvg !== null) {
    const diff = recentAvg - priorAvg;
    if (Math.abs(diff) < 2) {
      sentence = `Pace steady at ${fmtPace(recentAvg)}/km over the last 4 weeks.`;
    } else if (diff < 0) {
      status = "good";
      sentence = `${fmtPace(recentAvg)}/km over the last 4 weeks, ${Math.round(-diff)}s/km faster than the 4 before.`;
    } else {
      status = "warn";
      sentence = `${fmtPace(recentAvg)}/km over the last 4 weeks, ${Math.round(diff)}s/km slower than the 4 before.`;
    }
  }

  const paceScale = buildScale(pacePoints, WIDTH, LINE_H, {
    endDate: today,
    invertY: true, // lower pace = faster = should be higher on screen
  });

  const distScale = buildScale(distPoints, WIDTH, BAR_H, { endDate: today });

  const paceSegments = paceScale ? splitOnGaps(pacePoints, MAX_GAP_DAYS) : [];

  return (
    <section className="card" data-sport="run">
      <p className="card-title">Running · pace</p>

      {best5K && (
        <div className="mt-2">
          <p className="glow-text font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
            {fmtPace(best5K.pace)}
            <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> /km best 5K</span>
          </p>
        </div>
      )}

      <Verdict status={status} sentence={sentence} />

      {/* Pace chart — inverted y so improvement shows as line going up */}
      {paceScale && pacePoints.length > 0 && (
        <>
          <p className="mt-4 font-mono text-[10px] tabular-nums text-text-muted">
            pace (faster ↑)
          </p>
          <svg
            viewBox={`0 0 ${WIDTH} ${LINE_H}`}
            className="mt-1 w-full"
            role="img"
            aria-label="Running pace over 90 days, lower is faster"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="run-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Area fill under the pace line */}
            {paceSegments.map((seg, i) => (
              <path key={`area-${i}`} d={areaPath(seg, paceScale)} fill="url(#run-area)" />
            ))}

            {paceSegments.map((seg, i) => (
              <path
                key={i}
                d={linePath(seg, paceScale)}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                style={{ filter: "drop-shadow(0 0 4px var(--accent))" }}
              />
            ))}

            {pacePoints.map((p) => (
              <circle
                key={p.date}
                cx={paceScale.x(p.date)}
                cy={paceScale.y(p.value)}
                r="3.5"
                fill="var(--accent)"
                stroke="var(--bg)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              >
                <title>
                  {formatDate(p.date, "short")}: {fmtPace(p.value)} /km
                </title>
              </circle>
            ))}
          </svg>
        </>
      )}

      {/* Distance bars */}
      {distScale && distPoints.length > 0 && (
        <>
          <p className="mt-3 font-mono text-[10px] tabular-nums text-text-muted">
            distance (km)
          </p>
          <svg
            viewBox={`0 0 ${WIDTH} ${BAR_H}`}
            className="mt-1 w-full"
            role="img"
            aria-label="Distance per run"
            preserveAspectRatio="none"
          >
            {distPoints.map(({ date, value }, idx) => {
              const barH = distScale.y(0) - distScale.y(value);
              const barY = distScale.y(value);
              const isLatest = idx === distPoints.length - 1;
              return (
                <rect
                  key={date}
                  x={distScale.x(date) - 4}
                  y={barY}
                  width={8}
                  height={Math.max(barH, 2)}
                  rx={2}
                  fill="var(--accent)"
                  fillOpacity={isLatest ? 1 : 0.55}
                  style={isLatest ? { filter: "drop-shadow(0 0 6px var(--accent))" } : undefined}
                >
                  <title>
                    {formatDate(date, "short")}: {value.toFixed(1)} km
                  </title>
                </rect>
              );
            })}
          </svg>
        </>
      )}
      {/* Half marathon goal bar */}
      {bestHM && (
        <div className="mt-4">
          <p className="text-[11px] tabular-nums text-text-muted">
            half marathon goal
          </p>
          <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
            <span className="text-[13px] text-text">{fmtTime(bestHM.duration_s)}</span>
            <span className="text-[11px] text-text-muted">
              goal {fmtTime(HM_GOAL_S)}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${WIDTH} 6`}
            className="mt-1 w-full"
            aria-label={`Half marathon progress: best ${fmtTime(bestHM.duration_s)}, goal ${fmtTime(HM_GOAL_S)}`}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="hm-fill" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--signal)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="var(--signal)" stopOpacity="1" />
              </linearGradient>
            </defs>
            <rect x={0} y={0} width={WIDTH} height={6} rx={3} fill="var(--surface-2)" />
            <rect x={0} y={0} width={hmFillW} height={6} rx={3} fill="url(#hm-fill)" style={{ filter: "drop-shadow(0 0 10px var(--signal))" }} />
          </svg>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-text-muted">
            {hmRemaining !== null && hmRemaining > 0
              ? `${fmtTime(hmRemaining)} to go · `
              : "goal reached · "}
            best on {formatDate(bestHM.date, "row")}
          </p>
        </div>
      )}
    </section>
  );
}
