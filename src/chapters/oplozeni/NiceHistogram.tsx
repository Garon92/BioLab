/**
 * Lokální varianta sdíleného Histogramu (src/components/BarChart.tsx) s pevnými „kulatými“ značkami osy x
 * a se zvýrazněným pásmem, kam padá 95 % hodnot. Sdílený Histogram volí krok značek podle šířky,
 * takže u 40 přihrádek vycházely popisky 5, 12, 19 % …
 */
import { useMemo, useState } from 'react';
import { useElementSize } from '@/lib/hooks';
import { formatNumber } from '@/lib/format';

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function roundedTopRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h));
  if (h <= 0) return '';
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

export function NiceHistogram({
  values,
  domain,
  bins,
  ticks,
  narrowTicks,
  formatTick,
  formatBin,
  formatRange,
  color,
  height = 210,
  markers = [],
  band,
  bandLabel,
  ariaLabel,
}: {
  values: readonly number[];
  domain: readonly [number, number];
  bins: number;
  ticks: readonly number[];
  /** řidší značky pro úzký graf */
  narrowTicks?: readonly number[];
  formatTick: (v: number) => string;
  formatBin: (v: number) => string;
  /** popisek přihrádky v nápovědě, např. „23–24 %“ (jinak „od – do“ přes formatBin) */
  formatRange?: (from: number, to: number) => string;
  color: string;
  height?: number;
  markers?: readonly { value: number; label: string }[];
  /** pásmo [od, do], které se podbarví */
  band?: readonly [number, number] | null;
  bandLabel?: string;
  ariaLabel: string;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [lo, hi] = domain;
  const counts = useMemo(() => {
    const c = new Array(bins).fill(0) as number[];
    for (const v of values) {
      const idx = Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)));
      c[idx]++;
    }
    return c;
  }, [values, lo, hi, bins]);
  const width = Math.max(240, size.width || 480);
  const margin = { top: 22, right: 12, bottom: 34, left: 40 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const top = niceMax(Math.max(1, ...counts));
  const xScale = (v: number) => margin.left + ((v - lo) / (hi - lo)) * innerW;
  const yScale = (v: number) => margin.top + innerH - (v / top) * innerH;
  const binW = innerW / bins;
  const tickList = narrowTicks && innerW < 360 ? narrowTicks : ticks;

  return (
    <div className="bl-chart" ref={ref}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
        {band && (
          <g>
            <rect
              x={xScale(Math.max(lo, band[0]))}
              y={margin.top}
              width={Math.max(0, xScale(Math.min(hi, band[1])) - xScale(Math.max(lo, band[0])))}
              height={innerH}
              style={{ fill: 'var(--highlight)', opacity: 0.45 }}
            />
            {bandLabel && (
              <text x={xScale(Math.max(lo, band[0])) + 4} y={margin.top + innerH - 6} fontSize={10.5} style={{ fill: 'var(--ink-2)' }}>
                {bandLabel}
              </text>
            )}
          </g>
        )}
        {[0, 0.5, 1].map((t, i) => (
          <g key={i}>
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={yScale(t * top)}
              y2={yScale(t * top)}
              style={{ stroke: i === 0 ? 'var(--axis)' : 'var(--grid)' }}
            />
            <text x={margin.left - 8} y={yScale(t * top) + 4} fontSize={11} textAnchor="end" style={{ fill: 'var(--ink-3)' }} className="tabular">
              {formatNumber(t * top, 0)}
            </text>
          </g>
        ))}
        {counts.map((c, i) => {
          const x = margin.left + i * binW + 0.75;
          const y = yScale(c);
          const h = margin.top + innerH - y;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={margin.left + i * binW} y={margin.top} width={binW} height={innerH} fill="transparent" />
              <path d={roundedTopRect(x, y, Math.max(1, binW - 1.5), h, 2.5)} style={{ fill: color, opacity: hover === null || hover === i ? 1 : 0.55 }} />
            </g>
          );
        })}
        {tickList.map((v) => (
          <g key={v}>
            <line x1={xScale(v)} x2={xScale(v)} y1={margin.top + innerH} y2={margin.top + innerH + 4} style={{ stroke: 'var(--axis)' }} />
            <text x={xScale(v)} y={height - margin.bottom + 18} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} className="tabular">
              {formatTick(v)}
            </text>
          </g>
        ))}
        {markers.map((m, i) => (
          <g key={i}>
            <line x1={xScale(m.value)} x2={xScale(m.value)} y1={margin.top - 8} y2={margin.top + innerH} strokeWidth={2} strokeDasharray="4 3" style={{ stroke: 'var(--ink)' }} />
            <text x={xScale(m.value) + 6} y={margin.top - 1} fontSize={11.5} style={{ fill: 'var(--ink)', fontWeight: 600 }}>
              {m.label}
            </text>
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="bl-chart__tip" style={{ left: margin.left + hover * binW + binW / 2, top: yScale(counts[hover]) }}>
          <strong>
            {formatRange
              ? formatRange(lo + ((hi - lo) * hover) / bins, lo + ((hi - lo) * (hover + 1)) / bins)
              : `${formatBin(lo + ((hi - lo) * hover) / bins)} – ${formatBin(lo + ((hi - lo) * (hover + 1)) / bins)}`}
          </strong>
          : {counts[hover]}×
        </div>
      )}
    </div>
  );
}
