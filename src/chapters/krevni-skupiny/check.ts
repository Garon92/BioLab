import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Proč nesmí člověk se skupinou 0 dostat krvinky skupiny A?',
    options: ['Krvinky A jsou o něco menší a v jeho krvi by se rychle rozpadly', 'Má v plazmě protilátky anti-A, které by krvinky A shlukly', 'Jeho krvinky 0 by se s krvinkami A slepily do shluků'],
    correct: 1,
    explain: 'Člověk má protilátky proti značkám AB0, které sám nemá. Skupina 0 nemá značku A ani B, a tak má v plazmě anti-A i anti-B.',
  },
  {
    q: 'Kdo může dát červené krvinky komukoli?',
    options: ['AB+', '0−', 'A+'],
    correct: 1,
    explain: 'Krvinky 0− nenesou značky A, B ani D, takže na ně nikdo nemá protilátky ze systémů AB0 a Rh. AB+ je naopak univerzální příjemce krvinek.',
  },
  {
    q: 'Máma má skupinu A, táta B a jejich dítě 0. Jak je to možné?',
    options: [
      'Alely A a B se u dítěte navzájem zrušily, takže nezbyla žádná značka',
      'Oba rodiče nesou i alelu 0 a dítě ji dostalo od obou',
      'Dítě má skupinu po prarodičích, jedna generace se přeskočila',
    ],
    correct: 1,
    explain:
      'Alela 0 není vedle A ani B poznat, a tak ji rodiče nesou skrytě. Když ji předají oba, má dítě dvě alely 0, a tedy skupinu 0. Alely A a B se nikdy neruší: kdo zdědí obě, má skupinu AB.',
  },
  {
    q: 'Proč dostávají Rh− těhotné ženy injekci anti-D?',
    options: [
      'Aby si nevytvořily protilátky, které by napadly Rh+ krvinky příštího dítěte',
      'Aby se dítě narodilo Rh−, stejně jako jeho matka',
      'Aby matce nechyběly krvinky, které v těhotenství předává dítěti',
    ],
    correct: 0,
    explain:
      'Podané anti-D odstraní krvinky dítěte, které se dostanou do krve matky, dřív, než si její tělo vytvoří vlastní protilátky. Ty by v dalším těhotenství ničily krvinky Rh+ dítěte.',
  },
];
