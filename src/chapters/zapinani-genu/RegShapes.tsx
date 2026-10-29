/**
 * Glyfy bílkovin a molekul pro oddíl o zapínání genů. Všechny jsou kreslené kolem bodu (0, 0),
 * takže je stačí posunout nadřazenou skupinou (<g transform> nebo <motion.g animate={{ x, y }}>).
 * Barvy jen přes třídy z reg.module.css (tokeny), nikdy přes style na motion prvcích.
 */
import s from './reg.module.css';

/** Aktivátor: zaoblené tělo se zářezem dole (sedne na DNA) a znaménkem plus. Spodek je v y = 9. */
export function ActivatorGlyph({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={scale === 1 ? undefined : `scale(${scale})`}>
      <path d="M -17 9 L -17 -5 Q -17 -13 -9 -13 L 9 -13 Q 17 -13 17 -5 L 17 9 L 9 9 Q 9 2 0 2 Q -9 2 -9 9 Z" className={s.activator} />
      <path d="M -5 -5.5 H 5 M 0 -10.5 V -0.5" className={s.activatorSign} />
    </g>
  );
}

/** Represor: hranatý blok s rovným spodkem (zakryje promotor) a znaménkem minus. Spodek je v y = 9. */
export function RepressorGlyph({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={scale === 1 ? undefined : `scale(${scale})`}>
      <path d="M -16 9 L -16 -7 L -10 -13 L 10 -13 L 16 -7 L 16 9 Z" className={s.repressor} />
      <path d="M -6 -3 H 6" className={s.repressorSign} />
    </g>
  );
}

/** RNA polymeráza: čárkovaná elipsa jako v kapitole Od genu k bílkovině. */
export function PolymeraseGlyph({ rx = 18, ry = 13 }: { rx?: number; ry?: number }) {
  return <ellipse rx={rx} ry={ry} className={s.pol} />;
}

/** Nukleozom: kotouček histonů, přes který se vpředu ovíjí DNA. Leží na DNA (střed v y = 0). */
export function NucleosomeGlyph({ r }: { r: number }) {
  return (
    <g>
      <circle r={r} className={s.nucCore} />
      <path d={`M ${-r} -1 Q 0 ${r * 1.35} ${r} -1`} className={s.nucWrap} />
    </g>
  );
}

/** Křížek „nemá kam sednout“. */
export function BlockedBadge() {
  return (
    <g aria-hidden="true">
      <circle r={6.5} className={s.badge} />
      <path d="M -2.6 -2.6 L 2.6 2.6 M 2.6 -2.6 L -2.6 2.6" className={s.badgeCross} />
    </g>
  );
}

/** Methylová značka na DNA (lízátko). Stonek vede z (0, 0) do (0, dir·len). */
export function MethylMark({ len = 11, dir = -1 }: { len?: number; dir?: 1 | -1 }) {
  return (
    <g>
      <line x1={0} y1={0} x2={0} y2={dir * len} className={s.methylStem} />
      <circle cx={0} cy={dir * (len + 2.6)} r={3.1} className={s.methylHead} />
    </g>
  );
}

/**
 * Vlnovka podél směru (dx, dy) – vlákno RNA. Začíná v (x, y), délka len, amplituda amp.
 * phase posune vlnu (pro „vlnění“ při animaci).
 */
export function wiggle(x: number, y: number, len: number, dx: number, dy: number, amp = 2.8, wave = 12, phase = 0): string {
  if (len <= 0.5) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n;
  const uy = dy / n;
  const step = 3;
  let d = '';
  for (let t = 0; t <= len + 0.01; t += step) {
    const tt = Math.min(t, len);
    // vlna se k začátku vlákna (u polymerázy) ztrácí, ať ocásek vyrůstá plynule
    const a = amp * Math.min(1, tt / 8) * Math.sin((2 * Math.PI * tt) / wave + phase);
    const px = x + ux * tt - uy * a;
    const py = y + uy * tt + ux * a;
    d += `${t === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)} `;
  }
  return d.trim();
}

/** Šestiúhelník (cukr) se středem (cx, cy). */
export function hexPath(cx: number, cy: number, r: number): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    d += `${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  return `${d}Z`;
}
