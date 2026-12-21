import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Icon, Segmented, Slider } from '@/components';
import { createRng } from '@/lib/random';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import {
  NIPT_MODEL,
  chr21Ratio,
  detectionRate,
  niptNoise,
  niptSample,
  normPdf,
  placentaTrisomic,
  type NiptCase,
  type NiptOutcome,
  type NiptVerdict,
} from './seqModel';
import s from './seq.module.css';

const CASE_TRUTH: Record<NiptCase, string> = {
  zdravy: 'Plod ani placenta trisomii nemají.',
  t21: 'Plod má trisomii 21 a placenta také.',
  placenta: 'Trisomii 21 má jen placenta. Plod je zdravý.',
};

const VERDICT: Record<NiptVerdict, { title: string; next: string }> = {
  vysoke: {
    title: 'Vysoké riziko trisomie 21',
    next: 'Je to jen screening. Výsledek ověří diagnostické vyšetření buněk z plodové vody (amniocentéza) nebo z choriových klků.',
  },
  nizke: {
    title: 'Nízké riziko trisomie 21',
    next: 'Úlomků z chromozomu 21 je tolik, kolik u zdravých těhotenství. Trisomie 21 je velmi nepravděpodobná.',
  },
  'bez-vysledku': {
    title: 'Bez výsledku',
    next: 'Pod 4 % DNA z placenty laboratoř výsledek obvykle nevydá. I to je mírně varovné – chromozomové vady jsou u takových těhotenství o něco častější. Lékař proto nabídne ultrazvuk, diagnostické vyšetření, případně nový odběr.',
  },
};

const OUTCOME: Record<NiptOutcome, { label: string; tone: 'ok' | 'bad' | 'none' }> = {
  spravne: { label: 'test se trefil', tone: 'ok' },
  'falesne-pozitivni': { label: 'falešný poplach', tone: 'bad' },
  'falesne-negativni': { label: 'test trisomii přehlédl', tone: 'bad' },
  'bez-vysledku': { label: 'bez výsledku', tone: 'none' },
};

/** Úlomky v plazmě: náhodně rozházené, pevné pořadí, ve kterém se „barví“ na placentární. */
const FRAG_COUNT = 120;
const PLASMA_W = 320;
const PLASMA_H = 150;
const FRAGMENTS = (() => {
  const rng = createRng(16);
  const cols = 15;
  const rows = 8;
  const cellW = (PLASMA_W - 24) / cols;
  const cellH = (PLASMA_H - 20) / rows;
  const list = Array.from({ length: FRAG_COUNT }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: 12 + (c + 0.5) * cellW + (rng.next() - 0.5) * cellW * 0.7,
      y: 10 + (r + 0.5) * cellH + (rng.next() - 0.5) * cellH * 0.6,
      len: 9 + rng.next() * 7,
      angle: rng.next() * 180,
      drift: 3 + rng.next() * 4,
      delay: -rng.next() * 6,
      rank: 0,
    };
  });
  rng.shuffle(list.map((_, i) => i)).forEach((idx, k) => (list[idx].rank = k));
  return list;
})();

/**
 * Přírůstek úlomků z chr21 (ff/2) jako text: „5 %“, „1,5 %“. Jedno desetinné místo nejvýš, aby se lichý podíl placenty
 * (3 % → 1,5 %) nezaokrouhlil v pruhu a v textu pokaždé jinam (dřív „+2 %“ v pruhu a „1 %“ v textu).
 */
function extraText(fraction: number): string {
  return `${formatNumber(fraction * 100, 1)} %`;
}

/** Rozsah osy grafu: o kolik % je úlomků z chr21 víc než průměr zdravých těhotenství. */
const AX_LO = -0.025;
const AX_HI = 0.115;
const PLOT_H = 178;
const FIRST_SEED = 17;

export function SeqNipt() {
  const reduced = useReducedMotionPref();
  const [ffPct, setFfPct] = useState(10);
  const [kase, setKase] = useState<NiptCase>('t21');
  const [seed, setSeed] = useState(FIRST_SEED);
  const ff = ffPct / 100;
  const noise = useMemo(() => niptNoise(seed), [seed]);
  const sample = niptSample(ff, kase, noise);
  const det = detectionRate(ff);
  const placentaCount = Math.round(ff * FRAG_COUNT);
  const ratioT = chr21Ratio(ff, true);
  const shown = useCountUp(sample.chr21Reads, reduced);

  const outcome = OUTCOME[sample.outcome];
  const verdict = VERDICT[sample.verdict];
  const zText = formatNumber(sample.z, 1);
  const announce = `${verdict.title}. Z-skóre ${zText}. ${CASE_TRUTH[kase]}${sample.outcome === 'bez-vysledku' ? '' : ` Výsledek: ${outcome.label}.`}`;

  return (
    <Figure
      title="NIPT: počítání úlomků DNA"
      actions={
        <Button size="sm" icon="dice" onClick={() => setSeed((v) => v + 1)}>
          Nový odběr
        </Button>
      }
      caption={
        <>
          Model: 10 milionů přečtených úlomků, z chromozomu 21 jich je u zdravého těhotenství asi 1,3 % (podle Chiu a kol. 2008). Mezi vzorky
          tento podíl kolísá asi o 0,4 % své hodnoty – to je ilustrační volba, Chiu a kol. naměřili 0,54 % při menším počtu čtení. Za vysoké
          riziko se bere z-skóre aspoň 3.
        </>
      }
    >
      <div className={s.niWrap}>
        <div className={s.figControls}>
          <Segmented<NiptCase>
            label="Trisomii 21 má"
            value={kase}
            onChange={setKase}
            options={[
              { value: 'zdravy', label: 'nikdo' },
              { value: 't21', label: 'plod i placenta' },
              { value: 'placenta', label: 'jen placenta' },
            ]}
          />
          <Slider
            id="seq-nipt-ff"
            label="Podíl DNA z placenty (fetální frakce)"
            min={1}
            max={20}
            value={ffPct}
            onChange={setFfPct}
            format={(v) => `${v} %`}
            hint="Kolem 10. týdne bývá asi 10 %, u žen s vyšší hmotností méně."
          />
        </div>
        <p className="visually-hidden" aria-live="polite">
          {announce}
        </p>
        <div className={s.niTop}>
          <section className={s.niPanel} aria-label="Krev matky">
            <h3 className={s.niHead}>V krvi matky</h3>
            <Plasma placentaCount={placentaCount} placentaTri={placentaTrisomic(kase)} reduced={reduced} />
            <ul className={s.niKey}>
              <li>
                <span className={s.niSwatch} data-kind="mom" /> úlomky DNA matky
              </li>
              <li>
                <span className={s.niSwatch} data-kind="pla" /> úlomky z placenty ({formatPercent(ff)})
              </li>
            </ul>
          </section>
          <section className={s.niPanel} aria-label="Úlomky z chromozomu 21">
            <h3 className={s.niHead}>Kolik úlomků je z chromozomu 21</h3>
            <DoseBars ff={ff} reduced={reduced} />
            <p className={s.niNote}>
              Buňky matky i zdravé placenty mají chromozom 21 dvakrát. Placenta s trisomií ho má třikrát, a tak od ní přijde z chromozomu 21
              o polovinu víc úlomků. Placenta ale dává jen {formatPercent(ff)} všech úlomků – v krvi jich z chromozomu 21 proto přibude jen asi{' '}
              <strong>{extraText(ratioT - 1)}</strong>. Tak malý rozdíl se dá poznat, jen když se spočítají miliony úlomků.
            </p>
          </section>
        </div>

        <section className={s.niPanel} aria-label="Výsledek testu">
          <h3 className={s.niHead}>Výsledek: tvůj vzorek proti zdravým těhotenstvím</h3>
          <div className={s.niResult}>
            <ZPlot ff={ff} z={sample.z} reduced={reduced} lowFf={sample.verdict === 'bez-vysledku'} />
            <div className={s.niVerdict} data-verdict={sample.verdict}>
              <span className={s.niVerdictTitle}>{verdict.title}</span>
              <dl className={s.niNums}>
                <div>
                  <dt>z chromozomu 21</dt>
                  <dd className="tabular">{formatInt(shown)}</dd>
                </div>
                <div>
                  <dt>u zdravých průměrně</dt>
                  <dd className="tabular">
                    {formatInt(sample.expectedReads)} ± {formatInt(sample.sdReads)}
                  </dd>
                </div>
                <div>
                  <dt>z-skóre (hranice {NIPT_MODEL.zCut})</dt>
                  <dd className="tabular">{zText}</dd>
                </div>
              </dl>
              <p className={s.niNext}>{verdict.next}</p>
              <p className={s.niTruth}>
                <span className={s.niTruthLabel}>Ve skutečnosti:</span> {CASE_TRUTH[kase]}{' '}
                {sample.outcome !== 'bez-vysledku' && (
                  <span className={s.niOutcome} data-tone={outcome.tone}>
                    <Icon name={outcome.tone === 'ok' ? 'check' : 'warning'} size={13} />
                    {outcome.label}
                  </span>
                )}
              </p>
            </div>
          </div>
          <p className={s.niDetect}>
            {placentaTrisomic(kase) ? 'Při' : 'Kdyby placenta trisomii měla, při'} {formatPercent(ff)} DNA z placenty by test v našem modelu
            zachytil {det > 0.995 ? <strong>skoro všechny trisomie</strong> : <><strong>asi {formatPercent(det)}</strong> trisomií</>}.
            {ff < NIPT_MODEL.minFetalFraction && ' Zbytek by se ztratil mezi zdravými těhotenstvími – proto laboratoře pod 4 % výsledek nevydají.'}
          </p>
        </section>
      </div>
    </Figure>
  );
}

// ───────── krev matky ─────────

function Plasma({ placentaCount, placentaTri, reduced }: { placentaCount: number; placentaTri: boolean; reduced: boolean }) {
  return (
    <svg
      viewBox={`0 0 ${PLASMA_W} ${PLASMA_H}`}
      width="100%"
      className={s.niPlasma}
      data-still={reduced || undefined}
      role="img"
      aria-label={`Plazma s úlomky DNA: ${placentaCount} ze ${FRAG_COUNT} pochází z placenty${placentaTri ? ', placenta má trisomii 21' : ''}.`}
    >
      <rect x={1} y={1} width={PLASMA_W - 2} height={PLASMA_H - 2} rx={16} className={s.niPlasmaBox} />
      {FRAGMENTS.map((f, i) => {
        const pla = f.rank < placentaCount;
        return (
          <g key={i} className={s.niFragWrap} style={{ animationDuration: `${f.drift}s`, animationDelay: `${f.delay}s` }}>
            <line
              x1={f.x - (f.len / 2) * Math.cos((f.angle * Math.PI) / 180)}
              y1={f.y - (f.len / 2) * Math.sin((f.angle * Math.PI) / 180)}
              x2={f.x + (f.len / 2) * Math.cos((f.angle * Math.PI) / 180)}
              y2={f.y + (f.len / 2) * Math.sin((f.angle * Math.PI) / 180)}
              className={s.niFrag}
              data-pla={pla || undefined}
            />
          </g>
        );
      })}
    </svg>
  );
}

// ───────── dávka chromozomu 21 ─────────

function DoseBars({ ff, reduced }: { ff: number; reduced: boolean }) {
  const t = reduced ? { duration: 0 } : { duration: 0.45, ease: [0.2, 0.7, 0.2, 1] as const };
  const SCALE = 1.14; // 114 % = celá šířka
  const w = (v: number) => `${(v / SCALE) * 100}%`;
  const extra = ff / 2;
  return (
    <div
      className={s.niBars}
      role="img"
      aria-label={`Úlomky z chromozomu 21: se zdravou placentou 100 %, s trisomickou placentou ${formatNumber(100 + extra * 100, 1)} %.`}
    >
      <div className={s.niBarRow}>
        <span className={s.niBarLabel}>zdravá placenta</span>
        <div className={s.niBarTrack}>
          <motion.span className={s.niSegMom} initial={false} animate={{ width: w(1 - ff) }} transition={t} />
          <motion.span className={s.niSegPla} initial={false} animate={{ width: w(ff) }} transition={t} />
          <span className={s.niBarMark} style={{ left: w(1) }} aria-hidden="true" />
        </div>
        <span className={s.niBarValue}>100 %</span>
      </div>
      <div className={s.niBarRow}>
        <span className={s.niBarLabel}>placenta s trisomií 21</span>
        <div className={s.niBarTrack}>
          <motion.span className={s.niSegMom} initial={false} animate={{ width: w(1 - ff) }} transition={t} />
          <motion.span className={s.niSegPla} initial={false} animate={{ width: w(ff) }} transition={t} />
          <motion.span className={s.niSegExtra} initial={false} animate={{ width: w(extra) }} transition={t} />
          <span className={s.niBarMark} style={{ left: w(1) }} aria-hidden="true" />
        </div>
        <span className={s.niBarValue}>+{extraText(extra)}</span>
      </div>
    </div>
  );
}

// ───────── graf z-skóre ─────────

function ZPlot({ ff, z, reduced, lowFf }: { ff: number; z: number; reduced: boolean; lowFf: boolean }) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const width = Math.max(280, size.width || 520);
  const m = { l: 14, r: 14, t: 26, b: 40 };
  const innerW = width - m.l - m.r;
  const baseY = PLOT_H - m.b;
  const peakH = PLOT_H - m.t - m.b - 10;
  const cv = NIPT_MODEL.cv;
  const xs = (v: number) => m.l + ((v - AX_LO) / (AX_HI - AX_LO)) * innerW;
  const curve = (mu: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
      const v = AX_LO + ((AX_HI - AX_LO) * i) / 160;
      const y = baseY - (normPdf((v - mu) / cv) / normPdf(0)) * peakH;
      pts.push(`${xs(v).toFixed(1)},${y.toFixed(1)}`);
    }
    return `M ${xs(AX_LO)},${baseY} L ${pts.join(' L ')} L ${xs(AX_HI)},${baseY} Z`;
  };
  const cut = NIPT_MODEL.zCut * cv;
  const sampleV = Math.max(AX_LO, Math.min(AX_HI, z * cv));
  const triMu = ff / 2;
  const t = reduced ? { duration: 0 } : { duration: 0.55, ease: [0.2, 0.7, 0.2, 1] as const };
  const ticks = [-0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.1].filter((v) => width > 420 || v !== -0.02);
  const tickLabel = (v: number) => (v === 0 ? '0' : `${v > 0 ? '+' : '−'}${formatNumber(Math.abs(v) * 100, 0)} %`);
  // popisek vzorku nesmí utéct z grafu
  const labelDx = Math.max(m.l + 34, Math.min(width - m.r - 34, xs(sampleV))) - xs(sampleV);

  return (
    <div ref={ref} className={s.niPlot}>
      <svg width="100%" height={PLOT_H} viewBox={`0 0 ${width} ${PLOT_H}`} role="img" aria-label={`Graf: zdravá těhotenství kolem nuly, trisomie v placentě kolem +${formatNumber(triMu * 100, 1)} %, hranice z-skóre 3 u +${formatNumber(cut * 100, 1)} %. Tvůj vzorek leží u ${z >= 0 ? '+' : '−'}${formatNumber(Math.abs(z * cv * 100), 1)} %.`}>
        <rect x={xs(cut)} y={m.t - 8} width={xs(AX_HI) - xs(cut)} height={baseY - m.t + 8} className={s.zRisk} />
        <path d={curve(0)} className={s.zHealthy} />
        <motion.path initial={false} animate={{ d: curve(triMu) }} transition={t} className={s.zTri} />
        <line x1={xs(cut)} x2={xs(cut)} y1={m.t - 8} y2={baseY} className={s.zCut} />
        <line x1={m.l} x2={width - m.r} y1={baseY} y2={baseY} className={s.zAxis} />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={xs(v)} x2={xs(v)} y1={baseY} y2={baseY + 4} className={s.zAxis} />
            <text x={xs(v)} y={baseY + 17} textAnchor="middle" fontSize={11} className={s.zTick}>
              {tickLabel(v)}
            </text>
          </g>
        ))}
        <text x={m.l} y={PLOT_H - 4} fontSize={11} className={s.zTick}>
          úlomky z chromozomu 21 navíc oproti zdravým
        </text>
        <motion.g initial={false} animate={{ x: xs(sampleV) }} transition={t}>
          <line x1={0} x2={0} y1={m.t - 14} y2={baseY} className={s.zSampleLine} data-low={lowFf || undefined} />
          <circle cx={0} cy={baseY} r={7} className={s.zSample} data-low={lowFf || undefined} />
          <text x={labelDx} y={m.t - 17} textAnchor="middle" fontSize={11.5} className={s.zSampleText}>
            tvůj vzorek
          </text>
        </motion.g>
      </svg>
      <ul className={s.zKey}>
        <li>
          <span className={s.zKeySwatch} data-kind="healthy" /> zdravá těhotenství
        </li>
        <li>
          <span className={s.zKeySwatch} data-kind="tri" /> trisomie 21 v placentě (při zvoleném podílu)
        </li>
        <li>
          <span className={s.zKeySwatch} data-kind="risk" /> vysoké riziko: z-skóre aspoň {NIPT_MODEL.zCut}
        </li>
      </ul>
    </div>
  );
}

/** Číslo, které „napočítá“ k nové hodnotě (při omezených animacích hned). */
function useCountUp(value: number, reduced: boolean): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 600);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = Math.round(a + (value - a) * eased);
      setShown(v);
      from.current = v;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return shown;
}
