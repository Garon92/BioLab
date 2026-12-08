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
    q: 'Dítě s fenylketonurií dodržuje od prvních dnů dietu. Jak se vyvíjí?',
    options: ['Normálně jako vrstevníci', 'Stejně jako bez diety – geny nejdou obejít', 'Dieta gen opraví a nemoc zmizí'],
    correct: 0,
    explain:
      'Vadný gen PAH zůstává, ale dieta s málem fenylalaninu udrží jeho hladinu v bezpečném pásmu. Dědičné tedy neznamená neměnné – o výsledku rozhoduje i prostředí.',
  },
  {
    q: 'Dědivost výšky je asi 80 %. Co to znamená?',
    options: [
      '80 % tvé výšky máš z genů a zbylých 20 % z jídla a pohybu',
      'V dané skupině a prostředí jde asi 80 % rozdílů ve výšce na vrub rozdílům v genech',
      'Výška je z 80 % daná, takže strava ani nemoci na ni nemají vliv',
    ],
    correct: 1,
    explain:
      'Dědivost popisuje rozdíly mezi lidmi v určité skupině a prostředí, ne jednoho člověka. A přesto Češi za sto let vyrostli o víc než 10 cm díky lepší stravě a zdraví.',
  },
];
