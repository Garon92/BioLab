/**
 * Cesta jedné alely od prarodiče přes mámu k vnoučeti – čistá logika a texty.
 * Vlákna 0 a 1 jsou kopie chromozomu se sledovanou alelou, 2 a 3 kopie toho druhého. Vyměňují si konce vlákna 1 a 2.
 */
import type { Rng } from '@/lib/random';

export type StoryId = 'vlasy' | 'krev' | 'barvoslepost';
export type Strand = 0 | 1 | 2 | 3;

/** Vzhled postavy: barva vlasů jen tam, kde o ni jde. */
export type Look = 'zrzave' | 'hnede' | 'neutral';

export interface Kin {
  name: string;
  trait: string;
  look: Look;
}

export interface SpermOption {
  /** alela, kterou spermie nese; null = chromozom Y, na kterém gen není */
  allele: string | null;
}

export interface Trip {
  /** místo výměny podél chromozomu (0–1); vymění se úsek od něj k bližšímu konci */
  cut: number;
  /** vlákno, které skončí ve vajíčku */
  egg: Strand;
  sperm: 0 | 1;
}

export interface Story {
  id: StoryId;
  label: string;
  chromosome: string;
  centromere: number;
  /** poloha genu podél chromozomu */
  pos: number;
  /** od koho sledovaná alela je */
  from: 'babička' | 'dědeček';
  tracked: string;
  other: string;
  /** druhý chromozom téhož prarodiče: alela, nebo null pro chromozom Y */
  trackedPair: string | null;
  otherPair: string;
  grandma: Kin;
  grandpa: Kin;
  mom: Kin;
  sperm: readonly [SpermOption, SpermOption];
  intro: string;
  momText: string;
  spermText: (sperm: SpermOption) => string;
  child: (fromMom: string, sperm: SpermOption) => Kin & { text: string };
  /** první cesta je vybraná, aby alela dorazila a na vnoučeti byla vidět */
  first: Trip;
}

export const STORIES: Readonly<Record<StoryId, Story>> = {
  vlasy: {
    id: 'vlasy',
    label: 'zrzavost',
    chromosome: '16',
    centromere: 0.41,
    pos: 0.97,
    from: 'babička',
    tracked: 'r',
    other: 'N',
    trackedPair: 'r',
    otherPair: 'N',
    grandma: { name: 'babička', trait: 'zrzavé vlasy', look: 'zrzave' },
    grandpa: { name: 'dědeček', trait: 'hnědé vlasy', look: 'hnede' },
    mom: { name: 'máma', trait: 'hnědé vlasy', look: 'hnede' },
    sperm: [{ allele: 'N' }, { allele: 'r' }],
    intro: 'Babička je zrzavá, takže má alelu [r] na obou chromozomech 16. Jednu z nich budeme sledovat, je barevně vyznačená. Dědeček má dvakrát běžnou alelu [N].',
    momText: 'Máma dostala [r] od babičky a [N] od dědečka. Zrzavá není, protože jedna běžná alela stačí. Alelu [r] ale nese dál.',
    spermText: (sp) =>
      sp.allele === 'r'
        ? 'Spermie přinese druhou kopii od táty. Táta má hnědé vlasy, ale i on nosí jedno [r]. Tentokrát předal právě to.'
        : 'Spermie přinese druhou kopii od táty. Táta má hnědé vlasy, ale i on nosí jedno [r]. Tentokrát předal běžnou alelu [N].',
    child: (m, sp) => {
      const red = m === 'r' && sp.allele === 'r';
      return {
        name: 'vnouče',
        trait: red ? 'zrzavé vlasy' : 'hnědé vlasy',
        look: red ? 'zrzave' : 'hnede',
        text: red
          ? 'Alela od babičky dorazila a potkala se s druhou stejnou od táty. Vnouče je zrzavé jako babička, i když rodiče zrzaví nejsou.'
          : m === 'r'
            ? 'Alela od babičky dorazila, ale [N] od táty ji zakryla. Vnouče zrzavé není, může ji však předat svým dětem.'
            : sp.allele === 'r'
              ? 'Alela od babičky nedorazila. Vnouče má jen jedno [r] po tátovi a to na zrzavé vlasy nestačí.'
              : 'Alela od babičky nedorazila. Vnouče má dvakrát [N], takže zrzavost dál předat nemůže.',
      };
    },
    first: { cut: 0.7, egg: 2, sperm: 1 },
  },
  krev: {
    id: 'krev',
    label: 'skupina B',
    chromosome: '9',
    centromere: 0.35,
    pos: 0.96,
    from: 'babička',
    tracked: 'B',
    other: 'A',
    trackedPair: '0',
    otherPair: '0',
    grandma: { name: 'babička', trait: 'skupina B', look: 'neutral' },
    grandpa: { name: 'dědeček', trait: 'skupina A', look: 'neutral' },
    mom: { name: 'máma', trait: 'skupina AB', look: 'neutral' },
    sperm: [{ allele: '0' }, { allele: '0' }],
    intro: 'Babička má na jednom chromozomu 9 alelu [B] a na druhém alelu [0]. Její krevní skupina je B a my sledujeme právě tuhle alelu. Dědeček má skupinu A.',
    momText: 'Máma dostala od babičky [B] a od dědečka [A]. Tyhle dvě alely se nepřebíjejí, projeví se obě: máma má skupinu AB.',
    spermText: () => 'Spermie přinese druhou kopii od táty. Táta má skupinu 0, takže může předat jen alelu [0].',
    child: (m) =>
      m === 'B'
        ? { name: 'vnouče', trait: 'skupina B', look: 'neutral', text: 'Alela od babičky dorazila. Vnouče má skupinu B jako ona, a přitom jinou než oba rodiče.' }
        : { name: 'vnouče', trait: 'skupina A', look: 'neutral', text: 'Alela od babičky nedorazila. Do vajíčka se dostalo [A] od dědečka a vnouče má skupinu A jako on.' },
    first: { cut: 0.2, egg: 1, sperm: 0 },
  },
  barvoslepost: {
    id: 'barvoslepost',
    label: 'barvoslepost',
    chromosome: 'X',
    centromere: 0.39,
    pos: 0.97,
    from: 'dědeček',
    tracked: 'd',
    other: 'N',
    trackedPair: null,
    otherPair: 'N',
    grandma: { name: 'babička', trait: 'vidí normálně', look: 'neutral' },
    grandpa: { name: 'dědeček', trait: 'barvoslepý', look: 'neutral' },
    mom: { name: 'máma', trait: 'vidí normálně', look: 'neutral' },
    sperm: [{ allele: 'N' }, { allele: null }],
    intro: 'Dědeček je barvoslepý: na svém jediném chromozomu X má alelu [d]. Tu budeme sledovat. Na krátkém chromozomu Y tenhle gen není. Babička má dvakrát běžnou alelu [N].',
    momText: 'Svůj jediný X dává otec každé dceři, takže máma dostala [d] najisto. Od babičky má [N], a proto vidí normálně. Alelu [d] ale nese dál.',
    spermText: (sp) =>
      sp.allele === null
        ? 'Spermie nese buď X, nebo Y. Tentokrát přinesla Y, takže se narodí kluk.'
        : 'Spermie nese buď X, nebo Y. Tentokrát přinesla X s běžnou alelou [N], takže se narodí holka.',
    child: (m, sp) => {
      const boy = sp.allele === null;
      if (m === 'd')
        return boy
          ? { name: 'vnuk', trait: 'barvoslepý', look: 'neutral', text: 'Alela od dědečka dorazila. Kluk má jen jeden X, takže ji nic nezakryje: je barvoslepý jako dědeček.' }
          : { name: 'vnučka', trait: 'vidí normálně', look: 'neutral', text: 'Alela od dědečka dorazila, ale [N] od táty stačí. Vnučka vidí normálně a může [d] předat dál, stejně jako máma.' };
      return boy
        ? { name: 'vnuk', trait: 'vidí normálně', look: 'neutral', text: 'Alela od dědečka nedorazila. Kluk dostal X s alelou [N] po babičce a barvy vidí normálně.' }
        : { name: 'vnučka', trait: 'vidí normálně', look: 'neutral', text: 'Alela od dědečka nedorazila. Vnučka má dvakrát [N], takže [d] už dál předat nemůže.' };
    },
    first: { cut: 0.72, egg: 2, sperm: 1 },
  },
};

/** Výměna proběhla na té straně, kde leží gen: alela přesedla na sousední vlákno. */
export function moved(story: Story, trip: Trip): boolean {
  return trip.cut > story.centromere ? story.pos > trip.cut : story.pos < trip.cut;
}

/** Nese vlákno po výměně sledovanou alelu? */
export function carries(story: Story, trip: Trip, strand: Strand): boolean {
  const before = strand < 2;
  return strand === 1 || strand === 2 ? before !== moved(story, trip) : before;
}

export function arrived(story: Story, trip: Trip): boolean {
  return carries(story, trip, trip.egg);
}

export function childOf(story: Story, trip: Trip) {
  return story.child(arrived(story, trip) ? story.tracked : story.other, story.sperm[trip.sperm]);
}

/** Náhodná cesta: místo výměny, vlákno pro vajíčko a spermie. */
export function randomTrip(story: Story, rng: Rng): Trip {
  // výměna kdekoli mimo centromeru a úplné konce
  const short = story.centromere - 0.18;
  const long = 0.86 - (story.centromere + 0.1);
  const u = rng.next() * (short + long);
  return {
    cut: u < short ? 0.08 + u : story.centromere + 0.1 + (u - short),
    egg: rng.int(0, 3) as Strand,
    sperm: rng.int(0, 1) as 0 | 1,
  };
}

export interface TripStep {
  title: string;
  text: string;
}

/** Vyprávění pro jednu konkrétní cestu. Alely jsou v hranatých závorkách, ukázka je zvýrazní. */
export function narrate(story: Story, trip: Trip): TripStep[] {
  const [from, other] = story.from === 'babička' ? ['babičky', 'dědečka'] : ['dědečka', 'babičky'];
  const { tracked: T, other: O } = story;
  return [
    { title: `Alela ${T} začíná u ${from}`, text: story.intro },
    { title: 'Máma ji nese dál', text: story.momText },
    {
      title: 'Chromozomy se zkopírují',
      text: `Než vznikne vajíčko, každý chromozom se zkopíruje. Sledovaná alela je teď na dvou vláknech a oba chromozomy páru se k sobě přiloží.`,
    },
    {
      title: 'Crossing-over',
      text: moved(story, trip)
        ? `Sousední vlákna si vymění konce. Jedna kopie [${T}] přesedla na chromozom od ${other}. Sama se nezměnila, má jen jiné sousedy.`
        : `Sousední vlákna si vymění konce, tentokrát na opačné straně, než leží náš gen. Obě kopie [${T}] zůstaly na chromozomu od ${from}.`,
    },
    {
      title: 'Do vajíčka jde jen jedno vlákno',
      text:
        `Které ze čtyř to bude, rozhodne náhoda. Dvě nesou [${T}], šance je tedy 50 %. ` +
        (arrived(story, trip) ? 'Tentokrát to vyšlo.' : `Tentokrát vyhrála alela [${O}] od ${other} a cesta [${T}] tady končí.`),
    },
    { title: 'Oplození', text: story.spermText(story.sperm[trip.sperm]) },
    { title: 'Vnouče', text: childOf(story, trip).text },
  ];
}

/** Všechny texty, které může krok mít: leží na sobě, aby se výška vyprávění neměnila. */
export function allTexts(story: Story): string[][] {
  const trips: Trip[] = [];
  for (const cut of [0.2, 0.7]) for (const egg of [0, 1, 2, 3] as const) for (const sperm of [0, 1] as const) trips.push({ cut, egg, sperm });
  const told = trips.map((t) => narrate(story, t));
  return told[0].map((_, i) => [...new Set(told.map((steps) => steps[i].text))]);
}
