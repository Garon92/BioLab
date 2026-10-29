import type { ReactNode } from 'react';
import { FACTS } from '@/content/facts';
import type { CellRef, Place } from './lineage';
import { nb } from './text';

export type KidsAnswer = 'ano' | 'možná' | 'ne';

export interface ScenarioText {
  /** jak se jmenuje vybraná buňka (pro stav „vybráno, ještě nezmutováno“) */
  cell: string;
  title: string;
  tag: string;
  cells: ReactNode;
  kids: KidsAnswer;
  kidsText: ReactNode;
  example: ReactNode;
}

const NO_KIDS = 'Ne. Zárodečná linie se oddělila dřív a mutaci nemá – na děti se nedostane.';

const FOUNDER: Record<Place, Omit<ScenarioText, 'kids' | 'kidsText'> & { kids?: KidsAnswer; kidsText?: ReactNode }> = {
  kuze: {
    cell: 'buňka, ze které vznikne část kůže (zárodek, 3.–8. týden)',
    title: 'Mutace při zakládání kůže',
    tag: 'mozaika v jednom orgánu',
    cells: 'Část jednoho orgánu – tady kus kůže. Jinde v těle mutace není.',
    example: nb(
      'Epidermální névus: znaménko v podobě pruhu. Kopíruje Blaschkovy linie – cesty, kudy se kožní buňky v zárodku rozrůstaly.',
    ),
  },
  mozek: {
    cell: 'buňka, ze které vznikne část mozku (zárodek, 3.–8. týden)',
    title: 'Mutace při zakládání mozku',
    tag: 'mozaika v jednom orgánu',
    cells: 'Kus mozku, třeba část mozkové kůry. Jinde v těle mutace není.',
    example: nb('Fokální kortikální dysplazie: mutace (často v genu MTOR) jen v kousku mozkové kůry může způsobit těžkou epilepsii.'),
  },
  krev: {
    cell: 'buňka, ze které vznikne část krvetvorby (zárodek, 3.–8. týden)',
    title: 'Mutace při zakládání krvetvorby',
    tag: 'mozaika v jednom orgánu',
    cells: 'Část krvetvorných buněk – a všechny krvinky, které z nich vzniknou.',
    example: nb(
      'U části dětských leukémií vznikne první změna (spojení genů ETV6 a RUNX1) už v krvi plodu. Nemoc propukne, jen když později přibudou další mutace – u většiny takových dětí nikdy.',
    ),
  },
  jatra: {
    cell: 'buňka, ze které vznikne část jater (zárodek, 3.–8. týden)',
    title: 'Mutace při zakládání jater',
    tag: 'mozaika v jednom orgánu',
    cells: 'Část jater. Jinde v těle mutace není.',
    example: nb(
      'Když mutace nezasáhne důležitý gen, nikdo se o ní nedozví. Mutace vznikají při každém dělení, takže nějakou skrytou mozaiku nosí každý.',
    ),
  },
  zarodecna: {
    cell: 'jedna z prvních zárodečných buněk (zárodek, asi 3. týden)',
    title: 'Mutace v rané zárodečné buňce',
    tag: 'gonadální mozaika',
    cells: nb('Jen část zárodečných buněk ve varlatech nebo vaječnících. Zbytek těla mutaci nemá – test z krve ji nenajde.'),
    kids: 'ano',
    kidsText: nb('Ano – a může ji dostat i víc dětí. Nese ji část spermií nebo vajíček (v modelu osmina).'),
    example: nb(
      'Zdraví rodiče s negativním testem z krve mohou mít dvě děti se stejnou „novou“ mutací. Popsané je to třeba u Duchennovy svalové dystrofie.',
    ),
  },
};

const ADULT: Record<Place, Omit<ScenarioText, 'kids' | 'kidsText'> & { kids?: KidsAnswer; kidsText?: ReactNode }> = {
  kuze: {
    cell: 'kožní buňka dospělého, kterou zasáhlo UV záření ze slunce',
    title: 'Mutace v kožní buňce dospělého',
    tag: 'somatická mutace',
    cells: 'Jedna buňka a její potomci – drobný klon mezi miliardami buněk kůže.',
    example: nb(
      'Mateřské znaménko je klon pigmentových buněk, který vyrostl z jedné buňky s mutací (nejčastěji v genu BRAF). Kůže, která léta chytala slunce, je takových drobných klonů plná.',
    ),
  },
  mozek: {
    cell: 'neuron v mozku dospělého',
    title: 'Mutace v neuronu dospělého',
    tag: 'somatická mutace',
    cells: 'Jen tenhle jeden neuron – neurony se v dospělosti (až na výjimky) nedělí.',
    example: nb('Neurony přibírají zhruba 20 vlastních mutací za rok, takže ve stáří je každý trochu jiný (Lodato a kol. 2018).'),
  },
  krev: {
    cell: 'kmenová buňka krvetvorby v kostní dřeni dospělého',
    title: 'Mutace v kmenové buňce krve',
    tag: 'somatická mutace',
    cells: 'Všechny krvinky, které z této kmenové buňky vzniknou. Takový klon může s věkem narůst.',
    example: nb(
      'Klonální krvetvorba: u starších lidí bývá část krvinek potomky jediné kmenové buňky s mutací (např. v genu DNMT3A). Většinou nevadí, jen zvyšuje riziko leukémie a nemocí srdce.',
    ),
  },
  jatra: {
    cell: 'jaterní buňka dospělého',
    title: 'Mutace v jaterní buňce dospělého',
    tag: 'somatická mutace',
    cells: 'Jedna buňka a malý klon jejích potomků.',
    example: nb('Mutací v játrech přibývá s věkem i s poškozením – v játrech změněných cirhózou bývají klony s mutacemi větší (Brunner a kol. 2019).'),
  },
  zarodecna: {
    cell: 'kmenová buňka spermií dospělého muže (u ženy jedno čekající vajíčko)',
    title: 'Mutace v zárodečné linii dospělého',
    tag: 'zárodečná mutace',
    cells: nb('Jedna kmenová buňka spermií a její potomci (u ženy jedno vajíčko) – nepatrný zlomek zárodečných buněk.'),
    kids: 'ano',
    kidsText: nb(
      'Ano, ale jen dítě, které vznikne právě z takové spermie nebo vajíčka. To ji pak má ve všech buňkách – je to jeho nová (de novo) mutace.',
    ),
    example: nb(
      `Takhle vzniká většina z ${FACTS.deNovoPerChild.text.replace('zhruba ', '')} každého dítěte. U mužů jich s věkem přibývá – podívej se o kus níž.`,
    ),
  },
};

export function scenarioText(ref: CellRef): ScenarioText {
  const t = scenarioRaw(ref);
  return { ...t, title: nb(t.title), cell: nb(t.cell), tag: nb(t.tag) };
}

function scenarioRaw(ref: CellRef): ScenarioText {
  switch (ref.kind) {
    case 'root':
      return {
        cell: 'zygota – mutace přišla už ve spermii nebo ve vajíčku',
        title: 'Mutace přišla už ve spermii nebo ve vajíčku',
        tag: 'v celém těle',
        cells: nb(`Všechny – každá z ${FACTS.cellsInBody.text.replace('zhruba ', 'asi ')}, protože všechny pocházejí ze zygoty.`),
        kids: 'ano',
        kidsText: nb('Ano. Mutaci nese polovina spermií nebo vajíček (druhá dostane druhou kopii chromozomu), takže ji každé dítě zdědí s pravděpodobností 50 %.'),
        example: nb(
          'Achondroplazie, nejčastější forma nanismu: asi 80 % dětí s ní má rodiče běžného vzrůstu. Mutace v genu FGFR3 vznikla nově, skoro vždy v otcově spermii.',
        ),
      };
    case 'c1':
      return {
        cell: 'jedna z prvních dvou buněk zárodku',
        title: 'Mutace při prvním dělení zygoty',
        tag: 'mozaika v celém těle',
        cells: nb('Zhruba polovina buněk, rozesetá po celém těle – v kůži, krvi, mozku i játrech. (První dvě buňky ale nepřispívají vždy stejným dílem.)'),
        kids: 'možná',
        kidsText: nb('Možná. Mutace se dostala i do části zárodečných buněk, takže ji nese část spermií nebo vajíček (v modelu čtvrtina).'),
        example: nb(
          'Mozaiková forma Downova syndromu: chyba v rozchodu chromozomů při jednom z prvních dělení. Trisomii 21 má jen část buněk a projevy bývají mírnější.',
        ),
      };
    case 'c2':
      return {
        cell: 'jedna ze čtyř buněk raného zárodku',
        title: 'Mutace v raném zárodku (4 buňky)',
        tag: 'mozaika v celém těle',
        cells: nb('Zhruba čtvrtina buněk – zase ve všech orgánech, jen jich je méně.'),
        kids: 'možná',
        kidsText: nb('Možná. V modelu ji nese čtvrtina zárodečných buněk, a tedy asi osmina spermií nebo vajíček.'),
        example: nb(
          'Mozaiková neurofibromatóza typu 1: mutaci nese jen část buněk, proto bývají skvrny a nádorky řidší nebo jen na části těla. Když mutace zasáhla i zárodečné buňky, dítě pak může mít nemoc v celém těle.',
        ),
      };
    case 'founder': {
      const t = FOUNDER[ref.place];
      return { ...t, kids: t.kids ?? 'ne', kidsText: t.kidsText ?? NO_KIDS };
    }
    case 'adult': {
      const t = ADULT[ref.place];
      return { ...t, kids: t.kids ?? 'ne', kidsText: t.kidsText ?? NO_KIDS };
    }
  }
}
