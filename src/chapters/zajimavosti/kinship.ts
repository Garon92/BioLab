/**
 * Příbuznost: rodina se zakladateli, jejichž chromozomy nesou jedinečné „štítky“. Každé dítě
 * vzniká ze skutečně simulovaných gamet (crossing-over podle genetické mapy), takže sdílená DNA
 * mezi dvěma lidmi = podíl autozomů, které oba zdědili po stejném předkovi (IBD).
 */
import type { Rng } from '@/lib/random';
import { AUTOSOMES, expectedCrossovers } from '@/lib/genetics/chromosomes';
import { breakpoints, normalize, originAt, slice, solid, type Chromatid, type Segment } from '@/lib/genetics/meiosis';

export type RelSex = 'F' | 'M' | 'U';

export interface RelPerson {
  id: string;
  sex: RelSex;
  /** krátký popisek pod symbolem */
  label: string | readonly string[];
  /** název vztahu pro kartu */
  title: string;
  motherId?: string;
  fatherId?: string;
}

/** Rodina pro panel příbuznosti (tátova strana + tvoje děti). Pořadí = pořadí kreslení. */
export const REL_PEOPLE: readonly RelPerson[] = [
  { id: 'pd', sex: 'M', label: 'pradědeček', title: 'Pradědeček' },
  { id: 'pb', sex: 'F', label: 'prababička', title: 'Prababička' },
  { id: 'd', sex: 'M', label: 'dědeček', title: 'Dědeček', motherId: 'pb', fatherId: 'pd' },
  { id: 'ps', sex: 'M', label: 'prastrýc', title: 'Prastrýc (dědečkův bratr)', motherId: 'pb', fatherId: 'pd' },
  { id: 'b', sex: 'F', label: 'babička', title: 'Babička' },
  { id: 'psw', sex: 'F', label: ['prastrýcova', 'žena'], title: 'Prastrýcova žena' },
  { id: 't', sex: 'M', label: 'táta', title: 'Táta', motherId: 'b', fatherId: 'd' },
  { id: 'te', sex: 'F', label: 'teta', title: 'Teta (tátova sestra)', motherId: 'b', fatherId: 'd' },
  { id: 'bt', sex: 'M', label: ['tátův', 'bratranec'], title: 'Tátův bratranec', motherId: 'psw', fatherId: 'ps' },
  { id: 'm', sex: 'F', label: 'máma', title: 'Máma' },
  { id: 'to', sex: 'F', label: ['tátova', 'partnerka'], title: 'Tátova druhá partnerka' },
  { id: 'th', sex: 'M', label: ['tetin', 'muž'], title: 'Tetin muž (strýc přiženěním)' },
  { id: 'btp', sex: 'F', label: ['jeho', 'partnerka'], title: 'Partnerka tátova bratrance' },
  { id: 'ty', sex: 'U', label: 'Ty', title: 'Ty', motherId: 'm', fatherId: 't' },
  { id: 's', sex: 'F', label: 'sestra', title: 'Sourozenec (sestra)', motherId: 'm', fatherId: 't' },
  { id: 'hs', sex: 'M', label: ['polorodý', 'bratr'], title: 'Polorodý bratr (jen společný táta)', motherId: 'to', fatherId: 't' },
  { id: 'br', sex: 'F', label: 'sestřenice', title: 'Sestřenice (bratranec / sestřenice)', motherId: 'te', fatherId: 'th' },
  { id: 'db', sex: 'M', label: ['bratranec', 'z 2. kolena'], title: 'Bratranec z druhého kolena', motherId: 'btp', fatherId: 'bt' },
  { id: 'typ', sex: 'U', label: ['tvůj', 'partner'], title: 'Tvůj partner / partnerka' },
  { id: 'di', sex: 'F', label: 'dcera', title: 'Tvoje dítě (dcera)', motherId: 'ty', fatherId: 'typ' },
  { id: 'dip', sex: 'M', label: ['její', 'partner'], title: 'Partner tvé dcery' },
  { id: 'vn', sex: 'M', label: 'vnuk', title: 'Vnouče (vnuk)', motherId: 'di', fatherId: 'dip' },
];

export const REL_BY_ID: Readonly<Record<string, RelPerson>> = Object.fromEntries(REL_PEOPLE.map((p) => [p.id, p]));

/** Rodiny pro rozvržení (otec/matka = první/druhý partner; u „Ty“ je pohlaví libovolné). */
export function relFamilies(): { id: string; fatherId: string; motherId: string; childIds: string[] }[] {
  const map = new Map<string, { id: string; fatherId: string; motherId: string; childIds: string[] }>();
  for (const p of REL_PEOPLE) {
    if (!p.motherId || !p.fatherId) continue;
    const key = `${p.fatherId}+${p.motherId}`;
    const f = map.get(key) ?? { id: key, fatherId: p.fatherId, motherId: p.motherId, childIds: [] };
    f.childIds.push(p.id);
    map.set(key, f);
  }
  // táta má dvě rodiny: s druhou partnerkou (vlevo) a s mámou (vpravo)
  const order = ['pd+pb', 'd+b', 'ps+psw', 't+to', 't+m', 'th+te', 'bt+btp', 'typ+ty', 'dip+di'];
  return order.map((k) => map.get(k)).filter((f): f is NonNullable<typeof f> => !!f);
}

/** Předkové včetně sebe: id → počet generací nahoru. */
function ancestors(id: string): Map<string, number> {
  const out = new Map<string, number>();
  const walk = (x: string, d: number) => {
    const prev = out.get(x);
    if (prev !== undefined && prev <= d) return;
    out.set(x, d);
    const p = REL_BY_ID[x];
    if (p?.motherId) walk(p.motherId, d + 1);
    if (p?.fatherId) walk(p.fatherId, d + 1);
  };
  walk(id, 0);
  return out;
}

export interface Relationship {
  /** očekávaný podíl sdílené autozomální DNA */
  expected: number;
  /** nejbližší společní předkové a počet meióz na cestě přes každého */
  via: { ancestor: string; meioses: number }[];
}

/** Očekávaná sdílená DNA podle cest přes nejbližší společné předky: Σ (½)^n. */
export function relationship(a: string, b: string): Relationship {
  const A = ancestors(a);
  const B = ancestors(b);
  const common = [...A.keys()].filter((x) => B.has(x));
  // nejbližší = ti, jejichž potomek mezi společnými předky už není
  const nearest = common.filter((x) => !common.some((y) => y !== x && ancestors(y).has(x)));
  const via = nearest.map((x) => ({ ancestor: x, meioses: A.get(x)! + B.get(x)! }));
  const expected = via.reduce((acc, v) => acc + Math.pow(0.5, v.meioses), 0);
  return { expected, via };
}

/** Cesta od jednoho člověka ke druhému přes společného předka (seznam id). */
export function pathVia(a: string, b: string, ancestor: string): string[] {
  const up = (from: string): string[] | null => {
    if (from === ancestor) return [from];
    const p = REL_BY_ID[from];
    for (const par of [p?.motherId, p?.fatherId]) {
      if (!par) continue;
      const rest = up(par);
      if (rest) return [from, ...rest];
    }
    return null;
  };
  const left = up(a) ?? [];
  const right = up(b) ?? [];
  return [...left, ...right.reverse().slice(1)];
}

// ───────────────────────── Simulace sdílené DNA ─────────────────────────

/** Jen autozomy: [od matky, od otce] pro každý z 22 párů. */
export interface AutoGenome {
  sex: 'F' | 'M';
  autosomes: readonly (readonly [Chromatid, Chromatid])[];
}

export function founder(sex: 'F' | 'M', maternal: string, paternal: string): AutoGenome {
  return { sex, autosomes: AUTOSOMES.map(() => [solid(maternal), solid(paternal)] as const) };
}

/**
 * Jedna chromatida do gamety – stejný model jako `makeGamete` v knihovně (počet chiasmat
 * ~ Poisson(2 × genetická délka), aspoň jedno, minimální rozestup), ale počítá jen chromatidu,
 * která do gamety opravdu půjde: každé chiasma se jí týká s pravděpodobností ½.
 */
function gameteChromatid(rng: Rng, a: Chromatid, b: Chromatid, centromere: number, expected: number): Chromatid {
  const n = Math.max(1, rng.poisson(2 * expected));
  const pos: number[] = [];
  let attempts = 0;
  while (pos.length < n && attempts < 200) {
    attempts++;
    const p = 0.02 + rng.next() * 0.96;
    if (Math.abs(p - centromere) < 0.03) continue;
    if (pos.some((q) => Math.abs(q - p) < 0.05)) continue;
    pos.push(p);
  }
  const switches = pos.filter(() => rng.chance(0.5)).sort((x, y) => x - y);
  let cur = rng.chance(0.5) ? a : b;
  const other = (c: Chromatid) => (c === a ? b : a);
  const segs: Segment[] = [];
  let from = 0;
  for (const sw of switches) {
    segs.push(...slice(cur, from, sw));
    cur = other(cur);
    from = sw;
  }
  segs.push(...slice(cur, from, 1));
  return normalize(segs);
}

function gamete(rng: Rng, g: AutoGenome): Chromatid[] {
  return AUTOSOMES.map((info, i) => gameteChromatid(rng, g.autosomes[i][0], g.autosomes[i][1], info.centromere, expectedCrossovers(info.id, g.sex)));
}

/**
 * Podíl autozomální DNA, kterou dva lidé zdědili po stejném předkovi (IBD), vážený délkou
 * chromozomů: v každém místě počítá, kolik ze dvou kopií se shoduje (0, ½ nebo 1).
 */
export function sharedIbd(x: AutoGenome, y: AutoGenome): number {
  let same = 0;
  let total = 0;
  AUTOSOMES.forEach((info, i) => {
    const cs = [x.autosomes[i][0], x.autosomes[i][1], y.autosomes[i][0], y.autosomes[i][1]];
    const cuts = Array.from(new Set([0, 1, ...cs.flatMap((c) => breakpoints(c))])).sort((p, q) => p - q);
    let s = 0;
    for (let k = 0; k < cuts.length - 1; k++) {
      const mid = (cuts[k] + cuts[k + 1]) / 2;
      const a0 = originAt(cs[0], mid);
      const a1 = originAt(cs[1], mid);
      const b = [originAt(cs[2], mid), originAt(cs[3], mid)];
      let match = 0;
      for (const o of [a0, a1]) {
        const j = b.indexOf(o);
        if (j >= 0) {
          match++;
          b.splice(j, 1);
        }
      }
      s += (match / 2) * (cuts[k + 1] - cuts[k]);
    }
    same += s * info.lengthMb;
    total += info.lengthMb;
  });
  return same / total;
}

/** Dítě: z každého páru autozomů jedna chromatida od matky a jedna od otce. */
function child(rng: Rng, mother: AutoGenome, father: AutoGenome, sex: 'F' | 'M'): AutoGenome {
  const egg = gamete(rng, mother);
  const sperm = gamete(rng, father);
  return { sex, autosomes: egg.map((m, i) => [m, sperm[i]] as const) };
}

/** Jedna simulovaná rodina: genomy (autozomy) všech lidí z REL_PEOPLE. */
export function simulateFamily(rng: Rng): Record<string, AutoGenome> {
  const g: Record<string, AutoGenome> = {};
  const tySex: 'F' | 'M' = rng.chance(0.5) ? 'F' : 'M';
  const sexOf = (p: RelPerson): 'F' | 'M' => (p.id === 'ty' ? tySex : p.id === 'typ' ? (tySex === 'F' ? 'M' : 'F') : p.sex === 'U' ? 'F' : p.sex);
  for (const p of REL_PEOPLE) {
    if (!p.motherId || !p.fatherId) g[p.id] = founder(sexOf(p), `${p.id}-m`, `${p.id}-p`);
  }
  for (const p of REL_PEOPLE) {
    if (!p.motherId || !p.fatherId) continue;
    // u „Ty“ a dcery: kdo je matka a kdo otec, záleží na pohlaví „Ty“
    let mom = p.motherId;
    let dad = p.fatherId;
    if (p.id === 'di' && tySex === 'M') {
      mom = 'typ';
      dad = 'ty';
    }
    g[p.id] = child(rng, g[mom], g[dad], sexOf(p));
  }
  return g;
}

export const REL_TARGETS: readonly string[] = REL_PEOPLE.map((p) => p.id).filter((id) => id !== 'ty');

/** Sdílená DNA mezi „Ty“ a každým příbuzným v jedné simulované rodině. */
export function simulateShares(rng: Rng): Record<string, number> {
  const g = simulateFamily(rng);
  const out: Record<string, number> = {};
  for (const id of REL_TARGETS) out[id] = sharedIbd(g.ty, g[id]);
  return out;
}
