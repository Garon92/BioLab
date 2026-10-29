/**
 * Obrys červené krvinky pro plynulý přechod disk ↔ srpek.
 * Oba tvary mají stejný počet bodů ve stejném pořadí, takže stačí body lineárně prolnout.
 * Souřadnice jsou normované: disk má poloměr 1 a střed v (0, 0).
 */

const N_OUTER = 44;
const N_INNER = 44;

// Srpek = kruh C1 (střed 0,0, r 1) bez kruhu C2 (střed 0,0.42, r 0.8).
const C2Y = 0.42;
const C2R = 0.8;
const IY = (1 - C2R * C2R + C2Y * C2Y) / (2 * C2Y); // y průsečíků
const IX = Math.sqrt(1 - IY * IY);
const PHI1 = Math.atan2(IY, IX); // pravý průsečík na C1
const OUTER_SPAN = Math.PI + 2 * PHI1; // přes horní stranu
const INNER_FROM = Math.atan2(IY - C2Y, -IX); // levý průsečík na C2
const INNER_TO = Math.atan2(IY - C2Y, IX) + 2 * Math.PI; // pravý průsečík na C2 (přes horní stranu)

/** posun a protažení srpku, aby měl podobnou plochu a střed jako disk */
const SICKLE_STRETCH = 1.2;
const SICKLE_SHIFT = 0.22;

type Pt = [number, number];

function discPoints(): Pt[] {
  const pts: Pt[] = [];
  // horní oblouk stejně jako vnější oblouk srpku
  for (let i = 0; i < N_OUTER; i++) {
    const a = PHI1 - (OUTER_SPAN * i) / (N_OUTER - 1);
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  // zbytek kruhu přes spodní stranu
  const restFrom = PHI1 - OUTER_SPAN; // = π − PHI1 − 2π
  const restSpan = 2 * Math.PI - OUTER_SPAN;
  for (let i = 1; i <= N_INNER; i++) {
    const a = restFrom - (restSpan * i) / (N_INNER + 1);
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  return pts;
}

function sicklePoints(): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < N_OUTER; i++) {
    const a = PHI1 - (OUTER_SPAN * i) / (N_OUTER - 1);
    pts.push([Math.cos(a) * SICKLE_STRETCH, Math.sin(a) + SICKLE_SHIFT]);
  }
  for (let i = 1; i <= N_INNER; i++) {
    const a = INNER_FROM + ((INNER_TO - INNER_FROM) * i) / (N_INNER + 1);
    pts.push([C2R * Math.cos(a) * SICKLE_STRETCH, C2Y + C2R * Math.sin(a) + SICKLE_SHIFT]);
  }
  return pts;
}

const DISC = discPoints();
const SICKLE = sicklePoints();

/** SVG cesta obrysu: t = 0 disk, t = 1 srpek; střed (cx, cy), poloměr disku r, natočení ve stupních. */
export function rbcPath(t: number, cx: number, cy: number, r: number, rotateDeg = 0): string {
  const k = Math.max(0, Math.min(1, t));
  const rot = (rotateDeg * Math.PI) / 180;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  let d = '';
  for (let i = 0; i < DISC.length; i++) {
    const x = DISC[i][0] + (SICKLE[i][0] - DISC[i][0]) * k;
    const y = DISC[i][1] + (SICKLE[i][1] - DISC[i][1]) * k;
    const px = cx + r * (x * cos - y * sin);
    const py = cy + r * (x * sin + y * cos);
    d += `${i === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)} `;
  }
  return `${d}Z`;
}
