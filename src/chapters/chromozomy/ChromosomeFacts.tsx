import { useMemo, useState } from 'react';
import { Figure, Segmented, Switch } from '@/components';
import { CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { formatInt, formatMb, formatNumber } from '@/lib/format';
import { ChromBars, type ChromBar } from './ChromBars';
import { MEAN_DENSITY, geneDensity } from './data';
import s from './chromozomy.module.css';

type Metric = 'length' | 'genes' | 'density';
type FactId = 'largest' | 'smallest' | 'densest' | 'xy';

const METRIC: Record<Metric, { label: string; yLabel: string; value: (id: string) => number; format: (v: number) => string; axis: (v: number) => string }> = {
  length: {
    label: 'Délka',
    yLabel: 'délka (Mb)',
    value: (id) => chromosome(id).lengthMb,
    format: (v) => formatMb(v),
    axis: (v) => formatInt(v),
  },
  genes: {
    label: 'Geny',
    yLabel: 'geny pro bílkoviny (≈)',
    value: (id) => chromosome(id).genesApprox,
    format: (v) => `≈ ${formatInt(v)}`,
    axis: (v) => formatInt(v),
  },
  density: {
    label: 'Hustota genů',
    yLabel: 'geny na 1 Mb (≈)',
    value: (id) => geneDensity(chromosome(id)),
    format: (v) => `≈ ${formatNumber(v, 1)}`,
    axis: (v) => formatInt(v),
  },
};

/** Sousední čísla, kde je chromozom s vyšším číslem delší (číslování jen zhruba podle velikosti). */
const INVERSIONS = Array.from({ length: 21 }, (_, i) => [String(i + 1), String(i + 2)] as const).filter(
  ([a, b]) => chromosome(b).lengthMb > chromosome(a).lengthMb,
);

export function ChromosomeFacts() {
  const c1 = chromosome('1');
  const c19 = chromosome('19');
  const c21 = chromosome('21');
  const c22 = chromosome('22');
  const cx = chromosome('X');
  const cy = chromosome('Y');
  const densityRatio = geneDensity(c19) / MEAN_DENSITY;

  const facts: readonly { id: FactId; metric: Metric; highlight: string[]; title: string; sub: string; body: string }[] = [
    {
      id: 'largest',
      metric: 'length',
      highlight: ['1'],
      title: 'Největší',
      sub: 'chromozom 1',
      body: `${formatMb(c1.lengthMb)} a ≈ ${formatInt(c1.genesApprox)} genů pro bílkoviny – nejdelší a zároveň nejbohatší na geny.`,
    },
    {
      id: 'smallest',
      metric: 'length',
      highlight: ['21', '22'],
      title: 'Nejmenší',
      sub: 'chromozom 21',
      body: `Jen ${formatMb(c21.lengthMb)}, menší než 22 (${formatMb(c22.lengthMb)}). Chromozomy se číslovaly podle velikosti odhadnuté pod mikroskopem; když se ukázalo, že 21 je menší, číslo už zůstalo – Downův syndrom se znal jako trisomie 21.`,
    },
    {
      id: 'densest',
      metric: 'density',
      highlight: ['19'],
      title: 'Nejhustší',
      sub: 'chromozom 19',
      body: `Na ${formatMb(c19.lengthMb)} se vejde ≈ ${formatInt(c19.genesApprox)} genů, asi ${formatInt(geneDensity(c19))} na milion párů bází – zhruba ${formatInt(densityRatio)}× víc, než je průměr genomu.`,
    },
    {
      id: 'xy',
      metric: 'genes',
      highlight: ['X', 'Y'],
      title: 'X proti Y',
      sub: 'kolik nesou genů',
      body: `X nese ≈ ${formatInt(cx.genesApprox)} genů pro bílkoviny, Y jen ≈ ${formatInt(cy.genesApprox)}. Jedním z nich je SRY, který spouští vývoj varlat.`,
    },
  ];

  const [factId, setFactId] = useState<FactId>('largest');
  const [metric, setMetric] = useState<Metric>('length');
  const [sorted, setSorted] = useState(false);
  const fact = facts.find((f) => f.id === factId)!;
  const m = METRIC[metric];

  const bars: ChromBar[] = useMemo(
    () =>
      CHROMOSOMES.map((c) => ({
        key: c.id,
        label: c.id,
        value: m.value(c.id),
        highlight: fact.highlight.includes(c.id),
        note: `${formatMb(c.lengthMb)} · ≈ ${formatInt(c.genesApprox)} genů · ≈ ${formatNumber(geneDensity(c), 1)} genu na Mb`,
      })),
    [m, fact],
  );

  const pick = (f: (typeof facts)[number]) => {
    setFactId(f.id);
    setMetric(f.metric);
  };

  const inversionText = INVERSIONS.map(([a, b]) => `${b} je delší než ${a}`);

  return (
    <Figure
      title="Velikost a geny chromozomů"
      controls={
        <>
          <Segmented
            label="Co ukázat"
            value={metric}
            onChange={setMetric}
            options={(Object.keys(METRIC) as Metric[]).map((k) => ({ value: k, label: METRIC[k].label }))}
          />
          <Switch id="chrom-sort" label="Seřadit podle hodnoty" checked={sorted} onChange={setSorted} />
        </>
      }
      caption={
        metric === 'length' && sorted
          ? `Čísla jdou podle velikosti jen zhruba: ${inversionText.slice(0, -1).join(', ')} a ${inversionText[inversionText.length - 1]}. Délky podle referenčního genomu GRCh38.`
          : 'Počty genů pro bílkoviny jsou přibližné (katalogy genů se pořád zpřesňují). Délky podle referenčního genomu GRCh38. Najeď na sloupec nebo na něj klepni a uvidíš podrobnosti.'
      }
    >
      <div className={s.facts}>
        <div className={s.factCards} role="group" aria-label="Zajímavosti o chromozomech">
          {facts.map((f) => (
            <button key={f.id} type="button" className={s.factCard} aria-pressed={f.id === factId} onClick={() => pick(f)}>
              <span className={s.factTitle}>{f.title}</span>
              <span className={s.factSub}>{f.sub}</span>
            </button>
          ))}
        </div>
        <p className={s.factBody} aria-live="polite">
          <strong>
            {fact.title}: {fact.sub}.
          </strong>{' '}
          {fact.body}
        </p>
        <ChromBars
          bars={bars}
          format={m.format}
          axisFormat={m.axis}
          yLabel={m.yLabel}
          sorted={sorted}
          ariaLabel={`Sloupcový graf: ${m.yLabel} pro chromozomy 1–22, X a Y`}
          reference={metric === 'density' ? { value: MEAN_DENSITY, label: `průměr ≈ ${formatNumber(MEAN_DENSITY, 1)}` } : undefined}
        />
      </div>
    </Figure>
  );
}
