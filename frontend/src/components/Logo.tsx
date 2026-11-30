// Logo: the TenderSathi mark and wordmark.
//
// The mark is a tower crane on a blue gradient tile, lifting a tender
// document on its hook: construction, and the tenders the app works with.
// It reads on light and dark backgrounds alike, so it never changes colour;
// only the wordmark does (`inverted` for dark backgrounds).
import { useId } from "react";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  // Gradient ids must be unique on the page, since the logo can appear twice.
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="0.55" stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#172554" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* tile, with a soft shine across the top */}
      <rect width="40" height="40" rx="10" fill={`url(#${id}-tile)`} />
      <path d="M0 10a10 10 0 0 1 10-10h20a10 10 0 0 1 10 10v6C28 12 12 12 0 18z" fill={`url(#${id}-shine)`} />

      {/* tower crane: mast with lattice, cab, jib, counterweight, cables */}
      <path d="M7.5 32.5h12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <rect x="11.2" y="12" width="5" height="20.5" rx="0.6" fill="#ffffff" />
      <path
        d="M11.2 14.6l5 3.6M16.2 18.2l-5 3.6M11.2 21.8l5 3.6M16.2 25.4l-5 3.6"
        stroke="#1d4ed8"
        strokeWidth="1"
        strokeOpacity="0.55"
      />
      <path d="M11.2 12L13.7 5.5L16.2 12z" fill="#ffffff" />
      <rect x="5" y="10.4" width="29.5" height="2.8" rx="1.1" fill="#ffffff" />
      <rect x="5.6" y="13.2" width="4.4" height="4" rx="0.8" fill="#bfdbfe" />
      <path d="M13.7 5.8L33.8 10.6M13.7 5.8L6 10.6" stroke="#ffffff" strokeWidth="0.9" strokeOpacity="0.85" />
      <rect x="15.8" y="13.2" width="3.2" height="2.6" rx="0.6" fill="#93c5fd" />

      {/* trolley and cable, lifting a tender document */}
      <rect x="26.2" y="13.2" width="4" height="1.8" rx="0.5" fill="#bfdbfe" />
      <path d="M28.2 15v4.8" stroke="#ffffff" strokeWidth="1.1" />
      <path
        d="M24.2 19.6h6.4l3 3v9.4a1.2 1.2 0 0 1-1.2 1.2h-8.2a1.2 1.2 0 0 1-1.2-1.2V20.8a1.2 1.2 0 0 1 1.2-1.2z"
        fill="#ffffff"
      />
      <path d="M30.6 19.6v2.1a0.9 0.9 0 0 0 0.9 0.9h2.1z" fill="#bfdbfe" />
      <rect x="25" y="24.6" width="6" height="1.4" rx="0.7" fill="#3b82f6" />
      <rect x="25" y="27.2" width="4.6" height="1.4" rx="0.7" fill="#93c5fd" />
      <rect x="25" y="29.8" width="5.4" height="1.4" rx="0.7" fill="#93c5fd" />
    </svg>
  );
}

export default function Logo({ inverted = false, iconOnly = false }: { inverted?: boolean; iconOnly?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      {!iconOnly && (
        <span
          className={`text-[1.1875rem] leading-none font-bold tracking-tight ${inverted ? "text-white" : "text-fg"}`}
        >
          Tender
          <span className={inverted ? "text-brand-300" : "text-brand-600 dark:text-brand-400"}>Sathi</span>
        </span>
      )}
    </span>
  );
}
