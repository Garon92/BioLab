import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Kolik chromozomů má běžná tělní buňka člověka?',
    options: ['23', '46 – ve 23 párech', '92'],
    correct: 1,
    explain: 'Z každého páru je jeden chromozom od matky a jeden od otce. Spermie a vajíčko mají jen 23 – po jednom z každého páru.',
  },
  {
    q: 'Co je alela?',
    options: ['Místo na chromozomu, kde gen leží', 'Konkrétní verze genu – třeba A, B nebo 0 u krevních skupin', 'Jiný název pro chromozom'],
    correct: 1,
    explain: 'Gen je úsek DNA s návodem, alela je jeho konkrétní verze. Místo, kde gen leží, se jmenuje lokus.',
  },
  {
    q: 'Kdy má chromozom tvar X?',
    options: ['Pořád – je to jeho tvar', 'Hned po zkopírování DNA a až do dělení', 'Jen krátce při dělení, když se obě sesterské chromatidy zhustí'],
    correct: 2,
    explain:
      'Po zkopírování má chromozom dvě sesterské chromatidy, ale tvar X je vidět až při dělení, když se zhustí. Většinu života buňky je DNA rozvolněná.',
  },
];
