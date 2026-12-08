import { useMemo, useState } from 'react';
import { useElementSize } from '@/lib/hooks';
import { formatNumber } from '@/lib/format';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** CSS barva sloupce (výchozí akcent) */
  color?: string;
  /** očekávaná hodnota – vykreslí se jako čárkovaná značka */
  expected?: number;
  /** doplňující text do bublinové nápovědy */
  note?: string;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

/** přibližná šířka znaku popisku osy x (písmo 11,5 px) */
const LABEL_CHAR_W = 6.4;
const labelWidth = (s: string) => s.length * LABEL_CHAR_W + 6;

/** Popisek do nejvýš dvou řádků tak, aby se vešel do šířky sloupce; null = nevejde se ani tak. */
function fitLabel(label: string, room: number): string[] | null {
  if (labelWidth(label) <= room) return [label];
  const words = label.split(' ');
  let best: string[] | null = null;
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const w = Math.max(...lines.map(labelWidth));
    if (w < bestW) {
      bestW = w;
      best = lines;
    }
  }
  return bestW <= room ? best : null;
}

/** „23 %“ a „24 %“ → „23–24 %“ (společná jednotka jen jednou) */
function formatRange(a: string, b: string): string {
  const unit = /[^\d]*$/.exec(a)?.[0] ?? '';
  return unit && b.endsWith(unit) ? `${a.slice(0, a.length - unit.length)}–${b}` : `${a}–${b}`;
}

function roundedTopRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h));
  if (h <= 0) return '';
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

/**
 * Jednoduchý sloupcový graf (svislé sloupce) s mřížkou, hodnotami, značkou očekávání a nápovědou.
 * Barvy sloupců z tokenů; text vždy v barvách písma, ne v barvě série.
 */
export function BarChart({
  data,
  height = 220,
  max,
  format = (v) => formatNumber(v, 1),
  axisFormat,
  ariaLabel,
  showValues = true,
  expectedLabel = 'očekávání',
  yLabel,
}: {
  data: readonly BarDatum[];
  height?: number;
  max?: number;
  format?: (v: number) => string;
  axisFormat?: (v: number) => string;
  ariaLabel: string;
  showValues?: boolean;
  expectedLabel?: string;
  /** popisek osy y nad grafem */
  yLabel?: string;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const width = Math.max(240, size.width || 480);
  const left = 44;
  const right = 8;
  const innerW = width - left - right;
  const band = innerW / Math.max(1, data.length);
  // popisky osy x: všechny, případně na dva řádky; když se nevejdou ani tak, jen každý k-tý
  const fitted = data.map((d) => fitLabel(d.label, band - 4));
  const allFit = fitted.every((l) => l !== null);
  const twoLines = allFit && fitted.some((l) => l !== null && l.length > 1);
  const labelEvery = allFit ? 1 : Math.max(1, Math.ceil(Math.max(...data.map((d) => labelWidth(d.label))) / band));
  const margin = { top: yLabel ? 30 : 20, right, bottom: twoLines ? 50 : 36, left };
  const innerH = height - margin.top - margin.bottom;
  const top = max ?? niceMax(Math.max(...data.map((d) => Math.max(d.value, d.expected ?? 0)), 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const barW = Math.max(4, Math.min(56, band * 0.62));
  const yScale = (v: number) => margin.top + innerH - (v / top) * innerH;
  const fmtAxis = axisFormat ?? format;

  const hovered = hover !== null ? data[hover] : null;
  const tipX = hover !== null ? margin.left + band * hover + band / 2 : 0;
  const tipY = hovered ? yScale(Math.max(hovered.value, hovered.expected ?? 0)) : 0;

  return (
    <div className="bl-chart" ref={ref}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
        {yLabel && (
          <text x={margin.left - 36} y={12} fontSize={11} style={{ fill: 'var(--ink-3)' }}>
            {yLabel}
          </text>
        )}
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={yScale(t)}
              y2={yScale(t)}
              style={{ stroke: i === 0 ? 'var(--axis)' : 'var(--grid)' }}
              strokeWidth={1}
            />
            <text x={margin.left - 8} y={yScale(t) + 4} fontSize={11} textAnchor="end" style={{ fill: 'var(--ink-3)' }} className="tabular">
              {fmtAxis(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = margin.left + band * i + (band - barW) / 2;
          const y = yScale(d.value);
          const h = margin.top + innerH - y;
          const active = hover === i;
          const cx = margin.left + band * i + band / 2;
          // čárkovaná značka očekávání by číslo nad sloupcem přeškrtla → číslo nad ni
          const ey = d.expected !== undefined ? yScale(d.expected) : null;
          const valueY = ey !== null && ey > y - 16 && ey < y - 2 ? ey - 6 : y - 6;
          return (
            <g
              key={d.key}
              className="bl-chart__bar"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${d.label}: ${format(d.value)}${d.expected !== undefined ? `, ${expectedLabel} ${format(d.expected)}` : ''}`}
              style={{ outline: 'none' }}
            >
              <rect x={margin.left + band * i} y={margin.top} width={band} height={innerH} fill="transparent" />
              {/* rámeček fokusu z klávesnice: celý sloupec i s popiskem */}
              <rect className="bl-chart__focus" x={margin.left + band * i + 2} y={margin.top - 2} width={band - 4} height={height - margin.top} rx={6} />
              <path
                d={roundedTopRect(x, y, barW, h, 4)}
                style={{ fill: d.color ?? 'var(--accent)', opacity: hover === null || active ? 1 : 0.55, transition: 'opacity 120ms' }}
              />
              {d.expected !== undefined && (
                <line
                  x1={x - 4}
                  x2={x + barW + 4}
                  y1={yScale(d.expected)}
                  y2={yScale(d.expected)}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  style={{ stroke: 'var(--ink)' }}
                />
              )}
              {showValues && h > 0 && (
                <text x={cx} y={valueY} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} className="tabular">
                  {format(d.value)}
                </text>
              )}
              {i % labelEvery === 0 && (
                <text x={cx} y={height - margin.bottom + 18} fontSize={11.5} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                  {(fitted[i] ?? [d.label]).map((line, k) => (
                    <tspan key={k} x={cx} dy={k === 0 ? 0 : 14}>
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hovered && (
        <div className="bl-chart__tip" style={{ left: tipX, top: tipY }}>
          <strong>{hovered.label}</strong>: {format(hovered.value)}
          {hovered.expected !== undefined && (
            <>
              <br />
              {expectedLabel}: {format(hovered.expected)}
            </>
          )}
          {hovered.note && (
            <>
              <br />
              {hovered.note}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Histogram číselných hodnot (např. podíl DNA od babičky u 500 simulovaných dětí).
 */
export function Histogram({
  values,
  domain,
  bins = 20,
  color = 'var(--accent)',
  height = 220,
  formatBin,
  ariaLabel,
  markers = [],
}: {
  values: readonly number[];
  domain: readonly [number, number];
  bins?: number;
  color?: string;
  height?: number;
  /** popisek hranice přihrádky, např. v => formatPercent(v) */
  formatBin: (v: number) => string;
  ariaLabel: string;
  /** svislé značky (např. průměr) */
  markers?: readonly { value: number; label: string }[];
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const counts = useMemo(() => {
    const c = new Array(bins).fill(0) as number[];
    const [lo, hi] = domain;
    for (const v of values) {
      const idx = Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)));
      c[idx]++;
    }
    return c;
  }, [values, domain, bins]);
  const width = Math.max(240, size.width || 480);
  const margin = { top: 20, right: 10, bottom: 34, left: 40 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const top = niceMax(Math.max(1, ...counts));
  const [lo, hi] = domain;
  const xScale = (v: number) => margin.left + ((v - lo) / (hi - lo)) * innerW;
  const yScale = (v: number) => margin.top + innerH - (v / top) * innerH;
  const binW = innerW / bins;
  const tickEvery = Math.max(1, Math.ceil(bins / Math.max(2, Math.floor(innerW / 64))));

  return (
    <div className="bl-chart" ref={ref}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
        {[0, 0.5, 1].map((t, i) => (
          <g key={i}>
            <line x1={margin.left} x2={width - margin.right} y1={yScale(t * top)} y2={yScale(t * top)} style={{ stroke: i === 0 ? 'var(--axis)' : 'var(--grid)' }} />
            <text x={margin.left - 8} y={yScale(t * top) + 4} fontSize={11} textAnchor="end" style={{ fill: 'var(--ink-3)' }} className="tabular">
              {formatNumber(t * top, 0)}
            </text>
          </g>
        ))}
        {counts.map((c, i) => {
          const x = margin.left + i * binW + 1;
          const y = yScale(c);
          const h = margin.top + innerH - y;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={margin.left + i * binW} y={margin.top} width={binW} height={innerH} fill="transparent" />
              <path d={roundedTopRect(x, y, Math.max(1, binW - 2), h, 3)} style={{ fill: color, opacity: hover === null || hover === i ? 1 : 0.55 }} />
            </g>
          );
        })}
        {Array.from({ length: bins + 1 }, (_, i) => i)
          .filter((i) => i % tickEvery === 0)
          .map((i) => {
            const v = lo + ((hi - lo) * i) / bins;
            return (
              <text key={i} x={xScale(v)} y={height - margin.bottom + 18} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} className="tabular">
                {formatBin(v)}
              </text>
            );
          })}
        {markers.map((m, i) => (
          <g key={i}>
            <line x1={xScale(m.value)} x2={xScale(m.value)} y1={margin.top - 6} y2={margin.top + innerH} strokeWidth={2} strokeDasharray="4 3" style={{ stroke: 'var(--ink)' }} />
            <text x={xScale(m.value) + 6} y={margin.top + 4} fontSize={11.5} style={{ fill: 'var(--ink)' }}>
              {m.label}
            </text>
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="bl-chart__tip" style={{ left: margin.left + hover * binW + binW / 2, top: yScale(counts[hover]) }}>
          <strong>{formatRange(formatBin(lo + ((hi - lo) * hover) / bins), formatBin(lo + ((hi - lo) * (hover + 1)) / bins))}</strong>
          : {counts[hover]}×
        </div>
      )}
    </div>
  );
}
