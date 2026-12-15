import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, ChapterLink, Figure, Legend, Pill, Segmented, Slider } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { translate } from '@/lib/genetics/dna';
import { HBB_CDS, HBB_PRESETS } from '@/lib/genetics/genes';
import { formatNumber, formatPercent } from '@/lib/format';
import { AaChip } from './aa';
import { rbcPath } from './rbc';
import { blobPath } from './shapes';
import s from './bilkoviny.module.css';

// ───────────────────────── Hemoglobin a kyslík ─────────────────────────

/** Hillova rovnice pro lidský hemoglobin: n ≈ 2,7, P50 ≈ 3,5 kPa (≈ 26–27 mmHg). */
const HILL_N = 2.7;
const P50_KPA = 3.5;
const saturation = (p: number) => {
  const a = Math.pow(Math.max(0, p), HILL_N);
  return a / (Math.pow(P50_KPA, HILL_N) + a);
};

const PLACES = [
  { id: 'plice', label: 'Plíce', p: 13.3 },
  { id: 'tkane', label: 'Tkáně v klidu', p: 5.3 },
  { id: 'sval', label: 'Sval při námaze', p: 2.7 },
] as const;

const SUBUNITS = [
  { kind: 'α', dx: -50, dy: -42, seed: 0.4, heme: [-66, -50] },
  { kind: 'β', dx: 50, dy: -42, seed: 2.1, heme: [66, -50] },
  { kind: 'β', dx: -50, dy: 42, seed: 3.7, heme: [-66, 50] },
  { kind: 'α', dx: 50, dy: 42, seed: 5.2, heme: [66, 50] },
] as const;
/** v jakém pořadí se kyslík váže (jen pro obrázek) */
const BIND_ORDER = [1, 0, 3, 2];

const STORIES = {
  plice: 'V plicích je kyslíku hodně. Hemoglobin se nasytí skoro úplně – všechna čtyři místa obsadí O₂.',
  tkane: 'V tkáních je kyslíku méně. Hemoglobin část kyslíku pustí a buňky si ho vezmou.',
  sval: 'Ve svalu při námaze kyslík rychle ubývá. Hemoglobin pustí většinu toho, co nese – právě tam, kde je potřeba nejvíc.',
} as const;

export function HemoglobinO2() {
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 600;
  const [p, setP] = useState(13.3);
  const S = saturation(p);
  const bound = Math.round(S * 4);

  const W = narrow ? 340 : 660;
  const H = narrow ? 470 : 280;
  const mol = narrow ? { x: 170, y: 118 } : { x: 160, y: 140 };
  const chart = narrow ? { x0: 48, x1: 322, y0: 432, y1: 262 } : { x0: 360, x1: 640, y0: 236, y1: 38 };
  const PMAX = 14;
  const cx = (v: number) => chart.x0 + (v / PMAX) * (chart.x1 - chart.x0);
  const cy = (sat: number) => chart.y0 - sat * (chart.y0 - chart.y1);
  const curve = useMemo(() => {
    let d = '';
    for (let v = 0; v <= PMAX + 1e-9; v += 0.1) d += `${v === 0 ? 'M' : 'L'}${cx(v).toFixed(1)} ${cy(saturation(v)).toFixed(1)} `;
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow]);

  const place = p >= 10 ? 'plice' : p >= 4 ? 'tkane' : 'sval';
  const story = STORIES[place];

  const tr = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 22 };

  return (
    <Figure
      title="Hemoglobin: čtyři řetězce, čtyři molekuly kyslíku"
      controls={
        <>
          <Slider
            id="hb-po2"
            label="Kyslík v okolí (parciální tlak)"
            min={0.5}
            max={14}
            step={0.1}
            value={p}
            onChange={setP}
            format={(v) => `${formatNumber(v, 1)}\u00a0kPa`}
          />
          <div className="bl-row">
            {PLACES.map((pl) => (
              <Button key={pl.id} size="sm" pressed={place === pl.id} onClick={() => setP(pl.p)}>
                {pl.label}
              </Button>
            ))}
          </div>
        </>
      }
      legend={
        <Legend
          items={[
            { label: 'α-globin (geny HBA1/HBA2, chromozom 16)', color: 'var(--surface-3)', outline: 'var(--ink-3)' },
            { label: 'β-globin (gen HBB, chromozom 11)', color: 'var(--accent-soft)', outline: 'var(--accent)' },
            { label: 'hem s železem', color: 'var(--ink-2)' },
            { label: 'O₂', color: 'var(--accent)', shape: 'circle' },
          ]}
        />
      }
      caption="Křivka podle Hillovy rovnice (n ≈ 2,7, polovina nasycení při ≈ 3,5 kPa) – zjednodušený model. 13,3 kPa odpovídá 100 mmHg."
    >
      <div className="bl-stack">
        <div ref={wrapRef}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={narrow ? `${s.clipSvg} ${s.hbNarrow}` : s.clipSvg} role="img" aria-label={`Hemoglobin při ${formatNumber(p, 1)} kPa kyslíku je nasycen z ${formatPercent(S)}.`}>
            {/* molekula */}
            <g transform={`translate(${mol.x} ${mol.y})`}>
              {SUBUNITS.map((u, i) => (
                <g key={i}>
                  <path d={blobPath(u.dx, u.dy, 50, 42, u.seed, 0.06)} className={u.kind === 'β' ? s.subBeta : s.subAlpha} />
                  <text x={u.dx * 0.55} y={u.dy * 0.55 + 6} textAnchor="middle" className={s.subLabelBig}>
                    {u.kind}
                  </text>
                  <rect x={u.heme[0] - 10} y={u.heme[1] - 4} width={20} height={8} rx={2} className={s.heme} transform={`rotate(${u.dx * u.dy > 0 ? 30 : -30} ${u.heme[0]} ${u.heme[1]})`} />
                </g>
              ))}
              <AnimatePresence initial={false}>
                {SUBUNITS.map((u, i) =>
                  BIND_ORDER.indexOf(i) < bound ? (
                    <motion.g
                      key={i}
                      initial={reduce ? false : { scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { scale: 0, opacity: 0, x: Math.sign(u.dx) * 26, y: Math.sign(u.dy) * 22 }}
                      transition={tr}
                    >
                      <circle cx={u.heme[0] + Math.sign(u.dx) * 8 - 4} cy={u.heme[1] + Math.sign(u.dy) * 12} r={6} className={s.oxygen} />
                      <circle cx={u.heme[0] + Math.sign(u.dx) * 8 + 5} cy={u.heme[1] + Math.sign(u.dy) * 12} r={6} className={s.oxygen} />
                    </motion.g>
                  ) : null,
                )}
              </AnimatePresence>
            </g>
            <text x={mol.x} y={narrow ? 228 : 268} textAnchor="middle" className={s.rowLabelStrong}>
              navázáno {bound} ze 4 O₂
            </text>

            {/* křivka nasycení */}
            <g>
              <line x1={chart.x0} x2={chart.x1} y1={chart.y0} y2={chart.y0} className={s.axis} />
              <line x1={chart.x0} x2={chart.x0} y1={chart.y0} y2={chart.y1} className={s.axis} />
              {[0, 0.5, 1].map((v) => (
                <g key={v}>
                  <line x1={chart.x0} x2={chart.x1} y1={cy(v)} y2={cy(v)} className={s.grid} />
                  <text x={chart.x0 - 6} y={cy(v) + 4} textAnchor="end" className={s.bpLabel}>
                    {formatPercent(v)}
                  </text>
                </g>
              ))}
              {[0, 4, 8, 12].map((v) => (
                <text key={v} x={cx(v)} y={chart.y0 + 16} textAnchor="middle" className={s.bpLabel}>
                  {v}
                </text>
              ))}
              <text x={chart.x1} y={chart.y0 + 30} textAnchor="end" className={s.tinyLabel}>
                kyslík v okolí (kPa)
              </text>
              <text x={chart.x0} y={chart.y1 - 12} className={s.tinyLabel}>
                nasycení hemoglobinu
              </text>
              {PLACES.map((pl) => (
                <g key={pl.id}>
                  <line x1={cx(pl.p)} x2={cx(pl.p)} y1={chart.y0} y2={chart.y1 + 6} className={s.refLine} />
                  <text x={cx(pl.p) + (pl.id === 'plice' ? -5 : 5)} y={chart.y0 - 8} textAnchor={pl.id === 'plice' ? 'end' : 'start'} className={s.tinyLabel}>
                    {pl.id === 'plice' ? 'plíce' : pl.id === 'tkane' ? 'tkáně' : 'sval'}
                  </text>
                </g>
              ))}
              <path d={curve} className={s.curve} />
              <line x1={cx(p)} x2={cx(p)} y1={chart.y0} y2={cy(S)} className={s.guide} />
              <line x1={chart.x0} x2={cx(p)} y1={cy(S)} y2={cy(S)} className={s.guide} />
              <circle cx={cx(p)} cy={cy(S)} r={6} className={s.curveDot} />
              <text x={cx(p) + (p > 10 ? -10 : 10)} y={cy(S) + (p > 10 ? 22 : -10)} textAnchor={p > 10 ? 'end' : 'start'} className={s.rowLabelStrong}>
                {formatPercent(S)}
              </text>
            </g>
          </svg>
        </div>
        {/* všechny tři popisky v jedné buňce mřížky: výšku drží nejdelší, tlačítka pod obrázkem neposkočí */}
        <div className={s.storyBox}>
          {Object.values(STORIES).map((t) => (
            <p key={t} className={s.storyLine} data-ghost aria-hidden="true">
              {t}
            </p>
          ))}
          <p className={s.storyLine} aria-live="polite">
            {story}
          </p>
        </div>
      </div>
    </Figure>
  );
}

// ───────────────────────── Od genu k vlastnosti: kaskáda HbA / HbS ─────────────────────────

const HBS = HBB_PRESETS.find((p) => p.id === 'hbs')!;
const REF_TR = translate(HBB_CDS);
const ALT_CDS = HBS.apply(HBB_CDS);
const ALT_TR = translate(ALT_CDS);

type Variant = 'A' | 'S';

function Codons({ seq, from, to, mutated = -1, focus = -1, rna }: { seq: string; from: number; to: number; mutated?: number; focus?: number; rna?: boolean }) {
  const out = [];
  for (let c = from; c <= to; c++) {
    const letters = seq.slice(c * 3, c * 3 + 3).split('');
    out.push(
      <span key={c} className="bl-seq__group">
        {letters.map((b, j) => {
          const i = c * 3 + j;
          const L = rna && b === 'T' ? 'U' : b;
          return (
            <span key={j} className="bl-seq__base" data-base={L} data-mark={i === mutated ? 'mutation' : i === focus ? 'focus' : undefined}>
              {L}
            </span>
          );
        })}
      </span>,
    );
  }
  return (
    <span className="bl-seq bl-seq--chips" aria-label={`kodony ${from + 1} až ${to + 1}`}>
      <span className="bl-seq__end">…</span>
      {out}
      <span className="bl-seq__end">…</span>
    </span>
  );
}

function Molecules({ sticky }: { sticky: boolean }) {
  const reduce = useReducedMotionPref();
  const free = [
    [22, 22],
    [64, 44],
    [104, 18],
    [146, 40],
    [186, 24],
  ];
  const fiber = [
    [36, 32],
    [68, 32],
    [100, 32],
    [132, 32],
    [164, 32],
  ];
  return (
    <svg viewBox="0 0 210 64" width="210" height="64" className={s.miniSvg} aria-hidden="true">
      {free.map((f, i) => {
        const [x, y] = sticky ? fiber[i] : f;
        return (
          <motion.g key={i} initial={false} animate={{ x, y, rotate: sticky ? 0 : i * 40 }} transition={reduce ? { duration: 0 } : { duration: 0.8, ease: 'easeInOut' }}>
            <circle cx={-6} cy={-6} r={6.5} className={s.subAlpha} />
            <circle cx={6} cy={-6} r={6.5} className={s.subBeta} />
            <circle cx={-6} cy={6} r={6.5} className={s.subBeta} />
            <circle cx={6} cy={6} r={6.5} className={s.subAlpha} />
            <circle cx={13} cy={-6} r={2.6} style={{ fill: sticky ? 'var(--aa-nonpolar)' : 'var(--aa-acidic)' }} />
          </motion.g>
        );
      })}
      <motion.line
        x1={30}
        x2={170}
        y1={32}
        y2={32}
        className={s.fiberLine}
        initial={false}
        animate={{ opacity: sticky ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.5 }}
      />
    </svg>
  );
}

function Cell({ sickle }: { sickle: boolean }) {
  const reduce = useReducedMotionPref();
  const t = useMotionValue(sickle ? 1 : 0);
  useEffect(() => {
    const c = animate(t, sickle ? 1 : 0, reduce ? { duration: 0 } : { duration: 1, ease: 'easeInOut' });
    return () => c.stop();
  }, [sickle, reduce, t]);
  const d = useTransform(t, (v) => rbcPath(v, 60, 34, 25, -12));
  const pallor = useTransform(t, (v) => 0.5 * (1 - v));
  return (
    <svg viewBox="0 0 120 68" width="120" height="68" className={s.miniSvg} aria-hidden="true">
      <motion.path d={d} className={s.rbc} />
      <motion.circle cx={60} cy={34} r={10} className={s.rbcPallorPlain} style={{ opacity: pallor }} />
    </svg>
  );
}

export function GeneToTrait() {
  const reduce = useReducedMotionPref();
  const [v, setV] = useState<Variant>('A');
  // domino: po přepnutí se úrovně mění shora dolů, každá o kousek později než ta nad ní
  const [flipped, setFlipped] = useState(6);
  const prevV = useRef(v);
  useEffect(() => {
    if (prevV.current === v) return;
    prevV.current = v;
    if (reduce) {
      setFlipped(6);
      return;
    }
    setFlipped(0);
    const timers: number[] = [];
    for (let i = 1; i <= 6; i++) timers.push(window.setTimeout(() => setFlipped(i), 120 + (i - 1) * 420));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [v, reduce]);
  /** ukazuje úroveň i (1–6) variantu HbS? */
  const on = (i: number) => (i <= flipped ? v === 'S' : v !== 'S');

  const pos = 6; // kodon 7 (index 6) = Glu7 (tradičně Glu6)
  const refAas = REF_TR.codons.slice(4, 9).map((c) => c.aa);
  const altAas = ALT_TR.codons.slice(4, 9).map((c) => c.aa);

  const levels: { label: string; hint: string; a: ReactNode; s: ReactNode }[] = [
    {
      label: 'Gen (DNA)',
      hint: 'výřez genu HBB',
      a: <Codons seq={HBB_CDS} from={5} to={7} focus={19} />,
      s: <Codons seq={ALT_CDS} from={5} to={7} mutated={19} />,
    },
    {
      label: 'mRNA',
      hint: 'přepis genu',
      a: <Codons seq={HBB_CDS} from={5} to={7} focus={19} rna />,
      s: <Codons seq={ALT_CDS} from={5} to={7} mutated={19} rna />,
    },
    {
      label: 'Bílkovina',
      hint: 'výřez β-globinu',
      a: (
        <span className={s.levelChips}>
          {refAas.map((aa, i) => (
            <AaChip key={i} aa={aa} size="sm" mark={i + 4 === pos ? 'focus' : undefined} />
          ))}
          <span className={s.levelNote}>kyselina glutamová na pozici 6 (kyselá; počítáno bez methioninu)</span>
        </span>
      ),
      s: (
        <span className={s.levelChips}>
          {altAas.map((aa, i) => (
            <AaChip key={i} aa={aa} size="sm" mark={i + 4 === pos ? 'changed' : undefined} />
          ))}
          <span className={s.levelNote}>valin na pozici 6 (nepolární, „lepivý“)</span>
        </span>
      ),
    },
    {
      label: 'Hemoglobin',
      hint: '2 α + 2 β',
      a: (
        <span className={s.levelVisual}>
          <Molecules sticky={false} />
          <span className={s.levelNote}>molekuly plavou volně</span>
        </span>
      ),
      s: (
        <span className={s.levelVisual}>
          <Molecules sticky />
          <span className={s.levelNote}>bez kyslíku se slepují do vláken</span>
        </span>
      ),
    },
    {
      label: 'Červená krvinka',
      hint: 'tvar buňky',
      a: (
        <span className={s.levelVisual}>
          <Cell sickle={false} />
          <span className={s.levelNote}>pružný disk</span>
        </span>
      ),
      s: (
        <span className={s.levelVisual}>
          <Cell sickle />
          <span className={s.levelNote}>tuhý srpek, ucpává cévky</span>
        </span>
      ),
    },
    {
      label: 'Vlastnost',
      hint: 'co pozná člověk',
      a: (
        <span className={s.levelChips}>
          <Pill tone="good">krev roznáší kyslík normálně</Pill>
        </span>
      ),
      s: (
        <span className={s.levelChips}>
          <Pill tone="bad">srpkovitá anémie</Pill>
          <span className={s.levelNote}>u lidí se dvěma kopiemi HbS; s jednou kopií je člověk přenašeč</span>
        </span>
      ),
    },
  ];

  return (
    <Figure
      title="Jedna báze, jiná vlastnost"
      actions={
        <Segmented<Variant>
          label="Alela genu HBB"
          hideLabel
          value={v}
          onChange={setV}
          options={[
            { value: 'A', label: 'Běžná (HbA)' },
            { value: 'S', label: 'Srpkovitá (HbS)' },
          ]}
        />
      }
      caption={
        <>
          Přepni alelu a sleduj, jak se jedna záměna A→T propíše od genu až k vlastnosti. Podrobně v kapitole <ChapterLink to="mutace">Typy mutací</ChapterLink>.
        </>
      }
    >
      <ol className={s.levels}>
        {levels.map((l, i) => {
          const showS = on(i + 1);
          return (
            <li key={l.label} className={s.level} data-changed={showS || undefined}>
              <span className={s.levelIndex} aria-hidden="true">
                {i + 1}
              </span>
              <span className={s.levelHead}>
                <strong>{l.label}</strong>
                <span>{l.hint}</span>
              </span>
              <span className={s.levelBody}>
                <motion.span
                  className={s.levelLayer}
                  initial={false}
                  animate={{ opacity: showS ? 0 : 1, y: showS ? -6 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.3 }}
                  aria-hidden={showS}
                >
                  {l.a}
                </motion.span>
                <motion.span
                  className={s.levelLayer}
                  initial={false}
                  animate={{ opacity: showS ? 1 : 0, y: showS ? 0 : 6 }}
                  transition={{ duration: reduce ? 0 : 0.3 }}
                  aria-hidden={!showS}
                >
                  {l.s}
                </motion.span>
              </span>
            </li>
          );
        })}
      </ol>
    </Figure>
  );
}
