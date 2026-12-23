import { createContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getChapter, neighbours, type ChapterId } from '@/content/chapters';
import { lessonBanner } from '@/content/covers';
import { hasFilm } from '@/films';
import { useMediaQuery } from '@/lib/hooks';
import { chapterHref } from '@/lib/route';
import { ChapterSources } from './ChapterSources';
import { Icon } from './Icon';
import { Switch } from './controls';
import { useDisclosure } from './useDisclosure';
import { prefersReducedMotion, type SectionNavStore } from './sectionNav';

export const CurrentSection = createContext<string | null>(null);

type Example = { panel: HTMLElement; title: string; key: string };

function Outline({ store, chapter }: { store: SectionNavStore; chapter: ChapterId }) {
  const { active, sections, paged } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const { root, trigger, open, onKeyDown, setOpen } = useDisclosure();
  const narrow = useMediaQuery('(max-width: 960px)');
  const current = sections.find(s => s.key === active) ?? sections[0];
  const chosen = useRef<HTMLButtonElement>(null);
  const [examples, setExamples] = useState<Example[] | null>(null);

  // Pod úvodním obrázkem nemusí být na telefonu dost místa pro celý otevřený seznam.
  useLayoutEffect(() => {
    if (!narrow || !open) return;
    const panel = root.current?.querySelector('nav');
    if (!panel) return;
    const overflow = panel.getBoundingClientRect().bottom + 12 - window.innerHeight;
    if (overflow > 0) window.scrollBy({ top: overflow, behavior: 'instant' });
  }, [open, narrow, examples, root]);

  useEffect(() => {
    const item = chosen.current;
    const list = item?.closest('.bl-outline__list');
    if (!list || !item) return;
    const y = item.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (y < 0 || y + item.offsetHeight > list.clientHeight) list.scrollTop += y - 10;
  }, [active, open, examples]);

  function jump(key: string, panel?: HTMLElement) {
    setOpen(false);
    setExamples(null);
    store.jumpTo(key, panel);
  }

  function toTop() {
    setOpen(false);
    if (paged && sections[0]) store.jumpTo(sections[0].key);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
      document.querySelector<HTMLElement>('[data-chapter-title]')?.focus({ preventScroll: true });
    });
  }

  function showExamples() {
    setExamples(sections.flatMap(({ el, key }) =>
      Array.from(el.querySelectorAll<HTMLElement>('.bl-figure'), panel => ({
        panel, key, title: panel.querySelector('.bl-figure__title')?.textContent?.trim() || 'Ukázka',
      }))));
  }

  return (
    <div className="bl-outline" ref={root} onKeyDown={onKeyDown}>
      {hasFilm(chapter) && <a className="bl-outline__film" href={chapterHref(chapter)}><Icon name="play" size={17} />Film</a>}
      {narrow && (
        <button ref={trigger} className="bl-outline__trigger" type="button" aria-expanded={open}
          aria-label={`Obsah kapitoly – ${getChapter(chapter).title}`} onClick={() => {
            setExamples(null);
            setOpen(!open);
          }}>
          <Icon name="list" size={18} />
          <span>Obsah kapitoly</span>
          <small>{sections.indexOf(current) + 1} / {sections.length}</small>
          <Icon name="chevronDown" size={17} />
        </button>
      )}
      {(!narrow || open) && (
        <nav className="bl-outline__panel" aria-label="Obsah kapitoly">
          <div className="bl-outline__tabs">
            <button type="button" aria-pressed={!examples} onClick={() => setExamples(null)}>Obsah</button>
            <button type="button" aria-pressed={!!examples} onClick={showExamples}>Ukázky</button>
          </div>
          <ol className="bl-outline__list" aria-label={examples ? 'Ukázky v kapitole' : 'Oddíly kapitoly'}>
            {examples ? examples.map(({ key, panel, title }, i) => (
              <li key={i}>
                <button type="button" onClick={() => jump(key, panel)}>
                  <Icon name="flask" size={17} />{title}
                </button>
              </li>
            )) : sections.map((entry, i) => {
              const kind = entry.el.dataset.kind;
              const selected = entry === current;
              return (
                <li key={entry.key} data-kind={kind}>
                  <button type="button" ref={selected ? chosen : undefined} aria-current={selected || undefined}
                    onClick={() => jump(entry.key)}>
                    {kind ? <Icon name={kind === 'quiz' ? 'quiz' : 'list'} size={18} /> : <span>{i + 1}</span>}
                    {kind === 'quiz' ? 'Kvíz' : entry.title}
                  </button>
                </li>
              );
            })}
            {narrow && !examples && (
              <li><button type="button" onClick={toTop}><Icon name="arrowUp" size={18} />Začátek kapitoly</button></li>
            )}
          </ol>
          <Switch id="bl-all" label="Celá kapitola" checked={!paged} onChange={(v) => {
            setExamples(null);
            setOpen(false);
            store.setPaged(!v);
          }} />
        </nav>
      )}
    </div>
  );
}

function SectionPager({ store }: { store: SectionNavStore }) {
  const { active, sections } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const i = sections.findIndex(entry => entry.key === active);
  const prev = sections[i - 1];
  const next = sections[i + 1];
  return (
    <nav className="bl-step" aria-label="Postup kapitolou">
      {prev && (
        <button type="button" className="bl-step__back" onClick={() => store.jumpTo(prev.key)}>
          <Icon name="arrowLeft" size={17} />Předchozí část
        </button>
      )}
      {next && (
        <button type="button" className="bl-step__next" onClick={() => store.jumpTo(next.key)}>
          {next.el.dataset.kind === 'quiz' ? 'Přejít na kvíz' : next.title}<Icon name="arrowRight" size={18} />
        </button>
      )}
    </nav>
  );
}

export function Reader({ store, chapter, children }: { store: SectionNavStore; chapter: ChapterId; children: ReactNode }) {
  const { active, paged, sections } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const end = active && sections[sections.length - 1]?.key === active;
  return (
    <div className="bl-reader">
      <Outline store={store} chapter={chapter} />
      <div className="bl-reader__page">
        <CurrentSection.Provider value={paged ? active : null}>
          <div className="bl-chapter__body" data-paged={paged}>{children}</div>
        </CurrentSection.Provider>
        {paged && <SectionPager store={store} />}
        {(!paged || end) && <ChapterSources id={chapter} />}
        {(!paged || end) && <Pager route={chapter} />}
      </div>
    </div>
  );
}

export function Pager({ route }: { route: ChapterId }) {
  const { prev, next } = neighbours(route);
  if (!prev && !next) return null;
  return (
    <nav className="bl-pager" aria-label="Předchozí a další kapitola">
      {prev && (
        <a className="bl-pager__link bl-pager__link--prev" href={chapterHref(prev.id)}>
          <span className="bl-pager__dir">
            <Icon name="arrowLeft" size={14} />
            Předchozí{prev.number !== null ? ` · kapitola ${prev.number}` : ''}
          </span>
          <span className="bl-pager__title">{prev.title}</span>
        </a>
      )}
      {next && (
        <a className="bl-pager__link bl-pager__link--next" href={chapterHref(next.id)}>
          {lessonBanner(next.id) && <img className="bl-pager__cover" loading="lazy" src={lessonBanner(next.id)} alt="" />}
          <span className="bl-pager__dir">
            Další{next.number !== null ? ` · kapitola ${next.number}` : ''}
            <Icon name="arrowRight" size={14} />
          </span>
          <span className="bl-pager__title">{next.title}</span>
          <span className="bl-pager__summary">{next.summary}</span>
        </a>
      )}
    </nav>
  );
}
