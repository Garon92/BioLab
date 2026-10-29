/**
 * Model inaktivace X: N buněk raného zárodku si nezávisle „hodí mincí“, který X umlčí,
 * a každá pak dělením vytvoří klon (skvrnu). Růst skvrn = Edenův model na mřížce.
 */
import { createRng } from '@/lib/random';

export interface Mosaic {
  cols: number;
  rows: number;
  /** buňky v pořadí, v jakém je klony obsadily */
  order: Int32Array;
  /** vlastník (index klonu) každé buňky mřížky, −1 = mimo tkáň */
  owner: Int16Array;
  /** který X zůstal v klonu aktivní: 0 = od matky, 1 = od otce */
  activeX: Uint8Array;
  /** polohy buněk zárodku v kruhu (−1…1) */
  embryo: { x: number; y: number }[];
  /** podíl buněk tkáně s aktivním X od matky */
  momShare: number;
  tissueCells: number;
}

/** Rozmístění N buněk v kruhu („slunečnice“). */
export function sunflower(n: number): { x: number; y: number }[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / n);
    const a = i * golden;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });
}

export function growMosaic(opts: {
  n: number;
  seed: number;
  cols: number;
  rows: number;
  /** maska tkáně (true = buňka patří do tkáně); bez ní je tkáň celý obdélník */
  mask?: (col: number, row: number) => boolean;
}): Mosaic {
  const { n, seed, cols, rows, mask } = opts;
  const rng = createRng(seed);
  const total = cols * rows;
  const owner = new Int16Array(total).fill(-2); // −2 = volné, −1 = mimo tkáň
  let tissueCells = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const inside = mask ? mask(c, r) : true;
      owner[r * cols + c] = inside ? -2 : -1;
      if (inside) tissueCells++;
    }
  const activeX = new Uint8Array(n);
  for (let i = 0; i < n; i++) activeX[i] = rng.chance(0.5) ? 0 : 1;
  const embryo = sunflower(n);

  const order = new Int32Array(tissueCells);
  let filled = 0;
  const frontier: number[] = [];
  const pushNeighbours = (idx: number) => {
    const c = idx % cols;
    const r = (idx - c) / cols;
    if (c > 0 && owner[idx - 1] === -2) frontier.push(idx - 1);
    if (c < cols - 1 && owner[idx + 1] === -2) frontier.push(idx + 1);
    if (r > 0 && owner[idx - cols] === -2) frontier.push(idx - cols);
    if (r < rows - 1 && owner[idx + cols] === -2) frontier.push(idx + cols);
  };

  // semínka: poloha v zárodku → poloha v tkáni (+ trocha náhody), nejbližší volná buňka tkáně
  embryo.forEach((p, i) => {
    const tx = ((p.x * 0.86 + 1) / 2) * (cols - 1) + (rng.next() - 0.5) * (cols / Math.sqrt(n)) * 0.6;
    const ty = ((p.y * 0.86 + 1) / 2) * (rows - 1) + (rng.next() - 0.5) * (rows / Math.sqrt(n)) * 0.6;
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < total; k++) {
      if (owner[k] !== -2) continue;
      const c = k % cols;
      const r = (k - c) / cols;
      const d = (c - tx) ** 2 + (r - ty) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    if (best >= 0) {
      owner[best] = i;
      order[filled++] = best;
      pushNeighbours(best);
    }
  });

  while (frontier.length && filled < tissueCells) {
    const k = rng.int(0, frontier.length - 1);
    const idx = frontier[k];
    frontier[k] = frontier[frontier.length - 1];
    frontier.pop();
    if (owner[idx] !== -2) continue;
    const c = idx % cols;
    const r = (idx - c) / cols;
    const nb: number[] = [];
    if (c > 0 && owner[idx - 1] >= 0) nb.push(owner[idx - 1]);
    if (c < cols - 1 && owner[idx + 1] >= 0) nb.push(owner[idx + 1]);
    if (r > 0 && owner[idx - cols] >= 0) nb.push(owner[idx - cols]);
    if (r < rows - 1 && owner[idx + cols] >= 0) nb.push(owner[idx + cols]);
    if (!nb.length) continue;
    owner[idx] = nb[rng.int(0, nb.length - 1)];
    order[filled++] = idx;
    pushNeighbours(idx);
  }

  // odříznuté kousky tkáně (např. špička ocasu) dostanou klon nejbližší obsazené buňky
  if (filled < tissueCells) {
    for (let idx = 0; idx < total; idx++) {
      if (owner[idx] !== -2) continue;
      const c = idx % cols;
      const r = (idx - c) / cols;
      let best = 0;
      let bestD = Infinity;
      for (let k = 0; k < filled; k++) {
        const j = order[k];
        const jc = j % cols;
        const d = (jc - c) ** 2 + ((j - jc) / cols - r) ** 2;
        if (d < bestD) {
          bestD = d;
          best = owner[j];
        }
      }
      owner[idx] = best;
      order[filled++] = idx;
    }
  }

  let mom = 0;
  for (let k = 0; k < filled; k++) if (activeX[owner[order[k]]] === 0) mom++;
  return { cols, rows, order: order.subarray(0, filled), owner, activeX, embryo, momShare: filled ? mom / filled : 0.5, tissueCells: filled };
}

/** Silueta sedící kočky v rámečku 200 × 210. */
export const CAT_PATH =
  'M 62 54 L 56 12 L 88 38 Q 100 33 112 38 L 144 12 L 138 54 Q 150 76 138 96 Q 128 108 116 111 Q 150 124 157 162 Q 162 198 134 204 L 70 204 Q 40 198 44 162 Q 50 124 84 111 Q 72 108 62 96 Q 50 76 62 54 Z M 132 202 L 140 190 Q 174 188 173 162 Q 168 150 172 140 Q 186 146 184 168 Q 182 204 132 202 Z';
export const CAT_BOX = { w: 200, h: 210 };
