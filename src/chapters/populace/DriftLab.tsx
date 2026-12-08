import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented, Slider, Stat } from '@/components';
import { formatInt, formatPercent } from '@/lib/format';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { simulateDrift } from './model';
import s from './populace.module.css';

const GENERATIONS = 100;
const LINES = 10;
const SIZES = [10, 50, 250, 1000] as const;
type Size = (typeof SIZES)[number];

/** Deset populací stejné velikosti a s toutéž výchozí četností – liší se jen náhodou. */
export function DriftLab() {
  const [size, setSize] = useState<Size>(50);
  const [p0, setP0] = useState(50);
  const [seed, setSeed] = useState(2024);
  const reduce = useReducedMotionPref();
  const [ref, box] = useElementSize<HTMLDivElement>();

  const runs = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: LINES }, () => simulateDrift(rng, { n: size, p0: p0 / 100, generations: GENERATIONS }));
  }, [seed, size, p0]);

  const fixed = runs.filter((r) => r[GENERATIONS] === 1).length;
  const lost = runs.filter((r) => r[GENERATIONS] === 0).length;
  const both = LINES - fixed - lost;

  const W = Math.max(300, box.width || 640);
  const H = W < 480 ? 240 : 280;
  const M = { l: 40, r: 12, t: 14, b: 30 };
  const x = (g: number) => M.l + (g / GENERATIONS) * (W - M.l - M.r);
  const y = (p: number) => M.t + (1 - p) * (H - M.t - M.b);
  const path = (r: readonly number[]) => r.map((p, g) => `${g ? 'L' : 'M'}${x(g).toFixed(1)} ${y(p).toFixed(1)}`).join('');

  return (
    <Figure
      title="Genetický drift: náhoda v malé populaci"
      controlsPosition="top"
      actions={
        <Button size="sm" variant="primary" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Nových {LINES} populací
        </Button>
      }
      controls={
        <>
          <Segmented
            label="Lidí v populaci"
            value={String(size)}
            onChange={(v) => setSize(Number(v) as Size)}
            options={SIZES.map((n) => ({ value: String(n), label: formatInt(n) }))}
          />
          <Slider id="drift-p0" label="Výchozí četnost alely" min={5} max={95} step={5} value={p0} onChange={setP0} format={(v) => `${v} %`} />
        </>
      }
      caption={`Každá čára je jedna populace (Wright–Fisherův model): další generace vznikne náhodným výběrem ${formatInt(2 * size)} alel z té předchozí. Žádná alela nemá výhodu – mění se jen náhodou.`}
    >
      <div ref={ref} className={s.chart}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`Četnost alely v ${LINES} populacích po ${GENERATIONS} generacích: zafixovaná ${fixed}, ztracená ${lost}, obě alely ${both}`}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className={t === 0.5 ? s.gridMid : s.grid} />
              <text x={M.l - 6} y={y(t) + 4} textAnchor="end" className={s.tick}>
                {formatPercent(t)}
              </text>
            </g>
          ))}
          <line x1={M.l} x2={W - M.r} y1={y(p0 / 100)} y2={y(p0 / 100)} className={s.start} />
          {[0, 25, 50, 75, 100].map((g) => (
            <text key={g} x={x(g)} y={H - 10} textAnchor="middle" className={s.tick}>
              {g}
            </text>
          ))}
          {runs.map((r, i) => (
            <motion.path
              key={`${seed}-${size}-${p0}-${i}`}
              d={path(r)}
              className={s.line}
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduce ? 0 : 2.4, ease: 'linear', delay: reduce ? 0 : i * 0.04 }}
            />
          ))}
        </svg>
        <p className={s.axisNote}>generace →</p>
      </div>
      <div className={s.stats}>
        <Stat value={fixed} label="alela se zafixovala" hint="mají ji všichni (100 %)" />
        <Stat value={lost} label="alela zmizela" hint="nemá ji nikdo (0 %)" />
        <Stat value={both} label="pořád obě alely" hint={`po ${GENERATIONS} generacích`} />
      </div>
    </Figure>
  );
}
