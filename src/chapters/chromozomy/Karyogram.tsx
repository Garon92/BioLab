import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChromosomeGlyph, Figure, Legend, Segmented } from '@/components';
import { chromosome, type ChromosomeInfo } from '@/lib/genetics/chromosomes';
import { solid } from '@/lib/genetics/meiosis';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatMb } from '@/lib/format';
import { karyoLayout, type KaryoLayout, type RowGeom } from './karyoLayout';
import { ChromosomeDetail } from './ChromosomeDetail';
import { sortedGenes } from './data';
import s from './chromozomy.module.css';

type Sex = 'F' | 'M';
type SetView = 'all' | 'mom' | 'dad';

const DIM = 0.12;
const AUTOSOME_IDS = Array.from({ length: 22 }, (_, i) => String(i + 1));

function firstGene(id: string): string {
  return sortedGenes(id)[0]?.symbol ?? '';
}

export function Karyogram() {
  const [sex, setSexState] = useState<Sex>('F');
  const [view, setView] = useState<SetView>('all');
  const [selected, setSelected] = useState('9');
  const [gene, setGene] = useState('ABO');
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const reduced = useReducedMotionPref();
  const layout = useMemo(() => karyoLayout(size.width || 560), [size.width]);
  const refs = useRef(new Map<string, SVGGElement | null>());
  const detailRef = useRef<HTMLDivElement>(null);

  const order = useMemo(() => [...AUTOSOME_IDS, 'X', ...(sex === 'M' ? ['Y'] : [])], [sex]);

  const select = useCallback((id: string) => {
    setSelected(id);
    setGene(firstGene(id));
  }, []);

  /**
   * Na úzké obrazovce je detail až pod karyogramem. Po kliknutí na pár ho posuň aspoň kouskem do
   * obrazu, ať je vidět, že se změnil (jen když je celý pod spodním okrajem okna).
   */
  const pick = (id: string) => {
    select(id);
    requestAnimationFrame(() => {
      const el = detailRef.current;
      if (!el) return;
      const peek = Math.min(170, window.innerHeight * 0.3);
      const top = el.getBoundingClientRect().top;
      if (top > window.innerHeight - peek) window.scrollBy({ top: top - (window.innerHeight - peek), behavior: reduced ? 'auto' : 'smooth' });
    });
  };

  const setSex = (v: Sex) => {
    setSexState(v);
    if (v === 'F' && selected === 'Y') select('X');
  };

  const onKey = (e: KeyboardEvent<SVGGElement>, id: string) => {
    const i = order.indexOf(id);
    let next: string | null = null;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      select(id);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = order[Math.min(order.length - 1, i + 1)];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = order[Math.max(0, i - 1)];
    else if (e.key === 'Home') next = order[0];
    else if (e.key === 'End') next = order[order.length - 1];
    if (next === null) return;
    e.preventDefault();
    select(next);
    refs.current.get(next)?.focus();
  };

  const bindRef = (id: string) => (el: SVGGElement | null) => {
    refs.current.set(id, el);
  };

  const momOpacity = view === 'dad' ? DIM : 1;
  const dadOpacity = view === 'mom' ? DIM : 1;
  const fade = { duration: reduced ? 0 : 0.35 };

  const infoText =
    view === 'all'
      ? 'V každém páru je jeden chromozom od matky a jeden od otce.'
      : view === 'mom'
        ? 'Tyhle chromozomy přineslo vajíčko: 22 autozomů a jeden X.'
        : sex === 'F'
          ? 'Tyhle chromozomy přinesla spermie: 22 autozomů a X. Spermie s X → dívka.'
          : 'Tyhle chromozomy přinesla spermie: 22 autozomů a Y. Spermie s Y → chlapec.';

  return (
    <Figure
      title="Karyogram: 23 párů chromozomů"
      actions={
        <Segmented
          label="Pohlaví"
          hideLabel
          value={sex}
          onChange={setSex}
          options={[
            { value: 'F', label: 'žena 46,XX' },
            { value: 'M', label: 'muž 46,XY' },
          ]}
        />
      }
      legend={
        <Legend
          items={[
            { label: 'chromozom od matky', color: 'var(--origin-mom)' },
            { label: 'chromozom od otce', color: 'var(--origin-dad)' },
          ]}
        />
      }
      caption="Délky chromozomů jsou ve skutečném poměru (referenční genom GRCh38), v řadách zarovnané podle centromery. Proužky jsou jen schematické. Pár vybereš kliknutím nebo šipkami."
    >
      <div className={s.karyoWrap}>
        <div className={s.karyoGrid}>
          <div className={s.karyoMain}>
            <div className={s.karyoTools}>
              <Segmented
                label="Zvýraznit sadu"
                hideLabel
                value={view}
                onChange={setView}
                options={[
                  { value: 'all', label: 'obě sady' },
                  { value: 'mom', label: 'jen od matky' },
                  { value: 'dad', label: 'jen od otce' },
                ]}
              />
            </div>
            <p className={s.karyoInfo}>
              <span className={s.count} data-dim={view === 'dad'}>
                <span className={s.dot} style={{ background: 'var(--origin-mom)' }} />
                23 od matky
              </span>
              <span className={s.op}>+</span>
              <span className={s.count} data-dim={view === 'mom'}>
                <span className={s.dot} style={{ background: 'var(--origin-dad)' }} />
                23 od otce
              </span>
              <span className={s.op}>=</span>
              <span className={s.count}>46</span>
              <span className={s.karyoInfoText}>{infoText}</span>
            </p>
            <div ref={wrapRef} className={s.karyoSvgWrap}>
              <svg
                className={s.karyoSvg}
                width={layout.width}
                height={layout.height}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                role="group"
                aria-label={`Karyogram ${sex === 'F' ? '46,XX' : '46,XY'}: 22 párů autozomů a pár pohlavních chromozomů`}
              >
                {layout.slots.map(({ slot, row, cx }) => {
                  const r = layout.rows[row];
                  if (slot === 'sex') {
                    return (
                      <SexSlot
                        key="sex"
                        layout={layout}
                        row={r}
                        cx={cx}
                        sex={sex}
                        selected={selected}
                        momOpacity={momOpacity}
                        dadOpacity={dadOpacity}
                        fade={fade}
                        onSelect={pick}
                        onKey={onKey}
                        bindRef={bindRef}
                      />
                    );
                  }
                  const c = chromosome(slot);
                  return (
                    <g
                      key={slot}
                      ref={bindRef(slot)}
                      className={s.pair}
                      role="button"
                      tabIndex={selected === slot ? 0 : -1}
                      aria-pressed={selected === slot}
                      aria-label={`Pár ${slot}: chromozom ${slot} od matky a od otce, ${formatMb(c.lengthMb)}`}
                      onClick={() => pick(slot)}
                      onKeyDown={(e) => onKey(e, slot)}
                    >
                      <SlotBox row={r} span={[cx - layout.slotW / 2, cx + layout.slotW / 2]} />
                      <PairOutline layout={layout} row={r} c={[c]} left={cx - layout.half} right={cx + layout.half} active={selected === slot} />
                      <motion.g initial={false} animate={{ opacity: momOpacity }} transition={fade}>
                        <Homolog c={c} origin="mom" x={cx - layout.half} row={r} layout={layout} />
                      </motion.g>
                      <motion.g initial={false} animate={{ opacity: dadOpacity }} transition={fade}>
                        <Homolog c={c} origin="dad" x={cx + layout.half} row={r} layout={layout} />
                      </motion.g>
                      <text
                        x={cx}
                        y={r.labelY}
                        textAnchor="middle"
                        className={s.pairLabel}
                        data-active={selected === slot}
                      >
                        {slot}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
          <div ref={detailRef} className={s.detailWrap}>
            <ChromosomeDetail id={selected} sex={sex} gene={gene} onGene={setGene} />
          </div>
        </div>
      </div>
    </Figure>
  );
}

function Homolog({ c, origin, x, row, layout }: { c: ChromosomeInfo; origin: 'mom' | 'dad'; x: number; row: RowGeom; layout: KaryoLayout }) {
  return (
    <ChromosomeGlyph
      chromatids={[solid(origin)]}
      centromere={c.centromere}
      length={c.lengthMb * layout.scale}
      width={layout.chromW}
      x={x}
      y={row.cenY}
      bands={`chr${c.id}`}
    />
  );
}

/** Průhledná klikací plocha slotu + jemné podbarvení při najetí. */
function SlotBox({ row, span }: { row: RowGeom; span: [number, number] }) {
  return (
    <>
      <rect x={span[0] + 1} y={row.top} width={span[1] - span[0] - 2} height={row.bottom - row.top} fill="transparent" />
      <rect
        className={s.hoverBg}
        x={span[0] + 3}
        y={row.top + 2}
        width={span[1] - span[0] - 6}
        height={row.bottom - row.top - 4}
        rx={8}
        style={{ fill: 'var(--surface-2)' }}
      />
      <rect
        className={s.focusRing}
        x={span[0] + 2}
        y={row.top + 1}
        width={span[1] - span[0] - 4}
        height={row.bottom - row.top - 2}
        rx={9}
        fill="none"
        strokeWidth={2}
        strokeDasharray="4 3"
        style={{ stroke: 'var(--focus-ring)' }}
      />
    </>
  );
}

/**
 * Rámeček kolem vybraného páru – těsně kolem chromozomů a čísla. U muže jde vybrat X a Y zvlášť;
 * rámeček jednoho z nich má na straně k sousedovi menší okraj, aby nezasahoval do druhého chromozomu.
 */
function PairOutline({
  layout,
  row,
  c,
  left,
  right,
  active,
  tight,
}: {
  layout: KaryoLayout;
  row: RowGeom;
  c: ChromosomeInfo[];
  left: number;
  right: number;
  active: boolean;
  /** strana, kde hned vedle leží druhý chromozom páru */
  tight?: 'left' | 'right';
}) {
  if (!active) return null;
  const pMax = Math.max(...c.map((x) => x.centromereMb)) * layout.scale;
  const pad = 6;
  // mezera mezi homology je 2 × half − chromW; rámeček na vnitřní straně končí v její půlce
  const inner = Math.max(1, layout.half - layout.chromW / 2 - 1);
  const x0 = left - layout.chromW / 2 - (tight === 'left' ? inner : pad);
  const x1 = right + layout.chromW / 2 + (tight === 'right' ? inner : pad);
  const y0 = row.cenY - pMax - pad;
  const y1 = row.labelY + 5;
  return (
    <rect
      x={x0}
      y={y0}
      width={x1 - x0}
      height={y1 - y0}
      rx={8}
      strokeWidth={2}
      style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)' }}
    />
  );
}

function SexSlot({
  layout,
  row,
  cx,
  sex,
  selected,
  momOpacity,
  dadOpacity,
  fade,
  onSelect,
  onKey,
  bindRef,
}: {
  layout: KaryoLayout;
  row: RowGeom;
  cx: number;
  sex: Sex;
  selected: string;
  momOpacity: number;
  dadOpacity: number;
  fade: { duration: number };
  onSelect: (id: string) => void;
  onKey: (e: KeyboardEvent<SVGGElement>, id: string) => void;
  bindRef: (id: string) => (el: SVGGElement | null) => void;
}) {
  const X = chromosome('X');
  const Y = chromosome('Y');
  const dadChr = sex === 'F' ? X : Y;
  const xL = cx - layout.half;
  const xR = cx + layout.half;
  const slotL = cx - layout.slotW / 2;
  const slotR = cx + layout.slotW / 2;

  const xButton = (
    <g
      ref={bindRef('X')}
      className={s.pair}
      role="button"
      tabIndex={selected === 'X' ? 0 : -1}
      aria-pressed={selected === 'X'}
      aria-label={sex === 'F' ? `Pár X: chromozom X od matky a X od otce, ${formatMb(X.lengthMb)}` : `Chromozom X od matky, ${formatMb(X.lengthMb)}`}
      onClick={() => onSelect('X')}
      onKeyDown={(e) => onKey(e, 'X')}
    >
      <SlotBox row={row} span={sex === 'F' ? [slotL, slotR] : [slotL, cx]} />
      <PairOutline
        layout={layout}
        row={row}
        c={[X]}
        left={xL}
        right={sex === 'F' ? xR : xL}
        active={selected === 'X'}
        tight={sex === 'M' ? 'right' : undefined}
      />
    </g>
  );

  const yButton =
    sex === 'M' ? (
      <g
        ref={bindRef('Y')}
        className={s.pair}
        role="button"
        tabIndex={selected === 'Y' ? 0 : -1}
        aria-pressed={selected === 'Y'}
        aria-label={`Chromozom Y od otce, ${formatMb(Y.lengthMb)}`}
        onClick={() => onSelect('Y')}
        onKeyDown={(e) => onKey(e, 'Y')}
      >
        <SlotBox row={row} span={[cx, slotR]} />
        <PairOutline layout={layout} row={row} c={[Y]} left={xR} right={xR} active={selected === 'Y'} tight="left" />
      </g>
    ) : null;

  return (
    <g>
      {xButton}
      {yButton}
      <g pointerEvents="none">
        <motion.g initial={false} animate={{ opacity: momOpacity }} transition={fade}>
          <Homolog c={X} origin="mom" x={xL} row={row} layout={layout} />
        </motion.g>
        <motion.g initial={false} animate={{ opacity: dadOpacity }} transition={fade}>
          <AnimatePresence initial={false}>
            <motion.g
              key={dadChr.id}
              initial={{ opacity: 0, scaleY: 0.4 }}
              animate={{ opacity: 1, scaleY: 1 }}
              exit={{ opacity: 0, scaleY: 0.4 }}
              transition={{ duration: fade.duration ? 0.45 : 0, ease: [0.2, 0.7, 0.2, 1] }}
              style={{ transformBox: 'fill-box', transformOrigin: `50% ${dadChr.centromere * 100}%` }}
            >
              <Homolog c={dadChr} origin="dad" x={xR} row={row} layout={layout} />
            </motion.g>
          </AnimatePresence>
        </motion.g>
        {/* popisek zeslábne spolu se svým chromozomem (u pohlavního páru má každý homolog vlastní) */}
        <text
          x={xL}
          y={row.labelY}
          textAnchor="middle"
          className={s.pairLabel}
          data-active={selected === 'X'}
          style={{ opacity: momOpacity < 1 ? 0.4 : 1, transition: `opacity ${fade.duration}s` }}
        >
          X
        </text>
        <text
          x={xR}
          y={row.labelY}
          textAnchor="middle"
          className={s.pairLabel}
          data-active={sex === 'F' ? selected === 'X' : selected === 'Y'}
          style={{ opacity: dadOpacity < 1 ? 0.4 : 1, transition: `opacity ${fade.duration}s` }}
        >
          {dadChr.id}
        </text>
      </g>
    </g>
  );
}
