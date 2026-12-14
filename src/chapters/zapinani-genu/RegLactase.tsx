import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Button, Figure, Pill, Segmented, Slider } from '@/components';
import { formatInt, formatPercent, plural } from '@/lib/format';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import {
  CZ_GENOTYPE_SHARE,
  LCT_ADULT_U,
  LCT_AGE_MAX,
  LCT_GENOTYPES,
  LCT_INFANT_U,
  LCT_LOW_U,
  allelesOf,
  copyActivity,
  copyState,
  digestion,
  lactaseActivity,
  lctDecline,
  type CopyState,
  type DigestOutcome,
  type LctAllele,
  type LctGenotype,
  type MilkDose,
} from './regModel';
import { ActivatorGlyph, MethylMark, hexPath, wiggle } from './RegShapes';
import { Sources } from './Sources';
import s from './reg.module.css';

const GENOTYPE_LABEL: Readonly<Record<LctGenotype, string>> = { CC: 'C/C', CT: 'C/T', TT: 'T/T' };

const COPY_STATUS: Readonly<Record<CopyState, string>> = {
  on: 'gen LCT běží',
  fading: 'gen LCT se tlumí',
  off: 'gen LCT utlumený',
};

function ageLabel(v: number): string {
  if (v === 0) return 'novorozenec';
  if (v >= LCT_AGE_MAX) return `${LCT_AGE_MAX} let a víc`;
  return `${v} ${plural(v, 'rok', 'roky', 'let')}`;
}

function copyStory(g: LctGenotype, age: number): string {
  // fáze se řídí stavem kopie s C, ať text souhlasí se štítkem „běží / se tlumí / utlumený“ nad kopiemi
  const phase = copyState('C', age);
  if (phase === 'on') return 'Malé dítě: gen LCT jede na obou kopiích, ať je v zesilovači C, nebo T. Laktázy je dost.';
  if (g === 'TT') return 'Obě kopie mají T. Zesilovač zůstává aktivní a laktáza vysoká celý život.';
  const done = phase === 'off';
  if (g === 'CT')
    return done
      ? 'Kopie s T drží gen zapnutý, kopie s C se ztlumila. Jedna zapnutá kopie stačí – proto se trávení mléka v dospělosti dědí dominantně.'
      : 'Kopie s T drží gen zapnutý, kopie s C se postupně tlumí. Jedna zapnutá kopie ale stačí.';
  const times = lactaseActivity('TT', age) / lactaseActivity('CC', age);
  return done
    ? `Obě kopie mají C a obě se ztlumily. Laktázy je asi ${formatInt(times)}× méně než u T/T a větší dávku mléka už střevo celou nerozštěpí.`
    : 'Obě kopie mají C. Na zesilovači přibývá chemických značek (methylace), aktivátor ztrácí místo a laktázy ubývá.';
}

// ───────────────────────── dvě kopie genu LCT ─────────────────────────

interface CopyLayout {
  W: number;
  H: number;
  rows: readonly [number, number];
  fs: number;
  dna: readonly [number, number];
  mcm6Exons: readonly (readonly [number, number])[];
  mcm6Label: number;
  enh: readonly [number, number];
  oct1X: number;
  methylX: readonly number[];
  breakX: number;
  lctProm: number;
  lctExons: readonly (readonly [number, number])[];
  lctLabel: number;
  mrnaX: readonly number[];
}

const COPY_WIDE: CopyLayout = {
  W: 520,
  H: 204,
  rows: [76, 168],
  fs: 13,
  dna: [8, 512],
  mcm6Exons: [
    [16, 30],
    [42, 54],
    [126, 138],
  ],
  mcm6Label: 40,
  enh: [66, 114],
  oct1X: 101,
  methylX: [72, 80, 88],
  breakX: 172,
  lctProm: 206,
  lctExons: [
    [208, 230],
    [252, 270],
    [292, 310],
    [332, 350],
    [372, 390],
    [412, 432],
    [454, 478],
  ],
  lctLabel: 343,
  mrnaX: [262, 322, 382, 442],
};

const COPY_NARROW: CopyLayout = {
  W: 340,
  H: 214,
  rows: [80, 176],
  fs: 14,
  dna: [6, 334],
  mcm6Exons: [
    [12, 22],
    [30, 40],
    [94, 102],
  ],
  mcm6Label: 27,
  enh: [48, 88],
  oct1X: 78,
  methylX: [53, 60, 67],
  breakX: 120,
  lctProm: 146,
  lctExons: [
    [148, 166],
    [182, 196],
    [212, 226],
    [242, 256],
    [272, 286],
    [302, 322],
  ],
  lctLabel: 236,
  mrnaX: [176, 220, 264, 308],
};

function mrnaCount(a: number): number {
  if (a >= 0.85) return 4;
  if (a <= 0.04) return 0;
  return Math.max(1, Math.round(a * 4));
}

function LctCopies({ genotype, age, narrow, reduced }: { genotype: LctGenotype; age: number; narrow: boolean; reduced: boolean }) {
  const L = narrow ? COPY_NARROW : COPY_WIDE;
  const alleles = allelesOf(genotype);
  const d = lctDecline(age);
  const t = reduced ? { duration: 0 } : { duration: 0.45, ease: [0.3, 0.7, 0.3, 1] as const };
  const label = `Dvě kopie genu LCT, od mámy s variantou ${alleles[0]} a od táty s variantou ${alleles[1]}: ${alleles
    .map((a, i) => `${i === 0 ? 'od mámy' : 'od táty'} ${COPY_STATUS[copyState(a, age)]}`)
    .join(', ')}.`;

  return (
    <svg viewBox={`0 0 ${L.W} ${L.H}`} width="100%" className={s.svg} role="img" aria-label={label}>
      {alleles.map((allele: LctAllele, row) => {
        const y = L.rows[row];
        const a = copyActivity(allele, age);
        const state = copyState(allele, age);
        const marks = allele === 'C' ? Math.round(d * L.methylX.length) : 0;
        const nRna = mrnaCount(a);
        const oct1On = a > 0.3;
        return (
          <g key={row}>
            {/* hlavička řádku */}
            <rect x={4} y={y - 55} width={10} height={10} rx={2} style={{ fill: row === 0 ? 'var(--origin-mom)' : 'var(--origin-dad)' }} />
            <text x={20} y={y - 46} fontSize={L.fs} className={s.copyHead}>
              {row === 0 ? 'od mámy' : 'od táty'}
              <tspan className={s.copyHeadSoft}> · −13910 </tspan>
              <tspan className={s.copyAllele}>{allele}</tspan>
            </text>
            <g className={s.copyStatus} data-state={state}>
              <text x={L.W - 4} y={y - 46} textAnchor="end" fontSize={L.fs}>
                {COPY_STATUS[state]}
              </text>
            </g>

            {/* zapnutý gen „svítí“ */}
            <motion.rect
              x={L.lctProm - 6}
              y={y - 13}
              width={L.lctExons[L.lctExons.length - 1][1] - L.lctProm + 12}
              height={26}
              rx={13}
              className={s.lctGlow}
              initial={false}
              animate={{ opacity: a * 0.9 }}
              transition={t}
            />

            {/* DNA */}
            <line x1={L.dna[0]} x2={L.dna[1]} y1={y} y2={y} className={s.copyDna} />
            {L.mcm6Exons.map(([x0, x1]) => (
              <rect key={x0} x={x0} y={y - 6} width={x1 - x0} height={12} rx={2} className={s.mcm6Exon} />
            ))}
            <rect x={L.enh[0]} y={y - 6} width={L.enh[1] - L.enh[0]} height={12} rx={3} className={s.enhancer} />
            <path
              d={`M ${L.breakX - 6} ${y + 8} L ${L.breakX - 2} ${y - 8} M ${L.breakX + 2} ${y + 8} L ${L.breakX + 6} ${y - 8}`}
              className={s.breakMark}
            />
            {L.lctExons.map(([x0, x1]) => (
              <rect key={x0} x={x0} y={y - 7} width={x1 - x0} height={14} rx={2.5} className={s.exon} />
            ))}
            {/* začátek genu LCT a směr čtení */}
            <path d={`M ${L.lctProm} ${y - 7} V ${y - 17} H ${L.lctProm + 13}`} className={s.tssArrow} />
            <path d={`M ${L.lctProm + 11} ${y - 20.5} L ${L.lctProm + 16} ${y - 17} L ${L.lctProm + 11} ${y - 13.5}`} className={s.tssArrow} />

            {/* písmeno varianty pod zesilovačem */}
            <g transform={`translate(${(L.enh[0] + L.enh[1]) / 2} ${y + 17})`}>
              <rect x={-9} y={-9} width={18} height={18} rx={4} style={{ fill: allele === 'C' ? 'var(--base-c)' : 'var(--base-t)' }} />
              <text y={4.6} textAnchor="middle" fontSize={13} className={s.alleleChip} style={{ fill: allele === 'C' ? 'var(--base-c-ink)' : 'var(--base-t-ink)' }}>
                {allele}
              </text>
            </g>

            {/* methylace: s věkem přibývá na zesilovači kopie s C */}
            {L.methylX.map((mx, i) => (
              <motion.g key={mx} initial={false} animate={{ opacity: i < marks ? 1 : 0, scale: i < marks ? 1 : 0.4 }} transition={t}>
                <g transform={`translate(${mx} ${y - 6})`}>
                  <MethylMark len={9} />
                </g>
              </motion.g>
            ))}

            {/* aktivátor Oct-1 na zesilovači */}
            <motion.g
              initial={false}
              animate={{ opacity: oct1On ? Math.min(1, (a - 0.3) / 0.5 + 0.35) : 0, y: oct1On ? 0 : -12 }}
              transition={t}
            >
              <g transform={`translate(${L.oct1X} ${y - 5})`}>
                <ActivatorGlyph scale={0.7} />
                <text y={-13} textAnchor="middle" fontSize={L.fs - 2} className={s.oct1Label}>
                  Oct-1
                </text>
              </g>
            </motion.g>

            {/* mRNA z genu LCT */}
            {L.mrnaX.map((mx, i) => {
              const on = i < nRna;
              const len = 22;
              return (
                <motion.g key={mx} initial={false} animate={{ opacity: on ? (a < 0.5 && i === 0 ? 0.55 : 1) : 0 }} transition={t}>
                  {reduced ? (
                    <path d={wiggle(mx, y - 10, len, 0.1, -1, 2.4, 10)} className={s.rna} />
                  ) : (
                    <motion.path
                      d={wiggle(mx, y - 10, len, 0.1, -1, 2.4, 10)}
                      className={s.rna}
                      initial={{ y: 4, opacity: 0 }}
                      animate={on ? { y: [4, -6], opacity: [0, 1, 0] } : { y: 0, opacity: 0 }}
                      transition={on ? { duration: 2.2, repeat: Infinity, delay: i * 0.45, ease: 'easeOut' } : { duration: 0.2 }}
                    />
                  )}
                </motion.g>
              );
            })}

            {/* popisky pod DNA */}
            <g className={s.copyLabels} fontSize={L.fs - 1}>
              <text x={L.mcm6Label} y={y + 22} textAnchor="middle">
                MCM6
              </text>
              <text x={L.breakX + (narrow ? 8 : 0)} y={y + 22} textAnchor="middle">
                13 910 bází
              </text>
              <text x={L.lctLabel} y={y + 22} textAnchor="middle">
                {narrow ? 'LCT (laktáza)' : 'gen LCT – laktáza'}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// ───────────────────────── graf aktivity podle věku ─────────────────────────

interface ChartLayout {
  W: number;
  H: number;
  L: number;
  R: number;
  T: number;
  B: number;
  fs: number;
}

// horní okraj nechává místo pro hodnotu nad bodem u čáry 60, ať nenaráží do nadpisu osy
const CHART_WIDE: ChartLayout = { W: 360, H: 248, L: 40, R: 44, T: 38, B: 36, fs: 12 };
const CHART_NARROW: ChartLayout = { W: 320, H: 250, L: 36, R: 42, T: 42, B: 38, fs: 13.5 };
const Y_MAX = 60;

function LctChart({ genotype, age, reduced, narrow }: { genotype: LctGenotype; age: number; reduced: boolean; narrow: boolean }) {
  const CH = narrow ? CHART_NARROW : CHART_WIDE;
  const cx = (a: number) => CH.L + (a / LCT_AGE_MAX) * (CH.W - CH.L - CH.R);
  const cy = (u: number) => CH.H - CH.B - (u / Y_MAX) * (CH.H - CH.T - CH.B);
  const paths = useMemo(() => {
    const out = {} as Record<LctGenotype, string>;
    for (const g of LCT_GENOTYPES) {
      let d = '';
      for (let a = 0; a <= LCT_AGE_MAX + 1e-9; a += 0.25) d += `${a === 0 ? 'M' : 'L'}${cx(a).toFixed(1)} ${cy(lactaseActivity(g, a)).toFixed(1)} `;
      out[g] = d.trim();
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow]);
  const v = lactaseActivity(genotype, age);
  const t = reduced ? { duration: 0 } : { duration: 0.35, ease: [0.3, 0.7, 0.3, 1] as const };
  const valueRight = cx(age) < CH.W - CH.R - 70;
  const ordered = LCT_GENOTYPES.filter((g) => g !== genotype).concat(genotype);
  return (
    <svg
      viewBox={`0 0 ${CH.W} ${CH.H}`}
      width="100%"
      className={s.svg}
      role="img"
      aria-label={`Aktivita laktázy podle věku pro genotypy C/C, C/T a T/T. Vybraný genotyp ${GENOTYPE_LABEL[genotype]} má ve věku ${ageLabel(age)} asi ${formatInt(v)} U/g bílkoviny.`}
    >
      <text x={4} y={13} fontSize={CH.fs} className={s.axisTitle}>
        aktivita laktázy (U/g bílkoviny)
      </text>
      {[0, 20, 40, 60].map((u) => (
        <g key={u}>
          <line x1={CH.L} x2={CH.W - CH.R} y1={cy(u)} y2={cy(u)} className={s.grid} />
          <text x={CH.L - 6} y={cy(u) + 4} textAnchor="end" fontSize={CH.fs - 1} className={s.tick}>
            {u}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((a) => (
        <text key={a} x={cx(a)} y={CH.H - CH.B + 16} textAnchor="middle" fontSize={CH.fs - 1} className={s.tick}>
          {a === LCT_AGE_MAX ? `${a}+` : a}
        </text>
      ))}
      <text x={(CH.L + CH.W - CH.R) / 2} y={CH.H - 4} textAnchor="middle" fontSize={CH.fs - 0.5} className={s.axisTitle}>
        věk (roky)
      </text>

      {/* hranice nízké aktivity */}
      <line x1={CH.L} x2={CH.W - CH.R} y1={cy(LCT_LOW_U)} y2={cy(LCT_LOW_U)} className={s.threshold} />
      <text x={CH.L + 4} y={cy(LCT_LOW_U) - 5} fontSize={CH.fs - 1} className={s.thresholdLabel}>
        nízká laktáza
      </text>

      {/* křivky; vybraná navrch */}
      {ordered.map((g) => (
        <g key={g} className={g === genotype ? s.curveOn : s.curveOff}>
          <path d={paths[g]} />
          <text x={CH.W - CH.R + 6} y={cy(LCT_ADULT_U[g]) + 4} fontSize={CH.fs}>
            {GENOTYPE_LABEL[g]}
          </text>
        </g>
      ))}

      {/* zvolený věk */}
      <motion.g initial={false} animate={{ x: cx(age) }} transition={t}>
        <line x1={0} x2={0} y1={CH.T - 4} y2={CH.H - CH.B} className={s.ageLine} />
      </motion.g>
      <motion.g initial={false} animate={{ x: cx(age), y: cy(v) }} transition={t}>
        <circle r={5.5} className={s.ageDot} />
        <text x={valueRight ? 9 : -9} y={-9} textAnchor={valueRight ? 'start' : 'end'} fontSize={CH.fs + 0.5} className={s.ageValue}>
          {formatInt(v)} U/g
        </text>
      </motion.g>
    </svg>
  );
}

// ───────────────────────── hrnek mléka ─────────────────────────

interface GutLayout {
  W: number;
  H: number;
  fs: number;
  /** tenké střevo */
  si: { x0: number; x1: number; top: number; bot: number };
  villi: readonly number[];
  blood: { x0: number; x1: number; y: number; h: number };
  colon: { x0: number; x1: number; top: number; bot: number };
  bacteria: readonly (readonly [number, number, number])[];
  entryX: number;
  /** kam dopadnou rozštěpené molekuly v krvi a nerozštěpené v tlustém střevě */
  bloodSpot: (k: number) => { x: number; y: number };
  colonSpot: (k: number) => { x: number; y: number };
  bubbles: readonly (readonly [number, number, number])[];
  /** účaří popisku „plyny“ (bubliny jsou pod ním) */
  gasLabelY: number;
}

const GUT_WIDE: GutLayout = {
  W: 760,
  H: 212,
  fs: 13,
  si: { x0: 28, x1: 520, top: 54, bot: 118 },
  villi: [70, 102, 134, 166, 198, 230, 262, 294, 326, 358, 390, 422, 454, 486],
  blood: { x0: 48, x1: 508, y: 150, h: 30 },
  colon: { x0: 532, x1: 740, top: 34, bot: 168 },
  bacteria: [
    [562, 152, 20],
    [606, 156, -15],
    [650, 150, 35],
    [700, 155, -25],
    [586, 138, 70],
    [718, 138, 10],
    [672, 140, -40],
  ],
  entryX: 34,
  bloodSpot: (k) => ({ x: 122 + k * 32, y: 165 }),
  colonSpot: (k) => ({ x: 566 + (k % 4) * 44, y: 72 + Math.floor(k / 4) * 22 }),
  bubbles: [
    [560, 50, 4],
    [584, 44, 6],
    [610, 52, 3.5],
    [634, 42, 5],
    [660, 50, 4],
    [682, 44, 5.5],
    [598, 60, 3],
    [648, 60, 3.5],
  ],
  gasLabelY: 54,
};

const GUT_NARROW: GutLayout = {
  W: 340,
  H: 222,
  fs: 14,
  si: { x0: 8, x1: 226, top: 62, bot: 124 },
  villi: [34, 58, 82, 106, 130, 154, 178, 202],
  blood: { x0: 14, x1: 216, y: 146, h: 64 },
  colon: { x0: 238, x1: 334, top: 40, bot: 196 },
  bacteria: [
    [254, 182, 20],
    [286, 186, -20],
    [318, 178, 40],
    [266, 164, 75],
    [312, 160, -10],
  ],
  entryX: 12,
  bloodSpot: (k) => ({ x: 36 + (k % 6) * 32, y: 175 + Math.floor(k / 6) * 21 }),
  colonSpot: (k) => ({ x: 258 + (k % 3) * 30, y: 84 + Math.floor(k / 3) * 21 }),
  // bubliny mezi popiskem „plyny“ (nahoře) a molekulami laktózy (od y ≈ 78)
  bubbles: [
    [250, 72, 3.5],
    [266, 67, 4.5],
    [284, 73, 3],
    [300, 67, 4],
    [316, 73, 3],
    [292, 63.5, 2.2],
  ],
  gasLabelY: 55,
};

/** jedna molekula laktózy: glukóza (světlá) + galaktóza (tmavá) */
function Lactose({ split, animating, duration, delay, times }: { split: boolean; animating: boolean; duration: number; delay: number; times: number[] }) {
  const r = 6.2;
  // u klku se poloviny viditelně rozestoupí; v krvi pak leží v pravidelné řadě (střed od středu 16)
  const off = (apart: number, rest: number) =>
    animating && split
      ? { initial: { x: 0 }, animate: { x: [0, 0, apart, rest] }, transition: { duration, delay, times } }
      : { initial: false as const, animate: { x: split ? rest : 0 }, transition: { duration: 0 } };
  return (
    <g>
      <motion.g {...off(-6, -1.8)}>
        <path d={hexPath(-r, 0, r)} className={s.glucose} />
      </motion.g>
      <motion.g {...off(6, 1.4)}>
        <path d={hexPath(r + 0.4, 0, r)} className={s.galactose} />
      </motion.g>
    </g>
  );
}

function GutScene({
  genotype,
  age,
  dose,
  run,
  narrow,
  reduced,
  fs,
}: {
  genotype: LctGenotype;
  age: number;
  dose: MilkDose;
  /** číslo „doušku“ – při změně se přehraje animace (0 = jen klidový stav) */
  run: number;
  narrow: boolean;
  reduced: boolean;
  /** velikost písma popisků (na tabletu větší, ať zmenšená scéna zůstane čitelná) */
  fs: number;
}) {
  const G = narrow ? GUT_NARROW : GUT_WIDE;
  const dig = digestion(genotype, age, dose);
  const act = lactaseActivity(genotype, age);
  const nEnz = Math.max(0, Math.min(G.villi.length, Math.round((act / LCT_INFANT_U) * G.villi.length)));
  // laktáza sedí na klcích rovnoměrně rozprostřená
  const enzymeVilli = Array.from({ length: nEnz }, (_, k) => G.villi[Math.floor(((k + 0.5) * G.villi.length) / Math.max(1, nEnz))]);
  const animating = run > 0 && !reduced;
  /** omezené animace: doušek se jen krátce prolne, ať tlačítko viditelně něco udělá */
  const fade = run > 0 && reduced;
  const D = 2.6;
  const mid = (G.si.top + G.si.bot) / 2;
  const undigested = dig.total - dig.digested;

  const siPath = useMemo(() => {
    const { x0, x1, top, bot } = G.si;
    // dolní stěna s klky (půlkruhy vybíhající do střeva)
    let wall = `M ${x0} ${bot}`;
    for (const vx of G.villi) wall += ` L ${vx - 9} ${bot} A 9 9 0 0 1 ${vx + 9} ${bot}`;
    wall += ` L ${x1} ${bot}`;
    return { top: `M ${x0} ${top} L ${x1} ${top}`, bottom: wall };
  }, [G]);

  return (
    <svg
      viewBox={`0 0 ${G.W} ${G.H}`}
      width="100%"
      className={s.svg}
      role="img"
      aria-label={`Trávení mléka: ${dig.digested} z ${dig.total} molekul laktózy se ve střevě rozštěpí, ${undigested} dojde do tlustého střeva.`}
    >
      {/* krev */}
      <rect x={G.blood.x0} y={G.blood.y} width={G.blood.x1 - G.blood.x0} height={G.blood.h} rx={G.blood.h / 2} className={s.blood} />
      <text x={G.blood.x0 + 12} y={G.blood.y + (narrow ? 16 : G.blood.h / 2 + 4)} fontSize={fs - (narrow ? 2 : 1)} className={s.gutLabelSoft}>
        krev
      </text>

      {/* tlusté střevo s bakteriemi */}
      <rect x={G.colon.x0} y={G.colon.top} width={G.colon.x1 - G.colon.x0} height={G.colon.bot - G.colon.top} rx={26} className={s.colon} />
      {G.bacteria.map(([bx, by, rot], i) => (
        <rect key={i} x={bx - 8} y={by - 3.5} width={16} height={7} rx={3.5} transform={`rotate(${rot} ${bx} ${by})`} className={s.bacterium} />
      ))}

      {/* tenké střevo */}
      <rect x={G.si.x0} y={G.si.top} width={G.colon.x0 - G.si.x0 + 4} height={G.si.bot - G.si.top} className={s.lumen} />
      <path d={siPath.top} className={s.gutWall} />
      <path d={siPath.bottom} className={s.gutWall} />
      {/* laktáza na klcích */}
      {enzymeVilli.map((vx, k) => (
        <g key={`${vx}-${k}`} transform={`translate(${vx} ${G.si.bot - 10})`}>
          <path d="M 0 0 L -5.5 -7 M 0 0 L 5.5 -7" className={s.enzyme} />
          <circle r={2.4} className={s.enzymeDot} />
        </g>
      ))}

      {/* popisky */}
      <g fontSize={fs} className={s.gutLabels}>
        <text x={G.si.x0 + 2} y={G.si.top - 10}>
          tenké střevo
        </text>
        <text x={(G.colon.x0 + G.colon.x1) / 2} y={G.colon.top - 10} textAnchor="middle">
          tlusté střevo
        </text>
        {nEnz > 0 && (
          <text x={enzymeVilli[enzymeVilli.length - 1]} y={G.si.bot + 18} textAnchor="middle" className={s.gutLabelAccent}>
            laktáza
          </text>
        )}
      </g>

      {/* plyny z kvašení */}
      {undigested > 0 &&
        G.bubbles.slice(0, Math.min(G.bubbles.length, 2 + undigested)).map(([bx, by, r], i) => (
          <motion.circle
            key={`${run}-b${i}`}
            cx={bx}
            cy={by}
            r={r}
            className={s.bubble}
            initial={animating ? { opacity: 0, y: 14 } : fade ? { opacity: 0, y: 0 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={
              animating ? { duration: 0.7, delay: D * 0.8 + 0.16 * dig.total + i * 0.12 } : fade ? { duration: 0.3, delay: 0.35 } : { duration: 0 }
            }
          />
        ))}
      {undigested > 0 && (
        <motion.text
          key={`${run}-gas`}
          x={narrow ? (G.colon.x0 + G.colon.x1) / 2 : G.colon.x1 - 12}
          y={G.gasLabelY}
          textAnchor={narrow ? 'middle' : 'end'}
          fontSize={fs - 1}
          className={s.gasLabel}
          initial={animating || fade ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={
            animating ? { duration: 0.5, delay: D * 0.8 + 0.16 * dig.total + 0.3 } : fade ? { duration: 0.3, delay: 0.35 } : { duration: 0 }
          }
        >
          plyny
        </motion.text>
      )}

      {/* molekuly laktózy */}
      {Array.from({ length: dig.total }, (_, i) => {
        // rozštěpí se prvních „digested“ molekul (pořadí je jedno, ukazujeme poměr)
        const split = i < dig.digested;
        const k = split ? i : i - dig.digested;
        const end = split ? G.bloodSpot(k) : G.colonSpot(k);
        const site = enzymeVilli.length ? enzymeVilli[i % enzymeVilli.length] : G.villi[0];
        const delay = i * 0.16;
        const jitter = ((i * 37) % 9) - 4;
        const times = split ? [0, 0.12, 0.5, 0.62, 1] : [0, 0.12, 0.7, 1];
        const anim = split
          ? { x: [G.entryX, G.entryX + 22, site, site, end.x], y: [mid + jitter, mid + jitter, G.si.bot - 22, G.si.bot - 22, end.y], opacity: [0, 1, 1, 1, 1] }
          : { x: [G.entryX, G.entryX + 22, G.colon.x0 - 6, end.x], y: [mid + jitter, mid + jitter, mid, end.y], opacity: [0, 1, 1, 1] };
        return (
          <motion.g
            key={`${run}-${i}`}
            initial={animating ? { x: G.entryX, y: mid + jitter, opacity: 0 } : fade ? { x: end.x, y: end.y, opacity: 0 } : false}
            animate={animating ? anim : { x: end.x, y: end.y, opacity: 1 }}
            transition={
              animating ? { duration: D, delay, times, ease: 'easeInOut' } : fade ? { duration: 0.3, delay: Math.min(0.3, i * 0.025) } : { duration: 0 }
            }
          >
            <Lactose split={split} animating={animating} duration={D} delay={delay} times={[0, 0.5, 0.62, 1]} />
          </motion.g>
        );
      })}
    </svg>
  );
}

const OUTCOME: Readonly<Record<DigestOutcome, { tone: 'good' | 'warn' | 'bad'; label: string }>> = {
  ok: { tone: 'good', label: 'bez potíží' },
  mild: { tone: 'warn', label: 'možné mírné potíže' },
  likely: { tone: 'bad', label: 'větší šance na potíže' },
};

function digestText(d: ReturnType<typeof digestion>, dose: MilkDose): string {
  if (d.outcome === 'ok') return 'Laktáza rozštěpila všechnu laktózu na glukózu a galaktózu a ty se vstřebaly do krve.';
  const u = d.total - d.digested;
  const split = `${plural(d.digested, 'Rozštěpila', 'Rozštěpily', 'Rozštěpilo')} se ${d.digested} z ${d.total} molekul laktózy`;
  const rest = u === 1 ? 'jedna doputovala' : u <= 4 ? `zbylé ${u} doputovaly` : `zbylých ${u} doputovalo`;
  const base = `${split}, ${rest} do tlustého střeva. Tam laktózu zkvasí bakterie a vzniknou plyny. Nestrávená laktóza navíc táhne do střeva vodu.`;
  return dose === 'cup'
    ? `${base} Hrnek mléka ale většina lidí s nízkou laktázou snese bez potíží nebo jen s mírnými.`
    : `${base} Při půl litru najednou přijde nadýmání, plynatost, bolest břicha nebo průjem snáz, obvykle za půl hodiny až dvě. Jestli potíže přijdou a jak budou silné, se liší člověk od člověka.`;
}

// ───────────────────────── panel ─────────────────────────

export function RegLactase() {
  const reduced = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 560;
  const twoCols = size.width >= 760;
  const [genotype, setGenotype] = useState<LctGenotype>('CT');
  const [age, setAge] = useState(LCT_AGE_MAX);
  const [dose, setDose] = useState<MilkDose>('cup');
  /** přehrávání doušku platí jen pro nastavení, se kterým začalo */
  const [sip, setSip] = useState<{ id: number; key: string }>({ id: 0, key: '' });
  const key = `${genotype}-${age}-${dose}`;
  const run = sip.key === key ? sip.id : 0;
  const dig = digestion(genotype, age, dose);
  const out = OUTCOME[dig.outcome];
  // široká scéna střeva je na tabletu zmenšená – popisky zvětšíme, ať nemají pod 12 px
  const gutFs = narrow || size.width <= 0 ? GUT_NARROW.fs : Math.min(15, Math.max(GUT_WIDE.fs, (12.5 * GUT_WIDE.W) / size.width));

  return (
    <Figure
      title="Trávení mléka: genotyp, věk a zesilovač"
      caption={
        <>
          Graf ukazuje průměry z finských studií – u jednotlivců se čísla liší a jinde na světě může pokles přijít dřív. Geny i trávení
          kreslíme zjednodušeně.
          <Sources>
            Průměrná aktivita laktázy ve sliznici střeva finských dospělých: C/C 6,9, C/T 37,8 a T/T 57,6 U/g bílkoviny (Enattah a kol. 2007).
            Kdy klesá u dětí: Rasinperä a kol. 2004 (hlavně finské děti); hladinu u malých dětí kreslíme stejnou jako u dospělých T/T. Podíly
            genotypů v Česku: Hubáček a kol. 2017 (288 dospělých). Geny kreslíme zkrácené (LCT má 17 exonů). Kolik laktózy dojde do tlustého
            střeva, kreslíme jen orientačně – jedna dvojice šestiúhelníků je asi 2 g laktózy.
          </Sources>
        </>
      }
    >
      <div ref={wrapRef} className={s.lctStage}>
        <div className={s.lctTop}>
          <div className={s.lctGenotype}>
            <Segmented
              label="Genotyp v místě −13910 (od mámy / od táty)"
              value={genotype}
              onChange={setGenotype}
              options={LCT_GENOTYPES.map((g) => ({ value: g, label: GENOTYPE_LABEL[g] }))}
            />
            <span className={s.lctHint}>V Česku ho má asi {formatPercent(CZ_GENOTYPE_SHARE[genotype])} dospělých.</span>
          </div>
          <Slider
            id="reg-lct-age"
            label="Věk"
            min={0}
            max={LCT_AGE_MAX}
            step={1}
            value={age}
            onChange={setAge}
            format={ageLabel}
            hint="Ve finské studii měla většina dětí s C/C po 8. roce laktázu pod 10 U/g a po 12. roce všechny."
          />
        </div>

        <div className={s.lctGrid} data-two={twoCols}>
          <div className={s.lctPanel}>
            <p className={s.panelTitle}>Dvě kopie genu LCT na chromozomu 2</p>
            <LctCopies genotype={genotype} age={age} narrow={narrow} reduced={reduced} />
            <p className={s.lctStory} aria-live="polite">
              {copyStory(genotype, age)}
            </p>
          </div>
          <div className={`${s.lctPanel} ${s.lctChartPanel}`}>
            <p className={s.panelTitle}>Laktáza ve střevě podle věku</p>
            <LctChart genotype={genotype} age={age} reduced={reduced} narrow={narrow} />
          </div>
        </div>

        <div className={s.gutPanel}>
          <div className={s.gutBar}>
            <p className={s.panelTitle}>Co se stane s mlékem</p>
            <div className={s.gutControls}>
              <Segmented
                label="Kolik mléka najednou"
                hideLabel
                value={dose}
                onChange={setDose}
                options={[
                  { value: 'cup', label: 'hrnek (250 ml)' },
                  { value: 'half', label: 'půl litru' },
                ]}
              />
              <Button variant="primary" icon="play" onClick={() => setSip({ id: sip.id + 1, key })}>
                Vypij mléko
              </Button>
            </div>
          </div>
          <GutScene genotype={genotype} age={age} dose={dose} run={run} narrow={narrow} reduced={reduced} fs={gutFs} />
          <div className={s.gutLegend} aria-hidden="true">
            <span>
              <svg width="30" height="16" viewBox="-15 -8 30 16">
                <path d={hexPath(-6.4, 0, 6)} className={s.glucose} />
                <path d={hexPath(6.6, 0, 6)} className={s.galactose} />
              </svg>
              laktóza = glukóza + galaktóza
            </span>
            <span>
              <svg width="16" height="16" viewBox="-8 -9 16 16">
                <path d="M 0 4 L -5.5 -3 M 0 4 L 5.5 -3" className={s.enzyme} />
                <circle cy={4} r={2.4} className={s.enzymeDot} />
              </svg>
              laktáza (víc = víc rozštěpí)
            </span>
          </div>
          <div className={s.gutOutcome} aria-live="polite">
            <Pill tone={out.tone}>{out.label}</Pill>
            <p>{digestText(dig, dose)}</p>
          </div>
        </div>
      </div>
    </Figure>
  );
}
