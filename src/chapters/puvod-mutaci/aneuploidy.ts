/**
 * Co se stane, když v zygotě jeden chromozom přebývá (trisomie) nebo chybí (monosomie).
 * Platí pro úplné aneuploidie (ve všech buňkách); mozaiky a částečné změny dopadají jinak.
 *
 * Zdroje: Hassold a Hunt, Nat Rev Genet 2001 (trisomie u potratů, T16 > 1 % rozpoznaných těhotenství);
 * GeneReviews a MedlinePlus Genetics (Downův, Edwardsův, Patauův, Turnerův a Klinefelterův syndrom,
 * trisomie X, 47,XYY – četnosti zaokrouhleny).
 */
import { CHROMOSOMES } from '@/lib/genetics/chromosomes';
import { nb } from './text';

export type AneuMode = 'tri' | 'mono';

/** born = dítě se narodí a může žít dlouho; rare = narodí se jen část, většina dětí do roka umírá; lost = zárodek zanikne */
export type Viability = 'born' | 'rare' | 'lost';

export const VIABILITY_LABEL: Readonly<Record<Viability, string>> = {
  born: 'dítě se narodí',
  rare: 'narodí se jen některé, většinou brzy umírají',
  lost: 'zárodek zanikne',
};

export const VIABILITY_SHORT: Readonly<Record<Viability, string>> = {
  born: 'narodí se',
  rare: 'vzácně, brzy umírají',
  lost: 'zanikne',
};

export interface AneuOutcome {
  title: string;
  /** zápis karyotypu (víc variant oddělených „ · “) */
  karyotype: string;
  viability: Viability;
  text: string;
  /** co nakreslit: id chromozomů; null = chybějící místo */
  copies: readonly (string | null)[];
  /** popisek pod nakreslenými kopiemi */
  copiesLabel: string;
}

export const CHROMOSOME_IDS: readonly string[] = CHROMOSOMES.map((c) => c.id);

/**
 * Trisomie, u kterých se vzácně narodí dítě – úplná trisomie 9 a 22 výjimečně (obvykle umírá během dnů
 * až měsíců; u T22 popsáno asi 30 narozených dětí), častěji mozaika. Úplná trisomie 8 se prakticky
 * nenarodí, mozaika ano. Zdroje: Kehinde a kol., Am J Med Genet A 2014 (T22); Mantagos a kol.,
 * J Med Genet 1981 a přehled ve Front Genet 2023 (T9).
 */
const RARE_LIVEBORN: Readonly<Record<string, string>> = {
  '8': 'Úplná trisomie 8 skončí skoro vždy potratem. Narodit se dá s mozaikou, kdy chromozom 8 navíc má jen část buněk.',
  '9': 'Úplná trisomie 9 skončí skoro vždy potratem; výjimečně narozené děti mají těžké vady a zemřou během prvních dnů či týdnů. Lépe na tom bývají děti s mozaikou, kdy chromozom navíc má jen část buněk.',
  '22': 'U potratů patří k nejčastějším trisomiím. Úplná trisomie 22 skončí skoro vždy potratem; výjimečně narozené děti mají těžké vady a většinou brzy zemřou. Lépe na tom bývají děti s mozaikou, kdy chromozom navíc má jen část buněk.',
};

export function outcome(mode: AneuMode, id: string): AneuOutcome {
  if (mode === 'tri') {
    switch (id) {
      case '21':
        return {
          title: 'Trisomie 21 – Downův syndrom',
          karyotype: '47,XX,+21 · 47,XY,+21',
          viability: 'born',
          text: nb(
            'Nejčastější trisomie autozomu u narozených dětí. Lidé s Downovým syndromem mají různě velké mentální postižení, typické rysy obličeje a častěji vrozenou vadu srdce. Dnes se běžně dožívají kolem 60 let.',
          ),
          copies: ['21', '21', '21'],
          copiesLabel: 'tři kopie chromozomu 21',
        };
      case '18':
        return {
          title: 'Trisomie 18 – Edwardsův syndrom',
          karyotype: '47,XX,+18 · 47,XY,+18',
          viability: 'rare',
          text: nb(
            'Většina takových těhotenství skončí potratem. Narozené děti mají těžké vady srdce a dalších orgánů a většina z nich se nedožije prvního roku.',
          ),
          copies: ['18', '18', '18'],
          copiesLabel: 'tři kopie chromozomu 18',
        };
      case '13':
        return {
          title: 'Trisomie 13 – Patauův syndrom',
          karyotype: '47,XX,+13 · 47,XY,+13',
          viability: 'rare',
          text: nb(
            'Vzácnější než trisomie 18 a podobně závažná: vady mozku a srdce, často rozštěp rtu a patra. Většina narozených dětí zemře během prvních týdnů nebo měsíců, roku se dožije jen málokteré.',
          ),
          copies: ['13', '13', '13'],
          copiesLabel: 'tři kopie chromozomu 13',
        };
      case '16':
        return {
          title: 'Trisomie 16',
          karyotype: '47,XX,+16 · 47,XY,+16',
          viability: 'lost',
          text: nb(
            'Nejčastější trisomie u potracených zárodků – má ji víc než 1 % rozpoznaných těhotenství. Plod se ale nikdy nedonosí, těhotenství skončí potratem většinou v prvním trimestru.',
          ),
          copies: ['16', '16', '16'],
          copiesLabel: 'tři kopie chromozomu 16',
        };
      case 'X':
        return {
          title: 'Chromozom X navíc',
          karyotype: '47,XXX · 47,XXY',
          viability: 'born',
          text: nb(
            'Dívka XXX (asi 1 z 1 000 dívek) bývá vyšší, někdy má potíže s učením nebo s řečí; většinou se na to nikdy nepřijde. Chlapec XXY má Klinefelterův syndrom (asi 1 z 500–1 000 chlapců): malá varlata a obvykle neplodnost. Přebytečné X buňka z velké části umlčí (inaktivace X), proto bývají následky mírné.',
          ),
          copies: ['X', 'X', 'X'],
          copiesLabel: 'XXX (dívka) nebo XXY (chlapec)',
        };
      case 'Y':
        return {
          title: 'Chromozom Y navíc',
          karyotype: '47,XYY',
          viability: 'born',
          text: nb(
            'Chlapci XYY (asi 1 z 1 000) bývají vyšší a častěji mívají potíže s učením. Většina ale žije bez větších obtíží a o chromozomu navíc neví. Y nese jen několik desítek genů.',
          ),
          copies: ['X', 'Y', 'Y'],
          copiesLabel: 'XYY',
        };
      default:
        return {
          title: `Trisomie ${id}`,
          karyotype: `47,XX,+${id} · 47,XY,+${id}`,
          viability: 'lost',
          text: nb(
            RARE_LIVEBORN[id] ??
              `Zárodek s chromozomem ${id} navíc se nevyvine a těhotenství skončí potratem, často tak brzy, že o něm žena ani neví.`,
          ),
          copies: [id, id, id],
          copiesLabel: `tři kopie chromozomu ${id}`,
        };
    }
  }
  // monosomie
  switch (id) {
    case 'X':
      return {
        title: 'Chybí X – Turnerův syndrom',
        karyotype: '45,X',
        viability: 'born',
        text: nb(
          'Jediná monosomie, se kterou se dá narodit: dívka s jediným X (asi 1 z 2 500 dívek). Bývá malá a vaječníky jí obvykle nefungují. Přesto zhruba 99 % zárodků 45,X zanikne už v těhotenství. Kdyby jediné X chybělo chlapci, zbyl by jen Y – a bez X zárodek nepřežije.',
        ),
        copies: ['X', null],
        copiesLabel: '45,X – jen jeden chromozom X',
      };
    case 'Y':
      return {
        title: 'Chybí Y – taky 45,X',
        karyotype: '45,X',
        viability: 'born',
        text: nb(
          'Zbude jediné X, takže je to stejný Turnerův syndrom jako u chybějícího X – a vyvine se dívka. U většiny dívek s Turnerovým syndromem chybí právě pohlavní chromozom od otce.',
        ),
        copies: ['X', null],
        copiesLabel: '45,X – Y chybí',
      };
    default:
      return {
        title: `Monosomie ${id}`,
        karyotype: `45,XX,−${id} · 45,XY,−${id}`,
        viability: 'lost',
        text: nb(
          `Bez celého chromozomu ${id} zárodek zanikne velmi brzy, většinou dřív, než se těhotenství vůbec pozná. Úplná monosomie žádného autozomu se životem neslučuje.`,
        ),
        copies: [id, null],
        copiesLabel: `jen jeden chromozom ${id}`,
      };
  }
}

/**
 * Zvětšení kopií v kartě. Kopie se kreslí v poměru skutečných délek; když by nejdelší z nich měřila méně
 * než `min` px (chromozomy 13–22), zvětší se celým násobkem 2–5×, ať měří zhruba `target` px.
 */
export function copiesZoom(longestPx: number, min = 48, target = 92, max = 5): number {
  if (!(longestPx > 0) || longestPx >= min) return 1;
  return Math.max(1, Math.min(max, Math.floor(target / longestPx)));
}

/** Kolik z 24 možností (1–22, X, Y) skončí narozením dítěte. */
export function bornCount(mode: AneuMode): { born: number; rare: number; lost: number } {
  const out = { born: 0, rare: 0, lost: 0 };
  for (const id of CHROMOSOME_IDS) out[outcome(mode, id).viability]++;
  return out;
}
