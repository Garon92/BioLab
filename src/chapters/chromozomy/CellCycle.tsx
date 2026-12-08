import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChromosomeGlyph, Figure, StepPlayer, Term, type StepInfo } from '@/components';
import { FACTS } from '@/content/facts';
import { solid } from '@/lib/genetics/meiosis';
import { useReducedMotionPref, useStepper } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import s from './chromozomy.module.css';

type PhaseId = 'G1' | 'S' | 'G2' | 'M';

/** Typická rychle se dělící lidská buňka v kultuře, celkem asi 24 h (Cooper, The Cell). */
const PHASES: readonly { id: PhaseId; hours: number; name: string }[] = [
  { id: 'G1', hours: 11, name: 'G1' },
  { id: 'S', hours: FACTS.sPhaseHours.value, name: 'S' },
  { id: 'G2', hours: 4, name: 'G2' },
  { id: 'M', hours: 1, name: 'M' },
];
const TOTAL_H = PHASES.reduce((a, p) => a + p.hours, 0);

const STEPS: readonly (StepInfo & { phase: PhaseId; atHour: number })[] = [
  {
    phase: 'G1',
    atHour: 5,
    title: 'Fáze G1: rozvolněný chromatin',
    text: 'Buňka žije svůj běžný život. Každý chromozom je jedna dlouhá molekula DNA rozvolněná v jádře, aby se z ní daly číst geny. Jako tyčinku ho pod mikroskopem ani nerozeznáš.',
  },
  {
    phase: 'S',
    atHour: 15,
    title: 'Fáze S: DNA se zkopíruje',
    text: (
      <>
        Za zhruba {FACTS.sPhaseHours.value}&nbsp;hodin buňka zkopíruje všechnu DNA. Z jedné molekuly DNA jsou dvě stejné – sesterské
        chromatidy. U sebe je drží bílkovinné kroužky{' '}
        <span className={s.nowrap}>
          (<Term id="kohezin">kohezin</Term>).
        </span>
      </>
    ),
  },
  {
    phase: 'G2',
    atHour: 21,
    title: 'Fáze G2: zdvojený, ale pořád rozvolněný',
    text: (
      <>
        Chromozom už má dvě chromatidy, ale pořád je rozvolněný. Tvar X zatím nikde. Fáze G1, S a G2 se dohromady jmenují{' '}
        <Term id="interfaze">interfáze</Term>.
      </>
    ),
  },
  {
    phase: 'M',
    atHour: 23.3,
    title: 'Mitóza: stažení do tvaru X',
    text: (
      <>
        Začíná <Term id="mitoza">mitóza</Term> a s ní <Term id="kondenzace">kondenzace</Term>: kroužky{' '}
        <Term id="kondenzin">kondenzinu</Term> obě chromatidy mnohonásobně stočí a zkrátí. Jaderný obal se rozpadne a vznikne
        známé&nbsp;X. Chromatidy drží u sebe už hlavně v centromeře.
      </>
    ),
  },
  {
    phase: 'M',
    atHour: 23.8,
    title: 'Anafáze: chromatidy se rozejdou',
    text: (
      <>
        Enzym rozstřihne kroužky kohezinu a vlákna <Term id="delici-vretenko">dělicího vřeténka</Term> odtáhnou sesterské chromatidy
        k opačným pólům buňky. Z každé chromatidy je teď samostatný chromozom.
      </>
    ),
  },
  {
    phase: 'G1',
    atHour: 0.6,
    title: 'Dvě nové buňky: zase jedna molekula',
    text: 'Každá dceřiná buňka dostala jednu kopii a chromozom se v ní znovu rozvolní. Tvar X trval jen asi hodinu z celého zhruba 24hodinového cyklu.',
  },
];

const SCENE_CAPTIONS = [
  '1 chromozom = 1 molekula DNA',
  'kopírování: vzniká druhá molekula',
  '2 sesterské chromatidy, spojené kohezinem',
  'zdvojený a stažený: tvar X',
  'každá chromatida míří do jiné buňky',
  'v každé buňce zase 1 molekula DNA',
];

const CX = 200;
const CY = 128;

/** Plynulá křivka (Catmull-Rom → Bézier) přes body. */
function smoothPath(pts: readonly [number, number][]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Náhodná procházka uvnitř elipsy = rozvolněný chromatin. */
function threadPoints(seed: number, n: number, rx: number, ry: number): [number, number][] {
  const rng = createRng(seed);
  let x = CX - rx * 0.55;
  let y = CY + ry * 0.2;
  let angle = -0.4;
  const step = 8.5;
  const pts: [number, number][] = [[x, y]];
  for (let i = 1; i < n; i++) {
    angle += (rng.next() - 0.5) * 1.5;
    let nx = x + Math.cos(angle) * step;
    let ny = y + Math.sin(angle) * step;
    if (((nx - CX) / rx) ** 2 + ((ny - CY) / ry) ** 2 > 1) {
      angle = Math.atan2(CY - y, CX - x) + (rng.next() - 0.5) * 1.2;
      nx = x + Math.cos(angle) * step;
      ny = y + Math.sin(angle) * step;
    }
    x = nx;
    y = ny;
    pts.push([x, y]);
  }
  return pts;
}

export function CellCycle() {
  const stepper = useStepper({ count: STEPS.length, intervalMs: (i) => (i === 1 ? 5200 : 4400) });
  const reduced = useReducedMotionPref();
  const step = stepper.index;
  const info = STEPS[step];

  const { pathA, pathB, rings } = useMemo(() => {
    const pts = threadPoints(11, 120, 62, 42);
    const ptsB = pts.map(([x, y]) => [x + 2.4, y + 2.4] as [number, number]);
    return {
      pathA: smoothPath(pts),
      pathB: smoothPath(ptsB),
      rings: pts.filter((_, i) => i % 14 === 7).map(([x, y]) => [x + 1.2, y + 1.2] as [number, number]),
    };
  }, []);

  const t = (d: number) => ({ duration: reduced ? 0 : d, ease: [0.4, 0, 0.2, 1] as const });
  const interphase = step <= 2;
  const oneCell = step <= 4;
  const anaphase = step === 4;
  const markerPct = (info.atHour / TOTAL_H) * 100;

  return (
    <Figure title="Kdy má chromozom tvar X?" caption="Časy fází platí pro rychle se dělící lidskou buňku v kultuře (celý cyklus asi 24 hodin). Sledujeme jen jeden chromozom ze 46.">
      <div className={s.cycle}>
        <div className={s.timeline} aria-hidden="true">
          <div className={s.timelineBar}>
            {PHASES.map((p) => (
              <div
                key={p.id}
                className={s.timelineSeg}
                data-active={info.phase === p.id}
                data-m={p.id === 'M'}
                style={{ flexGrow: p.hours }}
              />
            ))}
            <motion.div className={s.timelineMarker} initial={false} animate={{ left: `${markerPct}%` }} transition={t(step === 5 ? 0 : 0.6)} />
          </div>
          <div className={s.timelineLabels}>
            {PHASES.map((p, i) => {
              const start = PHASES.slice(0, i).reduce((a, x) => a + x.hours, 0);
              const center = ((start + p.hours / 2) / TOTAL_H) * 100;
              return (
                <span
                  key={p.id}
                  className={s.timelineLabel}
                  data-active={info.phase === p.id}
                  data-last={i === PHASES.length - 1}
                  style={i === PHASES.length - 1 ? undefined : { left: `${center}%` }}
                >
                  <strong>{p.name}</strong> {p.id === 'M' ? '≈ 1 h' : `${p.hours} h`}
                </span>
              );
            })}
          </div>
          <p className={s.timelineNote}>
            Tvar X jen během mitózy (M) – asi 1 hodina z 24.
          </p>
        </div>

        <div className={s.cycleScene}>
          <svg viewBox="0 0 400 236" className={s.cycleSvg} role="img" aria-label={`${info.title}: ${SCENE_CAPTIONS[step]}`}>
            {/* jedna buňka */}
            <motion.ellipse
              cx={CX}
              cy={CY}
              initial={false}
              animate={{ rx: anaphase ? 178 : 150, ry: anaphase ? 92 : 104, opacity: oneCell ? 1 : 0 }}
              transition={t(0.7)}
              strokeWidth={1.5}
              style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }}
            />
            {/* jaderný obal */}
            <motion.ellipse
              cx={CX}
              cy={CY}
              rx={96}
              ry={68}
              fill="none"
              strokeWidth={1.4}
              strokeDasharray="5 4"
              initial={false}
              animate={{ opacity: interphase ? 1 : 0 }}
              transition={t(0.6)}
              style={{ stroke: 'var(--ink-3)' }}
            />
            {/* popisek uvnitř jaderného obalu (nad chromatinem) – mezi obalem a membránou by se dal číst jako „buňka“ */}
            <motion.text x={CX} y={CY - 47} fontSize={14} textAnchor="middle" className={s.sceneSmall} initial={false} animate={{ opacity: interphase ? 1 : 0 }} transition={t(0.4)}>
              jádro
            </motion.text>

            {/* rozvolněný chromatin */}
            <motion.path
              d={pathA}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ opacity: interphase ? 1 : 0 }}
              transition={t(0.6)}
              style={{ stroke: 'var(--origin-mom)' }}
            />
            <motion.path
              d={pathB}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: step >= 1 ? 1 : 0, opacity: step === 1 || step === 2 ? 1 : 0 }}
              transition={{
                pathLength: { duration: reduced ? 0 : step === 1 ? 2.6 : 0.3, ease: 'linear' },
                opacity: { duration: reduced ? 0 : 0.4 },
              }}
              style={{ stroke: 'var(--origin-mom)', strokeOpacity: 0.75 }}
            />
            {rings.map(([x, y], i) => (
              <motion.circle
                key={i}
                cx={x}
                cy={y}
                r={4}
                fill="none"
                strokeWidth={1.2}
                initial={false}
                animate={{ opacity: step === 1 || step === 2 ? 1 : 0 }}
                transition={{ duration: reduced ? 0 : 0.3, delay: step === 1 && !reduced ? 0.4 + i * 0.35 : 0 }}
                style={{ stroke: 'var(--ink-2)' }}
              />
            ))}

            {/* vřeténko (pod chromozomy): vlákna k centromeře + vlákna, která se překrývají uprostřed buňky */}
            <motion.g initial={false} animate={{ opacity: step === 3 || step === 4 ? 1 : 0 }} transition={t(0.5)}>
              {[-1, 1].map((side) => {
                const px = CX + side * (anaphase ? 158 : 132);
                // kinetochorová vlákna končí v centromeře chromatidy, která míří k tomuto pólu
                const kx = anaphase ? CX + side * 100 : CX + side * 9;
                return (
                  <g key={side}>
                    <motion.line
                      initial={false}
                      animate={{ x1: px, y1: CY, x2: kx, y2: CY }}
                      transition={t(0.7)}
                      strokeWidth={1.1}
                      style={{ stroke: 'var(--ink-3)', opacity: 0.75 }}
                    />
                    {[-1, 1].map((dir) => (
                      <motion.line
                        key={dir}
                        initial={false}
                        // v metafázi končí schovaná za ramenem X, v anafázi se překrývají ve středu buňky
                        animate={{ x1: px, y1: CY, x2: CX - side * (anaphase ? 26 : 12), y2: CY + dir * (anaphase ? 46 : 40) }}
                        transition={t(0.7)}
                        strokeWidth={0.9}
                        style={{ stroke: 'var(--ink-3)', opacity: 0.55 }}
                      />
                    ))}
                    <motion.circle initial={false} animate={{ cx: px }} cy={CY} r={4} transition={t(0.7)} style={{ fill: 'var(--ink-3)' }} />
                  </g>
                );
              })}
            </motion.g>

            {/* metafáze: tvar X */}
            <motion.g
              initial={false}
              animate={{ opacity: step === 3 ? 1 : 0, scale: step === 3 ? 1 : 0.55 }}
              transition={t(0.7)}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            >
              <ChromosomeGlyph chromatids={[solid('mom'), solid('mom')]} centromere={0.38} length={118} width={15} x={CX} y={CY} splay={8} bands="cyklus" />
            </motion.g>

            {/* anafáze: dvě samostatné chromatidy */}
            {[-1, 1].map((side) => (
              <motion.g
                key={side}
                initial={false}
                animate={{ opacity: anaphase ? 1 : 0, x: anaphase ? side * 100 : side * 9 }}
                transition={t(0.8)}
              >
                <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.38} length={118} width={15} x={CX} y={CY} bands="cyklus" />
              </motion.g>
            ))}

            {/* dvě dceřiné buňky */}
            {[-1, 1].map((side) => {
              const cx = CX + side * 98;
              return (
                <motion.g
                  key={`d${side}`}
                  initial={false}
                  animate={{ opacity: step === 5 ? 1 : 0, x: step === 5 ? 0 : -side * 30 }}
                  transition={t(0.7)}
                >
                  <ellipse cx={cx} cy={CY} rx={90} ry={82} strokeWidth={1.5} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
                  <ellipse cx={cx} cy={CY} rx={60} ry={46} fill="none" strokeWidth={1.3} strokeDasharray="5 4" style={{ stroke: 'var(--ink-3)' }} />
                  <g transform={`translate(${cx} ${CY}) scale(0.62) translate(${-CX} ${-CY})`}>
                    <path d={pathA} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--origin-mom)' }} />
                  </g>
                </motion.g>
              );
            })}

          </svg>
        </div>
        <p className={s.sceneCaption} aria-hidden="true">
          {SCENE_CAPTIONS[step]}
        </p>

        <StepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
