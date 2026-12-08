import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { genotypeParts } from '@/lib/genetics/inheritance';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { generationLabels, layoutPedigree, ROMAN, type LayoutOptions, type PedLayout } from './layout';
import { GenotypeTspans, PedigreeChart, type ChartLine, type ChartPerson } from './PedigreeChart';
import { isAffected, type Pedigree } from './pedigree';
import { statusText } from './PersonCard';
import s from './rodokmen.module.css';

/**
 * Hustší rozvržení pro úzký panel (telefon): menší rozestupy mezi symboly, takže se celý rodokmen
 * vejde bez posouvání do stran a symboly zůstanou dost velké na klepnutí.
 */
export const COMPACT_LAYOUT: LayoutOptions = { slot: 40, sibGap: 5, famGap: 10, left: 40, right: 10 };

/** Panel užší než tolik pixelů (telefon) kreslí rodokmen hustěji (`COMPACT_LAYOUT`). */
export const NARROW_PANEL = 520;

/** `options` musí být stálá konstanta (třeba `COMPACT_LAYOUT`), jinak se rozvržení počítá pořád znovu. */
export function usePedLayout(ped: Pedigree, options?: LayoutOptions): { layout: PedLayout; labels: Record<string, string> } {
  return useMemo(() => {
    const layout = layoutPedigree(
      Object.values(ped.inds).map((p) => ({ id: p.id, sex: p.sex })),
      ped.fams,
      ped.rootId,
      options,
    );
    return { layout, labels: generationLabels(layout) };
  }, [ped, options]);
}

/**
 * Šířka panelu pro volbu velikosti rodiny: drží se, dokud se šířka nezmění výrazně (otočení
 * telefonu, jiné okno) – rodina se tak nepřekresluje kvůli pár pixelům.
 */
export function useSettledWidth(width: number, threshold = 100): number {
  const [settled, setSettled] = useState(width);
  useLayoutEffect(() => {
    if (width > 0 && (settled === 0 || Math.abs(width - settled) > threshold)) setSettled(width);
  }, [width, settled, threshold]);
  return settled;
}

export interface PeopleOptions {
  showCarriers: boolean;
  showGenotypes?: boolean;
  /** zvýraznění: id → barva prstence */
  rings?: Record<string, string>;
  /** když je zadané, ostatní lidé se ztlumí */
  focus?: ReadonlySet<string> | null;
  /** zakladatelé s čárkovaným prstencem (jde na ně kliknout) */
  founderHint?: boolean;
}

/** Lidé rodokmenu jako značky pro graf. */
export function pedPeople(ped: Pedigree, layout: PedLayout, labels: Record<string, string>, o: PeopleOptions): ChartPerson[] {
  return Object.values(ped.inds)
    .filter((p) => layout.pos[p.id])
    .map((p) => {
      const pos = layout.pos[p.id];
      const fam = p.motherId ? layout.fams[layout.birthFam[p.id]] : undefined;
      let from: { x: number; y: number } | undefined;
      if (fam) from = { x: fam.mx, y: fam.y };
      else if (p.role === 'partner') {
        const f = ped.fams.find((x) => x.fatherId === p.id || x.motherId === p.id);
        const spouse = f ? (f.fatherId === p.id ? f.motherId : f.fatherId) : undefined;
        if (spouse && layout.pos[spouse]) from = { x: layout.pos[spouse].x, y: layout.pos[spouse].y };
      }
      const carrierVisible = o.showCarriers && p.status === 'carrier';
      return {
        id: p.id,
        x: pos.x,
        y: pos.y,
        sex: p.sex,
        fill: isAffected(p) ? 'var(--bad)' : null,
        dot: carrierVisible ? 'var(--warn)' : null,
        ring: o.rings?.[p.id] ?? null,
        dashedRing: o.founderHint && p.role === 'founder' && !o.rings?.[p.id] ? 'var(--accent)' : null,
        dim: o.focus ? !o.focus.has(p.id) : false,
        label: labels[p.id],
        sublabel: o.showGenotypes ? <GenotypeTspans parts={genotypeParts(ped.trait, p.genotype, p.sex)} /> : undefined,
        ariaLabel: `${labels[p.id]}, ${p.sex === 'F' ? 'žena' : 'muž'}, ${
          p.status === 'carrier' && !o.showCarriers ? (p.sex === 'F' ? 'zdravá' : 'zdravý') : statusText(ped, p)
        }`,
        from,
      };
    });
}

export function pedLines(layout: PedLayout, dimAll = false): ChartLine[] {
  return layout.lines.map((l) => ({ id: l.id, d: l.d, dim: dimAll }));
}

export function pedGenLabels(layout: PedLayout) {
  return Array.from({ length: layout.rows }, (_, g) => ({ y: layout.top + layout.size / 2 + g * layout.rowH, label: ROMAN[g] }));
}

/**
 * Plátno rodokmenu: strom, který se do panelu nevejde, se zmenší (nejvýš na `minScaleNarrow`);
 * co se nevejde ani tak, jde posouvat do stran. Když se vejde, je vycentrovaný.
 */
export function PedCanvas({
  layout,
  people,
  lines,
  highlights,
  ariaLabel,
  onHover,
  onSelect,
  selectedId,
  children,
  showGenLabels = true,
  maxScale = 1.3,
  minScaleNarrow = 0.8,
  focusIds,
  minTextPx,
}: {
  layout: PedLayout;
  people: readonly ChartPerson[];
  lines: readonly ChartLine[];
  highlights?: readonly ChartLine[];
  ariaLabel: string;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  /** vybraný člověk – zastávka klávesy Tab v rodokmenu */
  selectedId?: string | null;
  children?: ReactNode;
  showGenLabels?: boolean;
  maxScale?: number;
  /** nejmenší zmenšení stromu, který se nevejde do panelu (na telefonu i na tabletu) */
  minScaleNarrow?: number;
  /** na úzkém displeji posuň plátno tak, aby tihle lidé byli uprostřed */
  focusIds?: readonly string[];
  /**
   * nejmenší velikost popisků na obrazovce (px): když je strom zmenšený, popisky se úměrně
   * zvětší (jen pro krátké popisky typu „III-4“, delší by se překrývaly). Na panelu širokém
   * aspoň 600 px platí nejméně 10 px.
   */
  minTextPx?: number;
}) {
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const avail = size.width || layout.width;
  // malý strom zvětši, velký zmenši tak, aby se vešel celý – na telefonu i na tabletu, nejvýš
  // na minScaleNarrow; co se nevejde ani tak, jde posouvat. Když by chybělo jen pár procent,
  // zmenši strom o kousek víc: celý rodokmen najednou je čitelnější než posouvání kvůli pár pixelům.
  const fit = avail / layout.width;
  const scale = fit >= minScaleNarrow * 0.93 ? Math.min(maxScale, fit) : minScaleNarrow;
  const textFloor = minTextPx && avail >= 600 ? Math.max(10, minTextPx) : minTextPx;
  const textScale = textFloor ? Math.min(1.6, Math.max(1, textFloor / (11 * scale))) : 1;
  const w = Math.max(avail / scale, layout.width);
  const offsetX = (w - layout.width) / 2;
  const overflow = layout.width * scale > avail + 1;
  const centered = useRef(false);
  const focusKey = focusIds?.join('|') ?? '';
  useEffect(() => {
    const el = ref.current;
    if (!el || !size.width) return;
    if (el.scrollWidth <= el.clientWidth + 1) {
      centered.current = false;
      return;
    }
    const xs = (focusIds ?? []).map((id) => layout.pos[id]?.x).filter((x): x is number => x !== undefined);
    if (xs.length) {
      const mid = (offsetX + (Math.min(...xs) + Math.max(...xs)) / 2) * scale;
      el.scrollTo({ left: mid - el.clientWidth / 2, behavior: centered.current && !reduced ? 'smooth' : 'auto' });
      centered.current = true;
    } else if (!centered.current) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      centered.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, size.width, focusKey]);
  // okraj, za kterým pokračuje strom, se zeslabí (useknuté jméno pak nevypadá jako chyba);
  // na konci posuvu zůstane okraj ostrý, ať jsou vidět i čísla generací vlevo
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.dataset.fadeStart = String(max > 1 && el.scrollLeft > 1);
      el.dataset.fadeEnd = String(max > 1 && el.scrollLeft < max - 1);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    return () => el.removeEventListener('scroll', update);
  }, [ref, layout, size.width, w]);
  return (
    <div className="bl-stack" style={{ gap: 6 }}>
      <div className={s.scroller} ref={ref}>
        <PedigreeChart
          width={w}
          height={layout.height + Math.round((textScale - 1) * 30)}
          size={layout.size}
          people={people}
          lines={lines}
          highlights={highlights}
          genLabels={showGenLabels ? pedGenLabels(layout) : []}
          ariaLabel={ariaLabel}
          onHover={onHover}
          onSelect={onSelect}
          selectedId={selectedId}
          offsetX={offsetX}
          scale={scale}
          textScale={textScale}
        >
          {children}
        </PedigreeChart>
      </div>
      <span className={s.scrollHint} data-show={overflow}>
        ← Rodokmen je širší než displej – posuň ho prstem do stran. →
      </span>
    </div>
  );
}

/** Popisek, který má na úzkém displeji kratší podobu. */
export function RespLabel({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className={s.labelLong}>{long}</span>
      <span className={s.labelShort} aria-hidden="true">
        {short}
      </span>
    </>
  );
}
