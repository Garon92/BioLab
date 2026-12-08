import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'K čemu slouží mitóza?',
    options: ['K výrobě spermií a vajíček – vzniknou čtyři buňky s poloviční sadou', 'K růstu a obnově těla – vzniknou dvě buňky se stejnými chromozomy', 'Ke spojení spermie s vajíčkem – vznikne buňka se dvěma sadami'],
    correct: 1,
    explain: 'Mitóza udělá z jedné buňky dvě se stejnou sadou 46 chromozomů. Spermie a vajíčka vznikají meiózou.',
  },
  {
    q: 'Kolikrát se při meióze kopíruje DNA a kolikrát se buňka dělí?',
    options: ['Jednou kopíruje, jednou dělí', 'Dvakrát kopíruje, dvakrát dělí', 'Jednou kopíruje, dvakrát dělí'],
    correct: 2,
    explain: 'Po jednom zkopírování následují dvě dělení. Proto má každá výsledná buňka jen polovinu chromozomů – 23.',
  },
  {
    q: 'Kolik různých kombinací chromozomů v gametě dá už jen náhodné natočení 23 párů?',
    options: ['23', 'Asi 8 milionů (2²³)', 'Jen dvě – sada od mámy, nebo od táty'],
    correct: 1,
    explain:
      'Každý pár se natočí náhodně jedním ze dvou způsobů, nezávisle na ostatních: 2²³ = 8 388 608 kombinací. Crossing-over přidá ještě mnohem víc.',
  },
];
