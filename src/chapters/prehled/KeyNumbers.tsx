import type { ChapterId } from '@/content/chapters';
import { getChapter } from '@/content/chapters';
import { FACTS } from '@/content/facts';
import { formatInt, formatNumber } from '@/lib/format';
import s from './sections.module.css';

interface KeyNumber {
  value: string;
  unit?: string;
  label: string;
  hint: string;
  link: ChapterId;
}

// nbsp() ve FACTS vkládá za pomlčku rozsahu neviditelný spojovač (U+2060), proto „–⁠?“
const deNovoRange = FACTS.deNovoPerChild.text.match(/\d+–⁠?\d+/)?.[0] ?? formatInt(FACTS.deNovoPerChild.value);

const NUMBERS: readonly KeyNumber[] = [
  {
    value: formatInt(FACTS.chromosomes.value),
    label: 'chromozomů v buňce',
    hint: `${FACTS.chromosomePairs.text}: z každého jeden od mámy a jeden od táty`,
    link: 'chromozomy',
  },
  {
    value: formatNumber(FACTS.genomeHaploidBp.value / 1e9, 1),
    unit: 'miliardy',
    label: 'párů bází v jedné sadě',
    hint: `buňka má sady dvě, tedy ${FACTS.genomeDiploidBp.text}`,
    link: 'meritko',
  },
  {
    value: `≈ ${formatInt(FACTS.proteinCodingGenes.value)}`,
    label: 'genů pro bílkoviny',
    hint: `jejich kódující části tvoří ${FACTS.codingFraction.text}`,
    link: 'bilkoviny',
  },
  {
    value: formatInt(FACTS.assortmentCombinations.value),
    label: 'možných kombinací chromozomů v gametě',
    hint: '2²³ – jen z náhodného rozchodu párů, ještě bez crossing-overu',
    link: 'meioza',
  },
  {
    value: deNovoRange,
    label: 'nových mutací u každého dítěte',
    hint: 'mutací, které neměl ani jeden z rodičů; většina nic nezmění',
    link: 'puvod-mutaci',
  },
];

export function KeyNumbers() {
  return (
    <div className={s.numbersWrap}>
      <ul className={s.numbers}>
        {NUMBERS.map((n) => (
          <li key={n.label} className={s.numberItem}>
            <a className={s.number} href={`#${n.link}`}>
              <span className={s.numberValue}>
                {n.value}
                {n.unit && <span className={s.numberUnit}> {n.unit}</span>}
              </span>
              <span className={s.numberLabel}>{n.label}</span>
              <span className={s.numberHint}>{n.hint}</span>
              <span className={s.numberLink}>{getChapter(n.link).title} →</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
