import { createContext } from 'react';

/**
 * Navigace uvnitř kapitoly („Na této stránce“): každý <Section> se sám zapíše do registru,
 * postranní panel z něj kreslí obsah oddílů a zvýrazní ten, který právě čteš (scroll-spy).
 * Hash v adrese zůstává jen id kapitoly – na oddíly se posouvá skriptem.
 */

export interface SectionEntry {
  /** vnitřní klíč (useId) */
  key: string;
  /** id prvku <section> */
  id: string;
  /** název oddílu v obsahu */
  title: string;
  el: HTMLElement;
  heading: HTMLElement | null;
}

export interface SectionNavSnapshot {
  sections: readonly SectionEntry[];
  /** klíč oddílu, který právě čteš; null = ještě nad prvním oddílem */
  active: string | null;
}

/** „Proč A jen s T a G jen s C“ → „proc-a-jen-s-t-a-g-jen-s-c“ */
export function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 64)
    .replace(/^-+|-+$/g, '');
  return slug || 'oddil';
}

const byDocumentOrder = (a: SectionEntry, b: SectionEntry) =>
  a.el === b.el ? 0 : a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/** Výška lepivé horní lišty (na počítači 0). */
export function topbarHeight(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Registr oddílů aktuální kapitoly + sledování, který oddíl je právě na řadě.
 * Je to vnější úložiště (useSyncExternalStore), takže posun stránky překreslí jen obsah v panelu,
 * ne celou kapitolu.
 */
export class SectionNavStore {
  private snapshot: SectionNavSnapshot = { sections: [], active: null };
  private listeners = new Set<() => void>();
  private frame = 0;
  private barH = 0;
  private cleanup: (() => void) | null = null;
  /** po kliknutí v obsahu drž vybraný oddíl, dokud čtenář sám neposune stránku */
  private lock: { key: string; settled: boolean; timer: number } | null = null;

  register = (entry: SectionEntry): (() => void) => {
    const sections = [...this.snapshot.sections.filter((s) => s.key !== entry.key), entry].sort(byDocumentOrder);
    this.set({ sections, active: this.snapshot.active });
    this.schedule();
    return () => {
      const rest = this.snapshot.sections.filter((s) => s.key !== entry.key);
      const active = rest.some((s) => s.key === this.snapshot.active) ? this.snapshot.active : null;
      if (this.lock?.key === entry.key) this.releaseLock();
      this.set({ sections: rest, active });
      this.schedule();
    };
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.attach();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.detach();
    };
  };

  getSnapshot = (): SectionNavSnapshot => this.snapshot;

  /** Plynule (s omezenými animacemi hned) posune stránku na oddíl a přesune fokus na jeho nadpis. */
  jumpTo = (key: string): void => {
    const entry = this.snapshot.sections.find((s) => s.key === key);
    if (!entry) return;
    const y = entry.el.getBoundingClientRect().top + window.scrollY - topbarHeight() - 16;
    this.releaseLock();
    this.lock = { key, settled: false, timer: window.setTimeout(this.settle, 160) };
    window.scrollTo({ top: Math.max(0, y), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    (entry.heading ?? entry.el).focus({ preventScroll: true });
    this.setActive(key);
  };

  private set(next: SectionNavSnapshot) {
    this.snapshot = next;
    this.listeners.forEach((l) => l());
  }

  private setActive(active: string | null) {
    if (active !== this.snapshot.active) this.set({ sections: this.snapshot.sections, active });
  }

  private settle = () => {
    if (this.lock) this.lock.settled = true;
  };

  private releaseLock() {
    if (!this.lock) return;
    window.clearTimeout(this.lock.timer);
    this.lock = null;
  }

  private schedule = () => {
    if (this.frame || this.listeners.size === 0) return;
    this.frame = requestAnimationFrame(this.measure);
  };

  private measure = () => {
    this.frame = 0;
    const { sections } = this.snapshot;
    if (this.lock) return this.setActive(this.lock.key);
    if (!sections.length) return this.setActive(null);
    // čtecí linka: kousek pod horní lištou; aktivní je poslední oddíl, jehož začátek ji už přejel
    const line = this.barH + Math.min(window.innerHeight * 0.3, 280);
    let active: string | null = null;
    for (const s of sections) {
      if (s.el.getBoundingClientRect().top <= line) active = s.key;
      else break;
    }
    // na samém konci stránky je na řadě poslední oddíl, i když je krátký
    const doc = document.documentElement;
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
      active = sections[sections.length - 1].key;
    }
    this.setActive(active);
  };

  private onScroll = () => {
    const lock = this.lock;
    if (lock) {
      if (lock.settled) this.releaseLock();
      else {
        window.clearTimeout(lock.timer);
        lock.timer = window.setTimeout(this.settle, 160);
      }
    }
    this.schedule();
  };

  private onUserScrollIntent = () => {
    if (!this.lock) return;
    this.releaseLock();
    this.schedule();
  };

  private onResize = () => {
    this.barH = topbarHeight();
    this.schedule();
  };

  private attach() {
    this.barH = topbarHeight();
    const opts: AddEventListenerOptions = { passive: true };
    window.addEventListener('scroll', this.onScroll, opts);
    window.addEventListener('resize', this.onResize, opts);
    window.addEventListener('wheel', this.onUserScrollIntent, opts);
    window.addEventListener('touchstart', this.onUserScrollIntent, opts);
    window.addEventListener('keydown', this.onUserScrollIntent);
    // obsah nad oddílem může narůst i bez posunu (rozbalený panel, načtený obrázek)
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(this.schedule);
    ro?.observe(document.body);
    this.cleanup = () => {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('resize', this.onResize);
      window.removeEventListener('wheel', this.onUserScrollIntent);
      window.removeEventListener('touchstart', this.onUserScrollIntent);
      window.removeEventListener('keydown', this.onUserScrollIntent);
      ro?.disconnect();
    };
    this.schedule();
  }

  private detach() {
    this.cleanup?.();
    this.cleanup = null;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.releaseLock();
  }
}

export interface ShellContextValue {
  sections: SectionNavStore;
  /** kapitola dočtená do konce (konec článku se objevil na obrazovce) */
  onChapterEnd: (id: string) => void;
}

/** Spojení kapitoly s aplikací (registr oddílů, značka „přečteno“). Mimo aplikaci je null. */
export const ShellContext = createContext<ShellContextValue | null>(null);

/** Kapitoly dočtené do konce (uložené v prohlížeči). Mimo aplikaci prázdná množina. */
export const ReadChaptersContext = createContext<ReadonlySet<string>>(new Set());

/** Id kapitoly, ve které se oddíl kreslí (předpona id oddílů). */
export const ChapterIdContext = createContext<string | null>(null);

let titleFocusPending = false;

/** Po přechodu na jinou kapitolu přesune ChapterShell fokus na nadpis h1 (kvůli klávesnici a čtečkám). */
export function requestTitleFocus(): void {
  titleFocusPending = true;
}

export function consumeTitleFocus(): boolean {
  const pending = titleFocusPending;
  titleFocusPending = false;
  return pending;
}
