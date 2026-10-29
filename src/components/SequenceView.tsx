import { BASES, type AnyBase } from '@/lib/genetics/dna';

export interface SeqMark {
  /** od 0 */
  start: number;
  /** výhradně (exclusive) */
  end: number;
  kind: 'mutation' | 'focus' | 'dim';
}

/**
 * Barevný zápis sekvence bází (DNA i RNA). Volitelně po skupinách (kodonech) a s klikatelnými bázemi.
 * Barvy: A zelená, C modrá, G žlutá, T/U růžovo-červená (konvence sekvenačních chromatogramů).
 */
export function SequenceView({
  seq,
  variant = 'chips',
  group = 0,
  marks = [],
  onBaseClick,
  startLabel,
  endLabel,
  label,
  offset = 0,
}: {
  seq: string;
  /** chips = barevné čtverečky, text = barevná písmena */
  variant?: 'chips' | 'text';
  /** velikost skupiny (3 = kodony); 0 = bez skupin */
  group?: number;
  marks?: readonly SeqMark[];
  onBaseClick?: (index: number) => void;
  /** popisek začátku, např. „5′“ */
  startLabel?: string;
  endLabel?: string;
  /** přístupný popis celé sekvence */
  label?: string;
  /** posun indexů pro popisky a callback (když zobrazuješ výřez) */
  offset?: number;
}) {
  const markAt = (i: number) => {
    let found: SeqMark['kind'] | undefined;
    for (const m of marks) if (i >= m.start && i < m.end) found = m.kind;
    return found;
  };
  const bases = seq.split('');
  const groups: { start: number; letters: string[] }[] = [];
  if (group > 0) {
    for (let i = 0; i < bases.length; i += group) groups.push({ start: i, letters: bases.slice(i, i + group) });
  } else {
    groups.push({ start: 0, letters: bases });
  }
  return (
    <div className={`bl-seq bl-seq--${variant}`} role={onBaseClick ? 'group' : 'img'} aria-label={label ?? `Sekvence ${seq}`}>
      {startLabel && <span className="bl-seq__end">{startLabel}</span>}
      {groups.map((g) => (
        <span key={g.start} className={`bl-seq__group${group > 0 ? '' : ' bl-seq__group--plain'}`}>
          {g.letters.map((b, j) => {
            const i = g.start + j;
            const mark = markAt(i);
            const name = BASES[b as AnyBase]?.nameCs ?? b;
            if (onBaseClick) {
              return (
                <button
                  key={i}
                  type="button"
                  className="bl-seq__base"
                  data-base={b}
                  data-mark={mark}
                  aria-label={`Báze ${i + 1 + offset}: ${name}`}
                  onClick={() => onBaseClick(i + offset)}
                >
                  {b}
                </button>
              );
            }
            return (
              <span key={i} className="bl-seq__base" data-base={b} data-mark={mark} aria-hidden="true">
                {b}
              </span>
            );
          })}
        </span>
      ))}
      {endLabel && <span className="bl-seq__end">{endLabel}</span>}
    </div>
  );
}
