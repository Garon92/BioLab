/**
 * Kvíz „Urči fenotyp“: náhodný genotyp → čtenář odhadne homo/heterozygotnost a fenotyp.
 */
import { TRAITS, possibleGenotypes, sortGenotype, type Genotype, type Phenotype, type Sex, type TraitDef } from '@/lib/genetics/inheritance';
import type { Rng } from '@/lib/random';

export type QuizTraitId = 'abo' | 'rh' | 'cf' | 'hd' | 'colorblind';
export const QUIZ_TRAITS: readonly QuizTraitId[] = ['abo', 'rh', 'cf', 'hd', 'colorblind'];

export const QUIZ_TRAIT_LABEL: Readonly<Record<QuizTraitId, string>> = {
  abo: 'Krevní skupina',
  rh: 'Rh faktor',
  cf: 'Cystická fibróza',
  hd: 'Huntingtonova choroba',
  colorblind: 'Barvoslepost',
};

/** Krátký popis alel pro kvíz. */
export const QUIZ_ALLELE_NAME: Readonly<Record<QuizTraitId, Readonly<Record<string, string>>>> = {
  abo: { A: 'enzym A', B: 'enzym B', O: 'nefunkční enzym' },
  rh: { D: 'gen RHD je přítomen', d: 'gen RHD chybí' },
  cf: { N: 'funkční CFTR', c: 'mutovaná CFTR' },
  hd: { H: 'prodloužený úsek CAG', h: 'běžná délka CAG' },
  colorblind: { N: 'funkční opsin', d: 'vadný opsin' },
};

/** homo = dvě stejné alely, hetero = dvě různé, hemi = muž s jedinou kopií genu na X */
export type Zygosity = 'homo' | 'hetero' | 'hemi';

export const ZYGOSITY_LABEL: Readonly<Record<Zygosity, string>> = {
  homo: 'Homozygot',
  hetero: 'Heterozygot',
  hemi: 'Jen jedna kopie',
};

export interface QuizQuestion {
  traitId: QuizTraitId;
  /** alela od matky a od otce; u muže a genu na X dává otec chromozom Y */
  mom: string;
  dad: string;
  genotype: Genotype;
  sex: Sex;
  zygosity: Zygosity;
  phenotype: Phenotype;
  /** všechny fenotypy, které jsou u daného pohlaví možné (v pevném pořadí) */
  options: Phenotype[];
  /** nabídka odpovědí na otázku homo/hetero */
  zygosityOptions: Zygosity[];
}

export function quizTrait(id: QuizTraitId): TraitDef {
  return TRAITS[id];
}

export function zygosityOf(trait: TraitDef, g: Genotype, sex: Sex): Zygosity {
  if (trait.mode === 'x-linked' && sex === 'M') return 'hemi';
  return g[0] === g[1] ? 'homo' : 'hetero';
}

export function phenotypeOptions(trait: TraitDef, sex: Sex): Phenotype[] {
  const seen = new Map<string, Phenotype>();
  for (const g of possibleGenotypes(trait, sex)) {
    const p = trait.phenotype(g, sex);
    if (!seen.has(p.id)) seen.set(p.id, p);
  }
  return [...seen.values()];
}

/** Nová otázka; `previousKey` brání tomu, aby se hned zopakoval stejný genotyp. */
export function makeQuestion(rng: Rng, traitId: QuizTraitId, previousKey?: string): QuizQuestion {
  const trait = quizTrait(traitId);
  let q: QuizQuestion | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const sex: Sex = trait.mode === 'x-linked' ? (rng.chance(0.5) ? 'F' : 'M') : rng.chance(0.5) ? 'F' : 'M';
    const g = rng.pick(possibleGenotypes(trait, sex));
    let mom: string;
    let dad: string;
    if (trait.mode === 'x-linked' && sex === 'M') {
      mom = g[0];
      dad = 'Y';
    } else if (rng.chance(0.5)) {
      [mom, dad] = [g[0], g[1]];
    } else {
      [mom, dad] = [g[1], g[0]];
    }
    q = {
      traitId,
      mom,
      dad,
      genotype: g,
      sex,
      zygosity: zygosityOf(trait, g, sex),
      phenotype: trait.phenotype(g, sex),
      options: phenotypeOptions(trait, sex),
      zygosityOptions: trait.mode === 'x-linked' ? ['homo', 'hetero', 'hemi'] : ['homo', 'hetero'],
    };
    if (questionKey(q) !== previousKey) break;
  }
  return q!;
}

export function questionKey(q: QuizQuestion): string {
  return `${q.traitId}:${q.sex}:${q.mom}${q.dad}`;
}

/** Všechna vysvětlení, která u vlastnosti můžou padnout (obrázek podle nich vyhradí místo). */
export function explainVariants(traitId: QuizTraitId): string[] {
  const trait = quizTrait(traitId);
  const sexes: Sex[] = ['F', 'M'];
  return [...new Set(sexes.flatMap((sex) => possibleGenotypes(trait, sex).map((g) => explain(traitId, g, sex))))];
}

/** Krátké vysvětlení, proč má daný genotyp daný fenotyp. */
export function explain(traitId: QuizTraitId, g: Genotype, sex: Sex): string {
  const trait = quizTrait(traitId);
  const s = sortGenotype(trait, g).join('');
  switch (traitId) {
    case 'abo': {
      const table: Record<string, string> = {
        AA: 'Obě kopie vyrábějí enzym A. Krvinky nesou značku A, takže skupina A.',
        AO: 'Enzym A z jedné kopie stačí, aby krvinky nesly značku A. Alela 0 nepřidá nic. Skupina A.',
        AB: 'Enzym A přidá značku A, enzym B značku B. Projeví se obě vedle sebe (kodominance): skupina AB.',
        BB: 'Obě kopie vyrábějí enzym B. Krvinky nesou značku B, takže skupina B.',
        BO: 'Enzym B z jedné kopie stačí, aby krvinky nesly značku B. Alela 0 nepřidá nic. Skupina B.',
        OO: 'Ani jedna kopie nevyrábí funkční enzym, krvinky zůstanou bez značky. Skupina 0.',
      };
      return table[s] ?? '';
    }
    case 'rh': {
      const table: Record<string, string> = {
        DD: 'Gen RHD je na obou chromozomech a krvinky nesou bílkovinu RhD. Rh pozitivní.',
        Dd: 'Stačí jedna kopie genu RHD a krvinky nesou bílkovinu RhD. Rh pozitivní – alela d, kde gen chybí, je recesivní.',
        dd: 'Gen RHD chybí na obou chromozomech, bílkovina RhD nevznikne. Rh negativní.',
      };
      return table[s] ?? '';
    }
    case 'cf': {
      const table: Record<string, string> = {
        NN: 'Obě kopie vyrábějí funkční kanál CFTR. Zdravý.',
        Nc: 'Funkční kopie vyrobí asi polovinu kanálů a to stačí. Zdravý přenašeč.',
        cc: 'Ani jedna kopie nevyrábí funkční kanál. Cystická fibróza.',
      };
      return table[s] ?? '';
    }
    case 'hd': {
      const table: Record<string, string> = {
        HH: 'Obě kopie vyrábějí škodlivý huntingtin. Nemoc se projeví.',
        Hh: 'Mutovaná kopie vyrábí škodlivý huntingtin a zdravá kopie to nevyrovná. Nemoc se projeví.',
        hh: 'Obě kopie mají běžnou délku úseku CAG. Zdravý.',
      };
      return table[s] ?? '';
    }
    case 'colorblind': {
      if (sex === 'M') {
        return s === 'N'
          ? 'Muž má jediný chromozom X a ten nese funkční gen. Chromozom Y tenhle gen nemá. Normální barvocit.'
          : 'Jediný chromozom X nese vadnou alelu a druhý X, který by ji vyrovnal, muž nemá. Barvoslepý.';
      }
      const table: Record<string, string> = {
        NN: 'Oba chromozomy X nesou funkční gen. Normální barvocit.',
        Nd: 'Jeden X nese vadnou alelu, druhý funkční gen – a ten stačí. Vidí normálně, ale je přenašečka.',
        dd: 'Oba chromozomy X nesou vadnou alelu. Barvoslepá (u žen to je vzácné).',
      };
      return table[s] ?? '';
    }
  }
}

export function zygosityExplain(z: Zygosity): string {
  if (z === 'homo') return 'Dvě stejné alely – homozygot.';
  if (z === 'hetero') return 'Dvě různé alely – heterozygot.';
  return 'Muž má jen jeden chromozom X, takže od tohoto genu má jedinou kopii.';
}
