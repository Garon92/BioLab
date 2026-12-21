import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Jak to, že jaterní buňka a neuron dělají něco jiného, když mají stejnou DNA?',
    options: ['Během vývoje se jim přepíše pořadí bází v některých genech', 'Neurony si při vývoji vystřihnou geny, které nepotřebují', 'Transkripční faktory a zabalení DNA rozhodují, které geny se přepisují'],
    correct: 2,
    explain:
      'Gen se sám nezapne. Rozhodují o tom bílkoviny na promotoru a zesilovačích a to, jestli je chromatin otevřený. Pořadí bází se přitom nemění.',
  },
  {
    q: 'Varianta, díky které lidé tráví mléko i v dospělosti, neleží v genu pro laktázu. Co tedy dělá?',
    options: ['Drží gen zapnutý, protože leží v jeho zesilovači', 'Mění tvar enzymu, takže mléčný cukr štěpí rychleji', 'Přidá do DNA druhou kopii genu pro laktázu'],
    correct: 0,
    explain:
      'Písmeno T v zesilovači 13 910 bází před genem LCT vytvoří lepší místo pro aktivátor. Enzym zůstává stejný, jen ho střevo vyrábí celý život.',
  },
  {
    q: 'Buňka úsek DNA s genem pevně zabalí. Co to s genem udělá?',
    options: ['Z DNA zmizí a dceřiné buňky ho nezdědí', 'Zůstane v DNA, ale nepřepisuje se', 'Přepisuje se rychleji, protože je celý pohromadě'],
    correct: 1,
    explain:
      'Na pevně zabalenou DNA si aktivátory ani polymeráza nemají kam sednout, takže gen mlčí. Pořadí bází se nezmění a po rozbalení se gen může znovu zapnout.',
  },
];
