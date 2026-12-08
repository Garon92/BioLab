/**
 * Plynulé přechody scény mezi kroky. Každý prvek scény (chromatida, buňka, pól…) je „uzel“
 * s číselnými kanály (x, y, rot, scale, opacity, rx, ry…). Kanály jsou MotionValue z framer-motion;
 * při změně kroku se animují k novým cílům a SVG atributy se přepisují přímo (bez překreslování Reactu).
 * Transformace skládáme jako SVG atribut `transform`, takže rotace probíhá kolem počátku uzlu
 * (u chromatidy kolem centromery), ne kolem středu ohraničení.
 */
import { animate, motionValue, type MotionValue } from 'framer-motion';
import { useLayoutEffect, useMemo, useRef, type ReactNode, type SVGProps } from 'react';

export type Channels = Record<string, number>;
export type NodeValues = Record<string, MotionValue<number>>;
export type NodeStore = Map<string, NodeValues>;

export interface NodeTarget {
  id: string;
  to: Channels;
  /** počáteční hodnoty pro nově vzniklý uzel (jinak začne rovnou v cíli) */
  from?: Channels;
  /** zpoždění v sekundách */
  delay?: number;
  /** délka přechodu v sekundách */
  duration?: number;
  /**
   * Odchylka v polovině přechodu (např. scale −0,14 = uprostřed cesty se prvek zmenší). Hodí se, aby
   * se při prohození dvou chromozomů nezdálo, že projdou jeden druhým: zadní se zmenší a ztmavne, přední zvětší.
   * `id` odliší jednotlivé zásahy – stejná odbočka se přehraje jen jednou.
   */
  bump?: { id: number; ch: Channels };
}

export const EASE_IN_OUT: [number, number, number, number] = [0.45, 0, 0.2, 1];

export function useNodeStore(): NodeStore {
  const ref = useRef<NodeStore | null>(null);
  if (ref.current === null) ref.current = new Map();
  return ref.current;
}

export function ensureNode(store: NodeStore, id: string, init: Channels): NodeValues {
  let vals = store.get(id);
  if (!vals) {
    vals = {};
    store.set(id, vals);
  }
  for (const k of Object.keys(init)) {
    if (!vals[k]) vals[k] = motionValue(init[k]);
  }
  return vals;
}

const lastTarget = new WeakMap<MotionValue<number>, number>();
const lastBump = new WeakMap<MotionValue<number>, number>();

/**
 * Zajistí uzly pro všechny cíle (už při vykreslení, aby je mohly komponenty číst)
 * a po vykreslení je rozanimuje. `instant` = skok bez animace (omezený pohyb, změna rozvržení).
 */
export function useAnimateNodes(
  store: NodeStore,
  targets: readonly NodeTarget[],
  { instant, speed = 1, baseDuration = 0.9 }: { instant: boolean; speed?: number; baseDuration?: number },
): void {
  for (const t of targets) ensureNode(store, t.id, t.from ? { ...t.to, ...t.from } : t.to);
  const sig = useMemo(
    () => JSON.stringify(targets.map((t) => [t.id, t.to, t.delay ?? 0, t.duration ?? 0, t.bump?.id ?? 0])),
    [targets],
  );
  const targetsRef = useRef(targets);
  targetsRef.current = targets;

  // layout effect: skok (instant) se projeví ještě před prvním vykreslením nového rozvržení
  useLayoutEffect(() => {
    for (const t of targetsRef.current) {
      const vals = store.get(t.id);
      if (!vals) continue;
      for (const k of Object.keys(t.to)) {
        const mv = vals[k];
        const to = t.to[k];
        if (!mv) continue;
        if (instant) {
          mv.jump(to);
          lastTarget.set(mv, to);
          continue;
        }
        const prev = lastTarget.get(mv);
        lastTarget.set(mv, to);
        const bump = t.bump && lastBump.get(mv) !== t.bump.id ? t.bump.ch[k] : undefined;
        const timing = { duration: (t.duration ?? baseDuration) / speed, delay: (t.delay ?? 0) / speed };
        if (bump && t.bump) {
          lastBump.set(mv, t.bump.id);
          // přechod s odbočkou: tam a zpátky přes bod uprostřed (i když se cíl nemění)
          const from = mv.get();
          animate(mv, [from, (from + to) / 2 + bump, to], { ...timing, times: [0, 0.5, 1], ease: [EASE_IN_OUT, EASE_IN_OUT] });
          continue;
        }
        if (prev === to && mv.isAnimating()) continue;
        if (Math.abs(mv.get() - to) < 1e-4) {
          if (mv.isAnimating()) mv.stop();
          mv.jump(to);
          continue;
        }
        animate(mv, to, { ...timing, ease: EASE_IN_OUT });
      }
    }
  }, [sig, instant, speed, store, baseDuration]);
}

/**
 * Přiváže SVG atributy prvku k MotionValue: při každé změně hodnoty se atributy přepočítají.
 * `values` musí mít při každém vykreslení stejnou délku.
 */
export function useBound<E extends Element>(
  values: readonly (MotionValue<number> | undefined)[],
  compute: () => Record<string, string | number>,
  extra: unknown = null,
) {
  const ref = useRef<E>(null);
  const computeRef = useRef(compute);
  computeRef.current = compute;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      const attrs = computeRef.current();
      for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
    };
    apply();
    const unsubs = values.filter((v): v is MotionValue<number> => !!v).map((v) => v.on('change', apply));
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...values, extra]);
  return ref;
}

const f2 = (n: number) => (Math.abs(n) < 1e-6 ? '0' : n.toFixed(2));

/** Skupina posunutá/otočená/zvětšená podle kanálů x, y, rot, scale a průhledná podle opacity. */
export function AnimG({
  v,
  children,
  extra,
  ...rest
}: { v: NodeValues; children?: ReactNode; extra?: unknown } & Omit<SVGProps<SVGGElement>, 'ref' | 'transform' | 'opacity'>) {
  const ref = useBound<SVGGElement>(
    [v.x, v.y, v.rot, v.scale, v.opacity],
    () => {
      const o = v.opacity ? v.opacity.get() : 1;
      const s = v.scale ? v.scale.get() : 1;
      return {
        transform: `translate(${f2(v.x?.get() ?? 0)} ${f2(v.y?.get() ?? 0)}) rotate(${f2(v.rot?.get() ?? 0)}) scale(${s.toFixed(3)})`,
        opacity: o.toFixed(3),
        visibility: o < 0.01 ? 'hidden' : 'visible',
      };
    },
    extra,
  );
  return (
    <g ref={ref} {...rest}>
      {children}
    </g>
  );
}

/** Elipsa s kanály x, y, rx, ry (a volitelně opacity). */
export function AnimEllipse({ v, ...rest }: { v: NodeValues } & Omit<SVGProps<SVGEllipseElement>, 'ref'>) {
  const ref = useBound<SVGEllipseElement>([v.x, v.y, v.rx, v.ry, v.opacity], () => {
    const o = v.opacity ? v.opacity.get() : 1;
    return {
      cx: f2(v.x.get()),
      cy: f2(v.y.get()),
      rx: f2(Math.max(0, v.rx.get())),
      ry: f2(Math.max(0, v.ry.get())),
      opacity: o.toFixed(3),
      visibility: o < 0.01 ? 'hidden' : 'visible',
    };
  });
  return <ellipse ref={ref} {...rest} />;
}

/** Úsečka mezi dvěma uzly (např. vlákno vřeténka od pólu k centromeře). */
export function AnimLink({
  a,
  b,
  o,
  ...rest
}: { a: NodeValues; b: NodeValues; o: NodeValues } & Omit<SVGProps<SVGLineElement>, 'ref'>) {
  const ref = useBound<SVGLineElement>([a.x, a.y, b.x, b.y, o.opacity, a.opacity], () => {
    const op = (o.opacity?.get() ?? 1) * Math.min(1, a.opacity?.get() ?? 1);
    return {
      x1: f2(a.x.get()),
      y1: f2(a.y.get()),
      x2: f2(b.x.get()),
      y2: f2(b.y.get()),
      opacity: op.toFixed(3),
      visibility: op < 0.01 ? 'hidden' : 'visible',
    };
  });
  return <line ref={ref} {...rest} />;
}

/** Čočkovitý obrys vřeténka mezi dvěma póly. */
export function AnimSpindle({ a, b, bulge = 0.28, ...rest }: { a: NodeValues; b: NodeValues; bulge?: number } & Omit<SVGProps<SVGPathElement>, 'ref'>) {
  const ref = useBound<SVGPathElement>([a.x, a.y, b.x, b.y, a.opacity], () => {
    const ax = a.x.get();
    const ay = a.y.get();
    const bx = b.x.get();
    const by = b.y.get();
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const dx = bx - ax;
    const dy = by - ay;
    // kolmice k ose vřeténka
    const nx = -dy * bulge;
    const ny = dx * bulge;
    const o = a.opacity?.get() ?? 1;
    return {
      d: `M ${f2(ax)} ${f2(ay)} Q ${f2(mx + nx)} ${f2(my + ny)} ${f2(bx)} ${f2(by)} Q ${f2(mx - nx)} ${f2(my - ny)} ${f2(ax)} ${f2(ay)} Z`,
      opacity: o.toFixed(3),
      visibility: o < 0.01 ? 'hidden' : 'visible',
    };
  });
  return <path ref={ref} {...rest} />;
}
