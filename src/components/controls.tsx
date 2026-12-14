import { useId, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  icon?: IconName;
  /** jen ikona – pak je povinné aria-label */
  iconOnly?: boolean;
  /** stisknutý stav pro přepínací tlačítka */
  pressed?: boolean;
  /**
   * Všechny popisky, mezi kterými tlačítko přepíná (Přehrát / Pauza…). Tlačítko si vyhradí šířku
   * nejdelšího, takže se po přepnutí nezmění a sousední ovládání neuhne.
   */
  reserve?: readonly string[];
}

export function Button({ variant = 'secondary', size = 'md', icon, iconOnly, pressed, reserve, className, children, type = 'button', ...rest }: ButtonProps) {
  const cls = [
    'bl-btn',
    variant !== 'secondary' && `bl-btn--${variant}`,
    size === 'sm' && 'bl-btn--sm',
    iconOnly && 'bl-btn--icon',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={cls} aria-pressed={pressed} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 14 : 16} />}
      {!iconOnly &&
        (reserve ? (
          <span className="bl-btn__labels">
            {reserve.map((l) => (
              <span key={l} className="bl-btn__ghost" aria-hidden="true">
                {l}
              </span>
            ))}
            <span>{children}</span>
          </span>
        ) : (
          children
        ))}
    </button>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

/** Výběr jedné z několika možností (radio skupina vzhledu přepínače). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}) {
  const labelId = useId();
  return (
    <div className="bl-seg">
      <span id={labelId} className={hideLabel ? 'visually-hidden' : 'bl-seg__label'}>
        {label}
      </span>
      <div
        className="bl-seg__track"
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          e.preventDefault();
          const i = options.findIndex((o) => o.value === value);
          const next = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length];
          onChange(next.value);
          const btn = (e.currentTarget.querySelector(`[data-value="${CSS.escape(next.value)}"]`) as HTMLButtonElement | null);
          btn?.focus();
        }}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            tabIndex={o.value === value ? 0 : -1}
            className="bl-seg__opt"
            data-value={o.value}
            title={o.title}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Posuvník s popiskem a zobrazenou hodnotou. */
export function Slider({
  id,
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  format,
  hint,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  hint?: ReactNode;
}) {
  return (
    <div className="bl-field" style={{ minWidth: 180, flex: '1 1 200px' }}>
      <div className="bl-field__row">
        <label className="bl-field__label" htmlFor={id}>
          {label}
        </label>
        <output className="bl-field__value" htmlFor={id}>
          {format ? format(value) : value}
        </output>
      </div>
      <input
        id={id}
        className="bl-slider"
        style={{ '--progress': (max > min ? (value - min) / (max - min) * 100 : 0) + '%' } as CSSProperties}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format ? format(value) : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <span className="bl-field__hint">{hint}</span>}
    </div>
  );
}

export function Switch({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="bl-switch" htmlFor={id}>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Select<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="bl-field">
      <label className="bl-field__label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className="bl-select" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
