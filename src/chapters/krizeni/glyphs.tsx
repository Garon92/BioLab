/**
 * Kreslené kousky kapitoly: vajíčko, spermie, alela jako kostička, dítě jako symbol z rodokmenu.
 */
import type { Sex, Status, TraitDef } from '@/lib/genetics/inheritance';
import { alleleSymbol } from '@/lib/genetics/inheritance';
import { STATUS_COLOR, STATUS_SOFT } from './logic';

export type Parent = 'mom' | 'dad';
export const PFILL: Readonly<Record<Parent, string>> = { mom: 'var(--origin-mom)', dad: 'var(--origin-dad)' };
export const PINK: Readonly<Record<Parent, string>> = { mom: 'var(--origin-mom-ink)', dad: 'var(--origin-dad-ink)' };

/** Zápis alely v gametě: u genů na X „X“ s horním indexem, spermie s Y jen „Y“. */
export function alleleLabel(trait: TraitDef, allele: string): { base: string; sup?: string } {
  if (allele === 'Y') return { base: 'Y' };
  const sym = alleleSymbol(trait, allele);
  return trait.mode === 'x-linked' ? { base: 'X', sup: sym } : { base: sym };
}

/** Text alely do SVG (horní index přes tspan). Kotva uprostřed. */
export function AlleleSvg({ x, y, label, size = 13, fill }: { x: number; y: number; label: { base: string; sup?: string }; size?: number; fill: string }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor="middle" fontWeight={700} style={{ fill, fontFamily: 'var(--font-mono)' }}>
      <tspan>{label.base}</tspan>
      {label.sup && (
        <tspan dy={-size * 0.38} fontSize={size * 0.68}>
          {label.sup}
        </tspan>
      )}
    </text>
  );
}

/** Vajíčko (s obalem), střed x,y. */
export function EggGlyph({ x, y, r = 19, label, active = false }: { x: number; y: number; r?: number; label: { base: string; sup?: string }; active?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 5} fill="none" strokeWidth={active ? 2.5 : 1.2} strokeDasharray={active ? undefined : '3 3'} style={{ stroke: active ? 'var(--accent)' : PFILL.mom }} />
      <circle cx={x} cy={y} r={r} style={{ fill: PFILL.mom }} />
      <AlleleSvg x={x} y={y + 4.5} label={label} fill={PINK.mom} />
    </g>
  );
}

/** Spermie (hlavička + bičík doprava), střed hlavičky x,y. */
export function SpermGlyph({ x, y, label, active = false }: { x: number; y: number; label: { base: string; sup?: string }; active?: boolean }) {
  return (
    <g>
      <path d={`M${x + 13} ${y} q5 -6 10 0 t10 0 t10 0`} fill="none" strokeWidth={2} strokeLinecap="round" style={{ stroke: PFILL.dad }} />
      {active && <ellipse cx={x} cy={y} rx={19} ry={15} fill="none" strokeWidth={2.5} style={{ stroke: 'var(--accent)' }} />}
      <ellipse cx={x} cy={y} rx={15} ry={11.5} style={{ fill: PFILL.dad }} />
      <AlleleSvg x={x} y={y + 4.5} label={label} fill={PINK.dad} />
    </g>
  );
}

/** Alela jako barevná kostička (podle toho, od koho přišla). Střed x,y. */
export function AlleleChip({ x, y, who, label, size = 26 }: { x: number; y: number; who: Parent; label: { base: string; sup?: string }; size?: number }) {
  return (
    <g>
      <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={6} style={{ fill: PFILL[who] }} />
      <AlleleSvg x={x} y={y + size * 0.18} label={label} size={size * 0.5} fill={PINK[who]} />
    </g>
  );
}

/**
 * Dítě jako symbol z rodokmenu: čtverec = chlapec, kruh = dívka. Plná výplň = projevuje se,
 * tečka uprostřed = přenašeč, světlá výplň = zdravé. U vlastností bez nemoci krátký znak.
 */
export function BabySymbol({ sex, status, badge, size = 22 }: { sex: Sex; status: Status; badge?: string; size?: number }) {
  const c = size / 2;
  const r = size * 0.42;
  const fill = status === 'affected' ? STATUS_COLOR.affected : STATUS_SOFT[status];
  const stroke = STATUS_COLOR[status];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      {sex === 'M' ? (
        <rect x={c - r} y={c - r} width={r * 2} height={r * 2} rx={2.5} strokeWidth={1.6} style={{ fill, stroke }} />
      ) : (
        <circle cx={c} cy={c} r={r * 1.04} strokeWidth={1.6} style={{ fill, stroke }} />
      )}
      {status === 'carrier' && <circle cx={c} cy={c} r={size * 0.12} style={{ fill: STATUS_COLOR.carrier }} />}
      {badge && (
        <text x={c} y={c + size * 0.15} fontSize={badge.length > 1 ? size * 0.36 : size * 0.44} textAnchor="middle" fontWeight={700} style={{ fill: 'var(--ink)', fontFamily: 'var(--font-display)' }}>
          {badge}
        </text>
      )}
    </svg>
  );
}
