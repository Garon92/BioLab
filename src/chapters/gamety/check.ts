import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Co dostane dítě jen od matky?',
    options: ['Chromozom Y', 'Mitochondrie i s jejich DNA', 'Polovinu autozomů'],
    correct: 1,
    explain:
      'Mitochondrie s jejich DNA pocházejí z vajíčka; mitochondrie spermie v zárodku zaniknou. Autozomy má dítě od obou rodičů napůl a chromozom Y dostane jen syn od otce.',
  },
  {
    q: 'Jak velké je vajíčko proti spermii?',
    options: ['Zhruba stejně velké', 'Menší', 'Průměr vajíčka je asi dvakrát větší, než je celá spermie dlouhá'],
    correct: 2,
    explain: 'Vajíčko měří asi 0,1 mm a patří k největším buňkám těla. Spermie je i s bičíkem dlouhá jen asi 0,05 mm a její hlavička asi 5 µm.',
  },
  {
    q: 'Kdy ženě vznikají oocyty?',
    options: ['Celý život, stejně jako mužům spermie', 'Už před narozením – pak jich jen ubývá', 'Až v pubertě'],
    correct: 1,
    explain:
      'Oocyty vznikají už v těle plodu (nejvíc jich je asi 6–7 milionů) a potom jich jen ubývá; do puberty zbude asi 300–400 tisíc. Spermie se naopak tvoří od puberty pořád.',
  },
];
