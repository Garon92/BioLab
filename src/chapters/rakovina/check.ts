import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Rakovinu způsobují mutace. Proč se přesto většinou nedědí?',
    options: ['Mutace v nádorech se nepředávají, protože jsou recesivní', 'Většina mutací vzniká během života v buňkách těla a na děti nepřechází', 'Dědí se vždycky, jen se neprojeví'],
    correct: 1,
    explain:
      'Mutace, které vedou k nádoru, se většinou hromadí v jedné buňce těla během života. Do spermií a vajíček se nedostanou. Zděděná predispozice stojí asi za 5–10 % nádorů.',
  },
  {
    q: 'Kolik kopií musí mutace poškodit u onkogenu (plynu) a kolik u nádorového supresoru (brzdy)?',
    options: ['U plynu stačí jedna, u brzdy musí vypadnout obě', 'U obou stačí jedna', 'U plynu obě, u brzdy jedna'],
    correct: 0,
    explain:
      'Změněný onkogen pošle signál „děl se“, i když druhá kopie je v pořádku. Brzdu udrží i jedna funkční kopie – proto musí vypadnout obě.',
  },
  {
    q: 'Žena zdědila škodlivou variantu genu BRCA1. Co z toho plyne?',
    options: ['Rakovinu prsu určitě dostane', 'Nic, BRCA1 se rakoviny netýká', 'Má mnohem vyšší riziko rakoviny prsu a vaječníků, ale onemocnět nemusí'],
    correct: 2,
    explain:
      'Ve všech jejích buňkách už je jedna kopie brzdy vyřazená a stačí jeden zásah navíc. Riziko rakoviny prsu do 70–80 let je asi 55–72 % proti zhruba 13 % u ostatních žen.',
  },
];
