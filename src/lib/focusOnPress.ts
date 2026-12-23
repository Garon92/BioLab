const PRESSABLE = 'button, summary, [role="button"], input:is([type="checkbox"], [type="radio"])';

/**
 * Safari po stisku nedá tlačítku fokus jako Chrome a Firefox, ale přesune ho na okolní stránku. Otevřený obsah
 * kapitoly to vezme jako odchod a zavře se dřív, než se klepnutí dokončí. Esc pak nemá co zavřít a zavřené menu,
 * hledání nebo zvětšená ukázka nemají kam fokus vrátit. Srovnáme to pro celou aplikaci na jednom místě.
 */
export function focusOnPress() {
  // fokus ze skriptu by prohlížeč obtáhl jako z klávesnice; obrys po klepnutí proto schová base.css, dokud nepřijde klávesa
  const root = document.documentElement;
  document.addEventListener('pointerdown', () => { root.dataset.pointer = ''; }, true);
  document.addEventListener('keydown', () => { delete root.dataset.pointer; }, true);
  document.addEventListener(
    'mousedown',
    (e) => {
      if (e.button !== 0 || !(e.target instanceof Element)) return;
      const control = e.target.closest<HTMLElement>(PRESSABLE) ?? e.target.closest('label')?.control;
      if (!control || control.matches(':disabled')) return;
      // bez zrušení výchozí akce by Safari fokus hned zase přesunulo
      e.preventDefault();
      control.focus({ preventScroll: true });
    },
    true,
  );
}
