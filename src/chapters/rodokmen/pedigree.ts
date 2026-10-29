/**
 * Rodokmen jako data: lidé s genotypem, rodiny (pár + děti), simulace generací
 * a rozbor typických vzorců dědičnosti (pro průvodce i kvíz).
 */
import { createRng, type Rng } from '@/lib/random';
import { TRAITS, randomChild, sortGenotype, type Genotype, type Sex, type Status, type TraitDef } from '@/lib/genetics/inheritance';

export type PedMode = 'ar' | 'ad' | 'xr';
export const PED_MODES: readonly PedMode[] = ['ar', 'ad', 'xr'];

export const MODE_TRAIT: Readonly<Record<PedMode, TraitDef>> = {
  ar: TRAITS.cf,
  ad: TRAITS.hd,
  xr: TRAITS.hemophilia,
};

export const MODE_NAME: Readonly<Record<PedMode, string>> = {
  ar: 'autozomálně recesivní',
  ad: 'autozomálně dominantní',
  xr: 'recesivní vázaná na X',
};

/** Výchozí zakladatelé (I. generace) pro každý typ dědičnosti. */
export const DEFAULT_FOUNDERS: Readonly<Record<PedMode, { father: Genotype; mother: Genotype }>> = {
  ar: { father: ['N', 'c'], mother: ['N', 'c'] },
  ad: { father: ['H', 'h'], mother: ['h', 'h'] },
  xr: { father: ['H'], mother: ['H', 'h'] },
};

/** Podíl přenašečů mezi lidmi, kteří se do rodiny přiženili / přivdali. */
export const POPULATION_CARRIER: Readonly<Record<PedMode, number>> = { ar: 1 / 25, ad: 0, xr: 0 };

/** Nejvýš tolik dětí v dané generaci (index = generace od 0), ať se rodokmen vejde na obrazovku. */
export const GENERATION_CAPS: readonly number[] = [0, 4, 8, 11];

export type Role = 'founder' | 'child' | 'partner';

export interface Ind {
  id: string;
  sex: Sex;
  /** generace od 0 (I. generace) */
  gen: number;
  genotype: Genotype;
  status: Status;
  phenotypeLabel: string;
  role: Role;
  motherId?: string;
  fatherId?: string;
  /** alela z vajíčka (od matky) */
  fromMother?: string;
  /** alela ze spermie (od otce), u genů na X u synů 'Y' */
  fromFather?: string;
}

export interface Fam {
  id: string;
  fatherId: string;
  motherId: string;
  childIds: string[];
}

export interface Pedigree {
  mode: PedMode;
  trait: TraitDef;
  inds: Record<string, Ind>;
  fams: Fam[];
  rootId: string;
  generations: number;
}

export const isAffected = (p: Ind | undefined) => p?.status === 'affected';
export const isCarrier = (p: Ind | undefined) => p?.status === 'carrier';

function mixSeed(seed: number, k: number): number {
  let h = (seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** Genotyp člověka, který přichází z populace (partner zvenčí). */
export function populationGenotype(mode: PedMode, sex: Sex, rng: Rng, carrierP: number): Genotype {
  const carrier = rng.chance(carrierP);
  if (mode === 'ar') return carrier ? ['N', 'c'] : ['N', 'N'];
  if (mode === 'ad') return ['h', 'h'];
  if (sex === 'M') return ['H'];
  return carrier ? ['H', 'h'] : ['H', 'H'];
}

export interface SimOptions {
  mode: PedMode;
  father: Genotype;
  mother: Genotype;
  seed: number;
  /** 1–4 */
  generations: number;
  /** pravděpodobnost, že partner zvenčí je přenašeč (jen AR, u XR přenašečka) */
  carrierP?: number;
  /** počet dětí zakladatelů */
  firstKids?: readonly [number, number];
  /** počet dětí dalších párů */
  kids?: readonly [number, number];
  caps?: readonly number[];
}

/**
 * Simulace rodiny po generacích. Každá generace má vlastní náhodu odvozenou ze semínka, takže
 * přidání další generace nezmění ty předchozí a změna genotypu zakladatelů nezmění tvar rodiny.
 */
export function simulatePedigree(o: SimOptions): Pedigree {
  const trait = MODE_TRAIT[o.mode];
  const carrierP = o.carrierP ?? POPULATION_CARRIER[o.mode];
  const firstKids = o.firstKids ?? [2, 4];
  const kids = o.kids ?? [1, 4];
  const caps = o.caps ?? GENERATION_CAPS;
  const inds: Record<string, Ind> = {};
  const fams: Fam[] = [];
  const add = (p: Omit<Ind, 'status' | 'phenotypeLabel'>): Ind => {
    const ph = trait.phenotype(p.genotype, p.sex);
    const ind: Ind = { ...p, genotype: sortGenotype(trait, p.genotype), status: ph.status, phenotypeLabel: ph.labelCs };
    inds[p.id] = ind;
    return ind;
  };
  add({ id: 'f', sex: 'M', gen: 0, genotype: o.father, role: 'founder' });
  add({ id: 'm', sex: 'F', gen: 0, genotype: o.mother, role: 'founder' });

  let counter = 0;
  const nextId = () => `p${++counter}`;
  let lastGen: string[] = [];
  for (let g = 1; g < Math.min(4, o.generations); g++) {
    const rng = createRng(mixSeed(o.seed, g));
    const couples: { fatherId: string; motherId: string }[] = [];
    if (g === 1) couples.push({ fatherId: 'f', motherId: 'm' });
    else {
      for (const id of lastGen) {
        const p = inds[id];
        const sex: Sex = p.sex === 'M' ? 'F' : 'M';
        const q = add({ id: nextId(), sex, gen: p.gen, genotype: populationGenotype(o.mode, sex, rng, carrierP), role: 'partner' });
        couples.push(p.sex === 'M' ? { fatherId: p.id, motherId: q.id } : { fatherId: q.id, motherId: p.id });
      }
    }
    let remaining = caps[g] ?? Infinity;
    const next: string[] = [];
    couples.forEach((c, i) => {
      const [lo, hi] = g === 1 ? firstKids : kids;
      const want = rng.int(lo, hi);
      const after = couples.length - i - 1;
      const n = Math.max(1, Math.min(want, remaining - after));
      remaining -= n;
      const fam: Fam = { id: `fam-${c.fatherId}-${c.motherId}`, fatherId: c.fatherId, motherId: c.motherId, childIds: [] };
      for (let k = 0; k < n; k++) {
        const ch = randomChild(rng, trait, inds[c.motherId].genotype, inds[c.fatherId].genotype);
        const child = add({
          id: nextId(),
          sex: ch.sex,
          gen: g,
          genotype: ch.genotype,
          role: 'child',
          motherId: c.motherId,
          fatherId: c.fatherId,
          fromMother: ch.egg,
          fromFather: ch.sperm,
        });
        fam.childIds.push(child.id);
        next.push(child.id);
      }
      fams.push(fam);
    });
    lastGen = next;
  }
  return { mode: o.mode, trait, inds, fams, rootId: 'f', generations: Math.min(4, Math.max(1, o.generations)) };
}

// ───────────────────────── Ručně sestavené rodokmeny ─────────────────────────

/** [id, pohlaví, genotyp jako řetězec (např. 'Nc', 'Hh', u muže na X 'h'), matka, otec] */
export type CuratedRow = readonly [string, Sex, string, string | null, string | null];

/** Sestaví rodokmen z tabulky lidí; kdo nemá rodiče a není kořen, je partner zvenčí. */
export function buildPedigree(mode: PedMode, rows: readonly CuratedRow[], rootId: string): Pedigree {
  const trait = MODE_TRAIT[mode];
  const inds: Record<string, Ind> = {};
  const famMap = new Map<string, Fam>();
  const fams: Fam[] = [];
  for (const [id, sex, gtext, motherId, fatherId] of rows) {
    const genotype = sortGenotype(trait, [...gtext]);
    const ph = trait.phenotype(genotype, sex);
    inds[id] = {
      id,
      sex,
      gen: 0,
      genotype,
      status: ph.status,
      phenotypeLabel: ph.labelCs,
      role: motherId || fatherId ? 'child' : id === rootId ? 'founder' : 'partner',
      motherId: motherId ?? undefined,
      fatherId: fatherId ?? undefined,
    };
    if (motherId && fatherId) {
      const key = `fam-${fatherId}-${motherId}`;
      let fam = famMap.get(key);
      if (!fam) {
        fam = { id: key, fatherId, motherId, childIds: [] };
        famMap.set(key, fam);
        fams.push(fam);
      }
      fam.childIds.push(id);
    }
  }
  // partner kořene je také zakladatel
  for (const f of fams) {
    if (f.fatherId === rootId) inds[f.motherId].role = 'founder';
    if (f.motherId === rootId) inds[f.fatherId].role = 'founder';
  }
  // generace a od koho která alela
  const genOf = (id: string): number => {
    const p = inds[id];
    if (p.motherId) return genOf(p.motherId) + 1;
    const spouseFam = fams.find((f) => f.fatherId === id || f.motherId === id);
    if (!spouseFam || p.role === 'founder') return 0;
    const spouse = spouseFam.fatherId === id ? spouseFam.motherId : spouseFam.fatherId;
    return inds[spouse].motherId || inds[spouse].role === 'founder' ? genOf(spouse) : 0;
  };
  for (const p of Object.values(inds)) p.gen = genOf(p.id);
  for (const p of Object.values(inds)) {
    if (!p.motherId || !p.fatherId) continue;
    const mom = inds[p.motherId].genotype;
    const dad = inds[p.fatherId].genotype;
    if (trait.mode === 'x-linked') {
      if (p.sex === 'M') {
        p.fromMother = p.genotype[0];
        p.fromFather = 'Y';
      } else {
        p.fromFather = dad[0];
        const rest = [...p.genotype];
        rest.splice(rest.indexOf(dad[0]), 1);
        p.fromMother = rest[0];
      }
    } else {
      const [a, b] = p.genotype;
      if (mom.includes(a) && dad.includes(b)) {
        p.fromMother = a;
        p.fromFather = b;
      } else {
        p.fromMother = b;
        p.fromFather = a;
      }
    }
  }
  const generations = Math.max(...Object.values(inds).map((p) => p.gen)) + 1;
  return { mode, trait, inds, fams, rootId, generations };
}

// ───────────────────────── Rozbor vzorců ─────────────────────────

export function childrenOf(ped: Pedigree, id: string): Ind[] {
  return ped.fams.filter((f) => f.fatherId === id || f.motherId === id).flatMap((f) => f.childIds.map((c) => ped.inds[c]));
}

export function affectedCount(ped: Pedigree): { M: number; F: number } {
  const out = { M: 0, F: 0 };
  for (const p of Object.values(ped.inds)) if (isAffected(p)) out[p.sex]++;
  return out;
}

export interface Trio {
  child: string;
  mother: string;
  father: string;
}

const trios = (ped: Pedigree): Trio[] =>
  Object.values(ped.inds)
    .filter((p) => p.motherId && p.fatherId)
    .map((p) => ({ child: p.id, mother: p.motherId!, father: p.fatherId! }));

/** Postižené dítě dvou nepostižených rodičů. */
export function affectedOfUnaffected(ped: Pedigree): Trio[] {
  return trios(ped).filter((t) => isAffected(ped.inds[t.child]) && !isAffected(ped.inds[t.mother]) && !isAffected(ped.inds[t.father]));
}

/** Postižená dcera nepostiženého otce (vylučuje recesivní dědičnost vázanou na X). */
export function affectedDaughterUnaffectedFather(ped: Pedigree): Trio[] {
  return trios(ped).filter((t) => ped.inds[t.child].sex === 'F' && isAffected(ped.inds[t.child]) && !isAffected(ped.inds[t.father]));
}

/** Postižený otec a postižený syn. */
export function fatherToSon(ped: Pedigree): Trio[] {
  return trios(ped).filter((t) => ped.inds[t.child].sex === 'M' && isAffected(ped.inds[t.child]) && isAffected(ped.inds[t.father]));
}

/**
 * Postižené dítě, které má jednoho rodiče postiženého a druhého zdravého „zvenčí“ (zakladatel
 * nebo přiženěný/přivdaný partner). U recesivní nemoci by ten zdravý musel být přenašeč.
 */
export function outsiderTransmissions(ped: Pedigree): (Trio & { affectedParent: string; outsider: string })[] {
  const out: (Trio & { affectedParent: string; outsider: string })[] = [];
  for (const t of trios(ped)) {
    const c = ped.inds[t.child];
    const m = ped.inds[t.mother];
    const f = ped.inds[t.father];
    if (!isAffected(c)) continue;
    if (isAffected(m) && !isAffected(f) && f.role !== 'child') out.push({ ...t, affectedParent: m.id, outsider: f.id });
    else if (isAffected(f) && !isAffected(m) && m.role !== 'child') out.push({ ...t, affectedParent: f.id, outsider: m.id });
  }
  return out;
}

/** „Šachový koník“: postižený děda → zdravá dcera → postižený vnuk. */
export function knightsMoves(ped: Pedigree): { grandfather: string; mother: string; son: string }[] {
  const out: { grandfather: string; mother: string; son: string }[] = [];
  for (const t of trios(ped)) {
    const son = ped.inds[t.child];
    const mom = ped.inds[t.mother];
    if (son.sex !== 'M' || !isAffected(son) || isAffected(mom) || !mom.fatherId) continue;
    if (isAffected(ped.inds[mom.fatherId])) out.push({ grandfather: mom.fatherId, mother: mom.id, son: son.id });
  }
  return out;
}

/** Postižené děti, jejichž zdravý otec přišel zvenčí – každá jiná rodina zvlášť. */
export function affectedSonsOfOutsiderFathers(ped: Pedigree): Trio[] {
  const seen = new Set<string>();
  const out: Trio[] = [];
  for (const t of trios(ped)) {
    const c = ped.inds[t.child];
    const f = ped.inds[t.father];
    if (c.sex !== 'M' || !isAffected(c) || isAffected(f) || f.role === 'child') continue;
    const key = `${t.father}-${t.mother}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/** Postižený člověk bez postiženého rodiče, ale s postiženým předkem o 2+ generace výš. */
export function skippedGenerations(ped: Pedigree): { ancestor: string; chain: string[] }[] {
  const out: { ancestor: string; chain: string[] }[] = [];
  for (const p of Object.values(ped.inds)) {
    if (!isAffected(p) || !p.motherId || !p.fatherId) continue;
    if (isAffected(ped.inds[p.motherId]) || isAffected(ped.inds[p.fatherId])) continue;
    // hledání nejbližšího postiženého předka přes pokrevní linii
    const queue: string[][] = [[p.id]];
    let found: string[] | null = null;
    while (queue.length && !found) {
      const path = queue.shift()!;
      const cur = ped.inds[path[path.length - 1]];
      for (const par of [cur.motherId, cur.fatherId]) {
        if (!par) continue;
        const next = [...path, par];
        if (isAffected(ped.inds[par])) {
          found = next;
          break;
        }
        queue.push(next);
      }
    }
    if (found && found.length >= 3) out.push({ ancestor: found[found.length - 1], chain: found.reverse() });
  }
  return out;
}

/** Rodiny s právě jedním postiženým rodičem: kolik dětí je postižených. */
export function oneAffectedParentFamilies(ped: Pedigree): { fam: Fam; affected: number; total: number }[] {
  return ped.fams
    .filter((f) => isAffected(ped.inds[f.fatherId]) !== isAffected(ped.inds[f.motherId]) && f.childIds.length > 0)
    .map((f) => ({ fam: f, affected: f.childIds.filter((c) => isAffected(ped.inds[c])).length, total: f.childIds.length }));
}

/** Rodiny, kde jsou oba rodiče zdraví (u dominantní nemoci mají jen zdravé děti). */
export function unaffectedParentFamilies(ped: Pedigree): Fam[] {
  return ped.fams.filter((f) => !isAffected(ped.inds[f.fatherId]) && !isAffected(ped.inds[f.motherId]) && f.childIds.length > 0);
}

/** Rodiny s postiženým otcem (u dědičnosti vázané na X: synové zdraví, dcery přenašečky). */
export function affectedFatherFamilies(ped: Pedigree): Fam[] {
  return ped.fams.filter((f) => isAffected(ped.inds[f.fatherId]) && f.childIds.length > 0);
}

// ───────────────────────── Kvíz ─────────────────────────

export type EvidenceKind =
  | 'aff-of-unaff' // vylučuje AD
  | 'daughter-unaff-father' // vylučuje XR
  | 'outsider' // AR nepravděpodobná
  | 'father-son' // XR nepravděpodobná
  | 'knight' // AR nepravděpodobná (u XR)
  | 'outsider-fathers'; // AR nepravděpodobná (u XR)

export interface Evidence {
  kind: EvidenceKind;
  /** lidé, kterých se důkaz týká (pro zvýraznění) */
  ids: string[];
  /** konkrétní trojice / řetězce pro text */
  groups: string[][];
}

/**
 * Je rodokmen rozhodnutelný? Vrátí důkazy, které vylučují (nebo činí velmi nepravděpodobnými)
 * oba zbývající typy dědičnosti; jinak null. Předpoklady: plná penetrance, žádné nové mutace,
 * nemoc je vzácná, takže lidé, kteří se do rodiny přiženili, ji obvykle nenesou.
 */
export function quizEvidence(ped: Pedigree, mode: PedMode): Evidence[] | null {
  const aff = affectedCount(ped);
  const total = aff.M + aff.F;
  const ev: Evidence[] = [];
  const fromTrios = (kind: EvidenceKind, list: Trio[], max = 2): Evidence => {
    const sel = list.slice(0, max);
    return { kind, ids: [...new Set(sel.flatMap((t) => [t.child, t.mother, t.father]))], groups: sel.map((t) => [t.child, t.mother, t.father]) };
  };
  if (mode === 'ar') {
    if (total < 2) return null;
    const a = affectedOfUnaffected(ped);
    const d = affectedDaughterUnaffectedFather(ped).filter((t) => !isAffected(ped.inds[t.mother]));
    if (!a.length || !d.length) return null;
    ev.push(fromTrios('aff-of-unaff', a));
    ev.push(fromTrios('daughter-unaff-father', d, 1));
    return ev;
  }
  if (mode === 'ad') {
    if (total < 3) return null;
    if (affectedOfUnaffected(ped).length) return null;
    const out = outsiderTransmissions(ped);
    const famsWith = new Set(out.map((t) => `${t.father}-${t.mother}`));
    if (famsWith.size < 2) return null;
    // učebnicový obraz (a text vysvětlení): postižení v každé generaci
    const gens = new Set(Object.values(ped.inds).filter(isAffected).map((p) => p.gen));
    if (gens.size < Math.max(3, ped.generations)) return null;
    const fs = fatherToSon(ped);
    const dau = affectedDaughterUnaffectedFather(ped);
    if (!fs.length && !dau.length) return null;
    const firstPerFam: Trio[] = [];
    const seen = new Set<string>();
    for (const t of out) {
      const k = `${t.father}-${t.mother}`;
      if (!seen.has(k)) {
        seen.add(k);
        firstPerFam.push(t);
      }
    }
    ev.push(fromTrios('outsider', firstPerFam, 3));
    ev.push(fs.length ? fromTrios('father-son', fs, 1) : fromTrios('daughter-unaff-father', dau, 1));
    return ev;
  }
  // XR
  if (total < 3 || aff.F > 0) return null;
  const a = affectedOfUnaffected(ped);
  if (!a.length) return null;
  const k = knightsMoves(ped);
  const sons = affectedSonsOfOutsiderFathers(ped);
  if (!k.length && sons.length < 2) return null;
  ev.push(fromTrios('aff-of-unaff', a, 1));
  if (k.length) {
    const sel = k.slice(0, 2);
    ev.push({ kind: 'knight', ids: [...new Set(sel.flatMap((x) => [x.grandfather, x.mother, x.son]))], groups: sel.map((x) => [x.grandfather, x.mother, x.son]) });
  } else {
    ev.push(fromTrios('outsider-fathers', sons, 2));
  }
  return ev;
}

export interface QuizCase {
  ped: Pedigree;
  mode: PedMode;
  evidence: Evidence[];
  seed: number;
}

/**
 * Semínko prvního kvízu: typická recesivní rodina (nemoc se po zdravé generaci znovu objeví)
 * a přenašečem je nejvýš jeden partner zvenčí – v souladu s popiskem „asi 1 z 25“.
 */
export const QUIZ_START_SEED = 9;

/** Menší rodokmen pro úzký displej: 3 generace, nejvýš 3 děti a 6 vnoučat, ať se vejde celý najednou. */
export const COMPACT_QUIZ_CAPS: readonly number[] = [0, 3, 6];

/** Náhodný rozhodnutelný rodokmen ve skrytém režimu. */
export function makeQuizCase(seed: number, forceMode?: PedMode, opts: { compact?: boolean } = {}): QuizCase {
  const rng = createRng(seed);
  const mode = forceMode ?? rng.pick(PED_MODES);
  for (let attempt = 0; attempt < 600; attempt++) {
    const s = rng.int(1, 2 ** 31 - 1);
    const four = rng.chance(0.55);
    const generations = four && !opts.compact ? 4 : 3;
    let father: Genotype;
    let mother: Genotype;
    let carrierP = 0;
    if (mode === 'ar') {
      // stejná četnost přenašečů jako v simulátoru (u CF zhruba 1 z 25) – partneři zvenčí tak
      // opravdu „obvykle nenesou“ alelu, jak tvrdí předpoklady kvízu
      carrierP = POPULATION_CARRIER.ar;
      if (rng.chance(0.7)) {
        father = ['N', 'c'];
        mother = ['N', 'c'];
      } else {
        father = ['N', 'c'];
        mother = ['c', 'c'];
      }
    } else if (mode === 'ad') {
      if (rng.chance(0.5)) {
        father = ['H', 'h'];
        mother = ['h', 'h'];
      } else {
        father = ['h', 'h'];
        mother = ['H', 'h'];
      }
    } else if (rng.chance(0.5)) {
      father = ['H'];
      mother = ['H', 'h'];
    } else {
      father = ['h'];
      mother = ['H', 'H'];
    }
    const ped = simulatePedigree({
      mode,
      father,
      mother,
      seed: s,
      generations,
      carrierP,
      firstKids: [3, 4],
      kids: [1, 4],
      caps: opts.compact ? COMPACT_QUIZ_CAPS : undefined,
    });
    const evidence = quizEvidence(ped, mode);
    if (evidence) return { ped, mode, evidence, seed };
  }
  // pojistka (prakticky nenastane): ručně sestavený příklad
  const ped = GUIDE_PEDIGREES[mode]();
  return { ped, mode, evidence: quizEvidence(ped, mode) ?? [], seed };
}

// ───────────────────────── Ukázkové rodokmeny pro průvodce ─────────────────────────

const AR_ROWS: CuratedRow[] = [
  ['f', 'M', 'NN', null, null],
  ['m', 'F', 'cc', null, null],
  ['a', 'M', 'Nc', 'm', 'f'],
  ['b', 'F', 'Nc', 'm', 'f'],
  ['c', 'M', 'Nc', 'm', 'f'],
  ['ap', 'F', 'Nc', null, null],
  ['bp', 'M', 'NN', null, null],
  ['cp', 'F', 'NN', null, null],
  ['a1', 'F', 'cc', 'ap', 'a'],
  ['a2', 'M', 'Nc', 'ap', 'a'],
  ['a3', 'M', 'NN', 'ap', 'a'],
  ['b1', 'F', 'Nc', 'b', 'bp'],
  ['b2', 'M', 'NN', 'b', 'bp'],
  ['c1', 'M', 'Nc', 'cp', 'c'],
  ['b1p', 'M', 'Nc', null, null],
  ['b1a', 'M', 'cc', 'b1', 'b1p'],
  ['b1b', 'F', 'NN', 'b1', 'b1p'],
  ['b1c', 'F', 'Nc', 'b1', 'b1p'],
];

const AD_ROWS: CuratedRow[] = [
  ['f', 'M', 'Hh', null, null],
  ['m', 'F', 'hh', null, null],
  ['a', 'F', 'Hh', 'm', 'f'],
  ['b', 'M', 'hh', 'm', 'f'],
  ['c', 'M', 'Hh', 'm', 'f'],
  ['ap', 'M', 'hh', null, null],
  ['bp', 'F', 'hh', null, null],
  ['cp', 'F', 'hh', null, null],
  ['a1', 'M', 'Hh', 'a', 'ap'],
  ['a2', 'F', 'hh', 'a', 'ap'],
  ['a3', 'F', 'Hh', 'a', 'ap'],
  ['b1', 'F', 'hh', 'bp', 'b'],
  ['b2', 'M', 'hh', 'bp', 'b'],
  ['c1', 'M', 'Hh', 'cp', 'c'],
  ['c2', 'F', 'hh', 'cp', 'c'],
  ['a1p', 'F', 'hh', null, null],
  ['c1p', 'F', 'hh', null, null],
  ['a1a', 'F', 'Hh', 'a1p', 'a1'],
  ['a1b', 'M', 'hh', 'a1p', 'a1'],
  ['c1a', 'M', 'Hh', 'c1p', 'c1'],
  ['c1b', 'F', 'hh', 'c1p', 'c1'],
];

const XR_ROWS: CuratedRow[] = [
  ['f', 'M', 'h', null, null],
  ['m', 'F', 'HH', null, null],
  ['a', 'F', 'Hh', 'm', 'f'],
  ['b', 'M', 'H', 'm', 'f'],
  ['c', 'F', 'Hh', 'm', 'f'],
  ['ap', 'M', 'H', null, null],
  ['bp', 'F', 'HH', null, null],
  ['cp', 'M', 'H', null, null],
  ['a1', 'M', 'h', 'a', 'ap'],
  ['a2', 'F', 'Hh', 'a', 'ap'],
  ['a3', 'M', 'H', 'a', 'ap'],
  ['b1', 'M', 'H', 'bp', 'b'],
  ['b2', 'F', 'HH', 'bp', 'b'],
  ['c1', 'M', 'H', 'c', 'cp'],
  ['c2', 'M', 'h', 'c', 'cp'],
  ['c3', 'F', 'HH', 'c', 'cp'],
  ['a1p', 'F', 'HH', null, null],
  ['a2p', 'M', 'H', null, null],
  ['a1a', 'F', 'Hh', 'a1p', 'a1'],
  ['a1b', 'M', 'H', 'a1p', 'a1'],
  ['a2a', 'M', 'h', 'a2', 'a2p'],
  ['a2b', 'F', 'HH', 'a2', 'a2p'],
];

export const GUIDE_PEDIGREES: Readonly<Record<PedMode, () => Pedigree>> = {
  ar: () => buildPedigree('ar', AR_ROWS, 'f'),
  ad: () => buildPedigree('ad', AD_ROWS, 'f'),
  xr: () => buildPedigree('xr', XR_ROWS, 'f'),
};
