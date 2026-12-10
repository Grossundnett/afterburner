"use client";

import { useState, useTransition } from "react";
import { exportAllData, deleteAccount } from "./actions";

export function DataCard() {
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  function handleExport() {
    startTransition(async () => {
      try {
        const json = await exportAllData();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `afterburner-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setStatus("Export downloaded.");
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Export failed.");
      }
    });
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startTransition(async () => {
      try {
        await deleteAccount();
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Delete failed.");
        setConfirmDelete(false);
      }
    });
  }

  return (
    <div className="card" data-sport="body">
      <h2 className="card-title">Your data</h2>

      <div className="mt-3 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleExport}
          disabled={isPending}
          className="w-full rounded-md bg-[var(--surface-2)] px-4 py-2.5 font-mono text-[13px] text-[var(--text)] transition-colors hover:bg-[var(--border)]"
        >
          {isPending ? "Exporting…" : "Export all data (JSON)"}
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className={`w-full rounded-md px-4 py-2.5 font-mono text-[13px] transition-colors ${
            confirmDelete
              ? "bg-[var(--bad)] text-white"
              : "bg-[var(--surface-2)] text-[var(--bad)] hover:bg-[var(--border)]"
          }`}
        >
          {confirmDelete
            ? isPending
              ? "Deleting…"
              : "Confirm: delete everything"
            : "Delete my account and data"}
        </button>

        {confirmDelete && !isPending && (
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="font-mono text-[12px] text-[var(--text-muted)]"
          >
            Cancel
          </button>
        )}

        {status && (
          <p className="font-mono text-[12px] text-[var(--text-muted)]">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
