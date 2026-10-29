/**
 * Plynulý přelet kamery pro scénu „ve stejném měřítku“ (čistá matematika, bez Reactu – kvůli testům).
 */

/** kamera: střed a šířka viditelného výřezu, obojí v µm */
export interface Cam {
  x: number;
  y: number;
  w: number;
}

/**
 * Plynulý přelet kamery (van Wijk a Nuij 2003): mezi vzdálenými místy se pohled nejdřív oddálí, pak
 * přejede a znovu přiblíží, takže je pořád vidět, kde v měřítku jsme. Vrací polohu pro t ∈ [0, 1] a délku cesty.
 */
export function zoomFlight(p0: Cam, p1: Cam): { at: (t: number) => Cam; length: number } {
  const rho = Math.SQRT2;
  const r2 = rho * rho;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const d2 = dx * dx + dy * dy;
  const d1 = Math.sqrt(d2);
  if (d1 < 1e-6 * p0.w) {
    const S = Math.log(p1.w / p0.w) / rho;
    return { length: Math.abs(S), at: (t) => ({ x: p0.x + t * dx, y: p0.y + t * dy, w: p0.w * Math.exp(rho * t * S) }) };
  }
  const b0 = (p1.w * p1.w - p0.w * p0.w + r2 * r2 * d2) / (2 * p0.w * r2 * d1);
  const b1 = (p1.w * p1.w - p0.w * p0.w - r2 * r2 * d2) / (2 * p1.w * r2 * d1);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / rho;
  const coshR0 = Math.cosh(r0);
  return {
    length: S,
    at: (t) => {
      const s = t * S;
      const u = (p0.w / (r2 * d1)) * (coshR0 * Math.tanh(rho * s + r0) - Math.sinh(r0));
      return { x: p0.x + u * dx, y: p0.y + u * dy, w: (p0.w * coshR0) / Math.cosh(rho * s + r0) };
    },
  };
}
