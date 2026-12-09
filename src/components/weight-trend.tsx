import {
  areaPath,
  buildScale,
  linePath,
  movingAverage,
  splitOnGaps,
  type SeriesPoint,
} from "@/lib/chart";
import { addDays, daysBetween, formatDate } from "@/lib/dates";
import { Verdict, statusColor, type Status } from "./verdict";

const WIDTH = 320;
const HEIGHT = 80;
const MAX_GAP_DAYS = 7;
const MIN_TREND_DAYS = 14;

interface WeightGoal {
  goal_kg: number;
  goal_min_kg: number | null;
  goal_max_kg: number | null;
}

export function WeightTrend({
  points,
  today,
  goal,
}: {
  points: readonly SeriesPoint[];
  today: string;
  goal: WeightGoal;
}) {
  const scale = buildScale(points, WIDTH, HEIGHT, { endDate: today });

  if (!scale) {
    return (
      <section className="card" data-sport="body">
        <p className="card-title">Weight</p>
        <p className="mt-2 text-[13px] text-text-muted">
          No weight logged in the last 90 days.
        </p>
      </section>
    );
  }

  const GOAL_KG = goal.goal_kg;
  const hasRange = goal.goal_min_kg != null && goal.goal_max_kg != null;

  const latest = points[points.length - 1];
  const earliest = points[0];
  const change = latest.value - earliest.value;

  const ma = movingAverage(points, 7);
  const maSegments = splitOnGaps(ma, MAX_GAP_DAYS);
  const rawSegments = splitOnGaps(points, MAX_GAP_DAYS);

  const windowStart = addDays(latest.date, -(MIN_TREND_DAYS - 1));
  const trendPoints = ma.filter((p) => p.date >= windowStart);
  const trendFirst = trendPoints[0];
  const trendSpanDays = daysBetween(trendFirst?.date ?? latest.date, latest.date);
  const rate =
    trendFirst && trendSpanDays > 0
      ? (latest.value - trendFirst.value) / trendSpanDays
      : 0;

  const atGoal = hasRange
    ? latest.value >= goal.goal_min_kg! && latest.value <= goal.goal_max_kg!
    : Math.abs(GOAL_KG - latest.value) < 0.2;

  let distanceToGoal: number;
  if (hasRange) {
    if (latest.value < goal.goal_min_kg!) distanceToGoal = goal.goal_min_kg! - latest.value;
    else if (latest.value > goal.goal_max_kg!) distanceToGoal = goal.goal_max_kg! - latest.value;
    else distanceToGoal = 0;
  } else {
    distanceToGoal = GOAL_KG - latest.value;
  }

  const movingToward = distanceToGoal === 0 || Math.sign(rate) === Math.sign(distanceToGoal);
  const daysToGoal =
    !atGoal && movingToward && rate !== 0 ? distanceToGoal / rate : null;

  const CAP_PROJECTION_DAYS = 180;
  const canProject =
    daysToGoal !== null && daysToGoal > 0 && daysToGoal <= CAP_PROJECTION_DAYS;
  const projectedDate = canProject ? addDays(latest.date, Math.round(daysToGoal!)) : null;

  const enoughTrendData = trendSpanDays >= MIN_TREND_DAYS;

  const goalLabel = hasRange
    ? `${goal.goal_min_kg}–${goal.goal_max_kg} kg`
    : `${GOAL_KG} kg`;

  const status: Status = atGoal
    ? "good"
    : !enoughTrendData
      ? "neutral"
      : canProject
        ? "good"
        : movingToward
          ? "warn"
          : "bad";
  const sentence = atGoal
    ? `In your ${goalLabel} goal range.`
    : !enoughTrendData
      ? "Not enough recent data to project a trend."
      : canProject
        ? `At this rate: ${goalLabel} by ${formatDate(projectedDate!, "row")}.`
        : movingToward
          ? `Trending toward ${goalLabel}, but too slowly to project a date yet.`
          : `Trending away from your ${goalLabel} goal.`;

  const chartEndDate = projectedDate && projectedDate > today ? projectedDate : today;

  const scalePoints: SeriesPoint[] = [...points, { date: chartEndDate, value: GOAL_KG }];
  if (hasRange) {
    scalePoints.push({ date: chartEndDate, value: goal.goal_min_kg! });
    scalePoints.push({ date: chartEndDate, value: goal.goal_max_kg! });
  }
  const scaleWithGoal = buildScale(scalePoints, WIDTH, HEIGHT, { endDate: chartEndDate })!;
  const goalY = scaleWithGoal.y(GOAL_KG);

  return (
    <section className="card" data-sport="body">
      <p className="card-title">Weight</p>

      <p className="glow-text mt-2 font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
        {latest.value.toFixed(1)}
        <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> kg</span>
      </p>

      <p className="mt-1 font-mono text-[13px] tabular-nums text-text-muted">
        {change === 0
          ? "no change"
          : `${change > 0 ? "+" : "−"}${Math.abs(change).toFixed(1)} kg`}{" "}
        since {formatDate(earliest.date, "row")}
      </p>

      <Verdict status={status} sentence={sentence} />

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-3 w-full"
        role="img"
        aria-label={`Weight from ${earliest.value.toFixed(1)} to ${latest.value.toFixed(1)} kg${canProject ? `, projected to reach ${goalLabel} by ${formatDate(projectedDate!, "row")}` : ""}`}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="wgt-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Goal band when range is set */}
        {hasRange && (
          <rect
            x={0}
            y={scaleWithGoal.y(goal.goal_max_kg!)}
            width={WIDTH}
            height={Math.abs(scaleWithGoal.y(goal.goal_min_kg!) - scaleWithGoal.y(goal.goal_max_kg!))}
            fill="var(--signal)"
            fillOpacity="0.07"
          />
        )}

        {/* Goal line — dashed, signal amber */}
        <line
          x1={0}
          y1={goalY}
          x2={WIDTH}
          y2={goalY}
          stroke="var(--signal)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
        <text
          x={WIDTH - 2}
          y={goalY - 3}
          fill="var(--signal)"
          fontSize="10"
          textAnchor="end"
          fontFamily="var(--font-mono)"
        >
          goal
        </text>

        {/* Gradient fill under MA */}
        {maSegments.map((seg, i) => (
          <path key={i} d={areaPath(seg, scaleWithGoal)} fill="url(#wgt-fill)" />
        ))}

        {/* Raw points at 40% */}
        {rawSegments.map((seg, i) => (
          <path
            key={i}
            d={linePath(seg, scaleWithGoal)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.5"
            strokeOpacity="0.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* 7-day moving average — the main line, glowing */}
        {maSegments.map((seg, i) => (
          <path
            key={i}
            d={linePath(seg, scaleWithGoal)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            style={{ filter: "drop-shadow(0 0 4px var(--accent))" }}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* Dashed projection */}
        {canProject && (
          <line
            x1={scaleWithGoal.x(latest.date)}
            y1={scaleWithGoal.y(latest.value)}
            x2={scaleWithGoal.x(projectedDate!)}
            y2={goalY}
            stroke={statusColor(status)}
            strokeWidth="1.5"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Data points */}
        {points.map((p) => (
          <g key={p.date}>
            <circle
              cx={scaleWithGoal.x(p.date)}
              cy={scaleWithGoal.y(p.value)}
              r="3.5"
              fill="var(--accent)"
              stroke="var(--bg)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            >
              <title>
                {formatDate(p.date, "short")}: {p.value.toFixed(1)} kg
              </title>
            </circle>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex justify-between font-mono text-[12px] tabular-nums text-text-muted">
        <span>{scale.min.toFixed(1)} low</span>
        <span>{scale.max.toFixed(1)} high</span>
      </div>

      <p className="mt-1 font-mono text-[11px] tracking-[0.02em] text-text-muted">
        {formatDate(scale.first, "row")} — {formatDate(today, "row")}
      </p>
    </section>
  );
}
