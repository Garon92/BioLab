import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Figure, Stat, StepPlayer } from '@/components';
import { FACTS } from '@/content/facts';
import { MITOCHONDRIAL_DNA } from '@/lib/genetics/chromosomes';
import { formatInt, nbsp } from '@/lib/format';
import { createRng } from '@/lib/random';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import s from './zajimavosti.module.css';

const EGG = { x: 410, y: 150, r: 122 };
/**
 * Spermie pluje ve výšce SPERM_Y (nad jádrem vajíčka). Venku je v kroku 1, od kroku 2 leží celá
 * uvnitř – i s bičíkem (od konce bičíku po hlavičku měří asi 160 px, vedle jádra by se nevešla).
 */
const SPERM_Y = 100;
const SPERM_OUT_X = 172;
const SPERM_IN_X = 468;

/** Popisek pod vajíčkem v jednotlivých krocích. */
const SCENE_LABELS = ['vajíčko', 'spermie vnikla do vajíčka', 'zygota: prvojádra matky a otce', 'zůstaly jen mitochondrie od matky'];
/** Za kolik sekund po přechodu na krok se popisek objeví – až doběhne pohyb, který popisuje (přechody trvají 0,9 s). */
const LABEL_DELAY = [0, 0.8, 0.8, 0.7];

const STEPS = [
  {
    title: 'Vajíčko je plné mitochondrií',
    text: `Zralé vajíčko nese ${FACTS.mtDnaCopiesEgg.text}. Každá mitochondrie má vlastní malou kruhovou DNA.`,
  },
  {
    title: 'Spermie vnese několik desítek svých',
    text: 'Při oplození vnikne do vajíčka celá spermie. Její mitochondrie sedí ve střední části bičíku hned za hlavičkou a je jich jen několik desítek (asi 50–70). U člověka v nich navíc mtDNA skoro není – spermie o ni přijde už při dozrávání.',
  },
  {
    title: 'Otcovy mitochondrie se označí a rozloží',
    text: 'Mitochondrie ze spermie dostanou značku „k likvidaci“ a zárodek je rozloží. Během prvních dnů vývoje z nich téměř vždy nezůstane nic.',
  },
  {
    title: 'Embryo má mtDNA jen po matce',
    text: 'Všechny mitochondrie budoucího dítěte – a tedy i celého jeho těla – pocházejí z vajíčka. Proto se mtDNA dědí jen po matce.',
  },
];

export function MitoFate() {
  const reduced = useReducedMotionPref();
  const stepper = useStepper({ count: STEPS.length, intervalMs: 3800, initial: 0 });
  const step = stepper.index;
  const t = { duration: reduced ? 0 : 0.9, ease: [0.2, 0.7, 0.2, 1] as const };
  // na telefonu je scéna zmenšená skoro na polovinu – popisky zvětši, ať mají aspoň ~9–10 px
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const k = box.width ? Math.min(1.45, Math.max(1, 10 / ((12 * box.width) / 560))) : 1;

  const mom = useMemo(() => {
    const rng = createRng(16569);
    const out: { x: number; y: number; rot: number; k: number }[] = [];
    let guard = 0;
    while (out.length < 64 && guard++ < 4000) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * (EGG.r - 16);
      const x = EGG.x + Math.cos(a) * r;
      const y = EGG.y + Math.sin(a) * r;
      if (Math.hypot(x - EGG.x, y - EGG.y) < 46) continue;
      // volné místo, kudy spermie vnikne a kde pak celá leží: úzké podél bičíku, širší u střední části a hlavičky
      const dy = Math.abs(y - SPERM_Y);
      if (x < SPERM_IN_X - 70 ? dy < 17 : x < SPERM_IN_X + 18 && dy < 26) continue;
      if (out.some((m) => Math.hypot(m.x - x, m.y - y) < 17)) continue;
      out.push({ x, y, rot: rng.int(0, 179), k: out.length });
    }
    return out;
  }, []);

  // spermie: vlevo od vajíčka, pak celá uvnitř
  const spermX = step === 0 ? SPERM_OUT_X : SPERM_IN_X;
  const DAD_REST = [-44, -37, -30, -23, -16];
  const DAD_SPREAD = [
    { dx: -50, dy: -13 },
    { dx: -38, dy: 10 },
    { dx: -27, dy: -6 },
    { dx: -46, dy: 3 },
    { dx: -20, dy: 14 },
  ];

  return (
    <Figure title="Co se stane s mitochondriemi spermie">
      <div className={s.twoCol}>
        <div className="bl-stack">
          <div ref={boxRef}>
            <svg viewBox="0 0 560 318" width="100%" role="img" aria-label={`${STEPS[step].title}. Vajíčko s mitochondriemi od matky a spermie s mitochondriemi od otce.`}>
              {/* obal vajíčka */}
              <circle cx={EGG.x} cy={EGG.y} r={EGG.r + 12} fill="none" strokeWidth={10} style={{ stroke: 'var(--surface-3)' }} />
              <circle cx={EGG.x} cy={EGG.y} r={EGG.r} strokeWidth={2} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
              {mom.map((m) => (
                <ellipse key={m.k} cx={m.x} cy={m.y} rx={6.5} ry={3.3} transform={`rotate(${m.rot} ${m.x} ${m.y})`} style={{ fill: 'var(--origin-mom)', opacity: 0.85 }} />
              ))}
              {/* jádro → dvě prvojádra */}
              <motion.circle
                initial={false}
                animate={{ cx: step >= 2 ? EGG.x - 22 : EGG.x, r: step >= 2 ? 17 : 22 }}
                cy={EGG.y}
                transition={t}
                strokeWidth={2}
                style={{ fill: 'var(--surface)', stroke: 'var(--origin-mom)' }}
              />
              {/* prvojádro otce vznikne z hlavičky spermie a přesune se k prvojádru matky */}
              <motion.circle
                initial={false}
                animate={{
                  opacity: step >= 2 ? 1 : 0,
                  cx: step >= 2 ? EGG.x + 20 : SPERM_IN_X - 6,
                  cy: step >= 2 ? EGG.y : SPERM_Y,
                  r: step >= 2 ? 16 : 9,
                }}
                transition={t}
                strokeWidth={2}
                style={{ fill: 'var(--surface)', stroke: 'var(--origin-dad)' }}
              />
              {/* spermie */}
              <motion.g initial={false} animate={{ x: spermX, y: SPERM_Y }} transition={t}>
                <motion.path
                  d="M -50 0 C -70 -14, -86 14, -104 0 S -138 -12, -156 2"
                  fill="none"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  initial={false}
                  animate={{ opacity: step >= 2 ? 0 : 1 }}
                  transition={t}
                  style={{ stroke: 'var(--ink-3)' }}
                />
                {/* střední část bičíku – po oplození se rozpadne spolu s bičíkem */}
                <motion.rect
                  x={-52}
                  y={-5}
                  width={38}
                  height={10}
                  rx={5}
                  initial={false}
                  animate={{ opacity: step >= 2 ? 0 : 1 }}
                  transition={t}
                  style={{ fill: 'var(--surface-3)' }}
                />
                {DAD_REST.map((rest, i) => (
                  <motion.g
                    key={i}
                    initial={false}
                    animate={{
                      x: step >= 1 ? DAD_SPREAD[i].dx : rest,
                      y: step >= 1 ? DAD_SPREAD[i].dy : i % 2 ? 1.5 : -1.5,
                      scale: step >= 3 ? 0 : 1,
                      opacity: step >= 3 ? 0 : step === 2 ? 0.7 : 1,
                    }}
                    // rozptýlí se, až když je spermie uvnitř
                    transition={{ ...t, delay: reduced ? 0 : (step === 1 ? 0.6 : 0) + i * 0.05 }}
                  >
                    <ellipse rx={5.6} ry={3} style={{ fill: 'var(--origin-dad)' }} />
                    {step === 2 && (
                      <>
                        <circle cx={-6} cy={-4} r={1.8} style={{ fill: 'var(--ink-2)' }} />
                        <circle cx={5} cy={-4.5} r={1.8} style={{ fill: 'var(--ink-2)' }} />
                        <circle cx={0} cy={5} r={1.8} style={{ fill: 'var(--ink-2)' }} />
                      </>
                    )}
                  </motion.g>
                ))}
                <motion.ellipse initial={false} animate={{ opacity: step >= 2 ? 0 : 1 }} transition={t} cx={-6} cy={0} rx={11} ry={7} style={{ fill: 'var(--origin-dad)', stroke: 'var(--ink-2)' }} strokeWidth={1} />
              </motion.g>
              {/* popisky: starý zmizí hned, nový se objeví, až pohyb kroku doběhne */}
              {SCENE_LABELS.map((label, i) => (
                <motion.text
                  key={label}
                  initial={false}
                  animate={{ opacity: step === i ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.3, delay: reduced || step !== i ? 0 : LABEL_DELAY[i] }}
                  x={EGG.x - 10}
                  y={EGG.y + EGG.r + 22 + 12 * k}
                  fontSize={12 * k}
                  textAnchor="middle"
                  style={{ fill: 'var(--ink-2)', fontWeight: 600 }}
                >
                  {label}
                </motion.text>
              ))}
              <motion.text initial={false} animate={{ opacity: step === 0 ? 1 : 0 }} transition={t} x={110} y={SPERM_Y + 24 + 12 * k} fontSize={12 * k} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 600 }}>
                spermie
              </motion.text>
              <motion.g
                initial={false}
                animate={{ opacity: step === 2 ? 1 : 0 }}
                transition={{ duration: reduced ? 0 : 0.3, delay: reduced || step !== 2 ? 0 : 0.5 }}
                aria-hidden="true"
              >
                <path d={`M 238 91 L ${SPERM_IN_X - 62} ${SPERM_Y - 4}`} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />
                <text x={232} y={96 - 13 * k} fontSize={11.5 * k} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
                  otcovy mitochondrie
                </text>
                <text x={232} y={96} fontSize={11.5 * k} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
                  označené k rozložení
                </text>
              </motion.g>
            </svg>
          </div>
          <ul className={s.miniLegend} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
            <li>
              <span className={s.mitoSwatch} style={{ background: 'var(--origin-mom)' }} /> mitochondrie z vajíčka (od matky)
            </li>
            <li>
              <span className={s.mitoSwatch} style={{ background: 'var(--origin-dad)' }} /> mitochondrie ze spermie (od otce)
            </li>
          </ul>
          <StepPlayer stepper={stepper} steps={STEPS} />
        </div>
        <div className="bl-stack">
          <div className={s.stats}>
            <Stat value={formatInt(MITOCHONDRIAL_DNA.lengthBp)} label="párů bází mtDNA" hint={`jaderná DNA: ${FACTS.genomeHaploidBp.text}`} />
            <Stat
              value={String(MITOCHONDRIAL_DNA.genes)}
              label="genů"
              hint={`${MITOCHONDRIAL_DNA.proteinGenes} pro bílkoviny, ${MITOCHONDRIAL_DNA.tRnaGenes} pro tRNA, ${MITOCHONDRIAL_DNA.rRnaGenes} pro rRNA`}
            />
            <Stat value="statisíce" label="kopií mtDNA ve vajíčku" hint={nbsp('zralý oocyt zhruba 100 000–600 000')} />
          </div>
        </div>
      </div>
    </Figure>
  );
}
