import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Proč je cystická fibróza recesivní?',
    options: ['Recesivní alela je vzácná', 'Jedna funkční kopie genu vyrobí dost bílkoviny, takže přenašeč je zdravý', 'Recesivní alela se dědí méně často'],
    correct: 1,
    explain:
      'Recesivita říká, co dělá bílkovina: stačí jedna funkční kopie. S tím, jak je alela častá nebo jak často se dědí, nesouvisí.',
  },
  {
    q: 'Proč má člověk s alelami A a B krevní skupinu AB?',
    options: ['Alela B je dominantní nad A', 'Vznikne mezistupeň mezi A a B (neúplná dominance)', 'A a B jsou kodominantní – každá vyrábí svou značku a na krvinkách jsou obě'],
    correct: 2,
    explain:
      'Kodominance znamená, že se projeví obě alely vedle sebe. U neúplné dominance je naopak výsledek někde mezi oběma homozygoty.',
  },
  {
    q: 'Huntingtonova choroba je dominantní. Co z toho plyne?',
    options: ['Stačí jedna kopie změněné alely a nemoc se projeví', 'Je to velmi častá nemoc', 'Postihuje jen muže'],
    correct: 0,
    explain:
      'Dominantní alela se projeví i v jedné kopii – tady proto, že pozměněná bílkovina buňkám škodí. S častostí to nesouvisí: Huntingtonova choroba je vzácná.',
  },
];
