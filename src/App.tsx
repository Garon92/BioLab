import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ErrorInfo,
  type LazyExoticComponent,
  type ReactNode,
} from 'react';
import { DEFAULT_CHAPTER, getChapter, isChapterId, type ChapterId } from './content/chapters';
import { SITE_URL, pagePath, pageTitle } from './content/pages';
import { Icon } from './components/Icon';
import { SiteHeader } from './components/SiteHeader';
import type { ThemePref } from './components/ThemePicker';
import { FilmPage } from './components/FilmPage';
import { ChapterHead } from './components/layout';
import { ReadChaptersContext, SectionNavStore, ShellContext, requestTitleFocus } from './components/sectionNav';
import { readStorage, writeStorage } from './lib/hooks';
import { hasFilm } from './films';
import { currentPage, currentText, followChapterLinks, onNavigation, tidyAddress } from './lib/route';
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

/** Otevřená stránka; text = null znamená film kapitoly (viz chapterHref). */
function useRoute(): { route: Route; text: string | null } {
  const [{ page, text }, setAt] = useState(() => ({ page: currentPage(), text: currentText() }));
  const showcase = Showcase !== null && page === 'komponenty';
  useEffect(() => {
    // Zpět/Vpřed vrací na místo, kde čtenář v kapitole byl (viz lib/scrollMemory)
    const untrack = trackScrollPositions();
    const stopLinks = followChapterLinks();
    const stopRoute = onNavigation(() => {
      // nová kapitola převezme fokus na svůj nadpis (při prvním načtení stránky ne)
      requestTitleFocus();
      enterHistoryEntry();
      const next = currentPage();
      setAt({ page: next, text: currentText() });
      // starý odkaz #kapitola dostane novou adresu i tehdy, když vede na právě otevřenou kapitolu
      if (next !== 'komponenty') tidyAddress();
    });
    return () => {
      untrack();
      stopLinks();
      stopRoute();
    };
  }, []);
  useEffect(() => {
    if (!showcase) tidyAddress();
  }, [showcase]);
  if (showcase) return { route: 'komponenty', text };
  return { route: isChapterId(page) ? page : DEFAULT_CHAPTER, text };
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

export default function App() {
  const { route, text } = useRoute();
  const film = route !== 'komponenty' && text === null && hasFilm(route) ? route : null;
  const [pref, setPref] = useThemePref();
  const [read, setRead] = useState<Set<string>>(() => new Set(readStorage<string[]>('biolab.visited', [])));
  const [attempt, setAttempt] = useState(0);
  const store = useMemo(() => new SectionNavStore(
    route !== 'komponenty' && getChapter(route).number !== null ? route : undefined, text && `${route}--${text}`,
  ), [route, text]);
  const appRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (route !== 'komponenty') {
      document.title = pageTitle(route);
      // sdílení z prohlížeče bere adresu odsud, bez toho by posílalo stránku, na které čtenář začal
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) canonical.href = SITE_URL + pagePath(route);
    }
    // nová kapitola začne nahoře, po Zpět se vrátí tam, kde čtenář skončil
    return settleScroll();
  }, [route, text]);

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

  const Current = route === 'komponenty' && Showcase ? Showcase : chapterComponent(route as ChapterId);
  const retry = useCallback(() => {
    if (route !== 'komponenty') chapterComponent(route, true);
    setAttempt((a) => a + 1);
  }, [route]);

  // obsah kapitoly se nepřekresluje, když se mění jen stav aplikace (seznam, motiv, značky)
  const content = useMemo(
    () => (
      <ChapterErrorBoundary
        key={`${route}:${film ? 'film' : 'text'}:${attempt}`}
        onRetry={retry}
        head={route !== 'komponenty' ? <ChapterHead id={route} /> : undefined}
      >
        {film ? <FilmPage id={film} /> : (
          <Suspense fallback={<ChapterLoading id={route} />}>
            <Current />
          </Suspense>
        )}
      </ChapterErrorBoundary>
    ),
    [route, film, attempt, retry, Current],
  );

  return (
    <div className="bl-app" ref={appRef}>
      <a href="#obsah" className="bl-skip" onClick={(e) => {
        e.preventDefault();
        const main = mainRef.current;
        (main?.querySelector<HTMLElement>('[data-chapter-title]') ?? main)?.focus();
      }}>
        Přeskočit na obsah
      </a>
      <SiteHeader route={route} pref={pref} onChange={setPref} />
      <main className="bl-main" id="obsah" ref={mainRef} tabIndex={-1}>
        <div className="bl-main__inner">
          <ShellContext.Provider value={shell}>
            <ReadChaptersContext.Provider value={read}>{content}</ReadChaptersContext.Provider>
          </ShellContext.Provider>
        </div>
      </main>
    </div>
  );
}
