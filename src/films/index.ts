import type { ChapterId } from '@/content/chapters';
import type { FilmDef } from './types';

/** Filmy kapitol, jeden soubor na kapitolu. Každý se stahuje zvlášť, až když je potřeba. */
const load = import.meta.glob<{ default: FilmDef }>('./*.film.tsx');

const path = (id: ChapterId) => `./${id}.film.tsx`;

export const hasFilm = (id: ChapterId): boolean => path(id) in load;

const cache = new Map<ChapterId, Promise<FilmDef>>();

export function loadFilm(id: ChapterId): Promise<FilmDef> {
  let film = cache.get(id);
  if (!film) {
    film = load[path(id)]().then((m) => m.default);
    // nepovedené stažení se nesmí zapamatovat, jinak by nepomohlo zkusit to znovu
    film.catch(() => cache.delete(id));
    cache.set(id, film);
  }
  return film;
}

export type { FilmDef, FilmScene, StageProps } from './types';
