import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ErrorInfo,
  type LazyExoticComponent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { NUMBERED, DEFAULT_CHAPTER, PARTS, getChapter, isChapterId, neighbours, type ChapterId, type ChapterMeta, type PartId } from './content/chapters';
import { Icon, type IconName } from './components/Icon';
import { useDisclosure } from './components/useDisclosure';
import { ThemePicker, type ThemePref } from './components/ThemePicker';
import { useBookmarks } from './components/Bookmarks';
import { lessonBanner } from './content/covers';
import logo from './assets/logo.svg';
import { ChapterHead } from './components/layout';
import { GlossarySearch } from './components/GlossarySearch';
import { ReadChaptersContext, SectionNavStore, ShellContext, prefersReducedMotion, requestTitleFocus } from './components/sectionNav';
import { readStorage, useMediaQuery, usePersistentState, writeStorage } from './lib/hooks';
import { chapterIdFromHash } from './lib/route';
import { enterHistoryEntry, settleScroll, trackScrollPositions } from './lib/scrollMemory';
import { watchCzechTypography } from './lib/typography';

/** Kapitoly se načítají až při otevření; po chybě stažení jde komponenta vytvořit znovu. */
const lazyChapters = new Map<ChapterId, LazyExoticComponent<ComponentType>>();
function chapterComponent(id: ChapterId, fresh = false): LazyExoticComponent<ComponentType> {
  let c = lazyChapters.get(id);
  if (!c || fresh) {
    c = lazy(getChapter(id).load);
    lazyChapters.set(id, c);
  }
  return c;
}

// Ukázka sdílených komponent – jen ve vývojovém režimu na adrese #komponenty
const Showcase = import.meta.env.DEV ? lazy(() => import('./dev/Showcase')) : null;

type Route = ChapterId | 'komponenty';

/** Úzké okno: místo postranního panelu horní lišta a vysouvací seznam kapitol (viz base.css). */
const NARROW = '(max-width: 960px)';

function readHash(): string {
  return chapterIdFromHash(window.location.hash);
}

function useRoute(): Route {
  const [hash, setHash] = useState(readHash);
  useEffect(() => {
    // Zpět/Vpřed vrací na místo, kde čtenář v kapitole byl (viz lib/scrollMemory)
    const untrack = trackScrollPositions();
    const onChange = () => {
      // nová kapitola převezme fokus na svůj nadpis (při prvním načtení stránky ne)
      requestTitleFocus();
      enterHistoryEntry();
      setHash(readHash());
    };
    window.addEventListener('hashchange', onChange);
    return () => {
      untrack();
      window.removeEventListener('hashchange', onChange);
    };
  }, []);
  // adresu srovnej do tvaru #kapitola (neznámou kapitolu z adresy smaž) – bez nového záznamu v historii
  useEffect(() => {
    if (Showcase && hash === 'komponenty') return;
    const canonical = isChapterId(hash) ? `#${hash}` : '';
    if (window.location.hash !== canonical && !(canonical === '' && window.location.hash === '')) {
      history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}${canonical}`);
    }
  }, [hash]);
  if (Showcase && hash === 'komponenty') return 'komponenty';
  return isChapterId(hash) ? hash : DEFAULT_CHAPTER;
}

function useThemePref(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(() => readStorage<ThemePref>('biolab.theme', 'system'));
  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'system') {
      if (root.dataset.blTheme === 'set') {
        root.removeAttribute('data-theme');
        delete root.dataset.blTheme;
      }
    } else {
      root.setAttribute('data-theme', pref);
      root.dataset.blTheme = 'set';
    }
    // barva lišty prohlížeče na telefonu (navazuje na horní lištu aplikace): podle systému ji řeší
    // media v index.html, zvolený motiv ji přebije
    const bg = getComputedStyle(root).getPropertyValue('--surface').trim();
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.dataset.default ??= meta.content;
      meta.content = pref === 'system' ? (meta.dataset.default ?? meta.content) : bg;
    }
  }, [pref]);
  return [
    pref,
    (p: ThemePref) => {
      setPref(p);
      writeStorage('biolab.theme', p);
    },
  ];
}

/** Klik s Ctrl/Cmd/Shift nebo prostředním tlačítkem nechá prohlížeč otevřít odkaz po svém. */
function isModifiedClick(e: ReactMouseEvent) {
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
}

/** Posune vnitřek postranního panelu tak, aby byl prvek vidět (okno stránky se nehne). */
function revealInside(container: HTMLElement, el: HTMLElement, mode: 'top' | 'nearest') {
  const c = container.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (mode === 'top') container.scrollTop += r.top - c.top - c.height * 0.22;
  else if (r.top < c.top + 8) container.scrollTop += r.top - c.top - 8;
  else if (r.bottom > c.bottom - 8) container.scrollTop += r.bottom - c.bottom + 8;
}

function isChunkError(error: Error | null): boolean {
  if (!error) return false;
  return (
    error.name === 'ChunkLoadError' ||
    /dynamically imported module|module script failed|Failed to fetch|Load failed|error loading dynamically/i.test(error.message)
  );
}

class ChapterErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void; head?: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Kapitola spadla:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkError(error);
    return (
      <div className="bl-chapter">
        {this.props.head}
        <div className="bl-crash" role="alert">
          <Icon name="warning" size={24} className="bl-crash__icon" />
          <div className="bl-crash__body">
            <strong className="bl-crash__title">
              {chunk ? 'Kapitolu se nepodařilo stáhnout' : 'Tuhle kapitolu se nepodařilo zobrazit'}
            </strong>
            <p>
              {chunk
                ? 'Nejspíš vypadlo připojení k internetu, nebo mezitím vyšla nová verze BioLabu. Načti stránku znovu.'
                : 'V kapitole se něco pokazilo. Zkus ji otevřít znovu; když to nepomůže, načti celou stránku znovu nebo pokračuj jinou kapitolou.'}
            </p>
            <div className="bl-crash__actions">
              <button type="button" className="bl-btn bl-btn--primary" onClick={() => window.location.reload()}>
                <Icon name="restart" size={16} />
                Načíst stránku znovu
              </button>
              <button
                type="button"
                className="bl-btn"
                onClick={() => {
                  this.setState({ error: null });
                  this.props.onRetry();
                }}
              >
                Zkusit znovu
              </button>
            </div>
            {!chunk && (
              <details className="bl-crash__details">
                <summary>Technické podrobnosti</summary>
                <pre>{String(error.stack ?? error)}</pre>
              </details>
            )}
          </div>
        </div>
      </div>
    );
  }
}

/** Zatímco se kapitola stahuje: skutečný nadpis a úvod, místo panelů jen obrysy. */
function ChapterLoading({ id }: { id: Route }) {
  return (
    <div className="bl-chapter bl-chapter--loading" aria-busy="true">
      {id !== 'komponenty' && <ChapterHead id={id} />}
      <div className="bl-skeleton" role="status">
        <span className="visually-hidden">Načítám kapitolu…</span>
        <span className="bl-skeleton__kicker" />
        <span className="bl-skeleton__heading" />
        <span className="bl-skeleton__line" />
        <span className="bl-skeleton__line" />
        <span className="bl-skeleton__line bl-skeleton__line--short" />
        <span className="bl-skeleton__figure" />
      </div>
    </div>
  );
}

function Pager({ route }: { route: ChapterId }) {
  const { prev, next } = neighbours(route);
  if (!prev && !next) return null;
  return (
    <nav className="bl-pager" aria-label="Předchozí a další kapitola">
      {prev && (
        <a className="bl-pager__link bl-pager__link--prev" href={`#${prev.id}`}>
          <span className="bl-pager__dir">
            <Icon name="arrowLeft" size={14} />
            Předchozí{prev.number !== null ? ` · kapitola ${prev.number}` : ''}
          </span>
          <span className="bl-pager__title">{prev.title}</span>
        </a>
      )}
      {next && (
        <a className="bl-pager__link bl-pager__link--next" href={`#${next.id}`}>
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

/** Oddíly otevřené kapitoly pod jejím odkazem v postranním panelu; zvýrazní ten, který čteš. */
function SectionToc({ store, route, onJump }: { store: SectionNavStore; route: ChapterId; onJump: (key: string) => void }) {
  const { sections, active } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const listRef = useRef<HTMLUListElement>(null);

  // aktuální oddíl drž v postranním panelu na očích (jen když panel zrovna neprohlížíš myší)
  useEffect(() => {
    const list = listRef.current;
    const sidebar = list?.closest<HTMLElement>('.bl-nav');
    const link = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!sidebar || !link || sidebar.matches(':hover')) return;
    revealInside(sidebar, link, 'nearest');
  }, [active]);

  if (sections.length < 2) return null;
  return (
    <ul className="bl-toc" aria-label="Oddíly této kapitoly" ref={listRef}>
      {sections.map((s) => (
        <li key={s.key}>
          <a
            href={`#${route}`}
            className="bl-toc__link"
            aria-current={s.key === active ? 'true' : undefined}
            onClick={(e) => {
              if (isModifiedClick(e)) return;
              e.preventDefault();
              onJump(s.key);
            }}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Z názvu v mobilní liště se dá přejít na libovolný oddíl i bez otevření postranního panelu. */
function TopbarTitle({ store, title }: { store: SectionNavStore; title: string }) {
  const { sections, active } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { root, trigger, open, setOpen, onKeyDown } = useDisclosure();
  const section = sections.find((s) => s.key === active);

  function jump(key?: string) {
    setOpen(false);
    if (key) return store.jumpTo(key);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    document.querySelector<HTMLElement>('[data-chapter-title]')?.focus({ preventScroll: true });
  }

  if (sections.length < 2) {
    return <span className="bl-topbar__title"><span className="bl-topbar__chapter">{title}</span></span>;
  }
  return (
    <div className="bl-topbar__title" data-two-lines={section ? 'true' : undefined} ref={root} onKeyDown={onKeyDown}>
      <button className="bl-topbar__jump" ref={trigger} type="button" aria-expanded={open}
        aria-label={`Obsah kapitoly – ${title}`} onClick={() => setOpen(!open)}>
        <span className="bl-topbar__chapter">{title}</span>
        {section && <span className="bl-topbar__section">{section.title}</span>}
        <Icon name="chevronDown" size={15} />
      </button>
      {open && (
        <ol className="bl-shortcuts__menu bl-topbar__toc" aria-label="Obsah kapitoly">
          <li><button type="button" onClick={() => jump()}><Icon name="arrowUp" size={16} />Začátek kapitoly</button></li>
          {sections.map((entry, i) => (
            <li key={entry.key}>
              <button type="button" aria-current={entry.key === active || undefined} onClick={() => jump(entry.key)}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {entry.title}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [pref, setPref] = useThemePref();
  const [navOpen, setNavOpen] = useState(false);
  const narrow = useMediaQuery(NARROW);
  const drawer = narrow && navOpen;
  const saved = useBookmarks();
  const [collapsed, setCollapsed] = usePersistentState('biolab.sidebarCollapsed', false);
  const [folded, setFolded] = useState<PartId[]>([]);
  const navRef = useRef<HTMLElement>(null);
  const [read, setRead] = useState<Set<string>>(() => new Set(readStorage<string[]>('biolab.visited', [])));
  const [attempt, setAttempt] = useState(0);
  const [store] = useState(() => new SectionNavStore());
  const appRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const topbarRef = useRef<HTMLElement>(null);
  const skipRef = useRef<HTMLAnchorElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  const title = route === 'komponenty' ? 'Ukázka komponent' : getChapter(route).title;

  useEffect(() => {
    setNavOpen(false);
    document.title = `${title} · BioLab`;
    // nová kapitola začne nahoře, po Zpět se vrátí tam, kde čtenář skončil
    return settleScroll();
  }, [route, title]);

  // Odkaz z vyhledávání nebo karty může vést do sbalené skupiny.
  useLayoutEffect(() => {
    if (route === 'komponenty') return;
    const part = getChapter(route).part;
    setFolded((prev) => prev.includes(part) ? prev.filter((id) => id !== part) : prev);
  }, [route]);

  // otevřená kapitola musí být v postranním panelu vidět (i když je panel posunutý jinam)
  useEffect(() => {
    const sidebar = navRef.current;
    const link = sidebar?.querySelector<HTMLElement>('.bl-nav__link[aria-current="page"]');
    if (sidebar && link && !narrow) revealInside(sidebar, link, 'nearest');
  }, [route, narrow, collapsed]);

  // jednopísmenné předložky, čísla s jednotkami a rozsahy se nezalomí na konci řádku
  useEffect(() => (appRef.current ? watchCzechTypography(appRef.current) : undefined), []);

  // kapitola dočtená do konce → značka v seznamu kapitol (klíč zůstává kvůli dřívějším návštěvám)
  const onChapterEnd = useCallback((id: string) => {
    setRead((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      writeStorage('biolab.visited', [...next]);
      return next;
    });
  }, []);
  const shell = useMemo(() => ({ sections: store, onChapterEnd }), [store, onChapterEnd]);

  // ── vysouvací seznam kapitol (jen úzké okno) ──
  const closeNav = useCallback((restoreFocus: boolean) => {
    setNavOpen(false);
    if (restoreFocus) requestAnimationFrame(() => menuRef.current?.focus());
  }, []);

  // zbytek stránky je při otevřeném seznamu nedostupný (fokus zůstane uvnitř, čtečka nic jiného nečte)
  useLayoutEffect(() => {
    for (const el of [mainRef.current, topbarRef.current, skipRef.current]) if (el) el.inert = drawer;
  }, [drawer]);

  useEffect(() => {
    if (!narrow) setNavOpen(false);
  }, [narrow]);

  useEffect(() => {
    if (!drawer) return;
    const sidebar = navRef.current;
    const link = sidebar?.querySelector<HTMLElement>('.bl-nav__list:not([hidden]) > li > .bl-nav__link[aria-current="page"]');
    if (sidebar && link) {
      revealInside(sidebar, link, 'top');
      link.focus({ preventScroll: true });
    } else {
      // stránka bez kapitoly v seznamu: fokus aspoň na křížek (tlačítko menu je teď inert)
      sidebarRef.current?.querySelector<HTMLElement>('.bl-sidebar__close')?.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNav(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer, closeNav]);

  /** Akce, která má proběhnout až po zavření seznamu (stránka už nesmí být inert). */
  const afterClose = (fn: () => void) => {
    if (navOpen) {
      setNavOpen(false);
      requestAnimationFrame(fn);
    } else fn();
  };

  const jumpToSection = (key: string) => afterClose(() => store.jumpTo(key));

  const focusTitle = (preventScroll: boolean) => {
    const main = mainRef.current;
    const heading = main?.querySelector<HTMLElement>('[data-chapter-title]');
    if (heading) heading.focus({ preventScroll });
    else if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll });
    }
  };

  // odkaz na kapitolu, ve které už jsi: zpátky na její začátek
  const onCurrentChapterClick = (e: ReactMouseEvent) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    afterClose(() => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      focusTitle(true);
    });
  };

  const Current = route === 'komponenty' && Showcase ? Showcase : chapterComponent(route as ChapterId);
  const retry = useCallback(() => {
    if (route !== 'komponenty') chapterComponent(route, true);
    setAttempt((a) => a + 1);
  }, [route]);

  // obsah kapitoly se nepřekresluje, když se mění jen stav aplikace (seznam, motiv, značky)
  const content = useMemo(
    () => (
      <ChapterErrorBoundary
        key={`${route}:${attempt}`}
        onRetry={retry}
        head={route !== 'komponenty' ? <ChapterHead id={route} /> : undefined}
      >
        <Suspense fallback={<ChapterLoading id={route} />}>
          <Current />
        </Suspense>
      </ChapterErrorBoundary>
    ),
    [route, attempt, retry, Current],
  );

  const readCount = NUMBERED.filter((c) => read.has(c.id)).length;
  const isChapter = route !== 'komponenty' && getChapter(route).number !== null;
  const currentClick = (id: ChapterId) => route === id ? onCurrentChapterClick : undefined;
  const brand = (
    <a href="#uvod" className="bl-brand" onClick={currentClick('uvod')}>
      <img src={logo} alt="" width="34" height="34" />
      <span>Bio<em>Lab</em></span>
    </a>
  );

  function navItem(c: ChapterMeta, icon?: IconName) {
    const current = c.id === route;
    const done = c.number !== null && read.has(c.id);
    return (
      <li key={c.id}>
        <a
          href={`#${c.id}`}
          className="bl-nav__link"
          aria-current={current ? 'page' : undefined}
          onClick={currentClick(c.id)}
        >
          {icon ? <Icon name={icon} size={19} /> : (
            <span className="bl-nav__num" data-read={done}>
              {done ? <><Icon name="check" size={15} strokeWidth={2.5} />
                <span className="visually-hidden">Přečteno, kapitola {c.number}</span></> : c.number}
            </span>
          )}
          <span>{c.title}</span>
          {c.id === 'ulozene' && saved.size > 0 && <span className="bl-nav__count">{saved.size}</span>}
        </a>
        {current && <SectionToc store={store} route={c.id} onJump={jumpToSection} />}
      </li>
    );
  }

  return (
    <div className="bl-app" ref={appRef} data-collapsed={!narrow && collapsed}>
      <a
        href="#obsah"
        className="bl-skip"
        ref={skipRef}
        onClick={(e) => {
          e.preventDefault();
          focusTitle(false);
        }}
      >
        Přeskočit na obsah
      </a>
      <header className="bl-topbar" ref={topbarRef} data-reading={isChapter}>
        <div className="bl-topbar__inner">
          {(narrow || collapsed) && (
            <button
              type="button"
              ref={menuRef}
              className="bl-tool"
              aria-label="Otevřít seznam kapitol"
              title="Otevřít seznam kapitol"
              aria-expanded={navOpen}
              aria-controls="bl-sidebar"
              onClick={() => {
                if (narrow) setNavOpen(true);
                else {
                  setCollapsed(false);
                  requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLButtonElement>('.bl-tool')?.focus());
                }
              }}
            >
              <Icon name={narrow ? 'menu' : 'panel'} size={22} />
            </button>
          )}
          {narrow ? (route === 'uvod' ? brand : <TopbarTitle key={route} store={store} title={title} />) : collapsed && brand}
          <GlossarySearch />
          <a className="bl-tool bl-tool--glossary" href="#slovnicek" onClick={currentClick('slovnicek')}
            aria-current={route === 'slovnicek' ? 'page' : undefined} aria-label="Slovníček pojmů" title="Slovníček pojmů">
            <Icon name="book" size={20} />
            <span>Slovníček pojmů</span>
          </a>
          <ThemePicker pref={pref} onChange={setPref} />
        </div>
      </header>
      {drawer && <div className="bl-scrim" onClick={() => closeNav(true)} />}
      <aside
        id="bl-sidebar"
        ref={sidebarRef}
        className="bl-sidebar"
        data-open={drawer}
        role={drawer ? 'dialog' : undefined}
        aria-modal={drawer || undefined}
        aria-label={drawer ? 'Seznam kapitol' : 'Navigace'}
      >
        <div className="bl-sidebar__head">
          {brand}
          <button
            type="button"
            className="bl-tool bl-sidebar__close"
            aria-label={narrow ? 'Zavřít seznam kapitol' : 'Skrýt seznam kapitol'}
            title={narrow ? 'Zavřít seznam kapitol' : 'Skrýt seznam kapitol'}
            onClick={() => {
              if (narrow) closeNav(true);
              else {
                setCollapsed(true);
                requestAnimationFrame(() => menuRef.current?.focus());
              }
            }}
          >
            <Icon name={narrow ? 'close' : 'panel'} size={20} />
          </button>
        </div>
        <nav className="bl-nav" aria-label="Kapitoly" ref={navRef}>
          <ul className="bl-nav__list bl-nav__main">
            {navItem(getChapter('uvod'), 'grid')}
            {navItem(getChapter('prehled'), 'cycle')}
            {navItem(getChapter('ulozene'), 'bookmark')}
            {narrow && navItem(getChapter('slovnicek'), 'book')}
          </ul>
          {PARTS.filter(({ id }) => id !== 'uvod').map((part) => {
            const expanded = !folded.includes(part.id);
            return (
              <div className="bl-nav__part" key={part.id}>
                <button
                  type="button"
                  className="bl-nav__part-title"
                  id={`bl-part-${part.id}`}
                  aria-expanded={expanded}
                  aria-controls={`bl-list-${part.id}`}
                  onClick={() => setFolded(expanded ? [...folded, part.id] : folded.filter((id) => id !== part.id))}
                >
                  {part.title}
                  <Icon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} />
                </button>
                <ul className="bl-nav__list" hidden={!expanded} id={`bl-list-${part.id}`} aria-labelledby={`bl-part-${part.id}`}>
                  {NUMBERED.filter((c) => c.part === part.id).map((c) => navItem(c))}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="bl-progress">
          <div className="bl-progress__text">
            <strong>Tvůj pokrok</strong>
            <span>{readCount} z {NUMBERED.length} kapitol</span>
          </div>
          <progress aria-label="Přečtené kapitoly" max={NUMBERED.length} value={readCount} />
        </div>
      </aside>
      <main className="bl-main" id="obsah" ref={mainRef}>
        <div className="bl-main__inner">
          <ShellContext.Provider value={shell}>
            <ReadChaptersContext.Provider value={read}>{content}</ReadChaptersContext.Provider>
          </ShellContext.Provider>
          {route !== 'komponenty' && <Pager route={route} />}
        </div>
      </main>
    </div>
  );
}
