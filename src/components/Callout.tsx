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
export function Callout({
  kind = 'pointa',
  title,
  collapsible = kind === 'zajimavost' || kind === 'zjednoduseni',
  children,
}: {
  kind?: CalloutKind;
  title?: ReactNode;
  collapsible?: boolean;
  children: ReactNode;
}) {
  const k = KIND[kind];
  const className = `bl-callout bl-callout--${kind}`;
  const icon = <Icon name={k.icon} className="bl-callout__icon" size={22} />;
  const heading = (
    <>
      <span className="bl-callout__label">{k.label}</span>
      {title && <span className="bl-callout__title">{title}</span>}
    </>
  );
  const text = <div className="bl-callout__text">{children}</div>;
  if (collapsible && title) {
    return (
      <details className={className}>
        <summary>
          {icon}
          <span className="bl-callout__body">{heading}</span>
          <Icon name="chevronDown" size={18} />
        </summary>
        {text}
      </details>
    );
  }
  return (
    <aside className={className}>
      {icon}
      <div className="bl-callout__body">{heading}{text}</div>
    </aside>
  );
}
