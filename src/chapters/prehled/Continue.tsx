import { useContext } from 'react';
import { ReadChaptersContext } from '@/components/sectionNav';
import { NUMBERED, type ChapterMeta } from '@/content/chapters';
import { plural } from '@/lib/format';
import { chapterHref } from '@/lib/route';
import s from './sections.module.css';

/** Kolik číslovaných kapitol je dočtených a která je první nedočtená (v pořadí čtení). */
export function useProgress(): { done: number; total: number; next: ChapterMeta | null } {
  const read = useContext(ReadChaptersContext);
  const done = NUMBERED.filter((c) => read.has(c.id)).length;
  return { done, total: NUMBERED.length, next: NUMBERED.find((c) => !read.has(c.id)) ?? null };
}

/** Pruh pro vracející se čtenáře: kolik už má za sebou a kde pokračovat. Napoprvé se neukáže. */
export function WelcomeBack() {
  const { done, total, next } = useProgress();
  if (done === 0) return null;
  return (
    <p className={s.welcome}>
      <span>
        Přečteno {done} z {total} {plural(total, 'kapitoly', 'kapitol', 'kapitol')}.
      </span>
      {next ? (
        <a href={chapterHref(next.id)} className={s.welcomeLink}>
          Pokračovat: {next.number}. {next.title} →
        </a>
      ) : (
        <a href={chapterHref('slovnicek')} className={s.welcomeLink}>
          Máš přečteno všechno – zopakuj si pojmy ve slovníčku →
        </a>
      )}
    </p>
  );
}
