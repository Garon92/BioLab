import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Čip z testu původu nenašel žádnou variantu, která by způsobila nemoc. Co z toho víš?',
    options: ['Dědičnou nemoc nemáš a děti ji po tobě mít nebudou', 'Na místech, která čip četl, nic není', 'Test se spletl, škodlivou variantu nese každý'],
    correct: 1,
    explain:
      'Čip se ptá na statisíce předem vybraných míst z miliard. O ostatních nic neřekne a vzácné varianty většinou nehledá. Když nějakou ohlásí, je potřeba ji ověřit sekvenováním.',
  },
  {
    q: 'Těhotné ženě vyšel NIPT pozitivně na trisomii 21. Co to znamená?',
    options: ['Riziko je vysoké, ale potvrdit ho musí další vyšetření', 'Plod má jistě Downův syndrom a další vyšetření nic nezmění', 'Trisomii má matka, protože test čte její krev'],
    correct: 0,
    explain:
      'NIPT počítá úlomky DNA z placenty, ne z plodu, a jen vytipuje riziko. Poplach může být falešný, třeba když má trisomii jen placenta. Diagnózu dá až vyšetření buněk, obvykle z plodové vody.',
  },
  {
    q: 'Se sourozencem si uděláte stejný test původu a procenta vám vyjdou jinak. Čím to je?',
    options: ['V laboratoři zaměnili vzorky', 'Nemáte oba stejné biologické rodiče', 'Každý jste zdědili jinou polovinu DNA rodičů'],
    correct: 2,
    explain:
      'Od každého rodiče dostaneš polovinu jeho DNA a je to pokaždé jiná, náhodná polovina. Procenta původu jsou navíc jen odhad podle srovnávacích skupin.',
  },
];
