/**
 * Rozvržení karyogramu: páry v řadách jako v klasickém karyogramu (1–5, 6–12, 13–18, 19–22 + XY),
 * v každé řadě zarovnané podle centromery, všechny chromozomy v jednom měřítku (px na Mb).
 * Na úzké obrazovce se řady rozdělí rovnoměrně.
 */
import { chromosome, type ChromosomeInfo } from '@/lib/genetics/chromosomes';

/** '1'…'22' nebo 'sex' (pár pohlavních chromozomů) */
export type SlotId = string;

export const CLASSIC_ROWS: readonly (readonly SlotId[])[] = [
  ['1', '2', '3', '4', '5'],
  ['6', '7', '8', '9', '10', '11', '12'],
  ['13', '14', '15', '16', '17', '18'],
  ['19', '20', '21', '22', 'sex'],
];

export const ALL_SLOTS: readonly SlotId[] = CLASSIC_ROWS.flat();

/** Chromozomy, které daný slot může obsahovat (u pohlavního páru X i Y, aby se řada nehýbala). */
export function slotChromosomes(slot: SlotId): ChromosomeInfo[] {
  return slot === 'sex' ? [chromosome('X'), chromosome('Y')] : [chromosome(slot)];
}

/** Rozdělí sloty do řad: klasicky, když se vejde 7 párů vedle sebe, jinak rovnoměrně. */
export function rowsFor(maxPerRow: number): SlotId[][] {
  if (maxPerRow >= 7) return CLASSIC_ROWS.map((r) => [...r]);
  const per = Math.max(1, maxPerRow);
  const n = ALL_SLOTS.length;
  const rowCount = Math.ceil(n / per);
  const base = Math.floor(n / rowCount);
  const extra = n % rowCount;
  const rows: SlotId[][] = [];
  let i = 0;
  for (let r = 0; r < rowCount; r++) {
    const len = base + (r < extra ? 1 : 0);
    rows.push(ALL_SLOTS.slice(i, i + len));
    i += len;
  }
  return rows;
}

export interface RowGeom {
  top: number;
  bottom: number;
  /** y centromery – všechny chromozomy řady jsou zarovnané podle ní */
  cenY: number;
  /** y popisku pod řadou */
  labelY: number;
}

export interface SlotGeom {
  slot: SlotId;
  row: number;
  cx: number;
}

export interface KaryoLayout {
  width: number;
  height: number;
  /** px na Mb */
  scale: number;
  /** šířka jedné chromatidy v px */
  chromW: number;
  /** polovina vzdálenosti středů dvou homologů */
  half: number;
  slotW: number;
  rows: RowGeom[];
  slots: SlotGeom[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function karyoLayout(width: number): KaryoLayout {
  const w = Math.max(280, width);
  const minSlot = 44;
  const rows = rowsFor(Math.floor(w / minSlot));
  const perRow = Math.max(...rows.map((r) => r.length));
  const slotW = Math.min(92, w / perRow);
  const scale = clamp(slotW / 128, 0.39, 0.62);
  const chromW = slotW >= 64 ? 10 : 8;
  const half = chromW / 2 + 2.5;
  const padTop = 12;
  const labelH = 22;
  const rowGap = 6;

  const rowGeoms: RowGeom[] = [];
  const slots: SlotGeom[] = [];
  let y = 4;
  rows.forEach((row, ri) => {
    const infos = row.flatMap(slotChromosomes);
    const pMax = Math.max(...infos.map((c) => c.centromereMb));
    const qMax = Math.max(...infos.map((c) => c.lengthMb - c.centromereMb));
    const top = y;
    const cenY = top + padTop + pMax * scale;
    const bottomChrom = cenY + qMax * scale;
    const labelY = bottomChrom + 15;
    const bottom = bottomChrom + labelH;
    rowGeoms.push({ top, bottom, cenY, labelY });
    // pohlavní pár je o kousek odsazený, ať je vidět, že je jiný
    const sexGap = row.includes('sex') ? Math.min(14, slotW * 0.25) : 0;
    const rowWidth = row.length * slotW + sexGap;
    const startX = (w - rowWidth) / 2;
    row.forEach((slot, i) => {
      const extra = slot === 'sex' ? sexGap : 0;
      slots.push({ slot, row: ri, cx: startX + slotW * (i + 0.5) + extra });
    });
    y = bottom + rowGap;
  });

  return { width: w, height: y, scale, chromW, half, slotW, rows: rowGeoms, slots };
}

/**
 * Rozprostře popisky (y) tak, aby byly aspoň `gap` od sebe a zůstaly v mezích [top, bottom].
 * Vstup nemusí být seřazený; výstup odpovídá pořadí vstupu.
 */
export function spreadLabels(desired: readonly number[], gap: number, top: number, bottom: number): number[] {
  const order = desired.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ys = order.map((o) => o.v);
  for (let k = 0; k < ys.length; k++) ys[k] = Math.max(ys[k], k === 0 ? top : ys[k - 1] + gap);
  if (ys.length && ys[ys.length - 1] > bottom) {
    ys[ys.length - 1] = bottom;
    for (let k = ys.length - 2; k >= 0; k--) ys[k] = Math.min(ys[k], ys[k + 1] - gap);
  }
  const out = new Array<number>(desired.length);
  order.forEach((o, k) => (out[o.i] = ys[k]));
  return out;
}

/**
 * Rozprostře štítky různé šířky na jedné ose (x): vrací středy štítků tak, aby se nepřekrývaly
 * (mezera `gap`) a zůstaly v mezích [lo, hi]. Pořadí štítků zůstane zachované.
 */
export function spreadSpans(items: readonly { at: number; width: number }[], gap: number, lo: number, hi: number): number[] {
  const order = items.map((it, i) => ({ ...it, i })).sort((a, b) => a.at - b.at);
  const c = order.map((o) => o.at);
  for (let k = 0; k < c.length; k++) {
    const minC = k === 0 ? lo + order[k].width / 2 : c[k - 1] + order[k - 1].width / 2 + gap + order[k].width / 2;
    c[k] = Math.max(c[k], minC);
  }
  for (let k = c.length - 1; k >= 0; k--) {
    const maxC = k === c.length - 1 ? hi - order[k].width / 2 : c[k + 1] - order[k + 1].width / 2 - gap - order[k].width / 2;
    c[k] = Math.min(c[k], maxC);
  }
  const out = new Array<number>(items.length);
  order.forEach((o, k) => (out[o.i] = c[k]));
  return out;
}

/** Pěkný krok pravítka v Mb. */
export function rulerStep(lengthMb: number): number {
  const target = lengthMb / 6;
  for (const s of [5, 10, 20, 25, 50, 100]) if (s >= target) return s;
  return 100;
}
