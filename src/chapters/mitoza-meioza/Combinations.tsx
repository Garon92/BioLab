import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, ChromosomeGlyph, Figure, Legend, Slider, Stat } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, plural } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { solid } from '@/lib/genetics/meiosis';
import { FACTS } from '@/content/facts';
import s from './mitoza.module.css';

const NB = ' ';
/** délky a centromery pro až 5 párů (zmenšeně, jako karyotyp) */
const SHAPES = [
  { len: 46, cen: 0.42 },
  { len: 39, cen: 0.3 },
  { len: 33, cen: 0.38 },
  { len: 27, cen: 0.25 },
  { len: 21, cen: 0.4 },
];
const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');

/** Jedna sada chromozomů (gameta) – bit i = 1 znamená chromozom od táty. */
function MiniSet({ n, mask, x, y, w = 7, gap = 11 }: { n: number; mask: number; x: number; y: number; w?: number; gap?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <ChromosomeGlyph
          key={i}
          chromatids={[solid(mask & (1 << i) ? 'dad' : 'mom')]}
          centromere={SHAPES[i].cen}
          length={SHAPES[i].len}
          width={w}
          x={x + i * gap}
          y={y}
          anchor="top"
        />
      ))}
    </g>
  );
}

export function Combinations() {
  const reduced = useReducedMotionPref();
  const [n, setN] = useState(3);
  const [drawn, setDrawn] = useState<number | null>(null);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const total = 2 ** n;
  const cellW = n * 11 + 22;
  const cellH = 70;
  const width = Math.max(220, size.width || 600);
  const cols = Math.max(1, Math.min(total, Math.floor(width / cellW)));
  const rows = Math.ceil(total / cols);
  const masks = useMemo(() => Array.from({ length: total }, (_, k) => k), [total]);

  const draw = () => {
    const rng = createRng(randomSeed());
    let m = 0;
    for (let i = 0; i < n; i++) if (rng.chance(0.5)) m |= 1 << i;
    setDrawn(m);
  };
  const drawnText =
    drawn === null
      ? 'Klikni na „Vylosuj gametu“: u každého páru si hodíš mincí, který chromozom půjde do gamety.'
      : `Padlo: ${Array.from({ length: n }, (_, i) => `${i + 1}. pár ${drawn & (1 << i) ? 'od táty' : 'od mámy'}`).join(', ')}.`;

  const parentW = n * 22 + 20;

  return (
    <Figure
      title="Kolik různých gamet může vzniknout"
      controlsPosition="top"
      actions={
        <Button size="sm" variant="primary" icon="dice" onClick={draw}>
          Vylosuj gametu
        </Button>
      }
      controls={
        <Slider
          id="mm-pairs"
          label="Počet párů chromozomů"
          min={1}
          max={5}
          value={n}
          onChange={(v) => {
            setN(v);
            setDrawn(null);
          }}
          format={(v) => `${v} ${plural(v, 'pár', 'páry', 'párů')} (2n${NB}=${NB}${2 * v})`}
          hint="Člověk má 23 párů – to by se sem nevešlo."
        />
      }
      legend={
        <Legend
          items={[
            { label: 'chromozom od mámy', color: 'var(--origin-mom)' },
            { label: 'od táty', color: 'var(--origin-dad)' },
          ]}
        />
      }
      caption="Počítáme jen náhodné natočení párů v metafázi I, bez crossing-overu. Ten počet kombinací ještě mnohonásobně zvýší."
    >
      <div className={s.comboLayout}>
        <div className={s.comboCol}>
          <span className={s.comboHead}>
            Mitóza <span>– 1 možný výsledek</span>
          </span>
          <svg className={s.comboSvg} viewBox={`0 0 ${parentW} 86`} style={{ maxWidth: parentW * 1.6 }} role="img" aria-label="Mitóza: obě dceřiné buňky mají stejnou sadu jako mateřská">
            <rect x={2} y={2} width={parentW - 4} height={82} rx={10} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
            {Array.from({ length: n }, (_, i) => (
              <g key={i}>
                <ChromosomeGlyph chromatids={[solid('mom')]} centromere={SHAPES[i].cen} length={SHAPES[i].len} width={7} x={14 + i * 22} y={12} anchor="top" />
                <ChromosomeGlyph chromatids={[solid('dad')]} centromere={SHAPES[i].cen} length={SHAPES[i].len} width={7} x={23 + i * 22} y={12} anchor="top" />
              </g>
            ))}
          </svg>
          <Stat value="1" label="výsledek" hint="obě nové buňky mají obě sady – přesná kopie" />
        </div>
        <div className={s.comboCol}>
          <span className={s.comboHead}>
            Meióza <span>
              – {formatInt(total)} {plural(total, 'možná gameta', 'možné gamety', 'možných gamet')}
            </span>
          </span>
          <div ref={ref}>
            <svg className={s.comboSvg} viewBox={`0 0 ${cols * cellW} ${rows * cellH}`} style={{ maxWidth: cols * cellW * 1.25 }} role="img" aria-label={`Všech ${total} kombinací chromozomů v gametě`}>
              {masks.map((m) => {
                const col = m % cols;
                const row = Math.floor(m / cols);
                const isDrawn = drawn === m;
                return (
                  <g key={`${n}-${m}`} transform={`translate(${col * cellW} ${row * cellH})`}>
                    <motion.g
                      initial={false}
                      animate={{ opacity: drawn === null || isDrawn ? 1 : 0.28 }}
                      transition={{ duration: reduced ? 0 : 0.3 }}
                    >
                      <rect
                        x={3}
                        y={3}
                        width={cellW - 6}
                        height={cellH - 6}
                        rx={8}
                        strokeWidth={isDrawn ? 2 : 1}
                        style={{ fill: 'var(--surface)', stroke: isDrawn ? 'var(--accent)' : 'var(--line)' }}
                      />
                      <MiniSet n={n} mask={m} x={14} y={12} />
                    </motion.g>
                  </g>
                );
              })}
            </svg>
          </div>
          <span className={s.drawn} aria-live="polite">
            {drawnText}
          </span>
          <div className="bl-grid">
            {/* za rovnítkem se smí zalomit: velké číslo se při větším písmu nevejde na řádek */}
            <Stat value={`2${sup(n)}${NB}= ${formatInt(total)}`} label="kombinací v jedné gametě" hint={`${n} ${plural(n, 'pár', 'páry', 'párů')}, každý se natočí 2 způsoby`} />
            <Stat value={`2²³${NB}= ${formatInt(FACTS.assortmentCombinations.value)}`} label="u člověka" hint="23 párů – a to ještě bez crossing-overu" />
          </div>
        </div>
      </div>
    </Figure>
  );
}
