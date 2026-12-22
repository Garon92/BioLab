import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useSectionVisible } from './sectionVisibility';

// ───────────────────────── Krokový přehrávač ─────────────────────────

export interface StepperOptions {
  count: number;
  /** jak dlouho se drží krok při přehrávání (ms) – číslo nebo funkce podle indexu kroku */
  intervalMs?: number | ((index: number) => number);
  /** po posledním kroku začít znovu */
  loop?: boolean;
  initial?: number;
  /** volá se při každé změně kroku */
  onChange?: (index: number) => void;
}

export interface Stepper {
  index: number;
  count: number;
  playing: boolean;
  speed: number;
  isFirst: boolean;
  isLast: boolean;
  next(): void;
  prev(): void;
  goTo(index: number): void;
  reset(): void;
  play(): void;
  pause(): void;
  toggle(): void;
  setSpeed(speed: number): void;
}

/**
 * Řízení animace po krocích: další/předchozí krok, přehrávání s časovačem, rychlost.
 * Komponenta vykreslí stav podle `index` a animace přechodů si řeší sama.
 */
export function useStepper(opts: StepperOptions): Stepper {
  const visible = useSectionVisible();
  const { count, intervalMs = 3200, loop = false, initial = 0, onChange } = opts;
  const [index, setIndex] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const goTo = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(count - 1, i));
      setIndex(clamped);
      onChangeRef.current?.(clamped);
    },
    [count],
  );

  useEffect(() => {
    if (index > count - 1) setIndex(Math.max(0, count - 1));
  }, [count, index]);

  useEffect(() => {
    if (!visible || !playing) return;
    const base = typeof intervalMs === 'function' ? intervalMs(index) : intervalMs;
    const id = window.setTimeout(() => {
      if (index >= count - 1) {
        if (loop) goTo(0);
        else setPlaying(false);
      } else {
        goTo(index + 1);
      }
    }, base / speed);
    return () => window.clearTimeout(id);
  }, [visible, playing, index, count, loop, speed, intervalMs, goTo]);

  const isLast = index >= count - 1;
  return {
    index,
    count,
    playing,
    speed,
    isFirst: index === 0,
    isLast,
    next: () => goTo(index + 1),
    prev: () => goTo(index - 1),
    goTo: (i: number) => {
      setPlaying(false);
      goTo(i);
    },
    reset: () => {
      setPlaying(false);
      goTo(0);
    },
    play: () => {
      if (isLast && !loop) goTo(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    toggle: () => {
      if (playing) setPlaying(false);
      else {
        if (isLast && !loop) goTo(0);
        setPlaying(true);
      }
    },
    setSpeed,
  };
}

// ───────────────────────── Rozměry, časovače, animační smyčka ─────────────────────────

/** Velikost prvku (ResizeObserver). Použití: const [ref, size] = useElementSize<HTMLDivElement>() */
export function useElementSize<T extends HTMLElement>(): [React.RefObject<T>, { width: number; height: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/** setInterval, který respektuje aktuální callback; delay null = zastaveno */
export function useInterval(callback: () => void, delay: number | null): void {
  const visible = useSectionVisible();
  const saved = useRef(callback);
  saved.current = callback;
  useEffect(() => {
    if (!visible || delay === null) return;
    const id = window.setInterval(() => saved.current(), delay);
    return () => window.clearInterval(id);
  }, [visible, delay]);
}

/** requestAnimationFrame smyčka: callback(dt v sekundách, čas v sekundách) */
export function useRafLoop(callback: (dt: number, time: number) => void, active = true): void {
  const visible = useSectionVisible();
  const saved = useRef(callback);
  saved.current = callback;
  useEffect(() => {
    if (!visible || !active) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      saved.current(dt, now / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [visible, active]);
}

// ───────────────────────── Motiv a pohyb ─────────────────────────

/** Je zapnutý tmavý motiv? (systém i ruční přepnutí přes data-theme) */
function isDark(): boolean {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Vrací 'light' | 'dark' a překreslí se při změně motivu. */
export function useTheme(): 'light' | 'dark' {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (typeof window === 'undefined' ? 'light' : isDark() ? 'dark' : 'light'));
  useEffect(() => {
    const update = () => setTheme(isDark() ? 'dark' : 'light');
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', update);
    return () => {
      mo.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);
  return theme;
}

/**
 * Skutečné hodnoty CSS proměnných (např. pro three.js nebo canvas, kde var() nefunguje).
 * Přepočítá se při změně motivu. Použití: const c = useCssVars(['--base-a', '--ink'])
 */
export function useCssVars<K extends string>(names: readonly K[]): Record<K, string> {
  const theme = useTheme();
  const key = names.join('|');
  const read = useCallback(() => {
    const style = getComputedStyle(document.documentElement);
    const out = {} as Record<K, string>;
    for (const n of names) out[n] = style.getPropertyValue(n).trim();
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const [values, setValues] = useState<Record<K, string>>(read);
  useEffect(() => {
    setValues(read());
  }, [theme, read]);
  return values;
}

/** poslední hlídání polohy – nové klepnutí to předchozí ukončí */
let keepToken = 0;

/**
 * Po klepnutí drží prvek na stejném místě obrazovky, i když se obsah nad ním změní (třeba se sbalí
 * jiná položka akordeonu nebo se překreslí obrázek výš). Volej `keep(prvek)` těsně před změnou stavu.
 * Obsah se může dorovnat i chvíli po vykreslení (měření šířky, animace), proto se poloha hlídá ještě
 * asi 0,6 s – dokud uživatel sám nezačne posouvat stránku.
 */
export function useKeepInPlace(): (el: Element | null) => void {
  const pending = useRef<{ el: Element; top: number } | null>(null);
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const token = ++keepToken;
    const viewport = p.el.closest('dialog[open]') ?? window;
    const fix = () => {
      if (!p.el.getClientRects().length || (p.el.closest('dialog[open]') ?? window) !== viewport) return;
      const d = p.el.getBoundingClientRect().top - p.top;
      if (Math.abs(d) > 1) viewport.scrollBy({ top: d, behavior: 'instant' });
    };
    fix();
    const end = performance.now() + 600;
    let stop = false;
    // vlastní posouvání (kolečko, prst mimo prvek, klávesy jinde) hlídání ukončí
    const cancel = (e: Event) => {
      if (!(e.target instanceof Node) || !p.el.contains(e.target)) stop = true;
    };
    const events = ['wheel', 'touchmove', 'keydown'] as const;
    for (const ev of events) window.addEventListener(ev, cancel, { passive: true });
    const tick = () => {
      const live = !stop && token === keepToken;
      // i když první snímek přijde až po limitu (vytížený telefon), jednou se ještě dorovná
      if (live) fix();
      if (live && performance.now() < end) requestAnimationFrame(tick);
      else for (const ev of events) window.removeEventListener(ev, cancel);
    };
    requestAnimationFrame(tick);
  });
  return useCallback((el: Element | null) => {
    if (el) pending.current = { el, top: el.getBoundingClientRect().top };
  }, []);
}

/** true, když uživatel nechce animace (prefers-reduced-motion) */
export function useReducedMotionPref(): boolean {
  return useReducedMotion() ?? false;
}

/**
 * Platí teď daný media query? Překreslí se při změně (otočení telefonu, změna velikosti okna).
 * Použití: const narrow = useMediaQuery('(max-width: 600px)')
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}

// ───────────────────────── Paměť v prohlížeči ─────────────────────────

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* úložiště nemusí být dostupné – nevadí */
  }
}

/** useState, který si hodnotu pamatuje v localStorage (když to jde). */
export function usePersistentState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => readStorage(key, initial));
  const set = useCallback(
    (v: T) => {
      setValue(v);
      writeStorage(key, v);
    },
    [key],
  );
  return [value, set];
}
