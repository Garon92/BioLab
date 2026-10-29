/**
 * Stavební kousky pro scény „buněčné továrny“: putující bílkoviny (částice), membrána,
 * barvy podle původu kopie genu.
 */
import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';
import type { Origin } from './scenarios';

export const OFILL: Readonly<Record<Origin, string>> = { mom: 'var(--origin-mom)', dad: 'var(--origin-dad)' };
export const OINK: Readonly<Record<Origin, string>> = { mom: 'var(--origin-mom-ink)', dad: 'var(--origin-dad-ink)' };

export interface Pt {
  x: number;
  y: number;
}

export interface SceneProps {
  w: number;
  h: number;
  mom: string;
  dad: string;
  reduced: boolean;
}

/** Bod na kvadratické Bézierově křivce. */
export function qbez(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

/** Výchozí body výroby bílkovin: pod kartou kopie od matky (vlevo) a od otce (vpravo). */
export function emitter(w: number, o: Origin): Pt {
  return { x: o === 'mom' ? w * 0.25 : w * 0.75, y: 4 };
}

/** Deterministická pseudonáhoda pro rozmístění (stejné při každém vykreslení). */
export function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

interface Track {
  x: number[];
  y: number[];
  opacity: number[];
  scale: number[];
  rotate: number[];
  times: number[];
}

/** Posune smyčku animace o fázi 0…1, aby částice byly rozprostřené hned od prvního snímku. */
function rotateTrack(t: Track, phase: number): Track {
  const p = phase - Math.floor(phase);
  if (p <= 0) return t;
  let k = t.times.findIndex((v) => v >= p);
  if (k <= 0) k = 1;
  // konec smyčky (neviditelný) → skok na začátek (neviditelný) → pokračování
  const pick = (arr: number[]) => [...arr.slice(k), arr[0], ...arr.slice(1, k + 1)];
  const times = [
    ...t.times.slice(k).map((v) => v - p),
    1 - p + 1e-3,
    ...t.times.slice(1, k + 1).map((v) => v + 1 - p),
  ].map((v) => Math.min(1, Math.max(0, v)));
  const last = times.length - 1;
  times[0] = 0;
  times[last] = 1;
  for (let i = 1; i < last; i++) times[i] = Math.max(times[i], times[i - 1] + 1e-4);
  for (let i = last - 1; i > 0; i--) times[i] = Math.min(times[i], times[i + 1] - 1e-4);
  return { x: pick(t.x), y: pick(t.y), opacity: pick(t.opacity), scale: pick(t.scale), rotate: pick(t.rotate), times };
}

export interface ParticleProps {
  from: Pt;
  to: Pt;
  ctrl?: Pt;
  duration?: number;
  /** 0…1 – kde ve smyčce částice začíná */
  phase?: number;
  /** arrive = dorazí a splyne s cílem; degrade = cestou se zmačká a zmizí */
  fate?: 'arrive' | 'degrade';
  /** u degrade: kde na dráze se bílkovina rozpadne (0…1) */
  stopAt?: number;
  reduced: boolean;
  children: ReactNode;
}

/** Bílkovina putující po křivce ve smyčce. Při omezeném pohybu stojí v klidu na dráze. */
export function Particle({ from, to, ctrl, duration = 2.8, phase = 0, fate = 'arrive', stopAt = 0.55, reduced, children }: ParticleProps) {
  const c = ctrl ?? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const end = fate === 'degrade' ? stopAt : 1;
  if (reduced) {
    const p = qbez(from, c, to, end * (0.35 + 0.5 * phase));
    return (
      <g transform={`translate(${p.x} ${p.y})`} opacity={fate === 'degrade' ? 0.55 : 0.9}>
        {children}
      </g>
    );
  }
  const N = 10;
  const pts = Array.from({ length: N + 1 }, (_, i) => qbez(from, c, to, (i / N) * end));
  let track: Track;
  if (fate === 'arrive') {
    track = {
      x: pts.map((p) => p.x),
      y: pts.map((p) => p.y),
      opacity: pts.map((_, i) => (i === 0 || i === N ? 0 : 1)),
      scale: pts.map((_, i) => (i === N ? 0.7 : 1)),
      rotate: pts.map(() => 0),
      times: pts.map((_, i) => i / N),
    };
  } else {
    const last = pts[N];
    const moveShare = 0.72;
    track = {
      x: [...pts.map((p) => p.x), last.x, last.x],
      y: [...pts.map((p) => p.y), last.y + 2, last.y + 6],
      opacity: [...pts.map((_, i) => (i === 0 ? 0 : 1)), 0.75, 0],
      scale: [...pts.map(() => 1), 0.75, 0.35],
      rotate: [...pts.map(() => 0), 40, 110],
      times: [...pts.map((_, i) => (i / N) * moveShare), 0.86, 1],
    };
  }
  const t = rotateTrack(track, phase);
  return (
    <motion.g
      initial={{ x: t.x[0], y: t.y[0], opacity: t.opacity[0], scale: t.scale[0], rotate: t.rotate[0] }}
      animate={{ x: t.x, y: t.y, opacity: t.opacity, scale: t.scale, rotate: t.rotate }}
      transition={{ duration, times: t.times, ease: 'linear', repeat: Infinity }}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      {children}
    </motion.g>
  );
}

/** Lipidová dvojvrstva (membrána) přes celou šířku scény. */
export function Bilayer({ w, y, label, labelSide = 'right' }: { w: number; y: number; label?: string; labelSide?: 'left' | 'right' }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const pitch = 8;
  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={`bil-${id}`} width={pitch} height={30} patternUnits="userSpaceOnUse" x={0} y={y - 15}>
          <circle cx={pitch / 2} cy={4} r={3.2} style={{ fill: 'var(--line-strong)' }} />
          <circle cx={pitch / 2} cy={26} r={3.2} style={{ fill: 'var(--line-strong)' }} />
          <path d={`M${pitch / 2 - 1.2} 7v6M${pitch / 2 + 1.2} 7v6M${pitch / 2 - 1.2} 17v6M${pitch / 2 + 1.2} 17v6`} strokeWidth={0.9} style={{ stroke: 'var(--line-strong)' }} />
        </pattern>
      </defs>
      <rect x={0} y={y - 15} width={w} height={30} fill={`url(#bil-${id})`} />
      {label && (
        <text
          x={labelSide === 'right' ? w - 4 : 4}
          y={y - 20}
          textAnchor={labelSide === 'right' ? 'end' : 'start'}
          fontSize={11}
          style={{ fill: 'var(--ink-3)', fontWeight: 600 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** Malý štítek oblasti scény (např. „uvnitř buňky“). */
export function ZoneLabel({ x, y, children, anchor = 'start' }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} fontSize={10.5} textAnchor={anchor} letterSpacing="0.06em" style={{ fill: 'var(--ink-3)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
      {children}
    </text>
  );
}

/** Popisek s jemným podkladem, aby byl čitelný i přes kresbu. */
export function Tag({ x, y, children, anchor = 'middle', tone = 'ink' }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end'; tone?: 'ink' | 'muted' }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={11}
      textAnchor={anchor}
      paintOrder="stroke"
      strokeWidth={4}
      strokeLinejoin="round"
      style={{ fill: tone === 'ink' ? 'var(--ink-2)' : 'var(--ink-3)', stroke: 'var(--surface)', fontWeight: 600 }}
    >
      {children}
    </text>
  );
}

/** Čárkovaná stopa výroby od kopie genu dolů do scény. */
export function SourceGuide({ from, to }: { from: Pt; to: Pt }) {
  return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth={1.2} strokeDasharray="2 5" strokeLinecap="round" style={{ stroke: 'var(--line-strong)' }} />;
}
