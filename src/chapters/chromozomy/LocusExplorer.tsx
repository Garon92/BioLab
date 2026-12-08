import { useState } from 'react';
import { AnimatePresence, motion, type MotionProps } from 'framer-motion';
import { Button, ChapterLink, ChromosomeGlyph, Figure, GenotypeLabel, Pill, Segmented, Term } from '@/components';
import { genotypeParts, STATUS_LABEL, type Status } from '@/lib/genetics/inheritance';
import { solid } from '@/lib/genetics/meiosis';
import { useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { LOCUS_GENES, locusGene, type LocusGeneId } from './data';
import s from './chromozomy.module.css';

type Choice = { mom: string; dad: string };
type Pop = Pick<MotionProps, 'initial' | 'animate' | 'transition'>;

const VB_W = 300;
const VB_H = 300;
const TOP = 34;
const LEN = 226;
const CW = 20;
const X_MOM = 95;
const X_DAD = 205;

const STATUS_TONE: Record<Status, 'good' | 'warn' | 'bad' | undefined> = {
  neutral: undefined,
  healthy: 'good',
  carrier: 'warn',
  affected: 'bad',
};

export function LocusExplorer() {
  const reduced = useReducedMotionPref();
  const [geneId, setGeneId] = useState<LocusGeneId>('ABO');
  const [picks, setPicks] = useState<Record<LocusGeneId, Choice>>(
    () => Object.fromEntries(LOCUS_GENES.map((g) => [g.id, { mom: g.defaultMom, dad: g.defaultDad }])) as Record<LocusGeneId, Choice>,
  );
  const g = locusGene(geneId);
  const { mom, dad } = picks[geneId];
  const c = g.chromosome;
  const trait = g.trait;
  const phen = trait.phenotype([mom, dad], 'F');
  const homo = mom === dad;
  const yLocus = TOP + (g.positionMb / c.lengthMb) * LEN;
  const sym = (id: string) => trait.alleles.find((a) => a.id === id)?.symbol ?? id;

  const set = (which: keyof Choice, value: string) => setPicks((p) => ({ ...p, [geneId]: { ...p[geneId], [which]: value } }));
  const cycle = (which: keyof Choice) => {
    const ids = trait.alleles.map((a) => a.id);
    const cur = picks[geneId][which];
    set(which, ids[(ids.indexOf(cur) + 1) % ids.length]);
  };
  const shuffle = () => {
    const rng = createRng(randomSeed());
    const ids = trait.alleles.map((a) => a.id);
    let next = { mom: rng.pick(ids), dad: rng.pick(ids) };
    for (let k = 0; k < 6 && next.mom === mom && next.dad === dad; k++) next = { mom: rng.pick(ids), dad: rng.pick(ids) };
    setPicks((p) => ({ ...p, [geneId]: next }));
  };

  const alleleOptions = trait.alleles.map((a) => ({ value: a.id, label: a.symbol, title: a.nameCs }));
  const tone = STATUS_TONE[phen.status];
  const pop: Pop = { initial: { scale: reduced ? 1 : 0.5, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: reduced ? 0 : 0.3, ease: [0.2, 0.7, 0.2, 1] as const } };

  return (
    <Figure
      title="Lokus a alely"
      actions={
        <Button size="sm" icon="dice" onClick={shuffle}>
          Náhodné alely
        </Button>
      }
    >
      <div className={s.locus}>
        <div className={s.locusTop}>
          <Segmented
            label="Gen"
            value={geneId}
            onChange={setGeneId}
            options={LOCUS_GENES.map((x) => ({ value: x.id, label: x.id, title: x.trait.nameCs }))}
          />
          <p className={s.locusSub}>
            <strong>{trait.nameCs}</strong> · chromozom {c.id} · lokus <span className="mono">{g.band}</span>
          </p>
        </div>

        <div className={s.locusGrid}>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className={s.locusSvg} role="img" aria-label={`Homologní chromozomy ${c.id}: od matky alela ${sym(mom)}, od otce alela ${sym(dad)} v lokusu ${g.band}`}>
            <text x={X_MOM} y={16} textAnchor="middle" fontSize={12} className={s.locusHead}>
              od matky
            </text>
            <text x={X_DAD} y={16} textAnchor="middle" fontSize={12} className={s.locusHead}>
              od otce
            </text>
            <AnimatePresence initial={false}>
              <motion.g
                key={c.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.3 }}
              >
                <ChromosomeGlyph chromatids={[solid('mom')]} centromere={c.centromere} length={LEN} width={CW} x={X_MOM} y={TOP} anchor="top" bands={`chr${c.id}`} />
                <ChromosomeGlyph chromatids={[solid('dad')]} centromere={c.centromere} length={LEN} width={CW} x={X_DAD} y={TOP} anchor="top" bands={`chr${c.id}`} />
                <text x={(X_MOM + X_DAD) / 2} y={TOP + LEN + 26} textAnchor="middle" fontSize={12} className={s.locusFoot}>
                  pár chromozomů {c.id}
                </text>
              </motion.g>
            </AnimatePresence>

            <motion.g initial={false} animate={{ y: yLocus }} transition={{ duration: reduced ? 0 : 0.45, ease: [0.2, 0.7, 0.2, 1] }}>
              {/* lokus na obou homolozích; když alela znamená chybějící gen (RHD d), je místo prázdné */}
              {(
                [
                  [X_MOM, mom],
                  [X_DAD, dad],
                ] as const
              ).map(([x, allele]) =>
                allele === g.absent ? (
                  <rect
                    key={x}
                    x={x - CW / 2 - 3}
                    y={-3.5}
                    width={CW + 6}
                    height={7}
                    rx={2}
                    strokeWidth={1.3}
                    strokeDasharray="2.5 2"
                    style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }}
                  />
                ) : (
                  <rect
                    key={x}
                    x={x - CW / 2 - 3}
                    y={-3.5}
                    width={CW + 6}
                    height={7}
                    rx={2}
                    strokeWidth={1.5}
                    style={{ fill: 'var(--highlight)', stroke: 'var(--ink)' }}
                  />
                ),
              )}
              <line x1={X_MOM + CW / 2 + 4} x2={X_DAD - CW / 2 - 4} y1={0} y2={0} strokeWidth={1.2} strokeDasharray="4 3" style={{ stroke: 'var(--ink-2)' }} />
              <text x={(X_MOM + X_DAD) / 2} y={-7} textAnchor="middle" fontSize={12} className={s.locusName}>
                lokus {g.id}
              </text>
              <text x={(X_MOM + X_DAD) / 2} y={16} textAnchor="middle" fontSize={11} className={s.locusBand}>
                {g.band}
              </text>

              {/* alely */}
              <AlleleChip x={35} label={sym(mom)} origin="mom" onClick={() => cycle('mom')} pop={pop} />
              <line x1={57} x2={X_MOM - CW / 2 - 4} y1={0} y2={0} strokeWidth={1.4} style={{ stroke: 'var(--origin-mom)' }} />
              <AlleleChip x={265} label={sym(dad)} origin="dad" onClick={() => cycle('dad')} pop={pop} />
              <line x1={X_DAD + CW / 2 + 4} x2={243} y1={0} y2={0} strokeWidth={1.4} style={{ stroke: 'var(--origin-dad)' }} />
            </motion.g>
          </svg>

          <div className={s.locusPanel}>
            <div className={s.alleleRow}>
              <Segmented label="Alela od matky" value={mom} onChange={(v) => set('mom', v)} options={alleleOptions} />
              <Segmented label="Alela od otce" value={dad} onChange={(v) => set('dad', v)} options={alleleOptions} />
            </div>
            <ul className={s.alleleList}>
              {trait.alleles.map((a) => (
                <li key={a.id}>
                  <span className={s.alleleSym}>{a.symbol}</span>
                  <span>
                    {a.nameCs} <span className={s.alleleRole}>– {a.roleCs}</span>
                  </span>
                </li>
              ))}
            </ul>

            <div className={s.result} aria-live="polite">
              <div className={s.resultRow}>
                <span className={s.resultLabel}>Genotyp</span>
                <span className={s.resultValue}>
                  <GenotypeLabel parts={genotypeParts(trait, [mom, dad], 'F')} />
                  <span className={s.zyg}>{homo ? 'homozygot – dvě stejné alely' : 'heterozygot – dvě různé alely'}</span>
                </span>
              </div>
              <div className={s.resultRow}>
                <span className={s.resultLabel}>Fenotyp</span>
                <span className={s.resultValue}>
                  <motion.strong key={phen.id} className={s.phen} {...pop}>
                    {phen.labelCs}
                  </motion.strong>
                  {/* stavový štítek, jen když neopakuje text fenotypu („zdravý“, „zdravý přenašeč“) */}
                  {tone && !phen.labelCs.includes(STATUS_LABEL[phen.status]) && <Pill tone={tone}>{STATUS_LABEL[phen.status]}</Pill>}
                </span>
              </div>
              <p className={s.explain}>{g.explain(mom, dad)}</p>
            </div>

            <p className={s.dnaNote}>
              <strong>Čím se alely liší v DNA:</strong> {g.dnaCs}
            </p>
            <p className={s.locusLink}>
              Proč se jedna alela prosadí a druhá ne, vysvětluje kapitola <ChapterLink to="dominance" />. Pojmy <Term id="homozygot">homozygot</Term> a{' '}
              <Term id="heterozygot">heterozygot</Term> najdeš i ve slovníčku.
            </p>
          </div>
        </div>
      </div>
    </Figure>
  );
}

function AlleleChip({
  x,
  label,
  origin,
  onClick,
  pop,
}: {
  x: number;
  label: string;
  origin: 'mom' | 'dad';
  onClick: () => void;
  pop: Pop;
}) {
  return (
    <g onClick={onClick} style={{ cursor: 'pointer' }} aria-hidden="true">
      <rect x={x - 22} y={-17} width={44} height={34} rx={9} strokeWidth={2.2} style={{ fill: 'var(--surface)', stroke: origin === 'mom' ? 'var(--origin-mom)' : 'var(--origin-dad)' }} />
      <AnimatePresence initial={false}>
        <motion.text
          key={label}
          x={x}
          y={6.5}
          textAnchor="middle"
          fontSize={19}
          className={s.chipText}
          {...pop}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          {label}
        </motion.text>
      </AnimatePresence>
    </g>
  );
}
