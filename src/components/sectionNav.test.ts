import { describe, expect, it } from 'vitest';
import { slugify } from './sectionNav';

describe('slugify (id oddílů z názvů)', () => {
  it('odstraní diakritiku a mezery nahradí pomlčkou', () => {
    expect(slugify('Meiotická laboratoř')).toBe('meioticka-laborator');
    expect(slugify('Proč A jen s T a G jen s C')).toBe('proc-a-jen-s-t-a-g-jen-s-c');
    expect(slugify('Kluk, nebo holka?')).toBe('kluk-nebo-holka');
  });

  it('pomlčky a typografické znaky nezdvojí a nenechá na krajích', () => {
    expect(slugify('DNA se kazí pořád – a pořád se opravuje')).toBe('dna-se-kazi-porad-a-porad-se-opravuje');
    expect(slugify('„Přenašeč“ – co to je?')).toBe('prenasec-co-to-je');
    expect(slugify('23 párů chromozomů')).toBe('23-paru-chromozomu');
  });

  it('pevné mezery z české typografie bere jako mezery', () => {
    expect(slugify('Od genu k bílkovině')).toBe('od-genu-k-bilkovine');
  });

  it('dlouhý název zkrátí bez koncové pomlčky, prázdný nahradí', () => {
    const long = slugify('Velmi dlouhý název oddílu, který by se do adresy nevešel celý, ani kdyby moc chtěl');
    expect(long.length).toBeLessThanOrEqual(64);
    expect(long.endsWith('-')).toBe(false);
    expect(slugify('–')).toBe('oddil');
  });
});
