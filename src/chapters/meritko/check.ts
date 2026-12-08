import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Kolik DNA je v jedné tvé buňce s jádrem, kdyby se natáhla?',
    options: ['Pár mikrometrů', 'Asi 2 metry', 'Asi kilometr'],
    correct: 1,
    explain:
      'Buňka má přes 6 miliard párů bází a na jeden pár připadá 0,34 nm. Dohromady to dá asi 2 metry DNA – sbalené do jádra širokého jen několik mikrometrů.',
  },
  {
    q: 'Jak se 2 metry DNA vejdou do jádra?',
    options: ['DNA se rozstříhá na krátké kousky a ty se do jádra vejdou', 'Navine se na histony (nukleozomy) a vlákno se dál skládá do smyček', 'Nevejdou – většina DNA proto leží mimo jádro, volně v cytoplazmě buňky'],
    correct: 1,
    explain: 'DNA se navíjí na histony jako nit na cívky a vlákno se dál skládá do smyček. Při dělení se chromozomy zhustí ještě mnohem víc.',
  },
  {
    q: 'Mají jaterní buňka a neuron stejnou DNA?',
    options: ['Ano, ale každá z ní používá jiné geny', 'Ne, každá má jen geny, které potřebuje', 'Ne, neurony mají DNA navíc'],
    correct: 0,
    explain:
      'Až na pár výjimek nese každá buňka s jádrem celou tvoji DNA. Liší se tím, které geny čte – jako knihovna, kde má každá buňka otevřené jiné knihy.',
  },
];
