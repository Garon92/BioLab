import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Proč se v malé populaci může alela ztratit, i když nemá žádnou nevýhodu?',
    options: ['Nemůže – bez nevýhody se alela neztratí', 'Kvůli genetickému driftu: každá generace je jen náhodný vzorek té předchozí', 'Protože malé populace mají víc mutací'],
    correct: 1,
    explain:
      'Kterou ze dvou alel dítě od rodiče dostane, je náhoda. V malé populaci se tyhle náhody nevyruší a četnost alely může za pár desítek generací klesnout až na nulu.',
  },
  {
    q: 'Cystickou fibrózu má asi 1 z 2 500 dětí. Kolik lidí je jejím přenašečem?',
    options: ['Také asi 1 z 2 500', 'Asi 1 z 50', 'Asi 1 z 25'],
    correct: 2,
    explain:
      'Četnost alely je odmocnina z 1/2 500, tedy 1/50. Přenašečů je 2 × 1/50 × 49/50, zhruba 1 z 25 – asi stokrát víc než nemocných.',
  },
  {
    q: 'Proč je srpkovitá anémie častá právě tam, kde je malárie?',
    options: ['Přenašeči alely HbS jsou chránění před těžkou malárií, a tak se alela v populaci drží', 'Malárie způsobuje mutace v genu pro hemoglobin', 'Je to náhoda'],
    correct: 0,
    explain:
      'Lidé se dvěma kopiemi HbS onemocní, ale přenašeči s jednou kopií přežijí malárii častěji než lidé bez ní. Tahle výhoda heterozygota alelu v populaci udržuje.',
  },
];
