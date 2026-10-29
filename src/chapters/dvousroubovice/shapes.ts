/**
 * Schematické tvary pro SVG: báze (purin = šestiúhelník + pětiúhelník, pyrimidin = šestiúhelník),
 * cukr (pětiúhelník) a pomocné výpočty. Tvary jsou v místních souřadnicích: báze začíná v x0
 * (místo připojení k cukru) a míří doprava, střed na y = 0.
 */
import type { DnaBase } from '@/lib/genetics/dna';

export type Pt = [number, number];

export function pointsAttr(pts: readonly Pt[]): string {
  return pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

/** šestiúhelník se svislými stranami vlevo a vpravo */
export function hexagon(cx: number, cy: number, side: number): Pt[] {
  return [-90, -30, 30, 90, 150, 210].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + side * Math.cos(a), cy + side * Math.sin(a)] as Pt;
  });
}

/** pravidelný pětiúhelník se svislou stranou vpravo (sdílenou se šestiúhelníkem) */
export function pentagonLeftOf(edgeX: number, cy: number, side: number): Pt[] {
  const apothem = side / (2 * Math.tan(Math.PI / 5));
  const circ = side / (2 * Math.sin(Math.PI / 5));
  const cx = edgeX - apothem;
  return [36, 108, 180, 252, 324].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + circ * Math.cos(a), cy + circ * Math.sin(a)] as Pt;
  });
}

export const HEX_W = Math.sqrt(3); // šířka šestiúhelníku ve stranách
export const PENT_D = 1 / (2 * Math.tan(Math.PI / 5)) + 1 / (2 * Math.sin(Math.PI / 5)); // hloubka pětiúhelníku

export interface BaseShape {
  rings: Pt[][];
  /** x hrany, která míří k partnerovi */
  tipX: number;
  /** střed šestiúhelníku – sem patří písmeno */
  letterX: number;
}

export function isPurineBase(b: DnaBase): boolean {
  return b === 'A' || b === 'G';
}

/** tvar báze začínající v x0, side = délka strany kruhu */
export function baseShape(base: DnaBase, x0: number, side: number): BaseShape {
  if (isPurineBase(base)) {
    const edge = x0 + PENT_D * side;
    const cx = edge + (HEX_W / 2) * side;
    return { rings: [pentagonLeftOf(edge, 0, side), hexagon(cx, 0, side)], tipX: edge + HEX_W * side, letterX: cx };
  }
  const cx = x0 + (HEX_W / 2) * side;
  return { rings: [hexagon(cx, 0, side)], tipX: x0 + HEX_W * side, letterX: cx };
}

/** délka báze od místa připojení po hranu k partnerovi */
export function baseLength(base: DnaBase, side: number): number {
  return (isPurineBase(base) ? PENT_D + HEX_W : HEX_W) * side;
}

/** pětiúhelník cukru s vrcholem C1′ vpravo (úhly v SVG po směru hodin) */
export function sugarPentagon(cx: number, cy: number, r: number): Pt[] {
  return [0, 72, 144, 216, 288].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
}
