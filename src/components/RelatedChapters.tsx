import { useId } from 'react';
import { getChapter, type ChapterId } from '@/content/chapters';
import { chapterCover, lessonBanner } from '@/content/covers';
import { chapterHref } from '@/lib/route';
import { Icon } from './Icon';
import s from './RelatedChapters.module.css';

type RelatedChapter = ChapterId | { id: ChapterId; description: string };

export function RelatedChapters({ chapters }: { chapters: readonly RelatedChapter[] }) {
  const heading = useId();
  return (
    <nav className={s.related} aria-labelledby={heading}>
      <h3 id={heading}>Související kapitoly</h3>
      <ul>
        {chapters.map((item) => {
          const { id, description } = typeof item === 'string' ? { id: item, description: undefined } : item;
          return (
            <li key={id}>
              <a href={chapterHref(id)}>
                <img src={chapterCover(id) ?? lessonBanner(id)} alt="" width="50" height="46" loading="lazy" />
                <span>
                  <strong>{getChapter(id).title}</strong>
                  {description}
                </span>
                <Icon name="arrowRight" size={16} />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
