import { BASES, type DnaBase } from '@/lib/genetics/dna';
import { HELIX_PARTNER, HELIX_SEQ } from '../logic';
import { spreadAt, unzipFork } from './unzip';

/**
 * Náhradní 2D žebřík pro prohlížeče bez WebGL: stejné páry bází, stejné rozplétání jako 3D model
 * (levá část se rozestoupí), klikací příčky a při zvýraznění kostry šipky směru 5′→3′.
 */
export function HelixFallback({
  unzip,
  letters,
  backbone,
  selected,
  onSelect,
}: {
  unzip: number;
  letters: boolean;
  backbone: boolean;
  selected: number;
  onSelect: (i: number) => void;
}) {
  const n = HELIX_SEQ.length;
  const step = 22;
  const x0 = 34;
  const width = x0 * 2 + (n - 1) * step;
  const height = 240;
  const yc = height / 2;
  const fork = unzipFork(unzip, n);
  const spread = (i: number) => spreadAt(fork, i);
  const yTop = (i: number) => yc - 46 - 34 * spread(i);
  const yBot = (i: number) => yc + 46 + 34 * spread(i);
  const path = (fy: (i: number) => number) =>
    Array.from({ length: n }, (_, i) => `${i === 0 ? 'M' : 'L'}${x0 + i * step},${fy(i)}`).join(' ');
  // šipky na kostře: horní vlákno běží 5′→3′ doprava, spodní doleva
  const arrows = (fy: (i: number) => number, dir: 1 | -1) =>
    [3, 9, 15, 21, 27]
      .map((i) => {
        const x = x0 + (i + 0.5) * step;
        const y = (fy(i) + fy(i + 1)) / 2;
        return `M${x - dir * 5},${y - 6} L${x + dir * 3},${y} L${x - dir * 5},${y + 6}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="group" aria-label="Rozvinutý žebřík DNA – klikni na příčku" style={{ overflow: 'hidden' }}>
      {HELIX_SEQ.split('').map((top, i) => {
        const bottom = HELIX_PARTNER[i];
        const x = x0 + i * step;
        const a = yTop(i);
        const b = yBot(i);
        const lenTop = BASES[top as DnaBase].kind === 'purin' ? 0.56 : 0.44;
        const open = spread(i) > 0.2;
        const mid = a + (b - a) * lenTop;
        const sel = i === selected;
        return (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={`Pár ${i + 1}: ${top}–${bottom}`}
            aria-pressed={sel}
            onClick={() => onSelect(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(i);
              }
            }}
            style={{ cursor: 'pointer', opacity: backbone ? 0.3 : 1 }}
          >
            <rect x={x - 11} y={a} width={22} height={b - a} fill="transparent" />
            {sel &&
              (open ? (
                <g fill="none" strokeWidth={2} style={{ stroke: 'var(--accent)' }}>
                  <rect x={x - 9} y={a - 4} width={18} height={38} rx={6} />
                  <rect x={x - 9} y={b - 26} width={18} height={30} rx={6} />
                </g>
              ) : (
                <rect x={x - 9} y={a - 4} width={18} height={b - a + 8} rx={6} fill="none" strokeWidth={2} style={{ stroke: 'var(--accent)' }} />
              ))}
            <line x1={x} x2={x} y1={a} y2={open ? a + 30 : mid - 3} strokeWidth={sel ? 10 : 7} strokeLinecap="round" style={{ stroke: BASES[top as DnaBase].color }} />
            <line x1={x} x2={x} y1={open ? b - 22 : mid + 3} y2={b} strokeWidth={sel ? 10 : 7} strokeLinecap="round" style={{ stroke: BASES[bottom as DnaBase].color }} />
            {letters && (
              <>
                <text x={x} y={a - 10} fontSize={12} fontWeight={700} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                  {top}
                </text>
                <text x={x} y={b + 20} fontSize={12} fontWeight={700} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                  {bottom}
                </text>
              </>
            )}
          </g>
        );
      })}
      <path d={path(yTop)} fill="none" strokeWidth={backbone ? 6 : 4} strokeLinecap="round" style={{ stroke: backbone ? 'var(--ink-2)' : 'var(--backbone)' }} />
      <path d={path(yBot)} fill="none" strokeWidth={backbone ? 6 : 4} strokeLinecap="round" style={{ stroke: backbone ? 'var(--ink-2)' : 'var(--backbone)' }} />
      {backbone && (
        <g fill="none" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--accent)' }} aria-hidden="true">
          <path d={arrows(yTop, 1)} />
          <path d={arrows(yBot, -1)} />
        </g>
      )}
      <text x={8} y={yTop(0) + 4} fontSize={13} fontWeight={700} style={{ fill: 'var(--ink)' }}>
        5′
      </text>
      <text x={8} y={yBot(0) + 4} fontSize={13} fontWeight={700} style={{ fill: 'var(--ink)' }}>
        3′
      </text>
      <text x={width - 8} y={yTop(n - 1) + 4} fontSize={13} fontWeight={700} textAnchor="end" style={{ fill: 'var(--ink)' }}>
        3′
      </text>
      <text x={width - 8} y={yBot(n - 1) + 4} fontSize={13} fontWeight={700} textAnchor="end" style={{ fill: 'var(--ink)' }}>
        5′
      </text>
    </svg>
  );
}
