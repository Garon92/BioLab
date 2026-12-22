import type { ChapterId } from '@/content/chapters';
import { chapterSources } from '@/content/sources';
import { nbsp } from '@/lib/format';
import { Icon } from './Icon';
import s from './Sources.module.css';

/** Odkud jsou čísla v kapitole. Sbalené, pod kvízem na konci kapitoly. */
export function ChapterSources({ id }: { id: ChapterId }) {
  const groups = chapterSources(id);
  if (!groups.length) return null;
  return (
    <details className={s.chapter}>
      <summary>
        <Icon name="book" size={18} />
        <span>Zdroje k&nbsp;téhle kapitole</span>
        <Icon name="chevronDown" size={17} />
      </summary>
      <ul>
        {groups.map(({ label, url, items }) => (
          <li key={label}>
            {url ? <a href={url}>{nbsp(label)}</a> : <strong>{nbsp(label)}</strong>}
            {items.map((text) => (
              <span key={text}>{nbsp(text)}</span>
            ))}
          </li>
        ))}
      </ul>
    </details>
  );
}
