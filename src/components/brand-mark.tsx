/**
 * The Afterburner brand mark: nozzle + flame SVG from the style guide §7.
 * Used in the sidebar (26px) and login page (64px).
 *
 * This is the one place inline hex is allowed — the SVG's gradient colours
 * are part of the fixed brand identity, not theme tokens.
 */

export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-label="Afterburner"
    >
      <defs>
        <linearGradient id="fl" x1="0" x2="1">
          <stop offset="0" stopColor="#FF7A1A" stopOpacity=".2" />
          <stop offset="1" stopColor="#FF2E4D" />
        </linearGradient>
      </defs>
      <path
        d="M3 9 L12 12 L12 20 L3 23 Z"
        fill="none"
        stroke="#5E6B78"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13 12 C20 12 24 14 30 16 C24 18 20 20 13 20 Z"
        fill="url(#fl)"
      />
      <path
        d="M13 14.5 C18 14.5 21 15.2 25 16 C21 16.8 18 17.5 13 17.5 Z"
        fill="#FFE3E8"
        opacity=".85"
      />
    </svg>
  );
}
