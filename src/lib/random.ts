/**
 * Náhoda s volitelným semínkem (mulberry32). Stejné semínko = stejný průběh simulace,
 * takže animace a testy jsou opakovatelné.
 */
export interface Rng {
  readonly seed: number;
  /** číslo z intervalu [0, 1) */
  next(): number;
  /** celé číslo z intervalu [min, max] včetně */
  int(min: number, max: number): number;
  /** true s pravděpodobností p */
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  /** vrací novou zamíchanou kopii pole */
  shuffle<T>(items: readonly T[]): T[];
  /** Poissonovo rozdělení se střední hodnotou lambda */
  poisson(lambda: number): number;
  /** normální rozdělení N(mean, sd) */
  normal(mean?: number, sd?: number): number;
  /** vybere index podle vah */
  weighted(weights: readonly number[]): number;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

export function createRng(seed: number = randomSeed()): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    seed,
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    chance(p) {
      return next() < p;
    },
    pick(items) {
      if (items.length === 0) throw new Error('pick() z prázdného pole');
      return items[Math.floor(next() * items.length)];
    },
    shuffle(items) {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    poisson(lambda) {
      if (lambda <= 0) return 0;
      // Knuthův algoritmus – pro malé lambda (do ~30) bohatě stačí
      const limit = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k++;
        p *= next();
      } while (p > limit);
      return k - 1;
    },
    normal(mean = 0, sd = 1) {
      // Box–Muller
      let u = 0;
      while (u === 0) u = next();
      const v = next();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    weighted(weights) {
      const total = weights.reduce((a, b) => a + b, 0);
      let r = next() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
  };
  return rng;
}
