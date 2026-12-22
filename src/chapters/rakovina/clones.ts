/**
 * Klony ve tkáni – čistá logika. Tkáň je šestiúhelníková mřížka buněk. Staré buňky odumírají a místo po nich zaplní
 * potomek některého souseda. Buňka s řídicí změnou (víc plynu, míň brzd) se prosadí častěji, a tak z ní roste klon.
 * Buňka, která nasbírá tři takové změny, se v modelu mění v nádor.
 */
import { createRng, type Rng } from '@/lib/random';

export const COLS = 36;
export const ROWS = 24;
export const CELLS = COLS * ROWS;
export const YEARS = 90;
/** kolik řídicích změn stačí v modelu na nádor */
export const TUMOR = 3;
/** pravděpodobnost řídicí změny při jednom dělení (nekuřák / kuřák) */
export const MU = { normal: 0.00022, smoking: 0.00044 } as const;
/** kolikrát častěji než zdravá buňka zaplní volné místo buňka s 0, 1, 2, 3 změnami */
const FITNESS = [1, 1.45, 2, 12];

export interface Clone {
  /** klon, ze kterého vznikl (-1 = původní buňky) */
  parent: number;
  /** počet řídicích změn */
  level: number;
  /** věk, kdy změna vznikla */
  year: number;
  /** buňka, ve které změna vznikla */
  cell: number;
}

export interface Tissue {
  /** číslo klonu v každé buňce, po rocích 0…YEARS */
  years: Uint16Array[];
  clones: Clone[];
  /** věk, kdy vznikla první nádorová buňka, nebo null */
  tumorAt: number | null;
}

export interface CloneOptions {
  smoking: boolean;
  inherited: boolean;
}

/** Sousedé buňky v šestiúhelníkové mřížce (liché řady posunuté o půl buňky doprava). */
export const NEIGHBOURS: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, i) => {
  const x = i % COLS;
  const y = Math.floor(i / COLS);
  const d = y % 2;
  return [
    [x - 1, y],
    [x + 1, y],
    [x - 1 + d, y - 1],
    [x + d, y - 1],
    [x - 1 + d, y + 1],
    [x + d, y + 1],
  ]
    .filter(([a, b]) => a >= 0 && a < COLS && b >= 0 && b < ROWS)
    .map(([a, b]) => b * COLS + a);
});

/** Celý život jednoho kousku tkáně. */
export function simulateTissue(rng: Rng, { smoking, inherited }: CloneOptions): Tissue {
  const mu = smoking ? MU.smoking : MU.normal;
  const clones: Clone[] = [{ parent: -1, level: inherited ? 1 : 0, year: 0, cell: -1 }];
  const now = new Uint16Array(CELLS);
  // počet změn v každé buňce zvlášť, ať se v nejčastější smyčce nehledá přes klon
  const level = new Uint8Array(CELLS).fill(clones[0].level);
  const years = [now.slice()];
  let tumorAt: number | null = null;
  for (let year = 1; year <= YEARS; year++) {
    for (let e = 0; e < CELLS; e++) {
      const cell = Math.floor(rng.next() * CELLS);
      if (level[cell] >= TUMOR) continue;
      const near = NEIGHBOURS[cell];
      let total = 0;
      for (let k = 0; k < near.length; k++) total += FITNESS[level[near[k]]];
      let pick = rng.next() * total;
      let k = 0;
      while (k < near.length - 1 && (pick -= FITNESS[level[near[k]]]) >= 0) k++;
      now[cell] = now[near[k]];
      level[cell] = level[near[k]];
      if (level[cell] < TUMOR && rng.next() < mu) {
        clones.push({ parent: now[cell], level: ++level[cell], year, cell });
        now[cell] = clones.length - 1;
        if (level[cell] === TUMOR) tumorAt ??= year;
      }
    }
    years.push(now.slice());
  }
  return { years, clones, tumorAt };
}

/** Kolik buněk má v daném roce 0, 1, 2 a 3 změny. */
export function levelCounts(t: Tissue, year: number): number[] {
  const out = Array.from({ length: TUMOR + 1 }, () => 0);
  for (const c of t.years[year]) out[t.clones[c].level]++;
  return out;
}

/**
 * Příběh klonu, který došel nejdál: jeho změny od první k poslední (bez zděděné). Vede k prvnímu nádoru, a když žádný
 * nevznikl, k největšímu klonu s nejvíc změnami na konci života.
 */
export function story(t: Tissue): Clone[] {
  let last = t.clones.findIndex((c) => c.level === TUMOR);
  if (last < 0) {
    const size = new Uint16Array(t.clones.length);
    for (const c of t.years[YEARS]) size[c]++;
    const score = (c: number) => (size[c] ? t.clones[c].level * CELLS + size[c] : -1);
    last = size.reduce((best, _, c) => (score(c) > score(best) ? c : best), 0);
  }
  const chain: Clone[] = [];
  for (let c = last; c > 0; c = t.clones[c].parent) chain.unshift(t.clones[c]);
  return chain;
}

/** U kolika lidí ze sta vznikne v modelu nádor do daného věku. */
export function riskPer100(options: CloneOptions, age: number, people = 100, seed = 1): number {
  let n = 0;
  for (let i = 0; i < people; i++) {
    const at = simulateTissue(createRng(seed * 1000 + i), options).tumorAt;
    if (at !== null && at <= age) n++;
  }
  return Math.round((n / people) * 100);
}

/** U kolika ze 100 lidí má model do 80 let nádor – výsledek riskPer100 pro 100 lidí (hlídá test). */
export const RISK80 = { normal: 18, smoking: 59, inherited: 78, both: 99 } as const;

export function risk80({ smoking, inherited }: CloneOptions): number {
  return RISK80[smoking ? (inherited ? 'both' : 'smoking') : inherited ? 'inherited' : 'normal'];
}
