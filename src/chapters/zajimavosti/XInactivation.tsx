import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented, Slider, StepPlayer, Switch } from '@/components';
import { formatPercent, plural } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { useCssVars, useElementSize, useRafLoop, useReducedMotionPref, useStepper, useTheme } from '@/lib/hooks';
import { CAT_BOX, CAT_PATH, growMosaic } from './xinact';
import s from './zajimavosti.module.css';

type Subject = 'human' | 'cat';
type CatSex = 'XX' | 'XY' | 'XXY';

const STEPS = [
  {
    title: 'Raný zárodek: oba X jsou aktivní',
    text: 'V prvních dnech po oplození jsou u dívky aktivní oba chromozomy X – jeden od matky, druhý od otce.',
  },
  {
    title: 'Každá buňka náhodně umlčí jeden X',
    text: 'Zhruba v době uhnízdění si každá buňka nezávisle na ostatních „hodí mincí“: jeden X se sbalí do Barrova tělíska a umlkne.',
  },
  {
    title: 'Umlčení se dědí při každém dělení',
    text: 'Při každém dělení zdědí obě dceřiné buňky umlčený tentýž X. Z každé buňky zárodku tak vyroste jedna skvrna – klon.',
  },
  {
    title: 'Tělo je mozaika',
    text: 'Hotová tkáň je mozaika skvrn. Čím méně buněk měl zárodek v okamžiku umlčení, tím víc může poměr náhodou ujet na jednu stranu.',
  },
];

/** Kocour XY má jediný X – stejné kroky, ale bez umlčování a bez mozaiky. */
const STEPS_XY = [
  {
    title: 'Raný zárodek: jen jeden X',
    text: 'Kocour XY dostal jediný chromozom X, a to od matky. Druhý pohlavní chromozom je Y.',
  },
  {
    title: 'Není co umlčet',
    text: 'Buňky samic teď umlčují jeden ze dvou X. Kocour má X jen jeden a ten zůstane aktivní ve všech buňkách.',
  },
  {
    title: 'Všechny buňky stejné',
    text: 'Při každém dělení dostanou obě dceřiné buňky tentýž aktivní X. Skvrny jiné barvy proto nevzniknou.',
  },
  {
    title: 'Srst jedné barvy',
    text: 'Kocour XY je celý oranžový, nebo celý černý – podle alely na X od matky. Želvovinový může být jen se dvěma X, třeba XXY.',
  },
];

const VARS = ['--origin-mom', '--origin-dad', '--origin-mgf', '--origin-mgf-ink', '--surface-3', '--line-strong', '--ink-2', '--surface', '--ink'] as const;

function catMask(cols: number, rows: number): (c: number, r: number) => boolean {
  if (typeof document === 'undefined') return () => true;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const path = new Path2D(CAT_PATH);
  return (c, r) => {
    if (!ctx) return true;
    const x = ((c + 0.5) / cols) * CAT_BOX.w;
    const y = ((r + 0.5) / rows) * CAT_BOX.h;
    return ctx.isPointInPath(path, x, y, 'nonzero');
  };
}

export function XInactivation() {
  const reduced = useReducedMotionPref();
  const [subject, setSubject] = useState<Subject>('human');
  const [catSex, setCatSex] = useState<CatSex>('XX');
  const [exp, setExp] = useState(4);
  const [seed, setSeed] = useState(11);
  const [carrier, setCarrier] = useState(false);
  const stepper = useStepper({ count: STEPS.length, intervalMs: (i) => (i === 2 ? 3400 : 3200), initial: STEPS.length - 1 });
  const step = stepper.index;
  const n = 2 ** exp;
  const isCat = subject === 'cat';
  const single = isCat && catSex === 'XY';
  const cols = isCat ? 54 : 64;
  const rows = isCat ? 57 : 38;
  const mask = useMemo(() => (isCat ? catMask(cols, rows) : undefined), [isCat, cols, rows]);
  const mosaic = useMemo(() => growMosaic({ n, seed, cols, rows, mask }), [n, seed, cols, rows, mask]);
  const maleOrange = useMemo(() => createRng(seed ^ 0x5bd1e995).chance(0.5), [seed]);
  const css = useCssVars(VARS);
  // „černá“ srst: v tmavém motivu by skoro černá barva splynula s pozadím, proto tmavě šedá
  const blackVar = useTheme() === 'dark' ? '--line-strong' : '--origin-mgf-ink';
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // kreslení tkáně
  const total = mosaic.order.length;
  const cssW = Math.max(200, Math.min(isCat ? 420 : 560, box.width || 420));
  const cell = cssW / cols;
  const cssH = cell * rows;
  const colorOf = (activeX: number): string => {
    if (!isCat) return activeX === 0 ? css['--origin-mom'] : css['--origin-dad'];
    if (single) return maleOrange ? css['--origin-mgf'] : css[blackVar];
    return activeX === 0 ? css['--origin-mgf'] : css[blackVar];
  };
  const revealRef = useRef(step >= 2 ? total : 0);
  const drawRef = useRef<(k: number) => void>(() => undefined);
  drawRef.current = (reveal: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(cssW * dpr);
    const H = Math.round(cssH * dpr);
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    const sx = cssW / CAT_BOX.w;
    const sy = cssH / CAT_BOX.h;
    const cat = new Path2D(CAT_PATH);
    ctx.fillStyle = css['--surface-3'];
    ctx.save();
    if (isCat) {
      ctx.scale(sx, sy);
      ctx.fill(cat);
      ctx.clip(cat);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else {
      ctx.beginPath();
      ctx.roundRect(0, 0, cssW, cssH, 10);
      ctx.fill();
      ctx.clip();
    }
    const gap = cell > 6 ? 0.7 : 0.4;
    for (let k = 0; k < Math.min(reveal, total); k++) {
      const idx = mosaic.order[k];
      const clone = mosaic.owner[idx];
      const c = idx % cols;
      const r = (idx - c) / cols;
      ctx.fillStyle = colorOf(mosaic.activeX[clone]);
      ctx.fillRect(c * cell, r * cell, cell - gap, cell - gap);
      // každý klon trochu jiným odstínem, ať jsou vidět hranice klonů stejné barvy
      const shade = ((clone * 2654435761) >>> 0) % 5;
      if (shade) {
        ctx.globalAlpha = shade * 0.035;
        ctx.fillStyle = css['--ink'];
        ctx.fillRect(c * cell, r * cell, cell - gap, cell - gap);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    if (isCat) {
      // obrys, oči a nos kočky
      ctx.save();
      ctx.scale(sx, sy);
      ctx.lineWidth = 2 / sx;
      ctx.strokeStyle = css['--ink-2'];
      ctx.stroke(cat);
      ctx.fillStyle = css['--surface'];
      for (const ex of [83, 117]) {
        ctx.beginPath();
        ctx.ellipse(ex, 74, 8, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = css['--ink-2'];
      for (const ex of [83, 117]) {
        ctx.beginPath();
        ctx.ellipse(ex, 74, 2, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(96, 88);
      ctx.lineTo(104, 88);
      ctx.lineTo(100, 93);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  // po každém vykreslení Reactu překresli plátno s aktuálním stavem
  useEffect(() => {
    drawRef.current(revealRef.current);
  });

  // postupné zaplňování tkáně (kreslí se rovnou do plátna, bez překreslování Reactu)
  const grow = useRef<{ t0: number; dur: number } | null>(null);
  const [growing, setGrowing] = useState(false);
  const startGrow = (dur: number) => {
    if (reduced) {
      revealRef.current = total;
      drawRef.current(total);
      return;
    }
    grow.current = { t0: performance.now(), dur };
    revealRef.current = 0;
    drawRef.current(0);
    setGrowing(true);
  };
  useEffect(() => {
    if (step < 2) {
      grow.current = null;
      setGrowing(false);
      revealRef.current = 0;
    } else if (step === 2) startGrow(2600);
    else if (!grow.current) revealRef.current = total;
    drawRef.current(revealRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const firstMosaic = useRef(true);
  useEffect(() => {
    if (firstMosaic.current) {
      firstMosaic.current = false;
      return;
    }
    if (step >= 2) startGrow(1100);
    else revealRef.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mosaic, single]);
  useRafLoop(() => {
    const g = grow.current;
    if (!g) return;
    const p = Math.min(1, (performance.now() - g.t0) / g.dur);
    const eased = 1 - Math.pow(1 - p, 2.2);
    revealRef.current = Math.round(eased * total);
    drawRef.current(revealRef.current);
    if (p >= 1) {
      grow.current = null;
      setGrowing(false);
    }
  }, growing);

  // zárodek (SVG)
  const R = 78;
  const rc = Math.min(30, (R * 0.8) / Math.sqrt(n));
  const momCells = Array.from(mosaic.activeX).filter((x) => x === 0).length;
  const share = single ? (maleOrange ? 1 : 0) : mosaic.momShare;
  const xA = isCat ? 'var(--origin-mgf)' : 'var(--origin-mom)';
  const xB = isCat ? `var(${blackVar})` : 'var(--origin-dad)';
  const labelA = isCat ? 'oranžová srst (X s alelou O)' : carrier ? 'aktivní X od matky – nese alelu hemofilie' : 'aktivní X od matky';
  const labelB = isCat ? 'černá srst (X s alelou o)' : carrier ? 'aktivní X od otce – zdravá alela' : 'aktivní X od otce';

  let statText: string;
  if (step < 1) statText = 'Zatím jsou v každé buňce aktivní oba X.';
  else if (single) statText = `Kocour má jen jeden X (od matky) – není co umlčet, a tak je celý ${maleOrange ? 'oranžový' : 'černý'}.`;
  else if (step === 1)
    statText = isCat
      ? `X s alelou pro oranžovou zůstal aktivní v ${momCells} ${plural(momCells, 'buňce', 'buňkách', 'buňkách')} z ${n}, X pro černou v ${n - momCells}.`
      : `${momCells} ${plural(momCells, 'buňka', 'buňky', 'buněk')} z ${n} si ${plural(momCells, 'nechala', 'nechaly', 'nechalo')} aktivní X od matky, ${n - momCells} X od otce.`;
  else if (isCat) statText = `Oranžová srst: ${formatPercent(share)} · černá: ${formatPercent(1 - share)}. Takový vzor má každá želvovinová kočka jiný.`;
  else if (carrier)
    statText =
      1 - share < 0.4
        ? `Funkční faktor VIII tu může vyrábět jen ${formatPercent(1 - share)} buněk – zdravý X náhoda umlčela ve většině z nich. Taková přenašečka může mít mírné příznaky: snáz se jí dělají modřiny a déle krvácí.`
        : `Funkční faktor VIII tu může vyrábět ${formatPercent(1 - share)} buněk (ty s aktivním X od otce), a to obvykle stačí. Mírné příznaky mívají přenašečky, u kterých náhoda umlčí zdravý X ve většině buněk.`;
  else statText = `Aktivní X od matky má ${formatPercent(share)} buněk, od otce ${formatPercent(1 - share)}.`;

  return (
    <Figure
      title="Inaktivace X: z jednoho zárodku mozaika"
      controlsPosition="top"
      actions={
        <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())} disabled={single}>
          Zamíchat
        </Button>
      }
      controls={
        <>
          <Segmented
            label="Tkáň"
            value={subject}
            onChange={(v) => setSubject(v)}
            options={[
              { value: 'human', label: 'Člověk (žena)' },
              { value: 'cat', label: 'Želvovinová kočka' },
            ]}
          />
          {isCat ? (
            <Segmented
              label="Pohlavní chromozomy kočky"
              value={catSex}
              onChange={setCatSex}
              options={[
                { value: 'XX', label: 'kočka XX' },
                { value: 'XY', label: 'kocour XY' },
                { value: 'XXY', label: 'kocour XXY' },
              ]}
            />
          ) : (
            <Switch id="xi-carrier" label="Matčin X nese alelu hemofilie" checked={carrier} onChange={setCarrier} />
          )}
          {/* kocour XY nemá co umlčet – místo posuvníku jen vysvětlení. Obojí leží v jedné buňce, aby řádek
              ovládání měl pořád stejnou výšku a volby v něm po přepnutí neposkočily. */}
          <div className={s.xiCellsBox}>
            <div className="bl-field" data-off={!single || undefined} aria-hidden={!single || undefined}>
              <span className="bl-field__label">Buněk v zárodku při umlčení</span>
              <span className="bl-field__hint">Kocour XY má jen jeden X, v zárodku se nic neumlčuje – na počtu buněk tu nezáleží.</span>
            </div>
            <div data-off={single || undefined} aria-hidden={single || undefined}>
              <Slider
                id="xi-cells"
                label="Buněk v zárodku při umlčení"
                min={2}
                max={6}
                value={exp}
                onChange={setExp}
                format={(v) => `${2 ** v}\u00a0${plural(2 ** v, 'buňka', 'buňky', 'buněk')}`}
                hint="u člověka se odhaduje jen asi 6–16 buněk"
              />
            </div>
          </div>
        </>
      }
    >
      <div className="bl-stack">
        <div className={s.xiGrid}>
          <div className={s.xiPanel}>
            <span className={s.panelLabel}>Zárodek{single ? '' : ` · ${n} ${plural(n, 'buňka', 'buňky', 'buněk')}`}</span>
            <svg viewBox="0 0 200 200" width="100%" style={{ maxWidth: 260 }} role="img" aria-label={`Zárodek, ${n}\u00a0${plural(n, 'buňka', 'buňky', 'buněk')}, krok: ${(single ? STEPS_XY : STEPS)[step].title}`}>
              <circle cx={100} cy={100} r={R + 10} strokeWidth={1.5} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
              {mosaic.embryo.map((p, i) => {
                const cx = 100 + p.x * R * 0.98;
                const cy = 100 + p.y * R * 0.98;
                const act = mosaic.activeX[i];
                const after = step >= 1 && !single;
                const tint = single ? (maleOrange ? xA : xB) : act === 0 ? xA : xB;
                const w = Math.max(2.2, rc * 0.3);
                const h = Math.max(4.5, rc * 0.78);
                // Barvy jsou na obyčejných <g> (fill se dědí): framer-motion by u SVG prvků změnu
                // style.fill po prvním vykreslení nepromítl (krok zpět, „Zamíchat“).
                return (
                  <g key={`${i}-${n}-${subject}-${catSex}`}>
                    <circle cx={cx} cy={cy} r={rc} strokeWidth={1} style={{ fill: 'var(--surface)', stroke: 'var(--line-strong)' }} />
                    <g style={{ fill: tint }}>
                      <motion.circle
                        cx={cx}
                        cy={cy}
                        r={rc}
                        initial={false}
                        animate={{ opacity: after || (single && step >= 1) ? 0.3 : 0 }}
                        transition={{ duration: reduced ? 0 : 0.35, delay: reduced ? 0 : (i % 16) * 0.03 }}
                      />
                    </g>
                    {single ? (
                      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={w / 2} style={{ fill: maleOrange ? xA : xB }} />
                    ) : (
                      [0, 1].map((xi) => {
                        const dx = (xi === 0 ? -1 : 1) * rc * 0.3;
                        const silenced = after && act !== xi;
                        return (
                          <g key={xi} style={{ fill: silenced ? 'var(--ink-3)' : xi === 0 ? xA : xB }}>
                            <motion.rect
                              x={cx + dx - w / 2}
                              width={w}
                              rx={w / 2}
                              initial={false}
                              animate={{ height: silenced ? w * 1.3 : h, y: silenced ? cy - w * 0.65 : cy - h / 2 }}
                              transition={{ duration: reduced ? 0 : 0.35, delay: reduced ? 0 : (i % 16) * 0.03 }}
                            />
                          </g>
                        );
                      })
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
          <div className={s.xiArrow} aria-hidden="true">
            →
          </div>
          <div className={s.xiPanel} ref={boxRef}>
            <span className={s.panelLabel}>{isCat ? 'Srst dospělé kočky' : 'Kousek tkáně dospělé ženy'}</span>
            <div className={s.tissueWrap} style={{ height: cssH }}>
              <canvas ref={canvasRef} style={{ width: cssW, height: cssH }} role="img" aria-label={`Mozaika tkáně. ${statText}`} />
              {step < 2 && <span className={s.tissueNote}>Tkáň zatím nevznikla – zárodek má teprve {n} {plural(n, 'buňku', 'buňky', 'buněk')}.</span>}
            </div>
          </div>
        </div>
        {!single && step >= 1 && (
          <div className={s.splitBar} aria-hidden="true">
            <motion.span initial={false} animate={{ width: `${(step === 1 ? momCells / n : share) * 100}%` }} transition={{ duration: reduced ? 0 : 0.5 }} style={{ background: xA }} />
            <span style={{ background: xB, flex: 1 }} />
          </div>
        )}
        {/* legenda hned pod tkání (na mobilu by jinak byla až pod ovládáním) */}
        <ul className={s.miniLegend} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
          {!single || maleOrange ? (
            <li>
              <span className={s.cellSwatch} style={{ background: xA }} /> {labelA}
            </li>
          ) : null}
          {!single || !maleOrange ? (
            <li>
              <span className={s.cellSwatch} style={{ background: xB }} /> {labelB}
            </li>
          ) : null}
          {!single && (
            <li>
              <span className={s.barr} /> umlčený X (Barrovo tělísko)
            </li>
          )}
        </ul>
        <p className={s.statLine} aria-live="polite">
          {statText}
        </p>
        <StepPlayer stepper={stepper} steps={single ? STEPS_XY : STEPS} />
      </div>
    </Figure>
  );
}
