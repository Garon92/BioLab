import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure } from '@/components';
import { FACTS } from '@/content/facts';
import { formatNumber, formatPercent, nbsp, plural } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { useElementSize, useKeepInPlace, useReducedMotionPref } from '@/lib/hooks';
import { layoutPedigree, parentToChildPath } from '../rodokmen/layout';
import { PedLegend, type ChartLine, type ChartPerson } from '../rodokmen/PedigreeChart';
import { PedCanvas } from '../rodokmen/PedView';
import { REL_BY_ID, REL_PEOPLE, pathVia, relFamilies, relationship, simulateShares } from './kinship';
import s from './zajimavosti.module.css';

const N_FAMILIES = 200;

/** Společní předkové v 1. pádě (jen lidé, kteří jimi můžou být). */
const NOM: Record<string, string> = {
  pd: 'pradědeček',
  pb: 'prababička',
  d: 'dědeček',
  b: 'babička',
  t: 'táta',
  m: 'máma',
  ty: 'ty',
};
const ORDER = REL_PEOPLE.map((p) => p.id);

/** Hodnoty naměřené u skutečných lidí (přibližně). */
const LITERATURE: Record<string, string> = {
  // Visscher a kol. 2006: 4 401 párů sourozenců
  s: nbsp(`U 4 401 párů skutečných sourozenců se naměřilo ${FACTS.siblingSharing.text}.`),
  // Shared cM Project (data z genealogických testů DNA)
  br: nbsp('V datech z genealogických testů DNA mívají bratranci a sestřenice zhruba 7–18 %.'),
};

/** rozsah „9–17 %“ (jednotka jen jednou, pomlčka bez mezer) */
const pctRange = (a: number, b: number) => `${formatNumber(a * 100, 0)}–${formatPercent(b)}`;

const LADDER: { id: string; label: string }[] = [
  { id: 't', label: 'rodič' },
  { id: 'di', label: 'dítě' },
  { id: 's', label: 'sourozenec' },
  { id: 'd', label: 'prarodič' },
  { id: 'vn', label: 'vnouče' },
  { id: 'te', label: 'teta / strýc' },
  { id: 'hs', label: 'polorodý sourozenec' },
  { id: 'br', label: 'bratranec / sestřenice' },
  { id: 'pd', label: 'praprarodič' },
  { id: 'ps', label: 'prastrýc' },
  { id: 'bt', label: 'bratranec rodiče' },
  { id: 'db', label: 'bratranec z 2. kolena' },
  { id: 'th', label: 'přiženěný příbuzný' },
];

const fraction = (x: number) => (x === 0 ? '0' : `1/${Math.round(1 / x)}`);
const pctShort = (x: number) => (x === 0 ? '0' : formatNumber(x * 100, 1));

function quantile(xs: readonly number[], p: number): number {
  if (!xs.length) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];
}

export function Relatedness() {
  const keep = useKeepInPlace();
  const reduced = useReducedMotionPref();
  const [selected, setSelected] = useState('br');
  const [seed, setSeed] = useState(44);
  const [sims, setSims] = useState<Record<string, number>[]>([]);
  // pás rozptylu kreslíme v pixelech podle skutečné šířky, ať mají popisky osy všude stejnou velikost
  const [stripRef, strip] = useElementSize<HTMLDivElement>();

  // simulace po dávkách, ať se stránka nezasekne
  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const rng = createRng(seed);
    const out: Record<string, number>[] = [];
    setSims([]);
    const tick = () => {
      if (cancelled) return;
      const t0 = performance.now();
      while (out.length < N_FAMILIES && performance.now() - t0 < 20) out.push(simulateShares(rng));
      setSims(out.slice());
      if (out.length < N_FAMILIES) timer = window.setTimeout(tick, 16);
    };
    timer = window.setTimeout(tick, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [seed]);

  const layout = useMemo(
    () =>
      layoutPedigree(
        REL_PEOPLE.map((p) => ({ id: p.id, sex: p.sex })),
        relFamilies(),
        'pd',
        { slot: 66, size: 30, rowH: 96, left: 30, bottom: 44 },
      ),
    [],
  );

  const relRaw = relationship('ty', selected);
  const rel = { ...relRaw, via: [...relRaw.via].sort((a, b) => ORDER.indexOf(a.ancestor) - ORDER.indexOf(b.ancestor)) };
  const vias = rel.via.map((v) => v.ancestor);
  const pathIds = new Set<string>();
  const highlights: ChartLine[] = [];
  rel.via.forEach((v, vi) => {
    const path = pathVia('ty', selected, v.ancestor);
    path.forEach((id) => pathIds.add(id));
    for (let i = 0; i < path.length - 1; i++) {
      const x = path[i];
      const y = path[i + 1];
      const px = REL_BY_ID[x];
      const up = px.motherId === y || px.fatherId === y;
      const d = up ? parentToChildPath(layout, y, x) : parentToChildPath(layout, x, y);
      if (d) highlights.push({ id: `p-${vi}-${x}-${y}`, d, color: 'var(--accent)', width: 3.2, delay: i * 0.12 + vi * 0.05 });
    }
  });

  const people: ChartPerson[] = REL_PEOPLE.map((p) => {
    const pos = layout.pos[p.id];
    const r = p.id === 'ty' ? 1 : relationship('ty', p.id).expected;
    const strongFill = r >= 0.5;
    return {
      id: p.id,
      x: pos.x,
      y: pos.y,
      sex: p.sex,
      fill: r > 0 ? 'var(--accent)' : null,
      // do 25 % zůstane výplň slabá, aby na ní bylo číslo čitelné i v tmavém režimu
      fillOpacity: strongFill ? 1 : 0.14 + 1.24 * r,
      ring: p.id === selected ? 'var(--accent)' : null,
      dashedRing: vias.includes(p.id) && p.id !== selected ? 'var(--ink-2)' : null,
      strong: p.id === 'ty' || pathIds.has(p.id),
      label: p.label,
      ariaLabel: `${p.title}: očekávaně ${formatPercent(r, r < 0.1 && r > 0 ? 1 : 0)} sdílené DNA`,
      overlay: p.id === 'ty' ? undefined : (
        <text
          y={4}
          fontSize={10.5}
          textAnchor="middle"
          style={{
            fill: strongFill ? 'var(--accent-ink)' : 'var(--ink)',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            pointerEvents: 'none',
          }}
        >
          {pctShort(r)}
        </text>
      ),
    };
  });

  const values = sims.map((x) => x[selected] ?? 0);
  const lo = quantile(values, 0.025);
  const hi = quantile(values, 0.975);
  const person = REL_BY_ID[selected];
  // rodič a dítě: přesně polovina v každé rodině
  const exact = rel.via.length === 1 && rel.via[0].meioses === 1;

  // text o cestě
  const steps = (n: number) => `${n} ${plural(n, 'krok (meióza)', 'kroky (meiózy)', 'kroků (meióz)')}`;
  let pathText;
  if (!rel.via.length) {
    const joined = person.sex === 'F' ? 'přivdala' : person.sex === 'M' ? 'přiženil' : 'přiženil nebo přivdala';
    pathText = (
      <>
        Nemáte žádného společného předka – do rodiny se {joined}. Po společných předcích proto nesdílíte nic (jen to, co mají všichni lidé
        společné, viz níže).
      </>
    );
  } else if (rel.via.length === 1 && (rel.via[0].ancestor === selected || rel.via[0].ancestor === 'ty')) {
    const n = rel.via[0].meioses;
    const desc = rel.via[0].ancestor === 'ty';
    pathText = (
      <>
        {desc ? 'Tvůj přímý potomek' : 'Tvůj přímý předek'}: {steps(n)} → (½)<sup>{n}</sup> = {fraction(rel.expected)}.{' '}
        {n === 1 &&
          (desc
            ? 'Tvoje dítě má od tebe přesně jednu sadu autozomů, proto spolu sdílíte přesně polovinu.'
            : 'Od každého rodiče máš přesně jednu sadu autozomů, proto přesně polovinu.')}
      </>
    );
  } else {
    const n = rel.via[0].meioses;
    const each = Math.pow(0.5, n);
    const many = rel.via.length > 1;
    pathText = (
      <>
        {many ? 'Společní předkové' : 'Společný předek'}: {rel.via.map((v) => NOM[v.ancestor] ?? REL_BY_ID[v.ancestor].title.toLowerCase()).join(' a ')}.{' '}
        {many ? 'Cesta přes každého z nich' : 'Cesta přes něj'} má {steps(n)} a předá se po ní v průměru (½)<sup>{n}</sup> = {fraction(each)}
        {many && <>, dohromady tedy {fraction(rel.expected)}</>}.
      </>
    );
  }

  const pctText =
    rel.expected === 0 ? '0 %' : `${exact ? '' : '≈\u00a0'}${formatPercent(rel.expected, rel.expected < 0.1 ? 1 : rel.expected === 0.125 ? 1 : 0)}`;

  const done = sims.length >= N_FAMILIES;
  const SW = Math.max(220, Math.round(strip.width) || 300);
  const X0 = 16;
  const X1 = SW - 18;
  // osa se přizpůsobí, aby byl rozptyl vidět i u vzdálených příbuzných
  const axisMax = rel.expected >= 0.25 ? 0.6 : rel.expected >= 0.125 ? 0.3 : 0.15;
  const ticks = axisMax === 0.6 ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] : axisMax === 0.3 ? [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3] : [0, 0.05, 0.1, 0.15];
  const scaleX = (v: number) => X0 + (Math.min(axisMax, v) / axisMax) * (X1 - X0);

  return (
    <Figure
      title="Kolik DNA sdílíš s příbuznými"
      actions={
        <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())} disabled={!done}>
          Nové rodiny
        </Button>
      }
      legend={
        <PedLegend
          items={[
            { sex: 'U', fill: 'var(--accent)', label: 'Ty' },
            { sex: 'M', fill: 'var(--accent)', fillOpacity: 0.45, label: 'číslo = očekávaná sdílená DNA v %' },
            { sex: 'F', label: 'přiženění: 0\u00a0%' },
            { sex: 'M', ring: 'var(--accent)', label: 'vybraný příbuzný' },
          ]}
        />
      }
    >
      <div className={s.relWrap}>
      <div className={s.relGrid}>
        <div className={s.relTree}>
          <PedCanvas
            layout={layout}
            people={people}
            lines={layout.lines.map((l) => ({ id: l.id, d: l.d }))}
            highlights={highlights}
            ariaLabel="Rodina: klikni na příbuzného a uvidíš, kolik DNA s tebou sdílí"
            onSelect={(id) => id !== 'ty' && setSelected(id)}
            selectedId={selected}
            maxScale={1.05}
            minScaleNarrow={0.86}
            showGenLabels={false}
            focusIds={['ty', selected]}
          />
          <p className={s.hint}>Klikni na kohokoli z rodiny. Zobrazujeme jen tátovu stranu – máminu by to zrcadlilo.</p>
          {/* jen v úzkém panelu (karta je až pod stromem): okamžitá odezva hned u stromu; čtečce stačí karta */}
          <p className={s.relLive} aria-hidden="true">
            <strong>{person.title}</strong>: {pctText} <span className={s.relLiveArrow}>↓</span>
          </p>
        </div>
        <div className={s.relSide}>
          <div className={s.relCard} aria-live="polite">
            <span className={s.relTitle}>{person.title}</span>
            <div className={s.relBig}>
              <span className={s.relPct}>{pctText}</span>
              {rel.expected > 0 && <span className={s.relFrac}>{exact ? `přesně ${fraction(rel.expected)}` : `${fraction(rel.expected)} v průměru`}</span>}
            </div>
            <p className={s.relText}>{pathText}</p>
            {/* pás rozptylu i u přiženěných (0 %), ať karta při přepínání neposkakuje */}
            <div ref={stripRef}>
              <svg viewBox={`0 0 ${SW} 58`} width="100%" role="img" aria-label={`Rozptyl v simulaci: ${formatPercent(lo)} až ${formatPercent(hi)}`}>
                <rect x={X0} y={10} width={X1 - X0} height={22} rx={11} style={{ fill: 'var(--surface-3)' }} />
                {values.length > 5 && hi - lo > 0.001 && (
                  <motion.rect initial={false} animate={{ x: scaleX(lo), width: Math.max(2, scaleX(hi) - scaleX(lo)) }} transition={{ duration: reduced ? 0 : 0.35 }} y={10} height={22} rx={11} style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)' }} strokeWidth={1} />
                )}
                {values.map((v, i) => (
                  <circle key={i} cx={scaleX(v)} cy={13 + ((i * 7919) % 16)} r={2.2} style={{ fill: 'var(--accent)', opacity: 0.5 }} />
                ))}
                <line x1={scaleX(rel.expected)} x2={scaleX(rel.expected)} y1={4} y2={38} strokeWidth={2} style={{ stroke: 'var(--ink)' }} />
                {ticks.map((v) => (
                  <text key={v} x={scaleX(v)} y={53} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontFamily: 'var(--font-display)' }}>
                    {formatPercent(v)}
                  </text>
                ))}
              </svg>
            </div>
            <p className={s.relNote}>
              {!done
                ? `Simuluji rodiny… ${sims.length} z ${N_FAMILIES}`
                : hi - lo < 0.001
                  ? `Ve všech ${N_FAMILIES} simulovaných rodinách přesně ${formatPercent(rel.expected)}.`
                  : `Každá tečka = jedna z ${N_FAMILIES} simulovaných rodin. V 95 % z nich vyšlo ${pctRange(lo, hi)}.`}{' '}
              {LITERATURE[selected] ?? ''}
            </p>
          </div>
          <div className={s.ladder} role="group" aria-label="Přehled příbuzných">
            {LADDER.map((row) => {
              const e = relationship('ty', row.id).expected;
              const vs = sims.map((x) => x[row.id] ?? 0);
              const a = quantile(vs, 0.025);
              const b = quantile(vs, 0.975);
              const active = row.id === selected;
              return (
                <button key={row.id} type="button" className={s.ladderRow} aria-pressed={active} onClick={(e) => {
                  keep(e.currentTarget);
                  setSelected(row.id);
                }}>
                  <span className={s.ladderLabel}>{row.label}</span>
                  <span className={s.ladderTrack}>
                    {vs.length > 5 && b - a > 0.001 && <span className={s.ladderBand} style={{ left: `${(a / 0.6) * 100}%`, width: `${((b - a) / 0.6) * 100}%` }} />}
                    <span className={s.ladderTick} style={{ left: `${(e / 0.6) * 100}%` }} />
                  </span>
                  <span className={s.ladderValue}>{e === 0 ? '0\u00a0%' : formatPercent(e, e < 0.1 ? 1 : e === 0.125 ? 1 : 0)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </div>
    </Figure>
  );
}
