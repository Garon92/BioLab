import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type CalloutKind = 'pointa' | 'omyl' | 'zajimavost' | 'zjednoduseni' | 'priklad';

const KIND: Record<CalloutKind, { label: string; icon: IconName }> = {
  pointa: { label: 'Pointa', icon: 'bulb' },
  omyl: { label: 'Častý omyl', icon: 'warning' },
  zajimavost: { label: 'Zajímavost', icon: 'spark' },
  zjednoduseni: { label: 'Zjednodušení', icon: 'approx' },
  priklad: { label: 'Příklad', icon: 'flask' },
};

/**
 * Zvýrazněný blok: Pointa (hlavní myšlenka), Častý omyl, Zajímavost, Zjednodušení (poctivě
 * přiznané zjednodušení modelu) a Příklad.
 */
export function Callout({ kind = 'pointa', title, children }: { kind?: CalloutKind; title?: ReactNode; children: ReactNode }) {
  const k = KIND[kind];
  return (
    <aside className={`bl-callout bl-callout--${kind}`}>
      <Icon name={k.icon} className="bl-callout__icon" size={22} />
      <div className="bl-callout__body">
        <span className="bl-callout__label">{k.label}</span>
        {title && <span className="bl-callout__title">{title}</span>}
        <div className="bl-callout__text">{children}</div>
      </div>
    </aside>
  );
}
