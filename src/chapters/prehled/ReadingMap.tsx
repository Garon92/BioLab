import { CHAPTERS, PARTS, getChapter, type ChapterId } from '@/content/chapters';
import s from './sections.module.css';

/** Rychlá cesta k jádru věci – kapitoly, které spolu dávají celý příběh dědičnosti. */
export const QUICK_PATH: readonly ChapterId[] = ['meritko', 'chromozomy', 'meioza', 'oplozeni', 'dominance', 'puvod-mutaci'];

export function QuickPath() {
  return (
    <ol className={s.quick} aria-label="Rychlá cesta">
      {QUICK_PATH.map((id, i) => {
        const c = getChapter(id);
        return (
          <li key={id} className={s.quickItem}>
            <a href={`#${id}`} className={s.quickLink}>
              <span className={s.quickNum}>{i + 1}</span>
              <span className={s.quickTitle}>{c.title}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

export function ReadingMap() {
  return (
    <div className={s.map}>
      {PARTS.filter((p) => p.id !== 'uvod').map((part, pi) => {
        const chapters = CHAPTERS.filter((c) => c.part === part.id);
        return (
          <section key={part.id} className={s.part} aria-labelledby={`prehled-part-${part.id}`}>
            <div className={s.partHead}>
              <span className={s.partNum}>Část {pi + 1}</span>
              <h3 id={`prehled-part-${part.id}`} className={s.partTitle}>
                {part.title}
              </h3>
            </div>
            <ul className={s.partList}>
              {chapters.map((c) => {
                const q = QUICK_PATH.indexOf(c.id);
                return (
                  <li key={c.id} className={s.chapterItem}>
                    <a href={`#${c.id}`} className={s.chapterCard} data-quick={q >= 0}>
                      <span className={s.chapterNum}>{c.number ?? '◦'}</span>
                      <span className={s.chapterBody}>
                        <span className={s.chapterTitle}>{c.title}</span>
                        <span className={s.chapterSummary}>{c.summary}</span>
                      </span>
                      {q >= 0 && (
                        <span className={s.quickBadge} title="Kapitola rychlé cesty">
                          rychlá cesta {q + 1}/{QUICK_PATH.length}
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
