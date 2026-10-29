import { motion } from 'framer-motion';
import { useMemo, useState, type ComponentType } from 'react';
import { Button, ChromosomeGlyph, Figure, Icon, Pill, Segmented } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { solid } from '@/lib/genetics/meiosis';
import type { Status } from '@/lib/genetics/inheritance';
import { SCENARIOS, SCENARIO_ORDER, alleleOf, type MeterSpec, type Origin, type Scenario, type ScenarioId } from './scenarios';
import { OFILL, type SceneProps } from './sceneKit';
import { CfScene, IonGlyph, WaterGlyph } from './scenes/CfScene';
import { AboScene, MarkGlyph } from './scenes/AboScene';
import { HdScene, HuntingtinGlyph, PolyQGlyph } from './scenes/HdScene';
import { FhScene, LdlGlyph } from './scenes/FhScene';
import { HbGlyph, SickleScene } from './scenes/SickleScene';
import s from './dominance.module.css';

const SCENES: Record<ScenarioId, ComponentType<SceneProps>> = {
  cf: CfScene,
  abo: AboScene,
  hd: HdScene,
  fh: FhScene,
  sickle: SickleScene,
};

export const STATUS_TONE: Record<Status, 'good' | 'warn' | 'bad' | 'accent'> = {
  healthy: 'good',
  carrier: 'warn',
  affected: 'bad',
  neutral: 'accent',
};

const ORIGIN_WORD: Record<Origin, string> = { mom: 'od matky', dad: 'od otce' };

type GenoMap = Record<ScenarioId, [string, string]>;

const r1 = (v: number) => Math.round(v * 10) / 10;

function initialGenotypes(): GenoMap {
  const out = {} as GenoMap;
  for (const id of SCENARIO_ORDER) out[id] = [SCENARIOS[id].defaults[0], SCENARIOS[id].defaults[1]];
  return out;
}

/** šířka viewBoxu malého chromozomu v kartě kopie */
const SLOT_VB_W = 148;
/** nejmenší velikost písmene alely na obrazovce (px) */
const SLOT_LETTER_PX = 11.5;

function AlleleSlot({ origin, sc, value, onChange }: { origin: Origin; sc: Scenario; value: string; onChange: (v: string) => void }) {
  const allele = alleleOf(sc, value);
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const len = 120;
  const x0 = 14;
  const lx = x0 + sc.locusPos * len;
  // Obrázek se škáluje se šířkou karty. Na telefonu je karta úzká a písmeno by mělo jen asi 8 px,
  // proto štítek alely zvětši tak, aby písmeno mělo na obrazovce aspoň SLOT_LETTER_PX
  // (na širší kartě zůstává 10 jednotek).
  const k = box.width ? box.width / SLOT_VB_W : 1.5;
  const fs = Math.max(10, SLOT_LETTER_PX / k);
  const cw = fs * 2.2;
  const ch = fs * 1.3;
  // štítek sedí spodkem na ryskce (y = 13); když je vyšší, viewBox se nahoru prodlouží
  const top = Math.min(0, 13 - ch);
  const cx = Math.max(cw / 2 + 1, Math.min(SLOT_VB_W - cw / 2 - 1, lx));
  return (
    <div className={s.slot} data-origin={origin}>
      <div className={s.slotHead}>
        <span>Kopie {ORIGIN_WORD[origin]}</span>
        <span className={s.slotChr}>chromozom {sc.chromosome}</span>
      </div>
      <div ref={boxRef} className={s.slotChromBox}>
        <svg
          className={s.slotChrom}
          viewBox={`0 ${r1(top)} ${SLOT_VB_W} ${r1(34 - top)}`}
          role="img"
          aria-label={`Chromozom ${sc.chromosome} ${ORIGIN_WORD[origin]} s genem ${sc.gene}, alela ${allele.symbol}`}
        >
          <ChromosomeGlyph chromatids={[solid(origin)]} centromere={sc.centromere} length={len} width={10} x={x0 + sc.centromere * len} y={25} orientation="horizontal" loci={[{ pos: sc.locusPos }]} />
          <line x1={lx} y1={19} x2={lx} y2={13} strokeWidth={1.2} style={{ stroke: 'var(--ink-2)' }} />
          <g transform={`translate(${r1(cx)} ${r1(13 - ch / 2)})`}>
            <rect x={r1(-cw / 2)} y={r1(-ch / 2)} width={r1(cw)} height={r1(ch)} rx={r1(fs * 0.4)} style={{ fill: OFILL[origin] }} />
            <text y={r1(fs * 0.35)} fontSize={r1(fs)} textAnchor="middle" fontWeight={700} style={{ fill: origin === 'mom' ? 'var(--origin-mom-ink)' : 'var(--origin-dad-ink)', fontFamily: 'var(--font-mono)' }}>
              {allele.symbol}
            </text>
          </g>
        </svg>
      </div>
      <Segmented
        label={`Alela ${ORIGIN_WORD[origin]}`}
        hideLabel
        value={value}
        onChange={onChange}
        options={sc.alleles.map((a) => ({ value: a.id, label: a.symbol, title: a.name }))}
      />
      <span className={s.slotName}>{allele.name}</span>
    </div>
  );
}

function Meter({ m }: { m: MeterSpec }) {
  const total = m.segments.reduce((a, x) => a + x.value, 0);
  const get = (o: Origin | null) => m.segments.filter((x) => x.origin === o).reduce((a, x) => a + x.value, 0);
  const parts: { key: string; value: number; color: string }[] = [
    { key: 'mom', value: get('mom'), color: OFILL.mom },
    { key: 'dad', value: get('dad'), color: OFILL.dad },
    { key: 'none', value: get(null), color: 'var(--ink-2)' },
  ];
  return (
    <div className={s.meter}>
      <div className={s.meterHead}>
        <span className={s.meterLabel}>{m.label}</span>
        <span className={s.meterValue}>{m.valueText}</span>
      </div>
      <div
        className={s.meterTrack}
        role="meter"
        aria-label={m.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(total * 100)}
        aria-valuetext={m.valueText}
      >
        <div className={s.meterFill}>
          {parts.map((p) => (
            <motion.span key={p.key} className={s.meterSeg} initial={false} animate={{ width: `${p.value * 100}%` }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }} style={{ background: p.color }} />
          ))}
        </div>
        {m.threshold && <span className={s.meterThreshold} style={{ left: `${m.threshold.at * 100}%` }} aria-hidden="true" />}
      </div>
      {m.scale && (
        <div className={s.meterFoot}>
          <span>{m.scale[0]}</span>
          <span>{m.scale[1]}</span>
        </div>
      )}
      {m.threshold && (
        <div className={s.meterNote}>
          <span className={s.meterNoteMark} aria-hidden="true" />
          {m.threshold.label}
        </div>
      )}
    </div>
  );
}

function Swatch({ children, w = 18 }: { children: React.ReactNode; w?: number }) {
  return (
    <svg width={w} height={18} viewBox={`${-w / 2} -9 ${w} 18`} aria-hidden="true">
      {children}
    </svg>
  );
}

function SceneLegend({ id }: { id: ScenarioId }) {
  const extra: { key: string; icon: React.ReactNode; label: string; w?: number }[] = [];
  if (id === 'cf') {
    extra.push({ key: 'ion', icon: <IonGlyph />, label: 'chloridový ion Cl⁻' });
    extra.push({ key: 'water', icon: <WaterGlyph />, label: 'voda' });
  }
  if (id === 'abo') {
    extra.push({ key: 'a', icon: <MarkGlyph mark="A" origin={null} />, label: 'značka A' });
    extra.push({ key: 'b', icon: <MarkGlyph mark="B" origin={null} />, label: 'značka B' });
  }
  if (id === 'hd') {
    extra.push({ key: 'n', icon: <HuntingtinGlyph origin={null} />, label: 'běžný huntingtin' });
    extra.push({ key: 'q', icon: <g transform="translate(-9 0) scale(0.75)"><PolyQGlyph origin={null} /></g>, label: 'škodlivý (dlouhý řetězec glutaminů)', w: 30 });
  }
  if (id === 'fh') extra.push({ key: 'ldl', icon: <LdlGlyph r={6.5} />, label: 'částice LDL' });
  if (id === 'sickle') {
    extra.push({ key: 'hba', icon: <HbGlyph origin={null} kind="A" />, label: 'HbA' });
    extra.push({ key: 'hbs', icon: <HbGlyph origin={null} kind="S" />, label: 'HbS' });
  }
  return (
    <ul className={s.sceneLegend} aria-label="Legenda">
      <li>
        <span className={s.legendDot} style={{ background: 'var(--origin-mom)' }} />
        z kopie od matky
      </li>
      <li>
        <span className={s.legendDot} style={{ background: 'var(--origin-dad)' }} />
        z kopie od otce
      </li>
      {extra.map((e) => (
        <li key={e.key}>
          <Swatch w={e.w}>{e.icon}</Swatch>
          {e.label}
        </li>
      ))}
    </ul>
  );
}

/** Kde do scény vstupují bílkoviny z jednotlivých kopií (navazuje na karty kopií nad scénou). */
function EmitterTabs({ w }: { w: number }) {
  return (
    <g aria-hidden="true">
      {(['mom', 'dad'] as const).map((o) => {
        const x = o === 'mom' ? w * 0.25 : w * 0.75;
        return (
          <g key={o}>
            <rect x={x - 16} y={-4} width={32} height={9} rx={4} style={{ fill: OFILL[o] }} />
            <path d={`M${x - 4} 8 L${x} 12 L${x + 4} 8`} fill="none" strokeWidth={1.6} strokeLinecap="round" style={{ stroke: OFILL[o] }} />
          </g>
        );
      })}
    </g>
  );
}

export function Factory() {
  const reduced = useReducedMotionPref();
  const [sid, setSid] = useState<ScenarioId>('cf');
  const [geno, setGeno] = useState<GenoMap>(initialGenotypes);
  const sc = SCENARIOS[sid];
  const [mom, dad] = geno[sid];
  const res = useMemo(() => sc.evaluate(mom, dad), [sc, mom, dad]);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const w = Math.max(280, Math.round(size.width || 600));
  const h = 300;
  const Scene = SCENES[sid];

  const setAllele = (o: Origin, v: string) =>
    setGeno((g) => ({ ...g, [sid]: o === 'mom' ? [v, g[sid][1]] : [g[sid][0], v] }));
  const reset = () => setGeno((g) => ({ ...g, [sid]: [sc.defaults[0], sc.defaults[1]] }));
  const momA = alleleOf(sc, mom);
  const dadA = alleleOf(sc, dad);
  const sceneLabel = `${sc.tab}: kopie od matky – ${momA.name}, kopie od otce – ${dadA.name}. Výsledek: ${res.phenotype.labelCs}.`;

  return (
    <Figure
      title="Buněčná továrna: co vyrábí každá kopie genu"
      actions={
        <Button size="sm" variant="ghost" icon="restart" onClick={reset}>
          Výchozí alely
        </Button>
      }
      caption="Barva bílkoviny říká, která kopie genu ji vyrobila. Buňka čte obě kopie zároveň – fenotyp závisí na tom, co jejich bílkoviny dělají dohromady."
    >
      <div className={s.factory}>
        <div className={s.factoryHead}>
          <Segmented label="Příklad" value={sid} onChange={setSid} options={SCENARIO_ORDER.map((id) => ({ value: id, label: SCENARIOS[id].tab }))} />
          <div className={s.scenarioMeta}>
            <Pill tone="accent">{sc.pattern}</Pill>
            <span>
              gen <strong className="mono">{sc.gene}</strong> · chromozom {sc.chromosome}
            </span>
          </div>
          <p className={s.scenarioLead}>{sc.lead}</p>
        </div>
        <div className={s.factoryGrid}>
          <div className={s.factoryMain}>
            <div className={s.slots}>
              <AlleleSlot origin="mom" sc={sc} value={mom} onChange={(v) => setAllele('mom', v)} />
              <AlleleSlot origin="dad" sc={sc} value={dad} onChange={(v) => setAllele('dad', v)} />
            </div>
            <div ref={ref} className={s.scene}>
              <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={sceneLabel} style={{ overflow: 'hidden', display: 'block' }}>
                <Scene key={sid} w={w} h={h} mom={mom} dad={dad} reduced={reduced} />
                <EmitterTabs w={w} />
              </svg>
            </div>
            <SceneLegend id={sid} />
          </div>
          <div className={s.result} aria-live="polite">
            <div className={s.resultTop}>
              <span className={s.kicker}>Genotyp</span>
              <div className={s.genoRow}>
                <span className={s.geno}>
                  <span className={s.genoMom}>{momA.symbol}</span>
                  <span className={s.genoDad}>{dadA.symbol}</span>
                </span>
                <span className={s.zyg}>{res.zygosity === 'homozygot' ? 'homozygot – dvě stejné alely' : 'heterozygot – dvě různé alely'}</span>
              </div>
            </div>
            <div className={s.resultTop}>
              <span className={s.kicker}>Fenotyp</span>
              <span className={s.bigPill}>
                <Pill tone={STATUS_TONE[res.phenotype.status]}>{res.phenotype.labelCs}</Pill>
              </span>
            </div>
            {res.meters.map((m) => (
              <Meter key={`${sid}-${m.id}`} m={m} />
            ))}
            {res.chips && (
              <div className={s.chips}>
                {res.chips.map((c) => (
                  <span key={c.id} className={s.chip} data-on={c.on}>
                    <Swatch>
                      <MarkGlyph mark={c.id as 'A' | 'B'} origin={null} />
                    </Swatch>
                    {c.label}: {c.on ? 'ano' : 'ne'}
                  </span>
                ))}
              </div>
            )}
            <p className={s.explain}>{res.explanation}</p>
            {res.note && <p className={s.note}>{res.note}</p>}
            <p className={s.hint}>
              <Icon name="bulb" size={16} />
              <span>{sc.hint(mom, dad)}</span>
            </p>
          </div>
        </div>
      </div>
    </Figure>
  );
}
