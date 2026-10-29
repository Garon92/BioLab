/**
 * Schematická buňka pro diagramy dělení: membrána, volitelně jaderný obal a dělicí vřeténko.
 * Vykresluje se jako <g> do nadřazeného <svg>; obsah (chromozomy) se kreslí přes ni.
 */
export function CellShape({
  cx,
  cy,
  rx,
  ry,
  nucleus = false,
  spindle = null,
  fill = 'var(--surface-2)',
  label,
  dashed = false,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** čárkovaný jaderný obal uvnitř buňky */
  nucleus?: boolean;
  /** dělicí vřeténko: póly nahoře a dole (vertical) nebo vlevo a vpravo (horizontal) */
  spindle?: 'vertical' | 'horizontal' | null;
  fill?: string;
  label?: string;
  /** čárkovaná membrána – např. pro zanikající pólové tělísko */
  dashed?: boolean;
}) {
  const poles: [number, number][] =
    spindle === 'vertical'
      ? [
          [cx, cy - ry * 0.82],
          [cx, cy + ry * 0.82],
        ]
      : spindle === 'horizontal'
        ? [
            [cx - rx * 0.82, cy],
            [cx + rx * 0.82, cy],
          ]
        : [];
  const fibers = 7;
  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        strokeWidth={1.5}
        strokeDasharray={dashed ? '5 4' : undefined}
        style={{ fill, stroke: 'var(--line-strong)' }}
      />
      {nucleus && (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx * 0.62}
          ry={ry * 0.62}
          fill="none"
          strokeWidth={1.2}
          strokeDasharray="4 4"
          style={{ stroke: 'var(--ink-3)' }}
        />
      )}
      {poles.map(([px, py], i) => (
        <g key={i}>
          {Array.from({ length: fibers }, (_, k) => {
            const t = (k - (fibers - 1) / 2) / ((fibers - 1) / 2);
            const ex = spindle === 'vertical' ? cx + t * rx * 0.75 : cx;
            const ey = spindle === 'vertical' ? cy : cy + t * ry * 0.75;
            return (
              <line
                key={k}
                x1={px}
                y1={py}
                x2={ex}
                y2={ey}
                strokeWidth={0.8}
                style={{ stroke: 'var(--ink-3)', opacity: 0.45 }}
              />
            );
          })}
          <circle cx={px} cy={py} r={3.5} style={{ fill: 'var(--ink-3)' }} />
        </g>
      ))}
      {label && (
        <text x={cx} y={cy + ry + 16} fontSize={12} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 600 }}>
          {label}
        </text>
      )}
    </g>
  );
}
