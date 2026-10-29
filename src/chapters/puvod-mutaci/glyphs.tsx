/** Drobné značky do SVG scén kapitoly. */

/** Blesk = tady vznikla mutace (stejná značka jako na mapě v kapitole Velký obraz). */
export function LightningGlyph({ r = 8 }: { r?: number }) {
  const k = r / 8;
  return (
    <g>
      <circle r={r} strokeWidth={1.2} style={{ fill: 'var(--highlight)', stroke: 'var(--highlight-ink)' }} />
      <path
        transform={`scale(${k * 0.95})`}
        d="M 1.5 -6.5 L -4 1 L -0.5 1 L -1.5 6.5 L 4 -1 L 0.5 -1 Z"
        style={{ fill: 'var(--highlight-ink)' }}
      />
    </g>
  );
}
