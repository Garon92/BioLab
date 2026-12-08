/**
 * Rozvržení meiotické laboratoře pro každý z 10 kroků: kde je která chromatida, buňka, pól
 * vřeténka, chiasma a popisek. Počítá se v logickém rámci (u = osa dělení, v = rovník) a na
 * obrazovku se mapuje podle šířky (široká scéna: dělení doleva/doprava; úzká: nahoru/dolů).
 */
import type { MeiosisTrace, Track } from '@/lib/genetics/meiosis';
import type { NodeTarget } from './scene/anim';
import type { CellNode, ChromatidNode, EquatorNode, FiberNode, LabelNode, MarkerNode, SceneSpec } from './scene/SceneLayers';
import { axisDir, perpDir, screenRot, toXY, type Axis } from './scene/geometry';
import { LAB_PAIRS, type LabState } from './labModel';

export type LabMode = 'sperm' | 'egg';

export interface LabGeom {
  /** jednoznačné jméno rozvržení (změna = skok bez animace) */
  id: 'wide' | 'mid' | 'tall';
  /** typ rozvržení: široké (dělení doleva/doprava) nebo úzké (nahoru/dolů) */
  key: 'wide' | 'tall';
  axis: Axis;
  /** viewBox */
  W: number;
  H: number;
  /** logický rámec: U podél osy dělení, V podél rovníku */
  U: number;
  V: number;
  /** délky chromozomů párů 1–3 v px */
  L: readonly number[];
  /** šířka chromatidy */
  w: number;
  /** vzdálenost středů sesterských chromatid */
  sis: number;
  /** mezera mezi homology v bivalentu */
  hom: number;
  tagR: number;
  tagFont: number;
  font: number;
  /** zmenšení chromozomů v pólových tělískách */
  pb: number;
  /** mezera mezi chromozomy na rovníku */
  gap: number;
}

export const GEOM_WIDE: LabGeom = {
  id: 'wide',
  key: 'wide',
  axis: 'x',
  W: 960,
  H: 520,
  U: 960,
  V: 520,
  L: [164, 132, 92],
  w: 17,
  sis: 19,
  hom: 4,
  tagR: 7.8,
  tagFont: 11,
  font: 12.5,
  pb: 0.5,
  gap: 18,
};

/** střední šířka (tablet, menší notebook): široké rozvržení s menším viewBoxem, aby písmena zůstala čitelná */
export const GEOM_MID: LabGeom = {
  id: 'mid',
  key: 'wide',
  axis: 'x',
  W: 760,
  H: 500,
  U: 760,
  V: 500,
  L: [138, 112, 78],
  w: 15,
  sis: 17,
  hom: 3,
  tagR: 7,
  tagFont: 10.5,
  font: 12,
  pb: 0.5,
  gap: 14,
};

export const GEOM_TALL: LabGeom = {
  id: 'tall',
  key: 'tall',
  axis: 'y',
  W: 340,
  H: 540,
  U: 540,
  V: 340,
  L: [112, 90, 62],
  w: 15,
  sis: 17,
  hom: 3,
  tagR: 6.9,
  tagFont: 10,
  font: 11.5,
  pb: 0.5,
  gap: 12,
};

export type ChromatidOut = ChromatidNode;
export type CellOut = CellNode;
export type MarkerOut = MarkerNode;
export type FiberOut = FiberNode;
export type LabelOut = LabelNode;
export type EquatorOut = EquatorNode;

export interface HitOut {
  id: string;
  kind: 'chiasma' | 'flipI' | 'flipII';
  pair: number;
  cell: 0 | 1;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GameteLabelOut {
  id: string;
  gamete: number;
  x: number;
  y: number;
  anchor: 'middle' | 'start';
  title: string;
}

/** Poloha bivalentu v kroku crossing-overu – pro přepočet kliknutí na místo chiasmatu. */
export interface BivalentFrame {
  pair: number;
  /** střed bivalentu napříč (u) a poloha centromery (v) */
  u: number;
  vCen: number;
  /** posun stop 0–3 napříč bivalentem */
  offsets: Record<Track, number>;
  /** zvětšení bivalentu v kroku crossing-overu */
  scale: number;
}

export interface LabScene extends SceneSpec {
  hits: HitOut[];
  gameteLabels: GameteLabelOut[];
  bivalents: BivalentFrame[];
}

export const SPINDLES = [
  { a: 'pR0', b: 'pR1' },
  { a: 'p00', b: 'p01' },
  { a: 'p10', b: 'p11' },
] as const;

const LEAVES = ['c00', 'c01', 'c10', 'c11'] as const;

interface CellGeo {
  u: number;
  v: number;
  ru: number;
  rv: number;
}

/** Rozptýlené chromozomy v jádře před párováním: [fu, fv, náklon] podle páru a homologu (A, B). */
const SCATTER: readonly (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [
  [
    [-0.66, -0.06, -16],
    [0.12, 0.22, 26],
  ],
  [
    [-0.22, -0.5, 74],
    [0.64, -0.12, -14],
  ],
  [
    [0.4, -0.62, -62],
    [-0.4, 0.58, 50],
  ],
];

export function layoutLab(step: number, mode: LabMode, g: LabGeom, state: LabState, trace: MeiosisTrace): LabScene {
  const { U, V, axis } = g;
  const uc = U / 2;
  const vc = V / 2;
  const egg = mode === 'egg';
  const o = g.sis / 2;
  const hOff = g.sis / 2 + g.w / 2 + g.hom / 2;
  const L = g.L;
  const P = LAB_PAIRS;
  const xy = (u: number, v: number) => toXY(axis, u, v);

  const chromatids: ChromatidOut[] = [];
  const knobs: NodeTarget[] = [];
  const labels: LabelOut[] = [];
  const hits: HitOut[] = [];
  const gameteLabels: GameteLabelOut[] = [];
  const markers: MarkerOut[] = [];
  const fibers: FiberOut[] = [];

  // ── pomocné výpočty ──
  /** v-souřadnice centromery chromozomu, jehož střed délky leží na midV */
  const midCen = (i: number, midV: number, scale = 1) => midV + (P[i].cen - 0.5) * L[i] * scale;
  /** chromozomy naskládané podél rovníku (pár 1, 2, 3), vrací v centromer */
  const stack = (centerV: number, scale = 1, gap = g.gap) => {
    const total = L.reduce((a, l) => a + l * scale, 0) + gap * scale * (L.length - 1);
    let s = centerV - total / 2;
    return L.map((l, i) => {
      const cv = s + P[i].cen * l * scale;
      s += l * scale + gap * scale;
      return cv;
    });
  };
  /** posuny stop napříč bivalentem; aLow = homolog od mámy (stopy 0, 1) je na straně nižšího u */
  const bivOffsets = (aLow: boolean): Record<Track, number> => {
    const s = aLow ? 1 : -1;
    return { 0: s * (-hOff - o), 1: s * (-hOff + o), 2: s * (hOff - o), 3: s * (hOff + o) };
  };
  const cellOfA = (i: number) => (state.orientI[i] ? 0 : 1) as 0 | 1;
  const cellOfTrack = (i: number, t: Track) => ((t < 2) === state.orientI[i] ? 0 : 1) as 0 | 1;
  const daughterOf = (i: number, t: Track): 0 | 1 => {
    for (let gi = 0; gi < 4; gi++) if (trace.gametes[gi][i] === t) return (gi % 2) as 0 | 1;
    return 0;
  };
  /** pořadí sester (nižší u, vyšší u) tak, jak stály v metafázi I */
  const sisterOrderI = (i: number, homolog: 'A' | 'B'): [Track, Track] => {
    const aLow = state.orientI[i];
    if (homolog === 'A') return aLow ? [0, 1] : [1, 0];
    return aLow ? [2, 3] : [3, 2];
  };
  const homologTracks = (h: 'A' | 'B'): [Track, Track] => (h === 'A' ? [0, 1] : [2, 3]);

  const put = (
    i: number,
    t: Track,
    u: number,
    v: number,
    opts: { alpha?: number; scale?: number; opacity?: number; tags?: number; delay?: number } = {},
  ) => {
    const [x, y] = xy(u, v);
    chromatids.push({
      id: `c${i}-${t}`,
      pair: i,
      track: t,
      resolved: step >= 3,
      to: {
        x,
        y,
        rot: screenRot(axis, opts.alpha ?? 0),
        scale: opts.scale ?? 1,
        opacity: opts.opacity ?? 1,
        tags: opts.tags ?? 1,
      },
      delay: opts.delay ?? i * 0.06,
    });
  };
  const knob = (i: number, h: 'A' | 'B', u: number, v: number, opts: { alpha?: number; scale?: number; opacity?: number; delay?: number } = {}) => {
    const [x, y] = xy(u, v);
    const op = opts.opacity ?? 1;
    knobs.push({
      id: `k${i}-${h}`,
      to: { x, y, rot: screenRot(axis, opts.alpha ?? 0), scale: opts.scale ?? 1, opacity: op },
      // mizející spojka (anafáze II) zmizí hned na začátku pohybu
      delay: op === 0 ? 0 : opts.delay ?? i * 0.06,
      duration: op === 0 ? 0.25 : undefined,
    });
  };
  /** replikovaný chromozom (2 sestry) podél osy v, sestry v pořadí [nižší u, vyšší u] */
  const putReplicated = (
    i: number,
    h: 'A' | 'B',
    order: [Track, Track],
    u: number,
    vCen: number,
    opts: { scale?: number; tags?: number; delay?: number; knobOpacity?: number; spread?: number } = {},
  ) => {
    const s = opts.scale ?? 1;
    const sp = opts.spread ?? o * s;
    put(i, order[0], u - sp, vCen, { scale: s, tags: opts.tags, delay: opts.delay });
    put(i, order[1], u + sp, vCen, { scale: s, tags: opts.tags, delay: opts.delay });
    knob(i, h, u, vCen, { scale: s, opacity: opts.knobOpacity ?? 1, delay: opts.delay });
  };

  // ── geometrie buněk ──
  const rvFull = V / 2 - 0.035 * V;
  const root: CellGeo = { u: uc, v: vc, ru: U / 2 - 0.022 * U, rv: rvFull };
  const rootMI: CellGeo = egg ? root : { u: uc, v: vc, ru: 0.42 * U, rv: rvFull };
  const plateU = egg ? uc + 0.15 * U : uc;
  const sp = {
    anaD: [
      { u: uc - 0.22 * U, v: vc, ru: 0.27 * U, rv: V / 2 - 0.045 * V },
      { u: uc + 0.22 * U, v: vc, ru: 0.27 * U, rv: V / 2 - 0.045 * V },
    ],
    tel: [
      { u: 0.25 * U, v: vc, ru: 0.228 * U, rv: V / 2 - 0.045 * V },
      { u: 0.75 * U, v: vc, ru: 0.228 * U, rv: V / 2 - 0.045 * V },
    ],
  };
  const leafV = g.key === 'wide' ? 0.45 * V : 0.335 * V;
  const leafRv = 0.3 * V;
  const finalLeaf = (k: number): CellGeo => ({ u: (U / 8) * (2 * k + 1), v: leafV, ru: 0.112 * U, rv: leafRv });
  const pbV = vc;
  const eg = {
    anaOo: { u: 0.45 * U, v: vc, ru: 0.43 * U, rv: rvFull },
    anaPb: { u: 0.885 * U, v: pbV, ru: 0.08 * U, rv: 0.28 * V },
    oo: { u: 0.42 * U, v: vc, ru: 0.4 * U, rv: rvFull },
    pb1: { u: 0.915 * U, v: pbV, ru: 0.058 * U, rv: 0.27 * V },
    anaEgg: { u: 0.4 * U, v: vc, ru: 0.38 * U, rv: rvFull },
    anaPb2: { u: 0.785 * U, v: vc, ru: 0.066 * U, rv: 0.25 * V },
    egg: { u: 0.38 * U, v: vc, ru: 0.36 * U, rv: rvFull },
    pb2: { u: 0.8 * U, v: vc, ru: 0.05 * U, rv: 0.22 * V },
  };

  const cellGeo: Record<(typeof LEAVES)[number], CellGeo> = { c00: root, c01: root, c10: root, c11: root };
  const dashed: Record<(typeof LEAVES)[number], boolean> = { c00: false, c01: false, c10: false, c11: false };
  let cellDelay = 0;
  if (step === 4) {
    for (const k of LEAVES) cellGeo[k] = rootMI;
  } else if (step >= 5) {
    if (!egg) {
      if (step === 5) {
        cellGeo.c00 = cellGeo.c01 = sp.anaD[0];
        cellGeo.c10 = cellGeo.c11 = sp.anaD[1];
        cellDelay = 0.25;
      } else if (step <= 7) {
        cellGeo.c00 = cellGeo.c01 = sp.tel[0];
        cellGeo.c10 = cellGeo.c11 = sp.tel[1];
      } else if (step === 8) {
        for (const [k, c, d] of [
          ['c00', 0, 0],
          ['c01', 0, 1],
          ['c10', 1, 0],
          ['c11', 1, 1],
        ] as const) {
          const t = sp.tel[c];
          cellGeo[k] = { u: t.u + (d ? 1 : -1) * 0.105 * U, v: vc, ru: 0.135 * U, rv: V / 2 - 0.07 * V };
        }
        cellDelay = 0.25;
      } else {
        cellGeo.c00 = finalLeaf(0);
        cellGeo.c01 = finalLeaf(1);
        cellGeo.c10 = finalLeaf(2);
        cellGeo.c11 = finalLeaf(3);
      }
    } else {
      dashed.c10 = dashed.c11 = step >= 6;
      if (step === 5) {
        cellGeo.c00 = cellGeo.c01 = eg.anaOo;
        cellGeo.c10 = cellGeo.c11 = eg.anaPb;
        cellDelay = 0.25;
      } else if (step <= 7) {
        cellGeo.c00 = cellGeo.c01 = eg.oo;
        cellGeo.c10 = cellGeo.c11 = eg.pb1;
      } else if (step === 8) {
        cellGeo.c00 = eg.anaEgg;
        cellGeo.c01 = eg.anaPb2;
        cellGeo.c10 = cellGeo.c11 = eg.pb1;
        cellDelay = 0.25;
      } else {
        cellGeo.c00 = eg.egg;
        cellGeo.c01 = eg.pb2;
        cellGeo.c10 = cellGeo.c11 = eg.pb1;
        dashed.c01 = true;
      }
    }
  }
  const cellTarget = (c: CellGeo) => {
    const [x, y] = xy(c.u, c.v);
    const [rx, ry] = axis === 'x' ? [c.ru, c.rv] : [c.rv, c.ru];
    return { x, y, rx, ry };
  };
  const cells: CellOut[] = LEAVES.map((k) => ({ id: k, to: cellTarget(cellGeo[k]), dashed: dashed[k], delay: cellDelay, duration: 1 }));

  // ── jádro ──
  const nucGeo: CellGeo =
    step <= 1
      ? { u: uc, v: vc, ru: (g.key === 'wide' ? 0.34 : 0.37) * U, rv: 0.39 * V }
      : { u: uc, v: vc, ru: (g.key === 'wide' ? 0.38 : 0.41) * U, rv: 0.43 * V };
  const nucleus: NodeTarget = {
    id: 'nucleus',
    to: { ...cellTarget(step >= 4 ? { ...nucGeo, ru: nucGeo.ru * 1.06, rv: nucGeo.rv * 1.06 } : nucGeo), opacity: step <= 3 ? 1 : 0 },
    duration: 0.8,
  };

  // ── chromozomy po krocích ──
  const prophaseU = (i: number) => uc + (i - 1) * (g.key === 'wide' ? Math.min(205, U * 0.25) : 162);
  /** v profázi I je na široké scéně bivalent trochu zvětšený (snazší klikání na chiasmata) */
  const pz = g.key === 'wide' ? 1.2 : 1;
  const pzOff = (aLow: boolean) => {
    const off = bivOffsets(aLow);
    return { 0: off[0] * pz, 1: off[1] * pz, 2: off[2] * pz, 3: off[3] * pz } as Record<Track, number>;
  };
  const stackedMI = stack(vc);

  if (step <= 1) {
    P.forEach((p, i) => {
      (['A', 'B'] as const).forEach((h, hi) => {
        const [fu, fv, alpha] = SCATTER[i][hi];
        const nr = { u: nucGeo.ru, v: nucGeo.rv };
        const mu = uc + fu * nr.u;
        const mv = vc + fv * nr.v;
        const [du, dv] = axisDir(alpha);
        const cu = mu + (p.cen - 0.5) * L[i] * du;
        const cv = mv + (p.cen - 0.5) * L[i] * dv;
        const [pu, pv] = perpDir(alpha);
        const [t0, t1] = homologTracks(h);
        const s = step === 1 ? o : 0;
        put(i, t0, cu - s * pu, cv - s * pv, { alpha });
        put(i, t1, cu + s * pu, cv + s * pv, { alpha, opacity: step === 1 ? 1 : 0 });
        knob(i, h, cu, cv, { alpha, opacity: step === 1 ? 1 : 0 });
      });
    });
  } else if (step <= 3) {
    P.forEach((_, i) => {
      const u = prophaseU(i);
      const vCen = midCen(i, vc, pz);
      const off = pzOff(true);
      ([0, 1, 2, 3] as Track[]).forEach((t) => put(i, t, u + off[t], vCen, { scale: pz }));
      knob(i, 'A', u - hOff * pz, vCen, { scale: pz });
      knob(i, 'B', u + hOff * pz, vCen, { scale: pz });
    });
  } else if (step === 4) {
    P.forEach((_, i) => {
      const off = bivOffsets(state.orientI[i]);
      ([0, 1, 2, 3] as Track[]).forEach((t) => put(i, t, plateU + off[t], stackedMI[i]));
      knob(i, 'A', plateU + (state.orientI[i] ? -hOff : hOff), stackedMI[i]);
      knob(i, 'B', plateU + (state.orientI[i] ? hOff : -hOff), stackedMI[i]);
    });
  } else {
    // anafáze I a dál: podle cíle každého homologu
    const pbStack = stack(pbV, g.pb, g.gap * 0.6);
    P.forEach((_, i) => {
      (['A', 'B'] as const).forEach((h) => {
        const cell = h === 'A' ? cellOfA(i) : ((1 - cellOfA(i)) as 0 | 1);
        const orderI = sisterOrderI(i, h);
        const inPb = egg && cell === 1;
        const scale = inPb ? g.pb : 1;
        const tags = inPb ? 0 : 1;
        const vCen = inPb ? pbStack[i] : stackedMI[i];
        if (step === 5) {
          const u = egg ? (cell === 0 ? plateU - 0.12 * U : eg.anaPb.u) : plateU + (cell ? 1 : -1) * 0.17 * U;
          putReplicated(i, h, orderI, u, vCen, { scale, tags });
          return;
        }
        if (step === 6 || (inPb && step >= 6)) {
          const u = egg ? (cell === 0 ? 0.58 * U : eg.pb1.u) : sp.tel[cell].u;
          putReplicated(i, h, orderI, u, vCen, { scale, tags });
          return;
        }
        // meióza II
        const [x, y] = trace.afterMeiosisI[cell][i];
        const first = state.orientII[cell][i] ?? true;
        const lowT = first ? x : y;
        const highT = first ? y : x;
        const plate = egg ? 0.6 * U : sp.tel[cell].u;
        if (step === 7) {
          putReplicated(i, h, [lowT, highT], plate, vCen);
          return;
        }
        const d2 = 0.085 * U;
        if (step === 8) {
          if (!egg) {
            put(i, lowT, plate - d2, vCen);
            put(i, highT, plate + d2, vCen);
          } else {
            put(i, lowT, 0.5 * U, vCen);
            put(i, highT, eg.anaPb2.u, pbStack[i], { scale: g.pb, tags: 0 });
          }
          knob(i, h, plate, vCen, { opacity: 0 });
          return;
        }
        // krok 9: výsledek
        const spread = g.key === 'wide' ? g.w * 2.05 : 21;
        ([lowT, highT] as Track[]).forEach((t) => {
          const d = daughterOf(i, t);
          if (!egg) {
            const leaf = finalLeaf(cell * 2 + d);
            put(i, t, leaf.u + (i - 1) * spread, midCen(i, leaf.v), { delay: 0.05 * i });
          } else if (d === 0) {
            const eggChromU = g.key === 'wide' ? eg.egg.u : eg.egg.u - 0.07 * U;
            const eggChromV = g.key === 'wide' ? 0.4 * V : vc;
            put(i, t, eggChromU + (i - 1) * spread, midCen(i, eggChromV));
          } else {
            put(i, t, eg.pb2.u + (i - 1) * spread * g.pb, midCen(i, eg.pb2.v, g.pb), { scale: g.pb, tags: 0 });
          }
        });
        knob(i, h, plate, vCen, { opacity: 0 });
      });
    });
  }

  // ── póly vřeténka ──
  const poleT = (id: string, u: number, v: number, opacity: number): NodeTarget => {
    const [x, y] = xy(u, v);
    return { id, to: { x, y, opacity, rot: 0, scale: 1 }, duration: 0.8 };
  };
  const poles: NodeTarget[] = [];
  {
    const miOn = step === 4 || step === 5 ? 1 : 0;
    const spanMI = egg ? 0.15 * U : step === 5 ? 0.39 * U : 0.355 * U;
    if (!egg) {
      poles.push(poleT('pR0', plateU - spanMI, vc, miOn), poleT('pR1', plateU + spanMI, vc, miOn));
    } else if (step === 5) {
      poles.push(poleT('pR0', plateU - 0.26 * U, vc, miOn), poleT('pR1', eg.anaPb.u + 0.02 * U, vc, miOn));
    } else {
      poles.push(poleT('pR0', plateU - spanMI, vc, miOn), poleT('pR1', plateU + spanMI, vc, miOn));
    }
    const miiOn = step === 7 || step === 8 ? 1 : 0;
    ([0, 1] as const).forEach((c) => {
      if (!egg) {
        const span = step === 8 ? 0.19 * U : 0.17 * U;
        poles.push(poleT(`p${c}0`, sp.tel[c].u - span, vc, miiOn), poleT(`p${c}1`, sp.tel[c].u + span, vc, miiOn));
      } else if (c === 0) {
        if (step === 8) poles.push(poleT('p00', 0.43 * U, vc, miiOn), poleT('p01', eg.anaPb2.u + 0.02 * U, vc, miiOn));
        else poles.push(poleT('p00', 0.6 * U - 0.11 * U, vc, miiOn), poleT('p01', 0.6 * U + 0.11 * U, vc, miiOn));
      } else {
        poles.push(poleT('p10', eg.pb1.u, vc - 20, 0), poleT('p11', eg.pb1.u, vc + 20, 0));
      }
    });
  }

  // ── vlákna od pólů k centromerám ──
  P.forEach((_, i) => {
    ([0, 1, 2, 3] as Track[]).forEach((t) => {
      const cell = cellOfTrack(i, t);
      const d = daughterOf(i, t);
      let pole: string;
      let opacity = 0;
      if (step <= 5 || step === 6) {
        pole = cell === 0 ? 'pR0' : 'pR1';
        opacity = step === 4 || step === 5 ? 1 : 0;
      } else {
        pole = `p${cell}${d}`;
        opacity = (step === 7 || step === 8) && !(egg && cell === 1) ? 1 : 0;
      }
      fibers.push({ id: `f${i}-${t}`, pole, chromatid: `c${i}-${t}`, to: { opacity }, duration: 0.5, delay: opacity ? 0.35 : 0 });
    });
  });

  // ── rovníky ──
  const eqLen = V * 0.84;
  const eqT = (id: string, u: number, len: number, opacity: number): EquatorOut => {
    const [x, y] = xy(u, vc);
    return { id, len, to: { x, y, rot: axis === 'x' ? 0 : 90, scale: 1, opacity }, duration: 0.6, delay: opacity ? 0.4 : 0 };
  };
  const equators: EquatorOut[] = [
    eqT('eqR', plateU, eqLen, step === 4 ? 1 : 0),
    eqT('eq0', egg ? 0.6 * U : sp.tel[0].u, eqLen * 0.92, step === 7 ? 1 : 0),
    eqT('eq1', sp.tel[1].u, eqLen * 0.92, step === 7 && !egg ? 1 : 0),
  ];

  // ── chiasmata ──
  P.forEach((p, i) => {
    const chs = state.chiasmata[i] ?? [];
    chs.forEach((ch, k) => {
      const atPlate = step >= 4;
      const z = atPlate ? 1 : pz;
      const off = atPlate ? bivOffsets(state.orientI[i]) : pzOff(true);
      const bu = atPlate ? plateU : prophaseU(i);
      const vCen = atPlate ? stackedMI[i] : midCen(i, vc, pz);
      const ua = off[ch.a];
      const ub = off[ch.b];
      const u = bu + (ua + ub) / 2;
      const half = Math.abs(ub - ua) / 2;
      const v = vCen + (ch.pos - p.cen) * L[i] * z;
      const [x, y] = xy(u, v);
      // polovina rozpětí mezi oběma zapojenými chromatidami (na obrazovce podél x, nebo podél y)
      const [dx, dy] = axis === 'x' ? [half, 0] : [0, half];
      const visible = step === 3 || step === 4;
      markers.push({
        id: `m${i}-${ch.pos.toFixed(4)}-${ch.a}${ch.b}`,
        pair: i,
        index: k,
        dx,
        dy,
        to: { x, y, rot: 0, scale: visible ? 1 : 0.5, opacity: visible ? 1 : 0 },
        from: { opacity: 0, scale: 1.8 },
        duration: 0.5,
        delay: step === 3 ? 0.1 : 0,
      });
    });
  });

  // ── popisky ──
  const label = (
    id: string,
    text: string,
    u: number,
    v: number,
    opacity: number,
    o2: Partial<Pick<LabelOut, 'anchor' | 'size' | 'weight' | 'tone'>> & { dxy?: [number, number] } = {},
  ) => {
    const [x, y] = xy(u, v);
    labels.push({
      id,
      text,
      anchor: o2.anchor ?? 'middle',
      size: o2.size ?? g.font,
      weight: o2.weight ?? 600,
      tone: o2.tone ?? 'ink-2',
      to: { x: x + (o2.dxy?.[0] ?? 0), y: y + (o2.dxy?.[1] ?? 0), opacity, rot: 0, scale: 1 },
      duration: 0.5,
      delay: opacity ? 0.3 : 0,
    });
  };

  P.forEach((p, i) => {
    const u = prophaseU(i);
    const vCen = midCen(i, vc, pz);
    const qTip = vCen + (1 - p.cen) * L[i] * pz;
    const pTip = vCen - p.cen * L[i] * pz;
    const on = step === 2 || step === 3 ? 1 : 0;
    if (axis === 'x') label(`lp${i}`, `pár ${p.id}`, u, qTip + 20, on, { tone: 'ink-2' });
    else label(`lp${i}`, `pár ${p.id}`, u, qTip + 9, on, { anchor: 'start', dxy: [0, 4] });
    const off = pzOff(true);
    ([0, 1, 2, 3] as Track[]).forEach((t) => {
      const num = String(t + 1);
      const onN = step === 3 ? 1 : 0;
      if (axis === 'x') label(`ln${i}-${t}`, num, u + off[t], pTip - 9, onN, { size: g.font - 2, tone: 'ink-3', weight: 700 });
      else label(`ln${i}-${t}`, num, u + off[t], pTip - 7, onN, { size: g.font - 2, tone: 'ink-3', weight: 700, anchor: 'end', dxy: [0, 3.5] });
    });
  });
  {
    const onMI = step === 4 ? 1 : 0;
    const top = vc - eqLen / 2;
    if (axis === 'x') label('leqR', 'rovník', plateU + 6, top + 2, onMI, { anchor: 'start', size: g.font - 1.5, tone: 'ink-3' });
    else label('leqR', 'rovník', plateU - 6, top - 2, onMI, { anchor: 'start', size: g.font - 1.5, tone: 'ink-3' });
  }
  if (egg) {
    const pbOn = step >= 6 ? 1 : 0;
    const pb2On = step >= 9 ? 1 : 0;
    if (axis === 'x') {
      label('lpb1', '1. pólové tělísko', eg.pb1.u, eg.pb1.v + eg.pb1.rv + 18, pbOn, { size: g.font - 1.5 });
      label('lpb2', '2. pólové tělísko', eg.pb2.u - 0.01 * U, eg.pb2.v - eg.pb2.rv - 12, pb2On, { size: g.font - 1.5 });
    } else {
      label('lpb1', '1. pólové tělísko', eg.pb1.u, eg.pb1.v + eg.pb1.rv + 4, pbOn, { size: g.font - 2, anchor: 'start', dxy: [0, 4] });
      label('lpb2', '2. pólové tělísko', eg.pb2.u, eg.pb2.v - eg.pb2.rv - 4, pb2On, { size: g.font - 2, anchor: 'end', dxy: [0, 4] });
    }
    const ooOn = step >= 6 && step <= 8 ? 1 : 0;
    if (axis === 'x') label('legg', 'sekundární oocyt', eg.oo.u, vc - rvFull + 0.07 * V, ooOn, { size: g.font - 1, tone: 'ink-3' });
    else label('legg', 'sekundární oocyt', eg.oo.u - eg.oo.ru + 0.07 * U, vc, ooOn, { size: g.font - 1, tone: 'ink-3' });
  }

  // ── štítky gamet ve výsledku ──
  if (step === 9) {
    if (!egg) {
      for (let k = 0; k < 4; k++) {
        const leaf = finalLeaf(k);
        if (axis === 'x') {
          const [x, y] = xy(leaf.u, leaf.v + leaf.rv + 22);
          gameteLabels.push({ id: `gl${k}`, gamete: k, x, y, anchor: 'middle', title: `Spermatida ${k + 1}` });
        } else {
          const [x, y] = xy(leaf.u, leaf.v + leaf.rv + 10);
          gameteLabels.push({ id: `gl${k}`, gamete: k, x, y: y - 16, anchor: 'start', title: `Spermatida ${k + 1}` });
        }
      }
    } else if (axis === 'x') {
      const [x, y] = xy(eg.egg.u, 0.4 * V + L[0] / 2 + 46);
      gameteLabels.push({ id: 'gl0', gamete: 0, x, y, anchor: 'middle', title: 'Vajíčko' });
    } else {
      const [x, y] = xy(eg.egg.u + 0.12 * U, vc);
      gameteLabels.push({ id: 'gl0', gamete: 0, x, y, anchor: 'middle', title: 'Vajíčko' });
    }
  }

  // ── klikací oblasti ──
  const pad = 7;
  const span = hOff + o + g.w / 2 + pad;
  const rect = (u: number, vFrom: number, vTo: number, halfU: number) => {
    const [x0, y0] = xy(u - halfU, vFrom);
    const [x1, y1] = xy(u + halfU, vTo);
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
  };
  const bivalents: BivalentFrame[] = [];
  P.forEach((p, i) => {
    if (step === 3) {
      const u = prophaseU(i);
      const vCen = midCen(i, vc, pz);
      bivalents.push({ pair: i, u, vCen, offsets: pzOff(true), scale: pz });
      hits.push({ id: `h${i}`, kind: 'chiasma', pair: i, cell: 0, ...rect(u, vCen - p.cen * L[i] * pz - pad, vCen + (1 - p.cen) * L[i] * pz + pad, span * pz) });
    } else if (step === 4) {
      const vCen = stackedMI[i];
      hits.push({ id: `h${i}`, kind: 'flipI', pair: i, cell: 0, ...rect(plateU, vCen - p.cen * L[i] - pad, vCen + (1 - p.cen) * L[i] + pad, span) });
    } else if (step === 7) {
      ([0, 1] as const).forEach((c) => {
        if (egg && c === 1) return;
        const vCen = stackedMI[i];
        const plate = egg ? 0.6 * U : sp.tel[c].u;
        hits.push({
          id: `h${c}-${i}`,
          kind: 'flipII',
          pair: i,
          cell: c,
          ...rect(plate, vCen - p.cen * L[i] - pad, vCen + (1 - p.cen) * L[i] + pad, o + g.w / 2 + pad + 2),
        });
      });
    }
  });

  return { chromatids, knobs, cells, nuclei: [nucleus], poles, spindles: SPINDLES, fibers, equators, markers, labels, hits, gameteLabels, bivalents };
}

// ───────────────────────── otočení párů a chromozomů ─────────────────────────

export type FlipRole = 'back' | 'front' | 'fade';

/**
 * Odbočky v polovině přechodu při otočení: chromozom, který jde „dozadu“, se zmenší a ztmavne, ten „vpředu“
 * se zvětší a chiasmata na chvíli zmizí. Prohození pak vypadá jako otočka do hloubky, ne jako průchod skrz.
 */
export const FLIP_BUMP: Record<FlipRole, { ch: Record<string, number>; duration?: number }> = {
  back: { ch: { scale: -0.16, opacity: -0.5 } },
  front: { ch: { scale: 0.1 } },
  // chiasma zmizí na stejně dlouho, jako trvá otočka chromozomů (jinak by se vrátilo dřív, než se minou)
  fade: { ch: { opacity: -0.95 }, duration: 0.9 },
};

/**
 * Které uzly se při změně orientace (metafáze I = krok 4, metafáze II = krok 7) otáčejí a jak.
 * Vrstvy kreslí chromatidy v pořadí, v jakém je dodá rozvržení – „vpředu“ je proto vždy ta pozdější.
 */
export function flipRoles(step: number, before: LabState, after: LabState, trace: MeiosisTrace): Record<string, FlipRole> {
  const out: Record<string, FlipRole> = {};
  if (step === 4) {
    after.orientI.forEach((o, i) => {
      if (o === before.orientI[i]) return;
      out[`c${i}-0`] = out[`c${i}-1`] = out[`k${i}-A`] = 'back';
      out[`c${i}-2`] = out[`c${i}-3`] = out[`k${i}-B`] = 'front';
      for (const ch of after.chiasmata[i] ?? []) out[`m${i}-${ch.pos.toFixed(4)}-${ch.a}${ch.b}`] = 'fade';
    });
  } else if (step === 7) {
    ([0, 1] as const).forEach((cell) =>
      after.orientII[cell].forEach((o, i) => {
        if (o === before.orientII[cell][i]) return;
        const [x, y] = trace.afterMeiosisI[cell][i];
        // nová dvojice [nižší u, vyšší u]; první z nich se kreslí dřív, tedy „vzadu“
        out[`c${i}-${o ? x : y}`] = 'back';
        out[`c${i}-${o ? y : x}`] = 'front';
      }),
    );
  }
  return out;
}

/** Přepočet bodu ve viewBoxu na místo na chromozomu (0…1) pro bivalent v kroku crossing-overu. */
export function posOnBivalent(g: LabGeom, b: BivalentFrame, x: number, y: number): number {
  const [, v] = g.axis === 'x' ? [x, y] : [y, x];
  const p = LAB_PAIRS[b.pair];
  return p.cen + (v - b.vCen) / (g.L[b.pair] * b.scale);
}

/** Bod ve viewBoxu pro místo pos na bivalentu (pro vodítko při najetí myší). */
export function bivalentPoint(g: LabGeom, b: BivalentFrame, pos: number, uOffset = 0): [number, number] {
  const p = LAB_PAIRS[b.pair];
  return toXY(g.axis, b.u + uOffset * b.scale, b.vCen + (pos - p.cen) * g.L[b.pair] * b.scale);
}
