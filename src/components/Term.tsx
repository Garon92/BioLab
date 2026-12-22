import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { glossaryEntry } from '@/content/glossary';
import { getChapter, type ChapterId } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { nbsp } from '@/lib/format';
import { handGlossaryQuery } from '@/lib/glossaryHandoff';
import { chapterHref, currentChapter } from '@/lib/route';
import { Icon } from './Icon';
import s from './Term.module.css';

// Připnutou definici nenahradí pouhé přejetí myší přes další pojem.
let active: { id: string; pinned: boolean; dismiss: () => void } | null = null;

/** Pojem se může zalomit. Nad ním míříme k prvnímu řádku, pod ním k poslednímu. */
function positionTip(btn: HTMLElement, tip: HTMLElement, dismiss: () => void) {
  const view = window.visualViewport;
  const x = view?.offsetLeft ?? 0;
  const y = view?.offsetTop ?? 0;
  const width = view?.width ?? document.documentElement.clientWidth;
  const height = view?.height ?? window.innerHeight;
  const topbar = tip.parentElement === document.body ? document.querySelector('.bl-topbar') : null;
  const contentTop = Math.max(y, topbar?.getBoundingClientRect().bottom ?? 0);
  const top = height < 480 ? y : contentTop;
  const bottom = y + height;
  const lines = btn.getClientRects();
  const first = lines[0];
  const last = lines[lines.length - 1];
  if (!first || last.bottom < contentTop || first.top > bottom) {
    dismiss();
    return;
  }

  const gap = 10;
  tip.style.width = Math.min(364, width - gap * 2) + 'px';
  const above = first.top - top - gap * 2;
  const below = bottom - last.bottom - gap * 2;
  const flip = below < tip.firstElementChild!.scrollHeight + 2 && above > below;
  const anchor = flip ? first : last;
  const center = anchor.left + anchor.width / 2;
  const left = Math.max(x + gap, Math.min(x + width - tip.offsetWidth - gap, center - tip.offsetWidth / 2));
  // V nízkém okně zůstane celá karta dostupná i s větším písmem.
  tip.style.maxHeight = Math.min(bottom - top - gap * 2, Math.max(86, above, below)) + 'px';
  const ideal = flip ? first.top - tip.offsetHeight - gap : last.bottom + gap;
  tip.style.top = Math.max(top + gap, Math.min(ideal, bottom - tip.offsetHeight - gap)) + 'px';
  tip.style.left = left + 'px';
  tip.style.setProperty('--pointer-x', Math.max(21, Math.min(center - left, tip.offsetWidth - 21)) + 'px');
  tip.dataset.above = String(flip);
}

/**
 * Odborný pojem s nápovědou ze slovníčku. Najetím nebo fokusem ukáže definici, klepnutím ji připne.
 * Použití: <Term id="alela">alely</Term>  (id = klíč v content/glossary.ts)
 *
 * Spouštěč je řádkový <span role="button">, ne <button>: tlačítko je v textu nedělitelný blok,
 * takže by se řádek mohl zlomit mezi „(“ a pojmem nebo hned za předložkou s pevnou mezerou.
 */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const entry = glossaryEntry(id);
  const [mode, setMode] = useState<'preview' | 'pinned' | null>(null);
  const open = mode !== null;
  const pinned = mode === 'pinned';
  const btnRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipId = useId();
  const timer = useRef<number>();
  const returning = useRef(false);

  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    if (active?.id === tipId) active = null;
  }, [tipId]);
  const dismiss = useCallback(() => {
    clear();
    setMode(null);
  }, [clear]);
  useEffect(() => clear, [clear]);

  const restoreFocus = () => {
    returning.current = true;
    btnRef.current?.focus({ preventScroll: true });
    returning.current = false;
  };

  const show = (pin: boolean) => {
    window.clearTimeout(timer.current);
    if (active?.pinned && !pin) return;
    if (active && active.dismiss !== dismiss) active.dismiss();
    active = { id: tipId, pinned: pin, dismiss };
    setMode(pin ? 'pinned' : 'preview');
  };

  const leave = () => {
    window.clearTimeout(timer.current);
    if (!pinned && !btnRef.current?.matches(':focus-visible')) timer.current = window.setTimeout(dismiss, 160);
  };

  useLayoutEffect(() => {
    const btn = btnRef.current;
    const tip = tipRef.current;
    if (!open || !btn || !tip) return;
    const place = () => positionTip(btn, tip, dismiss);
    place();
    const observer = new IntersectionObserver(([record]) => {
      if (!record.isIntersecting) dismiss();
    });
    observer.observe(btn);
    const resize = new ResizeObserver(place);
    resize.observe(tip);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // I v režimu celé obrazovky má Escape nejprve zavřít nápovědu.
      e.preventDefault();
      e.stopPropagation();
      if (tip.contains(document.activeElement)) restoreFocus();
      dismiss();
    };
    const onOutside = (e: Event) => {
      if (!btn.contains(e.target as Node) && !tip.contains(e.target as Node)) dismiss();
    };
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    window.visualViewport?.addEventListener('scroll', place);
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('focusin', onOutside, true);
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('scroll', place);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('focusin', onOutside, true);
    };
  }, [open, dismiss]);

  if (!entry) {
    if (import.meta.env.DEV) console.warn(`Term: pojem „${id}“ není ve slovníčku`);
    return <>{children}</>;
  }

  // Z vlastní kapitoly vede odkaz na heslo ve slovníčku.
  const here = typeof window !== 'undefined' ? currentChapter() : '';
  const chapter = entry.chapter && entry.chapter !== here ? getChapter(entry.chapter) : null;
  const cover = chapter && chapterCover(chapter.id);
  const toggle = () => (pinned ? dismiss() : show(true));

  return (
    <>
      <span
        ref={btnRef}
        role="button"
        tabIndex={0}
        className={`bl-term ${s.term}`}
        aria-haspopup="dialog"
        aria-controls={open ? tipId : undefined}
        aria-describedby={open ? tipId + '-text' : undefined}
        aria-expanded={open}
        data-pinned={pinned}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          window.clearTimeout(timer.current);
          if (!open) timer.current = window.setTimeout(() => show(false), 120);
        }}
        onPointerLeave={leave}
        onFocus={(e) => {
          if (!returning.current && e.currentTarget.matches(':focus-visible')) show(false);
        }}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) toggle();
          }
          if (e.key === 'Tab' && !e.shiftKey && pinned) {
            e.preventDefault();
            tipRef.current?.querySelector('button')?.focus();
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
            role="dialog"
            aria-labelledby={tipId + '-title'}
            aria-describedby={tipId + '-text'}
            className={`bl-tip ${s.tip}`}
            onPointerEnter={() => window.clearTimeout(timer.current)}
            onPointerLeave={leave}
            onKeyDown={(e) => {
              // V portálu vrať pořadí tabulátoru do odstavce s pojmem.
              if (e.key !== 'Tab') return;
              if (e.shiftKey && e.target instanceof HTMLButtonElement) {
                e.preventDefault();
                restoreFocus();
              } else if (!e.shiftKey && e.target instanceof HTMLAnchorElement) {
                restoreFocus();
                dismiss();
              }
            }}
          >
            <div className={s.card}>
              <div className={s.heading}>
                <span className={s.icon}><Icon name="book" size={18} /></span>
                <strong id={tipId + '-title'} className="bl-tip__term">{entry.term}</strong>
                <button type="button" aria-label="Zavřít definici" onClick={() => { restoreFocus(); dismiss(); }}>
                  <Icon name="close" size={18} />
                </button>
              </div>
              <p id={tipId + '-text'}>{nbsp(entry.short)}</p>
              <a
                href={chapter ? `#${chapter.id}` : '#slovnicek'}
                onClick={(e) => {
                  if (!chapter && !e.metaKey && !e.ctrlKey && !e.shiftKey) handGlossaryQuery(entry.term);
                  dismiss();
                }}
              >
                {cover && <img src={cover} width={45} height={34} alt="" />}
                <span>{chapter ? nbsp(chapter.title) : 'Najít ve slovníčku'}</span>
                <Icon name="arrowRight" size={17} />
              </a>
            </div>
          </div>,
          btnRef.current?.closest('dialog:modal') ?? document.body,
        )}
    </>
  );
}

/** Odkaz na jinou kapitolu. Bez textu použije název kapitoly. */
export function ChapterLink({ to, children }: { to: ChapterId; children?: ReactNode }) {
  const meta = getChapter(to);
  return (
    <a className="bl-chapter-link" href={chapterHref(to)}>
      {children ?? meta.title}
    </a>
  );
}
