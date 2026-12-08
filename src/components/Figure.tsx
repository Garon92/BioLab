import type { ReactNode } from 'react';

/**
 * Interaktivní panel („pracovní stůl“): hlavička s názvem a akcemi, scéna, ovládání, legenda, popisek.
 */
export function Figure({
  title,
  actions,
  children,
  controls,
  controlsPosition = 'bottom',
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
  /** ovládací prvky (posuvníky, přepínače) – standardně pod scénou */
  controls?: ReactNode;
  /** 'top' = ovládání hned pod hlavičkou, nad scénou (když nastavení určuje, co scéna ukáže) */
  controlsPosition?: 'top' | 'bottom';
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
  const controlsTop = controls && controlsPosition === 'top';
  return (
    <figure className={['bl-figure', className].filter(Boolean).join(' ')} id={id}>
      {(title || actions) && (
        <div className="bl-figure__bar">
          {title ? <span className="bl-figure__title">{title}</span> : <span />}
          {actions && <div className="bl-figure__actions">{actions}</div>}
        </div>
      )}
      {controlsTop && <div className="bl-figure__controls bl-figure__controls--top">{controls}</div>}
      <div className={stageCls}>{children}</div>
      {controls && !controlsTop && <div className="bl-figure__controls">{controls}</div>}
      {legend && <div className="bl-figure__legend">{legend}</div>}
      {caption && <figcaption className="bl-figure__caption">{caption}</figcaption>}
    </figure>
  );
}
