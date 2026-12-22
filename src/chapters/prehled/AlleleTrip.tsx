import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented, StepPlayer } from '@/components';
import { ChromosomeGlyph } from '@/components/ChromosomeGlyph';
import { nbsp, plural } from '@/lib/format';
import { solid } from '@/lib/genetics/meiosis';
import { useReducedMotionPref, useStepper } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { STORIES, allTexts, arrived, childOf, moved, narrate, randomTrip, type Kin, type StoryId, type Strand, type Trip } from './tripModel';
import s from './trip.module.css';

const NB = '\u00a0';
const W = 360;
const H = 272;
/** chromozom: horní konec, délka a šířka vlákna */
const TOP = 92;
const LEN = 140;
const BAR = 15;
/** chromozom Y je zhruba třikrát kratší než X */
const Y_LEN = 0.37;
const MOM_X = [158, 202] as const;
const HAIR = { zrzave: '#c9582a', hnede: '#7a5338', neutral: 'var(--ink-3)' } as const;

/** Kde leží vlákna v jednotlivých krocích, když je sledovaná alela od babičky (od dědečka zrcadlově). */
const X: readonly (readonly number[])[] = [
  [82, 82, 278, 278],
  [MOM_X[0], MOM_X[0], MOM_X[1], MOM_X[1]],
  [128, 154, 206, 232],
  [128, 154, 206, 232],
  [48, 136, 224, 312],
];
const EGG = { x: 112, y: 164, r: 88 };
const SPERM_X = 264;

/** Kousek chromozomu od–do (celý, nebo jen konec, který si vlákna vymění). */
function Piece({ origin, centromere, from = 0, to = 1, length = LEN }: { origin: string; centromere: number; from?: number; to?: number; length?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <>
      <clipPath id={id}>
        <rect x={-BAR} y={from * length - (from === 0 ? 2 : 0)} width={2 * BAR} height={(to - from) * length + (from === 0 ? 2 : 0) + (to === 1 ? 2 : 0)} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <ChromosomeGlyph chromatids={[solid(origin)]} centromere={centromere} length={length} width={BAR} anchor="top" />
      </g>
    </>
  );
}

function Bead({ letter, y, tracked }: { letter: string; y: number; tracked?: boolean }) {
  return (
    <g transform={`translate(0 ${y})`} className={s.bead} data-tracked={tracked || undefined}>
      {tracked && <circle r={13} className={s.halo} />}
      <circle r={10} />
      <text y={4.4} textAnchor="middle" fontSize={12.5}>
        {letter}
      </text>
    </g>
  );
}

/** Postava: vlasy podle toho, kdo to je, a barva jen v příběhu o vlasech. */
function Figurka({ who, look }: { who: string; look: Kin['look'] }) {
  const long = who === 'máma' || who === 'vnučka';
  return (
    <g>
      <path d="M-19 33 q0 -15 19 -15 q19 0 19 15 Z" className={s.body} />
      {long && <path d="M-15 13 V-1 a15 15 0 0 1 30 0 V13 Z" style={{ fill: HAIR[look] }} />}
      {who === 'babička' && <circle cy={-16.5} r={6} style={{ fill: HAIR[look] }} />}
      <circle r={12.5} className={s.body} />
      <path d="M-13.2 -1 a13.2 13.2 0 0 1 26.4 0 q-6 -6.5 -13.2 -6.5 t-13.2 6.5 Z" style={{ fill: HAIR[look] }} />
      {who === 'dědeček' && <path d="M-6 6 q3 -3 6 0 q3 -3 6 0 q-3 3 -6 1.4 q-3 1.6 -6 -1.4 Z" style={{ fill: HAIR[look] }} />}
    </g>
  );
}

/** Texty všech variant kroku leží na sobě, vidět je jen ta aktuální. Alely v hranatých závorkách se zvýrazní. */
function Stack({ all, now }: { all: readonly string[]; now: string }): ReactNode {
  return (
    <span className={s.stack}>
      {all.map((t) => (
        <span key={t} data-off={t !== now || undefined} aria-hidden={t !== now || undefined}>
          {nbsp(t)
            .split(/\[(.+?)\]/)
            .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
        </span>
      ))}
    </span>
  );
}

/** Jedna alela od prarodiče přes mámu, crossing-over, vajíčko a oplození až k vnoučeti. */
export function AlleleTrip() {
  const [id, setId] = useState<StoryId>('vlasy');
  const story = STORIES[id];
  const [trip, setTrip] = useState<Trip>(story.first);
  const [seen, setSeen] = useState<{ trip: Trip; ok: boolean }[]>([]);
  const reduce = useReducedMotionPref();
  const stepper = useStepper({ count: 7, intervalMs: 5200 });
  const step = stepper.index;

  // cesta se započítá, jakmile je vidět vnouče (každá jen jednou)
  const last = useRef<Trip | null>(null);
  useEffect(() => {
    if (!stepper.isLast || last.current === trip) return;
    last.current = trip;
    setSeen((list) => [...list, { trip, ok: arrived(story, trip) }]);
  }, [stepper.isLast, trip, story]);

  const choose = (next: StoryId) => {
    setId(next);
    setTrip(STORIES[next].first);
    setSeen([]);
    last.current = null;
    stepper.reset();
  };
  const again = () => {
    setTrip(randomTrip(story, createRng(randomSeed())));
    stepper.goTo(6);
  };

  const texts = useMemo(() => allTexts(story), [story]);
  const told = narrate(story, trip);
  const steps = told.map((t, i) => ({ title: nbsp(t.title), text: <Stack all={texts[i]} now={t.text} /> }));

  // ── scéna ──
  const mirror = story.from === 'dědeček';
  const mx = (x: number) => (mirror ? W - x : x);
  const colors = mirror ? ['mgf', 'mgm'] : ['mgm', 'mgf'];
  const swap = moved(story, trip);
  const cen = story.centromere;
  const genY = story.pos * LEN;
  const sperm = story.sperm[trip.sperm];
  const child = childOf(story, trip);
  const t = reduce ? { duration: 0 } : { duration: 0.75, ease: [0.4, 0, 0.2, 1] as const };

  const xOf = (k: Strand) => {
    if (step <= 4) return mx(X[step][k]);
    if (k !== trip.egg) return mx(X[4][k]);
    return step === 5 ? EGG.x : MOM_X[0];
  };
  const visible = (k: Strand) => {
    if (step < 2) return k === 0 || k === 3 ? 1 : 0;
    if (step === 4) return k === trip.egg ? 1 : 0.4;
    return step < 4 || k === trip.egg ? 1 : 0;
  };
  const strand = (k: Strand, part: ReactNode, key: string) => (
    <motion.g key={key} initial={false} animate={{ x: xOf(k), y: TOP, opacity: visible(k) }} transition={t}>
      {part}
    </motion.g>
  );
  /** vnitřní vlákna se skládají ze dvou kusů: tělo s centromerou a konec, který si od čtvrtého kroku vymění */
  const inner = (k: 1 | 2) => {
    const origin = colors[k === 1 ? 0 : 1];
    const letter = k === 1 ? story.tracked : story.other;
    const long = trip.cut > cen;
    const bead = <Bead letter={letter} y={genY} tracked={k === 1} />;
    const holder: Strand = step >= 3 ? (k === 1 ? 2 : 1) : k;
    return [
      strand(
        k,
        <>
          <Piece origin={origin} centromere={cen} from={long ? 0 : trip.cut} to={long ? trip.cut : 1} />
          {!swap && bead}
        </>,
        `telo-${k}`,
      ),
      strand(
        holder,
        <>
          <Piece origin={origin} centromere={cen} from={long ? trip.cut : 0} to={long ? 1 : trip.cut} />
          {swap && bead}
        </>,
        `konec-${k}`,
      ),
    ];
  };
  const show = (on: boolean) => ({ initial: false, animate: { opacity: on ? 1 : 0 }, transition: reduce ? { duration: 0 } : { duration: 0.35 } }) as const;
  const person = (kin: Kin, x: number, on: boolean) => (
    <motion.g key={`${kin.name}-${x}`} {...show(on)}>
      <g transform={`translate(${x} 30)`}>
        <Figurka who={kin.name} look={kin.look} />
        <text x={27} y={-1} fontSize={14} className={s.name}>
          {kin.name}
        </text>
        <text x={27} y={16} fontSize={12.5} className={s.trait}>
          {kin.trait}
        </text>
      </g>
    </motion.g>
  );
  const xLabel = story.chromosome === 'X';
  const hits = seen.filter((v) => v.ok).length;

  return (
    <Figure
      title="Cesta jedné alely přes tři generace"
      controlsPosition="top"
      controls={
        <Segmented
          label="Kterou alelu sledovat"
          options={Object.values(STORIES).map((st) => ({ value: st.id, label: st.label }))}
          value={id}
          onChange={choose}
        />
      }
      caption="Zjednodušeno: kreslíme jen jeden pár chromozomů a jednu výměnu. Na barvu vlasů působí i další geny."
    >
      <div className={s.layout}>
        <div className={s.scene}>
          <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Krok ${step + 1}: ${told[step].title}`}>
            {/* prarodiče: druhý chromozom z páru, který máma nedostala */}
            <motion.g {...show(step === 0)}>
              <g transform={`translate(${mx(122)} ${TOP})`}>
                {story.trackedPair === null ? (
                  <Piece origin="other" centromere={0.2} length={LEN * Y_LEN} />
                ) : (
                  <>
                    <Piece origin={colors[0]} centromere={cen} />
                    <Bead letter={story.trackedPair} y={genY} />
                  </>
                )}
              </g>
              <g transform={`translate(${mx(238)} ${TOP})`}>
                <Piece origin={colors[1]} centromere={cen} />
                <Bead letter={story.otherPair} y={genY} />
              </g>
              {[102, 258].map((x, i) => (
                <text key={x} x={x} y={264} textAnchor="middle" fontSize={12} className={s.note}>
                  {xLabel && i === 1 ? 'chromozomy Y a X' : `2× chromozom ${story.chromosome}`}
                </text>
              ))}
            </motion.g>
            {person(story.grandma, 34, step === 0)}
            {person(story.grandpa, 206, step === 0)}
            {person(story.mom, 132, step === 1)}
            {person(child, 132, step === 6)}

            {/* čtyři možná vajíčka */}
            {([0, 1, 2, 3] as const).map((k) => (
              <motion.g key={k} {...show(step === 4)}>
                <ellipse cx={mx(X[4][k])} cy={164} rx={39} ry={90} className={s.cell} data-on={k === trip.egg || undefined} />
                <text x={mx(X[4][k])} y={269} textAnchor="middle" fontSize={12} className={k === trip.egg ? s.name : s.note}>
                  {k === trip.egg ? 'vajíčko' : 'zanikne'}
                </text>
              </motion.g>
            ))}
            {/* vajíčko a spermie */}
            <motion.g {...show(step === 5)}>
              <circle cx={EGG.x} cy={EGG.y} r={EGG.r} className={s.cell} data-on />
              <path d={`M${SPERM_X + 24} 214 q22 14 34 -2 t30 6`} className={s.tail} />
              <ellipse cx={SPERM_X} cy={164} rx={34} ry={88} className={s.cell} data-on />
              <text x={EGG.x} y={62} textAnchor="middle" fontSize={13} className={s.name}>
                vajíčko
              </text>
              <text x={SPERM_X} y={62} textAnchor="middle" fontSize={13} className={s.name}>
                spermie od táty
              </text>
            </motion.g>
            <motion.text {...show(step === 2 || step === 3)} x={W / 2} y={44} textAnchor="middle" fontSize={13} className={s.name}>
              {step === 3 ? 'výměna konců' : 'mámina buňka ve vaječníku'}
            </motion.text>
            {/* místo výměny */}
            <motion.path {...show(step === 3)} d={`M${X[3][1] + 10} ${TOP + trip.cut * LEN} H${X[3][2] - 10}`} className={s.cut} />
            {/* sesterská vlákna drží pohromadě v centromeře */}
            {[0, 2].map((k) => (
              <motion.ellipse key={k} {...show(step === 2 || step === 3)} cx={mx((X[2][k] + X[2][k + 1]) / 2)} cy={TOP + cen * LEN} rx={9} ry={3.4} className={s.centromere} />
            ))}

            {strand(
              0,
              <>
                <Piece origin={colors[0]} centromere={cen} />
                <Bead letter={story.tracked} y={genY} tracked />
              </>,
              'vnejsi-0',
            )}
            {strand(
              3,
              <>
                <Piece origin={colors[1]} centromere={cen} />
                <Bead letter={story.other} y={genY} />
              </>,
              'vnejsi-3',
            )}
            {inner(1)}
            {inner(2)}

            {/* chromozom od táty */}
            <motion.g initial={false} animate={{ x: step === 6 ? MOM_X[1] : SPERM_X, y: TOP, opacity: step >= 5 ? 1 : 0 }} transition={t}>
              {sperm.allele === null ? (
                <Piece origin="dad" centromere={0.2} length={LEN * Y_LEN} />
              ) : (
                <>
                  <Piece origin="dad" centromere={cen} />
                  <Bead letter={sperm.allele} y={genY} />
                </>
              )}
            </motion.g>
            <motion.g {...show(step === 6)}>
              <text x={MOM_X[0] - 16} y={TOP + 74} textAnchor="end" fontSize={12} className={s.note}>
                od mámy
              </text>
              <text x={MOM_X[1] + 16} y={TOP + (sperm.allele === null ? 30 : 74)} fontSize={12} className={s.note}>
                {sperm.allele === null ? 'Y od táty' : 'od táty'}
              </text>
            </motion.g>
          </svg>

          <div className={s.tally}>
            <Button size="sm" icon="dice" onClick={again}>
              Jiné vnouče
            </Button>
            <div>
              <span>
                {seen.length ? (
                  <>
                    Dorazila <strong>{hits}×</strong> z{NB}
                    {seen.length} {plural(seen.length, 'pokusu', 'pokusů', 'pokusů')}
                  </>
                ) : (
                  'Kolikrát k vnoučeti dorazí?'
                )}
              </span>
              <span className={s.dots} aria-hidden="true">
                {seen.slice(-10).map((v, i) => (
                  <span key={i} data-ok={v.ok || undefined} />
                ))}
              </span>
            </div>
          </div>
        </div>
        <StepPlayer stepper={stepper} steps={steps} showSpeed={false} />
      </div>
    </Figure>
  );
}
