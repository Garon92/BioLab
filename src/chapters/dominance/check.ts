import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Proč je cystická fibróza recesivní?',
    options: ['Změněná alela je v populaci vzácná, a proto se skryje', 'Jedna funkční kopie vyrobí dost bílkoviny, takže přenašeč je zdravý', 'Změněná alela se předává dětem méně často než funkční'],
    correct: 1,
    explain:
      'Recesivita říká, co dělá bílkovina: stačí jedna funkční kopie. S tím, jak je alela častá nebo jak často se dědí, nesouvisí.',
  },
  {
    q: 'Proč má člověk s alelami A a B krevní skupinu AB?',
    options: ['Každá krvinka nese buď značku A, nebo B, a v krvi jsou obě půl na půl', 'Vznikne mezistupeň mezi A a B (neúplná dominance)', 'Kodominance – každá alela vyrábí svou značku a na krvinkách jsou obě'],
    correct: 2,
    explain:
      'Kodominance znamená, že se projeví obě alely vedle sebe. U neúplné dominance je naopak výsledek někde mezi oběma homozygoty.',
  },
  {
    q: 'Huntingtonova choroba je dominantní. Co z toho plyne?',
    options: ['Stačí jedna kopie změněné alely a nemoc se projeví', 'Je častá – dominantní alely mají v populaci většinu', 'Projeví se, jen když změněnou alelu předají oba rodiče'],
    correct: 0,
    explain:
      'Dominantní alela se projeví i v jedné kopii – tady proto, že pozměněná bílkovina buňkám škodí. S častostí to nesouvisí: Huntingtonova choroba je vzácná.',
  },
  {
    q: 'Dva modroocí rodiče mají hnědooké dítě. Co z toho plyne?',
    options: ['Dítě nemůže být jejich, protože modrá barva očí je recesivní', 'Je to vzácné, ale možné – barvu očí ovlivňuje víc genů', 'U dítěte musela vzniknout nová mutace, která oči ztmavila'],
    correct: 1,
    explain:
      'Barva očí se nedědí jako jeden gen s dominantní hnědou: nejvíc ji ovlivňuje oblast genů OCA2 a HERC2, přispívá ale řada dalších. Proto se výjimečně stane i tohle a o otcovství to nic neříká.',
  },
];
