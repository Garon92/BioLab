import type { ComponentType, ReactNode } from 'react';
import { Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt, formatPercent } from '@/lib/format';
import { keepNum } from './scale';
import {
  BasePairsArt,
  CHROMOSOME_FOCUS,
  ChromosomeArt,
  HELIX_FOCUS,
  HUMAN_FOCUS,
  HelixArt,
  HumanArt,
  LOOPS_FOCUS,
  LoopsArt,
  NUCLEOSOME_FOCUS,
  NUCLEUS_FOCUS,
  NucleosomeArt,
  NucleusArt,
  TISSUE_FOCUS,
  TissueArt,
  type ArtProps,
  type Focus,
} from './zoomArt';

export interface ZoomLevel {
  name: string;
  /** krátký popisek pod posuvníkem */
  tick: string;
  /** obrys v navigaci, souřadnice 24 × 24 */
  symbol: string;
  /** typická velikost toho, co je na obrázku */
  size: string;
  /** skutečná výška záběru v metrech */
  frameM: number;
  /** kde v obrázku leží další úroveň */
  focus?: Focus;
  /** rámeček další úrovně není ve skutečném poměru (skok člověk → buňky) */
  focusSymbolic?: boolean;
  /** přechod na další úroveň není jen zoom, ale i skok v čase – štítek během přechodu */
  focusNote?: string;
  Art: ComponentType<ArtProps>;
  fact: ReactNode;
  hint?: string;
}

export const LEVELS: readonly ZoomLevel[] = [
  {
    name: 'Člověk',
    tick: 'člověk',
    symbol: 'M14.4 4.3a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0ZM5 15l2.4-5.2Q8 8.6 9.5 8.6h5q1.5 0 2.1 1.2L19 15m-4.4-3 .8 10M9.4 12l-.8 10M12 16v6',
    size: 'asi 1,7 m',
    frameM: 2.2,
    focus: HUMAN_FOCUS,
    focusSymbolic: true,
    Art: HumanArt,
    hint: 'Klikni na rámeček u ruky a podívej se do kousku tkáně.',
    fact: (
      <>
        Tělo dospělého tvoří <strong>{keepNum(FACTS.cellsInBody.text)}</strong>.
      </>
    ),
  },
  {
    name: 'Tkáň a buňky',
    tick: 'buňky',
    symbol: 'M3 9V5l4-2.3L11 5v4l-4 2.3ZM13 9V5l4-2.3L21 5v4l-4 2.3ZM8 18v-4l4-2.3 4 2.3v4l-4 2.3ZM7 7h.1M17 7h.1M12 16h.1',
    size: 'typická buňka 10–30 µm',
    frameM: 80e-6,
    focus: TISSUE_FOCUS,
    Art: TissueArt,
    fact: (
      <>
        Lidský vlas (asi 0,07&nbsp;mm) je široký jako několik buněk vedle sebe. Většina buněk těla ale jádro nemá:{' '}
        {formatPercent(FACTS.redBloodCellShare.value)} všech buněk jsou červené krvinky – a v nich DNA není.
      </>
    ),
  },
  {
    name: 'Jádro',
    tick: 'jádro',
    symbol: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0ZM9.8 5.8h.1m7.6 3.4h.1M16 17.4h.1M6.5 14h.1',
    size: FACTS.nucleusDiameterUm.text,
    frameM: 15e-6,
    focus: NUCLEUS_FOCUS,
    focusNote: 'přeskok do doby dělení',
    Art: NucleusArt,
    fact: (
      <>
        V jádře o průměru asi 6&nbsp;µm je 46&nbsp;<Term id="chromozom">chromozomů</Term> s {keepNum(FACTS.dnaPerCellMeters.text)}{' '}
        DNA. Mimo dělení jsou rozvolněné a každý zabírá <Term id="chromozomove-teritorium">svou oblast jádra</Term>. Barvy
        ukazují původ: 23 od mámy, 23 od táty.
      </>
    ),
  },
  {
    name: 'Chromozom při dělení',
    tick: 'chromozom',
    symbol: 'M6 3a2 2 0 0 1 3-.1l3 5.5 3-5.5q1.5-1.6 3-.1 1.2 1.3.2 3L14.5 12l3.7 6.2q1 1.7-.2 3-1.5 1.5-3-.1l-3-5.5-3 5.5q-1.5 1.6-3 .1-1.2-1.3-.2-3L9.5 12 5.8 5.8Q5 4 6 3ZM12 12h.1',
    size: 'několik µm',
    frameM: 5e-6,
    focus: CHROMOSOME_FOCUS,
    Art: ChromosomeArt,
    fact: (
      <>
        Přeskočíme do chvíle, kdy se buňka dělí: <Term id="jaderny-obal">jaderný obal</Term> se rozpadne a každý už
        zkopírovaný chromozom se hustě sbalí. Jeho dvě sesterské <Term id="chromatida">chromatidy</Term> spojené
        v&nbsp;<Term id="centromera">centromeře</Term> tvoří tvar X – asi {formatInt(FACTS.mitoticCompaction.value)}×
        kratší než natažená DNA.
      </>
    ),
  },
  {
    name: 'Chromatin',
    tick: 'chromatin',
    symbol: 'M12 2v20M12 8C1-3-.7 9 12 8c14 0 10-10 0 0Zm0 5C0 4 0 19 12 13c12 6 12-9 0 0Zm0 5C0 15 1 27 12 18c10 9 12-3 0 0Z',
    size: 'smyčky stovky nm',
    frameM: 600e-9,
    focus: LOOPS_FOCUS,
    Art: LoopsArt,
    fact: (
      <>
        <Term id="chromatin">Chromatin</Term> tvoří smyčky dlouhé desítky až stovky tisíc párů bází, které u osy
        chromatidy drží bílkoviny. Mimo dělení jsou smyčky volnější, aby se geny daly číst.
      </>
    ),
  },
  {
    name: 'Nukleozomy',
    tick: 'nukleozomy',
    symbol: 'M2 14l4-2m4 0 4 1m5-2 3-2M11 11a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0Zm10.5 2a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0Z',
    size: 'asi 11 nm',
    frameM: 60e-9,
    focus: NUCLEOSOME_FOCUS,
    Art: NucleosomeArt,
    fact: (
      <>
        Kolem každé cívky z osmi <Term id="histon">histonů</Term> se ovine {FACTS.nucleosomeBp.text} – necelé dvě
        otáčky. Pod elektronovým mikroskopem to vypadá jako korálky na niti; jeden{' '}
        <Term id="nukleozom">nukleozom</Term> měří {FACTS.nucleosomeDiameterNm.text}.
      </>
    ),
  },
  {
    name: 'Dvoušroubovice',
    tick: 'šroubovice',
    symbol: 'M2 6c9.5 0 10.5 12 20 12M2 18c9.5 0 10.5-12 20-12M4 6v12M8 8v8m8-8v8m4-10v12',
    size: 'průměr 2 nm',
    frameM: 8e-9,
    focus: HELIX_FOCUS,
    Art: HelixArt,
    fact: (
      <>
        Dvě vlákna stočená kolem sebe, průměr {FACTS.helixDiameterNm.text}. Jedna otáčka má asi 10,5&nbsp;páru bází,
        tedy asi 3,5&nbsp;nm. Sekvence na obrázku je skutečný začátek kódující části genu pro β-globin, součást{' '}
        <Term id="hemoglobin">hemoglobinu</Term>.
      </>
    ),
  },
  {
    name: 'Páry bází',
    tick: 'báze',
    symbol: 'M2 5h20M2 19h20M5 5v5m4.7-5v7m4.6-7v5M19 5v7M5 19v-6m4.7 6v-4m4.6 4v-6M19 19v-4',
    size: '0,34 nm na pár',
    frameM: 3e-9,
    Art: BasePairsArt,
    fact: (
      <>
        <Term id="parovani-bazi">Párování bází</Term> je pevné: A se vždy spojí s T a G s C. Každý pár přidá
        0,34&nbsp;nm, takže {keepNum(FACTS.genomeDiploidBp.text)} v jedné buňce dá dohromady{' '}
        {keepNum(FACTS.dnaPerCellMeters.text)}. Zvýrazněné A je místo, kde záměna za T dává alelu pro{' '}
        <Term id="srpkovita-anemie">srpkovitou anémii</Term>.
      </>
    ),
  },
];

export const LAST_LEVEL = LEVELS.length - 1;
