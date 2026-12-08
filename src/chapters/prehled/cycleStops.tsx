import type { ReactNode } from 'react';
import { Term } from '@/components';
import type { ChapterId } from '@/content/chapters';
import { FACTS } from '@/content/facts';
import { formatInt, formatPercent } from '@/lib/format';

export interface StopNote {
  kind: 'variace' | 'mutace';
  title: string;
  text: ReactNode;
  link: ChapterId;
}

export interface CycleStop {
  /** krátký název do štítku */
  name: string;
  title: string;
  text: ReactNode;
  /** velké počitadlo: části textu; „→“ a „+“ se kreslí tlumeně */
  count: readonly string[];
  countNote: string;
  notes: readonly StopNote[];
  links: readonly ChapterId[];
}

const combos = formatInt(FACTS.assortmentCombinations.value);
/** číslo se nesmí odtrhnout od slova za ním („30 bilionů“, „60–70 nových“) */
const keepNum = (t: string) => t.replace(/(\d) (?=\p{L})/gu, '$1\u00a0');

export const STOPS: readonly CycleStop[] = [
  {
    name: 'Rodiče',
    title: 'Rodiče: 46 chromozomů v každé buňce',
    text: (
      <>
        Máma i táta mají v jádře každé buňky 46&nbsp;<Term id="chromozom">chromozomů</Term> – 23&nbsp;párů.
        Z každého páru dostali jeden chromozom od své mámy a jeden od svého táty. Dvě sady chromozomů znamenají, že je
        buňka <Term id="diploidni">diploidní</Term> (2n).
      </>
    ),
    count: ['46'],
    countNote: 'u mámy i u táty: dvě sady (2n)',
    notes: [],
    links: ['chromozomy', 'meritko'],
  },
  {
    name: 'Meióza',
    title: 'Meióza: ze 46 je 23',
    text: (
      <>
        Ve vaječnících a ve varlatech se buňky dělí zvláštním dělením – <Term id="meioza">meiózou</Term>. Chromozomy
        každého páru si nejdřív vymění kusy a pak se rozejdou: do každé spermie nebo vajíčka jde z každého páru jen
        jeden.
      </>
    ),
    count: ['46', '→', '23'],
    countNote: 'meióza rozpůlí dvě sady na jednu',
    notes: [
      {
        kind: 'variace',
        title: 'Tady vzniká rozmanitost',
        text: (
          <>
            <Term id="crossing-over">Crossing-over</Term> promíchá DNA babičky a dědy uvnitř chromozomů a náhodný
            rozchod párů dává 2²³ = {combos} kombinací.
          </>
        ),
        link: 'meioza',
      },
      {
        kind: 'mutace',
        title: 'Tady můžou vzniknout mutace pro dítě',
        text: (
          <>
            Chyby při kopírování a neopravená poškození DNA v zárodečných buňkách, ze kterých vznikají spermie a vajíčka.
            A také <Term id="nondisjunkce">nondisjunkce</Term> – chyba v rozchodu chromozomů, po které má gameta 22 nebo
            24&nbsp;chromozomů.
          </>
        ),
        link: 'puvod-mutaci',
      },
    ],
    links: ['mitoza-meioza', 'meioza'],
  },
  {
    name: 'Gamety',
    title: 'Vajíčko a spermie: 23 chromozomů',
    text: (
      <>
        <Term id="gameta">Gamety</Term> mají jen jednu sadu – 23&nbsp;chromozomů, jsou{' '}
        <Term id="haploidni">haploidní</Term> (n). Každá spermie i každé vajíčko nese jinou směs DNA babičky a dědy:
        všimni si, že chromozomy na mapě vypadají při každém kole trochu jinak.
      </>
    ),
    count: ['23'],
    countNote: 'jedna sada (n) ve vajíčku i ve spermii',
    notes: [],
    links: ['gamety'],
  },
  {
    name: 'Oplození',
    title: 'Oplození: 23 + 23 = 46',
    text: (
      <>
        Spermie splyne s vajíčkem a jejich chromozomy se sejdou v jedné buňce. Počet chromozomů je zase úplný: dvě
        jednoduché koleje se na mapě slévají do jedné dvojité.
      </>
    ),
    count: ['23', '+', '23'],
    countNote: 'dvě poloviny se spojí',
    notes: [
      {
        kind: 'variace',
        title: 'Další náhoda',
        text: (
          <>
            Která spermie a které vajíčko se potkají, je náhoda. Jen z rozchodu chromozomů může mít jeden pár rodičů{' '}
            {keepNum(FACTS.coupleCombinations.text)} – a to ještě bez crossing-overu.
          </>
        ),
        link: 'oplozeni',
      },
    ],
    links: ['oplozeni'],
  },
  {
    name: 'Zygota',
    title: 'Zygota: první buňka dítěte',
    text: (
      <>
        <Term id="zygota">Zygota</Term> má 46&nbsp;chromozomů: 23 od mámy a 23 od táty. V každém páru tak leží dvě kopie
        stejných genů, často v různých verzích – <Term id="alela">alelách</Term>. Když se liší, o projevu často rozhoduje{' '}
        <Term id="dominantni">dominance</Term>.
      </>
    ),
    count: ['46'],
    countNote: '23 od mámy + 23 od táty (2n)',
    notes: [
      {
        kind: 'mutace',
        title: 'Pár úplných novinek',
        text: (
          <>
            Zygota nese také {keepNum(FACTS.deNovoPerChild.text)}, které rodiče neměli. Asi{' '}
            {formatPercent(FACTS.deNovoPaternalShare.value)} z nich vzniklo v otcových zárodečných buňkách.
          </>
        ),
        link: 'puvod-mutaci',
      },
    ],
    links: ['dominance', 'krizeni'],
  },
  {
    name: 'Mitóza',
    title: 'Mitóza: pořád 46',
    text: (
      <>
        Zygota se dělí znovu a znovu. Před každým dělením proběhne <Term id="replikace">replikace</Term>: buňka
        zkopíruje celou DNA a obě nové buňky dostanou stejných 46&nbsp;chromozomů.
      </>
    ),
    count: ['46'],
    countNote: 'každá nová buňka dostane stejných 46',
    notes: [
      {
        kind: 'mutace',
        title: 'Chyby při kopírování',
        text: (
          <>
            Při každém kopírování může zůstat chyba – <Term id="mutace">mutace</Term>. Když vznikne v buňce těla, zdědí ji
            jen buňky, které z ní vzniknou. Dětem se nepředá. Když se jich v jedné buněčné linii nasbírá víc, může z ní vyrůst
            nádor.
          </>
        ),
        link: 'puvod-mutaci',
      },
    ],
    links: ['mitoza-meioza', 'replikace', 'rakovina'],
  },
  {
    name: 'Dítě a dospělý',
    title: 'Dítě a dospělý: asi 30 bilionů buněk',
    text: (
      <>
        Z jediné buňky vyroste tělo ze {keepNum(FACTS.cellsInBody.text)}. Každá tělní buňka, která má jádro, v sobě
        nese celou DNA. Buňky se liší hlavně tím, které geny mají zapnuté.
      </>
    ),
    count: ['46'],
    countNote: 'v každé tělní buňce s jádrem',
    notes: [],
    links: ['meritko', 'bilkoviny'],
  },
  {
    name: 'Další generace',
    title: 'A znovu dokola',
    text: (
      <>
        Dítě vyroste a samo se stane mámou nebo tátou. V jeho vaječnících nebo varlatech vznikají meiózou vajíčka nebo
        spermie a koloběh jede znovu. Druhou polovinu DNA dalšího dítěte přinese partner z jiné rodiny. Barvy na mapě se
        proto posunou: pro další dítě budou dnešní máma a táta babičkou a dědou.
      </>
    ),
    count: ['46', '→', '23'],
    countNote: 'v jeho gametách bude zase 23',
    notes: [],
    links: ['rodokmen', 'zajimavosti'],
  },
];
