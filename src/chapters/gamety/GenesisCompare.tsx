import { motion } from 'framer-motion';
import { ChromosomeGlyph, Figure, Legend, Term, type StepInfo } from '@/components';
import { StableStepPlayer } from '../meioza/scene/StableNarration';
import { FACTS } from '@/content/facts';
import { solid } from '@/lib/genetics/meiosis';
import { clamp } from '@/lib/format';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import s from './gamety.module.css';

// ───────────────────────── vyprávění ─────────────────────────

const STEPS: readonly StepInfo[] = [
  {
    title: 'Výchozí buňky',
    text: (
      <>
        Obě buňky mají DNA už zkopírovanou: každý chromozom je ze dvou sesterských <Term id="chromatida">chromatid</Term>. Ukazujeme 2 páry
        z 23. Spermatocyty ve varleti vznikají pořád nové, oocyt ve vaječníku čeká zastavený v profázi&nbsp;I už od doby před narozením. Až
        v posledních měsících před ovulací vyroste a nahromadí zásoby.
      </>
    ),
  },
  {
    title: 'Meióza\u00a0I: rozejdou se páry',
    text: (
      <>
        <Term id="homologni-chromozomy">Homologní chromozomy</Term> se rozejdou, sesterské chromatidy zůstanou spolu. Spermatocyt se rozdělí na
        dvě stejné buňky. Oocyt se dělí až těsně před ovulací a nerovně: cytoplazmu si nechá a druhou polovinu chromozomů (z každého páru
        jeden) odloží do drobného 1.&nbsp;<Term id="polove-telisko">pólového tělíska</Term>.
      </>
    ),
  },
  {
    title: 'Meióza\u00a0II: rozejdou se chromatidy',
    text: (
      <>
        Ze dvou buněk ve varleti jsou čtyři spermatidy. Oocyt ovuluje zastavený uprostřed druhého dělení (v metafázi&nbsp;II) a dokončí ho, až když
        do něj ve vejcovodu pronikne spermie. Nadbytečné chromatidy odejdou do 2.&nbsp;pólového tělíska; první tělísko se někdy rozdělí také.
      </>
    ),
  },
  {
    title: 'Dozrání',
    text: (
      <>
        Ze spermatid se stanou spermie: DNA se hustě zabalí, vyroste akrozom a bičík a skoro všechna cytoplazma se odhodí. Ve vajíčku se kolem
        chromozomů matky i otce vytvoří dvě <Term id="prvojadro">prvojádra</Term> – vznikla <Term id="zygota">zygota</Term>. Pólová tělíska zaniknou.
      </>
    ),
  },
  {
    title: 'Čtyři, nebo jedna',
    text: (
      <>
        Z jedné výchozí buňky vzniknou čtyři spermie, ale jediné vajíčko. Nerovné dělení není plýtvání: pólová tělíska odnesou jen přebytečné
        chromozomy a vajíčku zůstanou všechny zásoby, mitochondrie i vybavení na první dny vývoje.
      </>
    ),
  },
];

// ───────────────────────── buňky a chromozomy ─────────────────────────

type Lane = 'sp' | 'eg';
type Gen = 0 | 1 | 2 | 3;
type Kind = 'cell' | 'oocyte' | 'pb' | 'sperm' | 'zygote';

interface CellDef {
  id: string;
  lane: Lane;
  gen: Gen;
  kind: Kind;
  /** buňka předchozí generace, ze které tahle vznikla (odtud vyjede animace) */
  parent?: string;
  /** zanikající pólové tělísko */
  fading?: boolean;
}

const CELLS: readonly CellDef[] = [
  { id: 'S0', lane: 'sp', gen: 0, kind: 'cell' },
  { id: 'S1a', lane: 'sp', gen: 1, kind: 'cell', parent: 'S0' },
  { id: 'S1b', lane: 'sp', gen: 1, kind: 'cell', parent: 'S0' },
  { id: 'S2a', lane: 'sp', gen: 2, kind: 'cell', parent: 'S1a' },
  { id: 'S2b', lane: 'sp', gen: 2, kind: 'cell', parent: 'S1a' },
  { id: 'S2c', lane: 'sp', gen: 2, kind: 'cell', parent: 'S1b' },
  { id: 'S2d', lane: 'sp', gen: 2, kind: 'cell', parent: 'S1b' },
  { id: 'S3a', lane: 'sp', gen: 3, kind: 'sperm', parent: 'S2a' },
  { id: 'S3b', lane: 'sp', gen: 3, kind: 'sperm', parent: 'S2b' },
  { id: 'S3c', lane: 'sp', gen: 3, kind: 'sperm', parent: 'S2c' },
  { id: 'S3d', lane: 'sp', gen: 3, kind: 'sperm', parent: 'S2d' },
  { id: 'O0', lane: 'eg', gen: 0, kind: 'oocyte' },
  { id: 'O1', lane: 'eg', gen: 1, kind: 'oocyte', parent: 'O0' },
  { id: 'P1', lane: 'eg', gen: 1, kind: 'pb', parent: 'O0' },
  { id: 'O2', lane: 'eg', gen: 2, kind: 'oocyte', parent: 'O1' },
  { id: 'P1b', lane: 'eg', gen: 2, kind: 'pb', parent: 'P1' },
  { id: 'P2', lane: 'eg', gen: 2, kind: 'pb', parent: 'O1' },
  { id: 'Z3', lane: 'eg', gen: 3, kind: 'zygote', parent: 'O2' },
  { id: 'P1c', lane: 'eg', gen: 3, kind: 'pb', parent: 'P1b', fading: true },
  { id: 'P2c', lane: 'eg', gen: 3, kind: 'pb', parent: 'P2', fading: true },
];

const CELL_BY_ID = Object.fromEntries(CELLS.map((c) => [c.id, c])) as Record<string, CellDef>;

/** hlavní linie (spojnice); pólová tělíska leží vždy u svého oocytu, spojnice nemají */
const LINKS: readonly [string, string][] = [
  ['S0', 'S1a'],
  ['S0', 'S1b'],
  ['S1a', 'S2a'],
  ['S1a', 'S2b'],
  ['S1b', 'S2c'],
  ['S1b', 'S2d'],
  ['S2a', 'S3a'],
  ['S2b', 'S3b'],
  ['S2c', 'S3c'],
  ['S2d', 'S3d'],
  ['O0', 'O1'],
  ['O1', 'O2'],
  ['O2', 'Z3'],
];

type Hom = 'A' | 'B';

interface ChromDef {
  id: string;
  cell: string;
  origin: string;
  long: boolean;
  sisters: 1 | 2;
  slot: number;
  /** stejný chromozom v předchozí generaci; 'SPIN' = hlavička spermie, která pronikla do vajíčka */
  from?: string;
  /** prvojádro v zygotě: f = z vajíčka, m = ze spermie */
  pn?: 'f' | 'm';
}

const ORIGIN: Record<Lane, Record<Hom, string>> = { sp: { A: 'pgm', B: 'pgf' }, eg: { A: 'mgm', B: 'mgf' } };

const CHROMS: readonly ChromDef[] = (() => {
  const out: ChromDef[] = [];
  const add = (cell: string, hom: Hom, long: boolean, sisters: 1 | 2, slot: number, from?: string, pn?: 'f' | 'm', origin?: string) => {
    const lane = CELL_BY_ID[cell].lane;
    const key = `${hom}${long ? 'L' : 'S'}`;
    out.push({
      id: `${cell}${pn ? `-${pn}` : ''}-${key}`,
      cell,
      origin: origin ?? ORIGIN[lane][hom],
      long,
      sisters,
      slot,
      from,
      pn,
    });
  };
  // výchozí buňky: dlouhý a krátký pár, homology vedle sebe
  for (const c of ['S0', 'O0']) {
    add(c, 'A', true, 2, 0);
    add(c, 'B', true, 2, 1);
    add(c, 'A', false, 2, 2);
    add(c, 'B', false, 2, 3);
  }
  // meióza I – nezávislá segregace: dlouhý A jde s krátkým B, dlouhý B s krátkým A
  add('S1a', 'A', true, 2, 0, 'S0-AL');
  add('S1a', 'B', false, 2, 1, 'S0-BS');
  add('S1b', 'B', true, 2, 0, 'S0-BL');
  add('S1b', 'A', false, 2, 1, 'S0-AS');
  add('O1', 'A', true, 2, 0, 'O0-AL');
  add('O1', 'B', false, 2, 1, 'O0-BS');
  add('P1', 'B', true, 2, 0, 'O0-BL');
  add('P1', 'A', false, 2, 1, 'O0-AS');
  // meióza II – sesterské chromatidy se rozejdou
  for (const [cell, par] of [
    ['S2a', 'S1a'],
    ['S2b', 'S1a'],
  ] as const) {
    add(cell, 'A', true, 1, 0, `${par}-AL`);
    add(cell, 'B', false, 1, 1, `${par}-BS`);
  }
  for (const [cell, par] of [
    ['S2c', 'S1b'],
    ['S2d', 'S1b'],
  ] as const) {
    add(cell, 'B', true, 1, 0, `${par}-BL`);
    add(cell, 'A', false, 1, 1, `${par}-AS`);
  }
  add('O2', 'A', true, 1, 0, 'O1-AL');
  add('O2', 'B', false, 1, 1, 'O1-BS');
  add('P2', 'A', true, 1, 0, 'O1-AL');
  add('P2', 'B', false, 1, 1, 'O1-BS');
  add('P1b', 'B', true, 2, 0, 'P1-BL');
  add('P1b', 'A', false, 2, 1, 'P1-AS');
  // dozrání
  for (const [cell, par, a, b] of [
    ['S3a', 'S2a', 'A', 'B'],
    ['S3b', 'S2b', 'A', 'B'],
    ['S3c', 'S2c', 'B', 'A'],
    ['S3d', 'S2d', 'B', 'A'],
  ] as const) {
    add(cell, a, true, 1, 0, `${par}-${a}L`);
    add(cell, b, false, 1, 1, `${par}-${b}S`);
  }
  add('Z3', 'A', true, 1, 0, 'O2-AL', 'f');
  add('Z3', 'B', false, 1, 1, 'O2-BS', 'f');
  add('Z3', 'A', true, 1, 0, 'SPIN', 'm', 'pgm');
  add('Z3', 'B', false, 1, 1, 'SPIN', 'm', 'pgf');
  add('P1c', 'B', true, 2, 0, 'P1b-BL');
  add('P1c', 'A', false, 2, 1, 'P1b-AS');
  add('P2c', 'A', true, 1, 0, 'P2-AL');
  add('P2c', 'B', false, 1, 1, 'P2-BS');
  return out;
})();

const CHROM_BY_ID = Object.fromEntries(CHROMS.map((c) => [c.id, c])) as Record<string, ChromDef>;
const CHROMS_IN_CELL: Record<string, number> = {};
for (const c of CHROMS) CHROMS_IN_CELL[c.cell] = (CHROMS_IN_CELL[c.cell] ?? 0) + (c.pn === 'm' ? 0 : 1);

// ───────────────────────── rozvržení ─────────────────────────

interface Pt {
  x: number;
  y: number;
}

interface CellGeo extends Pt {
  r: number;
}

interface TextLabel extends Pt {
  lines: readonly string[];
  anchor: 'start' | 'middle' | 'end';
}

interface Geo {
  W: number;
  H: number;
  wide: boolean;
  u: number;
  cells: Record<string, CellGeo>;
  /** spermie, která pronikla do vajíčka: hlavička a směr, kterým míří ven (ocásek) */
  spermIn: Pt & { angle: number };
  laneHeads: { lane: Lane; x: number; y: number; anchor: 'start' | 'middle'; title: string; sub: string; subX: number; subY: number; subAnchor: 'start' | 'middle' | 'end' }[];
  labels: (TextLabel & { lane: Lane; gen: Gen })[];
  steps: (TextLabel & { lane: Lane; gen: Gen })[];
  /** zvýraznění aktuální generace – zvlášť pro varle a vaječník */
  bands: Record<Gen, { x: number; y: number; w: number; h: number }[]>;
  sep: { x1: number; y1: number; x2: number; y2: number };
  pbNote?: Pt;
  /** na výšku: kde pod popisky generace začínají spojnice */
  linkStart?: [number, number, number, number];
  /** velké „×4“ a „×1“ v posledním kroku (jen na šířku) */
  badges?: { lane: Lane; x: number; y: number; text: string }[];
}

const SP_LABELS_WIDE: readonly (readonly string[])[] = [
  ['primární spermatocyt', '2n, DNA zkopírovaná'],
  ['2 sekundární spermatocyty', 'n, chromozomy ze 2 chromatid'],
  ['4 spermatidy', 'n, po jedné chromatidě'],
  ['4 spermie', 'skoro bez cytoplazmy'],
];
const EG_LABELS_WIDE: readonly (readonly string[])[] = [
  ['primární oocyt', '2n, čeká v profázi I'],
  ['sekundární oocyt', '+ 1. pólové tělísko'],
  // krátce, ať popisek na užší šířce nenaráží do zvýrazněného sloupce se zygotou
  ['oplozené vajíčko', '+ 2. pólové tělísko'],
  ['zygota', 'pólová tělíska zanikají'],
];
const SP_LABELS_NARROW: readonly (readonly string[])[] = [['primární', 'spermatocyt'], ['2 sekundární', 'spermatocyty'], ['4 spermatidy'], ['4 spermie']];
const EG_LABELS_NARROW: readonly (readonly string[])[] = [['primární oocyt'], ['sekundární oocyt', '+ 1. tělísko'], ['vajíčko', '+ 2. tělísko'], ['zygota']];
const STEP_NAMES: Record<Lane, readonly string[]> = {
  sp: ['meióza I', 'meióza II', 'dozrání'],
  eg: ['meióza I', 'meióza II', 'prvojádra'],
};

const polarAt = (c: CellGeo, angleDeg: number, dist: number): Pt => ({
  x: c.x + Math.cos((angleDeg * Math.PI) / 180) * dist,
  y: c.y + Math.sin((angleDeg * Math.PI) / 180) * dist,
});

function geometry(W: number): Geo {
  const wide = W >= 600;
  const cells: Record<string, CellGeo> = {};
  if (wide) {
    const u = clamp(W / 1000, 0.78, 1.05);
    const colX = [0.11, 0.37, 0.625, 0.87].map((f) => f * W);
    const ySp = 40 + 84 * u;
    const step = 44 * u;
    cells.S0 = { x: colX[0], y: ySp, r: 34 * u };
    cells.S1a = { x: colX[1], y: ySp - step, r: 26 * u };
    cells.S1b = { x: colX[1], y: ySp + step, r: 26 * u };
    (['S2a', 'S2b', 'S2c', 'S2d'] as const).forEach((id, i) => (cells[id] = { x: colX[2], y: ySp + (i - 1.5) * step, r: 18 * u }));
    (['S3a', 'S3b', 'S3c', 'S3d'] as const).forEach((id, i) => (cells[id] = { x: colX[3] - 36 * u, y: ySp + (i - 1.5) * step, r: 12 * u }));
    const spLabelY = ySp + 1.5 * step + 18 * u + 22;
    const sepY = spLabelY + 34;
    const egTitleY = sepY + 28;
    const R = 56 * u;
    const yEg = egTitleY + 14 + R;
    const pbR = 11 * u;
    cells.O0 = { x: colX[0] + 4 * u, y: yEg, r: R };
    cells.O1 = { x: colX[1] - 10 * u, y: yEg, r: R };
    cells.P1 = { ...polarAt(cells.O1, -48, R + pbR - 2), r: pbR };
    cells.O2 = { x: colX[2] - 10 * u, y: yEg, r: R };
    cells.P1b = { ...polarAt(cells.O2, -48, R + pbR - 2), r: pbR };
    cells.P2 = { ...polarAt(cells.O2, -12, R + pbR * 0.9 - 2), r: pbR * 0.9 };
    cells.Z3 = { x: colX[3] - 10 * u, y: yEg, r: R };
    cells.P1c = { ...polarAt(cells.Z3, -48, R + pbR - 2), r: pbR };
    cells.P2c = { ...polarAt(cells.Z3, -12, R + pbR * 0.9 - 2), r: pbR * 0.9 };
    const egLabelY = yEg + R + 22;
    const H = egLabelY + 26;
    const colW = W * 0.25;
    const bands = Object.fromEntries(
      ([0, 1, 2, 3] as Gen[]).map((g) => [
        g,
        [
          { x: colX[g] - colW / 2 + 4, y: 30, w: colW - 8, h: sepY - 36 },
          { x: colX[g] - colW / 2 + 4, y: egTitleY + 10, w: colW - 8, h: H - egTitleY - 12 },
        ],
      ]),
    ) as Geo['bands'];
    const labels: Geo['labels'] = [];
    const steps: Geo['steps'] = [];
    // názvy kroků ve vaječníku leží pod spojnicí doprostřed mezery mezi buňkami: pólová tělíska jsou všechna
    // nad spojnicí, takže do nich popisek nenarazí ani na užší obrazovce (dřív „prvojádra“ zakrývala 2. tělísko)
    const egGaps: readonly [readonly string[], string][] = [
      [['O0'], 'O1'],
      [['O1'], 'O2'],
      [['O2'], 'Z3'],
    ];
    const egStepX = (g: number) => {
      const [left, right] = egGaps[g - 1];
      const l = Math.max(...left.map((id) => cells[id].x + cells[id].r));
      return (l + cells[right].x - cells[right].r) / 2;
    };
    ([0, 1, 2, 3] as Gen[]).forEach((g) => {
      labels.push({ lane: 'sp', gen: g, x: colX[g], y: spLabelY, lines: SP_LABELS_WIDE[g], anchor: 'middle' });
      labels.push({ lane: 'eg', gen: g, x: colX[g], y: egLabelY, lines: EG_LABELS_WIDE[g], anchor: 'middle' });
      if (g > 0) {
        const mx = (colX[g - 1] + colX[g]) / 2 + (g === 1 ? 6 * u : 0);
        steps.push({ lane: 'sp', gen: g, x: mx, y: ySp + 4, lines: [STEP_NAMES.sp[g - 1]], anchor: 'middle' });
        steps.push({ lane: 'eg', gen: g, x: egStepX(g), y: yEg + 17, lines: [STEP_NAMES.eg[g - 1]], anchor: 'middle' });
      }
    });
    const spIn = polarAt(cells.O2, -142, R - 9 * u);
    return {
      W,
      H,
      wide,
      u,
      cells,
      spermIn: { ...spIn, angle: -142 },
      laneHeads: [
        {
          lane: 'sp',
          x: 6,
          y: 18,
          anchor: 'start',
          title: 'Spermatogeneze · ve varleti',
          sub: `od kmenové buňky ke spermii ${FACTS.spermatogenesisDays.text}`,
          subX: W - 6,
          subY: 18,
          subAnchor: 'end',
        },
        {
          lane: 'eg',
          x: 6,
          y: egTitleY,
          anchor: 'start',
          title: 'Oogeneze · ve vaječníku a vejcovodu',
          sub: 'od začátku meiózy k ovulaci 12–50 let',
          subX: W - 6,
          subY: egTitleY,
          subAnchor: 'end',
        },
      ],
      labels,
      steps,
      bands,
      sep: { x1: 0, y1: sepY, x2: W, y2: sepY },
      pbNote: { x: cells.P1b.x + pbR + 6, y: cells.P1b.y - 4 },
      // „×1“ pod úrovní 2. pólového tělíska zygoty, ať ho nepřekryje
      badges: [
        { lane: 'sp', x: W - 12, y: ySp + 11, text: '×4' },
        { lane: 'eg', x: W - 12, y: yEg + 30, text: '×1' },
      ],
    };
  }

  // úzké rozvržení: generace pod sebou, varle vlevo, vaječník vpravo; pod buňkami popisky, pod nimi spojnice.
  // Rozměry platí pro šířku 300 px (u = 1) a mění se s ní: čtyři buňky ve varleti zaplní svůj pruh, ať jsou
  // buňky i chromozomy v nich na telefonu co největší (na šířce 390 px dřív u = 0,83 a chromatidy jen 3 px).
  const u = clamp(W / 300, 0.9, 1.25);
  const cxS = W * 0.25;
  const cxE = W * 0.75;
  const R = 34 * u;
  const pbR = 9 * u;
  const lineH = 13;
  const linesPerRow = [2, 2, 2, 1];
  const rowTop = R + 3 * u; // nejvyšší bod řádku nad středem (oocyt a pólové tělísko)
  const rowY: number[] = [];
  const labelY: number[] = [];
  const linkStart: number[] = [];
  let y = 42 + rowTop;
  for (let gi = 0; gi < 4; gi++) {
    rowY.push(y);
    labelY.push(y + R + 13);
    linkStart.push(labelY[gi] + (linesPerRow[gi] - 1) * lineH + 6);
    y = linkStart[gi] + 18 + rowTop;
  }
  const dx = 34 * u;
  cells.S0 = { x: cxS, y: rowY[0], r: 26 * u };
  cells.S1a = { x: cxS - dx, y: rowY[1], r: 21 * u };
  cells.S1b = { x: cxS + dx, y: rowY[1], r: 21 * u };
  (['S2a', 'S2b', 'S2c', 'S2d'] as const).forEach((id, i) => (cells[id] = { x: cxS + (i - 1.5) * dx, y: rowY[2], r: 15 * u }));
  (['S3a', 'S3b', 'S3c', 'S3d'] as const).forEach((id, i) => (cells[id] = { x: cxS + (i - 1.5) * dx, y: rowY[3] - 21 * u, r: 10 * u }));
  const ox = cxE - 6 * u;
  cells.O0 = { x: ox, y: rowY[0], r: R };
  cells.O1 = { x: ox, y: rowY[1], r: R };
  cells.P1 = { ...polarAt(cells.O1, -40, R + pbR - 2), r: pbR };
  cells.O2 = { x: ox, y: rowY[2], r: R };
  cells.P1b = { ...polarAt(cells.O2, -40, R + pbR - 2), r: pbR };
  cells.P2 = { ...polarAt(cells.O2, -4, R + pbR * 0.9 - 2), r: pbR * 0.9 };
  cells.Z3 = { x: ox, y: rowY[3], r: R };
  cells.P1c = { ...polarAt(cells.Z3, -40, R + pbR - 2), r: pbR };
  cells.P2c = { ...polarAt(cells.Z3, -4, R + pbR * 0.9 - 2), r: pbR * 0.9 };
  const H = labelY[3] + 8;
  const bands = Object.fromEntries(
    ([0, 1, 2, 3] as Gen[]).map((g) => {
      const top = rowY[g] - rowTop - 6;
      const h = labelY[g] + (linesPerRow[g] - 1) * lineH + 7 - top;
      return [
        g,
        [
          { x: 2, y: top, w: W / 2 - 8, h },
          { x: W / 2 + 6, y: top, w: W / 2 - 8, h },
        ],
      ];
    }),
  ) as Geo['bands'];
  const labels: Geo['labels'] = [];
  ([0, 1, 2, 3] as Gen[]).forEach((g) => {
    labels.push({ lane: 'sp', gen: g, x: cxS, y: labelY[g], lines: SP_LABELS_NARROW[g], anchor: 'middle' });
    labels.push({ lane: 'eg', gen: g, x: cxE, y: labelY[g], lines: EG_LABELS_NARROW[g], anchor: 'middle' });
  });
  // spermie míří do vajíčka šikmo shora, ať její bičík nezasahuje k dělicí čáře mezi pruhy
  const spIn = polarAt(cells.O2, -138, R - 7 * u);
  return {
    W,
    H,
    wide,
    u,
    cells,
    spermIn: { ...spIn, angle: -138 },
    laneHeads: [
      { lane: 'sp', x: cxS, y: 14, anchor: 'middle', title: 'Spermatogeneze', sub: 'trvá asi 64–74 dní', subX: cxS, subY: 29, subAnchor: 'middle' },
      { lane: 'eg', x: cxE, y: 14, anchor: 'middle', title: 'Oogeneze', sub: 'trvá 12–50 let', subX: cxE, subY: 29, subAnchor: 'middle' },
    ],
    labels,
    steps: [],
    bands,
    sep: { x1: W / 2, y1: 40, x2: W / 2, y2: H - 4 },
    linkStart: linkStart as [number, number, number, number],
  };
}

// ───────────────────────── poloha chromozomů ─────────────────────────

interface ChromPlace extends Pt {
  k: number;
}

/** Na telefonu jsou prvojádra o kousek větší (a chromozomy v nich taky), jinak by v nich chromozomy zanikly. */
function pronucleus(g: Geo, pn: 'f' | 'm'): Pt & { r: number } {
  const z = g.cells.Z3;
  const off = z.r * (g.wide ? 0.34 : 0.36);
  const r = z.r * (g.wide ? 0.31 : 0.34);
  return pn === 'f' ? { x: z.x - off, y: z.y - z.r * 0.1, r } : { x: z.x + off, y: z.y + z.r * 0.1, r };
}

/** Měřítko chromozomů: na šířku 1, na telefonu délka 0,9 (buňky jsou tam menší než na šířku). */
const chromScale = (g: Geo) => g.u * (g.wide ? 1 : 0.9);

function placeChrom(g: Geo, c: ChromDef): ChromPlace {
  const def = CELL_BY_ID[c.cell];
  const cell = g.cells[c.cell];
  const u = chromScale(g);
  if (def.kind === 'zygote') {
    const p = pronucleus(g, c.pn ?? 'f');
    const k = g.wide ? 0.46 : 0.55;
    return { x: p.x + (c.slot - 0.5) * 6.5 * u, y: p.y - 1.5 * u, k };
  }
  if (def.kind === 'sperm') {
    const k = g.wide ? 0.42 : 0.5;
    return { x: cell.x + (c.slot - 0.5) * 5.4 * u + (g.wide ? 1.5 * u : 0), y: cell.y - 1.6 * u + (g.wide ? 0 : 1.5 * u), k };
  }
  const k = def.kind === 'pb' ? (g.wide ? 0.44 : 0.5) : 1;
  const n = CHROMS_IN_CELL[c.cell] ?? 2;
  const spacing = (c.sisters === 2 ? 12.5 : 8.5) * u * k;
  return { x: cell.x + (c.slot - (n - 1) / 2) * spacing, y: cell.y - 3 * u * k, k };
}

// ───────────────────────── kreslení ─────────────────────────

function linkPath(g: Geo, aId: string, bId: string): string {
  const a = g.cells[aId];
  const b = g.cells[bId];
  const toSperm = CELL_BY_ID[bId].kind === 'sperm';
  if (g.wide) {
    const x1 = a.x + a.r;
    const x2 = b.x - (toSperm ? b.r + 2 : b.r);
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${x2} ${b.y}`;
  }
  const y1 = g.linkStart ? g.linkStart[CELL_BY_ID[aId].gen] : a.y + a.r;
  const y2 = b.y - (toSperm ? b.r * 1.35 : b.r) - 2;
  const my = (y1 + y2) / 2;
  return `M ${a.x} ${y1} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${y2}`;
}

/** Zralá spermie: hlavička s akrozomem, střední část a bičík. Na šířku míří hlavičkou doleva, na výšku nahoru. */
function SpermGlyph({ c, wide, u }: { c: CellGeo; wide: boolean; u: number }) {
  const hx = c.r * 1.25;
  const hy = c.r * 0.82;
  const len = (wide ? 62 : 36) * u;
  const amp = (wide ? 5 : 3.2) * u;
  const tail = `M ${hx} 0 C ${hx + len * 0.25} ${-amp * 1.6}, ${hx + len * 0.45} ${amp * 1.6}, ${hx + len * 0.66} 0 S ${hx + len * 0.92} ${-amp}, ${hx + len} ${-amp * 0.4}`;
  return (
    <g transform={wide ? undefined : 'rotate(90)'}>
      <path d={tail} className={s.gnTail} />
      <rect x={hx - 1} y={-2.1 * u} width={9 * u} height={4.2 * u} rx={2 * u} className={s.gnMid} />
      <ellipse cx={0} cy={0} rx={hx} ry={hy} className={s.gnHead} />
      <path d={`M ${-hx * 0.35} ${-hy * 0.95} A ${hx} ${hy} 0 0 0 ${-hx * 0.35} ${hy * 0.95} Z`} className={s.gnAcro} />
    </g>
  );
}

/** zásoby v cytoplazmě oocytu */
function Stores({ r, u }: { r: number; u: number }) {
  return (
    <g className={s.gnEggDots}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + 0.25;
        const rr = r * (0.62 + (i % 3) * 0.11);
        return <circle key={i} cx={Math.cos(a) * rr} cy={Math.sin(a) * rr} r={2.2 * u} />;
      })}
    </g>
  );
}

export function GenesisCompare() {
  const reduced = useReducedMotionPref();
  // otevře se na posledním kroku (celý strom); „Znovu“ ho postaví od začátku
  const stepper = useStepper({ count: STEPS.length, initial: STEPS.length - 1, intervalMs: (i) => (i === 0 ? 6500 : 6000) });
  const step = stepper.index;
  const shown = Math.min(step, 3) as Gen;
  const [ref, size] = useElementSize<HTMLDivElement>();
  // užší než 270 px scénu už jen zmenší CSS (max-width), písmo by jinak nevešlo
  const g = geometry(Math.max(270, size.width || 760));
  const u = g.u;
  const t = reduced ? { duration: 0 } : { duration: 0.9, ease: [0.3, 0.7, 0.2, 1] as const };
  const tFade = reduced ? { duration: 0 } : { duration: 0.5 };

  const isOn = (gen: Gen) => gen <= shown;
  const cellTarget = (def: CellDef) => {
    const c = g.cells[def.id];
    if (isOn(def.gen) || !def.parent) return { x: c.x, y: c.y, opacity: def.fading ? 0.5 : 1 };
    const p = g.cells[def.parent];
    return { x: p.x, y: p.y, opacity: 0 };
  };
  const spinHead = g.spermIn;
  const spinOut = polarAt({ ...g.cells.O2 }, spinHead.angle, g.cells.O2.r + 46 * u);
  const chromTarget = (c: ChromDef) => {
    const here = placeChrom(g, c);
    const on = isOn(CELL_BY_ID[c.cell].gen);
    const fading = CELL_BY_ID[c.cell].fading;
    if (on || !c.from) return { x: here.x, y: here.y, opacity: fading ? 0.45 : 1 };
    const src = c.from === 'SPIN' ? spinHead : placeChrom(g, CHROM_BY_ID[c.from]);
    return { x: src.x, y: src.y, opacity: 0 };
  };

  const spCount = step === 0 ? 1 : step === 1 ? 2 : 4;
  const spLabel = ['primární spermatocyt', 'sekundární spermatocyty', 'spermatidy', 'spermie', 'spermie z jedné buňky'][step];
  const egCount = ['1', '1 + 1', '1 + 2', '1', '1'][step];
  const egLabel = [
    'primární oocyt',
    'oocyt a 1. pólové tělísko',
    'vajíčko a 2 pólová tělíska',
    'zygota; tělíska zanikají',
    'vajíčko z jedné buňky (+ 2, někdy 3 pólová tělíska)',
  ][step];
  const band = g.bands[shown];

  return (
    <Figure
      title="Spermatogeneze a oogeneze vedle sebe"
      legend={
        <Legend
          items={[
            { label: 'otec: chromozom od jeho mámy', color: 'var(--origin-pgm)' },
            { label: 'otec: od jeho táty', color: 'var(--origin-dad)' },
            { label: 'matka: chromozom od její mámy', color: 'var(--origin-mom)' },
            { label: 'matka: od jejího táty', color: 'var(--origin-mgf)' },
          ]}
        />
      }
      caption="Ukazujeme 2 páry chromozomů z 23, bez crossing-overu. Buňky nejsou v měřítku – skutečný oocyt je proti spermatocytu ještě mnohem větší. V prvojádrech je DNA ve skutečnosti rozvolněná, chromozomy kreslíme jen kvůli přehledu."
    >
      <div className={s.genesis}>
        <div ref={ref} className={s.genesisWrap}>
          <svg
            width={g.W}
            height={g.H}
            viewBox={`0 0 ${g.W} ${g.H}`}
            className={s.genesisSvg}
            data-step={step}
            role="img"
            aria-label={`Spermatogeneze a oogeneze, krok ${step + 1} z ${STEPS.length}: ${STEPS[step].title}. Ve varleti ${spCount} ${spLabel}, ve vaječníku ${egLabel}.`}
          >
            {/* zvýraznění aktuální generace */}
            {band.map((b, i) => (
              <motion.rect key={i} initial={false} animate={{ x: b.x, y: b.y, width: b.w, height: b.h }} transition={t} rx={14} className={s.gnBand} />
            ))}
            <line {...g.sep} className={s.laneSep} />
            {g.laneHeads.map((h) => (
              <g key={h.lane}>
                <text x={h.x} y={h.y} textAnchor={h.anchor} className={s.laneTitle}>
                  {h.title}
                </text>
                <text x={h.subX} y={h.subY} textAnchor={h.subAnchor} className={s.laneSub}>
                  {h.sub}
                </text>
              </g>
            ))}

            {/* spojnice mezi generacemi */}
            {LINKS.map(([a, b]) => {
              const on = isOn(CELL_BY_ID[b].gen);
              return (
                <motion.path
                  key={`${a}-${b}`}
                  d={linkPath(g, a, b)}
                  initial={false}
                  animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
                  transition={t}
                  className={CELL_BY_ID[b].lane === 'sp' ? s.gnLinkSp : s.gnLinkEg}
                />
              );
            })}

            {/* názvy kroků mezi generacemi (jen na šířku) */}
            {g.steps.map((l) => (
              <text
                key={`${l.lane}-${l.gen}`}
                x={l.x}
                y={l.y}
                textAnchor="middle"
                className={s.gnStepName}
                data-state={l.gen < shown || step === 4 ? 'done' : l.gen === shown ? 'now' : 'todo'}
              >
                {l.lines[0]}
              </text>
            ))}

            {/* buňky */}
            {CELLS.map((def) => {
              const c = g.cells[def.id];
              const target = cellTarget(def);
              return (
                <motion.g key={def.id} initial={false} animate={target} transition={def.gen === 0 ? tFade : t}>
                  {def.kind === 'sperm' ? (
                    <SpermGlyph c={c} wide={g.wide} u={u} />
                  ) : (
                    <>
                      <circle
                        cx={0}
                        cy={0}
                        r={c.r}
                        className={def.kind === 'cell' ? s.gnCell : def.kind === 'pb' ? s.gnPb : s.gnEgg}
                        strokeDasharray={def.fading ? '3 3' : undefined}
                      />
                      {(def.kind === 'oocyte' || def.kind === 'zygote') && <Stores r={c.r} u={u} />}
                      {def.kind === 'zygote' && (
                        <>
                          {(['f', 'm'] as const).map((pn) => {
                            const p = pronucleus(g, pn);
                            return <circle key={pn} cx={p.x - c.x} cy={p.y - c.y} r={p.r} className={pn === 'f' ? s.gnPnF : s.gnPnM} />;
                          })}
                        </>
                      )}
                    </>
                  )}
                </motion.g>
              );
            })}

            {/* spermie, která pronikla do vajíčka */}
            <motion.g
              initial={false}
              animate={isOn(2) ? { x: spinHead.x, y: spinHead.y, opacity: 1 } : { x: spinOut.x, y: spinOut.y, opacity: 0 }}
              transition={t}
            >
              <g transform={`rotate(${spinHead.angle})`}>
                <path
                  d={`M ${7 * u} 0 C ${16 * u} ${-5 * u}, ${24 * u} ${5 * u}, ${32 * u} 0 S ${44 * u} ${-4 * u}, ${50 * u} ${-2 * u}`}
                  className={s.gnTail}
                />
                <ellipse cx={0} cy={0} rx={7 * u} ry={4.6 * u} className={s.gnHead} />
              </g>
            </motion.g>

            {/* chromozomy */}
            {CHROMS.map((c) => {
              const place = placeChrom(g, c);
              const len = (c.long ? 30 : 16) * place.k * chromScale(g);
              // na telefonu stejně široké chromatidy jako na šířku (dřív 0,8×): barvy jsou zřetelné i bez lupy
              const width = Math.max(1.6, 4.6 * place.k * u);
              return (
                <motion.g key={c.id} initial={false} animate={chromTarget(c)} transition={t}>
                  <ChromosomeGlyph
                    chromatids={c.sisters === 2 ? [solid(c.origin), solid(c.origin)] : [solid(c.origin)]}
                    centromere={c.long ? 0.38 : 0.3}
                    length={len}
                    width={width}
                    gap={c.sisters === 2 ? Math.max(0.4, width * 0.12) : undefined}
                  />
                </motion.g>
              );
            })}

            {/* popisky buněk */}
            {g.labels.map((l) => (
              <motion.text
                key={`${l.lane}-${l.gen}`}
                x={l.x}
                y={l.y}
                textAnchor={l.anchor}
                initial={false}
                animate={{ opacity: isOn(l.gen) ? 1 : 0 }}
                transition={tFade}
                className={s.gnLabel}
              >
                {l.lines.map((line, i) => (
                  <tspan key={i} x={l.x} dy={i === 0 ? 0 : 14} className={i === 0 ? undefined : s.gnLabelSub}>
                    {line}
                  </tspan>
                ))}
              </motion.text>
            ))}
            {g.badges?.map((b) => (
              <motion.text
                key={b.lane}
                x={b.x}
                y={b.y}
                textAnchor="end"
                initial={false}
                animate={{ opacity: step === 4 ? 1 : 0 }}
                transition={tFade}
                className={b.lane === 'sp' ? s.gnBadgeSp : s.gnBadgeEg}
              >
                {b.text}
              </motion.text>
            ))}
            {g.pbNote && (
              <motion.text
                x={g.pbNote.x}
                y={g.pbNote.y}
                initial={false}
                animate={{ opacity: step === 2 ? 1 : 0 }}
                transition={tFade}
                className={s.gnSmall}
              >
                někdy se rozdělí
              </motion.text>
            )}
          </svg>
        </div>
        <div className={s.genesisCounts} aria-hidden="true">
          <div data-owner="sperm">
            <span className={s.bigNum}>{spCount}</span>
            <span className={s.statLabel}>{spLabel}</span>
          </div>
          <div data-owner="egg">
            <span className={s.bigNum}>{egCount}</span>
            <span className={s.statLabel}>{egLabel}</span>
          </div>
        </div>
        <StableStepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
