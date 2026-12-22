import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clearGlossaryQuery, GLOSSARY_QUERY_EVENT, peekGlossaryQuery } from '@/lib/glossaryHandoff';
import { Button, ChapterShell, Icon } from '@/components';
import { GLOSSARY, type GlossaryEntry } from '@/content/glossary';
import { PARTS, getChapter, type PartId } from '@/content/chapters';
import { countLabel, formatInt } from '@/lib/format';
import { useReducedMotionPref } from '@/lib/hooks';
import { chapterHref } from '@/lib/route';
import { correctTypos, groupByLetter, matches, rankByMatch, searchTokens, shownAliases, splitHighlights } from './search';
import s from './slovnicek.module.css';

type PartFilter = PartId | 'all';

const SUGGESTIONS = ['alela', 'meióza', 'mutace', 'chromatida', 'telomera'];
/** ukázkové otázky – hledání rozumí i celé větě */
const ASK_EXAMPLES = ['Proč mám modré oči?', 'Po kom mám krevní skupinu?'];

function partOf(e: GlossaryEntry): PartId | undefined {
  return e.chapter ? getChapter(e.chapter).part : undefined;
}

/** Text se zvýrazněnými shodami s dotazem. */
function Hl({ text, tokens }: { text: string; tokens: readonly string[] }) {
  if (!tokens.length) return <>{text}</>;
  const parts = splitHighlights(text, tokens);
  return (
    <>
      {parts.map((p, i) =>
        p.hit ? (
          <mark key={i} className={s.mark}>
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

const allLetters = groupByLetter(GLOSSARY).map((g) => g.letter);
const partsWithTerms = PARTS.filter((p) => GLOSSARY.some((e) => partOf(e) === p.id));
const termCount = (n: number) => countLabel(n, 'pojem', 'pojmy', 'pojmů');

export default function Chapter() {
  // Po návratu z kapitoly má být pod uloženou pozicí zase stejný výběr pojmů.
  // Předání nového dotazu z globálního hledání má přednost.
  const [incoming] = useState(peekGlossaryQuery);
  const [query, setQuery] = useState<string>(() => incoming || history.state?.glossary?.query || '');
  const [part, setPart] = useState<PartFilter>(() => (incoming ? 'all' : history.state?.glossary?.part ?? 'all'));
  // null = všechny definice, jinak seznam ručně odkrytých pojmů při opakování
  const [revealed, setRevealed] = useState<string[] | null>(() => (incoming ? null : history.state?.glossary?.revealed ?? null));
  const compact = revealed !== null;
  useEffect(() => {
    try {
      history.replaceState({ ...history.state, glossary: { query, part, revealed } }, '');
    } catch {
      // Vyhledávání funguje i v prohlížeči, který zápis do historie omezuje.
    }
  }, [query, part, revealed]);

  useEffect(() => {
    clearGlossaryQuery();
    const onQuery = (e: Event) => {
      setPart('all');
      setRevealed(null);
      setQuery((e as CustomEvent<string>).detail);
      clearGlossaryQuery();
    };
    window.addEventListener(GLOSSARY_QUERY_EVENT, onQuery);
    return () => window.removeEventListener(GLOSSARY_QUERY_EVENT, onQuery);
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const lettersRef = useRef<HTMLElement>(null);
  const lettersRowRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [pan, setPan] = useState({ left: false, right: true });
  const statusRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const groupRefs = useRef(new Map<string, HTMLElement | null>());
  const reduced = useReducedMotionPref();

  // překlep („chromozon“): když dotaz nic nenajde, hledá se nejbližší slovo z názvů pojmů
  const phrase = query.trim().replace(/[?!]+$/, '');
  const fix = useMemo(() => correctTypos(GLOSSARY, phrase), [phrase]);
  const tokens = useMemo(() => fix?.tokens ?? searchTokens(phrase), [fix, phrase]);
  const searching = tokens.length > 0;
  const matching = useMemo(() => GLOSSARY.filter((e) => matches(e, tokens)), [tokens]);
  const visible = useMemo(() => (part === 'all' ? matching : matching.filter((e) => partOf(e) === part)), [matching, part]);
  // bez dotazu: abecední skupiny; s dotazem: nejdřív shody v názvu, pak zmínky v popisu
  const groups = useMemo(() => (searching ? [] : groupByLetter(visible)), [visible, searching]);
  const ranked = useMemo(() => (searching ? rankByMatch(visible, tokens) : []), [visible, tokens, searching]);
  const inName = ranked.filter((r) => r.tier < 3).map((r) => r.entry);
  const inText = ranked.filter((r) => r.tier === 3).map((r) => r.entry);
  const present = new Set(groups.map((g) => g.letter));
  const partTitle = part !== 'all' ? PARTS.find((p) => p.id === part)?.title : undefined;

  const partCounts = useMemo(() => {
    const m = new Map<PartId, number>();
    for (const e of matching) {
      const p = partOf(e);
      if (p) m.set(p, (m.get(p) ?? 0) + 1);
    }
    return m;
  }, [matching]);

  // „/“ skočí do vyhledávání (když zrovna nepíšeš jinde)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.matches('input, textarea, select') || t.isContentEditable)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  /** Spodní okraj lepivého prvku (hledání nebo řádku písmen), když je přilepený nahoře; 0, když se nelepí (nízké okno). */
  const stuckBottom = (el: HTMLElement | null) => {
    if (!el) return 0;
    const cs = getComputedStyle(el);
    return cs.position === 'sticky' ? (parseFloat(cs.top) || 0) + el.offsetHeight : 0;
  };

  // Při otevření mobilní klávesnice ponech pod polem místo na výsledky.
  const alignSearch = () => {
    const bar = toolbarRef.current;
    if (!bar || document.activeElement !== inputRef.current || !window.matchMedia('(pointer: coarse)').matches) return;
    const offset = bar.getBoundingClientRect().bottom - stuckBottom(bar);
    if (offset > 1) window.scrollBy(0, offset);
  };

  // Při přepínání zobrazení zachovej právě čtené heslo pod lištou.
  const anchor = useRef<HTMLElement | null>(null);
  const toggleMode = () => {
    const limit = Math.max(stuckBottom(lettersRef.current), stuckBottom(toolbarRef.current));
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < limit) {
      const item = Array.from(list.querySelectorAll<HTMLElement>('[data-entry]')).find((el) => el.getBoundingClientRect().bottom > limit + 12);
      const group = item?.closest('section');
      anchor.current = group && group.getBoundingClientRect().top >= limit - 8 ? group : item ?? null;
    }
    setRevealed(compact ? null : []);
  };
  useLayoutEffect(() => {
    if (!anchor.current) return;
    const limit = Math.max(stuckBottom(lettersRef.current), stuckBottom(toolbarRef.current));
    window.scrollBy(0, anchor.current.getBoundingClientRect().top - limit);
    anchor.current = null;
  }, [compact]);

  const toggleTerm = useCallback((id: string) => {
    setRevealed((ids) => (ids === null ? null : ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  }, []);
  const renderEntry = (e: GlossaryEntry) => (
    <Entry key={e.id} e={e} tokens={tokens} compact={compact} open={!revealed || revealed.includes(e.id)} onToggle={toggleTerm} />
  );

  // skok na písmeno: nadpis skupiny skončí těsně pod lepivým hledáním a řádkem písmen
  const jump = (letter: string) => {
    const group = groupRefs.current.get(letter);
    if (!group) return;
    const y = group.getBoundingClientRect().top + window.scrollY - Math.max(stuckBottom(lettersRef.current), stuckBottom(toolbarRef.current));
    window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
    group.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };

  // které písmeno právě čteš: poslední skupina, jejíž nadpis už zajel pod přilepený řádek písmen
  useEffect(() => {
    if (searching) {
      setCurrent(null);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const bar = lettersRef.current;
      if (!bar) return;
      // na nízkém okně se písmena nelepí – hranicí je pak spodek lepivého hledání
      const limit = Math.max(bar.getBoundingClientRect().bottom, toolbarRef.current?.getBoundingClientRect().bottom ?? 0) + 12;
      let cur = groups[0]?.letter ?? null;
      for (const g of groups) {
        const el = groupRefs.current.get(g.letter);
        if (!el) continue;
        if (el.getBoundingClientRect().top > limit) break;
        cur = g.letter;
      }
      // Poslední krátkou skupinu už nejde posunout až k horní liště.
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      setCurrent(atEnd ? groups[groups.length - 1]?.letter ?? null : cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(onScroll);
    if (listRef.current) observer.observe(listRef.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [groups, searching]);

  // Na mobilu se do výřezu vždy vejde celý počet písmen.
  useLayoutEffect(() => {
    const row = lettersRowRef.current;
    if (!row) return;
    const update = () => {
      const left = row.scrollLeft > 1;
      const right = row.scrollWidth > row.scrollLeft + row.clientWidth + 1;
      setPan((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const observer = new ResizeObserver(() => {
      row.style.setProperty('--letter-count', String(Math.max(1, Math.floor((row.clientWidth + 2) / 39))));
      update();
    });
    observer.observe(row);
    row.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', update);
    };
  }, [searching]);

  // Aktuální písmeno v posuvném řádku drž na očích.
  useEffect(() => {
    const row = lettersRowRef.current;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    if (!current) {
      row.scrollLeft = 0;
      return;
    }
    const btn = row.querySelector<HTMLElement>(`[data-letter="${current}"]`);
    if (!btn) return;
    const rb = btn.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    if (rb.left < rr.left + 16) row.scrollLeft -= rr.left + 16 - rb.left;
    else if (rb.right > rr.right - 28) row.scrollLeft += rb.right - (rr.right - 28);
  }, [current]);

  // po změně dotazu nebo filtru ukaž začátek výsledků, i když je stránka posunutá hluboko dolů
  const resultsKey = `${tokens.join(' ')}|${part}`;
  const lastKey = useRef(resultsKey);
  useEffect(() => {
    if (lastKey.current === resultsKey) return;
    lastKey.current = resultsKey;
    const status = statusRef.current;
    if (!status) return;
    const limit = Math.max(stuckBottom(lettersRef.current), stuckBottom(toolbarRef.current));
    const top = status.getBoundingClientRect().top;
    if (top < limit) window.scrollTo({ top: window.scrollY + top - limit - 4, behavior: 'auto' });
    else alignSearch();
  }, [resultsKey]);

  const modeTitle = compact ? 'Ukázat definice' : 'Skrýt definice';
  const scrollLetters = (direction: number) => {
    const row = lettersRowRef.current;
    if (row) row.scrollBy({ left: direction * (row.clientWidth - 40), behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <ChapterShell id="slovnicek">
      <div className={s.page}>
        <div className={s.toolbar} ref={toolbarRef} role="search" aria-label="Slovníček">
          <div className={s.searchRow}>
            <label htmlFor="gl-search" className="visually-hidden">
              Hledat v pojmech
            </label>
            <span className={s.searchIcon} aria-hidden="true">
              <Icon name="search" size={20} />
            </span>
            <input
              ref={inputRef}
              id="gl-search"
              type="search"
              className={s.search}
              placeholder="Hledej pojem…"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              value={query}
              onFocus={alignSearch}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // výsledky už jsou vidět: na dotykovém displeji Enter jen schová klávesnici
                if (e.key === 'Enter' && window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur();
                if (e.key === 'Escape' && query) {
                  e.preventDefault();
                  setQuery('');
                }
              }}
              aria-describedby="gl-count"
            />
            {query ? (
              <button type="button" className={s.clear} onClick={clear} aria-label="Smazat hledání" title="Smazat hledání">
                <Icon name="close" size={16} />
              </button>
            ) : (
              <kbd className={`bl-kbd ${s.kbd}`} title="Stiskni / a můžeš rovnou psát">
                /
              </kbd>
            )}
          </div>
          <label className={s.topic} data-active={part !== 'all'} title={partTitle ?? 'Filtrovat podle tématu'}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 5h18l-7 8v5l-4 2v-7z" />
            </svg>
            <span>{partTitle ?? 'Všechna témata'}</span>
            <select aria-label="Filtrovat podle tématu" value={part} onChange={(e) => setPart(e.target.value as PartFilter)}>
              <option value="all">Všechna témata ({formatInt(matching.length)})</option>
              {partsWithTerms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatInt(partCounts.get(p.id) ?? 0)})
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={16} />
          </label>
          <button type="button" className={s.mode} onClick={toggleMode} title={modeTitle} aria-label={modeTitle} data-active={compact}>
            <Icon name={compact ? 'eye' : 'eyeOff'} size={19} />
            <span>{modeTitle}</span>
          </button>
        </div>

        {!searching && (
          <nav ref={lettersRef} className={s.lettersBar} aria-label="Skok na písmeno">
            <button type="button" className={s.pan} disabled={!pan.left} onClick={() => scrollLetters(-1)} aria-label="Předchozí písmena">
              <Icon name="chevronRight" size={18} />
            </button>
            <div
              className={s.letters}
              ref={lettersRowRef}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
                const index = buttons.indexOf(e.target as HTMLButtonElement);
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : index + (e.key === 'ArrowLeft' ? -1 : 1);
                buttons[next]?.focus();
              }}
            >
              {allLetters.map((l) => (
                <button
                  key={l}
                  type="button"
                  className={s.letter}
                  data-letter={l}
                  disabled={!present.has(l)}
                  aria-current={current === l ? 'location' : undefined}
                  onClick={() => jump(l)}
                  aria-label={`Pojmy na ${l}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <button type="button" className={s.pan} disabled={!pan.right} onClick={() => scrollLetters(1)} aria-label="Další písmena">
              <Icon name="chevronRight" size={18} />
            </button>
          </nav>
        )}

        <div ref={statusRef} className={s.summary}>
          <p id="gl-count" className={s.count} aria-live="polite" aria-atomic="true">
            {visible.length ? termCount(visible.length) : 'Nic nenalezeno'}
            {fix && visible.length > 0 && <> pro „{fix.shown}“ (na „{query.trim()}“ nic přesně neodpovídá)</>}
            {searching && !fix && <span className={s.printQuery}> pro „{query.trim()}“</span>}
          </p>
          {partTitle && (
            <button type="button" className={s.removeTopic} onClick={() => setPart('all')} aria-label={`Zrušit filtr ${partTitle}`}>
              <span>{partTitle}</span>
              <span>Zrušit filtr</span>
              <Icon name="close" size={15} />
            </button>
          )}
          {compact && visible.length > 0 ? (
            <p className={s.tip}>Kliknutím na pojem odkryješ definici.</p>
          ) : !searching && !partTitle && (
            <div className={s.examples}>
              <span>Zkus třeba</span>
              {ASK_EXAMPLES.map((q) => (
                <button key={q} type="button" className={s.askLink} onClick={() => setQuery(q)}>{q}</button>
              ))}
            </div>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            query={query.trim()}
            elsewhere={part !== 'all' ? matching.length : 0}
            partTitle={partTitle}
            onAll={() => setPart('all')}
            onClear={clear}
            onSuggest={(w) => {
              setQuery(w);
              setPart('all');
            }}
          />
        ) : searching ? (
          <div className={s.list} ref={listRef}>
            {inName.length > 0 && <dl className={s.entries}>{inName.map(renderEntry)}</dl>}
            {inText.length > 0 && (
              <section className={s.mentions} aria-labelledby="gl-mentions">
                <h2 id="gl-mentions" className={s.mentionsHead}>
                  Zmínky v popisu
                </h2>
                <dl className={s.entries}>{inText.map(renderEntry)}</dl>
              </section>
            )}
          </div>
        ) : (
          <div className={s.list} ref={listRef}>
            {groups.map((g) => (
              <section
                key={g.letter}
                className={s.group}
                aria-labelledby={`gl-letter-${g.letter}`}
                ref={(el) => {
                  groupRefs.current.set(g.letter, el);
                }}
              >
                <h2 id={`gl-letter-${g.letter}`} className={s.groupLetter} tabIndex={-1}>
                  {g.letter}
                </h2>
                <dl className={s.entries}>{g.items.map(renderEntry)}</dl>
              </section>
            ))}
          </div>
        )}
      </div>
    </ChapterShell>
  );
}

interface EntryProps {
  e: GlossaryEntry;
  tokens: readonly string[];
  compact: boolean;
  open: boolean;
  onToggle: (id: string) => void;
}

const Entry = memo(function Entry({ e, tokens, compact, open, onToggle }: EntryProps) {
  const chapter = e.chapter ? getChapter(e.chapter) : null;
  const aliases = shownAliases(e, tokens);
  const term = <Hl text={e.term} tokens={tokens} />;
  return (
    <div className={s.entry} data-entry={e.id} data-folded={!open}>
      <dt className={s.term}>
        {compact ? (
          <button
            type="button"
            onClick={() => onToggle(e.id)}
            aria-expanded={open}
            aria-controls={chapter ? `gl-def-${e.id} gl-ref-${e.id}` : `gl-def-${e.id}`}
          >
            <span>{term}</span>
            <Icon name="chevronDown" size={19} />
          </button>
        ) : term}
      </dt>
      <dd className={s.def} id={`gl-def-${e.id}`}>
        <p><Hl text={e.short} tokens={tokens} /></p>
        {e.more && <p><Hl text={e.more} tokens={tokens} /></p>}
        {aliases.length > 0 && (
          <p className={s.aliases}>
            <span className={s.related}>Souvisí</span>{' '}
            {aliases.map((a, i) => (
              <span key={a}>
                {i > 0 && ', '}
                <Hl text={a} tokens={tokens} />
              </span>
            ))}
          </p>
        )}
      </dd>
      {chapter && (
        <dd className={s.reference} id={`gl-ref-${e.id}`}>
          <a className={s.where} href={chapterHref(chapter.id)}>
            <span className="visually-hidden">
              {chapter.number !== null ? `Kapitola ${chapter.number} – ` : 'Mapa – '}
            </span>
            <span>{chapter.title}</span>
            <Icon name="arrowRight" size={15} />
          </a>
        </dd>
      )}
    </div>
  );
});

function EmptyState({
  query,
  elsewhere,
  partTitle,
  onAll,
  onClear,
  onSuggest,
}: {
  query: string;
  elsewhere: number;
  partTitle?: string;
  onAll: () => void;
  onClear: () => void;
  onSuggest: (word: string) => void;
}) {
  return (
    <div className={s.empty} role="status">
      <p className={s.emptyTitle}>
        {query ? (
          partTitle ? (
            <>
              Pro „{query}“ jsme v tématu „{partTitle}“ nic nenašli.
            </>
          ) : (
            <>Pro „{query}“ jsme nic nenašli.</>
          )
        ) : (
          <>V tématu „{partTitle}“ nic není.</>
        )}
      </p>
      {elsewhere > 0 ? (
        <div className={s.emptyRow}>
          <span>V ostatních tématech je {countLabel(elsewhere, 'shoda', 'shody', 'shod')}.</span>
          <Button size="sm" variant="primary" onClick={onAll}>
            Hledat ve všech tématech
          </Button>
        </div>
      ) : (
        <>
          <p>Zkus kratší nebo jiné slovo. Diakritiku psát nemusíš.</p>
          <div className={s.emptyRow}>
            {SUGGESTIONS.map((w) => (
              <Button key={w} size="sm" onClick={() => onSuggest(w)}>
                {w}
              </Button>
            ))}
          </div>
        </>
      )}
      {query && (
        <div>
          <Button size="sm" variant="ghost" icon="close" onClick={onClear}>
            Zrušit hledání
          </Button>
        </div>
      )}
    </div>
  );
}
