import { describe, expect, it } from 'vitest';
import type { CheckQuestion } from '@/components/SelfCheck';
import { forget, missedQuestions, parseQuiz, questionId, withAnswer, type QuizMemory } from './quizMemory';

const modules = import.meta.glob<{ CHECK: readonly CheckQuestion[] }>('../chapters/*/check.ts', { eager: true });

describe('paměť kvízů', () => {
  it('každá otázka má vlastní označení, které se mezi návštěvami nemění', () => {
    const ids = Object.values(modules).flatMap((m) => m.CHECK.map((c) => questionId(c.q, c.options)));
    expect(ids.length).toBeGreaterThan(60);
    expect(new Set(ids).size).toBe(ids.length);
    expect(questionId('Otázka?', ['a', 'b'])).toBe(questionId('Otázka?', ['a', 'b']));
    expect(questionId('Otázka?', ['a', 'b'])).not.toBe(questionId('Otázka?', ['a', 'c']));
  });

  it('k zopakování nabídne jen naposledy špatné odpovědi, v pořadí kapitol', () => {
    let m: QuizMemory = {};
    m = withAnswer(m, 'rodokmen', 'q1', { a: 0, ok: false });
    m = withAnswer(m, 'dominance', 'q2', { a: 1, ok: false });
    m = withAnswer(m, 'dominance', 'q3', { a: 1, ok: true });
    expect(missedQuestions(m)).toEqual([
      { chapter: 'dominance', question: 'q2' },
      { chapter: 'rodokmen', question: 'q1' },
    ]);
    // oprava chyby otázku ze seznamu vyřadí, nová chyba ji vrátí
    m = withAnswer(m, 'dominance', 'q2', { a: 0, ok: true });
    expect(missedQuestions(m)).toEqual([{ chapter: 'rodokmen', question: 'q1' }]);
    expect(missedQuestions(forget(m, [{ chapter: 'rodokmen', question: 'q1' }]))).toEqual([]);
  });

  it('poškozené úložiště ho nerozbije', () => {
    expect(parseQuiz(null)).toEqual({});
    expect(parseQuiz('x')).toEqual({});
    expect(parseQuiz({ meioza: { a: 1, b: { a: 'x', ok: true }, c: { a: 2, ok: false } }, nic: { d: { a: 1, ok: true } } })).toEqual({ meioza: { c: { a: 2, ok: false } } });
  });
});
