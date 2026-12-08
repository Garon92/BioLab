/**
 * Animovaná scéna oplození: krok 0 = cesta spermií pohlavním ústrojím ženy, kroky 1–6 = detail vajíčka
 * (průnik obaly, splynutí a korová reakce, dokončení meiózy II, dvě prvojádra, chromozomy obou rodičů
 * na vřeténku, první dělení). Souřadnice scény mají počátek ve středu vajíčka. Poloměr oocytu je
 * 100 jednotek ≈ 55 µm (1 jednotka ≈ 0,55 µm), takže vajíčko, zona pellucida, buňky corony a spermie
 * jsou zhruba ve skutečném poměru velikostí.
 */
import { useEffect, useMemo, useRef } from 'react';
import { motion, type TargetAndTransition, type Transition } from 'framer-motion';
import { useElementSize, useRafLoop } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import { useInView } from './useInView';
import s from './oplozeni.module.css';

// ───────────────────────── geometrie ─────────────────────────

const R = 100; // oocyt (průměr ≈ 110 µm)
const ZI = 112; // zona pellucida – vnitřní okraj; ve štěrbině pod ní (perivitelinní prostor) leží pólová tělíska
const ZO = 142; // zona pellucida – vnější okraj (tloušťka ≈ 16 µm)
const ZM = (ZI + ZO) / 2;
const PB_R = 106; // poloměr, na kterém leží pólová tělíska
/** vzdálenost od středu, kam vklouzne hlavička vítězné spermie – tady pak vznikne otcovské prvojádro */
const HEAD_IN = 56;

const rad = (deg: number) => (deg * Math.PI) / 180;
function polar(r: number, deg: number): [number, number] {
  return [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
}

interface Geo {
  narrow: boolean;
  vb: readonly [number, number, number, number];
  /** směr (ve stupních), odkud přichází vítězná spermie */
  entry: number;
  /** poloha 1. pólového tělíska */
  pb1: number;
  /** umístění schématu pohlavního ústrojí */
  tract: { x: number; y: number; k: number };
}

const WIDE: Geo = { narrow: false, vb: [-430, -196, 740, 392], entry: 180, pb1: -55, tract: { x: -80, y: -24, k: 1 } };
const NARROW: Geo = { narrow: true, vb: [-186, -222, 372, 444], entry: 135, pb1: -40, tract: { x: 0, y: -18, k: 0.86 } };

/**
 * Široké rozvržení pro scénu širokou `w` px. Na plné šířce (860 px) je výřez beze změny. Na užší scéně
 * je písmo větší v jednotkách scény, a tak se výřez plynule posune až o 34 jednotek doprava: popisky
 * vpravo od vajíčka dostanou místo, které vlevo zbývá (okraj zůstane na obou stranách ≥ 10 px).
 */
function wideGeo(w: number): Geo {
  const shift = 34 * Math.min(1, Math.max(0, (860 - w) / 150));
  return shift === 0 ? WIDE : { ...WIDE, vb: [WIDE.vb[0] + shift, WIDE.vb[1], WIDE.vb[2], WIDE.vb[3]] };
}

/** vajíčko ve vejcovodu v souřadnicích schématu ústrojí */
const TRACT_EGG: [number, number] = [150, -98];

const ease = [0.4, 0, 0.2, 1] as const;

// ───────────────────────── spermie ─────────────────────────

const HEAD_RX = 5; // hlavička ≈ 5,5 × 3,7 µm
const HEAD_RY = 3.4;
const MID_END = -13.5; // konec středního oddílu s mitochondriemi, odtud bičík
const TAIL_LEN = 88; // bičík ≈ 48 µm
const ACROSOME_D = 'M 0.9 -3.34 A 5 3.4 0 0 1 0.9 3.34 Q 2.6 0 0.9 -3.34 Z';

/** Vlnící se bičík: body od konce středního oddílu ke konci bičíku. */
function tailPath(phase: number): string {
  const pts: string[] = [];
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = MID_END - t * TAIL_LEN;
    const amp = 0.8 + 4.2 * t;
    const y = amp * Math.sin(phase + t * Math.PI * 3.2);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return pts.join(' ');
}
const TAIL_FRAMES = [0, 1, 2, 3].map((i) => tailPath((i * Math.PI) / 2));

/**
 * Bičík stočený uvnitř vajíčka (spirála vedle hlavičky). Má stejný počet bodů jako `tailPath`,
 * takže se rovný bičík plynule „vtáhne“ a stočí. Celá spirála leží uvnitř oocytu.
 */
const TAIL_CURLED = (() => {
  const pts: string[] = [];
  const n = 22;
  const r0 = 18;
  const r1 = 8;
  const turn = Math.PI * 2.2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const th = turn * t;
    const rr = r0 + (r1 - r0) * t;
    const x = MID_END - rr * Math.sin(th);
    const y = r0 - rr * Math.cos(th);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return pts.join(' ');
})();

/**
 * Bičík spermie, která leží hlavičkou bokem na membráně vajíčka (kreslí se v soustavě otočené o 90°):
 * kousek pokračuje podél hlavičky, pak se ohne a míří zpátky ven kanálkem v obalu. Má stejný počet bodů
 * jako `tailPath`, takže se z rovného bičíku plynule ohne – a konec bičíku přitom zůstává skoro na místě.
 */
const TAIL_BENT = (() => {
  const pts: string[] = [];
  const n = 22;
  const a = 2; // rovný kousek za středním oddílem
  const rb = 7; // poloměr ohybu
  const arc = (Math.PI / 2) * rb;
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * TAIL_LEN;
    let x: number;
    let y: number;
    if (d <= a) {
      x = MID_END - d;
      y = 0;
    } else if (d <= a + arc) {
      // čtvrtkruh se středem (MID_END − a, rb): ze směru −x do směru +y
      const phi = -Math.PI / 2 - (d - a) / rb;
      x = MID_END - a + rb * Math.cos(phi);
      y = rb + rb * Math.sin(phi);
    } else {
      x = MID_END - a - rb;
      y = rb + (d - a - arc);
    }
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return pts.join(' ');
})();

interface SpermLook {
  /** bičík se vlní (spermie plave) */
  wiggle: boolean;
  /** bičík je stočený uvnitř vajíčka */
  curl?: boolean;
  /**
   * splynutí bokem: bičík se nejdřív ohne (spermie leží bokem na membráně), pak se uvnitř stočí;
   * [kdy je ohnutý, kdy se začne stáčet, celková délka] v sekundách
   */
  fuse?: readonly [number, number, number];
  /** viditelnost hlavičky 0–1 (uvnitř vajíčka se rozvolní) */
  head?: number;
  /** viditelnost středního oddílu s mitochondriemi */
  mid?: number;
  tail?: number;
  /** viditelnost akrozomu; pole = klíčové snímky v čase `acrosomeT` */
  acrosome?: number | number[];
  acrosomeT?: Transition;
}

/** Spermie hlavičkou ve směru +x. `k` násobí délku přechodů (0 = bez animace). */
function SpermShape({ wiggle, curl = false, fuse, head = 1, mid = 1, tail = 1, acrosome = 1, acrosomeT, k }: SpermLook & { k: number }) {
  let tailD: string | string[];
  let tailT: Transition;
  if (fuse) {
    // klíčové snímky nezávisí na k: při k = 0 (mimo obrazovku, omezené animace) skočí rovnou na konec
    // a po návratu na obrazovku se nespustí znovu
    const [t1, t2, total] = fuse;
    tailD = [TAIL_FRAMES[0], TAIL_BENT, TAIL_BENT, TAIL_CURLED];
    tailT = { d: { duration: total * k, times: [0, t1 / total, t2 / total, 1], ease: 'easeInOut' }, opacity: { duration: 0.9 * k } };
  } else if (curl) {
    tailD = TAIL_CURLED;
    tailT = { d: { duration: 1.8 * k, delay: 0.15 * k, ease }, opacity: { duration: 0.9 * k } };
  } else if (wiggle) {
    tailD = [...TAIL_FRAMES, TAIL_FRAMES[0]];
    tailT = { d: { duration: 0.5, repeat: Infinity, ease: 'linear' }, opacity: { duration: 0.6 * k } };
  } else {
    tailD = TAIL_FRAMES[0];
    tailT = { duration: 0.6 * k };
  }
  return (
    <g>
      <motion.path
        d={TAIL_FRAMES[0]}
        initial={false}
        animate={{ d: tailD, opacity: tail }}
        transition={tailT}
        fill="none"
        strokeWidth={1.2}
        strokeLinecap="round"
        style={{ stroke: 'var(--ink-2)' }}
      />
      {/* střední oddíl: mitochondrie spermie */}
      <motion.g initial={false} animate={{ opacity: mid }} transition={{ duration: 0.9 * k }}>
        {[-12, -9.1, -6.2].map((x) => (
          <rect key={x} x={x - 1.35} y={-1.6} width={2.7} height={3.2} rx={1.1} style={{ fill: 'var(--origin-dad)' }} />
        ))}
      </motion.g>
      <motion.g initial={false} animate={{ opacity: head }} transition={{ duration: 0.9 * k }}>
        <ellipse rx={HEAD_RX} ry={HEAD_RY} style={{ fill: 'var(--origin-dad)' }} />
        <motion.path
          d={ACROSOME_D}
          initial={false}
          animate={{ opacity: acrosome }}
          transition={acrosomeT ?? { duration: 0.4 * k }}
          strokeWidth={0.7}
          style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)' }}
        />
      </motion.g>
    </g>
  );
}

// ───────────────────────── popisky ─────────────────────────

/** Lem v barvě pozadí kolem písma: bičíky a čáry za popiskem ho nepřeškrtnou. */
const HALO = { stroke: 'var(--surface)', strokeLinejoin: 'round', paintOrder: 'stroke' } as const;

interface LabelSpec {
  text: string | readonly string[];
  /** poloha textu */
  at: readonly [number, number];
  anchor?: 'start' | 'middle' | 'end';
  /** kam míří vodicí čára */
  to?: readonly [number, number];
  /**
   * odkud vodicí čára vychází: z boku u kotvy textu (výchozí), zpod textu, nebo nad ním.
   * Popisky nad a pod vajíčkem (úzké rozvržení) ji vedou zpod / nad textem, ať čára text nepřeškrtne.
   */
  from?: 'side' | 'below' | 'above';
  /** kam se konec vodicí čáry během kroku přesune (popisovaný prvek se pohne) */
  to2?: readonly [number, number];
  /** [kdy, jak dlouho] v sekundách se konec čáry přesouvá */
  move?: readonly [number, number];
}

function SceneLabel({ spec, show, fs, unit, delay = 0, k }: { spec: LabelSpec; show: boolean; fs: number; unit: number; delay?: number; k: number }) {
  const lines = typeof spec.text === 'string' ? [spec.text] : spec.text;
  const [x, y] = spec.at;
  const anchor = spec.anchor ?? 'start';
  const to = spec.to;
  const from = spec.from ?? 'side';
  // odhad šířky textu (průměrný znak ≈ 0,56 em) – stačí na umístění počátku vodicí čáry
  const textW = Math.max(...lines.map((t) => t.length)) * fs * 0.56;
  const left = anchor === 'start' ? x : anchor === 'end' ? x - textW : x - textW / 2;
  // počátek vodicí čáry u textu
  let lx = x;
  let ly = anchor === 'middle' ? y - fs * 1.1 : y - fs * 0.35 + ((lines.length - 1) * fs * 1.15) / 2;
  if (to && from !== 'side') {
    const pad = fs * 0.4;
    lx = Math.min(left + textW - pad, Math.max(left + pad, to[0]));
    ly = from === 'below' ? y + (lines.length - 1) * fs * 1.15 + fs * 0.45 : y - fs * 1.05;
  } else if (to) {
    if (anchor === 'start') lx = x - 4 * unit;
    else if (anchor === 'end') lx = x + 4 * unit;
  }
  let endX: number | number[] = to ? to[0] : 0;
  let endY: number | number[] = to ? to[1] : 0;
  let endT: Transition = { duration: 0 };
  if (to && spec.to2 && spec.move && show) {
    const [md, mt] = spec.move;
    endX = [to[0], to[0], spec.to2[0]];
    endY = [to[1], to[1], spec.to2[1]];
    endT = { duration: (md + mt) * k, times: [0, md / (md + mt), 1], ease: 'easeInOut' };
  }
  return (
    <motion.g
      initial={false}
      animate={{ opacity: show ? 1 : 0 }}
      transition={{ duration: 0.35, delay: show ? delay : 0 }}
      style={{ pointerEvents: 'none' }}
      aria-hidden={!show}
    >
      {to && (
        <>
          <motion.line
            x1={lx}
            y1={ly}
            initial={false}
            animate={{ x2: endX, y2: endY }}
            transition={endT}
            strokeWidth={unit}
            style={{ stroke: 'var(--ink-3)' }}
          />
          <motion.circle r={1.8 * unit} initial={false} animate={{ cx: endX, cy: endY }} transition={endT} style={{ fill: 'var(--ink-3)' }} />
        </>
      )}
      <text x={x} y={y} fontSize={fs} textAnchor={anchor} style={{ ...HALO, strokeWidth: 3 * unit, fill: 'var(--ink-2)', fontWeight: 600 }}>
        {lines.map((t, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : fs * 1.15}>
            {t}
          </tspan>
        ))}
      </text>
    </motion.g>
  );
}

// ───────────────────────── krok 0: cesta spermií ─────────────────────────

interface Particle {
  pts: [number, number][];
  cum: number[];
  dist: number;
  end: number;
  speed: number;
  fade: number;
  reachesEgg: boolean;
  hold: number;
  delay: number;
}

const WALL_OUTER =
  'M -24 182 L -25 112 C -26 98 -30 90 -36 82 C -62 52 -86 4 -88 -40 C -90 -74 -60 -90 0 -90 C 60 -90 90 -74 88 -40 C 86 4 62 52 36 82 C 30 90 26 98 25 112 L 24 182 Z';
const LUMEN =
  'M -13 182 L -13 118 Q -13 108 -4 104 L -4 72 L -58 -48 Q -62 -60 -50 -62 L 50 -62 Q 62 -60 58 -48 L 4 72 L 4 104 Q 13 108 13 118 L 13 182 Z';
const TUBE_R = 'M 60 -58 C 96 -70 116 -98 150 -98 C 180 -98 198 -74 196 -46';
const TUBE_L = 'M -60 -58 C -96 -70 -116 -98 -150 -98 C -180 -98 -198 -74 -196 -46';

function makeParticle(rng: ReturnType<typeof createRng>, first: boolean): Particle {
  const side = rng.chance(0.5) ? 1 : -1;
  const pts: [number, number][] = [
    [rng.next() * 18 - 9, 182],
    [rng.next() * 6 - 3, 108],
    [rng.next() * 4 - 2, 74],
    [rng.next() * 60 - 30, rng.next() * 60 - 25],
    [side * 56, -54],
    [side * 98, -76],
    [side * 128, -96],
    [side * 150, -98],
  ];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  const u = rng.next();
  let end: number;
  let reachesEgg = false;
  if (u < 0.42) end = cum[1] * (0.15 + rng.next() * 0.8); // pochva
  else if (u < 0.66) end = cum[2] + (cum[3] - cum[2]) * rng.next(); // hrdlo a děloha
  else if (u < 0.82) end = cum[3] + (cum[4] - cum[3]) * rng.next(); // děloha
  else if (side < 0) end = cum[4] + (total - cum[4]) * (0.3 + rng.next() * 0.7); // vejcovod bez vajíčka
  else if (u < 0.93) end = cum[4] + (cum[6] - cum[4]) * rng.next();
  else {
    end = total;
    reachesEgg = true;
  }
  return {
    pts,
    cum,
    dist: first ? rng.next() * end : 0,
    end,
    speed: 70 + rng.next() * 50,
    fade: 1,
    reachesEgg,
    hold: 0,
    delay: first ? 0 : rng.next() * 0.6,
  };
}

function particlePos(p: Particle): { x: number; y: number; a: number } {
  const d = Math.min(p.dist, p.cum[p.cum.length - 1]);
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const seg = p.cum[i] - p.cum[i - 1] || 1;
  const t = (d - p.cum[i - 1]) / seg;
  const [x0, y0] = p.pts[i - 1];
  const [x1, y1] = p.pts[i];
  const a = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const wob = Math.sin(d * 0.25) * 1.6;
  const nx = -(y1 - y0) / seg;
  const ny = (x1 - x0) / seg;
  return { x: x0 + (x1 - x0) * t + nx * wob, y: y0 + (y1 - y0) * t + ny * wob, a };
}

const N_PARTICLES = 64;

function SpermCrowd({ active, animate }: { active: boolean; animate: boolean }) {
  const refs = useRef<(SVGGElement | null)[]>([]);
  const rngRef = useRef(createRng(77));
  const particles = useRef<Particle[]>([]);
  if (particles.current.length === 0) {
    particles.current = Array.from({ length: N_PARTICLES }, () => makeParticle(rngRef.current, true));
  }
  const apply = () => {
    particles.current.forEach((p, i) => {
      const el = refs.current[i];
      if (!el) return;
      const { x, y, a } = particlePos(p);
      el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})`);
      el.setAttribute('opacity', p.delay > 0 ? '0' : p.fade.toFixed(2));
    });
  };
  useEffect(apply, []);
  useRafLoop((dt) => {
    const rng = rngRef.current;
    particles.current = particles.current.map((p) => {
      if (p.delay > 0) return { ...p, delay: p.delay - dt };
      if (p.dist < p.end) return { ...p, dist: Math.min(p.end, p.dist + p.speed * dt) };
      if (p.reachesEgg && p.hold < 2.2) return { ...p, hold: p.hold + dt };
      const fade = p.fade - dt * 1.6;
      return fade <= 0 ? makeParticle(rng, false) : { ...p, fade };
    });
    apply();
  }, active && animate);
  return (
    <g>
      {Array.from({ length: N_PARTICLES }, (_, i) => (
        <g key={i} ref={(el) => (refs.current[i] = el)}>
          <line x1={-2} y1={0} x2={-11} y2={0} strokeWidth={0.9} strokeLinecap="round" style={{ stroke: 'var(--ink-3)' }} />
          <ellipse cx={0} cy={0} rx={2.6} ry={1.7} style={{ fill: 'var(--origin-dad)' }} />
        </g>
      ))}
    </g>
  );
}

function TractView({ geo, fs, active, animate }: { geo: Geo; fs: number; active: boolean; animate: boolean }) {
  const f = fs / geo.tract.k; // velikost písma v souřadnicích schématu
  const lab = (x: number, y: number, text: string | string[], anchor: 'start' | 'middle' | 'end' = 'middle', strong = false) => {
    const lines = typeof text === 'string' ? [text] : text;
    return (
      <text
        x={x}
        y={y}
        fontSize={f}
        textAnchor={anchor}
        style={{ ...HALO, strokeWidth: f * 0.24, fill: strong ? 'var(--ink)' : 'var(--ink-2)', fontWeight: strong ? 700 : 600 }}
      >
        {lines.map((t, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : f * 1.15}>
            {t}
          </tspan>
        ))}
      </text>
    );
  };
  const n = geo.narrow;
  return (
    <g>
      {/* vaječníky */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <ellipse cx={sd * 182} cy={-14} rx={24} ry={14} strokeWidth={1.2} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
          <circle cx={sd * 176} cy={-16} r={4} style={{ fill: 'var(--surface)', stroke: 'var(--line-strong)' }} strokeWidth={0.8} />
          <circle cx={sd * 190} cy={-10} r={2.6} style={{ fill: 'var(--surface)', stroke: 'var(--line-strong)' }} strokeWidth={0.8} />
        </g>
      ))}
      {/* vejcovody */}
      {[TUBE_L, TUBE_R].map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" strokeWidth={11} strokeLinecap="round" style={{ stroke: 'var(--accent)', strokeOpacity: 0.22 }} />
          <path d={d} fill="none" strokeWidth={4.5} strokeLinecap="round" style={{ stroke: 'var(--surface)' }} />
        </g>
      ))}
      {/* děloha, hrdlo, pochva */}
      <path d={WALL_OUTER} strokeWidth={1.2} style={{ fill: 'var(--accent)', fillOpacity: 0.16, stroke: 'var(--accent)', strokeOpacity: 0.35 }} />
      <path d={LUMEN} style={{ fill: 'var(--surface)' }} />
      {/* vajíčko ve vejcovodu */}
      <motion.circle
        cx={TRACT_EGG[0]}
        cy={TRACT_EGG[1]}
        r={13}
        initial={false}
        animate={animate && active ? { opacity: [0.15, 0.5, 0.15], scale: [1, 1.25, 1] } : { opacity: 0.3 }}
        transition={animate && active ? { duration: 2, repeat: Infinity } : { duration: 0.3 }}
        style={{ fill: 'var(--highlight)' }}
      />
      <circle cx={TRACT_EGG[0]} cy={TRACT_EGG[1]} r={8.5} strokeWidth={2} strokeDasharray="1.6 1.6" style={{ fill: 'none', stroke: 'var(--ink-3)' }} />
      <circle cx={TRACT_EGG[0]} cy={TRACT_EGG[1]} r={6} strokeWidth={1.2} style={{ fill: 'var(--surface-2)', stroke: 'var(--accent)' }} />
      <SpermCrowd active={active} animate={animate} />
      {/* popisky */}
      {n ? (
        <>
          {lab(208, -150, ['vajíčko', 've vejcovodu'], 'end', true)}
          {lab(-150, -128, 'vejcovod')}
          {lab(-212, 22, 'vaječník', 'start')}
          {lab(0, -26, 'děloha')}
          {lab(34, 96, ['děložní', 'hrdlo'], 'start')}
          {lab(-26, 150, 'pochva', 'end')}
          {lab(0, 216, ['start: desítky až', 'stovky milionů spermií'], 'middle', true)}
          {lab(208, -205, ['k vajíčku dorazí', 'jen zhruba stovky'], 'end', true)}
          {/* vodicí čára zpod textu k vajíčku (dřív začínala uvnitř druhého řádku a škrtala ho) */}
          <line x1={166} y1={-150 + f * 1.15 + f * 0.45} x2={157} y2={-108} strokeWidth={1 / geo.tract.k} style={{ stroke: 'var(--ink-3)' }} />
        </>
      ) : (
        <>
          {lab(150, -128, 'vajíčko ve vejcovodu', 'middle', true)}
          {lab(-150, -128, 'vejcovod')}
          {lab(-182, 18, 'vaječník', 'middle')}
          {lab(0, -20, 'děloha')}
          {lab(40, 98, 'děložní hrdlo', 'start')}
          {lab(-36, 150, 'pochva', 'end')}
          {lab(42, 150, ['start: desítky až', 'stovky milionů spermií'], 'start', true)}
          {lab(228, -96, ['k vajíčku dorazí', 'jen zhruba stovky'], 'start', true)}
        </>
      )}
    </g>
  );
}

// ───────────────────────── kroky 1–6: detail vajíčka ─────────────────────────

const CORONA = (() => {
  const cells: { x: number; y: number; r: number }[] = [];
  const rng = createRng(31);
  const rings = [
    { r: 152, n: 36, size: 9.4 },
    { r: 171, n: 42, size: 8.6 },
  ];
  rings.forEach((ring, k) => {
    for (let i = 0; i < ring.n; i++) {
      const a = (360 * (i + (k ? 0.5 : 0))) / ring.n + (rng.next() - 0.5) * 4;
      const rr = ring.r + (rng.next() - 0.5) * 5;
      const [x, y] = polar(rr, a);
      cells.push({ x, y, r: ring.size * (0.85 + rng.next() * 0.3) });
    }
  });
  return cells;
})();

/** Dvě buňky po prvním dělení (elipsy uvnitř obalu). */
const CELL = { x: 50, cy: 3, rx: 49, ry: 80 } as const;
function inCell(x: number, y: number, margin = 3): boolean {
  return [-CELL.x, CELL.x].some((cx) => ((x - cx) / (CELL.rx - margin)) ** 2 + ((y - CELL.cy) / (CELL.ry - margin)) ** 2 <= 1);
}

const GRANULES = (() => {
  const rng = createRng(5);
  return Array.from({ length: 46 }, () => {
    const r = Math.sqrt(rng.next()) * 90;
    const a = rng.next() * 360;
    return polar(r, a);
  });
})();

const EGG_MITO = (() => {
  const rng = createRng(19);
  return Array.from({ length: 20 }, () => {
    const r = 28 + rng.next() * 60;
    const a = rng.next() * 360;
    const [x, y] = polar(r, a);
    return { x, y, rot: rng.next() * 180 };
  });
})();

const CORTICAL = Array.from({ length: 44 }, (_, i) => (360 * i) / 44);

function angDist(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/** Cytoplazma: zrníčka a mitochondrie vajíčka. Po prvním dělení zmizí to, co by zůstalo mimo obě buňky. */
function Cytoplasm({ inside, step, k }: { inside: boolean; step: number; k: number }) {
  const granules = GRANULES.filter(([x, y]) => inCell(x, y) === inside);
  const mito = EGG_MITO.filter((m) => inCell(m.x, m.y) === inside);
  const content = (
    <>
      <g style={{ opacity: 0.28 }}>
        {granules.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={0.9} style={{ fill: 'var(--ink-3)' }} />
        ))}
      </g>
      <g style={{ opacity: 0.55 }}>
        {mito.map((m, i) => (
          <rect key={i} x={m.x - 3.2} y={m.y - 1.3} width={6.4} height={2.6} rx={1.3} transform={`rotate(${m.rot} ${m.x} ${m.y})`} style={{ fill: 'var(--origin-mom)' }} />
        ))}
      </g>
    </>
  );
  if (inside) return <g>{content}</g>;
  return (
    <motion.g initial={false} animate={{ opacity: step === 6 ? 0 : 1 }} transition={{ duration: 0.6 * k, delay: step === 6 ? 1.1 * k : 0 }}>
      {content}
    </motion.g>
  );
}

/** X-tvar zreplikovaného chromozomu */
function XChrom({ x, y, color, size = 9, rot = 0 }: { x: number; y: number; color: string; size?: number; rot?: number }) {
  const h = size / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <line x1={-h * 0.55} y1={-h} x2={h * 0.55} y2={h} strokeWidth={2.6} strokeLinecap="round" style={{ stroke: color }} />
      <line x1={h * 0.55} y1={-h} x2={-h * 0.55} y2={h} strokeWidth={2.6} strokeLinecap="round" style={{ stroke: color }} />
    </g>
  );
}

function Chromatin({ color, doubled, r, k }: { color: string; doubled: boolean; r: number; k: number }) {
  const paths = [
    `M ${-r * 0.55} ${-r * 0.2} q ${r * 0.2} ${-r * 0.35} ${r * 0.4} 0 t ${r * 0.4} 0`,
    `M ${-r * 0.45} ${r * 0.25} q ${r * 0.2} ${-r * 0.3} ${r * 0.4} 0 t ${r * 0.45} 0`,
    `M ${-r * 0.1} ${-r * 0.55} q ${r * 0.25} ${r * 0.15} ${r * 0.1} ${r * 0.4}`,
  ];
  return (
    <g>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: color }} />
      ))}
      <motion.g initial={false} animate={{ opacity: doubled ? 1 : 0 }} transition={{ duration: 0.6 * k, delay: doubled ? 1.4 * k : 0 }}>
        {paths.map((d, i) => (
          <path key={i} d={d} transform="translate(1.8 2.2)" fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: color, opacity: 0.75 }} />
        ))}
      </motion.g>
    </g>
  );
}

function Pronucleus({ color, r, doubled, envelope, k }: { color: string; r: number; doubled: boolean; envelope: boolean; k: number }) {
  return (
    <g>
      <motion.circle
        cx={0}
        cy={0}
        r={r}
        initial={false}
        animate={{ opacity: envelope ? 1 : 0 }}
        transition={{ duration: 0.5 * k, delay: envelope ? 0 : 1.1 * k }}
        strokeWidth={1.6}
        style={{ fill: 'var(--surface)', fillOpacity: 0.85, stroke: color }}
      />
      <motion.g initial={false} animate={{ opacity: envelope ? 1 : 0 }} transition={{ duration: 0.4 * k, delay: envelope ? 0 : 1.1 * k }}>
        <Chromatin color={color} doubled={doubled} r={r} k={k} />
      </motion.g>
    </g>
  );
}

function PolarBody({ at, angle, rx, ry }: { at: readonly [number, number]; angle: number; rx: number; ry: number }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}>
      <ellipse rx={rx} ry={ry} strokeWidth={1.2} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
      <circle cx={-0.4} cy={-2.6} r={1.7} style={{ fill: 'var(--origin-mom)', opacity: 0.75 }} />
      <circle cx={0.8} cy={2.4} r={1.4} style={{ fill: 'var(--origin-mom)', opacity: 0.75 }} />
    </g>
  );
}

/** Kdy (s) a jak dlouho (s) se prvojádra v kroku 4 přisouvají k sobě. */
const MIGRATE: readonly [number, number] = [2.2, 2.0];

/**
 * Splynutí v kroku 2 (s): spermie se do `turn` přiloží hlavičkou bokem k membráně (u savců splývá
 * membrána v oblasti rovníkového segmentu hlavičky, ne špička), v `hold` membrány splynou a spermie
 * se začne vtahovat dovnitř, v `total` je celá uvnitř. Korová reakce začne po splynutí.
 */
const FUSE_T = { turn: 0.8, hold: 1.25, total: 2.9 } as const;
const FUSE_TIMES = [0, FUSE_T.turn / FUSE_T.total, FUSE_T.hold / FUSE_T.total, 1];

/** Kam se po prvním dělení posunou zbytky spermie – do levé buňky, pod její jádro. */
const REMNANT: readonly [number, number] = [-58, 46];

interface EggViewProps {
  geo: Geo;
  step: number;
  fs: number;
  unit: number;
  animate: boolean;
}

function EggView({ geo, step, fs, unit, animate }: EggViewProps) {
  const { entry, pb1 } = geo;
  const heading = entry + 180; // spermie míří do středu
  const at = (d: number, lateral = 0): [number, number] => {
    const [x, y] = polar(d, entry);
    const [lx, ly] = polar(lateral, entry + 90);
    return [x + lx, y + ly];
  };
  const k = animate ? 1 : 0;
  const dur = (v: number) => v * k;

  // ── vítězná spermie: projde obaly a celá (i s bičíkem) vklouzne do vajíčka ──
  const wPath = [at(330, 22), at(176, 8), at(ZO - 2, 0), at(R + 7, 0)];
  const wIn = at(HEAD_IN);
  let winner: { x: number | number[]; y: number | number[] };
  let winnerT: Transition = { duration: dur(0.8), ease };
  if (step <= 0) winner = { x: wPath[0][0], y: wPath[0][1] };
  else if (step === 1) {
    winner = { x: wPath.map((p) => p[0]), y: wPath.map((p) => p[1]) };
    winnerT = { duration: dur(3), times: [0, 0.45, 0.72, 1], ease: 'easeInOut' };
  } else if (step === 6) {
    // po prvním dělení zůstanou zbytky spermie v jedné z buněk (mimo její jádro, ať jsou vidět)
    winner = { x: REMNANT[0], y: REMNANT[1] };
    winnerT = { duration: dur(1.2), delay: dur(0.2), ease };
  } else if (step === 2) {
    // přiložit bokem (hlavička leží na membráně) → splynout → vtáhnout dovnitř
    const side = polar(R + HEAD_RY + 0.3, entry);
    const end1 = wPath[wPath.length - 1];
    winner = { x: [end1[0], side[0], side[0], wIn[0]], y: [end1[1], side[1], side[1], wIn[1]] };
    winnerT = { duration: dur(FUSE_T.total), times: FUSE_TIMES, ease: 'easeInOut' };
  } else {
    winner = { x: wIn[0], y: wIn[1] };
    winnerT = { duration: dur(0.6), ease };
  }
  // otočení spermie kolem hlavičky: v kroku 2 si lehne bokem na membránu a při vtažení se zase srovná
  const spin = step === 2 ? [0, 90, 90, 0] : 0;
  const spinT: Transition = step === 2 ? { duration: dur(FUSE_T.total), times: FUSE_TIMES, ease: 'easeInOut' } : { duration: dur(0.6), ease };
  // střed středního oddílu (mitochondrie spermie) – sem míří popisek v posledním kroku
  const remnantMito: [number, number] = [REMNANT[0] - 9 * Math.cos(rad(heading)), REMNANT[1] - 9 * Math.sin(rad(heading))];
  let winnerLook: SpermLook;
  if (step <= 0) winnerLook = { wiggle: false };
  else if (step === 1) winnerLook = { wiggle: animate, acrosome: [1, 1, 0], acrosomeT: { duration: dur(3), times: [0, 0.64, 0.76] } };
  else if (step === 2) winnerLook = { wiggle: false, fuse: [FUSE_T.turn, FUSE_T.hold, FUSE_T.total], acrosome: 0 };
  else if (step === 3) winnerLook = { wiggle: false, curl: true, acrosome: 0, head: 0, tail: 0.85 };
  else if (step === 4) winnerLook = { wiggle: false, curl: true, acrosome: 0, head: 0, mid: 0.85, tail: 0.5 };
  else if (step === 5) winnerLook = { wiggle: false, curl: true, acrosome: 0, head: 0, mid: 0.6, tail: 0.25 };
  else winnerLook = { wiggle: false, curl: true, acrosome: 0, head: 0, mid: 0.55, tail: 0 };

  // ── ostatní spermie (uvíznou v obalech) ──
  const losers = [
    { off: 24, stop: 166 },
    { off: -30, stop: ZO + 6 },
    { off: 52, stop: ZO + 4 },
    { off: -58, stop: 170 },
    { off: 80, stop: 178 },
    { off: -86, stop: ZO + 8 },
  ];

  // ── prvojádra: vzniknou, zkopírují DNA a po hvězdici mikrotubulů se přisunou k sobě ──
  const fPN0 = polar(54, pb1 + 24);
  const mPN0 = polar(HEAD_IN, entry);
  const ul = Math.hypot(fPN0[0] - mPN0[0], fPN0[1] - mPN0[1]);
  const u: [number, number] = [(fPN0[0] - mPN0[0]) / ul, (fPN0[1] - mPN0[1]) / ul];
  const fPNA: [number, number] = [u[0] * 21, u[1] * 21]; // přiložená k sobě
  const mPNA: [number, number] = [-u[0] * 22, -u[1] * 22];
  const fPN1: [number, number] = [u[0] * 13, u[1] * 13]; // obaly se rozpadají
  const mPN1: [number, number] = [-u[0] * 13, -u[1] * 13];
  const migrateTotal = MIGRATE[0] + MIGRATE[1];
  const migrateTimes = [0, MIGRATE[0] / migrateTotal, 1];
  const pnMotion = (p0: [number, number], pA: [number, number], p1: [number, number]): { animate: TargetAndTransition; transition: Transition } => {
    if (step === 4) {
      const move: Transition = { duration: dur(migrateTotal), times: migrateTimes, ease: 'easeInOut' };
      return {
        animate: { x: [p0[0], p0[0], pA[0]], y: [p0[1], p0[1], pA[1]], opacity: 1 },
        transition: { x: move, y: move, opacity: { duration: dur(0.8), delay: dur(0.2) } },
      };
    }
    if (step === 5) return { animate: { x: p1[0], y: p1[1], opacity: 1 }, transition: { duration: dur(1.2), ease } };
    const p = step > 5 ? p1 : p0;
    return { animate: { x: p[0], y: p[1], opacity: 0 }, transition: { duration: dur(0.8) } };
  };
  const fMotion = pnMotion(fPN0, fPNA, fPN1);
  const mMotion = pnMotion(mPN0, mPNA, mPN1);

  // ── hvězdice mikrotubulů ze spermiové centrioly ──
  const c0 = polar(34, entry);
  const cA: [number, number] = [(fPNA[0] + mPNA[0]) / 2, (fPNA[1] + mPNA[1]) / 2];
  let aster: { animate: TargetAndTransition; transition: Transition };
  if (step === 4) {
    const move: Transition = { duration: dur(migrateTotal), times: migrateTimes, ease: 'easeInOut' };
    aster = {
      animate: { x: [c0[0], c0[0], cA[0]], y: [c0[1], c0[1], cA[1]], scale: [0.5, 1, 1.25], opacity: 1 },
      transition: { x: move, y: move, scale: move, opacity: { duration: dur(1.1), delay: dur(0.6) } },
    };
  } else if (step === 5) {
    aster = { animate: { x: 0, y: 0, scale: 1.4, opacity: 0 }, transition: { duration: dur(1.1) } };
  } else {
    const p = step > 5 ? [0, 0] : c0;
    aster = { animate: { x: p[0], y: p[1], scale: 0.5, opacity: 0 }, transition: { duration: dur(0.5) } };
  }

  // ── meióza II u vajíčka (vřeténko je zvětšené, ať jsou chromatidy vidět) ──
  // Osa vřeténka míří k membráně, kde se odškrtí 2. pólové tělísko. Chromatidy, které vajíčku
  // zůstanou, se stáhnou k vnitřnímu pólu (≈ 54 od středu) – právě tam pak vznikne mateřské prvojádro.
  const SP_K = 1.5;
  const miiAxis = pb1 + 24;
  const spindleAt = polar(74, miiAxis);
  const pb2 = polar(PB_R, miiAxis);
  const keep = polar(54, miiAxis);

  const oocyteVisible = step < 6;

  return (
    <g>
      {/* corona radiata */}
      <motion.g initial={false} animate={{ opacity: step >= 4 ? 0.4 : 1, scale: step >= 4 ? 1.03 : 1 }} transition={{ duration: dur(1.2) }}>
        {CORONA.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r={c.r} strokeWidth={1} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
            <circle cx={c.x + c.r * 0.15} cy={c.y - c.r * 0.1} r={c.r * 0.32} style={{ fill: 'var(--ink-3)', opacity: 0.35 }} />
          </g>
        ))}
      </motion.g>

      {/* zona pellucida; po korové reakci ztvrdne (ztmavne) */}
      <circle cx={0} cy={0} r={ZM} fill="none" strokeWidth={ZO - ZI} style={{ stroke: 'var(--accent)', strokeOpacity: 0.12 }} />
      <motion.circle
        cx={0}
        cy={0}
        r={ZM}
        fill="none"
        strokeWidth={ZO - ZI}
        initial={false}
        animate={{ opacity: step >= 2 ? 1 : 0 }}
        transition={{ duration: dur(1.2), delay: step === 2 ? dur(FUSE_T.hold + 0.7) : 0 }}
        style={{ stroke: 'var(--accent)', strokeOpacity: 0.16 }}
      />
      <circle cx={0} cy={0} r={ZO} fill="none" strokeWidth={1} style={{ stroke: 'var(--accent)', strokeOpacity: 0.45 }} />
      <circle cx={0} cy={0} r={ZI} fill="none" strokeWidth={0.8} style={{ stroke: 'var(--accent)', strokeOpacity: 0.3 }} />

      {/* oocyt */}
      <motion.g initial={false} animate={{ opacity: oocyteVisible ? 1 : 0 }} transition={{ duration: dur(0.8), delay: step === 6 ? dur(1.2) : 0 }}>
        <circle cx={0} cy={0} r={R} strokeWidth={1.5} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      </motion.g>
      {/* dvě buňky po prvním dělení */}
      {[-1, 1].map((sd) => (
        <motion.ellipse
          key={sd}
          cx={sd * CELL.x}
          cy={CELL.cy}
          rx={CELL.rx}
          ry={CELL.ry}
          initial={false}
          animate={{ opacity: step === 6 ? 1 : 0, scale: step === 6 ? 1 : 0.92 }}
          transition={{ duration: dur(0.9), delay: step === 6 ? dur(1.1) : 0 }}
          strokeWidth={1.5}
          style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }}
        />
      ))}

      {/* cytoplazma a mitochondrie vajíčka */}
      <Cytoplasm inside step={step} k={k} />
      <Cytoplasm inside={false} step={step} k={k} />

      {/* korová granula: po splynutí vyprázdní obsah pod obal */}
      {CORTICAL.map((a) => {
        const released = step >= 2;
        const [x0, y0] = polar(94, a);
        const [x1, y1] = polar(104, a);
        return (
          <motion.circle
            key={a}
            r={1.9}
            initial={false}
            animate={released ? { cx: x1, cy: y1, opacity: 0 } : { cx: x0, cy: y0, opacity: 0.85 }}
            transition={{ duration: dur(0.7), delay: released && step === 2 ? dur(FUSE_T.hold + (angDist(a, entry) / 180) * 1.3) : 0 }}
            style={{ fill: 'var(--accent)' }}
          />
        );
      })}
      {/* vlna korové reakce */}
      {[1, -1].map((dir) => {
        const [sx, sy] = polar(R, entry);
        const [ex, ey] = polar(R, entry + 180);
        return (
          <motion.path
            key={dir}
            d={`M ${sx} ${sy} A ${R} ${R} 0 0 ${dir > 0 ? 1 : 0} ${ex} ${ey}`}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            initial={false}
            animate={step === 2 ? { pathLength: [0, 1, 1], opacity: [1, 1, 0] } : { pathLength: 0, opacity: 0 }}
            transition={step === 2 ? { duration: dur(2.4), delay: dur(FUSE_T.hold), times: [0, 0.6, 1] } : { duration: 0 }}
            style={{ stroke: 'var(--accent)' }}
          />
        );
      })}

      {/* 1. pólové tělísko (je tu už před oplozením) */}
      <PolarBody at={polar(PB_R, pb1)} angle={pb1} rx={7} ry={10.5} />
      {/* 2. pólové tělísko */}
      <motion.g
        initial={false}
        animate={step >= 3 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
        transition={{ duration: dur(0.8), delay: step === 3 ? dur(1.3) : 0 }}
      >
        <PolarBody at={pb2} angle={pb1 + 24} rx={6.5} ry={9.5} />
      </motion.g>

      {/* vřeténko meiózy II a chromozomy vajíčka */}
      <g transform={`translate(${spindleAt[0]} ${spindleAt[1]}) rotate(${miiAxis}) scale(${SP_K})`}>
        <motion.g initial={false} animate={{ opacity: step >= 1 && step <= 3 ? 1 : 0 }} transition={{ duration: dur(0.5) }}>
          {[-1, 1].map((sd) => (
            <g key={sd}>
              {[-12, -6, 0, 6, 12].map((yy, i) => (
                <line key={i} x1={sd * 16} y1={0} x2={0} y2={yy} strokeWidth={0.5} style={{ stroke: 'var(--ink-3)', opacity: 0.6 }} />
              ))}
              <circle cx={sd * 16} cy={0} r={1.3} style={{ fill: 'var(--ink-3)' }} />
            </g>
          ))}
        </motion.g>
        {/* metafáze II: tři symbolické chromozomy, každý ze dvou sesterských chromatid (s mezerou mezi
            chromozomy, ať se nesléhají v jednu čáru); v anafázi II se chromatidy rozejdou k pólům */}
        {[-11, 0, 11].map((yy, i) => (
          <g key={i}>
            {/* chromatida, která odejde do 2. pólového tělíska */}
            <motion.g
              initial={false}
              animate={step >= 3 ? { x: 17, opacity: 0 } : { x: 0, opacity: step >= 1 ? 1 : 0 }}
              transition={
                step === 3
                  ? { x: { duration: dur(1.2), delay: dur(0.4), ease }, opacity: { duration: dur(0.4), delay: dur(1.5) } }
                  : { duration: dur(0.5) }
              }
            >
              <line x1={1.7} y1={yy - 3.2} x2={1.7} y2={yy + 3.2} strokeWidth={2.2} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
            </motion.g>
            {/* chromatida, která zůstane vajíčku */}
            <motion.g
              initial={false}
              animate={step >= 3 ? { x: -12, opacity: step >= 4 ? 0 : 1 } : { x: 0, opacity: step >= 1 ? 1 : 0 }}
              transition={{ duration: dur(1.2), delay: step === 3 ? dur(0.4) : 0, ease }}
            >
              <line x1={-1.7} y1={yy - 3.2} x2={-1.7} y2={yy + 3.2} strokeWidth={2.2} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
            </motion.g>
          </g>
        ))}
      </g>

      {/* hlavička spermie uvnitř nabobtná: její DNA se rozbaluje */}
      <motion.circle
        cx={wIn[0]}
        cy={wIn[1]}
        initial={false}
        animate={{ r: step === 3 ? 11 : 4, opacity: step === 3 ? 0.9 : 0 }}
        transition={{ duration: dur(1.2), delay: step === 3 ? dur(0.3) : 0 }}
        style={{ fill: 'var(--origin-dad)', fillOpacity: 0.5 }}
      />

      {/* vítězná spermie – od kroku 2 celá uvnitř vajíčka, bičík stočený; pak se rozkládá */}
      <motion.g initial={false} animate={winner} transition={winnerT}>
        <g transform={`rotate(${heading})`}>
          <motion.g initial={false} animate={{ rotate: spin }} transition={spinT}>
            {/* neviditelný kruh se středem v hlavičce: framer-motion otáčí kolem středu ohraničení,
                takže se spermie otočí kolem hlavičky (bičík je kratší než poloměr kruhu) */}
            <circle r={110} fill="none" stroke="none" />
            <SpermShape {...winnerLook} k={k} />
          </motion.g>
        </g>
      </motion.g>

      {/* paprsky hvězdice mikrotubulů */}
      <motion.g initial={false} animate={aster.animate} transition={aster.transition}>
        {Array.from({ length: 14 }, (_, i) => {
          const [x, y] = polar(30, (360 * i) / 14 + 7);
          return <line key={i} x1={0} y1={0} x2={x} y2={y} strokeWidth={0.7} style={{ stroke: 'var(--ink-3)', opacity: 0.55 }} />;
        })}
      </motion.g>

      {/* prvojádra */}
      <motion.g initial={false} animate={fMotion.animate} transition={fMotion.transition}>
        <Pronucleus color="var(--origin-mom)" r={19} doubled={step >= 4} envelope={step === 4} k={k} />
      </motion.g>
      <motion.g initial={false} animate={mMotion.animate} transition={mMotion.transition}>
        <Pronucleus color="var(--origin-dad)" r={21} doubled={step >= 4} envelope={step === 4} k={k} />
      </motion.g>

      {/* centriola ze spermie (střed hvězdice) – nad prvojádry, ať je vidět i po jejich přiložení */}
      <motion.g
        initial={false}
        animate={{ ...aster.animate, scale: 1 }}
        transition={{ ...aster.transition, scale: { duration: 0 } }}
      >
        <rect x={-2.6} y={-0.9} width={5.2} height={1.8} rx={0.6} style={{ fill: 'var(--ink-2)' }} />
        <rect x={-0.9} y={-2.6} width={1.8} height={5.2} rx={0.6} style={{ fill: 'var(--ink-2)' }} />
      </motion.g>

      {/* vřeténko prvního dělení: 46 chromozomů (symbolicky 8). Sady mámy a táty se zpočátku nemíchají –
          leží vedle sebe, každá na své straně (myš a skot: dvě vřeténka vedle sebe; člověk: chromozomy
          obou prvojader se shlukují u jejich rozhraní, Cavazza a kol., Cell 2021). */}
      <motion.g initial={false} animate={{ opacity: step === 5 ? 1 : 0 }} transition={{ duration: dur(0.6), delay: step === 5 ? dur(1.5) : 0 }}>
        {[-1, 1].map((sd) => (
          <g key={sd}>
            {[-30, -20, -10, 0, 10, 20, 30].map((yy, i) => (
              <line key={i} x1={sd * 46} y1={0} x2={0} y2={yy} strokeWidth={0.7} style={{ stroke: 'var(--ink-3)', opacity: 0.6 }} />
            ))}
            <circle cx={sd * 46} cy={0} r={2.4} style={{ fill: 'var(--ink-2)' }} />
          </g>
        ))}
        {[-30, -21, -12, -3, 6, 15, 24, 33].map((yy, i) => (
          <XChrom key={i} x={0} y={yy - 1.5} color={i < 4 ? 'var(--origin-mom)' : 'var(--origin-dad)'} size={8} rot={90} />
        ))}
      </motion.g>

      {/* první dělení: jádra dvou buněk s oběma sadami */}
      {[-1, 1].map((sd) => (
        <motion.g
          key={sd}
          initial={false}
          animate={step === 6 ? { x: sd * CELL.x, opacity: 1 } : { x: 0, opacity: 0 }}
          transition={{ duration: dur(1.2), delay: step === 6 ? dur(0.2) : 0, ease }}
        >
          <motion.circle
            cx={0}
            cy={0}
            r={15}
            initial={false}
            animate={{ opacity: step === 6 ? 1 : 0 }}
            transition={{ duration: dur(0.5), delay: step === 6 ? dur(1.4) : 0 }}
            strokeWidth={1.4}
            style={{ fill: 'var(--surface)', fillOpacity: 0.9, stroke: 'var(--ink-3)' }}
          />
          <path d="M -8 -3 q 3 -5 6 0 t 6 0" fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
          <path d="M -6 5 q 3 -5 6 0 t 6 0" fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: 'var(--origin-dad)' }} />
          <path d="M 2 -9 q 4 2 2 6" fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: 'var(--origin-dad)' }} />
          <path d="M -3 9 q -3 -1 -5 -4" fill="none" strokeWidth={1.7} strokeLinecap="round" style={{ stroke: 'var(--origin-mom)' }} />
        </motion.g>
      ))}

      {/* uvízlé spermie */}
      {losers.map((l, i) => {
        const ang = entry + l.off;
        const start = polar(320, ang);
        const stop = polar(l.stop, ang);
        const back = polar(l.stop + 7, ang);
        let target: { x: number; y: number; opacity: number };
        if (step <= 0) target = { x: start[0], y: start[1], opacity: 1 };
        else if (step === 1) target = { x: stop[0], y: stop[1], opacity: 1 };
        else if (step <= 3) target = { x: back[0], y: back[1], opacity: step === 3 ? 0.55 : 1 };
        else target = { x: back[0], y: back[1], opacity: 0 };
        return (
          <motion.g key={i} initial={false} animate={target} transition={{ duration: dur(step === 1 ? 2.2 + i * 0.25 : 0.9), ease: 'easeOut' }}>
            <g transform={`rotate(${ang + 180})`}>
              <SpermShape wiggle={animate && step >= 1 && step <= 3} acrosome={step >= 2 ? 0.2 : 1} k={k} />
            </g>
          </motion.g>
        );
      })}

      {/* enzymy z akrozomu u obalu */}
      {(() => {
        const [x, y] = at(ZO - 4);
        return (
          <motion.g
            initial={false}
            animate={{ opacity: step === 1 ? [0, 0, 0.9, 0.5] : 0 }}
            transition={step === 1 ? { duration: dur(3), times: [0, 0.6, 0.78, 1] } : { duration: dur(0.4) }}
          >
            {[
              [0, 0],
              [4, -5],
              [-3, 5],
              [6, 4],
              [-5, -4],
              [2, 8],
            ].map(([dx, dy], i) => (
              <circle key={i} cx={x + dx} cy={y + dy} r={1.6} style={{ fill: 'var(--accent)' }} />
            ))}
          </motion.g>
        );
      })()}
      {/* záblesk splynutí */}
      {(() => {
        const [x, y] = polar(R, entry);
        return (
          <motion.circle
            cx={x}
            cy={y}
            initial={false}
            animate={step === 2 ? { r: [2, 16], opacity: [0.9, 0] } : { r: 2, opacity: 0 }}
            transition={step === 2 ? { duration: dur(1), delay: dur(FUSE_T.turn + 0.05) } : { duration: 0 }}
            fill="none"
            strokeWidth={2}
            style={{ stroke: 'var(--accent)' }}
          />
        );
      })()}

      <EggLabels
        geo={geo}
        step={step}
        fs={fs}
        unit={unit}
        k={k}
        pts={{ pb2, keep, head: wIn, mito: remnantMito, stuck: polar(ZO + 11, entry + 52), fPN0, fPNA, mPN0, mPNA, c0, cA }}
      />
    </g>
  );
}

interface LabelPoints {
  pb2: [number, number];
  keep: [number, number];
  head: [number, number];
  mito: [number, number];
  stuck: [number, number];
  fPN0: [number, number];
  fPNA: [number, number];
  mPN0: [number, number];
  mPNA: [number, number];
  c0: [number, number];
  cA: [number, number];
}

function EggLabels({ geo, step, fs, unit, k, pts }: { geo: Geo; step: number; fs: number; unit: number; k: number; pts: LabelPoints }) {
  const n = geo.narrow;
  const { entry, pb1 } = geo;
  const pb1p = polar(PB_R, pb1);
  const corona = polar(171, n ? -122 : -150);
  const zona = polar(ZM, n ? 62 : -18);
  const acro = polar(ZO - 2, entry);
  const fuse = polar(R, entry);
  // „obal ztvrdne“ – čára míří do zony, ne na membránu (a na širokém rozvržení nekříží vřeténko)
  const hardened = polar(ZM, n ? -62 : 35);
  const { pb2, keep, head, mito, stuck, fPN0, fPNA, mPN0, mPNA, c0, cA } = pts;
  const L = (spec: LabelSpec, show: boolean, delay = 0) => <SceneLabel spec={spec} show={show} fs={fs} unit={unit} delay={delay * k} k={k} />;
  if (n) {
    // úzké rozvržení: popisky jen v pásu nad vajíčkem (y ≈ −204) a pod ním (y ≈ 206), čáry vedou zpod / nad textem
    const TOP = -204;
    const BOTTOM = 206;
    return (
      <g>
        {L({ text: 'corona radiata', at: [-182, TOP], anchor: 'start', to: corona, from: 'below' }, step === 1)}
        {L({ text: '1. pólové tělísko', at: [182, TOP], anchor: 'end', to: pb1p, from: 'below' }, step === 1)}
        {L({ text: 'zona pellucida', at: [182, BOTTOM], anchor: 'end', to: zona, from: 'above' }, step === 1, 0.6)}
        {L({ text: 'akrozom', at: [-182, BOTTOM], anchor: 'start', to: acro, from: 'above' }, step === 1, 2)}
        {L({ text: 'splyne bokem hlavičky', at: [-182, BOTTOM], anchor: 'start', to: fuse, from: 'above' }, step === 2, FUSE_T.turn + 0.05)}
        {L({ text: ['korová reakce:', 'obal ztvrdne'], at: [182, TOP], anchor: 'end', to: hardened, from: 'below' }, step === 2, FUSE_T.hold + 0.75)}
        {L({ text: 'DNA spermie se rozbaluje', at: [-182, BOTTOM], anchor: 'start', to: head, from: 'above' }, step === 3, 1)}
        {L({ text: '2. pólové tělísko', at: [182, TOP], anchor: 'end', to: pb2, from: 'below' }, step === 3, 1.4)}
        {L({ text: 'prvojádro od mámy', at: [182, TOP], anchor: 'end', to: fPN0, to2: fPNA, move: MIGRATE, from: 'below' }, step === 4, 0.6)}
        {L({ text: 'prvojádro od táty', at: [-182, BOTTOM], anchor: 'start', to: mPN0, to2: mPNA, move: MIGRATE, from: 'above' }, step === 4, 0.6)}
        {L({ text: 'centriola ze spermie', at: [182, BOTTOM], anchor: 'end', to: c0, to2: cA, move: MIGRATE, from: 'above' }, step === 4, 1)}
        {L({ text: '46 chromozomů na vřeténku', at: [0, TOP], anchor: 'middle' }, step === 5, 1.6)}
        {L({ text: '2 buňky – v každé obě sady', at: [0, TOP], anchor: 'middle' }, step === 6, 1.6)}
        {L({ text: 'zbytky spermie se rozkládají', at: [-182, BOTTOM], anchor: 'start', to: mito, from: 'above' }, step === 6, 1.8)}
      </g>
    );
  }
  // Popisky pod drahou spermie vlevo jsou centrované; nejdelší řádek („celá spermie vklouzne dovnitř“)
  // měří ≈ 14,5 em. Střed volíme podle písma tak, aby pravý okraj textu zůstal kousek vlevo od corony.
  const LM = -180 - 7.4 * fs;
  return (
    <g>
      {L({ text: 'corona radiata', at: [-196, -150], anchor: 'end', to: corona }, step === 1)}
      {L({ text: 'zona pellucida', at: [192, -38], anchor: 'start', to: zona }, step === 1)}
      {L({ text: '1. pólové tělísko', at: [192, -128], anchor: 'start', to: pb1p }, step === 1)}
      {L({ text: 'vajíčko', at: [-18, 44], anchor: 'middle' }, step === 1 || step === 2)}
      {L({ text: ['akrozom uvolní', 'enzymy'], at: [LM, 58], anchor: 'middle', to: acro }, step === 1, 2)}
      {L({ text: ['bokem hlavičky splyne', 'a celá vklouzne dovnitř'], at: [LM, 58], anchor: 'middle', to: fuse }, step === 2, FUSE_T.turn + 0.05)}
      {L({ text: ['korová reakce:', 'obal ztvrdne'], at: [192, 110], anchor: 'start', to: hardened }, step === 2, FUSE_T.hold + 0.75)}
      {L({ text: ['další spermie', 'už neprojdou'], at: [-196, -128], anchor: 'end', to: stuck }, step === 2, FUSE_T.hold + 1.35)}
      {L({ text: ['hlavička nabobtná,', 'DNA spermie se rozbaluje'], at: [LM, 58], anchor: 'middle', to: head }, step === 3, 1)}
      {L({ text: '2. pólové tělísko', at: [192, -128], anchor: 'start', to: pb2 }, step === 3, 1.4)}
      {L({ text: ['vajíčku zůstane', '23 chromozomů'], at: [192, 40], anchor: 'start', to: keep }, step === 3, 1.6)}
      {L({ text: ['prvojádro od mámy', '(23 chromozomů)'], at: [192, 20], anchor: 'start', to: fPN0, to2: fPNA, move: MIGRATE }, step === 4, 0.6)}
      {L({ text: ['prvojádro od táty', '(23 chromozomů)'], at: [LM, 62], anchor: 'middle', to: mPN0, to2: mPNA, move: MIGRATE }, step === 4, 0.6)}
      {L({ text: ['centriola ze spermie', 'staví hvězdici mikrotubulů'], at: [-196, -128], anchor: 'end', to: c0, to2: cA, move: MIGRATE }, step === 4, 1)}
      {L({ text: ['46 chromozomů', '(23 + 23) na vřeténku'], at: [192, 40], anchor: 'start', to: [8, 12] }, step === 5, 1.6)}
      {L({ text: ['2 buňky – v jádře', 'každé jsou obě sady'], at: [192, 40], anchor: 'start', to: [62, 8] }, step === 6, 1.6)}
      {L({ text: ['mitochondrie spermie', 'se rozkládají'], at: [-196, 112], anchor: 'end', to: mito }, step === 6, 1.8)}
    </g>
  );
}

// ───────────────────────── celek ─────────────────────────

const ARIA = [
  'Schéma ženského pohlavního ústrojí: spermie míří z pochvy přes děložní hrdlo a dělohu do vejcovodů, k vajíčku dorazí jen málo z nich.',
  'Vajíčko obalené vrstvou buněk a průhledným obalem; spermie se jimi prodírají a první z nich uvolní enzymy z akrozomu.',
  'Jedna spermie se k vajíčku přiložila bokem hlavičky, její membrána splynula s membránou vajíčka a celá i s bičíkem vklouzla dovnitř; vajíčko se korovou reakcí uzavře ostatním spermiím.',
  'Vajíčko dokončuje druhé meiotické dělení a vypuzuje druhé pólové tělísko; hlavička spermie uvnitř bobtná.',
  'Ve vajíčku jsou dvě prvojádra – mateřské a otcovské – a po hvězdici mikrotubulů se přisouvají k sobě.',
  'Chromozomy obou rodičů na společném dělicím vřeténku, mateřské na jedné a otcovské na druhé straně.',
  'Zygota se rozdělila na dvě buňky; v jádře každé jsou chromozomy od obou rodičů.',
];

export function FertilizationScene({ step, reduced }: { step: number; reduced: boolean }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const width = size.width || 720;
  // Široké rozvržení má popisky po stranách vajíčka; pod ~640 px by se nevešly, proto úzké (popisky nad a pod).
  const narrow = width < 640;
  // úzké rozvržení je vysoké – na tabletu ho nenatahujeme přes celou šířku
  const shownW = Math.min(width, narrow ? 520 : 860);
  const geo = narrow ? NARROW : wideGeo(shownW);
  const unitPx = shownW / geo.vb[2]; // px na jednotku
  // Písmo 12,5 px. Jen na nejužší široké scéně (pod ~665 px) klesne na 12 px (nejvýš 13,9 jednotky),
  // jinak by nejdelší popisky („(23 + 23) na vřeténku“, „celá spermie vklouzne dovnitř“) nevešly vedle vajíčka.
  const fs = narrow ? 12.5 / unitPx : Math.min(12.5 / unitPx, 13.9);
  const unit = 1 / unitPx;
  const inView = useInView(ref);
  const animate = !reduced;
  const zoomT = reduced ? 'none' : 'transform 1.1s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.9s ease';
  const eggInView: [number, number] = [geo.tract.x + TRACT_EGG[0] * geo.tract.k, geo.tract.y + TRACT_EGG[1] * geo.tract.k];
  const tractVisible = step === 0;
  const ariaLabel = useMemo(() => ARIA[step] ?? '', [step]);
  const [vx, vy, vw, vh] = geo.vb;
  return (
    <div ref={ref} className={s.fzScene}>
      <svg
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        width={shownW}
        height={(shownW * vh) / vw}
        role="img"
        aria-label={ariaLabel}
        style={{ overflow: 'hidden', display: 'block', margin: '0 auto' }}
      >
        <g transform={`translate(${geo.tract.x} ${geo.tract.y}) scale(${geo.tract.k})`}>
          <g
            style={{
              transform: tractVisible ? 'scale(1)' : 'scale(5)',
              transformOrigin: `${TRACT_EGG[0]}px ${TRACT_EGG[1]}px`,
              opacity: tractVisible ? 1 : 0,
              transition: zoomT,
            }}
            aria-hidden={!tractVisible}
          >
            <TractView geo={geo} fs={fs} active={tractVisible && inView} animate={animate} />
          </g>
        </g>
        <g
          style={{
            transform: tractVisible ? `translate(${eggInView[0]}px, ${eggInView[1]}px) scale(0.06)` : 'translate(0px, 0px) scale(1)',
            transformOrigin: '0px 0px',
            opacity: tractVisible ? 0 : 1,
            transition: zoomT,
          }}
          aria-hidden={tractVisible}
        >
          <EggView geo={geo} step={step} fs={fs} unit={unit} animate={animate && inView} />
        </g>
      </svg>
    </div>
  );
}
