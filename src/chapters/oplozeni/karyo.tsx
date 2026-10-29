/**
 * Kompaktní kreslení chromozomů pro karyogramy v simulátoru: svislý „pásek“ s centromerou,
 * úseky obarvené podle původu a volitelně značky crossing-overů.
 */
import { originColor } from '@/components';
import { breakpoints, type Chromatid } from '@/lib/genetics/meiosis';

/** Obrys chromozomu: zaoblené konce a zúžení v centromeře. cx = střed, top = horní konec. */
export function chromPath(cx: number, top: number, w: number, h: number, cen: number): string {
  const r = Math.max(0.5, Math.min(w / 2, h / 2));
  const left = cx - w / 2;
  const right = cx + w / 2;
  const bottom = top + h;
  const notch = Math.min(w * 0.3, 3);
  const nh = Math.min(3, h * 0.08);
  const cy = Math.max(top + r + nh, Math.min(bottom - r - nh, top + cen * h));
  return [
    `M ${left} ${top + r}`,
    `A ${r} ${r} 0 0 1 ${right} ${top + r}`,
    `L ${right} ${cy - nh}`,
    `L ${right - notch} ${cy}`,
    `L ${right} ${cy + nh}`,
    `L ${right} ${bottom - r}`,
    `A ${r} ${r} 0 0 1 ${left} ${bottom - r}`,
    `L ${left} ${cy + nh}`,
    `L ${left + notch} ${cy}`,
    `L ${left} ${cy - nh}`,
    'Z',
  ].join(' ');
}

export interface ChromBarProps {
  clipId: string;
  cx: number;
  top: number;
  w: number;
  h: number;
  cen: number;
  chromatid: Chromatid;
  colors?: Readonly<Record<string, string>>;
  /** malé trojúhelníčky u míst crossing-overu (vlevo od pásku) */
  marks?: boolean;
  /** jen čárkovaný obrys (prázdné místo) */
  empty?: boolean;
}

export function ChromBar({ clipId, cx, top, w, h, cen, chromatid, colors, marks = false, empty = false }: ChromBarProps) {
  const d = chromPath(cx, top, w, h, cen);
  if (empty) {
    return (
      <path
        d={d}
        strokeWidth={1}
        strokeDasharray="3 2.5"
        style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }}
      />
    );
  }
  return (
    <g>
      <clipPath id={clipId}>
        <path d={d} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {chromatid.map((s, i) => (
          <rect
            key={i}
            x={cx - w / 2 - 1}
            y={top + s.start * h - 0.25}
            width={w + 2}
            height={(s.end - s.start) * h + 0.5}
            style={{ fill: originColor(s.origin, colors) }}
          />
        ))}
      </g>
      <path d={d} fill="none" strokeWidth={1} style={{ stroke: 'var(--ink)', strokeOpacity: 0.3 }} />
      {marks &&
        breakpoints(chromatid).map((b) => {
          const y = top + b * h;
          const x = cx - w / 2 - 1.5;
          return <path key={b} d={`M ${x - 3.5} ${y - 2.6} L ${x} ${y} L ${x - 3.5} ${y + 2.6} Z`} style={{ fill: 'var(--ink-2)' }} />;
        })}
    </g>
  );
}
