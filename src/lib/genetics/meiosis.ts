/**
 * Model meiózy: chromatidy jako mozaiky úseků podle původu, crossing-over, nezávislá segregace
 * a vznik gamet. Pozice na chromozomu jsou podíly 0…1 od konce krátkého raménka (p) ke konci
 * dlouhého raménka (q).
 */
import type { Rng } from '../random';
import { AUTOSOMES, chromosome, expectedCrossovers } from './chromosomes';

/** Kdo daný úsek DNA předal – libovolný klíč, např. 'mom', 'dad', 'mgf', 'pgm'. */
export type Origin = string;

export interface Segment {
  start: number;
  end: number;
  origin: Origin;
}

/** Jedna chromatida = souvislá řada úseků pokrývající 0…1 */
export type Chromatid = readonly Segment[];

const EPS = 1e-9;

export function solid(origin: Origin): Chromatid {
  return [{ start: 0, end: 1, origin }];
}

/** Sloučí sousední úseky stejného původu a odstraní nulové. */
export function normalize(segments: readonly Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    if (s.end - s.start <= EPS) continue;
    const last = out[out.length - 1];
    if (last && last.origin === s.origin && Math.abs(last.end - s.start) <= EPS) {
      out[out.length - 1] = { start: last.start, end: s.end, origin: s.origin };
    } else {
      out.push({ start: s.start, end: s.end, origin: s.origin });
    }
  }
  return out;
}

/** Vyřízne úsek chromatidy mezi from a to. */
export function slice(c: Chromatid, from: number, to: number): Segment[] {
  const out: Segment[] = [];
  for (const s of c) {
    const a = Math.max(s.start, from);
    const b = Math.min(s.end, to);
    if (b - a > EPS) out.push({ start: a, end: b, origin: s.origin });
  }
  return out;
}

/** Původ DNA na dané pozici. */
export function originAt(c: Chromatid, pos: number): Origin {
  for (const s of c) {
    if (pos >= s.start && pos < s.end) return s.origin;
  }
  return c[c.length - 1].origin;
}

/** Podíl délky chromatidy podle původu, např. { mom: 0.62, dad: 0.38 }. */
export function originFractions(c: Chromatid): Record<Origin, number> {
  const out: Record<Origin, number> = {};
  for (const s of c) out[s.origin] = (out[s.origin] ?? 0) + (s.end - s.start);
  return out;
}

/** Vnitřní hranice mezi úseky různého původu (místa, kde proběhl crossing-over). */
export function breakpoints(c: Chromatid): number[] {
  return c.slice(1).map((s) => s.start);
}

/** Podíl délky, kde mají dvě chromatidy stejný původ. */
export function sameOriginFraction(a: Chromatid, b: Chromatid): number {
  const cuts = Array.from(new Set([0, 1, ...breakpoints(a), ...breakpoints(b)])).sort((x, y) => x - y);
  let same = 0;
  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2;
    if (originAt(a, mid) === originAt(b, mid)) same += cuts[i + 1] - cuts[i];
  }
  return same;
}

// ───────────────────────── Bivalent a crossing-over ─────────────────────────

/** Stopa v bivalentu: 0 a 1 = sesterské chromatidy homologu A, 2 a 3 = sesterské chromatidy homologu B. */
export type Track = 0 | 1 | 2 | 3;

/** Chiasma = místo crossing-overu mezi nesesterskými chromatidami (jedna z A, jedna z B). */
export interface Chiasma {
  pos: number;
  a: 0 | 1;
  b: 2 | 3;
}

export type Quad<T> = readonly [T, T, T, T];

/** Spárované homologní chromozomy po replikaci – 4 chromatidy. */
export interface Bivalent {
  centromere: number;
  /** stav před crossing-overem: [A, A, B, B] */
  original: Quad<Chromatid>;
  chiasmata: readonly Chiasma[];
  /** chromatidy po crossing-overu; index = chromatida, která nese centromeru dané stopy */
  chromatids: Quad<Chromatid>;
}

/**
 * Výsledné chromatidy po crossing-overech. Každá chromatida „drží“ svou centromeru (ta rozhoduje,
 * kam se při dělení rozejde) a od centromery směrem ven přechází v chiasmatech na partnerskou stopu.
 */
export function resolveChromatids(
  original: Quad<Chromatid>,
  chiasmata: readonly Chiasma[],
  centromere: number,
): Quad<Chromatid> {
  const qArm = chiasmata.filter((c) => c.pos > centromere).sort((x, y) => x.pos - y.pos);
  const pArm = chiasmata.filter((c) => c.pos < centromere).sort((x, y) => y.pos - x.pos);
  const resolve = (k: Track): Chromatid => {
    const qSegs: Segment[] = [];
    let track: Track = k;
    let from = centromere;
    for (const ch of qArm) {
      if (ch.a === track || ch.b === track) {
        qSegs.push(...slice(original[track], from, ch.pos));
        track = ch.a === track ? ch.b : ch.a;
        from = ch.pos;
      }
    }
    qSegs.push(...slice(original[track], from, 1));

    const pSegs: Segment[] = [];
    track = k;
    let to = centromere;
    for (const ch of pArm) {
      if (ch.a === track || ch.b === track) {
        pSegs.unshift(...slice(original[track], ch.pos, to));
        track = ch.a === track ? ch.b : ch.a;
        to = ch.pos;
      }
    }
    pSegs.unshift(...slice(original[track], 0, to));
    return normalize([...pSegs, ...qSegs]);
  };
  return [resolve(0), resolve(1), resolve(2), resolve(3)];
}

/** Zreplikovaný pár homologů (každý homolog = 2 stejné sesterské chromatidy), volitelně s chiasmaty. */
export function makeBivalent(
  homologA: Chromatid,
  homologB: Chromatid,
  centromere: number,
  chiasmata: readonly Chiasma[] = [],
): Bivalent {
  const original: Quad<Chromatid> = [homologA, homologA, homologB, homologB];
  const sorted = [...chiasmata].sort((x, y) => x.pos - y.pos);
  return { centromere, original, chiasmata: sorted, chromatids: resolveChromatids(original, sorted, centromere) };
}

export function withChiasmata(b: Bivalent, chiasmata: readonly Chiasma[]): Bivalent {
  const sorted = [...chiasmata].sort((x, y) => x.pos - y.pos);
  return { ...b, chiasmata: sorted, chromatids: resolveChromatids(b.original, sorted, b.centromere) };
}

export interface ChiasmaOptions {
  /** přesný počet chiasmat; jinak se losuje podle `expected` */
  count?: number;
  /** očekávaný počet crossing-overů na chromatidu v gametě (genetická délka v morganech) */
  expected?: number;
  /** aspoň jedno chiasma na každý pár (v lidské meióze téměř pravidlo) – výchozí true */
  obligate?: boolean;
  /** minimální vzdálenost mezi chiasmaty (zjednodušená „interference“) – výchozí 0,06 */
  minSpacing?: number;
  /** okolí centromery bez crossing-overu – výchozí 0,03 */
  centromereGap?: number;
}

/**
 * Náhodná chiasmata. Každé chiasma zasáhne 2 ze 4 chromatid, proto je jich na bivalentu
 * v průměru dvakrát víc než crossing-overů na jedné výsledné chromatidě.
 */
/**
 * Průměrný počet chiasmat na bivalent, aby gameta dostala v průměru `expected` crossing-overů.
 * Každé chiasma skončí ve vybrané chromatidě s pravděpodobností 1/2, takže bez povinného chiasmatu
 * stačí 2 × expected. Povinné chiasma (aspoň jedno) průměr zvedá: E[max(1, X)] = λ + e^(−λ)
 * pro X ~ Poisson(λ), proto λ dopočítáme Newtonovou metodou. Krátkým chromozomům, kterým
 * by vyšlo méně než jedno chiasma, zůstane právě jedno.
 */
function chiasmaRate(expected: number, obligate: boolean): number {
  const target = 2 * expected;
  if (!obligate) return target;
  if (target <= 1) return 0;
  let l = target;
  for (let i = 0; i < 30; i++) l -= (l + Math.exp(-l) - target) / (1 - Math.exp(-l));
  return Math.max(0, l);
}

export function randomChiasmata(rng: Rng, centromere: number, opts: ChiasmaOptions = {}): Chiasma[] {
  const { obligate = true, minSpacing = 0.06, centromereGap = 0.03 } = opts;
  let n = opts.count ?? (opts.expected !== undefined ? rng.poisson(chiasmaRate(opts.expected, obligate)) : 1);
  if (obligate) n = Math.max(1, n);
  const positions: number[] = [];
  let attempts = 0;
  while (positions.length < n && attempts < 400) {
    attempts++;
    const p = 0.02 + rng.next() * 0.96;
    if (Math.abs(p - centromere) < centromereGap) continue;
    if (positions.some((q) => Math.abs(q - p) < minSpacing)) continue;
    positions.push(p);
  }
  positions.sort((x, y) => x - y);
  return positions.map((pos) => ({ pos, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 }));
}

export function randomBivalent(
  rng: Rng,
  homologA: Chromatid,
  homologB: Chromatid,
  centromere: number,
  opts: ChiasmaOptions = {},
): Bivalent {
  return makeBivalent(homologA, homologB, centromere, randomChiasmata(rng, centromere, opts));
}

// ───────────────────────── Průběh meiózy ─────────────────────────

export interface PairSpec {
  /** popisek páru, např. '1' nebo '9' */
  id: string;
  homologA: Chromatid;
  homologB: Chromatid;
  centromere: number;
  /** ručně zadaná chiasmata; když chybí, losují se */
  chiasmata?: readonly Chiasma[];
  chiasmaOptions?: ChiasmaOptions;
}

export interface MeiosisTrace {
  bivalents: Bivalent[];
  /** Metafáze I: true = homolog A (stopy 0, 1) jde do buňky 0, homolog B do buňky 1 */
  orientationI: boolean[];
  /** Po meióze I: afterMeiosisI[buňka][pár] = dvojice stop (sesterské chromatidy) */
  afterMeiosisI: readonly [readonly (readonly [Track, Track])[], readonly (readonly [Track, Track])[]];
  /** Metafáze II: orientationII[buňka][pár] = true → první chromatida dvojice jde do první dcery */
  orientationII: readonly [readonly boolean[], readonly boolean[]];
  /** 4 gamety (buňka 0 → gamety 0 a 1, buňka 1 → gamety 2 a 3): gametes[g][pár] = stopa */
  gametes: readonly (readonly Track[])[];
  /** stejné jako `gametes`, ale rovnou chromatidy */
  gameteChromatids: readonly (readonly Chromatid[])[];
}

/** Deterministicky sestaví průběh meiózy z hotových bivalentů a orientací. */
export function traceMeiosis(
  bivalents: readonly Bivalent[],
  orientationI: readonly boolean[],
  orientationII: readonly [readonly boolean[], readonly boolean[]],
): MeiosisTrace {
  const cell0: (readonly [Track, Track])[] = [];
  const cell1: (readonly [Track, Track])[] = [];
  bivalents.forEach((_, i) => {
    const aToCell0 = orientationI[i] ?? true;
    cell0.push(aToCell0 ? [0, 1] : [2, 3]);
    cell1.push(aToCell0 ? [2, 3] : [0, 1]);
  });
  const gametes: Track[][] = [[], [], [], []];
  [cell0, cell1].forEach((cell, c) => {
    cell.forEach(([x, y], i) => {
      const firstToFirst = orientationII[c][i] ?? true;
      gametes[c * 2].push(firstToFirst ? x : y);
      gametes[c * 2 + 1].push(firstToFirst ? y : x);
    });
  });
  const gameteChromatids = gametes.map((g) => g.map((track, i) => bivalents[i].chromatids[track]));
  return {
    bivalents: [...bivalents],
    orientationI: [...orientationI],
    afterMeiosisI: [cell0, cell1],
    orientationII,
    gametes,
    gameteChromatids,
  };
}

/** Celá meióza s náhodnými chiasmaty (pokud nejsou zadaná) a náhodnou orientací v obou děleních. */
export function simulateMeiosis(rng: Rng, pairs: readonly PairSpec[]): MeiosisTrace {
  const bivalents = pairs.map((p) =>
    p.chiasmata
      ? makeBivalent(p.homologA, p.homologB, p.centromere, p.chiasmata)
      : randomBivalent(rng, p.homologA, p.homologB, p.centromere, p.chiasmaOptions),
  );
  const orientationI = pairs.map(() => rng.chance(0.5));
  const orientationII: [boolean[], boolean[]] = [pairs.map(() => rng.chance(0.5)), pairs.map(() => rng.chance(0.5))];
  return traceMeiosis(bivalents, orientationI, orientationII);
}

/** Počet různých kombinací jen z nezávislé segregace: 2^n (u člověka 2^23 = 8 388 608). */
export function assortmentCombinations(pairs: number): number {
  return 2 ** pairs;
}

// ───────────────────────── Celý genom: gamety, oplození, dítě ─────────────────────────

export type Sex = 'F' | 'M';

export interface Genome {
  sex: Sex;
  /** 22 párů autozomů: [od matky, od otce] */
  autosomes: readonly (readonly [Chromatid, Chromatid])[];
  /** chromozom X od matky */
  xFromMother: Chromatid;
  /** od otce: X (dcera) nebo Y (syn) */
  fromFather: { kind: 'X' | 'Y'; chromatid: Chromatid };
}

export interface Gamete {
  kind: 'egg' | 'sperm';
  /** 22 autozomů, každý jedna chromatida */
  autosomes: readonly Chromatid[];
  sex: { kind: 'X' | 'Y'; chromatid: Chromatid };
}

/** Výchozí člověk, jehož chromozomy od matky mají celé původ `maternal` a od otce `paternal`. */
export function founderGenome(sex: Sex, maternal: Origin, paternal: Origin): Genome {
  return {
    sex,
    autosomes: AUTOSOMES.map(() => [solid(maternal), solid(paternal)] as const),
    xFromMother: solid(maternal),
    fromFather: { kind: sex === 'M' ? 'Y' : 'X', chromatid: solid(paternal) },
  };
}

/**
 * Jedna gameta: každý pár autozomů projde crossing-overem (počet podle genetické mapy daného
 * pohlaví) a do gamety se náhodně dostane jedna ze čtyř chromatid. U žen se kříží i oba X;
 * u mužů jde X nebo Y celý (drobné koncové oblasti PAR zanedbáváme).
 */
export function makeGamete(rng: Rng, g: Genome, opts: { minSpacing?: number } = {}): Gamete {
  const kind = g.sex === 'F' ? 'egg' : 'sperm';
  const autosomes = AUTOSOMES.map((info, i) => {
    const [m, p] = g.autosomes[i];
    const biv = randomBivalent(rng, m, p, info.centromere, {
      expected: expectedCrossovers(info.id, g.sex),
      minSpacing: opts.minSpacing ?? 0.05,
    });
    return biv.chromatids[rng.int(0, 3)];
  });
  let sex: Gamete['sex'];
  if (g.sex === 'F') {
    const x = chromosome('X');
    const biv = randomBivalent(rng, g.xFromMother, g.fromFather.chromatid, x.centromere, {
      expected: expectedCrossovers('X', 'F'),
      minSpacing: opts.minSpacing ?? 0.05,
    });
    sex = { kind: 'X', chromatid: biv.chromatids[rng.int(0, 3)] };
  } else {
    sex = rng.chance(0.5) ? { kind: 'X', chromatid: g.xFromMother } : { kind: 'Y', chromatid: g.fromFather.chromatid };
  }
  return { kind, autosomes, sex };
}

/** Oplození: vajíčko + spermie = nový člověk. Pohlaví určuje spermie (X → dcera, Y → syn). */
export function fertilize(egg: Gamete, sperm: Gamete): Genome {
  return {
    sex: sperm.sex.kind === 'Y' ? 'M' : 'F',
    autosomes: egg.autosomes.map((m, i) => [m, sperm.autosomes[i]] as const),
    xFromMother: egg.sex.chromatid,
    fromFather: sperm.sex,
  };
}

/**
 * Podíl DNA podle původu (vážený délkou chromozomů v bp) přes obě sady autozomů.
 * Součet = 1. S `includeSex` započítá i pohlavní chromozomy.
 */
export function originShares(g: Genome, opts: { includeSex?: boolean } = {}): Record<Origin, number> {
  const totals: Record<Origin, number> = {};
  let sum = 0;
  const add = (c: Chromatid, mb: number) => {
    for (const s of c) {
      totals[s.origin] = (totals[s.origin] ?? 0) + (s.end - s.start) * mb;
    }
    sum += mb;
  };
  AUTOSOMES.forEach((info, i) => {
    add(g.autosomes[i][0], info.lengthMb);
    add(g.autosomes[i][1], info.lengthMb);
  });
  if (opts.includeSex) {
    add(g.xFromMother, chromosome('X').lengthMb);
    add(g.fromFather.chromatid, chromosome(g.fromFather.kind).lengthMb);
  }
  const out: Record<Origin, number> = {};
  for (const k of Object.keys(totals)) out[k] = totals[k] / sum;
  return out;
}

/**
 * Kolik autozomální DNA mají dva sourozenci (se stejnými rodiči) zděděno po stejných předcích:
 * průměr shody na mateřské a na otcovské sadě. Průměr přes mnoho sourozenců je 50 %.
 */
export function siblingSharedFraction(a: Genome, b: Genome): number {
  let same = 0;
  let total = 0;
  AUTOSOMES.forEach((info, i) => {
    same += sameOriginFraction(a.autosomes[i][0], b.autosomes[i][0]) * info.lengthMb;
    same += sameOriginFraction(a.autosomes[i][1], b.autosomes[i][1]) * info.lengthMb;
    total += 2 * info.lengthMb;
  });
  return same / total;
}

/**
 * Počet crossing-overů v gametě (hranic mezi úseky různého původu) na autozomech – tak se uvádí
 * i v literatuře (FACTS.crossoversFemale/Male). S `includeX` přičte crossing-overy na X vajíčka.
 */
export function countCrossovers(gamete: Gamete, opts: { includeX?: boolean } = {}): number {
  let n = gamete.autosomes.reduce((acc, c) => acc + breakpoints(c).length, 0);
  if (opts.includeX && gamete.kind === 'egg') n += breakpoints(gamete.sex.chromatid).length;
  return n;
}
