import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Jak Cas9 pozná, kde má DNA přestřihnout?',
    options: ['Stříhá náhodně a správné místo pak vybere až buňka, když řezy opravuje', 'Vodicí RNA se spáruje s 20 písmeny DNA a hned vedle musí být PAM', 'Rozpozná gen podle bílkoviny, kterou ten gen vyrábí'],
    correct: 1,
    explain: 'Cas9 stříhá jen tam, kde vodicí RNA pasuje na celou svou adresu a vedle leží PAM (NGG). Proto jde zamířit na jediné místo v genomu.',
  },
  {
    q: 'Buňka přestřiženou DNA jen slepí. Co se s genem obvykle stane?',
    options: ['Nic – konce se slepí přesně tak, jak byly předtím', 'Buňka gen při slepení opraví podle druhé, zdravé kopie', 'Vznikne malá chyba, většinou posune čtecí rámec a gen se vyřadí'],
    correct: 2,
    explain:
      'Při slepení konců (NHEJ) často přibude nebo zmizí pár písmen. Když to není násobek tří, posune se čtecí rámec a gen přestane fungovat. Stejnou drobnou chybu využívá i léčba Casgevy – jen ji udělá v zesilovači genu BCL11A, takže se gen v krvetvorných buňkách přestane zapínat.',
  },
  {
    q: 'Čím se liší úprava tělních buněk od úpravy embrya?',
    options: ['Ničím – v obou případech se změna přenese i na potomky', 'Úpravu embrya zdědí i jeho potomci, tělní úpravu nese jen léčený člověk', 'Úprava embrya je bezpečnější, protože zasáhne jen pár buněk'],
    correct: 1,
    explain:
      'Změna v embryu je ve všech jeho buňkách včetně budoucích spermií nebo vajíček, takže přejde na další generace. Proto je v Česku a ve většině Evropy zakázaná.',
  },
  {
    q: 'V embryu se upraví jen jedna ze čtyř buněk. Zdědí změnu jeho děti?',
    options: [
      'Ano, embryo si změnu rozkopíruje do všech svých buněk',
      'Ne, čtvrtina buněk na předání potomkům nestačí',
      'Jen když z upravené buňky vzniknou i vajíčka nebo spermie',
    ],
    correct: 2,
    explain:
      'Tělo bude mozaika: část buněk změnu nese, část ne. K dětem vede cesta jen přes vajíčka a spermie, a ty můžou vzniknout z upravené i z neupravené buňky. Předem se to nepozná.',
  },
];
