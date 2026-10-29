/** Typografické drobnosti pro texty kapitoly. */

/** nezlomitelná mezera */
export const NB = ' ';

/** „word joiner“ – zakáže zalomení řádku (třeba za pomlčkou v rozsahu 60–70) */
export const WJ = '\u2060';

/**
 * Česká typografie v obyčejných řetězcích: nezlomitelná mezera za číslem (60–70 mutací, 35 let),
 * před % a za jednopísmennými předložkami a spojkami (v, k, s, z, o, u, a, i); rozsah čísel
 * se nezalomí za pomlčkou.
 */
export function nb(text: string): string {
  return text
    .replace(/(\d)–(?=\d)/g, `$1–${WJ}`)
    .replace(/(\d) (?=\S)/g, `$1${NB}`)
    .replace(/(^|[\s(„–])([vkszouaiVKSZOUAI]) /g, `$1$2${NB}`)
    .replace(/ %/g, `${NB}%`);
}
