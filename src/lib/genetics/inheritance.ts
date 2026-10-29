/**
 * Mendelovská dědičnost jednoho genu: alely, genotypy, fenotypy, Punnettův čtverec, simulace dětí.
 * Genotyp = pole alel. Autozomy: 2 alely. Geny na X: žena 2 alely, muž 1 alela (druhý je Y).
 */
import type { Rng } from '../random';

export type Sex = 'F' | 'M';
export type Mode = 'autosomal' | 'x-linked';
export type Status = 'neutral' | 'healthy' | 'carrier' | 'affected';

export const STATUS_LABEL: Readonly<Record<Status, string>> = {
  neutral: 'běžná varianta',
  healthy: 'zdravý',
  carrier: 'přenašeč',
  affected: 'projevuje se',
};

export interface AlleleDef {
  id: string;
  /** zápis alely v genotypu, např. 'A', '0', 'c' */
  symbol: string;
  nameCs: string;
  /** dominantní / recesivní / kodominantní – pro popisky */
  roleCs: string;
}

export interface Phenotype {
  id: string;
  labelCs: string;
  status: Status;
  noteCs?: string;
}

export type Genotype = readonly string[];

export interface TraitDef {
  id: string;
  nameCs: string;
  gene: string;
  chromosome: string;
  mode: Mode;
  /** např. „autozomálně recesivní“ */
  patternCs: string;
  alleles: readonly AlleleDef[];
  phenotype(g: Genotype, sex: Sex): Phenotype;
  defaultMother: Genotype;
  defaultFather: Genotype;
  descriptionCs: string;
  /** krátké doplňující údaje (četnost apod.) */
  factsCs: readonly string[];
}

const has = (g: Genotype, allele: string) => g.includes(allele);
const count = (g: Genotype, allele: string) => g.filter((a) => a === allele).length;

export const TRAITS = {
  abo: {
    id: 'abo',
    nameCs: 'Krevní skupina AB0',
    gene: 'ABO',
    chromosome: '9',
    mode: 'autosomal',
    patternCs: 'A a B kodominantní, 0 recesivní',
    alleles: [
      { id: 'A', symbol: 'A', nameCs: 'alela A', roleCs: 'kodominantní s B, dominantní nad 0' },
      { id: 'B', symbol: 'B', nameCs: 'alela B', roleCs: 'kodominantní s A, dominantní nad 0' },
      { id: 'O', symbol: '0', nameCs: 'alela 0', roleCs: 'recesivní (enzym nefunguje)' },
    ],
    phenotype(g) {
      const a = has(g, 'A');
      const b = has(g, 'B');
      if (a && b) return { id: 'AB', labelCs: 'skupina AB', status: 'neutral' };
      if (a) return { id: 'A', labelCs: 'skupina A', status: 'neutral' };
      if (b) return { id: 'B', labelCs: 'skupina B', status: 'neutral' };
      return { id: 'O', labelCs: 'skupina 0', status: 'neutral' };
    },
    defaultMother: ['A', 'O'],
    defaultFather: ['B', 'O'],
    descriptionCs:
      'Gen ABO kóduje enzym, který na povrch červených krvinek přidává cukerné značky. Alela A přidává značku A, alela B značku B, alela 0 nefunkční enzym nedělá nic.',
    factsCs: ['Dva rodiče se skupinou A a B mohou mít dítě s kteroukoli ze čtyř skupin.'],
  },
  rh: {
    id: 'rh',
    nameCs: 'Rh faktor',
    gene: 'RHD',
    chromosome: '1',
    mode: 'autosomal',
    patternCs: 'Rh+ dominantní, Rh− recesivní',
    alleles: [
      { id: 'D', symbol: 'D', nameCs: 'alela D (antigen RhD)', roleCs: 'dominantní' },
      { id: 'd', symbol: 'd', nameCs: 'alela d (gen chybí)', roleCs: 'recesivní' },
    ],
    phenotype(g) {
      return has(g, 'D')
        ? { id: 'pos', labelCs: 'Rh pozitivní (Rh+)', status: 'neutral' }
        : { id: 'neg', labelCs: 'Rh negativní (Rh−)', status: 'neutral' };
    },
    defaultMother: ['D', 'd'],
    defaultFather: ['D', 'd'],
    descriptionCs:
      'U Rh− lidí evropského původu gen RHD obvykle úplně chybí (delece). Stačí jedna kopie genu a krvinky nesou antigen D.',
    factsCs: ['V Evropě je Rh negativních zhruba 15 % lidí.'],
  },
  cf: {
    id: 'cf',
    nameCs: 'Cystická fibróza',
    gene: 'CFTR',
    chromosome: '7',
    mode: 'autosomal',
    patternCs: 'autozomálně recesivní',
    alleles: [
      { id: 'N', symbol: 'N', nameCs: 'funkční CFTR', roleCs: 'dominantní' },
      { id: 'c', symbol: 'c', nameCs: 'mutovaná CFTR (např. F508del)', roleCs: 'recesivní' },
    ],
    phenotype(g) {
      const n = count(g, 'c');
      if (n === 2) return { id: 'cf', labelCs: 'cystická fibróza', status: 'affected' };
      if (n === 1) return { id: 'carrier', labelCs: 'zdravý přenašeč', status: 'carrier' };
      return { id: 'healthy', labelCs: 'zdravý', status: 'healthy' };
    },
    defaultMother: ['N', 'c'],
    defaultFather: ['N', 'c'],
    descriptionCs:
      'Bílkovina CFTR je kanál pro chloridové ionty. Jedna funkční kopie genu stačí, proto je přenašeč zdravý. Nemoc vzniká, až když jsou obě kopie poškozené.',
    factsCs: ['Přenašečem je zhruba 1 z 25–30 lidí evropského původu.'],
  },
  hd: {
    id: 'hd',
    nameCs: 'Huntingtonova choroba',
    gene: 'HTT',
    chromosome: '4',
    mode: 'autosomal',
    patternCs: 'autozomálně dominantní',
    alleles: [
      { id: 'H', symbol: 'H', nameCs: 'prodloužený úsek CAG (nemoc)', roleCs: 'dominantní' },
      { id: 'h', symbol: 'h', nameCs: 'běžná délka úseku CAG', roleCs: 'recesivní' },
    ],
    phenotype(g) {
      return has(g, 'H')
        ? { id: 'hd', labelCs: 'Huntingtonova choroba', status: 'affected', noteCs: 'obvykle se projeví mezi 30. a 50. rokem' }
        : { id: 'healthy', labelCs: 'zdravý', status: 'healthy' };
    },
    defaultMother: ['h', 'h'],
    defaultFather: ['H', 'h'],
    descriptionCs:
      'Mutovaný huntingtin má příliš dlouhý řetězec glutaminů a pomalu poškozuje nervové buňky. Škodí sám o sobě, proto stačí jedna kopie – zdravá druhá kopie to nevyrovná.',
    factsCs: ['Dítě nemocného rodiče má 50% riziko, že alelu zdědí.'],
  },
  earwax: {
    id: 'earwax',
    nameCs: 'Typ ušního mazu',
    gene: 'ABCC11',
    chromosome: '16',
    mode: 'autosomal',
    patternCs: 'vlhký dominantní, suchý recesivní',
    alleles: [
      { id: 'W', symbol: 'W', nameCs: 'vlhký maz', roleCs: 'dominantní' },
      { id: 'w', symbol: 'w', nameCs: 'suchý maz', roleCs: 'recesivní' },
    ],
    phenotype(g) {
      return has(g, 'W')
        ? { id: 'wet', labelCs: 'vlhký ušní maz', status: 'neutral' }
        : { id: 'dry', labelCs: 'suchý ušní maz', status: 'neutral' };
    },
    defaultMother: ['W', 'w'],
    defaultFather: ['W', 'w'],
    descriptionCs:
      'Jedna záměna báze v genu ABCC11 vypne přenašeč, který do mazu přidává tuky. Kdo má obě kopie vypnuté, má suchý, šupinatý maz.',
    factsCs: ['Suchý maz má většina lidí ve východní Asii, v Evropě a Africe je vzácný.'],
  },
  sickle: {
    id: 'sickle',
    nameCs: 'Srpkovitá anémie',
    gene: 'HBB',
    chromosome: '11',
    mode: 'autosomal',
    patternCs: 'autozomálně recesivní (na úrovni bílkoviny kodominance)',
    alleles: [
      { id: 'A', symbol: 'A', nameCs: 'HbA – běžný hemoglobin', roleCs: 'dominantní pro nemoc' },
      { id: 'S', symbol: 'S', nameCs: 'HbS – srpkovitý hemoglobin', roleCs: 'recesivní pro nemoc' },
    ],
    phenotype(g) {
      const n = count(g, 'S');
      if (n === 2) return { id: 'scd', labelCs: 'srpkovitá anémie', status: 'affected' };
      if (n === 1)
        return { id: 'trait', labelCs: 'nosič (srpkovitý znak)', status: 'carrier', noteCs: 'obvykle zdravý, částečně chráněn před malárií' };
      return { id: 'healthy', labelCs: 'zdravý', status: 'healthy' };
    },
    defaultMother: ['A', 'S'],
    defaultFather: ['A', 'S'],
    descriptionCs:
      'Nosič vyrábí oba typy hemoglobinu zároveň (na úrovni bílkoviny jsou alely kodominantní), ale nemoc se projeví jen se dvěma kopiemi HbS.',
    factsCs: ['Nosičství chrání částečně před těžkou malárií, proto je HbS častý v Africe.'],
  },
  colorblind: {
    id: 'colorblind',
    nameCs: 'Červeno-zelená barvoslepost',
    gene: 'OPN1LW / OPN1MW',
    chromosome: 'X',
    mode: 'x-linked',
    patternCs: 'recesivní, vázaná na X',
    alleles: [
      { id: 'N', symbol: 'N', nameCs: 'normální barvocit', roleCs: 'dominantní' },
      { id: 'd', symbol: 'd', nameCs: 'porucha červeno-zeleného vidění', roleCs: 'recesivní' },
    ],
    phenotype(g, sex) {
      const n = count(g, 'd');
      if (sex === 'M') {
        return n === 1
          ? { id: 'cb', labelCs: 'barvoslepý', status: 'affected' }
          : { id: 'normal', labelCs: 'normální barvocit', status: 'healthy' };
      }
      if (n === 2) return { id: 'cb', labelCs: 'barvoslepá', status: 'affected' };
      if (n === 1) return { id: 'carrier', labelCs: 'přenašečka (vidí normálně)', status: 'carrier' };
      return { id: 'normal', labelCs: 'normální barvocit', status: 'healthy' };
    },
    defaultMother: ['N', 'd'],
    defaultFather: ['N'],
    descriptionCs:
      'Geny pro opsiny citlivé na červené a zelené světlo leží na X. Muž má jen jeden X, takže jediná vadná kopie se u něj projeví vždy.',
    factsCs: ['Týká se asi 8 % mužů a 0,5 % žen evropského původu.'],
  },
  hemophilia: {
    id: 'hemophilia',
    nameCs: 'Hemofilie A',
    gene: 'F8',
    chromosome: 'X',
    mode: 'x-linked',
    patternCs: 'recesivní, vázaná na X',
    alleles: [
      { id: 'H', symbol: 'H', nameCs: 'funkční faktor VIII', roleCs: 'dominantní' },
      { id: 'h', symbol: 'h', nameCs: 'nefunkční faktor VIII', roleCs: 'recesivní' },
    ],
    phenotype(g, sex) {
      const n = count(g, 'h');
      if (sex === 'M') {
        return n === 1
          ? { id: 'hemo', labelCs: 'hemofilie', status: 'affected' }
          : { id: 'healthy', labelCs: 'zdravý', status: 'healthy' };
      }
      if (n === 2) return { id: 'hemo', labelCs: 'hemofilie (velmi vzácné)', status: 'affected' };
      if (n === 1) return { id: 'carrier', labelCs: 'přenašečka', status: 'carrier' };
      return { id: 'healthy', labelCs: 'zdravá', status: 'healthy' };
    },
    defaultMother: ['H', 'h'],
    defaultFather: ['H'],
    descriptionCs:
      'Bez srážecího faktoru VIII se krev špatně sráží. Postihuje hlavně muže; ženy bývají přenašečky.',
    factsCs: ['Postihuje asi 1 z 5 000 narozených chlapců.'],
  },
} satisfies Record<string, TraitDef>;

export type TraitId = keyof typeof TRAITS;
export const TRAIT_LIST: readonly TraitDef[] = Object.values(TRAITS);

export function alleleSymbol(trait: TraitDef, alleleId: string): string {
  if (alleleId === 'Y') return 'Y';
  return trait.alleles.find((a) => a.id === alleleId)?.symbol ?? alleleId;
}

/** Seřadí alely konvenčně (podle pořadí v definici: obvykle dominantní první). */
export function sortGenotype(trait: TraitDef, g: Genotype): string[] {
  const order = trait.alleles.map((a) => a.id);
  return [...g].sort((x, y) => order.indexOf(x) - order.indexOf(y));
}

/** Části zápisu genotypu pro vykreslení; u genů na X: základ „X“ a horní index alely. */
export interface GenotypePart {
  base: string;
  sup?: string;
}

export function genotypeParts(trait: TraitDef, g: Genotype, sex: Sex): GenotypePart[] {
  const sorted = sortGenotype(trait, g);
  if (trait.mode === 'autosomal') return sorted.map((a) => ({ base: alleleSymbol(trait, a) }));
  const parts: GenotypePart[] = sorted.map((a) => ({ base: 'X', sup: alleleSymbol(trait, a) }));
  if (sex === 'M') parts.push({ base: 'Y' });
  return parts;
}

/** Prostý text genotypu: „A0“, „Nc“, „X^N X^d“, „X^d Y“ */
export function genotypeText(trait: TraitDef, g: Genotype, sex: Sex): string {
  return genotypeParts(trait, g, sex)
    .map((p) => (p.sup ? `${p.base}^${p.sup}` : p.base))
    .join(trait.mode === 'autosomal' ? '' : ' ');
}

/** Všechny možné genotypy pro dané pohlaví. */
export function possibleGenotypes(trait: TraitDef, sex: Sex): Genotype[] {
  const ids = trait.alleles.map((a) => a.id);
  if (trait.mode === 'x-linked' && sex === 'M') return ids.map((a) => [a]);
  const out: Genotype[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i; j < ids.length; j++) out.push([ids[i], ids[j]]);
  return out;
}

export interface GameteOption {
  /** id alely, nebo 'Y' u spermie nesoucí Y */
  allele: string;
  p: number;
}

/** Jaké gamety rodič tvoří a s jakou pravděpodobností (stejné alely se sloučí). */
export function gametesOf(trait: TraitDef, g: Genotype, sex: Sex): GameteOption[] {
  const raw: string[] = trait.mode === 'x-linked' && sex === 'M' ? [g[0], 'Y'] : [g[0], g[1]];
  const map = new Map<string, number>();
  for (const a of raw) map.set(a, (map.get(a) ?? 0) + 0.5);
  return [...map.entries()].map(([allele, p]) => ({ allele, p }));
}

export interface CrossCell {
  egg: string;
  sperm: string;
  child: Genotype;
  /** pohlaví je určené jen u genů na X (spermie s X → dcera, s Y → syn) */
  sex: Sex | null;
  p: number;
  phenotype: Phenotype;
}

export interface CrossOutcome {
  key: string;
  genotype: Genotype;
  sex: Sex | null;
  p: number;
  phenotype: Phenotype;
}

export interface PhenotypeOutcome {
  phenotype: Phenotype;
  p: number;
  /** pravděpodobnost u dcer a u synů zvlášť (u genů na X) */
  bySex?: { F: number; M: number };
}

export interface CrossResult {
  /** všechny „surové“ buňky Punnettova čtverce 2×2 (bez slučování) */
  grid: { eggs: string[]; sperms: string[]; cells: CrossCell[][] };
  genotypes: CrossOutcome[];
  phenotypes: PhenotypeOutcome[];
}

function childOf(trait: TraitDef, egg: string, sperm: string): { child: Genotype; sex: Sex | null } {
  if (trait.mode === 'x-linked') {
    return sperm === 'Y' ? { child: [egg], sex: 'M' } : { child: sortGenotype(trait, [egg, sperm]), sex: 'F' };
  }
  return { child: sortGenotype(trait, [egg, sperm]), sex: null };
}

/** Punnettův čtverec matky × otce. */
export function cross(trait: TraitDef, mother: Genotype, father: Genotype): CrossResult {
  const eggs = [mother[0], mother[1] ?? mother[0]];
  const sperms = trait.mode === 'x-linked' ? [father[0], 'Y'] : [father[0], father[1] ?? father[0]];
  const cells: CrossCell[][] = eggs.map((egg) =>
    sperms.map((sperm) => {
      const { child, sex } = childOf(trait, egg, sperm);
      return { egg, sperm, child, sex, p: 0.25, phenotype: trait.phenotype(child, sex ?? 'F') };
    }),
  );

  const gMap = new Map<string, CrossOutcome>();
  for (const cell of cells.flat()) {
    const key = `${cell.sex ?? ''}:${cell.child.join('')}`;
    const prev = gMap.get(key);
    if (prev) prev.p += cell.p;
    else gMap.set(key, { key, genotype: cell.child, sex: cell.sex, p: cell.p, phenotype: cell.phenotype });
  }

  const pMap = new Map<string, PhenotypeOutcome>();
  for (const cell of cells.flat()) {
    const key = cell.phenotype.id;
    const prev = pMap.get(key);
    const entry = prev ?? { phenotype: cell.phenotype, p: 0, bySex: trait.mode === 'x-linked' ? { F: 0, M: 0 } : undefined };
    entry.p += cell.p;
    // u genů na X: pravděpodobnost v rámci daného pohlaví (každé pohlaví má polovinu buněk)
    if (entry.bySex && cell.sex) entry.bySex[cell.sex] += cell.p * 2;
    pMap.set(key, entry);
  }

  return {
    grid: { eggs, sperms, cells },
    genotypes: [...gMap.values()],
    phenotypes: [...pMap.values()],
  };
}

export interface SimulatedChild {
  genotype: Genotype;
  sex: Sex;
  phenotype: Phenotype;
  egg: string;
  sperm: string;
}

/** Jedno náhodné dítě: každý rodič předá náhodně jednu ze svých dvou alel. */
export function randomChild(rng: Rng, trait: TraitDef, mother: Genotype, father: Genotype): SimulatedChild {
  const egg = rng.chance(0.5) ? mother[0] : mother[1] ?? mother[0];
  let sperm: string;
  let sex: Sex;
  if (trait.mode === 'x-linked') {
    const y = rng.chance(0.5);
    sperm = y ? 'Y' : father[0];
    sex = y ? 'M' : 'F';
  } else {
    sperm = rng.chance(0.5) ? father[0] : father[1] ?? father[0];
    sex = rng.chance(0.5) ? 'M' : 'F';
  }
  const { child } = childOf(trait, egg, sperm);
  return { genotype: child, sex, phenotype: trait.phenotype(child, sex), egg, sperm };
}

// ───────────────────────── Dva geny: nezávislost a vazba ─────────────────────────

/** Haplotyp = alely dvou genů na jednom chromozomu. */
export interface Haplotype {
  a: string;
  b: string;
}

export interface HaplotypeGamete {
  hap: Haplotype;
  p: number;
  recombinant: boolean;
}

/**
 * Gamety dvojnásobného heterozygota se dvěma haplotypy h1 a h2.
 * r = rekombinační frekvence: 0 = geny těsně vedle sebe (vždy spolu), 0,5 = různé chromozomy
 * nebo daleko od sebe (dědí se nezávisle).
 */
export function haplotypeGametes(h1: Haplotype, h2: Haplotype, r: number): HaplotypeGamete[] {
  const list: HaplotypeGamete[] = [
    { hap: h1, p: (1 - r) / 2, recombinant: false },
    { hap: h2, p: (1 - r) / 2, recombinant: false },
    { hap: { a: h1.a, b: h2.b }, p: r / 2, recombinant: true },
    { hap: { a: h2.a, b: h1.b }, p: r / 2, recombinant: true },
  ];
  const map = new Map<string, HaplotypeGamete>();
  for (const g of list) {
    const key = g.hap.a + g.hap.b;
    const prev = map.get(key);
    if (prev) {
      prev.p += g.p;
      prev.recombinant = prev.recombinant && g.recombinant;
    } else {
      map.set(key, { ...g, hap: { ...g.hap } });
    }
  }
  return [...map.values()].filter((g) => g.p > 0);
}

/** Přibližný převod vzdálenosti v centimorganech na rekombinační frekvenci (Haldaneova funkce). */
export function cmToRecombination(cM: number): number {
  return 0.5 * (1 - Math.exp((-2 * cM) / 100));
}
