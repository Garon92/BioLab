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
}

export const LEVELS: readonly ZoomLevel[] = [
  {
    name: 'Člověk',
    tick: 'člověk',
    size: 'asi 1,7 m',
    frameM: 2.2,
    focus: HUMAN_FOCUS,
    focusSymbolic: true,
    Art: HumanArt,
    fact: (
      <>
        Tělo dospělého tvoří {keepNum(FACTS.cellsInBody.text)}. Klikni na rámeček u ruky a podívej se do kousku tkáně.
      </>
    ),
  },
  {
    name: 'Tkáň a buňky',
    tick: 'buňky',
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
