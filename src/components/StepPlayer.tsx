import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { useKeepInPlace, type Stepper } from '@/lib/hooks';
import { Button, Segmented } from './controls';

export interface StepInfo {
  title: string;
  text: ReactNode;
}

/**
 * Ovládání animace po krocích + vyprávění aktuálního kroku.
 * Použití:
 *   const stepper = useStepper({ count: STEPS.length, intervalMs: 3500 });
 *   <StepPlayer stepper={stepper} steps={STEPS} />
 *   … scéna vykreslená podle stepper.index …
 *
 * Volitelně:
 *   between – vlastní ovládání mezi vyprávěním a tlačítky (přepínač, který patří k určitému kroku);
 *   narrationPosition="bottom" – tlačítka nahoře (těsně pod scénou), vyprávění pod nimi.
 */
export function StepPlayer({
  stepper,
  steps,
  label = 'Krok',
  showSpeed = true,
  showNarration = true,
  between,
  narrationPosition = 'top',
}: {
  stepper: Stepper;
  steps: readonly StepInfo[];
  label?: string;
  showSpeed?: boolean;
  showNarration?: boolean;
  /** ovládání mezi vyprávěním a řadou tlačítek (např. volby, které platí jen pro aktuální krok) */
  between?: ReactNode;
  /** 'top' (výchozí) = vyprávění nad tlačítky; 'bottom' = tlačítka, pak `between`, pak vyprávění */
  narrationPosition?: 'top' | 'bottom';
}) {
  const step = steps[stepper.index];
  const dotsRef = useRef<HTMLDivElement>(null);
  // scéna nad přehrávačem může mít v každém kroku jinou výšku – klepnuté tlačítko ale zůstane pod prstem
  const keep = useKeepInPlace();

  // tečky kroků se chovají jako jedna zastávka klávesy Tab: šipky vlevo/vpravo, Home a End přepínají krok
  const onDotsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: stepper.index + 1,
      ArrowLeft: stepper.index - 1,
      Home: 0,
      End: stepper.count - 1,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const target = Math.max(0, Math.min(stepper.count - 1, keys[e.key]));
    stepper.goTo(target);
    dotsRef.current?.querySelector<HTMLButtonElement>(`[data-step="${target}"]`)?.focus();
  };

  const narrationOf = (st: StepInfo, i: number) => (
    <>
      <span className="bl-player__step-label">
        {label} {i + 1} / {stepper.count}
      </span>
      <span className="bl-player__title">{st.title}</span>
      <div className="bl-player__text">{st.text}</div>
    </>
  );

  // Pod vyprávěním jsou tlačítka: kdyby se výška textu měnila s krokem, „Další krok“ by uhnul zpod
  // prstu. Všechny kroky proto leží neviditelně na sobě a místo má výšku toho nejdelšího.
  const narration = showNarration && step && (
    <div className="bl-player__narration-box">
      {steps.map((st, i) => (
        <div key={i} className="bl-player__narration bl-player__narration--ghost" aria-hidden="true">
          {narrationOf(st, i)}
        </div>
      ))}
      <div className="bl-player__narration" aria-live="polite">
        {narrationOf(step, stepper.index)}
      </div>
    </div>
  );

  const extra = between ? <div className="bl-player__between">{between}</div> : null;

  const bar = (
    <div className="bl-player__bar">
      <div className="bl-player__buttons">
        <Button iconOnly icon="restart" aria-label="Na začátek" title="Na začátek" onClick={stepper.reset} disabled={stepper.isFirst && !stepper.playing} />
        <Button iconOnly icon="prev" aria-label="Předchozí krok" title="Předchozí krok" onClick={() => { stepper.pause(); stepper.prev(); }} disabled={stepper.isFirst} />
        <Button reserve={['Pauza', 'Znovu', 'Přehrát']}
          variant="primary"
          icon={stepper.playing ? 'pause' : 'play'}
          onClick={stepper.toggle}
          aria-label={stepper.playing ? 'Pauza' : stepper.isLast ? 'Přehrát znovu' : 'Přehrát'}
        >
          {stepper.playing ? 'Pauza' : stepper.isLast ? 'Znovu' : 'Přehrát'}
        </Button>
        <Button iconOnly icon="next" aria-label="Další krok" title="Další krok" onClick={() => { stepper.pause(); stepper.next(); }} disabled={stepper.isLast} />
      </div>
      <div className="bl-player__dots" role="group" aria-label="Kroky" ref={dotsRef} onKeyDown={onDotsKey}>
        {steps.map((s, i) => (
          <button
            key={i}
            type="button"
            className="bl-player__dot"
            data-step={i}
            tabIndex={i === stepper.index ? 0 : -1}
            aria-current={i === stepper.index ? 'step' : undefined}
            data-state={i < stepper.index ? 'done' : undefined}
            title={s.title}
            aria-label={`${label} ${i + 1}: ${s.title}`}
            onClick={() => stepper.goTo(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {showSpeed && (
        <div className="bl-player__speed">
          <Segmented
            label="Rychlost"
            hideLabel
            value={String(stepper.speed)}
            onChange={(v) => stepper.setSpeed(Number(v))}
            options={[
              { value: '0.5', label: '0,5×', title: 'Pomalu' },
              { value: '1', label: '1×', title: 'Normálně' },
              { value: '2', label: '2×', title: 'Rychle' },
            ]}
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="bl-player" onClickCapture={(e) => keep((e.target as Element).closest('button'))}>
      {narrationPosition === 'bottom' ? (
        <>
          {bar}
          {extra}
          {narration}
        </>
      ) : (
        <>
          {narration}
          {extra}
          {bar}
        </>
      )}
    </div>
  );
}
