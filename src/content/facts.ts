import { nbsp } from '@/lib/format';

/**
 * Ověřená čísla používaná napříč kapitolami. Když kapitola uvádí číslo, má ho brát odsud,
 * aby si kapitoly neodporovaly. `text` je hotový český zápis, `source` stručný zdroj.
 */
export interface Fact {
  value: number;
  /** hotový text pro čtenáře */
  text: string;
  source: string;
}

function fact(value: number, text: string, source: string): Fact {
  return { value, text: nbsp(text), source };
}

export const FACTS = {
  // ── genom ──
  genomeHaploidBp: fact(3.1e9, 'asi 3,1 miliardy párů bází', 'T2T-CHM13: 3,055 Gb (Nurk a kol., Science 2022)'),
  genomeDiploidBp: fact(6.2e9, 'přes 6 miliard párů bází', 'dvě sady po ~3,1 Gb'),
  proteinCodingGenes: fact(20000, 'asi 20 000 genů pro bílkoviny', 'GENCODE/Ensembl ~19 900'),
  codingFraction: fact(0.015, 'jen asi 1–2 % genomu', 'podíl kódujících exonů ~1,5 %'),
  chromosomes: fact(46, '46 chromozomů', 'Tjio a Levan 1956'),
  chromosomePairs: fact(23, '23 párů', '22 párů autozomů + XX nebo XY'),
  humanVariation: fact(0.001, 'asi 0,1 %', 'dva nepříbuzní lidé se liší zhruba v každé tisící bázi (SNV); 1000 Genomes'),
  variantsPerGenome: fact(4.5e6, 'zhruba 4–5 milionů míst', '1000 Genomes Project Consortium 2015'),
  chimpIdentity: fact(0.988, 'asi 98,8 %', 'srovnatelné úseky, jen záměny bází (Chimpanzee Sequencing Consortium 2005)'),

  // ── stavba DNA ──
  bpPerTurn: fact(10.5, 'asi 10,5 páru bází na otáčku', 'B-DNA v roztoku'),
  helixPitchNm: fact(3.5, 'asi 3,4–3,6 nm na otáčku', '10,5 bp × 0,34 nm'),
  helixDiameterNm: fact(2, 'asi 2 nm', 'B-DNA'),
  bpRiseNm: fact(0.34, '0,34 nm na pár bází', 'B-DNA'),
  dnaPerCellMeters: fact(2, 'asi 2 metry', '6,2 × 10⁹ bp × 0,34 nm ≈ 2,1 m'),
  nucleosomeBp: fact(147, '147 párů bází', 'Luger a kol. 1997'),
  nucleusDiameterUm: fact(6, 'asi 5–10 µm', 'typické jádro savčí buňky'),
  cellsInBody: fact(3.0e13, 'zhruba 30 bilionů buněk', 'Sender, Fuchs a Milo 2016 (referenční muž 70 kg); jiné odhady až 37 bilionů'),
  redBloodCellShare: fact(0.84, 'asi 84 % buněk jsou červené krvinky (bez jádra)', 'Sender a kol. 2016'),

  // ── replikace a chyby ──
  polymeraseErrorRaw: fact(1e-5, 'asi 1 chyba na 100 000 bází', 'samotné vybírání nukleotidů polymerázou (10⁻⁴–10⁻⁵)'),
  afterProofreading: fact(1e-7, 'asi 1 chyba na 10 milionů bází', 'po kontrolním čtení (~100× lepší)'),
  afterMismatchRepair: fact(1e-9, 'asi 1 chyba na miliardu bází i méně', 'po opravě chybného párování (10⁻⁹–10⁻¹⁰)'),
  forkSpeedNtPerSecond: fact(30, 'desítky bází za sekundu', 'lidská replikační vidlička typicky 1–2 kb/min (DNA combing)'),
  replicationOrigins: fact(40000, 'desítky tisíc počátků replikace', '~30 000–50 000 aktivních počátků v jedné S fázi'),
  sPhaseHours: fact(8, 'asi 8 hodin', 'typická S fáze lidské buňky'),

  // ── meióza a gamety ──
  assortmentCombinations: fact(8388608, '2²³ = 8 388 608 kombinací', 'nezávislá segregace 23 párů'),
  coupleCombinations: fact(7.0e13, 'asi 70 bilionů kombinací', '2²³ × 2²³ ≈ 7 × 10¹³, ještě bez crossing-overu'),
  crossoversFemale: fact(42, 'asi 42 crossing-overů', 'na autozomech jednoho vajíčka (Kong a kol. 2002: 42,8; Campbell a kol. 2015: 41,6); s chromozomem X asi o 2 víc'),
  crossoversMale: fact(26, 'asi 26 crossing-overů', 'na autozomech jedné spermie (Kong a kol. 2002: 25,9; Campbell a kol. 2015: 26,6)'),
  eggDiameterUm: fact(110, 'asi 0,1 mm (100–120 µm)', 'lidský oocyt bez obalu'),
  spermLengthUm: fact(55, 'asi 50–60 µm (hlavička asi 5 µm)', 'lidská spermie'),
  spermatogenesisDays: fact(70, 'zhruba 64–74 dní', 'Heller a Clermont 1963/1964; novější odhady ~70 dní'),
  oocytesFetalPeak: fact(7e6, 'asi 6–7 milionů', 'kolem 20. týdne nitroděložního vývoje'),
  oocytesAtBirth: fact(1.5e6, 'asi 1–2 miliony', 'při narození'),
  oocytesAtPuberty: fact(3.5e5, 'asi 300–400 tisíc', 'v pubertě'),
  ovulationsLifetime: fact(450, 'asi 400–500', 'za život ženy'),
  mtDnaCopiesEgg: fact(2e5, 'stovky tisíc kopií mtDNA', 'zralý oocyt ~100 000–600 000 kopií'),
  spermPerEjaculate: fact(2e8, 'desítky až stovky milionů', 'WHO: dolní referenční mez 39 milionů na ejakulát'),

  // ── mutace ──
  deNovoPerChild: fact(65, 'zhruba 60–70 nových mutací', 'Jónsson a kol., Nature 2017 (průměr ~70); Kong a kol. 2012'),
  deNovoPaternalShare: fact(0.8, 'asi 80 % od otce', 'Jónsson a kol. 2017'),
  deNovoPerYearFather: fact(1.5, 'asi o 1,5 mutace víc za každý rok věku otce', 'Jónsson a kol. 2017: 1,51/rok'),
  deNovoPerYearMother: fact(0.37, 'asi o 0,4 mutace víc za každý rok věku matky', 'Jónsson a kol. 2017: 0,37/rok'),
  germlineMutationRate: fact(1.2e-8, 'asi 1,2 × 10⁻⁸ na bázi a generaci', 'odhady z rodinných trií'),
  germlineDivisionsFemale: fact(23, 'asi 23 kopírování DNA (bez ohledu na věk)', 'Crow 2000: 22 mitóz a meióza – 24 dělení, 23 kopírování DNA, všechna před narozením; Drost a Lee 1995'),
  germlineDivisionsMale30: fact(380, 'asi 380 dělení ve 30 letech', 'Crow 2000: ~30 před pubertou + ~23 ročně'),

  // ── doplněno podle potřeb kapitol ──
  cellDiameterUm: fact(20, 'asi 10–30 µm', 'typická lidská buňka; Alberts, Molecular Biology of the Cell'),
  hairThicknessUm: fact(70, 'asi 0,07 mm (50–100 µm)', 'tloušťka lidského vlasu'),
  nucleosomeDiameterNm: fact(11, 'asi 11 nm', 'nukleozomové vlákno „korálky na niti“'),
  mitoticCompaction: fact(10000, 'asi 10 000× kratší než natažená DNA', 'mitotický chromozom; Alberts'),
  okazakiLengthNt: fact(150, 'asi 100–200 bází', 'Okazakiho fragmenty u eukaryot'),
  primerLengthNt: fact(10, 'asi 10 bází', 'RNA primer eukaryotní primázy (~7–12 nt)'),
  ribosomeSpeedAaPerSecond: fact(5, 'asi 5 aminokyselin za sekundu', 'eukaryotní ribozom (~3–8 aa/s)'),
  dnaLesionsPerCellDay: fact(7e4, 'desítky tisíc poškození DNA denně v každé buňce', 'Lindahl 1993; odhady 10⁴–10⁵'),
  rbcLifespanDays: fact(120, 'asi 120 dní', 'běžná červená krvinka; srpkovité krvinky jen asi 10–20 dní'),
  eggViabilityHours: fact(24, 'asi 12–24 hodin po ovulaci', 'doba, kdy lze vajíčko oplodit'),
  spermSurvivalDays: fact(5, 'až asi 5 dní', 'přežití spermií v ženských pohlavních cestách'),
  firstCleavageHours: fact(27, 'zhruba 24–30 hodin po oplození', 'první dělení zygoty'),
  sryActivationWeek: fact(7, 'kolem 6.–7. týdne vývoje', 'začátek působení genu SRY'),
  sexRatioAtBirth: fact(1.05, 'asi 105 chlapců na 100 dívek', 'přirozený poměr pohlaví při narození (WHO)'),
  oocyteArrestYears: fact(50, 'na 12 až asi 50 let', 'primární oocyty zastavené v profázi I od doby před narozením do ovulace'),
  polarBodies: fact(2, 'dvě, někdy tři (když se rozdělí i první)', 'oogeneze'),
  siblingSharing: fact(0.5, 'v průměru 50 %, rozpětí zhruba 37–62 %', 'Visscher a kol., PLoS Genet 2006: 0,374–0,617, průměr 0,498, SD 0,036'),
  xInactivationEscape: fact(0.15, 'asi 15 % genů na X', 'geny unikající inaktivaci X (Carrel a Willard, Nature 2005)'),
  heightHeritability: fact(0.8, 'asi 80 %', 'výška dospělých v dobře živených populacích; dvojčata z osmi zemí: muži 0,87–0,93, ženy 0,68–0,84 (Silventoinen a kol., Twin Res 2003); sourozenci podle sdílené DNA 0,80 (Visscher a kol. 2006)'),
  bloodGroupsCz: fact(0.42, 'A má asi 42 % lidí, 0 32 %, B 18 % a AB 8 %', 'Společnost pro transfuzní lékařství ČLS JEP, brožura Dárce krve, 3. vydání 2010'),
  rhNegativeCz: fact(0.15, 'asi 15 % lidí', 'Společnost pro transfuzní lékařství ČLS JEP, brožura Dárce krve, 3. vydání 2010'),
  mzTwinRate: fact(0.0035, 'asi 3–4 z 1 000 porodů', 'jednovaječná dvojčata, celosvětově poměrně stálé'),
} as const;

/** Riziko trisomie 21 (Downův syndrom) při porodu podle věku matky – přibližně. */
export const DOWN_RISK_BY_MATERNAL_AGE: readonly { age: number; oneIn: number }[] = [
  { age: 20, oneIn: 1450 },
  { age: 25, oneIn: 1350 },
  { age: 30, oneIn: 940 },
  { age: 35, oneIn: 350 },
  { age: 40, oneIn: 85 },
  { age: 45, oneIn: 35 },
];

/** Zdroj tabulky rizika – Morris, Mutton a Alberman 2002 (riziko při porodu, zaokrouhleno). */
export const DOWN_RISK_SOURCE = 'Morris a kol., J Med Screen 2002 – riziko při porodu, zaokrouhleno';

/**
 * Přibližný počet dělení buněk zárodečné linie před vznikem gamety (Crow 2000):
 * žena ~23 bez ohledu na věk; muž ~30 do puberty (≈ 15 let) a pak ~23 ročně.
 */
export function germlineDivisions(sex: 'F' | 'M', age: number): number {
  if (sex === 'F') return 23;
  if (age <= 15) return 30;
  return Math.round(30 + 23 * (age - 15));
}

/**
 * Zjednodušený odhad počtu de novo mutací u dítěte podle věku rodičů (lineární model podle
 * Jónssona a kol. 2017; konstanty zaokrouhleny). Slouží k ilustraci trendu, ne k předpovědi.
 */
export function expectedDeNovo(fatherAge: number, motherAge: number): { paternal: number; maternal: number; total: number } {
  const paternal = Math.max(0, 6 + 1.51 * fatherAge);
  const maternal = Math.max(0, 3.5 + 0.37 * motherAge);
  return { paternal, maternal, total: paternal + maternal };
}
