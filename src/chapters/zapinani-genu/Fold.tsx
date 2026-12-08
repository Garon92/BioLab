import type { ReactNode } from 'react';
import { Icon, type CalloutKind, type IconName } from '@/components';
import s from './zapinani.module.css';

const KIND: Record<CalloutKind, { label: string; icon: IconName }> = {
  pointa: { label: 'Pointa', icon: 'bulb' },
  omyl: { label: 'Častý omyl', icon: 'warning' },
  zajimavost: { label: 'Zajímavost', icon: 'spark' },
  zjednoduseni: { label: 'Zjednodušení', icon: 'approx' },
  priklad: { label: 'Příklad', icon: 'flask' },
};

/**
 * Sbalený blok (stejný vzhled jako Callout): vidět je jen štítek a název, text se rozbalí kliknutím.
 * Pro vedlejší poznámky (zjednodušení modelu, zajímavosti navíc), ať dlouhá kapitola zůstane přehledná.
 * Nativní <details>: funguje klávesnicí i se čtečkou a hledání v prohlížeči blok samo rozbalí.
 */
export function Fold({ kind = 'zjednoduseni', title, children }: { kind?: CalloutKind; title: ReactNode; children: ReactNode }) {
  const k = KIND[kind];
  return (
    <details className={`bl-callout bl-callout--${kind} ${s.fold}`}>
      <summary className={s.foldSummary}>
        <Icon name={k.icon} className="bl-callout__icon" size={22} />
        <span className={s.foldHead}>
          <span className="bl-callout__label">{k.label}</span>
          <span className={`bl-callout__title ${s.foldTitle}`}>{title}</span>
        </span>
        <span className={s.foldToggle} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </summary>
      <div className={`bl-callout__text ${s.foldText}`}>{children}</div>
    </details>
  );
}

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
