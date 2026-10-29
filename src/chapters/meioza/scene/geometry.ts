/**
 * Geometrie animovaných scén dělení buňky (sdílí ji kapitola „meioza“ i „mitoza-meioza“).
 *
 * Scény se počítají v logickém rámci (u, v):
 *   u = osa dělení (spojnice pólů vřeténka), v = rovník, podél něj leží dlouhé osy chromozomů.
 * Na obrazovku se rámec mapuje podle `axis`:
 *   'x' → u = x, v = y (buňky se dělí doleva/doprava, chromozomy stojí svisle),
 *   'y' → u = y, v = x (buňky se dělí nahoru/dolů, chromozomy leží vodorovně).
 */
export type Axis = 'x' | 'y';

export function toXY(axis: Axis, u: number, v: number): [number, number] {
  return axis === 'x' ? [u, v] : [v, u];
}

export function fromXY(axis: Axis, x: number, y: number): [number, number] {
  return axis === 'x' ? [x, y] : [y, x];
}

/**
 * Úhel chromatidy na obrazovce. alpha = logický náklon od osy v (0 = chromozom leží podél rovníku).
 * Chromatida se kreslí s krátkým raménkem p nahoru (−y) a centromerou v počátku.
 */
export function screenRot(axis: Axis, alpha = 0): number {
  return axis === 'x' ? alpha : -90 - alpha;
}

/** Směr dlouhé osy (od p ke q) v logickém rámci pro náklon alpha. */
export function axisDir(alphaDeg: number): [number, number] {
  const a = (alphaDeg * Math.PI) / 180;
  return [-Math.sin(a), Math.cos(a)];
}

/** Kolmý směr (sesterské chromatidy vedle sebe) v logickém rámci pro náklon alpha. */
export function perpDir(alphaDeg: number): [number, number] {
  const a = (alphaDeg * Math.PI) / 180;
  return [Math.cos(a), Math.sin(a)];
}

/**
 * Obrys jednoho raménka chromatidy (stejný tvar jako ve sdíleném ChromosomeGlyph):
 * dir = −1 krátké raménko nahoru, +1 dlouhé raménko dolů; v centromeře se zužuje.
 */
export function armPath(w: number, far: number, dir: 1 | -1): string {
  const r0 = w / 2;
  const r = Math.max(0.5, Math.min(r0, far / 2));
  const pw = Math.min(r0 * 0.55, r);
  const neck = Math.min(r0 * 1.1, Math.max(0, far - r) * 0.6);
  const y = (v: number) => dir * v;
  const sweep = dir === 1 ? 1 : 0;
  const f = (n: number) => Number(n.toFixed(2));
  return [
    `M ${f(pw)} 0`,
    `Q ${f(r)} ${f(y(neck * 0.15))} ${f(r)} ${f(y(neck))}`,
    `L ${f(r)} ${f(y(far - r))}`,
    `A ${f(r)} ${f(r)} 0 0 ${sweep} ${f(-r)} ${f(y(far - r))}`,
    `L ${f(-r)} ${f(y(neck))}`,
    `Q ${f(-r)} ${f(y(neck * 0.15))} ${f(-pw)} 0`,
    'Z',
  ].join(' ');
}

/** Převod souřadnic ukazatele (clientX/Y) do souřadnic viewBoxu daného <svg>. */
export function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number): [number, number] | null {
  const m = svg.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}
