import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CellShape, ChromosomeGlyph, Figure, Legend, Segmented, StepPlayer, Term, type StepInfo } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { solid, type Chromatid } from '@/lib/genetics/meiosis';
import {
  CHROMATIDS,
  CW,
  H,
  HOMS,
  SHAPE,
  SIS,
  STEP_COUNT,
  W,
  gametePloidies,
  sceneAt,
  typeOf,
  zygoteCopies,
  type CellSpec,
  type ChromId,
  type NdjMode,
  type Ploidy,
} from './ndjModel';
import { NB, nb } from './text';
import s from './ndj.module.css';

const MODES: readonly { value: NdjMode; label: string }[] = [
  { value: 'ok', label: 'bez chyby' },
  { value: 'm1', label: 'chyba v meióze I' },
  { value: 'm2', label: 'chyba v meióze II' },
];

/** jak dlouho se drží krok při přehrávání */
const STEP_MS = [3800, 3800, 4600, 5200, 4800, 5400, 5200, 6400];

/** chromatidy jsou jednobarevné úseky: od mámy / od táty rodiče, šedé = druhá gameta */
const SEG: Record<'m' | 'd' | 'p', readonly Chromatid[]> = {
  m: [solid('mom')],
  d: [solid('dad')],
  p: [solid('partner')],
};

/** počty chromozomů u člověka */
const GAMETE_COUNT: Record<Ploidy, number> = { n: 23, 'n+1': 24, 'n-1': 22 };
const zygoteCount = (p: Ploidy) => 44 + zygoteCopies(p);
const ZYGOTE_WORD: Record<Ploidy, string> = { n: 'v pořádku', 'n+1': 'trisomie', 'n-1': 'monosomie' };

const cellId = (c: CellSpec) => `${c.key}-${c.kind}-${c.nucleus ? 'n' : ''}${c.spindle ?? ''}-${c.rx}`;
const cellFill = (c: CellSpec) => (c.kind === 'zygote' ? 'var(--accent-soft)' : 'var(--surface-2)');

/** svislý střed malého chromozomu (B) nad jeho centromerou */
const B_MID = SHAPE.B.length * (0.5 - SHAPE.B.cen);

/** zvětšení chromozomu kolem jeho centromery (počátku glyphu), ne kolem středu obrysu */
const AT_CENTROMERE = { originX: '0px', originY: '0px' } as const;

function narration(mode: NdjMode): StepInfo[] {
  const err1 = mode === 'm1';
  const err2 = mode === 'm2';
  const steps: StepInfo[] = [
    {
      title: 'Buňka před meiózou',
      text: (
        <>
          Buňka ve vaječníku nebo ve varleti nese od každého páru dva chromozomy: jeden, který rodič zdědil po své mámě (růžový), a jeden
          po svém tátovi (modrý). Kreslíme 2 páry z{NB}23; ten malý je třeba chromozom 21.
        </>
      ),
    },
    {
      title: 'Replikace DNA',
      text: (
        <>
          Každý chromozom se zkopíruje na dvě sesterské chromatidy. Drží je u sebe bílkovinné kroužky <Term id="kohezin">kohezinu</Term>{' '}
          (tmavá spojka).
        </>
      ),
    },
    {
      title: 'Metafáze I: páry uprostřed buňky',
      text: (
        <>
          <Term id="homologni-chromozomy">Homologní chromozomy</Term> se spárují a seřadí uprostřed buňky. Vřeténko se k nim připojí tak, aby
          každý chromozom z{NB}páru táhlo k jinému pólu.
        </>
      ),
    },
    err1
      ? {
          title: 'Anafáze I: malý pár se nerozešel',
          text: (
            <>
              Chyba! Oba malé chromozomy odcházejí k levému pólu, k pravému žádný. Tomuhle selhání se říká{' '}
              <Term id="nondisjunkce">nondisjunkce</Term>.
            </>
          ),
        }
      : {
          title: 'Anafáze I: páry se rozcházejí',
          text: 'Z každého páru jde jeden chromozom k levému pólu a druhý k pravému. Sesterské chromatidy zůstávají spolu.',
        },
    {
      title: 'Dvě buňky po meióze I',
      text: err1
        ? 'Levá buňka má malý chromozom dvakrát, pravá ani jednou. Meióza II už to nespraví.'
        : 'Každá buňka má od každého páru jen jeden chromozom – zatím pořád ze dvou chromatid.',
    },
    err2
      ? {
          title: 'Anafáze II: chromatidy se nerozešly',
          text: 'Chyba! V levé buňce se sesterské chromatidy malého chromozomu nerozešly a odcházejí spolu k jednomu pólu. Pravá buňka se dělí správně.',
        }
      : {
          title: 'Anafáze II: rozcházejí se sesterské chromatidy',
          text: err1
            ? 'Meióza II proběhne správně – jenže levá buňka rozděluje dva malé chromozomy a pravá žádný.'
            : 'Sesterské chromatidy se rozcházejí k opačným pólům, stejně jako v mitóze.',
        },
    {
      title: 'Čtyři gamety',
      text: err1
        ? `Všechny čtyři gamety jsou chybné: dvě mají malý chromozom navíc (24${NB}chromozomů), dvěma chybí (22).`
        : err2
          ? `Dvě gamety jsou v pořádku (23). Jedna má malý chromozom navíc (24), druhé chybí (22).`
          : `Čtyři gamety, každá s jednou sadou: 23${NB}chromozomů, z každého páru jeden.`,
    },
    {
      title: 'Oplození normální gametou',
      text:
        mode === 'ok' ? (
          'Každá gameta se spojí s normální gametou druhého rodiče (šedé chromozomy). Každá zygota má 46 chromozomů – od každého páru dva.'
        ) : (
          <>
            Z gamety s{NB}24{NB}chromozomy vznikne <Term id="trisomie">trisomie</Term> (47, malý chromozom třikrát) – u chromozomu 21 je to{' '}
            <Term id="downuv-syndrom">Downův syndrom</Term>. Z gamety s{NB}22 vznikne <Term id="monosomie">monosomie</Term> (45); takový
            zárodek zanikne velmi brzy.
          </>
        ),
    },
  ];
  return steps.map((st) => (typeof st.text === 'string' ? { ...st, text: nb(st.text) } : st));
}

export function NondisjunctionLab() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<NdjMode>('m1');
  const stepper = useStepper({ count: STEP_COUNT, intervalMs: (i) => STEP_MS[i] ?? 4800, initial: STEP_COUNT - 1 });
  const step = stepper.index;
  const scene = useMemo(() => sceneAt(mode, step), [mode, step]);
  const steps = useMemo(() => narration(mode), [mode]);
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const clipId = `ndj-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  // písmo v jednotkách viewBoxu tak, aby na obrazovce mělo zhruba `px` pixelů i na úzkém displeji
  const k = box.width > 0 ? box.width / W : 1;
  const fs = (px: number) => Math.round((px / Math.min(1.2, Math.max(0.55, k))) * 10) / 10;

  const speed = stepper.speed;
  const move = reduced ? { duration: 0 } : { duration: 0.9 / speed, ease: [0.45, 0.05, 0.35, 1] as const };
  const fade = reduced ? { duration: 0 } : { duration: 0.45 / speed };

  // vyznačení chyby
  let mark: { x: number; y: number; rx: number; ry: number } | null = null;
  const c = scene.chrom;
  if (mode === 'm1' && (step === 3 || step === 4)) {
    const xs = [c.Bd0.x, c.Bd1.x, c.Bm0.x, c.Bm1.x];
    mark = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: c.Bd0.y + B_MID, rx: (Math.max(...xs) - Math.min(...xs)) / 2 + CW / 2 + 9, ry: SHAPE.B.length / 2 + 10 };
  } else if (mode === 'm2' && step === 5) {
    mark = { x: (c.Bd0.x + c.Bd1.x) / 2, y: c.Bd0.y + B_MID, rx: SIS + CW / 2 + 9, ry: SHAPE.B.length / 2 + 10 };
  }

  const ploidies = gametePloidies(mode);
  const aria =
    `Meióza se dvěma páry chromozomů, ${MODES.find((m) => m.value === mode)?.label}. Krok ${step + 1} z ${STEP_COUNT}: ${steps[step].title}.` +
    (scene.tags
      ? scene.zygotes
        ? ` Zygoty: ${ploidies.map((p) => `${zygoteCount(p)} chromozomů (${ZYGOTE_WORD[p]})`).join(', ')}.`
        : ` Gamety: ${ploidies.map((p) => `${GAMETE_COUNT[p]} chromozomů`).join(', ')}.`
      : '');

  // v gametách a zygotách jsou chromozomy větší; zvětšení plyne spolu s přesunem
  const glyph = (seg: readonly Chromatid[], type: 'A' | 'B') => (
    <motion.g initial={false} animate={{ scale: scene.scale }} transition={move} style={AT_CENTROMERE}>
      <ChromosomeGlyph chromatids={seg} centromere={SHAPE[type].cen} length={SHAPE[type].length} width={CW} />
    </motion.g>
  );

  return (
    <Figure
      title="Meióza s chybou v rozchodu chromozomů"
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: 'chromozom, který rodič zdědil po své mámě', color: 'var(--origin-mom)' },
              { label: 'po svém tátovi', color: 'var(--origin-dad)' },
              { label: 'z normální gamety druhého rodiče', color: 'var(--origin-other)' },
            ]}
          />
        </div>
      }
      caption={
        <>
          Kreslíme 2 páry chromozomů z{NB}23 a bez crossing-overu. Všechny čtyři buňky z meiózy kreslíme jako gamety – tak je to u spermií. Při
          vzniku vajíčka z nich zbude jedno vajíčko, ostatní sady odejdou do pólových tělísek; chyba v počtu se pak týká vajíčka, nebo jen
          tělíska.
        </>
      }
    >
      <div className={s.ndjWrap}>
        <div className={s.ndjSeg}>
          <Segmented<NdjMode> label="Jak se chromozomy rozejdou?" value={mode} onChange={setMode} options={MODES} />
        </div>

          <div ref={boxRef} className={s.ndjScene}>
            <svg viewBox={`0 0 ${W} ${H}`} className={s.ndjSvg} role="img" aria-label={aria}>
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={0} width={W} height={H} />
                </clipPath>
              </defs>
              {/* buňky */}
              <AnimatePresence initial={false}>
                {scene.cells.map((cell) => (
                  <motion.g key={cellId(cell)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}>
                    <CellShape cx={cell.cx} cy={cell.cy} rx={cell.rx} ry={cell.ry} nucleus={cell.nucleus} spindle={cell.spindle ?? null} fill={cellFill(cell)} />
                  </motion.g>
                ))}
              </AnimatePresence>

              {/* vyznačená chyba */}
              <AnimatePresence>
                {mark && (
                  <motion.g
                    key={`mark-${mode}-${step}`}
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: fade }}
                    transition={reduced ? { duration: 0 } : { duration: 0.35, delay: 0.75 / speed }}
                  >
                    <ellipse cx={mark.x} cy={mark.y} rx={mark.rx} ry={mark.ry} className={s.errRing} />
                    <text x={mark.x} y={mark.y + mark.ry + fs(14)} fontSize={fs(12)} textAnchor="middle" className={s.errText}>
                      nerozešly se
                    </text>
                  </motion.g>
                )}
              </AnimatePresence>

              {/* chromatidy buňky, ve které meióza probíhá */}
              {CHROMATIDS.map((id: ChromId) => {
                const p = scene.chrom[id];
                return (
                  <motion.g key={id} initial={false} animate={{ x: p.x, y: p.y, opacity: p.opacity }} transition={move}>
                    {glyph(SEG[id[1] as 'm' | 'd'], typeOf(id))}
                  </motion.g>
                );
              })}

              {/* kohezin: spojka sesterských chromatid */}
              {HOMS.map((h) => {
                const a = scene.chrom[`${h}0`];
                const b = scene.chrom[`${h}1`];
                const on = scene.joined[h] && a.opacity > 0 && b.opacity > 0;
                return (
                  <motion.g key={`k-${h}`} initial={false} animate={{ x: (a.x + b.x) / 2, y: a.y, opacity: on ? 1 : 0 }} transition={move}>
                    <rect x={-(SIS - CW / 2) - CW * 0.24} y={-CW * 0.21} width={2 * (SIS - CW / 2) + CW * 0.48} height={CW * 0.42} rx={CW * 0.21} className={s.cohesin} />
                  </motion.g>
                );
              })}

              {/* chromozomy z druhé gamety (oplození): přijíždějí zespodu a odjíždějí dolů; mimo scénu je
                  ořízneme, ať při odjezdu nepřekreslí text pod obrázkem */}
              <g clipPath={`url(#${clipId})`}>
                {scene.partner.map((pp, i) =>
                  (['A', 'B'] as const).map((type) => {
                    const p = pp[type];
                    return (
                      <motion.g key={`p-${i}-${type}`} initial={false} animate={{ x: p.x, y: p.y, opacity: p.opacity }} transition={reduced ? move : { ...move, delay: scene.zygotes ? 0.15 / speed : 0 }}>
                        {glyph(SEG.p, type)}
                      </motion.g>
                    );
                  }),
                )}
              </g>

              {/* štítky gamet a zygot */}
              <AnimatePresence>
                {scene.tags?.map((t, i) => {
                  const bad = t.ploidy !== 'n';
                  const top = t.top + fs(10);
                  const w = Math.min(112, fs(scene.zygotes ? 78 : 74));
                  const hgt = fs(36);
                  return (
                    <motion.g
                      key={`tag-${i}-${scene.zygotes ? 'z' : 'g'}-${t.ploidy}`}
                      initial={reduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.15 } }}
                      transition={reduced ? { duration: 0 } : { duration: 0.35, delay: (0.7 + i * 0.12) / speed }}
                    >
                      <rect x={t.x - w / 2} y={top} width={w} height={hgt} rx={fs(8)} className={bad ? s.tagBad : s.tagOk} />
                      <text x={t.x} y={top + fs(16)} fontSize={fs(15)} textAnchor="middle" className={s.tagNum}>
                        {scene.zygotes ? zygoteCount(t.ploidy) : GAMETE_COUNT[t.ploidy]}
                      </text>
                      <text x={t.x} y={top + fs(29)} fontSize={fs(10.5)} textAnchor="middle" className={s.tagWord}>
                        {scene.zygotes ? ZYGOTE_WORD[t.ploidy] : 'chromozomů'}
                      </text>
                    </motion.g>
                  );
                })}
              </AnimatePresence>
            </svg>
          </div>

          <div className={s.ndjAside}>
            <span className={s.asideTitle}>Všechny tři možnosti</span>
            <div className={s.cmpRows}>
            {MODES.map((m) => {
              const pl = gametePloidies(m.value);
              const active = m.value === mode;
              return (
                <div key={m.value} className={s.cmpRow} data-active={active || undefined} aria-current={active ? 'true' : undefined}>
                  <span className={s.cmpLabel}>{m.label}</span>
                  <div className={s.cmpLine}>
                    <span className={s.cmpKey}>gamety</span>
                    <span className={s.chips}>
                      {pl.map((p, i) => (
                        <span key={i} className={s.chip} data-tone={p === 'n' ? 'ok' : 'bad'}>
                          {GAMETE_COUNT[p]}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className={s.cmpLine}>
                    <span className={s.cmpKey}>zygoty</span>
                    <span className={s.chips}>
                      {pl.map((p, i) => (
                        <span key={i} className={s.chip} data-tone={p === 'n' ? 'ok' : 'bad'} title={ZYGOTE_WORD[p]}>
                          {zygoteCount(p)}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              );
            })}
            </div>
            <p className={s.asideNote}>
              Počty chromozomů u člověka: gameta 23, zygota 46. 47{NB}={NB}trisomie, 45{NB}={NB}monosomie.
            </p>
          </div>

        <div className={s.ndjPlayer}>
          <StepPlayer stepper={stepper} steps={steps} />
        </div>
      </div>
    </Figure>
  );
}
