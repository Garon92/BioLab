import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Jak Cas9 pozná, kde má DNA přestřihnout?',
    options: ['Stříhá náhodně', 'Vodicí RNA se spáruje s 20 písmeny DNA a hned vedle musí být PAM', 'Pozná gen podle toho, co dělá'],
    correct: 1,
    explain: 'Cas9 stříhá jen tam, kde vodicí RNA pasuje na celou svou adresu a vedle leží PAM (NGG). Proto jde zamířit na jediné místo v genomu.',
  },
  {
    q: 'Buňka přestřiženou DNA jen slepí. Co se s genem obvykle stane?',
    options: ['Nic, slepí se přesně jako předtím', 'Gen se opraví na zdravou verzi', 'Vznikne malá chyba, většinou posune čtecí rámec a gen se vyřadí'],
    correct: 2,
    explain:
      'Při slepení konců (NHEJ) často přibude nebo zmizí pár písmen. Když to není násobek tří, posune se čtecí rámec a gen přestane fungovat. Stejnou drobnou chybu využívá i léčba Casgevy – jen ji udělá v zesilovači genu BCL11A, takže se gen v krvetvorných buňkách přestane zapínat.',
  },
  {
    q: 'Čím se liší úprava tělních buněk od úpravy embrya?',
    options: ['Ničím', 'Úpravu embrya zdědí i jeho potomci, tělní úpravu nese jen léčený člověk', 'Úprava embrya je bezpečnější'],
    correct: 1,
    explain:
      'Změna v embryu je ve všech jeho buňkách včetně budoucích spermií nebo vajíček, takže přejde na další generace. Proto je v Česku a ve většině Evropy zakázaná.',
  },
];
