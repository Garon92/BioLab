import type { ChapterId } from '@/content/chapters';
import { FILES_URL } from '@/content/pages';
import { ROOT } from '@/lib/route';
import data from './filmy.json';
import { LINKS } from './scenes';

export interface FilmScene {
  id: string;
  /** kdy obraz ve filmu začíná (sekundy) */
  at: number;
  /** co u něj zazní, po větách */
  say: readonly string[];
  /** oddíl kapitoly s podrobnostmi (konec jeho id za „kapitola--“) */
  see: string;
  /** body shrnutí kapitoly, které obraz ukazuje (od 1) */
  covers: readonly number[];
}

export interface FilmDef {
  /** délka filmu v sekundách */
  seconds: number;
  scenes: readonly FilmScene[];
  /** oddíl s ukázkou, kterou si jde po filmu vyzkoušet */
  demo: string;
}

interface Recorded { v: string; seconds: number; scenes: { id: string; at: number; say: string[] }[] }
/** Co je natočené. Soubor píše studio/na-web.mjs spolu s videi v public/filmy/. */
const RECORDED: Partial<Record<string, Recorded>> = data;

export const FILMS: Partial<Record<ChapterId, FilmDef>> = Object.fromEntries(
  Object.entries(LINKS).flatMap(([id, { demo, scenes }]) => {
    const film = RECORDED[id];
    return film ? [[id, {
      seconds: film.seconds,
      demo,
      scenes: film.scenes.map((s) => { const [see, ...covers] = scenes[s.id]; return { ...s, see, covers }; }),
    }]] : [];
  }),
);

export const hasFilm = (id: ChapterId): boolean => id in FILMS;

/** Videa leží vedle stránek webu. Verze v jednom souboru je nemá kde mít, pouští je z webu. */
const HOME = import.meta.env.MODE === 'single' ? FILES_URL : ROOT;
/** Film (mp4), jeho titulky (vtt) nebo úvodní obrázek (jpg). Otisk v adrese vymění starou uloženou kopii za novou. */
export const filmFile = (id: ChapterId, type: 'mp4' | 'vtt' | 'jpg'): string => `${HOME}filmy/${id}.${type}?v=${RECORDED[id]?.v}`;
