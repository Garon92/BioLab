import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Jak vypadají dvě molekuly DNA po zkopírování?',
    options: ['Jedna dvoušroubovice je celá stará, druhá celá nová', 'Každá má jedno staré a jedno nové vlákno', 'Obě jsou celé nové'],
    correct: 1,
    explain: 'Vlákna se rozejdou a ke každému se složí nové. Každá dceřiná molekula tak nese polovinu původní – kopírování je semikonzervativní.',
  },
  {
    q: 'Proč se jedno nové vlákno skládá po kouscích?',
    options: [
      'Polymeráza staví jen ve směru 5′→3′ a na jednom vlákně musí jít proti rozplétání',
      'Krátké kousky se postaví rychleji a buňku stojí míň energie',
      'Polymeráza na tom vlákně častěji chybuje a pořád začíná znovu',
    ],
    correct: 0,
    explain:
      'DNA polymeráza přidává báze jen na konec 3′. Na opožďujícím se vlákně proto začíná znovu a znovu za vidličkou a hotové kousky spojí ligáza.',
  },
  {
    q: 'Kolik chyb zůstane po zkopírování celé DNA buňky?',
    options: ['Žádná – polymeráza každou chybu najde a opraví', 'Jen několik – asi 1 chyba na miliardu bází', 'Desetitisíce – asi 1 chyba na 100 000 bází'],
    correct: 1,
    explain:
      'Sama polymeráza by udělala asi 1 chybu na 100 000 bází. Kontrolní čtení a oprava chybného párování to stlačí asi na 1 na miliardu – na celé kopírování zbude jen pár nových chyb.',
  },
];
