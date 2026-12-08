import { useState } from 'react';
import { motion } from 'framer-motion';
import { Figure, Slider, StepPlayer } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { formatInt, formatNumber, formatPercent, nbsp } from '@/lib/format';
import { PedigreeChart, type ChartLine, type ChartPerson } from './PedigreeChart';
import s from './rodokmen.module.css';

/** Ručně rozvržený rodokmen se sňatkem bratrance a sestřenice (dvojitá linka). */
const P = {
  i1: { x: 150, y: 40 },
  i2: { x: 210, y: 40 },
  ii1: { x: 60, y: 136 },
  ii2: { x: 120, y: 136 },
  ii3: { x: 240, y: 136 },
  ii4: { x: 300, y: 136 },
  iii1: { x: 90, y: 232 },
  iii2: { x: 270, y: 232 },
  iv1: { x: 180, y: 328 },
} as const;

type PId = keyof typeof P;

const SEX: Record<PId, 'M' | 'F'> = { i1: 'M', i2: 'F', ii1: 'M', ii2: 'F', ii3: 'M', ii4: 'F', iii1: 'M', iii2: 'F', iv1: 'F' };
const LABEL: Record<PId, string> = {
  i1: 'I-1',
  i2: 'I-2',
  ii1: 'II-1',
  ii2: 'II-2',
  ii3: 'II-3',
  ii4: 'II-4',
  iii1: 'III-1',
  iii2: 'III-2',
  iv1: 'IV-1',
};
const ROLE: Record<PId, string> = {
  i1: 'dědeček',
  i2: 'babička',
  ii1: '',
  ii2: 'dcera',
  ii3: 'syn',
  ii4: '',
  iii1: 'bratranec',
  iii2: 'sestřenice',
  iv1: 'jejich dítě',
};

const H = 15; // polovina symbolu

const BASE_LINES: ChartLine[] = [
  { id: 'm1', d: `M ${P.i1.x + H} 40 L ${P.i2.x - H} 40` },
  { id: 'd1', d: `M 180 40 L 180 103` },
  { id: 's1', d: `M ${P.ii2.x} 103 L ${P.ii3.x} 103` },
  { id: 'k1', d: `M ${P.ii2.x} 103 L ${P.ii2.x} ${136 - H}` },
  { id: 'k2', d: `M ${P.ii3.x} 103 L ${P.ii3.x} ${136 - H}` },
  { id: 'm2', d: `M ${P.ii1.x + H} 136 L ${P.ii2.x - H} 136` },
  { id: 'm3', d: `M ${P.ii3.x + H} 136 L ${P.ii4.x - H} 136` },
  { id: 'd2', d: `M 90 136 L 90 ${232 - H}` },
  { id: 'd3', d: `M 270 136 L 270 ${232 - H}` },
  { id: 'mc1', d: `M ${P.iii1.x + H} 229 L ${P.iii2.x - H} 229` },
  { id: 'mc2', d: `M ${P.iii1.x + H} 235 L ${P.iii2.x - H} 235` },
  { id: 'd4', d: `M 180 235 L 180 ${328 - H}` },
];

/** cesty, kterými putuje alela a: levá větev přes dceru, pravá přes syna */
const PATH_L = [
  `M ${P.i1.x - 4} 40 L 180 40 L 180 103 L ${P.ii2.x} 103 L ${P.ii2.x} ${136 - H}`,
  `M ${P.ii2.x - H} 136 L 90 136 L 90 ${232 - H}`,
  `M ${P.iii1.x + H} 229 L 177 229 L 177 ${328 - H}`,
];
const PATH_R = [
  `M ${P.i1.x + H} 40 L 180 40 L 180 103 L ${P.ii3.x} 103 L ${P.ii3.x} ${136 - H}`,
  `M ${P.ii3.x + H} 136 L 270 136 L 270 ${232 - H}`,
  `M ${P.iii2.x - H} 235 L 183 235 L 183 ${328 - H}`,
];

const HALF_BADGES = [
  [
    { x: 104, y: 112 },
    { x: 256, y: 112 },
  ],
  [
    { x: 75, y: 178 },
    { x: 285, y: 178 },
  ],
  [
    { x: 140, y: 214 },
    { x: 220, y: 250 },
  ],
];

const STEPS = [
  {
    title: 'Dědeček nese vzácnou alelu',
    text: 'Dědeček I-1 je zdravý přenašeč recesivní alely a. Většina lidí ji nemá, takže dva nepříbuzní rodiče ji mají zřídka oba.',
  },
  {
    title: 'Alela může jít oběma dětmi',
    text: 'Dcera i syn ji každý zdědí s pravděpodobností ½. Od nich se rod dělí na dvě větve.',
  },
  {
    title: 'Bratranec a sestřenice',
    text: 'Na každém dalším kroku zase ½. Bratranec III-1 a sestřenice III-2 tak můžou nést kopii téže dědečkovy alely.',
  },
  {
    title: 'Jejich dítě dostane obě kopie',
    text: 'Když spolu mají dítě, může dostat alelu a od otce i od matky – a recesivní nemoc se projeví. Cesta má šest kroků po ½, pro tuhle jednu alelu je to tedy (½)⁶ = 1/64.',
  },
  {
    title: 'Celkem 1/16 na každé místo genomu',
    text: 'Prarodiče mají v každém místě genomu dohromady 4 alely. Šance, že dítě zdědí dvě kopie kterékoli z nich, je 4 × 1/64 = 1/16.',
  },
].map((st) => ({ title: st.title, text: nbsp(st.text).replace(/ ([×=]) /g, ' $1 ') }));

const CARRIER_NS = [10, 15, 25, 50, 100, 200, 500, 1000];

/** Riziko, že dítě bude mít obě kopie recesivní alely (q = četnost alely, F = koeficient příbuzenské plemenitby). */
function riskAa(q: number, F: number): number {
  return q * q + F * q * (1 - q);
}

/** „1 z 2 400“ – zaokrouhleno na dvě platné číslice (přesnější číslo by budilo falešný dojem) */
function formatOneInRounded(p: number): string {
  const n = 1 / p;
  const unit = n < 100 ? 1 : 10 ** (Math.floor(Math.log10(n)) - 1);
  return `1 z ${formatInt(Math.round(n / unit) * unit)}`;
}

/** procenta na dvě platné číslice (i u velmi malých rizik: 0,000025 %, ne 0,0000 %) */
function formatPercentSig(p: number): string {
  const pct = p * 100;
  const digits = pct > 0 ? Math.max(0, 1 - Math.floor(Math.log10(pct))) : 0;
  return formatPercent(p, Math.min(8, digits));
}

export function Consanguinity() {
  const reduced = useReducedMotionPref();
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  // celý strom se vejde i na 390 px široký telefon (plocha ~300 px), bez vodorovného posouvání
  const scale = box.width ? Math.max(0.7, Math.min(1.45, box.width / 380)) : 1;
  // na úzkém displeji zvětši popisky, ať jsou aspoň 10 px
  const textScale = Math.max(1, Math.min(1.4, 10 / (11 * scale)));
  const stepper = useStepper({ count: STEPS.length, intervalMs: 3600, initial: STEPS.length - 1 });
  const step = stepper.index;
  const [nIdx, setNIdx] = useState(2);
  const carrierN = CARRIER_NS[nIdx];
  const c = 1 / carrierN;
  const q = (1 - Math.sqrt(1 - 2 * c)) / 2;
  const unrelated = riskAa(q, 0);
  const cousins = riskAa(q, 1 / 16);
  const ratio = cousins / unrelated;

  const carriesA = (id: PId) =>
    (id === 'i1' && step >= 0) || ((id === 'ii2' || id === 'ii3') && step >= 1) || ((id === 'iii1' || id === 'iii2') && step >= 2);

  const people: ChartPerson[] = (Object.keys(P) as PId[]).map((id) => {
    const affected = id === 'iv1' && step >= 3;
    const carrier = id !== 'iv1' && carriesA(id);
    return {
      id,
      x: P[id].x,
      y: P[id].y,
      sex: SEX[id],
      fill: affected ? 'var(--bad)' : null,
      dot: carrier ? 'var(--warn)' : null,
      ring: (id === 'iii1' || id === 'iii2') && step >= 2 ? 'var(--accent)' : null,
      label: ROLE[id] ? [LABEL[id], ROLE[id]] : LABEL[id],
      ariaLabel: `${LABEL[id]}${ROLE[id] ? `, ${ROLE[id]}` : ''}${carrier ? ', nese alelu a' : ''}${affected ? ', má dvě kopie alely a' : ''}`,
    };
  });

  const highlights: ChartLine[] = [];
  for (let k = 0; k < Math.min(3, step); k++) {
    highlights.push({ id: `l${k}`, d: PATH_L[k], color: 'var(--accent)', width: 3, delay: 0.05 });
    highlights.push({ id: `r${k}`, d: PATH_R[k], color: 'var(--accent)', width: 3, delay: 0.15 });
  }

  // kde jsou štítky alely a
  const chipPos = (side: 'L' | 'R'): { x: number; y: number } => {
    const at = (id: PId, dx: number) => ({ x: P[id].x + dx, y: P[id].y - 27 });
    // na začátku jsou obě kopie „schované“ v dědečkovi, pak se rozdělí do dvou větví
    if (step === 0) return at('i1', 0);
    if (step === 1) return side === 'L' ? at('ii2', 0) : at('ii3', 0);
    if (step === 2) return side === 'L' ? at('iii1', 0) : at('iii2', 0);
    return at('iv1', side === 'L' ? -11 : 11);
  };
  const t = { duration: reduced ? 0 : 0.7, ease: [0.2, 0.7, 0.2, 1] as const };

  return (
    <Figure
      title="Proč příbuzní partneři zvyšují riziko recesivních nemocí"
      caption="Riziko je odhad podle Hardyho–Weinbergovy rovnováhy: nepříbuzní rodiče q², děti bratrance a sestřenice q² + q(1 − q)/16, kde q je četnost alely."
    >
      <div className={s.consGrid}>
        <div className="bl-stack">
          <div className={s.scroller} ref={boxRef}>
            <PedigreeChart
              width={380}
              height={394}
              size={30}
              scale={scale}
              textScale={textScale}
              people={people}
              lines={BASE_LINES}
              highlights={highlights}
              ariaLabel="Rodokmen se sňatkem bratrance a sestřenice"
              genLabels={[40, 136, 232, 328].map((y, i) => ({ y, label: ['I', 'II', 'III', 'IV'][i] }))}
              offsetX={10}
            >
              {HALF_BADGES.slice(0, Math.min(3, step)).flat().map((b, i) => (
                <motion.g key={`h${i}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.35 }}>
                  <circle cx={b.x} cy={b.y} r={10} style={{ fill: 'var(--surface)', stroke: 'var(--accent)' }} strokeWidth={1.5} />
                  <text x={b.x} y={b.y + 4} fontSize={11} textAnchor="middle" style={{ fill: 'var(--accent)', fontWeight: 700 }}>
                    ½
                  </text>
                </motion.g>
              ))}
              {(['L', 'R'] as const).map((side) => {
                const p = chipPos(side);
                // dědeček má alelu a jen jednou: druhý štítek se objeví, až alela putuje i druhou větví
                const hidden = step === 0 && side === 'R';
                return (
                  <motion.g key={side} initial={false} animate={{ x: p.x, y: p.y, opacity: hidden ? 0 : 1 }} transition={t}>
                    <rect x={-9} y={-9} width={18} height={18} rx={5} style={{ fill: 'var(--warn-text)' }} />
                    <text y={4.5} fontSize={12.5} textAnchor="middle" style={{ fill: 'var(--surface)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      a
                    </text>
                  </motion.g>
                );
              })}
              {step >= 3 && (
                <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.4 }}>
                  <text x={210} y={322} fontSize={13 * textScale} style={{ fill: 'var(--ink)', fontWeight: 700 }}>
                    {step === 3 ? 'aa' : 'dvě kopie téže alely'}
                  </text>
                  <text x={210} y={322 + 16 * textScale} fontSize={11.5 * textScale} style={{ fill: 'var(--ink-2)' }}>
                    {step === 3 ? '(½)⁶ = 1/64' : '4 × 1/64 = 1/16'}
                  </text>
                </motion.g>
              )}
            </PedigreeChart>
          </div>
          <StepPlayer stepper={stepper} steps={STEPS} showSpeed={false} />
        </div>
        <div className={s.riskBox}>
          <span className={s.riskTitle}>Kalkulačka rizika</span>
          <Slider
            id="cons-carrier"
            label="Přenašečem alely je"
            min={0}
            max={CARRIER_NS.length - 1}
            value={nIdx}
            onChange={setNIdx}
            format={() => `1 z ${formatInt(carrierN)} lidí`}
            hint={carrierN === 25 ? 'zhruba jako u cystické fibrózy v Evropě' : carrierN >= 200 ? 'vzácná alela' : undefined}
          />
          <div className={s.riskRow}>
            <span className={s.riskLabel}>
              Nepříbuzní rodiče <b>{formatOneInRounded(unrelated)}</b>
            </span>
            <div className={s.riskTrack}>
              <motion.div className={s.riskBar} style={{ background: 'var(--ink-3)' }} animate={{ width: `${Math.max(1.5, (unrelated / cousins) * 100)}%` }} transition={{ duration: reduced ? 0 : 0.4 }} />
            </div>
          </div>
          <div className={s.riskRow}>
            <span className={s.riskLabel}>
              Bratranec a sestřenice <b>{formatOneInRounded(cousins)}</b>
            </span>
            <div className={s.riskTrack}>
              <div className={s.riskBar} style={{ width: '100%', background: 'var(--accent)' }} />
            </div>
          </div>
          <p className={s.riskRatio}>
            Riziko je zhruba <b>{formatNumber(ratio, ratio < 10 ? 1 : 0)}×</b> vyšší, ale pořád malé: {formatPercentSig(cousins)} místo{' '}
            {formatPercentSig(unrelated)}. Čím vzácnější alela, tím víc příbuznost „pomáhá“ dvěma kopiím se potkat.
          </p>
        </div>
      </div>
    </Figure>
  );
}
