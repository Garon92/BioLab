import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import s from './chromozomy.module.css';

export interface ChromBar {
  key: string;
  label: string;
  value: number;
  highlight?: boolean;
  /** doplněk do bublinové nápovědy */
  note?: string;
}

const TIP_W = 210;

/** Pěkný krok osy (1, 2, 2,5 nebo 5 × 10ⁿ), aby vyšlo zhruba 4–6 čar mřížky. */
function niceStep(max: number): number {
  if (max <= 0) return 1;
  const raw = max / 5;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

/**
 * Sloupcový graf všech 24 chromozomů. Vychází ze sdíleného BarChart (stejný vzhled), ale popisky
 * má u každého sloupce (na úzké obrazovce střídavě ve dvou řádcích) a umí sloupce plynule přeřadit.
 */
export function ChromBars({
  bars,
  format,
  axisFormat,
  ariaLabel,
  yLabel,
  sorted,
  reference,
  height = 250,
}: {
  bars: readonly ChromBar[];
  format: (v: number) => string;
  axisFormat?: (v: number) => string;
  ariaLabel: string;
  yLabel: string;
  sorted: boolean;
  /** vodorovná čárkovaná značka (např. průměr) */
  reference?: { value: number; label: string };
  height?: number;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  // klávesnice: celý graf je jedna zastávka Tabu, mezi sloupci se chodí šipkami (jinak 24 zastávek)
  const [tabKey, setTabKey] = useState<string | null>(null);
  const barRefs = useRef(new Map<string, SVGGElement | null>());
  const reduced = useReducedMotionPref();
  const width = Math.max(260, size.width || 600);
  const n = bars.length;
  const left = 42;
  const right = 6;
  const innerW = width - left - right;
  const band = innerW / Math.max(1, n);
  const stagger = band < 19;
  const top = 34;
  const bottom = stagger ? 36 : 24;
  const innerH = height - top - bottom;
  const dataMax = Math.max(...bars.map((b) => b.value), reference?.value ?? 0);
  const step = niceStep(dataMax);
  const maxV = Math.ceil(dataMax / step) * step;
  const ticks = Array.from({ length: Math.round(maxV / step) + 1 }, (_, i) => i * step);
  const y = (v: number) => top + innerH - (v / maxV) * innerH;
  const barW = Math.max(4, Math.min(30, band * 0.66));
  const fmtAxis = axisFormat ?? format;
  const t = { duration: reduced ? 0 : 0.6, ease: [0.4, 0, 0.2, 1] as const };

  const order = useMemo(() => {
    const keys = bars.map((b) => b.key);
    if (!sorted) return keys;
    return [...bars].sort((a, b) => b.value - a.value).map((b) => b.key);
  }, [bars, sorted]);
  const slot = (key: string) => order.indexOf(key);
  const tabStop = tabKey !== null && order.includes(tabKey) ? tabKey : (bars.find((b) => b.highlight)?.key ?? order[0]);

  const onBarKey = (e: KeyboardEvent<SVGGElement>, key: string) => {
    const i = order.indexOf(key);
    const j =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? Math.min(order.length - 1, i + 1)
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? Math.max(0, i - 1)
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? order.length - 1
              : null;
    if (j === null) return;
    e.preventDefault();
    setTabKey(order[j]);
    barRefs.current.get(order[j])?.focus();
  };

  // hodnota nad sloupcem nesmí vylézt přes osu y ani přes pravý okraj
  const labelShift = (i: number, text: string) => {
    const w = text.length * 6.4;
    const c = left + band * i + band / 2;
    const lo = left + w / 2 + 2;
    const hi = width - right - w / 2;
    return Math.min(Math.max(c, lo), hi) - c;
  };

  /**
   * Výška hodnot nad zvýrazněnými sloupci. Na úzkém grafu se popisky sousedních sloupců podobné výšky
   * (21 a 22) překryjí – popisek vyššího sloupce pak posuneme o řádek výš, nad ten nižší. Stejně se
   * vyhnou popisku čárkované značky (průměr vpravo nad čarou), který je na místě od začátku.
   */
  const labelY = new Map<string, number>();
  const valueBoxes = bars
    .filter((b) => b.highlight)
    .map((b) => {
      const i = slot(b.key);
      const text = format(b.value);
      const half = (text.length * 6.4) / 2;
      const cx = left + band * i + band / 2 + labelShift(i, text);
      return { key: b.key, x0: cx - half, x1: cx + half, y: y(b.value) - 6 };
    });
  // popisek značky stojí vpravo; když tam překáží hodnotě zvýrazněného sloupce (X a Y na konci),
  // přesune se doleva – hodnota pak zůstane přímo nad svým sloupcem
  const refW = reference ? reference.label.length * 6.4 : 0;
  const refY = reference ? y(reference.value) - 6 : 0;
  const refHits = (x0: number, x1: number) => valueBoxes.some((v) => v.x0 < x1 + 3 && x0 < v.x1 + 3 && Math.abs(v.y - refY) < 13);
  const refLeft = !!reference && refHits(width - right - refW, width - right) && !refHits(left + 4, left + 4 + refW);
  const refX0 = refLeft ? left + 4 : width - right - refW;
  const placed: { x0: number; x1: number; y: number }[] = reference ? [{ x0: refX0, x1: refX0 + refW, y: refY }] : [];
  valueBoxes
    .sort((a, b) => b.y - a.y)
    .forEach((it) => {
      // posun nahoru může popisek přivést k jinému už umístěnému – opakuj, dokud nic nekoliduje
      for (let moved = true, guard = 0; moved && guard < 8; guard++) {
        moved = false;
        for (const p of placed) {
          if (it.x0 < p.x1 + 3 && p.x0 < it.x1 + 3 && Math.abs(it.y - p.y) < 13) {
            it.y = p.y - 13;
            moved = true;
          }
        }
      }
      placed.push(it);
      labelY.set(it.key, it.y);
    });

  const hovered = hover ? bars.find((b) => b.key === hover) : undefined;
  const tipX = hovered ? left + band * slot(hovered.key) + band / 2 : 0;
  const tipY = hovered ? y(hovered.value) : 0;

  return (
    <div className="bl-chart" ref={ref}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`${ariaLabel}. Mezi sloupci se pohybuj šipkami.`}>
        <text x={4} y={13} fontSize={11} style={{ fill: 'var(--ink-3)' }}>
          {yLabel}
        </text>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={left} x2={width - right} y1={y(v)} y2={y(v)} strokeWidth={1} style={{ stroke: i === 0 ? 'var(--axis)' : 'var(--grid)' }} />
            <text x={left - 7} y={y(v) + 4} fontSize={11} textAnchor="end" className="tabular" style={{ fill: 'var(--ink-3)' }}>
              {fmtAxis(v)}
            </text>
          </g>
        ))}
        {bars.map((b) => {
          const i = slot(b.key);
          const yy = y(b.value);
          const h = top + innerH - yy;
          const active = hover === b.key;
          const labelRow = stagger && i % 2 === 1 ? 1 : 0;
          return (
            <motion.g
              key={b.key}
              ref={(el: SVGGElement | null) => {
                barRefs.current.set(b.key, el);
              }}
              initial={false}
              animate={{ x: left + band * i }}
              transition={t}
              onMouseEnter={() => setHover(b.key)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => {
                setHover(b.key);
                setTabKey(b.key);
              }}
              onBlur={() => setHover(null)}
              onKeyDown={(e: KeyboardEvent<SVGGElement>) => onBarKey(e, b.key)}
              tabIndex={b.key === tabStop ? 0 : -1}
              role="img"
              aria-label={`chromozom ${b.label}: ${format(b.value)}`}
              className={s.barGroup}
            >
              <rect x={0} y={top} width={band} height={innerH} fill="transparent" />
              {/* barvu a průhlednost nese obyčejné <g> (výplň se v SVG dědí); motion.rect si styl při změně nepřepočítá */}
              <g
                style={{
                  fill: b.highlight ? 'var(--accent)' : 'var(--ink-3)',
                  opacity: b.highlight ? 1 : hover === null || active ? 0.42 : 0.28,
                  transition: 'opacity 120ms',
                }}
              >
                <motion.rect
                  x={(band - barW) / 2}
                  width={barW}
                  rx={Math.min(4, barW / 2)}
                  initial={false}
                  animate={{ y: yy, height: Math.max(0, h) }}
                  transition={t}
                />
              </g>
              {b.highlight && (
                <motion.text
                  x={band / 2 + labelShift(i, format(b.value))}
                  initial={false}
                  animate={{ y: labelY.get(b.key) ?? yy - 6 }}
                  transition={t}
                  fontSize={11}
                  textAnchor="middle"
                  className="tabular"
                  // obrys v barvě pozadí, ať je hodnota čitelná i přes čáru průměru
                  style={{ fill: 'var(--ink)', fontWeight: 650, stroke: 'var(--surface)', strokeWidth: 3, strokeLinejoin: 'round', paintOrder: 'stroke' }}
                >
                  {format(b.value)}
                </motion.text>
              )}
              <text
                x={band / 2}
                y={top + innerH + 15 + labelRow * 12}
                fontSize={stagger ? 10.5 : 11.5}
                textAnchor="middle"
                style={{ fill: b.highlight ? 'var(--accent)' : 'var(--ink-2)', fontWeight: b.highlight ? 750 : 500 }}
              >
                {b.label}
              </text>
            </motion.g>
          );
        })}
        {reference && (
          <g pointerEvents="none">
            <line x1={left} x2={width - right} y1={y(reference.value)} y2={y(reference.value)} strokeWidth={1.5} strokeDasharray="5 4" style={{ stroke: 'var(--ink)' }} />
            <text
              x={refLeft ? left + 4 : width - right}
              y={refY}
              fontSize={11}
              textAnchor={refLeft ? 'start' : 'end'}
              style={{ fill: 'var(--ink)', stroke: 'var(--surface)', strokeWidth: 3, strokeLinejoin: 'round', paintOrder: 'stroke' }}
            >
              {reference.label}
            </text>
          </g>
        )}
      </svg>
      {hovered && (
        <div className="bl-chart__tip" style={{ left: Math.min(Math.max(tipX, TIP_W / 2 + 2), width - TIP_W / 2 - 2), top: tipY, width: TIP_W, whiteSpace: 'normal' }}>
          <strong>chromozom {hovered.label}</strong>: {format(hovered.value)}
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
