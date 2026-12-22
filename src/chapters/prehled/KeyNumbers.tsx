import { Icon } from '@/components/Icon';
import { getChapter, type ChapterId } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { FACTS } from '@/content/facts';
import { formatInt, formatNumber } from '@/lib/format';
import { chapterHref } from '@/lib/route';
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
    label: 'chromozomů v tělní buňce',
    hint: `Tvoří ${FACTS.chromosomePairs.text}. V každém je jeden od mámy a jeden od táty.`,
    link: 'chromozomy',
  },
  {
    value: formatNumber(FACTS.genomeHaploidBp.value / 1e9, 1),
    unit: 'miliardy',
    label: 'párů bází v jedné sadě',
    hint: `Dvě sady dohromady obsahují ${FACTS.genomeDiploidBp.text}.`,
    link: 'meritko',
  },
  {
    value: `≈ ${formatInt(FACTS.proteinCodingGenes.value)}`,
    label: 'genů pro bílkoviny',
    hint: `Jejich kódující části tvoří ${FACTS.codingFraction.text}.`,
    link: 'bilkoviny',
  },
  {
    value: formatInt(FACTS.assortmentCombinations.value),
    label: 'možných kombinací chromozomů v gametě',
    hint: 'Už samotný rozchod párů dává 2²³ možností, i bez crossing-overu.',
    link: 'meioza',
  },
  {
    value: deNovoRange,
    label: 'nových mutací u každého dítěte',
    hint: 'Ani jeden z rodičů je neměl. Většina z nich nic nezmění.',
    link: 'puvod-mutaci',
  },
];

export function KeyNumbers() {
  return (
    <div className={s.numbersWrap}>
      <ul className={s.numbers}>
        {NUMBERS.map((n) => (
          <li key={n.label}>
            <a className={s.number} href={chapterHref(n.link)}>
              {n.link === 'chromozomy' && <img src={chapterCover(n.link)} alt="" loading="lazy" />}
              <span className={s.numberValue}>
                {n.value}
                {n.unit && <span className={s.numberUnit}> {n.unit}</span>}
              </span>
              <span className={s.numberLabel}>{n.label}</span>
              <span className={s.numberHint}>{n.hint}</span>
              <span className={s.numberLink}>{getChapter(n.link).title} <Icon name="arrowRight" size={16} /></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
