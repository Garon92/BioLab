import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Vznikne ti mutace v buňce kůže na předloktí. Zdědí ji tvoje děti?',
    options: ['Ano – mutace se z kůže dostane i do spermií nebo vajíček', 'Jen když je dominantní, recesivní mutace se nepředávají', 'Ne – dědí se jen mutace v buňkách, ze kterých vznikají spermie nebo vajíčka'],
    correct: 2,
    explain: 'Mutace v buňce těla (somatická) zůstane v tobě a může třeba přispět ke vzniku nádoru. Na děti přejde jen mutace v zárodečné linii.',
  },
  {
    q: 'Od kterého rodiče dostane dítě většinu nových (de novo) mutací?',
    options: ['Od otce – asi 4 z 5', 'Od matky', 'Od obou zhruba stejně'],
    correct: 0,
    explain:
      'Kmenové buňky ve varlatech se dělí celý život a při každém dělení může vzniknout chyba. S každým rokem věku otce přibude dítěti zhruba 1,5 nové mutace, s věkem matky asi 0,4.',
  },
  {
    q: 'Proč s věkem matky stoupá riziko trisomie 21?',
    options: ['Starším ženám přibývá chromozomů 21 ve všech buňkách těla', 'Oocyty čekají v meióze I desítky let a kohezin držící chromozomy slábne', 'Vajíčka starších žen se dělí rychleji, a proto víc chybují'],
    correct: 1,
    explain: 'Asi 9 z 10 případů trisomie 21 vzniká chybou při dělení vajíčka, nejčastěji v meióze I. Čím déle oocyt čeká, tím snáz se chromozomy nerozejdou správně.',
  },
];
