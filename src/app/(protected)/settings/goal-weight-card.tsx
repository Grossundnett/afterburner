"use client";

import { useTransition, useRef, useState } from "react";
import { updateGoalWeight } from "./actions";

export function GoalWeightCard({
  currentMin,
  currentMax,
}: {
  currentMin: number | null;
  currentMax: number | null;
}) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      try {
        await updateGoalWeight(formData);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    });
  }

  return (
    <div className="card" data-sport="body">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-[6px] w-[6px] shrink-0 rounded-[1px]"
          style={{
            background: "var(--accent)",
            boxShadow: "0 0 6px var(--accent)",
          }}
          aria-hidden="true"
        />
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
          Goal weight
        </p>
      </div>

      <p className="mt-2 text-[13px] text-text-muted">
        Target range for the weight chart and projection.
      </p>

      <form ref={formRef} action={handleSubmit} className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-text-muted">
            Min kg
          </span>
          <input
            type="number"
            name="goal_min"
            step="0.1"
            min="30"
            max="300"
            defaultValue={currentMin ?? ""}
            placeholder="e.g. 64"
            className="w-24 rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-[14px] tabular-nums text-text placeholder:text-text-muted/40 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-text-muted">
            Max kg
          </span>
          <input
            type="number"
            name="goal_max"
            step="0.1"
            min="30"
            max="300"
            defaultValue={currentMax ?? ""}
            placeholder="e.g. 66"
            className="w-24 rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-[14px] tabular-nums text-text placeholder:text-text-muted/40 focus:border-accent focus:outline-none"
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded-md px-4 py-2 text-[13px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{
            background: "var(--signal)",
            color: "#120600",
            boxShadow: "0 0 18px color-mix(in srgb, var(--signal) 45%, transparent)",
          }}
        >
          {pending ? "Saving…" : "Save"}
        </button>

        {saved && (
          <span className="text-[13px] text-good">Saved</span>
        )}
        {error && (
          <span className="text-[13px] text-bad">{error}</span>
        )}
      </form>
    </div>
  );
}
