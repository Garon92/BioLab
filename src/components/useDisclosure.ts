import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** Otevřený panel zavře i kliknutí nebo přesun fokusu ven. Esc vrátí fokus na tlačítko. */
export function useDisclosure() {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) close();
  }

  return { root, trigger, open, setOpen, close, onKeyDown };
}
