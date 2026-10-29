/** Id oddílů kapitoly – posun na ně řeší scrollIntoView (routing je přes hash, kotvy nepoužíváme). */
export const SECTION_IDS = {
  dogma: 'bilkoviny-dogma',
  prepis: 'bilkoviny-prepis',
  preklad: 'bilkoviny-preklad',
  kod: 'bilkoviny-kod',
  vlastnost: 'bilkoviny-vlastnost',
} as const;

export type SectionKey = keyof typeof SECTION_IDS;

/** Plynule posune stránku na oddíl a přesune na něj fokus (kvůli klávesnici a čtečkám). */
export function jumpToSection(key: SectionKey, reduceMotion: boolean): void {
  const el = document.getElementById(SECTION_IDS[key]);
  if (!el) return;
  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}
