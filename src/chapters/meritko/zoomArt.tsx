/**
 * Kresby osmi úrovní zoomu. Každá úroveň se kreslí do vlastního rámu 480 × 320 jednotek;
 * výška rámu odpovídá skutečné výšce záběru (viz LEVEL_FRAME_M). Úroveň n+1 leží v rámečku
 * `focus` úrovně n – kromě skoku z člověka na buňky ve správném poměru, takže zoom navazuje.
 */
import { memo } from 'react';
import { ChromosomeGlyph } from '@/components';
import { complement } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { solid } from '@/lib/genetics/meiosis';
import { createRng } from '@/lib/random';
import human from './human.webp';
import s from './meritko.module.css';

export const FRAME_W = 480;
export const FRAME_H = 320;
const CX = FRAME_W / 2;
const CY = FRAME_H / 2;

export interface Focus {
  x: number;
  y: number;
  /** výška rámečku; šířka = 1,5 × h */
  h: number;
}

export interface ArtProps {
  /** kolik jednotek scény připadá na 1 px obrazovky (pro stálou velikost popisků) */
  k: number;
}

type Pt = [number, number];

// ───────────────────────── společné drobnosti ─────────────────────────

type Anchor = 'start' | 'middle' | 'end';

interface CompactLabel {
  x?: number;
  y?: number;
  anchor?: Anchor;
  text?: string;
  hide?: boolean;
}

/** Úzká obrazovka: popisky jsou vůči kresbě větší, proto mají vlastní (kratší) variantu. */
export const isCompact = (k: number) => k > 1.25;

/**
 * Popisek s odkazovou čarou; velikost písma i tloušťka čar jsou stálé v px.
 * Čára začíná u nejbližšího okraje textu (šířku textu odhadujeme podle počtu znaků).
 */
function Label({
  k,
  x,
  y,
  to,
  anchor = 'start',
  children,
  size = 13.5,
  compact,
}: {
  k: number;
  x: number;
  y: number;
  to?: Pt | readonly Pt[];
  anchor?: Anchor;
  children: string;
  size?: number;
  compact?: CompactLabel;
}) {
  const c = isCompact(k) ? compact : undefined;
  if (c?.hide) return null;
  const text = c?.text ?? children;
  const lx = c?.x ?? x;
  const ly = c?.y ?? y;
  const la = c?.anchor ?? anchor;
  const fs = (isCompact(k) ? size * 0.9 : size) * k;
  const w = text.length * fs * 0.54;
  const left = la === 'start' ? lx : la === 'end' ? lx - w : lx - w / 2;
  const right = left + w;
  const targets: readonly Pt[] = to ? (Array.isArray(to[0]) ? (to as readonly Pt[]) : [to as Pt]) : [];
  const start = ([tx, ty]: Pt): Pt => {
    const sx = Math.max(left + 3 * k, Math.min(right - 3 * k, tx));
    if (ty < ly - fs * 0.8) return [sx, ly - fs * 0.92];
    if (ty > ly + fs * 0.2) return [sx, ly + fs * 0.32];
    return [tx < left ? left - 3 * k : right + 3 * k, ly - fs * 0.32];
  };
  return (
    <g className={s.artLabel}>
      {targets.map((tg, i) => {
        const [sx, sy] = start(tg);
        return (
          <g key={i}>
            <line x1={sx} y1={sy} x2={tg[0]} y2={tg[1]} strokeWidth={1.2 * k} className={s.leader} />
            <circle cx={tg[0]} cy={tg[1]} r={2.2 * k} className={s.leaderDot} />
          </g>
        );
      })}
      <text x={lx} y={ly} fontSize={fs} textAnchor={la} strokeWidth={3.2 * k} className={s.labelText}>
        {text}
      </text>
    </g>
  );
}

// Jeden světelný zdroj pro všechny vrstvy. Přechody jsou v defs scény,
// takže ani při současném vykreslení dvou úrovní nevzniknou duplicitní ID.
const particles = (() => {
  const rng = createRng(42);
  return Array.from({ length: 118 }, () => ({
    cx: rng.next() * FRAME_W,
    cy: rng.next() * FRAME_H,
    r: 0.3 + Math.pow(rng.next(), 4) * 2,
    opacity: 0.06 + rng.next() * 0.25,
  }));
})();

export const ZoomGradients = memo(function ZoomGradients() {
  return (
    <>
      <radialGradient id="zoom-field" r="72%">
        <stop stopColor="#064f59" />
        <stop offset="1" stopColor="#01131f" />
      </radialGradient>
      <radialGradient id="zoom-cell" r="60%" cx="44%" cy="42%">
        <stop stopColor="#106777" />
        <stop offset=".7" stopColor="#074858" />
        <stop offset=".93" stopColor="#0d5364" />
        <stop offset="1" stopColor="#2c8990" />
      </radialGradient>
      <radialGradient id="zoom-nucleus" r="70%" cx="30%" cy="27%">
        <stop stopColor="#84ffdf" />
        <stop offset=".55" stopColor="#2bb8b6" />
        <stop offset="1" stopColor="#12546e" />
      </radialGradient>
      <radialGradient id="zoom-rbc">
        <stop stopColor="#9b2848" />
        <stop offset=".72" stopColor="#ff8793" />
        <stop offset="1" stopColor="#da395d" />
      </radialGradient>
      <linearGradient id="zoom-chromatid">
        <stop stopColor="#b43270" />
        <stop offset=".24" stopColor="#f76794" />
        <stop offset=".42" stopColor="#ff8daf" />
        <stop offset=".74" stopColor="#e05185" />
        <stop offset="1" stopColor="#9b2357" />
      </linearGradient>
      <linearGradient id="zoom-fiber" x2="0" y2="1">
        <stop stopColor="#ffaec5" />
        <stop offset=".55" stopColor="var(--origin-mom)" />
        <stop offset="1" stopColor="#be3f77" />
      </linearGradient>
      <linearGradient id="zoom-strand" x2="0" y2="1">
        <stop stopColor="#f4f4ff" />
        <stop offset=".35" stopColor="#c0c2e3" />
        <stop offset="1" stopColor="#888bb7" />
      </linearGradient>
      <g id="zoom-field-lights" fill="#b9fff0">
        {particles.map((particle, i) => <circle key={i} {...particle} />)}
      </g>
    </>
  );
});

function Frame() {
  return (
    <>
      <rect width={FRAME_W} height={FRAME_H} fill="url(#zoom-field)" />
      <use href="#zoom-field-lights" />
    </>
  );
}

/** Lomená čára jako hladká křivka (Catmull-Rom → Bézier). */
function smoothPath(pts: readonly Pt[], closed = false): string {
  if (pts.length < 2) return '';
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const [x2, y2] = p[i + 1];
    const [x3, y3] = p[i + 2];
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return closed ? `${d} Z` : d;
}

const polygon = (pts: readonly Pt[]) => `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')} Z`;

// ───────────────────────── 0 · člověk ─────────────────────────
// Rám 2,2 m vysoký → 145,5 jednotky na metr; postava 1,7 m = 247 jednotek.

export const HUMAN_FOCUS: Focus = { x: 292, y: 165, h: 31 };

export const HumanArt = memo(function HumanArt({ k }: ArtProps) {
  return (
    <g>
      <defs>
        <radialGradient id="zoom-portrait-edge" cy=".49" r=".49">
          <stop offset=".91" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="zoom-portrait-mask">
          <rect x={40} y={32} width={400} height={267} fill="url(#zoom-portrait-edge)" />
        </mask>
      </defs>
      <rect width={FRAME_W} height={FRAME_H} fill="#021b26" />
      <use href="#zoom-field-lights" />
      {/* Postava měří 949 z 1024 px zdrojové ilustrace. */}
      <image href={human} x={40} y={32} width={400} height={267} mask="url(#zoom-portrait-mask)" />
      <g className={s.labels}>
        <g stroke="#9eebe2" strokeWidth={k} fill="none">
          <path d="M125 37 V284 M118 37 H132 M118 284 H132" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} opacity=".6" d={`M125 ${37 + (i + 1) * 247 / 17} h${i % 5 === 4 ? 7 : 3.5}`} />
          ))}
        </g>
        <Label k={k} x={114} y={161 + 4 * k} anchor="end">
          ≈ 1,7 m
        </Label>
        {/* obecný kousek tkáně: v kůži by vlásečnice mezi buňkami nebyla (pokožka je bez cév) */}
        <Label k={k} x={338} y={104} to={[285, 148]} compact={{ x: 427, y: 80, anchor: 'end', text: 'tkáň' }}>
          kousek tkáně
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 1 · tkáň a buňky ─────────────────────────
// Rám 80 µm → 4 jednotky na µm. Buňky ≈ 19 × 22 µm, jádra ≈ 6 µm.

const HEX_R = 44;
const HEX_W = Math.sqrt(3) * HEX_R;
const GRID_OX = CX - HEX_W * 3;
const GRID_OY = CY - 1.5 * HEX_R * 2;

interface TissueCell {
  id: string;
  cx: number;
  cy: number;
  poly: Pt[];
  nucleus: { x: number; y: number; rx: number; ry: number; rot: number };
  chosen: boolean;
}

function buildTissue(): TissueCell[] {
  const jitter = new Map<string, Pt>();
  const jit = (x: number, y: number): Pt => {
    const key = `${Math.round(x)},${Math.round(y)}`;
    let j = jitter.get(key);
    if (!j) {
      const seed = (Math.round(x) * 73856093) ^ (Math.round(y) * 19349663);
      const rng = createRng(seed >>> 0);
      j = [(rng.next() - 0.5) * 12, (rng.next() - 0.5) * 12];
      jitter.set(key, j);
    }
    return [x + j[0], y + j[1]];
  };
  const cells: TissueCell[] = [];
  const rng = createRng(77);
  for (let row = -1; row <= 5; row++) {
    for (let col = -1; col <= 7; col++) {
      const cx = GRID_OX + HEX_W * (col + (row & 1 ? 0.5 : 0));
      const cy = GRID_OY + 1.5 * HEX_R * row;
      if (cx < -60 || cx > FRAME_W + 60 || cy < -60 || cy > FRAME_H + 60) continue;
      const poly: Pt[] = [];
      for (let j = 0; j < 6; j++) {
        const a = ((-90 + 60 * j) * Math.PI) / 180;
        poly.push(jit(cx + HEX_R * Math.cos(a), cy + HEX_R * Math.sin(a)));
      }
      const chosen = row === 2 && col === 3;
      cells.push({
        id: `${row}:${col}`,
        cx,
        cy,
        poly,
        chosen,
        nucleus: chosen
          ? { x: cx, y: cy, rx: 12, ry: 12, rot: 0 }
          : {
              x: cx + (rng.next() - 0.5) * 12,
              y: cy + (rng.next() - 0.5) * 12,
              rx: 11.5 + rng.next() * 3,
              ry: 10 + rng.next() * 2.5,
              rot: rng.next() * 180,
            },
      });
    }
  }
  return cells;
}

const TISSUE = buildTissue();
const CHOSEN_CELL = TISSUE.find((c) => c.chosen)!;
export const TISSUE_FOCUS: Focus = { x: CHOSEN_CELL.cx, y: CHOSEN_CELL.cy, h: 60 };

const CAPILLARY = 'M -20 236 C 60 226, 120 262, 190 300 S 260 350, 300 360';
const RBCS: { x: number; y: number; rot: number }[] = [
  { x: 36, y: 236, rot: -6 },
  { x: 100, y: 254, rot: 22 },
  { x: 160, y: 284, rot: 32 },
];

export const TissueArt = memo(function TissueArt({ k }: ArtProps) {
  return (
    <g>
      <Frame />
      {/* tloušťku stěn při přibližování k jádru ztenčuje ZoomJourney (--tissue-wall), aby navázala na kresbu jádra */}
      {TISSUE.map((c) => (
        <path key={c.id} d={polygon(c.poly)} strokeLinejoin="round" className={s.cell} style={{ strokeWidth: 'var(--tissue-wall, 2.2px)' }} />
      ))}
      <use href="#zoom-field-lights" />
      {TISSUE.map((c) => (
        <g key={c.id} transform={`rotate(${c.nucleus.rot} ${c.nucleus.x} ${c.nucleus.y})`}>
          <ellipse cx={c.nucleus.x} cy={c.nucleus.y} rx={c.nucleus.rx} ry={c.nucleus.ry} className={s.nucleus} />
          <circle cx={c.nucleus.x + 2.5} cy={c.nucleus.y - 1.5} r={2.6} className={s.nucleolus} />
        </g>
      ))}
      {/* vlásečnice s červenými krvinkami */}
      <path d={CAPILLARY} fill="none" strokeWidth={40} strokeLinecap="round" stroke="#f5919e" />
      <path d={CAPILLARY} fill="none" strokeWidth={36} strokeLinecap="round" stroke="#71354b" />
      {RBCS.map((r, i) => (
        <g key={i} transform={`rotate(${r.rot} ${r.x} ${r.y})`}>
          <ellipse cx={r.x} cy={r.y} rx={15} ry={11.5} strokeWidth={1.4} className={s.rbc} />
        </g>
      ))}
      <g className={s.labels}>
        <Label k={k} x={465} y={40} anchor="end" to={[CHOSEN_CELL.cx + 52, CHOSEN_CELL.cy - 74]} compact={{ text: 'buňka ≈ 20 µm' }}>
          jedna buňka ≈ 20 µm
        </Label>
        <Label k={k} x={392} y={250} to={[CHOSEN_CELL.cx + HEX_W - 4, CHOSEN_CELL.cy + 4]}>
          jádro
        </Label>
        <Label k={k} x={196} y={300} to={[170, 286]} anchor="start" compact={{ text: 'krvinky bez jádra' }}>
          červené krvinky: bez jádra
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 2 · jádro ─────────────────────────
// Rám 15 µm → 21,3 jednotky na µm; jádro o průměru 6 µm má poloměr 64.

const L2_SCALE = FRAME_H / TISSUE_FOCUS.h;
const toL2 = ([x, y]: Pt): Pt => [(x - TISSUE_FOCUS.x) * L2_SCALE + CX, (y - TISSUE_FOCUS.y) * L2_SCALE + CY];
const NUC_R = 64;

interface Territory {
  d: string;
  origin: 'mom' | 'dad';
}

function buildTerritories(): Territory[] {
  const rng = createRng(46);
  const centers: Pt[] = [];
  let guard = 0;
  while (centers.length < 46 && guard++ < 6000) {
    const r = Math.sqrt(rng.next()) * (NUC_R - 11);
    const a = rng.next() * Math.PI * 2;
    const p: Pt = [CX + r * Math.cos(a), CY + r * Math.sin(a)];
    const nucleolusClear = Math.hypot(p[0] - (CX + 16), p[1] - (CY - 10)) > 17;
    if (nucleolusClear && centers.every((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) > 12.5)) centers.push(p);
  }
  return centers.map((c, i) => {
    const pts: Pt[] = [];
    let x = c[0];
    let y = c[1];
    let dir = rng.next() * Math.PI * 2;
    for (let j = 0; j < 15; j++) {
      pts.push([x, y]);
      dir += (rng.next() - 0.5) * 2.2;
      let nx = x + Math.cos(dir) * 3.4;
      let ny = y + Math.sin(dir) * 3.4;
      // drž vlákno u středu jeho oblasti a uvnitř jádra
      const dc = Math.hypot(nx - c[0], ny - c[1]);
      if (dc > 8) {
        nx = c[0] + ((nx - c[0]) / dc) * 8;
        ny = c[1] + ((ny - c[1]) / dc) * 8;
        dir += Math.PI * 0.6;
      }
      const dn = Math.hypot(nx - CX, ny - CY);
      if (dn > NUC_R - 5) {
        nx = CX + ((nx - CX) / dn) * (NUC_R - 5);
        ny = CY + ((ny - CY) / dn) * (NUC_R - 5);
      }
      x = nx;
      y = ny;
    }
    return { d: smoothPath(pts), origin: i % 2 ? 'dad' : 'mom' };
  });
}

const TERRITORIES = buildTerritories();
const L2_CELLS = TISSUE.map((c) => ({ id: c.id, d: polygon(c.poly.map(toL2)) }));
/** stěny buněk v kresbě jádra (jednotky jádra) */
const L2_WALL = 6;
/** tloušťka stěn tkáně, která při přiblížení přesně navazuje na stěny v kresbě jádra */
export const TISSUE_WALL_MATCH = L2_WALL / L2_SCALE;
export const NUCLEUS_FOCUS: Focus = { x: CX, y: CY, h: 107 };

export const NucleusArt = memo(function NucleusArt({ k }: ArtProps) {
  const pores = Array.from({ length: 24 }, (_, i) => (i * 15 * Math.PI) / 180);
  return (
    <g>
      <Frame />
      {L2_CELLS.map((c) => (
        <path key={c.id} d={c.d} strokeWidth={L2_WALL} strokeLinejoin="round" className={s.cell} />
      ))}
      <use href="#zoom-field-lights" />
      <circle cx={CX} cy={CY} r={NUC_R} className={s.nucleusBig} />
      <ellipse cx={CX + 16} cy={CY - 10} rx={14} ry={11} className={s.nucleolusBig} />
      {TERRITORIES.map((t, i) => (
        <path key={i} d={t.d} fill="none" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: t.origin === 'mom' ? 'var(--origin-mom)' : 'var(--origin-dad)' }} className={s.territory} />
      ))}
      <circle cx={CX} cy={CY} r={NUC_R} fill="none" strokeWidth={2.6} style={{ stroke: 'var(--ink-2)' }} />
      <circle cx={CX} cy={CY} r={NUC_R - 3.4} fill="none" strokeWidth={1} style={{ stroke: 'var(--ink-3)' }} />
      {pores.map((a, i) => (
        <circle key={i} cx={CX + (NUC_R - 1.7) * Math.cos(a)} cy={CY + (NUC_R - 1.7) * Math.sin(a)} r={1.9} style={{ fill: 'var(--surface-2)' }} />
      ))}
      <g className={s.labels}>
        <Label k={k} x={320} y={52} to={[CX + 44, CY - 46]}>
          jaderný obal
        </Label>
        <Label k={k} x={140} y={276} to={[CX - 34, CY + 34]} anchor="start" compact={{ x: 470, y: 304, anchor: 'end', text: '46 chromozomů' }}>
          46 chromozomů, rozvolněných
        </Label>
        <Label k={k} x={92} y={60} to={[CX + 6, CY - 16]} anchor="start">
          jadérko
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 3 · chromozom při dělení ─────────────────────────
// Rám 5 µm → 64 jednotek na µm. Chromozom ≈ 3,4 µm dlouhý, chromatida ≈ 0,6 µm široká.

const CHR_LEN = 218;
const CHR_W = 36;
const CHR_CEN = 0.36;
const CHR_SPLAY = 5;
const CHR_Y = CY - CHR_LEN * (0.5 - CHR_CEN);
const CHR_GAP = Math.max(1, CHR_W * 0.14);
const CHR_OFF = CHR_W / 2 + CHR_GAP / 2;

/** bod na ose chromatidy i (0 levá, 1 pravá) ve vzdálenosti d od centromery (d < 0 = raménko p) */
function chromatidAxis(i: 0 | 1, d: number, side = 0): Pt {
  const sign = i === 0 ? -1 : 1;
  const arm = d < 0 ? 'p' : 'q';
  const deg = arm === 'p' ? sign * CHR_SPLAY : -sign * CHR_SPLAY;
  const a = (deg * Math.PI) / 180;
  const lx = side;
  const ly = d;
  const rx = lx * Math.cos(a) - ly * Math.sin(a);
  const ry = lx * Math.sin(a) + ly * Math.cos(a);
  return [CX + sign * CHR_OFF + rx, CHR_Y + ry];
}

export const CHROMOSOME_FOCUS: Focus = (() => {
  const [x, y] = chromatidAxis(0, 70);
  return { x, y, h: 38.4 };
})();

function buildFuzz(): { x: number; y: number; rx: number; rot: number }[] {
  const rng = createRng(9);
  const out: { x: number; y: number; rx: number; rot: number }[] = [];
  const pLen = CHR_LEN * CHR_CEN;
  const qLen = CHR_LEN * (1 - CHR_CEN);
  for (const i of [0, 1] as const) {
    for (const edge of [-1, 1]) {
      for (let d = -pLen + 10; d < qLen - 8; d += 3.4 + rng.next() * 3.4) {
        if (Math.abs(d) < 10) continue;
        const len = 3 + rng.next() * 3.2;
        const [x0, y0] = chromatidAxis(i, d, edge * (CHR_W / 2 - 1));
        const [x1, y1] = chromatidAxis(i, d + (rng.next() - 0.5) * 3, edge * (CHR_W / 2 - 1 + len * 2));
        out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: len, rot: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI });
      }
    }
  }
  return out;
}

const FUZZ = buildFuzz();

export const ChromosomeArt = memo(function ChromosomeArt({ k }: ArtProps) {
  return (
    <g>
      <Frame />
      <g className={s.fuzz} aria-hidden="true">
        {FUZZ.map((f, i) => (
          <ellipse key={i} cx={f.x} cy={f.y} rx={f.rx} ry={1.6} transform={`rotate(${f.rot.toFixed(1)} ${f.x.toFixed(1)} ${f.y.toFixed(1)})`} fill="none" strokeWidth={1.3} style={{ stroke: 'var(--origin-mom)' }} />
        ))}
      </g>
      <ChromosomeGlyph colors={{ mom: 'url(#zoom-chromatid)' }} chromatids={[solid('mom'), solid('mom')]} centromere={CHR_CEN} length={CHR_LEN} width={CHR_W} x={CX} y={CHR_Y} splay={CHR_SPLAY} bands="meritko-chr" />
      <g className={s.labels}>
        <Label k={k} x={CX} y={306} to={[chromatidAxis(0, 116, -8), chromatidAxis(1, 116, 8)]} anchor="middle">
          sesterské chromatidy
        </Label>
        <Label k={k} x={318} y={56} to={[CX + 4, CHR_Y]} anchor="start">
          centromera
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 4 · chromatin – smyčky ─────────────────────────
// Rám 600 nm → 0,53 jednotky na nm. Smyčky sahají ~300 nm od osy chromatidy.

interface Loop {
  d: string;
  opacity: number;
  /** nejvzdálenější bod smyčky od osy */
  tip: Pt;
}

const LOOP_FOCUS_PATH = 'M 240 148 C 290 136, 352 136, 392 139 C 408 141, 408 156, 392 158 C 352 162, 290 162, 240 155';

function buildLoops(): Loop[] {
  const rng = createRng(4);
  const loops: Loop[] = [];
  for (let j = 0; j < 44; j++) {
    const side = j % 2 ? 1 : -1;
    const y0 = -10 + j * 7.8 + (rng.next() - 0.5) * 5;
    if (side === 1 && y0 > 124 && y0 < 176) continue; // místo pro smyčku pod rámečkem
    const ang = ((rng.next() - 0.5) * 56 * Math.PI) / 180;
    const len = 95 + rng.next() * 70;
    const w = 3.5 + rng.next() * 4;
    const dx = Math.cos(ang) * side;
    const dy = Math.sin(ang);
    const px = -dy;
    const py = dx;
    const ax = CX;
    const ay = y0;
    const tx = ax + dx * len;
    const ty = ay + dy * len;
    const d = [
      `M ${ax} ${ay.toFixed(1)}`,
      `C ${(ax + dx * len * 0.55 + px * w).toFixed(1)} ${(ay + dy * len * 0.55 + py * w).toFixed(1)}, ${(tx + px * w * 1.3).toFixed(1)} ${(ty + py * w * 1.3).toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`,
      `C ${(tx - px * w * 1.3).toFixed(1)} ${(ty - py * w * 1.3).toFixed(1)}, ${(ax + dx * len * 0.55 - px * w).toFixed(1)} ${(ay + dy * len * 0.55 - py * w).toFixed(1)}, ${ax} ${(ay + 5).toFixed(1)}`,
    ].join(' ');
    loops.push({ d, opacity: 0.45 + rng.next() * 0.5, tip: [tx, ty] });
  }
  return loops;
}

const LOOPS = buildLoops();
/** špička levé smyčky poblíž (120, 110) – cíl popisku „smyčky DNA“ */
const LOOP_LABEL_TIP: Pt = LOOPS.filter((l) => l.tip[0] < CX).reduce((best, l) =>
  Math.hypot(l.tip[0] - 110, l.tip[1] - 110) < Math.hypot(best.tip[0] - 110, best.tip[1] - 110) ? l : best,
).tip;
export const LOOPS_FOCUS: Focus = { x: 322, y: 138.5, h: 32 };

export const LoopsArt = memo(function LoopsArt({ k }: ArtProps) {
  return (
    <g>
      <Frame />
      {[...LOOPS, { d: LOOP_FOCUS_PATH, opacity: 1 }].map((l, i) => (
        <g key={i} fill="none" stroke="url(#zoom-fiber)" opacity={l.opacity}>
          <path d={l.d} strokeWidth={1.6} />
          <path d={l.d} strokeWidth={5.6} strokeLinecap="round" strokeDasharray=".2 6" />
        </g>
      ))}
      <line x1={CX} y1={-10} x2={CX} y2={FRAME_H + 10} strokeWidth={9} strokeLinecap="round" style={{ stroke: 'var(--ink-3)', opacity: 0.35 }} />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={CX - 6} y={4 + i * 22} width={12} height={7} rx={3.5} style={{ fill: 'var(--ink-2)', opacity: 0.55 }} />
      ))}
      <g className={s.labels}>
        <Label k={k} x={16} y={LOOP_LABEL_TIP[1] - 22} to={[LOOP_LABEL_TIP[0] + 4, LOOP_LABEL_TIP[1]]} anchor="start">
          smyčky DNA
        </Label>
        <Label k={k} x={464} y={300} to={[CX + 4, 266]} anchor="end" compact={{ text: 'bílkovinná osa' }}>
          bílkoviny drží smyčky u osy
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 5 · nukleozomy ─────────────────────────
// Rám 60 nm → 5,33 jednotky na nm. Nukleozom ≈ 11 nm (≈ 60 jednotek), DNA 2 nm (≈ 10,7).

const NUC_CORES: Pt[] = [
  [40, 150],
  [140, 170],
  [290, 150],
  [392, 170],
  [494, 150],
];
const DNA_W = 10.7;
export const NUCLEOSOME_FOCUS: Focus = { x: 215, y: 160, h: 43 };

function nucleosomeThread(): string {
  // vstup vlevo dole, výstup vpravo nahoře u každé cívky; spojovací DNA mezi nimi
  let d = `M -30 ${NUC_CORES[0][1] + 10}`;
  NUC_CORES.forEach(([cx, cy], i) => {
    const inX = cx - 28;
    const inY = cy + 10;
    if (i === 0) d += ` L ${inX} ${inY}`;
    else {
      const [px, py] = NUC_CORES[i - 1];
      const ox = px + 28;
      const oy = py - 10;
      d += ` M ${ox} ${oy} C ${ox + 22} ${oy}, ${inX - 22} ${inY}, ${inX} ${inY}`;
    }
  });
  return d;
}

const THREAD = nucleosomeThread();

function Nucleosome({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      {/* zadní část ovinuté DNA */}
      <ellipse cx={cx} cy={cy} rx={28} ry={24} fill="none" strokeWidth={DNA_W} style={{ stroke: 'var(--origin-mom)', opacity: 0.38 }} />
      {/* cívka z osmi histonů */}
      <circle cx={cx} cy={cy} r={22} strokeWidth={1.6} className={s.histone} />
      {[
        [-7.5, -7.5],
        [7.5, -7.5],
        [-7.5, 7.5],
        [7.5, 7.5],
      ].map(([dx, dy], i) => (
        <circle key={i} cx={cx + dx} cy={cy + dy} r={8.6} className={s.histoneLobe} />
      ))}
      {/* přední průchody DNA: necelé dvě otáčky */}
      <path d={`M ${cx - 28} ${cy + 10} C ${cx - 14} ${cy + 26}, ${cx + 18} ${cy + 8}, ${cx + 28} ${cy - 4}`} fill="none" strokeWidth={DNA_W} strokeLinecap="round" className={s.dnaFront} />
      <path d={`M ${cx - 28} ${cy - 2} C ${cx - 14} ${cy + 12}, ${cx + 18} ${cy - 8}, ${cx + 28} ${cy - 10}`} fill="none" strokeWidth={DNA_W} strokeLinecap="round" className={s.dnaFront} />
    </g>
  );
}

export const NucleosomeArt = memo(function NucleosomeArt({ k }: ArtProps) {
  const [c2x, c2y] = NUC_CORES[2];
  return (
    <g>
      <Frame />
      <g style={{ opacity: 0.22 }}>
        <g transform="translate(-60 -96) scale(0.8)">
          <path d={THREAD} fill="none" strokeWidth={DNA_W} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
          {NUC_CORES.map(([x, y], i) => (
            <Nucleosome key={i} cx={x} cy={y} />
          ))}
        </g>
        <g transform="translate(120 236) scale(0.8)">
          <path d={THREAD} fill="none" strokeWidth={DNA_W} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
          {NUC_CORES.map(([x, y], i) => (
            <Nucleosome key={i} cx={x} cy={y} />
          ))}
        </g>
      </g>
      <path d={THREAD} fill="none" strokeWidth={DNA_W + 2} strokeLinecap="round" style={{ stroke: 'var(--ink)', opacity: 0.18 }} />
      <path d={THREAD} fill="none" strokeWidth={DNA_W} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
      {NUC_CORES.map(([x, y], i) => (
        <Nucleosome key={i} cx={x} cy={y} />
      ))}
      <g className={s.labels}>
        <g strokeWidth={1.3 * k} style={{ stroke: 'var(--ink-3)' }}>
          <line x1={c2x - 30} y1={c2y - 44} x2={c2x + 30} y2={c2y - 44} />
          <line x1={c2x - 30} y1={c2y - 50} x2={c2x - 30} y2={c2y - 38} />
          <line x1={c2x + 30} y1={c2y - 50} x2={c2x + 30} y2={c2y - 38} />
        </g>
        <Label k={k} x={c2x} y={c2y - 54} anchor="middle">
          nukleozom ≈ 11 nm
        </Label>
        <Label k={k} x={300} y={268} to={[392 - 4, 178]} anchor="start" compact={{ x: 450, y: 262, anchor: 'end', text: '8 histonů' }}>
          cívka z 8 histonů
        </Label>
        <Label k={k} x={60} y={252} to={[200, 162]} anchor="start" compact={{ x: 128, y: 242 }}>
          spojovací DNA
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 6 · dvoušroubovice ─────────────────────────
// Rám 8 nm → 40 jednotek na nm: průměr 2 nm = 80, otáčka 10,5 × 0,34 nm ≈ 3,57 nm = 143.

export const HELIX_SEQ = HBB_CDS.slice(0, 36);
const H_X0 = 6;
const H_DX = 13.6; // 0,34 nm
const H_R = 40;
const H_PITCH = H_DX * 10.5;
const H_PHASE = 0.4 * 2 * Math.PI; // posun druhého vlákna → malý a velký žlábek
export const HELIX_WINDOW: [number, number] = [13, 25]; // páry bází, které ukazuje další úroveň
export const HELIX_FOCUS: Focus = { x: H_X0 + ((HELIX_WINDOW[0] + HELIX_WINDOW[1] - 1) / 2) * H_DX, y: CY, h: 120 };

const BASE_VAR: Record<string, string> = { A: 'var(--base-a)', C: 'var(--base-c)', G: 'var(--base-g)', T: 'var(--base-t)' };
const BASE_INK: Record<string, string> = { A: 'var(--base-a-ink)', C: 'var(--base-c-ink)', G: 'var(--base-g-ink)', T: 'var(--base-t-ink)' };

function helixY(x: number, phase: number) {
  const a = ((x - H_X0) / H_PITCH) * 2 * Math.PI + phase;
  return { y: CY + H_R * Math.sin(a), z: Math.cos(a) };
}

function strandSegments(phase: number): { front: string[]; back: string[] } {
  const front: string[] = [];
  const back: string[] = [];
  let cur: Pt[] = [];
  let curFront: boolean | null = null;
  const flush = () => {
    if (cur.length > 1 && curFront !== null) (curFront ? front : back).push(`M ${cur.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')}`);
  };
  for (let x = -10; x <= FRAME_W + 10; x += 2) {
    const { y, z } = helixY(x, phase);
    const isFront = z >= 0;
    if (curFront !== null && isFront !== curFront) {
      cur.push([x, y]);
      flush();
      cur = [[x, y]];
    } else cur.push([x, y]);
    curFront = isFront;
  }
  flush();
  return { front, back };
}

const STRAND_A = strandSegments(0);
const STRAND_B = strandSegments(H_PHASE);

export const HelixArt = memo(function HelixArt({ k }: ArtProps) {
  const rungs = [...HELIX_SEQ].map((b, i) => {
    const x = H_X0 + i * H_DX;
    const a = helixY(x, 0);
    const bb = helixY(x, H_PHASE);
    return { b, x, y1: a.y, y2: bb.y, depth: (a.z + bb.z) / 2 };
  });
  const turnX = H_X0 + 1.5 * H_DX;
  return (
    <g>
      <Frame />
      {STRAND_A.back.concat(STRAND_B.back).map((d, i) => (
        <path key={`b${i}`} d={d} fill="none" strokeWidth={9} strokeLinecap="round" style={{ stroke: 'var(--backbone)', opacity: 0.42 }} />
      ))}
      {rungs.map((r, i) => {
        const mid = (r.y1 + r.y2) / 2;
        const op = 0.55 + 0.45 * Math.max(0, r.depth + 0.4);
        return (
          <g key={i} style={{ opacity: Math.min(1, op) }}>
            <line x1={r.x} y1={r.y1} x2={r.x} y2={mid} strokeWidth={7} style={{ stroke: BASE_VAR[r.b] }} />
            <line x1={r.x} y1={mid} x2={r.x} y2={r.y2} strokeWidth={7} style={{ stroke: BASE_VAR[complement(r.b)] }} />
          </g>
        );
      })}
      {STRAND_A.front.concat(STRAND_B.front).map((d, i) => (
        <path key={`f${i}`} d={d} fill="none" strokeWidth={9} strokeLinecap="round" stroke="url(#zoom-strand)" />
      ))}
      <g className={s.labels}>
        <g strokeWidth={1.3 * k} style={{ stroke: 'var(--ink-3)' }}>
          <line x1={turnX} y1={88} x2={turnX + H_PITCH} y2={88} />
          <line x1={turnX} y1={82} x2={turnX} y2={94} />
          <line x1={turnX + H_PITCH} y1={82} x2={turnX + H_PITCH} y2={94} />
          <line x1={466} y1={CY - H_R} x2={466} y2={CY + H_R} />
          <line x1={460} y1={CY - H_R} x2={472} y2={CY - H_R} />
          <line x1={460} y1={CY + H_R} x2={472} y2={CY + H_R} />
        </g>
        <Label k={k} x={turnX} y={76} anchor="start" compact={{ x: turnX, anchor: 'start', text: '1 otáčka ≈ 3,5 nm' }}>
          1 otáčka ≈ 10,5 páru bází ≈ 3,5 nm
        </Label>
        <Label k={k} x={472} y={CY - H_R - 12} anchor="end" compact={{ hide: true }}>
          průměr 2 nm
        </Label>
        <Label k={k} x={150} y={262} to={[H_X0 + 9 * H_DX, CY + 26]} anchor="start">
          páry bází
        </Label>
        <Label k={k} x={300} y={262} to={[H_X0 + 24.2 * H_DX, CY + 36]} anchor="start" compact={{ x: 330, text: 'kostra' }}>
          kostra: cukr a fosfát
        </Label>
      </g>
    </g>
  );
});

// ───────────────────────── 7 · páry bází ─────────────────────────
// Rám 3 nm → 107 jednotek na nm: sousední páry 0,34 nm = 36, vlákna ~2 nm od sebe.

const BP_SEQ = HELIX_SEQ.slice(HELIX_WINDOW[0], HELIX_WINDOW[1]);
/** index páru, kde by záměna A→T způsobila srpkovitou anémii (HBB c.20A>T) */
export const SICKLE_INDEX = 19 - HELIX_WINDOW[0];
const BP_DX = 0.34 * (FRAME_H / 3);
const BP_TOP = 58;
const BP_BOT = 262;
const isPurine = (b: string) => b === 'A' || b === 'G';

export const BasePairsArt = memo(function BasePairsArt({ k }: ArtProps) {
  const n = BP_SEQ.length;
  const x0 = CX - ((n - 1) / 2) * BP_DX;
  const gap = 16;
  const span = BP_BOT - BP_TOP - 12;
  return (
    <g>
      <Frame />
      {[...BP_SEQ].map((b, i) => {
        const x = x0 + i * BP_DX;
        const c = complement(b);
        const topLen = (span - gap) * (isPurine(b) ? 0.56 : 0.44);
        const yTop = BP_TOP + 6;
        const yMidA = yTop + topLen;
        const yMidB = yMidA + gap;
        const yBot = BP_BOT - 6;
        const bonds = b === 'A' || b === 'T' ? 2 : 3;
        return (
          <g key={i}>
            {i === SICKLE_INDEX && <rect x={x - 17} y={BP_TOP - 4} width={34} height={BP_BOT - BP_TOP + 8} rx={8} fill="#ffda5866" stroke="#ffe985" strokeWidth={2.2 * k} />}
            <rect x={x - 12} y={yTop} width={24} height={yMidA - yTop} rx={5} style={{ fill: BASE_VAR[b] }} />
            <rect x={x - 12} y={yMidB} width={24} height={yBot - yMidB} rx={5} style={{ fill: BASE_VAR[c] }} />
            {Array.from({ length: bonds }, (_, j) => {
              const bx = x + (j - (bonds - 1) / 2) * 7;
              return <line key={j} x1={bx} y1={yMidA + 1} x2={bx} y2={yMidB - 1} strokeWidth={1.8} strokeDasharray="2.2 1.6" style={{ stroke: 'var(--ink-2)' }} />;
            })}
            <text x={x} y={yTop + 22} fontSize={Math.max(15, 11 * k)} fontWeight={700} textAnchor="middle" style={{ fill: BASE_INK[b], fontFamily: 'var(--font-mono)' }}>
              {b}
            </text>
            <text x={x} y={yBot - 10} fontSize={Math.max(15, 11 * k)} fontWeight={700} textAnchor="middle" style={{ fill: BASE_INK[c], fontFamily: 'var(--font-mono)' }}>
              {c}
            </text>
          </g>
        );
      })}
      {/* kostry: cukr + fosfát */}
      {[BP_TOP, BP_BOT].map((y) => (
        <g key={y}>
          <line x1={0} y1={y} x2={FRAME_W} y2={y} strokeWidth={12} strokeLinecap="round" style={{ stroke: 'var(--backbone)' }} />
          {Array.from({ length: n + 1 }, (_, i) => (
            <circle key={i} cx={x0 + (i - 0.5) * BP_DX} cy={y} r={6.5} style={{ fill: 'var(--ink-3)' }} />
          ))}
        </g>
      ))}
      <g className={s.labels}>
        <g strokeWidth={1.3 * k} style={{ stroke: 'var(--ink-3)' }}>
          <line x1={x0 + 4 * BP_DX} y1={30} x2={x0 + 5 * BP_DX} y2={30} />
          <line x1={x0 + 4 * BP_DX} y1={24} x2={x0 + 4 * BP_DX} y2={36} />
          <line x1={x0 + 5 * BP_DX} y1={24} x2={x0 + 5 * BP_DX} y2={36} />
        </g>
        <Label k={k} x={x0 + 5 * BP_DX + 8} y={34} anchor="start">
          0,34 nm
        </Label>
        <Label k={k} x={472} y={34} anchor="end" compact={{ text: 'kostra' }}>
          kostra: cukr a fosfát
        </Label>
        <Label k={k} x={x0 + 9 * BP_DX} y={300} to={[x0 + 9 * BP_DX, 160]} anchor="middle">
          vodíkové můstky
        </Label>
      </g>
    </g>
  );
});
