/**
 * Model meiotické laboratoře: 3 páry chromozomů s geny a alelami, chiasmata, orientace párů
 * v metafázi I a II. Průběh meiózy počítá otestovaná knihovna `@/lib/genetics/meiosis`.
 */
import {
  breakpoints,
  makeBivalent,
  originAt,
  solid,
  traceMeiosis,
  type Chiasma,
  type Chromatid,
  type MeiosisTrace,
} from '@/lib/genetics/meiosis';
import { createRng, type Rng } from '@/lib/random';

export interface LocusDef {
  /** název genu */
  gene: string;
  /** poloha 0…1 od konce krátkého raménka */
  pos: number;
  /** alela na chromozomu od mámy */
  mom: string;
  /** alela na chromozomu od táty */
  dad: string;
}

export interface PairDef {
  id: string;
  /** poloha centromery 0…1 */
  cen: number;
  loci: readonly LocusDef[];
  /** očekávaný počet crossing-overů na chromatidu v gametě (pro náhodná chiasmata) */
  expected: number;
  /** kolik chiasmat se na bivalent smysluplně vejde */
  maxChiasmata: number;
}

/**
 * Tři páry různé velikosti a s různou polohou centromery. Na 2. páru leží dva geny daleko od sebe
 * (B a C), aby bylo vidět, jak crossing-over rozdělí geny na jednom chromozomu.
 * Velká písmena = alely na chromozomu od mámy, malá = od táty (s dominancí tu nepracujeme).
 */
export const LAB_PAIRS: readonly PairDef[] = [
  { id: '1', cen: 0.42, loci: [{ gene: 'A', pos: 0.76, mom: 'A', dad: 'a' }], expected: 0.8, maxChiasmata: 4 },
  {
    id: '2',
    cen: 0.3,
    loci: [
      { gene: 'B', pos: 0.11, mom: 'B', dad: 'b' },
      { gene: 'C', pos: 0.84, mom: 'C', dad: 'c' },
    ],
    expected: 0.7,
    maxChiasmata: 3,
  },
  { id: '3', cen: 0.22, loci: [{ gene: 'D', pos: 0.66, mom: 'D', dad: 'd' }], expected: 0.45, maxChiasmata: 2 },
];

export const PAIR_COUNT = LAB_PAIRS.length;

export interface LabState {
  /** chiasmata po párech */
  chiasmata: readonly (readonly Chiasma[])[];
  /** metafáze I: true = chromozom od mámy (stopy 0, 1) jde do buňky 0 */
  orientI: readonly boolean[];
  /** metafáze II: [buňka][pár] true = první chromatida dvojice jde do první dcery */
  orientII: readonly [readonly boolean[], readonly boolean[]];
}

/** Výchozí stav laboratoře – názorný: chiasmata mezi geny, různé orientace. */
export const INITIAL_LAB_STATE: LabState = {
  chiasmata: [
    [
      { pos: 0.16, a: 0, b: 3 },
      { pos: 0.6, a: 1, b: 2 },
    ],
    [{ pos: 0.52, a: 1, b: 2 }],
    [{ pos: 0.44, a: 1, b: 2 }],
  ],
  orientI: [true, false, true],
  orientII: [
    [true, false, true],
    [false, true, false],
  ],
};

export const MIN_CHIASMA_SPACING = 0.1;
export const CENTROMERE_GAP = 0.06;
export const LOCUS_GAP = 0.035;
export const END_GAP = 0.04;

export function labBivalents(state: LabState) {
  return LAB_PAIRS.map((p, i) => makeBivalent(solid('mom'), solid('dad'), p.cen, state.chiasmata[i] ?? []));
}

export function labTrace(state: LabState): MeiosisTrace {
  return traceMeiosis(labBivalents(state), state.orientI, state.orientII);
}

/** Alely na chromatidě: alela na lokusu = alela toho, od koho pochází úsek DNA v daném místě. */
export function allelesOn(c: Chromatid, pair: PairDef): string[] {
  return pair.loci.map((l) => (originAt(c, l.pos) === 'mom' ? l.mom : l.dad));
}

export function isRecombinant(c: Chromatid): boolean {
  return breakpoints(c).length > 0;
}

/** Klíč mozaiky DNA chromatidy (pro porovnání gamet). */
export function mosaicKey(c: Chromatid): string {
  return c.map((s) => `${s.origin}:${s.start.toFixed(4)}-${s.end.toFixed(4)}`).join('|');
}

export interface GameteInfo {
  index: number;
  /** alely po párech */
  alleles: string[][];
  /** původ úseku na každém lokusu po párech (pro barvu štítku) */
  origins: string[][];
  recombinant: boolean[];
  /** klíč celé mozaiky */
  key: string;
  /** klíč jen podle alel */
  alleleKey: string;
}

export function gameteInfos(trace: MeiosisTrace): GameteInfo[] {
  return trace.gameteChromatids.map((chroms, g) => {
    const alleles = chroms.map((c, i) => allelesOn(c, LAB_PAIRS[i]));
    const origins = chroms.map((c, i) => LAB_PAIRS[i].loci.map((l) => originAt(c, l.pos)));
    return {
      index: g,
      alleles,
      origins,
      recombinant: chroms.map(isRecombinant),
      key: chroms.map(mosaicKey).join('#'),
      alleleKey: alleles.map((a) => a.join('')).join(' '),
    };
  });
}

// ───────────────────────── Úpravy chiasmat ─────────────────────────

export type StrandChoice = 'auto' | '1-2' | '0-3' | '1-3' | '0-2';

/** Pořadí nesesterských dvojic při „střídání“: vnitřní, vnější, pak křížem. */
const ALTERNATE: readonly [0 | 1, 2 | 3][] = [
  [1, 2],
  [0, 3],
  [1, 3],
  [0, 2],
];

export function strandsFor(choice: StrandChoice, existing: number): { a: 0 | 1; b: 2 | 3 } {
  if (choice === 'auto') {
    const [a, b] = ALTERNATE[existing % ALTERNATE.length];
    return { a, b };
  }
  const [a, b] = choice.split('-').map(Number) as [0 | 1, 2 | 3];
  return { a, b };
}

export type PlaceResult =
  | { ok: true; pos: number }
  | { ok: false; reason: 'centromere' | 'end' | 'full' | 'crowded' };

/** Lze na pozici přidat chiasma? Případně ji mírně posune od lokusu. */
export function placeChiasma(pairIndex: number, existing: readonly Chiasma[], rawPos: number): PlaceResult {
  const p = LAB_PAIRS[pairIndex];
  if (existing.length >= p.maxChiasmata) return { ok: false, reason: 'full' };
  let pos = rawPos;
  if (pos < END_GAP || pos > 1 - END_GAP) return { ok: false, reason: 'end' };
  if (Math.abs(pos - p.cen) < CENTROMERE_GAP) return { ok: false, reason: 'centromere' };
  for (const l of p.loci) {
    if (Math.abs(pos - l.pos) < LOCUS_GAP) pos = pos < l.pos ? l.pos - LOCUS_GAP : l.pos + LOCUS_GAP;
  }
  if (pos < END_GAP || pos > 1 - END_GAP || Math.abs(pos - p.cen) < CENTROMERE_GAP) return { ok: false, reason: 'end' };
  if (existing.some((c) => Math.abs(c.pos - pos) < MIN_CHIASMA_SPACING)) return { ok: false, reason: 'crowded' };
  return { ok: true, pos };
}

/**
 * Volné místo pro další chiasma (ovládání klávesnicí): co nejdál od centromery, genů, konců
 * a jiných chiasmat, přednostně mezi centromerou a genem – tam výměna prohodí alely a je to vidět.
 */
export function suggestChiasmaPos(pairIndex: number, existing: readonly Chiasma[]): number | null {
  const p = LAB_PAIRS[pairIndex];
  const betweenCenAndGene = (x: number) => p.loci.some((l) => (x - p.cen) * (l.pos - x) > 0);
  let best: number | null = null;
  let bestScore = -Infinity;
  for (let k = 6; k <= 94; k++) {
    const r = placeChiasma(pairIndex, existing, k / 100);
    if (!r.ok) continue;
    const gap = Math.min(
      r.pos,
      1 - r.pos,
      Math.abs(r.pos - p.cen),
      ...p.loci.map((l) => Math.abs(l.pos - r.pos)),
      ...existing.map((c) => Math.abs(c.pos - r.pos)),
    );
    const score = gap + (betweenCenAndGene(r.pos) ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = r.pos;
    }
  }
  return best;
}

/** Index existujícího chiasmatu poblíž pozice (pro odebrání kliknutím). */
export function nearbyChiasma(existing: readonly Chiasma[], pos: number, tolerance = 0.05): number {
  let best = -1;
  let bestD = tolerance;
  existing.forEach((c, i) => {
    const d = Math.abs(c.pos - pos);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** Náhodná chiasmata pro jeden pár: aspoň jedno (povinný crossing-over), mimo centromeru a geny. */
export function randomPairChiasmata(rng: Rng, pairIndex: number): Chiasma[] {
  const p = LAB_PAIRS[pairIndex];
  // necháme místo, aby šlo ručně přidat ještě jedno chiasma
  const cap = Math.max(1, p.maxChiasmata - 1);
  const target = Math.max(1, Math.min(cap, rng.poisson(2 * p.expected)));
  const out: Chiasma[] = [];
  let attempts = 0;
  while (out.length < target && attempts < 300) {
    attempts++;
    const raw = END_GAP + rng.next() * (1 - 2 * END_GAP);
    const res = placeChiasma(pairIndex, out, raw);
    if (!res.ok) continue;
    out.push({ pos: res.pos, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 });
  }
  return out.sort((x, y) => x.pos - y.pos);
}

export function randomChiasmataAll(rng: Rng): Chiasma[][] {
  return LAB_PAIRS.map((_, i) => randomPairChiasmata(rng, i));
}

export function randomOrientations(rng: Rng): Pick<LabState, 'orientI' | 'orientII'> {
  return {
    orientI: LAB_PAIRS.map(() => rng.chance(0.5)),
    orientII: [LAB_PAIRS.map(() => rng.chance(0.5)), LAB_PAIRS.map(() => rng.chance(0.5))],
  };
}

export function randomLabState(seed: number): LabState {
  const rng = createRng(seed);
  return { chiasmata: randomChiasmataAll(rng), ...randomOrientations(rng) };
}
