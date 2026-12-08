/**
 * Typografické drobnosti pro texty kapitoly. Pevné mezery v běžném textu doplňuje aplikace sama
 * (`src/lib/typography.ts`); tyhle znaky jsou jen pro místa, kam typografie nedosáhne – třeba
 * „≈ 51“, kde je značka a číslo v různých prvcích.
 */

/** nezlomitelná mezera */
export const NB = '\u00a0';

/** „word joiner“ – zakáže zalomení řádku (třeba za pomlčkou v rozsahu 60–70) */
export const WJ = '\u2060';
