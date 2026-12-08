"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface Props {
  sportOptions: string[];
  stateOptions: string[];
  currentSport: string | null;
  currentRegion: string | null;
  showUnverified: boolean;
}

export function RaceFilters({
  sportOptions,
  stateOptions,
  currentSport,
  currentRegion,
  showUnverified,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`/races?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="rounded-md border border-border bg-surface-2 px-3 py-1.5 text-[12px] text-text-muted"
        value={currentSport ?? ""}
        onChange={(e) => setParam("sport", e.target.value || null)}
      >
        <option value="">All sports</option>
        {sportOptions.map((s) => (
          <option key={s} value={s}>
            {s.replace(/-/g, " ")}
          </option>
        ))}
      </select>

      <select
        className="rounded-md border border-border bg-surface-2 px-3 py-1.5 text-[12px] text-text-muted"
        value={currentRegion ?? ""}
        onChange={(e) => setParam("region", e.target.value || null)}
      >
        <option value="">All regions</option>
        {stateOptions.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-1.5 text-[12px] text-text-muted">
        <input
          type="checkbox"
          checked={showUnverified}
          onChange={(e) =>
            setParam("unverified", e.target.checked ? "1" : null)
          }
          className="accent-signal"
        />
        Show unverified
      </label>
    </div>
  );
}
