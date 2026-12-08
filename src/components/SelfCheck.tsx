import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { optionOrder } from './checkOrder';
import { Button } from './controls';
import { Icon } from './Icon';

export interface CheckQuestion {
  q: ReactNode;
  options: readonly ReactNode[];
  /** index správné možnosti */
  correct: number;
  /** vysvětlení, které se ukáže po odpovědi (správné i špatné) */
  explain: ReactNode;
}

/** „ze 3“, „z 5“ – předložka podle výslovnosti čísla */
const fromNum = (n: number) => (n === 2 || n === 3 || n === 4 || n === 7 ? `ze ${n}` : `z ${n}`);

/**
 * „Ověř si“: pár otázek na konci kapitoly. Po kliknutí na odpověď se ukáže, jestli je správná,
 * a vysvětlení – i u správné, ať si čtenář ověří proč. Odpověď na otázku jde dát jen jednou,
 * „Zkusit znovu“ začne od začátku.
 */
export function SelfCheck({ questions }: { questions: readonly CheckQuestion[] }) {
  const baseId = useId();
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const done = answers.filter((a) => a !== null).length;
  const right = answers.filter((a, i) => a === questions[i].correct).length;
  const answer = (i: number, k: number) => setAnswers((prev) => (prev[i] !== null ? prev : prev.map((v, j) => (j === i ? k : v))));
  // možnosti v zamíchaném pořadí (správná odpověď jinak často stála uprostřed); odpovědi se dál
  // ukládají jako původní index, pořadí na obrazovce je „pos“
  const orders = useMemo(() => questions.map((item) => optionOrder(item.q, item.options)), [questions]);
  // klávesnice: každá otázka je jedna zastávka Tabu, mezi odpověďmi šipky; vybírá až Enter nebo
  // mezerník – samotný pohyb šipkami nic neprozradí
  const [rove, setRove] = useState<number[]>(() => questions.map(() => 0));
  const onOptKey = (i: number, pos: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = questions[i].options.length;
    const next =
      e.key === 'ArrowDown' || e.key === 'ArrowRight'
        ? (pos + 1) % n
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
          ? (pos - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    setRove((prev) => prev.map((v, j) => (j === i ? next : v)));
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="bl-check">
      <span id={`${baseId}-hint`} className="visually-hidden">
        Mezi odpověďmi se pohybuješ šipkami, Enter odpověď vybere.
      </span>
      <ol className="bl-check__list">
        {questions.map((item, i) => {
          const a = answers[i];
          const answered = a !== null;
          const qId = `${baseId}-q${i}`;
          return (
            <li key={i} className="bl-check__item">
              <p className="bl-check__q" id={qId}>
                {item.q}
              </p>
              <div className="bl-check__opts" role="group" aria-labelledby={qId} aria-describedby={`${baseId}-hint`}>
                {orders[i].map((k, pos) => {
                  const o = item.options[k];
                  const state = !answered ? undefined : k === item.correct ? 'right' : k === a ? 'wrong' : 'dim';
                  return (
                    <button
                      key={k}
                      type="button"
                      className="bl-check__opt"
                      data-state={state}
                      aria-pressed={a === k}
                      aria-disabled={answered || undefined}
                      tabIndex={pos === (answered ? orders[i].indexOf(a) : rove[i]) ? 0 : -1}
                      onClick={() => answer(i, k)}
                      onKeyDown={onOptKey(i, pos)}
                    >
                      <span className="bl-check__mark" aria-hidden="true">
                        {state === 'right' ? <Icon name="check" size={15} /> : state === 'wrong' ? <Icon name="close" size={15} /> : String.fromCharCode(65 + pos)}
                      </span>
                      <span>{o}</span>
                    </button>
                  );
                })}
              </div>
              <div aria-live="polite">
                {answered && (
                  <p className="bl-check__explain" data-ok={a === item.correct}>
                    <strong>{a === item.correct ? 'Správně. ' : 'Ne tak docela. '}</strong>
                    {item.explain}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="bl-check__foot">
        <span aria-live="polite">
          {done === 0
            ? 'Vyber u každé otázky jednu odpověď.'
            : done === questions.length
              ? `Správně ${right} ${fromNum(questions.length)}.`
              : `Zodpovězeno ${done} ${fromNum(questions.length)}.`}
        </span>
        {done > 0 && (
          <Button size="sm" variant="ghost" icon="restart" onClick={() => {
            setAnswers(questions.map(() => null));
            setRove(questions.map(() => 0));
          }}>
            Zkusit znovu
          </Button>
        )}
      </div>
    </div>
  );
}
