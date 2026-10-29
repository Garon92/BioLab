/**
 * Geometrie rodokmenu buněk. Všechno se počítá v souřadnicích „čas“ (t, osa vývoje) a „bok“
 * (l, příčná poloha). Na širokém displeji běží čas zleva doprava, na úzkém shora dolů.
 */
import { ADULT_LEAF, ADULT_STRAND, GAMETES, STRANDS, type Place } from './lineage';

export type Orient = 'h' | 'v';

export interface TreeGeo {
  orient: Orient;
  W: number;
  H: number;
  /** časové souřadnice: zygota, 2 buňky, 4 buňky, založení tkání, 1. a 2. větvení, dospělost, konec, gamety */
  t: { R: number; C1: number; C2: number; L0: number; F1: number; F2: number; A: number; L1: number; G: number };
  lR: number;
  lC1: readonly number[];
  lC2: readonly number[];
  lane: Readonly<Record<Place, number>>;
  /** příčná poloha dělicí čáry mezi tělem a zárodečnou linií */
  divider: number;
  /** šířka dráhy na začátku a na konci */
  w0: number;
  w1: number;
  /** délka oblouku větvení */
  k: number;
  rRoot: number;
  rC1: number;
  rC2: number;
  gSpacing: number;
  gR: number;
  font: number;
  small: number;
}

export const GEO_H: TreeGeo = {
  orient: 'h',
  W: 1000,
  H: 470,
  t: { R: 40, C1: 108, C2: 176, L0: 362, F1: 470, F2: 610, A: 772, L1: 846, G: 872 },
  lR: 254,
  lC1: [170, 338],
  lC2: [128, 212, 296, 380],
  lane: { kuze: 86, mozek: 162, krev: 238, jatra: 314, zarodecna: 410 },
  divider: 362,
  w0: 44,
  w1: 62,
  k: 36,
  rRoot: 13,
  rC1: 10,
  rC2: 8.5,
  gSpacing: 10.5,
  gR: 4.4,
  font: 13,
  small: 11.5,
};

export const GEO_V: TreeGeo = {
  orient: 'v',
  W: 360,
  H: 640,
  t: { R: 30, C1: 84, C2: 138, L0: 262, F1: 340, F2: 420, A: 494, L1: 540, G: 556 },
  lR: 183,
  lC1: [107, 259],
  lC2: [69, 145, 221, 297],
  lane: { kuze: 50, mozek: 112, krev: 174, jatra: 236, zarodecna: 316 },
  divider: 274,
  w0: 36,
  w1: 50,
  k: 26,
  rRoot: 12,
  rC1: 9,
  rC2: 7.5,
  gSpacing: 7.6,
  gR: 3.3,
  font: 12,
  small: 10.5,
};

/** (t, l) → (x, y) */
export function pt(g: TreeGeo, t: number, l: number): [number, number] {
  return g.orient === 'h' ? [t, l] : [l, t];
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const xy = (g: TreeGeo, t: number, l: number) => {
  const [x, y] = pt(g, t, l);
  return `${f(x)} ${f(y)}`;
};

/** šířka dráhy v čase t (dráha se rozšiřuje – buněk přibývá) */
export function laneWidth(g: TreeGeo, t: number): number {
  const q = Math.max(0, Math.min(1, (t - g.t.L0) / (g.t.L1 - g.t.L0)));
  return g.w0 + (g.w1 - g.w0) * q;
}

/** příčná poloha uvnitř pruhu: rel 0…1 napříč pruhem */
export function strandLat(g: TreeGeo, place: Place, strand: number, rel: number, t: number): number {
  const w = laneWidth(g, t);
  return g.lane[place] - w / 2 + ((strand + rel) * w) / STRANDS;
}

export function line(g: TreeGeo, t0: number, l0: number, t1: number, l1: number): string {
  return `M${xy(g, t0, l0)}L${xy(g, t1, l1)}`;
}

/** esovitý oblouk podél osy času */
export function sCurve(g: TreeGeo, t0: number, l0: number, t1: number, l1: number): string {
  const tm = (t0 + t1) / 2;
  return `M${xy(g, t0, l0)}C${xy(g, tm, l0)} ${xy(g, tm, l1)} ${xy(g, t1, l1)}`;
}

export function lanePath(g: TreeGeo, place: Place): string {
  const { L0, L1 } = g.t;
  const c = g.lane[place];
  const a = g.w0 / 2;
  const b = g.w1 / 2;
  return `M${xy(g, L0, c - a)}L${xy(g, L1, c - b)}L${xy(g, L1, c + b)}L${xy(g, L0, c + a)}Z`;
}

export function strandPath(g: TreeGeo, place: Place, strand: number, inset = 0.6): string {
  const { L0, L1 } = g.t;
  const p = (rel: number, t: number) => strandLat(g, place, strand, rel, t);
  const lo0 = p(0, L0) + inset;
  const hi0 = p(1, L0) - inset;
  const lo1 = p(0, L1) + inset;
  const hi1 = p(1, L1) - inset;
  return `M${xy(g, L0, lo0)}L${xy(g, L1, lo1)}L${xy(g, L1, hi1)}L${xy(g, L0, hi0)}Z`;
}

/** listy pruhu: 4 buňky na konci (rel polohy) */
export const LEAF_REL = [0.125, 0.375, 0.625, 0.875] as const;

/** Rodokmen uvnitř jednoho pruhu: zakladatel → 2 → 4 linie až do dospělosti. */
export function strandTree(g: TreeGeo, place: Place, strand: number): string {
  const { L0, F1, F2, L1 } = g.t;
  const k = g.k;
  const p = (rel: number, t: number) => strandLat(g, place, strand, rel, t);
  const parts: string[] = [line(g, L0, p(0.5, L0), F1, p(0.5, F1))];
  for (const r of [0.25, 0.75]) {
    parts.push(sCurve(g, F1, p(0.5, F1), F1 + k, p(r, F1 + k)));
    parts.push(line(g, F1 + k, p(r, F1 + k), F2, p(r, F2)));
    for (const r2 of [r - 0.125, r + 0.125]) {
      parts.push(sCurve(g, F2, p(r, F2), F2 + k, p(r2, F2 + k)));
      parts.push(line(g, F2 + k, p(r2, F2 + k), L1, p(r2, L1)));
    }
  }
  return parts.join('');
}

/** body dělení uvnitř pruhu (jen ozdoba – ukazují, že se buňky dál dělí) */
export function strandForks(g: TreeGeo, place: Place, strand: number): [number, number][] {
  const { F1, F2 } = g.t;
  const p = (rel: number, t: number) => strandLat(g, place, strand, rel, t);
  return [pt(g, F1, p(0.5, F1)), pt(g, F2, p(0.25, F2)), pt(g, F2, p(0.75, F2))];
}

/** zakladatel pruhu (buňka, která v zárodku založí část tkáně) */
export function founderPos(g: TreeGeo, place: Place, strand: number): [number, number] {
  return pt(g, g.t.L0, strandLat(g, place, strand, 0.5, g.t.L0));
}

const ADULT_REL = LEAF_REL[ADULT_LEAF];

export function adultPos(g: TreeGeo, place: Place): [number, number] {
  return pt(g, g.t.A, strandLat(g, place, ADULT_STRAND, ADULT_REL, g.t.A));
}

/** drobný klon dospělé buňky: linie do konce a úzký klínek */
export function adultClone(g: TreeGeo, place: Place): { line: string; wedge: string } {
  const { A, L1 } = g.t;
  const l0 = strandLat(g, place, ADULT_STRAND, ADULT_REL, A);
  const l1 = strandLat(g, place, ADULT_STRAND, ADULT_REL, L1);
  const spread = g.orient === 'h' ? 3.2 : 2.6;
  return {
    line: line(g, A, l0, L1, l1),
    wedge: `M${xy(g, A, l0)}L${xy(g, L1, l1 - spread)}L${xy(g, L1, l1 + spread)}Z`,
  };
}

/** příčná poloha gamety i (0…7) */
export function gameteLat(g: TreeGeo, i: number): number {
  return g.lane.zarodecna + (i - (GAMETES - 1) / 2) * g.gSpacing;
}

export function gametePos(g: TreeGeo, i: number): [number, number] {
  return pt(g, g.t.G, gameteLat(g, i));
}

/** spojnice z listů zárodečné linie ke gametám: listy 0–1 pruhu → gameta 2s, listy 2–3 → 2s+1 */
export function gameteLinks(g: TreeGeo): { strand: number; leaf: number; gamete: number; d: string }[] {
  const out: { strand: number; leaf: number; gamete: number; d: string }[] = [];
  const { L1, G } = g.t;
  for (let s = 0; s < STRANDS; s++) {
    LEAF_REL.forEach((rel, j) => {
      const gamete = 2 * s + (j < 2 ? 0 : 1);
      out.push({ strand: s, leaf: j, gamete, d: sCurve(g, L1, strandLat(g, 'zarodecna', s, rel, L1), G - g.gR, gameteLat(g, gamete)) });
    });
  }
  return out;
}

/** hrany raného zárodku */
export function earlyEdges(g: TreeGeo): { from: string; to: string; d: string }[] {
  const { R, C1, C2 } = g.t;
  const out: { from: string; to: string; d: string }[] = [];
  g.lC1.forEach((l, j) => out.push({ from: 'root', to: `c1-${j}`, d: sCurve(g, R + g.rRoot * 0.7, g.lR, C1 - g.rC1 * 0.6, l) }));
  g.lC2.forEach((l, i) => {
    const j = Math.floor(i / 2);
    out.push({ from: `c1-${j}`, to: `c2-${i}`, d: sCurve(g, C1 + g.rC1 * 0.6, g.lC1[j], C2 - g.rC2 * 0.6, l) });
  });
  return out;
}

/** promíchání: každá buňka raného zárodku založí jeden pruh v každé tkáni */
export function mixEdges(g: TreeGeo, places: readonly Place[]): { cell: number; place: Place; d: string }[] {
  const out: { cell: number; place: Place; d: string }[] = [];
  const { C2, L0 } = g.t;
  g.lC2.forEach((l, i) => {
    for (const place of places) {
      out.push({ cell: i, place, d: sCurve(g, C2 + g.rC2 * 0.7, l, L0 - 2, strandLat(g, place, i, 0.5, L0)) });
    }
  });
  return out;
}
