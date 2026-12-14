import { useContext, useEffect, useId, useState } from 'react';
import { useDisclosure } from './useDisclosure';
import { Icon } from './Icon';
import { prefersReducedMotion, ShellContext } from './sectionNav';

type Example = { panel: HTMLElement; title: string };

/** Vycházíme z aktuálních panelů, takže se názvy ukázek nemusí udržovat ve druhém seznamu. */
export function ChapterShortcuts() {
  const store = useContext(ShellContext)?.sections;
  const [examples, setExamples] = useState<Example[]>([]);
  const { root, trigger, open, setOpen, onKeyDown } = useDisclosure();
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    document.getElementById(menuId)?.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    });
  }, [open, menuId]);

  function showExamples() {
    const panels = root.current?.closest('article')?.querySelectorAll<HTMLElement>('.bl-figure');
    setOpen(true);
    setExamples(Array.from(panels ?? [], (panel, i) => ({
      panel,
      title: panel.querySelector('.bl-figure__title')?.textContent?.trim() || `Ukázka ${i + 1}`,
    })));
  }

  function goToExample(panel: HTMLElement) {
    setOpen(false);
    panel.closest('details')?.setAttribute('open', '');
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }

  function jump(kind: 'summary' | 'quiz') {
    const target = store?.getSnapshot().sections.find(({ el }) => el.dataset.kind === kind);
    if (target) store?.jumpTo(target.key);
  }

  return (
    <nav className="bl-shortcuts" aria-label="Rychlé odkazy v kapitole">
      <div ref={root} onKeyDown={onKeyDown}>
        <button type="button" ref={trigger} aria-expanded={open} aria-controls={open ? menuId : undefined}
          onClick={() => open ? setOpen(false) : showExamples()}>
          <Icon name="flask" size={17} />Ukázky<Icon name="chevronDown" size={15} />
        </button>
        {open && (
          <ol className="bl-shortcuts__menu" id={menuId}>
            {examples.map(({ panel, title }, i) => (
              <li key={i}>
                <button type="button" onClick={() => goToExample(panel)}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {title}
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <button type="button" onClick={() => jump('summary')}><Icon name="list" size={17} />Shrnutí</button>
      <button type="button" onClick={() => jump('quiz')}><Icon name="quiz" size={17} />Kvíz</button>
    </nav>
  );
}
