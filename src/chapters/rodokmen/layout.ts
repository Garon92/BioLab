/**
 * Rozvržení rodokmenu do řádků podle generací: manželské linky, linky potomků, sourozenecké
 * linky a svislé „kapky“ k dětem. Funguje pro strom, který vychází z jednoho zakladatele
 * (kořene) a do něhož se další lidé přiženili / přivdali (nemají v rodokmenu rodiče).
 * Smyčky (příbuzenské sňatky) tenhle algoritmus neumí – ty se kreslí ručně.
 */

export type PedSex = 'F' | 'M' | 'U';

export interface LayoutPerson {
  id: string;
  sex: PedSex;
}

export interface LayoutFam {
  id: string;
  /** u pohlaví 'U' jen „první partner“ */
  fatherId: string;
  motherId: string;
  childIds: readonly string[];
}

export interface LayoutOptions {
  /** velikost symbolu (strana čtverce / průměr kruhu) */
  size?: number;
  /** vodorovná vzdálenost středů sousedních symbolů */
  slot?: number;
  /** mezera navíc mezi podstromy sourozenců */
  sibGap?: number;
  /** mezera mezi skupinami dětí jednoho člověka s různými partnery */
  famGap?: number;
  rowH?: number;
  top?: number;
  left?: number;
  right?: number;
  /** místo pod posledním řádkem (popisky) */
  bottom?: number;
  /** jak vysoko nad dětmi vede sourozenecká linka */
  sibOffset?: number;
  /** strana, na kterou se kreslí partner; výchozí: na vnější stranu sourozenecké řady */
  partnerSide?: (person: LayoutPerson, sibIndex: number, sibCount: number) => 'left' | 'right';
}

export interface PedLine {
  id: string;
  kind: 'mate' | 'descent' | 'sibship' | 'drop';
  d: string;
  famId: string;
  childId?: string;
}

export interface FamGeometry {
  id: string;
  fatherId: string;
  motherId: string;
  /** střed manželské linky */
  mx: number;
  y: number;
  sibY: number;
  childIds: readonly string[];
}

export interface PedLayout {
  width: number;
  height: number;
  size: number;
  rowH: number;
  top: number;
  rows: number;
  pos: Record<string, { x: number; y: number; gen: number }>;
  lines: PedLine[];
  fams: Record<string, FamGeometry>;
  /** rodina, ve které se člověk narodil */
  birthFam: Record<string, string>;
}

const DEFAULTS = {
  size: 30,
  slot: 47,
  sibGap: 9,
  famGap: 16,
  rowH: 96,
  top: 30,
  left: 34,
  right: 14,
  bottom: 40,
  sibOffset: 18,
};

export function defaultPartnerSide(person: LayoutPerson, sibIndex: number, sibCount: number): 'left' | 'right' {
  const mid = (sibCount - 1) / 2;
  if (sibCount > 1 && sibIndex < mid) return 'left';
  if (sibCount > 1 && sibIndex > mid) return 'right';
  // jedináček nebo prostřední sourozenec: muž vlevo, žena vpravo
  return person.sex === 'F' ? 'left' : 'right';
}

export function layoutPedigree(
  persons: readonly LayoutPerson[],
  fams: readonly LayoutFam[],
  rootId: string,
  options: LayoutOptions = {},
): PedLayout {
  const o = { ...DEFAULTS, ...options };
  const partnerSide = options.partnerSide ?? defaultPartnerSide;
  const byId = new Map(persons.map((p) => [p.id, p]));
  const birthFam: Record<string, string> = {};
  for (const f of fams) for (const c of f.childIds) birthFam[c] = f.id;
  const isBlood = (id: string) => id === rootId || birthFam[id] !== undefined;

  // rodiny podle pokrevního člena (v zadaném pořadí)
  const famsOf = new Map<string, LayoutFam[]>();
  const partnerIn = new Map<string, string>(); // famId -> id partnera
  for (const f of fams) {
    const blood = isBlood(f.fatherId) ? f.fatherId : f.motherId;
    const partner = blood === f.fatherId ? f.motherId : f.fatherId;
    partnerIn.set(f.id, partner);
    const list = famsOf.get(blood) ?? [];
    list.push(f);
    famsOf.set(blood, list);
  }
  const famById = new Map(fams.map((f) => [f.id, f]));

  const widthMemo = new Map<string, number>();
  const kidsWidth = (fs: readonly LayoutFam[]): number => {
    let w = 0;
    let groups = 0;
    for (const f of fs) {
      if (!f.childIds.length) continue;
      groups++;
      w += f.childIds.reduce((acc, c) => acc + measure(c), 0) + o.sibGap * (f.childIds.length - 1);
    }
    return w + o.famGap * Math.max(0, groups - 1);
  };
  function measure(id: string): number {
    const memo = widthMemo.get(id);
    if (memo !== undefined) return memo;
    const fs = famsOf.get(id) ?? [];
    const w = fs.length === 0 ? o.slot : Math.max(o.slot * (1 + Math.min(2, fs.length)), kidsWidth(fs));
    widthMemo.set(id, w);
    return w;
  }

  const pos: Record<string, { x: number; y: number; gen: number }> = {};
  const rowY = (gen: number) => o.top + o.size / 2 + gen * o.rowH;
  let maxGen = 0;

  function place(id: string, left: number, width: number, gen: number) {
    maxGen = Math.max(maxGen, gen);
    const y = rowY(gen);
    const fs = (famsOf.get(id) ?? []).slice(0, 2);
    if (!fs.length) {
      pos[id] = { x: left + width / 2, y, gen };
      return;
    }
    const kw = kidsWidth(fs);
    let cursor = left + (width - kw) / 2;
    const spans: ({ first: number; last: number } | null)[] = [];
    for (const f of fs) {
      if (!f.childIds.length) {
        spans.push(null);
        continue;
      }
      let first = Infinity;
      let last = -Infinity;
      f.childIds.forEach((c, i) => {
        const w = measure(c);
        place(c, cursor, w, gen + 1);
        first = Math.min(first, pos[c].x);
        last = Math.max(last, pos[c].x);
        cursor += w + (i < f.childIds.length - 1 ? o.sibGap : 0);
      });
      cursor += o.famGap;
      spans.push({ first, last });
    }
    const real = spans.filter((s): s is { first: number; last: number } => s !== null);
    const rawCenter = real.length ? (real[0].first + real[real.length - 1].last) / 2 : left + width / 2;
    if (fs.length === 1) {
      const partner = partnerIn.get(fs[0].id)!;
      const center = clamp(rawCenter, left + o.slot, left + width - o.slot);
      const bf = birthFam[id];
      const sibs = bf ? famById.get(bf)!.childIds : [id];
      const side = partnerSide(byId.get(id) ?? { id, sex: 'U' }, Math.max(0, sibs.indexOf(id)), sibs.length);
      if (side === 'right') {
        pos[id] = { x: center - o.slot / 2, y, gen };
        pos[partner] = { x: center + o.slot / 2, y, gen };
      } else {
        pos[partner] = { x: center - o.slot / 2, y, gen };
        pos[id] = { x: center + o.slot / 2, y, gen };
      }
    } else {
      const center = clamp(rawCenter, left + o.slot * 1.5, left + width - o.slot * 1.5);
      pos[id] = { x: center, y, gen };
      pos[partnerIn.get(fs[0].id)!] = { x: center - o.slot, y, gen };
      pos[partnerIn.get(fs[1].id)!] = { x: center + o.slot, y, gen };
    }
  }

  const totalW = measure(rootId);
  place(rootId, o.left, totalW, 0);

  const lines: PedLine[] = [];
  const famGeo: Record<string, FamGeometry> = {};
  const half = o.size / 2;
  for (const f of fams) {
    const a = pos[f.fatherId];
    const b = pos[f.motherId];
    if (!a || !b) continue;
    const y = a.y;
    const xl = Math.min(a.x, b.x);
    const xr = Math.max(a.x, b.x);
    const mx = (xl + xr) / 2;
    const sibY = y + o.rowH - half - o.sibOffset;
    famGeo[f.id] = { id: f.id, fatherId: f.fatherId, motherId: f.motherId, mx, y, sibY, childIds: f.childIds };
    lines.push({ id: `mate:${f.id}`, kind: 'mate', famId: f.id, d: `M ${r(xl + half)} ${r(y)} L ${r(xr - half)} ${r(y)}` });
    if (!f.childIds.length) continue;
    lines.push({ id: `desc:${f.id}`, kind: 'descent', famId: f.id, d: `M ${r(mx)} ${r(y)} L ${r(mx)} ${r(sibY)}` });
    const xs = f.childIds.map((c) => pos[c].x);
    const sl = Math.min(mx, ...xs);
    const sr = Math.max(mx, ...xs);
    if (sr - sl > 0.5) lines.push({ id: `sib:${f.id}`, kind: 'sibship', famId: f.id, d: `M ${r(sl)} ${r(sibY)} L ${r(sr)} ${r(sibY)}` });
    for (const c of f.childIds) {
      const p = pos[c];
      lines.push({ id: `drop:${c}`, kind: 'drop', famId: f.id, childId: c, d: `M ${r(p.x)} ${r(sibY)} L ${r(p.x)} ${r(p.y - half)}` });
    }
  }

  return {
    width: o.left + totalW + o.right,
    height: rowY(maxGen) + half + o.bottom,
    size: o.size,
    rowH: o.rowH,
    top: o.top,
    rows: maxGen + 1,
    pos,
    lines,
    fams: famGeo,
    birthFam,
  };
}

/** Cesta od středu manželské linky rodičů dolů k dítěti. */
export function coupleToChildPath(layout: PedLayout, childId: string): string | null {
  const famId = layout.birthFam[childId];
  const f = famId ? layout.fams[famId] : undefined;
  const c = layout.pos[childId];
  if (!f || !c) return null;
  return `M ${r(f.mx)} ${r(f.y)} L ${r(f.mx)} ${r(f.sibY)} L ${r(c.x)} ${r(f.sibY)} L ${r(c.x)} ${r(c.y - layout.size / 2)}`;
}

/** Cesta od konkrétního rodiče (po manželské lince) dolů k dítěti. */
export function parentToChildPath(layout: PedLayout, parentId: string, childId: string): string | null {
  const famId = layout.birthFam[childId];
  const f = famId ? layout.fams[famId] : undefined;
  const p = layout.pos[parentId];
  const c = layout.pos[childId];
  if (!f || !p || !c) return null;
  const edge = p.x < f.mx ? p.x + layout.size / 2 : p.x - layout.size / 2;
  return `M ${r(edge)} ${r(f.y)} L ${r(f.mx)} ${r(f.y)} L ${r(f.mx)} ${r(f.sibY)} L ${r(c.x)} ${r(f.sibY)} L ${r(c.x)} ${r(c.y - layout.size / 2)}`;
}

/** Popisky podle konvence: generace římsky, lidé v řádku zleva doprava (II-3). */
export function generationLabels(layout: PedLayout): Record<string, string> {
  const rows = new Map<number, { id: string; x: number }[]>();
  for (const [id, p] of Object.entries(layout.pos)) {
    const list = rows.get(p.gen) ?? [];
    list.push({ id, x: p.x });
    rows.set(p.gen, list);
  }
  const out: Record<string, string> = {};
  for (const [gen, list] of rows) {
    list.sort((a, b) => a.x - b.x);
    list.forEach((p, i) => (out[p.id] = `${ROMAN[gen] ?? gen + 1}-${i + 1}`));
  }
  return out;
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

function clamp(v: number, lo: number, hi: number): number {
  if (hi < lo) return (lo + hi) / 2;
  return Math.min(hi, Math.max(lo, v));
}

function r(v: number): number {
  return Math.round(v * 10) / 10;
}
