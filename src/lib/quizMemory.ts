/** Výsledky kvízů „Ověř si“ v prohlížeči čtenáře: poslední odpověď na každou otázku. */
import type { ReactNode } from 'react';
import { CHAPTERS, type ChapterId } from '@/content/chapters';
import { readStorage, writeStorage } from './hooks';

export interface Answer {
  /** původní index vybrané možnosti */
  a: number;
  ok: boolean;
}
export type QuizMemory = Partial<Record<ChapterId, Record<string, Answer>>>;

const KEY = 'biolab.quiz';

/** Označení otázky z jejího textu a možností: přepsaná otázka se bere jako nová. */
export function questionId(q: ReactNode, options: readonly ReactNode[]): string {
  const text = [q, ...options].map((x) => (typeof x === 'string' ? x : '·')).join('|');
  let h = 2166136261;
  for (let c = 0; c < text.length; c++) h = Math.imul(h ^ text.charCodeAt(c), 16777619);
  return (h >>> 0).toString(36);
}

/** Úložiště mohl poškodit někdo jiný, proto se bere jen to, co má správný tvar. */
export function parseQuiz(raw: unknown): QuizMemory {
  const out: QuizMemory = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const { id } of CHAPTERS) {
    const saved = (raw as Record<string, unknown>)[id];
    if (typeof saved !== 'object' || saved === null) continue;
    const valid = Object.entries(saved).filter(
      (e): e is [string, Answer] => typeof e[1] === 'object' && e[1] !== null && Number.isInteger(e[1].a) && typeof e[1].ok === 'boolean',
    );
    if (valid.length) out[id] = Object.fromEntries(valid);
  }
  return out;
}

export function withAnswer(memory: QuizMemory, chapter: ChapterId, question: string, answer: Answer): QuizMemory {
  return { ...memory, [chapter]: { ...memory[chapter], [question]: answer } };
}

/** Otázky, na které čtenář naposledy odpověděl špatně, v pořadí kapitol. */
export function missedQuestions(memory: QuizMemory): { chapter: ChapterId; question: string }[] {
  return CHAPTERS.flatMap(({ id }) =>
    Object.entries(memory[id] ?? {})
      .filter(([, v]) => !v.ok)
      .map(([question]) => ({ chapter: id, question })),
  );
}

/** Zapomene otázky, které už v aplikaci nejsou. */
export function forget(memory: QuizMemory, gone: readonly { chapter: ChapterId; question: string }[]): QuizMemory {
  const out: QuizMemory = { ...memory };
  for (const { chapter, question } of gone) out[chapter] = Object.fromEntries(Object.entries(out[chapter] ?? {}).filter(([id]) => id !== question));
  return out;
}

export const readQuiz = (): QuizMemory => parseQuiz(readStorage<unknown>(KEY, {}));
export const writeQuiz = (memory: QuizMemory): void => writeStorage(KEY, memory);
export const saveAnswer = (chapter: ChapterId, question: string, answer: Answer): void => writeQuiz(withAnswer(readQuiz(), chapter, question, answer));
