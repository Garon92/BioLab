/**
 * Scénáře „buněčné továrny“: co vyrábí každá ze dvou kopií genu a co z toho plyne pro fenotyp.
 * Čistá logika bez Reactu (testováno v dominance.test.ts).
 */
import { TRAITS, type Genotype, type Phenotype, type TraitDef } from '@/lib/genetics/inheritance';
import { chromosome } from '@/lib/genetics/chromosomes';
import { NOTABLE_GENES } from '@/lib/genetics/genes';

export type Origin = 'mom' | 'dad';
export type ScenarioId = 'cf' | 'abo' | 'hd' | 'fh' | 'sickle';

/** Co se stane s bílkovinou z dané alely. */
export type ProductKind =
  | 'ok' // funguje normálně
  | 'broken' // nefunkční (špatně složená, zkrácená) – buňka ji rozloží nebo nic nedělá
  | 'harmful' // škodí sama o sobě (zisk funkce)
  | 'variant'; // funguje, ale jinak (HbS)

export interface ScenarioAllele {
  id: string;
  symbol: string;
  /** krátký název do výběru alely */
  name: string;
  product: ProductKind;
}

export interface MeterSegment {
  origin: Origin | null;
  value: number;
}

export interface MeterSpec {
  id: string;
  label: string;
  /** úseky naskládané za sebou (0…1 celé stupnice); barva podle kopie genu */
  segments: MeterSegment[];
  valueText: string;
  threshold?: { at: number; label: string };
  scale?: readonly [string, string];
}

export interface ScenarioResult {
  phenotype: Phenotype;
  zygosity: 'homozygot' | 'heterozygot';
  meters: MeterSpec[];
  /** značky na krvince (jen AB0) */
  chips?: { id: string; label: string; on: boolean }[];
  explanation: string;
  note?: string;
}

export interface Scenario {
  id: ScenarioId;
  /** popisek v přepínači */
  tab: string;
  trait: TraitDef;
  /** typ dědičnosti do štítku */
  pattern: string;
  gene: string;
  chromosome: string;
  /** poloha genu na chromozomu 0…1 od konce p (pro malý obrázek chromozomu) */
  locusPos: number;
  centromere: number;
  /** jedna věta o bílkovině */
  lead: string;
  alleles: readonly ScenarioAllele[];
  defaults: readonly [string, string];
  /** co si vyzkoušet dál – podle aktuálních alel */
  hint(mom: string, dad: string): string;
  evaluate(mom: string, dad: string): ScenarioResult;
}

// ───────────────────────── pomocné funkce ─────────────────────────

function locus(symbol: string): { pos: number; centromere: number } {
  const g = NOTABLE_GENES.find((x) => x.symbol === symbol);
  if (!g) return { pos: 0.5, centromere: 0.4 };
  const c = chromosome(g.chromosome);
  return { pos: g.positionMb / c.lengthMb, centromere: c.centromere };
}

const zyg = (mom: string, dad: string): 'homozygot' | 'heterozygot' => (mom === dad ? 'homozygot' : 'heterozygot');

/** Úseky stupnice: každá kopie s daným typem produktu přispívá polovinou. */
function halves(mom: string, dad: string, pick: (allele: string) => boolean): MeterSegment[] {
  const out: MeterSegment[] = [];
  if (pick(mom)) out.push({ origin: 'mom', value: 0.5 });
  if (pick(dad)) out.push({ origin: 'dad', value: 0.5 });
  return out;
}

const pct = (v: number) => `${Math.round(v * 100)} %`;

// ───────────────────────── familiární hypercholesterolemie (jen v této kapitole) ─────────────────────────

/** Familiární hypercholesterolemie (gen LDLR) – neúplná dominance. Není ve sdílených TRAITS. */
export const FH_TRAIT: TraitDef = {
  id: 'fh',
  nameCs: 'Familiární hypercholesterolemie',
  gene: 'LDLR',
  chromosome: '19',
  mode: 'autosomal',
  patternCs: 'neúplná dominance (mezistupeň)',
  alleles: [
    { id: 'N', symbol: 'N', nameCs: 'funkční receptor LDLR', roleCs: 'neúplně dominantní' },
    { id: 'f', symbol: 'f', nameCs: 'nefunkční receptor LDLR', roleCs: 'neúplně dominantní' },
  ],
  phenotype(g) {
    const n = g.filter((a) => a === 'f').length;
    if (n === 2) return { id: 'hofh', labelCs: 'velmi vysoký cholesterol', status: 'affected', noteCs: 'homozygotní FH – vzácná' };
    if (n === 1) return { id: 'hefh', labelCs: 'zvýšený cholesterol (FH)', status: 'affected', noteCs: 'heterozygotní FH' };
    return { id: 'normal', labelCs: 'normální cholesterol', status: 'healthy' };
  },
  defaultMother: ['N', 'N'],
  defaultFather: ['N', 'f'],
  descriptionCs:
    'Receptor LDLR na jaterních buňkách vychytává z krve částice LDL, které nesou cholesterol. Čím méně receptorů, tím víc LDL zůstane v krvi.',
  factsCs: ['Familiární hypercholesterolemii má zhruba 1 z 250–300 lidí.'],
};

/** Přibližná hladina LDL v krvi jako násobek normálu podle počtu funkčních kopií LDLR. */
export function fhLdlFold(functionalCopies: number): number {
  if (functionalCopies >= 2) return 1;
  if (functionalCopies === 1) return 2;
  return 5;
}

export const FH_LDL_SCALE_MAX = 6;

// ───────────────────────── scénáře ─────────────────────────

const cfLocus = locus('CFTR');
const aboLocus = locus('ABO');
const hdLocus = locus('HTT');
const fhLocus = locus('LDLR');
const hbbLocus = locus('HBB');

/** Orientační hranice funkce CFTR, pod kterou vzniká cystická fibróza (viz zjednodušení v textu). */
export const CF_THRESHOLD = 0.1;

const cf: Scenario = {
  id: 'cf',
  tab: 'Cystická fibróza',
  trait: TRAITS.cf,
  pattern: 'recesivní · ztráta funkce',
  gene: 'CFTR',
  chromosome: '7',
  locusPos: cfLocus.pos,
  centromere: cfLocus.centromere,
  lead: 'Gen CFTR je návod na kanál v membráně buněk dýchacích cest. Kanálem odcházejí z buňky chloridy, za nimi voda – a hlen zůstává řídký.',
  alleles: [
    { id: 'N', symbol: 'N', name: 'funkční CFTR', product: 'ok' },
    { id: 'c', symbol: 'c', name: 'mutovaná (např. F508del)', product: 'broken' },
  ],
  defaults: ['N', 'c'],
  hint(mom, dad) {
    const n = (mom === 'N' ? 1 : 0) + (dad === 'N' ? 1 : 0);
    if (n === 2) return 'Přepni jednu kopii na c a sleduj, jestli to buňce vadí.';
    if (n === 1) return 'Přepni i druhou kopii na c. Zmizí i zbylá polovina kanálů.';
    return 'Vrať jednu kopii na N. Polovina kanálů na zdraví stačí.';
  },
  evaluate(mom, dad) {
    const g: Genotype = [mom, dad];
    const works = (a: string) => a === 'N';
    const segments = halves(mom, dad, works);
    const total = segments.reduce((s, x) => s + x.value, 0);
    const n = (works(mom) ? 1 : 0) + (works(dad) ? 1 : 0);
    const explanation =
      n === 2
        ? 'Obě kopie vyrábějí funkční kanál CFTR. Chloridy a za nimi voda odcházejí z buňky a hlen zůstává řídký.'
        : n === 1
          ? 'Funkční kopie vyrobí zhruba polovinu kanálů – a to stačí. Hlen zůstává řídký, člověk je zdravý přenašeč. Proto je alela c recesivní: vedle funkční kopie se neprojeví.'
          : 'Žádná kopie nevyrábí funkční kanál. Chloridy neodcházejí, hlen v plicích a slinivce zhoustne a ucpává je. To je cystická fibróza.';
    return {
      phenotype: TRAITS.cf.phenotype(g),
      zygosity: zyg(mom, dad),
      meters: [
        {
          id: 'cftr',
          label: 'Funkční kanály CFTR',
          segments,
          valueText: n === 1 ? 'asi 50 %' : pct(total),
          threshold: { at: CF_THRESHOLD, label: 'hranice nemoci (zhruba)' },
          scale: ['0 %', '100 %'],
        },
      ],
      explanation,
      note: n === 1 ? 'Přenašečem je zhruba 1 z 25–30 lidí evropského původu.' : undefined,
    };
  },
};

const abo: Scenario = {
  id: 'abo',
  tab: 'Krevní skupina',
  trait: TRAITS.abo,
  pattern: 'A a B kodominantní · 0 recesivní',
  gene: 'ABO',
  chromosome: '9',
  locusPos: aboLocus.pos,
  centromere: aboLocus.centromere,
  lead: 'Gen ABO je návod na enzym, který na povrch červených krvinek přidává cukernou značku. Enzym A přidává značku A, enzym B značku B.',
  alleles: [
    { id: 'A', symbol: 'A', name: 'enzym A', product: 'ok' },
    { id: 'B', symbol: 'B', name: 'enzym B', product: 'ok' },
    { id: 'O', symbol: '0', name: 'nefunkční enzym', product: 'broken' },
  ],
  defaults: ['A', 'O'],
  hint(mom, dad) {
    const g = [mom, dad].sort().join('');
    if (g === 'AB') return 'Dej jedné kopii alelu 0. Zbylá značka se projeví sama – 0 je recesivní.';
    if (g === 'AO') return 'Změň kopii s alelou 0 na B. Krvinka ponese obě značky vedle sebe.';
    if (g === 'BO') return 'Změň kopii s alelou 0 na A. Krvinka ponese obě značky vedle sebe.';
    if (g === 'OO') return 'Dej jedné kopii alelu A nebo B. Stačí jediná funkční kopie.';
    return 'Změň jednu kopii na 0. Krevní skupina se nezmění.';
  },
  evaluate(mom, dad) {
    const g: Genotype = [mom, dad];
    const ph = TRAITS.abo.phenotype(g);
    const hasA = mom === 'A' || dad === 'A';
    const hasB = mom === 'B' || dad === 'B';
    let explanation: string;
    if (hasA && hasB) {
      explanation =
        'Enzym A přidává značku A, enzym B značku B. Krvinky nesou obě značky vedle sebe – žádná alela nepřebije tu druhou. To je kodominance: skupina AB.';
    } else if (hasA || hasB) {
      const t = hasA ? 'A' : 'B';
      explanation =
        mom === dad
          ? `Obě kopie vyrábějí enzym ${t}. Krvinky nesou jen značku ${t}: skupina ${t}.`
          : `Enzym ${t} z jedné kopie stačí – pracuje znovu a znovu, takže krvinky jsou značkou ${t} pokryté. Alela 0 nepřidá nic, takže není vidět: je recesivní. Skupina ${t}.`;
    } else {
      explanation =
        'Ani jedna kopie nevyrábí funkční enzym. Krvinky mají jen základní cukerný řetězec bez značky: skupina 0. Recesivní alela se projeví jen ve dvou kopiích.';
    }
    return {
      phenotype: ph,
      zygosity: zyg(mom, dad),
      meters: [],
      chips: [
        { id: 'A', label: 'značka A', on: hasA },
        { id: 'B', label: 'značka B', on: hasB },
      ],
      explanation,
      note:
        !hasA && !hasB
          ? 'Většině alel 0 chybí v genu jediná báze. Posunutý čtecí rámec pak enzym rozbije.'
          : undefined,
    };
  },
};

const hd: Scenario = {
  id: 'hd',
  tab: 'Huntingtonova choroba',
  trait: TRAITS.hd,
  pattern: 'dominantní · škodlivý produkt',
  gene: 'HTT',
  chromosome: '4',
  locusPos: hdLocus.pos,
  centromere: hdLocus.centromere,
  lead: 'Gen HTT je návod na bílkovinu huntingtin, kterou potřebují nervové buňky. Mutovaná verze má příliš dlouhý úsek opakování CAG.',
  alleles: [
    { id: 'H', symbol: 'H', name: 'prodloužený úsek CAG', product: 'harmful' },
    { id: 'h', symbol: 'h', name: 'běžná délka CAG', product: 'ok' },
  ],
  defaults: ['H', 'h'],
  hint(mom, dad) {
    const n = (mom === 'H' ? 1 : 0) + (dad === 'H' ? 1 : 0);
    if (n === 0) return 'Přepni jednu kopii na H. Zdravá druhá kopie to nezachrání.';
    if (n === 1) return 'Přepni na H i druhou kopii – výsledek se skoro nezmění. Nemoc zmizí, jen když jsou obě kopie h.';
    return 'Vrať jednu kopii na h. Nemoc zůstane – škodlivá bílkovina se vyrábí dál.';
  },
  evaluate(mom, dad) {
    const g: Genotype = [mom, dad];
    const nH = (mom === 'H' ? 1 : 0) + (dad === 'H' ? 1 : 0);
    const explanation =
      nH === 0
        ? 'Obě kopie mají běžnou délku úseku CAG a huntingtin funguje normálně. Neuron je zdravý.'
        : nH === 1
          ? 'Mutovaná kopie vyrábí huntingtin s příliš dlouhým řetězcem glutaminů. Ten se shlukuje a pomalu poškozuje neurony. Zdravá kopie dál vyrábí normální huntingtin, ale škodlivý protein neodstraní. Proto stačí jediná kopie: alela H je dominantní.'
        : 'Obě kopie vyrábějí škodlivý huntingtin. Nemoc začíná zhruba ve stejném věku jako s jednou kopií, jen může rychleji postupovat. Rozhoduje už samotná přítomnost škodlivé bílkoviny.';
    return {
      phenotype: TRAITS.hd.phenotype(g),
      zygosity: zyg(mom, dad),
      meters: [
        {
          id: 'normal',
          label: 'Běžný huntingtin',
          segments: halves(mom, dad, (a) => a === 'h'),
          valueText: pct((2 - nH) / 2),
          scale: ['0 %', '100 %'],
        },
        {
          id: 'harmful',
          label: 'Škodlivý huntingtin',
          segments: halves(mom, dad, (a) => a === 'H'),
          valueText: nH === 0 ? 'žádný' : nH === 1 ? 'z jedné kopie' : 'z obou kopií',
          threshold: { at: 0.04, label: 'škodí už malé množství' },
          scale: ['žádný', 'z obou kopií'],
        },
      ],
      explanation,
      note: nH > 0 ? 'Nemoc se obvykle projeví mezi 30. a 50. rokem života.' : undefined,
    };
  },
};

const fh: Scenario = {
  id: 'fh',
  tab: 'Cholesterol (FH)',
  trait: FH_TRAIT,
  pattern: 'neúplná dominance · mezistupeň',
  gene: 'LDLR',
  chromosome: '19',
  locusPos: fhLocus.pos,
  centromere: fhLocus.centromere,
  lead: 'Gen LDLR je návod na receptor, kterým jaterní buňky vychytávají z krve částice LDL s cholesterolem. Tady záleží na tom, kolik receptorů je.',
  alleles: [
    { id: 'N', symbol: 'N', name: 'funkční receptor', product: 'ok' },
    { id: 'f', symbol: 'f', name: 'nefunkční receptor', product: 'broken' },
  ],
  defaults: ['N', 'f'],
  hint(mom, dad) {
    const n = (mom === 'N' ? 1 : 0) + (dad === 'N' ? 1 : 0);
    if (n === 2) return 'Přepni jednu kopii na f a sleduj receptory i LDL v krvi.';
    if (n === 1) return 'Přepni i druhou kopii na f. Heterozygot leží mezi oběma homozygoty.';
    return 'Porovnej NN, Nf a ff: receptorů je 100 %, asi 50 % a skoro nic.';
  },
  evaluate(mom, dad) {
    const g: Genotype = [mom, dad];
    const n = (mom === 'N' ? 1 : 0) + (dad === 'N' ? 1 : 0);
    const fold = fhLdlFold(n);
    const explanation =
      n === 2
        ? 'Obě kopie vyrábějí receptor LDLR. Játra vychytávají LDL z krve a cholesterol zůstává v normě.'
        : n === 1
          ? 'Funguje jen jedna kopie, takže receptorů je zhruba polovina – a ta nestačí (odborně haploinsuficience). Játra vychytají méně LDL a v krvi ho zůstává asi dvakrát víc. Heterozygot leží mezi oběma homozygoty – to je neúplná dominance.'
          : 'Funkční receptory skoro chybí. LDL zůstává v krvi, cholesterol je několikanásobně vyšší a bez léčby poškozuje srdce a cévy už v dětství.';
    return {
      phenotype: FH_TRAIT.phenotype(g, 'F'),
      zygosity: zyg(mom, dad),
      meters: [
        {
          id: 'receptors',
          label: 'Receptory LDLR na jaterní buňce',
          segments: halves(mom, dad, (a) => a === 'N'),
          valueText: n === 2 ? '100 %' : n === 1 ? 'asi 50 %' : 'skoro žádné',
          scale: ['0 %', '100 %'],
        },
        {
          id: 'ldl',
          label: 'LDL cholesterol v krvi',
          segments: [{ origin: null, value: fold / FH_LDL_SCALE_MAX }],
          valueText: n === 2 ? 'normální (1×)' : n === 1 ? 'asi 2× vyšší' : 'asi 4–6× vyšší',
          scale: ['0', `${FH_LDL_SCALE_MAX}× normálu`],
        },
      ],
      explanation,
      note:
        n === 1
          ? 'FH má zhruba 1 z 250–300 lidí, nejčastěji kvůli jedné vadné kopii LDLR. Lékaři ji řadí k dominantním nemocem, protože se projeví už u heterozygota. Dobře se léčí léky na snížení cholesterolu.'
          : n === 0
            ? 'Obě kopie nefunkční jsou vzácné – řádově 1 člověk z několika set tisíc.'
            : undefined,
    };
  },
};

const sickle: Scenario = {
  id: 'sickle',
  tab: 'Srpkovitá anémie',
  trait: TRAITS.sickle,
  pattern: 'bílkoviny kodominantní · nemoc recesivní',
  gene: 'HBB',
  chromosome: '11',
  locusPos: hbbLocus.pos,
  centromere: hbbLocus.centromere,
  lead: 'Gen HBB je návod na β-globin, součást hemoglobinu, který v krvinkách nese kyslík. Alela S mění jedinou aminokyselinu – vznikne hemoglobin HbS.',
  alleles: [
    { id: 'A', symbol: 'A', name: 'HbA – běžný', product: 'ok' },
    { id: 'S', symbol: 'S', name: 'HbS – srpkovitý', product: 'variant' },
  ],
  defaults: ['A', 'S'],
  hint(mom, dad) {
    const n = (mom === 'S' ? 1 : 0) + (dad === 'S' ? 1 : 0);
    if (n === 0) return 'Přepni jednu kopii na S. Krvinka ponese oba hemoglobiny.';
    if (n === 1) return 'Dej oběma kopiím alelu S a sleduj tvar krvinek.';
    return 'Vrať jednu kopii na A. Krvinky se zase zakulatí.';
  },
  evaluate(mom, dad) {
    const g: Genotype = [mom, dad];
    const nS = (mom === 'S' ? 1 : 0) + (dad === 'S' ? 1 : 0);
    // u nosiče tvoří HbS zhruba 35–45 % hemoglobinu (HbA se skládá o něco ochotněji)
    const share = (a: string, other: string) => (a === other ? 0.5 : a === 'S' ? 0.4 : 0.6);
    const segA: MeterSegment[] = [];
    const segS: MeterSegment[] = [];
    (['mom', 'dad'] as const).forEach((o) => {
      const a = o === 'mom' ? mom : dad;
      const other = o === 'mom' ? dad : mom;
      (a === 'S' ? segS : segA).push({ origin: o, value: share(a, other) });
    });
    const explanation =
      nS === 0
        ? 'Obě kopie vyrábějí běžný hemoglobin HbA. Krvinky jsou kulaté a pružné.'
        : nS === 1
          ? 'Krvinky obsahují oba hemoglobiny vedle sebe, zhruba 60 % HbA a 40 % HbS – na úrovni bílkovin je to kodominance. HbS je ale v krvince málo na to, aby se slepoval do vláken, a tak krvinky zůstávají kulaté. Nosič je obvykle zdravý.'
          : 'V krvinkách je skoro jen HbS. Při nedostatku kyslíku se slepuje do dlouhých vláken a krvinka se zkroutí do tvaru srpu. Srpky ucpávají drobné cévy a rychle se rozpadají. Nemoc se projeví jen se dvěma kopiemi – z pohledu nemoci je alela S recesivní.';
    return {
      phenotype: TRAITS.sickle.phenotype(g),
      zygosity: zyg(mom, dad),
      meters: [
        {
          id: 'hba',
          label: 'Hemoglobin HbA',
          segments: segA,
          valueText: nS === 0 ? 'skoro všechen' : nS === 1 ? 'asi 60 %' : 'žádný',
          scale: ['0 %', '100 %'],
        },
        {
          id: 'hbs',
          label: 'Hemoglobin HbS',
          segments: segS,
          valueText: nS === 0 ? 'žádný' : nS === 1 ? 'asi 40 %' : 'skoro všechen',
          scale: ['0 %', '100 %'],
        },
      ],
      explanation,
      note: nS === 1 ? 'Nosičství částečně chrání před těžkou malárií. Proto je alela S častá tam, kde se malárie vyskytuje.' : undefined,
    };
  },
};

export const SCENARIOS: Readonly<Record<ScenarioId, Scenario>> = { cf, abo, hd, fh, sickle };
export const SCENARIO_ORDER: readonly ScenarioId[] = ['cf', 'abo', 'hd', 'fh', 'sickle'];

export function alleleOf(sc: Scenario, id: string): ScenarioAllele {
  return sc.alleles.find((a) => a.id === id) ?? sc.alleles[0];
}
