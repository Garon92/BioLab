import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Od koho máš mitochondriální DNA?',
    options: ['Od obou rodičů napůl', 'Jen od matky', 'Jen od otce'],
    correct: 1,
    explain: 'Mitochondrie dostane zárodek z vajíčka. Proto mají všichni sourozenci stejnou mtDNA jako jejich matka a babička z matčiny strany.',
  },
  {
    q: 'Proč je želvovinová kočka skoro vždy samice?',
    options: [
      'Alely pro oranžovou a černou srst leží na X a samice v každé buňce umlčí jeden X',
      'Kocouři mají gen pro barvu srsti na Y, a proto jen jednu barvu',
      'Samice mají v srsti dvakrát víc pigmentových buněk, a proto i dvě barvy',
    ],
    correct: 0,
    explain:
      'Kočka se dvěma X v každé buňce náhodně umlčí jeden, a srst je proto mozaika. Kocour XY má X jen jeden – želvovinový bývá jen vzácně, třeba s XXY.',
  },
  {
    q: 'Kolik DNA mají v průměru společné bratranci a sestřenice (děti sourozenců)?',
    options: ['Asi polovinu (50 %)', 'Asi čtvrtinu (25 %)', 'Asi osminu (12,5 %)'],
    correct: 2,
    explain:
      'S každým krokem v rodokmenu se sdílená DNA v průměru půlí: sourozenci asi 50 %, tety a strýcové 25 %, bratranci a sestřenice 12,5 %. Skutečné číslo kolísá.',
  },
];
