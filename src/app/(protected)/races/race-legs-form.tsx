"use client";

import { useState, useTransition } from "react";
import { setRaceLegs } from "./actions";

export function RaceLegsForm({
  raceId,
  swimM,
  bikeM,
  runM,
}: {
  raceId: string;
  swimM: number | null;
  bikeM: number | null;
  runM: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [swim, setSwim] = useState(swimM != null ? String(swimM / 1000) : "");
  const [bike, setBike] = useState(bikeM != null ? String(bikeM / 1000) : "");
  const [run, setRun] = useState(runM != null ? String(runM / 1000) : "");
  const [pending, startTransition] = useTransition();

  if (!open) {
    const hasLegs = swimM != null || bikeM != null || runM != null;
    return (
      <button
        onClick={() => setOpen(true)}
        className="cursor-pointer text-[12px] text-text-muted underline underline-offset-4 transition-colors hover:text-text"
      >
        {hasLegs ? "Edit distances" : "Set race distances"}
      </button>
    );
  }

  function save() {
    startTransition(async () => {
      const s = swim.trim() ? Math.round(parseFloat(swim) * 1000) : null;
      const b = bike.trim() ? Math.round(parseFloat(bike) * 1000) : null;
      const r = run.trim() ? Math.round(parseFloat(run) * 1000) : null;
      await setRaceLegs(raceId, s, b, r);
      setOpen(false);
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-end gap-2 rounded-md border border-border p-3">
      <label className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-wide text-text-muted">
          Swim (km)
        </span>
        <input
          type="number"
          step="0.1"
          value={swim}
          onChange={(e) => setSwim(e.target.value)}
          className="w-[72px] rounded border border-border bg-surface-2 px-2 py-1 font-mono text-[13px] text-text"
          placeholder="0.75"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-wide text-text-muted">
          Bike (km)
        </span>
        <input
          type="number"
          step="0.1"
          value={bike}
          onChange={(e) => setBike(e.target.value)}
          className="w-[72px] rounded border border-border bg-surface-2 px-2 py-1 font-mono text-[13px] text-text"
          placeholder="20"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-wide text-text-muted">
          Run (km)
        </span>
        <input
          type="number"
          step="0.1"
          value={run}
          onChange={(e) => setRun(e.target.value)}
          className="w-[72px] rounded border border-border bg-surface-2 px-2 py-1 font-mono text-[13px] text-text"
          placeholder="5"
        />
      </label>
      <button
        onClick={save}
        disabled={pending}
        className="cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{ background: "var(--signal)", color: "#120600" }}
      >
        {pending ? "Saving…" : "Save"}
      </button>
      <button
        onClick={() => setOpen(false)}
        className="cursor-pointer text-[12px] text-text-muted underline underline-offset-4"
      >
        Cancel
      </button>
    </div>
  );
}
