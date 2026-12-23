/** Oddíly, na které vede úvodní obrázek. Id si oddíl skládá ze svého názvu (viz Section). */
export const SECTION_IDS = {
  dogma: 'bilkoviny--z-genu-bilkovina-z-bilkoviny-vlastnost',
  prepis: 'bilkoviny--prepis-z-dna-do-mrna',
  preklad: 'bilkoviny--preklad-ribozom-cte-po-trojicich',
  kod: 'bilkoviny--geneticky-kod',
  vlastnost: 'bilkoviny--od-bilkoviny-k-vlastnosti',
} as const;

export type SectionKey = keyof typeof SECTION_IDS;
