import { useEffect, useState, type RefObject } from 'react';

/**
 * Je prvek zhruba na obrazovce? Nekonečné animace (polymerázy na genu) se mimo obrazovku zastaví,
 * ať zbytečně nezatěžují procesor.
 */
export function useRegInView<T extends Element>(ref: RefObject<T>, rootMargin = '160px'): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}
