import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { NUMBERED, type ChapterId, type ChapterMeta } from '@/content/chapters';
import { usePersistentState } from '@/lib/hooks';
import { Icon } from './Icon';

type Bookmarks = { saved: ReadonlySet<ChapterId>; toggle: (id: ChapterId) => void };
const BookmarkContext = createContext<Bookmarks>({ saved: new Set(), toggle: () => {} });

export function BookmarkProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = usePersistentState<ChapterId[]>('biolab.bookmarks', []);
  const bookmarks = useMemo(() => {
    const saved = new Set(NUMBERED.filter((c) => Array.isArray(ids) && ids.includes(c.id)).map((c) => c.id));
    const toggle = (id: ChapterId) => setIds(saved.has(id) ? [...saved].filter((v) => v !== id) : [...saved, id]);
    return { saved, toggle };
  }, [ids, setIds]);
  return <BookmarkContext.Provider value={bookmarks}>{children}</BookmarkContext.Provider>;
}

export function useBookmarks() {
  return useContext(BookmarkContext).saved;
}

export function BookmarkButton({ chapter }: { chapter: ChapterMeta }) {
  const { saved, toggle } = useContext(BookmarkContext);
  const marked = saved.has(chapter.id);
  const label = marked ? 'Odebrat z uložených' : 'Uložit kapitolu';
  return (
    <button
      type="button"
      className="bl-bookmark"
      aria-label={'Uložit kapitolu – ' + chapter.title}
      aria-pressed={marked}
      title={label}
      onClick={() => toggle(chapter.id)}
    >
      <Icon name="bookmark" size={18} fill={marked ? 'currentColor' : 'none'} />
    </button>
  );
}
