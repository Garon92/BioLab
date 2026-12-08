import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { AnimatePresence, animate, motion } from 'framer-motion';
import { Button, ChapterLink, Figure } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { STATION_STOP, STOP_COUNT, TALL_LAYOUT, WIDE_LAYOUT, type CardSpec, type Hop, type IconKind, type MapLayout, type MarkerSpec } from './cycleLayout';
import { STOPS } from './cycleStops';
import s from './prehled.module.css';

// ───────────────────────── barvy a žetony ─────────────────────────

const C = {
  mgm: 'var(--origin-mom)',
  mgf: 'var(--origin-mgf)',
  pgm: 'var(--origin-pgm)',
  pgf: 'var(--origin-dad)',
};

interface Paint {
  base: string;
  tip: string;
  /** od jakého podílu délky (shora) je úsek vyměněný crossing-overem */
  cut: number;
}

interface Seed {
  momCut: number;
  dadCut: number;
  momPick: 0 | 1;
  dadPick: 0 | 1;
  /** kterou kolejí se dítě vrací (stane se mámou, nebo tátou) */
  lane: 'mom' | 'dad';
}

function makeSeed(seed: number): Seed {
  const rng = createRng(seed);
  return {
    momCut: 0.3 + rng.next() * 0.4,
    dadCut: 0.3 + rng.next() * 0.4,
    momPick: rng.chance(0.5) ? 1 : 0,
    dadPick: rng.chance(0.5) ? 1 : 0,
    lane: rng.chance(0.5) ? 'mom' : 'dad',
  };
}

function pairPaints(side: 'mom' | 'dad', cut: number): [Paint, Paint] {
  const [a, b] = side === 'mom' ? [C.mgm, C.mgf] : [C.pgm, C.pgf];
  return [
    { base: a, tip: b, cut },
    { base: b, tip: a, cut },
  ];
}

type ParentPhase = 'pair' | 'crossed' | 'single';

/** Jeden malý chromozom (kapsle) se zbarveným vyměněným koncem. */
function Capsule({ paint, crossed, x, w, h, visible, instant }: { paint: Paint; crossed: boolean; x: number; w: number; h: number; visible: boolean; instant: boolean }) {
  const clip = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const t = instant ? { duration: 0 } : { duration: 0.55, ease: [0.2, 0.7, 0.2, 1] as const };
  return (
    <motion.g initial={false} animate={{ x, opacity: visible ? 1 : 0 }} transition={t}>
      <clipPath id={clip}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w / 2} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} style={{ fill: paint.base }} />
        <motion.rect
          x={-w / 2}
          y={-h / 2 + paint.cut * h}
          width={w}
          height={h * (1 - paint.cut) + 1}
          style={{ fill: paint.tip }}
          initial={false}
          animate={{ opacity: crossed ? 1 : 0 }}
          transition={instant ? { duration: 0 } : { duration: 0.45, delay: 0.15 }}
        />
      </g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w / 2} fill="none" strokeWidth={0.8} style={{ stroke: 'var(--ink)', strokeOpacity: 0.35 }} />
    </motion.g>
  );
}

function ChipFrame({ w, h, children, ghosts = 0 }: { w: number; h: number; children: ReactNode; ghosts?: number }) {
  return (
    <>
      {Array.from({ length: ghosts }, (_, i) => (
        <rect
          key={i}
          x={-w / 2 + (ghosts - i) * 5}
          y={-h / 2 - (ghosts - i) * 5}
          width={w}
          height={h}
          rx={7}
          className={s.chipGhost}
          style={{ opacity: 0.75 - i * 0.2 }}
        />
      ))}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={7} className={s.chip} />
      {children}
    </>
  );
}

function ParentChip({ paints, phase, pick, w, h, instant }: { paints: [Paint, Paint]; phase: ParentPhase; pick: 0 | 1; w: number; h: number; instant: boolean }) {
  const cw = w * 0.27;
  const ch = h * 0.72;
  const off = cw * 0.68;
  return (
    <ChipFrame w={w} h={h}>
      {paints.map((p, i) => {
        const kept = i === pick;
        const x = phase === 'single' ? 0 : i === 0 ? -off : off;
        return (
          <Capsule key={i} paint={p} crossed={phase !== 'pair'} x={x} w={cw} h={ch} visible={phase !== 'single' || kept} instant={instant} />
        );
      })}
    </ChipFrame>
  );
}

function ChildChip({ mom, dad, copies, w, h, instant }: { mom: Paint; dad: Paint; copies: boolean; w: number; h: number; instant: boolean }) {
  const cw = w * 0.27;
  const ch = h * 0.72;
  const off = cw * 0.68;
  return (
    <ChipFrame w={w} h={h} ghosts={copies ? 2 : 0}>
      <Capsule paint={mom} crossed x={-off} w={cw} h={ch} visible instant={instant} />
      <Capsule paint={dad} crossed x={off} w={cw} h={ch} visible instant={instant} />
    </ChipFrame>
  );
}

// ───────────────────────── ikony stanic ─────────────────────────

function Person({ color, scale = 1, x = 0 }: { color: string; scale?: number; x?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${scale})`}>
      <circle cx={0} cy={-5.5} r={4.6} style={{ fill: color }} />
      <path d="M -8.5 10 C -8.5 1.5, 8.5 1.5, 8.5 10 Z" style={{ fill: color }} />
    </g>
  );
}

function StationIcon({ kind }: { kind: IconKind }) {
  const stroke = { stroke: 'var(--ink-2)' };
  switch (kind) {
    case 'mama':
      return <Person color="var(--origin-mom)" />;
    case 'tata':
      return <Person color="var(--origin-dad)" />;
    case 'meioza':
      return (
        <g strokeWidth={1.3} style={stroke}>
          {[
            [-5, -5],
            [5, -5],
            [-5, 5],
            [5, 5],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={4.3} style={{ fill: 'var(--surface)' }} />
              <circle cx={cx} cy={cy} r={1.4} stroke="none" style={{ fill: i % 2 ? C.mgf : C.mgm }} />
            </g>
          ))}
        </g>
      );
    case 'vajicko':
      return (
        <g strokeWidth={1.3} style={stroke}>
          <circle r={11} fill="none" strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />
          <circle r={8.5} style={{ fill: 'var(--surface)' }} />
          <circle cx={1.5} cy={-1} r={2.6} stroke="none" style={{ fill: C.mgm }} />
        </g>
      );
    case 'spermie':
      return (
        <g strokeWidth={1.3} style={stroke}>
          <path d="M -1 0 C 3 -4, 6 4, 10 0 S 14 -3, 13 0" fill="none" />
          <ellipse cx={-5} cy={0} rx={5.2} ry={3.6} style={{ fill: C.pgf }} />
        </g>
      );
    case 'oplozeni':
      return (
        <g strokeWidth={1.3} style={stroke}>
          <circle cx={3} r={8.5} style={{ fill: 'var(--surface)' }} />
          <path d="M -14 -9 C -12 -6, -11 -10, -8.5 -6" fill="none" />
          <ellipse cx={-6.3} cy={-4.6} rx={2.6} ry={1.8} transform="rotate(35 -6.3 -4.6)" style={{ fill: C.pgf }} />
        </g>
      );
    case 'zygota':
      return (
        <g strokeWidth={1.3} style={stroke}>
          <circle r={10} style={{ fill: 'var(--surface)' }} />
          <circle cx={-3.6} r={3} stroke="none" style={{ fill: C.mgm }} />
          <circle cx={3.6} r={3} stroke="none" style={{ fill: C.pgf }} />
        </g>
      );
    case 'mitoza':
      return (
        <g strokeWidth={1.3} style={stroke}>
          <path d="M 0 -4.5 C -3 -8.5, -12 -8.5, -12 0 C -12 8.5, -3 8.5, 0 4.5 C 3 8.5, 12 8.5, 12 0 C 12 -8.5, 3 -8.5, 0 -4.5 Z" style={{ fill: 'var(--surface)' }} />
          <circle cx={-6} r={2.3} stroke="none" style={{ fill: 'var(--ink-3)' }} />
          <circle cx={6} r={2.3} stroke="none" style={{ fill: 'var(--ink-3)' }} />
        </g>
      );
    case 'dite':
      return (
        <g>
          <g transform="translate(-6 3) scale(0.62)">
            <Person color="var(--ink-3)" />
          </g>
          <g transform="translate(5 0) scale(0.85)">
            <Person color="var(--ink-2)" />
          </g>
        </g>
      );
    case 'generace':
      return (
        <g strokeWidth={1.6} fill="none" style={stroke} strokeLinecap="round">
          <path d="M 8.5 -4 A 9 9 0 1 0 9 3.5" />
          <path d="M 4.5 -5.5 L 9 -4 L 10 -8.8" strokeLinejoin="round" />
        </g>
      );
  }
}

// ───────────────────────── trať ─────────────────────────

function Rail({ hop, dashed = false }: { hop: Hop; dashed?: boolean }) {
  if (hop.ploidy === 2) {
    return (
      <g>
        <path d={hop.geom.d} className={s.railOuter} strokeDasharray={dashed ? '10 6' : undefined} />
        <path d={hop.geom.d} className={s.railInner} />
      </g>
    );
  }
  return <path d={hop.geom.d} className={s.railSingle} />;
}

function Chevron({ hop }: { hop: Hop }) {
  if (!hop.arrow) return null;
  const p = hop.geom.at(hop.geom.length / 2);
  const deg = (p.angle * 180) / Math.PI;
  return <path d="M -4 -4.5 L 3 0 L -4 4.5" transform={`translate(${p.x} ${p.y}) rotate(${deg})`} className={s.chevron} />;
}

function MarkerGlyph({ kind, size = 1 }: { kind: 'variace' | 'mutace'; size?: number }) {
  if (kind === 'variace') {
    return (
      <path
        transform={`scale(${size})`}
        d="M 0 -6 L 1.6 -1.6 L 6 0 L 1.6 1.6 L 0 6 L -1.6 1.6 L -6 0 L -1.6 -1.6 Z"
        style={{ fill: 'currentColor' }}
      />
    );
  }
  return <path transform={`scale(${size})`} d="M 1.5 -6.5 L -4 1 L -0.5 1 L -1.5 6.5 L 4 -1 L 0.5 -1 Z" style={{ fill: 'currentColor' }} />;
}

const MARKER_TEXT = { variace: 'rozmanitost', mutace: 'mutace' } as const;

function Marker({ m, font, active, onSelect }: { m: MarkerSpec; font: number; active: boolean; onSelect: (m: MarkerSpec, tapped: boolean) => void }) {
  const label = m.kind === 'variace' ? 'Tady vzniká rozmanitost' : 'Tady můžou vzniknout mutace';
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(m, false);
    }
  };
  const common = {
    className: s.marker,
    'data-kind': m.kind,
    'data-active': active,
    role: 'button',
    tabIndex: 0,
    'aria-label': `${label} – zastávka ${m.stop + 1}`,
    onClick: () => onSelect(m, true),
    onKeyDown: onKey,
  };
  if (m.compact) {
    return (
      <g {...common} transform={`translate(${m.x + 9} ${m.y + 9})`}>
        <title>{label}</title>
        <circle r={9} className={s.markerBg} />
        <g className={s.markerInk}>
          <MarkerGlyph kind={m.kind} size={0.95} />
        </g>
      </g>
    );
  }
  const w = m.kind === 'variace' ? 106 : 76;
  return (
    <g {...common}>
      <title>{label}</title>
      <rect x={m.x} y={m.y} width={w} height={24} rx={12} className={s.markerBg} />
      <g className={s.markerInk} transform={`translate(${m.x + 14} ${m.y + 12})`}>
        <MarkerGlyph kind={m.kind} size={0.95} />
      </g>
      <text x={m.x + 26} y={m.y + 16} fontSize={font} fontWeight={650} className={s.markerText}>
        {MARKER_TEXT[m.kind]}
      </text>
    </g>
  );
}

function StationCard({ card, layout, active, onSelect }: { card: CardSpec; layout: MapLayout; active: boolean; onSelect: (stop: number, tapped: boolean) => void }) {
  const stop = STATION_STOP[card.station];
  const wide = layout.kind === 'wide';
  const tx = card.x + (wide ? 46 : 23);
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(stop, false);
    }
  };
  const titleY = card.y + (card.sub2 ? 22 : 23);
  return (
    <g
      className={s.card}
      data-active={active}
      role="button"
      tabIndex={0}
      aria-label={`Zastávka ${stop + 1}: ${card.title}, ${card.sub}`}
      aria-pressed={active}
      onClick={() => onSelect(stop, true)}
      onKeyDown={onKey}
    >
      <rect x={card.x} y={card.y} width={card.w} height={card.h} rx={12} className={s.cardBg} />
      {wide && card.icon ? (
        <g transform={`translate(${card.x + 24} ${card.y + card.h / 2})`}>
          <circle r={16} className={s.iconBg} />
          <StationIcon kind={card.icon} />
        </g>
      ) : (
        <g transform={`translate(${card.x + 11.5} ${card.y + card.h / 2})`}>
          <circle r={7.5} className={s.numBg} />
          <text y={3.6} fontSize={10} textAnchor="middle" fontWeight={700} className={s.numText}>
            {stop + 1}
          </text>
        </g>
      )}
      <text x={tx} y={titleY} fontSize={layout.font.title} fontWeight={680} className={s.cardTitle}>
        {card.title}
      </text>
      <text x={tx} y={titleY + 17} fontSize={layout.font.sub} className={s.cardSub}>
        {card.sub}
      </text>
      {card.sub2 && (
        <text x={tx} y={titleY + 32} fontSize={layout.font.sub - 0.5} className={s.cardSub2}>
          {card.sub2}
        </text>
      )}
    </g>
  );
}

function CountParts({ parts }: { parts: readonly string[] }) {
  return (
    <>
      {parts.map((p, i) => (
        <tspan key={i} className={p === '→' || p === '+' ? s.countOp : undefined} dx={i === 0 ? 0 : 10}>
          {p}
        </tspan>
      ))}
    </>
  );
}

// ───────────────────────── hlavní komponenta ─────────────────────────

const DWELL_MS = 3900;

export function CycleMap() {
  const reduced = useReducedMotionPref();
  // šířku měříme na celém panelu (ne na mapě), jinak by se rozvržení mohlo přepínat sem a tam
  const [rootRef, root] = useElementSize<HTMLDivElement>();
  // široká mapa má viewBox 960 jednotek: pod ~860 px by písmo na kartách kleslo pod 10 px,
  // proto tam radši úzká mapa a vyprávění vedle ní
  const layout = root.width > 0 && root.width < 860 ? TALL_LAYOUT : WIDE_LAYOUT;
  const side = layout.kind === 'tall' && root.width >= 600;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  // telefon: úzká mapa a vyprávění až pod ní
  const stackedRef = useRef(false);
  stackedRef.current = layout.kind === 'tall' && !side;
  const panelRef = useRef<HTMLDivElement>(null);

  const [stop, setStop] = useState(0);
  const [playing, setPlaying] = useState(false);
  // přehrávání spuštěné samo po načtení (ne tlačítkem): skončí při prvním dotyku vyprávění
  const autoRef = useRef(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  // čtenář má myš nebo fokus ve vyprávění: přehrávání počká, aby se mu text ani odkazy neměnily pod rukou
  const [panelHover, setPanelHover] = useState(false);
  const [panelFocus, setPanelFocus] = useState(false);
  const [focusNote, setFocusNote] = useState<'variace' | 'mutace' | null>(null);
  // nápověda pod vyprávěním, dokud čtenář sám nevybere zastávku
  const [hint, setHint] = useState(true);
  const [seed, setSeed] = useState<Seed>(() => makeSeed(20240611));
  const seedRef = useRef(seed);
  seedRef.current = seed;
  const [momPhase, setMomPhase] = useState<ParentPhase>('pair');
  const [copies, setCopies] = useState(false);
  const [pulse, setPulse] = useState(0);

  const momRef = useRef<SVGGElement>(null);
  const dadRef = useRef<SVGGElement>(null);
  const childRef = useRef<SVGGElement>(null);
  const pRef = useRef(0);
  const lastP = useRef(0);
  const phaseRef = useRef<ParentPhase>('pair');
  const copiesRef = useRef(false);
  const animRef = useRef<{ stop: () => void } | null>(null);

  const place = (el: SVGGElement | null, x: number, y: number, opacity: number) => {
    if (!el) return;
    el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
    el.style.visibility = opacity <= 0.001 ? 'hidden' : 'visible';
  };

  /** Rozmístí žetony podle polohy p (v zastávkách, 0…8; 8 = zase 0). */
  const apply = useCallback((p: number) => {
    const L = layoutRef.current;
    const prev = lastP.current;
    lastP.current = p;
    // přechod přes konec kola dopředu → nová generace, nové náhodné míchání
    if (Math.floor(p / STOP_COUNT) > Math.floor(prev / STOP_COUNT) && p > prev) {
      setSeed(makeSeed(randomSeed()));
    }
    const q = ((p % STOP_COUNT) + STOP_COUNT) % STOP_COUNT;
    const qPrev = ((prev % STOP_COUNT) + STOP_COUNT) % STOP_COUNT;
    if (qPrev < 3 && q >= 3 && p > prev && q < 4) setPulse((n) => n + 1);

    const sd = seedRef.current;
    const onHop = (hp: Hop, k: number) => hp.geom.at(k * hp.geom.length);
    // při dojezdu na oplození (q = 3) se oba žetony slijí v jeden pár dítěte
    if (q < 3) {
      const i = Math.min(2, Math.floor(q));
      const k = q - i;
      const pm = onHop(L.mom[i], k);
      const pd = onHop(L.dad[i], k);
      place(momRef.current, pm.x, pm.y, 1);
      place(dadRef.current, pd.x, pd.y, 1);
      place(childRef.current, pm.x, pm.y, 0);
    } else if (q < 7) {
      const j = Math.min(3, Math.floor(q - 3));
      const pc = onHop(L.child[j], q - 3 - j);
      place(childRef.current, pc.x, pc.y, 1);
      const m0 = L.mom[0].geom.at(0);
      const d0 = L.dad[0].geom.at(0);
      place(momRef.current, m0.x, m0.y, 0);
      place(dadRef.current, d0.x, d0.y, 0);
    } else {
      const k = q - 7;
      const m0 = L.mom[0].geom.at(0);
      const d0 = L.dad[0].geom.at(0);
      if (k < 0.6) {
        const pc = onHop(L.ret, k / 0.6);
        place(childRef.current, pc.x, pc.y, 1);
        place(momRef.current, m0.x, m0.y, 0);
        place(dadRef.current, d0.x, d0.y, 0);
      } else {
        const kk = (k - 0.6) / 0.4;
        const fork = sd.lane === 'mom' ? L.forkMom : L.forkDad;
        const pc = onHop(fork, kk);
        place(childRef.current, pc.x, pc.y, 1 - kk);
        place(momRef.current, m0.x, m0.y, kk);
        place(dadRef.current, d0.x, d0.y, kk);
      }
    }
    const phase: ParentPhase = q < 0.55 || q >= 7 ? 'pair' : q < 1.5 ? 'crossed' : 'single';
    if (phase !== phaseRef.current) {
      phaseRef.current = phase;
      setMomPhase(phase);
    }
    const cp = q >= 4.65 && q <= 5.45;
    if (cp !== copiesRef.current) {
      copiesRef.current = cp;
      setCopies(cp);
    }
  }, []);

  // po změně rozvržení (šířky) překresli žetony na nové trati
  useLayoutEffect(() => {
    apply(pRef.current);
  }, [layout, apply]);

  const runTo = useCallback(
    (from: number, to: number) => {
      animRef.current?.stop();
      const distance = Math.abs(to - from);
      if (reduced || distance < 1e-6) {
        pRef.current = to;
        apply(to);
        if (pRef.current >= STOP_COUNT) {
          pRef.current -= STOP_COUNT;
          lastP.current = pRef.current;
        }
        return;
      }
      pRef.current = from;
      lastP.current = from;
      const duration = Math.min(2.6, 1.25 + 0.42 * (distance - 1));
      animRef.current = animate(from, to, {
        duration,
        ease: [0.62, 0, 0.32, 1],
        onUpdate: (v) => {
          pRef.current = v;
          apply(v);
        },
        onComplete: () => {
          if (pRef.current >= STOP_COUNT - 1e-6) {
            pRef.current -= STOP_COUNT;
            lastP.current = pRef.current;
          }
        },
      });
    },
    [apply, reduced],
  );

  const go = useCallback(
    (next: number, dir: 'fwd' | 'back' | 'auto') => {
      const n = ((next % STOP_COUNT) + STOP_COUNT) % STOP_COUNT;
      const cur = ((pRef.current % STOP_COUNT) + STOP_COUNT) % STOP_COUNT;
      let from = cur;
      let to = n;
      const fwdDist = (n - cur + STOP_COUNT) % STOP_COUNT;
      const backDist = (cur - n + STOP_COUNT) % STOP_COUNT;
      const forward = dir === 'fwd' || (dir === 'auto' && fwdDist <= backDist);
      if (forward && to < from - 1e-6) to += STOP_COUNT;
      if (!forward && to > from + 1e-6) from += STOP_COUNT;
      setStop(n);
      runTo(from, to);
    },
    [runTo],
  );

  useEffect(() => () => animRef.current?.stop(), []);

  // automatické přehrávání: spustí se samo, jen když uživatel nechce omezit pohyb
  useEffect(() => {
    setPlaying(!reduced);
    autoRef.current = !reduced;
  }, [reduced]);

  // samo přehrává, jen když je vidět aspoň půlka mapy: kdo odroloval číst vyprávění nebo text pod
  // obrázkem, tomu se text nemění pod rukama a obsah pod panelem neposkakuje
  const mapBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = mapBoxRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // skrytá karta prohlížeče: nepřehrávat (časovač by jinak přeskakoval zastávky bez animace)
  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const hold = panelHover || panelFocus;
  useEffect(() => {
    if (!playing || !visible || !pageVisible || hold) return;
    const id = window.setTimeout(() => go(stop + 1, 'fwd'), DWELL_MS);
    return () => window.clearTimeout(id);
  }, [playing, visible, pageVisible, hold, stop, go]);

  /**
   * Na telefonu je vyprávění až pod mapou. Po klepnutí ho posuneme do obrazu – jen když není vidět
   * a jen o kousek: začátek nového textu (u štítku jeho poznámka) se objeví u spodního okraje a mapa
   * zůstane co nejvíc nahoře v obraze. Samovolné přehrávání stránkou nehýbe (volá jen go()).
   */
  const revealNarration = (note: boolean) => {
    if (!stackedRef.current) return;
    // počkáme na nový text zastávky (React ho vykreslí ještě před dalším snímkem)
    requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel || !stackedRef.current) return;
      const region = narrationRegion(panel, note);
      // horní okraj: lepivá lišta aplikace (stejná rezerva jako pro posun ke kotvám)
      const minY = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const maxY = window.innerHeight - 16;
      let dy = 0;
      if (region.top < minY) dy = region.top - minY;
      else if (region.bottom > maxY) dy = Math.min(region.bottom - maxY, region.top - minY);
      // posun o pár pixelů by jen cukl stránkou – to, co chybí, je vidět i tak
      if (Math.abs(dy) < 12) return;
      window.scrollTo({ top: window.scrollY + dy, behavior: reduced ? 'auto' : 'smooth' });
    });
  };

  const selectStop = (n: number, tapped = false) => {
    setPlaying(false);
    setHint(false);
    setFocusNote(null);
    go(n, 'auto');
    if (tapped) revealNarration(false);
  };

  const selectMarker = (m: MarkerSpec, tapped = false) => {
    setPlaying(false);
    setHint(false);
    setFocusNote(m.kind);
    if (m.stop !== stop) go(m.stop, 'auto');
    if (tapped) revealNarration(true);
  };

  const step = (d: 1 | -1, tapped = false) => {
    setPlaying(false);
    setHint(false);
    setFocusNote(null);
    go(stop + d, d > 0 ? 'fwd' : 'back');
    if (tapped) revealNarration(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  const momPaints = useMemo(() => pairPaints('mom', seed.momCut), [seed.momCut]);
  const dadPaints = useMemo(() => pairPaints('dad', seed.dadCut), [seed.dadCut]);
  const L = layout;
  const cur = STOPS[stop];
  const activeStations = new Set(Object.entries(STATION_STOP).filter(([, v]) => v === stop).map(([k]) => k));
  const oplDot = L.dots.find((d) => d.station === 'oplozeni')!;
  const instant = reduced;

  return (
    <Figure
      title="Koloběh dědičnosti"
      className={s.heroFigure}
      actions={
        <div className={s.mapActions}>
          {/* detail > 0: klik myší nebo klepnutí (ne Enter/mezerník z klávesnice) */}
          <Button iconOnly icon="prev" size="sm" aria-label="Předchozí zastávka" title="Předchozí zastávka" onClick={(e) => step(-1, e.detail > 0)} />
          <Button reserve={['Pauza', 'Přehrát']}
            variant="primary"
            size="sm"
            icon={playing ? 'pause' : 'play'}
            onClick={() => {
              setFocusNote(null);
              autoRef.current = false;
              setPlaying((v) => !v);
            }}
            aria-label={playing ? 'Pauza animace' : 'Přehrát animaci'}
          >
            {playing ? 'Pauza' : 'Přehrát'}
          </Button>
          <Button iconOnly icon="next" size="sm" aria-label="Další zastávka" title="Další zastávka" onClick={(e) => step(1, e.detail > 0)} />
        </div>
      }
      legend={<MapLegend />}
      flush
    >
      <AutoHeight instant={reduced}>
        <div ref={rootRef} className={s.mapRoot} data-side={side} onKeyDown={onKeyDown}>
          <div ref={mapBoxRef} className={s.mapBox} data-kind={L.kind}>
            <svg
              viewBox={`0 0 ${L.w} ${L.h}`}
              width="100%"
              className={s.mapSvg}
              role="group"
              aria-label="Mapa koloběhu dědičnosti: rodiče, meióza, vajíčko a spermie, oplození, zygota, mitóza, dítě a další generace"
            >
              <defs>
                <filter id="bl-prehled-chip-shadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" floodOpacity="0.28" />
                </filter>
              </defs>

              {/* trať */}
              <g aria-hidden="true">
                <Rail hop={L.forkMom} dashed />
                <Rail hop={L.forkDad} dashed />
                <Rail hop={L.ret} />
                {L.child.map((h, i) => (
                  <Rail key={`c${i}`} hop={h} />
                ))}
                {L.mom.map((h, i) => (
                  <Rail key={`m${i}`} hop={h} />
                ))}
                {L.dad.map((h, i) => (
                  <Rail key={`d${i}`} hop={h} />
                ))}
                {[...L.mom, ...L.dad, ...L.child, L.ret].map((h, i) => (
                  <Chevron key={i} hop={h} />
                ))}
                {L.forkLabel && (
                  <text x={L.forkLabel.x} y={L.forkLabel.y} fontSize={11} textAnchor={L.forkLabel.anchor} className={s.forkLabel}>
                    dítě bude mámou, nebo tátou
                  </text>
                )}
              </g>

              {/* stanice */}
              <g aria-hidden="true">
                <rect x={L.pill.x} y={L.pill.y} width={L.pill.w} height={L.pill.h} rx={Math.min(L.pill.w, L.pill.h) / 2} className={s.pill} data-active={stop === 1} />
                {L.dots.map((d) => (
                  <circle key={d.station} cx={d.x} cy={d.y} r={L.kind === 'wide' ? 7 : 6} className={s.dot} data-active={activeStations.has(d.station)} />
                ))}
              </g>

              {/* pulz při oplození */}
              {pulse > 0 && !reduced && (
                <motion.circle
                  key={pulse}
                  cx={oplDot.x}
                  cy={oplDot.y}
                  initial={{ r: 8, opacity: 0.7 }}
                  animate={{ r: 34, opacity: 0 }}
                  transition={{ duration: 1.1, ease: 'easeOut' }}
                  className={s.pulse}
                  aria-hidden="true"
                />
              )}

              {/* spojnice karet a štítků se stanicemi (mimo klikací plochy) */}
              <g aria-hidden="true">
                {L.cards.map(
                  (c) =>
                    c.tick && (
                      <line
                        key={c.station}
                        x1={c.tick[0][0]}
                        y1={c.tick[0][1]}
                        x2={c.tick[1][0]}
                        y2={c.tick[1][1]}
                        className={s.cardTick}
                        data-active={activeStations.has(c.station)}
                      />
                    ),
                )}
                {L.markers.map((m) => m.lead && <line key={m.id} x1={m.lead[0][0]} y1={m.lead[0][1]} x2={m.lead[1][0]} y2={m.lead[1][1]} className={s.markerLead} />)}
              </g>

              {/* karty stanic */}
              {L.cards.map((c) => (
                <StationCard key={c.station} card={c} layout={L} active={activeStations.has(c.station)} onSelect={selectStop} />
              ))}
              {L.markers.map((m) => (
                <Marker key={m.id} m={m} font={L.font.marker} active={stop === m.stop && (focusNote === null || focusNote === m.kind)} onSelect={selectMarker} />
              ))}

              {/* velké počitadlo uprostřed smyčky */}
              {L.count && (
                <g aria-hidden="true">
                  <text x={L.count.x} y={L.count.y - 48} fontSize={11} textAnchor="middle" className={s.countLabel}>
                    CHROMOZOMŮ V JEDNÉ BUŇCE
                  </text>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.g
                      key={stop}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: reduced ? 0 : 0.28 }}
                    >
                      <text x={L.count.x} y={L.count.y + 14} fontSize={66} textAnchor="middle" fontWeight={760} className={s.countBig}>
                        <CountParts parts={cur.count} />
                      </text>
                      <text x={L.count.x} y={L.count.y + 42} fontSize={13} textAnchor="middle" className={s.countNote}>
                        {cur.countNote}
                      </text>
                    </motion.g>
                  </AnimatePresence>
                </g>
              )}

              {/* žetony: pár chromozomů máminy a tátovy strany, pak dítěte */}
              <g aria-hidden="true" filter="url(#bl-prehled-chip-shadow)">
                <g ref={childRef}>
                  <ChildChip mom={momPaints[seed.momPick]} dad={dadPaints[seed.dadPick]} copies={copies} w={L.chip.w} h={L.chip.h} instant={instant} />
                </g>
                <g ref={momRef}>
                  <ParentChip paints={momPaints} phase={momPhase} pick={seed.momPick} w={L.chip.w} h={L.chip.h} instant={instant} />
                </g>
                <g ref={dadRef}>
                  <ParentChip paints={dadPaints} phase={momPhase} pick={seed.dadPick} w={L.chip.w} h={L.chip.h} instant={instant} />
                </g>
              </g>
            </svg>
          </div>

          <StopPanel
            panelRef={panelRef}
            stop={stop}
            playing={playing}
            showCount={!L.count}
            focusNote={focusNote}
            hint={hint}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setPanelHover(true);
            }}
            onPointerLeave={() => setPanelHover(false)}
            onPointerDown={() => {
              // čtenář sahá na text (dotykem posouvá, klepe na pojem…): samovolné přehrávání skončí
              if (autoRef.current) {
                autoRef.current = false;
                setPlaying(false);
              }
            }}
            onFocus={() => setPanelFocus(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPanelFocus(false);
            }}
          />
        </div>
      </AutoHeight>
    </Figure>
  );
}

/**
 * Panel s vyprávěním mění výšku podle zastávky (některé mají poznámky navíc). Výšku celé mapy
 * s panelem proto animujeme: obsah pod obrázkem se posune plynule, ne skokem. Při změně šířky
 * (otočení telefonu, změna okna) se výška přizpůsobí hned.
 */
function AutoHeight({ instant, children }: { instant: boolean; children: ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ h: number | 'auto'; jump: boolean }>({ h: 'auto', jump: true });
  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let width = -1;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      setBox({ h: el.offsetHeight, jump: w !== width });
      width = w;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div
      className={s.autoHeight}
      initial={false}
      animate={{ height: box.h }}
      transition={instant || box.jump ? { duration: 0 } : { duration: 0.4, ease: [0.3, 0, 0.2, 1] }}
    >
      <div ref={innerRef}>{children}</div>
    </motion.div>
  );
}

/**
 * Část vyprávění, která má být po klepnutí vidět (souřadnice okna): od začátku panelu přes nadpis
 * po první tři řádky textu, u štítku rozmanitosti či mutací jeho zvýrazněná poznámka.
 */
function narrationRegion(panel: HTMLElement, note: boolean): { top: number; bottom: number } {
  const focused = note ? panel.querySelector<HTMLElement>('[data-focus="true"]') : null;
  if (focused) {
    const r = focused.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  }
  const p = panel.getBoundingClientRect();
  const text = panel.querySelector<HTMLElement>('[data-reveal="text"]');
  if (!text) return { top: p.top, bottom: p.bottom };
  const t = text.getBoundingClientRect();
  const line = parseFloat(getComputedStyle(text).lineHeight) || 28;
  return { top: p.top, bottom: Math.min(t.bottom, t.top + 3 * line) };
}

interface StopPanelProps {
  panelRef: Ref<HTMLDivElement>;
  stop: number;
  playing: boolean;
  showCount: boolean;
  focusNote: 'variace' | 'mutace' | null;
  hint: boolean;
  onPointerEnter: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onFocus: () => void;
  onBlur: (e: FocusEvent<HTMLDivElement>) => void;
}

function StopPanel({ panelRef, stop, playing, showCount, focusNote, hint, onPointerEnter, onPointerLeave, onPointerDown, onFocus, onBlur }: StopPanelProps) {
  const st = STOPS[stop];
  return (
    <div
      ref={panelRef}
      className={s.panel}
      aria-live={playing ? 'off' : 'polite'}
      data-notes={st.notes.length > 0}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onPointerDown={onPointerDown}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {showCount && (
        <div className={s.panelCount}>
          <span className={s.panelCountLabel}>chromozomů v buňce</span>
          <span className={s.panelCountBig}>
            {st.count.map((p, i) => (
              <span key={i} className={p === '→' || p === '+' ? s.countOpHtml : undefined}>
                {p}
              </span>
            ))}
          </span>
          <span className={s.panelCountNote}>{st.countNote}</span>
        </div>
      )}
      <div className={s.panelMain}>
        <p className={s.panelKicker}>
          Zastávka {stop + 1} / {STOP_COUNT}
        </p>
        <p className={s.panelTitle}>{st.title}</p>
        <p className={s.panelText} data-reveal="text">
          {st.text}
        </p>
        <p className={s.panelLinks}>
          <span>Víc v kapitole:</span>
          {st.links.map((id) => (
            <ChapterLink key={id} to={id} />
          ))}
        </p>
        {hint && <p className={s.panelHint}>Klikni na kteroukoli zastávku nebo štítek na mapě.</p>}
      </div>
      {st.notes.length > 0 && (
        <div className={s.panelNotes}>
          {st.notes.map((n, i) => (
            <div key={i} className={s.note} data-kind={n.kind} data-focus={focusNote === n.kind}>
              <span className={s.noteLabel}>
                <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true">
                  <MarkerGlyph kind={n.kind} />
                </svg>
                {n.title}
              </span>
              <p className={s.noteText}>
                {n.text} <ChapterLink to={n.link} />
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MapLegend() {
  return (
    <div className={s.legendWrap}>
      <ul className={s.legend} aria-label="Legenda mapy">
        <li>
          <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
            <path d="M 1 6 H 25" className={s.railOuter} />
            <path d="M 1 6 H 25" className={s.railInner} />
          </svg>
          dvě sady chromozomů (46)
        </li>
        <li>
          <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true">
            <path d="M 1 6 H 25" className={s.railSingle} />
          </svg>
          jedna sada (23)
        </li>
        <li>
          <span className={s.sw2} aria-hidden="true">
            <i style={{ background: C.mgm }} />
            <i style={{ background: C.mgf }} />
          </span>
          babička a děda z máminy strany
        </li>
        <li>
          <span className={s.sw2} aria-hidden="true">
            <i style={{ background: C.pgm }} />
            <i style={{ background: C.pgf }} />
          </span>
          babička a děda z tátovy strany
        </li>
        <li>
          <span className={s.legendMarker} data-kind="variace" aria-hidden="true">
            <svg width="12" height="12" viewBox="-7 -7 14 14">
              <MarkerGlyph kind="variace" />
            </svg>
          </span>
          vzniká rozmanitost
        </li>
        <li>
          <span className={s.legendMarker} data-kind="mutace" aria-hidden="true">
            <svg width="12" height="12" viewBox="-7 -7 14 14">
              <MarkerGlyph kind="mutace" />
            </svg>
          </span>
          můžou vzniknout mutace
        </li>
      </ul>
    </div>
  );
}
