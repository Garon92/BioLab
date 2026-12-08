import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Která báze se v DNA páruje s adeninem (A)?',
    options: ['Guanin (G)', 'Cytosin (C)', 'Thymin (T)'],
    correct: 2,
    explain: 'A se páruje s T (dva vodíkové můstky) a G s C (tři). Proto stačí znát jedno vlákno a druhé se dá doplnit.',
  },
  {
    q: 'Proč je informace v DNA uložená dvakrát?',
    options: [
      'Druhé vlákno nese jiné geny, takže se do DNA vejde dvakrát víc',
      'Vlákna se doplňují – každé je zálohou i předlohou pro to druhé',
      'Aby byla DNA pevnější, informaci to nijak nepomáhá',
    ],
    correct: 1,
    explain:
      'Když se jedno vlákno poškodí, buňka ho opraví podle druhého. A při kopírování slouží každé z obou vláken jako předloha pro nové.',
  },
  {
    q: 'Co znamená, že jsou vlákna DNA protiběžná?',
    options: ['Každé se točí opačným směrem – jedno doleva, druhé doprava', 'Při kopírování se pohybují proti sobě, a tak se rozplétají', 'Leží vedle sebe obráceně – jedno běží 5′→3′, druhé 3′→5′'],
    correct: 2,
    explain:
      'Konec 5′ jednoho vlákna leží vedle konce 3′ druhého. Proto se při kopírování jedno nové vlákno skládá plynule a druhé po kouscích.',
  },
];
