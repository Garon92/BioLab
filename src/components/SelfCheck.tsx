import { useId, useState, type ReactNode } from 'react';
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

  return (
    <div className="bl-check">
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
              <div className="bl-check__opts" role="group" aria-labelledby={qId}>
                {item.options.map((o, k) => {
                  const state = !answered ? undefined : k === item.correct ? 'right' : k === a ? 'wrong' : 'dim';
                  return (
                    <button
                      key={k}
                      type="button"
                      className="bl-check__opt"
                      data-state={state}
                      aria-pressed={a === k}
                      aria-disabled={answered || undefined}
                      onClick={() => answer(i, k)}
                    >
                      <span className="bl-check__mark" aria-hidden="true">
                        {state === 'right' ? <Icon name="check" size={15} /> : state === 'wrong' ? <Icon name="close" size={15} /> : String.fromCharCode(65 + k)}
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
          <Button size="sm" variant="ghost" icon="restart" onClick={() => setAnswers(questions.map(() => null))}>
            Zkusit znovu
          </Button>
        )}
      </div>
    </div>
  );
}
