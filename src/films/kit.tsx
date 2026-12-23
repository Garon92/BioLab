/**
 * Stavebnice filmů: herci, kteří mezi obrazy plynule přejíždějí, a hotové rekvizity (lidé, chromozomy, buňky,
 * písmena DNA…). Jeviště má 400 × 300 jednotek, horních 34 patří štítkům pojmů. Každá rekvizita má střed v [0, 0].
 */
import { useId, type CSSProperties, type ReactNode } from 'react';

/** Kde herec stojí: [x, y, zvětšení, průhlednost, otočení ve stupních] */
export type Pose = readonly [x: number, y: number, s?: number, o?: number, r?: number];
/** Poloha podle obrazu. Klíč je číslo obrazu od nuly, nebo rozsah '2-4'. */
export type Poses = Readonly<Record<string, Pose>>;

/** Poloha v daném obraze. Kde herec nehraje, zůstane průhledný tam, odkud odešel (nebo kde se teprve objeví). */
export function poseAt(at: Poses, i: number): { pose: Pose; on: boolean } {
  let before: [number, Pose] | undefined;
  let after: [number, Pose] | undefined;
  for (const [key, pose] of Object.entries(at)) {
    const [a, b = a] = key.split('-').map(Number);
    if (a <= i && i <= b) return { pose, on: true };
    if (b < i && (!before || b > before[0])) before = [b, pose];
    if (a > i && (!after || a < after[0])) after = [a, pose];
  }
  return { pose: (before ?? after)![1], on: false };
}

/** Herec. `wait` zpozdí jeho přejezd (ms), aby se na jevišti nehýbalo všechno naráz. */
export function A({ i, at, wait = 0, children }: { i: number; at: Poses; wait?: number; children: ReactNode }) {
  const { pose: [x, y, s = 1, o = 1, r = 0], on } = poseAt(at, i);
  return (
    <g className="f-a" data-on={on}
      style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`, opacity: on ? o : 0, transitionDelay: `${wait}ms` }}>
      {children}
    </g>
  );
}

/** Výjev, který patří jen k vyjmenovaným obrazům: <S i={i} at="2-3">. */
export function S({ i, at, wait, children }: { i: number; at: string; wait?: number; children: ReactNode }) {
  return <A i={i} at={{ [at]: [0, 0] }} wait={wait}>{children}</A>;
}

/**
 * Umístění a jednorázový pohyb při příchodu na scénu.
 * cls: f-pop (vyskočí), f-rise (vyjede zdola), f-fade, f-draw (čára se nakreslí), f-bob, f-pulse, f-spin (dokola)
 * from: odkud na své místo přijede [dx, dy], ms: jak dlouho mu to trvá
 */
export function P({ x = 0, y = 0, s = 1, r = 0, d = 0, cls, from, ms, children }: {
  x?: number; y?: number; s?: number; r?: number; d?: number; cls?: string; from?: readonly [number, number]; ms?: number; children: ReactNode;
}) {
  if (from) {
    const start = { ...delay(d), '--fx': `${from[0]}px`, '--fy': `${from[1]}px`, animationDuration: ms && `${ms}ms` } as CSSProperties;
    return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><g className="f-from" style={start}>{children}</g></g>;
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {cls ? <g className={cls} style={delay(d)}>{children}</g> : children}
    </g>
  );
}

export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** Popisek. */
export function T({ x = 0, y = 0, s = 15, c = 'var(--ink)', b, a = 'middle', children }: {
  x?: number; y?: number; s?: number; c?: string; b?: boolean; a?: 'start' | 'middle' | 'end'; children: ReactNode;
}) {
  return <text x={x} y={y} textAnchor={a} style={{ fontSize: s, fill: c, fontWeight: b ? 720 : 570 }}>{children}</text>;
}

/** Popisek na barevném podkladu, čitelný i přes obrázek. */
export function Tag({ x = 0, y = 0, s = 14, c = 'var(--ink)', ink = 'var(--surface)', children }: {
  x?: number; y?: number; s?: number; c?: string; ink?: string; children: string;
}) {
  const w = children.length * s * 0.57 + s * 1.3;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-s * 0.86} width={w} height={s * 1.72} rx={s * 0.86} fill={c} />
      <text y={s * 0.35} textAnchor="middle" style={{ fontSize: s, fill: ink, fontWeight: 680 }}>{children}</text>
    </g>
  );
}

/** Šipka, volitelně prohnutá (`bend` v jednotkách kolmo na směr). */
export function Arrow({ from, to, bend = 0, c = 'var(--ink-3)', w = 3, d, cls = 'f-draw' }: {
  from: readonly [number, number]; to: readonly [number, number]; bend?: number; c?: string; w?: number; d?: number; cls?: string;
}) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * bend;
  const cy = (y1 + y2) / 2 + ((x2 - x1) / len) * bend;
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const head = w * 3.4;
  const tip = (a: number) => `${x2 - Math.cos(angle + a) * head} ${y2 - Math.sin(angle + a) * head}`;
  return (
    <g className={cls} style={d === undefined ? undefined : delay(d)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path pathLength={1} d={`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`} />
      <path pathLength={1} d={`M${tip(0.5)}L${x2} ${y2}L${tip(-0.5)}`} />
    </g>
  );
}

export const MOM = 'var(--origin-mom)';
export const DAD = 'var(--origin-dad)';
/** děda z máminy strany */
export const MGF = 'var(--origin-mgf)';
/** babička z tátovy strany */
export const PGM = 'var(--origin-pgm)';
export const GREY = 'var(--film-grey)';

/** Postava. who: f žena, m muž, x bez rozlišení, k dítě, b miminko; long = dlouhé vlasy */
export function Person({ who = 'x', long = who === 'f', c = 'var(--film-cloth)', c2, hair = 'var(--film-hair)', skin = 'var(--film-skin)', mood = 'ok' }: {
  who?: 'f' | 'm' | 'x' | 'k' | 'b'; long?: boolean; c?: string; c2?: string; hair?: string; skin?: string; mood?: 'ok' | 'sad' | 'none';
}) {
  const half = useId();
  const face = mood !== 'none' && (
    <g>
      <circle cx={-6.5} cy={-13} r={2} fill="#2b2320" />
      <circle cx={6.5} cy={-13} r={2} fill="#2b2320" />
      <path d={mood === 'ok' ? 'M-5.5-5.5q5.5 5 11 0' : 'M-5.5-2.5q5.5-5 11 0'} fill="none" stroke="#2b2320" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
  if (who === 'b') {
    return (
      <g>
        <path d="M-21 6h42v18a21 21 0 0 1-42 0z" fill={c} />
        {c2 && <path d="M0 6h21v18a21 21 0 0 1-21 21z" fill={c2} />}
        <circle cy={-10} r={19} fill={skin} />
        <path d="M-4-29q8-6 9 2" fill="none" stroke={hair} strokeWidth={3} strokeLinecap="round" />
        {face}
      </g>
    );
  }
  return (
    <g transform={who === 'k' ? 'scale(.86)' : undefined}>
      {long && <path d="M-23-14a23 23 0 0 1 46 0v18a8 8 0 0 1-8 8h-30a8 8 0 0 1-8-8z" fill={hair} />}
      {c2 && <clipPath id={half}><rect width={40} height={60} y={-5} /></clipPath>}
      <path d={BUST} fill={c} />
      {c2 && <path d={BUST} fill={c2} clipPath={`url(#${half})`} />}
      <circle cy={-12} r={18} fill={skin} />
      {long && <path d="M-19-12a19 19 0 0 1 38 0q-12-1-18-10q-6 9-20 10z" fill={hair} />}
      {!long && <path d="M-19.5-13a19.5 19.5 0 0 1 39 0q-4-9-11-9h-14q-10 0-14 9z" fill={hair} />}
      {face}
    </g>
  );
}
const BUST = 'M-31 38v-9a23 23 0 0 1 23-23h16a23 23 0 0 1 23 23v9a5 5 0 0 1-5 5h-52a5 5 0 0 1-5-5z';

/** Celá postava od hlavy k patě, vysoká h jednotek, stojí na [0, 0]. */
export function Body({ h = 120, c = 'var(--film-cloth)', hair = 'var(--film-hair)', long }: { h?: number; c?: string; hair?: string; long?: boolean }) {
  return (
    <g transform={`scale(${h / 120})`}>
      {long && <path d="M-14.5-107a14.5 13 0 0 1 29 0v15a5 5 0 0 1-5 5h-19a5 5 0 0 1-5-5z" fill={hair} />}
      <path d="M-9-52h18v48a4 4 0 0 1-4 4h-1a3 3 0 0 1-3-3v-26h-2v26a3 3 0 0 1-3 3h-1a4 4 0 0 1-4-4z" fill="var(--ink-2)" />
      <path d="M-19-84a10 10 0 0 1 10-10h18a10 10 0 0 1 10 10v28a4 4 0 0 1-8 0v-22v32h-22v-32v22a4 4 0 0 1-8 0z" fill={c} />
      <circle cy={-107} r={12} fill="var(--film-skin)" />
      <path d="M-13-107a13 13 0 0 1 26 0q-4-6-13-6t-13 6z" fill={hair} />
    </g>
  );
}

/** Malá postavička do davu. */
export function Mini({ c = 'var(--film-grey)', x = 0, y = 0, s = 1, d }: { c?: string; x?: number; y?: number; s?: number; d?: number }) {
  return (
    <P x={x} y={y} s={s} d={d} cls={d === undefined ? undefined : 'f-pop'}>
      <circle cy={-7} r={5} fill={c} className="f-c" />
      <path d="M-8 10v-3a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v3z" fill={c} className="f-c" />
    </P>
  );
}

const rodPath = (h: number, w: number, cen: number) => {
  const r = w / 2;
  const top = -h * cen;
  const bottom = h * (1 - cen);
  const n = r * 0.52;
  return `M${-r} ${top + r}a${r} ${r} 0 0 1 ${w} 0V-6Q${r}-1 ${n} 0Q${r} 1 ${r} 6V${bottom - r}a${r} ${r} 0 0 1 ${-w} 0V6Q${-r} 1 ${-n} 0Q${-r}-1 ${-r}-6z`;
};

export type Seg = string | readonly [color: string, share: number];

/**
 * Chromozom (jedna chromatida). Střed je v centromeře. segs: barvy shora dolů, stejně vysoké, nebo [barva, podíl].
 * bands: proužky genů [poloha 0–1, barva].
 */
export function Rod({ h = 96, w = 16, cen = 0.42, segs = [GREY], bands = [] }: {
  h?: number; w?: number; cen?: number; segs?: readonly Seg[]; bands?: readonly (readonly [at: number, color: string])[];
}) {
  const id = useId();
  const total = segs.reduce((n, seg) => n + (typeof seg === 'string' ? 1 : seg[1]), 0);
  let y = -h * cen;
  return (
    <g>
      <clipPath id={id}><path d={rodPath(h, w, cen)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {segs.map((seg, k) => {
          const size = (h * (typeof seg === 'string' ? 1 : seg[1])) / total;
          const rect = <rect key={k} className="f-c" x={-w / 2} y={y} width={w} height={size + 0.6} fill={typeof seg === 'string' ? seg : seg[0]} />;
          y += size;
          return rect;
        })}
        {bands.map(([at, color], k) => <rect key={`b${k}`} className="f-c" x={-w / 2} y={h * (at - cen) - 4} width={w} height={8} fill={color} />)}
      </g>
    </g>
  );
}

/** Zkopírovaný chromozom: dvě chromatidy spojené v centromeře. */
export function Xrod({ left, right, spread = 13, ...rest }: {
  left: readonly Seg[]; right?: readonly Seg[]; spread?: number; h?: number; w?: number; cen?: number;
  bands?: readonly (readonly [number, string])[];
}) {
  return (
    <g>
      <g transform={`rotate(${spread})`}><Rod segs={left} {...rest} /></g>
      <g transform={`rotate(${-spread})`}><Rod segs={right ?? left} {...rest} /></g>
    </g>
  );
}

/** Buňka s jádrem (nucleus = poloměr jádra, 0 bez jádra). */
export function Cell({ r = 60, c = 'var(--accent)', nucleus = r * 0.5, children }: { r?: number; c?: string; nucleus?: number; children?: ReactNode }) {
  return (
    <g>
      <circle r={r} fill="var(--surface)" />
      <circle r={r} fill={c} fillOpacity={0.13} stroke={c} strokeWidth={2.5} />
      {nucleus > 0 && <circle r={nucleus} fill={c} fillOpacity={0.2} />}
      {children}
    </g>
  );
}

/** Spermie hlavičkou doprava. */
export function Sperm({ c = DAD, tail = true }: { c?: string; tail?: boolean }) {
  return (
    <g>
      {tail && <g transform="translate(-14 0)"><path className="f-tail" d="M0 0c-10-9-18 9-28 0s-18 9-28 0s-14 5-20 1" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" /></g>}
      <ellipse rx={16} ry={11} fill="var(--surface)" />
      <ellipse rx={16} ry={11} fill={c} fillOpacity={0.3} stroke={c} strokeWidth={2.5} />
    </g>
  );
}

/** Velká spermie hlavičkou nahoru, dovnitř se vejde chromozom. */
export function SpermBig({ c = DAD }: { c?: string }) {
  return (
    <g>
      <g transform="translate(0 64) rotate(90)"><path className="f-tail" d="M0 0c10-14 18-14 28 0s18 14 28 0" fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" /></g>
      <ellipse rx={44} ry={66} fill="var(--surface)" />
      <ellipse rx={44} ry={66} fill={c} fillOpacity={0.13} stroke={c} strokeWidth={2.5} />
    </g>
  );
}

export type Letter = 'A' | 'C' | 'G' | 'T' | 'U';
export const PAIR: Readonly<Record<Letter, Letter>> = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A' };
const VAR: Readonly<Record<Letter, string>> = { A: 'a', C: 'c', G: 'g', T: 't', U: 'u' };
export const baseColor = (b: Letter) => `var(--base-${VAR[b]})`;

/** Písmeno DNA jako barevná destička. */
export function B({ b, x = 0, y = 0, s = 26, ghost }: { b: Letter; x?: number; y?: number; s?: number; ghost?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={ghost ? 0.25 : undefined}>
      <rect className="f-c" x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.24} fill={baseColor(b)} />
      <text y={s * 0.235} textAnchor="middle" style={{ fontSize: s * 0.66, fontWeight: 760, fill: `var(--base-${VAR[b]}-ink)` }}>{b}</text>
    </g>
  );
}

/** Vlákno písmen vedle sebe. `y` je střed destiček, `rail` strana cukr-fosfátové kostry. */
export function Strand({ seq, x = 0, y = 0, gap = 30, s = 26, rail = 0, mark, hide, d }: {
  seq: string; x?: number; y?: number; gap?: number; s?: number; rail?: -1 | 0 | 1; mark?: number; hide?: (k: number) => boolean; d?: (k: number) => number;
}) {
  const w = (seq.length - 1) * gap;
  return (
    <g transform={`translate(${x - w / 2} ${y})`}>
      {rail !== 0 && <path d={`M${-s * 0.7} ${rail * (s / 2 + 5)}H${w + s * 0.7}`} stroke="var(--backbone)" strokeWidth={5} strokeLinecap="round" />}
      {[...seq].map((b, k) => (hide?.(k) ? null : (
        <P key={k} x={k * gap} cls={d ? 'f-pop' : undefined} d={d?.(k)}>
          {mark === k && <rect x={-s / 2 - 4} y={-s / 2 - 4} width={s + 8} height={s + 8} rx={s * 0.34} fill="none" stroke="var(--bad)" strokeWidth={3.5} />}
          <B b={b as Letter} s={s} />
        </P>
      )))}
    </g>
  );
}

/** Točící se dvoušroubovice (vodorovně). Otáčení je posun opakujícího se vzoru pod výřezem. */
export function Helix({ w = 260, amp = 26, turn = 80, c1 = 'var(--accent)', c2 = 'var(--backbone)', still, thick = 6 }: {
  w?: number; amp?: number; turn?: number; c1?: string; c2?: string; still?: boolean; thick?: number;
}) {
  const id = useId();
  const n = Math.ceil(w / turn) + 1;
  const wave = (sign: number) => {
    let d = `M0 0`;
    for (let k = 0; k < n; k++) d += `c${turn * 0.182} ${sign * amp * 1.32} ${turn * 0.318} ${sign * amp * 1.32} ${turn / 2} 0s${turn * 0.318} ${-sign * amp * 1.32} ${turn / 2} 0`;
    return d;
  };
  const rungs = Array.from({ length: n * 8 }, (_, k) => (k * turn) / 8 + turn / 16);
  return (
    <g>
      <clipPath id={id}><rect x={-w / 2} y={-amp - thick} width={w} height={2 * (amp + thick)} rx={8} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${-w / 2} 0)`}>
          <g className={still ? undefined : 'f-roll'} style={{ '--turn': `${-turn}px` } as CSSProperties}>
            {rungs.map((x, k) => {
              const y = Math.sin((x / turn) * Math.PI * 2) * amp * 0.94;
              const base = (['A', 'G', 'T', 'C'] as const)[(k % 8) % 4];
              return (
                <g key={k} strokeWidth={4} strokeLinecap="round">
                  <path d={`M${x} ${y}V0`} stroke={baseColor(base)} />
                  <path d={`M${x} ${-y}V0`} stroke={baseColor(PAIR[base])} />
                </g>
              );
            })}
            <path d={wave(1)} fill="none" stroke={c1} strokeWidth={thick} strokeLinecap="round" />
            <path d={wave(-1)} fill="none" stroke={c2} strokeWidth={thick} strokeLinecap="round" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Dílek bílkoviny (aminokyselina). */
export function Bead({ x = 0, y = 0, r = 12, c = 'var(--aa-polar)', d }: { x?: number; y?: number; r?: number; c?: string; d?: number }) {
  return <P x={x} y={y} cls={d === undefined ? undefined : 'f-pop'} d={d}><circle className="f-c" r={r} fill={c} stroke="var(--surface)" strokeWidth={2} /></P>;
}

/** Červená krvinka, zdravá nebo srpkovitá. */
export function Blood({ sickle, s = 1, x = 0, y = 0 }: { sickle?: boolean; s?: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {sickle
        ? <path d="M-19 9C-14-14 14-14 19 9C9-1-9-1-19 9z" fill="var(--film-blood)" stroke="var(--film-blood)" strokeWidth={5} strokeLinejoin="round" />
        : <><circle r={17} fill="var(--film-blood)" /><circle r={8} fill="var(--film-blood-in)" /></>}
    </g>
  );
}

/** Mitochondrie: fazolka se záhyby. */
export function Mito({ x = 0, y = 0, r = 0, s = 1, d }: { x?: number; y?: number; r?: number; s?: number; d?: number }) {
  return (
    <P x={x} y={y} r={r} s={s} cls={d === undefined ? undefined : 'f-pop'} d={d}>
      <rect x={-15} y={-8} width={30} height={16} rx={8} fill="#f3a05a" stroke="#c9702a" strokeWidth={2} />
      <path d="M-9-4v6M-3 5v-6M3-4v6M9 5v-6" stroke="#c9702a" strokeWidth={2} strokeLinecap="round" />
    </P>
  );
}

/** Žárovka: rozsvícený nebo zhasnutý gen. */
export function Bulb({ on, s = 1 }: { on: boolean; s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      {on && <circle className="f-pulse" r={27} fill="var(--film-light)" opacity={0.35} />}
      <path className="f-c" d="M-15-4a15 15 0 1 1 30 0c0 7-6 9-7 16h-16c-1-7-7-9-7-16z" fill={on ? 'var(--film-light)' : 'var(--film-grey)'} />
      <path d="M-7 16h14M-5 21h10" stroke="var(--ink-3)" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** Fajfka nebo křížek v kolečku. */
export function Mark({ ok, x = 0, y = 0, r = 12, d }: { ok: boolean; x?: number; y?: number; r?: number; d?: number }) {
  return (
    <P x={x} y={y} s={r / 12} cls="f-pop" d={d ?? 0}>
      <circle r={12} fill={ok ? 'var(--good)' : 'var(--bad)'} />
      <path d={ok ? 'M-5.5 .5L-1.5 4.5L6-4' : 'M-4.5-4.5L4.5 4.5M4.5-4.5L-4.5 4.5'} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </P>
  );
}

/** Buněčný klubíčko DNA v jádře. */
export function Tangle({ s = 1, c = 'var(--accent)' }: { s?: number; c?: string }) {
  return (
    <path transform={`scale(${s})`} d="M-18 4c-6-14 10-22 18-14s-8 20-14 12s6-20 18-16s14 18 2 20s-20-8-10-16s22 2 18 12s-22 14-28 2" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  );
}

/** n čísel 0…n−1 */
export const seq = (n: number) => Array.from({ length: n }, (_, k) => k);
