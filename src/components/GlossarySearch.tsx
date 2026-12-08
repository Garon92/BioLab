import { useId, useMemo, useState } from 'react';
import { GLOSSARY } from '@/content/glossary';
import { getChapter, type ChapterId } from '@/content/chapters';
// stejné hledání jako na stránce slovníčku (bez diakritiky, české tvary slov, pořadí podle shody v názvu)
import { correctTypos, rankByMatch, searchTokens } from '@/chapters/slovnicek/search';
import { handGlossaryQuery } from '@/lib/glossaryHandoff';
import { Icon } from './Icon';

const MAX_RESULTS = 5;

/**
 * Rychlé hledání pojmu z postranního panelu: definice se ukáže hned pod polem,
 * takže čtenář nemusí odcházet z kapitoly. Odkaz vede do kapitoly, která pojem vysvětluje.
 */
export function GlossarySearch({ onNavigate }: { onNavigate?: () => void }) {
  const [query, setQuery] = useState('');
  const id = useId();
  const active = query.trim().length >= 2;
  // překlep („chromozon“): když dotaz nic nenajde, hledá se nejbližší slovo z názvů pojmů
  const fix = useMemo(() => (active ? correctTypos(GLOSSARY, query) : null), [active, query]);
  const tokens = useMemo(() => fix?.tokens ?? searchTokens(GLOSSARY, query), [fix, query]);
  const ranked = useMemo(() => (active ? rankByMatch(GLOSSARY, tokens) : []), [active, tokens]);
  const results = ranked.slice(0, MAX_RESULTS);

  return (
    <div className="bl-gsearch" role="search">
      <label className="bl-gsearch__field">
        <Icon name="search" size={16} className="bl-gsearch__icon" aria-hidden="true" />
        <input
          type="search"
          className="bl-gsearch__input"
          placeholder="Hledat pojem…"
          aria-label="Hledat pojem ve slovníčku"
          aria-controls={id}
          // klávesnice telefonu: odborné slovo neopravovat ani nezvětšovat, klávesa Enter = „Hledat“
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.stopPropagation();
              setQuery('');
            }
            // výsledky už jsou vidět: na dotykovém displeji Enter jen schová klávesnici, ať je nezakrývá
            if (e.key === 'Enter' && window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur();
          }}
        />
      </label>
      <div id={id} aria-live="polite">
        {active &&
          (results.length ? (
            <>
              {fix && <p className="bl-gsearch__empty">Nic přesně neodpovídá, ukazuji „{fix.shown}“.</p>}
              <ul className="bl-gsearch__list">
                {results.map(({ entry }) => {
                  const chapter = entry.chapter ? getChapter(entry.chapter as ChapterId) : null;
                  return (
                    <li key={entry.id} className="bl-gsearch__item">
                      <span className="bl-gsearch__term">{entry.term}</span>
                      <span className="bl-gsearch__short">{entry.short}</span>
                      {chapter && (
                        <a href={`#${chapter.id}`} className="bl-gsearch__link" onClick={onNavigate}>
                          {chapter.number !== null ? `Kapitola ${chapter.number}: ` : ''}
                          {chapter.title} →
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
              {ranked.length > MAX_RESULTS && (
                <p className="bl-gsearch__empty">
                  <a
                    href="#slovnicek"
                    onClick={() => {
                      handGlossaryQuery(query.trim());
                      onNavigate?.();
                    }}
                  >
                    Zobrazit všech {ranked.length} ve slovníčku →
                  </a>
                </p>
              )}
            </>
          ) : (
            <p className="bl-gsearch__empty">
              Nic nenalezeno.{' '}
              <a href="#slovnicek" onClick={onNavigate}>
                Otevřít slovníček →
              </a>
            </p>
          ))}
      </div>
    </div>
  );
}
