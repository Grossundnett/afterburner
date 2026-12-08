"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function UpdateFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const showP3 = params.get("p3") === "1";

  function toggle() {
    const next = new URLSearchParams(params.toString());
    if (showP3) {
      next.delete("p3");
    } else {
      next.set("p3", "1");
    }
    router.replace(`/updates?${next.toString()}`);
  }

  return (
    <button
      onClick={toggle}
      className="rounded-md border px-3 py-1.5 text-[12px] font-mono uppercase tracking-wide transition-colors"
      style={{
        borderColor: showP3 ? "var(--accent)" : "var(--border)",
        color: showP3 ? "var(--text)" : "var(--text-muted)",
        background: showP3 ? "color-mix(in srgb, var(--accent) 10%, transparent)" : "transparent",
      }}
    >
      Include P3
    </button>
  );
}
