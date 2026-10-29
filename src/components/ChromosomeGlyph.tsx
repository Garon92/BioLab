import { useId, useMemo, type KeyboardEvent } from 'react';
import type { Chromatid } from '@/lib/genetics/meiosis';
import { createRng } from '@/lib/random';

/** Barva podle původu úseku DNA. Klíče odpovídají Origin v lib/genetics/meiosis.ts. */
export const ORIGIN_COLOR: Readonly<Record<string, string>> = {
  mom: 'var(--origin-mom)',
  dad: 'var(--origin-dad)',
  mgm: 'var(--origin-mom)',
  mgf: 'var(--origin-mgf)',
  pgm: 'var(--origin-pgm)',
  pgf: 'var(--origin-dad)',
  A: 'var(--origin-mom)',
  B: 'var(--origin-dad)',
};

/** Česky, odkud úsek pochází. */
export const ORIGIN_LABEL: Readonly<Record<string, string>> = {
  mom: 'od matky',
  dad: 'od otce',
  mgm: 'babička z matčiny strany',
  mgf: 'děda z matčiny strany',
  pgm: 'babička z otcovy strany',
  pgf: 'děda z otcovy strany',
};

export function originColor(origin: string, colors?: Readonly<Record<string, string>>): string {
  return colors?.[origin] ?? ORIGIN_COLOR[origin] ?? 'var(--origin-other)';
}

export interface Locus {
  /** poloha 0…1 od konce krátkého raménka */
  pos: number;
  /** krátký popisek genu (zobrazí se jen u první chromatidy) */
  label?: string;
  /** alela na každé chromatidě (stejné pořadí jako `chromatids`); null = nezobrazovat */
  alleles?: readonly (string | null | undefined)[];
}

export interface ChromosomeGlyphProps {
  /** 1 chromatida (před replikací / po rozchodu) nebo 2 sesterské chromatidy */
  chromatids: readonly Chromatid[];
  /** poloha centromery 0…1 od konce p */
  centromere: number;
  /** délka chromozomu v px */
  length: number;
  /** šířka jedné chromatidy v px (výchozí podle délky) */
  width?: number;
  /** poloha centromery (anchor='centromere') nebo horního konce (anchor='top') */
  x?: number;
  y?: number;
  anchor?: 'centromere' | 'top';
  /** horizontal = krátké raménko vlevo */
  orientation?: 'vertical' | 'horizontal';
  /** mezera mezi sesterskými chromatidami */
  gap?: number;
  /** rozevření ramének sesterských chromatid ve stupních (tvar X) */
  splay?: number;
  /** vlastní barvy podle původu */
  colors?: Readonly<Record<string, string>>;
  loci?: readonly Locus[];
  /** schematické proužky (G-pruhy); řetězec = semínko, aby každý chromozom měl své */
  bands?: boolean | string;
  label?: string;
  highlight?: boolean;
  dimmed?: boolean;
  /** přístupný popis */
  title?: string;
  onClick?: () => void;
  className?: string;
}

/** Obrys jednoho raménka: dir = −1 krátké raménko nahoru, +1 dlouhé raménko dolů. */
function armPath(w: number, far: number, dir: 1 | -1): string {
  const r0 = w / 2;
  const r = Math.max(0.5, Math.min(r0, far / 2));
  const pw = Math.min(r0 * 0.55, r);
  const neck = Math.min(r0 * 1.1, Math.max(0, far - r) * 0.6);
  const y = (v: number) => dir * v;
  const sweep = dir === 1 ? 1 : 0;
  return [
    `M ${pw} 0`,
    `Q ${r} ${y(neck * 0.15)} ${r} ${y(neck)}`,
    `L ${r} ${y(far - r)}`,
    `A ${r} ${r} 0 0 ${sweep} ${-r} ${y(far - r)}`,
    `L ${-r} ${y(neck)}`,
    `Q ${-r} ${y(neck * 0.15)} ${-pw} 0`,
    'Z',
  ].join(' ');
}

function rotatePoint(x: number, y: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

/**
 * Chromozom ve stylu učebnicového schématu: raménka p a q, centromera, úseky obarvené podle původu,
 * volitelně geny s alelami. Vykresluje se jako <g> do nadřazeného <svg>.
 */
export function ChromosomeGlyph({
  chromatids,
  centromere,
  length,
  width,
  x = 0,
  y = 0,
  anchor = 'centromere',
  orientation = 'vertical',
  gap,
  splay = 0,
  colors,
  loci = [],
  bands = false,
  label,
  highlight = false,
  dimmed = false,
  title,
  onClick,
  className,
}: ChromosomeGlyphProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const w = width ?? Math.max(7, Math.min(22, length * 0.17));
  const n = Math.min(2, Math.max(1, chromatids.length));
  const g = gap ?? Math.max(1, w * 0.14);
  const cen = Math.max(0.02, Math.min(0.98, centromere));
  const pLen = cen * length;
  const qLen = (1 - cen) * length;
  const offsets = n === 1 ? [0] : [-(w / 2 + g / 2), w / 2 + g / 2];
  const tx = x;
  const ty = anchor === 'centromere' ? y : y + pLen;
  const rot = orientation === 'horizontal' ? -90 : 0;

  const pPath = useMemo(() => armPath(w, pLen, -1), [w, pLen]);
  const qPath = useMemo(() => armPath(w, qLen, 1), [w, qLen]);

  const bandList = useMemo(() => {
    if (!bands) return [];
    const seed = typeof bands === 'string' ? [...bands].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0 : 11;
    const rng = createRng(seed);
    const out: { start: number; end: number }[] = [];
    let p = 0.03 + rng.next() * 0.05;
    while (p < 0.97) {
      const len = 0.015 + rng.next() * 0.05;
      if (Math.abs(p - cen) > 0.03) out.push({ start: p, end: Math.min(0.98, p + len) });
      p += len + 0.03 + rng.next() * 0.07;
    }
    return out;
  }, [bands, cen]);

  // úhel ramének: levá chromatida p −splay, q +splay; pravá zrcadlově
  const armAngle = (i: number, arm: 'p' | 'q') => {
    if (n === 1 || splay === 0) return 0;
    const sign = i === 0 ? -1 : 1;
    return arm === 'p' ? sign * splay : -sign * splay;
  };

  // převod z lokálních souřadnic raménka do souřadnic glyphu (před posunem tx/ty)
  const toOuter = (i: number, arm: 'p' | 'q', lx: number, ly: number): [number, number] => {
    const [rx, ry] = rotatePoint(lx, ly, armAngle(i, arm));
    const px = rx + offsets[i];
    return rot ? rotatePoint(px, ry, rot) : [px, ry];
  };

  const handleKey = (e: KeyboardEvent<SVGGElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const halfSpan = n === 1 ? w / 2 : w + g / 2;
  const bbox = { x: -halfSpan - 4, y: -pLen - 4, w: (halfSpan + 4) * 2, h: length + 8 };

  const renderArm = (c: Chromatid, i: number, arm: 'p' | 'q') => {
    const path = arm === 'p' ? pPath : qPath;
    const [from, to] = arm === 'p' ? [0, cen] : [cen, 1];
    const clipId = `${uid}-${i}-${arm}`;
    return (
      <g key={arm} transform={`translate(${offsets[i]} 0) rotate(${armAngle(i, arm)})`}>
        <clipPath id={clipId}>
          <path d={path} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          {c.map((s, j) => {
            const a = Math.max(s.start, from);
            const b = Math.min(s.end, to);
            if (b <= a) return null;
            return (
              <rect
                key={j}
                x={-w / 2 - 1}
                y={(a - cen) * length - 0.25}
                width={w + 2}
                height={(b - a) * length + 0.5}
                style={{ fill: originColor(s.origin, colors) }}
              />
            );
          })}
          {bandList
            .filter((b) => b.end > from && b.start < to)
            .map((b, j) => (
              <rect
                key={`b${j}`}
                x={-w / 2 - 1}
                y={(Math.max(b.start, from) - cen) * length}
                width={w + 2}
                height={(Math.min(b.end, to) - Math.max(b.start, from)) * length}
                style={{ fill: 'var(--ink)', opacity: 0.18 }}
              />
            ))}
          {loci
            .filter((l) => l.pos >= from && l.pos <= to)
            .map((l, j) => (
              <rect
                key={`l${j}`}
                x={-w / 2 - 1}
                y={(l.pos - cen) * length - 1}
                width={w + 2}
                height={2}
                style={{ fill: 'var(--ink)', opacity: 0.85 }}
              />
            ))}
        </g>
        <path d={path} fill="none" strokeWidth={1} style={{ stroke: 'var(--ink)', strokeOpacity: 0.5 }} />
      </g>
    );
  };

  return (
    <g
      className={className}
      transform={`translate(${tx} ${ty})`}
      onClick={onClick}
      onKeyDown={handleKey}
      role={onClick ? 'button' : title ? 'img' : undefined}
      aria-label={title}
      tabIndex={onClick ? 0 : undefined}
      style={{ cursor: onClick ? 'pointer' : undefined, opacity: dimmed ? 0.32 : 1, transition: 'opacity 200ms' }}
    >
      {title && <title>{title}</title>}
      <g transform={rot ? `rotate(${rot})` : undefined}>
        {highlight && (
          <rect
            x={bbox.x - 3}
            y={bbox.y - 3}
            width={bbox.w + 6}
            height={bbox.h + 6}
            rx={8}
            fill="none"
            strokeWidth={2}
            style={{ stroke: 'var(--accent)' }}
          />
        )}
        {onClick && <rect x={bbox.x} y={bbox.y} width={bbox.w} height={bbox.h} fill="transparent" />}
        {chromatids.slice(0, 2).map((c, i) => (
          <g key={i}>
            {renderArm(c, i, 'p')}
            {renderArm(c, i, 'q')}
          </g>
        ))}
        {n === 2 && (
          <rect
            x={-g / 2 - w * 0.22}
            y={-w * 0.2}
            width={g + w * 0.44}
            height={w * 0.4}
            rx={w * 0.2}
            style={{ fill: 'var(--ink-2)' }}
          />
        )}
      </g>
      {loci.map((l, j) => {
        const arm = l.pos < cen ? 'p' : 'q';
        const ly = (l.pos - cen) * length;
        return (
          <g key={`al${j}`}>
            {chromatids.slice(0, 2).map((_, i) => {
              const allele = l.alleles?.[i];
              if (allele === null || allele === undefined) return null;
              const side = n === 1 ? 1 : i === 0 ? -1 : 1;
              const [ox, oy] = toOuter(i, arm, side * (w / 2 + 3), ly);
              const horizontal = orientation === 'horizontal';
              const anchorText = horizontal ? 'middle' : side < 0 ? 'end' : 'start';
              const dx = horizontal ? 0 : side * 2;
              const dy = horizontal ? (side < 0 ? 13 : -5) : 4;
              return (
                <text
                  key={i}
                  x={ox + dx}
                  y={oy + dy}
                  fontSize={Math.max(10, Math.min(13, w * 0.9))}
                  fontWeight={700}
                  textAnchor={anchorText}
                  className="mono"
                  style={{ fill: 'var(--ink)', fontFamily: 'var(--font-mono)' }}
                >
                  {allele}
                </text>
              );
            })}
          </g>
        );
      })}
      {label && (
        <text
          x={orientation === 'horizontal' ? -pLen - 8 : 0}
          y={orientation === 'horizontal' ? 4 : qLen + 15}
          fontSize={12}
          textAnchor={orientation === 'horizontal' ? 'end' : 'middle'}
          style={{ fill: 'var(--ink-2)', fontFamily: 'var(--font-display)', fontWeight: 600 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}
