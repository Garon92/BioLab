import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Oba rodiče jsou zdraví přenašeči cystické fibrózy (Nc × Nc). Jakou šanci má každé jejich dítě, že bude nemocné?',
    options: ['1 ze 4 (25 %)', '1 ze 2 (50 %)', 'Žádnou – rodiče jsou přece zdraví'],
    correct: 0,
    explain:
      'Každý rodič předá alelu c s pravděpodobností 1/2, obě najednou tedy s pravděpodobností 1/2 × 1/2 = 1/4. Zdravým přenašečem bude každé dítě se šancí 1/2.',
  },
  {
    q: 'Ti rodiče mají tři zdravé děti. Jakou šanci má čtvrté, že bude mít CF?',
    options: ['Velkou – teď je na řadě', 'Pořád 1 ze 4', 'Žádnou'],
    correct: 1,
    explain:
      'Každé dítě vzniká z nových, nezávislých gamet a náhoda si nepamatuje, co bylo dřív. Představa, že „teď je na řadě“, je známý hráčský klam.',
  },
  {
    q: 'Proč se geny, které leží na chromozomu blízko sebe, často dědí spolu?',
    options: [
      'Crossing-over mezi ně padne jen zřídka, takže zůstanou na stejném kousku',
      'Souvisí spolu jejich funkce, a buňka je proto předává společně',
      'Dědí se spolu vždycky – crossing-over je nikdy nerozdělí',
    ],
    correct: 0,
    explain:
      'Čím blíž geny leží, tím menší je šance, že crossing-over padne zrovna mezi ně. Blízké geny se proto dědí spolu často, ale ne vždycky – to je vazba genů.',
  },
];
