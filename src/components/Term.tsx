import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { glossaryEntry } from '@/content/glossary';
import { getChapter, type ChapterId } from '@/content/chapters';
import { nbsp } from '@/lib/format';

/**
 * Odborný pojem s nápovědou ze slovníčku. Najetím nebo fokusem ukáže definici, klepnutím ji připne.
 * Použití: <Term id="alela">alely</Term>  (id = klíč v content/glossary.ts)
 *
 * Spouštěč je řádkový <span role="button">, ne <button>: tlačítko je v textu nedělitelný blok,
 * takže by se řádek mohl zlomit mezi „(“ a pojmem nebo hned za předložkou s pevnou mezerou.
 */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const entry = glossaryEntry(id);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const btnRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipId = useId();
  const closeTimer = useRef<number | undefined>(undefined);

  const place = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    // pojem zalomený přes dva řádky: bublina pod posledním řádkem, nebo nad prvním
    const rects = btn.getClientRects();
    const first = rects[0] ?? btn.getBoundingClientRect();
    const last = rects[rects.length - 1] ?? first;
    const tipH = tipRef.current?.offsetHeight ?? 120;
    const width = Math.min(340, window.innerWidth - 32);
    const above = last.bottom + tipH + 12 > window.innerHeight && first.top - tipH - 12 > 0;
    const anchor = above ? first : last;
    const left = Math.max(16, Math.min(window.innerWidth - width - 16, anchor.left + anchor.width / 2 - width / 2));
    setPos({ left, top: above ? first.top - tipH - 8 : last.bottom + 8, above });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onScroll = () => place();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || tipRef.current?.contains(t)) return;
      setOpen(false);
      setPinned(false);
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open, place]);

  if (!entry) {
    if (import.meta.env.DEV) console.warn(`Term: pojem „${id}“ není ve slovníčku`);
    return <>{children}</>;
  }

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    if (pinned) return;
    closeTimer.current = window.setTimeout(() => setOpen(false), 120);
  };

  // odkaz na kapitolu jen tehdy, když v ní čtenář zrovna není
  const here = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
  const chapter = entry.chapter && entry.chapter !== here ? getChapter(entry.chapter as ChapterId) : null;
  const toggle = () => {
    setPinned((p) => !p);
    setOpen(true);
  };

  return (
    <>
      <span
        ref={btnRef}
        role="button"
        tabIndex={0}
        className="bl-term"
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        }}
      >
        {children ?? entry.term}
      </span>
      {open &&
        createPortal(
          <div
            ref={tipRef}
            id={tipId}
            role="tooltip"
            className="bl-tip"
            style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
            onMouseEnter={show}
            onMouseLeave={hide}
          >
            {/* bublina je v portálu mimo aplikaci, kam automatická typografie nedosáhne */}
            <span className="bl-tip__term">{entry.term}</span>
            <span>{nbsp(entry.short)}</span>
            {chapter && (
              <a href={`#${chapter.id}`} onClick={() => setOpen(false)}>
                {nbsp(`Víc v kapitole ${chapter.title}`)}{'\u00a0'}→
              </a>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Odkaz na jinou kapitolu. Bez textu použije název kapitoly. */
export function ChapterLink({ to, children }: { to: ChapterId; children?: ReactNode }) {
  const meta = getChapter(to);
  return (
    <a className="bl-chapter-link" href={`#${to}`}>
      {children ?? meta.title}
    </a>
  );
}
