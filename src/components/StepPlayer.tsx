import type { ReactNode } from 'react';
import type { Stepper } from '@/lib/hooks';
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
 */
export function StepPlayer({
  stepper,
  steps,
  label = 'Krok',
  showSpeed = true,
  showNarration = true,
}: {
  stepper: Stepper;
  steps: readonly StepInfo[];
  label?: string;
  showSpeed?: boolean;
  showNarration?: boolean;
}) {
  const step = steps[stepper.index];
  return (
    <div className="bl-player">
      {showNarration && step && (
        <div className="bl-player__narration" aria-live="polite">
          <span className="bl-player__step-label">
            {label} {stepper.index + 1} / {stepper.count}
          </span>
          <span className="bl-player__title">{step.title}</span>
          <div className="bl-player__text">{step.text}</div>
        </div>
      )}
      <div className="bl-player__bar">
        <div className="bl-player__buttons">
          <Button iconOnly icon="restart" aria-label="Na začátek" title="Na začátek" onClick={stepper.reset} disabled={stepper.isFirst && !stepper.playing} />
          <Button iconOnly icon="prev" aria-label="Předchozí krok" title="Předchozí krok" onClick={() => { stepper.pause(); stepper.prev(); }} disabled={stepper.isFirst} />
          <Button
            variant="primary"
            icon={stepper.playing ? 'pause' : 'play'}
            onClick={stepper.toggle}
            aria-label={stepper.playing ? 'Pauza' : stepper.isLast ? 'Přehrát znovu' : 'Přehrát'}
          >
            {stepper.playing ? 'Pauza' : stepper.isLast ? 'Znovu' : 'Přehrát'}
          </Button>
          <Button iconOnly icon="next" aria-label="Další krok" title="Další krok" onClick={() => { stepper.pause(); stepper.next(); }} disabled={stepper.isLast} />
        </div>
        <div className="bl-player__dots" role="group" aria-label="Kroky">
          {steps.map((s, i) => (
            <button
              key={i}
              type="button"
              className="bl-player__dot"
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
    </div>
  );
}
