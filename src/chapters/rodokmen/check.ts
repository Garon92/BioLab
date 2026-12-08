import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Rodiče vlastnost nemají, ale jejich dítě ano. Na jakou dědičnost to ukazuje nejspíš?',
    options: ['Dominantní – alela se u rodičů jen neprojevila', 'Recesivní – oba rodiče jsou zdraví přenašeči', 'Na žádnou – co rodiče nemají, dítě zdědit nemůže'],
    correct: 1,
    explain:
      'Recesivní vlastnost se projeví jen se dvěma kopiemi alely. Zdraví rodiče ji tak můžou nést skrytou a každý dítěti předat jednu. Dominantní vlastnost by aspoň jeden rodič obvykle měl.',
  },
  {
    q: 'Proč postihuje barvoslepost (recesivní, vázaná na X) hlavně muže?',
    options: ['Synové ji dědí po otci, který ji nese na svém chromozomu X', 'Muži mají jen jeden chromozom X, takže recesivní alelu nemá co zakrýt', 'Muži jsou na recesivní alely obecně citlivější než ženy'],
    correct: 1,
    explain:
      'Žena se změněnou alelou má na druhém X obvykle funkční kopii. Muž má X jen jeden – od matky – a recesivní alela se u něj projeví.',
  },
  {
    q: 'Může otec předat synovi alelu, která leží na chromozomu X?',
    options: ['Ano – každé dítě dostane od otce polovinu jeho chromozomů', 'Jen když je alela dominantní – recesivní zůstane skrytá', 'Ne – synovi dává chromozom Y, X dostane syn od matky'],
    correct: 2,
    explain:
      'Otec dává synovi Y a dceři svůj X. U vlastností vázaných na X proto nikdy neuvidíš přenos z otce na syna – je to jedna z hlavních stop v rodokmenu.',
  },
  {
    q: 'Dědí se plešatost jen „po dědovi z matčiny strany“?',
    options: ['Ano, jediný gen pro plešatost leží na chromozomu X, který muž dědí od matky', 'Ne, přispívá k ní mnoho genů a část z nich dědíme i od otce', 'Ne, dědí se jen od otce, protože jde o mužský znak'],
    correct: 1,
    explain:
      'Jeden důležitý gen (pro receptor mužských hormonů) opravdu leží na chromozomu X, který muž dostává od matky. Většina variant, které k plešatosti přispívají, ale leží na jiných chromozomech – svůj díl přidává i otec.',
  },
];
