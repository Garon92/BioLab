import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { correctTypos, rankByMatch, searchTokens } from '@/chapters/slovnicek/search';
import { CHAPTERS, DEFAULT_CHAPTER, getChapter, type ChapterId } from '@/content/chapters';
import { GLOSSARY } from '@/content/glossary';
import { countLabel } from '@/lib/format';
import { handGlossaryQuery } from '@/lib/glossaryHandoff';
import { watchCzechTypography } from '@/lib/typography';
import { Icon } from './Icon';
import s from './GlossarySearch.module.css';

const LABEL = 'Hledat kapitoly a pojmy';
const CHAPTER_INDEX = CHAPTERS.map(({ id, title, number }) => ({
  id,
  term: title,
  short: '',
  number,
}));

/** Názvy kapitol se prohledávají stejným způsobem jako pojmy ve slovníčku. */
export function searchLibrary(query: string) {
  const chapterNumber = query.match(/^(?:kapitola\s+)?(\d+)\.?$/i);
  if (chapterNumber) {
    const chapter = CHAPTER_INDEX.find((c) => c.number === Number(chapterNumber[1]));
    if (chapter) return { chapters: [chapter], terms: [], count: 0 };
  }
  const tokens = searchTokens(query);
  if (!tokens.length) {
    return { chapters: CHAPTER_INDEX.filter((c) => c.number), terms: [], count: 0 };
  }

  const fix = correctTypos(GLOSSARY, query);
  const ranked = rankByMatch(GLOSSARY, fix?.tokens ?? tokens);
  // U delšího dotazu může slovníček některá slova vynechat. V názvech kapitol má
  // přednost celý původní dotaz, ať například „od člověka k DNA“ najde první kapitolu.
  let chapters = rankByMatch(CHAPTER_INDEX, tokens);
  if (!chapters.length) {
    const correction = fix ?? (!ranked.length && correctTypos(CHAPTER_INDEX, query));
    if (correction) chapters = rankByMatch(CHAPTER_INDEX, correction.tokens);
  }
  chapters.sort((a, b) => a.tier - b.tier || (a.entry.number ?? Infinity) - (b.entry.number ?? Infinity));
  return {
    chapters: chapters.map(({ entry }) => entry),
    terms: ranked.slice(0, 5).map(({ entry }) => entry),
    count: ranked.length,
    suggestion: fix?.shown,
  };
}

export function GlossarySearch() {
  const [open, setOpen] = useState(false);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
      if (document.querySelector('.bl-menu[open]')) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        className={s.trigger}
        aria-label={LABEL}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+k Control+k"
        onClick={() => setOpen(true)}
      >
        <Icon name="search" size={19} />
        <span>Hledat…</span>
        <kbd>{mac ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      {open && createPortal(<SearchDialog onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

const fixNote = (shown: string) => `Nic přesně neodpovídá, ukazuji „${shown}“.`;

function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const phrase = query.trim().replace(/[?!]+$/, '');
  const { chapters, terms, count, suggestion } = useMemo(() => searchLibrary(phrase), [phrase]);
  const size = chapters.length + terms.length;

  // okno je přes portál mimo .bl-app, kde pevné mezery hlídá App – doplníme je tu samostatně
  useEffect(() => watchCzechTypography(dialog.current!), []);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const close = () => el.close();
    // Po otevření klávesnice telefonu může být viditelná jen část okna.
    const viewport = window.visualViewport;
    const fit = () => el.style.setProperty('--viewport', `${viewport?.height ?? window.innerHeight}px`);
    fit();
    viewport?.addEventListener('resize', fit);
    window.addEventListener('hashchange', close);
    return () => {
      viewport?.removeEventListener('resize', fit);
      window.removeEventListener('hashchange', close);
    };
  }, []);

  function navigate(target: ChapterId, text = '') {
    dialog.current?.close();
    if (target === 'slovnicek') handGlossaryQuery(text);
    if ((location.hash || `#${DEFAULT_CHAPTER}`) !== `#${target}`) {
      location.hash = target;
      return;
    }
    // Na stejné kapitole se hashchange nevyvolá, vrátíme se k nadpisu sami.
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main [data-chapter-title]')?.focus({ preventScroll: true });
  }

  function onKey(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    // na dotykovém displeji Enter („Hledat“ na klávesnici) jen schová klávesnici, ať jsou vidět všechny
    // výsledky – nechceme rovnou otevřít první z nich, který čtenář ještě ani neviděl
    if (e.key === 'Enter' && window.matchMedia('(pointer: coarse)').matches) {
      e.preventDefault();
      e.currentTarget.blur();
      return;
    }
    if (!size) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById(`${id}-${active}`)?.click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + size) % size;
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  const option = (index: number) => ({
    id: `${id}-${index}`,
    role: 'option',
    tabIndex: -1,
    'aria-selected': active === index,
    className: s.option,
  });

  return (
    <dialog
      ref={dialog}
      className={s.dialog}
      aria-label={LABEL}
      onClose={onClose}
      onCancel={(e) => {
        // Esc s napsaným dotazem jen vymaže pole; zavře až další Esc
        if (!query) return;
        e.preventDefault();
        setQuery('');
        setActive(0);
      }}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      <div className={s.field}>
        <Icon name="search" size={22} />
        <input
          role="combobox"
          aria-label={LABEL}
          aria-expanded="true"
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={size ? `${id}-${active}` : undefined}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={`${LABEL}…`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            list.current?.scrollTo(0, 0);
          }}
          onKeyDown={onKey}
        />
        <button type="button" className={s.close} aria-label="Zavřít hledání" onClick={() => dialog.current?.close()}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <span className="visually-hidden" role="status">
        {suggestion && `${fixNote(suggestion)} `}
        {countLabel(chapters.length, 'kapitola', 'kapitoly', 'kapitol')}, {countLabel(count, 'pojem', 'pojmy', 'pojmů')}
      </span>
      {suggestion && <p className={s.hint} aria-hidden="true">{fixNote(suggestion)}</p>}
      <div ref={list} id={id} role="listbox" aria-label="Výsledky hledání" className={s.list}>
        {chapters.length > 0 && (
          <div role="group" aria-label="Kapitoly">
            <p className={s.label} aria-hidden="true">Kapitoly</p>
            {chapters.map((c, i) => (
              <button type="button" key={c.id} {...option(i)} onClick={() => navigate(c.id)}>
                <span className={s.number}>
                  {c.number ? String(c.number).padStart(2, '0') : <Icon name="info" size={16} />}
                </span>
                <span>{c.term}</span>
                <Icon name="arrowRight" size={17} />
              </button>
            ))}
          </div>
        )}
        {terms.length > 0 && (
          <div role="group" aria-label="Pojmy">
            <p className={s.label} aria-hidden="true">Pojmy</p>
            {terms.map((entry, i) => (
              <button
                type="button"
                key={entry.id}
                {...option(chapters.length + i)}
                onClick={() => navigate(entry.chapter ?? 'slovnicek', entry.term)}
              >
                <span>
                  {entry.term}
                  <span className={s.definition}>{entry.short}</span>
                  <span className={s.destination}>{entry.chapter ? getChapter(entry.chapter).title : 'Slovníček pojmů'}</span>
                </span>
                <Icon name="arrowRight" size={17} />
              </button>
            ))}
          </div>
        )}
      </div>
      {!size && <p className={s.empty}>Nic se nenašlo. Zkus kratší dotaz nebo jiné slovo.</p>}
      <div className={s.footer}>
        <button type="button" onClick={() => navigate('slovnicek', count ? phrase : '')}>
          {count ? `Výsledky ve slovníčku (${count})` : 'Otevřít slovníček'}
          <Icon name="arrowRight" size={16} />
        </button>
        <span aria-hidden="true">↑ ↓ Výběr · Enter Otevřít · Esc {query ? 'Vymazat' : 'Zavřít'}</span>
      </div>
    </dialog>
  );
}
