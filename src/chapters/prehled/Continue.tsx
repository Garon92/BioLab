import { useContext } from 'react';
import { ReadChaptersContext } from '@/components/sectionNav';
import { CHAPTERS, type ChapterMeta } from '@/content/chapters';
import { plural } from '@/lib/format';
import s from './sections.module.css';

const NUMBERED = CHAPTERS.filter((c) => c.number !== null);

/** Kolik číslovaných kapitol je dočtených a která je první nedočtená (v pořadí čtení). */
function useProgress(): { done: number; total: number; next: ChapterMeta | null } {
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
        <a href={`#${next.id}`} className={s.welcomeLink}>
          Pokračovat: {next.number}. {next.title} →
        </a>
      ) : (
        <a href="#slovnicek" className={s.welcomeLink}>
          Máš přečteno všechno – zopakuj si pojmy ve slovníčku →
        </a>
      )}
    </p>
  );
}

/** Hlavní tlačítko na konci přehledu: napoprvé „Začít“, jindy „Pokračovat“ u první nedočtené kapitoly. */
export function StartOrContinue() {
  const { done, total, next } = useProgress();
  const target = done === 0 ? NUMBERED[0] : next;
  return (
    <div className={s.start}>
      {target ? (
        <a href={`#${target.id}`} className={s.startLink}>
          {done === 0 ? 'Začít' : 'Pokračovat'}: {target.title} →
        </a>
      ) : (
        <a href="#slovnicek" className={s.startLink}>
          Zopakovat pojmy ve slovníčku →
        </a>
      )}
      <span className={s.startNote}>
        {done === 0 ? 'Všechny kapitoly najdeš i v hlavní nabídce.' : `Přečteno ${done} z ${total}; dočtené kapitoly mají v nabídce značku.`}
      </span>
    </div>
  );
}
