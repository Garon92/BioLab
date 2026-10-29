import type { ReactNode } from 'react';

/**
 * Interaktivní panel („pracovní stůl“): hlavička s názvem a akcemi, scéna, ovládání, legenda, popisek.
 */
export function Figure({
  title,
  actions,
  children,
  controls,
  legend,
  caption,
  flush = false,
  scroll = false,
  className,
  id,
}: {
  title?: ReactNode;
  /** tlačítka vpravo v hlavičce */
  actions?: ReactNode;
  children: ReactNode;
  /** ovládací prvky pod scénou (posuvníky, přepínače) */
  controls?: ReactNode;
  legend?: ReactNode;
  caption?: ReactNode;
  /** scéna bez vnitřního odsazení */
  flush?: boolean;
  /** scéna se může vodorovně posouvat (široké diagramy na mobilu) */
  scroll?: boolean;
  className?: string;
  id?: string;
}) {
  const stageCls = ['bl-figure__stage', flush && 'bl-figure__stage--flush', scroll && 'bl-figure__stage--scroll']
    .filter(Boolean)
    .join(' ');
  return (
    <figure className={['bl-figure', className].filter(Boolean).join(' ')} id={id}>
      {(title || actions) && (
        <div className="bl-figure__bar">
          {title ? <span className="bl-figure__title">{title}</span> : <span />}
          {actions && <div className="bl-figure__actions">{actions}</div>}
        </div>
      )}
      <div className={stageCls}>{children}</div>
      {controls && <div className="bl-figure__controls">{controls}</div>}
      {legend && <div className="bl-figure__legend">{legend}</div>}
      {caption && <figcaption className="bl-figure__caption">{caption}</figcaption>}
    </figure>
  );
}
