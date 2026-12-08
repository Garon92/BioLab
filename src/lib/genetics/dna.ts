/**
 * DNA, RNA a genetický kód.
 * Sekvence se zapisují od 5′ ke 3′ konci, velkými písmeny.
 */

export type DnaBase = 'A' | 'C' | 'G' | 'T';
export type RnaBase = 'A' | 'C' | 'G' | 'U';
export type AnyBase = DnaBase | 'U';

export const DNA_BASES: readonly DnaBase[] = ['A', 'C', 'G', 'T'];
export const RNA_BASES: readonly RnaBase[] = ['A', 'C', 'G', 'U'];

export interface BaseInfo {
  letter: AnyBase;
  nameCs: string;
  /** puriny (A, G) mají dva kruhy, pyrimidiny (C, T, U) jeden */
  kind: 'purin' | 'pyrimidin';
  /** partner v párování (v DNA; U se páruje s A v RNA) */
  pairsWith: AnyBase;
  /** počet vodíkových můstků v páru */
  hBonds: 2 | 3;
  /** CSS barva výplně, např. `var(--base-a)` */
  color: string;
  /** CSS barva textu na výplni */
  ink: string;
  /** CSS barva písmene báze jako barevného textu na běžné ploše (čitelnější odstín než výplň) */
  text: string;
}

export const BASES: Readonly<Record<AnyBase, BaseInfo>> = {
  A: { letter: 'A', nameCs: 'adenin', kind: 'purin', pairsWith: 'T', hBonds: 2, color: 'var(--base-a)', ink: 'var(--base-a-ink)', text: 'var(--base-a-text)' },
  T: { letter: 'T', nameCs: 'thymin', kind: 'pyrimidin', pairsWith: 'A', hBonds: 2, color: 'var(--base-t)', ink: 'var(--base-t-ink)', text: 'var(--base-t-text)' },
  G: { letter: 'G', nameCs: 'guanin', kind: 'purin', pairsWith: 'C', hBonds: 3, color: 'var(--base-g)', ink: 'var(--base-g-ink)', text: 'var(--base-g-text)' },
  C: { letter: 'C', nameCs: 'cytosin', kind: 'pyrimidin', pairsWith: 'G', hBonds: 3, color: 'var(--base-c)', ink: 'var(--base-c-ink)', text: 'var(--base-c-text)' },
  U: { letter: 'U', nameCs: 'uracil', kind: 'pyrimidin', pairsWith: 'A', hBonds: 2, color: 'var(--base-u)', ink: 'var(--base-u-ink)', text: 'var(--base-u-text)' },
};

/** CSS barva pro libovolné písmeno báze; neznámé znaky dostanou neutrální barvu */
export function baseColor(letter: string): string {
  const info = BASES[letter as AnyBase];
  return info ? info.color : 'var(--origin-other)';
}

export function baseInk(letter: string): string {
  const info = BASES[letter as AnyBase];
  return info ? info.ink : 'var(--ink)';
}

/** Barva písmene báze, když je samo barevným textem (ne textem na barevné výplni) */
export function baseText(letter: string): string {
  const info = BASES[letter as AnyBase];
  return info ? info.text : 'var(--ink-2)';
}

const DNA_COMPLEMENT: Readonly<Record<string, string>> = { A: 'T', T: 'A', G: 'C', C: 'G' };

export function complementBase(base: DnaBase): DnaBase {
  return DNA_COMPLEMENT[base] as DnaBase;
}

/**
 * Komplementární vlákno zarovnané pod původním (báze po bázi): ATGC → TACG.
 * Druhé vlákno ale běží opačně (3′→5′); pro zápis 5′→3′ použij reverseComplement.
 */
export function complement(seq: string): string {
  let out = '';
  for (const ch of seq) out += DNA_COMPLEMENT[ch] ?? ch;
  return out;
}

/** Komplementární vlákno zapsané 5′→3′: ATGC → GCAT */
export function reverseComplement(seq: string): string {
  return complement(seq).split('').reverse().join('');
}

/** Vyčistí vstup od uživatele: velká písmena, U→T, jen A/C/G/T. */
export function cleanDna(input: string): string {
  return input.toUpperCase().replace(/U/g, 'T').replace(/[^ACGT]/g, '');
}

export function isDnaBase(ch: string): ch is DnaBase {
  return ch === 'A' || ch === 'C' || ch === 'G' || ch === 'T';
}

/**
 * Přepis (transkripce): mRNA má stejné pořadí jako kódující vlákno DNA, jen místo T je U.
 * (RNA polymeráza ji ve skutečnosti staví podle druhého, matricového vlákna.)
 */
export function dnaToRna(codingStrand: string): string {
  return codingStrand.replace(/T/g, 'U');
}

export function rnaToDna(rna: string): string {
  return rna.replace(/U/g, 'T');
}

/** mRNA z matricového (templátového) vlákna zapsaného 3′→5′ zarovnaně pod kódujícím vláknem */
export function mrnaFromTemplate(template3to5: string): string {
  return dnaToRna(complement(template3to5));
}

// ───────────────────────── Aminokyseliny a genetický kód ─────────────────────────

export type AaKind = 'nepolární' | 'polární' | 'kyselá' | 'zásaditá' | 'stop';

export interface AminoAcid {
  code1: string;
  code3: string;
  nameCs: string;
  kind: AaKind;
  /** CSS barva podle vlastnosti postranního řetězce */
  color: string;
}

export const AA_KIND_LABEL: Readonly<Record<AaKind, string>> = {
  'nepolární': 'nepolární (hydrofobní)',
  'polární': 'polární (bez náboje)',
  'kyselá': 'kyselá (záporný náboj)',
  'zásaditá': 'zásaditá (kladný náboj)',
  stop: 'stop kodon',
};

const AA_KIND_COLOR: Readonly<Record<AaKind, string>> = {
  'nepolární': 'var(--aa-nonpolar)',
  'polární': 'var(--aa-polar)',
  'kyselá': 'var(--aa-acidic)',
  'zásaditá': 'var(--aa-basic)',
  stop: 'var(--aa-stop)',
};

function aa(code1: string, code3: string, nameCs: string, kind: AaKind): AminoAcid {
  return { code1, code3, nameCs, kind, color: AA_KIND_COLOR[kind] };
}

export const AMINO_ACIDS: Readonly<Record<string, AminoAcid>> = {
  A: aa('A', 'Ala', 'alanin', 'nepolární'),
  R: aa('R', 'Arg', 'arginin', 'zásaditá'),
  N: aa('N', 'Asn', 'asparagin', 'polární'),
  D: aa('D', 'Asp', 'kyselina asparagová', 'kyselá'),
  C: aa('C', 'Cys', 'cystein', 'polární'),
  E: aa('E', 'Glu', 'kyselina glutamová', 'kyselá'),
  Q: aa('Q', 'Gln', 'glutamin', 'polární'),
  G: aa('G', 'Gly', 'glycin', 'nepolární'),
  H: aa('H', 'His', 'histidin', 'zásaditá'),
  I: aa('I', 'Ile', 'isoleucin', 'nepolární'),
  L: aa('L', 'Leu', 'leucin', 'nepolární'),
  K: aa('K', 'Lys', 'lysin', 'zásaditá'),
  M: aa('M', 'Met', 'methionin', 'nepolární'),
  F: aa('F', 'Phe', 'fenylalanin', 'nepolární'),
  P: aa('P', 'Pro', 'prolin', 'nepolární'),
  S: aa('S', 'Ser', 'serin', 'polární'),
  T: aa('T', 'Thr', 'threonin', 'polární'),
  W: aa('W', 'Trp', 'tryptofan', 'nepolární'),
  Y: aa('Y', 'Tyr', 'tyrosin', 'polární'),
  V: aa('V', 'Val', 'valin', 'nepolární'),
  '*': aa('*', 'Stop', 'STOP – konec bílkoviny', 'stop'),
};

/** Standardní genetický kód: RNA kodon → jednopísmenná zkratka aminokyseliny ('*' = stop). */
export const GENETIC_CODE: Readonly<Record<string, string>> = (() => {
  const table: Record<string, string> = {};
  const order = 'UCAG';
  // Klasické uspořádání tabulky: první × druhá × třetí báze
  const rows = [
    'FFLLSSSSYY**CC*W', // U _ _
    'LLLLPPPPHHQQRRRR', // C _ _
    'IIIMTTTTNNKKSSRR', // A _ _
    'VVVVAAAADDEEGGGG', // G _ _
  ];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 4; k++) {
        const codon = order[i] + order[j] + order[k];
        table[codon] = rows[i][j * 4 + k];
      }
    }
  }
  return table;
})();

export const START_CODON = 'AUG';
export const STOP_CODONS: readonly string[] = ['UAA', 'UAG', 'UGA'];

/** Přeloží kodon (DNA i RNA zápis) na aminokyselinu; neplatný kodon → null. */
export function codonToAa(codon: string): AminoAcid | null {
  const rna = codon.toUpperCase().replace(/T/g, 'U');
  const code = GENETIC_CODE[rna];
  return code ? AMINO_ACIDS[code] : null;
}

/** Všechny kodony pro danou aminokyselinu (RNA zápis). */
export function codonsFor(code1: string): string[] {
  return Object.keys(GENETIC_CODE).filter((c) => GENETIC_CODE[c] === code1);
}

export interface CodonRead {
  /** pořadí kodonu od 0 */
  index: number;
  /** pozice první báze kodonu v sekvenci (od 0) */
  start: number;
  /** kodon v RNA zápisu */
  codon: string;
  aa: AminoAcid;
}

export interface Translation {
  codons: CodonRead[];
  /** bílkovina jednopísmennými zkratkami, bez stop kodonu */
  protein: string;
  /** index stop kodonu v `codons`, nebo null, když sekvence skončila bez stopu */
  stopIndex: number | null;
  /** zbylé báze na konci, které netvoří celý kodon */
  remainder: string;
}

/**
 * Překlad (translace) sekvence – DNA kódujícího vlákna nebo mRNA – od zadaného rámce.
 * Standardně končí prvním stop kodonem (ten je zahrnut v `codons`).
 */
export function translate(seq: string, opts: { frame?: 0 | 1 | 2; untilStop?: boolean } = {}): Translation {
  const { frame = 0, untilStop = true } = opts;
  const rna = seq.toUpperCase().replace(/T/g, 'U');
  const codons: CodonRead[] = [];
  let protein = '';
  let stopIndex: number | null = null;
  let pos = frame;
  while (pos + 3 <= rna.length) {
    const codon = rna.slice(pos, pos + 3);
    const amino = codonToAa(codon);
    if (!amino) break;
    codons.push({ index: codons.length, start: pos, codon, aa: amino });
    pos += 3;
    if (amino.code1 === '*') {
      if (stopIndex === null) stopIndex = codons.length - 1;
      if (untilStop) break;
      // bez zastavení na stopu se stop kodony v bílkovině značí hvězdičkou
      protein += '*';
    } else {
      protein += amino.code1;
    }
  }
  return { codons, protein, stopIndex, remainder: rna.slice(pos) };
}

/** Bílkovina zapsaná trojpísmennými zkratkami: „Met-Val-His…“ */
export function proteinToCode3(protein: string): string {
  return protein
    .split('')
    .map((c) => AMINO_ACIDS[c]?.code3 ?? '?')
    .join('-');
}

// ───────────────────────── Rozbor mutace ─────────────────────────

export type MutationKind =
  | 'none'
  | 'silent'
  | 'missense'
  | 'nonsense'
  | 'frameshift'
  | 'inframe-indel'
  | 'start-loss'
  | 'stop-loss';

export const MUTATION_INFO: Readonly<Record<MutationKind, { labelCs: string; descriptionCs: string }>> = {
  none: {
    labelCs: 'Beze změny',
    descriptionCs: 'Sekvence je stejná jako původní.',
  },
  silent: {
    labelCs: 'Tichá (synonymní) mutace',
    descriptionCs:
      'Báze se změnila, ale nový kodon kóduje stejnou aminokyselinu. Bílkovina zůstává beze změny – genetický kód je „nadbytečný“, většina aminokyselin má více kodonů.',
  },
  missense: {
    labelCs: 'Záměnová (missense) mutace',
    descriptionCs:
      'Jedna aminokyselina se vymění za jinou. Dopad může být nulový i zásadní – záleží na tom, kde v bílkovině ke změně dojde a jak moc se nová aminokyselina liší.',
  },
  nonsense: {
    labelCs: 'Nesmyslná (nonsense) mutace',
    descriptionCs:
      'Vznikl předčasný STOP kodon. Bílkovina je zkrácená a obvykle nefunkční; buňka navíc takovou mRNA často rovnou rozloží.',
  },
  frameshift: {
    labelCs: 'Posun čtecího rámce',
    descriptionCs:
      'Přibyl nebo ubyl počet bází, který není dělitelný třemi. Všechny další kodony se čtou posunutě, za místem mutace vzniká úplně jiná sekvence aminokyselin a obvykle brzy STOP.',
  },
  'inframe-indel': {
    labelCs: 'Inzerce či delece bez posunu rámce',
    descriptionCs:
      'Přibyly nebo ubyly celé kodony (násobek tří bází). Bílkovina získá nebo ztratí aminokyseliny, zbytek se čte správně. Takto vzniká i nejčastější mutace u cystické fibrózy (F508del).',
  },
  'start-loss': {
    labelCs: 'Ztráta start kodonu',
    descriptionCs: 'Zmizel start kodon AUG, ribozom nemá kde začít. Bílkovina se často vůbec nevytvoří.',
  },
  'stop-loss': {
    labelCs: 'Ztráta stop kodonu',
    descriptionCs: 'Stop kodon se změnil na aminokyselinu a bílkovina pokračuje dál, než má.',
  },
};

export interface MutationAnalysis {
  kind: MutationKind;
  labelCs: string;
  descriptionCs: string;
  refProtein: string;
  altProtein: string;
  /** pozice aminokyselin (od 1), které se liší – u stejně dlouhých úseků */
  changedPositions: number[];
  /** první pozice aminokyseliny (od 1), kde se bílkoviny liší, nebo null */
  firstDifference: number | null;
  /** rozdíl délky sekvence v bázích (alt − ref) */
  lengthDelta: number;
  ref: Translation;
  alt: Translation;
}

/**
 * Porovná původní a změněnou kódující sekvenci (od start kodonu) a určí typ mutace.
 * Pozor: vložení před první bázi ATG (alt = X + ref) vyjde jako ztráta start kodonu, i když
 * ve skutečnosti jde o změnu v 5′ UTR a ATG zůstane – takovou úpravu proto volající nemá dovolit.
 */
export function analyzeMutation(refCds: string, altCds: string): MutationAnalysis {
  const refSeq = cleanDna(refCds);
  const altSeq = cleanDna(altCds);
  const ref = translate(refSeq);
  const alt = translate(altSeq);
  const lengthDelta = altSeq.length - refSeq.length;

  const changedPositions: number[] = [];
  const minLen = Math.min(ref.protein.length, alt.protein.length);
  for (let i = 0; i < minLen; i++) {
    if (ref.protein[i] !== alt.protein[i]) changedPositions.push(i + 1);
  }
  let firstDifference: number | null = changedPositions.length ? changedPositions[0] : null;
  if (firstDifference === null && ref.protein.length !== alt.protein.length) firstDifference = minLen + 1;

  let kind: MutationKind;
  if (refSeq === altSeq) {
    kind = 'none';
  } else if (refSeq.startsWith('ATG') && !altSeq.startsWith('ATG')) {
    kind = 'start-loss';
  } else if (lengthDelta % 3 !== 0) {
    kind = 'frameshift';
  } else if (lengthDelta !== 0) {
    const expectedStop = ref.stopIndex === null ? null : ref.stopIndex + lengthDelta / 3;
    kind =
      alt.stopIndex !== null && expectedStop !== null && alt.stopIndex < expectedStop ? 'nonsense' : 'inframe-indel';
  } else if (ref.protein === alt.protein && ref.stopIndex === alt.stopIndex) {
    kind = 'silent';
  } else if (ref.stopIndex !== null && (alt.stopIndex === null || alt.stopIndex > ref.stopIndex)) {
    kind = 'stop-loss';
  } else if (alt.stopIndex !== null && (ref.stopIndex === null || alt.stopIndex < ref.stopIndex)) {
    kind = 'nonsense';
  } else {
    kind = 'missense';
  }

  return {
    kind,
    ...MUTATION_INFO[kind],
    refProtein: ref.protein,
    altProtein: alt.protein,
    changedPositions,
    firstDifference,
    lengthDelta,
    ref,
    alt,
  };
}

/** Pomocné úpravy sekvence (pozice od 0). */
export function substitute(seq: string, index: number, base: DnaBase): string {
  return seq.slice(0, index) + base + seq.slice(index + 1);
}

export function insertAt(seq: string, index: number, bases: string): string {
  return seq.slice(0, index) + bases + seq.slice(index);
}

export function deleteRange(seq: string, index: number, count = 1): string {
  return seq.slice(0, index) + seq.slice(index + count);
}

/** Přechod (transice) = záměna purin↔purin nebo pyrimidin↔pyrimidin; jinak transverze. */
export function substitutionType(from: DnaBase, to: DnaBase): 'transice' | 'transverze' | 'žádná' {
  if (from === to) return 'žádná';
  return BASES[from].kind === BASES[to].kind ? 'transice' : 'transverze';
}
