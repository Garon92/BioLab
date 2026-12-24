import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Pokud oddíl začíná ukázkou, má výklad i panel jeden společný nadpis. */
export const FeatureHeading = createContext<ReactNode>(null);

/** Oddíl, jehož ukázka se má po otevření textu rovnou zvětšit: „Zkus si to“ po filmu nabídne pokus, ne odstavce. */
let wanted: string | null = null;
export const openDemo = (section: string) => { wanted = section; };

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
  const heading = useContext(FeatureHeading);
  const panel = useRef<HTMLElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!wanted || panel.current?.closest('.bl-section')?.id !== wanted) return;
    wanted = null;
    setExpanded(true);
  }, []);

  // V dialogu necháme stejný panel včetně stavu ovladačů, plátna i rozehrané animace.
  // Původní místo drží výšku, takže při návratu neodskočí zbytek stránky.
  useLayoutEffect(() => {
    if (!expanded) return;
    const figure = panel.current!;
    const dialog = viewer.current!;
    const slot = figure.parentElement!;
    slot.style.height = figure.offsetHeight + 'px';
    dialog.append(figure);
    // lepivé prvky ukázky (lišta kodonu, scéna) se v okně zastaví hned pod jeho lištou – ta je podle ukázky
    // různě vysoká a na nízkém displeji se nelepí vůbec, proto se měří, ne odhaduje
    const bar = figure.querySelector<HTMLElement>('.bl-figure__bar')!;
    const syncSticky = () =>
      dialog.style.setProperty('--sticky-top', getComputedStyle(bar).position === 'sticky' ? `${bar.offsetHeight}px` : '0px');
    syncSticky();
    const resize = new ResizeObserver(syncSticky);
    resize.observe(bar);
    window.addEventListener('resize', syncSticky);
    dialog.showModal();
    toggle.current?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', syncSticky);
      dialog.style.removeProperty('--sticky-top');
      dialog.close();
      slot.insertBefore(figure, dialog);
      slot.style.removeProperty('height');
      // React po změně DOM nejprve obnoví fokus na původním ovladači.
      queueMicrotask(() => toggle.current?.focus({ preventScroll: true }));
    };
  }, [expanded]);

  return (
    <div className="bl-workspace">
      <figure ref={panel} tabIndex={-1} aria-labelledby={title ? titleId : undefined}
        className={['bl-figure', className].filter(Boolean).join(' ')} id={id}>
        <div className="bl-figure__bar" data-feature={heading && !expanded ? true : undefined}>
          {heading}
          <span className={heading && !expanded ? 'bl-figure__title visually-hidden' : 'bl-figure__title'} id={titleId}>
            {title ?? 'Ukázka'}
          </span>
          {actions && <div className="bl-figure__actions">{actions}</div>}
          <button type="button" className="bl-figure__expand" ref={toggle}
            aria-label={expanded ? 'Zavřít zvětšenou ukázku' : 'Zvětšit ukázku'}
            title={expanded ? 'Zavřít (Esc)' : 'Zvětšit ukázku'}
            aria-haspopup={expanded ? undefined : 'dialog'}
            onClick={() => setExpanded(!expanded)}>
            <Icon name={expanded ? 'close' : 'expand'} size={19} />
          </button>
        </div>
        {controlsTop && <div className="bl-figure__controls bl-figure__controls--top">{controls}</div>}
        <div className={stageCls}>{children}</div>
        {controls && !controlsTop && <div className="bl-figure__controls">{controls}</div>}
        {legend && <div className="bl-figure__legend">{legend}</div>}
        {caption && <figcaption className="bl-figure__caption">{caption}</figcaption>}
      </figure>
      <dialog className="bl-viewer" ref={viewer} aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          setExpanded(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setExpanded(false);
        }}
      />
    </div>
  );
}
