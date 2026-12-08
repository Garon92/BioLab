/**
 * Ikona „klikni / klepni sem“ (ruka s ukazovákem) pro nápovědy u interaktivních kroků.
 * Kreslí se stejným tahem jako sdílené ikony (@/components Icon), aby k nim ladila.
 */
export function TapIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {/* ukazovák */}
      <path d="M10 13.5V4.8a1.7 1.7 0 0 1 3.4 0V12" />
      {/* další prsty a dlaň */}
      <path d="M13.4 11.2a1.7 1.7 0 0 1 3.4 0v1.3" />
      <path d="M16.8 12a1.7 1.7 0 0 1 3.4 0v2.8a7 7 0 0 1-7 7h-1.1a6 6 0 0 1-4.7-2.3l-2.7-3.4a1.7 1.7 0 0 1 2.6-2.2L10 15.8" />
      {/* klepnutí */}
      <path d="M6.4 4.4 4.9 3.2M6 7.8H4.2" />
    </svg>
  );
}
