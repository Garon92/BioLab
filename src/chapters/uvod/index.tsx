import { useContext, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { BookmarkButton, useBookmarks } from '@/components/Bookmarks';
import { playFilm } from '@/components/Film';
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
  const read = useContext(ReadChaptersContext);
  const { done, next } = useProgress();
  const upcoming = next ?? NUMBERED[0];
  // napoprvé celý koloběh v kostce, potom kapitoly po řadě
  const intro = done === 0 && !read.has('prehled');
  const target = intro ? getChapter('prehled') : upcoming;
  return (
    <header className={s.hero}>
      <img className={s.helix} src={dna} alt="" width="2172" height="724" />
      <div className={s.copy}>
        <h1 tabIndex={-1} data-chapter-title>Jak se dědí <span>DNA</span></h1>
        <p className={s.lead}>{getChapter('uvod').lead}</p>
        <div className={s.actions}>
          <a className={s.primary} href={chapterHref(target.id)} title={target.title} onClick={(e) => playFilm(e, target.id)}>
            <Icon name="play" size={20} />{intro ? 'Dědičnost za minutu' : `Pustit ${target.number}. film`}
          </a>
          <a className={s.secondary} href={chapterHref(upcoming.id)} onClick={(e) => playFilm(e, upcoming.id, true)}>
            {done && next ? 'Zbylé za sebou' : 'Všechny za sebou'}
          </a>
          <div className={s.progress}>
            <span>Hotovo {done} z {NUMBERED.length}</span>
            <progress aria-label="Hotové kapitoly" max={NUMBERED.length} value={done} />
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
              <a href={chapterHref(c.id)} className={s.link} onClick={(e) => playFilm(e, c.id)}>
                <span className={s.art}>
                  <img src={chapterCover(c.id)} alt="" loading="lazy" width="612" height="247" />
                  <span className={s.play} data-done={read.has(c.id) || undefined}>
                    <Icon name={read.has(c.id) ? 'check' : 'play'} size={20} strokeWidth={2.6} />
                    {read.has(c.id) && <span className="visually-hidden">Hotovo</span>}
                  </span>
                </span>
                <div className={s.description}>
                  <span className={s.number}>{c.number} <span>· {getPart(c.part).title}</span></span>
                  <h3>{c.title}</h3>
                  {view === 'list' && <p>{c.summary}</p>}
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
      {!savedOnly && (
        <p className={s.credit}>
          Filmy čte počítačový hlas <a href="https://huggingface.co/vvolhejn/pocket-tts-czech">Pocket TTS Czech</a> (
          <a href="https://creativecommons.org/licenses/by/4.0/deed.cs">CC BY 4.0</a>), naučený na korpusu{' '}
          <a href="https://huggingface.co/datasets/ufal/parczech4speech-unsegmented">ParCzech4Speech</a> z&nbsp;ÚFAL UK.
        </p>
      )}
    </article>
  );
}

export function Saved() {
  return <Library savedOnly />;
}

export default function Home() {
  return <Library />;
}
