import type { ChapterId } from './chapters';

const covers = import.meta.glob<string>('../assets/chapters/*.webp', { eager: true, import: 'default' });

export function chapterCover(id: ChapterId) {
  return covers[`../assets/chapters/${id}.webp`];
}
