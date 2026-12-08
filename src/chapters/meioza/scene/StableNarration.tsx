import { StepPlayer, type StepInfo } from '@/components';
import type { Stepper } from '@/lib/hooks';
import s from './narration.module.css';

/**
 * Vyprávění kroku (stejný vzhled jako ve sdíleném StepPlayeru), které má pořád stejnou výšku: pod aktuálním
 * krokem leží neviditelné texty všech kroků, takže blok je vysoký jako nejdelší z nich. Tlačítka přehrávače
 * pod ním se tak mezi kroky neposouvají a dají se rychle proklikat.
 * Použití: <StableNarration steps={STEPS} index={stepper.index} /> + <StepPlayer … showNarration={false} />
 */
export function StableNarration({ steps, index, label = 'Krok' }: { steps: readonly StepInfo[]; index: number; label?: string }) {
  const cur = steps[index];
  return (
    <div className={s.stack}>
      <div className="bl-player__narration" aria-live="polite">
        <span className="bl-player__step-label">
          {label} {index + 1} / {steps.length}
        </span>
        <span className="bl-player__title">{cur?.title}</span>
        <div className="bl-player__text">{cur?.text}</div>
      </div>
      {steps.map((st, i) => (
        <div key={i} className={`bl-player__narration ${s.ghost}`} aria-hidden="true">
          <span className="bl-player__step-label">
            {label} {i + 1} / {steps.length}
          </span>
          <span className="bl-player__title">{st.title}</span>
          <div className="bl-player__text">{st.text}</div>
        </div>
      ))}
    </div>
  );
}

/** StepPlayer, jehož tlačítka se mezi kroky neposouvají (vyprávění drží výšku nejdelšího kroku). */
export function StableStepPlayer({ stepper, steps }: { stepper: Stepper; steps: readonly StepInfo[] }) {
  return (
    <div className={s.player}>
      <StableNarration steps={steps} index={stepper.index} />
      <StepPlayer stepper={stepper} steps={steps} showNarration={false} />
    </div>
  );
}
