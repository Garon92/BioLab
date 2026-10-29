import { GenotypeLabel, Icon, Pill } from '@/components';
import { alleleSymbol, genotypeParts } from '@/lib/genetics/inheritance';
import { nbsp } from '@/lib/format';
import { isAffected, type Ind, type Pedigree } from './pedigree';
import { Symbol } from './PedigreeChart';
import s from './rodokmen.module.css';

/** Stav člověka česky podle pohlaví. */
export function statusText(ped: Pedigree, p: Ind): string {
  if (p.status === 'affected') {
    if (ped.mode === 'ar') return 'má cystickou fibrózu';
    if (ped.mode === 'ad') return 'má Huntingtonovu chorobu';
    return 'má hemofilii';
  }
  if (p.status === 'carrier') return p.sex === 'F' ? 'přenašečka' : 'přenašeč';
  return p.sex === 'F' ? 'zdravá' : 'zdravý';
}

export function statusTone(p: Ind): 'good' | 'warn' | 'bad' {
  return p.status === 'affected' ? 'bad' : p.status === 'carrier' ? 'warn' : 'good';
}

/** Alela jako štítek v barvě rodiče, od kterého přišla. */
export function AlleleChip({ ped, allele, from }: { ped: Pedigree; allele: string; from: 'mom' | 'dad' }) {
  const xl = ped.trait.mode === 'x-linked';
  return (
    <span className={`${s.allele} ${from === 'mom' ? s.alleleMom : s.alleleDad}`}>
      {allele === 'Y' ? (
        'Y'
      ) : xl ? (
        <>
          X<sup style={{ fontSize: '0.72em' }}>{alleleSymbol(ped.trait, allele)}</sup>
        </>
      ) : (
        alleleSymbol(ped.trait, allele)
      )}
    </span>
  );
}

export function PersonCard({
  ped,
  person,
  labels,
  hint,
  showGenotype = true,
}: {
  ped: Pedigree;
  person: Ind | null;
  labels: Record<string, string>;
  hint: string;
  showGenotype?: boolean;
}) {
  if (!person) {
    return (
      <div className={s.cardEmpty} aria-live="polite">
        <Icon name="info" size={18} />
        <span>{hint}</span>
      </div>
    );
  }
  const mother = person.motherId ? ped.inds[person.motherId] : undefined;
  const father = person.fatherId ? ped.inds[person.fatherId] : undefined;
  const sexWord = person.sex === 'F' ? 'žena' : 'muž';
  const carrierP = ped.mode === 'ar';
  let origin: string;
  if (person.role === 'founder') origin = `Zakladatel${person.sex === 'F' ? 'ka' : ''} rodu. Genotyp měníš kliknutím na symbol nebo přepínačem pod rodokmenem.`;
  else if (person.role === 'partner')
    origin = `${person.sex === 'F' ? 'Přivdala se' : 'Přiženil se'} do rodiny z běžné populace. ${
      carrierP ? nbsp('U cystické fibrózy je přenašečem zhruba 1 z 25–30 lidí evropského původu.') : 'V simulaci jsou partneři zvenčí zdraví a alelu nenesou.'
    }`;
  else origin = '';
  return (
    <div className={s.card} aria-live="polite">
      <svg width={34} height={34} viewBox="-17 -17 34 34" aria-hidden="true">
        <Symbol sex={person.sex} size={24} fill={isAffected(person) ? 'var(--bad)' : null} dot={person.status === 'carrier' ? 'var(--warn)' : null} />
      </svg>
      <div className={s.cardBody}>
        <div className={s.cardHead}>
          <span className={s.cardId}>{labels[person.id]}</span>
          <span>{sexWord}</span>
          <Pill tone={statusTone(person)}>{statusText(ped, person)}</Pill>
          {showGenotype && (
            <span className={s.cardRow}>
              genotyp <b><GenotypeLabel parts={genotypeParts(ped.trait, person.genotype, person.sex)} /></b>
            </span>
          )}
        </div>
        {mother && father && person.fromMother && person.fromFather ? (
          <div className={s.cardRow}>
            <span>
              od matky <b>{labels[mother.id]}</b> <AlleleChip ped={ped} allele={person.fromMother} from="mom" />
            </span>
            <span>
              od otce <b>{labels[father.id]}</b> <AlleleChip ped={ped} allele={person.fromFather} from="dad" />
            </span>
            {ped.trait.mode === 'x-linked' && person.sex === 'M' && <span>syn dostává od otce Y, takže jeho jediný X je od matky</span>}
          </div>
        ) : (
          <div className={s.cardRow}>{origin}</div>
        )}
        {ped.mode === 'ad' && isAffected(person) && <div className={s.cardRow}>Nemoc se obvykle projeví mezi 30. a 50. rokem.</div>}
      </div>
    </div>
  );
}
