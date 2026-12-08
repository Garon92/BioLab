/**
 * Mitóza a meióza vedle sebe: stejná výchozí buňka se 2 páry chromozomů (2n = 4), jeden přehrávač.
 * Panely se dělí nahoru/dolů (osa u = y), chromozomy leží podél rovníku (osa v = x).
 */
import {
  makeBivalent,
  originAt,
  solid,
  traceMeiosis,
  type Bivalent,
  type Chiasma,
  type MeiosisTrace,
  type Track,
} from '@/lib/genetics/meiosis';
import { createRng } from '@/lib/random';
import { nbsp } from '@/lib/format';
import type { NodeTarget } from '../meioza/scene/anim';
import { axisDir, perpDir, screenRot, toXY } from '../meioza/scene/geometry';
import type { CellNode, ChromatidNode, FiberNode, LabelNode, MarkerNode, EquatorNode, SceneSpec } from '../meioza/scene/SceneLayers';
import { mosaicKey } from '../meioza/labModel';

export interface SidePair {
  id: string;
  cen: number;
  locus: { gene: string; pos: number; mom: string; dad: string };
}

/** dlouhý a krátký pár; geny A a B */
export const SIDE_PAIRS: readonly SidePair[] = [
  { id: '1', cen: 0.4, locus: { gene: 'A', pos: 0.74, mom: 'A', dad: 'a' } },
  { id: '2', cen: 0.3, locus: { gene: 'B', pos: 0.74, mom: 'B', dad: 'b' } },
];

export interface SideState {
  chiasmata: readonly (readonly Chiasma[])[];
  orientI: readonly boolean[];
  orientII: readonly [readonly boolean[], readonly boolean[]];
}

export const INITIAL_SIDE_STATE: SideState = {
  chiasmata: [[{ pos: 0.54, a: 1, b: 2 }], [{ pos: 0.475, a: 1, b: 2 }]],
  orientI: [true, false],
  orientII: [
    [true, false],
    [false, false],
  ],
};

/** nová náhodná meióza: 1 chiasmum na pár (mezi libovolnými nesesterskými chromatidami), náhodné orientace */
export function randomSideState(seed: number): SideState {
  const rng = createRng(seed);
  // chiasma na dlouhém raménku, aby byla výměna dobře vidět; od centromery i od genu aspoň kousek,
  // aby × nezajelo pod štítek s alelou (počítáno pro kratší chromozomy úzkého rozvržení)
  const chiasmata = SIDE_PAIRS.map((p, i) => {
    const L = PANEL_COMPACT.L[i];
    const from = p.cen + Math.max(0.1, 8.5 / L);
    let pos = 0.5;
    for (let k = 0; k < 50; k++) {
      pos = from + rng.next() * (0.92 - from);
      if (Math.abs(pos - p.locus.pos) * L >= 9) break;
    }
    return [{ pos, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 }];
  });
  return {
    chiasmata,
    orientI: SIDE_PAIRS.map(() => rng.chance(0.5)),
    orientII: [SIDE_PAIRS.map(() => rng.chance(0.5)), SIDE_PAIRS.map(() => rng.chance(0.5))],
  };
}

export function sideBivalents(state: SideState): Bivalent[] {
  return SIDE_PAIRS.map((p, i) => makeBivalent(solid('mom'), solid('dad'), p.cen, state.chiasmata[i] ?? []));
}

export function sideTrace(state: SideState): MeiosisTrace {
  return traceMeiosis(sideBivalents(state), state.orientI, state.orientII);
}

export function sideAlleles(trace: MeiosisTrace): string[][] {
  return trace.gameteChromatids.map((chroms) =>
    chroms.map((c, i) => (originAt(c, SIDE_PAIRS[i].locus.pos) === 'mom' ? SIDE_PAIRS[i].locus.mom : SIDE_PAIRS[i].locus.dad)),
  );
}

export function sideAllDistinct(trace: MeiosisTrace): boolean {
  return new Set(trace.gameteChromatids.map((g) => g.map(mosaicKey).join('#'))).size === 4;
}

/** Mají všechny 4 gamety jinou kombinaci alel A/a a B/b? */
export function sideAllelesDistinct(trace: MeiosisTrace): boolean {
  return new Set(sideAlleles(trace).map((a) => a.join(''))).size === 4;
}

export interface PanelGeom {
  key: 'wide' | 'compact';
  W: number;
  H: number;
  U: number;
  V: number;
  L: readonly number[];
  w: number;
  sis: number;
  hom: number;
  tagR: number;
  tagFont: number;
  /** velikost značky crossing-overu × */
  marker: number;
  font: number;
  gap: number;
}

// sesterské chromatidy i vnitřní chromatidy homologů jsou od sebe 17 jednotek, takže se kolečka s alelami (r 7,5 + obrys) nepřekrývají
export const PANEL_WIDE: PanelGeom = { key: 'wide', W: 460, H: 410, U: 410, V: 460, L: [100, 72], w: 14, sis: 17, hom: 3, tagR: 7.5, tagFont: 11, marker: 5.4, font: 12, gap: 12 };
export const PANEL_COMPACT: PanelGeom = { key: 'compact', W: 340, H: 330, U: 330, V: 340, L: [76, 54], w: 13, sis: 17, hom: 4, tagR: 7.5, tagFont: 11, marker: 4.6, font: 11.5, gap: 9 };

export type PanelKind = 'mitosis' | 'meiosis';

const SCATTER: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [
    [-0.52, -0.32, 16],
    [0.46, 0.3, -20],
  ],
  [
    [0.36, -0.5, -58],
    [-0.4, 0.5, 46],
  ],
];

export interface SideScene extends SceneSpec {
  footer: string;
}

export function layoutSide(kind: PanelKind, step: number, g: PanelGeom, state: SideState, trace: MeiosisTrace): SideScene {
  const { U, V } = g;
  const axis = 'y' as const;
  const uc = U / 2;
  const vc = V / 2;
  const o = g.sis / 2;
  const hOff = g.sis / 2 + g.w / 2 + g.hom / 2;
  const P = SIDE_PAIRS;
  const L = g.L;
  const xy = (u: number, v: number) => toXY(axis, u, v);
  const meiosis = kind === 'meiosis';

  const chromatids: ChromatidNode[] = [];
  const knobs: NodeTarget[] = [];
  const fibers: FiberNode[] = [];
  const labels: LabelNode[] = [];
  const markers: MarkerNode[] = [];
  const nuclei: NodeTarget[] = [];

  const put = (i: number, t: Track, u: number, v: number, opts: { alpha?: number; opacity?: number; delay?: number } = {}) => {
    const [x, y] = xy(u, v);
    chromatids.push({
      id: `c${i}-${t}`,
      pair: i,
      track: t,
      resolved: meiosis && step >= 2,
      to: { x, y, rot: screenRot(axis, opts.alpha ?? 0), scale: 1, opacity: opts.opacity ?? 1, tags: 1 },
      delay: opts.delay ?? i * 0.06,
    });
  };
  const knob = (i: number, h: 'A' | 'B', u: number, v: number, opts: { alpha?: number; opacity?: number } = {}) => {
    const [x, y] = xy(u, v);
    const op = opts.opacity ?? 1;
    knobs.push({
      id: `k${i}-${h}`,
      to: { x, y, rot: screenRot(axis, opts.alpha ?? 0), scale: 1, opacity: op },
      delay: op === 0 ? 0 : i * 0.06,
      duration: op === 0 ? 0.25 : undefined,
    });
  };
  /** chromozomy v řadě podél rovníku, vrací v centromer v daném pořadí */
  const row = (order: readonly number[], centerV: number, gap = g.gap) => {
    const total = order.reduce((a, i) => a + L[i], 0) + gap * (order.length - 1);
    let s = centerV - total / 2;
    return order.map((i) => {
      const cv = s + P[i].cen * L[i];
      s += L[i] + gap;
      return cv;
    });
  };

  // ── buňky ──
  type CG = { u: number; v: number; ru: number; rv: number };
  const root: CG = { u: uc, v: vc, ru: U / 2 - 10, rv: V / 2 - 8 };
  const half = (c: 0 | 1): CG => ({ u: c === 0 ? U / 4 : (3 * U) / 4, v: vc, ru: U / 4 - 8, rv: V / 2 - 10 });
  const leafV = 0.39 * V;
  const leaf = (k: number): CG => ({ u: (U / 8) * (2 * k + 1), v: leafV, ru: U / 8 - 5, rv: 0.345 * V });
  const cellT = (id: string, c: CG, delay = 0): CellNode => {
    const [x, y] = xy(c.u, c.v);
    return { id, to: { x, y, rx: c.rv, ry: c.ru }, dashed: false, delay, duration: 1 };
  };
  const cells: CellNode[] = [];
  if (!meiosis) {
    const c0 = step >= 3 ? half(0) : root;
    const c1 = step >= 3 ? half(1) : root;
    cells.push(cellT('c0', c0, step === 3 ? 0.35 : 0), cellT('c1', c1, step === 3 ? 0.35 : 0));
  } else {
    const ids = ['c00', 'c01', 'c10', 'c11'];
    ids.forEach((id, k) => {
      const cell = (k >> 1) as 0 | 1;
      const geo = step <= 2 ? root : step === 3 ? half(cell) : leaf(k);
      cells.push(cellT(id, geo, step >= 3 ? 0.35 : 0));
    });
  }

  // ── jádro výchozí buňky ──
  {
    const nu = { u: uc, v: vc, ru: root.ru * 0.74, rv: root.rv * 0.76 };
    const [x, y] = xy(nu.u, nu.v);
    nuclei.push({ id: 'n-root', to: { x, y, rx: nu.rv, ry: nu.ru, opacity: step <= 1 ? 1 : 0 }, duration: 0.7 });
  }

  // ── chromozomy ──
  const homTracks = (h: 'A' | 'B'): [Track, Track] => (h === 'A' ? [0, 1] : [2, 3]);
  const mitoOrder = [0, 1, 0, 1];
  const mitoHom: ('A' | 'B')[] = ['A', 'B', 'B', 'A'];
  // užší mezery: řada čtyř chromozomů se musí vejít i do zploštělých jader dceřiných buněk
  const mitoRow = row(mitoOrder, vc, g.gap * 0.6);
  const meioRow = row([0, 1], vc, g.gap * 2);

  if (step <= 1) {
    P.forEach((p, i) => {
      (['A', 'B'] as const).forEach((h, hi) => {
        const [fu, fv, alpha] = SCATTER[i][hi];
        const nu = { ru: root.ru * 0.74, rv: root.rv * 0.76 };
        const mu = uc + fu * nu.ru;
        const mv = vc + fv * nu.rv;
        const [du, dv] = axisDir(alpha);
        const cu = mu + (p.cen - 0.5) * L[i] * du;
        const cv = mv + (p.cen - 0.5) * L[i] * dv;
        const [pu, pv] = perpDir(alpha);
        const [t0, t1] = homTracks(h);
        const s = step === 1 ? o : 0;
        put(i, t0, cu - s * pu, cv - s * pv, { alpha });
        put(i, t1, cu + s * pu, cv + s * pv, { alpha, opacity: step === 1 ? 1 : 0 });
        knob(i, h, cu, cv, { alpha, opacity: step === 1 ? 1 : 0 });
      });
    });
  } else if (!meiosis) {
    // mitóza: každý chromozom zvlášť; sestra 0 jde nahoru (buňka 0), sestra 1 dolů
    mitoOrder.forEach((i, k) => {
      const h = mitoHom[k];
      const [t0, t1] = homTracks(h);
      const vCen = mitoRow[k];
      if (step === 2) {
        put(i, t0, uc - o, vCen);
        put(i, t1, uc + o, vCen);
        knob(i, h, uc, vCen);
      } else {
        put(i, t0, half(0).u, vCen, { delay: 0.04 * k });
        put(i, t1, half(1).u, vCen, { delay: 0.04 * k });
        knob(i, h, uc, vCen, { opacity: 0 });
      }
    });
  } else {
    // meióza
    P.forEach((_, i) => {
      const aLow = state.orientI[i];
      const s = aLow ? 1 : -1;
      const off: Record<Track, number> = { 0: s * (-hOff - o), 1: s * (-hOff + o), 2: s * (hOff - o), 3: s * (hOff + o) };
      const vCen = meioRow[i];
      if (step === 2) {
        ([0, 1, 2, 3] as Track[]).forEach((t) => put(i, t, uc + off[t], vCen));
        knob(i, 'A', uc + (aLow ? -hOff : hOff), vCen);
        knob(i, 'B', uc + (aLow ? hOff : -hOff), vCen);
        return;
      }
      (['A', 'B'] as const).forEach((h) => {
        const cell = ((h === 'A') === aLow ? 0 : 1) as 0 | 1;
        const cu = half(cell).u;
        if (step === 3) {
          const order: [Track, Track] = h === 'A' ? (aLow ? [0, 1] : [1, 0]) : aLow ? [2, 3] : [3, 2];
          put(i, order[0], cu - o, vCen);
          put(i, order[1], cu + o, vCen);
          knob(i, h, cu, vCen);
          return;
        }
        // krok 5: meióza II hotová – každá chromatida ve své buňce
        const [x, y] = trace.afterMeiosisI[cell][i];
        ([x, y] as Track[]).forEach((t) => {
          let gi = 0;
          for (let q = 0; q < 4; q++) if (trace.gametes[q][i] === t) gi = q;
          const lf = leaf(gi);
          const rowV = row([0, 1], lf.v, g.gap);
          put(i, t, lf.u, rowV[i], { delay: 0.05 * i });
        });
        knob(i, h, cu, vCen, { opacity: 0 });
      });
    });
  }

  // ── póly a vlákna ──
  const poles: NodeTarget[] = [];
  const poleT = (id: string, u: number, opacity: number) => {
    const [x, y] = xy(u, vc);
    poles.push({ id, to: { x, y, rot: 0, scale: 1, opacity }, duration: 0.7 });
  };
  const spanP = root.ru - 16;
  poleT('p0', uc - spanP, step === 2 ? 1 : 0);
  poleT('p1', uc + spanP, step === 2 ? 1 : 0);
  P.forEach((_, i) => {
    ([0, 1, 2, 3] as Track[]).forEach((t) => {
      let pole = 'p0';
      if (!meiosis) pole = t === 0 || t === 2 ? 'p0' : 'p1';
      else pole = (t < 2) === state.orientI[i] ? 'p0' : 'p1';
      fibers.push({ id: `f${i}-${t}`, pole, chromatid: `c${i}-${t}`, to: { opacity: step === 2 ? 1 : 0 }, duration: 0.5, delay: step === 2 ? 0.4 : 0 });
    });
  });
  const equators: EquatorNode[] = [];
  {
    const [x, y] = xy(uc, vc);
    equators.push({ id: 'eq', len: V * 0.86, to: { x, y, rot: 90, scale: 1, opacity: step === 2 ? 1 : 0 }, duration: 0.5, delay: step === 2 ? 0.4 : 0 });
  }

  // ── chiasmata (jen meióza, krok 3) ──
  if (meiosis) {
    P.forEach((p, i) => {
      (state.chiasmata[i] ?? []).forEach((ch, k) => {
        const aLow = state.orientI[i];
        const s = aLow ? 1 : -1;
        const off: Record<Track, number> = { 0: s * (-hOff - o), 1: s * (-hOff + o), 2: s * (hOff - o), 3: s * (hOff + o) };
        const u = uc + (off[ch.a] + off[ch.b]) / 2;
        const v = meioRow[i] + (ch.pos - p.cen) * L[i];
        const [x, y] = xy(u, v);
        const halfSpan = Math.abs(off[ch.b] - off[ch.a]) / 2;
        markers.push({
          id: `m${i}-${ch.pos.toFixed(4)}-${ch.a}${ch.b}`,
          pair: i,
          index: k,
          dx: 0,
          dy: halfSpan,
          to: { x, y, rot: 0, scale: step === 2 ? 1 : 0.5, opacity: step === 2 ? 1 : 0 },
          from: { opacity: 0, scale: 1.6 },
          duration: 0.5,
          delay: step === 2 ? 0.2 : 0,
        });
      });
    });
  }

  // ── jádra a popisky ve výsledku ──
  if (!meiosis) {
    ([0, 1] as const).forEach((c) => {
      const h = half(c);
      const [x, y] = xy(h.u, h.v);
      nuclei.push({ id: `n${c}`, to: { x, y, rx: h.rv * 0.9, ry: h.ru * 0.4, opacity: step === 4 ? 1 : 0 }, duration: 0.6, delay: step === 4 ? 0.2 : 0 });
      const [lx, ly] = xy(h.u + h.ru * 0.68, h.v);
      labels.push({
        id: `l${c}`,
        text: `2n${' '}=${' '}4`,
        anchor: 'middle',
        size: g.font,
        weight: 700,
        tone: 'ink-2',
        to: { x: lx, y: ly + 4, rot: 0, scale: 1, opacity: step >= 3 ? 1 : 0 },
        duration: 0.5,
        delay: step >= 3 ? 0.6 : 0,
      });
    });
  } else {
    for (let k = 0; k < 4; k++) {
      const lf = leaf(k);
      const [lx, ly] = xy(lf.u, lf.v + lf.rv + 10);
      labels.push({
        id: `l${k}`,
        text: `n${' '}=${' '}2`,
        anchor: 'start',
        size: g.font,
        weight: 700,
        tone: 'ink-2',
        to: { x: lx, y: ly + 4, rot: 0, scale: 1, opacity: step === 4 ? 1 : 0 },
        duration: 0.5,
        delay: step === 4 ? 0.7 : 0,
      });
    }
    ([0, 1] as const).forEach((c) => {
      const h = half(c);
      const [lx, ly] = xy(h.u + h.ru * 0.66, h.v);
      labels.push({
        id: `lh${c}`,
        text: `n${' '}=${' '}2 · po 2 chromatidách`,
        anchor: 'middle',
        size: g.font - 0.5,
        weight: 700,
        tone: 'ink-2',
        to: { x: lx, y: ly + 4, rot: 0, scale: 1, opacity: step === 3 ? 1 : 0 },
        duration: 0.5,
        delay: step === 3 ? 0.6 : 0,
      });
    });
  }

  const footer = nbsp(
    !meiosis
      ? step >= 3
        ? 'Výsledek: 2 buňky, každá 2n = 4 – obě stejné jako výchozí buňka.'
        : ''
      : step === 4
        ? sideAllelesDistinct(trace)
          ? 'Výsledek: 4 buňky, každá n = 2 – každá s jinou kombinací alel.'
          : 'Výsledek: 4 buňky, každá n = 2 – žádné dvě nemají stejnou mozaiku DNA (alely se tu opakují).'
        : step === 3
          ? 'Zatím 2 buňky po 2 chromozomech. Čeká je druhé dělení.'
          : '',
  );

  return {
    chromatids,
    knobs,
    cells,
    nuclei,
    poles,
    spindles: [{ a: 'p0', b: 'p1' }],
    fibers,
    equators,
    markers,
    labels,
    footer,
  };
}
