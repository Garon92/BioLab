import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useReducedMotionPref } from '@/lib/hooks';
import type { PedSex } from './layout';
import s from './rodokmen.module.css';

/**
 * Kreslení rodokmenu podle standardních značek: čtverec = muž, kruh = žena, kosočtverec =
 * pohlaví neurčeno, plná výplň = vlastnost se projevuje, tečka = přenašeč. Pozice dodává
 * `layoutPedigree` (nebo ruční rozvržení). Sdílí ho i kapitola Zvláštní případy dědičnosti.
 */

export interface ChartPerson {
  id: string;
  x: number;
  y: number;
  sex: PedSex;
  /** CSS barva plné výplně; null = prázdný symbol */
  fill?: string | null;
  fillOpacity?: number;
  /** barva tečky přenašeče */
  dot?: string | null;
  /** barva zvýrazňujícího prstence */
  ring?: string | null;
  /** čárkovaný prstenec (např. zakladatel, na kterého jde kliknout) */
  dashedRing?: string | null;
  dim?: boolean;
  /** silnější obrys */
  strong?: boolean;
  /** text pod symbolem (víc řádků = pole) */
  label?: string | readonly string[];
  /** druhý řádek – genotyp apod. */
  sublabel?: ReactNode;
  sublabelColor?: string;
  ariaLabel: string;
  /** odkud nový člověk „přijede“ (animace vzniku) */
  from?: { x: number; y: number };
  /** libovolný obsah nad symbolem (souřadnice vztažené ke středu symbolu) */
  overlay?: ReactNode;
}

export interface ChartLine {
  id: string;
  d: string;
  /** barva zvýraznění; jinak běžná linka */
  color?: string | null;
  width?: number;
  dim?: boolean;
  dash?: string;
  /** zpoždění vykreslení zvýraznění (s) */
  delay?: number;
}

export interface PedigreeChartProps {
  width: number;
  height: number;
  /** velikost symbolu */
  size: number;
  people: readonly ChartPerson[];
  lines: readonly ChartLine[];
  /** zvýrazněné cesty nad běžnými linkami (vykreslí se animovaně) */
  highlights?: readonly ChartLine[];
  genLabels?: readonly { y: number; label: string }[];
  ariaLabel: string;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  /** vybraný člověk: na něm je zastávka klávesy Tab (jinak na posledním navštíveném, nebo prvním) */
  selectedId?: string | null;
  /** posun celého stromu vodorovně (vycentrování v širším plátně) */
  offsetX?: number;
  /** obsah navíc (nad vším ostatním) v souřadnicích stromu */
  children?: ReactNode;
  /** popisky pod symboly menším písmem */
  compactLabels?: boolean;
  /** zvětšení celého plátna (viewBox zůstává v jednotkách rozvržení) */
  scale?: number;
  /**
   * zvětšení popisků (čísla lidí, genotypy, generace) vůči symbolům – na úzkém displeji, kde je
   * celý strom zmenšený, aby písmo zůstalo čitelné
   */
  textScale?: number;
}

const EASE = [0.2, 0.7, 0.2, 1] as const;

export function Symbol({
  sex,
  size,
  fill,
  fillOpacity = 1,
  dot,
  strong,
}: {
  sex: PedSex;
  size: number;
  fill?: string | null;
  fillOpacity?: number;
  dot?: string | null;
  strong?: boolean;
}) {
  const h = size / 2;
  const style = {
    fill: fill ?? 'var(--surface)',
    fillOpacity: fill ? fillOpacity : 1,
    stroke: strong ? 'var(--ink)' : 'var(--ink-2)',
  };
  const sw = strong ? 2.4 : 1.7;
  return (
    <>
      {fill && fillOpacity < 1 && <SymbolShape sex={sex} size={size} style={{ fill: 'var(--surface)' }} />}
      <SymbolShape sex={sex} size={size} style={style} strokeWidth={sw} />
      {dot && <circle r={Math.max(3.2, h * 0.32)} style={{ fill: dot }} />}
    </>
  );
}

export function SymbolShape({
  sex,
  size,
  style,
  strokeWidth = 0,
  inflate = 0,
  dash,
}: {
  sex: PedSex;
  size: number;
  style: React.CSSProperties;
  strokeWidth?: number;
  inflate?: number;
  dash?: string;
}) {
  const h = size / 2 + inflate;
  if (sex === 'M')
    return <rect x={-h} y={-h} width={h * 2} height={h * 2} rx={2.5 + inflate * 0.6} strokeWidth={strokeWidth} strokeDasharray={dash} style={style} />;
  if (sex === 'F') return <circle r={h} strokeWidth={strokeWidth} strokeDasharray={dash} style={style} />;
  const d = h * 1.18;
  return <polygon points={`0,${-d} ${d},0 0,${d} ${-d},0`} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" style={style} />;
}

export function PedigreeChart({
  width,
  height,
  size,
  people,
  lines,
  highlights = [],
  genLabels = [],
  ariaLabel,
  onHover,
  onSelect,
  selectedId = null,
  offsetX = 0,
  children,
  compactLabels = false,
  scale = 1,
  textScale = 1,
}: PedigreeChartProps) {
  const reduced = useReducedMotionPref();
  const dur = reduced ? 0 : 0.55;
  const half = size / 2;
  const labelSize = (compactLabels ? 10.5 : 11) * textScale;
  const lineGap = (compactLabels ? 11.5 : 12.5) * textScale;
  /** účaří prvního řádku popisku pod symbolem */
  const labelTop = half + 6 + labelSize;

  // klávesnice: rodokmen je jedna zastávka Tabu, mezi lidmi se chodí šipkami k nejbližšímu
  // člověku daným směrem (fokus jen ukáže náhled), Enter nebo mezerník vybere
  const [rove, setRove] = useState<string | null>(null);
  const refs = useRef(new Map<string, SVGGElement>());
  const has = (id: string | null): id is string => id !== null && people.some((p) => p.id === id);
  const first = people.length ? people.reduce((a, b) => (b.y < a.y - 1 || (Math.abs(b.y - a.y) <= 1 && b.x < a.x) ? b : a)).id : null;
  const tabStop = has(rove) ? rove : has(selectedId) ? selectedId : first;

  const nearest = (from: ChartPerson, key: string): ChartPerson | null => {
    let best: ChartPerson | null = null;
    let bestScore = Infinity;
    for (const q of people) {
      if (q.id === from.id) continue;
      const dx = q.x - from.x;
      const dy = q.y - from.y;
      // hlavní směr musí sedět; napříč se trestá víc, ať šipka drží řádek (generaci) nebo sloupec
      const main = key === 'ArrowRight' ? dx : key === 'ArrowLeft' ? -dx : key === 'ArrowDown' ? dy : -dy;
      const cross = key === 'ArrowRight' || key === 'ArrowLeft' ? Math.abs(dy) : Math.abs(dx);
      if (main <= 1) continue;
      const score = main + 2.5 * cross;
      if (score < bestScore) {
        bestScore = score;
        best = q;
      }
    }
    return best;
  };

  const onKey = (p: ChartPerson) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(p.id);
      return;
    }
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const sorted = [...people].sort((a, b) => a.y - b.y || a.x - b.x);
    const target = e.key === 'Home' ? sorted[0] : e.key === 'End' ? sorted[sorted.length - 1] : nearest(p, e.key);
    if (!target) return;
    setRove(target.id);
    refs.current.get(target.id)?.focus();
  };

  return (
    <svg
      className={s.pedSvg}
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      role="group"
      aria-label={onSelect ? `${ariaLabel} – mezi lidmi se pohybuješ šipkami, Enter vybere` : ariaLabel}
      onMouseLeave={() => onHover?.(null)}
    >
      <g transform={`translate(${offsetX} 0)`}>
        {genLabels.map((g) => (
          <text key={g.label} x={7} y={g.y + 4 * Math.min(1.25, textScale)} fontSize={12 * Math.min(1.25, textScale)} className={s.genLabel}>
            {g.label}
          </text>
        ))}
        <g>
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.path
                key={l.id}
                initial={{ opacity: 0, d: l.d }}
                animate={{ opacity: l.dim ? 0.3 : 1, d: l.d }}
                exit={{ opacity: 0, transition: { duration: dur * 0.4 } }}
                transition={{ duration: dur, ease: EASE }}
                fill="none"
                strokeWidth={l.width ?? 1.6}
                strokeDasharray={l.dash}
                strokeLinecap="round"
                style={{ stroke: l.color ?? 'var(--line-strong)' }}
              />
            ))}
          </AnimatePresence>
        </g>
        <g>
          <AnimatePresence>
            {highlights.map((l) => (
              <motion.path
                key={`${l.id}|${l.d}`}
                d={l.d}
                initial={{ pathLength: reduced ? 1 : 0, opacity: 1 }}
                animate={{ pathLength: 1, opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
                transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : l.delay ?? 0, ease: EASE }}
                fill="none"
                strokeWidth={l.width ?? 3.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: l.color ?? 'var(--accent)' }}
              />
            ))}
          </AnimatePresence>
        </g>
        <AnimatePresence initial={false}>
          {people.map((p) => {
            const labelLines = p.label === undefined ? [] : typeof p.label === 'string' ? [p.label] : p.label;
            const start = p.from ?? { x: p.x, y: p.y - 10 };
            return (
              <motion.g
                key={p.id}
                initial={{ x: start.x, y: start.y, opacity: 0 }}
                animate={{ x: p.x, y: p.y, opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: dur * 0.4 } }}
                transition={{ duration: dur, ease: EASE }}
              >
                <g
                  className={onSelect ? s.person : undefined}
                  role={onSelect ? 'button' : 'img'}
                  tabIndex={onSelect ? (p.id === tabStop ? 0 : -1) : undefined}
                  ref={(el) => {
                    if (el) refs.current.set(p.id, el);
                    else refs.current.delete(p.id);
                  }}
                  aria-label={p.ariaLabel}
                  onClick={
                    onSelect
                      ? () => {
                          setRove(p.id);
                          onSelect(p.id);
                        }
                      : undefined
                  }
                  onKeyDown={onSelect ? onKey(p) : undefined}
                  onMouseEnter={onHover ? () => onHover(p.id) : undefined}
                  onFocus={onHover ? () => onHover(p.id) : undefined}
                  onBlur={onHover ? () => onHover(null) : undefined}
                >
                  <rect x={-half - 9} y={-half - 9} width={size + 18} height={size + 18 + labelLines.length * 6 * textScale} fill="transparent" />
                  <g className={s.focusRing}>
                    <SymbolShape sex={p.sex} size={size} inflate={9} strokeWidth={2} dash="4 3" style={{ fill: 'none', stroke: 'var(--focus-ring)' }} />
                  </g>
                  {/* ztlumený člověk: značka ustoupí do pozadí, jméno zůstane čitelné (kontrast ≈ 5 : 1) */}
                  <motion.g initial={false} animate={{ opacity: p.dim ? 0.32 : 1 }} transition={{ duration: dur, ease: EASE }}>
                    {p.dashedRing && <SymbolShape sex={p.sex} size={size} inflate={3.5} strokeWidth={1.5} dash="3 2.5" style={{ fill: 'none', stroke: p.dashedRing }} />}
                    {p.ring && <SymbolShape sex={p.sex} size={size} inflate={5.5} strokeWidth={2.8} style={{ fill: 'none', stroke: p.ring }} />}
                    <Symbol sex={p.sex} size={size} fill={p.fill} fillOpacity={p.fillOpacity} dot={p.dot} strong={p.strong} />
                    {p.overlay}
                  </motion.g>
                  <motion.g initial={false} animate={{ opacity: p.dim ? 0.78 : 1 }} transition={{ duration: dur, ease: EASE }}>
                    {labelLines.map((t, i) => (
                      <text key={i} y={labelTop + i * lineGap} fontSize={labelSize} textAnchor="middle" className={s.personLabel}>
                        {t}
                      </text>
                    ))}
                    {p.sublabel !== undefined && p.sublabel !== null && (
                      <text
                        y={labelTop + labelLines.length * lineGap + 1}
                        fontSize={11 * textScale}
                        textAnchor="middle"
                        className={s.personSub}
                        style={p.sublabelColor ? { fill: p.sublabelColor } : undefined}
                      >
                        {p.sublabel}
                      </text>
                    )}
                  </motion.g>
                </g>
              </motion.g>
            );
          })}
        </AnimatePresence>
        {children}
      </g>
    </svg>
  );
}

/** Legenda značek rodokmenu (malé symboly + text). */
export function PedLegend({
  items,
}: {
  items: readonly { label: ReactNode; sex: PedSex; fill?: string | null; dot?: string | null; ring?: string | null; fillOpacity?: number }[];
}) {
  return (
    <ul className={s.pedLegend} aria-label="Legenda značek">
      {items.map((it, i) => (
        <li key={i}>
          <svg width={22} height={22} viewBox="-11 -11 22 22" aria-hidden="true">
            {it.ring && <SymbolShape sex={it.sex} size={13} inflate={3.5} strokeWidth={2} style={{ fill: 'none', stroke: it.ring }} />}
            <Symbol sex={it.sex} size={13} fill={it.fill} dot={it.dot} fillOpacity={it.fillOpacity} />
          </svg>
          <span>{it.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Genotyp jako obsah SVG <text> (horní index u genů na X). */
export function GenotypeTspans({ parts, shift = 4 }: { parts: readonly { base: string; sup?: string }[]; shift?: number }) {
  const spaced = parts.some((p) => p.sup);
  return (
    <>
      {parts.map((p, i) => (
        <tspan key={i}>
          {spaced && i > 0 ? ' ' : ''}
          {p.base}
          {p.sup && (
            <tspan fontSize="0.75em" dy={-shift}>
              {p.sup}
            </tspan>
          )}
          {p.sup && <tspan dy={shift}>{'​'}</tspan>}
        </tspan>
      ))}
    </>
  );
}
