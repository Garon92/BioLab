import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { getChapter, getPart, type ChapterId } from '@/content/chapters';
import { lessonBanner } from '@/content/covers';
import { ChapterShortcuts } from './ChapterShortcuts';
import { Icon } from './Icon';
import { BookmarkButton } from './Bookmarks';
import { ChapterIdContext, ShellContext, consumeTitleFocus, slugify } from './sectionNav';

/** Štítek, nadpis a úvodní odstavec kapitoly (ChapterShell; App ho kreslí i při načítání). */
export function ChapterHead({ id, titleRef }: { id: ChapterId; titleRef?: Ref<HTMLHeadingElement> }) {
  const meta = getChapter(id);
  const part = getPart(meta.part);
  const banner = lessonBanner(id);
  return (
    <header className="bl-chapter__head" data-illustrated={!!banner}>
      {banner && <img className="bl-chapter__cover" src={banner} alt="" />}
      {meta.number !== null && <BookmarkButton chapter={meta} />}
      <p className="bl-eyebrow">
        {meta.number !== null ? `Kapitola ${String(meta.number).padStart(2, '0')} · ${part.title}` : 'BioLab'}
      </p>
      <h1 id={`${id}-title`} ref={titleRef} tabIndex={-1} data-chapter-title>
        {meta.title}
      </h1>
      <p className="bl-lead">{meta.lead}</p>
      {meta.number !== null && titleRef && <ChapterShortcuts />}
    </header>
  );
}

/** Obal kapitoly: nadpis, štítek a úvodní odstavec z registru kapitol. */
export function ChapterShell({ id, children }: { id: ChapterId; children: ReactNode }) {
  const shell = useContext(ShellContext);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const articleRef = useRef<HTMLElement>(null);

  // po přechodu z jiné kapitoly skočí fokus na nadpis (klávesnice a čtečky začnou číst odtud)
  useEffect(() => {
    if (consumeTitleFocus()) titleRef.current?.focus({ preventScroll: true });
  }, []);

  // konec článku na obrazovce = kapitola dočtená (značka v postranním panelu)
  const onEnd = shell?.onChapterEnd;
  useEffect(() => {
    if (!onEnd) return;
    let frame = 0;
    let done = false;
    const check = () => {
      frame = 0;
      const el = articleRef.current;
      if (done || !el || window.scrollY <= 0) return;
      if (el.getBoundingClientRect().bottom <= window.innerHeight + 40) {
        done = true;
        onEnd(id);
        window.removeEventListener('scroll', onScroll);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [id, onEnd]);

  return (
    <ChapterIdContext.Provider value={id}>
      <article className="bl-chapter" aria-labelledby={`${id}-title`} ref={articleRef}>
        <ChapterHead id={id} titleRef={titleRef} />
        <div className="bl-chapter__body">{children}</div>
      </article>
    </ChapterIdContext.Provider>
  );
}

/**
 * Oddíl kapitoly s nadpisem h2. Sám se zapíše do obsahu „Na této stránce“ v postranním panelu;
 * id dostane z názvu (`meioza--meioticka-laborator`), pokud ho nezadáš.
 */
export function Section({
  title,
  kicker,
  intro,
  id,
  navTitle,
  hideTitle,
  kind,
  children,
}: {
  title: string;
  /** drobný štítek nad nadpisem */
  kicker?: string;
  /** úvodní odstavec pod nadpisem */
  intro?: ReactNode;
  id?: string;
  /** kratší název do obsahu v postranním panelu (výchozí = title) */
  navTitle?: string;
  /** nadpis jen pro čtečku a obsah kapitoly – když oddíl otevírá obrázek s vlastním názvem */
  hideTitle?: boolean;
  kind?: 'summary' | 'quiz';
  children?: ReactNode;
}) {
  const chapterId = useContext(ChapterIdContext);
  const shell = useContext(ShellContext);
  const key = useId();
  const ref = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const baseId = id ?? (chapterId ? `${chapterId}--${slugify(title)}` : slugify(title));
  // dva oddíly se stejným názvem: druhý dostane -2, třetí -3…
  const [dup, setDup] = useState(0);
  const domId = dup > 0 ? `${baseId}-${dup + 1}` : baseId;
  const label = navTitle ?? title;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const same = Array.from(document.querySelectorAll(`section[data-section="${baseId.replace(/["\\]/g, '\\$&')}"]`));
    setDup(Math.max(0, same.indexOf(el)));
  }, [baseId]);

  const store = shell?.sections;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!store || !el) return;
    return store.register({ key, id: domId, title: label, el, heading: headingRef.current });
  }, [store, key, domId, label]);

  return (
    <section className="bl-section" id={domId} data-section={baseId} data-kind={kind} ref={ref}>
      {hideTitle ? (
        <h2 ref={headingRef} tabIndex={-1} className="visually-hidden">
          {title}
        </h2>
      ) : (
        <div className="bl-section__head">
          <span className="bl-section__index" aria-hidden="true">
            {kind && <Icon name={kind === 'quiz' ? 'quiz' : 'list'} size={23} />}
          </span>
          {kicker && <p className="bl-section__kicker">{kicker}</p>}
          <h2 ref={headingRef} tabIndex={-1}>
            {title}
          </h2>
          {intro && <p className="bl-lead">{intro}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Blok textu s rozumnou šířkou řádku (~66 znaků). */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="bl-prose">{children}</div>;
}

/** Dva sloupce vedle sebe (text + obrázek); na užších obrazovkách pod sebou. */
export function Split({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: 'default' | 'even' | 'reverse';
}) {
  const cls = variant === 'default' ? 'bl-split' : `bl-split bl-split--${variant}`;
  return <div className={cls}>{children}</div>;
}
