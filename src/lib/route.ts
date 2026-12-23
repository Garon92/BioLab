/**
 * Adresy kapitol. Na webu má každá kapitola vlastní stránku (/BioLab/crispr/), takže má vlastní náhled odkazu
 * a najdou ji vyhledávače. Jednosouborová verze další stránky nemá, tam zůstává #crispr. Staré odkazy s #
 * fungují všude.
 */
import { DEFAULT_CHAPTER, isChapterId, type ChapterId } from '@/content/chapters';
import { pagePath } from '@/content/pages';

const PAGES = import.meta.env.MODE !== 'single';

/**
 * Id kapitoly z části adresy za `#` nebo za kořenem webu. Snese drobné odchylky ze sdílených odkazů:
 * velká písmena, lomítko na začátku nebo na konci a cokoli za `?`, `&` či dalším lomítkem
 * (#MEIOZA, #/meioza, #meioza/, #meioza?utm_source=…). Neplatné kódování vrátí prázdný řetězec.
 */
export function chapterIdFromHash(hash: string): string {
  let raw: string;
  try {
    raw = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return '';
  }
  return raw.trim().toLowerCase().replace(/^\/+/, '').split(/[/?&#\s]/)[0];
}

/** Kořen webu z adresy libovolné jeho stránky: /BioLab/ pro /BioLab/, /BioLab/index.html i /BioLab/crispr/. */
export function siteRoot(pathname: string): string {
  const parts = pathname.split('/');
  const endsWithChapter = () => isChapterId(parts[parts.length - 1].toLowerCase());
  // za posledním lomítkem je název souboru nebo nic
  if (!endsWithChapter()) parts.pop();
  if (endsWithChapter()) parts.pop();
  return `${parts.join('/')}/`;
}

/** Kořen se během čtení nemění, mění se jen kapitola za ním. */
export const ROOT = typeof window === 'undefined' ? '/' : siteRoot(window.location.pathname);

/**
 * Kapitola se otevře filmem. Celý text s pokusy má stejnou adresu s `?text`, konkrétní oddíl `?text=tovarna-na-gamety`.
 * text: null = film, '' = celá kapitola od začátku, jinak konec id oddílu za `kapitola--`.
 */
export const chapterHref = (id: ChapterId, text: string | null = null): string =>
  (PAGES ? ROOT + pagePath(id) : `#${id}`) + (text === null ? '' : text ? `?text=${text}` : '?text');

const textIn = (query: string): string | null => new URLSearchParams(query).get('text');

/** Co z kapitoly je otevřené: null = film, jinak text (viz chapterHref). */
export const currentText = (): string | null =>
  textIn(PAGES ? window.location.search : (window.location.hash.split('?')[1] ?? ''));

/** Co je v adrese za stránku. Starý odkaz s # má přednost; neznámá stránka se vrátí tak, jak je. */
export function currentPage(): string {
  const { hash, pathname } = window.location;
  const old = chapterIdFromHash(hash);
  const own = PAGES ? chapterIdFromHash(pathname.slice(ROOT.length)) : '';
  return isChapterId(old) || !isChapterId(own) ? old || own : own;
}

export function currentChapter(): ChapterId {
  const page = currentPage();
  return isChapterId(page) ? page : DEFAULT_CHAPTER;
}

/** Srovná adresu do správného tvaru (starý odkaz s #, neznámá kapitola) bez nového záznamu v historii. */
export function tidyAddress(): void {
  const { pathname, search, hash } = window.location;
  const id = currentChapter();
  const wanted = PAGES ? chapterHref(id) + search : `${pathname}${search}${isChapterId(chapterIdFromHash(hash)) ? chapterHref(id, currentText()) : ''}`;
  if (pathname + search + hash !== wanted) history.replaceState(history.state, '', wanted);
}

const listeners = new Set<() => void>();

/** Otevře kapitolu stejně jako klepnutí na odkaz. */
export function openChapter(id: ChapterId, text: string | null = null): void {
  if (!PAGES) {
    window.location.hash = chapterHref(id, text);
    return;
  }
  history.pushState(null, '', chapterHref(id, text));
  listeners.forEach((notify) => notify());
}

/** Ohlásí každou změnu stránky: odkaz, Zpět, Vpřed i starý odkaz s #. Vrací zrušení. */
export function onNavigation(notify: () => void): () => void {
  const event = PAGES ? 'popstate' : 'hashchange';
  listeners.add(notify);
  window.addEventListener(event, notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener(event, notify);
  };
}

/**
 * Klepnutí na odkaz na kapitolu ji otevře bez nového načtení stránky. Otevření v nové kartě, stažení a cizí
 * adresy zůstávají na prohlížeči. Naslouchá až na dokumentu, takže obsluha u odkazu samotného má přednost.
 */
export function followChapterLinks(): () => void {
  if (!PAGES) return () => {};
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target instanceof Element ? e.target.closest('a') : null;
    if (!link || link.target || link.hasAttribute('download') || link.origin !== window.location.origin || link.hash || !link.pathname.startsWith(ROOT)) return;
    const page = chapterIdFromHash(link.pathname.slice(ROOT.length));
    if (page && !isChapterId(page)) return;
    e.preventDefault();
    const id = page && isChapterId(page) ? page : DEFAULT_CHAPTER;
    const text = textIn(link.search);
    if (id === currentChapter() && text === currentText()) window.scrollTo(0, 0);
    else openChapter(id, text);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
