import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, ChromosomeGlyph, Figure, Icon, Pill, Segmented } from '@/components';
import { useKeepInPlace, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { solid } from '@/lib/genetics/meiosis';
import { chromosome } from '@/lib/genetics/chromosomes';
import { NOTABLE_GENES } from '@/lib/genetics/genes';
import { alleleSymbol } from '@/lib/genetics/inheritance';
import { formatInt } from '@/lib/format';
import {
  QUIZ_ALLELE_NAME,
  QUIZ_TRAITS,
  QUIZ_TRAIT_LABEL,
  ZYGOSITY_LABEL,
  explain,
  explainVariants,
  makeQuestion,
  phenotypeOptions,
  questionKey,
  quizTrait,
  zygosityExplain,
  type QuizQuestion,
  type QuizTraitId,
  type Zygosity,
} from './quiz';
import { STATUS_TONE } from './Factory';
import s from './dominance.module.css';

const GENE_OF: Record<QuizTraitId, string> = { abo: 'ABO', rh: 'RHD', cf: 'CFTR', hd: 'HTT', colorblind: 'OPN1LW/MW' };

function locusOf(traitId: QuizTraitId) {
  const g = NOTABLE_GENES.find((x) => x.symbol === GENE_OF[traitId]);
  const c = chromosome(g?.chromosome ?? '1');
  return { pos: g ? g.positionMb / c.lengthMb : 0.5, chr: c };
}

/** Alela jako text: u genů na X „X“ s horním indexem. */
function AlleleText({ traitId, allele }: { traitId: QuizTraitId; allele: string }) {
  const trait = quizTrait(traitId);
  if (allele === 'Y') return <>Y</>;
  const sym = alleleSymbol(trait, allele);
  if (trait.mode === 'x-linked') {
    return (
      <>
        X<sup className={s.sup}>{sym}</sup>
      </>
    );
  }
  return <>{sym}</>;
}

function Chromosomes({ q }: { q: QuizQuestion }) {
  const trait = quizTrait(q.traitId);
  const { pos, chr } = locusOf(q.traitId);
  const sym = (a: string) => (a === 'Y' ? null : alleleSymbol(trait, a));
  const L = 92;
  const yLen = (chromosome('Y').lengthMb / chr.lengthMb) * L;
  return (
    <svg viewBox="0 0 120 118" className={s.quizChrom} role="img" aria-label={`Chromozomy s genem ${GENE_OF[q.traitId]}: od matky alela ${sym(q.mom)}, od otce ${q.dad === 'Y' ? 'chromozom Y' : `alela ${sym(q.dad)}`}`}>
      <ChromosomeGlyph chromatids={[solid('mom')]} centromere={chr.centromere} length={L} width={11} x={34} y={8} anchor="top" loci={[{ pos, alleles: [sym(q.mom)] }]} />
      {q.dad === 'Y' ? (
        <ChromosomeGlyph chromatids={[solid('dad')]} centromere={chromosome('Y').centromere} length={yLen} width={11} x={86} y={8} anchor="top" />
      ) : (
        <ChromosomeGlyph chromatids={[solid('dad')]} centromere={chr.centromere} length={L} width={11} x={86} y={8} anchor="top" loci={[{ pos, alleles: [sym(q.dad)] }]} />
      )}
      <text x={34} y={114} fontSize={10} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        {trait.mode === 'x-linked' ? 'X' : `chr. ${chr.id}`}
      </text>
      <text x={86} y={114} fontSize={10} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        {q.dad === 'Y' ? 'Y' : trait.mode === 'x-linked' ? 'X' : `chr. ${chr.id}`}
      </text>
    </svg>
  );
}

function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <p className={s.verdict} data-ok={ok}>
      <Icon name={ok ? 'check' : 'close'} size={16} />
      <span>{children}</span>
    </p>
  );
}

/**
 * Místo pro vysvětlení je vyhrazené už před odpovědí – na výšku nejdelšího, které u vlastnosti může
 * padnout. Po odpovědi ani po dalším genotypu se tak otázky a tlačítka pod ním neposunou.
 */
function VerdictSlot({ texts, children }: { texts: readonly string[]; children: React.ReactNode }) {
  return (
    <div className={s.verdictSlot}>
      {texts.map((t) => (
        <p key={t} className={s.verdict} data-ghost aria-hidden="true">
          <Icon name="check" size={16} />
          <span>{t}</span>
        </p>
      ))}
      {children ?? <p className={s.verdictWait}>Po odpovědi tu uvidíš vysvětlení.</p>}
    </div>
  );
}

type QuizTrait = ReturnType<typeof quizTrait>;
type OptState = 'right' | 'wrong' | 'idle';

/**
 * Volba v kvízu. Místo pro ✓/✗ je vyhrazené vždy (před odpovědí v něm je prázdné kolečko), takže se tlačítko
 * po odpovědi nerozšíří, volby se nezalomí jinak a klepnutá zůstane pod prstem.
 */
function OptButton({ state, disabled, onClick, tabIndex, children }: { state?: OptState; disabled?: boolean; onClick?: () => void; tabIndex?: number; children: ReactNode }) {
  return (
    <Button size="sm" className={s.optBtn} data-state={state} disabled={disabled} onClick={onClick} tabIndex={tabIndex}>
      <span className={s.optMark} aria-hidden="true">
        {state === 'right' ? <Icon name="check" size={14} /> : state === 'wrong' ? <Icon name="close" size={14} /> : null}
      </span>
      {children}
    </Button>
  );
}

/** „A = enzym A · O = nefunkční enzym“ pro alely od matky a od otce (Y = otec dal chromozom Y). */
function alleleLine(trait: QuizTrait, traitId: QuizTraitId, mom: string, dad: string): string {
  const names = [mom, dad]
    .filter((a) => a !== 'Y')
    .map((a) => `${alleleSymbol(trait, a)} = ${QUIZ_ALLELE_NAME[traitId][a] ?? a}`)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(' · ');
  return dad === 'Y' ? `${names} · Y = chromozom Y (tento gen nemá)` : names;
}

/** Všechny podoby popisku pro danou vlastnost – drží výšku nejdelší z nich. */
function alleleLines(trait: QuizTrait, traitId: QuizTraitId): string[] {
  const alleles = Object.keys(QUIZ_ALLELE_NAME[traitId]);
  const dads = trait.mode === 'x-linked' ? [...alleles, 'Y'] : alleles;
  return [...new Set(alleles.flatMap((m) => dads.map((d) => alleleLine(trait, traitId, m, d))))];
}

export function PhenotypeQuiz() {
  const reduced = useReducedMotionPref();
  const rng = useRef(createRng(2024));
  const [traitId, setTraitId] = useState<QuizTraitId>('abo');
  // nový genotyp má jinak dlouhé popisky nad tlačítky – „Další genotyp“ / „Vynulovat skóre“ zůstanou pod prstem
  const keep = useKeepInPlace();
  const [q, setQ] = useState<QuizQuestion>(() => makeQuestion(rng.current, 'abo'));
  const [zyg, setZyg] = useState<Zygosity | null>(null);
  const [pheno, setPheno] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [round, setRound] = useState(0);
  const trait = quizTrait(q.traitId);
  // všechny sady možností otázky na fenotyp pro tuto vlastnost (u genu na X se liší podle pohlaví)
  const phenoVariants = useMemo(() => {
    const t = quizTrait(q.traitId);
    const sets = [phenotypeOptions(t, 'F'), phenotypeOptions(t, 'M')];
    const key = (o: typeof sets[number]) => o.map((p) => p.labelCs).join('|');
    return sets.filter((o, i) => sets.findIndex((x) => key(x) === key(o)) === i);
  }, [q.traitId]);
  const phenoLabels = useMemo(() => [...new Set(phenoVariants.flat().map((p) => p.labelCs))], [phenoVariants]);

  const next = (t: QuizTraitId = traitId) => {
    const nq = makeQuestion(rng.current, t, questionKey(q));
    setQ(nq);
    setZyg(null);
    setPheno(null);
    setRound((r) => r + 1);
  };
  const changeTrait = (t: QuizTraitId) => {
    setTraitId(t);
    next(t);
  };
  const answerZyg = (z: Zygosity) => {
    if (zyg) return;
    setZyg(z);
    setScore((sc) => ({ right: sc.right + (z === q.zygosity ? 1 : 0), total: sc.total + 1 }));
  };
  const answerPheno = (id: string) => {
    if (pheno) return;
    setPheno(id);
    setScore((sc) => ({ right: sc.right + (id === q.phenotype.id ? 1 : 0), total: sc.total + 1 }));
  };
  const done = zyg !== null && pheno !== null;
  const why = useMemo(() => explain(q.traitId, q.genotype, q.sex), [q]);
  const zygTexts = useMemo(() => q.zygosityOptions.map(zygosityExplain), [q.zygosityOptions]);
  const whyTexts = useMemo(() => explainVariants(q.traitId), [q.traitId]);
  const person = trait.mode === 'x-linked' ? (q.sex === 'M' ? ' · muž' : ' · žena') : '';

  return (
    <Figure
      title="Urči fenotyp"
      actions={
        <span className={s.score} aria-live="polite">
          Správně <strong className="tabular">{formatInt(score.right)}</strong> z <span className="tabular">{formatInt(score.total)}</span>
        </span>
      }
    >
      <div className={s.quiz}>
        <Segmented label="Vlastnost" value={traitId} onChange={changeTrait} options={QUIZ_TRAITS.map((t) => ({ value: t, label: QUIZ_TRAIT_LABEL[t] }))} />
        <div className={s.quizGrid}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={round}
              className={s.quizCard}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: reduced ? 0 : 0.25 }}
            >
              <span className={s.kicker}>
                {trait.nameCs}
                {person}
              </span>
              <div className={s.quizGeno}>
                <Chromosomes q={q} />
                <div className={s.quizLetters}>
                  <span className={s.quizAllele} data-origin="mom">
                    <span className={s.quizAlleleSym}>
                      <AlleleText traitId={q.traitId} allele={q.mom} />
                    </span>
                    <span className={s.quizAlleleFrom}>od matky</span>
                  </span>
                  <span className={s.quizAllele} data-origin="dad">
                    <span className={s.quizAlleleSym}>
                      <AlleleText traitId={q.traitId} allele={q.dad} />
                    </span>
                    <span className={s.quizAlleleFrom}>od otce</span>
                  </span>
                </div>
              </div>
              {/* popisek alel má podle genotypu jeden nebo dva řádky: všechny možné podoby leží v jedné buňce,
                  takže otázky a tlačítka pod ním při dalším genotypu neposkočí */}
              <div className={s.quizNamesBox}>
                {alleleLines(trait, q.traitId).map((line) => (
                  <p key={line} className={s.quizAlleleNames} data-ghost aria-hidden="true">
                    {line}
                  </p>
                ))}
                <p className={s.quizAlleleNames}>{alleleLine(trait, q.traitId, q.mom, q.dad)}</p>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className={s.quizQuestions}>
            <div className={s.quizQ}>
              <span className={s.quizQTitle}>1. Homozygot, nebo heterozygot?</span>
              <div className={s.quizOpts}>
                {q.zygosityOptions.map((z) => {
                  const state = zyg === null ? undefined : z === q.zygosity ? 'right' : z === zyg ? 'wrong' : 'idle';
                  return (
                    <OptButton key={z} state={state} disabled={zyg !== null && state === 'idle'} onClick={() => answerZyg(z)}>
                      {ZYGOSITY_LABEL[z]}
                    </OptButton>
                  );
                })}
              </div>
              <VerdictSlot texts={zygTexts}>{zyg && <Verdict ok={zyg === q.zygosity}>{zygosityExplain(q.zygosity)}</Verdict>}</VerdictSlot>
            </div>
            <div className={s.quizQ}>
              <span className={s.quizQTitle}>2. Jaký bude fenotyp?</span>
              {/* možnosti se u genu na X liší podle pohlaví (barvoslepý / barvoslepá, přenašečka): všechny sady leží
                  v jedné buňce, blok drží výšku té delší a další genotyp nic pod ním neposune */}
              <div className={s.quizOptsBox}>
                {phenoVariants.map((opts) => (
                  <div key={opts.map((p) => p.labelCs).join('|')} className={s.quizOpts} data-ghost aria-hidden="true">
                    {opts.map((p) => (
                      <OptButton key={p.id} tabIndex={-1}>
                        {p.labelCs}
                      </OptButton>
                    ))}
                  </div>
                ))}
                <div className={s.quizOpts}>
                  {q.options.map((p) => {
                    const state = pheno === null ? undefined : p.id === q.phenotype.id ? 'right' : p.id === pheno ? 'wrong' : 'idle';
                    return (
                      <OptButton key={p.id} state={state} disabled={pheno !== null && state === 'idle'} onClick={() => answerPheno(p.id)}>
                        {p.labelCs}
                      </OptButton>
                    );
                  })}
                </div>
              </div>
              <VerdictSlot texts={whyTexts}>{pheno && <Verdict ok={pheno === q.phenotype.id}>{why}</Verdict>}</VerdictSlot>
            </div>
            <div className={s.quizFoot} onClickCapture={(e) => keep((e.target as Element).closest('button'))}>
              {/* výsledek drží místo i před odpovědí (neviditelný): po vynulování nebo další otázce
                  patička nezmění výšku a tlačítka pod prstem neposkočí */}
              <span className={s.quizResult} data-off={!done || undefined} aria-hidden={!done || undefined}>
                Fenotyp:{' '}
                {/* štítek drží šířku nejdelšího fenotypu vlastnosti, takže se patička zalomí pokaždé stejně */}
                <span className={s.quizResultPill}>
                  {phenoLabels.map((l) => (
                    <span key={l} data-ghost aria-hidden="true">
                      <Pill>{l}</Pill>
                    </span>
                  ))}
                  <Pill tone={STATUS_TONE[q.phenotype.status]}>{q.phenotype.labelCs}</Pill>
                </span>
              </span>
              <Button reserve={['Další genotyp', 'Jiný genotyp']} variant={done ? 'primary' : 'secondary'} icon="shuffle" onClick={() => next()}>
                {done ? 'Další genotyp' : 'Jiný genotyp'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon="restart"
                onClick={() => {
                  rng.current = createRng(randomSeed());
                  setScore({ right: 0, total: 0 });
                  next();
                }}
              >
                Vynulovat skóre
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}
