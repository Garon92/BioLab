import type { ReactNode } from 'react';
import type { GenotypePart } from '@/lib/genetics/inheritance';

export interface LegendItem {
  label: ReactNode;
  /** CSS barva, typicky var(--…) */
  color: string;
  shape?: 'square' | 'circle' | 'line' | 'dashed';
}

export function Legend({ items, label }: { items: readonly LegendItem[]; label?: string }) {
  return (
    <ul className="bl-legend" aria-label={label ?? 'Legenda'}>
      {items.map((it, i) => (
        <li key={i}>
          <span
            className={`bl-legend__swatch${it.shape && it.shape !== 'square' ? ` bl-legend__swatch--${it.shape}` : ''}`}
            style={it.shape === 'dashed' ? { borderTopColor: it.color } : { background: it.color }}
          />
          <span>{it.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Velké číslo s popiskem. */
export function Stat({ value, label, hint }: { value: ReactNode; label: ReactNode; hint?: ReactNode }) {
  return (
    <div className="bl-stat">
      <span className="bl-stat__value tabular">{value}</span>
      <span className="bl-stat__label">{label}</span>
      {hint && <span className="bl-stat__hint">{hint}</span>}
    </div>
  );
}

/** Štítek se stavem; tón good/warn/bad nikdy nenese význam sám – vždy s textem. */
export function Pill({ tone, children }: { tone?: 'good' | 'warn' | 'bad' | 'accent'; children: ReactNode }) {
  return <span className={`bl-pill${tone ? ` bl-pill--${tone}` : ''}`}>{children}</span>;
}

/** Zápis genotypu s horními indexy u genů na X, např. Xᴺ Xᵈ. */
export function GenotypeLabel({ parts, className }: { parts: readonly GenotypePart[]; className?: string }) {
  return (
    <span className={['mono', className].filter(Boolean).join(' ')} style={{ whiteSpace: 'nowrap' }}>
      {parts.map((p, i) => (
        <span key={i}>
          {p.base}
          {p.sup && <sup style={{ fontSize: '0.7em', marginLeft: 1 }}>{p.sup}</sup>}
        </span>
      ))}
    </span>
  );
}
