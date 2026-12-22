/**
 * Komu se předá úprava genu – čistá logika. Tělo je mapa buněk tří druhů. Podle toho, které buňky se upravily,
 * nese změnu jen krev, celé tělo, nebo náhodná mozaika. Dítě ji může dostat jedině přes zárodečnou buňku.
 */
import type { Rng } from '@/lib/random';

export type Where = 'krev' | 'zygota' | 'ctvrtina';
export type Tissue = 'telo' | 'krev' | 'zarodecne';

export interface BodyCell {
  x: number;
  y: number;
  tissue: Tissue;
}

/** Postava z buněk: t = tělo, k = krev, z = buňky, ze kterých vzniknou vajíčka nebo spermie. */
const MAP = [
  '.......ttt.......',
  '......ttttt......',
  '......ttttt......',
  '......ttttt......',
  '.......ttt.......',
  '........t........',
  '....ttttktttt....',
  '...tttttkttttt...',
  '..tttttkkkttttt..',
  '..tk.ttkkktt.kt..',
  '..tk.tttkttt.kt..',
  '..tk.tttkttt.kt..',
  '..tk.tttkttt.kt..',
  '..tk.tttkttt.kt..',
  '..tt.ttzzztt.tt..',
  '..tt.ttzzztt.tt..',
  '.....ttt.ttt.....',
  '.....tkt.tkt.....',
  '.....tkt.tkt.....',
  '.....tkt.tkt.....',
  '.....tkt.tkt.....',
  '.....tkt.tkt.....',
  '.....tkt.tkt.....',
  '.....ttt.ttt.....',
  '....tttt.tttt....',
];
const TISSUE: Record<string, Tissue> = { t: 'telo', k: 'krev', z: 'zarodecne' };
export const COLS = MAP[0].length;
export const ROWS = MAP.length;

export const BODY: readonly BodyCell[] = MAP.flatMap((row, y) =>
  [...row].flatMap((c, x) => (TISSUE[c] ? [{ x, y, tissue: TISSUE[c] }] : [])),
);

/** Které buňky těla nesou úpravu (ve stejném pořadí jako BODY). */
export function editedCells(where: Where, rng: Rng): boolean[] {
  if (where === 'krev') return BODY.map((c) => c.tissue === 'krev');
  if (where === 'zygota') return BODY.map(() => true);
  // Ze čtyř buněk embrya vzniknou čtyři rody buněk (upravený je rod 0). Tělo je z nich poskládané po skvrnách,
  // zárodečné buňky založí jen hrstka buněk, tady dvě náhodné – proto se k nim úprava dostane jen někdy.
  const centers = rng.shuffle(Array.from({ length: 16 }, (_, i) => i % 4)).map((line) => ({ line, x: rng.next() * COLS, y: rng.next() * ROWS }));
  const founders = [rng.int(0, 3), rng.int(0, 3)];
  return BODY.map((c) => {
    if (c.tissue === 'zarodecne') return rng.pick(founders) === 0;
    const near = centers.reduce((a, b) => ((a.x - c.x) ** 2 + (a.y - c.y) ** 2 <= (b.x - c.x) ** 2 + (b.y - c.y) ** 2 ? a : b));
    return near.line === 0;
  });
}

/** Kolik zárodečných buněk je upravených a kolik jich je celkem. */
export function germline(edited: readonly boolean[]): { edited: number; all: number } {
  const germ = BODY.flatMap((c, i) => (c.tissue === 'zarodecne' ? [edited[i]] : []));
  return { edited: germ.filter(Boolean).length, all: germ.length };
}

/** Šance, že jedno dítě úpravu zdědí: gameta vznikne z náhodné zárodečné buňky a nese jednu z jejích dvou kopií genu. */
export function childChance(edited: readonly boolean[], copies: 1 | 2): number {
  const g = germline(edited);
  return (g.edited / g.all) * (copies / 2);
}

/** Děti: true = zdědilo úpravu. */
export function drawChildren(edited: readonly boolean[], copies: 1 | 2, rng: Rng, n = 4): boolean[] {
  const p = childChance(edited, copies);
  return Array.from({ length: n }, () => rng.chance(p));
}
