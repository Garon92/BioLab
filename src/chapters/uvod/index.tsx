import { useContext, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { BookmarkButton, useBookmarks } from '@/components/Bookmarks';
import { consumeTitleFocus, ReadChaptersContext } from '@/components/sectionNav';
import { getChapter, getPart, NUMBERED, PARTS } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { usePersistentState } from '@/lib/hooks';
import { chapterHref } from '@/lib/route';
import { useProgress } from '../prehled/Continue';
import dna from '@/assets/dna.webp';
import { Offline } from './Offline';
import { Review } from './Review';
import s from './uvod.module.css';

function Hero() {
  const { done, next } = useProgress();
  const target = next ?? getChapter('slovnicek');
  return (
    <header className={s.hero}>
      <img className={s.helix} src={dna} alt="" width="2172" height="724" />
      <div className={s.copy}>
        <h1 tabIndex={-1} data-chapter-title>Jak se dědí <span>DNA</span></h1>
        <p className={s.lead}>{getChapter('uvod').lead}</p>
        <div className={s.actions}>
          <a className={s.primary} href={chapterHref(target.id)} title={target.title}>
            {!next ? 'Zopakovat pojmy' : done ? `Pokračovat kapitolou ${next.number}` : 'Začít 1. kapitolu'}
            <Icon name="arrowRight" size={20} strokeWidth={2.2} />
          </a>
          <div className={s.progress}>
            <span>Přečteno {done} z {NUMBERED.length} kapitol</span>
            <progress aria-label="Přečtené kapitoly" max={NUMBERED.length} value={done} />
          </div>
        </div>
      </div>
    </header>
  );
}

function Library({ savedOnly = false }: { savedOnly?: boolean }) {
  const read = useContext(ReadChaptersContext);
  const saved = useBookmarks();
  const root = useRef<HTMLElement>(null);
  const [view, setView] = usePersistentState<'list' | 'grid'>('biolab.view', 'grid');
  // Filtr se vrací s tlačítkem Zpět, nové otevření přehledu vždy nabídne všechna témata.
  const [part, setPart] = useState<string>(() => history.state?.topic ?? 'all');
  const chapters = NUMBERED.filter((c) => savedOnly ? saved.has(c.id) : part === 'all' || c.part === part);

  useEffect(() => {
    if (consumeTitleFocus()) root.current?.querySelector<HTMLElement>('[data-chapter-title]')?.focus({ preventScroll: true });
  }, []);

  return (
    <article ref={root} className={s.library}>
      {!savedOnly && <Hero />}
      {!savedOnly && <Review />}
      <div className={s.toolbar}>
        <div className={s.heading}>
          {savedOnly ? <h1 tabIndex={-1} data-chapter-title>Uložené kapitoly</h1> : <h2>Kapitoly</h2>}
          {(savedOnly || part !== 'all') && <span aria-live="polite" className={s.count}>{chapters.length}</span>}
        </div>
        {!savedOnly && (
          <label className={s.filter}>
            <select
              aria-label="Filtrovat podle tématu"
              value={part}
              onChange={(e) => {
                const topic = e.target.value;
                setPart(topic);
                history.replaceState({ ...history.state, topic }, '');
              }}
            >
              <option value="all">Všechna témata</option>
              {PARTS.filter(({ id }) => id !== 'uvod').map(({ id, title }) => (
                <option key={id} value={id}>{title}</option>
              ))}
            </select>
            <Icon name="chevronDown" size={16} />
          </label>
        )}
        {chapters.length > 0 && (
          <div className={s.views} role="group" aria-label="Zobrazení kapitol">
            {(['grid', 'list'] as const).map((mode) => {
              const label = mode === 'grid' ? 'Mřížka' : 'Seznam';
              return (
                <button key={mode} type="button" aria-label={label} title={label} aria-pressed={view === mode}
                  onClick={() => setView(mode)}>
                  <Icon name={mode} size={18} />
                </button>
              );
            })}
          </div>
        )}
      </div>
      {chapters.length ? (
        <ul className={s.gallery} data-view={view}>
          {chapters.map((c) => (
            <li className={s.card} key={c.id}>
              <a href={chapterHref(c.id)} className={s.link}>
                <span className={s.art}>
                  <img src={chapterCover(c.id)} alt="" loading="lazy" width="612" height="247" />
                </span>
                <div className={s.description}>
                  <span className={s.number}>
                    {read.has(c.id) && <><Icon name="check" size={15} strokeWidth={2.6} /><span className="visually-hidden">Přečteno</span></>}
                    {String(c.number).padStart(2, '0')} <span>·</span> {getPart(c.part).title}
                  </span>
                  <h3>{c.title}</h3>
                  <p>{c.summary}</p>
                </div>
              </a>
              <BookmarkButton chapter={c} />
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.empty}>
          <Icon name="bookmark" size={36} />
          <h2>Zatím tu nemáš žádné kapitoly</h2>
          <p>Ulož si kapitolu pomocí záložky v pravém horním rohu karty nebo u názvu kapitoly.</p>
          <a className="bl-btn bl-btn--primary" href={chapterHref('uvod')}>Prohlédnout kapitoly <Icon name="arrowRight" /></a>
        </div>
      )}
      {!savedOnly && <Offline />}
    </article>
  );
}

export function Saved() {
  return <Library savedOnly />;
}

export default function Home() {
  return <Library />;
}
