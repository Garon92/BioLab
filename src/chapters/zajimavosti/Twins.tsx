import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, StepPlayer, originColor } from '@/components';
import { AUTOSOMES } from '@/lib/genetics/chromosomes';
import { fertilize, founderGenome, makeGamete, siblingSharedFraction, type Chromatid, type Genome } from '@/lib/genetics/meiosis';
import { FACTS } from '@/content/facts';
import { formatPercent, nbsp } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { useReducedMotionPref, useStepper } from '@/lib/hooks';
import s from './zajimavosti.module.css';

const STEPS = [
  {
    title: 'Oplození',
    text: 'Jednovaječná: jedno vajíčko a jedna spermie. Dvojvaječná: v jednom cyklu dozrála dvě vajíčka a každé oplodní jiná spermie.',
  },
  {
    title: 'Zygota',
    text: 'Každá zygota dostane novou kombinaci DNA od matky a od otce (barevné proužky = úseky po jednotlivých prarodičích).',
  },
  {
    title: 'Dělení',
    text: 'Zygota se dělí mitózou – každá buňka zárodku nese kopii stejné DNA.',
  },
  {
    title: 'Jeden zárodek se rozdělí',
    text: 'U jednovaječných se raný zárodek rozdělí na dva. Obě poloviny mají stejnou DNA. Dvojvaječná rostou od začátku zvlášť.',
  },
  {
    title: 'Dvě děti',
    text: 'Jednovaječná mají téměř stejnou DNA a stejné pohlaví. Dvojvaječná sdílejí asi polovinu DNA jako jiní sourozenci a mohou mít různé pohlaví.',
  },
];

const MOM = founderGenome('F', 'mgm', 'mgf');
const DAD = founderGenome('M', 'pgm', 'pgf');
const TOTAL_MB = AUTOSOMES.reduce((a, c) => a + c.lengthMb, 0);

function makeTwins(seed: number) {
  const rng = createRng(seed);
  const mz = fertilize(makeGamete(rng, MOM), makeGamete(rng, DAD));
  const dzA = fertilize(makeGamete(rng, MOM), makeGamete(rng, DAD));
  const dzB = fertilize(makeGamete(rng, MOM), makeGamete(rng, DAD));
  // drobné mutace po rozdělení (polohy v celém genomu 0…1), jiné u každého dvojčete
  const muts = [Array.from({ length: 2 }, () => rng.next()), Array.from({ length: 3 }, () => rng.next())];
  return { mz, dzA, dzB, muts, shared: siblingSharedFraction(dzA, dzB) };
}

/** Celý genom (22 autozomů jedné sady) jako proužek obarvený podle prarodičů. */
function Strip({ chromatids, x, y, w, h = 7 }: { chromatids: readonly Chromatid[]; x: number; y: number; w: number; h?: number }) {
  const gap = 0.8;
  const usable = w - gap * (AUTOSOMES.length - 1);
  let cx = x;
  return (
    <g>
      {AUTOSOMES.map((info, i) => {
        const cw = (info.lengthMb / TOTAL_MB) * usable;
        const x0 = cx;
        cx += cw + gap;
        return chromatids[i].map((seg, j) => (
          <rect key={`${i}-${j}`} x={x0 + seg.start * cw} y={y} width={Math.max(0.3, (seg.end - seg.start) * cw)} height={h} style={{ fill: originColor(seg.origin) }} />
        ));
      })}
    </g>
  );
}

/** Řádek shody: kde mají obě dvojčata úsek po stejném prarodiči. */
function MatchStrip({ a, b, x, y, w, h = 5 }: { a: readonly Chromatid[]; b: readonly Chromatid[]; x: number; y: number; w: number; h?: number }) {
  const gap = 0.8;
  const usable = w - gap * (AUTOSOMES.length - 1);
  let cx = x;
  return (
    <g>
      {AUTOSOMES.map((info, i) => {
        const cw = (info.lengthMb / TOTAL_MB) * usable;
        const x0 = cx;
        cx += cw + gap;
        const cuts = Array.from(new Set([0, 1, ...a[i].map((s2) => s2.start), ...b[i].map((s2) => s2.start)])).sort((p, q) => p - q);
        const originAt = (c: Chromatid, pos: number) => c.find((s2) => pos >= s2.start && pos < s2.end)?.origin ?? c[c.length - 1].origin;
        return cuts.slice(0, -1).map((c0, k) => {
          const c1 = cuts[k + 1];
          const mid = (c0 + c1) / 2;
          const same = originAt(a[i], mid) === originAt(b[i], mid);
          return <rect key={`${i}-${k}`} x={x0 + c0 * cw} y={y} width={Math.max(0.3, (c1 - c0) * cw)} height={h} style={{ fill: same ? 'var(--accent)' : 'var(--surface-3)' }} />;
        });
      })}
    </g>
  );
}

function GenomeBlock({ a, b, y, muts, identical, shared }: { a: Genome; b: Genome; y: number; muts?: number[][]; identical: boolean; shared: number }) {
  const x = 78;
  const w = 248;
  const mom = (g: Genome) => g.autosomes.map((p) => p[0]);
  const dad = (g: Genome) => g.autosomes.map((p) => p[1]);
  const rows: { label: string; el: JSX.Element }[] = [
    { label: 'A od matky', el: <Strip chromatids={mom(a)} x={x} y={0} w={w} /> },
    { label: 'B od matky', el: <Strip chromatids={mom(b)} x={x} y={0} w={w} /> },
    { label: 'shoda', el: <MatchStrip a={mom(a)} b={mom(b)} x={x} y={1} w={w} /> },
    { label: 'A od otce', el: <Strip chromatids={dad(a)} x={x} y={0} w={w} /> },
    { label: 'B od otce', el: <Strip chromatids={dad(b)} x={x} y={0} w={w} /> },
    { label: 'shoda', el: <MatchStrip a={dad(a)} b={dad(b)} x={x} y={1} w={w} /> },
  ];
  return (
    <g transform={`translate(0 ${y})`}>
      {rows.map((r, i) => {
        const ry = i * 12 + (i >= 3 ? 8 : 0);
        return (
          <g key={i} transform={`translate(0 ${ry})`}>
            <text x={x - 6} y={7.5} fontSize={11.5} textAnchor="end" style={{ fill: r.label === 'shoda' ? 'var(--accent)' : 'var(--ink-3)', fontWeight: r.label === 'shoda' ? 700 : 500 }}>
              {r.label}
            </text>
            {r.el}
          </g>
        );
      })}
      {identical &&
        muts?.map((list, twin) =>
          list.map((m, k) => {
            const mx = x + m * w;
            const my = twin === 0 ? -6 : 92;
            return (
              <g key={`${twin}-${k}`}>
                <path d={`M ${mx} ${my} l -3.5 ${twin === 0 ? -6 : 6} h 7 z`} style={{ fill: 'var(--ink)' }} />
              </g>
            );
          }),
        )}
      <text x={x + w} y={identical ? 114 : 106} fontSize={12.5} textAnchor="end" style={{ fill: 'var(--ink)', fontWeight: 700 }}>
        {identical ? (muts ? 'stejná DNA – jen pár nových mutací (▼ u A, ▲ u B)' : 'stejná DNA') : `sdílejí ${formatPercent(shared)} DNA`}
      </text>
    </g>
  );
}

function Egg({ x, y, r = 30 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} strokeWidth={1.6} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />;
}

function Sperm({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M -8 0 C -16 -6, -22 6, -30 0 S -40 -5, -46 1" fill="none" strokeWidth={1.6} strokeLinecap="round" style={{ stroke: 'var(--ink-3)' }} />
      <ellipse cx={-2} cy={0} rx={7} ry={4.5} style={{ fill: 'var(--origin-dad)' }} />
    </g>
  );
}

function Cluster({ x, y, n = 4 }: { x: number; y: number; n?: number }) {
  const pts = n === 4 ? [[-9, -9], [9, -9], [-9, 9], [9, 9]] : [[-12, -6], [0, -12], [12, -6], [-12, 8], [0, 2], [12, 8], [-5, 14], [7, 15]];
  return (
    <g transform={`translate(${x} ${y})`}>
      {pts.map(([dx, dy], i) => (
        <circle key={i} cx={dx} cy={dy} r={n === 4 ? 10 : 8} strokeWidth={1.3} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      ))}
    </g>
  );
}

function Baby({ x, y, sex }: { x: number; y: number; sex: 'F' | 'M' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {sex === 'M' ? (
        <rect x={-15} y={-15} width={30} height={30} rx={3} strokeWidth={1.8} style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }} />
      ) : (
        <circle r={15} strokeWidth={1.8} style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }} />
      )}
      <text y={33} fontSize={13} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 600 }}>
        {sex === 'M' ? 'chlapec' : 'dívka'}
      </text>
    </g>
  );
}

function Lane({ kind, step, data, reduced }: { kind: 'mz' | 'dz'; step: number; data: ReturnType<typeof makeTwins>; reduced: boolean }) {
  const t = { duration: reduced ? 0 : 0.75, ease: [0.2, 0.7, 0.2, 1] as const };
  const fade = (on: boolean) => ({ initial: false as const, animate: { opacity: on ? 1 : 0 }, transition: t });
  const mz = kind === 'mz';
  const a = mz ? data.mz : data.dzA;
  const b = mz ? data.mz : data.dzB;
  const sexA = a.sex;
  const sexB = b.sex;
  const left = 100;
  const right = 240;
  const cy = 60;
  // pozice zárodků podle kroku
  const one = mz && step <= 2;
  return (
    <svg viewBox="0 0 340 272" width="100%" role="img" aria-label={`${mz ? 'Jednovaječná' : 'Dvojvaječná'} dvojčata – ${STEPS[step].title}`}>
      {/* krok 0: vajíčka a spermie */}
      <motion.g {...fade(step === 0)}>
        {mz ? (
          <>
            <Egg x={170} y={cy} />
            <Sperm x={128} y={cy - 8} />
          </>
        ) : (
          <>
            <Egg x={left} y={cy} />
            <Egg x={right} y={cy} />
            <Sperm x={left - 42} y={cy - 8} />
            <Sperm x={right - 42} y={cy - 8} />
          </>
        )}
      </motion.g>
      {/* krok 1: zygota(y) */}
      <motion.g {...fade(step === 1)}>
        {(mz ? [170] : [left, right]).map((x) => (
          <g key={x}>
            <Egg x={x} y={cy} />
            <circle cx={x - 8} cy={cy} r={8} strokeWidth={1.6} style={{ fill: 'var(--surface)', stroke: 'var(--origin-mom)' }} />
            <circle cx={x + 8} cy={cy} r={8} strokeWidth={1.6} style={{ fill: 'var(--surface)', stroke: 'var(--origin-dad)' }} />
          </g>
        ))}
      </motion.g>
      {/* kroky 2–3: dělící se zárodky */}
      {mz ? (
        <>
          <motion.g initial={false} animate={{ x: step >= 3 ? left - 170 : 0, opacity: step === 2 || step === 3 ? 1 : 0 }} transition={t}>
            <Cluster x={170} y={cy} n={step >= 3 ? 4 : 8} />
          </motion.g>
          <motion.g initial={false} animate={{ x: step >= 3 ? right - 170 : 0, opacity: step === 3 ? 1 : 0 }} transition={t}>
            <Cluster x={170} y={cy} n={4} />
          </motion.g>
        </>
      ) : (
        <motion.g {...fade(step === 2 || step === 3)}>
          <Cluster x={left} y={cy} n={step >= 3 ? 8 : 4} />
          <Cluster x={right} y={cy} n={step >= 3 ? 8 : 4} />
        </motion.g>
      )}
      {/* krok 4: děti */}
      <motion.g {...fade(step === 4)}>
        <Baby x={left} y={cy - 6} sex={sexA} />
        <Baby x={right} y={cy - 6} sex={sexB} />
        <text x={left} y={cy - 30} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontWeight: 700 }}>
          A
        </text>
        <text x={right} y={cy - 30} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontWeight: 700 }}>
          B
        </text>
      </motion.g>
      {/* popisek pod zárodky */}
      <text x={170} y={122} fontSize={13.5} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 600 }}>
        {step === 0 ? (mz ? '1 vajíčko + 1 spermie' : '2 vajíčka + 2 spermie') : step === 1 ? (mz ? '1 zygota' : '2 zygoty') : step === 2 ? (one ? '1 zárodek' : '2 zárodky') : step === 3 ? (mz ? 'zárodek se rozdělil' : '2 oddělené zárodky') : mz ? 'stejné pohlaví' : sexA === sexB ? 'tentokrát stejné pohlaví' : 'různé pohlaví'}
      </text>
      {/* DNA */}
      <motion.g {...fade(step >= 1)}>
        {step >= 1 && step < 4 && one && (
          <g>
            <text x={72} y={155} fontSize={11} textAnchor="end" style={{ fill: 'var(--ink-3)' }}>
              od matky
            </text>
            <Strip chromatids={a.autosomes.map((p) => p[0])} x={78} y={148} w={248} />
            <text x={72} y={169} fontSize={11} textAnchor="end" style={{ fill: 'var(--ink-3)' }}>
              od otce
            </text>
            <Strip chromatids={a.autosomes.map((p) => p[1])} x={78} y={162} w={248} />
            <text x={326} y={192} fontSize={12.5} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
              DNA jediné zygoty
            </text>
          </g>
        )}
        {(step === 4 || (!one && step >= 1)) && (
          <GenomeBlock a={a} b={b} y={146} muts={step === 4 ? data.muts : undefined} identical={mz} shared={data.shared} />
        )}
      </motion.g>
    </svg>
  );
}

export function Twins() {
  const reduced = useReducedMotionPref();
  const stepper = useStepper({ count: STEPS.length, intervalMs: 3600, initial: STEPS.length - 1 });
  const [seed, setSeed] = useState(2021);
  const data = useMemo(() => makeTwins(seed), [seed]);
  return (
    <Figure
      title="Jednovaječná a dvojvaječná dvojčata"
      actions={
        <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Jiná dvojčata
        </Button>
      }
      legend={
        <ul className={s.miniLegend} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--origin-mom)' }} /> od babičky z matčiny strany
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--origin-mgf)' }} /> od dědy z matčiny strany
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--origin-pgm)' }} /> od babičky z otcovy strany
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--origin-dad)' }} /> od dědy z otcovy strany
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--accent)' }} /> shoda dvojčat
          </li>
        </ul>
      }
      caption="Proužek = všech 22 autozomů jedné sady za sebou. Pohlavní chromozomy a mitochondriální DNA nejsou zakreslené."
    >
      <div className="bl-stack">
        <div className={s.twinLanes}>
          <div className={s.twinLane}>
            <span className={s.laneTitle}>Jednovaječná</span>
            <Lane kind="mz" step={stepper.index} data={data} reduced={reduced} />
          </div>
          <div className={s.twinLane}>
            <span className={s.laneTitle}>Dvojvaječná</span>
            <Lane kind="dz" step={stepper.index} data={data} reduced={reduced} />
          </div>
        </div>
        <StepPlayer stepper={stepper} steps={STEPS} />
        <div className={s.factGrid}>
          <div className={s.fact}>
            <span className={s.factValue}>{FACTS.mzTwinRate.text.replace(/^asi\s/, '')}</span>
            <span className={s.factLabel}>jednovaječná dvojčata</span>
            <span className={s.factHint}>Všude na světě zhruba stejně často. Proč se zárodek rozdělí, se neví – vypadá to na náhodu.</span>
          </div>
          <div className={s.fact}>
            <span className={s.factValue}>{nbsp('asi 2 až přes 40 z 1 000 porodů')}</span>
            <span className={s.factLabel}>dvojvaječná dvojčata</span>
            <span className={s.factHint}>
              Podle populace: nejméně ve východní Asii, nejvíc v západní Africe. Častější jsou u starších matek a po asistované reprodukci.
            </span>
          </div>
        </div>
      </div>
    </Figure>
  );
}
