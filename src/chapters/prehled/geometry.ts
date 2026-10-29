/**
 * Trať mapy koloběhu: lomená čára se zaoblenými rohy (oblouky kružnice), kterou umíme
 * vykreslit jako SVG cestu a zároveň po ní spočítat polohu v libovolné vzdálenosti od začátku –
 * podle toho jezdí žetony s chromozomy. Bez měření v DOM, takže to jde i otestovat.
 */

export type Pt = readonly [number, number];

export interface PathPoint {
  x: number;
  y: number;
  /** směr pohybu v radiánech (0 = doprava, y roste dolů) */
  angle: number;
}

export interface PathGeom {
  d: string;
  length: number;
  /** bod ve vzdálenosti s od začátku (s se ořízne na 0…length) */
  at(s: number): PathPoint;
}

interface LinePiece {
  kind: 'line';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  len: number;
}

interface ArcPiece {
  kind: 'arc';
  cx: number;
  cy: number;
  r: number;
  a0: number;
  dir: 1 | -1;
  len: number;
}

type Piece = LinePiece | ArcPiece;

const fmt = (v: number) => (Math.round(v * 100) / 100).toString();

function dist(a: Pt, b: Pt): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/**
 * Cesta přes body `points`; každý vnitřní roh se zaoblí obloukem o poloměru `radius`
 * (zmenší se, když by se nevešel).
 */
export function roundedPath(points: readonly Pt[], radius: number): PathGeom {
  if (points.length < 2) throw new Error('roundedPath potřebuje aspoň dva body');
  const pieces: Piece[] = [];
  let d = `M ${fmt(points[0][0])} ${fmt(points[0][1])}`;
  let cur: Pt = points[0];

  const addLine = (to: Pt) => {
    const len = dist(cur, to);
    if (len > 1e-6) {
      pieces.push({ kind: 'line', x0: cur[0], y0: cur[1], x1: to[0], y1: to[1], len });
      d += ` L ${fmt(to[0])} ${fmt(to[1])}`;
    }
    cur = to;
  };

  const n = points.length;
  for (let i = 1; i < n; i++) {
    const p = points[i];
    if (i === n - 1) {
      addLine(p);
      break;
    }
    const prev = points[i - 1];
    const next = points[i + 1];
    const inLen = dist(prev, p);
    const outLen = dist(p, next);
    if (inLen < 1e-6 || outLen < 1e-6) {
      addLine(p);
      continue;
    }
    const u: Pt = [(p[0] - prev[0]) / inLen, (p[1] - prev[1]) / inLen];
    const v: Pt = [(next[0] - p[0]) / outLen, (next[1] - p[1]) / outLen];
    const dot = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]));
    const phi = Math.acos(dot);
    if (phi < 1e-4 || radius <= 0) {
      addLine(p);
      continue;
    }
    // kolik z přilehlých úseků smí oblouk spotřebovat (sdílený úsek dělí na půl)
    const maxIn = inLen * (i === 1 ? 1 : 0.5);
    const maxOut = outLen * (i === n - 2 ? 1 : 0.5);
    const t = Math.min(radius * Math.tan(phi / 2), maxIn, maxOut);
    const r = t / Math.tan(phi / 2);
    const A: Pt = [p[0] - u[0] * t, p[1] - u[1] * t];
    const B: Pt = [p[0] + v[0] * t, p[1] + v[1] * t];
    addLine(A);
    const cross = u[0] * v[1] - u[1] * v[0];
    const dir: 1 | -1 = cross > 0 ? 1 : -1;
    const nrm: Pt = dir > 0 ? [-u[1], u[0]] : [u[1], -u[0]];
    const cx = A[0] + nrm[0] * r;
    const cy = A[1] + nrm[1] * r;
    const a0 = Math.atan2(A[1] - cy, A[0] - cx);
    pieces.push({ kind: 'arc', cx, cy, r, a0, dir, len: r * phi });
    d += ` A ${fmt(r)} ${fmt(r)} 0 0 ${dir > 0 ? 1 : 0} ${fmt(B[0])} ${fmt(B[1])}`;
    cur = B;
  }

  const length = pieces.reduce((a, pc) => a + pc.len, 0);

  const at = (sRaw: number): PathPoint => {
    let s = Math.max(0, Math.min(length, sRaw));
    for (let i = 0; i < pieces.length; i++) {
      const pc = pieces[i];
      if (s <= pc.len || i === pieces.length - 1) {
        const k = pc.len > 0 ? Math.min(1, s / pc.len) : 0;
        if (pc.kind === 'line') {
          return {
            x: pc.x0 + (pc.x1 - pc.x0) * k,
            y: pc.y0 + (pc.y1 - pc.y0) * k,
            angle: Math.atan2(pc.y1 - pc.y0, pc.x1 - pc.x0),
          };
        }
        const th = pc.a0 + pc.dir * (k * pc.len) / pc.r;
        return {
          x: pc.cx + pc.r * Math.cos(th),
          y: pc.cy + pc.r * Math.sin(th),
          angle: th + (pc.dir * Math.PI) / 2,
        };
      }
      s -= pc.len;
    }
    const last = points[points.length - 1];
    return { x: last[0], y: last[1], angle: 0 };
  };

  return { d, length, at };
}

/** Plynulé zrychlení a zpomalení (0…1 → 0…1). */
export function easeInOut(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}
