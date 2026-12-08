"use client";

import { useTransition } from "react";
import { targetRace, followRace, unfollowRace } from "./actions";

interface Props {
  raceId: string;
  currentStatus: string | null;
  isTarget: boolean;
}

export function RaceActions({ raceId, currentStatus, isTarget }: Props) {
  const [pending, startTransition] = useTransition();

  function handleTarget() {
    startTransition(() => targetRace(raceId));
  }

  function handleInterested() {
    startTransition(() => followRace(raceId));
  }

  function handleUnfollow() {
    startTransition(() => unfollowRace(raceId));
  }

  if (isTarget) {
    return (
      <div className="flex items-center gap-2">
        <span
          className="rounded-md px-3 py-1.5 text-[12px] font-semibold"
          style={{
            background:
              "color-mix(in srgb, var(--signal) 20%, transparent)",
            color: "var(--signal)",
          }}
        >
          Targeted
        </span>
        <button
          type="button"
          onClick={handleUnfollow}
          disabled={pending}
          className="rounded-md border border-border px-3 py-1.5 text-[12px] text-text-muted transition-colors hover:text-text disabled:opacity-50"
        >
          Remove
        </button>
      </div>
    );
  }

  if (currentStatus === "interested") {
    return (
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-surface-2 px-3 py-1.5 text-[12px] text-text-muted">
          Following
        </span>
        <button
          type="button"
          onClick={handleTarget}
          disabled={pending}
          className="rounded-md border border-border px-3 py-1.5 text-[12px] font-medium text-signal transition-colors hover:border-signal disabled:opacity-50"
        >
          Target this race
        </button>
        <button
          type="button"
          onClick={handleUnfollow}
          disabled={pending}
          className="rounded-md border border-border px-3 py-1.5 text-[12px] text-text-muted transition-colors hover:text-text disabled:opacity-50"
        >
          Unfollow
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleTarget}
        disabled={pending}
        className="rounded-md border border-border px-3 py-1.5 text-[12px] font-medium text-signal transition-colors hover:border-signal disabled:opacity-50"
      >
        Target this race
      </button>
      <button
        type="button"
        onClick={handleInterested}
        disabled={pending}
        className="rounded-md border border-border px-3 py-1.5 text-[12px] text-text-muted transition-colors hover:text-text disabled:opacity-50"
      >
        Interested
      </button>
    </div>
  );
}
