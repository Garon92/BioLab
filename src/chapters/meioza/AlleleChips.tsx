import type { GameteInfo } from './labModel';
import s from './meioza.module.css';

/** Alely gamety jako barevné štítky po chromozomech; orámovaná skupina = rekombinantní chromozom. */
export function AlleleChips({ info, label }: { info: Pick<GameteInfo, 'alleles' | 'origins' | 'recombinant'>; label?: string }) {
  const text = info.alleles.map((a) => a.join(' ')).join(', ');
  return (
    <span className={s.chips} role="img" aria-label={label ?? `Alely: ${text}`}>
      {info.alleles.map((al, i) => (
        <span key={i} className={s.chipGroup} data-recombinant={info.recombinant[i] ? 'true' : undefined} title={info.recombinant[i] ? `Chromozom ${i + 1} nese místo crossing-overu` : undefined}>
          {al.map((a, k) => (
            <span key={k} className={s.chip} data-origin={info.origins[i][k]}>
              {a}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
