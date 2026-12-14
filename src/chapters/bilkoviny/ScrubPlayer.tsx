import type { CSSProperties, ReactNode } from 'react';
import { Button, Segmented } from '@/components';
import type { Stepper } from '@/lib/hooks';
import s from './bilkoviny.module.css';

export interface SpeedOption {
  value: number;
  label: string;
  title?: string;
}

/**
 * Přehrávač pro procesy s mnoha kroky (kodon po kodonu, báze po bázi): místo teček má posuvník.
 * Vzhledem navazuje na sdílený StepPlayer.
 */
export function ScrubPlayer({
  stepper,
  stepLabel,
  title,
  text,
  scrubLabel,
  speeds,
}: {
  stepper: Stepper;
  /** malý štítek nad nadpisem, např. „Kodon 7 / 148“ */
  stepLabel: string;
  title: ReactNode;
  text: ReactNode;
  /** přístupný název posuvníku */
  scrubLabel: string;
  speeds?: readonly SpeedOption[];
}) {
  return (
    <div className="bl-player">
      <div className={`bl-player__bar ${s.scrubBar}`}>
        <div className="bl-player__buttons">
          <Button iconOnly icon="restart" aria-label="Na začátek" title="Na začátek" onClick={stepper.reset} disabled={stepper.isFirst && !stepper.playing} />
          <Button
            iconOnly
            icon="prev"
            aria-label="Předchozí krok"
            title="Předchozí krok"
            onClick={() => {
              stepper.pause();
              stepper.prev();
            }}
            disabled={stepper.isFirst}
          />
          <Button reserve={['Pauza', 'Znovu', 'Přehrát']} variant="primary" icon={stepper.playing ? 'pause' : 'play'} onClick={stepper.toggle} aria-label={stepper.playing ? 'Pauza' : stepper.isLast ? 'Přehrát znovu' : 'Přehrát'}>
            {stepper.playing ? 'Pauza' : stepper.isLast ? 'Znovu' : 'Přehrát'}
          </Button>
          <Button
            iconOnly
            icon="next"
            aria-label="Další krok"
            title="Další krok"
            onClick={() => {
              stepper.pause();
              stepper.next();
            }}
            disabled={stepper.isLast}
          />
        </div>
        <input
          type="range"
          className={`bl-slider ${s.scrub}`}
          style={{ '--progress': (stepper.index / Math.max(1, stepper.count - 1) * 100) + '%' } as CSSProperties}
          min={0}
          max={Math.max(0, stepper.count - 1)}
          step={1}
          value={stepper.index}
          aria-label={scrubLabel}
          aria-valuetext={stepLabel}
          onChange={(e) => stepper.goTo(Number(e.target.value))}
        />
        {speeds && (
          <div className={s.scrubSpeed}>
            <Segmented
              label="Rychlost"
              hideLabel
              value={String(stepper.speed)}
              onChange={(v) => stepper.setSpeed(Number(v))}
              options={speeds.map((o) => ({ value: String(o.value), label: o.label, title: o.title }))}
            />
          </div>
        )}
      </div>
      {/* vyprávění pod tlačítky: text se mění s každým krokem a jinak by „Další krok“ uhýbal zpod prstu */}
      <div className={`bl-player__narration ${s.narration}`} aria-live={stepper.playing ? 'off' : 'polite'}>
        <span className="bl-player__step-label">{stepLabel}</span>
        <span className="bl-player__title">{title}</span>
        <div className="bl-player__text">{text}</div>
      </div>
    </div>
  );
}
