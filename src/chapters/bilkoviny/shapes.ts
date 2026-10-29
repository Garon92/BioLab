/** Jednoduché tvary pro schémata (bílkoviny, molekuly). */

/** Zaoblený „organický“ obrys kolem středu; seed mění tvar, aby každá kulička vypadala jinak. */
export function blobPath(cx: number, cy: number, rx: number, ry: number, seed = 0, wobble = 0.1): string {
  const pts: string[] = [];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * Math.sin(3 * a + seed) + wobble * 0.7 * Math.cos(5 * a + seed * 1.7);
    pts.push(`${(cx + rx * k * Math.cos(a)).toFixed(1)} ${(cy + ry * k * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}
