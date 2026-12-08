import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Kdy si homologní chromozomy vymění úseky (crossing-over)?',
    options: ['V profázi I, když leží spárované vedle sebe', 'V anafázi II, když se rozcházejí sesterské chromatidy', 'Při oplození, když se spojí spermie a vajíčko'],
    correct: 0,
    explain:
      'Crossing-over proběhne v profázi I mezi nesesterskými chromatidami spárovaných homologů. Proto má skoro každý chromozom v gametě úseky od obou prarodičů.',
  },
  {
    q: 'Co se rozchází v anafázi I?',
    options: ['Celé sady – chromozomy od mámy na jednu stranu, od táty na druhou', 'Homologní chromozomy, každý ještě se dvěma chromatidami', 'Sesterské chromatidy'],
    correct: 1,
    explain:
      'V anafázi I se rozejdou homology, sesterské chromatidy až v anafázi II. Každý pár se přitom natočí náhodně, takže do jedné buňky nejdou chromozomy jen od mámy.',
  },
  {
    q: 'Kolik vajíček vznikne z jednoho oocytu?',
    options: ['Čtyři, stejně jako spermií z jednoho spermatocytu', 'Dvě – každé dělení meiózy dá jedno vajíčko', 'Jedno, a k tomu dvě, někdy tři pólová tělíska'],
    correct: 2,
    explain:
      'Dělení oocytu jsou nerovnoměrná: skoro všechnu cytoplazmu dostane vajíčko a pólová tělíska zaniknou. Ze spermatocytu naopak vzniknou čtyři spermie.',
  },
];
