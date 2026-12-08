import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Proč se v malé populaci může alela ztratit, i když nemá žádnou nevýhodu?',
    options: ['Nemůže – bez nevýhody ji přírodní výběr vždycky udrží', 'Genetický drift – každá generace je jen náhodný vzorek té předchozí', 'Malé populace mají víc mutací a ty alelu časem přepíšou'],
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
    options: ['Alela HbS chrání přenašeče před těžkou malárií, a tak se v populaci drží', 'Parazit malárie mění gen pro hemoglobin a vyvolá v něm mutaci HbS', 'Je to náhoda – alela se tam rozšířila driftem, s malárií nesouvisí'],
    correct: 0,
    explain:
      'Lidé se dvěma kopiemi HbS onemocní, ale přenašeči s jednou kopií přežijí malárii častěji než lidé bez ní. Tahle výhoda heterozygota alelu v populaci udržuje.',
  },
];
