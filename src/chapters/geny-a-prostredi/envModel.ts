/**
 * Čistá logika oddílu „Geny a prostředí“ (bez Reactu, testy v envModel.test.ts):
 *  1. fenylketonurie – kvalitativní model hladiny fenylalaninu v krvi a vývoje mozku,
 *  2. Lewontinova semínka ve dvou květináčích – dědivost uvnitř skupin a rozdíl mezi nimi,
 *  3. průměrná výška v Česku podle roku narození (NCD-RisC, eLife 2016).
 */
import { createRng, type Rng } from '@/lib/random';

// ═════════════════════════ 1. Fenylketonurie ═════════════════════════

/** Kolik funkčních kopií genu PAH dítě má. */
export type PahGenotype = 'healthy' | 'carrier' | 'pku';
/** Kdy dítě s PKU začne držet dietu s málem fenylalaninu. */
export type PkuDiet = 'none' | 'early' | 'late';

/**
 * Hranice hladiny fenylalaninu v krvi (µmol/l).
 * - běžná hladina zdravých dětí: plazma 1–24 měsíců 31–75, 2–18 let 26–91 µmol/l
 *   (referenční rozmezí Mayo Clinic Laboratories, test PKU) → zaokrouhleno na 30–90,
 * - nad 120 µmol/l = hyperfenylalaninemie, screening je pozitivní (van Wegberg a kol.,
 *   Orphanet J Rare Dis 2017 – úplná evropská doporučení),
 * - cíl léčby od narození do 12 let a v těhotenství 120–360 µmol/l (tamtéž; GeneReviews a ACMG 2014
 *   uvádějí 120–360 po celý život),
 * - klasická PKU bez léčby: nad 1 200 µmol/l (GeneReviews: Phenylalanine Hydroxylase Deficiency).
 */
export const PHE = {
  normalLow: 30,
  normalHigh: 90,
  screenPositive: 120,
  targetLow: 120,
  targetHigh: 360,
  /** nad touto hladinou se léčí v každém věku (evropská doporučení 2017) */
  harmful: 600,
  classic: 1200,
} as const;

/** horní mez osy grafu (µmol/l) */
export const PHE_AXIS_MAX = 2100;

/** Odběr kapky krve z patičky mezi 48. a 72. hodinou (Metodický návod MZ ČR, účinný od 1. 1. 2024). */
export const SCREEN_HOURS = [48, 72] as const;

/**
 * Začátek diety v modelu (den života). Evropská doporučení 2017: léčbu zahájit před 10. dnem.
 * Pozdní varianta: dieta až ve 2 letech (dítě narozené bez screeningu).
 */
export const DIET_START_DAY: Readonly<Record<Exclude<PkuDiet, 'none'>, number>> = { early: 9, late: 730 };

/** Konec časové osy: 6 let. */
export const HORIZON_DAYS = 2192;

// ── tvar křivek (kvalitativní model; ne měřená data) ──
/** při narození je hladina u PKU skoro běžná – v děloze fenylalanin odbourávala matka */
const BIRTH_PHE = 70;
/** ustálená hladina neléčené klasické PKU (typicky nad 1 200 µmol/l) */
const UNTREATED_PHE = 1800;
/** jak rychle hladina po zahájení krmení stoupá (dny) */
const RISE_TAU = 4.5;
/** jak rychle klesá po přechodu na mléko bez fenylalaninu (dny); do cílového pásma obvykle za 2–3 dny (Yilmaz, …, MacDonald, Orphanet J Rare Dis 2023, PMC9878783) */
const FALL_TAU = 1.0;
/** střed hladiny při dobře vedené dietě */
const TARGET_MID = 230;
const HEALTHY_PHE = 55;
/** přenašeč: nalačno o něco vyšší hladina než bez mutace (Verduci a kol. 2002), pořád v běžném rozmezí */
const CARRIER_PHE = 72;

/** Drobné kolísání hladiny, aby křivka nevypadala uměle hladká (deterministické). */
function wiggle(day: number, amp: number): number {
  // pomalé vlny (perioda zhruba 5 a 13 měsíců), ať graf nevypadá jako šum
  return amp * (0.5 * Math.sin(day / 23 + 0.4) + 0.32 * Math.sin(day / 61 + 1.3) + 0.18 * Math.sin(day / 137 + 2.6));
}

function untreatedPku(day: number): number {
  const rise = BIRTH_PHE + (UNTREATED_PHE - BIRTH_PHE) * (1 - Math.exp(-day / RISE_TAU));
  // kolísání jen u vysoké ustálené hladiny
  const settle = Math.min(1, day / 30);
  return rise + wiggle(day, 75) * settle;
}

/** Kdy začne dieta – jen u dítěte s PKU; zdravé dítě a přenašeč ji nedostanou (screening je negativní). */
export function dietStartDay(genotype: PahGenotype, diet: PkuDiet): number | null {
  if (genotype !== 'pku' || diet === 'none') return null;
  return DIET_START_DAY[diet];
}

/** Hladina fenylalaninu v krvi (µmol/l) v daný den života – kvalitativní model. */
export function pheLevel(genotype: PahGenotype, diet: PkuDiet, day: number): number {
  const d = Math.max(0, day);
  if (genotype === 'healthy') return HEALTHY_PHE + wiggle(d, 4);
  if (genotype === 'carrier') return CARRIER_PHE + wiggle(d, 5);
  const start = dietStartDay(genotype, diet);
  if (start === null || d <= start) return untreatedPku(d);
  const from = untreatedPku(start);
  const k = Math.exp(-(d - start) / FALL_TAU);
  return TARGET_MID + (from - TARGET_MID) * k + wiggle(d, 45) * (1 - k);
}

export type PheZone = 'normal' | 'target' | 'above' | 'harmful';

/** Do kterého pásma hladina patří. */
export function pheZone(phe: number): PheZone {
  if (phe <= PHE.screenPositive) return 'normal';
  if (phe <= PHE.targetHigh) return 'target';
  if (phe <= PHE.harmful) return 'above';
  return 'harmful';
}

// ── vývoj mozku (kvalitativní model) ──
/** krok výpočtu (dny) */
export const PKU_STEP_DAYS = 0.25;
/** nejvyšší možná ztráta proti vrstevníkům (neléčená klasická PKU → těžké mentální postižení) */
const DEV_MAX_LOSS = 0.62;
/** „zátěž“, při které nastane asi 63 % nejvyšší ztráty: (µmol/l nad 600) / 1000 × roky */
const EXPOSURE_SCALE = 1.4;
/** část ztráty, která se po pozdním zahájení diety ještě může vrátit (zlepšení bývá hlavně do 4–6 let) */
const RECOVERY = 0.2;
const RECOVERY_TAU_DAYS = 365;

export interface PkuTimeline {
  genotype: PahGenotype;
  diet: PkuDiet;
  dietStart: number | null;
  /** hladina v krvi po krocích PKU_STEP_DAYS */
  phe: Float64Array;
  /** vývoj mozku proti zdravým vrstevníkům, 1 = stejně */
  dev: Float64Array;
}

/**
 * Celý průběh od narození do 6 let. Mozek poškozuje dlouhodobě vysoká hladina (nad 600 µmol/l):
 * čím déle a čím víc, tím větší ztráta. Pár dní před zahájením diety skoro nic neudělá,
 * měsíce a roky ano. Po pozdním zahájení diety se ztráta zastaví a malá část se vrátí.
 */
export function pkuTimeline(genotype: PahGenotype, diet: PkuDiet): PkuTimeline {
  const n = Math.round(HORIZON_DAYS / PKU_STEP_DAYS) + 1;
  const phe = new Float64Array(n);
  const dev = new Float64Array(n);
  const start = dietStartDay(genotype, diet);
  let exposure = 0;
  let lossAtStart: number | null = null;
  for (let i = 0; i < n; i++) {
    const day = i * PKU_STEP_DAYS;
    const p = pheLevel(genotype, diet, day);
    phe[i] = p;
    if (i > 0) exposure += (Math.max(0, p - PHE.harmful) / 1000) * (PKU_STEP_DAYS / 365.25);
    let loss = DEV_MAX_LOSS * (1 - Math.exp(-exposure / EXPOSURE_SCALE));
    if (start !== null && day > start) {
      if (lossAtStart === null) lossAtStart = loss;
      const recovered = RECOVERY * (1 - Math.exp(-(day - start) / RECOVERY_TAU_DAYS));
      loss = Math.max(loss, lossAtStart) * (1 - recovered);
    }
    dev[i] = 1 - loss;
  }
  return { genotype, diet, dietStart: start, phe, dev };
}

/** Hodnoty v daný den (lineární interpolace mezi kroky). */
export function timelineAt(tl: PkuTimeline, day: number): { phe: number; dev: number } {
  const x = Math.max(0, Math.min(HORIZON_DAYS, day)) / PKU_STEP_DAYS;
  const i = Math.min(tl.phe.length - 2, Math.floor(x));
  const t = x - i;
  return {
    phe: tl.phe[i] + (tl.phe[i + 1] - tl.phe[i]) * t,
    dev: tl.dev[i] + (tl.dev[i + 1] - tl.dev[i]) * t,
  };
}

export type DevLevel = 'normal' | 'slipping' | 'delayed' | 'severe';

export function devLevel(dev: number): DevLevel {
  if (dev >= 0.93) return 'normal';
  if (dev >= 0.8) return 'slipping';
  if (dev >= 0.55) return 'delayed';
  return 'severe';
}

// ── nerovnoměrná časová osa: první měsíc je roztažený ──
const AGE_SEGMENTS: readonly { d0: number; d1: number; u0: number; u1: number }[] = [
  { d0: 0, d1: 28, u0: 0, u1: 0.3 },
  { d0: 28, d1: 365, u0: 0.3, u1: 0.58 },
  { d0: 365, d1: HORIZON_DAYS, u0: 0.58, u1: 1 },
];

/** den života → poloha na ose 0…1 */
export function ageToU(day: number): number {
  const d = Math.max(0, Math.min(HORIZON_DAYS, day));
  const s = AGE_SEGMENTS.find((g) => d <= g.d1) ?? AGE_SEGMENTS[AGE_SEGMENTS.length - 1];
  return s.u0 + ((d - s.d0) / (s.d1 - s.d0)) * (s.u1 - s.u0);
}

/** poloha na ose 0…1 → den života */
export function uToAge(u: number): number {
  const v = Math.max(0, Math.min(1, u));
  const s = AGE_SEGMENTS.find((g) => v <= g.u1) ?? AGE_SEGMENTS[AGE_SEGMENTS.length - 1];
  return s.d0 + ((v - s.u0) / (s.u1 - s.u0)) * (s.d1 - s.d0);
}

/** hranice úseků osy (dny), kde se mění měřítko */
export const AGE_BREAKS = [28, 365] as const;

function czPlural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

/** Věk dítěte čitelně: „pár hodin“, „3 dny“, „2 týdny“, „5 měsíců“, „1 rok“, „2 roky“, „3 a půl roku“. */
export function ageLabel(day: number): string {
  if (day < 1) return 'pár hodin';
  if (day < 14) {
    const d = Math.floor(day);
    return `${d} ${czPlural(d, 'den', 'dny', 'dní')}`;
  }
  if (day < 56) {
    const w = Math.floor(day / 7);
    return `${w} ${czPlural(w, 'týden', 'týdny', 'týdnů')}`;
  }
  const months = Math.round(day / 30.4375);
  if (months < 24) {
    if (months === 12) return '1 rok';
    return `${months} ${czPlural(months, 'měsíc', 'měsíce', 'měsíců')}`;
  }
  // po půl letech; od 24 měsíců výš vždy aspoň „2 roky“
  const halves = Math.max(4, Math.floor(day / 182.625 + 0.02));
  const y = Math.floor(halves / 2);
  if (halves % 2 === 1) return `${y} a půl roku`;
  return `${y} ${czPlural(y, 'rok', 'roky', 'let')}`;
}

// ═════════════════════════ 2. Semínka ve dvou květináčích ═════════════════════════

/**
 * Lewontinův myšlenkový pokus (Lewontin, Bulletin of the Atomic Scientists 1970) jako model:
 * výška rostliny = základ + půda květináče + geny + místo v květináči (všechno v cm).
 * Obě skupiny dostanou stejnou směs genů, jen jinak rozmístěnou, a vliv místa v květináči
 * s geny nesouvisí – rozdíl průměrů je tak celý z půdy a dědivost se dá spočítat přesně.
 */
export const POT = {
  /** výška při průměrných genech v dobré půdě */
  base: 50,
  /** směrodatná odchylka genetické složky */
  sdG: 5,
  /** směrodatná odchylka vlivu místa při nejflekatější půdě */
  sdEMax: 8,
  /** o kolik centimetrů je rostlina v nejchudší půdě B menší */
  soilLossMax: 22,
} as const;

/** Inverzní distribuční funkce normálního rozdělení (Acklamova aproximace, chyba < 1,2 × 10⁻⁹). */
export function normInv(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('normInv: p musí ležet mezi 0 a 1');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q: number) =>
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function mean(xs: readonly number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

/** rozptyl celé skupiny (dělí se n, ne n − 1) */
export function variance(xs: readonly number[]): number {
  const m = mean(xs);
  return xs.reduce((s, x) => s + (x - m) * (x - m), 0) / xs.length;
}

/** posune na průměr 0 a natáhne na směrodatnou odchylku 1 */
function standardize(xs: readonly number[]): number[] {
  const m = mean(xs);
  const sd = Math.sqrt(variance(xs));
  return xs.map((x) => (sd > 0 ? (x - m) / sd : 0));
}

/** n rovnoměrně rozložených hodnot normálního rozdělení (kvantily) – „typická“ hrst semínek */
function normalQuantiles(n: number): number[] {
  return standardize(Array.from({ length: n }, (_, i) => normInv((i + 0.5) / n)));
}

/** korelace dvou standardizovaných řad */
function corrStd(a: readonly number[], b: readonly number[]): number {
  return a.reduce((s, x, i) => s + x * b[i], 0) / a.length;
}

/** Vzorec úrodnosti míst v květináči: průměr 0, SD 1 a žádná souvislost s geny rostlin. */
function soilPattern(rng: Rng, genes: readonly number[]): number[] {
  const base = normalQuantiles(genes.length);
  let best = rng.shuffle(base);
  let bestR = Math.abs(corrStd(best, genes));
  for (let k = 0; k < 80 && bestR > 0.02; k++) {
    const cand = rng.shuffle(base);
    const r = Math.abs(corrStd(cand, genes));
    if (r < bestR) {
      best = cand;
      bestR = r;
    }
  }
  // zbytek korelace odečti (Gram–Schmidt) a znovu znormuj
  const r = corrStd(best, genes);
  return standardize(best.map((v, i) => v - r * genes[i]));
}

export interface PotLayout {
  n: number;
  /** geny rostlin v květináči A a B (standardizované), stejná směs v jiném pořadí */
  genes: readonly [number[], number[]];
  /** úrodnost míst v květináči A a B (standardizovaná) */
  soil: readonly [number[], number[]];
}

/** Rozmístění semínek a „fleků“ v půdě; nezávisí na posuvnících, jen na semínku náhody. */
export function makePotLayout(n: number, seed: number): PotLayout {
  const rng = createRng(seed);
  const g = normalQuantiles(n);
  const gA = rng.shuffle(g);
  const gB = rng.shuffle(g);
  return { n, genes: [gA, gB], soil: [soilPattern(rng, gA), soilPattern(rng, gB)] };
}

export interface Plant {
  /** genetická složka (cm) */
  g: number;
  /** vliv místa v květináči (cm) */
  e: number;
  /** kam by rostlinu dovedly geny při průměrné půdě v jejím květináči */
  potential: number;
  height: number;
}

export interface PotState {
  plants: Plant[];
  /** o kolik půda květináče mění výšku všech rostlin (cm) */
  soilEffect: number;
  mean: number;
  varG: number;
  varE: number;
  varP: number;
  /** dědivost uvnitř květináče: Var(G) / Var(P) */
  h2: number;
}

export interface PotsResult {
  a: PotState;
  b: PotState;
  /** rozdíl průměrných výšek A − B (cm) */
  gap: number;
  /** z toho kvůli genům (průměr genů A − B) */
  gapGenes: number;
  /** dědivost, když obě skupiny spojíš do jedné */
  h2Pooled: number;
}

/**
 * @param patchiness 0 = půda v květináči všude stejná, 1 = hodně flekatá
 * @param soilB 0 = nejchudší půda v B, 1 = stejná jako v A
 */
export function potsModel(layout: PotLayout, patchiness: number, soilB: number): PotsResult {
  const sdE = Math.max(0, Math.min(1, patchiness)) * POT.sdEMax;
  const effects = [0, -(1 - Math.max(0, Math.min(1, soilB))) * POT.soilLossMax] as const;
  const pots = ([0, 1] as const).map((k): PotState => {
    const plants = layout.genes[k].map((gz, i) => {
      const g = gz * POT.sdG;
      const e = layout.soil[k][i] * sdE;
      const potential = POT.base + effects[k] + g;
      return { g, e, potential, height: potential + e };
    });
    const varG = variance(plants.map((p) => p.g));
    const varP = variance(plants.map((p) => p.height));
    return {
      plants,
      soilEffect: effects[k],
      mean: mean(plants.map((p) => p.height)),
      varG,
      varE: variance(plants.map((p) => p.e)),
      varP,
      h2: varP > 0 ? varG / varP : 1,
    };
  });
  const [a, b] = pots;
  const allG = [...a.plants, ...b.plants].map((p) => p.g);
  const allP = [...a.plants, ...b.plants].map((p) => p.height);
  return {
    a,
    b,
    gap: snapZero(a.mean - b.mean),
    gapGenes: snapZero(mean(a.plants.map((p) => p.g)) - mean(b.plants.map((p) => p.g))),
    h2Pooled: variance(allG) / variance(allP),
  };
}

/** Zaokrouhlovací šum plovoucí čárky (±1e-14) → přesně 0, ať se nikde neukáže „−0 cm“. */
function snapZero(v: number): number {
  return Math.abs(v) < 1e-9 ? 0 : v;
}

// ═════════════════════════ 3. Výška v Česku za sto let ═════════════════════════

export interface HeightPoint {
  year: number;
  /** průměrná výška v 18 letech (cm) */
  mean: number;
  /** 95% interval nejistoty */
  lo: number;
  hi: number;
}

/**
 * Česká republika, průměrná výška v 18 letech podle roku narození (po 5 letech).
 * Zdroj: NCD Risk Factor Collaboration, „A century of trends in adult human height“, eLife 2016;5:e13410,
 * soubor NCD_RisC_eLife_2016_height_age18_countries.csv (ncdrisc.org).
 */
export const CZ_HEIGHT: Readonly<Record<'men' | 'women', readonly HeightPoint[]>> = {
  men: [
    { year: 1896, mean: 168.0, lo: 164.0, hi: 171.9 },
    { year: 1901, mean: 168.6, lo: 165.5, hi: 171.8 },
    { year: 1906, mean: 169.3, lo: 166.8, hi: 171.8 },
    { year: 1911, mean: 170.0, lo: 168.0, hi: 171.9 },
    { year: 1916, mean: 170.7, lo: 169.1, hi: 172.1 },
    { year: 1921, mean: 171.3, lo: 170.2, hi: 172.5 },
    { year: 1926, mean: 172.0, lo: 171.1, hi: 172.9 },
    { year: 1931, mean: 172.7, lo: 171.9, hi: 173.5 },
    { year: 1936, mean: 173.5, lo: 172.7, hi: 174.2 },
    { year: 1941, mean: 174.3, lo: 173.6, hi: 175.0 },
    { year: 1946, mean: 175.3, lo: 174.6, hi: 176.0 },
    { year: 1951, mean: 176.3, lo: 175.6, hi: 177.0 },
    { year: 1956, mean: 177.3, lo: 176.6, hi: 178.0 },
    { year: 1961, mean: 178.1, lo: 177.5, hi: 178.8 },
    { year: 1966, mean: 178.9, lo: 178.2, hi: 179.6 },
    { year: 1971, mean: 179.4, lo: 178.6, hi: 180.2 },
    { year: 1976, mean: 179.8, lo: 178.9, hi: 180.7 },
    { year: 1981, mean: 180.0, lo: 178.9, hi: 181.1 },
    { year: 1986, mean: 180.1, lo: 178.6, hi: 181.5 },
    { year: 1991, mean: 180.1, lo: 178.2, hi: 182.0 },
    { year: 1996, mean: 180.1, lo: 177.6, hi: 182.6 },
  ],
  women: [
    { year: 1896, mean: 152.8, lo: 149.1, hi: 156.4 },
    { year: 1901, mean: 153.9, lo: 150.9, hi: 156.8 },
    { year: 1906, mean: 155.0, lo: 152.6, hi: 157.4 },
    { year: 1911, mean: 156.1, lo: 154.2, hi: 158.0 },
    { year: 1916, mean: 157.2, lo: 155.7, hi: 158.6 },
    { year: 1921, mean: 158.3, lo: 157.2, hi: 159.5 },
    { year: 1926, mean: 159.4, lo: 158.4, hi: 160.3 },
    { year: 1931, mean: 160.4, lo: 159.5, hi: 161.2 },
    { year: 1936, mean: 161.3, lo: 160.6, hi: 162.1 },
    { year: 1941, mean: 162.2, lo: 161.5, hi: 162.9 },
    { year: 1946, mean: 163.0, lo: 162.3, hi: 163.7 },
    { year: 1951, mean: 163.8, lo: 163.1, hi: 164.5 },
    { year: 1956, mean: 164.6, lo: 163.9, hi: 165.3 },
    { year: 1961, mean: 165.3, lo: 164.7, hi: 166.0 },
    { year: 1966, mean: 166.1, lo: 165.4, hi: 166.8 },
    { year: 1971, mean: 166.7, lo: 166.0, hi: 167.5 },
    { year: 1976, mean: 167.2, lo: 166.4, hi: 168.1 },
    { year: 1981, mean: 167.6, lo: 166.5, hi: 168.7 },
    { year: 1986, mean: 167.9, lo: 166.6, hi: 169.3 },
    { year: 1991, mean: 168.2, lo: 166.5, hi: 170.0 },
    { year: 1996, mean: 168.5, lo: 166.3, hi: 170.7 },
  ],
};

export const HEIGHT_YEARS = [1896, 1996] as const;

/** Bod řady pro daný rok narození (mezi pětiletými body lineárně). */
export function heightAt(series: readonly HeightPoint[], year: number): HeightPoint {
  const y = Math.max(series[0].year, Math.min(series[series.length - 1].year, year));
  const j = series.findIndex((p) => p.year >= y);
  if (j <= 0) return { ...series[0], year: y };
  const p0 = series[j - 1];
  const p1 = series[j];
  const t = (y - p0.year) / (p1.year - p0.year);
  const mix = (a: number, b: number) => a + (b - a) * t;
  return { year: y, mean: mix(p0.mean, p1.mean), lo: mix(p0.lo, p1.lo), hi: mix(p0.hi, p1.hi) };
}

/**
 * Dědivost výšky dospělých v dobře živených populacích – kolem 0,8:
 * dvojčata v 8 zemích: muži 0,87–0,93, ženy 0,68–0,84 (Silventoinen a kol., Twin Res 2003);
 * sourozenci podle sdílené DNA 0,80 (Visscher a kol., PLoS Genet 2006).
 */
export const HEIGHT_HERITABILITY = 0.8;
