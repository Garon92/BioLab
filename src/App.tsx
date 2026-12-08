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
import { CHAPTERS, DEFAULT_CHAPTER, PARTS, getChapter, isChapterId, neighbours, type ChapterId } from './content/chapters';
import { Icon } from './components/Icon';
import { Segmented } from './components/controls';
import { ChapterHead } from './components/layout';
import { GlossarySearch } from './components/GlossarySearch';
import { ReadChaptersContext, SectionNavStore, ShellContext, prefersReducedMotion, requestTitleFocus } from './components/sectionNav';
import { readStorage, useMediaQuery, writeStorage } from './lib/hooks';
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

type ThemePref = 'system' | 'light' | 'dark';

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
    const sidebar = list?.closest<HTMLElement>('.bl-sidebar');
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

/** Název kapitoly v horní liště (mobil) a pod ním oddíl, ve kterém právě jsi. */
function TopbarTitle({ store, title }: { store: SectionNavStore; title: string }) {
  const { sections, active } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const section = sections.find((s) => s.key === active);
  return (
    <div className="bl-topbar__title" data-two-lines={section ? 'true' : undefined}>
      <span className="bl-topbar__chapter">
        <strong>BioLab</strong> · {title}
      </span>
      {section && <span className="bl-topbar__section">{section.title}</span>}
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [pref, setPref] = useThemePref();
  const [navOpen, setNavOpen] = useState(false);
  const narrow = useMediaQuery(NARROW);
  const drawer = narrow && navOpen;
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

  // otevřená kapitola musí být v postranním panelu vidět (i když je panel posunutý jinam)
  useEffect(() => {
    const sidebar = sidebarRef.current;
    const link = sidebar?.querySelector<HTMLElement>('.bl-nav__link[aria-current="page"]');
    if (sidebar && link && !narrow) revealInside(sidebar, link, 'nearest');
  }, [route, narrow]);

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
    const sidebar = sidebarRef.current;
    const link = sidebar?.querySelector<HTMLElement>('.bl-nav__link[aria-current="page"]');
    if (sidebar && link) {
      revealInside(sidebar, link, 'top');
      link.focus({ preventScroll: true });
    } else {
      // stránka bez kapitoly v seznamu: fokus aspoň na křížek (tlačítko menu je teď inert)
      sidebar?.querySelector<HTMLElement>('.bl-sidebar__close')?.focus();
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

  // počítají se jen číslované kapitoly (bez Velkého obrazu a slovníčku), stejně jako na úvodní stránce
  const numbered = CHAPTERS.filter((c) => c.number !== null);
  const readCount = numbered.filter((c) => read.has(c.id)).length;

  return (
    <div className="bl-app" ref={appRef}>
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
      <header className="bl-topbar" ref={topbarRef}>
        <button
          type="button"
          ref={menuRef}
          className="bl-btn bl-btn--ghost bl-btn--icon bl-topbar__menu"
          aria-label="Otevřít seznam kapitol"
          aria-expanded={navOpen}
          aria-controls="bl-sidebar"
          onClick={() => setNavOpen(true)}
        >
          <Icon name="menu" size={22} />
        </button>
        <TopbarTitle store={store} title={title} />
      </header>
      {navOpen && <div className="bl-scrim" onClick={() => closeNav(true)} />}
      <aside
        id="bl-sidebar"
        ref={sidebarRef}
        className="bl-sidebar"
        data-open={navOpen}
        role={drawer ? 'dialog' : undefined}
        aria-modal={drawer || undefined}
        aria-label={drawer ? 'Seznam kapitol' : 'Navigace'}
      >
        <div className="bl-sidebar__head">
          <a href="#prehled" className="bl-brand">
            <span className="bl-brand__name">
              Bio<span>Lab</span>
            </span>
            <span className="bl-brand__tag">Jak se dědí DNA</span>
          </a>
          <button
            type="button"
            className="bl-btn bl-btn--ghost bl-btn--icon bl-sidebar__close"
            aria-label="Zavřít seznam kapitol"
            onClick={() => closeNav(true)}
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <GlossarySearch onNavigate={() => closeNav(false)} />
        {readCount > 0 && (
          <p className="bl-progress">
            <span className="bl-progress__text">
              Přečteno {readCount} z {numbered.length} kapitol
            </span>
            <span className="bl-progress__bar" aria-hidden="true">
              <span style={{ width: `${(readCount / numbered.length) * 100}%` }} />
            </span>
          </p>
        )}
        <nav className="bl-nav" aria-label="Kapitoly">
          {PARTS.map((part) => (
            <div className="bl-nav__part" key={part.id}>
              <p className="bl-nav__part-title" id={`bl-part-${part.id}`}>
                {part.title}
              </p>
              <ul className="bl-nav__list" aria-labelledby={`bl-part-${part.id}`}>
                {CHAPTERS.filter((c) => c.part === part.id).map((c) => {
                  const current = c.id === route;
                  const done = read.has(c.id);
                  return (
                    <li key={c.id}>
                      <a
                        href={`#${c.id}`}
                        className="bl-nav__link"
                        aria-current={current ? 'page' : undefined}
                        onClick={current ? onCurrentChapterClick : undefined}
                      >
                        <span className="bl-nav__num" aria-hidden={c.number === null || undefined}>
                          {c.number ?? '◦'}
                        </span>
                        <span className="bl-nav__title">{c.title}</span>
                        {done && (
                          <span className="bl-nav__read" title="Kapitolu už máš přečtenou">
                            <Icon name="check" size={13} strokeWidth={2.4} />
                            <span className="visually-hidden"> (přečteno)</span>
                          </span>
                        )}
                      </a>
                      {current && <SectionToc store={store} route={route} onJump={jumpToSection} />}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="bl-sidebar__foot">
          <span className="bl-sidebar__foot-label">Vzhled</span>
          <Segmented
            label="Vzhled"
            hideLabel
            value={pref}
            onChange={setPref}
            options={[
              { value: 'system', label: 'Podle systému' },
              { value: 'light', label: 'Světlý' },
              { value: 'dark', label: 'Tmavý' },
            ]}
          />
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
