import type { ChapterId } from './chapters';

const covers = import.meta.glob<string>('../assets/chapters/*.webp', { eager: true, import: 'default' });

export function chapterCover(id: ChapterId) {
  return covers[`../assets/chapters/${id}.webp`];
}

const banners = import.meta.glob<string>('../assets/lessons/*.webp', { eager: true, import: 'default' });

export function lessonBanner(id: ChapterId) {
  const subject = id === 'slovnicek' ? 'dvousroubovice' : id === 'prehled' ? 'mitoza-meioza' : id;
  return banners[`../assets/lessons/${subject}.webp`];
}
