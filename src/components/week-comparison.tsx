import { hoursToClockString } from "@/lib/dates";
import { Verdict, statusColor, type Status } from "./verdict";

const BAR_W = 220;
const BAR_H = 10;
const VIEW_H = BAR_H + 4; // headroom so the last-week tick can overshoot the bar

export type WeekStats = {
  sessions: number;
  km_run: number;
  total_km: number;
  avg_wake_h: number | null;
  avg_sleep_duration_h: number | null;
};

type Row = {
  label: string;
  thisRaw: number | null;
  lastRaw: number | null;
  thisLabel: string;
  lastLabel: string;
  status: Status;
  higherIsBetter: boolean;
};

function row(
  label: string,
  thisRaw: number | null,
  lastRaw: number | null,
  format: (v: number) => string,
  higherIsBetter: boolean,
): Row {
  const thisLabel = thisRaw !== null ? format(thisRaw) : "—";
  const lastLabel = lastRaw !== null ? format(lastRaw) : "—";

  let status: Status = "neutral";
  if (thisRaw !== null && lastRaw !== null) {
    const diff = thisRaw - lastRaw;
    if (Math.abs(diff) >= 0.05) {
      const better = higherIsBetter ? diff > 0 : diff < 0;
      status = better ? "good" : "warn";
    }
  }

  return { label, thisRaw, lastRaw, thisLabel, lastLabel, status, higherIsBetter };
}

/** Horizontal bullet bar: a bar for this week, a tick for last week. */
function BulletBar({ r }: { r: Row }) {
  const scaleMax = Math.max(r.thisRaw ?? 0, r.lastRaw ?? 0, 1) * 1.15;
  const thisW = r.thisRaw !== null ? (r.thisRaw / scaleMax) * BAR_W : 0;
  const tickX = r.lastRaw !== null ? (r.lastRaw / scaleMax) * BAR_W : null;

  return (
    <div className="flex items-center gap-3">
      <span className="w-[62px] shrink-0 text-[12px] text-text-muted">
        {r.label}
      </span>
      <svg
        viewBox={`0 0 ${BAR_W} ${VIEW_H}`}
        className="flex-1"
        role="img"
        aria-label={`${r.label}: ${r.thisLabel} this week, ${r.lastLabel} last week`}
        preserveAspectRatio="none"
      >
        <rect
          x={0}
          y={2}
          width={BAR_W}
          height={BAR_H}
          rx={2}
          fill="var(--surface-2)"
        />
        <rect
          x={0}
          y={2}
          width={Math.max(thisW, 2)}
          height={BAR_H}
          rx={2}
          fill={statusColor(r.status)}
        />
        {tickX !== null && (
          <line
            x1={tickX}
            y1={0}
            x2={tickX}
            y2={VIEW_H}
            stroke="var(--text-muted)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <span className="w-[52px] shrink-0 text-right font-mono text-[13px] tabular-nums text-text">
        {r.thisLabel}
      </span>
    </div>
  );
}

export function WeekComparison({
  thisWeek,
  lastWeek,
}: {
  thisWeek: WeekStats;
  lastWeek: WeekStats;
}) {
  const sessions = row(
    "Sessions",
    thisWeek.sessions,
    lastWeek.sessions,
    (v) => String(Math.round(v)),
    true,
  );

  const rows: Row[] = [
    sessions,
    row("Km run", thisWeek.km_run, lastWeek.km_run, (v) => v.toFixed(1), true),
    row(
      "Avg wake",
      thisWeek.avg_wake_h,
      lastWeek.avg_wake_h,
      (v) => hoursToClockString(v),
      false,
    ),
    row(
      "Sleep",
      thisWeek.avg_sleep_duration_h,
      lastWeek.avg_sleep_duration_h,
      (v) => `${v.toFixed(1)}h`,
      true,
    ),
  ];

  const sentence =
    sessions.status === "neutral"
      ? sessions.lastRaw === null
        ? "No sessions last week to compare against yet."
        : "Same number of sessions as last week."
      : sessions.status === "good"
        ? `${sessions.thisLabel} sessions this week, up from ${sessions.lastLabel}.`
        : `${sessions.thisLabel} sessions this week, down from ${sessions.lastLabel}.`;

  return (
    <section className="card">
      <p className="card-title">This week vs last</p>

      <p className="glow-text mt-2 font-mono text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">
        {sessions.thisLabel}
        <span className="text-[14px] text-text-muted" style={{ fontFamily: "var(--font-sans)", textShadow: "none" }}> sessions</span>
      </p>

      <Verdict status={sessions.status} sentence={sentence} />

      <div className="mt-4 flex flex-col gap-3">
        {rows.map((r) => (
          <BulletBar key={r.label} r={r} />
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-text-muted">
        <span className="inline-block h-0.5 w-3 bg-text-muted" />
        last week
      </p>
    </section>
  );
}
