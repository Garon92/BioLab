/**
 * Model polygenní vlastnosti (výška): n genů × 2 alely, každá „zvyšující“ alela přidá stejný kousek.
 * Čistá logika bez Reactu (testováno v dominance.test.ts).
 */
export const LO = 150;
export const HI = 200;
const MEAN = 175;
/** směrodatná odchylka výšky v modelu (zhruba jako u dospělých), stejná pro jakýkoli počet genů */
const SD = 7;
const ENV_SD = 3.2;

/** Binomické pravděpodobnosti pro 0…n „zvyšujících“ alel (každá s pravděpodobností 1/2). */
export function binomialHalf(n: number): number[] {
  const out = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(out.length + 1).fill(0);
    for (let k = 0; k < out.length; k++) {
      next[k] += out[k] / 2;
      next[k + 1] += out[k] / 2;
    }
    out.splice(0, out.length, ...next);
  }
  return out;
}

function normCdf(x: number): number {
  // Abramowitz–Stegun 7.1.26
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

export interface Bar {
  x0: number;
  x1: number;
  p: number;
}

/**
 * Rozdělení výšky v modelu: n genů × 2 alely, aditivní účinek, volitelně šum prostředí.
 * Účinek jedné alely se volí tak, aby rozptyl výšek v populaci zůstal stejný (SD = 7 cm) –
 * víc genů tedy rozdělení jen „vyhladí“, nerozšíří ani nezúží.
 */
export function heightDistribution(genes: number, env: boolean): Bar[] {
  const alleles = genes * 2;
  const effect = (2 * SD) / Math.sqrt(alleles);
  const probs = binomialHalf(alleles);
  const vals = probs.map((p, k) => ({ v: MEAN + (k - genes) * effect, p })).filter((x) => x.v > LO && x.v < HI);
  if (!env) {
    const half = Math.min(effect * 0.4, 2.2);
    return vals.map(({ v, p }) => ({ x0: v - half, x1: v + half, p }));
  }
  const bars: Bar[] = [];
  for (let b = LO; b < HI; b++) {
    let p = 0;
    for (const { v, p: pv } of vals) p += pv * (normCdf((b + 1 - v) / ENV_SD) - normCdf((b - v) / ENV_SD));
    bars.push({ x0: b + 0.08, x1: b + 0.92, p });
  }
  return bars;
}
