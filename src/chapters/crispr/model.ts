/**
 * Úpravy genů a CRISPR – čistá logika na skutečném genu HBB se srpkovitou mutací (c.20A>T).
 * Cas9 s vodicí RNA najde 20 písmen dlouhou adresu vedle krátkého úseku PAM (NGG) a přestřihne obě vlákna.
 * Tady leží PAM na spodním vlákně (na horním je to CCT, pozice 15–17), vodicí RNA se páruje s horním
 * vláknem na pozicích 18–37 a střih je mezi pozicemi 20 a 21 – hned vedle mutace na pozici 19.
 */
import { HBB_CDS } from '@/lib/genetics/genes';
import { analyzeMutation, complement, type MutationAnalysis } from '@/lib/genetics/dna';
import type { Rng } from '@/lib/random';

/** pozice (od 0) báze c.20 – A u zdravé alely, T u srpkovité */
export const SICKLE_INDEX = 19;
/** kódující sekvence srpkovité alely HbS */
export const SICKLE_CDS = HBB_CDS.slice(0, SICKLE_INDEX) + 'T' + HBB_CDS.slice(SICKLE_INDEX + 1);
/** úsek horního vlákna, se kterým se páruje vodicí RNA (včetně obou krajů) */
export const TARGET: readonly [number, number] = [18, 37];
/** PAM: na horním vlákně CCT, na spodním (čteno 5′→3′) AGG */
export const PAM_TOP: readonly [number, number] = [15, 17];
/** střih mezi bázemi CUT − 1 a CUT */
export const CUT = 21;

/** Vodicí RNA zapsaná pod horním vláknem zleva doprava (3′→5′): doplněk horního vlákna, U místo T. */
export function guideUnderTop(seq: string): string {
  return [...seq.slice(TARGET[0], TARGET[1] + 1)].map((b) => complement(b)).join('').replace(/T/g, 'U');
}

/** PAM čtený na spodním vlákně 5′→3′ (pro kontrolu, že je to NGG) */
export function pamOnBottom(seq: string): string {
  const top = seq.slice(PAM_TOP[0], PAM_TOP[1] + 1);
  return [...top].reverse().map((b) => complement(b)).join('');
}

/** co se v místě střihu změnilo (pozice v původní sekvenci) */
export type Edit = { kind: 'ins'; at: number; base: string } | { kind: 'del'; from: number; len: number } | { kind: 'sub'; at: number; base: string };

export interface RepairResult {
  seq: string;
  analysis: MutationAnalysis;
  /** krátký popis změny v místě střihu */
  change: string;
  edit: Edit;
}

/**
 * Slepení konců (NHEJ): buňka konce rychle spojí, často s malou chybou – vloží nebo ztratí pár bází.
 * Většinou to posune čtecí rámec a gen se vyřadí.
 */
export function repairNhej(rng: Rng, seq: string = SICKLE_CDS): RepairResult {
  const r = rng.next();
  let out: string;
  let change: string;
  let edit: Edit;
  if (r < 0.45) {
    const ins = 'ACGT'[rng.int(0, 3)];
    out = seq.slice(0, CUT) + ins + seq.slice(CUT);
    change = `vložená 1 báze (${ins})`;
    edit = { kind: 'ins', at: CUT, base: ins };
  } else {
    const len = r < 0.8 ? rng.int(1, 4) : rng.int(5, 9);
    const from = Math.max(TARGET[0], CUT - rng.int(0, Math.min(len, 3)));
    out = seq.slice(0, from) + seq.slice(from + len);
    change = len === 1 ? 'chybí 1 báze' : len < 5 ? `chybí ${len} báze` : `chybí ${len} bází`;
    edit = { kind: 'del', from, len };
  }
  return { seq: out, analysis: analyzeMutation(HBB_CDS, out), change, edit };
}

/** Oprava podle předlohy (HDR): buňka použije dodanou DNA se správnou bází a mutaci přepíše. */
export function repairHdr(seq: string = SICKLE_CDS): RepairResult {
  const out = seq.slice(0, SICKLE_INDEX) + HBB_CDS[SICKLE_INDEX] + seq.slice(SICKLE_INDEX + 1);
  return {
    seq: out,
    analysis: analyzeMutation(HBB_CDS, out),
    change: 'T na pozici c.20 přepsané zpět na A',
    edit: { kind: 'sub', at: SICKLE_INDEX, base: HBB_CDS[SICKLE_INDEX] },
  };
}
