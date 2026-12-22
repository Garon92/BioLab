import { useContext, useState } from 'react';
import { Icon } from '@/components/Icon';
import { ReadChaptersContext } from '@/components/sectionNav';
import { NUMBERED, PARTS, getChapter, type ChapterId, type ChapterMeta } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { chapterHref } from '@/lib/route';
import s from './sections.module.css';

const QUICK_PATH: readonly ChapterId[] = ['meritko', 'chromozomy', 'meioza', 'oplozeni', 'dominance', 'puvod-mutaci'];
const quick = QUICK_PATH.map(getChapter);
const topics = PARTS.map(({ id, title }) => ({
  title,
  chapters: NUMBERED.filter((chapter) => chapter.part === id),
})).filter(({ chapters }) => chapters.length);

function ChapterLinks({ chapters }: { chapters: readonly ChapterMeta[] }) {
  const read = useContext(ReadChaptersContext);
  return (
    <ol className={s.chapters}>
      {chapters.map((chapter) => (
        <li key={chapter.id}>
          <a href={chapterHref(chapter.id)} className={s.chapter}>
            <img src={chapterCover(chapter.id)} alt="" loading="lazy" width="112" height="90" />
            <span className={s.description}>
              <span className={s.kicker}>
                {read.has(chapter.id) && (
                  <><Icon name="check" size={14} strokeWidth={2.6} /><span className="visually-hidden">Přečteno</span></>
                )}
                Kapitola {String(chapter.number).padStart(2, '0')}
              </span>
              <strong>{chapter.title}</strong>
              <span>{chapter.summary}</span>
            </span>
            <Icon name="arrowRight" size={18} />
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ReadingMap() {
  const [all, setAll] = useState<boolean>(() => history.state?.allChapters === true);

  function choose(allChapters: boolean) {
    setAll(allChapters);
    history.replaceState({ ...history.state, allChapters }, '');
  }

  return (
    <div className={s.reading}>
      <div className={s.toolbar}>
        <div className={s.switcher} role="group" aria-label="Výběr kapitol">
          <button type="button" aria-pressed={!all} onClick={() => choose(false)}>Rychlá cesta <span>{quick.length}</span></button>
          <button type="button" aria-pressed={all} onClick={() => choose(true)}>Všechny kapitoly <span>{NUMBERED.length}</span></button>
        </div>
        <p aria-live="polite">
          {all ? 'Kapitoly na sebe navazují. Začni od první nebo si vyber téma.' : 'Šest kapitol od DNA v buňce až po vznik mutací.'}
        </p>
      </div>
      {all ? topics.map(({ title, chapters }) => (
        <section key={title}>
          <h3>{title}</h3>
          <ChapterLinks chapters={chapters} />
        </section>
      )) : <ChapterLinks chapters={quick} />}
    </div>
  );
}
