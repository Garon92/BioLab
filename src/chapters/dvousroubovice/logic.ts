/**
 * Čistá logika kapitoly Dvoušroubovice: párování bází (šířka + vodíkové můstky),
 * Chargaffova pravidla, kvíz a poškození vlákna. Bez Reactu, aby šla otestovat.
 */
import { BASES, DNA_BASES, complement, complementBase, isDnaBase, type DnaBase } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { createRng } from '@/lib/random';

/** Úsek genu HBB (β-globin) od start kodonu – horní vlákno 5′→3′. */
export const HELIX_BP = 30;
export const HELIX_SEQ = HBB_CDS.slice(0, HELIX_BP);
/** Spodní vlákno zarovnané pod horním (čte se 3′→5′). */
export const HELIX_PARTNER = complement(HELIX_SEQ);

/** Výchozí sekvence stavebnice (prvních 12 bází HBB). */
export const BUILDER_DEFAULT = HBB_CDS.slice(0, 12);
export const BUILDER_MAX = 24;

export function isPurine(b: DnaBase): boolean {
  return BASES[b].kind === 'purin';
}

// ───────────────────────── Vodíkové můstky na Watson–Crickově hraně ─────────────────────────

/** D = dárce vodíku (N–H), A = příjemce (O nebo N s volným párem), '-' = nic (C–H) */
export type SiteKind = 'D' | 'A' | '-';

export interface EdgeSite {
  kind: SiteKind;
  /** co v místě je: H (vodík na dusíku), O, N, nebo '' (nic) */
  atom: 'H' | 'O' | 'N' | '';
}

/**
 * Tři místa na hraně báze, která se dívá k partnerovi – od strany velkého žlábku (0)
 * po stranu malého žlábku (2). A: N6–H, N1, C2–H · T: O4, N3–H, O2 ·
 * G: O6, N1–H, N2–H · C: N4–H, N3, O2.
 */
export const WC_EDGE: Readonly<Record<DnaBase, readonly EdgeSite[]>> = {
  A: [
    { kind: 'D', atom: 'H' },
    { kind: 'A', atom: 'N' },
    { kind: '-', atom: '' },
  ],
  T: [
    { kind: 'A', atom: 'O' },
    { kind: 'D', atom: 'H' },
    { kind: 'A', atom: 'O' },
  ],
  G: [
    { kind: 'A', atom: 'O' },
    { kind: 'D', atom: 'H' },
    { kind: 'D', atom: 'H' },
  ],
  C: [
    { kind: 'D', atom: 'H' },
    { kind: 'A', atom: 'N' },
    { kind: 'A', atom: 'O' },
  ],
};

export type SiteResult = 'bond' | 'clash' | 'none';
export type PairVerdict = 'wc' | 'too-wide' | 'too-narrow' | 'bond-mismatch';

export interface PairEvaluation {
  verdict: PairVerdict;
  /** počet vodíkových můstků, které se dají vytvořit */
  bonds: number;
  /** počet míst, kde proti sobě stojí dva dárci nebo dva příjemci */
  clashes: number;
  /** výsledek pro každé ze tří míst; u špatné šířky vždy 'none' */
  sites: SiteResult[];
}

export function siteResult(a: SiteKind, b: SiteKind): SiteResult {
  if (a === '-' || b === '-') return 'none';
  return a !== b ? 'bond' : 'clash';
}

/** Posoudí dvojici bází proti sobě (levá na jednom vlákně, pravá na druhém). */
export function evaluatePair(left: DnaBase, right: DnaBase): PairEvaluation {
  const lp = isPurine(left);
  const rp = isPurine(right);
  if (lp && rp) return { verdict: 'too-wide', bonds: 0, clashes: 0, sites: ['none', 'none', 'none'] };
  if (!lp && !rp) return { verdict: 'too-narrow', bonds: 0, clashes: 0, sites: ['none', 'none', 'none'] };
  const sites = WC_EDGE[left].map((s, i) => siteResult(s.kind, WC_EDGE[right][i].kind));
  const bonds = sites.filter((s) => s === 'bond').length;
  const clashes = sites.filter((s) => s === 'clash').length;
  return { verdict: clashes === 0 && bonds >= 2 ? 'wc' : 'bond-mismatch', bonds, clashes, sites };
}

// ───────────────────────── Chargaff ─────────────────────────

export type BaseCounts = Record<DnaBase, number>;

export function countBases(seq: string): BaseCounts {
  const out: BaseCounts = { A: 0, C: 0, G: 0, T: 0 };
  for (const ch of seq) if (isDnaBase(ch)) out[ch]++;
  return out;
}

/** Počty bází v obou vláknech dohromady (horní + komplementární). Vždy A = T a G = C. */
export function duplexCounts(top: string): BaseCounts {
  const a = countBases(top);
  const b = countBases(complement(top));
  return { A: a.A + b.A, C: a.C + b.C, G: a.G + b.G, T: a.T + b.T };
}

// ───────────────────────── Kvíz a poškození ─────────────────────────

export interface Quiz {
  seed: number;
  /** horní vlákno 5′→3′ */
  top: string;
  /** indexy, kde ve spodním vlákně chybí báze (seřazené) */
  blanks: number[];
}

export function randomSequence(seed: number, length: number): string {
  const rng = createRng(seed);
  let s = '';
  for (let i = 0; i < length; i++) s += rng.pick(DNA_BASES);
  return s;
}

/** Vybere `count` různých indexů z 0…length−1 (seřazeně). */
export function pickPositions(seed: number, length: number, count: number): number[] {
  const rng = createRng(seed);
  const idx = Array.from({ length }, (_, i) => i);
  return rng
    .shuffle(idx)
    .slice(0, Math.min(count, length))
    .sort((a, b) => a - b);
}

export function makeQuiz(seed: number, length = 10, blanks = 4): Quiz {
  const top = randomSequence(seed, length);
  return { seed, top, blanks: pickPositions(seed ^ 0x9e3779b9, length, blanks) };
}

/** Je odpověď do mezery správná? (spodní báze musí být komplementární k horní) */
export function isCorrectAnswer(top: string, index: number, answer: DnaBase): boolean {
  const t = top[index];
  return isDnaBase(t) && complementBase(t) === answer;
}

/** Počet vodíkových můstků v páru s danou bází horního vlákna. */
export function hBondsFor(base: string): 2 | 3 {
  return base === 'G' || base === 'C' ? 3 : 2;
}
