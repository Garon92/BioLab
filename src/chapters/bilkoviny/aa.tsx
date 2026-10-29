import type { CSSProperties } from 'react';
import { AA_KIND_LABEL, type AaKind, type AminoAcid } from '@/lib/genetics/dna';
import s from './aa.module.css';

/**
 * Barva písma na barevné výplni aminokyseliny, čitelná v obou motivech.
 * (Sdílené tokeny --aa-*-ink zatím nejsou; --base-g-ink je v obou motivech tmavý,
 * --surface je ve světlém motivu světlý a v tmavém tmavý – přesně podle světlosti výplní.)
 */
export function aaInk(kind: AaKind): string {
  return kind === 'nepolární' || kind === 'polární' ? 'var(--base-g-ink)' : 'var(--surface)';
}

/** Krátký popisek: trojpísmenná zkratka, u stop kodonu „STOP“. */
export function aaLabel(aa: AminoAcid): string {
  return aa.code1 === '*' ? 'STOP' : aa.code3;
}

export function aaTitle(aa: AminoAcid): string {
  return aa.code1 === '*' ? 'STOP – konec bílkoviny' : `${aa.nameCs} (${aa.code3}) – ${AA_KIND_LABEL[aa.kind]}`;
}

/** Vlastnost krátce: „kyselá“, „nepolární“… */
export function aaKindShort(aa: AminoAcid): string {
  return aa.code1 === '*' ? 'stop' : aa.kind;
}

/** 4. pád názvu („přinese valin“, „přinese kyselinu glutamovou“). */
export function aaAccusative(aa: AminoAcid): string {
  if (aa.nameCs.startsWith('kyselina ')) return aa.nameCs.replace('kyselina ', 'kyselinu ').replace(/á$/, 'ou');
  return aa.nameCs;
}

export type AaMark = 'changed' | 'new' | 'dim' | 'focus';

/** Barevný čip aminokyseliny (barva = vlastnost postranního řetězce). */
export function AaChip({
  aa,
  size = 'md',
  mark,
  code = 3,
  className,
  style,
  title,
}: {
  aa: AminoAcid;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  mark?: AaMark;
  code?: 1 | 3;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <span
      className={[s.chip, className].filter(Boolean).join(' ')}
      data-size={size}
      data-mark={mark}
      style={{ background: aa.color, color: aaInk(aa.kind), ...style }}
      title={title ?? aaTitle(aa)}
    >
      {code === 1 ? (aa.code1 === '*' ? '■' : aa.code1) : aaLabel(aa)}
    </span>
  );
}

export const AA_LEGEND_ITEMS = [
  { label: 'nepolární (hydrofobní)', color: 'var(--aa-nonpolar)', shape: 'circle' as const },
  { label: 'polární', color: 'var(--aa-polar)', shape: 'circle' as const },
  { label: 'kyselá (záporný náboj)', color: 'var(--aa-acidic)', shape: 'circle' as const },
  { label: 'zásaditá (kladný náboj)', color: 'var(--aa-basic)', shape: 'circle' as const },
  { label: 'STOP', color: 'var(--aa-stop)', shape: 'circle' as const },
];

/**
 * Nezlomitelné mezery uvnitř čísel a před % (texty ze sdílených FACTS mají obyčejné mezery)
 * a spojovač slov kolem pomlčky v rozsahu, aby se „1–2 %“ nerozdělilo na konci řádku za „1–“.
 */
export function nb(text: string): string {
  return text
    .replace(/(\d)\s(?=\d)/g, '$1\u00a0')
    .replace(/\s%/g, '\u00a0%')
    .replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060');
}
