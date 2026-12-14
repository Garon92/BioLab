import { useEffect, useMemo, useRef, useState } from 'react';
import { clearGlossaryQuery, GLOSSARY_QUERY_EVENT, peekGlossaryQuery } from '@/lib/glossaryHandoff';
import { Button, ChapterLink, ChapterShell, Icon } from '@/components';
import { GLOSSARY, type GlossaryEntry } from '@/content/glossary';
import { PARTS, getChapter, type ChapterId, type PartId } from '@/content/chapters';
import { countLabel, formatInt, plural } from '@/lib/format';
import { useReducedMotionPref } from '@/lib/hooks';
import { correctTypos, groupByLetter, matches, rankByMatch, searchTokens, shownAliases, splitHighlights } from './search';
import s from './slovnicek.module.css';

type PartFilter = PartId | 'all';

const SUGGESTIONS = ['alela', 'meióza', 'mutace', 'chromatida', 'telomera'];
/** ukázkové otázky – hledání rozumí i celé větě */
const ASK_EXAMPLES = ['proč mám modré oči', 'po kom mám krevní skupinu'];

function partOf(e: GlossaryEntry): PartId | undefined {
  return e.chapter ? getChapter(e.chapter).part : undefined;
}

/** Text se zvýrazněnými shodami s dotazem. */
function Hl({ text, tokens }: { text: string; tokens: readonly string[] }) {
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

export default function Chapter() {
  // slovo předané z rychlého hledání v panelu („Zobrazit všech … ve slovníčku“)
  const [query, setQuery] = useState(peekGlossaryQuery);
  useEffect(() => {
    clearGlossaryQuery();
    const onQuery = (e: Event) => {
      setPart('all');
      setQuery((e as CustomEvent<string>).detail);
      clearGlossaryQuery();
    };
    window.addEventListener(GLOSSARY_QUERY_EVENT, onQuery);
    return () => window.removeEventListener(GLOSSARY_QUERY_EVENT, onQuery);
  }, []);
  const [part, setPart] = useState<PartFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const lettersRef = useRef<HTMLElement>(null);
  const lettersRowRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const groupRefs = useRef(new Map<string, HTMLElement | null>());
  const reduced = useReducedMotionPref();

  // překlep („chromozon“): když dotaz nic nenajde, hledá se nejbližší slovo z názvů pojmů
  const fix = useMemo(() => correctTypos(GLOSSARY, query), [query]);
  const tokens = useMemo(() => fix?.tokens ?? searchTokens(query), [fix, query]);
  const searching = tokens.length > 0;
  const matching = useMemo(() => GLOSSARY.filter((e) => matches(e, tokens)), [tokens]);
  const visible = useMemo(() => (part === 'all' ? matching : matching.filter((e) => partOf(e) === part)), [matching, part]);
  // bez dotazu: abecední skupiny; s dotazem: nejdřív shody v názvu, pak zmínky v popisu
  const groups = useMemo(() => (searching ? [] : groupByLetter(visible)), [visible, searching]);
  const ranked = useMemo(() => (searching ? rankByMatch(visible, tokens) : []), [visible, tokens, searching]);
  const inName = ranked.filter((r) => r.tier < 3).map((r) => r.entry);
  const inText = ranked.filter((r) => r.tier === 3).map((r) => r.entry);
  const allLetters = useMemo(() => groupByLetter(GLOSSARY).map((g) => g.letter), []);
  const present = new Set(groups.map((g) => g.letter));
  const partTitle = part !== 'all' ? PARTS.find((p) => p.id === part)?.title : undefined;

  const partCounts = useMemo(() => {
    const m = new Map<PartFilter, number>([['all', matching.length]]);
    for (const e of matching) {
      const p = partOf(e);
      if (p) m.set(p, (m.get(p) ?? 0) + 1);
    }
    return m;
  }, [matching]);
  const partsWithTerms = PARTS.filter((p) => GLOSSARY.some((e) => partOf(e) === p.id));

  // „/“ skočí do vyhledávání (když zrovna nepíšeš jinde)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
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

  // skok na písmeno: nadpis skupiny skončí těsně pod lepivým hledáním a řádkem písmen
  const jump = (letter: string) => {
    const group = groupRefs.current.get(letter);
    if (!group) return;
    const y = group.getBoundingClientRect().top + window.scrollY - Math.max(stuckBottom(lettersRef.current), stuckBottom(toolbarRef.current)) - 8;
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
      let cur: string | null = null;
      for (const g of groups) {
        const el = groupRefs.current.get(g.letter);
        if (!el) continue;
        if (el.getBoundingClientRect().top > limit) break;
        cur = g.letter;
      }
      setCurrent(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [groups, searching]);

  // na mobilu je řádek písmen posuvný – aktuální písmeno v něm drž na očích;
  // nad prvním písmenem (rychlý skok na začátek stránky) ukaž zase začátek abecedy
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
    const limit = stuckBottom(toolbarRef.current);
    const top = status.getBoundingClientRect().top;
    if (top < limit) window.scrollTo({ top: window.scrollY + top - limit - 4, behavior: 'auto' });
  }, [resultsKey]);

  const countText = searching
    ? visible.length === 0
      ? 'Nic nenalezeno'
      : `${plural(visible.length, 'Nalezen', 'Nalezeny', 'Nalezeno')} ${countLabel(visible.length, 'pojem', 'pojmy', 'pojmů')}`
    : part === 'all'
      ? `Všech ${countLabel(GLOSSARY.length, 'pojem', 'pojmy', 'pojmů')}, seřazených podle abecedy`
      : visible.length === 0
        ? 'Nic nenalezeno'
        : `${countLabel(visible.length, 'pojem', 'pojmy', 'pojmů')} z části „${partTitle}“, podle abecedy`;

  return (
    <ChapterShell id="slovnicek">
      <div className={s.page}>
        <div className={s.toolbar} ref={toolbarRef}>
          <div className={s.searchRow}>
            <label htmlFor="gl-search" className="visually-hidden">
              Hledat v pojmech
            </label>
            <span className={s.searchIcon} aria-hidden="true">
              <SearchIcon />
            </span>
            <input
              ref={inputRef}
              id="gl-search"
              type="search"
              className={s.search}
              placeholder="Hledej pojem nebo otázku"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              value={query}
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
        </div>

        <div className={s.filters} role="group" aria-label="Filtrovat podle části aplikace">
          <Chip label="Vše" active={part === 'all'} count={partCounts.get('all') ?? 0} onClick={() => setPart('all')} />
          {partsWithTerms.map((p) => (
            <Chip key={p.id} label={p.title} active={part === p.id} count={partCounts.get(p.id) ?? 0} onClick={() => setPart(p.id)} />
          ))}
        </div>

        <p id="gl-count" ref={statusRef} className={s.count} data-line={searching || undefined} aria-live="polite">
          {countText}
          {searching && visible.length > 0 && (
            <>
              {' '}
              pro „<strong>{fix ? fix.shown : query.trim()}</strong>“
              {fix && <> (na „{query.trim()}“ nic přesně neodpovídá)</>}
            </>
          )}
        </p>

        {!searching && (
          <p className={s.askHint}>
            Ptát se můžeš i celou větou, třeba{' '}
            {ASK_EXAMPLES.map((q, i) => (
              <span key={q}>
                {i > 0 && ' nebo '}
                <button
                  type="button"
                  className={s.askLink}
                  onClick={() => {
                    setQuery(q);
                    setPart('all');
                  }}
                >
                  „{q}“
                </button>
              </span>
            ))}
            .
          </p>
        )}

        {!searching && (
          <nav ref={lettersRef} className={s.lettersBar} aria-label="Skok na písmeno">
            <div className={s.letters} ref={lettersRowRef}>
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
          </nav>
        )}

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
          <div className={s.results}>
            {inName.length > 0 && (
              <dl className={s.entries}>
                {inName.map((e) => (
                  <Entry key={e.id} e={e} tokens={tokens} />
                ))}
              </dl>
            )}
            {inText.length > 0 && (
              <section className={s.mentions} aria-labelledby={inName.length > 0 ? 'gl-mentions' : undefined}>
                {inName.length > 0 && (
                  <h2 id="gl-mentions" className={s.mentionsHead}>
                    Zmínky v popisu jiných pojmů <span className={s.mentionsCount}>{formatInt(inText.length)}</span>
                  </h2>
                )}
                <dl className={s.entries}>
                  {inText.map((e) => (
                    <Entry key={e.id} e={e} tokens={tokens} />
                  ))}
                </dl>
              </section>
            )}
          </div>
        ) : (
          <div className={s.list}>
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
                <dl className={s.entries}>
                  {g.items.map((e) => (
                    <Entry key={e.id} e={e} tokens={tokens} />
                  ))}
                </dl>
              </section>
            ))}
          </div>
        )}
      </div>
    </ChapterShell>
  );
}

function Chip({ active, count, onClick, label }: { active: boolean; count: number; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      className={s.chip}
      aria-pressed={active}
      onClick={onClick}
      data-empty={count === 0}
      aria-label={`${label}: ${countLabel(count, 'pojem', 'pojmy', 'pojmů')}`}
    >
      <span>{label}</span>
      <span className={s.chipCount} aria-hidden="true">
        {formatInt(count)}
      </span>
    </button>
  );
}

function Entry({ e, tokens }: { e: GlossaryEntry; tokens: readonly string[] }) {
  const chapter = e.chapter ? getChapter(e.chapter as ChapterId) : null;
  // aliasy jsou tvary, synonyma i příbuzná slova (enzym, spermatocyt…), proto „Souvisí“, ne „Také“
  const aliases = shownAliases(e, tokens);
  return (
    <div className={s.entry}>
      <dt className={s.term}>
        <Hl text={e.term} tokens={tokens} />
      </dt>
      <dd className={s.def}>
        <p>
          <Hl text={e.short} tokens={tokens} />
        </p>
        {e.more && (
          <p className={s.more}>
            <Hl text={e.more} tokens={tokens} />
          </p>
        )}
        {(aliases.length > 0 || chapter) && (
          <p className={s.meta}>
            {aliases.length > 0 && (
              <span className={s.aliases}>
                Souvisí:{' '}
                {aliases.map((a, i) => (
                  <span key={a}>
                    {i > 0 && ', '}
                    <Hl text={a} tokens={tokens} />
                  </span>
                ))}
              </span>
            )}
            {chapter && (
              <span className={s.where}>
                Víc v kapitole{chapter.number !== null ? ` ${chapter.number}` : ''}: <ChapterLink to={chapter.id} />
              </span>
            )}
          </p>
        )}
      </dd>
    </div>
  );
}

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
              Pro „{query}“ jsme v části „{partTitle}“ nic nenašli.
            </>
          ) : (
            <>Pro „{query}“ jsme nic nenašli.</>
          )
        ) : (
          <>V části „{partTitle}“ nic není.</>
        )}
      </p>
      {elsewhere > 0 ? (
        <div className={s.emptyRow}>
          <span>V ostatních částech je ale {countLabel(elsewhere, 'shoda', 'shody', 'shod')}.</span>
          <Button size="sm" variant="primary" onClick={onAll}>
            Hledat ve všech částech
          </Button>
        </div>
      ) : (
        <>
          <p className={s.emptyText}>Zkus kratší nebo jiné slovo. Diakritiku psát nemusíš.</p>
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

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}
