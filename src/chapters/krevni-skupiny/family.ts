/**
 * Po kom mám krevní skupinu: ze skupin rodičů a dítěte spočítá, kterou alelu mohl kdo předat.
 * Dvě alely každého rodiče bereme jako nezávislý výběr z populace, dítě od něj dostane jednu z nich.
 */
import type { Abo, Rh } from './model';

export type AboAllele = '0' | 'A' | 'B';
export type RhAllele = 'D' | 'd';

export interface Locus<A extends string, P extends string> {
  alleles: readonly A[];
  /** jak je alela častá v Česku */
  freq: Readonly<Record<A, number>>;
  /** co je z dvojice alel poznat na krvinkách */
  shows: (a: A, b: A) => P;
}

/** Četnosti vycházejí ze skupin A 42 %, 0 32 %, B 18 % a AB 8 % (FACTS.bloodGroupsCz): r = √0, q = 1 − √(A + 0). */
export const ABO: Locus<AboAllele, Abo> = {
  alleles: ['A', 'B', '0'],
  freq: { A: 0.294, B: 0.14, '0': 0.566 },
  shows: (a, b) => (a === b || b === '0' ? a : a === '0' ? b : 'AB'),
};

/** Rh− je asi 15 % lidí (FACTS.rhNegativeCz), a to jen lidé se dvěma alelami d: √0,15 = 0,387. */
export const RH: Locus<RhAllele, Rh> = {
  alleles: ['D', 'd'],
  freq: { D: 0.613, d: 0.387 },
  shows: (a, b) => (a === 'D' || b === 'D' ? '+' : '−'),
};

export interface Origin<A extends string> {
  /** alela od mámy a od táty */
  mom: A;
  dad: A;
  /** druhá alela rodiče, kterou nepředal; null, když může být různá */
  momKept: A | null;
  dadKept: A | null;
  /** podíl mezi možnostmi, které na zadané skupiny sedí (dohromady 1) */
  share: number;
}

/** Druhé alely, které může mít rodič se známou skupinou, když předal `given`. */
const keptBy = <A extends string, P extends string>(locus: Locus<A, P>, parent: P | null, given: A) =>
  locus.alleles.filter((other) => parent === null || locus.shows(given, other) === parent);

/** S jakou vahou rodič s touto skupinou předá alelu `given` (0 = nemá ji). */
const passes = <A extends string, P extends string>(locus: Locus<A, P>, parent: P | null, given: A) =>
  locus.freq[given] * keptBy(locus, parent, given).reduce((sum, other) => sum + locus.freq[other], 0);

/** Všechny způsoby, jak mohlo dítě ke své skupině přijít, od nejpravděpodobnějšího. Prázdné = podle pravidel to nejde. */
export function origins<A extends string, P extends string>(locus: Locus<A, P>, mom: P | null, dad: P | null, child: P): Origin<A>[] {
  const only = (options: A[]) => (options.length === 1 ? options[0] : null);
  const found = locus.alleles.flatMap((m) =>
    locus.alleles
      .filter((d) => locus.shows(m, d) === child)
      .map((d) => ({
        mom: m,
        dad: d,
        momKept: only(keptBy(locus, mom, m)),
        dadKept: only(keptBy(locus, dad, d)),
        share: passes(locus, mom, m) * passes(locus, dad, d),
      }))
      .filter((o) => o.share > 0),
  );
  const total = found.reduce((sum, o) => sum + o.share, 0);
  return found.map((o) => ({ ...o, share: o.share / total })).sort((a, b) => b.share - a.share);
}

/** Jaké skupiny můžou mít moje děti s partnerem, jehož skupinu znám (nebo ne). Součet je 1. */
export function childOdds<A extends string, P extends string>(locus: Locus<A, P>, mine: readonly Origin<A>[], partner: P | null, kinds: readonly P[]): Record<P, number> {
  const odds = Object.fromEntries(kinds.map((k) => [k, 0])) as Record<P, number>;
  const partnerTotal = locus.alleles.reduce((sum, a) => sum + passes(locus, partner, a), 0);
  for (const o of mine)
    for (const given of [o.mom, o.dad])
      for (const other of locus.alleles) odds[locus.shows(given, other)] += (o.share / 2) * (passes(locus, partner, other) / partnerTotal);
  return odds;
}

/** Proč zadané skupiny AB0 podle pravidel nesedí. */
export function whyNotAbo(mom: Abo | null, dad: Abo | null, child: Abo): string {
  if (child === '0') return 'Skupinu 0 má jen ten, kdo dostal alelu 0 od obou rodičů. Rodič se skupinou AB žádnou alelu 0 nemá.';
  const has = (parent: Abo | null, allele: 'A' | 'B') => parent === null || parent === allele || parent === 'AB';
  const missing = (child === 'AB' ? (['A', 'B'] as const) : [child]).filter((a) => !has(mom, a) && !has(dad, a));
  if (missing.length) return `Se skupinou ${child} musíš mít od jednoho z rodičů alelu ${missing.join(' a od druhého ')}. Ani jeden z nich ji ale nemá.`;
  return 'Skupina AB vznikne, jen když jeden rodič předá alelu A a druhý alelu B. Rodič se skupinou 0 nemá ani jednu.';
}

export const WHY_NOT_RH = 'Kdo je Rh+, dostal alelu D aspoň od jednoho z rodičů. Dva Rh− rodiče ji nemají.';

const PARENT = { mom: 'Máma', dad: 'Táta' } as const;

/** Vyprávění k jedné možnosti. `hidden` = alela, která se vedle jiné neprojeví (0 nebo d). */
export function tell<A extends string, P extends string>(
  o: Origin<A>,
  { hidden, mom, dad, certain }: { hidden: A; mom: P | null; dad: P | null; certain: boolean },
): string {
  const start = certain ? 'Jinak to být nemůže: od' : 'Od';
  const from = o.mom === o.dad ? ` mámy i od táty máš alelu ${o.mom}.` : ` mámy máš alelu ${o.mom} a od táty alelu ${o.dad}.`;
  // rodič, u kterého skupina předanou alelu neprozradí
  const secret = (['mom', 'dad'] as const).filter((who) => o[who] === hidden && { mom, dad }[who] !== null && o[`${who}Kept`] !== hidden);
  const note =
    secret.length === 2
      ? ` Oba rodiče ji nesou skrytě, na jejich skupině se nepozná.`
      : secret.length === 1
        ? ` ${PARENT[secret[0]]} nese alelu ${hidden} skrytě, na skupině se nepozná.`
        : '';
  const mine = o.mom !== o.dad && (o.mom === hidden || o.dad === hidden) ? ` Ani na tobě alela ${hidden} není poznat, dětem ji ale předat můžeš.` : '';
  return start + from + note + mine;
}
