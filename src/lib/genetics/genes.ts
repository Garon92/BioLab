/**
 * Skutečné geny používané v ukázkách. Polohy jsou přibližné (referenční genom GRCh38, Mb = milion bp).
 */
import { substitute, deleteRange } from './dna';

export type InheritancePattern =
  | 'AR' // autozomálně recesivní
  | 'AD' // autozomálně dominantní
  | 'XR' // recesivní vázaná na X
  | 'kodominance'
  | 'polygenní'
  | 'Y'
  | 'riziko'; // varianta zvyšuje riziko, nejde o jednoduchou mendelovskou dědičnost

export const INHERITANCE_LABEL: Readonly<Record<InheritancePattern, string>> = {
  AR: 'autozomálně recesivní',
  AD: 'autozomálně dominantní',
  XR: 'recesivní, vázaná na X',
  kodominance: 'kodominance',
  'polygenní': 'mnoho genů + prostředí',
  Y: 'na chromozomu Y (z otce na syna)',
  riziko: 'ovlivňuje riziko',
};

export interface NotableGene {
  symbol: string;
  chromosome: string;
  /** cytogenetická poloha, např. 7q31.2 */
  band: string;
  /** přibližná poloha na chromozomu v Mb */
  positionMb: number;
  nameCs: string;
  /** s čím je gen spojen – vlastnost nebo onemocnění */
  traitCs: string;
  pattern?: InheritancePattern;
}

export const NOTABLE_GENES: readonly NotableGene[] = [
  { symbol: 'RHD', chromosome: '1', band: '1p36.11', positionMb: 25.3, nameCs: 'antigen RhD', traitCs: 'Rh faktor krve (Rh+ / Rh−)', pattern: 'AD' },
  { symbol: 'F5', chromosome: '1', band: '1q24.2', positionMb: 169.5, nameCs: 'srážecí faktor V', traitCs: 'Leidenská mutace – sklon k trombóze', pattern: 'riziko' },
  { symbol: 'LCT', chromosome: '2', band: '2q21.3', positionMb: 135.8, nameCs: 'laktáza', traitCs: 'trávení mléčného cukru v dospělosti', pattern: 'AD' },
  { symbol: 'MLH1', chromosome: '3', band: '3p22.2', positionMb: 37.0, nameCs: 'oprava chybně spárovaných bází', traitCs: 'Lynchův syndrom (dědičné riziko rakoviny tlustého střeva)', pattern: 'AD' },
  { symbol: 'HTT', chromosome: '4', band: '4p16.3', positionMb: 3.1, nameCs: 'huntingtin', traitCs: 'Huntingtonova choroba', pattern: 'AD' },
  { symbol: 'FGFR3', chromosome: '4', band: '4p16.3', positionMb: 1.8, nameCs: 'receptor růstového faktoru 3', traitCs: 'achondroplazie (nejčastější forma nízkého vzrůstu)', pattern: 'AD' },
  { symbol: 'SMN1', chromosome: '5', band: '5q13.2', positionMb: 70.9, nameCs: 'protein přežití motoneuronů', traitCs: 'spinální svalová atrofie', pattern: 'AR' },
  { symbol: 'APC', chromosome: '5', band: '5q22.2', positionMb: 112.7, nameCs: 'APC – brzda buněčného dělení', traitCs: 'familiární adenomatózní polypóza', pattern: 'AD' },
  { symbol: 'HFE', chromosome: '6', band: '6p22.2', positionMb: 26.1, nameCs: 'regulace vstřebávání železa', traitCs: 'hereditární hemochromatóza', pattern: 'AR' },
  { symbol: 'HLA', chromosome: '6', band: '6p21.3', positionMb: 31.5, nameCs: 'hlavní histokompatibilní komplex', traitCs: 'imunita a tkáňová shoda při transplantacích', pattern: 'kodominance' },
  { symbol: 'CFTR', chromosome: '7', band: '7q31.2', positionMb: 117.5, nameCs: 'chloridový kanál CFTR', traitCs: 'cystická fibróza', pattern: 'AR' },
  { symbol: 'NAT2', chromosome: '8', band: '8p22', positionMb: 18.4, nameCs: 'N-acetyltransferáza 2', traitCs: 'rychlost odbourávání některých léků', pattern: 'AR' },
  { symbol: 'ABO', chromosome: '9', band: '9q34.2', positionMb: 133.3, nameCs: 'glykosyltransferáza ABO', traitCs: 'krevní skupiny A, B, AB, 0', pattern: 'kodominance' },
  { symbol: 'PTEN', chromosome: '10', band: '10q23.31', positionMb: 87.9, nameCs: 'fosfatáza PTEN', traitCs: 'Cowdenův syndrom (vyšší riziko nádorů)', pattern: 'AD' },
  { symbol: 'HBB', chromosome: '11', band: '11p15.4', positionMb: 5.2, nameCs: 'β-globin (součást hemoglobinu)', traitCs: 'srpkovitá anémie, β-talasémie', pattern: 'AR' },
  { symbol: 'INS', chromosome: '11', band: '11p15.5', positionMb: 2.2, nameCs: 'inzulin', traitCs: 'hormon řídící hladinu cukru v krvi' },
  { symbol: 'PAH', chromosome: '12', band: '12q23.2', positionMb: 102.8, nameCs: 'fenylalaninhydroxyláza', traitCs: 'fenylketonurie', pattern: 'AR' },
  { symbol: 'BRCA2', chromosome: '13', band: '13q13.1', positionMb: 32.3, nameCs: 'oprava zlomů DNA', traitCs: 'dědičné riziko rakoviny prsu a vaječníků', pattern: 'AD' },
  { symbol: 'SERPINA1', chromosome: '14', band: '14q32.13', positionMb: 94.4, nameCs: 'alfa-1-antitrypsin', traitCs: 'deficit alfa-1-antitrypsinu (plíce, játra)', pattern: 'AR' },
  { symbol: 'OCA2/HERC2', chromosome: '15', band: '15q13.1', positionMb: 28.2, nameCs: 'pigmentační gen a jeho „vypínač“', traitCs: 'hlavní vliv na modrou vs. hnědou barvu očí (ale ne jediný)', pattern: 'polygenní' },
  { symbol: 'FBN1', chromosome: '15', band: '15q21.1', positionMb: 48.4, nameCs: 'fibrillin 1', traitCs: 'Marfanův syndrom', pattern: 'AD' },
  { symbol: 'HBA1/HBA2', chromosome: '16', band: '16p13.3', positionMb: 0.2, nameCs: 'α-globin (součást hemoglobinu)', traitCs: 'α-talasémie', pattern: 'AR' },
  { symbol: 'ABCC11', chromosome: '16', band: '16q12.1', positionMb: 48.2, nameCs: 'membránový přenašeč ABCC11', traitCs: 'typ ušního mazu (vlhký / suchý)', pattern: 'AD' },
  { symbol: 'MC1R', chromosome: '16', band: '16q24.3', positionMb: 89.9, nameCs: 'receptor melanokortinu 1', traitCs: 'zrzavé vlasy a světlá pleť (převážně recesivně)', pattern: 'AR' },
  { symbol: 'TP53', chromosome: '17', band: '17p13.1', positionMb: 7.7, nameCs: 'p53 – „strážce genomu“', traitCs: 'Li-Fraumeniho syndrom; nejčastěji mutovaný gen v nádorech', pattern: 'AD' },
  { symbol: 'BRCA1', chromosome: '17', band: '17q21.31', positionMb: 43.1, nameCs: 'oprava zlomů DNA', traitCs: 'dědičné riziko rakoviny prsu a vaječníků', pattern: 'AD' },
  { symbol: 'SMAD4', chromosome: '18', band: '18q21.2', positionMb: 51.0, nameCs: 'signální protein SMAD4', traitCs: 'juvenilní polypóza', pattern: 'AD' },
  { symbol: 'LDLR', chromosome: '19', band: '19p13.2', positionMb: 11.1, nameCs: 'receptor pro LDL cholesterol', traitCs: 'familiární hypercholesterolemie', pattern: 'AD' },
  { symbol: 'APOE', chromosome: '19', band: '19q13.32', positionMb: 44.9, nameCs: 'apolipoprotein E', traitCs: 'riziko Alzheimerovy choroby (varianta ε4)', pattern: 'riziko' },
  { symbol: 'PRNP', chromosome: '20', band: '20p13', positionMb: 4.7, nameCs: 'prionový protein', traitCs: 'dědičné prionové choroby', pattern: 'AD' },
  { symbol: 'APP', chromosome: '21', band: '21q21.3', positionMb: 25.9, nameCs: 'prekurzor amyloidu', traitCs: 'Alzheimerova choroba; u trisomie 21 je ho víc', pattern: 'AD' },
  { symbol: '22q11.2', chromosome: '22', band: '22q11.21', positionMb: 19.5, nameCs: 'oblast mnoha genů', traitCs: 'při ztrátě úseku DiGeorgeův syndrom', pattern: 'AD' },
  { symbol: 'DMD', chromosome: 'X', band: 'Xp21.2', positionMb: 32.0, nameCs: 'dystrofin (největší lidský gen)', traitCs: 'Duchennova svalová dystrofie', pattern: 'XR' },
  { symbol: 'F9', chromosome: 'X', band: 'Xq27.1', positionMb: 139.5, nameCs: 'srážecí faktor IX', traitCs: 'hemofilie B', pattern: 'XR' },
  { symbol: 'OPN1LW/MW', chromosome: 'X', band: 'Xq28', positionMb: 154.1, nameCs: 'opsiny pro červené a zelené světlo', traitCs: 'červeno-zelená barvoslepost', pattern: 'XR' },
  { symbol: 'F8', chromosome: 'X', band: 'Xq28', positionMb: 154.9, nameCs: 'srážecí faktor VIII', traitCs: 'hemofilie A', pattern: 'XR' },
  { symbol: 'SRY', chromosome: 'Y', band: 'Yp11.2', positionMb: 2.8, nameCs: 'spouštěč vývoje varlat', traitCs: 'určení mužského pohlaví', pattern: 'Y' },
];

export function genesOnChromosome(chromosome: string): NotableGene[] {
  return NOTABLE_GENES.filter((g) => g.chromosome === chromosome);
}

/**
 * Gen HBB (β-globin) – kódující sekvence (CDS, exony spojené, bez intronů) od start kodonu ATG
 * po stop kodon TAA: 444 bází = 147 aminokyselin + stop.
 * Tradiční číslování aminokyselin (např. „Glu6Val“) počítá až od valinu, tj. bez úvodního methioninu,
 * který se z hotové bílkoviny odštěpí. V tomto souboru indexujeme kodony od 1 včetně ATG.
 */
export const HBB_CDS =
  'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGG' +
  'CTGCTGGTGGTCTACCCTTGGACCCAGAGG' +
  'TTCTTTGAGTCCTTTGGGGATCTGTCCACT' +
  'CCTGATGCTGTTATGGGCAACCCTAAGGTG' +
  'AAGGCTCATGGCAAGAAAGTGCTCGGTGCC' +
  'TTTAGTGATGGCCTGGCTCACCTGGACAAC' +
  'CTCAAGGGCACCTTTGCCACACTGAGTGAG' +
  'CTGCACTGTGACAAGCTGCACGTGGATCCT' +
  'GAGAACTTCAGGCTCCTGGGCAACGTGCTG' +
  'GTCTGTGTGCTGGCCCATCACTTTGGCAAA' +
  'GAATTCACCCCACCAGTGCAGGCTGCCTAT' +
  'CAGAAAGTGGTGGCTGGTGTGGCTAATGCC' +
  'CTGGCCCACAAGTATCACTAA';

/** Hotový β-globin (bez úvodního methioninu), 146 aminokyselin */
export const HBB_PROTEIN_MATURE =
  'VHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESFGDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH';

/** Hranice exonů v souřadnicích CDS (od 1, včetně). Introny: IVS-I 130 bp, IVS-II 850 bp. */
export const HBB_EXONS: readonly { exon: number; from: number; to: number }[] = [
  { exon: 1, from: 1, to: 92 },
  { exon: 2, from: 93, to: 315 },
  { exon: 3, from: 316, to: 444 },
];

export const HBB_INTRON_LENGTHS: readonly number[] = [130, 850];

export interface HbbPreset {
  id: string;
  labelCs: string;
  /** zápis podle nomenklatury HGVS (číslování od A v ATG) */
  hgvs: string;
  /** tradiční název */
  traditional: string;
  descriptionCs: string;
  /** je to skutečná, popsaná mutace? (jinak jde o ukázkový příklad) */
  real: boolean;
  apply(cds: string): string;
}

export const HBB_PRESETS: readonly HbbPreset[] = [
  {
    id: 'hbs',
    labelCs: 'Srpkovitá anémie (HbS)',
    hgvs: 'c.20A>T (p.Glu7Val)',
    traditional: 'Glu6Val',
    descriptionCs:
      'Záměna jediné báze A→T změní kodon GAG (kyselina glutamová) na GTG (valin). Hemoglobin se pak při nedostatku kyslíku shlukuje do vláken a červené krvinky se deformují do tvaru srpku.',
    real: true,
    apply: (cds) => substitute(cds, 19, 'T'),
  },
  {
    id: 'hbc',
    labelCs: 'Hemoglobin C (HbC)',
    hgvs: 'c.19G>A (p.Glu7Lys)',
    traditional: 'Glu6Lys',
    descriptionCs:
      'Ve stejném kodonu, jen o bázi vedle: GAG → AAG, kyselina glutamová se mění na lysin. Průběh je mírnější než u HbS.',
    real: true,
    apply: (cds) => substitute(cds, 18, 'A'),
  },
  {
    id: 'cd39',
    labelCs: 'β-talasémie: STOP v kodonu 39',
    hgvs: 'c.118C>T (p.Gln40Ter)',
    traditional: 'kodon 39 (CAG→TAG)',
    descriptionCs:
      'Glutamin (CAG) se změní na stop kodon TAG. Řetězec by skončil po 39 aminokyselinách, takovou mRNA ale buňka většinou rovnou rozloží – β-globin pak chybí úplně. Častá mutace ve Středomoří.',
    real: true,
    apply: (cds) => substitute(cds, 117, 'T'),
  },
  {
    id: 'fs4142',
    labelCs: 'β-talasémie: ztráta 4 bází (kodony 41/42)',
    hgvs: 'c.126_129delCTTT',
    traditional: 'kodony 41/42 (−TTCT)',
    descriptionCs:
      'Chybí čtyři báze, což není násobek tří. Čtecí rámec se posune a o kus dál se objeví předčasný STOP. Častá mutace v jihovýchodní Asii.',
    real: true,
    apply: (cds) => deleteRange(cds, 125, 4),
  },
  {
    id: 'silent',
    labelCs: 'Tichá záměna v kodonu 3',
    hgvs: 'c.9T>C (p.His3=)',
    traditional: '—',
    // rs713040, ClinVar: benigní; alela C má v gnomAD frekvenci kolem 0,8
    descriptionCs:
      'Kodon CAT se změní na CAC. Oba kódují histidin, takže bílkovina zůstane stejná. Je to skutečná a velmi běžná varianta: CAC má na tomto místě většina lidí, referenční sekvence náhodou CAT.',
    real: true,
    apply: (cds) => substitute(cds, 8, 'C'),
  },
];
