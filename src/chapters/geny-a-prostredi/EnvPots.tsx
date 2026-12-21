import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Button, Figure, Legend, Slider, Switch } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatNumber, formatPercent } from '@/lib/format';
import { randomSeed } from '@/lib/random';
import { POT, makePotLayout, potsModel, type PotState } from './envModel';
import s from './env.module.css';

/** nejvyšší zobrazená výška (cm) */
const MAX_CM = 74;

function patchWord(v: number): string {
  if (v === 0) return 'všude stejná';
  if (v <= 25) return 'skoro stejná';
  if (v <= 50) return 'trochu flekatá';
  if (v <= 75) return 'flekatá';
  return 'hodně flekatá';
}

function insight(h2: number, gap: number, patch: number): string {
  const h = formatPercent(h2);
  const g = `${formatNumber(gap, 0)} cm`;
  if (gap < 0.5) {
    return h2 >= 0.5
      ? `Půda je v obou květináčích stejně dobrá, takže se průměry neliší. Rozdíly mezi rostlinami uvnitř květináčů dělají hlavně geny – dědivost je ${h}.`
      : `Půda je v obou květináčích stejně dobrá, takže se průměry neliší. Uvnitř květináčů ale rozhoduje hlavně místo, kde rostlina roste – dědivost je jen ${h}.`;
  }
  if (patch === 0) {
    return `Půda je v každém květináči všude stejná, takže všechny rozdíly mezi rostlinami uvnitř květináče dělají geny – dědivost je 100 %. Přesto jsou rostliny v B v průměru o ${g} menší. Ten rozdíl je celý z půdy.`;
  }
  if (h2 >= 0.7) {
    return `Dědivost je v obou květináčích vysoká (${h}), a přesto rozdíl ${g} mezi květináči s geny vůbec nesouvisí – semínka jsou ze stejného pytle.`;
  }
  const why = h2 >= 0.4 ? 'zčásti kvůli genům a zčásti podle místa, kde zrovna rostou' : 'hlavně podle místa, kde zrovna rostou';
  return `Ve flekaté půdě se rostliny liší ${why}, a dědivost klesla na ${h}. Geny semínek se přitom vůbec nezměnily – a rozdíl ${g} mezi květináči je pořád celý z půdy.`;
}

interface PotGeom {
  x0: number;
  w: number;
}

function Pot({
  pot,
  geom,
  soilTop,
  k,
  quality,
  showGenes,
  label,
  sub,
  reduced,
  small,
}: {
  pot: PotState;
  geom: PotGeom;
  soilTop: number;
  k: number;
  quality: number;
  showGenes: boolean;
  label: string;
  sub: string;
  reduced: boolean;
  small: boolean;
}) {
  const { x0, w } = geom;
  const n = pot.plants.length;
  const inset = 5;
  const cell = (w - 2 * inset) / n;
  const soilH = 11;
  const potH = small ? 26 : 32;
  const bottom = soilTop + soilH + potH;
  const t = reduced ? { duration: 0 } : { duration: 0.5, ease: [0.3, 0.1, 0.3, 1] as const };
  const leaf = Math.min(7.5, cell * 0.34);
  const meanY = soilTop - pot.mean * k;
  return (
    <g>
      {/* květináč */}
      <path d={`M ${x0} ${soilTop} L ${x0 + w} ${soilTop} L ${x0 + w * 0.92} ${bottom} L ${x0 + w * 0.08} ${bottom} Z`} className={s.potBody} />
      {/* půda: každé místo jinak úrodné */}
      {pot.plants.map((pl, i) => {
        const local = Math.max(-0.42, Math.min(0.42, pl.e / (2.2 * POT.sdEMax)));
        const pct = Math.round(100 * Math.max(0.08, Math.min(0.96, 0.2 + 0.52 * quality + 0.62 * local)));
        return (
          <rect
            key={i}
            x={x0 + inset + i * cell}
            y={soilTop}
            width={cell + 0.4}
            height={soilH}
            style={{ fill: `color-mix(in srgb, var(--env-soil) ${pct}%, var(--surface-2))` }}
          />
        );
      })}
      <rect x={x0 - 3} y={soilTop - 1} width={w + 6} height={4} rx={2} className={s.potRim} />

      {/* rostliny */}
      {pot.plants.map((pl, i) => {
        const x = x0 + inset + (i + 0.5) * cell;
        const h = Math.max(1, pl.height) * k;
        const gy = soilTop - pl.potential * k;
        return (
          <g key={i}>
            <motion.line x1={x} x2={x} y1={soilTop} initial={false} animate={{ y2: soilTop - h }} transition={t} className={s.stem} strokeWidth={small ? 1.8 : 2.2} />
            {[0.3, 0.56].map((f, j) => {
              const side = j === 0 ? -1 : 1;
              const lx = x + side * leaf * 0.85;
              return (
                <motion.g key={j} initial={false} animate={{ y: soilTop - h * f }} transition={t}>
                  <ellipse cx={lx} cy={0} rx={leaf} ry={leaf * 0.4} transform={`rotate(${side * -30} ${lx} 0)`} className={s.leaf} />
                </motion.g>
              );
            })}
            <motion.g initial={false} animate={{ y: soilTop - h }} transition={t}>
              <ellipse cx={x} cy={-leaf * 0.55} rx={leaf * 0.42} ry={leaf * 0.75} className={s.head} />
            </motion.g>
            {showGenes && (
              <motion.line
                x1={x - Math.min(8, cell * 0.36)}
                x2={x + Math.min(8, cell * 0.36)}
                initial={false}
                animate={{ y1: gy, y2: gy }}
                transition={t}
                className={s.potential}
              />
            )}
          </g>
        );
      })}

      {/* průměr (čárkovaně; číslo je v popisku pod květináčem – v grafu by zakrylo první rostliny) */}
      <motion.line x1={x0} x2={x0 + w} initial={false} animate={{ y1: meanY, y2: meanY }} transition={t} className={s.meanLine} />

      {/* popisek */}
      <text x={x0 + w / 2} y={bottom + 18} fontSize={small ? 12 : 13} textAnchor="middle" className={s.potLabel}>
        {label}
      </text>
      <text x={x0 + w / 2} y={bottom + 33} fontSize={small ? 10.5 : 11.5} textAnchor="middle" className={s.potSub}>
        {sub}
        {!small && (
          <>
            {' · '}
            <tspan className={s.meanText}>průměr {formatNumber(pot.mean, 0)} cm</tspan>
          </>
        )}
      </text>
      {small && (
        <text x={x0 + w / 2} y={bottom + 48} fontSize={10.5} textAnchor="middle" className={s.meanText}>
          průměr {formatNumber(pot.mean, 0)} cm
        </text>
      )}
    </g>
  );
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Pruh „z genů | z prostředí“; `env` jde zadat zvlášť, aby nulový rozdíl zůstal prázdný. */
function SplitBar({ genes, env = 1 - genes, label }: { genes: number; env?: number; label: string }) {
  return (
    <div className={s.split} role="img" aria-label={label}>
      <span className={s.splitGenes} style={{ width: `${clamp01(genes) * 100}%` }} />
      <span className={s.splitEnv} style={{ width: `${clamp01(env) * 100}%` }} />
    </div>
  );
}

export function EnvPots() {
  const reduced = useReducedMotionPref();
  const [patch, setPatch] = useState(20);
  const [soilB, setSoilB] = useState(40);
  const [showGenes, setShowGenes] = useState(true);
  const [seed, setSeed] = useState(1970);
  const [ref, size] = useElementSize<HTMLDivElement>();

  const W = Math.max(300, Math.round(size.width || 720));
  const small = W < 460;
  const n = small ? 7 : W < 700 ? 9 : 12;
  const layout = useMemo(() => makePotLayout(n, seed), [n, seed]);
  const r = useMemo(() => potsModel(layout, patch / 100, soilB / 100), [layout, patch, soilB]);

  const gapX = small ? 18 : 70;
  const potW = (W - gapX) / 2;
  const plantArea = small ? 150 : 196;
  const k = plantArea / MAX_CM;
  const soilTop = 24 + plantArea;
  const H = soilTop + 11 + (small ? 26 : 32) + 40 + (small ? 15 : 0);
  const geoA = { x0: 0, w: potW };
  const geoB = { x0: potW + gapX, w: potW };
  const meanA = soilTop - r.a.mean * k;
  const meanB = soilTop - r.b.mean * k;
  const bx = potW + gapX / 2;
  // šipka mezi průměry: při malém rozdílu (pár cm) by se hroty překřížily do „×“ → zmenšit, pod 12 px nekreslit
  const gapPx = meanB - meanA;
  const shaft = gapPx >= 12;
  const hs = shaft ? Math.min(5, (gapPx - 4) / 3) : 0;
  const ay1 = shaft ? meanA + 2 : (meanA + meanB) / 2;
  const ay2 = shaft ? meanB - 2 : (meanA + meanB) / 2;
  const arrowD = `M ${bx} ${ay1} L ${bx} ${ay2} M ${bx - 0.8 * hs} ${ay1 + hs} L ${bx} ${ay1} L ${bx + 0.8 * hs} ${ay1 + hs} M ${bx - 0.8 * hs} ${ay2 - hs} L ${bx} ${ay2} L ${bx + 0.8 * hs} ${ay2 - hs}`;
  const t = reduced ? { duration: 0 } : { duration: 0.5, ease: [0.3, 0.1, 0.3, 1] as const };
  const gapCm = formatNumber(Math.max(0, r.gap), 0);
  /** podíly pro zobrazení (bez „−0 %“ z plovoucí čárky) */
  const share = (v: number) => formatPercent(clamp01(v));

  return (
    <Figure
      className={s.potsFigure}
      title="Dědivost: semínka ve dvou květináčích"
      actions={
        <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Zasej znovu
        </Button>
      }
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              ...(showGenes ? [{ label: 'kam by rostlinu dovedly geny při průměrné půdě v jejím květináči', color: 'var(--accent)', shape: 'line' as const }] : []),
              { label: 'průměrná výška v květináči', color: 'var(--ink-2)', shape: 'dashed' },
              { label: 'sytější políčko půdy = úrodnější místo', color: 'var(--env-soil)' },
            ]}
          />
        </div>
      }
      caption={
        <>
          Myšlenkový pokus genetika Richarda Lewontina (1970) jako model: výška = půda květináče + geny + místo v květináči. Oba květináče
          dostaly stejnou směs genů. Dědivost h² = Var(G) / Var(P): kolik z rozptylu výšek připadá na rozdíly v genech.
        </>
      }
    >
      <div className={s.pots}>
        <div ref={ref}>
          <svg
            className={`${s.potsSvg} ${s.svgText}`}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Dva květináče se semínky ze stejného pytle. Průměrná výška v A ${formatNumber(r.a.mean, 0)} cm, v B ${formatNumber(r.b.mean, 0)} cm. Dědivost uvnitř každého květináče ${formatPercent(r.a.h2)}.`}
          >
            <Pot pot={r.a} geom={geoA} soilTop={soilTop} k={k} quality={1} showGenes={showGenes} label="Květináč A" sub="plná výživa" reduced={reduced} small={small} />
            <Pot pot={r.b} geom={geoB} soilTop={soilTop} k={k} quality={soilB / 100} showGenes={showGenes} label="Květináč B" sub={`${soilB} % živin`} reduced={reduced} small={small} />

            {/* rozdíl průměrů mezi květináči */}
            {!small && r.gap >= 1 && (
              <g>
                <motion.path initial={false} animate={{ d: arrowD }} transition={t} className={s.gapArrow} />
                <motion.text x={bx} initial={false} animate={{ y: meanA - 8 }} transition={t} fontSize={12} textAnchor="middle" className={s.gapText}>
                  {gapCm} cm
                </motion.text>
              </g>
            )}
          </svg>
        </div>

        {/* ovládání hned pod květináči, ať je při posouvání vidět, co se děje (i na mobilu) */}
        <div className={s.potsControls}>
          <Slider
            id="pots-patch"
            label="Nerovnoměrnost půdy"
            min={0}
            max={100}
            step={5}
            value={patch}
            onChange={setPatch}
            format={patchWord}
            hint="Jak moc se liší místa v jednom květináči. Platí pro oba."
          />
          <Slider
            id="pots-soil"
            label="Živiny v půdě květináče B"
            min={0}
            max={100}
            step={5}
            value={soilB}
            onChange={setSoilB}
            format={(v) => `${v} %`}
            hint="Květináč A má plnou výživu (100 %)."
          />
          <Switch id="pots-genes" label="Ukázat, kam by rostlinu dovedly geny" checked={showGenes} onChange={setShowGenes} />
        </div>

        <div className={s.readouts}>
          <div className={s.card}>
            <span className={s.cardKicker}>V každém květináči zvlášť</span>
            <span className={s.cardValue}>{share(r.a.h2)}</span>
            <span className={s.cardLabel}>dědivost výšky (v A i v B stejně)</span>
            <SplitBar genes={r.a.h2} label={`Rozdíly ve výšce uvnitř květináče: z genů ${share(r.a.h2)}, z místa v půdě ${share(1 - r.a.h2)}`} />
            <span className={s.splitKey}>
              <span>
                <span className={s.keyDot} style={{ background: 'var(--accent)' }} />
                rozdíly z genů {share(r.a.h2)}
              </span>
              <span>
                <span className={`${s.keyDot} ${s.swatchSoil}`} />z místa v půdě {share(1 - r.a.h2)}
              </span>
            </span>
          </div>
          <div className={s.card}>
            <span className={s.cardKicker}>Mezi květináči</span>
            <span className={s.cardValue}>{`${gapCm} cm`}</span>
            <span className={s.cardLabel}>o tolik jsou rostliny v B v průměru menší</span>
            <SplitBar
              genes={0}
              env={r.gap >= 0.5 ? 1 : 0}
              label={r.gap >= 0.5 ? `Rozdíl mezi květináči: z genů 0 cm, z půdy ${gapCm} cm` : 'Mezi květináči není žádný rozdíl.'}
            />
            <span className={s.splitKey}>
              <span>
                <span className={s.keyDot} style={{ background: 'var(--accent)' }} />
                {`z genů ${formatNumber(Math.abs(r.gapGenes), 0)} cm`}
              </span>
              <span>
                <span className={`${s.keyDot} ${s.swatchSoil}`} />
                {`z půdy ${gapCm} cm`}
              </span>
            </span>
          </div>
          <div className={s.card}>
            <span className={s.cardKicker}>Obě skupiny dohromady</span>
            <span className={s.cardValue}>{share(r.h2Pooled)}</span>
            <span className={s.cardLabel}>dědivost, když všechny rostliny změříš jako jednu skupinu</span>
            <SplitBar
              genes={r.h2Pooled}
              label={`Rozdíly ve výšce ve spojené skupině: z genů ${share(r.h2Pooled)}, z půdy a místa ${share(1 - r.h2Pooled)}`}
            />
            <span className={s.splitKey}>
              <span>
                <span className={s.keyDot} style={{ background: 'var(--accent)' }} />
                rozdíly z genů {share(r.h2Pooled)}
              </span>
              <span>
                <span className={`${s.keyDot} ${s.swatchSoil}`} />z půdy a místa {share(1 - r.h2Pooled)}
              </span>
            </span>
          </div>
        </div>

        <p className={s.insight} aria-live="polite">
          {insight(r.a.h2, r.gap, patch)}
        </p>
      </div>
    </Figure>
  );
}
