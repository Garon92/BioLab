/**
 * Kreslené části animovaných scén: chromatida (obarvená podle původu, s alelami), spojka
 * sesterských chromatid v centromeře, buňky (membrána, jádro), vřeténko a značka chiasmatu.
 * Vzhled chromatidy odpovídá sdílenému ChromosomeGlyph; tady je ale každá chromatida samostatný
 * uzel, aby se mohla při anafázi oddělit od sestry, a barvy úseků se při crossing-overu
 * „přelévají“ od místa chiasmatu.
 */
import { useId, useMemo } from 'react';
import type { MotionValue } from 'framer-motion';
import { originAt, type Chromatid } from '@/lib/genetics/meiosis';
import { originColor } from '@/components';
import { armPath } from './geometry';
import { AnimEllipse, AnimG, AnimLink, AnimSpindle, useBound, type NodeStore, type NodeValues } from './anim';

export interface TagSpec {
  pos: number;
  allele: string;
}

/**
 * Jedna chromatida v lokálních souřadnicích: centromera v počátku, raménko p nahoru (−y).
 * Štítky alel kreslí zvlášť ChromatidTags (ve vrstvě nad chiasmaty).
 */
export function ChromatidBody({
  segments,
  length,
  width,
  centromere,
  sweep,
  instant,
  msPerPx = 4.5,
  baseDelay = 320,
  outline,
}: {
  segments: Chromatid;
  length: number;
  width: number;
  centromere: number;
  /** místa (0…1), odkud se při změně „přelévá“ barva (chiasmata) */
  sweep?: readonly number[];
  instant?: boolean;
  msPerPx?: number;
  baseDelay?: number;
  /** zvýraznění obrysu (např. rekombinantní chromatida ve výsledku) */
  outline?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cen = Math.max(0.03, Math.min(0.97, centromere));
  const pLen = cen * length;
  const qLen = (1 - cen) * length;
  const pPath = useMemo(() => armPath(width, pLen, -1), [width, pLen]);
  const qPath = useMemo(() => armPath(width, qLen, 1), [width, qLen]);
  const n = Math.max(12, Math.round(length / 2.2));

  const slices = useMemo(() => {
    const out: { a: number; b: number; origin: string; delay: number }[] = [];
    for (let i = 0; i < n; i++) {
      const a = i / n;
      const b = (i + 1) / n;
      const mid = (a + b) / 2;
      let delay = 0;
      if (sweep && sweep.length) {
        let d = 1;
        for (const s of sweep) d = Math.min(d, Math.abs(mid - s));
        delay = baseDelay + d * length * msPerPx;
      }
      out.push({ a, b, origin: originAt(segments, mid), delay });
    }
    return out;
  }, [n, segments, sweep, length, msPerPx, baseDelay]);

  const clipId = `${uid}-clip`;
  return (
    <g>
      <clipPath id={clipId}>
        <path d={pPath} />
        <path d={qPath} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {/* přesné úseky pod animovanými proužky – zakryjí švy mezi proužky */}
        {segments.map((sg, i) => (
          <rect
            key={`b${i}`}
            x={-width / 2 - 1}
            y={(sg.start - cen) * length - 0.3}
            width={width + 2}
            height={(sg.end - sg.start) * length + 0.6}
            style={{ fill: originColor(sg.origin) }}
          />
        ))}
        {slices.map((s, i) => (
          <rect
            key={i}
            x={-width / 2 - 1}
            y={(s.a - cen) * length - 0.4}
            width={width + 2}
            height={(s.b - s.a) * length + 0.8}
            style={{
              fill: originColor(s.origin),
              transition: instant ? 'none' : `fill 380ms ease ${Math.round(s.delay)}ms`,
            }}
          />
        ))}
      </g>
      <path d={pPath} fill="none" strokeWidth={outline ? 2 : 1} style={{ stroke: 'var(--ink)', strokeOpacity: outline ? 0.9 : 0.5 }} />
      <path d={qPath} fill="none" strokeWidth={outline ? 2 : 1} style={{ stroke: 'var(--ink)', strokeOpacity: outline ? 0.9 : 0.5 }} />
    </g>
  );
}

/**
 * Štítky alel jedné chromatidy (stejné lokální souřadnice jako ChromatidBody). Kreslí se ve vrstvě
 * nad značkami chiasmat, aby písmena alel nikdy nezakryl křížek ×.
 */
export function ChromatidTags({
  length,
  centromere,
  tags,
  tagRot,
  tagOpacity,
  tagR = 7,
  tagFont = 10.5,
}: {
  length: number;
  centromere: number;
  tags: readonly TagSpec[];
  /** natočení uzlu – štítky alel se otáčejí opačně, aby písmena zůstala svisle */
  tagRot?: MotionValue<number>;
  tagOpacity?: MotionValue<number>;
  tagR?: number;
  tagFont?: number;
}) {
  const cen = Math.max(0.03, Math.min(0.97, centromere));
  return (
    <g>
      {tags.map((t, i) => (
        <AlleleTag key={i} y={(t.pos - cen) * length} allele={t.allele} rot={tagRot} opacity={tagOpacity} r={tagR} font={tagFont} />
      ))}
    </g>
  );
}

/** Kulatý štítek s alelou; protiotáčí se, aby písmeno zůstalo svislé. */
function AlleleTag({
  y,
  allele,
  rot,
  opacity,
  r,
  font,
}: {
  y: number;
  allele: string;
  rot?: MotionValue<number>;
  opacity?: MotionValue<number>;
  r: number;
  font: number;
}) {
  const ref = useBound<SVGGElement>(
    [rot, opacity],
    () => {
      const o = opacity ? opacity.get() : 1;
      return {
        transform: `translate(0 ${y.toFixed(2)}) rotate(${(-(rot?.get() ?? 0)).toFixed(2)})`,
        opacity: o.toFixed(3),
        visibility: o < 0.01 ? 'hidden' : 'visible',
      };
    },
    y,
  );
  return (
    <g ref={ref}>
      <circle r={r} strokeWidth={1} style={{ fill: 'var(--surface)', stroke: 'var(--ink)', strokeOpacity: 0.45 }} />
      <text
        y={font * 0.36}
        textAnchor="middle"
        fontSize={font}
        fontWeight={700}
        style={{ fill: 'var(--ink)', fontFamily: 'var(--font-mono)' }}
      >
        {allele}
      </text>
    </g>
  );
}

/** Spojka sesterských chromatid v centromeře (kohezin) – kreslí se přes obě sestry. */
export function KnobShape({ span, width }: { span: number; width: number }) {
  const h = width * 0.42;
  const len = span + width * 0.5;
  return <rect x={-len / 2} y={-h / 2} width={len} height={h} rx={h / 2} style={{ fill: 'var(--ink-2)' }} />;
}

export interface CellRender {
  id: string;
  dashed?: boolean;
}

/**
 * Buňky: nejdřív obrysy všech buněk (silná čára), pak jejich výplně přes ně. Překrývající se buňky
 * (dělící se buňka = dvě dceřiné elipsy) tak vypadají jako jeden obrys se zaškrcením uprostřed.
 */
export function CellsLayer({ store, cells }: { store: NodeStore; cells: readonly CellRender[] }) {
  return (
    <g>
      {cells.map((c) => {
        const v = store.get(c.id);
        return v ? (
          <AnimEllipse
            key={`${c.id}-s`}
            v={v}
            strokeWidth={3.4}
            strokeDasharray={c.dashed ? '7 5' : undefined}
            style={{ fill: 'none', stroke: 'var(--line-strong)' }}
          />
        ) : null;
      })}
      {cells.map((c) => {
        const v = store.get(c.id);
        return v ? <AnimEllipse key={`${c.id}-f`} v={v} style={{ fill: 'var(--surface-2)' }} /> : null;
      })}
    </g>
  );
}

/** Jaderný obal (čárkovaná elipsa). */
export function NucleusShape({ v }: { v: NodeValues }) {
  return <AnimEllipse v={v} strokeWidth={1.3} strokeDasharray="5 4" style={{ fill: 'var(--surface)', fillOpacity: 0.35, stroke: 'var(--ink-3)' }} />;
}

export interface SpindleRender {
  /** id dvou pólů */
  a: string;
  b: string;
}

export interface FiberRender {
  id: string;
  pole: string;
  chromatid: string;
}

/** Vřeténko: obrys mezi póly, vlákna od pólů k centromerám a samotné póly. */
export function SpindleLayer({
  store,
  spindles,
  fibers,
}: {
  store: NodeStore;
  spindles: readonly SpindleRender[];
  fibers: readonly FiberRender[];
}) {
  return (
    <g>
      {spindles.map((s) => {
        const a = store.get(s.a);
        const b = store.get(s.b);
        return a && b ? (
          <AnimSpindle key={`${s.a}-${s.b}`} a={a} b={b} strokeWidth={1} style={{ fill: 'var(--ink-3)', fillOpacity: 0.05, stroke: 'var(--ink-3)', strokeOpacity: 0.35 }} />
        ) : null;
      })}
      {fibers.map((f) => {
        const a = store.get(f.pole);
        const b = store.get(f.chromatid);
        const o = store.get(f.id);
        return a && b && o ? (
          <AnimLink key={f.id} a={a} b={b} o={o} strokeWidth={1.1} style={{ stroke: 'var(--ink-3)', strokeOpacity: 0.75 }} />
        ) : null;
      })}
      {spindles.flatMap((s) =>
        [s.a, s.b].map((id) => {
          const v = store.get(id);
          return v ? (
            <AnimG key={id} v={v}>
              <circle r={4.2} style={{ fill: 'var(--ink-3)' }} />
            </AnimG>
          ) : null;
        }),
      )}
    </g>
  );
}

/**
 * Značka chiasmatu: „můstek“ mezi dvěma nesesterskými chromatidami (tečky = zapojené chromatidy)
 * a uprostřed křížek χ. dx/dy = polovina rozpětí mezi chromatidami.
 */
export function ChiasmaMark({ dx, dy, active, size = 6 }: { dx: number; dy: number; active?: boolean; size?: number }) {
  const stroke = active ? 'var(--bad)' : 'var(--ink)';
  const k = size;
  return (
    <g>
      <line x1={-dx} y1={-dy} x2={dx} y2={dy} strokeWidth={5} strokeLinecap="round" style={{ stroke: 'var(--surface)' }} />
      <line x1={-dx} y1={-dy} x2={dx} y2={dy} strokeWidth={1.8} strokeLinecap="round" style={{ stroke }} />
      <circle r={k + 3.2} style={{ fill: 'var(--surface)' }} />
      <line x1={-k} y1={-k} x2={k} y2={k} strokeWidth={2.4} strokeLinecap="round" style={{ stroke }} />
      <line x1={-k} y1={k} x2={k} y2={-k} strokeWidth={2.4} strokeLinecap="round" style={{ stroke }} />
      {[
        [-dx, -dy],
        [dx, dy],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.1} strokeWidth={1.4} style={{ fill: stroke, stroke: 'var(--surface)' }} />
      ))}
    </g>
  );
}
