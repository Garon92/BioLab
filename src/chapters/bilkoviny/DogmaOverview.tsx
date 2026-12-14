import { motion, type TargetAndTransition, type Transition } from 'framer-motion';
import { useContext, useMemo, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Button, ChapterLink, Figure, StepPlayer } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { baseColor, complement, translate } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { rbcPath } from './rbc';
import { ShellContext } from '@/components/sectionNav';
import { SECTION_IDS, type SectionKey } from './scroll';
import s from './bilkoviny.module.css';

type StageId = 'dna' | 'transkripce' | 'mrna' | 'export' | 'translace' | 'bilkovina' | 'funkce' | 'vlastnost';

const STAGE_ORDER: readonly StageId[] = ['dna', 'transkripce', 'mrna', 'export', 'translace', 'bilkovina', 'funkce', 'vlastnost'];

const STAGE_NAME: Record<StageId, string> = {
  dna: 'DNA v jádře',
  transkripce: 'Transkripce',
  mrna: 'mRNA',
  export: 'Export z jádra',
  translace: 'Translace',
  bilkovina: 'Bílkovina',
  funkce: 'Funkce',
  vlastnost: 'Vlastnost',
};

type Pt = { x: number; y: number };
type Label = Pt & { text: string; anchor?: 'start' | 'middle' | 'end' };
type Halo = { cx: number; cy: number; rx: number; ry: number };

interface Layout {
  w: number;
  h: number;
  cell: { x: number; y: number; w: number; h: number; rx: number };
  nucleus: { cx: number; cy: number; rx: number; ry: number; gapFrom: number; gapTo: number };
  dna: { x1: number; x2: number; y: number };
  pol: Pt;
  /** celá cesta mRNA od polymerázy za ribozom */
  mrna: string;
  ribo: Pt;
  chain: readonly [number, number][];
  protein: Pt & { r: number };
  hb: Pt;
  vessel: { x: number; y: number; w: number; h: number };
  cells: readonly Pt[];
  arrows: readonly string[];
  labels: Record<StageId | 'jadro' | 'cytoplazma', Label>;
  halos: Record<StageId, Halo>;
}

const WIDE: Layout = {
  w: 960,
  h: 330,
  cell: { x: 6, y: 8, w: 722, h: 314, rx: 64 },
  nucleus: { cx: 188, cy: 170, rx: 166, ry: 128, gapFrom: 14, gapTo: 27 },
  dna: { x1: 48, x2: 328, y: 122 },
  pol: { x: 170, y: 122 },
  mrna: 'M 176 142 C 182 190, 236 208, 292 211 C 318 212, 332 213, 348 215 C 384 218, 418 244, 470 245 C 510 246, 548 250, 610 254',
  ribo: { x: 470, y: 245 },
  chain: [
    [476, 216],
    [485, 204],
    [495, 193],
    [505, 182],
    [514, 170],
    [522, 158],
    [531, 147],
    [541, 138],
  ],
  protein: { x: 574, y: 104, r: 36 },
  hb: { x: 660, y: 228 },
  vessel: { x: 752, y: 150, w: 200, h: 112 },
  cells: [
    { x: 790, y: 210 },
    { x: 852, y: 192 },
    { x: 914, y: 216 },
  ],
  arrows: ['M 604 130 Q 642 150 652 190', 'M 700 232 Q 726 228 752 214'],
  labels: {
    jadro: { x: 188, y: 62, text: 'jádro' },
    cytoplazma: { x: 470, y: 44, text: 'cytoplazma' },
    dna: { x: 50, y: 98, text: 'DNA', anchor: 'start' },
    transkripce: { x: 170, y: 94, text: 'RNA polymeráza' },
    mrna: { x: 236, y: 238, text: 'mRNA' },
    export: { x: 356, y: 196, text: 'jaderný pór', anchor: 'start' },
    translace: { x: 470, y: 292, text: 'ribozom' },
    bilkovina: { x: 616, y: 92, text: 'bílkovina', anchor: 'start' },
    funkce: { x: 660, y: 284, text: 'hemoglobin' },
    vlastnost: { x: 852, y: 138, text: 'krev roznáší kyslík' },
  },
  halos: {
    dna: { cx: 188, cy: 122, rx: 152, ry: 30 },
    transkripce: { cx: 170, cy: 124, rx: 44, ry: 34 },
    mrna: { cx: 250, cy: 200, rx: 84, ry: 34 },
    export: { cx: 347, cy: 214, rx: 26, ry: 26 },
    translace: { cx: 470, cy: 244, rx: 46, ry: 34 },
    bilkovina: { cx: 560, cy: 120, rx: 58, ry: 62 },
    funkce: { cx: 660, cy: 228, rx: 50, ry: 48 },
    vlastnost: { cx: 852, cy: 206, rx: 108, ry: 66 },
  },
};

const NARROW: Layout = {
  w: 360,
  h: 640,
  cell: { x: 6, y: 8, w: 348, h: 478, rx: 40 },
  nucleus: { cx: 180, cy: 134, rx: 150, ry: 106, gapFrom: 96, gapTo: 108 },
  dna: { x1: 46, x2: 314, y: 110 },
  pol: { x: 132, y: 110 },
  mrna: 'M 138 130 C 142 170, 152 204, 152 222 C 152 236, 152 246, 150 256 C 146 282, 106 300, 96 318 C 88 334, 104 340, 150 340 C 200 340, 250 344, 330 350',
  ribo: { x: 150, y: 340 },
  chain: [
    [158, 312],
    [170, 304],
    [183, 297],
    [196, 292],
    [209, 289],
    [222, 288],
    [235, 289],
  ],
  protein: { x: 272, y: 282, r: 30 },
  hb: { x: 262, y: 420 },
  vessel: { x: 22, y: 516, w: 316, h: 96 },
  cells: [
    { x: 86, y: 566 },
    { x: 178, y: 552 },
    { x: 270, y: 572 },
  ],
  arrows: ['M 276 318 Q 282 352 270 386', 'M 248 458 Q 236 486 220 512'],
  labels: {
    jadro: { x: 180, y: 52, text: 'jádro' },
    cytoplazma: { x: 34, y: 452, text: 'cytoplazma', anchor: 'start' },
    dna: { x: 314, y: 86, text: 'DNA', anchor: 'end' },
    transkripce: { x: 132, y: 84, text: 'RNA polymeráza' },
    mrna: { x: 164, y: 192, text: 'mRNA', anchor: 'start' },
    export: { x: 166, y: 262, text: 'jaderný pór', anchor: 'start' },
    translace: { x: 150, y: 382, text: 'ribozom' },
    bilkovina: { x: 272, y: 240, text: 'bílkovina' },
    funkce: { x: 262, y: 472, text: 'hemoglobin' },
    vlastnost: { x: 180, y: 632, text: 'krev roznáší kyslík' },
  },
  halos: {
    dna: { cx: 180, cy: 110, rx: 142, ry: 28 },
    transkripce: { cx: 132, cy: 112, rx: 40, ry: 32 },
    mrna: { cx: 150, cy: 184, rx: 36, ry: 56 },
    export: { cx: 150, cy: 240, rx: 24, ry: 24 },
    translace: { cx: 150, cy: 340, rx: 46, ry: 32 },
    bilkovina: { cx: 252, cy: 290, rx: 58, ry: 44 },
    funkce: { cx: 262, cy: 420, rx: 48, ry: 46 },
    vlastnost: { cx: 180, cy: 564, rx: 162, ry: 56 },
  },
};

/** bod na elipse jádra pro úhel ve stupních */
function onEllipse(n: Layout['nucleus'], deg: number, inset = 0): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [n.cx + (n.rx - inset) * Math.cos(a), n.cy + (n.ry - inset) * Math.sin(a)];
}

/** obrys jaderného obalu s mezerou pro pór */
function envelopePath(n: Layout['nucleus'], inset: number): string {
  const [x1, y1] = onEllipse(n, n.gapTo, inset);
  const [x2, y2] = onEllipse(n, n.gapFrom, inset);
  return `M ${x1} ${y1} A ${n.rx - inset} ${n.ry - inset} 0 1 1 ${x2} ${y2}`;
}

function helix(x1: number, x2: number, y: number, amp: number, period: number, phase: number): string {
  let d = '';
  for (let x = x1; x <= x2; x += 3) {
    const yy = y + amp * Math.sin(((x - x1) / period) * Math.PI * 2 + phase);
    d += `${x === x1 ? 'M' : 'L'}${x.toFixed(1)} ${yy.toFixed(1)} `;
  }
  return d;
}

function proteinBlob(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.1 * Math.sin(3 * a + 0.6) + 0.07 * Math.cos(5 * a));
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

/** šroubovice α uvnitř bílkoviny – klikatá čára */
function zigzag(x: number, y: number, len: number, angle: number): string {
  const a = (angle * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  let d = '';
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * len;
    const off = i % 2 === 0 ? -3.2 : 3.2;
    const px = x + ux * t - uy * off;
    const py = y + uy * t + ux * off;
    d += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)} `;
  }
  return d;
}

const PROTEIN_AA = translate(HBB_CDS).codons.slice(0, 8).map((c) => c.aa);

export function DogmaOverview() {
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const L = size.width > 0 && size.width < 600 ? NARROW : WIDE;
  // skutečné zmenšení scény (výšku omezuje CSS na 640 px); popisky ho na tabletu a telefonu vyrovnají
  const scale = size.width > 0 ? Math.min(size.width / L.w, 640 / L.h) : 1;
  const labelK = Math.min(1.3, Math.max(1, 0.95 / scale));

  const stepper = useStepper({ count: STAGE_ORDER.length + 1, intervalMs: 4200 });
  const active: StageId | null = stepper.index === 0 ? null : STAGE_ORDER[stepper.index - 1];

  const rungs = useMemo(() => {
    const out: { x: number; top: string; bottom: string }[] = [];
    const { x1, x2 } = L.dna;
    let i = 0;
    for (let x = x1 + 4; x < x2 - 2; x += 8.5) {
      const b = HBB_CDS[i % HBB_CDS.length];
      out.push({ x, top: b, bottom: complement(b) });
      i++;
    }
    return out;
  }, [L]);

  const isOn = (id: StageId) => active === null || active === id;
  const animated = (id: StageId) => !reduce && isOn(id);

  const stageProps = (id: StageId) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Krok ${STAGE_ORDER.indexOf(id) + 2}: ${STAGE_NAME[id]}`,
    'aria-pressed': active === id,
    className: s.stage,
    onClick: () => stepper.goTo(STAGE_ORDER.indexOf(id) + 1),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        stepper.goTo(STAGE_ORDER.indexOf(id) + 1);
      }
    },
    animate: { opacity: isOn(id) ? 1 : 0.26 },
    transition: { duration: reduce ? 0 : 0.35 },
    initial: false as const,
  });

  /** opakovaná animace aktivního kroku; jinak návrat do klidové polohy */
  const loop = (
    id: StageId,
    anim: TargetAndTransition,
    rest: TargetAndTransition,
    t: Transition,
  ): { animate: TargetAndTransition; transition: Transition } =>
    animated(id) ? { animate: anim, transition: { repeat: Infinity, ...t } } : { animate: rest, transition: { duration: reduce ? 0 : 0.4 } };

  const store = useContext(ShellContext)?.sections;
  const go = (key: SectionKey) => {
    const section = store?.getSnapshot().sections.find(s => s.id === SECTION_IDS[key]);
    if (!section) return;
    document.querySelector('.bl-viewer[open]')?.dispatchEvent(new Event('cancel', { cancelable: true }));
    store?.jumpTo(section.key);
  };

  const jump = (key: SectionKey, label: string) => (
    <Button size="sm" variant="ghost" icon="arrowRight" className={s.jumpBtn} onClick={() => go(key)}>
      {label}
    </Button>
  );

  const steps: { title: string; text: ReactNode }[] = [
    {
      title: 'Celá cesta: od genu k vlastnosti',
      text: (
        <>
          Návod na bílkovinu je zapsaný v DNA v jádře. Buňka si z něj udělá pracovní kopii (mRNA), pošle ji ven z jádra a ribozom podle ní
          poskládá bílkovinu. Teprve bílkovina něco dělá – a z toho vzniká vlastnost. Klikni na kteroukoli část obrázku nebo přehraj kroky.
        </>
      ),
    },
    {
      title: 'DNA v jádře',
      text: (
        <>
          Gen je úsek DNA – tady gen <span className="mono">HBB</span> pro β-globin na chromozomu 11. DNA z jádra nikdy neodchází: je to
          originál, který se jen čte. <ChapterLink to="dvousroubovice">Jak je DNA postavená</ChapterLink>
        </>
      ),
    },
    {
      title: 'Transkripce (přepis)',
      text: (
        <>
          Enzym RNA polymeráza rozplete kousek dvoušroubovice a podle jednoho vlákna postaví mRNA – kopii genu, jen s U místo T.{' '}
          {jump('prepis', 'Podrobně: přepis')}
        </>
      ),
    },
    {
      title: 'mRNA a sestřih',
      text: (
        <>
          Z čerstvé kopie se vystřihnou introny, na začátek přibude čepička a na konec ocas. Kódující část mRNA pro β-globin má 444 bází.{' '}
          {jump('prepis', 'Podrobně: sestřih')}
        </>
      ),
    },
    {
      title: 'Export z jádra',
      text: <>Hotová mRNA odplouvá jaderným pórem do cytoplazmy, kde čekají ribozomy. Gen v jádře zůstává a může se přepsat znovu a znovu.</>,
    },
    {
      title: 'Translace (překlad)',
      text: (
        <>
          Ribozom čte mRNA po trojicích bází – kodonech. Ke každému kodonu přinese tRNA jednu aminokyselinu a ribozom je spojí do řetězce.{' '}
          {jump('preklad', 'Podrobně: překlad')} {jump('kod', 'Genetický kód')}
        </>
      ),
    },
    {
      title: 'Bílkovina',
      text: (
        <>
          Hotový řetězec aminokyselin se sbalí do přesného tvaru. Tvar je daný pořadím aminokyselin – a to pořadí je zapsané v genu. Vznikl
          β-globin.
        </>
      ),
    },
    {
      title: 'Funkce',
      text: (
        <>
          Dva β-globiny se spojí se dvěma α-globiny do hemoglobinu. Ten v plicích naváže kyslík a v tkáních ho zase pustí.{' '}
          {jump('vlastnost', 'Podrobně: hemoglobin')}
        </>
      ),
    },
    {
      title: 'Vlastnost',
      text: (
        <>
          Krvinky plné funkčního hemoglobinu roznášejí kyslík po těle. Když je β-globin změněný, změní se i tahle vlastnost – například u
          srpkovité anémie. <ChapterLink to="mutace">Typy mutací</ChapterLink>
        </>
      ),
    },
  ];

  const n = L.nucleus;
  const [poreAx, poreAy] = onEllipse(n, (n.gapFrom + n.gapTo) / 2, 3);
  const poreAngle = (Math.atan2(((poreAy - n.cy) / n.ry) * n.rx, poreAx - n.cx) * 180) / Math.PI;

  const label = (id: keyof Layout['labels'], strong = false) => {
    const l = L.labels[id];
    return (
      <text x={l.x} y={l.y} textAnchor={l.anchor ?? 'middle'} className={strong ? s.sceneLabelStrong : s.sceneLabel}>
        {l.text}
      </text>
    );
  };

  const halo = (id: StageId) => {
    const h = L.halos[id];
    return (
      <motion.ellipse
        cx={h.cx}
        cy={h.cy}
        rx={h.rx}
        ry={h.ry}
        className={s.halo}
        initial={false}
        animate={{ opacity: active === id ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : 0.3 }}
      />
    );
  };

  const mrnaColors = ['A', 'C', 'G', 'U'];

  return (
    <Figure
      title="Centrální dogma: DNA → RNA → bílkovina"
      caption="Děje se to v nezralé červené krvince v kostní dřeni. Při dozrávání krvinka jádro ztratí a zůstane plná hemoglobinu. Měřítko je schematické."
    >
      <div className="bl-stack">
        <div ref={wrapRef} className={s.dogmaWrap}>
          <svg
            viewBox={`0 0 ${L.w} ${L.h}`}
            width="100%"
            role="img"
            aria-label="Buňka: DNA v jádře se přepíše do mRNA, ta projde jaderným pórem k ribozomu, vznikne bílkovina, z ní hemoglobin a krev roznáší kyslík."
            className={s.dogmaSvg}
            style={{ '--label-k': labelK } as CSSProperties}
          >
            {/* buňka */}
            <rect x={L.cell.x} y={L.cell.y} width={L.cell.w} height={L.cell.h} rx={L.cell.rx} className={s.cellBody} />
            {label('cytoplazma')}

            {/* jádro */}
            <ellipse cx={n.cx} cy={n.cy} rx={n.rx - 3} ry={n.ry - 3} className={s.nucleusFill} />
            <path d={envelopePath(n, 0)} className={s.envelope} />
            <path d={envelopePath(n, 6)} className={s.envelope} />
            {label('jadro')}

            {/* záře aktivního kroku (pod obsahem) */}
            {STAGE_ORDER.map((id) => (
              <g key={id}>{halo(id)}</g>
            ))}

            {/* 1 DNA */}
            <motion.g {...stageProps('dna')}>
              {rungs.map((r, i) => {
                const y1 = L.dna.y + 12 * Math.sin(((r.x - L.dna.x1) / 46) * Math.PI * 2);
                const y2 = L.dna.y + 12 * Math.sin(((r.x - L.dna.x1) / 46) * Math.PI * 2 + Math.PI);
                const mid = (y1 + y2) / 2;
                return (
                  <g key={i}>
                    <line x1={r.x} y1={y1} x2={r.x} y2={mid} strokeWidth={2.4} style={{ stroke: baseColor(r.top) }} />
                    <line x1={r.x} y1={mid} x2={r.x} y2={y2} strokeWidth={2.4} style={{ stroke: baseColor(r.bottom) }} />
                  </g>
                );
              })}
              <path d={helix(L.dna.x1, L.dna.x2, L.dna.y, 12, 46, 0)} className={s.backbone} />
              <path d={helix(L.dna.x1, L.dna.x2, L.dna.y, 12, 46, Math.PI)} className={s.backbone} />
              {label('dna', true)}
            </motion.g>

            {/* 2 transkripce: RNA polymeráza */}
            <motion.g {...stageProps('transkripce')}>
              <motion.g initial={false} {...loop('transkripce', { x: [-12, 14, -12] }, { x: 0 }, { duration: 4.5, ease: 'easeInOut' })}>
                <ellipse cx={L.pol.x} cy={L.pol.y + 2} rx={30} ry={22} className={s.enzyme} />
              </motion.g>
              {label('transkripce', true)}
            </motion.g>

            {/* 3 + 4 mRNA cestou z jádra */}
            <motion.g {...stageProps('mrna')}>
              <path d={L.mrna} className={s.mrnaBackbone} />
              {mrnaColors.map((b, i) => (
                <motion.path
                  key={b}
                  d={L.mrna}
                  className={s.mrnaBases}
                  style={{ stroke: baseColor(b), strokeDasharray: '3 9', strokeDashoffset: -i * 3 }}
                  initial={false}
                  animate={animated('mrna') || animated('export') ? { strokeDashoffset: [-i * 3, -i * 3 - 24] } : { strokeDashoffset: -i * 3 }}
                  transition={animated('mrna') || animated('export') ? { duration: 1.6, ease: 'linear', repeat: Infinity } : { duration: 0 }}
                />
              ))}
              {label('mrna', true)}
            </motion.g>

            <motion.g {...stageProps('export')}>
              <g transform={`translate(${poreAx} ${poreAy}) rotate(${poreAngle})`}>
                <rect x={-7} y={-13} width={14} height={6} rx={2} className={s.pore} />
                <rect x={-7} y={7} width={14} height={6} rx={2} className={s.pore} />
              </g>
              {label('export', true)}
            </motion.g>

            {/* 5 translace: ribozom */}
            <motion.g {...stageProps('translace')}>
              <motion.g initial={false} {...loop('translace', { x: [-4, 5, -4] }, { x: 0 }, { duration: 2.6, ease: 'easeInOut' })}>
                <ellipse cx={L.ribo.x} cy={L.ribo.y - 12} rx={28} ry={17} className={s.riboLarge} />
                <ellipse cx={L.ribo.x} cy={L.ribo.y + 10} rx={24} ry={9} className={s.riboSmall} />
              </motion.g>
              {L.chain.map(([x, y], i) => {
                const aa = PROTEIN_AA[Math.min(i, PROTEIN_AA.length - 1)];
                return (
                  <motion.circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={5.4}
                    style={{ fill: aa.color }}
                    initial={false}
                    {...loop('translace', { opacity: [0.35, 1, 0.35] }, { opacity: 1 }, { duration: 1.8, delay: (L.chain.length - i) * 0.16 })}
                  />
                );
              })}
              {label('translace', true)}
            </motion.g>

            {/* 6 bílkovina */}
            <motion.g {...stageProps('bilkovina')}>
              {/* střed otáčení si framer-motion spočítá sám z getBBox (transformBox by ho posunul) */}
              <motion.g initial={false} {...loop('bilkovina', { rotate: [-7, 7, -7] }, { rotate: 0 }, { duration: 6, ease: 'easeInOut' })}>
                <path d={proteinBlob(L.protein.x, L.protein.y, L.protein.r)} className={s.proteinBody} />
                <path d={zigzag(L.protein.x - L.protein.r * 0.62, L.protein.y - L.protein.r * 0.32, L.protein.r * 1.1, 8)} className={s.helixLine} />
                <path d={zigzag(L.protein.x - L.protein.r * 0.5, L.protein.y + L.protein.r * 0.12, L.protein.r * 0.95, -18)} className={s.helixLine} />
                <path d={zigzag(L.protein.x - L.protein.r * 0.2, L.protein.y + L.protein.r * 0.5, L.protein.r * 0.8, -4)} className={s.helixLine} />
              </motion.g>
              {label('bilkovina', true)}
            </motion.g>

            {/* 7 funkce: hemoglobin */}
            <motion.g {...stageProps('funkce')}>
              {[
                [-17, -17, 'α'],
                [17, -17, 'β'],
                [-17, 17, 'β'],
                [17, 17, 'α'],
              ].map(([dx, dy, kind], i) => (
                <g key={i}>
                  <circle cx={L.hb.x + Number(dx)} cy={L.hb.y + Number(dy)} r={17} className={kind === 'β' ? s.subBeta : s.subAlpha} />
                  <text x={L.hb.x + Number(dx)} y={L.hb.y + Number(dy) + 4} textAnchor="middle" className={s.subLabel}>
                    {kind}
                  </text>
                  <motion.g
                    initial={false}
                    {...loop('funkce', { opacity: [0, 1, 1, 0], scale: [0.4, 1, 1, 0.4] }, { opacity: 1, scale: 1 }, { duration: 3.6, delay: i * 0.45, times: [0, 0.2, 0.7, 1] })}
                  >
                    <circle cx={L.hb.x + Number(dx) * 1.95} cy={L.hb.y + Number(dy) * 1.95} r={4.2} className={s.oxygen} />
                    <circle cx={L.hb.x + Number(dx) * 1.95 + 6} cy={L.hb.y + Number(dy) * 1.95} r={4.2} className={s.oxygen} />
                  </motion.g>
                </g>
              ))}
              {label('funkce', true)}
            </motion.g>

            {/* šipky mezi kroky */}
            {L.arrows.map((d, i) => (
              <path key={i} d={d} className={s.flowArrow} markerEnd="url(#dogma-arrow)" />
            ))}
            <defs>
              <marker id="dogma-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" className={s.arrowHead} />
              </marker>
            </defs>

            {/* 8 vlastnost: krev v cévě */}
            <motion.g {...stageProps('vlastnost')}>
              <rect x={L.vessel.x} y={L.vessel.y} width={L.vessel.w} height={L.vessel.h} rx={L.vessel.h / 2} className={s.vessel} />
              {L.cells.map((c, i) => (
                <motion.g
                  key={i}
                  initial={false}
                  {...loop('vlastnost', { x: [-14, 16, -14] }, { x: 0 }, { duration: 3.2 + i * 0.4, ease: 'easeInOut' })}
                >
                  <path d={rbcPath(0, c.x, c.y, 19)} className={s.rbc} />
                  <circle cx={c.x} cy={c.y} r={7} className={s.rbcPallor} />
                </motion.g>
              ))}
              {label('vlastnost', true)}
            </motion.g>
          </svg>
        </div>
        <StepPlayer stepper={stepper} steps={steps} />
      </div>
    </Figure>
  );
}
