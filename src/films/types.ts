import type { ComponentType } from 'react';

export interface FilmScene {
  /** jediná věta u obrazu, nejvýš 14 slov */
  say: string;
  /** pojmy ze slovníčku, které obraz ukazuje: [id, text štítku] */
  terms?: readonly (readonly [id: string, label: string])[];
  /** tlačítko, kterým jde s obrazem něco zkusit */
  act?: string;
  /** body shrnutí kapitoly, které obraz ukazuje (od 1). Test hlídá, že nechybí žádný. */
  covers?: readonly number[];
  /** oddíl kapitoly s podrobnostmi (konec jeho id za „kapitola--“) */
  see: string;
}

export interface StageProps {
  /** číslo obrazu od nuly */
  i: number;
  /** kolikrát čtenář v obraze stiskl tlačítko pokusu, pro každý obraz zvlášť */
  taps: readonly number[];
  /** náhoda filmu; stejné číslo dá stejný film */
  seed: number;
}

export interface FilmDef {
  scenes: readonly FilmScene[];
  Stage: ComponentType<StageProps>;
}
