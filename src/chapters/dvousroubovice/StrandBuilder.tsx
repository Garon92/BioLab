import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented, SequenceView } from '@/components';
import { BASES, DNA_BASES, cleanDna, complement, complementBase, isDnaBase, reverseComplement, type DnaBase } from '@/lib/genetics/dna';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { randomSeed } from '@/lib/random';
import { BUILDER_DEFAULT, BUILDER_MAX, countBases, duplexCounts, evaluatePair, isCorrectAnswer, makeQuiz, randomSequence } from './logic';
import s from './dvousroubovice.module.css';

type Mode = 'build' | 'quiz';

interface BottomCell {
  base: DnaBase | null;
  state: 'auto' | 'given' | 'blank' | 'right';
}

function rowsFor(n: number, width: number, cell: number): number[][] {
  const perMax = Math.max(4, Math.floor((width - 60) / cell));
  const rows = Math.max(1, Math.ceil(n / perMax));
  const per = Math.ceil(n / rows);
  const out: number[][] = [];
  for (let i = 0; i < n; i += per) out.push(Array.from({ length: Math.min(per, n - i) }, (_, k) => i + k));
  return out;
}

/** Dvě vlákna nad sebou: horní 5′→3′, spodní 3′→5′, mezi nimi vodíkové můstky. */
function DuplexRows({
  top,
  cells,
  active,
  shake,
  onBlank,
  reduced,
}: {
  top: string;
  cells: BottomCell[];
  active?: number | null;
  shake?: { i: number; n: number } | null;
  onBlank?: (i: number) => void;
  reduced: boolean;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const rows = rowsFor(top.length, size.width || 640, 36);
  return (
    <div ref={ref} className={s.duplex}>
      {top.length === 0 && <p className={s.duplexEmpty}>Přidej báze tlačítky nebo je napiš do pole.</p>}
      {rows.map((row, r) => (
        <div key={r} className={s.duplexRow}>
          <span className={s.duplexEnds} aria-hidden="true">
            <span>{r === 0 ? '5′' : ''}</span>
            <span>{r === 0 ? '3′' : ''}</span>
          </span>
          {row.map((i) => {
            const b = top[i] as DnaBase;
            const cell = cells[i];
            const bonds = BASES[b].hBonds;
            const showBonds = cell.base !== null;
            return (
              <div key={i} className={s.duplexCol}>
                <motion.span
                  key={`t-${i}-${b}`}
                  className={s.bigChip}
                  data-base={b}
                  initial={reduced ? false : { opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {b}
                </motion.span>
                <span className={s.bondTicksBig} data-n={bonds} data-hidden={!showBonds || undefined} aria-hidden="true">
                  <i />
                  <i />
                  {bonds === 3 && <i />}
                </span>
                {cell.base !== null ? (
                  <motion.span
                    key={`b-${i}-${cell.base}`}
                    className={s.bigChip}
                    data-base={cell.base}
                    data-state={cell.state}
                    initial={reduced ? false : { opacity: 0, y: 16, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.3, delay: cell.state === 'auto' ? 0.12 : 0 }}
                  >
                    {cell.base}
                  </motion.span>
                ) : (
                  <motion.button
                    type="button"
                    key={`blank-${i}-${shake?.i === i ? shake.n : 0}`}
                    className={s.blankChip}
                    data-active={active === i || undefined}
                    aria-label={`Doplň bázi proti ${BASES[b].nameCs} (pozice ${i + 1})`}
                    aria-pressed={active === i}
                    onClick={() => onBlank?.(i)}
                    animate={shake?.i === i && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    ?
                  </motion.button>
                )}
              </div>
            );
          })}
          <span className={s.duplexEnds} aria-hidden="true">
            <span>{r === rows.length - 1 ? '3′' : ''}</span>
            <span>{r === rows.length - 1 ? '5′' : ''}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function BasePad({ onBase, disabled }: { onBase: (b: DnaBase) => void; disabled?: boolean }) {
  return (
    <div className={s.basePad} role="group" aria-label="Přidat bázi">
      {DNA_BASES.map((b) => (
        <button key={b} type="button" className={s.baseBtn} data-base={b} disabled={disabled} onClick={() => onBase(b)} aria-label={`${b} – ${BASES[b].nameCs}`}>
          <span>{b}</span>
          <small>{BASES[b].nameCs}</small>
        </button>
      ))}
    </div>
  );
}

const ORDER: DnaBase[] = ['A', 'T', 'G', 'C'];

function ChargaffPanel({ top }: { top: string }) {
  const one = countBases(top);
  const both = duplexCounts(top);
  const max = Math.max(1, ...ORDER.map((b) => both[b]));
  const row = (counts: Record<DnaBase, number>, b: DnaBase) => (
    <div key={b} className={s.cgRow}>
      <span className={s.cgLetter} data-base={b}>
        {b}
      </span>
      <span className={s.cgBarTrack}>
        <motion.span className={s.cgBar} data-base={b} animate={{ width: `${(counts[b] / max) * 100}%` }} transition={{ duration: 0.3 }} />
      </span>
      <span className={s.cgNum}>{counts[b]}</span>
    </div>
  );
  const col = (counts: Record<DnaBase, number>, title: string, pairs: boolean) => (
    <div className={s.cgCol}>
      <span className={s.cgTitle}>{title}</span>
      {[
        ['A', 'T'],
        ['G', 'C'],
      ].map(([a, b]) => (
        <div key={a} className={s.cgPair}>
          <div className={s.cgPairRows}>
            {row(counts, a as DnaBase)}
            {row(counts, b as DnaBase)}
          </div>
          <span className={s.cgEq} data-ok={(pairs && counts[a as DnaBase] === counts[b as DnaBase]) || undefined} aria-hidden="true">
            {pairs ? '=' : counts[a as DnaBase] === counts[b as DnaBase] ? '=' : '≠'}
          </span>
        </div>
      ))}
    </div>
  );
  return (
    <div className={s.chargaff}>
      {col(one, 'Jen horní vlákno', false)}
      {col(both, 'Obě vlákna dohromady', true)}
      <p className={s.cgNote}>
        V obou vláknech dohromady je vždy <strong>A = T</strong> ({both.A}) a <strong>G = C</strong> ({both.G}) – každé A má proti sobě T a každé G
        má proti sobě C. V jednom vlákně to platit nemusí.
      </p>
    </div>
  );
}

function hintFor(top: DnaBase, answer: DnaBase): string {
  const ev = evaluatePair(top, answer);
  if (ev.verdict === 'too-wide') return `${answer} a ${top} jsou dva puriny – na příčku moc široké.`;
  if (ev.verdict === 'too-narrow') return `${answer} a ${top} jsou dva pyrimidiny – na sebe nedosáhnou.`;
  return `Šířka by seděla, ale vodíkové můstky mezi ${top} a ${answer} nesedí.`;
}

function QuizMode({ reduced }: { reduced: boolean }) {
  const [seed, setSeed] = useState(20250);
  const quiz = useMemo(() => makeQuiz(seed, 10, 4), [seed]);
  const [answers, setAnswers] = useState<Record<number, DnaBase>>({});
  const [active, setActive] = useState<number | null>(quiz.blanks[0]);
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'good' | 'bad'; text: string }>({
    tone: 'info',
    text: 'Klikni na otazník a doplň bázi, která do páru patří. Můžeš psát i na klávesnici.',
  });
  const shakeN = useRef(0);

  useEffect(() => {
    setAnswers({});
    setActive(quiz.blanks[0]);
    setShake(null);
  }, [quiz]);

  const remaining = quiz.blanks.filter((i) => answers[i] === undefined);
  const done = remaining.length === 0;

  const cells: BottomCell[] = quiz.top.split('').map((b, i) => {
    if (quiz.blanks.includes(i)) return answers[i] ? { base: answers[i], state: 'right' } : { base: null, state: 'blank' };
    return { base: complementBase(b as DnaBase), state: 'given' };
  });

  const answer = (b: DnaBase) => {
    if (active === null || answers[active] !== undefined) return;
    const t = quiz.top[active] as DnaBase;
    if (isCorrectAnswer(quiz.top, active, b)) {
      const next = { ...answers, [active]: b };
      setAnswers(next);
      setScore((sc) => ({ ...sc, right: sc.right + 1 }));
      const left = quiz.blanks.filter((i) => next[i] === undefined);
      setActive(left.find((i) => i > active) ?? left[0] ?? null);
      setFeedback(
        left.length === 0
          ? { tone: 'good', text: 'Hotovo – celé druhé vlákno sedí. Dej si další úlohu.' }
          : { tone: 'good', text: `Správně: proti ${t} patří ${b} (${BASES[t].hBonds} vodíkové můstky).` },
      );
    } else {
      shakeN.current += 1;
      setShake({ i: active, n: shakeN.current });
      setScore((sc) => ({ ...sc, wrong: sc.wrong + 1 }));
      setFeedback({ tone: 'bad', text: `${b} proti ${t} nepatří. ${hintFor(t, b)} Zkus to znovu.` });
    }
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toUpperCase();
    if (isDnaBase(k) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      answer(k);
    }
  };

  return (
    <div className={s.builderBody} onKeyDown={onKey}>
      <DuplexRows top={quiz.top} cells={cells} active={active} shake={shake} onBlank={(i) => setActive(i)} reduced={reduced} />
      <div className={s.quizBar}>
        <BasePad onBase={answer} disabled={done} />
        <div className={s.quizScore}>
          <span>
            Správně <strong className="tabular">{score.right}</strong>
          </span>
          <span>
            Chyby <strong className="tabular">{score.wrong}</strong>
          </span>
          <Button size="sm" icon="shuffle" variant={done ? 'primary' : 'secondary'} onClick={() => setSeed(randomSeed())}>
            Nová úloha
          </Button>
        </div>
      </div>
      <p className={s.feedback} data-tone={feedback.tone} aria-live="polite">
        {feedback.text}
      </p>
    </div>
  );
}

function BuildMode({ reduced }: { reduced: boolean }) {
  const [top, setTop] = useState(BUILDER_DEFAULT);
  const [invalid, setInvalid] = useState(false);
  const full = top.length >= BUILDER_MAX;
  const cells: BottomCell[] = top.split('').map((b) => ({ base: complementBase(b as DnaBase), state: 'auto' }));
  const rc = reverseComplement(top);

  return (
    <div className={s.builderBody}>
      <div className={s.builderInput}>
        <BasePad onBase={(b) => setTop((t) => (t + b).slice(0, BUILDER_MAX))} disabled={full} />
        <div className={s.builderTools}>
          <Button size="sm" icon="arrowLeft" onClick={() => setTop((t) => t.slice(0, -1))} disabled={top.length === 0}>
            Smazat
          </Button>
          <Button size="sm" icon="close" variant="ghost" onClick={() => setTop('')} disabled={top.length === 0}>
            Vymazat
          </Button>
          <Button size="sm" icon="dice" onClick={() => setTop(randomSequence(randomSeed(), 12))}>
            Náhodně
          </Button>
        </div>
        <label className={s.seqField}>
          <span>Nebo napiš horní vlákno (5′→3′)</span>
          <input
            type="text"
            value={top}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            inputMode="text"
            maxLength={BUILDER_MAX + 10}
            onChange={(e) => {
              const raw = e.target.value;
              const compact = raw.replace(/\s+/g, '');
              const clean = cleanDna(raw);
              setInvalid(clean.length !== compact.length || clean.length > BUILDER_MAX);
              setTop(clean.slice(0, BUILDER_MAX));
            }}
            aria-describedby="dh-seq-hint"
          />
          <small id="dh-seq-hint" data-warn={invalid || full || undefined}>
            {invalid ? 'Jen písmena A, C, G a T (U se změní na T).' : full ? `Nejvýš ${BUILDER_MAX} bází.` : `${top.length} / ${BUILDER_MAX} bází`}
          </small>
        </label>
      </div>
      <DuplexRows top={top} cells={cells} reduced={reduced} />
      {top.length > 0 && (
        <div className={s.readout}>
          <span className={s.readoutLabel}>Spodní vlákno zapsané od jeho 5′ konce:</span>
          <SequenceView seq={rc} variant="text" startLabel="5′" endLabel="3′" label={`Spodní vlákno 5′→3′: ${rc}`} />
          <span className={s.readoutHint}>
            Sekvence se zapisují vždy od 5′ ke 3′, proto se spodní vlákno čte pozpátku: <span className="mono">{complement(top)}</span> →{' '}
            <span className="mono">{rc}</span>
          </span>
        </div>
      )}
      {top.length > 0 && <ChargaffPanel top={top} />}
    </div>
  );
}

export function StrandBuilder() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<Mode>('build');
  return (
    <Figure
      title="Postav druhé vlákno"
      actions={
        <Segmented
          label="Režim"
          hideLabel
          value={mode}
          onChange={setMode}
          options={[
            { value: 'build', label: 'Stavím' },
            { value: 'quiz', label: 'Kvíz: doplň báze' },
          ]}
        />
      }
    >
      {mode === 'build' ? <BuildMode reduced={reduced} /> : <QuizMode reduced={reduced} />}
    </Figure>
  );
}
