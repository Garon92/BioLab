/**
 * Lidské chromozomy – přibližná data pro kreslení a simulace.
 * Délky: referenční genom GRCh38 (Mb = milion párů bází).
 * Centromery: přibližný střed centromerické oblasti.
 * Počty genů: přibližný počet genů kódujících bílkoviny (GENCODE/Ensembl), zaokrouhleno.
 * Genetická délka (cM, centimorgany): přibližná délka genetické mapy zprůměrovaná mezi pohlavími.
 */

export type ChromosomeKind = 'autozom' | 'X' | 'Y';

export interface ChromosomeInfo {
  id: string; // '1'…'22', 'X', 'Y'
  kind: ChromosomeKind;
  lengthMb: number;
  /**
   * poloha centromery v GRCh38. U akrocentrických chromozomů obsahuje krátké raménko p
   * v referenci nevyplněné mezery, takže je kreslené raménko p o něco delší (chr14: 17,2 Mb,
   * v kompletním T2T-CHM13 asi 11,4 Mb) – pro poměr délek DNA to stačí, ne pro vzhled v mikroskopu
   */
  centromereMb: number;
  /** poloha centromery jako podíl délky od konce krátkého raménka (p) */
  centromere: number;
  genesApprox: number;
  /** přibližná genetická délka zprůměrovaná mezi pohlavími (cM); u X ženská mapa, u Y 0 */
  cM: number;
  /** akrocentrický = centromera téměř na konci (13, 14, 15, 21, 22) */
  acrocentric: boolean;
}

type Row = [id: string, lengthMb: number, centromereMb: number, genesApprox: number, cM: number];

const ROWS: Row[] = [
  ['1', 248.96, 123.4, 2050, 286],
  ['2', 242.19, 93.9, 1300, 269],
  ['3', 198.3, 90.9, 1080, 223],
  ['4', 190.21, 50.0, 750, 214],
  ['5', 181.54, 48.8, 880, 209],
  ['6', 170.81, 59.8, 1040, 193],
  ['7', 159.35, 60.1, 920, 187],
  ['8', 145.14, 45.2, 680, 170],
  ['9', 138.39, 43.0, 780, 168],
  ['10', 133.8, 39.8, 730, 181],
  ['11', 135.09, 53.4, 1300, 159],
  ['12', 133.28, 35.5, 1030, 173],
  ['13', 114.36, 17.7, 320, 128],
  ['14', 107.04, 17.2, 600, 118],
  ['15', 101.99, 19.0, 600, 128],
  ['16', 90.34, 36.8, 860, 134],
  ['17', 83.26, 25.1, 1180, 129],
  ['18', 80.37, 18.5, 270, 120],
  ['19', 58.62, 26.2, 1470, 109],
  ['20', 64.44, 28.1, 540, 108],
  ['21', 46.71, 12.0, 230, 63],
  ['22', 50.82, 15.0, 440, 72],
  ['X', 156.04, 60.6, 840, 180],
  ['Y', 57.23, 10.4, 60, 0],
];

const ACROCENTRIC = new Set(['13', '14', '15', '21', '22']);

export const CHROMOSOMES: readonly ChromosomeInfo[] = ROWS.map(([id, lengthMb, centromereMb, genesApprox, cM]) => ({
  id,
  kind: id === 'X' ? 'X' : id === 'Y' ? 'Y' : 'autozom',
  lengthMb,
  centromereMb,
  centromere: centromereMb / lengthMb,
  genesApprox,
  cM,
  acrocentric: ACROCENTRIC.has(id),
}));

export const AUTOSOMES: readonly ChromosomeInfo[] = CHROMOSOMES.filter((c) => c.kind === 'autozom');

export function chromosome(id: string): ChromosomeInfo {
  const c = CHROMOSOMES.find((x) => x.id === id);
  if (!c) throw new Error(`Neznámý chromozom ${id}`);
  return c;
}

/** Součet délek autozomů jedné sady (≈ 2 875 Mb) */
export const AUTOSOME_SET_MB = AUTOSOMES.reduce((a, c) => a + c.lengthMb, 0);

/**
 * Poměr délky genetické mapy u žen a mužů vůči průměru (součet `cM` autozomů ≈ 3 541 cM).
 * Ženská mapa autozomů má asi 4 200–4 300 cM, mužská asi 2 600 cM (Kong a kol. 2002: 4 281
 * a 2 590 cM; Campbell a kol. 2015: 41,6 a 26,6 crossing-overu na gametu), takže vajíčko dostane
 * v průměru ≈ 42 crossing-overů na autozomech a spermie ≈ 26 (FACTS.crossoversFemale/Male).
 */
export const MAP_SCALE = { F: 1.19, M: 0.735 } as const;

/**
 * Očekávaný počet crossing-overů na jednom chromozomu, který skončí v gametě
 * (= genetická délka v morganech). U mužů se X a Y kříží jen v malých koncových oblastech (PAR).
 */
export function expectedCrossovers(id: string, producerSex: 'F' | 'M'): number {
  const c = chromosome(id);
  if (c.kind === 'Y') return 0;
  if (c.kind === 'X') return producerSex === 'F' ? c.cM / 100 : 0;
  return (c.cM / 100) * MAP_SCALE[producerSex];
}

/** Mitochondriální DNA – dědí se jen po matce. */
export const MITOCHONDRIAL_DNA = {
  lengthBp: 16569,
  genes: 37,
  proteinGenes: 13,
  tRnaGenes: 22,
  rRnaGenes: 2,
} as const;
