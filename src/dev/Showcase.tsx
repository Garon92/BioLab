import { useMemo, useState } from 'react';
import {
  BarChart,
  Button,
  Callout,
  CellShape,
  ChromosomeGlyph,
  Figure,
  GenotypeLabel,
  Histogram,
  Legend,
  Pill,
  Prose,
  Section,
  Segmented,
  SequenceView,
  Slider,
  Stat,
  StepPlayer,
  Switch,
  Term,
} from '@/components';
import { useStepper } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import { makeBivalent, solid, founderGenome, makeGamete, fertilize, originShares } from '@/lib/genetics/meiosis';
import { HBB_CDS } from '@/lib/genetics/genes';
import { TRAITS, genotypeParts } from '@/lib/genetics/inheritance';
import { formatPercent } from '@/lib/format';

/** Ukázka sdílených komponent (jen ve vývoji, #komponenty). Slouží i jako vzor použití. */
export default function Showcase() {
  const stepper = useStepper({ count: 3, intervalMs: 2000 });
  const [splay, setSplay] = useState(6);
  const [mode, setMode] = useState<'a' | 'b'>('a');
  const [on, setOn] = useState(true);
  const biv = useMemo(
    () =>
      makeBivalent(solid('mom'), solid('dad'), 0.35, [
        { pos: 0.7, a: 1, b: 2 },
        { pos: 0.15, a: 0, b: 3 },
      ]),
    [],
  );
  const shares = useMemo(() => {
    const rng = createRng(5);
    const mom = founderGenome('F', 'mgm', 'mgf');
    const dad = founderGenome('M', 'pgm', 'pgf');
    return Array.from({ length: 300 }, () => originShares(fertilize(makeGamete(rng, mom), makeGamete(rng, dad))).mgm ?? 0);
  }, []);

  return (
    <article className="bl-chapter">
      <header className="bl-chapter__head">
        <p className="bl-eyebrow">Vývoj · BioLab</p>
        <h1>Ukázka komponent</h1>
        <p className="bl-lead">Všechny sdílené stavební prvky na jednom místě.</p>
      </header>
      <div className="bl-chapter__body">
        <Section title="Chromozomy" kicker="ChromosomeGlyph">
          <Figure
            title="Varianty kreslení"
            controls={<Slider id="sc-splay" label="Rozevření (splay)" min={0} max={14} value={splay} onChange={setSplay} format={(v) => `${v}°`} />}
            legend={
              <Legend
                items={[
                  { label: 'od matky', color: 'var(--origin-mom)' },
                  { label: 'od otce', color: 'var(--origin-dad)' },
                  { label: 'děda (matka)', color: 'var(--origin-mgf)' },
                  { label: 'babička (otec)', color: 'var(--origin-pgm)' },
                ]}
              />
            }
          >
            <svg viewBox="0 0 760 260" width="100%" role="img" aria-label="Ukázky chromozomů">
              <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.4} length={180} x={50} y={110} label="1 chromatida" />
              <ChromosomeGlyph chromatids={[solid('dad'), solid('dad')]} centromere={0.4} length={180} x={150} y={110} splay={splay} label="2 sestry" bands="7" />
              <ChromosomeGlyph chromatids={[biv.chromatids[0], biv.chromatids[1]]} centromere={0.35} length={180} x={260} y={100} splay={splay} label="homolog A" />
              <ChromosomeGlyph chromatids={[biv.chromatids[2], biv.chromatids[3]]} centromere={0.35} length={180} x={330} y={100} splay={splay} label="homolog B" />
              <ChromosomeGlyph
                chromatids={[solid('mgm'), solid('mgf')]}
                centromere={0.3}
                length={180}
                x={450}
                y={90}
                loci={[{ pos: 0.6, label: 'ABO', alleles: ['A', '0'] }, { pos: 0.15, alleles: ['B', 'b'] }]}
                label="alely"
              />
              <ChromosomeGlyph chromatids={[solid('pgm'), solid('pgf')]} centromere={0.12} length={160} x={620} y={60} orientation="horizontal" splay={splay} label="vodorovně" highlight onClick={() => setOn(!on)} title="Klikací chromozom" />
              <ChromosomeGlyph chromatids={[solid('pgf')]} centromere={0.5} length={120} x={640} y={190} orientation="horizontal" loci={[{ pos: 0.3, alleles: ['d'] }]} />
            </svg>
          </Figure>
        </Section>

        <Section title="Buňka" kicker="CellShape">
          <Figure title="Buňka s vřeténkem">
            <svg viewBox="0 0 560 220" width="100%">
              <CellShape cx={140} cy={110} rx={110} ry={90} nucleus label="interfáze" />
              <CellShape cx={410} cy={110} rx={120} ry={90} spindle="horizontal" label="metafáze" />
              <ChromosomeGlyph chromatids={[solid('mom'), solid('mom')]} centromere={0.4} length={70} x={410} y={80} orientation="horizontal" />
              <ChromosomeGlyph chromatids={[solid('dad'), solid('dad')]} centromere={0.4} length={70} x={410} y={140} orientation="horizontal" />
            </svg>
          </Figure>
        </Section>

        <Section title="Sekvence a grafy">
          <Figure title="SequenceView">
            <div className="bl-stack">
              <SequenceView seq={HBB_CDS.slice(0, 30)} group={3} startLabel="5′" endLabel="3′" marks={[{ start: 19, end: 20, kind: 'mutation' }]} />
              <SequenceView seq={HBB_CDS.slice(0, 30).replace(/T/g, 'U')} group={3} variant="text" />
              <SequenceView seq="ATGCATGC" onBaseClick={(i) => console.log('báze', i)} marks={[{ start: 2, end: 3, kind: 'focus' }]} />
            </div>
          </Figure>
          <Figure title="BarChart a Histogram" caption="Sloupce s očekáváním; histogram podílu DNA od babičky u 300 simulovaných dětí.">
            <div className="bl-split bl-split--even">
              <BarChart
                ariaLabel="Ukázka"
                data={[
                  { key: 'a', label: 'zdravý', value: 26, expected: 25, color: 'var(--good)' },
                  { key: 'b', label: 'přenašeč', value: 51, expected: 50, color: 'var(--warn)' },
                  { key: 'c', label: 'nemocný', value: 23, expected: 25, color: 'var(--bad)' },
                ]}
                format={(v) => String(Math.round(v))}
              />
              <Histogram values={shares} domain={[0.1, 0.4]} bins={18} formatBin={(v) => formatPercent(v)} ariaLabel="Histogram" markers={[{ value: 0.25, label: 'průměr 25 %' }]} color="var(--origin-mom)" />
            </div>
          </Figure>
        </Section>

        <Section title="Ovládání a text">
          <Figure title="StepPlayer" actions={<Button size="sm" icon="shuffle">Zamíchat</Button>}>
            <StepPlayer
              stepper={stepper}
              steps={[
                { title: 'Replikace', text: 'Každý chromozom se zkopíruje.' },
                { title: 'Párování', text: 'Homologní chromozomy se k sobě přiloží.' },
                { title: 'Crossing-over', text: 'Nesesterské chromatidy si vymění úseky.' },
              ]}
            />
          </Figure>
          <div className="bl-row">
            <Button variant="primary" icon="play">Primární</Button>
            <Button>Sekundární</Button>
            <Button variant="ghost" icon="restart">Duch</Button>
            <Button size="sm" pressed>Stisknuto</Button>
            <Segmented label="Režim" value={mode} onChange={setMode} options={[{ value: 'a', label: 'Spermie' }, { value: 'b', label: 'Vajíčko' }]} />
            <Switch id="sc-sw" label="Ukázat alely" checked={on} onChange={setOn} />
          </div>
          <div className="bl-row">
            <Pill tone="good">zdravý</Pill>
            <Pill tone="warn">přenašeč</Pill>
            <Pill tone="bad">nemocný</Pill>
            <Pill tone="accent">dominantní</Pill>
            <GenotypeLabel parts={genotypeParts(TRAITS.colorblind, ['N', 'd'], 'F')} />
            <GenotypeLabel parts={genotypeParts(TRAITS.abo, ['A', 'O'], 'F')} />
          </div>
          <div className="bl-grid">
            <Stat value="46" label="chromozomů" hint="23 párů" />
            <Stat value="8 388 608" label="kombinací" hint="2²³" />
          </div>
          <Prose>
            <p>
              Text s pojmem <Term id="alela">alela</Term> a <Term id="crossing-over" />. Najetím se ukáže nápověda.
            </p>
          </Prose>
          <Callout kind="pointa" title="Hlavní myšlenka">Každé dítě je nová kombinace.</Callout>
          <Callout kind="omyl" title="Dominantní neznamená častější">Huntingtonova choroba je dominantní a přitom vzácná.</Callout>
          <Callout kind="zajimavost">Suchý ušní maz je ve východní Asii běžný.</Callout>
          <Callout kind="zjednoduseni">Model ignoruje interferenci crossing-overů.</Callout>
          <Callout kind="priklad">Krevní skupina AB.</Callout>
        </Section>
      </div>
    </article>
  );
}
