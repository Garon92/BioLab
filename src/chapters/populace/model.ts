/**
 * Populační genetika: jak se mění četnost alely v populaci z generace na generaci.
 * Čistá logika bez Reactu – genetický drift (Wright–Fisherův model), přirozený výběr
 * a Hardyho–Weinbergova rovnováha.
 */
import type { Rng } from '@/lib/random';

/** Náhodný počet „úspěchů“ z n pokusů s pravděpodobností p (binomické rozdělení). */
export function binomial(rng: Rng, n: number, p: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return n;
  let k = 0;
  for (let i = 0; i < n; i++) if (rng.next() < p) k++;
  return k;
}

/**
 * Četnost alely A po jedné generaci přirozeného výběru (před náhodným výběrem gamet).
 * Zdatnost genotypů: AA = 1 + s, Aa = 1 + h·s, aa = 1. h = 1: výhoda je dominantní (stačí jedna kopie),
 * h = 0: recesivní (jen AA), h = 0,5: aditivní.
 */
export function afterSelection(p: number, s: number, h: number): number {
  const q = 1 - p;
  const wAA = 1 + s;
  const wAa = 1 + h * s;
  const mean = p * p * wAA + 2 * p * q * wAa + q * q;
  return (p * p * wAA + p * q * wAa) / mean;
}

export interface DriftOptions {
  /** počet jedinců (diploidních – alel je 2N) */
  n: number;
  /** výchozí četnost alely A */
  p0: number;
  generations: number;
  /** selekční výhoda alely A (0 = jen náhoda) */
  s?: number;
  /** dominance výhody (0 = recesivní, 1 = dominantní) */
  h?: number;
}

/**
 * Wright–Fisherův model: každá další generace vznikne náhodným výběrem 2N alel podle četností
 * v té předchozí (po případném výběru). Vrátí četnost alely A v generacích 0…generations.
 */
export function simulateDrift(rng: Rng, { n, p0, generations, s = 0, h = 0.5 }: DriftOptions): number[] {
  const out = [p0];
  let p = p0;
  for (let g = 0; g < generations; g++) {
    if (p > 0 && p < 1) {
      const pSel = s === 0 ? p : afterSelection(p, s, h);
      p = binomial(rng, 2 * n, pSel) / (2 * n);
    }
    out.push(p);
  }
  return out;
}

/** Deterministický průběh výběru bez náhody (nekonečně velká populace). */
export function selectionCurve(p0: number, s: number, h: number, generations: number): number[] {
  const out = [p0];
  let p = p0;
  for (let g = 0; g < generations; g++) {
    p = afterSelection(p, s, h);
    out.push(p);
  }
  return out;
}

/** Podíly genotypů v Hardyho–Weinbergově rovnováze pro četnost alely a = q. */
export function hardyWeinberg(q: number): { AA: number; Aa: number; aa: number } {
  const p = 1 - q;
  return { AA: p * p, Aa: 2 * p * q, aa: q * q };
}

/**
 * Z výskytu recesivní nemoci (podíl lidí s genotypem aa) dopočítá četnost alely a podíl přenašečů.
 * Platí za předpokladu Hardyho–Weinbergovy rovnováhy (náhodné páření, velká populace).
 */
export function carriersFromIncidence(incidence: number): { q: number; carriers: number } {
  const q = Math.sqrt(incidence);
  return { q, carriers: 2 * (1 - q) * q };
}
