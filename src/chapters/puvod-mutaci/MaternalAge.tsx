import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, ChromosomeGlyph, Figure, Legend, Slider } from '@/components';
import { DOWN_RISK_BY_MATERNAL_AGE, DOWN_RISK_SOURCE } from '@/content/facts';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, formatOneIn, formatPercent, plural } from '@/lib/format';
import type { Chromatid } from '@/lib/genetics/meiosis';
import { NB } from './text';
import s from './ndj.module.css';

const AGES = DOWN_RISK_BY_MATERNAL_AGE.map((d) => d.age);
const MIN_AGE = AGES[0];
const MAX_AGE = AGES[AGES.length - 1];

/**
 * Schematická „soudržnost“ bivalentu podle věku (1 = plno kohezinu). Ilustrace trendu, ne měřená
 * hodnota – kohezinu ve vajíčkách s věkem ubývá (Tsutsumi a kol. 2014; Chiang a kol. 2010).
 */
export function cohesionAt(age: number): number {
  const t = (Math.min(MAX_AGE, Math.max(MIN_AGE, age)) - MIN_AGE) / (MAX_AGE - MIN_AGE);
  return 1 - 0.64 * Math.pow(t, 1.25);
}

// ── geometrie scény (viewBox 320 × 200, bivalent naležato) ──
const VW = 320;
const VH = 196;
const L = 224;
const X0 = 48;
const CEN = 0.3;
const CX = X0 + CEN * L;
const MID = 112;
const CW = 12;
const CHIASMA = 0.64;
/** horní mez osy grafu (4 %) */
const RISK_MAX = 0.04;

/** kroužky kohezinu: poloha podél chromozomu a práh soudržnosti, pod kterým kroužek zmizí */
const RINGS: readonly { pos: number; th: number; hom: 0 | 1 }[] = [
  { pos: 0.1, th: 0.9, hom: 0 },
  { pos: 0.22, th: 0.55, hom: 0 },
  { pos: 0.4, th: 0.3, hom: 0 },
  { pos: 0.52, th: 0.72, hom: 0 },
  { pos: 0.75, th: 0.8, hom: 0 },
  { pos: 0.88, th: 0.95, hom: 0 },
  { pos: 0.14, th: 0.76, hom: 1 },
  { pos: 0.36, th: 0.4, hom: 1 },
  { pos: 0.47, th: 0.6, hom: 1 },
  { pos: 0.71, th: 0.86, hom: 1 },
  { pos: 0.83, th: 0.97, hom: 1 },
];

/**
 * Chromatidy: vnější celé, vnitřní (k sobě přivrácené) s vyměněným koncem – crossing-over proběhl
 * mezi nimi, proto mezi nimi leží i chiasma. Pozor: ChromosomeGlyph naležato kreslí chromatidu 0
 * dole a chromatidu 1 nahoře. Horní homolog H1 má tedy vyměněný konec na chromatidě 0, dolní H2
 * na chromatidě 1.
 */
const H1: readonly Chromatid[] = [
  [
    { start: 0, end: CHIASMA, origin: 'mom' },
    { start: CHIASMA, end: 1, origin: 'mgf' },
  ],
  [{ start: 0, end: 1, origin: 'mom' }],
];
const H2: readonly Chromatid[] = [
  [{ start: 0, end: 1, origin: 'mgf' }],
  [
    { start: 0, end: CHIASMA, origin: 'mgf' },
    { start: CHIASMA, end: 1, origin: 'mom' },
  ],
];

export function MaternalAge() {
  const reduced = useReducedMotionPref();
  const [age, setAge] = useState(35);
  const row = DOWN_RISK_BY_MATERNAL_AGE.find((d) => d.age === age) ?? DOWN_RISK_BY_MATERNAL_AGE[0];
  const c = cohesionAt(age);

  const [chartRef, chartSize] = useElementSize<HTMLDivElement>();
  const listChart = chartSize.width > 0 && chartSize.width < 390;

  // s ubývajícím kohezinem se sesterské chromatidy rozevírají a pár se od sebe vzdaluje
  const gap = 1.6 + (1 - c) * 7;
  const splay = (1 - c) * 4;
  const sep = 32 + (1 - c) * 34;
  const y1 = MID - sep / 2;
  const y2 = MID + sep / 2;
  const off = CW / 2 + gap / 2;
  const chX = X0 + CHIASMA * L;
  /** o kolik se chromatida v dané poloze odklonila kvůli rozevření */
  const spread = (pos: number) => Math.abs(pos - CEN) * L * Math.sin((splay * Math.PI) / 180);
  const chOff = off + spread(CHIASMA);
  const loose = c < 0.5;
  const t = reduced ? { duration: 0 } : { duration: 0.6, ease: [0.3, 0.1, 0.3, 1] as const };

  const data = DOWN_RISK_BY_MATERNAL_AGE.map((d) => ({
    key: String(d.age),
    label: `${d.age}${NB}let`,
    value: 1 / d.oneIn,
    color: d.age === age ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 32%, var(--surface-3))',
    note: `${formatPercent(1 / d.oneIn, 2)} porodů`,
  }));

  const years = `${age}${NB}${plural(age, 'rok', 'roky', 'let')}`;
  const healthy = row.oneIn - 1;

  return (
    <Figure
      title="Věk matky a trisomie 21"
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: 'chromozom, který žena zdědila po své mámě', color: 'var(--origin-mom)' },
              { label: 'po svém tátovi', color: 'var(--origin-mgf)' },
              { label: 'kroužek kohezinu', color: 'var(--accent)', shape: 'line' },
            ]}
          />
        </div>
      }
      controls={
        <Slider
          id="ma-age"
          label="Věk matky při porodu"
          min={MIN_AGE}
          max={MAX_AGE}
          step={5}
          value={age}
          onChange={setAge}
          format={(v) => `${v}${NB}let`}
          hint="Oocyt čekal v profázi I zhruba stejně dlouho, jako je matce let."
        />
      }
      caption={
        <>
          Graf: riziko, že se dítě narodí s Downovým syndromem, podle věku matky ({DOWN_RISK_SOURCE}). Schéma chromozomů je jen ilustrace –
          kolik kohezinu ubude a kdy, se liší žena od ženy i vajíčko od vajíčka.
        </>
      }
    >
      <div className={s.maGrid}>
        <div className={s.maScene}>
          <svg viewBox={`0 0 ${VW} ${VH}`} className={s.maSvg} role="img" aria-label={`Bivalent ve vajíčku, které čekalo ${years}. ${loose ? 'Kohezinu zbylo málo, pár drží jen volně.' : 'Kohezin drží pár pevně.'}`}>
            <text x={12} y={20} fontSize={12} className={s.maHead}>
              vajíčko čekalo {years}
            </text>

            {/* spojka v místě crossing-overu: drží pár, dokud drží kohezin za ní */}
            <motion.g initial={false} animate={{ opacity: loose ? 0.45 : 1 }} transition={t}>
              <motion.path
                initial={false}
                animate={{ d: `M ${chX - 7} ${y1 + chOff} L ${chX + 7} ${y2 - chOff} M ${chX + 7} ${y1 + chOff} L ${chX - 7} ${y2 - chOff}` }}
                transition={t}
                className={s.chiasma}
              />
            </motion.g>

            {/* dva homologní chromozomy, každý ze dvou sesterských chromatid */}
            {[H1, H2].map((h, i) => (
              <motion.g key={i} initial={false} animate={{ y: i === 0 ? y1 : y2 }} transition={t}>
                <ChromosomeGlyph chromatids={h} centromere={CEN} length={L} width={CW} gap={gap} splay={splay} x={CX} y={0} orientation="horizontal" />
              </motion.g>
            ))}

            {/* kroužky kohezinu */}
            {RINGS.map((r, i) => {
              const on = c > r.th;
              return (
                <motion.ellipse
                  key={i}
                  cx={X0 + r.pos * L}
                  rx={3.4}
                  initial={false}
                  animate={{ cy: r.hom === 0 ? y1 : y2, ry: CW + gap / 2 + 2.6 + spread(r.pos), opacity: on ? 1 : 0, scale: on ? 1 : 0.4 }}
                  transition={t}
                  className={s.ring}
                />
              );
            })}

            {/* popisky */}
            <g className={s.maLabels}>
              <line x1={X0 + 0.4 * L} y1={y1 - CW - 5} x2={X0 + 0.4 * L + 12} y2={36} className={s.leader} />
              <text x={X0 + 0.4 * L + 15} y={38} fontSize={11.5}>
                kohezin
              </text>
              <line x1={chX + 2} y1={MID} x2={chX + 40} y2={VH - 30} className={s.leader} />
              <text x={chX + 43} y={VH - 26} fontSize={11.5}>
                chiasma
              </text>
            </g>

            <motion.text
              x={VW / 2}
              y={VH - 8}
              fontSize={12}
              textAnchor="middle"
              initial={false}
              animate={{ opacity: loose ? 1 : 0 }}
              transition={t}
              className={s.maWarn}
            >
              pár drží volně – snáz se rozejde špatně
            </motion.text>
          </svg>
        </div>

        <div className={s.maSide}>
          <div className={s.maStat}>
            <span className={s.maBig}>{formatOneIn(1 / row.oneIn)}</span>
            <span className={s.maBigLabel}>
              dětí {age}letých matek se narodí s{NB}Downovým syndromem
            </span>
            <span className={s.maHint}>
              Ostatních {formatInt(healthy)} z{NB}{formatInt(row.oneIn)} dětí trisomii 21 nemá.
            </span>
          </div>
          <div ref={chartRef} className={s.maChart}>
            {listChart ? (
              // úzký displej: stejná data jako vodorovné pruhy, ať jsou vidět všechny věky i hodnoty
              <ul className={s.riskList} aria-label="Riziko trisomie 21 při porodu podle věku matky">
                {DOWN_RISK_BY_MATERNAL_AGE.map((d) => (
                  <li key={d.age}>
                    <button type="button" className={s.riskRow} aria-pressed={d.age === age} onClick={() => setAge(d.age)}>
                      <span className={s.riskAge}>
                        {d.age}
                        {NB}let
                      </span>
                      <span className={s.riskTrack} aria-hidden="true">
                        <span className={s.riskBar} style={{ width: `${Math.max(1.5, 100 / d.oneIn / RISK_MAX)}%` }} />
                      </span>
                      <span className={s.riskVal}>{formatOneIn(1 / d.oneIn)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <BarChart
                data={data}
                ariaLabel="Riziko trisomie 21 při porodu podle věku matky"
                format={(v) => formatOneIn(v)}
                axisFormat={(v) => formatPercent(v)}
                max={RISK_MAX}
                height={210}
                yLabel="riziko při porodu"
              />
            )}
          </div>
        </div>
      </div>
    </Figure>
  );
}
