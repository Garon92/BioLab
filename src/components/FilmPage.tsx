import { useContext, useEffect, useRef, useState } from 'react';
import { getChapter, getPart, neighbours, type ChapterId } from '@/content/chapters';
import { hasFilm, loadFilm, type FilmDef } from '@/films';
import { BookmarkButton } from './Bookmarks';
import { Film } from './Film';
import { Pager } from './Reader';
import { ShellContext, consumeTitleFocus } from './sectionNav';

/** Úvodní podoba kapitoly: film na jednu obrazovku. Text s pokusy je za „Chci vědět víc“. */
export function FilmPage({ id }: { id: ChapterId }) {
  const meta = getChapter(id);
  const shell = useContext(ShellContext);
  const title = useRef<HTMLHeadingElement>(null);
  const [film, setFilm] = useState<FilmDef | null>(null);
  const [error, setError] = useState<unknown>(null);
  const { next } = neighbours(id);

  useEffect(() => {
    if (consumeTitleFocus()) title.current?.focus({ preventScroll: true });
    let gone = false;
    loadFilm(id).then((f) => { if (!gone) setFilm(f); }, (e) => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [id]);
  // chybu stažení ukáže stejná karta jako u textu kapitoly
  if (error) throw error;

  const nextFilm = next && hasFilm(next.id) ? next : null;
  return (
    <article className="bl-chapter bl-chapter--film" aria-labelledby={`${id}-title`}>
      <div className="bl-film-page">
        <header className="bl-film-head">
          <p className="bl-eyebrow">{meta.number === null ? getPart(meta.part).title : `Kapitola ${meta.number}`}</p>
          <h1 id={`${id}-title`} ref={title} tabIndex={-1} data-chapter-title>{meta.title}</h1>
          {meta.number !== null && <BookmarkButton chapter={meta} />}
        </header>
        {film
          ? <Film meta={meta} film={film} next={nextFilm} onEnd={() => {
              shell?.onChapterEnd(id);
              if (nextFilm) void loadFilm(nextFilm.id).catch(() => {});
            }} />
          : <div className="bl-film bl-film--empty bl-chapter--loading" role="status"><span className="visually-hidden">Načítám film…</span></div>}
      </div>
      <Pager route={id} />
    </article>
  );
}
