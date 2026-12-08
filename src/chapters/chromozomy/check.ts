import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Kolik chromozomů má běžná tělní buňka člověka?',
    options: ['23 – od každého chromozomu jeden', '46 – ve 23 párech', '92 – ve 46 párech'],
    correct: 1,
    explain: 'Z každého páru je jeden chromozom od matky a jeden od otce. Spermie a vajíčko mají jen 23 – po jednom z každého páru.',
  },
  {
    q: 'Co je alela?',
    options: ['Místo na chromozomu, kde gen leží – u každého člověka stejné', 'Konkrétní verze genu – třeba A, B nebo 0 u krevních skupin', 'Jiný název pro chromozom, který dítě dostane od jednoho rodiče'],
    correct: 1,
    explain: 'Gen je úsek DNA s návodem, alela je jeho konkrétní verze. Místo, kde gen leží, se jmenuje lokus.',
  },
  {
    q: 'Kdy má chromozom tvar X?',
    options: ['Pořád – tvar X mají chromozomy po celý život buňky', 'Hned po zkopírování DNA a pak celou dobu až do samotného dělení', 'Jen krátce při dělení, když se sesterské chromatidy zhustí'],
    correct: 2,
    explain:
      'Po zkopírování má chromozom dvě sesterské chromatidy, ale tvar X je vidět až při dělení, když se zhustí. Většinu života buňky je DNA rozvolněná.',
  },
];
