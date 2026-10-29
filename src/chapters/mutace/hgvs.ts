/**
 * Zápis změny v kódující sekvenci podle zásad HGVS (zjednodušeně) a tradiční zápis aminokyselin.
 * Číslování c. začíná u A ve startovním ATG (c.1), číslování p. u úvodního methioninu (p.1).
 */
import { AMINO_ACIDS, type MutationAnalysis } from '@/lib/genetics/dna';

export interface SeqDiff {
  /** počet shodných bází na začátku */
  prefix: number;
  /** změněný úsek v původní sekvenci */
  refPart: string;
  /** změněný úsek v nové sekvenci */
  altPart: string;
}

/** Jediný souvislý rozdíl dvou sekvencí (nejdelší shodný začátek a konec). Shoda → null. */
export function diffSeq(ref: string, alt: string): SeqDiff | null {
  if (ref === alt) return null;
  const min = Math.min(ref.length, alt.length);
  let p = 0;
  while (p < min && ref[p] === alt[p]) p++;
  let sfx = 0;
  while (sfx < min - p && ref[ref.length - 1 - sfx] === alt[alt.length - 1 - sfx]) sfx++;
  return { prefix: p, refPart: ref.slice(p, ref.length - sfx), altPart: alt.slice(p, alt.length - sfx) };
}

/** Zápis změny v DNA (c.), nebo null, když je změn moc na čitelný zápis. */
export function describeDna(ref: string, alt: string): string | null {
  if (ref === alt) return null;
  if (ref.length === alt.length) {
    const pos: number[] = [];
    for (let i = 0; i < ref.length; i++) if (ref[i] !== alt[i]) pos.push(i);
    const one = (i: number) => `${i + 1}${ref[i]}>${alt[i]}`;
    if (pos.length === 1) return `c.${one(pos[0])}`;
    if (pos.length <= 3) return `c.[${pos.map(one).join(';')}]`;
    return null;
  }
  const d = diffSeq(ref, alt)!;
  const p = d.prefix;
  if (d.refPart.length > 12 || d.altPart.length > 12) return null;
  if (d.altPart === '') {
    const L = d.refPart.length;
    return L === 1 ? `c.${p + 1}del${d.refPart}` : `c.${p + 1}_${p + L}del${d.refPart}`;
  }
  if (d.refPart === '') {
    const L = d.altPart.length;
    if (p - L >= 0 && ref.slice(p - L, p) === d.altPart) {
      return L === 1 ? `c.${p}dup${d.altPart}` : `c.${p - L + 1}_${p}dup${d.altPart}`;
    }
    return `c.${p}_${p + 1}ins${d.altPart}`;
  }
  const L = d.refPart.length;
  return L === 1 ? `c.${p + 1}delins${d.altPart}` : `c.${p + 1}_${p + L}delins${d.altPart}`;
}

const code3 = (c: string | undefined) => (c === undefined ? '?' : c === '*' ? 'Ter' : (AMINO_ACIDS[c]?.code3 ?? '?'));

/** Zápis změny bílkoviny (p.) pro běžné typy mutací; jinak null. */
export function describeProtein(a: MutationAnalysis): string | null {
  const ref = a.refProtein;
  const alt = a.altProtein;
  switch (a.kind) {
    case 'silent': {
      return null;
    }
    case 'missense': {
      const ps = a.changedPositions;
      const one = (pos: number) => `${code3(ref[pos - 1])}${pos}${code3(alt[pos - 1])}`;
      if (ps.length === 1) return `p.${one(ps[0])}`;
      if (ps.length <= 3) return `p.[${ps.map(one).join(';')}]`;
      return null;
    }
    case 'nonsense': {
      if (a.lengthDelta !== 0) return null;
      const pos = alt.length + 1;
      return `p.${code3(ref[pos - 1])}${pos}Ter`;
    }
    case 'frameshift': {
      const pos = a.firstDifference;
      if (pos === null) return null;
      const stopPos = a.alt.stopIndex === null ? null : alt.length + 1;
      if (stopPos === pos) return `p.${code3(ref[pos - 1])}${pos}Ter`;
      return `p.${code3(ref[pos - 1])}${pos}${code3(alt[pos - 1])}fsTer${stopPos === null ? '?' : stopPos - pos + 1}`;
    }
    case 'start-loss':
      return 'p.Met1?';
    case 'stop-loss': {
      const pos = ref.length + 1;
      return `p.Ter${pos}${code3(alt[pos - 1])}extTer?`;
    }
    default:
      return null;
  }
}

/** Tichá záměna: p.His3= (pozice podle první odlišné báze). */
export function describeSilent(ref: string, alt: string, refProtein: string): string | null {
  if (ref.length !== alt.length) return null;
  let first = -1;
  for (let i = 0; i < ref.length; i++) {
    if (ref[i] !== alt[i]) {
      first = i;
      break;
    }
  }
  if (first < 0) return null;
  const pos = Math.floor(first / 3) + 1;
  return `p.${code3(refProtein[pos - 1])}${pos}=`;
}

/** Tradiční zápis bez úvodního methioninu, např. „Glu6Val“ (jen u jediné záměny aminokyseliny). */
export function traditionalName(a: MutationAnalysis): string | null {
  if (a.kind === 'missense' && a.changedPositions.length === 1) {
    const pos = a.changedPositions[0];
    if (pos < 2) return null;
    return `${code3(a.refProtein[pos - 1])}${pos - 1}${code3(a.altProtein[pos - 1])}`;
  }
  if (a.kind === 'nonsense' && a.lengthDelta === 0) {
    const pos = a.altProtein.length + 1;
    return `kodon ${pos - 1}: ${code3(a.refProtein[pos - 1])} → STOP`;
  }
  return null;
}
