/**
 * Model rodokmenu buněk od zygoty: první dělení, promíchání buněk raného zárodku do všech tkání,
 * čtyři somatické „dráhy“ (kůže, mozek, krev, játra) a zárodečná linie, ze které vzniknou spermie
 * nebo vajíčka. Mutace v buňce se předá všem jejím potomkům – a jen jim.
 *
 * Zjednodušení: každá ze 4 buněk raného zárodku založí v každé tkáni jeden „pruh“ (čtvrtinu tkáně).
 * Ve skutečnosti přispívají nerovnoměrně a orgány zakládá mnohem víc buněk.
 */

export type Place = 'kuze' | 'mozek' | 'krev' | 'jatra' | 'zarodecna';

export const PLACES: readonly Place[] = ['kuze', 'mozek', 'krev', 'jatra', 'zarodecna'];
export const SOMATIC_PLACES: readonly Place[] = ['kuze', 'mozek', 'krev', 'jatra'];

export const PLACE_LABEL: Readonly<Record<Place, string>> = {
  kuze: 'kůže',
  mozek: 'mozek',
  krev: 'krev',
  jatra: 'játra',
  zarodecna: 'zárodečná linie',
};

/** Kdy mutace vznikne. */
export type Moment = 'gameta' | 'deleni1' | 'zarodek' | 'organy' | 'dospelost';

export const MOMENTS: readonly Moment[] = ['gameta', 'deleni1', 'zarodek', 'organy', 'dospelost'];

/** Počet pruhů (zakládajících buněk) v každé tkáni = počet buněk raného zárodku. */
export const STRANDS = 4;
/** Počet nakreslených gamet na konci zárodečné linie (2 na každý pruh). */
export const GAMETES = 8;
/** Dospělá buňka, kterou lze zasáhnout: pruh a „list“ (0–3) uvnitř pruhu. */
export const ADULT_STRAND = 2;
export const ADULT_LEAF = 1;

/** Jedna konkrétní buňka v rodokmenu. */
export type CellRef =
  | { kind: 'root' }
  | { kind: 'c1'; i: number }
  | { kind: 'c2'; i: number }
  | { kind: 'founder'; place: Place; strand: number }
  | { kind: 'adult'; place: Place };

export function refKey(ref: CellRef): string {
  switch (ref.kind) {
    case 'root':
      return 'root';
    case 'c1':
      return `c1-${ref.i}`;
    case 'c2':
      return `c2-${ref.i}`;
    case 'founder':
      return `f-${ref.place}-${ref.strand}`;
    case 'adult':
      return `a-${ref.place}`;
  }
}

export function momentOf(ref: CellRef): Moment {
  switch (ref.kind) {
    case 'root':
      return 'gameta';
    case 'c1':
      return 'deleni1';
    case 'c2':
      return 'zarodek';
    case 'founder':
      return 'organy';
    case 'adult':
      return 'dospelost';
  }
}

export function placeOf(ref: CellRef): Place | null {
  return ref.kind === 'founder' || ref.kind === 'adult' ? ref.place : null;
}

/** Výchozí buňka pro zvolený okamžik a místo. */
export function refFor(moment: Moment, place: Place): CellRef {
  switch (moment) {
    case 'gameta':
      return { kind: 'root' };
    case 'deleni1':
      return { kind: 'c1', i: 0 };
    case 'zarodek':
      return { kind: 'c2', i: 1 };
    case 'organy':
      return { kind: 'founder', place, strand: 1 };
    case 'dospelost':
      return { kind: 'adult', place };
  }
}

/** Která část rodokmenu nese mutaci. */
export interface Clone {
  root: boolean;
  c1: readonly number[];
  c2: readonly number[];
  /** pruhy, které nesou mutaci od založení tkáně */
  strands: Readonly<Record<Place, readonly number[]>>;
  /** tkáň s drobným klonem z dospělé buňky */
  adult: Place | null;
  /** gamety (0–7), které mutaci nesou – z buněk s mutací ji dostane jen polovina gamet */
  gametes: readonly number[];
  /** gameta, ze které ji nese jen nepatrný zlomek (zárodečná linie dospělého) */
  partialGamete: number | null;
  /** okamžik vzniku – odtud se v animaci šíří zvýraznění */
  start: 'R' | 'C1' | 'C2' | 'L0' | 'A';
}

const noStrands = (): Record<Place, number[]> => ({ kuze: [], mozek: [], krev: [], jatra: [], zarodecna: [] });

const allLanes = (strands: readonly number[]): Record<Place, readonly number[]> => ({
  kuze: strands,
  mozek: strands,
  krev: strands,
  jatra: strands,
  zarodecna: strands,
});

/** Gameta s mutací z daného pruhu zárodečné linie (druhá gameta z páru dostane druhou kopii chromozomu). */
export const carrierGamete = (strand: number) => 2 * strand;

export function cloneOf(ref: CellRef): Clone {
  switch (ref.kind) {
    case 'root': {
      const strands = [0, 1, 2, 3];
      return { root: true, c1: [0, 1], c2: [0, 1, 2, 3], strands: allLanes(strands), adult: null, gametes: strands.map(carrierGamete), partialGamete: null, start: 'R' };
    }
    case 'c1': {
      const strands = [2 * ref.i, 2 * ref.i + 1];
      return { root: false, c1: [ref.i], c2: strands, strands: allLanes(strands), adult: null, gametes: strands.map(carrierGamete), partialGamete: null, start: 'C1' };
    }
    case 'c2':
      return { root: false, c1: [], c2: [ref.i], strands: allLanes([ref.i]), adult: null, gametes: [carrierGamete(ref.i)], partialGamete: null, start: 'C2' };
    case 'founder': {
      const strands = noStrands();
      strands[ref.place] = [ref.strand];
      return {
        root: false,
        c1: [],
        c2: [],
        strands,
        adult: null,
        gametes: ref.place === 'zarodecna' ? [carrierGamete(ref.strand)] : [],
        partialGamete: null,
        start: 'L0',
      };
    }
    case 'adult':
      return {
        root: false,
        c1: [],
        c2: [],
        strands: noStrands(),
        adult: ref.place,
        gametes: [],
        partialGamete: ref.place === 'zarodecna' ? carrierGamete(ADULT_STRAND) : null,
        start: 'A',
      };
  }
}

/** Podíl buněk tkáně s mutací v modelu (dospělý klon = 0, je zanedbatelný). */
export function laneFraction(clone: Clone, place: Place): number {
  return clone.strands[place].length / STRANDS;
}

/** Podíl gamet s mutací v modelu. */
export function gameteFraction(clone: Clone): number {
  return clone.gametes.length / GAMETES;
}

/** Krátký stav tkáně pro popisek na konci dráhy. */
export function laneStatus(clone: Clone, place: Place): string | null {
  if (clone.adult === place) return place === 'mozek' ? '1 neuron' : 'drobný klon';
  const f = laneFraction(clone, place);
  if (f === 0) return null;
  if (clone.root) return 'všechny buňky';
  if (clone.c1.length || clone.c2.length) return f === 0.5 ? 'asi ½ buněk' : 'asi ¼ buněk';
  return 'část orgánu';
}
