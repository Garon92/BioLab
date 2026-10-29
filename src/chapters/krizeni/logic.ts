/**
 * Logika kapitoly Punnettův čtverec a náhoda: popisky, rodiny, binomické rozdělení, dva geny.
 * Čistá logika bez Reactu (testováno v krizeni.test.ts).
 */
import {
  TRAITS,
  genotypeParts,
  haplotypeGametes,
  randomChild,
  type CrossResult,
  type Genotype,
  type PhenotypeOutcome,
  type Sex,
  type SimulatedChild,
  type Status,
  type TraitDef,
} from '@/lib/genetics/inheritance';
import type { Rng } from '@/lib/random';
import { formatPercent } from '@/lib/format';

export type TraitId = keyof typeof TRAITS;
export const TRAIT_ORDER: readonly TraitId[] = ['cf', 'abo', 'rh', 'hd', 'earwax', 'sickle', 'colorblind', 'hemophilia'];

export function traitOf(id: TraitId): TraitDef {
  return TRAITS[id];
}

export const STATUS_COLOR: Readonly<Record<Status, string>> = {
  healthy: 'var(--good)',
  carrier: 'var(--warn)',
  affected: 'var(--bad)',
  neutral: 'var(--accent)',
};

export const STATUS_SOFT: Readonly<Record<Status, string>> = {
  healthy: 'var(--good-soft)',
  carrier: 'var(--warn-soft)',
  affected: 'var(--bad-soft)',
  neutral: 'var(--accent-soft)',
};

export const STATUS_TONE: Readonly<Record<Status, 'good' | 'warn' | 'bad' | 'accent'>> = {
  healthy: 'good',
  carrier: 'warn',
  affected: 'bad',
  neutral: 'accent',
};

/** u genů na X tvar pro dceru (F), syna (M) a případně pro dítě bez ohledu na pohlaví (any) */
const SHORT: Record<TraitId, Record<string, string | { F: string; M: string; any?: string }>> = {
  cf: { healthy: 'zdravé', carrier: 'přenašeč', cf: 'CF' },
  abo: { A: 'skupina A', B: 'skupina B', AB: 'skupina AB', O: 'skupina 0' },
  rh: { pos: 'Rh+', neg: 'Rh−' },
  hd: { healthy: 'zdravé', hd: 'nemoc (HD)' },
  earwax: { wet: 'vlhký maz', dry: 'suchý maz' },
  sickle: { healthy: 'zdravé', trait: 'nosič', scd: 'nemoc' },
  colorblind: {
    normal: { F: 'zdravá', M: 'zdravý', any: 'zdravé' },
    carrier: { F: 'přenašečka', M: 'přenašeč' },
    cb: { F: 'barvoslepá', M: 'barvoslepý', any: 'barvoslepé' },
  },
  hemophilia: {
    healthy: { F: 'zdravá', M: 'zdravý', any: 'zdravé' },
    carrier: { F: 'přenašečka', M: 'přenašeč' },
    hemo: { F: 'hemofilie', M: 'hemofilie', any: 'hemofilie' },
  },
};

/** Krátký popisek fenotypu pro grafy a políčka čtverce. */
export function phenoShort(traitId: TraitId, phenoId: string, sex: Sex | null): string {
  const v = SHORT[traitId][phenoId];
  if (v === undefined) return phenoId;
  if (typeof v === 'string') return v;
  if (sex === null && v.any) return v.any;
  return sex === 'M' ? v.M : v.F;
}

/** Úplně krátký znak do symbolu dítěte (jen u vlastností bez „nemoci“). */
export const BADGE: Partial<Record<TraitId, Record<string, string>>> = {
  abo: { A: 'A', B: 'B', AB: 'AB', O: '0' },
  rh: { pos: '+', neg: '−' },
  earwax: { wet: 'V', dry: 'S' },
};

const SUP: Record<string, string> = { N: 'ᴺ', d: 'ᵈ', H: 'ᴴ', h: 'ʰ' };

/** Genotyp jako prostý text s unicode horními indexy (pro popisky grafů): „XᴺXᵈ“, „XᵈY“, „A0“. */
export function genoText(trait: TraitDef, g: Genotype, sex: Sex | null): string {
  return genotypeParts(trait, g, sex ?? 'F')
    .map((p) => (p.sup ? `${p.base}${SUP[p.sup] ?? `^${p.sup}`}` : p.base))
    .join('');
}

/** Kombinační číslo n nad k. */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

export function binom(n: number, k: number, p: number): number {
  return choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

/**
 * Fenotyp, který v rodinách počítáme: přednostně „projevuje se“, jinak přenašeč, jinak nejméně
 * pravděpodobný z možných.
 */
export function keyPhenotype(res: CrossResult, parentIds: readonly string[] = [], order: readonly string[] = []): PhenotypeOutcome {
  const list = res.phenotypes.filter((p) => p.p > 0);
  const affected = list.find((p) => p.phenotype.status === 'affected');
  if (affected) return affected;
  const carrier = list.find((p) => p.phenotype.status === 'carrier');
  if (carrier) return carrier;
  // u běžných vlastností je nejzajímavější fenotyp, který nemá ani jeden z rodičů (třeba skupina 0 u A0 × B0)
  const surprise = list
    .filter((p) => !parentIds.includes(p.phenotype.id))
    .sort((a, b) => order.indexOf(b.phenotype.id) - order.indexOf(a.phenotype.id))[0];
  if (surprise) return surprise;
  return [...list].sort((a, b) => a.p - b.p)[0];
}

/** Velké první písmeno. */
export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface FamilyStats {
  /** kolik dětí z rodiny má klíčový fenotyp */
  hits: number;
  /** odpovídá složení rodiny přesně poměru ze čtverce? */
  matches: boolean;
}

/**
 * Třídy dětí, které čtverec rozlišuje, s pravděpodobnostmi. U genů na X zvlášť synové a dcery
 * (políčko „syn zdravý“ není totéž co „dcera zdravá“), u autozomů jen fenotyp.
 */
function squareClasses(res: CrossResult): { xl: boolean; probs: Map<string, number> } {
  const cells = res.grid.cells.flat();
  const xl = cells.some((c) => c.sex !== null);
  const probs = new Map<string, number>();
  for (const c of cells) {
    const k = `${xl ? c.sex : ''}:${c.phenotype.id}`;
    probs.set(k, (probs.get(k) ?? 0) + c.p);
  }
  return { xl, probs };
}

/** Vyhodnotí jednu rodinu: počet dětí s klíčovým fenotypem a shodu s poměrem ze čtverce. */
export function familyStats(kids: readonly SimulatedChild[], res: CrossResult, keyId: string): FamilyStats {
  const n = kids.length;
  const { xl, probs } = squareClasses(res);
  const counts = new Map<string, number>();
  let hits = 0;
  for (const k of kids) {
    const key = `${xl ? k.sex : ''}:${k.phenotype.id}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (k.phenotype.id === keyId) hits++;
  }
  let matches = true;
  for (const [key, p] of probs) {
    if (Math.abs((counts.get(key) ?? 0) - p * n) > 1e-9) matches = false;
  }
  return { hits, matches };
}

/** Pravděpodobnost, že rodina s n dětmi přesně odpovídá poměru ze čtverce (n·p musí být celé). */
export function exactRatioProbability(res: CrossResult, n: number): number {
  const parts = [...squareClasses(res).probs.values()].filter((p) => p > 0);
  let ways = factorial(n);
  let prob = 1;
  for (const p of parts) {
    const k = Math.round(p * n);
    if (Math.abs(k - p * n) > 1e-9) return 0;
    ways /= factorial(k);
    prob *= Math.pow(p, k);
  }
  return ways * prob;
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function makeFamily(rng: Rng, trait: TraitDef, mother: Genotype, father: Genotype, size = 4): SimulatedChild[] {
  return Array.from({ length: size }, () => randomChild(rng, trait, mother, father));
}

// ───────────────────────── hráčský omyl ─────────────────────────

export interface FallacyResult {
  families: number;
  selected: number;
  fourthHit: number;
}

/**
 * Simulace rodin se 4 dětmi rodičů Nc × Nc: vybere rodiny, kde první tři děti CF nemají (nebo mají),
 * a spočítá, jak často má CF čtvrté dítě.
 */
export function fallacy(rng: Rng, families: number, condition: 'none' | 'all'): FallacyResult {
  const trait = TRAITS.cf;
  let selected = 0;
  let fourthHit = 0;
  for (let f = 0; f < families; f++) {
    const kids = makeFamily(rng, trait, ['N', 'c'], ['N', 'c']);
    const firstThree = kids.slice(0, 3).filter((k) => k.phenotype.status === 'affected').length;
    const ok = condition === 'none' ? firstThree === 0 : firstThree === 3;
    if (!ok) continue;
    selected++;
    if (kids[3].phenotype.status === 'affected') fourthHit++;
  }
  return { families, selected, fourthHit };
}

// ───────────────────────── dva geny ─────────────────────────

export type Hap = 'AB' | 'Ab' | 'aB' | 'ab';
export const HAPS: readonly Hap[] = ['AB', 'Ab', 'aB', 'ab'];

/**
 * Gamety rodiče AB/ab (alely A a B zdědil spolu od jednoho rodiče) při rekombinační frekvenci r.
 * Počítá sdílená haplotypeGametes; chybějící typy (při r = 0) doplní nulou.
 */
export function gameteProbs(r: number): Record<Hap, number> {
  const out: Record<Hap, number> = { AB: 0, Ab: 0, aB: 0, ab: 0 };
  for (const g of haplotypeGametes({ a: 'A', b: 'B' }, { a: 'a', b: 'b' }, r)) out[`${g.hap.a}${g.hap.b}` as Hap] += g.p;
  return out;
}

export function isRecombinant(h: Hap): boolean {
  return h === 'Ab' || h === 'aB';
}

export type PhenoClass = 'AB' | 'Ab' | 'aB' | 'ab';

/** Fenotypová třída dítěte ze dvou gamet: velké písmeno = dominantní alela se projeví. */
export function phenoClass(g1: Hap, g2: Hap): PhenoClass {
  const A = g1[0] === 'A' || g2[0] === 'A';
  const B = g1[1] === 'B' || g2[1] === 'B';
  return `${A ? 'A' : 'a'}${B ? 'B' : 'b'}` as PhenoClass;
}

/** Genotyp dítěte jako text, např. „AaBb“. */
export function childGenotype(g1: Hap, g2: Hap): string {
  const a = [g1[0], g2[0]].sort((x, y) => (x === 'A' ? -1 : y === 'A' ? 1 : 0)).join('');
  const b = [g1[1], g2[1]].sort((x, y) => (x === 'B' ? -1 : y === 'B' ? 1 : 0)).join('');
  return a + b;
}

/** Pravděpodobnosti fenotypových tříd u AaBb × AaBb (oba rodiče AB/ab, stejné r). */
export function dihybridClasses(r: number): Record<PhenoClass, number> {
  const p = gameteProbs(r);
  const out: Record<PhenoClass, number> = { AB: 0, Ab: 0, aB: 0, ab: 0 };
  for (const g1 of HAPS) for (const g2 of HAPS) out[phenoClass(g1, g2)] += p[g1] * p[g2];
  return out;
}

export interface GameteDraw {
  id: number;
  hap: Hap;
  recombinant: boolean;
  /** poloha crossing-overu mezi geny (0…1 podél chromozomu), nebo null */
  crossover: number | null;
  /** index vybrané chromatidy 0–3 (u vazby); u nezávislých genů dvojice [pár 1, pár 2] */
  pick: number | [number, number];
}

/**
 * Jedna gameta z meiózy. Vazba: s pravděpodobností min(1, 2r) proběhne mezi geny crossing-over
 * mezi vnitřními (nesesterskými) chromatidami; gameta dostane náhodně jednu ze 4 chromatid.
 * Výsledný podíl rekombinantních gamet je přesně r. Nezávislé geny: z každého páru jedna chromatida.
 */
export function drawGamete(rng: Rng, id: number, linked: boolean, r: number, posA: number, posB: number): GameteDraw {
  if (!linked) {
    const p1 = rng.int(0, 3);
    const p2 = rng.int(0, 3);
    const a = p1 < 2 ? 'A' : 'a';
    const b = p2 < 2 ? 'B' : 'b';
    const hap = `${a}${b}` as Hap;
    return { id, hap, recombinant: isRecombinant(hap), crossover: null, pick: [p1, p2] };
  }
  const co = rng.chance(Math.min(1, 2 * r)) ? posA + (posB - posA) * (0.2 + 0.6 * rng.next()) : null;
  const pick = rng.int(0, 3);
  // chromatidy 0,1 = homolog od matky (A, B); 2,3 = od otce (a, b); vnitřní 1 a 2 se při crossing-overu vymění
  let hap: Hap;
  if (co === null || pick === 0 || pick === 3) hap = pick < 2 ? 'AB' : 'ab';
  else hap = pick === 1 ? 'Ab' : 'aB';
  return { id, hap, recombinant: isRecombinant(hap), crossover: co, pick };
}

/** Procenta s nezlomitelnou mezerou (do běžného textu, ať se „%“ neodtrhne na další řádek). */
export function pctText(v: number, digits = 0): string {
  return formatPercent(v, digits).replace(' ', ' ');
}
