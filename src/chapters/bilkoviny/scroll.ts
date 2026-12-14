export const SECTION_IDS = {
  dogma: 'bilkoviny-dogma',
  prepis: 'bilkoviny-prepis',
  preklad: 'bilkoviny-preklad',
  kod: 'bilkoviny-kod',
  vlastnost: 'bilkoviny-vlastnost',
} as const;

export type SectionKey = keyof typeof SECTION_IDS;
