import type { ChapterId } from './chapters';
import { FACTS } from './facts';

/**
 * Zdroje, které vidí čtenář na konci kapitoly. Každý odkaz je dohledaný na webu, ne opsaný z paměti.
 * `CHAPTER_FACTS` drží test: kapitola, která použije číslo z FACTS, ho tu musí mít.
 */
const REFS = {
  t2t: { label: 'Nurk a kol., Science 2022', url: 'https://www.science.org/doi/10.1126/science.abj6987' },
  gencode: { label: 'GENCODE, verze 48', url: 'https://www.gencodegenes.org/human/stats_48.html' },
  exom: { label: 'NHGRI, heslo Exome', url: 'https://www.genome.gov/genetics-glossary/Exome' },
  tisic: { label: '1000 Genomes Project, Nature 2015', url: 'https://www.nature.com/articles/nature15393' },
  simpanz: { label: 'Chimpanzee Sequencing Consortium, Nature 2005', url: 'https://www.nature.com/articles/nature04072' },
  albertsDna: { label: 'Alberts a kol., Molecular Biology of the Cell: stavba DNA', url: 'https://www.ncbi.nlm.nih.gov/books/NBK26821/' },
  albertsBaleni: { label: 'Alberts a kol., Molecular Biology of the Cell: balení DNA', url: 'https://www.ncbi.nlm.nih.gov/books/NBK26834/' },
  albertsReplikace: { label: 'Alberts a kol., Molecular Biology of the Cell: kopírování DNA', url: 'https://www.ncbi.nlm.nih.gov/books/NBK26850/' },
  cooper: { label: 'Cooper, The Cell: kopírování DNA', url: 'https://www.ncbi.nlm.nih.gov/books/NBK9940/' },
  nukleozom: { label: 'McGinty a Tan, Chemical Reviews 2015', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4378457/' },
  jadro: { label: 'Cell Biology by the Numbers: jádro', url: 'https://book.bionumbers.org/how-big-are-nuclei/' },
  bunka: { label: 'Cell Biology by the Numbers: buňka', url: 'https://book.bionumbers.org/how-big-is-a-human-cell/' },
  sender: { label: 'Sender, Fuchs a Milo, PLOS Biology 2016', url: 'https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002533' },
  arbona: { label: 'Arbona a kol., PLOS Computational Biology 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10256156/' },
  mechali: { label: 'Méchali, Nature Reviews Molecular Cell Biology 2010', url: 'https://doi.org/10.1038/nrm2976' },
  campbell: { label: 'Campbell a kol., Nature Communications 2015', url: 'https://www.nature.com/articles/ncomms7260' },
  heller: { label: 'Heller a Clermont, Science 1963', url: 'https://pubmed.ncbi.nlm.nih.gov/13953583/' },
  vajicka: { label: 'Fritz a Jindal, Journal of Ovarian Research 2018', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6087539/' },
  mtdna: { label: 'Kofinas a kol., Journal of Assisted Reproduction and Genetics 2025', url: 'https://pubmed.ncbi.nlm.nih.gov/39863755/' },
  who: { label: 'WHO: Cooper a kol., Human Reproduction Update 2010', url: 'https://pubmed.ncbi.nlm.nih.gov/19934213/' },
  jonsson: { label: 'Jónsson a kol., Nature 2017', url: 'https://www.nature.com/articles/nature24018' },
  crow: { label: 'Crow, Nature Reviews Genetics 2000', url: 'https://www.nature.com/articles/35049558' },
  prvniDeleni: { label: 'Coticchio a kol., Human Reproduction 2018', url: 'https://academic.oup.com/humrep/article/33/1/23/4630347' },
  visscher: { label: 'Visscher a kol., PLOS Genetics 2006', url: 'https://journals.plos.org/plosgenetics/article?id=10.1371/journal.pgen.0020041' },
  dvojcataVyska: { label: 'Silventoinen a kol., Twin Research 2003', url: 'https://pubmed.ncbi.nlm.nih.gov/14624724/' },
  dvojcata: { label: 'van Dongen a kol., Human Reproduction 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10767898/' },
  carrel: { label: 'Carrel a Willard, Nature 2005', url: 'https://www.nature.com/articles/nature03479' },
  darci: { label: 'Společnost pro transfuzní lékařství, brožura Dárce krve', url: 'https://www.transfuznispolecnost.cz/media/brozura_pro_darce.pdf' },
  morris: { label: 'Morris a kol., Journal of Medical Screening 2002', url: 'https://pubmed.ncbi.nlm.nih.gov/11943789/' },
  vyska: { label: 'NCD Risk Factor Collaboration, eLife 2016', url: 'https://elifesciences.org/articles/13410' },
  jicen: { label: 'Martincorena a kol., Science 2018', url: 'https://ora.ox.ac.uk/objects/uuid:42717ba8-cc10-43af-b4f3-e3037d63b381' },
  koureni: { label: 'Alexandrov a kol., Science 2016', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6141049/' },
  prudusky: { label: 'Yoshida a kol., Nature 2020', url: 'https://pubmed.ncbi.nlm.nih.gov/31996850/' },
  ema: { label: 'Evropská léková agentura: Casgevy', url: 'https://www.ema.europa.eu/en/medicines/human/EPAR/casgevy' },
  casgevyDeti: { label: 'Healio: Casgevy od 2 let, červenec 2026', url: 'https://www.healio.com/news/hematology-oncology/20260702/fda-expands-casgevy-approval-to-children-2-years-and-older-with-sickle-cell-disease' },
  kj: { label: 'Dětská nemocnice ve Filadelfii: rok po léčbě', url: 'https://www.chop.edu/news/one-year-anniversary-worlds-first-personalized-crispr-gene-therapy-child-rare-genetic-disease' },
  lonvo: { label: 'Intellia: žádost o schválení, září 2026', url: 'https://www.globenewswire.com/news-release/2026/09/08/3357599/0/en/intellia-therapeutics-announces-fda-acceptance-of-biologics-license-application-with-priority-review-for-lonvoguran-ziclumeran-lonvo-z-for-hereditary-angioedema-hae.html' },
  prekalikrein: { label: 'MedlinePlus: vrozený nedostatek prekalikreinu', url: 'https://medlineplus.gov/genetics/condition/prekallikrein-deficiency/' },
  vypocet: { label: 'Výpočet z jiných čísel v aplikaci' },
  ucebnice: { label: 'Běžná učebnicová hodnota' },
} as const satisfies Record<string, { label: string; url?: string }>;

export type RefKey = keyof typeof REFS;
export type FactKey = keyof typeof FACTS;

/** Co které číslo znamená a odkud je. Čísla bez záznamu jsou samozřejmá (23 párů chromozomů). */
const FACT_REFS: Partial<Record<FactKey, readonly [what: string, ref: RefKey]>> = {
  genomeHaploidBp: ['Jedna sada lidské DNA', 't2t'],
  genomeDiploidBp: ['DNA v jedné buňce', 't2t'],
  proteinCodingGenes: ['Počet genů', 'gencode'],
  codingFraction: ['Návody na bílkoviny', 'exom'],
  humanVariation: ['Rozdíl mezi dvěma lidmi', 'tisic'],
  variantsPerGenome: ['Kde se jeden člověk liší od vzorové DNA', 'tisic'],
  chimpIdentity: ['Shoda se šimpanzem ve srovnatelných úsecích', 'simpanz'],
  bpPerTurn: ['Otáčka šroubovice', 'albertsDna'],
  helixDiameterNm: ['Průměr šroubovice', 'ucebnice'],
  bpRiseNm: ['Vzdálenost sousedních párů', 'ucebnice'],
  dnaPerCellMeters: ['Délka DNA v buňce', 'vypocet'],
  nucleosomeBp: ['DNA na jednom nukleozomu', 'nukleozom'],
  nucleosomeDiameterNm: ['Průměr nukleozomu', 'ucebnice'],
  mitoticCompaction: ['Sbalený chromozom', 'albertsBaleni'],
  nucleusDiameterUm: ['Průměr jádra', 'jadro'],
  hairThicknessUm: ['Tloušťka vlasu', 'ucebnice'],
  cellsInBody: ['Buňky v těle', 'sender'],
  redBloodCellShare: ['Červené krvinky', 'sender'],
  polymeraseErrorRaw: ['Chyby při kopírování', 'albertsReplikace'],
  afterProofreading: ['Po kontrolním čtení', 'albertsReplikace'],
  okazakiLengthNt: ['Okazakiho fragmenty', 'albertsReplikace'],
  primerLengthNt: ['Délka primeru', 'albertsReplikace'],
  afterMismatchRepair: ['Po opravě chybných párů', 'cooper'],
  forkSpeedNtPerSecond: ['Rychlost kopírování', 'arbona'],
  sPhaseHours: ['Jak dlouho se DNA kopíruje', 'arbona'],
  replicationOrigins: ['Místa, kde kopírování začíná', 'mechali'],
  assortmentCombinations: ['Kombinace chromozomů v jedné gametě', 'vypocet'],
  coupleCombinations: ['Kombinace u jednoho páru rodičů', 'vypocet'],
  crossoversFemale: ['Ve vajíčku', 'campbell'],
  crossoversMale: ['Ve spermii', 'campbell'],
  eggDiameterUm: ['Průměr vajíčka', 'bunka'],
  spermLengthUm: ['Délka spermie', 'ucebnice'],
  spermatogenesisDays: ['Vývoj spermie', 'heller'],
  oocytesFetalPeak: ['Vajíčka před narozením', 'vajicka'],
  oocytesAtBirth: ['Vajíčka při narození', 'vajicka'],
  oocytesAtPuberty: ['Vajíčka v pubertě', 'vajicka'],
  ovulationsLifetime: ['Ovulace', 'ucebnice'],
  mtDnaCopiesEgg: ['Mitochondriální DNA ve vajíčku', 'mtdna'],
  spermPerEjaculate: ['Spermie v jednom výronu', 'who'],
  deNovoPerChild: ['Nové mutace u dítěte', 'jonsson'],
  deNovoPaternalShare: ['Podíl nových mutací', 'jonsson'],
  firstCleavageHours: ['První dělení', 'prvniDeleni'],
  siblingSharing: ['Společná DNA sourozenců', 'visscher'],
  xInactivationEscape: ['Kolik genů vypnutí X obejde', 'carrel'],
  heightHeritability: ['Dědivost výšky', 'dvojcataVyska'],
  bloodGroupsCz: ['Krevní skupiny v Česku', 'darci'],
  rhNegativeCz: ['Rh negativní lidé v Česku', 'darci'],
  mzTwinRate: ['Jednovaječná dvojčata', 'dvojcata'],
};

/** Čísla z FACTS, která kapitola uvádí. */
export const CHAPTER_FACTS: Partial<Record<ChapterId, readonly FactKey[]>> = {
  prehled: ['cellsInBody', 'genomeHaploidBp', 'genomeDiploidBp', 'proteinCodingGenes', 'codingFraction', 'crossoversFemale', 'crossoversMale', 'deNovoPerChild', 'deNovoPaternalShare', 'assortmentCombinations', 'coupleCombinations'],
  meritko: ['cellsInBody', 'redBloodCellShare', 'nucleusDiameterUm', 'genomeHaploidBp', 'genomeDiploidBp', 'codingFraction', 'mitoticCompaction', 'nucleosomeBp', 'dnaPerCellMeters', 'nucleosomeDiameterNm', 'helixDiameterNm', 'hairThicknessUm'],
  dvousroubovice: ['bpPerTurn', 'helixDiameterNm', 'bpRiseNm'],
  chromozomy: ['proteinCodingGenes', 'codingFraction', 'redBloodCellShare', 'sPhaseHours', 'dnaPerCellMeters', 'bpRiseNm'],
  replikace: ['genomeDiploidBp', 'polymeraseErrorRaw', 'afterProofreading', 'afterMismatchRepair', 'okazakiLengthNt', 'primerLengthNt', 'forkSpeedNtPerSecond', 'sPhaseHours', 'replicationOrigins'],
  bilkoviny: ['proteinCodingGenes'],
  'zapinani-genu': ['proteinCodingGenes', 'codingFraction'],
  'geny-a-prostredi': ['heightHeritability'],
  'testy-dna': ['genomeHaploidBp', 'proteinCodingGenes', 'codingFraction', 'heightHeritability'],
  'mitoza-meioza': ['cellsInBody', 'crossoversFemale', 'crossoversMale', 'assortmentCombinations'],
  meioza: ['proteinCodingGenes', 'crossoversFemale', 'crossoversMale', 'assortmentCombinations', 'coupleCombinations'],
  gamety: ['oocytesFetalPeak', 'oocytesAtBirth', 'oocytesAtPuberty', 'spermatogenesisDays', 'eggDiameterUm', 'mtDnaCopiesEgg', 'deNovoPaternalShare', 'assortmentCombinations', 'spermLengthUm', 'ovulationsLifetime'],
  oplozeni: ['spermPerEjaculate', 'eggDiameterUm', 'crossoversFemale', 'crossoversMale', 'deNovoPerChild', 'firstCleavageHours', 'spermLengthUm'],
  krizeni: ['crossoversFemale', 'crossoversMale'],
  mutace: ['genomeHaploidBp', 'codingFraction', 'deNovoPerChild'],
  'puvod-mutaci': ['cellsInBody', 'genomeDiploidBp', 'codingFraction', 'deNovoPerChild'],
  zajimavosti: ['genomeHaploidBp', 'humanVariation', 'variantsPerGenome', 'chimpIdentity', 'siblingSharing', 'mzTwinRate', 'mtDnaCopiesEgg', 'xInactivationEscape'],
  'krevni-skupiny': ['bloodGroupsCz', 'rhNegativeCz'],
};

/** Zdroje k tvrzením, která nejsou jedním číslem z FACTS. */
const EXTRA: Partial<Record<ChapterId, readonly (readonly [text: string, ref: RefKey])[]>> = {
  'geny-a-prostredi': [
    ['Výška podle sdílené DNA sourozenců: dědivost asi 80 %', 'visscher'],
    ['Jak Češi za sto let vyrostli', 'vyska'],
  ],
  gamety: [['Počty buněčných dělení před vznikem vajíčka a spermie', 'crow']],
  'puvod-mutaci': [
    ['Víc nových mutací s věkem rodičů', 'jonsson'],
    ['Počty buněčných dělení před vznikem vajíčka a spermie', 'crow'],
    ['Riziko Downova syndromu podle věku matky', 'morris'],
  ],
  'testy-dna': [['Riziko Downova syndromu podle věku matky', 'morris']],
  rakovina: [
    ['Zmutované klony ve zdravém jícnu', 'jicen'],
    ['Kolik mutací přidá krabička cigaret denně', 'koureni'],
    ['Změněné buňky v průduškách kuřáků a bývalých kuřáků', 'prudusky'],
  ],
  crispr: [
    ['Casgevy v Evropské unii: koho a jak léčí', 'ema'],
    ['Casgevy v USA od dvou let', 'casgevyDeti'],
    ['Lék na míru pro KJ', 'kj'],
    ['Lonvo-z: výsledky a žádost o schválení', 'lonvo'],
    ['Lidé, kterým bílkovina z genu KLKB1 od narození chybí', 'prekalikrein'],
  ],
};

export interface SourceGroup {
  label: string;
  url?: string;
  /** co zdroj dokládá */
  items: string[];
}

/** Zdroje kapitoly: každý jednou, s čísly, která dokládá. Výpočty a učebnicové hodnoty jsou na konci. */
export function chapterSources(id: ChapterId): SourceGroup[] {
  const groups = new Map<RefKey, string[]>();
  const add = (ref: RefKey, text: string) => groups.set(ref, [...(groups.get(ref) ?? []), text]);
  for (const key of CHAPTER_FACTS[id] ?? []) {
    const entry = FACT_REFS[key];
    if (entry) add(entry[1], `${entry[0]}: ${FACTS[key].text}`);
  }
  for (const [text, ref] of EXTRA[id] ?? []) add(ref, text);
  return [...groups]
    .map(([ref, items]) => ({ ...(REFS[ref] as { label: string; url?: string }), items }))
    .sort((a, b) => Number(!a.url) - Number(!b.url));
}
