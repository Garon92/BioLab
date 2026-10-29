import { useEffect, useState, type RefObject } from 'react';

/**
 * Je prvek zhruba na obrazovce? Nekonečné animace (vlnící se bičíky, tekoucí hrany) se mimo
 * obrazovku zastaví, ať zbytečně nezatěžují procesor.
 */
export function useInView<T extends Element>(ref: RefObject<T>, rootMargin = '120px'): boolean {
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
