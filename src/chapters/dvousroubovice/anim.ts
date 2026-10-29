import { useEffect, useRef, useState, type RefObject } from 'react';

export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Plynule dožene cílovou hodnotu (např. index kroku) za `duration` ms na jeden krok.
 * Při skoku o víc kroků se animace úměrně prodlouží (max. 2,2×). duration 0 = hned.
 */
export function useTween(target: number, duration: number): number {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);
  useEffect(() => {
    const from = valueRef.current;
    if (duration <= 0 || Math.abs(from - target) < 1e-6) {
      valueRef.current = target;
      setValue(target);
      return;
    }
    const dur = duration * Math.min(2.2, Math.max(1, Math.abs(target - from)));
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = clamp01((now - start) / dur);
      const v = from + (target - from) * easeInOut(p);
      valueRef.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/** Je prvek vidět na obrazovce? (kvůli smyčkám, které nemají běžet mimo výhled) */
export function useInView<T extends Element>(ref: RefObject<T>): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      if (e) setInView(e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}
