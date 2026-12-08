import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Která gameta určí pohlaví dítěte?',
    options: ['Vajíčko – nese buď X, nebo Y', 'Spermie – nese buď X, nebo Y', 'Obě stejnou měrou – každá dá půlku'],
    correct: 1,
    explain: 'Vajíčko nese vždy chromozom X. Spermie nese X (pak vznikne dcera), nebo Y (syn), zhruba půl na půl.',
  },
  {
    q: 'Kolik DNA mají společné dva sourozenci (kteří nejsou jednovaječná dvojčata)?',
    options: ['Přesně polovinu – každý má půlku od mámy a půlku od táty', 'V průměru polovinu, skutečně zhruba 37–62 %', 'Asi čtvrtinu, stejně jako vnouče s babičkou'],
    correct: 1,
    explain:
      'Každý dostal od každého rodiče jinou náhodnou polovinu jeho DNA. V průměru se poloviny překrývají napůl, kvůli náhodě a crossing-overům se ale konkrétní sourozenci liší.',
  },
  {
    q: 'Kolik DNA máš od jedné babičky?',
    options: ['Přesně čtvrtinu – prarodiče jsou čtyři a každý dá stejně', 'V průměru čtvrtinu, skutečně o něco víc nebo míň', 'Polovinu – stejně jako od mámy'],
    correct: 1,
    explain:
      'Od mámy máš polovinu její DNA a ona ji poskládala ze DNA svých rodičů. V průměru je to čtvrtina, kvůli crossing-overům se ale skutečný podíl liší dítě od dítěte.',
  },
];
