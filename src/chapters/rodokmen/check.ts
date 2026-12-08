import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Rodiče vlastnost nemají, ale jejich dítě ano. Na jakou dědičnost to ukazuje nejspíš?',
    options: ['Autozomálně dominantní', 'Recesivní – oba rodiče jsou zdraví přenašeči', 'Na žádnou, to se stát nemůže'],
    correct: 1,
    explain:
      'Recesivní vlastnost se projeví jen se dvěma kopiemi alely. Zdraví rodiče ji tak můžou nést skrytou a každý dítěti předat jednu. Dominantní vlastnost by aspoň jeden rodič obvykle měl.',
  },
  {
    q: 'Proč postihuje barvoslepost (recesivní, vázaná na X) hlavně muže?',
    options: ['Otcové ji předávají jen synům', 'Muži mají jen jeden chromozom X, takže recesivní alelu nemá co zakrýt', 'Gen leží na chromozomu Y'],
    correct: 1,
    explain:
      'Žena se změněnou alelou má na druhém X obvykle funkční kopii. Muž má X jen jeden – od matky – a recesivní alela se u něj projeví.',
  },
  {
    q: 'Může otec předat synovi alelu, která leží na chromozomu X?',
    options: ['Ano, vždycky', 'Jen když je dominantní', 'Ne – synovi dává chromozom Y, X dostane syn od matky'],
    correct: 2,
    explain:
      'Otec dává synovi Y a dceři svůj X. U vlastností vázaných na X proto nikdy neuvidíš přenos z otce na syna – je to jedna z hlavních stop v rodokmenu.',
  },
];
