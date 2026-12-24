import { useContext, useEffect, useRef } from 'react';
import { getChapter, getPart, neighbours, type ChapterId } from '@/content/chapters';
import { FILMS, hasFilm } from '@/films';
import { BookmarkButton } from './Bookmarks';
import { Film } from './Film';
import { Pager } from './Reader';
import { ShellContext, consumeTitleFocus } from './sectionNav';

/** Úvodní podoba kapitoly: film na jednu obrazovku. Text s pokusy je za „Chci vědět víc“. */
export function FilmPage({ id }: { id: ChapterId }) {
  const meta = getChapter(id);
  const shell = useContext(ShellContext);
  const title = useRef<HTMLHeadingElement>(null);
  const { next } = neighbours(id);

  useEffect(() => {
    if (consumeTitleFocus()) title.current?.focus({ preventScroll: true });
  }, []);

  return (
    <article className="bl-chapter bl-chapter--film" aria-labelledby={`${id}-title`}>
      <div className="bl-film-page">
        <header className="bl-film-head">
          <p className="bl-eyebrow">{meta.number === null ? getPart(meta.part).title : `Kapitola ${meta.number}`}</p>
          <h1 id={`${id}-title`} ref={title} tabIndex={-1} data-chapter-title>{meta.title}</h1>
          {meta.number !== null && <BookmarkButton chapter={meta} />}
        </header>
        <Film meta={meta} film={FILMS[id]!} next={next && hasFilm(next.id) ? next : null} onEnd={() => shell?.onChapterEnd(id)} />
      </div>
      <Pager route={id} />
    </article>
  );
}
