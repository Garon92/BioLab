import { Component, Suspense, lazy, useEffect, useRef, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { CHAPTERS, DEFAULT_CHAPTER, PARTS, getChapter, isChapterId, neighbours, type ChapterId } from './content/chapters';
import { Icon } from './components/Icon';
import { Segmented } from './components/controls';
import { readStorage, writeStorage } from './lib/hooks';
import { watchCzechTypography } from './lib/typography';

const CHAPTER_COMPONENTS = Object.fromEntries(CHAPTERS.map((c) => [c.id, lazy(c.load)])) as Record<
  ChapterId,
  React.LazyExoticComponent<ComponentType>
>;

// Ukázka sdílených komponent – jen ve vývojovém režimu na adrese #komponenty
const Showcase = import.meta.env.DEV ? lazy(() => import('./dev/Showcase')) : null;

type Route = ChapterId | 'komponenty';

function readHash(): string {
  try {
    return decodeURIComponent(window.location.hash.replace(/^#/, ''));
  } catch {
    return '';
  }
}

function useRoute(): Route {
  const [hash, setHash] = useState(readHash);
  useEffect(() => {
    const onChange = () => setHash(readHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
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
  }, [pref]);
  return [
    pref,
    (p: ThemePref) => {
      setPref(p);
      writeStorage('biolab.theme', p);
    },
  ];
}

class ChapterErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Kapitola spadla:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="bl-crash" role="alert">
          <strong>Tuhle kapitolu se nepodařilo zobrazit.</strong>
          <span>Zkus stránku načíst znovu. Pokud chyba trvá, je v kódu kapitoly.</span>
          <pre>{String(this.state.error?.stack ?? this.state.error)}</pre>
          <button type="button" className="bl-btn" onClick={() => this.setState({ error: null })}>
            Zkusit znovu
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Pager({ route }: { route: ChapterId }) {
  const { prev, next } = neighbours(route);
  if (!prev && !next) return null;
  return (
    <nav className="bl-pager" aria-label="Další kapitoly">
      {prev && (
        <a className="bl-pager__link" href={`#${prev.id}`}>
          <span className="bl-pager__dir">← Předchozí</span>
          <span className="bl-pager__title">{prev.title}</span>
        </a>
      )}
      {next && (
        <a className="bl-pager__link bl-pager__link--next" href={`#${next.id}`}>
          <span className="bl-pager__dir">Další →</span>
          <span className="bl-pager__title">{next.title}</span>
        </a>
      )}
    </nav>
  );
}

export default function App() {
  const route = useRoute();
  const [pref, setPref] = useThemePref();
  const [navOpen, setNavOpen] = useState(false);
  const [visited, setVisited] = useState<Set<string>>(() => new Set(readStorage<string[]>('biolab.visited', [])));
  const mainRef = useRef<HTMLElement>(null);

  const title = route === 'komponenty' ? 'Ukázka komponent' : getChapter(route).title;

  useEffect(() => {
    setNavOpen(false);
    window.scrollTo(0, 0);
    document.title = `${title} · BioLab`;
    if (route !== 'komponenty') {
      setVisited((prev) => {
        if (prev.has(route)) return prev;
        const next = new Set(prev);
        next.add(route);
        writeStorage('biolab.visited', [...next]);
        return next;
      });
    }
  }, [route, title]);

  // jednopísmenné předložky, čísla s jednotkami a rozsahy se nezalomí na konci řádku
  useEffect(() => (mainRef.current ? watchCzechTypography(mainRef.current) : undefined), []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const Current = route === 'komponenty' && Showcase ? Showcase : CHAPTER_COMPONENTS[route as ChapterId];

  return (
    <div className="bl-app">
      <header className="bl-topbar">
        <button
          type="button"
          className="bl-btn bl-btn--ghost bl-btn--icon"
          aria-label="Otevřít obsah"
          aria-expanded={navOpen}
          aria-controls="bl-sidebar"
          onClick={() => setNavOpen(true)}
        >
          <Icon name="menu" />
        </button>
        <span className="bl-topbar__title">
          <strong style={{ color: 'var(--ink)' }}>BioLab</strong> · {title}
        </span>
      </header>
      {navOpen && <div className="bl-scrim" onClick={() => setNavOpen(false)} />}
      <aside id="bl-sidebar" className="bl-sidebar" data-open={navOpen}>
        <a href="#prehled" className="bl-brand">
          <span className="bl-brand__name">
            Bio<span>Lab</span>
          </span>
          <span className="bl-brand__tag">Jak se dědí DNA</span>
        </a>
        <nav className="bl-nav" aria-label="Kapitoly">
          {PARTS.map((part) => (
            <div className="bl-nav__part" key={part.id}>
              <div className="bl-nav__part-title">{part.title}</div>
              {CHAPTERS.filter((c) => c.part === part.id).map((c) => (
                <a key={c.id} href={`#${c.id}`} className="bl-nav__link" aria-current={c.id === route ? 'page' : undefined}>
                  <span className="bl-nav__num">{c.number ?? '◦'}</span>
                  <span>{c.title}</span>
                  <span className="bl-nav__seen" data-seen={visited.has(c.id) && c.id !== route} aria-hidden="true" />
                </a>
              ))}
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
          <ChapterErrorBoundary key={route}>
            <Suspense fallback={<div className="bl-loading">Načítám kapitolu…</div>}>
              <Current />
            </Suspense>
          </ChapterErrorBoundary>
          {route !== 'komponenty' && <Pager route={route} />}
        </div>
      </main>
    </div>
  );
}
