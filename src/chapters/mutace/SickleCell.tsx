import { animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Figure, Legend, Segmented } from '@/components';
import { useElementSize, useInterval, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { useSectionVisible } from '@/lib/sectionVisibility';
import { createRng } from '@/lib/random';
import { rbcPath } from '../bilkoviny/rbc';
import s from './mutace.module.css';

type Hb = 'A' | 'S';
type O2 = 'hi' | 'lo';

const N_MOL = 16;

/** volné polohy molekul uvnitř lupy (opakovatelná náhoda) */
function freePositions(r: number): [number, number, number][] {
  const rng = createRng(11);
  const out: [number, number, number][] = [];
  let guard = 0;
  while (out.length < N_MOL && guard++ < 4000) {
    const a = rng.next() * Math.PI * 2;
    const d = Math.sqrt(rng.next()) * (r - 18);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    if (out.every(([px, py]) => Math.hypot(px - x, py - y) > 30)) out.push([x, y, rng.int(0, 359)]);
  }
  return out;
}

/** polohy ve vláknech: tři rovnoběžné řady pod úhlem */
function fiberPositions(): [number, number, number][] {
  const out: [number, number, number][] = [];
  const rows = [-30, 0, 30];
  const per = Math.ceil(N_MOL / rows.length);
  const ang = (-24 * Math.PI) / 180;
  for (let i = 0; i < N_MOL; i++) {
    const row = Math.floor(i / per);
    const k = i % per;
    const lx = (k - (per - 1) / 2) * 23;
    const ly = rows[row] ?? 0;
    out.push([lx * Math.cos(ang) - ly * Math.sin(ang), lx * Math.sin(ang) + ly * Math.cos(ang), -24]);
  }
  return out;
}

function HbGlyph({ sticky, oxy }: { sticky: boolean; oxy: boolean }) {
  return (
    <g>
      <circle cx={-5.5} cy={-5.5} r={6} className={s.hbAlpha} />
      <circle cx={5.5} cy={-5.5} r={6} className={s.hbBeta} />
      <circle cx={-5.5} cy={5.5} r={6} className={s.hbBeta} />
      <circle cx={5.5} cy={5.5} r={6} className={s.hbAlpha} />
      {/* aminokyselina na pozici 6 v β řetězci: Glu (kyselá) nebo Val (nepolární) */}
      <circle cx={12} cy={-7} r={2.8} style={{ fill: sticky ? 'var(--aa-nonpolar)' : 'var(--aa-acidic)' }} />
      {oxy && <circle cx={-12} cy={7} r={2.4} className={s.o2dot} />}
    </g>
  );
}

function CellMorph({ sickle, cx, cy, r }: { sickle: boolean; cx: number; cy: number; r: number }) {
  const reduce = useReducedMotionPref();
  const t = useMotionValue(sickle ? 1 : 0);
  useEffect(() => {
    const c = animate(t, sickle ? 1 : 0, reduce ? { duration: 0 } : { duration: 1.3, ease: 'easeInOut', delay: sickle ? 0.5 : 0 });
    return () => c.stop();
  }, [sickle, reduce, t]);
  const d = useTransform(t, (v) => rbcPath(v, cx, cy, r, -14));
  const pallor = useTransform(t, (v) => 0.55 * (1 - v));
  return (
    <g>
      <motion.path d={d} className={s.rbcBig} />
      <motion.ellipse cx={cx} cy={cy} rx={r * 0.42} ry={r * 0.42} className={s.rbcPallor} style={{ opacity: pallor }} />
    </g>
  );
}

// ───────── céva s krvinkami ─────────

const N_CELLS = 11;
const GAP = 34;
const SPEED = 70; // px/s

function Vessel({ jam, W }: { jam: boolean; W: number }) {
  const reduce = useReducedMotionPref();
  const svgRef = useRef<SVGSVGElement>(null);
  // animace běží jen tehdy, když je céva vidět
  const inView = useInView(svgRef, { margin: '120px' });
  const H = 120;
  const mid = H / 2;
  const capFrom = W * 0.5;
  const capTo = W * 0.68;
  const wide = 32;
  const narrowH = 14;
  const halfAt = (x: number) => {
    if (x < capFrom - 30 || x > capTo + 30) return wide;
    if (x >= capFrom && x <= capTo) return narrowH;
    const t = x < capFrom ? (capFrom - x) / 30 : (x - capTo) / 30;
    return narrowH + (wide - narrowH) * (0.5 - 0.5 * Math.cos(Math.PI * t));
  };
  const wallTop = useMemo(() => {
    let d = '';
    for (let x = 0; x <= W; x += 4) d += `${x === 0 ? 'M' : 'L'}${x} ${(mid - halfAt(x) - 3).toFixed(1)} `;
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W]);
  const wallBottom = useMemo(() => {
    let d = '';
    for (let x = 0; x <= W; x += 4) d += `${x === 0 ? 'M' : 'L'}${x} ${(mid + halfAt(x) + 3).toFixed(1)} `;
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W]);

  const span = W + 80;
  const init = () => Array.from({ length: N_CELLS }, (_, i) => ({ x: -40 + ((i * span) / N_CELLS) % span, stuck: false }));
  const cells = useRef(init());
  const [, force] = useState(0);
  const jamRef = useRef(jam);
  jamRef.current = jam;

  useEffect(() => {
    cells.current = init();
    force((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W]);

  useEffect(() => {
    if (!jam) for (const c of cells.current) c.stuck = false;
  }, [jam]);

  useRafLoop((dt) => {
    const arr = cells.current;
    const order = arr.map((_, i) => i).sort((a, b) => arr[b].x - arr[a].x);
    let ahead: number | null = null;
    for (const i of order) {
      const c = arr[i];
      if (jamRef.current && !c.stuck && c.x > capFrom - 22 && c.x < capFrom - 6 && !arr.some((o) => o.stuck)) c.stuck = true;
      let nx = c.stuck ? c.x : c.x + SPEED * dt;
      if (ahead !== null && nx > ahead - GAP && ahead > c.x) nx = Math.max(c.x, ahead - GAP);
      c.x = nx;
      ahead = c.x;
    }
    for (const c of arr) {
      if (c.x > W + 40) {
        const minX = Math.min(...arr.map((o) => o.x));
        c.x = Math.min(-40, minX - GAP);
        c.stuck = false;
      }
    }
    force((n) => (n + 1) % 1000000);
  }, !reduce && inView);

  // bez animace: klidový snímek (při ucpání nahromaděné krvinky před zúžením)
  const positions = reduce
    ? Array.from({ length: N_CELLS }, (_, i) => (jam ? capFrom - 14 - i * GAP : (i + 0.5) * (W / N_CELLS)))
    : cells.current.map((c) => c.x);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" className={s.vesselSvg} role="img" aria-label={jam ? 'Tuhé srpkovité krvinky se zasekly v zúžené cévě a zastavily průtok.' : 'Pružné krvinky proplouvají zúženou cévou.'}>
      <path d={`${wallTop} L ${W} ${mid} L 0 ${mid} Z`} className={s.vesselBg} />
      <path d={`${wallBottom} L ${W} ${mid} L 0 ${mid} Z`} className={s.vesselBg} />
      <path d={wallTop} className={s.vesselWall} />
      <path d={wallBottom} className={s.vesselWall} />
      {positions.map((x, i) => {
        if (x < -30 || x > W + 30) return null;
        const half = halfAt(x);
        const squeeze = jam ? 1 : Math.max(0.42, (half - 4) / (wide - 4));
        const r = 13;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${mid}) scale(${(1 / Math.sqrt(squeeze)).toFixed(3)} ${squeeze.toFixed(3)})`}>
            <path d={rbcPath(jam ? 1 : 0, 0, 0, r, jam ? -12 + (i % 3) * 14 : 0)} className={s.rbcSmall} />
            {!jam && <circle r={r * 0.4} className={s.rbcPallor} style={{ opacity: 0.5 }} />}
          </g>
        );
      })}
      <text x={(capFrom + capTo) / 2} y={H - 6} textAnchor="middle" className={s.svgSmall}>
        kapilára
      </text>
    </svg>
  );
}

/** Co se děje s krvinkou: normální hemoglobin, HbS s kyslíkem a HbS bez kyslíku. */
const STORIES = {
  normal: 'Normální hemoglobin zůstává rozpuštěný i bez kyslíku. Krvinka je pružný disk a protáhne se i kapilárou užší, než je sama.',
  oxy: 'S kyslíkem se HbS chová skoro normálně: molekuly plavou volně a krvinka si drží tvar disku.',
  deoxy:
    'Bez kyslíku se molekuly HbS slepí – valin na pozici 6 zapadne do sousední molekuly – a vzniknou dlouhá vlákna. Ta krvinku natáhnou do srpku. Srpkovitá krvinka je tuhá, ucpává drobné cévy a rozpadne se za 10–20 dní místo asi 120.',
} as const;

export function SickleCell() {
  const visible = useSectionVisible();
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 600;
  const [hb, setHb] = useState<Hb>('S');
  const [o2, setO2] = useState<O2>('lo');
  const [cycle, setCycle] = useState(false);
  useInterval(() => setO2((v) => (v === 'hi' ? 'lo' : 'hi')), cycle ? 3200 : null);

  const sticky = hb === 'S' && o2 === 'lo';
  const drift = visible && !reduce && !sticky;
  const free = useMemo(() => freePositions(100), []);
  const fiber = useMemo(() => fiberPositions(), []);

  const W = narrow ? 360 : 760;
  const H = narrow ? 520 : 290;
  const lens = narrow ? { x: 180, y: 140, r: 112 } : { x: 170, y: 148, r: 116 };
  const cell = narrow ? { x: 180, y: 400, r: 76 } : { x: 560, y: 146, r: 86 };

  const storyKey: keyof typeof STORIES = hb === 'A' ? 'normal' : o2 === 'hi' ? 'oxy' : 'deoxy';

  return (
    <Figure
      title="Srpkovitá anémie: od molekuly ke krvince"
      actions={
        <Button reserve={['Zastavit', 'Střídej plíce a tkáně']} size="sm" icon={cycle ? 'pause' : 'play'} pressed={cycle} onClick={() => setCycle((c) => !c)}>
          {cycle ? 'Zastavit' : 'Střídej plíce a tkáně'}
        </Button>
      }
      controls={
        <>
          <Segmented<Hb>
            label="Hemoglobin"
            value={hb}
            onChange={setHb}
            options={[
              { value: 'A', label: 'HbA (normální)' },
              { value: 'S', label: 'HbS (Glu6Val)' },
            ]}
          />
          <Segmented<O2>
            label="Kyslíku kolem"
            value={o2}
            onChange={(v) => {
              setCycle(false);
              setO2(v);
            }}
            options={[
              { value: 'hi', label: 'dost (plíce)' },
              { value: 'lo', label: 'málo (tkáně)' },
            ]}
          />
        </>
      }
      legend={
        <Legend
          items={[
            { label: 'α-globin', color: 'var(--surface-3)', shape: 'circle' },
            { label: 'β-globin', color: 'var(--accent-soft)', shape: 'circle' },
            { label: 'pozice 6: kyselina glutamová (HbA)', color: 'var(--aa-acidic)', shape: 'circle' },
            { label: 'pozice 6: valin (HbS)', color: 'var(--aa-nonpolar)', shape: 'circle' },
            { label: 'navázaný O₂', color: 'var(--accent)', shape: 'circle' },
          ]}
        />
      }
      caption="HbS tu znamená krvinku člověka se dvěma kopiemi HbS. Molekuly i krvinka jsou schematické a nejsou ve stejném měřítku – skutečná vlákna HbS jsou svazky 14 vláken."
    >
      <div className="bl-stack" ref={wrapRef}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={s.clipSvg} role="img" aria-label={STORIES[storyKey]}>
          <defs>
            <clipPath id="sickle-lens">
              <circle cx={lens.x} cy={lens.y} r={lens.r} />
            </clipPath>
          </defs>
          <circle cx={lens.x} cy={lens.y} r={lens.r} className={s.lens} />
          <g clipPath="url(#sickle-lens)">
            <motion.g initial={false} animate={{ opacity: sticky ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.6, delay: sticky && !reduce ? 0.6 : 0 }}>
              {[-30, 0, 30].map((ly) => {
                const ang = (-24 * Math.PI) / 180;
                const x1 = lens.x - 120 * Math.cos(ang) - ly * Math.sin(ang);
                const y1 = lens.y - 120 * Math.sin(ang) + ly * Math.cos(ang);
                const x2 = lens.x + 120 * Math.cos(ang) - ly * Math.sin(ang);
                const y2 = lens.y + 120 * Math.sin(ang) + ly * Math.cos(ang);
                return <line key={ly} x1={x1} y1={y1} x2={x2} y2={y2} className={s.fiber} />;
              })}
            </motion.g>
            {free.map((f, i) => {
              const [x, y, rot] = sticky ? fiber[i] : f;
              return (
                <motion.g
                  key={i}
                  initial={false}
                  animate={{ x: lens.x + x, y: lens.y + y, rotate: rot }}
                  transition={reduce ? { duration: 0 } : { duration: 1.1, ease: 'easeInOut', delay: sticky ? (i % 6) * 0.05 : 0 }}
                >
                  <motion.g
                    animate={drift ? { x: [0, 3, -2, 0], y: [0, -2, 3, 0] } : { x: 0, y: 0 }}
                    transition={drift ? { duration: 2.6 + (i % 5) * 0.3, repeat: Infinity, ease: 'easeInOut' } : { duration: visible ? 0.3 : 0 }}
                  >
                    <HbGlyph sticky={hb === 'S'} oxy={o2 === 'hi'} />
                  </motion.g>
                </motion.g>
              );
            })}
          </g>
          <circle cx={lens.x} cy={lens.y} r={lens.r} className={s.lensRim} />
          <text x={lens.x} y={lens.y - lens.r - 10} textAnchor="middle" className={s.svgLabel}>
            uvnitř krvinky: molekuly hemoglobinu
          </text>

          {!narrow && <path d={`M ${lens.x + lens.r + 18} ${lens.y} L ${cell.x - cell.r * 1.35 - 12} ${cell.y}`} className={s.zoomLine} />}

          <CellMorph sickle={sticky} cx={cell.x} cy={cell.y} r={cell.r} />
          <text x={cell.x} y={cell.y + cell.r + (narrow ? 34 : 40)} textAnchor="middle" className={s.svgLabel}>
            {sticky ? 'srpkovitá krvinka: tuhá' : 'krvinka: pružný disk'}
          </text>
        </svg>
        {/* všechny texty na sobě: místo má výšku nejdelšího, takže přepínače pod obrázkem neuskakují */}
        <div className={s.storyBox}>
          {Object.entries(STORIES).map(([k, t]) => (
            <p key={k} className={s.storyLine} data-ghost aria-hidden="true">
              {t}
            </p>
          ))}
          <p className={s.storyLine} aria-live="polite">
            {STORIES[storyKey]}
          </p>
        </div>
        <div className={s.vesselBox}>
          <span className={s.vesselTitle}>V tenké cévě</span>
          <Vessel jam={sticky} W={narrow ? 360 : 760} />
        </div>
      </div>
    </Figure>
  );
}
