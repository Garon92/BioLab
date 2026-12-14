import { useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { isChapterId } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { optionOrder } from './checkOrder';
import { Button } from './controls';
import { Icon } from './Icon';
import { ChapterIdContext, ShellContext, prefersReducedMotion } from './sectionNav';
import s from './SelfCheck.module.css';

export interface CheckQuestion {
  q: ReactNode;
  options: readonly ReactNode[];
  /** index správné možnosti */
  correct: number;
  /** vysvětlení, které se ukáže po odpovědi (správné i špatné) */
  explain: ReactNode;
}

const fromNum = (n: number) => ([2, 3, 4, 7].includes(n) ? `ze ${n}` : `z ${n}`);

/** Odpovědi ukládáme pod původními indexy. Zamíchané pořadí mění jen zobrazení. */
export function SelfCheck({ questions }: { questions: readonly CheckQuestion[] }) {
  const id = useId();
  const chapter = useContext(ChapterIdContext);
  const cover = chapter && isChapterId(chapter) ? chapterCover(chapter) : null;
  const orders = useMemo(() => questions.map((item) => optionOrder(item.q, item.options)), [questions]);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [current, setCurrent] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [review, setReview] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const reveal = useRef<'question' | 'feedback' | null>(null);
  const firstOpen = answers.indexOf(null);
  const complete = firstOpen < 0;
  const right = answers.filter((a, i) => a === questions[i].correct).length;
  const total = questions.length;
  const canRetryMissed = right > 0 && right < total;
  const onEnd = useContext(ShellContext)?.onChapterEnd;

  useEffect(() => {
    if (complete && total && chapter) onEnd?.(chapter);
  }, [chapter, complete, onEnd, total]);

  // Nová otázka převezme fokus. Po odpovědi se jen odkryje vysvětlení, pokud je pod okrajem displeje.
  useLayoutEffect(() => {
    if (!reveal.current) return;
    if (reveal.current === 'question') title.current?.focus({ preventScroll: true });
    const target = reveal.current === 'question' ? title.current : footer.current;
    target?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    reveal.current = null;
  }, [current, answers]);

  function go(index: number) {
    setCurrent(index);
    const previous = answers[index];
    setCursor(previous === null ? 0 : orders[index].indexOf(previous));
    reveal.current = 'question';
  }

  function retry(onlyMissed: boolean) {
    const next = answers.map((a, i) => (onlyMissed && a === questions[i].correct ? a : null));
    setAnswers(next);
    setReview(onlyMissed);
    setCurrent(next.indexOf(null));
    setCursor(0);
    reveal.current = 'question';
  }

  function answer(k: number) {
    if (answers[current] !== null) return;
    reveal.current = 'feedback';
    setCursor(orders[current].indexOf(k));
    setAnswers(answers.map((a, i) => (i === current ? k : a)));
  }

  // Klávesnice: šipky jen přesouvají fokus. Odpověď potvrdí Enter nebo mezerník.
  function onOptionKey(e: KeyboardEvent<HTMLButtonElement>, pos: number) {
    const n = orders[current].length;
    let next;
    switch (e.key) {
      case 'ArrowDown': case 'ArrowRight': next = (pos + 1) % n; break;
      case 'ArrowUp': case 'ArrowLeft': next = (pos + n - 1) % n; break;
      case 'Home': next = 0; break;
      case 'End': next = n - 1; break;
      default: return;
    }
    e.preventDefault();
    setCursor(next);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  }

  if (!total) return null;
  const nextOpen = answers.indexOf(null, current + 1);
  const item = questions[current];
  const selected = answers[current];
  const answered = selected !== null;
  const correct = selected === item.correct;

  return (
    <div className={`bl-check ${s.quiz}`}>
      <div className={s.card} role="region" aria-label="Kvíz">
        <div className={s.prompt}>
          <div className={s.progress}>
            <span id={`${id}-progress`}>{review ? 'Oprava' : 'Otázka'} {current + 1} {fromNum(total)}</span>
            <div className={s.steps} role="group" aria-label="Přejít na otázku">
              {answers.map((a, i) => {
                const state = a === null ? undefined : a === questions[i].correct ? 'right' : 'wrong';
                const label = `Otázka ${i + 1}, ${!state ? 'bez odpovědi' : state === 'right' ? 'správně' : 'chybně'}`;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={label}
                    title={label}
                    data-state={state}
                    aria-current={current === i ? 'step' : undefined}
                    onClick={() => { if (i !== current) go(i); }}
                  >
                    {state ? <Icon name={state === 'right' ? 'check' : 'close'} size={16} strokeWidth={2.5} /> : i + 1}
                  </button>
                );
              })}
            </div>
          </div>
          <h3 ref={title} id={`${id}-q`} aria-describedby={`${id}-progress`} tabIndex={-1}>{item.q}</h3>
          {cover && <img className={s.cover} src={cover} alt="" loading="lazy" />}
        </div>

        <div className={s.body}>
          <p className={s.hint} id={`${id}-hint`}>
            {answered ? 'Tvoje odpověď' : 'Vyber jednu odpověď'}
            {!answered && <span className="visually-hidden"> Mezi možnostmi se pohybuješ šipkami, Enter odpověď vybere.</span>}
          </p>
          <div key={current} className={s.options} role="group" aria-labelledby={`${id}-q`} aria-describedby={`${id}-hint`}>
            {orders[current].map((k, pos) => {
              const state = !answered ? undefined : k === item.correct ? 'right' : k === selected ? 'wrong' : 'dim';
              return (
                <button
                  key={k}
                  type="button"
                  className={`bl-check__opt ${s.option}`}
                  data-state={state}
                  aria-disabled={answered || undefined}
                  aria-pressed={selected === k}
                  tabIndex={pos === cursor ? 0 : -1}
                  onClick={() => answer(k)}
                  onKeyDown={(e) => onOptionKey(e, pos)}
                >
                  <span className={s.letter} aria-hidden="true">{String.fromCharCode(65 + pos)}</span>
                  <span>{item.options[k]}</span>
                  {(state === 'right' || state === 'wrong') && (
                    <span className={s.mark}>
                      <Icon name={state === 'right' ? 'check' : 'close'} size={19} strokeWidth={2.5} />
                      <span className="visually-hidden">{state === 'right' ? 'Správná odpověď' : 'Chybná odpověď'}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div role="status" aria-atomic="true">
            {answered && (
              <div key={current} className={s.feedback}>
                <strong data-state={correct ? 'right' : 'wrong'}>
                  {correct ? 'Správně!' : 'Ne tak docela.'}
                </strong>{' '}
                {!correct && <span className="visually-hidden">Správná odpověď je {item.options[item.correct]}. </span>}
                {item.explain}
              </div>
            )}
            {complete && (
              <p className={s.score}>
                <Icon name={right === total ? 'spark' : 'list'} size={19} />
                {right === total ? 'Vše správně!' : 'Správné odpovědi'} {right} {fromNum(total)}
              </p>
            )}
          </div>
          <div className={s.actions} ref={footer}>
            {complete ? (
              <>
                <Button icon="restart" variant={canRetryMissed ? 'ghost' : 'primary'} onClick={() => retry(false)}>
                  Zkusit znovu
                </Button>
                {canRetryMissed && (
                  <Button variant="primary" onClick={() => retry(true)}>Opravit chyby <Icon name="arrowRight" /></Button>
                )}
              </>
            ) : (
              <>
                {current > 0 && <Button variant="ghost" icon="arrowLeft" onClick={() => go(current - 1)}>Zpět</Button>}
                <Button variant="primary" disabled={!answered} onClick={() => go(nextOpen < 0 ? firstOpen : nextOpen)}>
                  Další otázka <Icon name="arrowRight" />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Na papíře je potřeba zobrazit všechny otázky najednou včetně případných výsledků. */}
      <ol className={s.print}>
        {questions.map((q, i) => (
          <li key={i}>
            <strong>{q.q}</strong>
            <ol type="A">
              {orders[i].map((k) => (
                <li key={k}>
                  {q.options[k]}
                  {answers[i] !== null && (k === q.correct ? ' ✓' : k === answers[i] ? ' ✗' : '')}
                </li>
              ))}
            </ol>
            {answers[i] !== null && <p>{q.explain}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
