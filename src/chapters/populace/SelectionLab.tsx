import { useMemo, useState } from 'react';
import { Button, Figure, Segmented, Slider, Switch } from '@/components';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import { useElementSize } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { selectionCurve, simulateDrift } from './model';
import s from './populace.module.css';

const GENERATIONS = 600;
/** přibližná délka lidské generace v letech (jen pro přepočet na roky) */
const YEARS_PER_GENERATION = 25;
const P0 = 0.01;
const DRIFT_RUNS = 5;
const DRIFT_N = 1000;

type Dominance = 'dom' | 'add' | 'rec';
const H: Record<Dominance, number> = { dom: 1, add: 0.5, rec: 0 };

/** Jak rychle se šíří výhodná alela – podle velikosti výhody a toho, jestli stačí jedna kopie. */
export function SelectionLab() {
  const [sPct, setSPct] = useState(3);
  const [dom, setDom] = useState<Dominance>('dom');
  const [chance, setChance] = useState(false);
  const [seed, setSeed] = useState(7);
  const [ref, box] = useElementSize<HTMLDivElement>();
  const sel = sPct / 100;
  const h = H[dom];

  const curve = useMemo(() => selectionCurve(P0, sel, h, GENERATIONS), [sel, h]);
  const runs = useMemo(() => {
    if (!chance) return [];
    const rng = createRng(seed);
    return Array.from({ length: DRIFT_RUNS }, () => simulateDrift(rng, { n: DRIFT_N, p0: P0, generations: GENERATIONS, s: sel, h }));
  }, [chance, seed, sel, h]);
  const lostRuns = runs.filter((r) => r[GENERATIONS] === 0).length;

  const half = curve.findIndex((p) => p >= 0.5);
  const end = curve[GENERATIONS];
  // lidé, kteří mají aspoň jednu kopii alely (při náhodném párování)
  const carriersEnd = 1 - (1 - end) ** 2;

  const W = Math.max(300, box.width || 640);
  const Hpx = W < 480 ? 240 : 280;
  const M = { l: 40, r: 12, t: 14, b: 30 };
  const x = (g: number) => M.l + (g / GENERATIONS) * (W - M.l - M.r);
  const y = (p: number) => M.t + (1 - p) * (Hpx - M.t - M.b);
  const path = (r: readonly number[]) => r.map((p, g) => `${g ? 'L' : 'M'}${x(g).toFixed(1)} ${y(p).toFixed(1)}`).join('');

  return (
    <Figure
      title="Přirozený výběr: jak se šíří výhodná alela"
      controlsPosition="top"
      controls={
        <>
          <Slider
            id="sel-s"
            label="Výhoda alely na generaci"
            min={0}
            max={10}
            step={0.5}
            value={sPct}
            onChange={setSPct}
            format={(v) => `${formatNumber(v, v % 1 ? 1 : 0)} %`}
            hint="o kolik víc dětí v průměru mají nositelé"
          />
          <Segmented
            label="Výhodu dá"
            value={dom}
            onChange={(v) => setDom(v as Dominance)}
            options={[
              { value: 'dom', label: 'už jedna kopie' },
              { value: 'add', label: 'každá kopie trochu' },
              { value: 'rec', label: 'jen dvě kopie' },
            ]}
          />
          {/* až za přepínačem: v liště nadpisu by se lišta na telefonu zalomila a přepínač uskočil;
              řádek má výšku tlačítka i bez něj, takže přepínač neposkočí ani na počítači */}
          <div className={s.chanceRow}>
            <Switch id="sel-chance" label={`Přidat náhodu (${DRIFT_RUNS} populací po ${formatInt(DRIFT_N)} lidech)`} checked={chance} onChange={setChance} />
            {chance && (
              <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
                Jiná náhoda
              </Button>
            )}
          </div>
        </>
      }
      caption={`Alela začíná u 1 % lidí. Plná čára je průměrný vývoj v obrovské populaci, kde náhoda nehraje roli. Roky jsou přepočtené zhruba po ${YEARS_PER_GENERATION} letech na generaci.`}
    >
      <div ref={ref} className={s.chart}>
        <svg viewBox={`0 0 ${W} ${Hpx}`} width="100%" height={Hpx} role="img" aria-label={`Četnost výhodné alely během ${GENERATIONS} generací`}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className={t === 0.5 ? s.gridMid : s.grid} />
              <text x={M.l - 6} y={y(t) + 4} textAnchor="end" className={s.tick}>
                {formatPercent(t)}
              </text>
            </g>
          ))}
          {[0, 200, 400, 600].map((g) => (
            <text key={g} x={x(g)} y={Hpx - 10} textAnchor={g === 0 ? 'start' : g === GENERATIONS ? 'end' : 'middle'} className={s.tick}>
              {g === 0 ? '0' : `${formatInt((g * YEARS_PER_GENERATION) / 1000)} tis. let`}
            </text>
          ))}
          {runs.map((r, i) => (
            <path key={`${seed}-${i}`} d={path(r)} className={s.line} />
          ))}
          <path d={path(curve)} className={s.curve} />
        </svg>
      </div>
      <p className={s.readout} aria-live="polite">
        {sel === 0
          ? 'Bez výhody se alela v obrovské populaci nešíří – zůstává u 1 % lidí. Měnit ji může jen náhoda.'
          : half >= 0
            ? `Na polovinu všech alel se rozšíří za ${formatInt(half)} generací, tedy asi za ${formatInt(Math.round((half * YEARS_PER_GENERATION) / 100) * 100)} let.`
            : `Ani za ${formatInt(GENERATIONS)} generací (asi ${formatInt((GENERATIONS * YEARS_PER_GENERATION) / 1000)} tisíc let) se nerozšíří na polovinu – má ji ${formatPercent(end, 1)} alel.`}{' '}
        {sel > 0 && `Na konci ji má aspoň v jedné kopii ${formatPercent(carriersEnd)} lidí.`}
        {chance &&
          (lostRuns > 0
            ? ` Náhoda: ${lostRuns} z ${DRIFT_RUNS} populací alelu ztratilo, i když byla výhodná.`
            : ` Náhoda: tentokrát ji neztratila žádná z ${DRIFT_RUNS} populací – na začátku má alelu 20 lidí, a to ji obvykle udrží.`)}
        {chance && ' Úplně nová mutace v jediné kopii se ale náhodou ztratí většinou, i když je výhodná.'}
      </p>
    </Figure>
  );
}
