import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, ChapterLink, ChromosomeGlyph, Figure, Legend, Segmented } from '@/components';
import { FACTS } from '@/content/facts';
import { CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { solid } from '@/lib/genetics/meiosis';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, plural } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import s from './gamety.module.css';

type Kind = 'sperm' | 'egg';

interface Chrom {
  id: string;
  lengthMb: number;
  centromere: number;
  origin: string;
}

/** 23 párů buňky, ze které gameta vzniká. Barvy = od koho chromozom rodič zdědil (prarodiče dítěte). */
function pairsFor(kind: Kind): [Chrom, Chrom][] {
  const [a, b] = kind === 'sperm' ? ['pgm', 'pgf'] : ['mgm', 'mgf'];
  const auto = CHROMOSOMES.filter((c) => c.kind === 'autozom').map(
    (c) =>
      [
        { id: c.id, lengthMb: c.lengthMb, centromere: c.centromere, origin: a },
        { id: c.id, lengthMb: c.lengthMb, centromere: c.centromere, origin: b },
      ] as [Chrom, Chrom],
  );
  const x = chromosome('X');
  const y = chromosome('Y');
  const sex: [Chrom, Chrom] =
    kind === 'sperm'
      ? [
          { id: 'X', lengthMb: x.lengthMb, centromere: x.centromere, origin: a },
          { id: 'Y', lengthMb: y.lengthMb, centromere: y.centromere, origin: b },
        ]
      : [
          { id: 'X', lengthMb: x.lengthMb, centromere: x.centromere, origin: a },
          { id: 'X', lengthMb: x.lengthMb, centromere: x.centromere, origin: b },
        ];
  return [...auto, sex];
}

function picksFor(seed: number): (0 | 1)[] {
  const rng = createRng(seed);
  return Array.from({ length: 23 }, () => (rng.chance(0.5) ? 0 : 1));
}

interface Geo {
  W: number;
  H: number;
  wide: boolean;
  L: number;
  parent: { cx: number; cy: number; rx: number; ry: number };
  gamete: { cx: number; cy: number; rx: number; ry: number };
  parentSlot: (pair: number, which: 0 | 1) => { x: number; y: number };
  gameteSlot: (pair: number) => { x: number; y: number };
  arrow: { x1: number; y1: number; x2: number; y2: number };
  /** ocásek spermie: začátek (spodek hlavičky) a délka */
  tail: { x: number; y: number; len: number };
}

/** nejdelší chromozom v každé řadě gamety (6 + 6 + 6 + 5) – podle něj se řady rozestoupí */
const GAMETE_ROWS = [0, 1, 2, 3].map((row) => {
  const ids = row < 3 ? Array.from({ length: 6 }, (_, k) => row * 6 + k) : [18, 19, 20, 21, 22];
  return Math.max(...ids.map((i) => (i < 22 ? CHROMOSOMES[i].lengthMb : chromosome('X').lengthMb)));
});

function gameteRows(L: number, gap: number): number[] {
  const hs = GAMETE_ROWS.map((mb) => (L * mb) / 249 + gap);
  const total = hs.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let y = -total / 2;
  for (const h of hs) {
    out.push(y);
    y += h;
  }
  return out;
}

function layout(W: number, kind: Kind): Geo {
  const wide = W >= 620;
  const sperm = kind === 'sperm';
  if (wide) {
    const H = 330;
    const L = Math.min(46, W * 0.045);
    const parent = { cx: W * 0.3, cy: H / 2, rx: W * 0.28, ry: 136 };
    const grx = Math.min(W * 0.14, 138);
    const gamete = sperm ? { cx: W * 0.8, cy: 146, rx: grx, ry: 118 } : { cx: W * 0.8, cy: H / 2, rx: grx, ry: 132 };
    const cols = 8;
    const cellW = (parent.rx * 2 * 0.8) / cols;
    const rowH = L + 22;
    const top = parent.cy - (rowH * 3) / 2 + 6;
    const gCols = 6;
    const gCellW = (gamete.rx * 2 * 0.72) / gCols;
    const rows = gameteRows(L * 0.92, 11);
    const gTop = gamete.cy + (sperm ? 0 : -6);
    return {
      W,
      H,
      wide,
      L,
      parent,
      gamete,
      parentSlot: (i, w) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const n = row === 2 ? 7 : cols;
        const x0 = parent.cx - (cellW * n) / 2 + cellW / 2;
        return { x: x0 + col * cellW + (w === 0 ? -1 : 1) * Math.max(5, L * 0.13), y: top + row * rowH };
      },
      gameteSlot: (i) => {
        const row = i < 18 ? Math.floor(i / gCols) : 3;
        const col = i < 18 ? i % gCols : i - 18;
        const n = row === 3 ? 5 : gCols;
        const x0 = gamete.cx - (gCellW * n) / 2 + gCellW / 2;
        return { x: x0 + col * gCellW, y: gTop + rows[row] };
      },
      arrow: { x1: parent.cx + parent.rx + 10, y1: H / 2, x2: gamete.cx - gamete.rx - 18, y2: H / 2 },
      tail: { x: gamete.cx, y: gamete.cy + gamete.ry, len: H - (gamete.cy + gamete.ry) - 2 },
    };
  }
  const L = Math.min(32, W * 0.088);
  const parent = { cx: W / 2, cy: 132, rx: W * 0.48, ry: 124 };
  const gTopY = parent.cy + parent.ry + 54;
  const gamete = { cx: W / 2, cy: gTopY + 104, rx: Math.min(W * 0.37, 150), ry: 104 };
  const tailLen = sperm ? 46 : 0;
  const H = gamete.cy + gamete.ry + 8 + tailLen;
  const cols = 6;
  const cellW = (parent.rx * 2 * 0.8) / cols;
  const rowH = L + 13;
  const top = parent.cy - (rowH * 4) / 2 + 5;
  const gCols = 6;
  const gCellW = (gamete.rx * 2 * 0.76) / gCols;
  const rows = gameteRows(L * 0.9, 9);
  const gTop = gamete.cy - 4;
  return {
    W,
    H,
    wide,
    L,
    parent,
    gamete,
    parentSlot: (i, w) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const n = row === 3 ? 5 : cols;
      const x0 = parent.cx - (cellW * n) / 2 + cellW / 2;
      return { x: x0 + col * cellW + (w === 0 ? -1 : 1) * Math.max(4, L * 0.13), y: top + row * rowH };
    },
    gameteSlot: (i) => {
      const row = i < 18 ? Math.floor(i / gCols) : 3;
      const col = i < 18 ? i % gCols : i - 18;
      const n = row === 3 ? 5 : gCols;
      const x0 = gamete.cx - (gCellW * n) / 2 + gCellW / 2;
      return { x: x0 + col * gCellW, y: gTop + rows[row] };
    },
    arrow: { x1: W / 2, y1: parent.cy + parent.ry + 8, x2: W / 2, y2: gamete.cy - gamete.ry - 18 },
    tail: { x: gamete.cx, y: gamete.cy + gamete.ry, len: tailLen },
  };
}

export function ChromosomeSort() {
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [kind, setKind] = useState<Kind>('sperm');
  const [seed, setSeed] = useState(23);
  const [phase, setPhase] = useState<'parent' | 'gamete'>('gamete');
  const [instant, setInstant] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pairs = useMemo(() => pairsFor(kind), [kind]);
  const picks = useMemo(() => picksFor(seed), [seed]);
  const g = layout(Math.max(300, size.width || 720), kind);

  const make = () => {
    window.clearTimeout(timer.current);
    setInstant(false);
    if (reduced) {
      setSeed(randomSeed());
      setPhase('gamete');
      return;
    }
    setPhase('parent');
    timer.current = window.setTimeout(() => {
      setSeed(randomSeed());
      setPhase('gamete');
    }, 650);
  };

  const switchKind = (k: Kind) => {
    window.clearTimeout(timer.current);
    setKind(k);
    // nová gameta = nový los, ať vajíčko neopakuje přesně rozdělení předchozí spermie
    setSeed(randomSeed());
    setInstant(true);
    setPhase('parent');
    timer.current = window.setTimeout(() => {
      setInstant(false);
      setPhase('gamete');
    }, 60);
  };

  const fromA = picks.filter((p) => p === 0).length;
  const sexChosen = pairs[22][picks[22]];
  const sexText = sexChosen.id;
  const who = kind === 'sperm' ? { a: 'od své mámy', b: 'od svého táty', parent: 'Otec' } : { a: 'od své mámy', b: 'od svého táty', parent: 'Matka' };

  const W = g.W;
  const gam = g.gamete;

  return (
    <Figure
      title="Do gamety jde jeden chromozom z každého páru"
      actions={
        <Segmented
          label="Gameta"
          hideLabel
          value={kind}
          onChange={switchKind}
          options={[
            { value: 'sperm', label: 'Spermie' },
            { value: 'egg', label: 'Vajíčko' },
          ]}
        />
      }
      legend={
        <Legend
          items={
            kind === 'sperm'
              ? [
                  { label: 'chromozom, který otec zdědil od své mámy', color: 'var(--origin-pgm)' },
                  { label: 'chromozom, který otec zdědil od svého táty', color: 'var(--origin-dad)' },
                ]
              : [
                  { label: 'chromozom, který matka zdědila od své mámy', color: 'var(--origin-mom)' },
                  { label: 'chromozom, který matka zdědila od svého táty', color: 'var(--origin-mgf)' },
                ]
          }
        />
      }
      caption={
        <>
          Chromozomy jsou v poměru skutečných délek. Kreslíme jen výsledek meiózy; jak se chromozomy kopírují a ve dvou děleních rozcházejí,
          ukazuje kapitola <ChapterLink to="meioza" />.
        </>
      }
    >
      <div ref={ref} className={s.sortWrap}>
        <svg width={W} height={g.H} viewBox={`0 0 ${W} ${g.H}`} className={s.sortSvg} role="img" aria-label={`Buňka se 46 chromozomy a ${kind === 'sperm' ? 'spermie' : 'vajíčko'} s 23 chromozomy`}>
          <defs>
            <marker id="gam-sort-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className={s.arrowHead} />
            </marker>
          </defs>
          {/* buňka rodiče */}
          <ellipse cx={g.parent.cx} cy={g.parent.cy} rx={g.parent.rx} ry={g.parent.ry} className={s.sortCell} />
          <text x={g.parent.cx} y={g.parent.cy - g.parent.ry + 18} textAnchor="middle" className={s.sortCellLabel}>
            {kind === 'sperm' ? 'buňka ve varleti' : 'buňka ve vaječníku'} · 46 chromozomů
          </text>
          {/* šipka */}
          <line {...g.arrow} className={s.sortArrow} markerEnd="url(#gam-sort-arrow)" />
          <text
            x={g.wide ? (g.arrow.x1 + g.arrow.x2) / 2 : g.arrow.x1 + 12}
            y={g.wide ? g.arrow.y1 - 10 : (g.arrow.y1 + g.arrow.y2) / 2 + 4}
            textAnchor={g.wide ? 'middle' : 'start'}
            className={s.sortArrowLabel}
          >
            meióza
          </text>
          {/* gameta */}
          {kind === 'sperm' ? (
            <g>
              {g.tail.len > 0 && (
                <path
                  d={`M ${g.tail.x} ${g.tail.y - 2} c -6 ${g.tail.len * 0.3}, 6 ${g.tail.len * 0.55}, 0 ${g.tail.len * 0.75} s -4 ${g.tail.len * 0.2}, -2 ${g.tail.len * 0.25}`}
                  className={s.sortTail}
                />
              )}
              <rect x={g.tail.x - 5} y={g.tail.y - 3} width={10} height={Math.min(16, g.tail.len * 0.35)} rx={4} className={s.sortMid} />
              <ellipse cx={gam.cx} cy={gam.cy} rx={gam.rx} ry={gam.ry} className={s.sortSperm} />
              <path
                d={`M ${gam.cx - gam.rx * 0.8} ${gam.cy - gam.ry * 0.6} A ${gam.rx} ${gam.ry} 0 0 1 ${gam.cx + gam.rx * 0.8} ${gam.cy - gam.ry * 0.6}`}
                className={s.sortAcro}
              />
            </g>
          ) : (
            <g>
              <ellipse cx={gam.cx} cy={gam.cy} rx={gam.rx + 9} ry={gam.ry + 9} className={s.sortZona} />
              <ellipse cx={gam.cx} cy={gam.cy} rx={gam.rx} ry={gam.ry} className={s.sortEgg} />
            </g>
          )}
          <text x={gam.cx} y={gam.cy + gam.ry - (kind === 'sperm' ? 20 : 12)} textAnchor="middle" className={s.sortCellLabel}>
            {kind === 'sperm' ? 'hlavička spermie' : 'vajíčko'} · 23
          </text>

          {pairs.map((pair, i) =>
            pair.map((c, w) => {
              const home = g.parentSlot(i, w as 0 | 1);
              const chosen = picks[i] === w;
              const there = phase === 'gamete' && chosen ? g.gameteSlot(i) : home;
              const len = Math.max(7, (g.L * c.lengthMb) / 249);
              const width = Math.max(4.6, g.L * 0.18);
              const dim = phase === 'gamete' && !chosen;
              return (
                <motion.g
                  key={`${kind}-${i}-${w}`}
                  initial={false}
                  animate={{ x: there.x, y: there.y, opacity: dim ? 0.22 : 1 }}
                  transition={
                    instant || reduced
                      ? { duration: 0 }
                      : phase === 'gamete'
                        ? { duration: 0.7, delay: 0.05 + i * 0.045, ease: [0.3, 0.7, 0.2, 1] }
                        : { duration: 0.45, ease: [0.4, 0, 0.2, 1] }
                  }
                >
                  <ChromosomeGlyph chromatids={[solid(c.origin)]} centromere={c.centromere} length={len} width={width} x={0} y={0} anchor="top" />
                  {(c.id === 'X' || c.id === 'Y') && (
                    <text x={0} y={len + 11} textAnchor="middle" className={s.sexLabel}>
                      {c.id}
                    </text>
                  )}
                </motion.g>
              );
            }),
          )}
        </svg>
      </div>
      {/* tlačítko hned pod scénou: na telefonu je vidět, jak se chromozomy přesouvají */}
      <div className={s.sortControls}>
        <Button variant="primary" icon="shuffle" onClick={make}>
          {kind === 'sperm' ? 'Vytvoř novou spermii' : 'Vytvoř nové vajíčko'}
        </Button>
        <p className={s.sortStatus} aria-live="polite">
          {phase === 'gamete' ? (
            <>
              {kind === 'sperm' ? 'Tahle spermie dostala' : 'Tohle vajíčko dostalo'}{' '}
              <strong>
                {formatInt(fromA)}
                {'\u00a0'}
                {plural(fromA, 'chromozom', 'chromozomy', 'chromozomů')}
              </strong>
              , které {who.parent.toLowerCase()} zdědil{kind === 'egg' ? 'a' : ''} {who.a}, a{' '}
              <strong>{formatInt(23 - fromA)}</strong> {who.b}. Pohlavní chromozom: <strong>{sexText}</strong>.
            </>
          ) : (
            <>Meióza vybírá z každého páru…</>
          )}
        </p>
      </div>
      <div className={s.sortStats}>
        <div>
          <span className={s.bigNum}>46 → 23</span>
          <span className={s.statLabel}>z každého páru jeden</span>
        </div>
        <div>
          <span className={s.bigNum}>{kind === 'sperm' ? '22 + X/Y' : '22 + X'}</span>
          <span className={s.statLabel}>{kind === 'sperm' ? 'polovina spermií nese X, polovina Y' : 'vajíčko nese vždycky X'}</span>
        </div>
        <div>
          <span className={s.bigNum}>{formatInt(FACTS.assortmentCombinations.value)}</span>
          <span className={s.statLabel}>možných kombinací (2²³), ještě bez crossing-overu</span>
        </div>
      </div>
    </Figure>
  );
}
