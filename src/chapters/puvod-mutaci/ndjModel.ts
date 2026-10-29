/**
 * Meióza se dvěma páry chromozomů a volitelnou chybou v rozchodu (nondisjunkcí).
 * Velký pár „A“, malý pár „B“ (třeba chromozom 21). V každém páru je homolog od mámy (m)
 * a od táty (d) toho, v kom meióza probíhá. Každý homolog má po replikaci 2 sesterské chromatidy.
 * Scéna je ve viewBoxu 480 × 400, všechna dělení probíhají zleva doprava. Gamety a zygoty (kroky 6–7)
 * mají celou výšku scény pro sebe, proto jsou jejich buňky vyšší a chromozomy větší (GAMETE_K).
 */

export type NdjMode = 'ok' | 'm1' | 'm2';
export type Hom = 'Am' | 'Ad' | 'Bm' | 'Bd';
export type ChromId = `${Hom}${0 | 1}`;

export const HOMS: readonly Hom[] = ['Am', 'Ad', 'Bm', 'Bd'];
export const CHROMATIDS: readonly ChromId[] = ['Am0', 'Am1', 'Ad0', 'Ad1', 'Bm0', 'Bm1', 'Bd0', 'Bd1'];

export const SHAPE = {
  A: { length: 92, cen: 0.42 },
  B: { length: 50, cen: 0.26 },
} as const;

export const W = 480;
export const H = 400;
export const CW = 11; // šířka chromatidy
export const SIS = CW / 2 + 0.9; // posun sesterské chromatidy od středu dvojice

export const STEP_COUNT = 8;

/** Zvětšení chromozomů v gametách a zygotách (kroky 6–7) proti buňkám v meióze. */
export const GAMETE_K = 1.35;

export interface Pos {
  x: number;
  y: number;
  opacity: number;
}

export interface CellSpec {
  key: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  nucleus?: boolean;
  spindle?: 'horizontal';
  kind: 'cell' | 'gamete' | 'zygote';
}

export type Ploidy = 'n' | 'n+1' | 'n-1';

export interface SceneState {
  chrom: Record<ChromId, Pos>;
  /** zvětšení chromozomů (kolem centromery) */
  scale: number;
  /** sesterské chromatidy drží pohromadě (kreslí se spojka v centromeře) */
  joined: Record<Hom, boolean>;
  cells: CellSpec[];
  /** chromozomy druhého rodiče (krok oplození): [A, B] pro každou ze 4 gamet */
  partner: { A: Pos; B: Pos }[];
  /** štítky gamet / zygot; `top` = spodní okraj buňky, pod kterým štítek leží */
  tags: { x: number; top: number; ploidy: Ploidy }[] | null;
  zygotes: boolean;
}

const typeOf = (c: ChromId): 'A' | 'B' => (c[0] === 'A' ? 'A' : 'B');
const homOf = (c: ChromId): Hom => c.slice(0, 2) as Hom;

/** y centromery tak, aby byl chromozom (zvětšený `k`-krát) svisle uprostřed buňky se středem cy */
export const centeredCen = (type: 'A' | 'B', cy: number, k = 1) => cy + k * SHAPE[type].length * (SHAPE[type].cen - 0.5);

const Y_A = 172;
const Y_B = 290;
const GAMETE_X = [60, 180, 300, 420] as const;
/** střed gamet a zygot; pod buňkami zbude místo na štítky s počtem chromozomů */
const GAMETE_Y = 180;
/** gameta a zygota (zygota je o kousek větší); šířku omezuje rozestup 120 mezi buňkami */
export const GAMETE_CELL = { rx: 54, ry: 112 } as const;
export const ZYGOTE_CELL = { rx: 56, ry: 120 } as const;
/** rozestup chromozomů v gametě a v zygotě */
const GAMETE_SPACING = 18 * GAMETE_K;
const ZYGOTE_SPACING = 15 * GAMETE_K;

/** Které chromatidy skončí ve které gametě. */
export function gameteContents(mode: NdjMode): ChromId[][] {
  if (mode === 'm1') return [['Am0', 'Bd0', 'Bm0'], ['Am1', 'Bd1', 'Bm1'], ['Ad0'], ['Ad1']];
  if (mode === 'm2') return [['Am0', 'Bd0', 'Bd1'], ['Am1'], ['Ad0', 'Bm0'], ['Ad1', 'Bm1']];
  return [['Am0', 'Bd0'], ['Am1', 'Bd1'], ['Ad0', 'Bm0'], ['Ad1', 'Bm1']];
}

/** Počet chromozomů malého páru (B) v gametě → ploidie. */
export function ploidyOf(content: readonly ChromId[]): Ploidy {
  const b = content.filter((c) => typeOf(c) === 'B').length;
  return b === 2 ? 'n+1' : b === 0 ? 'n-1' : 'n';
}

export function gametePloidies(mode: NdjMode): Ploidy[] {
  return gameteContents(mode).map(ploidyOf);
}

/** Po oplození normální gametou: kolik kopií malého chromozomu bude mít zygota. */
export function zygoteCopies(p: Ploidy): number {
  return p === 'n+1' ? 3 : p === 'n-1' ? 1 : 2;
}

const pos = (x: number, y: number, opacity = 1): Pos => ({ x, y, opacity });

/** Dvojice sester kolem středu gx. */
function pair(chrom: Record<ChromId, Pos>, hom: Hom, gx: number, y: number) {
  chrom[`${hom}0`] = pos(gx - SIS, y);
  chrom[`${hom}1`] = pos(gx + SIS, y);
}

function rowInGamete(chrom: Record<ChromId, Pos>, content: readonly ChromId[], gx: number, spacing: number) {
  content.forEach((c, i) => {
    chrom[c] = pos(gx + (i - (content.length - 1) / 2) * spacing, centeredCen(typeOf(c), GAMETE_Y, GAMETE_K));
  });
}

export function sceneAt(mode: NdjMode, step: number): SceneState {
  const chrom = {} as Record<ChromId, Pos>;
  const joined: Record<Hom, boolean> = { Am: true, Ad: true, Bm: true, Bd: true };
  let cells: CellSpec[] = [];
  let tags: SceneState['tags'] = null;
  let zygotes = false;
  let scale = 1;
  const big: CellSpec = { key: 'c', cx: 240, cy: 220, rx: 205, ry: 165, kind: 'cell' };

  // výchozí rozložení v jádře (krok 0–1)
  const interphase: Record<Hom, [number, number]> = { Am: [192, 208], Ad: [262, 196], Bm: [316, 236], Bd: [158, 245] };

  if (step <= 1) {
    for (const h of HOMS) {
      const [x, y] = interphase[h];
      chrom[`${h}0`] = pos(x, y);
      chrom[`${h}1`] = step === 0 ? pos(x, y, 0) : pos(x + 2 * SIS, y);
    }
    if (step === 0) for (const h of HOMS) joined[h] = false;
    cells = [{ ...big, nucleus: true }];
  } else if (step === 2) {
    // metafáze I: páry na rovníku (x = 240)
    pair(chrom, 'Am', 227, Y_A);
    pair(chrom, 'Ad', 253, Y_A);
    pair(chrom, 'Bd', 227, Y_B);
    pair(chrom, 'Bm', 253, Y_B);
    cells = [{ ...big, spindle: 'horizontal' }];
  } else if (step === 3) {
    // anafáze I: homology k pólům
    pair(chrom, 'Am', 125, Y_A);
    pair(chrom, 'Ad', 355, Y_A);
    if (mode === 'm1') {
      pair(chrom, 'Bd', 110, Y_B);
      pair(chrom, 'Bm', 140, Y_B);
    } else {
      pair(chrom, 'Bd', 125, Y_B);
      pair(chrom, 'Bm', 355, Y_B);
    }
    cells = [{ ...big, rx: 215, ry: 158, spindle: 'horizontal' }];
  } else if (step === 4) {
    // dvě buňky po meióze I
    pair(chrom, 'Am', 120, Y_A);
    if (mode === 'm1') {
      pair(chrom, 'Bd', 105, Y_B);
      pair(chrom, 'Bm', 135, Y_B);
      pair(chrom, 'Ad', 360, (Y_A + Y_B) / 2 - 20);
    } else {
      pair(chrom, 'Bd', 120, Y_B);
      pair(chrom, 'Ad', 360, Y_A);
      pair(chrom, 'Bm', 360, Y_B);
    }
    cells = [
      { key: 'l', cx: 120, cy: 220, rx: 106, ry: 152, kind: 'cell' },
      { key: 'r', cx: 360, cy: 220, rx: 106, ry: 152, kind: 'cell' },
    ];
  } else if (step === 5) {
    // anafáze II: sesterské chromatidy k pólům
    const L = [74, 166] as const;
    const R = [314, 406] as const;
    chrom.Am0 = pos(L[0], Y_A);
    chrom.Am1 = pos(L[1], Y_A);
    if (mode === 'm1') {
      chrom.Bd0 = pos(L[0] - 9, Y_B);
      chrom.Bd1 = pos(L[1] - 9, Y_B);
      chrom.Bm0 = pos(L[0] + 9, Y_B);
      chrom.Bm1 = pos(L[1] + 9, Y_B);
      chrom.Ad0 = pos(R[0], (Y_A + Y_B) / 2 - 20);
      chrom.Ad1 = pos(R[1], (Y_A + Y_B) / 2 - 20);
    } else {
      if (mode === 'm2') {
        // chyba: sestry malého chromozomu se nerozejdou a jdou spolu doleva
        pair(chrom, 'Bd', L[0], Y_B);
      } else {
        chrom.Bd0 = pos(L[0], Y_B);
        chrom.Bd1 = pos(L[1], Y_B);
      }
      chrom.Ad0 = pos(R[0], Y_A);
      chrom.Ad1 = pos(R[1], Y_A);
      chrom.Bm0 = pos(R[0], Y_B);
      chrom.Bm1 = pos(R[1], Y_B);
    }
    for (const h of HOMS) joined[h] = false;
    if (mode === 'm2') joined.Bd = true;
    cells = [
      { key: 'l', cx: 120, cy: 220, rx: 112, ry: 146, spindle: 'horizontal', kind: 'cell' },
      { key: 'r', cx: 360, cy: 220, rx: 112, ry: 146, spindle: 'horizontal', kind: 'cell' },
    ];
  } else {
    // gamety (6) a zygoty (7)
    zygotes = step >= 7;
    scale = GAMETE_K;
    const contents = gameteContents(mode);
    contents.forEach((content, i) => rowInGamete(chrom, content, GAMETE_X[i], zygotes ? ZYGOTE_SPACING : GAMETE_SPACING));
    for (const h of HOMS) joined[h] = false;
    const size = zygotes ? ZYGOTE_CELL : GAMETE_CELL;
    cells = GAMETE_X.map((cx, i) => ({ key: `g${i}`, cx, cy: GAMETE_Y, rx: size.rx, ry: size.ry, kind: zygotes ? 'zygote' : 'gamete' }));
    tags = contents.map((c, i) => ({ x: GAMETE_X[i], top: GAMETE_Y + size.ry, ploidy: ploidyOf(c) }));
  }

  // chromozomy druhého rodiče: v kroku 7 jsou v zygotě, jinak schované pod scénou
  const partner = GAMETE_X.map((gx, i) => {
    const content = gameteContents(mode)[i];
    if (!zygotes) return { A: pos(gx, H + 40, 0), B: pos(gx, H + 40, 0) };
    // pořadí v zygotě: A-chromozomy gamety, A partnera, B-chromozomy gamety, B partnera
    const as = content.filter((c) => typeOf(c) === 'A');
    const bs = content.filter((c) => typeOf(c) === 'B');
    const order: (ChromId | 'pA' | 'pB')[] = [...as, 'pA', ...bs, 'pB'];
    const at = (k: number) => gx + (k - (order.length - 1) / 2) * ZYGOTE_SPACING;
    order.forEach((c, k) => {
      if (c !== 'pA' && c !== 'pB') chrom[c] = pos(at(k), centeredCen(typeOf(c), GAMETE_Y, GAMETE_K));
    });
    return {
      A: pos(at(order.indexOf('pA')), centeredCen('A', GAMETE_Y, GAMETE_K)),
      B: pos(at(order.indexOf('pB')), centeredCen('B', GAMETE_Y, GAMETE_K)),
    };
  });

  return { chrom, scale, joined, cells, partner, tags, zygotes };
}

export { typeOf, homOf };
