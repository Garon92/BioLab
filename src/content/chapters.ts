import type { ComponentType } from 'react';

export type PartId = 'uvod' | 'dna' | 'funkce' | 'gamety' | 'dedicnost' | 'mutace' | 'navic';

export const PARTS: readonly { id: PartId; title: string }[] = [
  { id: 'uvod', title: 'Úvod' },
  { id: 'dna', title: 'Co je DNA' },
  { id: 'funkce', title: 'Jak DNA pracuje' },
  { id: 'gamety', title: 'Dělení buněk a gamety' },
  { id: 'dedicnost', title: 'Oplození a dědičnost' },
  { id: 'mutace', title: 'Mutace' },
  { id: 'navic', title: 'Další témata' },
];

export type ChapterId =
  | 'uvod'
  | 'ulozene'
  | 'prehled'
  | 'meritko'
  | 'dvousroubovice'
  | 'chromozomy'
  | 'replikace'
  | 'bilkoviny'
  | 'mitoza-meioza'
  | 'meioza'
  | 'gamety'
  | 'oplozeni'
  | 'dominance'
  | 'krizeni'
  | 'rodokmen'
  | 'mutace'
  | 'puvod-mutaci'
  | 'rakovina'
  | 'zajimavosti'
  | 'zapinani-genu'
  | 'geny-a-prostredi'
  | 'testy-dna'
  | 'populace'
  | 'crispr'
  | 'krevni-skupiny'
  | 'slovnicek';

export interface ChapterMeta {
  id: ChapterId;
  /** Číslo v pořadí čtení, null pro rozcestníky, mapu a slovníček. */
  number: number | null;
  part: PartId;
  title: string;
  /** úvodní odstavec pod nadpisem */
  lead: string;
  /** jedna věta pro přehled a rozcestníky */
  summary: string;
  load: () => Promise<{ default: ComponentType }>;
  /** rozpracovaná kapitola: vidět jen ve vývojovém režimu (npm run dev), na webu se neukáže */
  draft?: boolean;
}

const ALL_CHAPTERS: readonly ChapterMeta[] = [
  {
    id: 'uvod',
    number: null,
    part: 'uvod',
    title: 'Přehled',
    lead: 'Co máš po mámě a co po tátovi? Prozkoumej dědičnost ve 22 kapitolách s animacemi a pokusy.',
    summary: 'Jak se dědí DNA',
    load: () => import('../chapters/uvod'),
  },
  {
    id: 'ulozene',
    number: null,
    part: 'uvod',
    title: 'Uložené kapitoly',
    lead: 'Kapitoly, ke kterým se chceš vrátit.',
    summary: 'Tvoje záložky',
    load: () => import('../chapters/uvod').then(({ Saved }) => ({ default: Saved })),
  },
  {
    id: 'prehled',
    number: null,
    part: 'uvod',
    title: 'Koloběh dědičnosti',
    lead: 'Jak se ze dvou lidí stane třetí: od chromozomů rodičů přes spermii a vajíčko až k první buňce, ze které vyroste dítě. Celý koloběh na jedné mapě.',
    summary: 'Celý koloběh DNA z generace na generaci na jedné mapě.',
    load: () => import('../chapters/prehled'),
  },
  {
    id: 'meritko',
    number: 1,
    part: 'dna',
    title: 'Od člověka k DNA',
    lead: 'Projeď zoomem z celého těla až k jednotlivým písmenům DNA a uvidíš, jak se dva metry DNA vejdou do buněčného jádra.',
    summary: 'Přibliž si lidské tělo až k buňce, jejímu jádru a samotné DNA.',
    load: () => import('../chapters/meritko'),
  },
  {
    id: 'dvousroubovice',
    number: 2,
    part: 'dna',
    title: 'Dvoušroubovice',
    lead: 'DNA je dlouhý žebřík stočený do šroubovice. Příčky tvoří páry bází A–T a G–C a právě jejich pořadí je zápis dědičné informace.',
    summary: 'Prozkoumej stavbu DNA a vyzkoušej si, jak se párují báze.',
    load: () => import('../chapters/dvousroubovice'),
  },
  {
    id: 'chromozomy',
    number: 3,
    part: 'dna',
    title: 'Chromozomy, geny a alely',
    lead: 'Tvoje DNA je rozdělená do 46 chromozomů ve 23 párech. Z každého páru máš jeden od mámy a jeden od táty – se stejnými geny, často v jiných verzích.',
    summary: 'Objev 23 párů chromozomů a zjisti, jak se liší gen od alely.',
    load: () => import('../chapters/chromozomy'),
  },
  {
    id: 'replikace',
    number: 4,
    part: 'funkce',
    title: 'Kopírování DNA',
    lead: 'Než se buňka rozdělí, musí zkopírovat přes šest miliard párů bází. Podívej se, jak to enzymy zvládají a kde při tom občas udělají chybu.',
    summary: 'Replikace, kontrola a opravy – a kde se rodí chyby.',
    load: () => import('../chapters/replikace'),
  },
  {
    id: 'bilkoviny',
    number: 5,
    part: 'funkce',
    title: 'Od genu k bílkovině',
    lead: 'Gen je recept. Buňka si ho přepíše do mRNA, ribozom ho čte po trojicích a skládá bílkovinu. Teprve bílkoviny dělají z genů vlastnosti.',
    summary: 'Jak se podle genu vyrobí bílkovina: přepis, překlad a genetický kód.',
    load: () => import('../chapters/bilkoviny'),
  },
  {
    id: 'mitoza-meioza',
    number: 6,
    part: 'gamety',
    title: 'Mitóza a meióza',
    lead: 'Buňky se dělí dvěma způsoby. Mitóza vyrábí skoro přesné kopie pro růst a obnovu těla, meióza vyrábí spermie a vajíčka – s polovičním počtem chromozomů a pokaždé jinou kombinací.',
    summary: 'Mitóza a meióza vedle sebe: co mají společné a v čem se liší.',
    load: () => import('../chapters/mitoza-meioza'),
  },
  {
    id: 'meioza',
    number: 7,
    part: 'gamety',
    title: 'Meióza krok za krokem',
    lead: 'Tady vzniká rozmanitost. Chromozomy od mámy a od táty se spárují, vymění si kusy a náhodně se rozejdou. Vyzkoušej si to a uvidíš, kolik různých gamet z toho vyjde.',
    summary: 'Meióza v deseti krocích: crossing-over a náhodné rozdělení chromozomů.',
    load: () => import('../chapters/meioza'),
  },
  {
    id: 'gamety',
    number: 8,
    part: 'gamety',
    title: 'Spermie a vajíčko',
    lead: 'Obě pohlavní buňky nesou 23 chromozomů, jinak se ale liší skoro ve všem: velikostí, počtem, tím, co nesou navíc, i tím, kdy a jak vznikají.',
    summary: 'Co nese spermie a co vajíčko a jak rozdílně vznikají.',
    load: () => import('../chapters/gamety'),
  },
  {
    id: 'oplozeni',
    number: 9,
    part: 'dedicnost',
    title: 'Oplození a nové dítě',
    lead: 'Spermie a vajíčko se spojí a vznikne zygota se 46 chromozomy. Poskládej si dítě z náhodných gamet a zjisti, kolik DNA dostalo od kterého prarodiče.',
    summary: 'Spojení gamet, určení pohlaví a simulátor dítěte.',
    load: () => import('../chapters/oplozeni'),
  },
  {
    id: 'dominance',
    number: 10,
    part: 'dedicnost',
    title: 'Dominance a recesivita',
    lead: 'Proč se některé alely projeví už v jedné kopii a jiné se schovávají celé generace? Odpověď je v tom, co dělají bílkoviny, které podle nich buňka vyrábí.',
    summary: 'Dominantní, recesivní a kodominantní alely na úrovni bílkovin.',
    load: () => import('../chapters/dominance'),
  },
  {
    id: 'krizeni',
    number: 11,
    part: 'dedicnost',
    title: 'Punnettův čtverec a náhoda',
    lead: 'Zvol rodiče a podívej se, jaké děti můžou mít. Pak nech narodit stovku dětí a sleduj, jak se náhoda přibližuje pravděpodobnosti.',
    summary: 'Pravděpodobnost dědičnosti, simulace dětí a vazba genů.',
    load: () => import('../chapters/krizeni'),
  },
  {
    id: 'rodokmen',
    number: 12,
    part: 'dedicnost',
    title: 'Rodokmen',
    lead: 'Sleduj alely napříč generacemi. Recesivní nemoc umí přeskočit generaci a alela na chromozomu X se dědí jinak u synů a jinak u dcer.',
    summary: 'Simulace rodiny, typické vzorce dědičnosti, kvíz a příbuzenské sňatky.',
    load: () => import('../chapters/rodokmen'),
  },
  {
    id: 'mutace',
    number: 13,
    part: 'mutace',
    title: 'Typy mutací',
    lead: 'Mutace je trvalá změna v DNA. Změň jedinou bázi v genu pro hemoglobin a uvidíš, proč jedna záměna nic nezmění a jiná způsobí srpkovitou anémii.',
    summary: 'Bodové mutace, posun čtecího rámce, změny chromozomů a poškození a opravy DNA.',
    load: () => import('../chapters/mutace'),
  },
  {
    id: 'puvod-mutaci',
    number: 14,
    part: 'mutace',
    title: 'Kde a kdy mutace vznikají',
    lead: 'Většina mutací vznikne v buňkách těla a s námi zanikne. Na děti přejdou jen ty ve spermiích a vajíčkách – nových je u každého dítěte zhruba 60 až 70.',
    summary: 'Somatické a zárodečné mutace, věk rodičů a chyby v počtu chromozomů.',
    load: () => import('../chapters/puvod-mutaci'),
  },
  {
    id: 'rakovina',
    number: 15,
    part: 'mutace',
    title: 'Mutace a rakovina',
    lead: 'Rakovina je nemoc genů, a přesto se většinou nedědí. Podívej se, jak z jedné buňky po několika mutacích vyroste nádor, proč se někomu sklon k rakovině dědí a co s tím mají společného kouření a slunce.',
    summary: 'Dva zásahy do jednoho genu, plyn a brzdy buňky, klony, které přerostou ostatní, dědičná predispozice a mutace z kouření.',
    load: () => import('../chapters/rakovina'),
  },
  {
    id: 'zajimavosti',
    number: 16,
    part: 'navic',
    title: 'Zvláštní případy dědičnosti',
    lead: 'Mitochondrie jen od mámy, chromozom Y jen z otce na syna, jednovaječná a dvojvaječná dvojčata, mozaika z inaktivace X, kolik DNA sdílíš s příbuznými – a geny, u kterých záleží na tom, od kterého rodiče pocházejí.',
    summary: 'mtDNA, chromozom Y, inaktivace X, dvojčata, příbuznost a imprinting.',
    load: () => import('../chapters/zajimavosti'),
  },
  {
    id: 'zapinani-genu',
    number: 17,
    part: 'navic',
    title: 'Zapínání genů',
    lead: 'Každá tvoje buňka nese stejnou DNA, a přesto jaterní buňka dělá něco úplně jiného než neuron. Podívej se, jak buňka geny zapíná a vypíná a jak jediné písmeno daleko od genu rozhodne, jestli strávíš mléko i v dospělosti.',
    summary: 'Vypínače v DNA: proč má každá buňka stejné geny, a přesto jinou práci.',
    load: () => import('../chapters/zapinani-genu'),
  },
  {
    id: 'geny-a-prostredi',
    number: 18,
    part: 'navic',
    title: 'Geny a prostředí',
    lead: 'Gen je recept, ale co z něj vznikne, záleží i na tom, v jakých podmínkách tělo roste. Podívej se na nemoc z genů, kterou léčí jídlo, a na to, proč Češi za sto let tolik vyrostli, i když se jejich geny skoro nezměnily.',
    summary: 'Nemoc, kterou léčí jídlo, dvojí půda pro stejná semínka a co znamená dědivost.',
    load: () => import('../chapters/geny-a-prostredi'),
  },
  {
    id: 'testy-dna',
    number: 19,
    part: 'navic',
    title: 'Co přečte test DNA',
    lead: 'Test původu z internetu, test z krve těhotné ženy, přečtení celého genomu: každý se na DNA ptá jinak. Vyzkoušej, co který najde, co mu unikne a nakolik se dá na výsledek spolehnout.',
    summary: 'Čip, sekvenování, NIPT a testy původu: co najdou a co jim unikne.',
    load: () => import('../chapters/testy-dna'),
  },
  {
    id: 'populace',
    number: 20,
    part: 'navic',
    title: 'Jak se alely šíří populací',
    lead: 'Proč se recesivní nemoc drží v populaci, i když nemocní mají méně dětí? Jak se rozšířilo trávení mléka? Podívej se, jak se četnost alel mění náhodou i výběrem, a spočítej, kolik lidí je přenašečem.',
    summary: 'Genetický drift, přirozený výběr a kolik je v populaci přenašečů.',
    load: () => import('../chapters/populace'),
  },
  {
    id: 'crispr',
    number: 21,
    part: 'navic',
    title: 'Úpravy genů a CRISPR',
    lead: 'Genové nůžky umějí přestřihnout DNA na jediném zvoleném místě z miliard. Vyzkoušej je na genu pro hemoglobin a podívej se, kde dnes léčí a kde končí to, co je dovolené.',
    summary: 'Jak CRISPR najde a přestřihne gen, dva způsoby opravy, léčba a etika.',
    load: () => import('../chapters/crispr'),
  },
  {
    id: 'krevni-skupiny',
    number: 22,
    part: 'navic',
    title: 'Krevní skupiny a transfuze',
    lead: 'Proč nejde dát krev komukoli? Na krvinkách jsou zděděné značky a v plazmě protilátky. Vyzkoušej, kdo může darovat komu, zjisti, po kom máš svou skupinu, a podívej se, proč je Rh faktor důležitý v těhotenství.',
    summary: 'Kdo může darovat komu, po kom máš krevní skupinu a proč záleží na Rh faktoru.',
    load: () => import('../chapters/krevni-skupiny'),
  },
  {
    id: 'slovnicek',
    number: null,
    part: 'navic',
    title: 'Slovníček pojmů',
    lead: 'Vyhledej pojem nebo se zeptej celou větou. Definice můžeš skrýt a procvičit si je.',
    summary: 'Všechny odborné pojmy na jednom místě – s vyhledáváním a odkazy do kapitol.',
    load: () => import('../chapters/slovnicek'),
  },
];

/** Kapitoly v pořadí čtení; rozpracované (draft) jen ve vývojovém režimu. */
export const CHAPTERS: readonly ChapterMeta[] = ALL_CHAPTERS.filter((c) => !c.draft || import.meta.env.DEV);

export const NUMBERED = CHAPTERS.filter((c) => c.number !== null);
const READING_ORDER = CHAPTERS.filter((c) => c.id !== 'uvod' && c.id !== 'ulozene');

export const DEFAULT_CHAPTER: ChapterId = 'uvod';

export function getChapter(id: ChapterId): ChapterMeta {
  const c = CHAPTERS.find((x) => x.id === id);
  if (!c) throw new Error(`Neznámá kapitola ${id}`);
  return c;
}

export function isChapterId(value: string): value is ChapterId {
  return CHAPTERS.some((c) => c.id === value);
}

export function getPart(id: PartId) {
  return PARTS.find((p) => p.id === id)!;
}

export function neighbours(id: ChapterId): { prev?: ChapterMeta; next?: ChapterMeta } {
  const i = READING_ORDER.findIndex((c) => c.id === id);
  return i < 0 ? {} : { prev: READING_ORDER[i - 1], next: READING_ORDER[i + 1] };
}
