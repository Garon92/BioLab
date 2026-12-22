import { useMemo, useState } from 'react';
import { Button, SelfCheck, type CheckQuestion } from '@/components';
import { Icon } from '@/components/Icon';
import { getChapter, type ChapterId } from '@/content/chapters';
import { nbsp, plural } from '@/lib/format';
import { forget, missedQuestions, questionId, readQuiz, writeQuiz } from '@/lib/quizMemory';
import s from './review.module.css';

const LOADERS = import.meta.glob<readonly CheckQuestion[]>('../*/check.ts', { import: 'CHECK' });
/** víc otázek najednou by z opakování udělalo zkoušku */
const ROUND = 6;

type Missed = ReturnType<typeof missedQuestions>;

/** Načte otázky, které čtenáři minule nešly. Ty, které už v aplikaci nejsou, rovnou zapomene. */
async function loadRound(missed: Missed): Promise<CheckQuestion[]> {
  const chapters = [...new Set(missed.map((m) => m.chapter))];
  const checks = new Map<ChapterId, readonly CheckQuestion[]>(
    await Promise.all(chapters.map(async (id) => [id, (await LOADERS[`../${id}/check.ts`]?.()) ?? []] as const)),
  );
  const found = missed.map((m) => checks.get(m.chapter)?.find((c) => questionId(c.q, c.options) === m.question));
  const gone = missed.filter((_, i) => !found[i]);
  if (gone.length) writeQuiz(forget(readQuiz(), gone));
  return found.flatMap((c, i) => (c ? [{ ...c, from: missed[i].chapter }] : [])).slice(0, ROUND);
}

/** Na úvodní stránce nabídne otázky, na které čtenář v kvízech naposledy odpověděl špatně. */
export function Review() {
  const [missed, setMissed] = useState(() => missedQuestions(readQuiz()));
  const [round, setRound] = useState<{ id: number; questions: CheckQuestion[] } | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const names = useMemo(() => [...new Set(missed.map((m) => m.chapter))].map((id) => getChapter(id).title), [missed]);
  if (!missed.length && !round) return null;

  async function start() {
    setState('loading');
    try {
      const questions = await loadRound(missed);
      setState('idle');
      if (questions.length) setRound({ id: Date.now(), questions });
      else setMissed(missedQuestions(readQuiz()));
    } catch {
      setState('failed');
    }
  }
  function close() {
    setRound(null);
    setMissed(missedQuestions(readQuiz()));
  }

  const n = missed.length;
  return (
    <section className={s.review} aria-labelledby="opakovani">
      <div className={s.head}>
        <Icon name="quiz" size={26} />
        <div>
          <h2 id="opakovani">Zopakuj si, co minule nešlo</h2>
          <p aria-live="polite">
            {state === 'failed'
              ? 'Otázky se nepodařilo načíst. Zkontroluj připojení a zkus to znovu.'
              : nbsp(`${n} ${plural(n, 'otázka', 'otázky', 'otázek')}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' a další' : ''}`)}
          </p>
        </div>
        <Button variant={round ? 'secondary' : 'primary'} reserve={['Zopakovat', 'Hotovo']} disabled={state === 'loading'} onClick={round ? close : start}>
          {round ? 'Hotovo' : 'Zopakovat'}
        </Button>
      </div>
      {round && <SelfCheck key={round.id} questions={round.questions} />}
    </section>
  );
}
