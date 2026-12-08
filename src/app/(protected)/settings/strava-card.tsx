"use client";

import { useTransition } from "react";
import { disconnectStrava } from "./actions";

export function StravaCard({
  connected,
  configured,
  athleteId,
  statusMsg,
}: {
  connected: boolean;
  configured: boolean;
  athleteId: number | null;
  statusMsg: string | null;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="card" data-sport="cycling">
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
          Strava
        </p>
      </div>

      {statusMsg && (
        <p
          className="mt-2 rounded-md px-3 py-2 text-[13px]"
          style={{
            background: statusMsg.includes("error")
              ? "color-mix(in srgb, var(--bad) 12%, transparent)"
              : "color-mix(in srgb, var(--good) 12%, transparent)",
            color: statusMsg.includes("error") ? "var(--bad)" : "var(--good)",
          }}
        >
          {statusMsg === "connected"
            ? "Strava connected successfully."
            : statusMsg.includes("error")
              ? "Could not connect Strava. Try again."
              : statusMsg}
        </p>
      )}

      {!configured ? (
        <div className="mt-3">
          <p className="text-[13px] text-text-muted">
            Strava integration is not configured yet. Add STRAVA_CLIENT_ID and
            STRAVA_CLIENT_SECRET to Vercel env vars to enable it.
          </p>
        </div>
      ) : connected ? (
        <div className="mt-3">
          <p className="text-[14px] text-text">
            Connected
            {athleteId && (
              <span className="font-mono text-[12px] text-text-muted">
                {" "}
                · athlete {athleteId}
              </span>
            )}
          </p>
          <p className="mt-1 text-[13px] text-text-muted">
            New activities sync automatically via webhook.
          </p>
          <button
            onClick={() => startTransition(() => disconnectStrava())}
            disabled={pending}
            className="mt-3 cursor-pointer rounded-md border border-border px-4 py-2 text-[13px] text-text-muted transition-colors hover:border-bad hover:text-bad disabled:opacity-50"
          >
            {pending ? "Disconnecting…" : "Disconnect Strava"}
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-[13px] text-text-muted">
            Connect your Strava account to automatically sync activities.
          </p>
          <a
            href="/api/strava/connect"
            className="mt-3 inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[14px] font-semibold transition-opacity hover:opacity-90"
            style={{
              background: "var(--signal)",
              color: "#120600",
              boxShadow:
                "0 0 18px color-mix(in srgb, var(--signal) 45%, transparent)",
            }}
          >
            Connect Strava
          </a>
        </div>
      )}
    </div>
  );
}
