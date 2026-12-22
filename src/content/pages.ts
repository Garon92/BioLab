/** Kapitoly jako stránky webu. Stejné údaje používá aplikace i build (scripts/build/finish.mjs). */
import { DEFAULT_CHAPTER, getChapter, type ChapterId } from './chapters';

/** Veřejná adresa webu: pro náhledy odkazů, vyhledávače a mapu webu. */
export const SITE_URL = 'https://garon92.github.io/BioLab/';

/** Cesta ke stránce kapitoly od kořene webu. Úvod leží přímo v kořeni. */
export const pagePath = (id: ChapterId): string => (id === DEFAULT_CHAPTER ? '' : `${id}/`);

export const pageTitle = (id: ChapterId): string => (id === DEFAULT_CHAPTER ? 'BioLab – jak se dědí DNA' : `${getChapter(id).title} · BioLab`);
