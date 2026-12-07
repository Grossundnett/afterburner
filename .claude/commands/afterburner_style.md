---
description: Apply Afterburner's Panel v3 design language (approved 7 Dec 2026) to a page, component or chart
argument-hint: [what to style, e.g. "the /races page" or "review src/components/x.tsx"]
---

# Afterburner style — Panel v3

Apply the Afterburner design language to: **$ARGUMENTS**

If no target is given, audit the files changed on this branch against the rules below and list every violation with file:line. Fix nothing until I confirm.

**The visual reference is `documentation/design/panel_v3_mockup.html`.** Open it and match it. It was approved on 7 Dec 2026 as "precisely like this", so do not reinterpret it, tone it down, or "improve" it. If something in the codebase disagrees with the mockup, the mockup wins. If this file and the mockup disagree, the mockup wins, so tell me and I'll update this file.

---

## 1. Identity

A dark cockpit HUD. Near-black base, a faint Tron grid floor, hairline cards with a light-trail along the top edge, and big glowing mono numbers. Each card has exactly one accent colour, and every number has a verdict sentence. It must never look like a generic SaaS dashboard.

## 2. Colour tokens

Never inline a hex. Use `var(--x)` or Tailwind `bg-x text-x`.

| Token | Value | Meaning, and the only meaning |
|---|---|---|
| `--bg` | `#05070A` | Page background |
| `--surface` | `#0D1117` | Cards, nav |
| `--surface-2` | `#141B22` | Inputs, empty grid cells, bar tracks |
| `--border` | `#1C2530` | Hairlines, grid floor lines |
| `--text` | `#E7ECF2` | Body text, hero numbers |
| `--text-muted` | `#5E6B78` | Labels, units, axes, verdict text |
| `--accent` | `#FF2E4D` crimson | "The app itself": brand, headings, active nav, contribution grid. Rebinds per sport |
| `--signal` | `#FF7A1A` ember | Targets, goals, today, Log today, Target race. Never decorative |
| `--good` / `--warn` / `--bad` | `#4ADE80` / `#FBBF24` / `#F87171` | Verdict dots and readiness values only |

**Sports** (set `data-sport="…"` on the card and never colour by hand):

| Sport | Colour |
|---|---|
| run | `#A3E635` lime |
| cycling | `#2DB1FF` |
| swim | `#4ECDC4` |
| gym | `#A78BFA` |
| body | `#8FA3B8` |
| discipline | `#FF4FA3` |

A new sport gets `sportAccent(slug)`. Crimson and ember are never sport colours.

Run moved from orange to lime in v3, because orange was indistinguishable from `--signal`.

## 3. Type

These fonts are part of the approved look. Don't swap them.

- **Words:** `"Segoe UI", system-ui, ui-sans-serif, sans-serif`
- **Numbers:** `"Cascadia Mono", ui-monospace, Menlo, monospace` with `font-variant-numeric: tabular-nums`. Self-host Cascadia Mono (OFL) with `next/font/local` so phones show the same digits as Windows.
- Every number, date and code is mono: hero values, axis labels, the date range, percentages, "WAKE TARGET 07:00".

| Role | Size and style |
|---|---|
| Page title | 26px, weight 650, tracking -0.01em, `.glow` |
| Sub line under title | 12px mono, uppercase, tracking .04em, muted (e.g. `08 SEP — 07 DEC 2026`) |
| Card title | 11px, uppercase, tracking .14em, muted, preceded by a 6×6 accent square with radius 1 and glow `0 0 6px var(--accent)` |
| Hero number | 34px mono, weight 600, tracking -0.02em, `.glow` |
| Unit next to a hero number | 14px **sans**, muted, 4px left margin, **no glow** |
| Verdict | 13px muted, with an 8px status dot before it |
| Body | 14px / 1.45 |

## 4. Exact CSS (copy, don't approximate)

```css
/* Glow — headings, hero numbers, brand wordmark, active nav only */
.glow { text-shadow: 0 0 1px color-mix(in srgb, var(--accent) 85%, transparent),
                     0 0 14px color-mix(in srgb, var(--accent) 55%, transparent); }

/* Tron grid floor — fixed, fades out below the top of the viewport */
body::before { content:""; position:fixed; inset:0; pointer-events:none;
  background-image: linear-gradient(var(--border) 1px, transparent 1px),
                    linear-gradient(90deg, var(--border) 1px, transparent 1px);
  background-size: 40px 40px; opacity: .35;
  mask-image: radial-gradient(ellipse 90% 60% at 50% 0%, #000 30%, transparent 75%); }

/* Card — flat, no shadow; light-trail on the top edge in the card's accent */
.card { position:relative; background:var(--surface); border:1px solid var(--border);
        border-radius:10px; padding:16px; overflow:hidden; }
.card::before { content:""; position:absolute; top:0; left:16px; right:16px; height:1px;
  background: linear-gradient(90deg, transparent, var(--accent), transparent); opacity:.9; }
```

Allowed glows (static shadows only):

- **Active nav:** `linear-gradient(90deg, accent 14%, transparent)` background, plus a 2px left bar with `box-shadow: 0 0 8px var(--accent)`.
- **Log today:** solid `--signal` fill, text `#120600`, `box-shadow: 0 0 18px` signal at 45%.
- **Chart lines:** `filter: drop-shadow(0 0 4px var(--accent))`.
- **Latest bar** in a bar chart: full opacity plus `drop-shadow(0 0 6px)`. All other bars at 55% opacity.
- **Contribution grid:** intensity is `color-mix(in srgb, var(--accent) N%, var(--surface-2))`. The top step gets `box-shadow: 0 0 6px` accent at about 53%. Today gets a 2px `--signal` outline with 1px offset.
- **Progress bars:** a 6px track in `--surface-2`, and a fill gradient from signal at 50% to signal at 100%, glowing.

Nothing else glows. Never put glow on body text, verdicts or units.

## 5. Layout

- Desktop: a 168px sidebar with a translucent surface (85%) and `backdrop-filter: blur(6px)`. Content padding 28px, max width 920px, gap 20px.
- Sidebar, top to bottom: brand (logo + glowing 12px uppercase wordmark, tracking .16em), nav, then Log today.
- Mobile: single column, 60px bottom nav with Log today in ember, and content gets `pb-[76px]`.
- Panel order:
  1. Header row: title + date sub-line on the left, `WAKE TARGET 07:00` on the right.
  2. **HUD strip** in three columns at `1.3fr 1fr 1fr`: Target race (signal accent), Streak, This week.
  3. Contribution grid, full width.
  4. Sport cards in two columns.
- Card anatomy is always **title → hero number + unit → verdict → chart/bar**.
- The Target race card adds:
  - "Name · Distance · readiness **N/100**", with the score coloured by verdict.
  - A signal progress bar.
  - A mono row of per-discipline percentages, each in its sport colour (`SWIM 18%  BIKE 61%  RUN 74%`).
- A card with no data still renders and says so.

## 6. Charts

Hand-rolled inline SVG Server Components. No chart libraries and no client JS.

- **Line:** 2px, round caps, full accent, glowing. Area: one `<linearGradient>` from accent 22% to 0%.
- **Points:** r = 3.5, accent fill, 2px `--bg` stroke ring.
- **Goals/targets:** dashed `4 4`, 1.2–1.5px `--signal`, labelled at the right end in 10px mono muted.
- **Axis text:** 10px mono muted. Pace axes are inverted, labelled `faster ↑`.
- x is scaled by date, not array index. Break lines over gaps. Every chart has a `<title>`. Label values on the chart, because there are no hover tooltips.

## 7. Brand mark

```svg
<svg viewBox="0 0 32 32" aria-label="Afterburner">
  <defs><linearGradient id="fl" x1="0" x2="1">
    <stop offset="0" stop-color="#FF7A1A" stop-opacity=".2"/><stop offset="1" stop-color="#FF2E4D"/>
  </linearGradient></defs>
  <path d="M3 9 L12 12 L12 20 L3 23 Z" fill="none" stroke="#5E6B78" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M13 12 C20 12 24 14 30 16 C24 18 20 20 13 20 Z" fill="url(#fl)"/>
  <path d="M13 14.5 C18 14.5 21 15.2 25 16 C21 16.8 18 17.5 13 17.5 Z" fill="#FFE3E8" opacity=".85"/>
</svg>
```

The nozzle is muted and the flame goes ember to crimson with a pale core. Sizes: 26px in the sidebar, 64px on login. The PWA icons (192, 512, maskable) use the same mark on `#05070A`. The SVG may use literal hex. It is the only exception.

## 8. Motion

One-shot entrances only (`.grid-cell-in`, `.mark-in`, `.bar-fill`), using transform and opacity, inside `prefers-reduced-motion: no-preference`. No loops, no pulsing glow, no spinners where a skeleton fits.

## 9. Voice

Short and numeric: "+4.1 on last week", "12 s faster than a month ago", "Longest ride 38 km, race leg 20 km". No praise without a number, and no emoji. Errors say what failed and what to do.

## 10. Checklist before you finish

- [ ] Side by side with `documentation/design/panel_v3_mockup.html`, it looks the same.
- [ ] No inline hex (except the brand SVG). Each colour is used only for its one meaning.
- [ ] Numbers are in Cascadia Mono. Hero numbers glow and units don't.
- [ ] Every card has the light-trail and a title with a glowing square.
- [ ] Grid floor is visible behind content, and the nav sits above it.
- [ ] Empty and error states are rendered.
- [ ] Works at 360px, and the bottom nav doesn't cover content.
- [ ] Reduced-motion users see the final state.
- [ ] Server Component unless interactivity truly needs the client.
