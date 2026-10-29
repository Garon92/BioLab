/**
 * Odvozená data pro kapitolu Chromozomy – vše počítané z CHROMOSOMES a NOTABLE_GENES,
 * aby čísla seděla s ostatními kapitolami.
 */
import { CHROMOSOMES, chromosome, type ChromosomeInfo } from '@/lib/genetics/chromosomes';
import { NOTABLE_GENES, genesOnChromosome, type NotableGene } from '@/lib/genetics/genes';
import { TRAITS, type Genotype, type TraitDef } from '@/lib/genetics/inheritance';
import { FACTS } from '@/content/facts';

/** Délka jedné sady všech různých chromozomů (1–22, X, Y) v Mb – základ pro „% genomu“. */
export const GENOME_MB = CHROMOSOMES.reduce((a, c) => a + c.lengthMb, 0);

/** Součet přibližných počtů genů pro bílkoviny ze všech chromozomů (≈ 20 000). */
export const TOTAL_GENES = CHROMOSOMES.reduce((a, c) => a + c.genesApprox, 0);

/** Průměrná hustota genů (geny na 1 Mb). */
export const MEAN_DENSITY = TOTAL_GENES / GENOME_MB;

export function geneDensity(c: ChromosomeInfo): number {
  return c.genesApprox / c.lengthMb;
}

/** Délka natažené DNA chromozomu v centimetrech (0,34 nm na pár bází). */
export function stretchedCm(c: ChromosomeInfo): number {
  return c.lengthMb * 1e6 * FACTS.bpRiseNm.value * 1e-7;
}

/**
 * Nezlomitelná mezera za každým číslem („20 000 genů“, „2 metry“, „2 %“): číslo se na konci řádku
 * neoddělí od toho, co počítá. (Texty z FACTS mají ošetřené tisíce a jednotky, ale ne třeba „2 metry“.)
 */
export function nb(text: string): string {
  return text.replace(/(\d) (?=\S)/g, '$1\u00a0');
}

/** Rozklad cytogenetické polohy „7q31.2“ → chromozom 7, raménko q, proužek 31.2. */
export function parseBand(band: string): { chr: string; arm: 'p' | 'q'; rest: string } | null {
  const m = /^(\d{1,2}|X|Y)([pq])(.+)$/.exec(band);
  if (!m) return null;
  return { chr: m[1], arm: m[2] as 'p' | 'q', rest: m[3] };
}

/** Geny seřazené od konce raménka p. */
export function sortedGenes(id: string): NotableGene[] {
  return genesOnChromosome(id).sort((a, b) => a.positionMb - b.positionMb);
}

/**
 * Popis polohy centromery. `term` je odborný název tvaru (slovníček „metacentricky“ vysvětluje oba):
 * centromera skoro uprostřed (p tvoří aspoň 40 % délky: chromozomy 1, 3, 16, 19, 20) = metacentrický,
 * mimo střed = submetacentrický. Akrocentrické a Y ho nemají – mají vlastní popis.
 */
export function shapeText(c: ChromosomeInfo): { title: string; text: string; term?: 'metacentrický' | 'submetacentrický' } {
  const pShare = Math.round(c.centromere * 100);
  if (c.acrocentric) {
    return {
      title: 'akrocentrický',
      text: `Centromera leží blízko jednoho konce. Krátké raménko p nenese skoro žádné geny pro bílkoviny, jen opakující se úseky a geny pro ribozomovou RNA. DNA je v něm přesto přes 10\u00a0milionů párů bází (asi ${pShare}\u00a0% délky).`,
    };
  }
  if (c.kind === 'Y') {
    return {
      title: 'malý, centromera blízko konce',
      text: `Raménko p tvoří asi ${pShare}\u00a0% délky. Tvarem se Y podobá akrocentrickým chromozomům, ale nenese geny pro ribozomovou RNA.`,
    };
  }
  if (c.centromere >= 0.4) {
    return {
      title: 'centromera skoro uprostřed',
      term: 'metacentrický',
      text: `Raménko p tvoří asi ${pShare}\u00a0% délky, raménka jsou podobně dlouhá.`,
    };
  }
  return {
    title: 'centromera mimo střed',
    term: 'submetacentrický',
    text: `Krátké raménko p tvoří asi ${pShare}\u00a0% délky, zbytek je dlouhé raménko q.`,
  };
}

// ───────────────────────── Lokus a alely ─────────────────────────

export type LocusGeneId = 'ABO' | 'RHD' | 'ABCC11' | 'CFTR';

export interface LocusGene {
  id: LocusGeneId;
  trait: TraitDef;
  chromosome: ChromosomeInfo;
  band: string;
  positionMb: number;
  /** krátký popisek do přepínače */
  short: string;
  /** čím se alely liší přímo v DNA */
  dnaCs: string;
  /** jednovětné vysvětlení výsledku pro daný genotyp (alela od matky, alela od otce) */
  explain: (mom: string, dad: string) => string;
  defaultMom: string;
  defaultDad: string;
  /** alela, která znamená, že gen na chromozomu úplně chybí (delece) – kreslí se jako prázdné místo */
  absent?: string;
}

function gene(symbol: string): NotableGene {
  const g = NOTABLE_GENES.find((x) => x.symbol === symbol);
  if (!g) throw new Error(`Gen ${symbol} chybí v NOTABLE_GENES`);
  return g;
}

const both = (m: string, d: string, a: string, b: string) => (m === a && d === b) || (m === b && d === a);

export const LOCUS_GENES: readonly LocusGene[] = [
  {
    id: 'ABO',
    trait: TRAITS.abo,
    chromosome: chromosome('9'),
    band: gene('ABO').band,
    positionMb: gene('ABO').positionMb,
    short: 'krevní skupina',
    dnaCs:
      'Většina alel 0 má v genu o jedno písmeno (G) méně. Všechna další písmena se pak čtou posunutá, a tak enzym nefunguje. Alely A a B se liší sedmi bázemi; čtyři z těch rozdílů vymění jednu stavební kostku enzymu (aminokyselinu) – a tím i to, jakou cukernou značku enzym přidává.',
    explain: (m, d) => {
      if (m === d) {
        if (m === 'O') return 'Ani jedna kopie nevyrábí funkční enzym, takže na krvinkách není značka A ani B.';
        return `Obě kopie vyrábějí stejný enzym, který na krvinky přidává značku ${m}.`;
      }
      if (both(m, d, 'A', 'B')) return 'Obě alely fungují a každá přidá svou značku. Projeví se obě zároveň – to je kodominance.';
      const working = m === 'O' ? d : m;
      return `Alela ${working} vyrábí funkční enzym, alela 0 ne. Na krvinkách je jen značka ${working}, takže 0 se neprojeví.`;
    },
    defaultMom: 'A',
    defaultDad: 'O',
  },
  {
    id: 'RHD',
    trait: TRAITS.rh,
    chromosome: chromosome('1'),
    band: gene('RHD').band,
    positionMb: gene('RHD').positionMb,
    short: 'Rh faktor',
    dnaCs: 'U Rh negativních lidí evropského původu gen RHD na chromozomu obvykle úplně chybí (delece celého genu).',
    explain: (m, d) => {
      if (m === 'D' && d === 'D') return 'Gen RHD je na obou chromozomech, krvinky nesou antigen D.';
      if (m === 'd' && d === 'd') return 'Gen RHD chybí na obou chromozomech, takže antigen D nevznikne.';
      return 'Gen RHD je jen na jednom z chromozomů, ale i jedna kopie stačí, aby krvinky nesly antigen D.';
    },
    defaultMom: 'D',
    defaultDad: 'd',
    absent: 'd',
  },
  {
    id: 'ABCC11',
    trait: TRAITS.earwax,
    chromosome: chromosome('16'),
    band: gene('ABCC11').band,
    positionMb: gene('ABCC11').positionMb,
    short: 'ušní maz',
    dnaCs: 'Alely se liší jediným písmenem: G (vlhký maz) nebo A (suchý maz). Záměna změní jednu aminokyselinu a přenašeč přestane fungovat.',
    explain: (m, d) => {
      if (m === 'W' && d === 'W') return 'Obě kopie přenašeče fungují, maz je vlhký.';
      if (m === 'w' && d === 'w') return 'Obě kopie jsou vypnuté, maz je suchý.';
      return 'Jedna funkční kopie stačí, maz je vlhký. Alelu pro suchý maz ale můžeš předat dětem.';
    },
    defaultMom: 'W',
    defaultDad: 'w',
  },
  {
    id: 'CFTR',
    trait: TRAITS.cf,
    chromosome: chromosome('7'),
    band: gene('CFTR').band,
    positionMb: gene('CFTR').positionMb,
    short: 'cystická fibróza',
    dnaCs:
      'Nejčastější mutace F508del: chybějí tři báze, a tím jedna stavební kostka bílkoviny (aminokyselina fenylalanin na pozici 508). Bílkovina se špatně složí a na povrch buňky se skoro nedostane.',
    explain: (m, d) => {
      if (m === 'N' && d === 'N') return 'Obě kopie vyrábějí funkční kanál CFTR.';
      if (m === 'c' && d === 'c') return 'Obě kopie jsou poškozené a funkční kanál CFTR chybí. To je cystická fibróza.';
      return 'Jedna funkční kopie stačí, takže se nemoc neprojeví. Alelu c ale můžeš předat dětem: jsi přenašeč.';
    },
    defaultMom: 'N',
    defaultDad: 'c',
  },
];

export function locusGene(id: LocusGeneId): LocusGene {
  return LOCUS_GENES.find((g) => g.id === id)!;
}

export function genotypeOf(mom: string, dad: string): Genotype {
  return [mom, dad];
}
