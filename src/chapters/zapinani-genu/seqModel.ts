/**
 * Oddíl 3 „Co přečte test DNA“ – čistá logika bez Reactu (testy v seqModel.test.ts).
 *
 * 1. Čip, exom, celý genom: stylizovaný úsek genomu se čtyřmi změnami, co který test přečte,
 *    simulace krátkých čtení a pokrytí.
 * 2. NIPT: kolik úlomků DNA z chromozomu 21 přibude, když placenta nese trisomii, a z-skóre.
 * 3. Pozitivní výsledek screeningu: prediktivní hodnota podle rizika (věku matky) a typu testu.
 */
import { createRng } from '@/lib/random';
import type { DnaBase } from '@/lib/genetics/dna';

// ═════════════════════════ 1. Čip, exom, celý genom ═════════════════════════

export type SeqTest = 'cip' | 'exom' | 'genom';
export const SEQ_TESTS: readonly SeqTest[] = ['cip', 'exom', 'genom'];

/** Délka stylizovaného úseku v jednotkách scény. Měřítko je jen schematické (exony a čtení jsou zvětšené). */
export const SPAN = 1000;

export interface Feature {
  id: 'zes' | 'e1' | 'e2' | 'e3';
  kind: 'zesilovac' | 'exon';
  start: number;
  end: number;
}

/** Zesilovač před genem a tři exony genu. */
export const FEATURES: readonly Feature[] = [
  { id: 'zes', kind: 'zesilovac', start: 118, end: 182 },
  { id: 'e1', kind: 'exon', start: 282, end: 336 },
  { id: 'e2', kind: 'exon', start: 482, end: 542 },
  { id: 'e3', kind: 'exon', start: 706, end: 774 },
];

export const EXONS: readonly Feature[] = FEATURES.filter((f) => f.kind === 'exon');

/** Gen: promotor (začátek přepisu) a konec posledního exonu. */
export const GENE = { start: 262, end: 774 } as const;

/** Návnady exomu chytí exon a kousek DNA kolem něj. */
export const CAPTURE_PAD = 6;
export const CAPTURE_TARGETS: readonly { start: number; end: number }[] = EXONS.map((e) => ({
  start: e.start - CAPTURE_PAD,
  end: e.end + CAPTURE_PAD,
}));

/**
 * Sondy DNA čipu v tomto úseku. Běžný čip má asi 650 000 sond na 3,1 miliardy bází,
 * tedy v průměru jednu na každých asi 5 000 bází (Illumina Global Screening Array: 654 027 míst).
 */
export const PROBES: readonly number[] = [48, 214, 410, 600, 930];

export type VariantId = 'snp' | 'exon' | 'zes' | 'del';

interface VariantBase {
  id: VariantId;
  /** číslo ve scéně (1–4) */
  num: number;
  /** na které ze dvou kopií chromozomu změna je (0 = od matky, 1 = od otce) */
  hap: 0 | 1;
}

export interface SnvVariant extends VariantBase {
  kind: 'snv';
  pos: number;
  ref: DnaBase;
  alt: DnaBase;
}

export interface DelVariant extends VariantBase {
  kind: 'del';
  start: number;
  end: number;
}

export type Variant = SnvVariant | DelVariant;

export const VARIANTS: readonly Variant[] = [
  { id: 'snp', num: 1, kind: 'snv', pos: 48, ref: 'A', alt: 'G', hap: 0 },
  { id: 'zes', num: 2, kind: 'snv', pos: 150, ref: 'C', alt: 'T', hap: 1 },
  { id: 'exon', num: 3, kind: 'snv', pos: 512, ref: 'G', alt: 'A', hap: 0 },
  { id: 'del', num: 4, kind: 'del', start: 688, end: 862, hap: 1 },
];

/**
 * Ukázková sekvence kolem jednobázových změn pro „lupu“ (17 bází, změna uprostřed na indexu 8).
 * Sekvence je vymyšlená, jen písmeno uprostřed odpovídá referenční bázi varianty.
 */
export const LUPA_HALF = 8;
export const LUPA_CONTEXT: Readonly<Record<'snp' | 'zes' | 'exon', string>> = {
  snp: 'GTCCTGACAGTTCTGCA',
  zes: 'AGGTCACGCTTGAGCAT',
  exon: 'CTGCAAGTGAAGCTGTA',
};

export function variantById(id: VariantId): Variant {
  const v = VARIANTS.find((x) => x.id === id);
  if (!v) throw new Error(`Neznámá varianta ${id}`);
  return v;
}

/** Střed varianty ve scéně (u delece střed chybějícího úseku). */
export function variantCenter(v: Variant): number {
  return v.kind === 'snv' ? v.pos : (v.start + v.end) / 2;
}

export const DELETION = VARIANTS.find((v): v is DelVariant => v.kind === 'del')!;

export function inCapture(pos: number): boolean {
  return CAPTURE_TARGETS.some((t) => pos >= t.start && pos <= t.end);
}

export function overlapsCapture(start: number, end: number): boolean {
  return CAPTURE_TARGETS.some((t) => start <= t.end && end >= t.start);
}

export function hasProbe(pos: number): boolean {
  return PROBES.includes(pos);
}

export function probesWithin(start: number, end: number): number {
  return PROBES.filter((p) => p >= start && p <= end).length;
}

export type Detection = 'ano' | 'ne' | 'nekdy';

/**
 * Najde test danou změnu?
 * - čip vidí jen místa, kde má sondu;
 * - exom vidí jen exony (a kousek kolem); deleci exonu pozná jen z poloviční hloubky čtení, tedy jen někdy;
 * - celý genom přečte všechno (u změny mimo geny ale často neumíme říct, co dělá).
 */
export function detects(test: SeqTest, v: Variant): Detection {
  if (test === 'genom') return 'ano';
  if (v.kind === 'snv') {
    if (test === 'cip') return hasProbe(v.pos) ? 'ano' : 'ne';
    return inCapture(v.pos) ? 'ano' : 'ne';
  }
  if (test === 'exom') return overlapsCapture(v.start, v.end) ? 'nekdy' : 'ne';
  // krátkou deleci (nanejvýš jedna sonda) běžný čip nepozná
  return 'ne';
}

/** Délka jednoho čtení ve scéně (zvětšená; skutečné čtení má asi 150 bází). */
export const READ_LEN = 34;
/** Průměrná hloubka čtení: celý genom asi 30×, exom asi 100× (na exonech). */
export const DEPTH: Readonly<Record<'exom' | 'genom', number>> = { exom: 100, genom: 30 };
/** Kolik čtení na jedno místo kreslíme (zbytek se jen započítá do pokrytí). */
export const DRAW_DEPTH = 7;
/** Nejvýš řádků čtení ve scéně. */
export const MAX_LANES = 13;
const LANE_GAP = 3;

export interface Read {
  start: number;
  end: number;
  hap: 0 | 1;
  /** řádek ve scéně; -1 = čtení se jen započítá do pokrytí, nekreslí se */
  lane: number;
  /** změněné báze, které čtení nese (poloha + písmeno) */
  alts: { pos: number; base: DnaBase }[];
}

export interface ReadSet {
  reads: Read[];
  /** kolik řádků je skutečně obsazených */
  lanes: number;
}

/**
 * Simulace krátkých čtení. Začátky čtení padají náhodně (rovnoměrně) po celém úseku, u exomu jen
 * kolem exonů. Kopie s delecí v chybějícím úseku čtení nedá. Do scény se kreslí jen část čtení
 * (asi DRAW_DEPTH na místo, rovnoměrně z obou kopií) poskládaná do řádků, pokrytí se počítá ze všech.
 */
export function simulateReads(test: 'exom' | 'genom', seed: number): ReadSet {
  const rng = createRng(seed);
  const raw: { start: number; hap: 0 | 1 }[] = [];
  const hap = (): 0 | 1 => (rng.chance(0.5) ? 1 : 0);
  if (test === 'genom') {
    const lo = -READ_LEN;
    const len = SPAN + READ_LEN;
    const n = Math.round((DEPTH.genom * len) / READ_LEN);
    for (let i = 0; i < n; i++) raw.push({ start: lo + rng.next() * len, hap: hap() });
  } else {
    for (const t of CAPTURE_TARGETS) {
      const lo = t.start - READ_LEN;
      const len = t.end - t.start + READ_LEN;
      const n = Math.round((DEPTH.exom * len) / READ_LEN);
      for (let i = 0; i < n; i++) raw.push({ start: lo + rng.next() * len, hap: hap() });
    }
  }

  const kept = raw.filter((r) => !(r.hap === DELETION.hap && r.start < DELETION.end && r.start + READ_LEN > DELETION.start));
  kept.sort((a, b) => a.start - b.start);

  // kreslí se každé k-té čtení zvlášť z každé kopie – tak má ve scéně každé místo zhruba stejně čtení
  // z obou kopií (náhodný výběr by u sedmi čtení klidně ukázal 0 ze 7 se změnou)
  const stride = Math.max(1, Math.round(DEPTH[test] / DRAW_DEPTH));
  const offset: [number, number] = [rng.int(0, stride - 1), rng.int(0, stride - 1)];
  const seen: [number, number] = [0, 0];
  const laneEnds: number[] = [];
  const reads: Read[] = kept.map((r) => {
    const end = r.start + READ_LEN;
    let lane = -1;
    const k = seen[r.hap]++;
    if (k % stride === offset[r.hap]) {
      const free = laneEnds.findIndex((e) => e + LANE_GAP <= r.start);
      if (free >= 0) lane = free;
      else if (laneEnds.length < MAX_LANES) lane = laneEnds.length;
      if (lane >= 0) laneEnds[lane] = end;
    }
    const alts: Read['alts'] = [];
    for (const v of VARIANTS) {
      if (v.kind === 'snv' && v.hap === r.hap && v.pos >= r.start && v.pos < end) alts.push({ pos: v.pos, base: v.alt });
    }
    return { start: r.start, end, hap: r.hap, lane, alts };
  });
  return { reads, lanes: laneEnds.length };
}

/** Hloubka čtení (kolik čtení pokrývá místo) v bodech po `step` jednotkách. */
export function coverage(reads: readonly Read[], step = 5): { x: number; depth: number }[] {
  const n = Math.floor(SPAN / step) + 1;
  const diff = new Array<number>(n + 1).fill(0);
  for (const r of reads) {
    // body x = i·step, které čtení pokrývá: start <= x < end
    const a = Math.max(0, Math.ceil(r.start / step));
    const b = Math.min(n - 1, Math.ceil(r.end / step) - 1);
    if (b < a) continue;
    diff[a] += 1;
    diff[b + 1] -= 1;
  }
  const out: { x: number; depth: number }[] = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    run += diff[i];
    out.push({ x: i * step, depth: run });
  }
  return out;
}

/** Hloubka čtení v jednom místě. */
export function depthAt(reads: readonly Read[], x: number): number {
  let d = 0;
  for (const r of reads) if (r.start <= x && x < r.end) d++;
  return d;
}

// ═════════════════════════ 2. NIPT: počítání úlomků ═════════════════════════

/**
 * Parametry zjednodušeného modelu NIPT (sekvenování úlomků DNA z plazmy, „počítání“).
 * - reads: přečtených a zařazených úlomků na vzorek – řádově 10 milionů (Chiu a kol., PNAS 2008: v průměru 10,8 milionu čtení).
 * - chr21Share: podíl úlomků z chromozomu 21 – asi 1,3 % (Chiu a kol. 2008: ~3,2 × 10⁴ z 2,5 × 10⁶ jednoznačně zařazených).
 * - cv: rozptyl tohoto podílu mezi zdravými těhotenstvími (relativní SD). Chiu 2008 naměřil 0,54 % při 2,5 milionu
 *   zařazených čtení; čistě náhodné počítání 130 000 úlomků dává 0,28 %. Bereme ilustračních 0,4 %.
 * - zCut: hranice z-skóre 3 (Chiu a kol. 2008 a 2011).
 * - minFetalFraction: pod 4 % laboratoře obvykle výsledek nevydají.
 */
export const NIPT_MODEL = {
  reads: 10_000_000,
  chr21Share: 0.013,
  cv: 0.004,
  zCut: 3,
  minFetalFraction: 0.04,
} as const;

/** Kdo má trisomii 21: nikdo / plod i placenta / jen placenta (placentární mozaika, plod je zdravý). */
export type NiptCase = 'zdravy' | 't21' | 'placenta';

export const placentaTrisomic = (c: NiptCase): boolean => c !== 'zdravy';
export const fetusTrisomic = (c: NiptCase): boolean => c === 't21';

/**
 * Kolikrát víc úlomků z chromozomu 21 je v plazmě oproti zdravému těhotenství. Úlomky matky (podíl 1 − ff)
 * nesou 2 kopie, úlomky placenty (podíl ff) při trisomii 3 kopie místo 2 → 1 − ff + 1,5·ff = 1 + ff/2.
 */
export function chr21Ratio(ff: number, trisomicPlacenta: boolean): number {
  return trisomicPlacenta ? 1 + ff / 2 : 1;
}

/** Očekávané z-skóre (o kolik směrodatných odchylek je podíl chr21 nad průměrem zdravých). */
export function expectedZ(ff: number, trisomicPlacenta: boolean): number {
  return (chr21Ratio(ff, trisomicPlacenta) - 1) / NIPT_MODEL.cv;
}

/** Distribuční funkce normálního rozdělení N(0, 1) (Abramowitz–Stegun 7.1.26, chyba < 1,5 × 10⁻⁷). */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

export function normPdf(x: number): number {
  return Math.exp(-(x * x) / 2) / Math.sqrt(2 * Math.PI);
}

/** Jakou část trisomií by test v modelu zachytil (z ≥ hranice) při daném podílu DNA z placenty. */
export function detectionRate(ff: number): number {
  return 1 - normCdf(NIPT_MODEL.zCut - expectedZ(ff, true));
}

export type NiptVerdict = 'nizke' | 'vysoke' | 'bez-vysledku';
export type NiptOutcome = 'spravne' | 'falesne-pozitivni' | 'falesne-negativni' | 'bez-vysledku';

export interface NiptSample {
  ff: number;
  z: number;
  expectedReads: number;
  /** směrodatná odchylka počtu úlomků chr21 mezi zdravými vzorky */
  sdReads: number;
  chr21Reads: number;
  verdict: NiptVerdict;
  outcome: NiptOutcome;
}

/**
 * Jeden vzorek: `noise` je náhodná odchylka v jednotkách z (z N(0, 1)), aby šel vzorek při změně
 * podílu placenty plynule posouvat a „nový odběr“ jen vylosoval nový šum.
 */
export function niptSample(ff: number, c: NiptCase, noise: number): NiptSample {
  const { reads, chr21Share, cv, zCut, minFetalFraction } = NIPT_MODEL;
  const z = expectedZ(ff, placentaTrisomic(c)) + noise;
  const expectedReads = reads * chr21Share;
  const sdReads = expectedReads * cv;
  const chr21Reads = Math.round(expectedReads + z * sdReads);
  const verdict: NiptVerdict = ff < minFetalFraction ? 'bez-vysledku' : z >= zCut ? 'vysoke' : 'nizke';
  return { ff, z, expectedReads, sdReads, chr21Reads, verdict, outcome: niptOutcome(verdict, c) };
}

export function niptOutcome(verdict: NiptVerdict, c: NiptCase): NiptOutcome {
  if (verdict === 'bez-vysledku') return 'bez-vysledku';
  const positive = verdict === 'vysoke';
  if (positive === fetusTrisomic(c)) return 'spravne';
  return positive ? 'falesne-pozitivni' : 'falesne-negativni';
}

/** Náhodný šum pro nový odběr (N(0, 1), opakovatelný přes semínko). */
export function niptNoise(seed: number): number {
  return createRng(seed).normal();
}

// ═════════════════════════ 3. Co znamená pozitivní výsledek ═════════════════════════

export type ScreenTest = 'nipt' | 'kombinovany';

export interface ScreenPerf {
  /** podíl zachycených trisomií (citlivost) */
  detection: number;
  /** podíl zdravých těhotenství s pozitivním výsledkem */
  falsePositive: number;
}

/**
 * NIPT: Gil a kol., Ultrasound Obstet Gynecol 2017 (metaanalýza, jednočetná těhotenství, trisomie 21):
 * záchyt 99,7 %, falešně pozitivních 0,04 %.
 * Kombinovaný test 1. trimestru (věk, šíjové projasnění, PAPP-A, volné β-hCG): Kagan a kol. 2009 – asi 90 %
 * při 3 % falešně pozitivních.
 */
export const SCREEN_PERF: Readonly<Record<ScreenTest, ScreenPerf>> = {
  nipt: { detection: 0.997, falsePositive: 0.0004 },
  kombinovany: { detection: 0.9, falsePositive: 0.03 },
};

/** Týden těhotenství, ke kterému počítáme riziko (NIPT se dělá od 10. týdne). */
export const TEST_WEEK = 10;

/**
 * Snijders a kol., Ultrasound Obstet Gynecol 1999: prevalence trisomie 21 podle týdne těhotenství
 * relativně k termínu porodu (část těhotenství s trisomií 21 skončí potratem).
 */
export function snijdersRelative(weeks: number): number {
  const l = Math.log10(weeks);
  return Math.pow(10, 0.2718 * l * l - 1.023 * l + 0.9425);
}

/** Riziko trisomie 21 v daném týdnu z rizika při porodu („1 z N“). */
export function riskAtWeek(oneInAtBirth: number, weeks = TEST_WEEK): number {
  return (1 / oneInAtBirth) * (snijdersRelative(weeks) / snijdersRelative(40));
}

/** Jaká část těhotenství s trisomií 21 z daného týdne do porodu skončí potratem (Snijders 1999; z 10. týdne asi třetina). */
export function lossBeforeBirth(weeks = TEST_WEEK): number {
  return 1 - snijdersRelative(40) / snijdersRelative(weeks);
}

/**
 * Kontrola modelu skutečností – studie NEXT (Norton a kol., N Engl J Med 2015;372:1589): 15 841 žen z běžné
 * populace, průměrný věk 30,7 roku. Pozitivních výsledků bylo pravdivých 80,9 % u NIPT (cfDNA) a 3,4 %
 * u standardního screeningu 1. trimestru (šíjové projasnění + biochemie).
 */
export const NEXT_STUDY = { women: 15_841, meanAge: 30.7, ppvNipt: 0.809, ppvStandard: 0.034 } as const;

export interface ScreenOutcome {
  tested: number;
  affected: number;
  truePos: number;
  falsePos: number;
  falseNeg: number;
  trueNeg: number;
  /** pozitivní prediktivní hodnota: jaká část pozitivních výsledků je pravdivá */
  ppv: number;
  /** jaká část negativních výsledků přesto patří k těhotenství s trisomií */
  missAmongNegatives: number;
}

/** Přirozené četnosti: co se stane, když test podstoupí `tested` žen s daným rizikem. */
export function screenOutcome(prior: number, perf: ScreenPerf, tested = 100_000): ScreenOutcome {
  const affected = tested * prior;
  const truePos = affected * perf.detection;
  const falseNeg = affected - truePos;
  const healthy = tested - affected;
  const falsePos = healthy * perf.falsePositive;
  const trueNeg = healthy - falsePos;
  return {
    tested,
    affected,
    truePos,
    falsePos,
    falseNeg,
    trueNeg,
    ppv: truePos / (truePos + falsePos),
    missAmongNegatives: falseNeg / (falseNeg + trueNeg),
  };
}
