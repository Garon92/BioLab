/**
 * Mutace a rakovina – čistá logika. Dvouzásahová hypotéza (Knudson 1971) na příkladu retinoblastomu:
 * nádor vznikne v buňce sítnice, která přijde o obě funkční kopie genu RB1.
 */
import type { Rng } from '@/lib/random';

export interface EyeSim {
  /** počet zásahů (0, 1, 2) v každé buňce v každém kroku – pro animaci */
  hitsByStep: Uint8Array[];
  /** krok, ve kterém buňka získala druhý zásah (nádor), nebo -1 */
  tumorAt: Int16Array;
}

export interface TwoHitOptions {
  cells: number;
  steps: number;
  /** pravděpodobnost, že jedna kopie genu v jedné buňce dostane zásah během jednoho kroku */
  mu: number;
  /** dítě zdědilo jednu poškozenou kopii – ve všech buňkách je od začátku jeden zásah */
  inherited: boolean;
}

/** Jedno oko: každá buňka má dvě kopie RB1; každá kopie může v každém kroku náhodně dostat zásah. */
export function simulateEye(rng: Rng, { cells, steps, mu, inherited }: TwoHitOptions): EyeSim {
  const hits = new Uint8Array(cells).fill(inherited ? 1 : 0);
  const tumorAt = new Int16Array(cells).fill(-1);
  const hitsByStep: Uint8Array[] = [hits.slice()];
  for (let t = 1; t <= steps; t++) {
    for (let c = 0; c < cells; c++) {
      if (hits[c] >= 2) continue;
      // každá dosud funkční kopie může dostat zásah
      const intact = 2 - hits[c];
      for (let k = 0; k < intact; k++) if (rng.next() < mu) hits[c]++;
      if (hits[c] >= 2) {
        hits[c] = 2;
        tumorAt[c] = t;
      }
    }
    hitsByStep.push(hits.slice());
  }
  return { hitsByStep, tumorAt };
}

/** Kolik nádorů (buněk se dvěma zásahy) je v oku na konci. */
export function tumorCount(eye: EyeSim): number {
  let n = 0;
  for (const t of eye.tumorAt) if (t >= 0) n++;
  return n;
}

/** Očekávaný počet nádorů v jednom oku (pro kontrolu simulace): dědičná forma ≈ c·(1−(1−μ)^T), nedědičná ≈ c·(1−(1−μ)^T)². */
export function expectedTumors({ cells, steps, mu, inherited }: TwoHitOptions): number {
  const p = 1 - (1 - mu) ** steps;
  return cells * (inherited ? p : p * p);
}
