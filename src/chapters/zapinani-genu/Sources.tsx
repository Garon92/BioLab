import type { ReactNode } from 'react';
import s from './zapinani.module.css';

/**
 * Zdroje v popisku panelu: krátká věta zůstane vidět, citace a čísla modelu se rozbalí na kliknutí.
 * Laik je nepotřebuje číst, kdo chce, najde je o klik dál.
 */
export function Sources({ children }: { children: ReactNode }) {
  return (
    <details className={s.sources}>
      <summary className={s.sourcesSummary}>Zdroje a čísla v modelu</summary>
      <div className={s.sourcesText}>{children}</div>
    </details>
  );
}
